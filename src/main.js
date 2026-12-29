const {app,BrowserWindow,Tray,nativeImage,ipcMain,shell,screen,globalShortcut}=require('electron');
const {execFileSync,execFile,spawn}=require('child_process'),fs=require('fs'),path=require('path');
const GAMES=[['Steam','steam','steam://open/main','#1a9fff'],['Epic Games','com.epicgames.launcher','com.epicgames.launcher://','#c9c9d4'],
['GOG Galaxy','goggalaxy','goggalaxy://','#a855f7'],['Ubisoft Connect','uplay','uplay://','#4f7cff'],['EA app','origin2','origin2://','#ff5a5f'],
['Battle.net','battlenet','battlenet://','#22c3ff'],['Xbox','msxbox','msxbox://','#3ddc68']];
const STREAM=[['Netflix','https://www.netflix.com','#e50914'],['Prime Video','https://www.primevideo.com','#1aa3ff'],
['HBO Max','https://www.hbomax.com','#8b5cf6'],['Disney+','https://www.disneyplus.com','#2f6bff'],
['Stremio','https://web.stremio.com','#7b5bf5'],['SkyShowtime','https://www.skyshowtime.com','#c026d3'],
['Apple TV','https://tv.apple.com','#cbd5e1'],['YouTube','https://www.youtube.com','#ff3b3b'],['Jellyfin','http://localhost:8096','#aa5cc3']];
const dim=k=>{const [w,h]=SIZES[cfg.size];
 if(k==='bakery'){const [a,b]=SIZES[cfg.bakery.size]||[w,h],[x,y]=cfg.bakery.open?[1.15,2.08]:[.6,.6];
  const fit=Math.min(1,screen.getPrimaryDisplay().workArea.height/(b*y)); // em ecrãs baixos encolhe para caber
  return [Math.round(a*x*fit),Math.round(b*y*fit)]}
 const own=cfg[k]&&SIZES[cfg[k].size];if(own){const [a,b]=own;return k==='news'?[Math.round(a*1.3),Math.round(b*1.55)]:own}
 return k==='news'?[Math.round(w*1.3),Math.round(h*1.55)]:[w,h]};
let tray,cfg={size:'Médio',top:false,games:{show:true},stream:{show:true},music:{show:true},news:{show:true},agenda:{show:false},pc:{show:false},lab:{show:false},free:{show:false},weather:{show:false},bakery:{show:false,top:true}};
const news=require('./news.js');news(()=>cfg);
const wins={},NAMES={games:'Jogos',stream:'Streaming',music:'Spotify',news:'Notícias',agenda:'Agenda',pc:'PC',lab:'Home lab',free:'Jogos grátis',weather:'Meteorologia',bakery:'Migalha'};
const bakery=require('./bakery.js')(()=>cfg,!app.isPackaged&&process.argv.includes('--bakery-fast'));
// A padaria tem o seu próprio "Sempre visível"; os outros widgets seguem o geral
const onTop=k=>k==='bakery'?cfg.bakery.top!==false:cfg.top;
require('./info.js')(()=>cfg,e=>Object.keys(wins).find(k=>wins[k].webContents===e.sender));
const SIZES={Mini:[190,185],Pequeno:[250,240],'Médio':[330,310],Grande:[440,410]};
const file=()=>path.join(app.getPath('userData'),'cfg.json');
const save=()=>fs.writeFileSync(file(),JSON.stringify(cfg));
const memo=new Map(),once=(k,fn)=>{if(!memo.has(k))memo.set(k,fn());return memo.get(k)};
function command(p){return once('c'+p,()=>readCommand(p))}
function readCommand(p){try{return execFileSync('reg',['query',`HKCR\\${p}\\shell\\open\\command`,'/ve'],{encoding:'utf8',windowsHide:true,stdio:['ignore','pipe','ignore']})}catch{return null}}
// Ícone a 256 px lido diretamente do programa
function big(exe){return once('i'+exe,()=>readBig(exe))}
function readBig(exe){try{const ps=`Add-Type -AssemblyName System.Drawing
Add-Type -Name I -Namespace W -MemberDefinition '[DllImport("user32.dll",CharSet=CharSet.Unicode)] public static extern uint PrivateExtractIcons(string f,int i,int cx,int cy,IntPtr[] h,IntPtr[] id,uint n,uint fl);'
$h=New-Object IntPtr[] 1
[void][W.I]::PrivateExtractIcons($env:EXE,0,256,256,$h,$null,1,0)
$m=New-Object IO.MemoryStream
[Drawing.Icon]::FromHandle($h[0]).ToBitmap().Save($m,[Drawing.Imaging.ImageFormat]::Png)
[Convert]::ToBase64String($m.ToArray())`;
 const o=execFileSync('powershell',['-NoProfile','-EncodedCommand',Buffer.from(ps,'utf16le').toString('base64')],{encoding:'utf8',windowsHide:true,env:{...process.env,EXE:exe},stdio:['ignore','pipe','ignore']}).trim();
 return o?'data:image/png;base64,'+o:''}catch{return ''}}
const icons=()=>{const d=path.join(app.getPath('userData'),'icones');fs.mkdirSync(d,{recursive:true});return d};
async function listGames(){const out=[];for(const [name,p,url,color] of GAMES){const c=command(p);if(!c)continue;
 const m=c.match(/REG_\w*SZ\s+"?(.+?\.exe)/i);let icon='';
 const own=path.join(icons(),name+'.png');
 if(fs.existsSync(own))icon=nativeImage.createFromPath(own).toDataURL();
 else if(m&&fs.existsSync(m[1]))icon=big(m[1])||(await app.getFileIcon(m[1],{size:'large'})).toDataURL();
 out.push({name,url,color,icon})}return out}
async function listStream(){const out=[];for(let [name,url,color] of STREAM){let icon=`https://www.google.com/s2/favicons?sz=256&domain=${name==='Jellyfin'?'jellyfin.org':new URL(url).hostname}`;
 if(name==='Stremio'){const c=command('stremio');if(c){const x=c.match(/REG_\w*SZ\s+"?(.+?\.exe)/i);if(x&&fs.existsSync(x[1]))icon=big(x[1])||icon;url='stremio://'}}
 if(name==='Jellyfin')icon='https://raw.githubusercontent.com/jellyfin/jellyfin-ux/master/branding/SVG/icon-transparent.svg';
 const own=path.join(icons(),name+'.png');if(fs.existsSync(own))icon=nativeImage.createFromPath(own).toDataURL();
 out.push({name,url,color,icon})}return out}
const found={games:[],stream:[]};
ipcMain.handle('list',async e=>{const k=e.sender===wins.games.webContents?'games':'stream';
 const all=await(k==='games'?listGames():listStream()),o=(cfg.order||{})[k]||[],pos=x=>{const i=o.indexOf(x.name);return i<0?99:i};
 all.sort((a,b)=>pos(a)-pos(b));found[k]=all;
 return all.filter(x=>!(cfg.hidden||[]).includes(x.name))});
// Streaming: abre a app instalada (Store ou instalada pelo browser); sem app, abre o site
function openStream(name,url){const names=name==='HBO Max'?['HBO Max','Max']:name==='Jellyfin'?['Jellyfin Desktop','Jellyfin Media Player','Jellyfin']:[name];
 const ps=`[Console]::OutputEncoding=[Text.Encoding]::UTF8
$a=Get-StartApps | Where-Object { @(${names.map(n=>`'${n}'`).join(',')}) -contains $_.Name } | Select-Object -First 1
if($a){Start-Process explorer.exe "shell:AppsFolder\\$($a.AppID)"; 'ok'}`;
 execFile('powershell',['-NoProfile','-EncodedCommand',Buffer.from(ps,'utf16le').toString('base64')],{windowsHide:true},(err,out)=>{if(err||!out.includes('ok'))shell.openExternal(url)})}
ipcMain.on('open',(_,u)=>{const s=STREAM.find(l=>l[1]===u||(u==='stremio://'&&l[0]==='Stremio'));
 if(s)openStream(s[0],u);else if(u==='spotify:'||GAMES.some(l=>l[2]===u))shell.openExternal(u)});
// Spotify: lê a música e envia os comandos através dos controlos de multimédia do Windows
let player;
function startPlayer(){const ps=fs.readFileSync(path.join(__dirname,'spotify.ps1'),'utf8');
 player=spawn('powershell',['-NoProfile','-EncodedCommand',Buffer.from(ps,'utf16le').toString('base64')],{windowsHide:true,stdio:['pipe','pipe','ignore']});
 player.on('exit',()=>fullScreen(''));
 let buf='';player.stdout.setEncoding('utf8');player.stdout.on('data',d=>{const l=(buf+d).split('\n');buf=l.pop();
  for(const x of l){try{const s=JSON.parse(x);if('full' in s){fullScreen(s.full);continue}if(wins.music&&!wins.music.isDestroyed())wins.music.webContents.send('song',s)}catch{}}})}
// Esconde a padaria enquanto houver algo em ecrã inteiro no mesmo monitor; o jogo continua a contar
let full='',covered=false;
function fullScreen(v=full){full=v;const w=wins.bakery,c=cfg.bakery;if(!w||w.isDestroyed())return;let hide=false;
 if(full&&onTop('bakery')&&c.full!==false){const [x,y,width,height]=full.split(',').map(Number);
  hide=screen.getDisplayMatching(screen.screenToDipRect(null,{x,y,width,height})).id===screen.getDisplayMatching(w.getBounds()).id}
 if(hide&&w.isVisible()){covered=true;w.hide()}else if(!hide&&covered){covered=false;if(c.show)w.showInactive()}}
ipcMain.on('media',(_,c)=>{if(/^(toggle|next|prev|vol:(100|\d{1,2}))$/.test(c))player?.stdin.write(c+'\n')});
app.on('will-quit',()=>player?.kill());
ipcMain.on('menu',e=>openPanel(Object.keys(wins).find(k=>wins[k].webContents===e.sender)));
const kind=e=>Object.keys(wins).find(k=>wins[k].webContents===e.sender);
function setLock(k,v){cfg[k].lock=v;save();wins[k].webContents.send('lock',v)}
ipcMain.handle('locked',e=>!!cfg[kind(e)].lock);
ipcMain.on('toggleLock',e=>{const k=kind(e);setLock(k,!cfg[k].lock)});

// Prende as janelas ao ambiente de trabalho (atrás das outras); solta-as em "Sempre visível"
function pin(){const list=top=>'@('+Object.keys(wins).filter(k=>!!onTop(k)===top).map(k=>wins[k].getNativeWindowHandle().readBigUInt64LE().toString()).join(',')+')';
 const ps=`Add-Type -Name U -Namespace W -MemberDefinition '[DllImport("user32.dll",CharSet=CharSet.Unicode)] public static extern IntPtr FindWindow(string c,string w);
[DllImport("user32.dll")] public static extern IntPtr SetWindowLongPtrW(IntPtr h,int i,IntPtr v);'
$o=[W.U]::FindWindow('Progman',[NullString]::Value)
foreach($h in ${list(false)}){[void][W.U]::SetWindowLongPtrW([IntPtr][long]$h,-8,$o)}
foreach($h in ${list(true)}){[void][W.U]::SetWindowLongPtrW([IntPtr][long]$h,-8,[IntPtr]::Zero)}`;
 execFile('powershell',['-NoProfile','-EncodedCommand',Buffer.from(ps,'utf16le').toString('base64')],{windowsHide:true},()=>Object.keys(wins).forEach(k=>{if(onTop(k)&&!wins[k].isDestroyed())wins[k].setAlwaysOnTop(true)}))}

// Painel de definições: fica aberto até clicar fora ou carregar em Esc
let panel;
function resize(k){const [width,height]=dim(k),w=wins[k],c=cfg[k];if(k!=='bakery')return w.setBounds({width,height});
 // A padaria cresce a partir do canto do ecrã mais próximo e nunca sai da área de trabalho
 const b=w.getBounds();if(b.width===width&&b.height===height)return;
 const a=screen.getDisplayMatching(b).workArea,fit=(p,len,size,start,room)=>Math.round(Math.max(start,Math.min(start+room-size,p+len/2>start+room/2?p+len-size:p)));
 w.setBounds({x:fit(b.x,b.width,width,a.x,a.width),y:fit(b.y,b.height,height,a.y,a.height),width,height});[c.x,c.y]=w.getPosition()}
let closed; // onde estava a vista compacta, para lá voltar ao fechar
ipcMain.on('bakeryView',(_,open)=>{const c=cfg.bakery,w=wins.bakery;if(!!c.open===!!open)return;
 if(open)closed=w.getBounds();c.open=!!open;resize('bakery');
 if(!open&&closed){const [width,height]=dim('bakery');if(closed.width===width&&closed.height===height){w.setBounds(closed);[c.x,c.y]=w.getPosition()}closed=null}save()});
function apply(k){resize(k);wins[k].setOpacity((cfg[k].opacity||cfg.opacity||100)/100)}
function openPanel(page){if(panel){panel.focus();return}
 const a=screen.getPrimaryDisplay().workArea,height=Math.min(600,a.height-20);
 panel=new BrowserWindow({width:340,height,x:a.x+a.width-346,y:a.y+a.height-height-10,frame:false,resizable:false,skipTaskbar:true,alwaysOnTop:true,
  transparent:true,webPreferences:{preload:path.join(__dirname,'preload.js')}});
 panel.loadFile(path.join(__dirname,'panel.html'),{hash:typeof page==='string'?page:''});panel.on('blur',()=>panel&&panel.close());panel.on('closed',()=>{panel=null})}
ipcMain.handle('state',()=>({w:Object.fromEntries(Object.keys(NAMES).map(k=>[k,cfg[k]])),lang:cfg.lang||'pt',opacity:cfg.opacity||100,lock:Object.fromEntries(Object.keys(NAMES).map(k=>[k,!!cfg[k].lock])),agenda:cfg.agenda.items||[],hosts:cfg.hosts||[],city:cfg.city||'',cats:[...news.CATS,...((cfg.feeds||[]).length?['Minhas']:[])],newsOff:cfg.newsOff||[],newsAuto:!!cfg.newsAuto,block:cfg.newsBlock||[],feeds:cfg.feeds||[],names:NAMES,found,hidden:cfg.hidden||[],size:cfg.size,sizes:Object.keys(SIZES),top:cfg.top,
 show:Object.fromEntries(Object.keys(NAMES).map(k=>[k,!!cfg[k].show])),login:app.getLoginItemSettings().openAtLogin}));
ipcMain.handle('set',(_,[what,k,name],v)=>{
 if(what==='show'){cfg[k].show=v;v?wins[k].showInactive():wins[k].hide()}
 if(what==='item'){const h=new Set(cfg.hidden);v?h.delete(name):h.add(name);cfg.hidden=[...h];wins[k].reload()}
 if(what==='size'&&SIZES[v]){cfg.size=v;Object.keys(wins).forEach(resize)}
 if(what==='top'){cfg.top=v;Object.keys(wins).forEach(k=>wins[k].setAlwaysOnTop(!!onTop(k)));pin()}
 if(what==='bakeryReset'){bakery.reset();wins.bakery.reload()}
 if(what==='bakeryTop'){cfg.bakery.top=!!v;wins.bakery.setAlwaysOnTop(!!v);pin();fullScreen()}
 if(what==='login'){cfg.login=v;if(app.isPackaged)app.setLoginItemSettings({openAtLogin:v})}
 if(what==='opacity'){cfg.opacity=Math.min(100,Math.max(25,+v));Object.keys(wins).forEach(apply)}
 if(what==='order'){cfg.order={...cfg.order,[k]:v};const p=n=>v.indexOf(n);found[k].sort((a,b)=>p(a.name)-p(b.name));wins[k].reload()}
 if(what==='lock')setLock(k,v);
 if(what==='lang'){cfg.lang=v;Object.values(wins).forEach(w=>w.reload())}
 if(what==='cat'){const s=new Set(cfg.newsOff);v?s.delete(name):s.add(name);cfg.newsOff=[...s];wins.news.reload()}
 if(what==='auto'){cfg.newsAuto=v;wins.news.reload()}
 if(what==='addFeed'){try{const u=new URL(v);if(/^https?:$/.test(u.protocol)){cfg.feeds=[...new Set([...(cfg.feeds||[]),u.href])];wins.news.reload()}}catch{}}
 if(what==='delFeed'){cfg.feeds=(cfg.feeds||[]).filter(f=>f!==v);wins.news.reload()}
 if(what==='addWord'){const w=String(v).trim().toLowerCase();if(w)cfg.newsBlock=[...new Set([...(cfg.newsBlock||[]),w])];wins.news.reload()}
 if(what==='delWord'){cfg.newsBlock=(cfg.newsBlock||[]).filter(w=>w!==v);wins.news.reload()}
 if(what==='agendaAdd'&&v?.title&&Number.isFinite(v.date)){cfg.agenda.items=[...(cfg.agenda.items||[]),{title:String(v.title).slice(0,80),date:v.date}];wins.agenda.reload()}
 if(what==='agendaDel'){cfg.agenda.items.splice(v,1);wins.agenda.reload()}
 if(what==='hostAdd'&&v?.addr){const addr=String(v.addr).trim(),n=String(v.name||'').replace(/[=\s]+/g,' ').trim().slice(0,30);
  if(/^[a-z0-9][a-z0-9.\-]*(:\d{1,5})?$/i.test(addr)){cfg.hosts=[...(cfg.hosts||[]).filter(h=>h.split('=').pop()!==addr),n?n+'='+addr:addr];wins.lab.reload()}}
 if(what==='hostName'){const n=String(v).replace(/[=\s]+/g,' ').trim().slice(0,30);cfg.hosts=(cfg.hosts||[]).map(h=>{const addr=h.split('=').pop();return addr===name?(n?n+'='+addr:addr):h});wins.lab.reload()}
 if(what==='hostDel'){cfg.hosts=cfg.hosts.filter(h=>h!==v);wins.lab.reload()}
 if(what==='city'){cfg.city=String(v).slice(0,60);wins.weather.reload()}
 if(what==='w'&&['size','opacity','color','max','hide','every','notify','store','unit','days','ookla','fx','sound','full'].includes(name)){cfg[k][name]=v;apply(k);if(name==='full')fullScreen();if(!['size','opacity'].includes(name))wins[k].reload()}
 if(what==='folder')shell.openPath(icons());
 if(what==='quit')return app.quit();
 save()});

if(!app.requestSingleInstanceLock())app.quit();else app.whenReady().then(()=>{
 const first=!fs.existsSync(file());try{Object.assign(cfg,JSON.parse(fs.readFileSync(file())))}catch{}
 if(!SIZES[cfg.size])cfg.size='Grande';
 const [width,height]=SIZES[cfg.size],a=screen.getPrimaryDisplay().workArea;
 Object.keys(NAMES).forEach((k,n)=>{const c=cfg[k];
  const inside=screen.getAllDisplays().some(d=>c.x>=d.bounds.x&&c.x<d.bounds.x+d.bounds.width&&c.y>=d.bounds.y&&c.y<d.bounds.y+d.bounds.height);
  let corner;if(k==='bakery'){const [bw,bh]=dim(k),d=inside?screen.getDisplayNearestPoint({x:c.x,y:c.y}).workArea:a;
   // Canto inferior direito na primeira vez; depois, a posição guardada, sempre dentro da área de trabalho
   corner={x:Math.max(d.x,Math.min(inside?c.x:Infinity,d.x+d.width-bw-(inside?0:12))),y:Math.max(d.y,Math.min(inside?c.y:Infinity,d.y+d.height-bh-(inside?0:12)))}}
  const w=wins[k]=new BrowserWindow({width:dim(k)[0],height:dim(k)[1],x:inside?c.x:a.x+a.width-(n%Math.max(1,Math.floor(a.width/(width+12)))+1)*(width+12),y:inside?c.y:a.y+16+Math.floor(n/Math.max(1,Math.floor(a.width/(width+12))))*(height+12),show:false,frame:false,transparent:true,resizable:false,
   minimizable:false,maximizable:false,skipTaskbar:true,hasShadow:false,alwaysOnTop:!!onTop(k),webPreferences:{preload:path.join(__dirname,'preload.js')},
   // A padaria recebe cliques mas nunca o foco do teclado
   ...corner,...(k==='bakery'&&{focusable:false})});
  w.loadFile(path.join(__dirname,k==='music'?'music.html':k==='news'?'news.html':k==='bakery'?'bakery.html':['games','stream'].includes(k)?'index.html':'info.html'));w.once('ready-to-show',()=>{if(c.show)w.showInactive();if(k==='bakery')fullScreen()});
  if(k==='bakery')w.on('show',()=>w.webContents.send('shown'));
  w.on('moved',()=>{if(k==='bakery')closed=null;[c.x,c.y]=w.getPosition();save();if(k==='bakery')fullScreen()})});
 pin();startPlayer();
 tray=new Tray(path.join(__dirname,'tray.png'));tray.setToolTip('Central Widgets');
 tray.on('click',openPanel);tray.on('right-click',openPanel);
 Object.entries(wins).forEach(([k,w])=>{apply(k);w.webContents.on('did-finish-load',()=>{const c=cfg[k].color;if(!['lab','weather','bakery'].includes(k)&&/^#[0-9a-f]{6}$/i.test(c))w.webContents.insertCSS(`main{--c:${c}!important}`)})});
 // Volta a registar o arranque, para apontar sempre para a instalação atual
 if(app.isPackaged&&cfg.login!==false)app.setLoginItemSettings({openAtLogin:true});if(first)save();
 globalShortcut.register('Control+Alt+W',()=>{const shown=Object.values(wins).some(w=>w.isVisible());covered=false;
  Object.keys(wins).forEach(k=>shown?wins[k].hide():cfg[k].show&&wins[k].showInactive())})
});
