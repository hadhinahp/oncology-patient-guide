/* Decrypts the guide in this browser. Nothing is sent anywhere and nothing is stored. */
(function () {
  'use strict';
  var form = document.getElementById('lock-form'), input = document.getElementById('lock-pw'),
      msg = document.getElementById('lock-msg'), btn = document.getElementById('lock-btn');
  function u8(b64) { var s = atob(b64), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  if (!window.crypto || !window.crypto.subtle) { msg.textContent = 'This browser cannot open the guide. Please update your browser.'; return; }
  var data = fetch('assets/locked/site.json', { cache: 'no-store' }).then(function (r) { return r.json(); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    msg.textContent = 'Opening…'; btn.disabled = true;
    data.then(function (d) {
      var enc = new TextEncoder();
      return crypto.subtle.importKey('raw', enc.encode(input.value), 'PBKDF2', false, ['deriveKey']).then(function (base) {
        return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: u8(d.salt), iterations: d.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      }).then(function (key) {
        return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8(d.iv) }, key, u8(d.ct));
      });
    }).then(function (buf) {
      var page = new TextDecoder().decode(buf);
      input.value = '';
      document.open(); document.write(page); document.close();
    }).catch(function () {
      msg.textContent = 'That password is not right. Please try again.';
      btn.disabled = false; input.select();
    });
  });
})();
