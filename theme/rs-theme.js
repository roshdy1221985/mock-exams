(function(){
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function add(){
    if (!document.querySelector('.rs-bg')) { var b = document.createElement('div'); b.className = 'rs-bg'; b.setAttribute('aria-hidden','true'); document.body.prepend(b); }
    if (!document.querySelector('.rs-sym')) {
      var s = document.createElement('div'); s.className = 'rs-sym'; s.setAttribute('aria-hidden','true'); document.body.prepend(s);
      if (!reduce) {
        var SY = [['س<sup>٢</sup>'],['π'],['√',1],['∑',1],['ص'],['٪'],['÷'],['جا'],['ءص'],['∞'],['أ<sup>٢</sup>'],['لط']];
        s.innerHTML = SY.map(function(x,k){return '<i class="'+(x[1]?'m':'')+'" style="left:'+(k*8.3+Math.random()*4).toFixed(1)+'%;font-size:'+(26+(k%4)*8)+'px;animation-duration:'+(18+(k%5)*4)+'s;animation-delay:-'+(k*3.1).toFixed(1)+'s">'+x[0]+'</i>';}).join('');
      }
    }
  }
  window.RS_WAVE = function(fill){ return '<svg class="rs-wave" viewBox="0 0 400 30" preserveAspectRatio="none" aria-hidden="true"><path d="M0 30V16C90 32 170 4 260 12S360 24 400 10V30Z" fill="'+(fill||'#eef4ff')+'"/><path class="ln" d="M0 16C90 32 170 4 260 12S360 24 400 10" fill="none" stroke="#e7b443" stroke-width="3"/></svg>'; };
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
})();
