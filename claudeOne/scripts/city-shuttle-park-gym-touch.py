from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from urllib.parse import urlsplit
from functools import partial
from threading import Thread
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse,json,time

# Replays real native movement from the old entrance while sampling display
# milestones only. Gameplay and exit are actual touch events, with no save.
parser=argparse.ArgumentParser(description='Replay Park Gym on a real 320×568 Chromium canvas')
parser.add_argument('--chromium',type=Path,required=True,help='path to a test Chromium executable')
args=parser.parse_args()
root=Path(__file__).resolve().parents[2]
class H(SimpleHTTPRequestHandler):
 def do_GET(self):
  if urlsplit(self.path).path=='/games/city-shuttle':self.path='/index.html'
  try:super().do_GET()
  except (ConnectionResetError,BrokenPipeError):pass
 def log_message(self,*args):pass
host=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'claudeOne')))
Thread(target=host.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{host.server_port}'
try:
 with sync_playwright() as p:
  browser=p.chromium.launch(executable_path=str(args.chromium.resolve()),args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking'])
  pg=browser.new_page(viewport={'width':320,'height':568},has_touch=True,is_mobile=True,device_scale_factor=1,reduced_motion='reduce')
  assert pg.viewport_size=={'width':320,'height':568}
  pg.add_init_script("""(()=>{
   const T=window.GymPlay={p:null,q:null,route:[],i:0,lastImage:0,fast:false,waitCue:false,held:false,serial:0,actions:[],bad:[],ledger:null};
   const W=window.Worker,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
   window.Worker=class extends W{
     constructor(...a){super(...a);this.addEventListener("message",({data:f})=>{
       if(f.type==="error")T.bad.push(f.message);
       if(f.type==="gym-ledger")T.ledger=f.ledger;
       if(f.type!=="frame")return;
       if(f.gymLedger)T.ledger=f.gymLedger;
       T.p=f.player;T.q=f.parkGym;T.serial=f.serial;
       if(!f.player)return;
       const g=f.geometry;
       if(T.track&&f.parkGym?.at==="balance"){
         T.slider=null;
         for(let i=0;i<g.length;i+=26){
           if(g[i+10]===6&&Math.abs(g[i+1]-1.645)<.003&&Math.abs(g[i+2]+212.252)<.003&&Math.abs(g[i+3]-.0735)<.0002){
             T.slider=g[i];break;
           }
         }
       }
       T.pads=0;if(!T.findPads)return;
       for(let i=0;i<g.length;i+=26){
         if(g[i+16]!==1||g[i+10]!==13||Math.hypot(g[i]-f.player.x,g[i+2]-f.player.z)>=.65)continue;
         const a=g[i+3],b=g[i+5];
         if(Math.abs(a-.202)<.002&&Math.abs(b-.235)<.002||Math.abs(a-.235)<.002&&Math.abs(b-.202)<.002)T.pads++;
       }
     });}
     postMessage(m,...rest){
       if(m.type==="park-gym")T.actions.push([m.key,m.at,m.serial]);
       if(m.type==="frame"&&m.dt>0&&T.p){
         const p=T.p;
         let q=T.route[T.i],d=()=>q?Math.hypot(q[0]-p.x,q[1]-p.z):Infinity;
         while(q&&d()<.089)q=T.route[++T.i];
         if(q){
           const dt=Math.min(.099,d()/7.6),a=wrap(Math.atan2(q[0]-p.x,p.z-q[1])-p.yaw);
           m={...m,dt,flags:Math.abs(a)>.7?0:d()>.63?17:1,turnX:a/(1.7*dt),turnY:0,weather:'clear'};
         }else if(T.face){
           const dt=.075,a=wrap(Math.atan2(T.face[0]-p.x,p.z-T.face[1])-p.yaw);
           if(Math.abs(a)<.028)T.face=null;
           m={...m,dt,flags:0,turnX:a/(1.7*dt),turnY:0,weather:'clear'};
         }else{
           const dt=(T.waitCue&&!T.q?.cue||T.settle||T.held) ? .099 : .005;
           m={...m,dt,flags:T.held?m.flags:0,turnX:0,turnY:0,weather:'clear'};
         }
       }
       return super.postMessage(m,...rest);
     }
   };
   let original;
   Object.defineProperty(window,"CityShuttleOriginal",{configurable:true,get:()=>original,set(o){
     original={...o,create(gl,...a){
       const made=o.create(gl,...a);
       return {...made,draw(frame,...opts){
         if(T.fast&&!frame.scene)return true;
         const ok=made.draw(frame,...opts);
         if(gl.getError()!==0)T.bad.push("WebGL drawing failed");
         T.lastImage++;
         return ok;
       }};
     }};
   }});
   localStorage.setItem('claudeOne:city-shuttle-flight:v2',JSON.stringify({perspective:'third',muted:true,detailed:false,weather:'clear',lighting:'auto'}));
  })()""")
  pg.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base+'/') else r.abort())
  fails=[];pg.on('pageerror',lambda e:fails.append(str(e)))
  def wait(expr,timeout=90000):
   try:pg.wait_for_function(expr,timeout=timeout)
   except Exception:
    print(json.dumps(pg.evaluate('GymPlay'),ensure_ascii=False)[:4500],flush=True);raise
  def resize():
   result=pg.evaluate("""()=>{const canvas=document.querySelector('[data-cs-canvas]'),stage=document.querySelector('[data-cs-stage]'),r=canvas.getBoundingClientRect();return [innerWidth,innerHeight,r.width,r.height,stage.dataset.engine]}""")
   assert result==[320,568,320,568,'rust-wasm'],result
  def show(tag):
   count=pg.evaluate("GymPlay.fast=false;GymPlay.lastImage")
   wait(f"()=>GymPlay.lastImage>{count}",65000)
   assert not pg.evaluate('GymPlay.bad'),pg.evaluate('GymPlay.bad')
   pg.evaluate("GymPlay.fast=true")
   print('render '+tag,flush=True)
  def key(k,label):
   btn=pg.locator(f'[data-gym-key="{k}"]:visible')
   btn.wait_for(state='visible',timeout=40000)
   data=btn.evaluate("""b=>{const r=b.getBoundingClientRect(),c=document.querySelector('canvas[data-cs-canvas]').getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {label:b.textContent,x,y,w:r.width,h:r.height,hit:document.elementFromPoint(x,y)===b&&r.left>=c.left&&r.right<=c.right&&r.top>=c.top&&r.bottom<=c.bottom}}""")
   assert data['label']==label and data['hit'] and min(data['w'],data['h'])>=43.95,data
   return data
  hits=[]
  def tap(k,label):
   data=key(k,label);count=pg.evaluate('GymPlay.actions.length')
   pg.touchscreen.tap(data['x'],data['y'])
   wait(f'()=>GymPlay.actions.length==={count+1}',40000)
   hits.append([k,label,data['w'],data['h']])
  def go(route):
   pg.evaluate("route=>{GymPlay.fast=true;GymPlay.route=route;GymPlay.i=0;}",route)
   wait("()=>GymPlay.i===GymPlay.route.length&&GymPlay.p?.speed<.25",175000)
  def face(x,z):
   pg.evaluate("point=>{GymPlay.face=point}",[x,z])
   wait("()=>!GymPlay.face")
  t=time.monotonic()
  pg.goto(base+'/games/city-shuttle?playtest=1',wait_until='domcontentloaded',timeout=90000)
  wait("()=>document.querySelector('[data-cs-canvas]')?.dataset.position&&document.querySelector('[data-cs-stage]')?.dataset.objects",130000)
  resize();print('full production opening 320×568',flush=True)
  pg.locator('[data-cs-startpoint]').evaluate("""el=>{el.value='park-children';if(el.value!=='park-children')throw Error('old registered entrance missing');el.dispatchEvent(new Event('change',{bubbles:true}));}""")
  wait("()=>Math.hypot(GymPlay.p?.x+2330,GymPlay.p?.z+309)<.22",120000)
  if pg.locator('[data-cs-start]').is_visible():pg.locator('[data-cs-start]').tap(timeout=45000)
  pg.evaluate("GymPlay.fast=true")
  lot=pg.evaluate("""()=>{const l=CityShuttleParkGymLot;return {path:l.PATH,n:l.NODES,x:l.X,z:l.Z,d:l.DOOR}}""")
  N,X,Z,D=lot['n'],lot['x'],lot['z'],lot['d']
  xy=lambda n:[n['x'],n['z']]
  go(lot['path']+[[X,Z+.3],xy(N['step'])])
  wait("()=>GymPlay.q?.e==='跟四拍'")
  face(N['step']['x'],N['step']['z']-1.2)
  print('native old route at physical step boards',flush=True)
  show('step board / real WebGL')
  tap('E','跟四拍')
  pg.evaluate("GymPlay.waitCue=true")
  for i,k in enumerate(['E','F','E','F']):
   cue='gold' if k=='E' else 'mint'
   wait(f"()=>GymPlay.q?.cue==='{cue}'&&GymPlay.q?.line.includes('第 {i+1}/4 步')",40000)
   key('E','踩左');key('F','踩右')
   tap(k,'踩左' if k=='E' else '踩右')
  wait("()=>GymPlay.ledger?.marks===1")
  pg.evaluate("GymPlay.waitCue=false")
  print('four real touches recorded the step result',flush=True)
  go([[X,Z+.3],xy(N['balance'])])
  face(N['balance']['x'],N['balance']['z']-1.2)
  pg.evaluate("GymPlay.track=GymPlay.settle=true")
  tap('E','试滑轨')
  wait("()=>GymPlay.q?.e==='向左推'&&GymPlay.slider!==null")
  key('E','向左推')
  rail_moves=[]
  for i in range(3):
   ticket,old=pg.evaluate("[GymPlay.q.serial,GymPlay.slider]")
   tap('F','向右推')
   # Sending a touch is not an acknowledgement. Let the real next ticket
   # arrive and the actual carriage move before again pushing its handle.
   wait(f"()=>GymPlay.q?.serial>{ticket}&&GymPlay.slider!==null&&GymPlay.slider>{old+.111}",52000)
   rail_moves.append(round(pg.evaluate("GymPlay.slider")-old,4))
  assert pg.evaluate("GymPlay.actions.filter(a=>a[0]==='F'&&a[1]==='balance').map(a=>a[2])")==sorted(set(pg.evaluate("GymPlay.actions.filter(a=>a[0]==='F'&&a[1]==='balance').map(a=>a[2])")))
  wait("()=>GymPlay.ledger?.marks===3")
  print('mobile handles moved real carriage '+repr(rail_moves),flush=True)
  pg.evaluate("GymPlay.settle=false")
  show('settled slider / real WebGL')
  go([[X,Z+.3],xy(N['rack'])])
  pg.evaluate("GymPlay.findPads=true")
  tap('E','戴护肩')
  wait("()=>GymPlay.q?.coat&&GymPlay.pads===4&&GymPlay.p?.showBody")
  show('worn foam / real WebGL')
  go([[X,Z+.3],[X,D['z']-.96]])
  pg.evaluate("r=>{GymPlay.route=r;GymPlay.i=0;}",[[X,D['z']+.9]])
  wait("()=>GymPlay.q?.blocked&&GymPlay.q?.f==='摘护肩'",45000)
  pg.evaluate("GymPlay.route=[];GymPlay.i=0")
  tap('F','摘护肩')
  wait("()=>!GymPlay.q?.coat&&GymPlay.pads===0&&GymPlay.ledger?.returned===1")
  face(X,D['z']+1.8)
  control=pg.locator('[data-touch-key="KeyW"]:visible').evaluate("""b=>{const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2;return {x,y,w:r.width,h:r.height,hit:document.elementFromPoint(x,y)===b};}""")
  assert control['hit'] and min(control['w'],control['h'])>=43.95,control
  device=pg.context.new_cdp_session(pg)
  pg.evaluate("GymPlay.held=true")
  device.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':control['x'],'y':control['y']}]})
  wait(f"()=>GymPlay.p.z>{D['z']+.74}",55000)
  device.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  pg.evaluate("GymPlay.held=false")
  wait("()=>GymPlay.p.speed<.25&&!document.querySelector('[data-touch-key=KeyW]').hasAttribute('data-held')")
  show('walked out the same real door / real WebGL')
  assert not fails,fails
  print(json.dumps({'320':True,'elapsed':round(time.monotonic()-t,2),'hits':hits,'railMoves':rail_moves,'last':pg.evaluate("({p:GymPlay.p,serial:GymPlay.serial,ledger:GymPlay.ledger,actions:GymPlay.actions,lastImage:GymPlay.lastImage})")},ensure_ascii=False),flush=True)
  browser.close()
finally:
 host.shutdown()
 host.server_close()
