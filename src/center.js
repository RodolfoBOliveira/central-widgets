// Centragem automática: mede o desenho de cada SVG e ajusta o viewBox para o centro do desenho ser sempre o centro do ícone.
// Vigia a página, por isso ícones novos ou alterados também são centrados. data-center="x y" fixa um centro ótico (ex.: play).
(()=>{const S='http://www.w3.org/2000/svg',box=document.createElementNS(S,'svg'),memo=new Map();
box.dataset.measure='';box.setAttribute('style','position:absolute;width:24px;height:24px;visibility:hidden;pointer-events:none;left:-99px;top:0');
document.body.append(box);
function center(svg){if(svg===box||svg.closest('[data-measure]'))return;
 const size=(svg.dataset.vb||(svg.dataset.vb=svg.getAttribute('viewBox')||'0 0 24 24')).split(' ')[2]*1;
 let c=svg.dataset.center?.split(' ').map(Number);
 if(!c){const key=svg.innerHTML;c=memo.get(key);if(!c){box.innerHTML=key;const b=box.getBBox();box.innerHTML='';if(!b.width&&!b.height)return;c=[b.x+b.width/2,b.y+b.height/2];memo.set(key,c)}}
 svg.setAttribute('viewBox',[c[0]-size/2,c[1]-size/2,size,size].join(' '))}
const glyph=p=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${p}"/></svg>`;
for(const [id,p] of [['menu','M5 12h.01M12 12h.01M19 12h.01'],['prev','M15 5l-7 7 7 7'],['next','M9 5l7 7-7 7']]){const b=document.getElementById(id);if(b)b.innerHTML=glyph(p)}
document.querySelectorAll('svg').forEach(center);
new MutationObserver(l=>{const todo=new Set();
 for(const m of l){const own=m.target.closest?.('svg');if(own)todo.add(own);
  for(const n of m.addedNodes)if(n.nodeType===1){if(n.matches('svg'))todo.add(n);n.querySelectorAll('svg').forEach(s=>todo.add(s))}}
 todo.forEach(center)}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['d','data-center']})})();
