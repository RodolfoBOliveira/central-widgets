const {net,ipcMain,shell}=require('electron');
const FEEDS=[['Mundo','BBC News','https://feeds.bbci.co.uk/news/world/rss.xml','#60a5fa'],['Mundo','The Guardian','https://www.theguardian.com/world/rss','#60a5fa'],['Mundo','Al Jazeera','https://www.aljazeera.com/xml/rss/all.xml','#60a5fa'],
['Alertas','CNCS','https://www.cncs.gov.pt/docs/alertas-seguranca/feed-rss/index.xml','#ff4d5e'],
['Tecnologia','Ars Technica','https://feeds.arstechnica.com/arstechnica/index','#38bdf8'],['Jogos','PC Gamer','https://www.pcgamer.com/rss/','#a78bfa'],
['Cibersegurança','BleepingComputer','https://www.bleepingcomputer.com/feed/','#f59e0b'],['Cibersegurança','The Hacker News','https://feeds.feedburner.com/TheHackersNews','#f59e0b'],
['IA','TechCrunch','https://techcrunch.com/category/artificial-intelligence/feed/','#f472b6'],['IA','The Verge','https://www.theverge.com/rss/ai-artificial-intelligence/index.xml','#f472b6']];
const CATS=[...new Set(FEEDS.map(f=>f[0]))];
async function get([cat,source,url,color]){try{const r=await net.fetch(url,{signal:AbortSignal.timeout(10000)});if(!r.ok)return null;
 const b=Buffer.from(await r.arrayBuffer());const head=(r.headers.get('content-type')||'')+b.subarray(0,200).toString('latin1');
 const enc=(head.match(/(?:charset|encoding)=["']?([\w-]+)/i)||[])[1]||'utf-8';
 return {cat,source,color,xml:new TextDecoder(enc).decode(b)}}catch{return null}}
module.exports=cfg=>{
 ipcMain.handle('news',async()=>{const off=cfg().newsOff||[];
  const list=[...FEEDS,...(cfg().feeds||[]).map(u=>['Minhas',new URL(u).hostname.replace('www.',''),u,'#94a3b8'])].filter(f=>!off.includes(f[0]));
  return {auto:!!cfg().newsAuto,block:cfg().newsBlock||[],feeds:(await Promise.all(list.map(get))).filter(Boolean)}});
 ipcMain.on('article',(_,u)=>{if(/^https?:\/\//i.test(u))shell.openExternal(u)});
};
module.exports.CATS=CATS;
