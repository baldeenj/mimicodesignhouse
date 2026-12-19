/* Vlogs: a 3D ring of vertical cards. Drag, scroll sideways, arrows or click a side card to spin; click the front card to play.
   Without JS the cards are an ordinary wrapped grid of links. */
(function(){
  var sec = document.getElementById('ringSec'), ring = document.getElementById('ring'), wrap = document.getElementById('ringWrap');
  if (!sec || !ring || !wrap) return;
  var cards = [].slice.call(ring.querySelectorAll('.rc')), n = cards.length;
  if (n < 2) return;
  var tag = document.getElementById('rTag'), title = document.getElementById('rTitle'), open = document.getElementById('rOpen');
  var step = 360 / n, W = 0, R = 0, ang = 0, cur = -1, dragging = false, sx = 0, sa = 0, moved = 0;

  function layout(){
    var vw = innerWidth;
    W = Math.min(290, Math.round(vw * 0.62));
    var H = Math.round(W * 16 / 9);
    sec.style.setProperty('--rw', W + 'px');
    sec.style.setProperty('--rh', H + 'px');
    R = Math.round((W / 2 + 40) / Math.tan(Math.PI / n));
    cards.forEach(function(c, i){ c.style.transform = 'rotateY(' + (i * step) + 'deg) translateZ(' + R + 'px)'; });
    set(ang, true);
  }
  function stopPlayers(except){
    cards.forEach(function(c){ if (c !== except) { var f = c.querySelector('iframe'); if (f) f.remove(); } });
  }
  function set(a, anim){
    ring.classList.toggle('drag', !anim);
    ring.style.transform = 'translateZ(' + (-R) + 'px) rotateY(' + (-a) + 'deg)';
    var idx = ((Math.round(a / step) % n) + n) % n;
    if (idx !== cur) {
      cur = idx;
      cards.forEach(function(c, i){ c.classList.toggle('front', i === idx); c.tabIndex = i === idx ? 0 : -1; });
      stopPlayers(cards[idx]);
      var c = cards[idx];
      tag.textContent = c.dataset.meta; title.textContent = c.dataset.title; open.href = c.href;
      if (c.target) { open.target = c.target; open.rel = c.rel; } else { open.removeAttribute('target'); open.removeAttribute('rel'); }
    }
  }
  function snap(k){ ang = Math.round(ang / step + k) * step; set(ang, true); }

  sec.classList.add('ring-on');
  layout();
  addEventListener('resize', layout);

  wrap.addEventListener('pointerdown', function(e){ if (e.button) return; dragging = true; sx = e.clientX; sa = ang; moved = 0; });
  addEventListener('pointermove', function(e){
    if (!dragging) return;
    var dx = e.clientX - sx; moved = Math.max(moved, Math.abs(dx));
    if (moved > 6) { ang = sa - dx * 0.28; set(ang, false); }
  });
  addEventListener('pointerup', function(){ if (!dragging) return; dragging = false; if (moved > 6) snap(0); });
  wrap.addEventListener('wheel', function(e){
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      e.preventDefault(); ang += e.deltaX * 0.12; set(ang, false);
      clearTimeout(wrap._t); wrap._t = setTimeout(function(){ snap(0); }, 140);
    }
  }, { passive: false });

  function play(c){
    if (!c.dataset.video || c.querySelector('iframe')) return;
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/' + c.dataset.video + '?autoplay=1&rel=0&playsinline=1';
    f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.title = c.dataset.title;
    c.appendChild(f); c.classList.add('playing');
  }
  ring.addEventListener('click', function(e){
    var c = e.target.closest('.rc'); if (!c) return;
    if (moved > 6) { e.preventDefault(); moved = 0; return; }
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;           // let modified clicks open the link
    var i = cards.indexOf(c);
    if (i === cur && c.dataset.video) { e.preventDefault(); if (!e.target.closest('iframe')) play(c); }
    else if (i !== cur) { e.preventDefault(); var d = i - cur; if (d > n / 2) d -= n; if (d < -n / 2) d += n; snap(d); }
  });
  ring.addEventListener('focusin', function(e){
    var c = e.target.closest('.rc'); if (!c) return; var i = cards.indexOf(c);
    if (!c.matches(':focus-visible')) return;      // mouse clicks are handled by the click handler
    if (i !== cur) { var d = i - cur; if (d > n / 2) d -= n; if (d < -n / 2) d += n; snap(d); }
  });
  document.getElementById('rPrev').addEventListener('click', function(){ snap(-1); });
  document.getElementById('rNext').addEventListener('click', function(){ snap(1); });
  addEventListener('keydown', function(e){
    var r = wrap.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    if (/input|textarea|select/i.test((e.target.tagName || ''))) return;
    if (e.key === 'ArrowLeft') snap(-1); else if (e.key === 'ArrowRight') snap(1);
  });
})();
