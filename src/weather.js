// Tema e efeitos do tempo. A cor vem sempre do estado do tempo.
const Sky=(()=>{
const cloud='<path d="M7 18h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z"/>',up='<path d="M7 15h10a4 4 0 0 0 0-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 15z"/>';
const T={
 sun:{color:'#ffb020',fx:['sun'],icon:'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>'},
 night:{color:'#6f7bff',fx:['stars'],icon:'<path d="M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z"/>'},
 partly:{color:'#f2b45a',fx:['sun','cloud'],icon:'<path d="M9.500 3v1.500M3.500 9H5M5.300 4.800l1 1M14 4.800l-1 1M6.300 11.500A3.800 3.800 0 1 1 13 7.700"/><path d="M9 20h8.500a3.500 3.500 0 0 0 0-7 5.200 5.200 0 0 0-10 1.300A2.900 2.900 0 0 0 9 20z"/>'},
 partlyNight:{color:'#7c86d8',fx:['stars','cloud'],icon:'<path d="M9 20h8.500a3.500 3.500 0 0 0 0-7 5.200 5.200 0 0 0-10 1.300A2.900 2.900 0 0 0 9 20z"/><path d="M5 12.500A5 5 0 0 1 9 4a4.500 4.500 0 0 0 4.500 4"/>'},
 cloudy:{color:'#8fa3bd',fx:['cloud'],icon:cloud},
 fog:{color:'#a9b4c0',fx:['fog'],icon:up+'<path d="M5 18.500h14M8 21.500h8"/>'},
 drizzle:{color:'#4fb3e8',fx:['rain'],n:22,icon:up+'<path d="M9 18l-.5 1.500M15 18l-.5 1.500"/>'},
 rain:{color:'#2f7df6',fx:['rain'],n:60,icon:up+'<path d="M8.500 18l-1.200 3M12.500 18l-1.200 3M16.500 18l-1.200 3"/>'},
 snow:{color:'#d6ecff',fx:['snow'],icon:up+'<path d="M8 18.500h.01M12 21h.01M16 18.500h.01"/>'},
 storm:{color:'#a259ff',fx:['rain','bolt'],n:70,icon:up+'<path d="M13 13l-3 4.500h3.500L11 22"/>'}};
const name=(c,day=true)=>c===0?(day?'sun':'night'):c<3?(day?'partly':'partlyNight'):c===3?'cloudy':c<50?'fog':c<58?'drizzle':c<70?'rain':c<80?'snow':c<83?'rain':c<90?'snow':'storm';
const R=(a,b)=>a+Math.random()*(b-a),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
let cv,g,w,h,u,now='',wind=0,P=[],bits=[],hero=null,flash=0,next=0,prev=0,seenHero=0,raf;
const drop=y=>({t:'rain',x:R(-10,110),y:y??R(-20,100),v:R(95,150),l:R(4,8)}),flake=y=>({t:'snow',x:R(0,100),y:y??R(-10,100),v:R(6,13),r:R(.6,1.5),a:R(0,6)});
function fill(){const t=T[now];P=[];bits=[];flash=0;next=R(2,5);if(!t)return;
 for(const f of t.fx){
  if(f==='sun')for(let i=0;i<16;i++)P.push({t:'mote',x:R(0,100),y:R(0,100),v:R(1.5,4),r:R(.4,1.1),a:R(0,6)});
  if(f==='stars')for(let i=0;i<38;i++)P.push({t:'star',x:R(3,97),y:R(3,80),r:R(.25,.75),a:R(0,6),s:R(.6,1.8)});
  if(f==='cloud')for(let i=0;i<5;i++)P.push({t:'cloud',x:R(-10,110),y:R(8,75),r:R(11,19),v:R(1.5,3.5)});
  if(f==='fog')for(let i=0;i<7;i++)P.push({t:'fog',x:R(0,100),y:10+i*13,v:R(2,5)*(i%2?1:-1),r:R(35,55)});
  if(f==='rain')for(let i=0;i<t.n;i++)P.push(drop());
  if(f==='snow')for(let i=0;i<42;i++)P.push(flake())}}
function resize(){const d=devicePixelRatio||1,r=cv.getBoundingClientRect();w=r.width;h=r.height;u=Math.min(w,h)/100;cv.width=w*d;cv.height=h*d;g.setTransform(d*w/100,0,0,d*h/100,0,0)}
function findHero(){const e=document.querySelector('.s.on .hero');if(!e){hero=null;return}const a=cv.getBoundingClientRect(),b=e.getBoundingClientRect();
 hero={x:(b.x+b.width/2-a.x)/w*100,y:(b.y+b.height/2-a.y)/h*100,r:b.width/2/w*100}}
const hits=(x,y)=>hero&&y<hero.y&&(x-hero.x)**2+(y-hero.y)**2<hero.r**2;
const soft=(x,y,rx,c,a)=>{const q=g.createRadialGradient(x,y,0,x,y,rx);q.addColorStop(0,c+a+')');q.addColorStop(1,c+'0)');g.fillStyle=q;g.beginPath();g.arc(x,y,rx,0,7);g.fill()};
function step(dt,time){g.clearRect(0,0,100,100);const t=T[now];if(!t)return;const slant=Math.max(-.5,Math.min(.5,wind/70));
 if(t.fx.includes('sun')){g.save();g.translate(88,8);g.rotate(time*.05);for(let i=0;i<12;i++){g.rotate(Math.PI/6);const q=g.createLinearGradient(0,0,95,0);q.addColorStop(0,'rgba(255,205,110,.20)');q.addColorStop(1,'rgba(255,205,110,0)');g.fillStyle=q;g.beginPath();g.moveTo(0,0);g.lineTo(95,-7);g.lineTo(95,7);g.fill()}g.restore();soft(88,8,34+Math.sin(time)*2,'rgba(255,200,90,','.55')}
 for(const p of P){
  if(p.t==='mote'){p.y-=p.v*dt;p.x+=Math.sin(time+p.a)*.03;if(p.y<-2){p.y=102;p.x=R(0,100)}g.fillStyle=`rgba(255,226,150,${.35+.3*Math.sin(time*1.5+p.a)})`;g.beginPath();g.arc(p.x,p.y,p.r,0,7);g.fill()}
  else if(p.t==='star'){g.fillStyle=`rgba(255,255,255,${.35+.6*Math.abs(Math.sin(time*p.s+p.a))})`;g.beginPath();g.arc(p.x,p.y,p.r,0,7);g.fill()}
  else if(p.t==='cloud'){p.x+=(p.v+Math.abs(wind)*.08)*dt;if(p.x>130)p.x=-30;for(const [x,y,r] of [[0,0,1],[-.8,.25,.7],[.85,.2,.75]])soft(p.x+x*p.r,p.y+y*p.r,p.r*r,'rgba(214,224,240,','.17')}
  else if(p.t==='fog'){p.x+=p.v*dt;if(p.x>150)p.x=-50;if(p.x<-50)p.x=150;g.save();g.translate(p.x,p.y);g.scale(1,.16);soft(0,0,p.r,'rgba(220,228,236,','.3');g.restore()}
  else if(p.t==='rain'){p.y+=p.v*dt;p.x+=p.v*slant*dt;const hit=hits(p.x,p.y);
   if(hit||p.y>100){if(bits.length<90)for(let i=0;i<(hit?3:1);i++)bits.push({x:p.x,y:Math.min(p.y,99),vx:R(-14,14),vy:R(-26,-10),life:.35});Object.assign(p,drop(R(-20,0)))}
   else{g.strokeStyle='rgba(170,210,255,.55)';g.lineWidth=.55;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-p.l*slant,p.y-p.l);g.stroke()}}
  else if(p.t==='snow'){if(p.rest>0){p.rest-=dt;if(p.rest<=0)Object.assign(p,flake(R(-10,0)),{rest:0})}
   else{p.y+=p.v*dt;p.x+=(Math.sin(time+p.a)*3+slant*14)*dt;if(hits(p.x,p.y))p.rest=R(1.5,4);else if(p.y>102||p.x<-5||p.x>105)Object.assign(p,flake(R(-10,0)))}
   g.fillStyle=`rgba(255,255,255,${p.rest>0?Math.min(.9,p.rest):.85})`;g.beginPath();g.arc(p.x,p.y,p.r,0,7);g.fill()}}
 for(const b of bits){b.life-=dt;b.vy+=90*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;g.fillStyle=`rgba(190,222,255,${Math.max(0,b.life*2)})`;g.beginPath();g.arc(b.x,b.y,.5,0,7);g.fill()}bits=bits.filter(b=>b.life>0);
 next-=dt;
 if(t.fx.includes('bolt')){if(next<=0){flash=1;next=R(6,13);step.path=[[R(20,80),0]];while(step.path.at(-1)[1]<62){const l=step.path.at(-1);step.path.push([l[0]+R(-9,9),l[1]+R(6,12)])}}
  if(flash>0){flash-=dt*1.6;const a=Math.max(0,flash);g.fillStyle=`rgba(200,175,255,${a*.16})`;g.fillRect(0,0,100,100);g.strokeStyle=`rgba(240,230,255,${a})`;g.lineWidth=.9;g.lineJoin='round';g.beginPath();step.path.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}}
 if(now==='night'){if(next<=0){step.star={x:R(5,55),y:R(4,25),l:.9};next=R(7,15)}const s=step.star;if(s?.l>0){s.l-=dt;s.x+=60*dt;s.y+=24*dt;const q=g.createLinearGradient(s.x,s.y,s.x-16,s.y-6.4);q.addColorStop(0,`rgba(255,255,255,${s.l})`);q.addColorStop(1,'rgba(255,255,255,0)');g.strokeStyle=q;g.lineWidth=.7;g.beginPath();g.moveTo(s.x,s.y);g.lineTo(s.x-16,s.y-6.4);g.stroke()}}}
// 30 imagens por segundo chegam e poupam o PC
function loop(ms){raf=requestAnimationFrame(loop);if(ms-prev<32)return;const dt=Math.min(.08,(ms-prev)/1000);prev=ms;if(ms-seenHero>700){findHero();seenHero=ms}step(dt,ms/1000)}
function show(n,wnd=0,on=true){if(!cv){cv=document.createElement('canvas');cv.id='fx';document.querySelector('main').prepend(cv);g=cv.getContext('2d');addEventListener('resize',resize)}
 wind=wnd;const want=on?n:'';if(want===now)return;now=want;cancelAnimationFrame(raf);resize();fill();if(!now){g.clearRect(0,0,100,100);return}
 if(calm){step(.01,1);return}prev=0;seenHero=0;raf=requestAnimationFrame(loop)}
return {T,name,show}})();
