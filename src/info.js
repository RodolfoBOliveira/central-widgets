const {app,net,ipcMain,shell,Notification}=require('electron');
const os=require('os'),fs=require('fs'),sock=require('net'),{execFile}=require('child_process');
const run=(c,a)=>new Promise(r=>execFile(c,a,{windowsHide:true,timeout:4000},(e,o)=>r(o||'')));
const json=async u=>(await net.fetch(u,{signal:AbortSignal.timeout(10000)})).json();
let cpu;const down=new Set();
// GPU: nvidia-smi (NVIDIA). CPU e outras GPUs: servidor web do LibreHardwareMonitor (porta 8085)
async function temps(){const t={cpu:null,gpu:null};
 const n=parseInt(await run('nvidia-smi',['--query-gpu=temperature.gpu','--format=csv,noheader,nounits']));if(n>0)t.gpu=n;
 try{const root=await (await net.fetch('http://127.0.0.1:8085/data.json',{signal:AbortSignal.timeout(800)})).json();
  const walk=(x,hw,group)=>{const img=x.ImageURL||'';const own=/cpu\.png/i.test(img)?'cpu':/(nvidia|ati|amd|intel)\.png/i.test(img)?'gpu':hw;
   if(!x.Children?.length&&group==='Temperatures'){const v=parseFloat(String(x.Value).replace(',','.'));
    if(v>0&&own==='cpu'&&(t.cpu===null||/package|tctl/i.test(x.Text)))t.cpu=Math.round(v);
    if(v>0&&own==='gpu'&&t.gpu===null)t.gpu=Math.round(v)}
   for(const c of x.Children||[])walk(c,own,x.Text)};
  walk(root,'','')}catch{}
 return t}
async function pc(){const c=os.cpus().reduce((a,{times:t})=>[a[0]+t.idle,a[1]+t.user+t.nice+t.sys+t.idle+t.irq],[0,0]);
 const use=cpu?100*(1-(c[0]-cpu[0])/(c[1]-cpu[1]||1)):0;cpu=c;
 return {cpu:use,ram:100*(1-os.freemem()/os.totalmem()),temp:await temps(),speed:last()}}
// Teste de velocidade com os servidores da Cloudflare (só quando clicas)
const file=()=>require('path').join(app.getPath('userData'),'speed.json');
function last(){try{const v=JSON.parse(fs.readFileSync(file()));return v.src==='ookla'?v:null}catch{return null}}
// Speedtest CLI oficial da Ookla: descarregado do site deles no primeiro teste
async function speedtest(){const path=require('path'),dir=path.join(app.getPath('userData'),'speedtest'),exe=path.join(dir,'speedtest.exe');
 if(!fs.existsSync(exe)){fs.mkdirSync(dir,{recursive:true});const zip=path.join(dir,'cli.zip');
  const r=await net.fetch('https://install.speedtest.net/app/cli/ookla-speedtest-1.2.0-win64.zip');if(!r.ok)throw 0;fs.writeFileSync(zip,Buffer.from(await r.arrayBuffer()));
  await new Promise((ok,no)=>execFile('powershell',['-NoProfile','-Command',`Expand-Archive -LiteralPath '${zip.replace(/'/g,"''")}' -DestinationPath '${dir.replace(/'/g,"''")}' -Force`],{windowsHide:true},e=>e?no(e):ok()))}
 const out=await new Promise((ok,no)=>execFile(exe,['--accept-license','--accept-gdpr','-f','json'],{windowsHide:true,timeout:120000},(e,o)=>e?no(e):ok(o)));
 const j=JSON.parse(out);fs.writeFileSync(file(),JSON.stringify({down:j.download.bandwidth*8/1e6,up:j.upload.bandwidth*8/1e6,ping:Math.round(j.ping.latency),server:j.server.name,date:Date.now(),src:'ookla'}))}
let testing;
const tcp=(h,p)=>new Promise(r=>{const s=sock.connect({host:h,port:p,timeout:1500});const end=v=>{s.destroy();r(v)};s.on('connect',()=>end(true));s.on('error',()=>end(false));s.on('timeout',()=>end(false))});
// Detalhes de cada máquina: nome, MAC e portas abertas (para saber se está ligada sem ping)
const PORTS=[21,22,53,80,139,443,445,3306,3389,5000,8006,8080,8096,9000,32400];
const seen=new Map();
async function details(h){const c=seen.get(h);if(c&&Date.now()-c.at<3e5)return c;
 const open=(await Promise.all(PORTS.map(async p=>await tcp(h,p)?p:0))).filter(Boolean);
 let name='';if(sock.isIP(h))try{name=(await require('dns').promises.reverse(h))[0]||''}catch{}
 const mac=sock.isIP(h)?((await run('arp',['-a',h])).match(/(?:[0-9a-f]{2}-){5}[0-9a-f]{2}/i)||[''])[0].toUpperCase():'';
 const d={open,name,mac,at:Date.now()};seen.set(h,d);return d}
async function lab(list,notify){return Promise.all(list.map(async x=>{const [label,addr]=x.includes('=')?x.split('='):['',x],[h,p]=addr.split(':');
 const [ping,i]=await Promise.all([run('ping',['-a','-n','1','-w','1000',h]),details(h)]);
 const ttl=+(ping.match(/TTL=(\d+)/i)||[])[1]||0,ms=(ping.match(/[=<](\d+)\s*ms/i)||[])[1];
 // ping -a pede o nome ao Windows (DNS, NetBIOS ou mDNS)
 const found=(ping.match(new RegExp('\\s(\\S+)\\s+\\['+h.replace(/\./g,'\\.')+'\\]'))||[])[1];
 const up=p?await tcp(h,+p):!!ttl||(await Promise.all(i.open.slice(0,3).map(n=>tcp(h,n)))).some(Boolean);
 if(!up&&!down.has(addr)&&notify)new Notification({title:'Home lab',body:(label||h)+' offline'}).show();
 if(up)down.delete(addr);else down.add(addr);
 return {host:addr,up,name:label||(found||i.name).split('.')[0],ms:ttl?ms:undefined}}))}
// Só o que a Epic está a dar agora (semanal, ou diário nas campanhas de festas)
const PROMO='https://store-site-backend-static.ak.epicgames.com/freeGamesPromotions?locale=pt-PT&country=PT&allowCountries=PT';
async function free(){const j=await json(PROMO),now=Date.now();
 return j.data.Catalog.searchStore.elements.flatMap(g=>{
  const offer=(g.promotions?.promotionalOffers||[]).flatMap(p=>p.promotionalOffers).find(o=>o.discountSetting?.discountPercentage===0&&Date.parse(o.startDate)<=now&&Date.parse(o.endDate)>now);
  if(!offer||g.price?.totalPrice?.discountPrice!==0)return [];
  const img=['OfferImageWide','DieselStoreFrontWide','Thumbnail'].map(t=>g.keyImages?.find(i=>i.type===t)).find(Boolean)||g.keyImages?.[0];
  const slug=g.catalogNs?.mappings?.[0]?.pageSlug||g.offerMappings?.[0]?.pageSlug||(g.productSlug||'').split('/')[0];
  return [{title:g.title,img:img?.url||'',end:offer.endDate,where:'Epic Games',url:slug&&slug!=='[]'?'p/'+slug:'free-games'}]})}
function claim(s){if(!/^(free-games|p\/[\w-]+)$/.test(s))return;
 shell.openExternal(app.getApplicationNameForProtocol('com.epicgames.launcher://')?'com.epicgames.launcher://store/'+s:'https://store.epicgames.com/pt/'+s)}
async function weather(city,o){if(!city)return {city};const g=(await json('https://geocoding-api.open-meteo.com/v1/search?count=1&language=pt&name='+encodeURIComponent(city))).results?.[0];if(!g)return {city};
 const w=await json(`https://api.open-meteo.com/v1/forecast?latitude=${g.latitude}&longitude=${g.longitude}&current=temperature_2m,weather_code,is_day,wind_speed_10m&daily=weather_code,wind_speed_10m_max,temperature_2m_max,temperature_2m_min&forecast_days=${[1,4,7].includes(o.days)?o.days:4}&temperature_unit=${o.unit==='f'?'fahrenheit':'celsius'}&timezone=auto`);
 return {city:g.name,now:w.current,daily:w.daily}}
module.exports=(cfg,kind)=>{
 ipcMain.handle('data',async e=>{const k=kind(e),c=cfg();try{
  const d=k==='pc'?await pc():k==='lab'?await lab(c.hosts||[],c.lab.notify!==false):k==='free'?await free():k==='weather'?await weather(c.city||'',c.weather):c.agenda.items||[];
  return {kind:k,lang:c.lang||'pt',d,o:c[k]||{}}}catch{return {kind:k,lang:c.lang||'pt',error:true}}});
 ipcMain.handle('speed',async()=>{if(!cfg().pc.ookla)return false;testing??=speedtest().then(()=>true,()=>false).finally(()=>testing=null);return testing});
 ipcMain.on('giveaway',(_,u)=>{claim(u)});
};
