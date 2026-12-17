'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../js/city-shuttle-cart-race'),L=require('../js/city-shuttle-cart-course');
const W=require('../js/city-shuttle-westland'),C=L.COURSE,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const before=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const ground=(x,z)=>W.heightAt(x,z);
function drive(line,hooks,opts={}){
  const g=R.create({course:C,...hooks,ledger:opts.ledger});
  const parked=g.pose(),view=g.view(parked);
  assert.equal(g.act({serial:view.serial,key:'E'},parked),true);
  let f=null,high=0,turns=0,last=parked;
  for(let i=0;i<9500;i++){
    const p=g.pose();f=g.view(p);
    if(f.phase==='result')return {g,f,high,turns};
    assert.ok(p.readings.length===4&&p.readings.every(q=>Math.abs(q.y-hooks.ground(q.x,q.z))<1e-8));
    assert.ok(before(last,p)<.25,'must not snap the vehicle between start, forks or finish');
    last=p;
    const here=R.nearest(p,[line]),lead=Math.min(4.1,Math.max(1.55,p.speed*.33+1.4)),target=R.atLength(line,here.progress+lead);
    const error=wrap(Math.atan2(target.x-p.x,p.z-target.z)-p.yaw);
    const turn=Math.abs(wrap(R.atLength(line,here.progress+6.5).yaw-here.yaw));
    let cap=turn>.85?2.25:turn>.50?4.0:turn>.20?7.0:12.0;
    if(line.id==='gravel'&&line.gates.some(x=>Math.abs(here.progress-x)<3.5))cap=Math.min(cap,4.8);
    const steer=Math.abs(error)>.024?Math.sign(error):0;
    const brake=p.speed>cap||(p.speed>4.3&&Math.abs(error)>.56);
    g.advance(.01,{steer,brake,push:p.speed<2.3,wet:opts.wet||0});
    high=Math.max(high,p.speed);if(steer)turns++;
  }
  assert.fail(JSON.stringify({line:line.id,view:f}));
}
test('three true ground routes split well apart, descend, and use separated clocks',()=>{
  assert.deepEqual(C.lines.map(l=>l.id),['pine','chute','gravel']);
  assert.ok(C.lines.every(l=>l.gates.length===2&&ground(C.start.x,C.start.z)-ground(C.finish.x,C.finish.z)>48));
  const options=C.lines.map(l=>R.atLength(l,l.length*.46));
  for(let i=1;i<options.length;i++)for(let j=0;j<i;j++)assert.ok(before(options[i],options[j])>12);
  for(const path of L.MAP)assert.ok(path.points.every(p=>p[1]===ground(p[0],p[2])));
});
test('drive and brake all three branches, preserve individual times, and emit distinct actual achievements',t=>{
  let ledger;
  const runs=C.lines.map(line=>{
    const {g,f,turns,high}=drive(line,{ground},{ledger});
    assert.equal(f.route,line.id);assert.equal(f.speed,0);assert.equal(f.gate,2);
    assert.ok(f.result.newBest&&f.result.ms>9000&&f.result.ms<40000&&turns>25&&high>8);
    assert.ok(f.result.badge);
    ledger=g.takeLedger();assert.equal(g.takeLedger(),null);
    const off=g.act({serial:f.serial,key:'F'},g.pose());
    assert.ok(Math.hypot(off.x-C.finish.x,off.z-C.finish.z)<4);
    assert.equal(g.active(),false);
    return f.result;
  });
  assert.equal(new Set(runs.map(r=>r.badge)).size,3);
  assert.ok(ledger.times.chute.ms<ledger.times.pine.ms&&ledger.times.pine.ms<ledger.times.gravel.ms);
  assert.equal(ledger.rev,3);
  t.diagnostic(JSON.stringify(runs));
});
test('replays never mint a second prize, unverified flags cannot supply a time and stepping away cannot board',()=>{
  const g=R.create({course:C,ground,ledger:{v:1,rev:1e10,times:{pine:{ms:-5,touches:0},real:{ms:1700,touches:0}}}});
  const p=g.pose(),v=g.view(p),packet={serial:v.serial,key:'E',result:{ms:1900}};
  assert.equal(g.act(packet,{x:p.x+6,y:p.y,z:p.z}),false);
  assert.equal(g.ledger().rev,0);assert.deepEqual(g.ledger().times,{});
  const cue=g.view(p);assert.equal(g.act({serial:cue.serial,key:'E'},p),true);
  assert.equal(g.act(packet,p),false);assert.equal(g.takeLedger(),null);
  g.advance(1,{brake:true});assert.ok(g.view(p).time<=.14);
  g.reset();assert.equal(g.active(),false);assert.equal(g.takeLedger(),null);
});
test('original shipped collision mesh supports the four wheels and whole walking approach',t=>{
  const fs=require('node:fs'),path=require('node:path'),Scene=require('../js/city-shuttle-scene'),Zoo=require('../js/city-shuttle-zoo');
  const dir=path.resolve(__dirname,'..'),url=fs.readFileSync(path.join(dir,'js/city-shuttle-engine-url.js'),'utf8').split('"')[1];
  const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(dir,url)))).exports;
  const packed=Scene.buildPacket().packed,s=Scene.STRIDE;
  let solids=0;for(let i=17;i<packed.length;i+=s)if(packed[i]>.5)solids++;
  const ptr=e.scene_buffer(solids),out=new Float32Array(e.memory.buffer,ptr,solids*s);
  for(let i=0,j=0;i<packed.length;i+=s)if(packed[i+17]>.5){out.set(packed.subarray(i,i+s),j);j+=s;}
  assert.equal(e.scene_commit(solids),solids);
  const ground=(x,z)=>e.floor_height(x,z,W.heightAt(x,z)+1.25,3.2),clear=(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1;
  const routes=C.lines.map(line=>{
    let wheelChecks=0;
    for(let d=0;d<line.finish;d+=.19){
      const p=R.atLength(line,d);
      for(const offset of [0,-.92,.92]){
        const around={x:p.x+offset*Math.cos(p.yaw),z:p.z+offset*Math.sin(p.yaw),yaw:p.yaw};
        const w=R.support(around,ground);
        assert.ok(w&&w.readings.every(q=>Math.abs(q.y-W.heightAt(q.x,q.z))<.083),JSON.stringify({line:line.id,d,offset,around}));
        for(const q of w.readings){
          assert.ok(clear(q.x,q.y+.25,q.z,.167),JSON.stringify({line:line.id,d,offset,q}));
          wheelChecks++;
        }
      }
    }
    const {f}=drive(line,{ground,clear});
    assert.equal(f.route,line.id);assert.equal(f.result.touches,0);
    return {id:line.id,metres:line.length,travel:f.travel,time:f.result.ms,wheelChecks};
  });
  for(const [x,y,z] of [[-3002.5625,56.7572,-1383.7755],[-2992.0596,50.6222,-1381.8846],[-2990.0747,41.4547,-1369.1407]]){
    const local=R.nearest({x,z},[C.byId.gravel]);
    const exit=R.exitAt({x,y,z,yaw:local.yaw},ground,clear,p=>e.reset_player(p.x,p.y,p.z,p.yaw,p.pitch)===1,L.RECOVERY);
    assert.ok(exit,"must always return the player to native walking");
    const [ax,ay,az]=readTiny();
    assert.ok(Math.hypot(ax-exit.x,az-exit.z)<.57&&Math.abs(ay-exit.y)<.55);
  }
  function readTiny(){return new Float32Array(e.memory.buffer,e.state_ptr(),8);}
  const start=Scene.PLAYER_SPAWNS.find(x=>x.id===L.BRIDGE_ID);
  const road=Zoo.PATHS.find(q=>q.id==='westland-ridge-trail').points.filter(([x])=>x>start.x&&x<=L.OPEN[0]).slice().reverse();
  assert.equal(e.reset_player(start.x,start.y,start.z,start.yaw,start.pitch),1);
  const ride=()=>new Float32Array(e.memory.buffer,e.state_ptr(),8);
  let distance=0,ticks=0;
  for(const dest of road.map(([x,,z])=>[x,z]).concat(L.ACCESS)){
    for(let i=0;i<520;i++){
      const [x,y,z,yaw]=ride();
      if(Math.hypot(x-dest[0],z-dest[1])<.12)break;
      e.player_tick(1/60,17,wrap(Math.atan2(dest[0]-x,z-dest[1])-yaw)*60/1.7,0);
      const [u,v,w]=ride();distance+=Math.hypot(u-x,w-z);ticks++;
    }
    const [x,y,z]=ride();
    assert.ok(Math.hypot(x-dest[0],z-dest[1])<.121,JSON.stringify({dest,x,y,z}));
  }
  for(let i=0;i<16;i++)e.player_tick(1/60,0,0,0);
  const [x,y,z]=ride();
  assert.ok(Math.abs(y-ground(x,z))<.23&&Math.abs(y-L.MARK.y)<.36,JSON.stringify({x,y,z,height:ground(x,z),start:L.MARK}));
  assert.ok(R.create({course:C,ground,clear}).view({x,y,z})?.e);
  t.diagnostic(JSON.stringify({routes,distance,ticks,drop:L.MARK.y-ground(C.finish.x,C.finish.z)}));
});

test('a run can be abandoned at a standstill, never snapshots a time or disregards the landing check',()=>{
  let allow=false;
  const g=R.create({course:C,ground,land:()=>allow}),p=g.pose();
  assert.equal(g.act({serial:g.view(p).serial,key:'E'},p),true);
  let cue=g.view(p);
  assert.equal(g.act({serial:cue.serial,key:'F'},p),false);
  for(let i=0;i<6;i++)g.advance(.10,{brake:true});
  cue=g.view(p);assert.equal(cue.f,'弃赛退场');
  assert.equal(g.act({serial:cue.serial,key:'F'},p),false);
  assert.equal(g.active(),true);
  allow=true;
  assert.ok(g.act({serial:cue.serial,key:'F'},p));
  assert.equal(g.active(),false);assert.equal(g.takeLedger(),null);
});

test('the cart card exists only in the game stage, shares E/F and does not overwrite unrelated saves',()=>{
  const fs=require('node:fs'),vm=require('node:vm'),storage=new Map([['calendar','untouched']]);
  const window={CityShuttleCartRace:R,CityShuttleCartCourse:L,
    localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,val)=>storage.set(key,val)}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../js/city-shuttle-cart-ui'),'utf8'),{window});
  const doc={createElement(tag){
    return {tag,ownerDocument:doc,children:[],dataset:{},attrs:{},append(child){child.parent=this;this.children.push(child);},
      remove(){this.parent.children=this.parent.children.filter(node=>node!==this);},setAttribute(k,v){this.attrs[k]=v;}};
  }};
  const stage=doc.createElement('section'),inputs=[];
  const api=window.CityShuttleCartCard.mount({stage,listen:(node,type,fn)=>node[type]=fn,act:k=>inputs.push(k)});
  const [card]=stage.children,[title,line,timer,actions]=card.children,[enter,exit]=actions.children;
  assert.ok(card.hidden);assert.equal(api.update(null,true,true),false);
  assert.equal(api.update({phase:'start',e:'坐进购物车',title:R.HEADING,times:{}},true,false),true);
  assert.ok(!card.hidden&&exit.hidden);
  assert.equal(enter.textContent,'E · 坐进购物车');enter.click({stopPropagation(){}});
  const done={phase:'result',title:R.HEADING,side:'直槽',result:{ms:10400,badge:'风线银章',newBest:true},
    touches:0,e:'再跑一趟',f:'安全退场',time:10.4};
  assert.equal(api.update(done,true,true),true);
  assert.match(line.textContent,/风线银章.*新纪录.*回起跑牌/);
  assert.match(timer.textContent,/直槽.*10.40秒/);
  assert.equal(exit.textContent,'安全退场');exit.click({stopPropagation(){}});
  assert.deepEqual(inputs,['E','F']);
  assert.equal(api.update(done,false,true),false);assert.ok(card.hidden);
  api.dispose();assert.equal(stage.children.length,0);
  window.CityShuttleCartCard.save({v:1,rev:3,times:{chute:{ms:10400,touches:0}}});
  window.CityShuttleCartCard.save({v:1,rev:2,times:{}});
  assert.equal(window.CityShuttleCartCard.load().times.chute.ms,10400);
  assert.equal(storage.get('calendar'),'untouched');
  const style=fs.readFileSync(require('node:path').resolve(__dirname,'../css/city-shuttle-cart.css'),'utf8');
  assert.match(style,/\.cs-stage.*pointer-events:none/);
  assert.match(style,/min-height:44px;min-width:44px/);
  assert.match(style,/ZineDisplayCart\.woff2.*unicode-range:U\+8D2D/);
});

test('ground cart touch hides unused buttons, then restores rail quick travel on the same component',()=>{
  const vm=require('node:vm'),fs=require('node:fs');
  const rootWindow={matchMedia:()=>({matches:true,addEventListener(){}}),addEventListener(){}};
  vm.runInNewContext(fs.readFileSync(require.resolve('../js/city-shuttle-touch'),'utf8'),{window:rootWindow,AbortController});
  const doc={createElement(tag){
    const e={tag,ownerDocument:doc,dataset:{},children:[],attrs:{},addEventListener(){},
      append(child){child.parentElement=this;this.children.push(child);},
      querySelectorAll(q){
        const keys=[...q.matchAll(/data-touch-key="([^"]+)"/g)].map(m=>m[1]);
        return this.children.filter(n=>keys.includes(n.dataset.touchKey));
      },
      querySelector(q){return this.querySelectorAll(q)[0];},
      setAttribute(k,v){this.attrs[k]=v;},
      getAttribute(k){return this.attrs[k];},
      remove(){if(this.parentElement)this.parentElement.children=this.parentElement.children.filter(n=>n!==this);}
    };
    return e;
  }};
  let onCart=true,rail=null;
  const root=doc.createElement('div'),stage=doc.createElement('section'),canvas=doc.createElement('canvas');
  const c=rootWindow.CityShuttleTouch.mount({root,stage,canvas,available:()=>'vehicle',key(){},tap(){},look(){},
    canInteract:()=>true,canTalk:()=>true,rail:()=>rail,groundCart:()=>onCart});
  const vehicle=stage.children[0].children.find(e=>e.className==='cs-touch__vehicle');
  c.update();
  assert.equal(vehicle.querySelector('[data-touch-key="KeyQ"]').hidden,true);
  assert.equal(vehicle.querySelector('[data-touch-key="KeyR"]').hidden,true);
  assert.equal(vehicle.querySelector('[data-touch-key="Space"]').hidden,undefined);
  onCart=false;rail={label:'在站下车',ready:true};
  c.update();
  const skip=vehicle.querySelector('[data-touch-key="skip"]');
  assert.equal(skip.hidden,false);
  assert.equal(skip.disabled,false);
  assert.equal(vehicle.querySelector('[data-touch-key="KeyR"]').hidden,false);
});
