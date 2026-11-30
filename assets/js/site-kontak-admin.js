(function () {
  'use strict';

  var MESSAGES = {
    copied: 'Email tersalin.',
    failed: 'Gagal menyalin. Salin email secara manual.'
  };

  function legacyCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.cssText = 'position:absolute;left:-9999px;top:0;opacity:0;';
    document.body.appendChild(area);
    area.select();
    var copied;
    try {
      copied = document.execCommand('copy');
    } catch (error) {
      copied = false;
    }
    area.remove();
    return copied;
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(
        function () { return true; },
        function () { return legacyCopy(text); }
      );
    }
    return Promise.resolve(legacyCopy(text));
  }

  function showFeedback(feedback, message, isError) {
    if (!feedback) return;
    feedback.textContent = message;
    feedback.classList.toggle('is-error', isError);
    feedback.classList.add('is-visible');
  }

  function init() {
    var button = document.querySelector('[data-kontak-copy]');
    if (!button) return;

    var email = button.getAttribute('data-kontak-copy') || '';
    var label = button.querySelector('[data-kontak-copy-label]');
    var card = button.closest('.kontak-admin');
    var feedback = card ? card.querySelector('[data-kontak-copy-feedback]') : null;
    var resetTimer = null;

    button.addEventListener('click', function () {
      if (!email) return;

      copyText(email).then(function (copied) {
        showFeedback(feedback, copied ? MESSAGES.copied : MESSAGES.failed, !copied);
        if (!copied) return;

        button.classList.add('is-copied');
        if (label) label.textContent = 'Tersalin';

        clearTimeout(resetTimer);
        resetTimer = setTimeout(function () {
          button.classList.remove('is-copied');
          if (label) label.textContent = 'Salin email';
          if (feedback) feedback.classList.remove('is-visible');
        }, 2200);
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
