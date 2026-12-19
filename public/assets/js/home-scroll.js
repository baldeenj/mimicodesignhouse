/* Home page scroll effects: statement reveal, headline mask reveal, pinned expertise. Everything degrades to plain content. */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v) { return Math.max(0, Math.min(1, v)); };
  var esc = function (w) { return w.replace(/&/g, '&amp;').replace(/</g, '&lt;'); };

  /* 1. statement: words sharpen as they scroll in */
  var stm = $('#homeStm'), words = [];
  if (stm) {
    stm.innerHTML = stm.textContent.trim().split(/\s+/).map(function (w) {
      return '<span class="w">' + esc(w) + '</span>';
    }).join(' ');
    words = $$('.w', stm);
  }
  function stmTick() {
    if (!stm) return;
    var r = stm.getBoundingClientRect(), vh = innerHeight;
    var p = clamp((vh * 0.9 - r.top) / (r.height + vh * 0.35));
    words.forEach(function (w, k) { w.classList.toggle('on', reduce || k / words.length < p * 1.15); });
  }

  /* 5. section headings: words rise out of a mask when the heading scrolls in */
  if (!reduce) {
    $$('.sec-head h2').forEach(function (h) {
      if (h.querySelector('.hm')) return;
      var k = 0;
      h.setAttribute('aria-label', h.textContent.trim());
      h.innerHTML = h.textContent.trim().split(/\s+/).map(function (w) {
        return '<span class="hm" aria-hidden="true"><span style="transition-delay:' + (k++ * 70) + 'ms">' + esc(w) + '</span></span>';
      }).join(' ');
    });
  }

  /* 2. expertise: pinned, the cards travel sideways as you scroll (desktop only) */
  var sec = $('#services'), wrap = sec && $('.wrap', sec), pin = null;
  var rail = sec && $('.svc-rail', sec), track = sec && $('.svc-track', sec);
  var cards = sec ? $$('.svc-card', sec) : [];
  var cnt = $('[data-svc-count]'), fill = $('[data-svc-fill]');
  function setupPin() {
    if (!sec || !wrap || !track) return;
    var on = !reduce && innerWidth >= 960 && cards.length > 1 && matchMedia('(hover:hover)').matches;
    if (!on) {
      if (pin) { sec.classList.remove('svc-pinned'); sec.style.height = ''; wrap.style.minHeight = ''; track.style.transform = ''; pin = null; }
      return;
    }
    sec.classList.add('svc-pinned'); sec.style.height = ''; wrap.style.minHeight = ''; track.style.transform = '';
    var h = wrap.offsetHeight;
    if (h > innerHeight - 74) { sec.classList.remove('svc-pinned'); pin = null; return; } // too tall to pin on this screen
    var minH = Math.max(h, innerHeight - 74 - 24);
    wrap.style.minHeight = minH + 'px';
    var cs = getComputedStyle(sec), padT = parseFloat(cs.paddingTop) || 0, padB = parseFloat(cs.paddingBottom) || 0;
    var maxX = Math.max(0, track.scrollWidth - rail.clientWidth);
    sec.style.height = (minH + padT + padB + maxX) + 'px';
    pin = { padT: padT, travel: Math.max(1, maxX), maxX: maxX };
  }
  function pinTick() {
    if (!pin) return;
    var r = sec.getBoundingClientRect();
    var p = clamp((74 - pin.padT - r.top) / pin.travel);
    track.style.transform = 'translate3d(' + (-p * pin.maxX).toFixed(1) + 'px,0,0)';
    if (fill) fill.style.transform = 'scaleX(' + p.toFixed(3) + ')';
    if (cnt) cnt.textContent = ('0' + (Math.round(p * (cards.length - 1)) + 1)).slice(-2) + ' / ' + ('0' + cards.length).slice(-2);
  }

  var ticking = false;
  function tick() { ticking = false; stmTick(); pinTick(); }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(tick); } }
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', function () { setupPin(); req(); });
  addEventListener('load', function () { setupPin(); req(); });
  setupPin(); req();
})();
