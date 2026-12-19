/* Articles: pick a topic, the page recolours and the cards are dealt out again. Without JS every card simply shows. */
(function(){
  var sec = document.getElementById('dealSec'), grid = document.getElementById('dealGrid'),
      chips = document.getElementById('dealChips'), count = document.getElementById('dealCount');
  if (!sec || !grid || !chips) return;
  var cols = ['#2456C7','#B3361F','#1F7A5C','#7A3FB0','#8F5A06','#0F6E8C','#A12A5E'];
  var cards = [].slice.call(grid.querySelectorAll('.dl-card'));
  var btns = [].slice.call(chips.querySelectorAll('.chip'));
  sec.classList.add('deal-js');

  function show(tag, ci){
    sec.style.setProperty('--c', cols[ci % cols.length]);
    var n = 0;
    cards.forEach(function(c){
      var on = !tag || c.dataset.tag === tag;
      c.hidden = !on;
      c.classList.remove('dealt'); c.style.removeProperty('--i');
      if (on) { c.style.setProperty('--i', Math.min(n, 14)); n++; }
    });
    void grid.offsetWidth;                      // restart the deal animation
    cards.forEach(function(c){ if (!c.hidden) c.classList.add('dealt'); });
    count.textContent = (tag ? tag + ': ' : '') + n + (n === 1 ? ' article' : ' articles');
  }
  chips.addEventListener('click', function(e){
    var b = e.target.closest('.chip'); if (!b) return;
    btns.forEach(function(x){ x.classList.toggle('on', x === b); });
    show(b.dataset.t, btns.indexOf(b));
  });
  show('', 0);
})();
