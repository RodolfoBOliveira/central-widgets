"""Abre cada widget com dados de exemplo e mede nos pixeis se botoes e icones estao ao centro.
Requer: pip install playwright pillow  e  playwright install chromium"""
import json,io,sys,time
from pathlib import Path
SRC=(Path(__file__).resolve().parent.parent/'src').as_uri(); OUT=Path(__file__).resolve().parent/'out'; OUT.mkdir(exist_ok=True)
sys.stdout.reconfigure(encoding='utf-8')
from PIL import Image
from playwright.sync_api import sync_playwright
now=int(time.time()*1000); S={'Mini':(190,185),'Pequeno':(250,240),'Medio':(330,310),'Grande':(440,410)}
def wx(c,day=1,wind=18):return {'kind':'weather','lang':'pt','o':{'days':4},'d':{'city':'Paris','now':{'temperature_2m':11,'weather_code':c,'is_day':day,'wind_speed_10m':wind},'daily':{'time':['2026-12-28','2026-12-29','2026-12-30','2026-12-31'],'weather_code':[c,61,73,95],'temperature_2m_max':[14,13,9,12],'temperature_2m_min':[6,7,1,5],'wind_speed_10m_max':[18,30,8,40]}}}
D={'pc':{'kind':'pc','lang':'pt','o':{'ookla':True},'d':{'cpu':9,'ram':47,'temp':{'cpu':52,'gpu':41},'speed':{'down':473,'up':104,'ping':14,'date':now}}},
'lab':{'kind':'lab','lang':'pt','o':{},'d':[{'host':'192.168.1.10','up':True,'name':'Servidor','ms':1,'services':['SSH','HTTP','SMB']},{'host':'192.168.1.20','up':False,'name':'Backup','services':[]}]},
'agenda':{'kind':'agenda','lang':'pt','o':{},'d':[{'title':'Reunião','date':now+9*864e5},{'title':'Dentista','date':now+18*864e5}]},
'agenda1':{'kind':'agenda','lang':'en','o':{},'d':[{'title':'Reunião','date':now+7*864e5}]},
'agendafull':{'kind':'agenda','lang':'fr','o':{},'d':[{'title':t,'date':now+n*864e5} for t,n in [('Soutenance du projet de sécurité informatique',0),('Dentiste',2),('Examen',9),('Rendez-vous très long à la mairie',30),('Voyage',60),('Impôts',120),('Anniversaire',200),('Concert',300)]]},
'free':{'kind':'free','lang':'pt','o':{},'d':[{'title':'Monument Valley 3','img':'','end':'2026-12-31T16:00','where':'Epic Games','url':'x'}]},
'bakery':None,'bakeryready':None,
'labempty':{'kind':'lab','lang':'pt','o':{},'d':[]}}
for n,c,d in [('sun',0,1),('night',0,0),('partly',2,1),('partlyN',2,0),('cloudy',3,1),('fog',45,1),('drizzle',51,1),('rain',63,1),('snow',73,1),('storm',95,1)]:D['w_'+n]=wx(c,d)
state={'lang':'pt','w':{k:{} for k in ['games','stream','music','news','agenda','pc','lab','free','weather','bakery']},'opacity':100,'lock':{},'agenda':[{'title':'Reunião','date':now}],'hosts':['Servidor=192.168.1.10','192.168.1.20'],'city':'Paris','cats':['Mundo'],'newsOff':[],'newsAuto':False,'block':[],'feeds':[],'names':{'games':'Jogos','stream':'Streaming','music':'Spotify','news':'Notícias','agenda':'Agenda','pc':'PC','lab':'Home lab','free':'Jogos grátis','weather':'Meteorologia','bakery':'Migalha'},'found':{'games':[{'name':'Steam','icon':''}],'stream':[]},'hidden':[],'size':'Médio','sizes':['Mini','Pequeno','Médio','Grande'],'top':False,'show':{},'login':True}
rss='<rss><channel>'+''.join(f'<item><title>Leaders agree new climate deal after long talks {i}</title><link>https://x/{i}</link><description>Negotiators reached an agreement overnight after two weeks of talks, with new targets for the next decade.</description><pubDate>Mon, 28 Dec 2026 00:0{i}:00 GMT</pubDate></item>' for i in range(4))+'</channel></rss>'
# Migalha: vista aberta com o forno a cozer, ou com um pão pronto
def bk(k):
  a=-9e5 if k=='bakeryready' else -6e4
  return {'done':False,'reward':10,'pay':{'coins':165,'xp':5},'level':{'n':3,'xp':12,'need':30},'s':{'up':{'oven':0,'pantry':0},'xp':42,'coins':45,'slots':2,'recipes':['bread','cornbread'],'order':{'bread':2,'cornbread':1},'orderAt':now,'queue':[{'p':'bread','start':now+a,'end':now+a+3e5}],'stock':{i:{'n':n,'t':now} for i,n in [('wheat',6),('corn',2),('egg',1)]},'tray':{'bread':1,'cornbread':0}},'info':{'upgrades':{'oven':{'price':300,'level':3},'pantry':{'price':250,'level':2}},'slot':{'price':200,'max':3},'products':{'bread':{'needs':{'wheat':3},'price':20,'unlock':0,'time':3e5},'cornbread':{'needs':{'corn':2,'egg':2},'price':70,'unlock':0,'time':18e5},'cookie':{'needs':{'wheat':2,'egg':1},'price':50,'unlock':150,'level':2,'time':18e4},'muffin':{'needs':{'wheat':2,'corn':1,'egg':2},'price':130,'unlock':400,'level':4,'time':48e4}},'ingredients':{'wheat':{'max':12,'every':12e4},'corn':{'max':6,'every':6e5},'egg':{'max':6,'every':72e4}}},'fast':False,'lang':'pt','fx':False,'sound':False,'shown':True}
def api(k,lock=False):return '''window.api=new Proxy({locked:async()=>%s,state:async()=>(%s),bakery:async()=>(%s),data:async()=>(%s),news:async()=>({auto:false,block:[],feeds:[{cat:'IA',source:'The Verge',color:'#f472b6',xml:%s}]}),
list:async()=>[['Steam','#1a9fff'],['Epic Games','#c9c9d4'],['Xbox','#3ddc68']].map(([name,color])=>({name,color,url:'',icon:''})),
set:async(k,v)=>{(window.calls??=[]).push([k,v])},onSong:f=>setTimeout(()=>f({title:'Midnight City',artist:'M83',playing:%s,pos:60,len:240,vol:60,art:''}),50)},{get:(t,p)=>t[p]||(()=>{})});'''%(json.dumps(lock),json.dumps(state),json.dumps(bk(k)),json.dumps(D.get(k)),json.dumps(rss),json.dumps(k!='paused'))
W=[('index','games'),('music','music'),('music','paused'),('news','news')]+[('bakery' if k.startswith('bakery') else 'info',k) for k in D]
SEL=['#lock','#menu','#fold','#badge','#level span','#prev','#next','nav button','#cover','.s.on .hero:not(.count)','.s.on .s>b','.s.on b:not(.word)']
HIDE='*::before,*::after{transition:none!important;visibility:hidden!important}*{visibility:hidden!important;transition:none!important;animation:none!important}html,body{background:#000!important}[data-tt],[data-tt] *{visibility:visible!important;background:none!important;box-shadow:none!important;filter:none!important;text-shadow:none!important;color:#fff!important;opacity:1!important}.timer,.timer *{visibility:hidden!important}[data-tt]{border-color:transparent!important}'
bad=n=0; worst=0
def ink(p,el,label,size):
  global bad,n,worst
  el.evaluate("e=>e.setAttribute('data-tt','')")
  b=el.bounding_box()
  im=Image.open(io.BytesIO(p.screenshot())).convert('L'); el.evaluate("e=>e.removeAttribute('data-tt')")
  k=4; m=3; ox,oy=max(0,int((b['x']-m)*k)),max(0,int((b['y']-m)*k)); im=im.crop((ox,oy,int((b['x']+b['width']+m)*k),int((b['y']+b['height']+m)*k)))
  bb=im.point(lambda v:255 if v>100 else 0).getbbox()
  if not bb:return
  dx=(ox+(bb[0]+bb[2])/2)/k-(b['x']+b['width']/2); dy=(oy+(bb[1]+bb[3])/2)/k-(b['y']+b['height']/2)
  n+=1; worst=max(worst,abs(dx),abs(dy))
  if 'toggle' in label and size[1]=='paused':return # play: centro ótico
  if abs(dx)>.75 or abs(dy)>.75: bad+=1; print('FORA',size,label,round(dx,2),round(dy,2),'de',round(b['width']))
with sync_playwright() as pw:
  br=pw.chromium.launch(); print('chromium',br.version)
  for s,(w,h) in S.items():
    for f,k in W:
      if len(sys.argv)>1 and sys.argv[1] not in k:continue
      ww,hh=(round(w*1.3),round(h*1.55)) if f=='news' else (round(w*1.15),round(h*2.08)) if f=='bakery' else (w,h)
      p=br.new_page(viewport={'width':ww,'height':hh},device_scale_factor=4); errs=[]
      p.on('pageerror',lambda e:errs.append(str(e))); p.add_init_script(api(k))
      p.goto(f'{SRC}/{f}.html'); p.wait_for_timeout(1500 if k.startswith('w_') else 500)
      p.add_style_tag(content='html{background:linear-gradient(120deg,#12082e,#5a0a8a)!important}')
      p.mouse.move(ww/2,hh/2); p.wait_for_timeout(350); p.screenshot(path=OUT/f'{s}_{k}.png')
      if errs:bad+=1;print('ERRO',k,errs)
      if not k.startswith('w_') or s=='Medio':
        p.mouse.move(1,1);p.wait_for_timeout(450);st=p.add_style_tag(content=HIDE);p.wait_for_timeout(80); done=set()
        for q in SEL:
          for i,e in enumerate(p.query_selector_all(q)):
            if not e.is_visible() and not e.bounding_box():continue
            if q=='.s.on b' and k=='pc':continue
            ink(p,e,q+str(i)+('toggle' if e.get_attribute('id')=='toggle' else ''),(s,k))
      p.close()
  for pg in ['','lab','weather','agenda','bakery']:
    p=br.new_page(viewport={'width':340,'height':600},device_scale_factor=4);errs=[];p.on('pageerror',lambda e:errs.append(str(e)));p.add_init_script(api('x'));p.goto(SRC+'/panel.html#'+pg);p.wait_for_timeout(500);p.screenshot(path=OUT/f'panel_{pg}.png')
    if errs:bad+=1;print('ERRO painel',errs)
    if pg=='lab':
      p.fill('.c input.nm >> nth=1','Backup');p.keyboard.press('Enter');i=p.query_selector_all('.f input');i[0].fill('Router');i[1].fill('192.168.1.1');p.click('.add');p.wait_for_timeout(100);print('chamadas',p.evaluate('window.calls'))
    p.add_style_tag(content=HIDE);p.wait_for_timeout(300)
    for q in ['.ic','.c>button:not(.sw)','.month button','.days button']:
      for i,e in enumerate(p.query_selector_all(q)[:31]):
        b=e.bounding_box()
        if b and b['y']+b['height']<600:ink(p,e,q+str(i),('painel',pg))
    p.close()
print('medidos',n,'fora',bad,'pior desvio px',round(worst,2)); sys.exit(bad>0)
