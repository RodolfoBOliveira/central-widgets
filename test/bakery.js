// Regras da Migalha: node test/bakery.js
const test=require('node:test'),eq=require('node:assert').strictEqual,fs=require('fs'),os=require('os'),path=require('path');
const {rules,store}=require('../src/bakery.js'),C=require('../src/bakery-config.js');
const R=rules(),T0=1.8e12,MIN=6e4,H=60*MIN,I=C.ingredients,B=C.products.bread,K=C.products.cornbread,BT=B.time*1e3,KT=K.time*1e3,W=I.wheat.every*1e3;
// Sem cliente, para as outras regras não dependerem da encomenda que calhar
const game=o=>Object.assign(R.fresh(T0),{orderAt:Infinity},o);

test('cozer gasta ingredientes e a fila coze um de cada vez',()=>{const s=game();
 eq(R.run(s,'bake','bread',T0),true);eq(R.run(s,'bake','cornbread',T0+1e3),true);
 eq(s.stock.wheat.n,I.wheat.start-3);eq(s.stock.corn.n,0);eq(s.stock.egg.n,0);
 eq(s.queue[0].end,T0+BT);eq(s.queue[1].start,T0+BT);eq(s.queue[1].end,T0+BT+KT)});
test('fila cheia, produto desconhecido e falta de ingredientes não gastam nada',()=>{const s=game();
 R.run(s,'bake','bread',T0);R.run(s,'bake','bread',T0);s.stock.wheat.n=9;
 eq(R.run(s,'bake','bread',T0),false);eq(s.stock.wheat.n,9);
 const e=game();e.stock.egg.n=1;eq(R.run(e,'bake','cornbread',T0),false);eq(e.stock.corn.n,2);
 for(const p of ['pizza','constructor',undefined])eq(R.run(e,'bake',p,T0),false);eq(R.run(e,'toString',0,T0),false)});
test('só recolhe o que está pronto; vender dá as moedas certas',()=>{const s=game();
 R.run(s,'bake','bread',T0);R.run(s,'bake','cornbread',T0);
 eq(R.run(s,'collect',0,T0+BT-1),false);eq(R.run(s,'collect',0,T0+BT),true);
 eq(s.tray.bread,1);eq(s.queue.length,1);eq(s.queue[0].end,T0+BT+KT);
 R.run(s,'collect',0,T0+BT+KT);eq(R.run(s,'sell',0,T0+BT+KT),true);
 let bonus=0;for(let n=2;n<=R.level(s.xp).n;n++)bonus+=n*C.levels.reward;eq(s.coins,B.price+K.price+bonus);eq(R.run(s,'sell',0,T0+BT+KT),false)});
test('com a app fechada durante horas, tudo coze e a despensa para no limite',()=>{const s=game();
 R.run(s,'bake','bread',T0);R.run(s,'bake','cornbread',T0);
 const l=R.clean(JSON.parse(JSON.stringify(s)),T0+9*H);R.run(l,'sync',0,T0+9*H);
 for(const k in I)eq(l.stock[k].n,I[k].max);R.run(l,'collect',0,T0+9*H);eq(l.tray.bread,1);eq(l.tray.cornbread,1)});
test('a reposição guarda o tempo parcial e recomeça quando sai do limite',()=>{const s=game();s.stock.wheat.n=0;
 for(let m=1;m<=5;m++)R.run(s,'sync',0,T0+m*W/2);eq(s.stock.wheat.n,2);eq(s.stock.wheat.t,T0+2*W);
 const f=game();f.stock.wheat.n=12;R.run(f,'bake','bread',T0+H);eq(f.stock.wheat.n,9);
 R.run(f,'sync',0,T0+H+W-1);eq(f.stock.wheat.n,9);R.run(f,'sync',0,T0+H+W);eq(f.stock.wheat.n,10)});
test('lugar extra: custa moedas, uma só vez',()=>{const s=game({coins:C.slot.price-1});
 eq(R.run(s,'slot',0,T0),false);s.coins=C.slot.price*2;eq(R.run(s,'slot',0,T0),true);
 eq(s.slots,3);eq(s.coins,C.slot.price);eq(R.run(s,'slot',0,T0),false);eq(s.coins,C.slot.price)});
test('receitas: compram-se por ordem e só depois se podem cozer',()=>{const P=C.products,s=game({xp:1e3,coins:P.cookie.unlock+P.muffin.unlock});
 eq(R.run(s,'bake','cookie',T0),false);eq(R.run(s,'learn','muffin',T0),false);eq(R.run(s,'learn','cookie',T0),true);eq(s.coins,P.muffin.unlock);
 eq(R.run(s,'learn','cookie',T0),false);eq(R.run(s,'bake','cookie',T0),true);eq(R.run(s,'learn','muffin',T0),true);eq(s.coins,0);eq(R.run(s,'learn',undefined,T0),false)});
test('uma gravação da fase 1 abre sem perder nada',()=>{const o=game({coins:77,slots:3,queue:[{p:'bread',start:T0,end:T0+3e5}]});
 delete o.recipes;o.tray={bread:2,cornbread:1};const s=R.clean(JSON.parse(JSON.stringify(o)),T0);
 eq(s.coins,77);eq(s.slots,3);eq(s.tray.bread,2);eq(s.tray.cookie,0);eq(s.queue[0].end,T0+3e5);eq(s.recipes.join(),'bread,cornbread')});
test('níveis: recolher dá experiência, subir dá moedas e abre receitas',()=>{const {step,reward}=C.levels,s=game({xp:step-1,coins:C.products.cookie.unlock});
 eq(R.level(0).n,1);eq(R.level(step).n,2);eq(R.level(step*3-1).n,2);eq(R.level(step*3).n,3);
 eq(R.run(s,'learn','cookie',T0),false);R.run(s,'bake','bread',T0);R.run(s,'collect',0,T0+BT);
 eq(s.xp,step-1+B.xp);eq(s.coins,C.products.cookie.unlock+2*reward);eq(R.run(s,'learn','cookie',T0+BT),true)});
test('encomendas: pedem o que sabes fazer, pagam mais e o resto vende-se à parte',()=>{const s=game({order:{bread:2},tray:{bread:3,cornbread:1,cookie:0,muffin:0}});
 eq(R.run(s,'sell',0,T0),true);eq(s.coins,B.price+K.price);eq(s.tray.bread,2);eq(R.run(s,'sell',0,T0),false);
 const pay=R.pay({bread:2});eq(pay.coins,60);eq(R.run(s,'deliver',0,T0),true);eq(s.coins,B.price+K.price+pay.coins);eq(s.xp,pay.xp);eq(s.tray.bread,0);
 eq(s.order,null);eq(R.run(s,'deliver',0,T0),false);const w=C.orders.wait*1e3;R.run(s,'sync',0,T0+w-1);eq(s.order,null);R.run(s,'sync',0,T0+w);eq(!!s.order,true);
 eq(R.run(s,'refuse',0,T0+w),true);R.run(s,'sync',0,T0+w+C.orders.refused*1e3-1);eq(s.order,null);
 const m=game({order:{bread:2,cornbread:1},tray:{bread:2,cornbread:0,cookie:0,muffin:0}});eq(R.run(m,'deliver',0,T0),false);eq(m.tray.bread,2)});
test('encomendas: tamanho e produtos sempre válidos em qualquer nível',()=>{for(let i=0;i<3000;i++){const s=R.fresh(T0);s.xp=i*3;if(i%2)s.recipes.push('cookie');R.advance(s,T0);
 const e=Object.entries(s.order),n=e.reduce((t,[,v])=>t+v,0);
 if(!e.every(([p,v])=>s.recipes.includes(p)&&Number.isInteger(v)&&v>0)||n<C.orders.min||n>C.orders.max||e.length>2)throw Error(JSON.stringify(s.order));
 const l=R.clean(JSON.parse(JSON.stringify(s)),T0);eq(JSON.stringify(l.order),JSON.stringify(s.order))}});
test('melhorias: pedem moedas e nível, e mudam forno e despensa',()=>{const U=C.upgrades,s=game({coins:1e4});
 eq(R.run(s,'upgrade','oven',T0),false);eq(R.run(s,'upgrade','constructor',T0),false);s.xp=1e4;s.stock.wheat.n=12;s.coins=U.oven.prices[0]+U.pantry.prices[0];
 eq(R.run(s,'upgrade','oven',T0),true);eq(R.run(s,'upgrade','pantry',T0),true);eq(s.coins,0);eq(R.run(s,'upgrade','oven',T0),false);
 const i=R.info(s);eq(i.products.bread.time,BT*.9);eq(i.ingredients.wheat.max,18);eq(i.upgrades.oven.price,U.oven.prices[1]);
 R.run(s,'bake','bread',T0);eq(s.queue[0].end,T0+BT*.9);R.run(s,'sync',0,T0+H);eq(s.stock.wheat.n,18);eq(R.clean(JSON.parse(JSON.stringify(s)),T0+H).stock.wheat.n,18);
 s.coins=1e5;for(let n=0;n<9;n++)R.run(s,'upgrade','oven',T0+H);eq(s.up.oven,U.oven.prices.length);eq(R.info(s).upgrades.oven,undefined)});
test('preços: o que demora mais rende mais por minuto, em moedas e em experiência',()=>{
 const l=Object.values(C.products).sort((a,b)=>a.time-b.time);for(let i=1;i<l.length;i++)for(const k of ['price','xp'])eq(l[i][k]/l[i].time>l[i-1][k]/l[i-1].time,true)});
test('relógio para trás: o tempo que falta mantém-se',()=>{const s=game();R.run(s,'bake','bread',T0);
 R.run(s,'sync',0,T0+BT/4);const n=s.stock.wheat.n;R.run(s,'sync',0,T0-10*H);
 eq(s.queue[0].end-(T0-10*H),BT*3/4);eq(s.stock.wheat.n,n)});
test('modo rápido divide os tempos',()=>{const F=rules(C,true),s=F.fresh(T0);F.run(s,'bake','bread',T0);eq(s.queue[0].end-T0,BT/C.fastFactor)});
test('gravação: ida e volta, e um ficheiro estragado fica guardado à parte',()=>{
 const d=fs.mkdtempSync(path.join(os.tmpdir(),'migalha-')),f=path.join(d,'bakery.json'),D=store(f);
 try{eq(D.load(R,T0).coins,0);D.save(game({coins:42}));eq(D.load(R,T0).coins,42);
  for(const bad of ['{"v":1,"coi','null','[]','{"v":9}']){fs.writeFileSync(f,bad);eq(D.load(R,T0).slots,C.start.slots);eq(fs.readFileSync(f+'.bad','utf8'),bad)}
  fs.writeFileSync(f,JSON.stringify({v:1,seen:T0,coins:-5,slots:99,queue:[{p:'x',start:1,end:2},null],stock:{wheat:{n:1e9}}}));
  const s=D.load(R,T0);eq(s.coins,0);eq(s.slots,C.slot.max);eq(s.queue.length,0);eq(s.stock.wheat.n,I.wheat.max)}
 finally{fs.rmSync(d,{recursive:true})}});
