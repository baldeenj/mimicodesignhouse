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
          im.style.transform = 'translateY(' + (-l * d * 0.7) + 'px)';
        }
      });
      if (cnt) cnt.textContent = String(k + 1).padStart(2, '0') + ' / ' + String(n).padStart(2, '0');
      if (fill) fill.style.width = (p * 100) + '%';
    };
  });

  // screenshot windows pan slowly while they pass through the viewport
  var wins = $$('.cine-win .vp img');
  function pan() {
    wins.forEach(function (img) {
      var vp = img.parentElement, r = vp.getBoundingClientRect(), vh = innerHeight;
      var p = clamp((vh - r.top) / (vh + r.height)), d = Math.max(0, img.offsetHeight - vp.clientHeight);
      img.style.transform = 'translateY(' + (-p * d * 0.7) + 'px)';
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

  function tick() { stmTick(); pins.forEach(function (f) { f(); }); if (!reduce) pan(); progTick(); }
  addEventListener('scroll', tick, { passive: true });
  addEventListener('resize', tick);
  addEventListener('load', tick);
  tick();
})();
