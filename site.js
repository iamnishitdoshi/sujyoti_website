/* Sujyoti India — site behaviour: mobile menu and enquiry forms. */
(function () {
  'use strict';

  /* ---- Form delivery ------------------------------------------------------
     Paste your Web3Forms access key below (free at https://web3forms.com,
     registered to info@sujyoti.com). Until a key is set, forms open the
     visitor's email app with the enquiry filled in, addressed to info@sujyoti.com. */
  var WEB3FORMS_KEY = 'PASTE_YOUR_WEB3FORMS_ACCESS_KEY_HERE';
  var TO_EMAIL = 'info@sujyoti.com';
  var keyIsSet = WEB3FORMS_KEY.indexOf('PASTE_') !== 0;

  /* ---- Mobile menu ---- */
  var btn = document.querySelector('.menu-btn');
  var mnav = document.getElementById('mobile-nav');
  if (btn && mnav) {
    btn.addEventListener('click', function () {
      var open = mnav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });
  }

  /* ---- Helpers ---- */
  function field(form, name) { return form.querySelector('[name="' + name + '"]'); }
  function showErr(input, on) {
    if (!input) return;
    input.setAttribute('aria-invalid', on ? 'true' : 'false');
    var err = document.getElementById(input.getAttribute('aria-describedby'));
    if (err) err.hidden = !on;
  }
  function collect(form) {
    var data = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.name === 'botcheck' || el.type === 'submit') return;
      if (el.type === 'checkbox') { if (el.checked) data[el.name] = 'Yes'; return; }
      if (el.value && el.value.trim()) data[el.name] = el.value.trim();
    });
    var chosen = form.querySelectorAll('.chip-toggle[aria-pressed="true"]');
    if (chosen.length) data['Partner of interest'] = Array.prototype.map.call(chosen, function (c) { return c.textContent; }).join(', ');
    return data;
  }
  function sendMail(subject, data) {
    var body = Object.keys(data).filter(function (k) { return k !== 'subject'; })
      .map(function (k) { return k + ': ' + data[k]; }).join('\n');
    window.location.href = 'mailto:' + TO_EMAIL + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }
  function deliver(form, subject, data, done) {
    if (!keyIsSet) { sendMail(subject, data); done(true, 'mail'); return; }
    var payload = Object.assign({ access_key: WEB3FORMS_KEY, subject: subject, from_name: 'sujyoti.com website' }, data);
    var hp = field(form, 'botcheck'); if (hp && hp.checked) { done(true); return; }
    fetch('https://api.web3forms.com/submit', {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (r) { return r.json(); })
      .then(function (j) { done(!!j.success); })
      .catch(function () { done(false); });
  }

  /* ---- Call-back form (home) ---- */
  var cb = document.getElementById('callback-form');
  if (cb) {
    cb.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = field(cb, 'Name'), mobile = field(cb, 'Mobile');
      var bad = false;
      [name, mobile].forEach(function (i) { var b = !i.value.trim(); showErr(i, b); bad = bad || b; });
      if (bad) { (name.value.trim() ? mobile : name).focus(); return; }
      var submitBtn = cb.querySelector('[type=submit]'); submitBtn.disabled = true;
      deliver(cb, 'Call-back request from sujyoti.com', collect(cb), function (ok, via) {
        submitBtn.disabled = false;
        if (ok) { cb.hidden = true; document.getElementById(via === 'mail' ? 'callback-mail' : 'callback-thanks').hidden = false; }
        else { document.getElementById('callback-fail').hidden = false; }
      });
    });
  }

  /* ---- Enquiry form (contact) ---- */
  var ef = document.getElementById('enquiry-form');
  if (ef) {
    var topic = field(ef, 'Topic');
    var prodBox = document.getElementById('partner-box');
    var tenderBox = document.getElementById('tender-box');
    function syncTopic() {
      var v = topic.value;
      prodBox.hidden = !(v === 'Product enquiry' || v === 'Service or AMC');
      tenderBox.hidden = v !== 'Government tender';
    }
    topic.addEventListener('change', syncTopic);
    Array.prototype.forEach.call(ef.querySelectorAll('.chip-toggle'), function (c) {
      c.addEventListener('click', function () { c.setAttribute('aria-pressed', c.getAttribute('aria-pressed') === 'true' ? 'false' : 'true'); });
    });

    // Prefill from links such as contact.html?topic=Product%20enquiry&partner=Dr%C3%A4ger
    var q = new URLSearchParams(window.location.search);
    if (q.get('topic')) { topic.value = q.get('topic'); }
    if (q.get('partner')) {
      Array.prototype.forEach.call(ef.querySelectorAll('.chip-toggle'), function (c) {
        if (c.textContent === q.get('partner')) c.setAttribute('aria-pressed', 'true');
      });
    }
    syncTopic();

    ef.addEventListener('submit', function (e) {
      e.preventDefault();
      var checks = [
        ['Name', function (v) { return v.trim(); }],
        ['Company', function (v) { return v.trim(); }],
        ['Email', function (v) { return /^\S+@\S+\.\S+$/.test(v.trim()); }],
        ['Mobile', function (v) { return v.trim(); }],
        ['Topic', function (v) { return v; }],
        ['Message', function (v) { return v.trim(); }]
      ];
      var first = null;
      checks.forEach(function (c) {
        var i = field(ef, c[0]); var ok = !!c[1](i.value); showErr(i, !ok); if (!ok && !first) first = i;
      });
      var consent = field(ef, 'Consent');
      showErr(consent, !consent.checked); if (!consent.checked && !first) first = consent;
      if (first) { first.focus(); return; }
      var submitBtn = ef.querySelector('[type=submit]'); submitBtn.disabled = true;
      var data = collect(ef);
      deliver(ef, (data.Topic || 'Enquiry') + ' from ' + (data.Company || 'sujyoti.com'), data, function (ok, via) {
        submitBtn.disabled = false;
        if (ok) {
          ef.hidden = true;
          var t = document.getElementById(via === 'mail' ? 'enquiry-mail' : 'enquiry-thanks');
          t.hidden = false; t.focus();
        } else { document.getElementById('enquiry-fail').hidden = false; }
      });
    });
  }
})();
