/* Home hero: a dot grid and the Mimico mark drawn as particles. Dots near the cursor are
   pushed aside and brighten; the mark's particles scatter and drift back; click for a burst; rest the cursor and it pulses every 5 seconds until it moves again.
   Touch: drag a finger to push the dots, tap for a pulse. Static (no animation) for reduced motion; idles when off-screen. */
(function () {
  var hero = document.querySelector('.hero-sec');
  var art = hero && hero.querySelector('.hero-art');
  if (!hero) return;
  var live = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;

  var AMBER = [242, 169, 59], BLUE = [126, 166, 245], WHITE = [253, 253, 252];
  var mix = function (a, b, t) { return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(',') + ')'; };

  var cv = document.createElement('canvas');
  cv.className = 'hero-cv'; cv.setAttribute('aria-hidden', 'true');
  hero.insertBefore(cv, hero.querySelector('.wrap'));
  var ctx = cv.getContext('2d');
  var W = 0, H = 0, dpr = 1, GAP = 26, R = 150;
  var dots = [], parts = [], mx = -9999, my = -9999, on = false, ripples = [], visible = true, raf = 0, time = 0, lastMove = 0, lastPulse = 0, SPEED = 9, EVERY = 5000;

  // soft gold glow sprite for the amber particles, drawn additively
  var GL = 20, sprite = document.createElement('canvas'); sprite.width = sprite.height = GL;
  (function () {
    var g = sprite.getContext('2d'), gr = g.createRadialGradient(GL / 2, GL / 2, 0, GL / 2, GL / 2, GL / 2);
    gr.addColorStop(0, 'rgba(255,190,90,.32)'); gr.addColorStop(.4, 'rgba(242,169,59,.10)'); gr.addColorStop(1, 'rgba(242,169,59,0)');
    g.fillStyle = gr; g.fillRect(0, 0, GL, GL);
  })();

  var P_AMBER = new Path2D('M11 66.56L30 85.56L89 26.56V96.78H11Z');
  var P_OUT = new Path2D('M0 40L30 70L100 0V15.56L30 85.56L11 66.56V96.78H89V42.12L100 31.12V107.78H0Z');

  function layout() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = hero.clientWidth; H = hero.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    dots = [];
    for (var y = GAP / 2; y < H; y += GAP) for (var x = GAP / 2; x < W; x += GAP) dots.push({ hx: x, hy: y, ox: 0, oy: 0, vx: 0, vy: 0, g: 0 });
    parts = [];
    if (art && art.offsetWidth > 0) {
      var hr = hero.getBoundingClientRect(), ar = art.getBoundingClientRect();
      var S = Math.round(ar.height), sc = S / 107.78, ox = ar.left - hr.left, oy = ar.top - hr.top;
      var off = document.createElement('canvas'); off.width = S; off.height = S;
      var o = off.getContext('2d', { willReadFrequently: true });
      var step = Math.max(5, Math.round(S / 80));
      var sample = function (path, tag) {
        o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, S, S); o.setTransform(sc, 0, 0, sc, 0, 0); o.fillStyle = '#000'; o.fill(path);
        var d = o.getImageData(0, 0, S, S).data;
        for (var yy = 0; yy < S; yy += step) for (var xx = 0; xx < S; xx += step) {
          if (d[(yy * S + xx) * 4 + 3] > 128) parts.push({ hx: ox + xx, hy: oy + yy, x: ox + xx, y: oy + yy, vx: 0, vy: 0, t: tag, ph: Math.random() * 6.28, sp: 0.25 + Math.random() * 0.5 });
        }
      };
      sample(P_AMBER, 'a'); sample(P_OUT, 'o');
    }
    start();
  }

  // a ring that runs on until it has passed the farthest corner of the hero, so waves reach every edge
  function pulse(x, y) {
    var far = Math.max(Math.hypot(x, y), Math.hypot(W - x, y), Math.hypot(x, H - y), Math.hypot(W - x, H - y));
    if (ripples.length > 10) ripples.shift();
    ripples.push({ x: x, y: y, t: 0, life: Math.ceil((far + 60) / SPEED) });
    lastPulse = performance.now();
  }

  function draw() {
    raf = 0; time += 0.016; ctx.clearRect(0, 0, W, H);
    // cursor resting over the hero: pulse every EVERY ms; any movement or click restarts that timer
    var now = performance.now();
    if (on && now - lastMove >= EVERY && now - lastPulse >= EVERY) pulse(mx, my);
    ripples.forEach(function (r) {
      if (r.t === 0) parts.forEach(function (p) {
        var dx = p.x - r.x, dy = p.y - r.y, d = Math.hypot(dx, dy) || 1, f = Math.max(0, 1 - d / 340) * 22;
        p.vx += dx / d * f; p.vy += dy / d * f;
      });
      r.t++;
    });
    var dotRipples = ripples.filter(function (r) { return r.t < r.life; });
    ripples = dotRipples;
    var busy = on || ripples.length > 0;

    dots.forEach(function (d) {
      var fx = 0, fy = 0, glow = 0;
      if (on) {
        var dx = d.hx - mx, dy = d.hy - my, dist = Math.hypot(dx, dy);
        if (dist < R) { var k = 1 - dist / R, f = k * k * 34; fx += dx / (dist || 1) * f; fy += dy / (dist || 1) * f; glow = Math.max(glow, k); }
      }
      ripples.forEach(function (r) {
        var dx = d.hx - r.x, dy = d.hy - r.y, dist = Math.hypot(dx, dy), w = Math.abs(dist - r.t * SPEED);
        if (w < 46) { var k = (1 - w / 46) * (1 - 0.8 * r.t / r.life); fx += dx / (dist || 1) * k * 30; fy += dy / (dist || 1) * k * 30; glow = Math.max(glow, k); }
      });
      d.vx += (fx - d.ox) * 0.12; d.vy += (fy - d.oy) * 0.12; d.vx *= 0.78; d.vy *= 0.78; d.ox += d.vx; d.oy += d.vy;
      d.g += (glow - d.g) * 0.15;
      if (Math.abs(d.vx) + Math.abs(d.vy) + Math.abs(d.ox) + Math.abs(d.oy) > 0.05 || d.g > 0.01) busy = true;
      ctx.fillStyle = d.g > 0.02 ? mix(WHITE, d.g > 0.55 ? AMBER : BLUE, Math.min(1, d.g * 1.2)) : 'rgba(253,253,252,.17)';
      ctx.globalAlpha = d.g > 0.02 ? 0.35 + d.g * 0.65 : 1;
      ctx.beginPath(); ctx.arc(d.hx + d.ox, d.hy + d.oy, 1.1 + d.g * 2.2, 0, 6.283); ctx.fill();
    });

    parts.forEach(function (p) {
      if (on) {
        var dx = p.x - mx, dy = p.y - my, d = Math.hypot(dx, dy);
        if (d < 120) { var k = 1 - d / 120; p.vx += dx / (d || 1) * k * 2.6; p.vy += dy / (d || 1) * k * 2.6; }
      }
      p.vx += (p.hx - p.x) * 0.045; p.vy += (p.hy - p.y) * 0.045; p.vx *= 0.88; p.vy *= 0.88; p.x += p.vx; p.y += p.vy;
      var disp = Math.hypot(p.x - p.hx, p.y - p.hy), t = Math.min(1, disp / 60);
      var tw = 0;
      if (p.t === 'a') {   // each gold particle twinkles on its own clock: mostly calm, with brief bright flares
        var sn = Math.sin(time * p.sp + p.ph); tw = sn > 0 ? Math.pow(sn, 3) : 0;
        if (!live) tw = (p.ph % 1) < 0.12 ? 0.9 : 0;                 // still frame: a few sparkles
        tw = Math.min(1, tw + t * 0.4);
        if (tw > 0.25) {   // only flaring particles get a halo, so nothing blooms into a solid layer
          ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = tw * 0.32;
          ctx.drawImage(sprite, p.x - GL / 2, p.y - GL / 2);
          ctx.globalCompositeOperation = 'source-over';
        }
      }
      ctx.fillStyle = p.t === 'a' ? mix(AMBER, [255, 206, 108], tw) : mix([150, 180, 235], WHITE, t);
      ctx.globalAlpha = p.t === 'a' ? 0.8 + 0.2 * tw : (live ? 0.8 + 0.2 * Math.sin(time * 1.4 + p.ph) * (1 - t) : 0.9);
      ctx.beginPath(); ctx.arc(p.x, p.y, 1.9 + t * 1.1 + tw * 0.5, 0, 6.283); ctx.fill();
    });
    ctx.globalAlpha = 1;
    if (live && visible) { raf = requestAnimationFrame(draw); }   // the mark shimmers, so keep ticking while visible
  }
  function start() { if (!raf && visible) raf = requestAnimationFrame(draw); }

  if (live) {
    var at = function (cx, cy) { var r = hero.getBoundingClientRect(); mx = cx - r.left; my = cy - r.top; on = true; lastMove = performance.now(); };
    if (mouse) {
      hero.addEventListener('pointermove', function (e) { at(e.clientX, e.clientY); });
      hero.addEventListener('pointerleave', function () { on = false; });
      hero.addEventListener('pointerdown', function (e) { at(e.clientX, e.clientY); pulse(mx, my); });
    } else {
      // touch: drag a finger to push the dots and particles; a tap sends a pulse. Passive listeners, so the page still scrolls.
      var sx = 0, sy = 0, moved = false;
      hero.addEventListener('touchstart', function (e) { var t = e.touches[0]; sx = t.clientX; sy = t.clientY; moved = false; at(t.clientX, t.clientY); start(); }, { passive: true });
      hero.addEventListener('touchmove', function (e) { var t = e.touches[0]; if (Math.hypot(t.clientX - sx, t.clientY - sy) > 10) moved = true; at(t.clientX, t.clientY); }, { passive: true });
      hero.addEventListener('touchend', function () { if (!moved) pulse(mx, my); on = false; }, { passive: true });
      hero.addEventListener('touchcancel', function () { on = false; }, { passive: true });
    }
    new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) start(); }).observe(hero);
  }
  var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(layout, 150); });
  addEventListener('load', layout);
  layout();
})();
