// Migalha: regras do jogo e gravação. As regras recebem sempre a hora; tudo é calculado a partir das horas guardadas,
// por isso o forno e a despensa avançam com a app fechada e não há temporizadores aqui.
const fs=require('fs'),path=require('path'),CONFIG=require('./bakery-config.js');

function rules(C=CONFIG,fast=false,rand=Math.random){
 const ms=s=>s*1000/(fast?C.fastFactor:1),I=C.ingredients,P=C.products,U=C.upgrades;
 // Valores com as melhorias já compradas
 const cap=(s,k)=>Math.round(I[k].max*(1+U.pantry.room*s.up.pantry)),every=(s,k)=>ms(I[k].every)*(1-U.pantry.faster*s.up.pantry),bakeTime=(s,p)=>ms(P[p].time)*(1-U.oven.faster*s.up.oven);
 const known=(list=[])=>Object.keys(P).filter(p=>!P[p].unlock||list.includes(p));
 const fresh=now=>({v:1,seen:now,xp:0,up:Object.fromEntries(Object.keys(U).map(k=>[k,0])),coins:C.start.coins,slots:C.start.slots,recipes:known(),queue:[],order:null,orderAt:now,
  stock:Object.fromEntries(Object.keys(I).map(k=>[k,{n:I[k].start,t:now}])),
  tray:Object.fromEntries(Object.keys(P).map(k=>[k,0]))});
 // Aproveita o que for válido numa gravação; null se não for uma gravação do jogo
 function clean(s,now){const num=(v,min,max,or)=>Number.isFinite(v)?Math.min(max,Math.max(min,v)):or,int=(...a)=>Math.floor(num(...a));
  if(!s||s.v!==1||!Array.isArray(s.queue)||!Number.isFinite(s.seen))return null;
  const f=fresh(now),recipes=known(Array.isArray(s.recipes)?s.recipes:[]);
  const up=Object.fromEntries(Object.keys(U).map(k=>[k,int(s.up?.[k],0,U[k].prices.length,0)]));
  const asked=Object.entries(Object(s.order)).filter(([p,n])=>recipes.includes(p)&&Number.isInteger(n)&&n>0&&n<=C.orders.max);
  return {v:1,seen:s.seen,xp:int(s.xp,0,1e6,0),up,coins:int(s.coins,0,1e9,f.coins),slots:int(s.slots,C.start.slots,C.slot.max,f.slots),recipes,
   order:asked.length?Object.fromEntries(asked):null,orderAt:num(s.orderAt,0,s.seen+ms(C.orders.refused),s.seen),
   queue:s.queue.filter(q=>q&&Object.hasOwn(P,q.p)&&Number.isFinite(q.start)&&Number.isFinite(q.end)).slice(0,C.slot.max).map(({p,start,end})=>({p,start,end})),
   stock:Object.fromEntries(Object.keys(I).map(k=>[k,{n:int(s.stock?.[k]?.n,0,cap({up},k),I[k].start),t:num(s.stock?.[k]?.t,0,s.seen,s.seen)}])),
   tray:Object.fromEntries(Object.keys(P).map(k=>[k,int(s.tray?.[k],0,1e6,0)]))}}
 // Põe a despensa em dia. Se o relógio andou para trás, desloca as horas: o tempo que falta mantém-se
 function advance(s,now){const back=now-s.seen;
  if(back<0){for(const q of s.queue){q.start+=back;q.end+=back}for(const k in s.stock)s.stock[k].t+=back;s.orderAt+=back}
  for(const k in I){const x=s.stock[k],each=every(s,k),max=cap(s,k),got=Math.max(0,Math.floor((now-x.t)/each));
   x.n=Math.min(max,x.n+got);x.t=x.n>=max?now:x.t+got*each}
  if(!s.order&&now>=s.orderAt)s.order=client(s);
  s.seen=now;return s}
 // Novo cliente: pede 1 ou 2 produtos que já sabes fazer; os pedidos crescem com o nível
 function client(s){const n=level(s.xp).n,O=C.orders,pick=l=>l[Math.floor(rand()*l.length)];
  const total=Math.min(O.max,O.min+Math.floor((n-1)/O.every)),a=pick(s.recipes),b=pick(s.recipes.filter(p=>p!==a));
  const second=b&&rand()<.6?1+Math.floor(rand()*(total-1)):0;return second?{[a]:total-second,[b]:second}:{[a]:total}}
 // O que o cliente dá; as moedas são arredondadas a 5
 function pay(order){let coins=0,xp=0;for(const p in order){coins+=P[p].price*order[p];xp+=P[p].xp*order[p]}
  return {coins:Math.round(coins*C.orders.bonus/5)*5,xp:Math.ceil(xp*C.orders.xp)}}
 // Soma experiência e dá as moedas de cada nível novo
 function learnt(s,xp){const old=level(s.xp).n;s.xp+=xp;for(let n=old+1;n<=level(s.xp).n;n++)s.coins+=n*C.levels.reward}
 // Nível atual, experiência já feita nele e a que falta para o completar
 function level(xp){let n=1;while(xp>=n*C.levels.step){xp-=n*C.levels.step;n++}return {n,xp,need:n*C.levels.step}}
 const ready=(s,now)=>s.queue.filter(q=>q.end<=now);
 const can=(s,p)=>Object.entries(P[p].needs).every(([k,n])=>s.stock[k].n>=n);
 // Cada ação devolve true se mudou alguma coisa
 const act={
  sync:()=>false,
  bake(s,now,p){if(!s.recipes.includes(p)||s.queue.length>=s.slots||!can(s,p))return false;
   for(const k in P[p].needs)s.stock[k].n-=P[p].needs[k];
   const start=Math.max(now,...s.queue.map(q=>q.end));s.queue.push({p,start,end:start+bakeTime(s,p)});return true},
  collect(s,now){const r=ready(s,now);if(!r.length)return false;
   for(const q of r)s.tray[q.p]++;learnt(s,r.reduce((t,q)=>t+P[q.p].xp,0));
   s.queue=s.queue.filter(q=>q.end>now);return true},
  // Vende o que sobra: o que o cliente pediu fica guardado
  sell(s){let sum=0;for(const p in P){const extra=Math.max(0,s.tray[p]-(s.order?.[p]||0));sum+=extra*P[p].price;s.tray[p]-=extra}s.coins+=sum;return sum>0},
  deliver(s,now){if(!s.order||Object.keys(s.order).some(p=>s.tray[p]<s.order[p]))return false;
   const {coins,xp}=pay(s.order);for(const p in s.order)s.tray[p]-=s.order[p];s.order=null;s.orderAt=now+ms(C.orders.wait);s.coins+=coins;learnt(s,xp);return true},
  refuse(s,now){if(!s.order)return false;s.order=null;s.orderAt=now+ms(C.orders.refused);return true},
  // Só a próxima receita da lista está à venda
  learn(s,now,p){const next=Object.keys(P).find(k=>!s.recipes.includes(k));
   if(!next||p!==next||s.coins<P[p].unlock||level(s.xp).n<(P[p].level||1))return false;s.coins-=P[p].unlock;s.recipes.push(p);return true},
  upgrade(s,now,k){if(!Object.hasOwn(U,k))return false;const i=s.up[k],price=U[k].prices[i];
   if(price===undefined||s.coins<price||level(s.xp).n<U[k].levels[i])return false;s.coins-=price;s.up[k]++;return true},
  slot(s){if(s.slots>=C.slot.max||s.coins<C.slot.price)return false;s.coins-=C.slot.price;s.slots++;return true}};
 // O que a página precisa de saber para desenhar, com os tempos já em milissegundos
 const info=s=>({slot:C.slot,products:Object.fromEntries(Object.entries(P).map(([k,p])=>[k,{needs:p.needs,price:p.price,unlock:p.unlock||0,level:p.level||1,time:bakeTime(s,k)}])),
  ingredients:Object.fromEntries(Object.entries(I).map(([k])=>[k,{max:cap(s,k),every:every(s,k)}])),
  upgrades:Object.fromEntries(Object.entries(U).map(([k,u])=>[k,{price:u.prices[s.up[k]],level:u.levels[s.up[k]]}]).filter(([,u])=>u.price!==undefined))});
 const run=(s,op,arg,now)=>{advance(s,now);return Object.hasOwn(act,op)&&act[op](s,now,arg)};
 return {fresh,clean,advance,run,level,pay,info}}

// Grava num ficheiro temporário e troca o nome, para uma falha a meio não estragar o progresso
function store(file){return {
 load(R,now){let raw;try{raw=fs.readFileSync(file,'utf8')}catch{return R.fresh(now)}
  let s=null;try{s=R.clean(JSON.parse(raw),now)}catch{}
  if(!s){try{fs.copyFileSync(file,file+'.bad')}catch{}s=R.fresh(now)}return s},
 backup(){try{fs.copyFileSync(file,file+'.old')}catch{}},
 save(s){fs.writeFileSync(file+'.tmp',JSON.stringify(s));fs.renameSync(file+'.tmp',file)}}}

// Liga o jogo à app. O modo rápido tem gravação própria
function serve(cfg,fast){const {app,ipcMain,BrowserWindow}=require('electron');let R,disk,s;
 const open=now=>{if(!s){R=rules(CONFIG,fast);disk=store(path.join(app.getPath('userData'),fast?'bakery-fast.json':'bakery.json'));s=disk.load(R,now)}};
 ipcMain.handle('bakery',(e,op,arg)=>{const now=Date.now();open(now);
  const before=s.order,done=R.run(s,op,arg,now);if(done||s.order!==before)try{disk.save(s)}catch(x){console.error('Migalha: não foi possível gravar',x.message)}
  const c=cfg();return {done,s,pay:s.order&&R.pay(s.order),level:R.level(s.xp),reward:CONFIG.levels.reward,info:R.info(s),fast,lang:c.lang||'pt',fx:c.bakery.fx!==false,sound:!!c.bakery.sound,
   // Uma janela criada escondida diz à página que está visível; aqui sabe-se a verdade
   shown:!!BrowserWindow.fromWebContents(e.sender)?.isVisible()}});
 // Recomeça do zero; o progresso anterior fica em .old
 return {reset(){const now=Date.now();open(now);disk.backup();s=R.fresh(now);disk.save(s)}}}
module.exports=Object.assign(serve,{rules,store});
