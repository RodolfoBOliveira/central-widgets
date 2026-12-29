// Setas de mudar de página: com o rato em cima, a rodinha enche e, ao completar, a página muda.
// go(passo) recebe -1 ou 1; ms é o tempo de cada volta. O desenho está em widget.css (.timer).
function arrows(go,ms=600){for(const [id,step] of [['prev',-1],['next',1]]){const b=document.getElementById(id);let last=0;
 b.insertAdjacentHTML('afterbegin','<svg class="timer" viewBox="0 0 36 36"><circle cx="18" cy="18" r="16"/></svg>');
 b.style.setProperty('--hold',ms+'ms');const ring=b.querySelector('circle');
 ring.addEventListener('animationiteration',()=>{last=Date.now();go(step)});
 b.onclick=()=>{if(Date.now()-last>300)go(step);ring.getAnimations().forEach(a=>a.currentTime=0)}}}
