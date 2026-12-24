/* Cinematic portfolio: small, dependency-free scroll effects. Everything degrades to plain content. */
(function () {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v) { return Math.max(0, Math.min(1, v)); };

  var hero = $('.cine-hero');
  if (hero) setTimeout(function () { hero.classList.add('go'); }, 80);

  // client names cycling in the hero box
  var box = $('#cineBox');
  if (box && !reduce) {
    var names = (box.getAttribute('data-names') || '').split('|'), i = 0;
    setInterval(function () {
      box.classList.add('out');
      setTimeout(function () { i = (i + 1) % names.length; box.textContent = names[i]; box.classList.remove('out'); }, 420);
    }, 1900);
  }

  // statement: words sharpen as they scroll in
  var stm = $('#cineStm'), words = [];
  if (stm) {
    stm.innerHTML = stm.textContent.trim().split(/\s+/).map(function (w) {
      return '<span class="w">' + w.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</span>';
    }).join(' ');
    words = $$('.w', stm);
  }
  function stmTick() {
    if (!stm) return;
    var r = stm.getBoundingClientRect(), vh = innerHeight, p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.3));
    words.forEach(function (w, k) { w.classList.toggle('on', reduce || k / words.length < p * 1.2); });
  }

  // pinned sequences (stories / challenge / approach)
  var pins = $$('[data-pin]').map(function (pin) {
    var slides = $$('[data-slide]', pin), shots = $$('[data-shot]', pin);
    var cnt = $('[data-count]', pin), fill = $('[data-fill]', pin), n = slides.length;
    pin.style.height = (n * 70 + 30) + 'vh';
    return function () {
      var r = pin.getBoundingClientRect(), p = clamp((74 - r.top) / (r.height - (innerHeight - 74)));
      if (p > 0.9999) p = 0.9999;
      var k = Math.floor(p * n), l = p * n - k;
      slides.forEach(function (e, j) { e.classList.toggle('on', j === k); });
      shots.forEach(function (e, j) {
        e.classList.toggle('on', j === k);
        if (j === k) {
          var im = e.firstElementChild, d = Math.max(0, im.offsetHeight - e.clientHeight);
          im.style.transform = 'translateY(' + (-l * d) + 'px)';
        }
      });
      if (cnt) cnt.textContent = String(k + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0');
      if (fill) fill.style.width = (p * 100) + '%';
    };
  });

  // screen gallery: cards open in a full-size viewer with previous / next
  var cards = $$('[data-view]');
  if (cards.length && window.HTMLDialogElement) {
    var dlg = document.createElement('dialog'), at = 0;
    dlg.className = 'cine-zoom'; dlg.setAttribute('aria-label', 'Screen viewer');
    dlg.innerHTML = '<div class="top"><span class="count" aria-live="polite"></span>' +
      '<button type="button" data-prev aria-label="Previous screen">← Prev</button>' +
      '<button type="button" data-next aria-label="Next screen">Next →</button>' +
      '<button type="button" data-close>Close</button></div>' +
      '<div class="stage"><img alt=""></div><p class="cap"></p>';
    document.body.appendChild(dlg);
    var big = $('img', dlg), stage = $('.stage', dlg);
    var show = function (n) {
      at = (n + cards.length) % cards.length;
      var thumb = $('img', cards[at]);
      dlg.classList.remove('full');
      big.src = cards[at].href; big.alt = thumb.alt;
      $('.cap', dlg).textContent = cards[at].getAttribute('data-caption');
      $('.count', dlg).textContent = (at + 1) + ' / ' + cards.length;
      stage.scrollTop = stage.scrollLeft = 0;
    };
    if (cards.length < 2) $('[data-prev]', dlg).hidden = $('[data-next]', dlg).hidden = true;
    $('[data-prev]', dlg).onclick = function () { show(at - 1); };
    $('[data-next]', dlg).onclick = function () { show(at + 1); };
    $('[data-close]', dlg).onclick = function () { dlg.close(); };
    // click the screen for actual pixels; click the empty space around it to close
    big.onclick = function () { if (dlg.classList.contains('full') || big.naturalWidth > big.clientWidth) dlg.classList.toggle('full'); };
    stage.onclick = function (e) { if (e.target === stage) dlg.close(); };
    dlg.addEventListener('keydown', function (e) {
      if (cards.length > 1 && !dlg.classList.contains('full') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) show(at + (e.key === 'ArrowLeft' ? -1 : 1));
    });
    cards.forEach(function (card, n) {
      card.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault(); dlg.showModal(); show(n);
      });
    });
  }

  // approach timeline: the line fills and numbers light up as you read down
  var lines = $$('[data-timeline]');
  function lineTick() {
    lines.forEach(function (tl) {
      var mark = innerHeight * 0.7, r = tl.getBoundingClientRect();
      tl.style.setProperty('--fill', (reduce ? 1 : clamp((mark - r.top) / r.height)) * 100 + '%');
      $$('li', tl).forEach(function (li) { li.classList.toggle('on', reduce || li.getBoundingClientRect().top < mark); });
    });
  }

  // reading progress (case-study pages)
  var prog = $('#cinePr');
  function progTick() {
    if (!prog) return;
    var m = $('.cine'); if (!m) return;
    var r = m.getBoundingClientRect(), t = r.height - innerHeight;
    prog.style.width = (clamp(-r.top / t) * 100) + '%';
  }

  function tick() { stmTick(); pins.forEach(function (f) { f(); }); progTick(); lineTick(); }
  addEventListener('scroll', tick, { passive: true });
  addEventListener('resize', tick);
  addEventListener('load', tick);
  tick();
})();
