/* ==========================================================================
   WEB PUSH — worker/push.js (the notifications, 9 Dec 2026)
   The small tool the helper (worker/index.js) uses to send one notification
   to one phone. It does no database work and knows nothing about the site:
   give it a phone's address and a message, and it sends it.

   HOW A NOTIFICATION TRAVELS
     Your Worker  →  the phone maker's "push service"  →  the phone
   The push service is run by whoever made the browser: Google for Chrome
   on Android, Apple for iPhone, Mozilla for Firefox. We cannot skip it:
   it is the only door to a phone that is asleep. Free for us.

   TWO THINGS HAVE TO BE RIGHT, and both are standard rules of the web:
     1. THE LOCK (called VAPID). Every send carries a small signed
        note that says "this comes from purevesting.com". It is signed with
        your PRIVATE key (a secret, in the Cloudflare dashboard); the phone
        knows your PUBLIC key (it is not secret). Without the lock, the
        push service refuses us.
     2. THE ENVELOPE (called aes128gcm, RFC 8291). The message is scrambled
        so that only the phone can read it: not even the push service can.
        Each phone gave us two numbers when it turned notifications on
        ("p256dh" and "auth"); the scrambling uses both.

   Everything here is the browser's own "Web Crypto", built into Cloudflare
   Workers. There is nothing to install and no other website's code.
   tests/push.test.js checks it against the example numbers printed in the
   standard itself (RFC 8291, section 5), so a mistake would show at once.
   Not published on the site (worker/ is in .assetsignore).
   ========================================================================== */

const encoder = new TextEncoder();

// Who we say we are in the lock. A web address is allowed; no email needed.
const VAPID_SUBJECT = "https://purevesting.com";

// The lock is valid for 12 hours (the standard says less than 24).
const LOCK_HOURS = 12;

// How long the push service keeps a message for a phone that is switched
// off or has no internet, in seconds. After this the message is dropped,
// so nobody reads "tonight's note" two days late.
export const KEEP_SECONDS = 4 * 60 * 60;

// Push services we agree to send to. A phone's address (its "endpoint") is
// sent to us by the visitor's browser, so we only accept the real services:
// Google (Chrome, Edge, Samsung, Brave), Mozilla (Firefox), Apple
// (iPhone) and Microsoft. Anything else is refused, so nobody can make this
// code send to a random website.
const PUSH_SERVICES = ["googleapis.com", "push.services.mozilla.com", "push.apple.com", "notify.windows.com"];


/* ==========================================================================
   SMALL HELPERS — letters and bytes
   ========================================================================== */

// Bytes → the web's safe letters ("base64url": A-Z a-z 0-9 - _).
export function toBase64Url(bytes) {
  let text = "";
  const view = new Uint8Array(bytes);
  for (let i = 0; i < view.length; i++) text += String.fromCharCode(view[i]);
  return btoa(text).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// The safe letters → bytes again. Gives null if the text is not base64url.
export function fromBase64Url(text) {
  if (typeof text !== "string" || !/^[A-Za-z0-9_-]*$/.test(text)) return null;
  try {
    const padded = text.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (text.length % 4)) % 4);
    const raw = atob(padded);
    const bytes = new Uint8Array(raw.length);
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
    return bytes;
  } catch (problem) {
    return null;
  }
}

// Sticks byte lists together, one after another.
function join(...parts) {
  const total = parts.reduce(function (sum, part) { return sum + part.length; }, 0);
  const all = new Uint8Array(total);
  let place = 0;
  parts.forEach(function (part) { all.set(part, place); place += part.length; });
  return all;
}

// HKDF: the standard way to turn one secret into another of a chosen
// length. "salt" and "info" are labels that make each result different.
async function hkdf(salt, secret, info, length) {
  const key = await crypto.subtle.importKey("raw", secret, "HKDF", false, ["deriveBits"]);
  return new Uint8Array(await crypto.subtle.deriveBits(
    { name: "HKDF", hash: "SHA-256", salt: salt, info: info }, key, length * 8));
}


/* ==========================================================================
   A PHONE'S ADDRESS — is it one we accept?
   ========================================================================== */

// Checks what a browser sent when someone turned notifications on. Gives
// { endpoint, p256dh, auth } when it is fine, or null when anything is off.
export function checkSubscription(data) {
  if (!data || typeof data !== "object" || !data.keys || typeof data.keys !== "object") return null;
  const endpoint = data.endpoint;
  if (typeof endpoint !== "string" || endpoint.length > 1000) return null;

  let url;
  try { url = new URL(endpoint); } catch (problem) { return null; }
  if (url.protocol !== "https:" || url.username || url.password || url.port) return null;
  const known = PUSH_SERVICES.some(function (service) {
    return url.hostname === service || url.hostname.endsWith("." + service);
  });
  if (!known) return null;

  // p256dh is the phone's public key: 65 bytes that start with 4.
  // auth is its small secret: 16 bytes.
  const p256dh = fromBase64Url(data.keys.p256dh);
  const auth = fromBase64Url(data.keys.auth);
  if (!p256dh || p256dh.length !== 65 || p256dh[0] !== 4) return null;
  if (!auth || auth.length !== 16) return null;

  return { endpoint: endpoint, p256dh: data.keys.p256dh, auth: data.keys.auth };
}


/* ==========================================================================
   THE ENVELOPE — scrambling the message (RFC 8291, "aes128gcm")
   ========================================================================== */

// Scrambles `text` for one phone. Gives the bytes to send.
// `fixed` is for the tests only (a chosen key and salt, so the result can be
// compared with the standard's example). Real sends leave it out: every
// message then gets a brand-new key and salt.
export async function scramble(text, phone, fixed) {
  const phonePublic = fromBase64Url(phone.p256dh);   // 65 bytes
  const phoneSecret = fromBase64Url(phone.auth);     // 16 bytes
  const message = encoder.encode(text);
  if (message.length > 3000) throw new Error("The message is too long");

  // A new pair of keys, used for this one message only.
  const ours = fixed && fixed.keys ? fixed.keys
    : await crypto.subtle.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const ourPublic = new Uint8Array(await crypto.subtle.exportKey("raw", ours.publicKey));

  // Our private key and the phone's public key give a shared secret that
  // only the two of us can work out.
  const phoneKey = await crypto.subtle.importKey("raw", phonePublic, { name: "ECDH", namedCurve: "P-256" }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: "ECDH", public: phoneKey }, ours.privateKey, 256));

  // From the shared secret, the phone's small secret and a random salt,
  // work out the lock's key (16 bytes) and a one-time number (12 bytes).
  const salt = fixed && fixed.salt ? fixed.salt : crypto.getRandomValues(new Uint8Array(16));
  const mixed = await hkdf(phoneSecret, shared, join(encoder.encode("WebPush: info\0"), phonePublic, ourPublic), 32);
  const lockKey = await hkdf(salt, mixed, encoder.encode("Content-Encoding: aes128gcm\0"), 16);
  const oneTime = await hkdf(salt, mixed, encoder.encode("Content-Encoding: nonce\0"), 12);

  // The message ends with a 2: "this is the last piece". Then it is locked.
  const key = await crypto.subtle.importKey("raw", lockKey, "AES-GCM", false, ["encrypt"]);
  const locked = new Uint8Array(await crypto.subtle.encrypt(
    { name: "AES-GCM", iv: oneTime }, key, join(message, new Uint8Array([2]))));

  // The front of the package: the salt, the piece size (4096), and our public key.
  return join(salt, new Uint8Array([0, 0, 16, 0]), new Uint8Array([ourPublic.length]), ourPublic, locked);
}


/* ==========================================================================
   THE LOCK — the signed note that says "this is purevesting.com" (VAPID)
   ========================================================================== */

// Makes the "Authorization" line for one push service. `keys` holds our
// two keys: { publicKey, privateKey }, both in base64url. `address` is the
// service's web address (only its start, like https://fcm.googleapis.com,
// goes into the note). `now` is in milliseconds.
export async function makeLock(address, keys, now) {
  const pub = fromBase64Url(keys.publicKey);
  if (!pub || pub.length !== 65) throw new Error("The public key is not right");

  const header = toBase64Url(encoder.encode(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const claims = toBase64Url(encoder.encode(JSON.stringify({
    aud: new URL(address).origin,
    exp: Math.floor(now / 1000) + LOCK_HOURS * 3600,
    sub: VAPID_SUBJECT,
  })));

  const signingKey = await crypto.subtle.importKey("jwk", {
    kty: "EC", crv: "P-256", ext: true,
    x: toBase64Url(pub.slice(1, 33)), y: toBase64Url(pub.slice(33, 65)), d: keys.privateKey,
  }, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, signingKey, encoder.encode(header + "." + claims));

  return "vapid t=" + header + "." + claims + "." + toBase64Url(signature) + ", k=" + keys.publicKey;
}


/* ==========================================================================
   SENDING — one notification to one phone
   ========================================================================== */

// Starts a sender. Gives { send(phone, note) }.
//   `note` is { title, body, url }: what the phone shows, and the page it
//   opens when tapped.
//   `send` answers with one word:
//     "sent"    the push service took it
//     "gone"    the phone has turned notifications off or been wiped: forget it
//     "failed"  something else went wrong; the phone is kept and tried again
//               with the next message
export function makeSender(keys, now) {
  // One lock per push service is enough for a whole round of sends.
  const locks = new Map();

  async function lockFor(address) {
    const origin = new URL(address).origin;
    if (!locks.has(origin)) locks.set(origin, makeLock(address, keys, now()));
    return locks.get(origin);
  }

  return {
    async send(phone, note) {
      try {
        const body = await scramble(JSON.stringify({ title: note.title, body: note.body, url: note.url }), phone);
        const answer = await fetch(phone.endpoint, {
          method: "POST",
          headers: {
            "Authorization": await lockFor(phone.endpoint),
            "Content-Encoding": "aes128gcm",
            "Content-Type": "application/octet-stream",
            "TTL": String(KEEP_SECONDS),
            "Urgency": "normal",
          },
          body: body,
          signal: AbortSignal.timeout(8000),
        });
        if (answer.status >= 200 && answer.status < 300) return "sent";
        if (answer.status === 404 || answer.status === 410) return "gone";
        console.error("A push service said " + answer.status);
        return "failed";
      } catch (problem) {
        console.error("A push service could not be reached");
        return "failed";
      }
    },
  };
}
