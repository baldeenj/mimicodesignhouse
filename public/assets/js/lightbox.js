/* Click an article image to view it larger in an overlay. Esc, the close button or a click outside closes it. */
(function () {
  var imgs = [].slice.call(document.querySelectorAll('.prose img, img.content-hero'));
  if (!imgs.length) return;
  var ov, big, cap, closeBtn, last, zoomed = false;

  function build() {
    ov = document.createElement('div');
    ov.className = 'lb';
    ov.setAttribute('role', 'dialog');
    ov.setAttribute('aria-modal', 'true');
    ov.setAttribute('aria-label', 'Image viewer');
    ov.hidden = true;
    ov.innerHTML = '<button type="button" class="lb-x" aria-label="Close image">&times;</button>' +
      '<div class="lb-stage"><img class="lb-img" alt=""></div><p class="lb-cap"></p>' +
      '<p class="lb-hint">Click the image to zoom. Press Esc to close.</p>';
    document.body.appendChild(ov);
    big = ov.querySelector('.lb-img'); cap = ov.querySelector('.lb-cap'); closeBtn = ov.querySelector('.lb-x');
    closeBtn.addEventListener('click', close);
    ov.addEventListener('click', function (e) { if (e.target === ov || e.target.classList.contains('lb-stage')) close(); });
    big.addEventListener('click', function () { zoomed = !zoomed; ov.classList.toggle('zoomed', zoomed); });
    document.addEventListener('keydown', function (e) {
      if (ov.hidden) return;
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') { e.preventDefault(); closeBtn.focus(); }   // keep focus inside the dialog
    });
  }

  function open(img) {
    if (!ov) build();
    last = img;
    zoomed = false; ov.classList.remove('zoomed');
    big.src = img.currentSrc || img.src;
    big.alt = img.alt || '';
    var fig = img.closest('figure'), fc = fig && fig.querySelector('figcaption');
    cap.textContent = fc ? fc.textContent.trim() : (img.alt || '');
    cap.hidden = !cap.textContent;
    ov.hidden = false;
    document.documentElement.classList.add('lb-open');
    closeBtn.focus();
  }

  function close() {
    ov.hidden = true;
    document.documentElement.classList.remove('lb-open');
    if (last) last.focus();
  }

  imgs.forEach(function (img) {
    img.classList.add('lb-trigger');
    img.setAttribute('tabindex', '0');
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', (img.alt ? img.alt + '. ' : '') + 'Open larger image');
    img.addEventListener('click', function () { open(img); });
    img.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(img); }
    });
  });
})();
