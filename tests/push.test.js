/* ==========================================================================
   TESTS FOR THE NOTIFICATION MATHS — worker/push.js (9 Dec 2026)
   Run every test with:   node --test tests/

   What is checked:
     1. THE ENVELOPE. The message is scrambled exactly as the standard
        (RFC 8291, section 5) says: the same keys and salt as the standard's
        own example give byte for byte the standard's answer.
     2. A phone can open it: a separate "phone side" in this file (written
        from the standard's receiving steps, not copied from push.js) opens
        a message made with fresh random keys, and reads the words back.
     3. THE LOCK (VAPID). The signed note has the three parts, names the
        push service's address, lasts less than 24 hours, and its signature
        is valid for the public key.
     4. A PHONE'S ADDRESS. Real push services pass; other websites, plain
        http, odd ports, wrong key sizes and rubbish are refused.
     5. SENDING. One word comes back ("sent", "gone" for 404 and 410,
        "failed" for the rest), with the right headers.
   Not published on the site (tests/ is in .assetsignore).
   ========================================================================== */

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const SITE = path.join(__dirname, '..');
let push = null;
async function loadPush() {
  if (!push) push = await import(pathToFileURL(path.join(SITE, 'worker', 'push.js')).href);
  return push;
}

// ---------- The standard's own example (RFC 8291, section 5) -------------
const RFC = {
  plaintext: 'When I grow up, I want to be a watermelon',
  phonePublic: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4',
  phoneSecret: 'BTBZMqHH6r4Tts7J_aSIgg',
  ourPrivate: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw',
  ourPublic: 'BP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A8',
  salt: 'DGv6ra1nlYgDCS1FRnbzlw',
  body: 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN',
};

// A key pair from its raw letters (the standard prints private keys raw).
async function keyPairFrom(publicLetters, privateLetters, usage) {
  const { fromBase64Url, toBase64Url } = await loadPush();
  const pub = fromBase64Url(publicLetters);
  const jwk = { kty: 'EC', crv: 'P-256', ext: true, x: toBase64Url(pub.slice(1, 33)), y: toBase64Url(pub.slice(33, 65)) };
  const algorithm = { name: 'ECDH', namedCurve: 'P-256' };
  return {
    publicKey: await crypto.subtle.importKey('jwk', jwk, algorithm, true, []),
    privateKey: await crypto.subtle.importKey('jwk', { ...jwk, d: privateLetters }, algorithm, true, usage || ['deriveBits']),
  };
}


/* 1. THE ENVELOPE, AGAINST THE STANDARD =================================== */

test('the envelope matches the standard\'s own example, byte for byte', async () => {
  const { scramble, fromBase64Url, toBase64Url } = await loadPush();
  const keys = await keyPairFrom(RFC.ourPublic, RFC.ourPrivate);
  const body = await scramble(RFC.plaintext, { p256dh: RFC.phonePublic, auth: RFC.phoneSecret },
    { keys: keys, salt: fromBase64Url(RFC.salt) });
  assert.equal(toBase64Url(body), RFC.body);
});

test('a message that is too long is refused, not cut', async () => {
  const { scramble } = await loadPush();
  const keys = await keyPairFrom(RFC.ourPublic, RFC.ourPrivate);
  await assert.rejects(scramble('x'.repeat(3001), { p256dh: RFC.phonePublic, auth: RFC.phoneSecret }, { keys: keys }));
});


/* 2. A PHONE CAN OPEN IT ================================================== */

// The phone's side, from the standard's receiving steps (section 3.4): it
// reads our public key out of the package, works out the same shared
// secret with its own private key, and opens the lock.
async function openLikeAPhone(body, phoneKeys, phoneSecretBytes) {
  const { toBase64Url } = await loadPush();
  const hkdf = async (salt, secret, info, length) => new Uint8Array(await crypto.subtle.deriveBits(
    { name: 'HKDF', hash: 'SHA-256', salt, info },
    await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']), length * 8));
  const text = (s) => new TextEncoder().encode(s);
  const cat = (...p) => Uint8Array.from(p.flatMap((x) => Array.from(x)));

  const salt = body.slice(0, 16);
  assert.deepEqual(Array.from(body.slice(16, 20)), [0, 0, 16, 0]);   // pieces of 4096
  const idLength = body[20];
  assert.equal(idLength, 65);
  const ourPublic = body.slice(21, 21 + idLength);
  const locked = body.slice(21 + idLength);

  const theirKey = await crypto.subtle.importKey('raw', ourPublic, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const shared = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: theirKey }, phoneKeys.privateKey, 256));
  const phonePublic = new Uint8Array(await crypto.subtle.exportKey('raw', phoneKeys.publicKey));
  const mixed = await hkdf(phoneSecretBytes, shared, cat(text('WebPush: info\0'), phonePublic, ourPublic), 32);
  const lockKey = await hkdf(salt, mixed, text('Content-Encoding: aes128gcm\0'), 16);
  const oneTime = await hkdf(salt, mixed, text('Content-Encoding: nonce\0'), 12);
  const opened = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: oneTime },
    await crypto.subtle.importKey('raw', lockKey, 'AES-GCM', false, ['decrypt']), locked));
  assert.equal(opened[opened.length - 1], 2);   // the "last piece" mark
  return new TextDecoder().decode(opened.slice(0, -1));
}

// A fresh pretend phone: its key pair and small secret, in the letters a
// browser would send.
async function pretendPhone() {
  const { toBase64Url } = await loadPush();
  const keys = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const secret = crypto.getRandomValues(new Uint8Array(16));
  return {
    keys, secret,
    subscription: {
      endpoint: 'https://fcm.googleapis.com/fcm/send/abc123',
      p256dh: toBase64Url(await crypto.subtle.exportKey('raw', keys.publicKey)),
      auth: toBase64Url(secret),
    },
  };
}

test('a phone opens a message made with fresh random keys, words and Hindi/Urdu letters intact', async () => {
  const { scramble } = await loadPush();
  const phone = await pretendPhone();
  const words = JSON.stringify({ title: 'Is EPF halal?', body: 'Zakat ₹2,500 — ज़कात · زکوٰۃ', url: '/instruments/epf/' });
  const body = await scramble(words, phone.subscription);
  assert.equal(await openLikeAPhone(body, phone.keys, phone.secret), words);
});

test('two messages to the same phone never look alike (new key and salt each time)', async () => {
  const { scramble, toBase64Url } = await loadPush();
  const phone = await pretendPhone();
  const a = await scramble('same words', phone.subscription);
  const b = await scramble('same words', phone.subscription);
  assert.notEqual(toBase64Url(a), toBase64Url(b));
});


/* 3. THE LOCK (VAPID) ===================================================== */

// Our own pretend pair of keys, in the letters the secrets are written in.
async function pretendOurKeys() {
  const { toBase64Url } = await loadPush();
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const jwk = await crypto.subtle.exportKey('jwk', pair.privateKey);
  return { pair, keys: { publicKey: toBase64Url(await crypto.subtle.exportKey('raw', pair.publicKey)), privateKey: jwk.d } };
}

test('the lock names the push service, lasts under 24 hours, and its signature is valid', async () => {
  const { makeLock, fromBase64Url } = await loadPush();
  const ours = await pretendOurKeys();
  const now = Date.UTC(2026, 11, 9, 12, 0, 0);
  const line = await makeLock('https://fcm.googleapis.com/fcm/send/abc123', ours.keys, now);

  const found = line.match(/^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/);
  assert.ok(found, line);
  const [, header, claims, signature, k] = found;
  assert.equal(k, ours.keys.publicKey);

  const decode = (letters) => JSON.parse(new TextDecoder().decode(fromBase64Url(letters)));
  assert.deepEqual(decode(header), { typ: 'JWT', alg: 'ES256' });
  const claim = decode(claims);
  assert.equal(claim.aud, 'https://fcm.googleapis.com');
  assert.equal(claim.sub, 'https://purevesting.com');
  assert.ok(claim.exp > now / 1000 && claim.exp - now / 1000 < 24 * 3600, 'under 24 hours');

  const valid = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, ours.pair.publicKey,
    fromBase64Url(signature), new TextEncoder().encode(header + '.' + claims));
  assert.equal(valid, true);
});

test('a wrong public key is refused, never used', async () => {
  const { makeLock } = await loadPush();
  await assert.rejects(makeLock('https://fcm.googleapis.com/x', { publicKey: 'abc', privateKey: 'abc' }, Date.now()));
});


/* 4. A PHONE'S ADDRESS ==================================================== */

async function goodSubscription(endpoint) {
  const phone = await pretendPhone();
  return { endpoint: endpoint || phone.subscription.endpoint, keys: { p256dh: phone.subscription.p256dh, auth: phone.subscription.auth } };
}

test('addresses from the real push services pass', async () => {
  const { checkSubscription } = await loadPush();
  for (const endpoint of [
    'https://fcm.googleapis.com/fcm/send/abc',
    'https://updates.push.services.mozilla.com/wpush/v2/abc',
    'https://web.push.apple.com/QWERT',
    'https://wns2-par02p.notify.windows.com/w/?token=abc',
  ]) {
    const checked = checkSubscription(await goodSubscription(endpoint));
    assert.ok(checked, endpoint);
    assert.equal(checked.endpoint, endpoint);
  }
});

test('other websites, plain http, ports, passwords and look-alike names are refused', async () => {
  const { checkSubscription } = await loadPush();
  for (const endpoint of [
    'https://evil.example/push',
    'http://fcm.googleapis.com/fcm/send/abc',
    'https://fcm.googleapis.com:8443/fcm/send/abc',
    'https://user:pass@fcm.googleapis.com/fcm/send/abc',
    'https://notgoogleapis.com/x',
    'https://fcm.googleapis.com.evil.example/x',
    'https://localhost/x',
    'ftp://fcm.googleapis.com/x',
    'not an address',
    'https://fcm.googleapis.com/' + 'a'.repeat(1000),
  ]) {
    assert.equal(checkSubscription(await goodSubscription(endpoint)), null, endpoint);
  }
});

test('wrong key sizes, missing parts and rubbish are refused', async () => {
  const { checkSubscription } = await loadPush();
  const good = await goodSubscription();
  assert.ok(checkSubscription(good));
  assert.equal(checkSubscription(null), null);
  assert.equal(checkSubscription('text'), null);
  assert.equal(checkSubscription({ endpoint: good.endpoint }), null);
  assert.equal(checkSubscription({ ...good, keys: { ...good.keys, auth: 'AAAA' } }), null);          // too short
  assert.equal(checkSubscription({ ...good, keys: { ...good.keys, p256dh: 'AAAA' } }), null);        // too short
  assert.equal(checkSubscription({ ...good, keys: { ...good.keys, p256dh: good.keys.auth } }), null); // wrong size
  assert.equal(checkSubscription({ ...good, keys: { ...good.keys, auth: 'not base64 !!' } }), null);
  assert.equal(checkSubscription({ ...good, keys: { p256dh: 5, auth: 6 } }), null);
});


/* 5. SENDING ============================================================== */

// Replaces fetch for one test, and keeps what was sent.
async function withPretendPushService(status, body) {
  const original = globalThis.fetch;
  const sent = [];
  globalThis.fetch = async (url, init) => {
    sent.push({ url: String(url), init });
    if (status === 'throw') throw new Error('no internet');
    return new Response(null, { status });
  };
  try { await body(sent); } finally { globalThis.fetch = original; }
}

test('a send carries the lock, the envelope headers and a short life', async () => {
  const { makeSender, KEEP_SECONDS } = await loadPush();
  const ours = await pretendOurKeys();
  const phone = await pretendPhone();
  await withPretendPushService(201, async (sent) => {
    const answer = await makeSender(ours.keys, () => Date.now()).send(
      { endpoint: phone.subscription.endpoint, p256dh: phone.subscription.p256dh, auth: phone.subscription.auth },
      { title: 'Hello', body: 'World', url: '/zakat/' });
    assert.equal(answer, 'sent');
    assert.equal(sent.length, 1);
    assert.equal(sent[0].url, phone.subscription.endpoint);
    const headers = sent[0].init.headers;
    assert.match(headers.Authorization, /^vapid t=.+, k=.+$/);
    assert.equal(headers['Content-Encoding'], 'aes128gcm');
    assert.equal(headers.TTL, String(KEEP_SECONDS));
    assert.ok(KEEP_SECONDS <= 6 * 3600, 'a note is never read a day late');
    const opened = await openLikeAPhone(new Uint8Array(sent[0].init.body), phone.keys, phone.secret);
    assert.deepEqual(JSON.parse(opened), { title: 'Hello', body: 'World', url: '/zakat/' });
  });
});

test('404 and 410 mean "gone"; other answers and a dead connection mean "failed"', async () => {
  const { makeSender } = await loadPush();
  const ours = await pretendOurKeys();
  const phone = await pretendPhone();
  const target = { endpoint: phone.subscription.endpoint, p256dh: phone.subscription.p256dh, auth: phone.subscription.auth };
  const expected = { 404: 'gone', 410: 'gone', 400: 'failed', 413: 'failed', 429: 'failed', 500: 'failed', 503: 'failed', throw: 'failed' };
  for (const [status, word] of Object.entries(expected)) {
    await withPretendPushService(status === 'throw' ? 'throw' : Number(status), async () => {
      assert.equal(await makeSender(ours.keys, () => Date.now()).send(target, { title: 't', body: 'b', url: '/' }), word, status);
    });
  }
});

test('one sender makes one lock per push service, not one per phone', async () => {
  const { makeSender } = await loadPush();
  const ours = await pretendOurKeys();
  const phone = await pretendPhone();
  const target = { endpoint: phone.subscription.endpoint, p256dh: phone.subscription.p256dh, auth: phone.subscription.auth };
  await withPretendPushService(201, async (sent) => {
    const sender = makeSender(ours.keys, () => Date.now());
    await sender.send(target, { title: 't', body: 'b', url: '/' });
    await sender.send(target, { title: 't', body: 'b', url: '/' });
    assert.equal(sent[0].init.headers.Authorization, sent[1].init.headers.Authorization);
  });
});
