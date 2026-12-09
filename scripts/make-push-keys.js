/* ==========================================================================
   MAKE THE NOTIFICATION KEYS — scripts/make-push-keys.js (9 Dec 2026)
   Run this ONCE, on your own computer:

       node scripts/make-push-keys.js

   It prints two long lines. They are the pair of keys that prove to your
   visitors' phones that a notification really comes from purevesting.com:

     VAPID_PUBLIC_KEY    the public half. Not secret, but kept next to the
                         other one so there is one thing to paste.
     VAPID_PRIVATE_KEY   the private half. A real secret: never put it in a
                         page, in GitHub, or in a chat. Anyone who has it can
                         send notifications as Purevesting.

   You paste each one into Cloudflare as a Secret (TODO.md, item 48). Then
   close this window and do not keep the private key anywhere else: if you
   lose it, run this again, paste the new pair, and everyone has to turn
   notifications on once more. Do NOT run it again while notifications are
   working, for the same reason.

   NO NODE ON THE COMPUTER? The same keys can be made in the browser. Open
   any page in Chrome, press F12, open "Console", paste this ONE line and
   press Enter (Chrome may ask you to type "allow pasting" first):

   (async()=>{const b=a=>btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');const k=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign']);console.log('VAPID_PUBLIC_KEY\n'+b(await crypto.subtle.exportKey('raw',k.publicKey))+'\n\nVAPID_PRIVATE_KEY\n'+(await crypto.subtle.exportKey('jwk',k.privateKey)).d)})()

   It needs Node 18 or newer and nothing else to install. It makes the keys
   with the computer's own secure random numbers and sends nothing anywhere.
   Not published on the site (scripts/ is in .assetsignore).
   ========================================================================== */

const { webcrypto } = require('node:crypto');

// Bytes to the web's safe letters (base64url), as a browser and Cloudflare expect.
function toBase64Url(bytes) {
  return Buffer.from(bytes).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function main() {
  const pair = await webcrypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const publicKey = toBase64Url(await webcrypto.subtle.exportKey('raw', pair.publicKey));   // 65 bytes
  const privateKey = (await webcrypto.subtle.exportKey('jwk', pair.privateKey)).d;          // 32 bytes

  console.log('');
  console.log('Your notification keys. Copy each line into Cloudflare as a Secret.');
  console.log('');
  console.log('Name:  VAPID_PUBLIC_KEY');
  console.log('Value: ' + publicKey);
  console.log('');
  console.log('Name:  VAPID_PRIVATE_KEY');
  console.log('Value: ' + privateKey);
  console.log('');
  console.log('The private key is a secret. Do not paste it anywhere except Cloudflare.');
  console.log('');
}

main().catch(function (problem) {
  console.error('Could not make the keys: ' + problem.message);
  process.exit(1);
});
