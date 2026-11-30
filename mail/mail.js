// Mail pages: run the simple equity estimate in the browser (nothing is saved or sent).
// Step events for Google Tag Manager carry only the step name, never what was typed.
function mailStep(name, extra){
  try {
    var ev = { event: name, mail_page: document.body.getAttribute('data-channel') || '' };
    if (extra) for (var k in extra) ev[k] = extra[k];
    (window.dataLayer = window.dataLayer || []).push(ev);
  } catch(e){}
}
// The apply link's Sub Ids (mail channel, qr or typed, page) are set by /site.js
// from the page's data-channel.
(function(){
  var value = document.getElementById('home-value');
  var owed = document.getElementById('owed');
  var out = document.getElementById('calc-result');
  var detail = document.getElementById('calc-detail');
  var room = document.getElementById('calc-room');
  if (!value || !owed || !out) return;
  var shown = false;

  function num(el){
    var n = parseFloat(String(el.value).replace(/[^0-9.]/g, ''));
    return isNaN(n) ? null : n;
  }
  function money(n){
    return '$' + (Math.round(n / 1000) * 1000).toLocaleString('en-US');
  }
  function show(el, text){
    if (!el) return;
    if (text) { el.textContent = text; el.hidden = false; } else { el.hidden = true; }
  }
  function update(){
    var v = num(value), o = num(owed);
    if (v === null || v <= 0) { out.textContent = 'Your estimated equity will show here.'; show(detail); show(room); return; }
    if (String(owed.value).trim() === '') { out.textContent = 'Now add what you still owe. Put 0 if the home is paid off.'; show(detail); show(room); return; }
    if (o === null) o = 0;
    var eq = v - o;
    if (eq <= 0) {
      out.textContent = 'You may have little equity right now.';
      show(detail, 'By these numbers you owe about as much as the home could sell for.');
      show(room);
      return;
    }
    var pct = Math.round((eq / v) * 100);
    out.textContent = 'About ' + money(eq) + ' in equity';
    if (!shown) { shown = true; mailStep('estimate_shown'); }
    show(detail, 'That is about ' + pct + '% of your home’s value.');
    if (!room) return;
    var avail = v * 0.8 - o;
    if (avail > 0) {
      show(room, 'For illustration only: many lenders keep all loans on a home at or below about 80% of its value. At 80%, that would leave about ' + money(avail) + '. Each lender sets its own limit.');
    } else {
      show(room, 'For illustration only: many lenders keep all loans on a home at or below about 80% of its value. At 80%, that would leave little or nothing. Each lender sets its own limit.');
    }
  }
  // Show commas as people type (600000 becomes 600,000).
  function commas(el){
    var digits = String(el.value).replace(/[^0-9]/g, '');
    el.value = digits ? Number(digits).toLocaleString('en-US') : '';
  }
  [value, owed].forEach(function(el){
    el.addEventListener('input', function(){ commas(el); update(); });
  });
})();

// Which card sent the visitor. ?src=qr is card 1, ?src=qr2 is card 2 (assessed value hook), &sd=back is the
// address side. Card 2 visitors see a headline that matches their card, and every lender link carries the
// source in subId1 (mail_a_qr2, mail_a_qr2back...) so starts in impact.com can be told apart by card.
(function(){
  var q = new URLSearchParams(location.search);
  var src = (q.get('src') || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 8);
  if (!src) return;
  var tag = src + (q.get('sd') === 'back' ? 'back' : '');
  document.querySelectorAll('a[data-cta][href*="subId1="]').forEach(function(a){
    a.href = a.href.replace(/subId1=([^&]*)/, function(m, v){ return 'subId1=' + v + '_' + tag; });
  });
  if (src === 'qr2'){
    var h = document.getElementById('mail-h1');
    if (h){
      h.textContent = 'Assessments here are up. ';
      var em = document.createElement('em'); em.textContent = 'What could that mean for your equity?';
      h.appendChild(em);
    }
  }
  mailStep('mail_source', { mail_src: tag });
})();

// Clicks on a "Check rates on the lender's site" button, and which quick answers get opened.
(function(){
  document.querySelectorAll('a[data-cta]').forEach(function(a){
    a.addEventListener('click', function(){ mailStep('apply_click', { cta_position: a.getAttribute('data-cta') }); });
  });
  document.querySelectorAll('details.faq-item').forEach(function(d, i){
    d.addEventListener('toggle', function(){
      if (!d.open) return;
      var q = d.querySelector('.faq-question');
      mailStep('faq_open', { faq_question: q ? q.textContent.trim() : 'q' + (i + 1) });
    });
  });
})();

// "Not ready yet?" email form (Netlify Forms). Only the email address is sent.
(function(){
  var form = document.getElementById('later-form');
  if (!form) return;
  var btn = form.querySelector('button');
  var status = form.querySelector('.form-status');
  form.addEventListener('submit', function(e){
    e.preventDefault();
    var body = new URLSearchParams(new FormData(form)).toString();
    btn.disabled = true;
    fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: body })
      .then(function(r){
        if (!r.ok) throw new Error('bad');
        status.textContent = 'Thanks. We will email you the checklist.';
        status.hidden = false; form.reset();
      })
      .catch(function(){
        btn.disabled = false;
        status.textContent = 'Something went wrong. You can read the checklist now with the link below.';
        status.hidden = false;
      });
  });
})();
