/* ==========================================================================
   THE MAP'S TWO FORMS (step 3.2)
   Shows on: "Suggest a place" (/map/ and the city pages) and "Report a
   problem" (every place page), once they are switched on (MAP_FORMS_ON in
   scripts/build_site.py). Until then this file is not on any page.

   What it does:
     1. Shows the form, and hides the plain link to /ask/ that stands in its
        place without JavaScript.
     2. The first time someone touches the form, loads the human check
        (Cloudflare Turnstile), the same one the Ask form uses.
     3. Sends the form to our own helper (worker/places.js) and shows its
        answer under the button.
   If the human check cannot load, the link to /ask/ comes back.
   ========================================================================== */

(function () {
  'use strict';
  var form = document.querySelector('form[data-map-form]');       // a page has one of the two
  if (!form || !window.fetch || !Object.fromEntries) return;

  var link = form.parentNode.querySelector('.map-form-link');
  var humanBox = form.querySelector('.human-check');
  var button = form.querySelector('button');
  var status = form.querySelector('.form-status');
  var FAILED = 'That didn\'t go through. Please try again, or email me at salam@purevesting.com.';

  var started = false;
  var widget = null;
  var token = '';          // what the check gave: "this was a person"

  function say(words) {
    status.hidden = false;
    status.textContent = words;
  }

  function showLinkInstead() {
    form.hidden = true;
    link.hidden = false;
  }

  // 1. The form in place of the link.
  form.hidden = false;
  link.hidden = true;

  // 2. The human check, loaded once.
  function start() {
    if (started) return;
    started = true;
    window.pvMapCheckReady = function () {
      humanBox.hidden = false;
      widget = window.turnstile.render(humanBox, {
        sitekey: form.dataset.turnstileKey,
        size: 'flexible',
        callback: function (given) { token = given; },
        'expired-callback': function () { token = ''; },
        'timeout-callback': function () { token = ''; },
        'error-callback': showLinkInstead
      });
    };
    var script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=pvMapCheckReady';
    script.async = true;
    script.onerror = showLinkInstead;
    document.head.appendChild(script);
  }
  form.addEventListener('focusin', start);
  form.addEventListener('pointerdown', start);

  // 3. Send.
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (!token) {
      start();
      say('One moment: the human check is still running. Please press the button again in a few seconds.');
      return;
    }
    var fields = Object.fromEntries(new FormData(form));
    delete fields['cf-turnstile-response'];
    fields.token = token;
    button.disabled = true;
    say('Sending…');
    fetch(form.dataset.mapForm, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fields)
    })
      .then(function (response) { return response.json(); })
      .then(function (answer) {
        if (answer.ok) form.reset();
        say(answer.ok ? status.dataset.sent : answer.message || FAILED);
      })
      .catch(function () { say(FAILED); })
      .then(function () {
        button.disabled = false;
        token = '';                               // a check works once
        if (window.turnstile && widget !== null) window.turnstile.reset(widget);
      });
  });
})();
