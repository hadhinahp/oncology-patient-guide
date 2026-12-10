/* Decrypts the guide in this browser. Nothing is sent anywhere and nothing is stored. */
(function () {
  'use strict';
  var form = document.getElementById('lock-form'), input = document.getElementById('lock-pw'),
      msg = document.getElementById('lock-msg'), btn = document.getElementById('lock-btn');
  function u8(b64) { var s = atob(b64), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  if (!window.crypto || !window.crypto.subtle) { msg.textContent = 'This browser cannot open the guide. Please update your browser.'; return; }
  var MS = document.documentElement.lang === 'ms', SK = 'kpjOnco.key';
  var T = MS ? { open: 'Sedang dibuka…', bad: 'Kata laluan itu tidak betul. Sila cuba lagi.' } : { open: 'Opening…', bad: 'That password is not right. Please try again.' };
  var data = fetch('assets/locked/site.json', { cache: 'no-store' }).then(function (r) { return r.json(); });
  function b64(buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function show(d, key) {
    var part = (MS && d.ms) ? d.ms : d;
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: u8(part.iv) }, key, u8(part.ct)).then(function (buf) {
      var page = new TextDecoder().decode(buf);
      input.value = '';
      document.open(); document.write(page); document.close();
    });
  }
  data.then(function (d) {
    if (!d.ms) return;
    /* remembered language (the same device preference the guide uses) */
    try { if (!MS && localStorage.getItem('kpjOnco.lang') === 'ms') { location.replace('ms.html' + location.hash); return; } } catch (e) {}
    var k = null; try { k = sessionStorage.getItem(SK); } catch (e) {}
    if (!k) return;
    msg.textContent = T.open;
    crypto.subtle.importKey('raw', u8(k), 'AES-GCM', false, ['decrypt']).then(function (key) { return show(d, key); })
      .catch(function () { msg.textContent = ''; try { sessionStorage.removeItem(SK); } catch (e) {} });
  });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    msg.textContent = T.open; btn.disabled = true;
    data.then(function (d) {
      var enc = new TextEncoder();
      return crypto.subtle.importKey('raw', enc.encode(input.value), 'PBKDF2', false, ['deriveKey']).then(function (base) {
        return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: u8(d.salt), iterations: d.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, !!d.ms, ['decrypt']);
      }).then(function (key) {
        return show(d, key).then(function () {
          /* bilingual site only: keep the key for this tab so switching language does not ask again */
          if (d.ms) return crypto.subtle.exportKey('raw', key).then(function (raw) { try { sessionStorage.setItem(SK, b64(raw)); } catch (e) {} });
        });
      });
    }).catch(function () {
      msg.textContent = T.bad;
      btn.disabled = false; input.select();
    });
  });
})();
