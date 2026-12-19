/* Home: Vlogs player. Progressive: without JS the rows and episodes are plain links. */
(function(){
  // Vlogs: pick an episode, press play to watch in place
  var vp = document.getElementById('vlogPlayer'); if (!vp) return;
  var stage = document.getElementById('vpStage'), tag = document.getElementById('vpTag'), title = document.getElementById('vpTitle');
  var eps = [].slice.call(vp.querySelectorAll('.vp-ep'));
  function thumb(id){ return 'https://img.youtube.com/vi/'+id+'/hqdefault.jpg'; }
  function play(id, name){
    var f = document.createElement('iframe');
    f.src = 'https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0';
    f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.title = name;
    stage.appendChild(f);
  }
  function show(a){
    var id = a.dataset.video, name = a.dataset.title;
    eps.forEach(function(e){ e.classList.toggle('on', e===a); });
    stage.innerHTML = '<img class="vp-bg" alt="" src="'+thumb(id)+'"><img class="vp-fg" alt="" src="'+thumb(id)+'"><a class="vp-go" href="'+a.href+'" aria-label="Play"><i><svg width="30" height="30" viewBox="0 0 24 24" fill="#181818" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg></i></a>';
    stage.querySelector('.vp-go').setAttribute('aria-label','Play '+name);
    stage.querySelector('.vp-go').addEventListener('click', function(e){ if (e.metaKey||e.ctrlKey||e.shiftKey) return; e.preventDefault(); play(id, name); });
    tag.textContent = a.dataset.ep; title.textContent = name;
  }
  eps.forEach(function(a){
    if (!a.dataset.video) return;
    a.addEventListener('click', function(e){ if (e.metaKey||e.ctrlKey||e.shiftKey||e.button) return; e.preventDefault(); show(a); });
  });
  var first = eps[0];
  if (first && first.dataset.video) {
    var go = document.getElementById('vpGo');
    if (go) go.addEventListener('click', function(e){ if (e.metaKey||e.ctrlKey||e.shiftKey) return; e.preventDefault(); play(first.dataset.video, first.dataset.title); });
  }
})();
