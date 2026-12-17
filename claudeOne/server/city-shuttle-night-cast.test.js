"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const G=require("../js/city-shuttle-geometry"),N=require("../js/city-shuttle-night-lot"),
  C=require("../js/city-shuttle-night-cast"),Street=require("../js/city-shuttle-night-street");
const asset=fs.readFileSync(path.join(__dirname,"../js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(__dirname,"..",asset)))).exports;
const lot=new G.Builder("neon");
N.author(lot);
require("../scripts/city-shuttle-audit-physics.cjs").upload(e,lot.finish());
const clear=(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1;
const reach=(a,b)=>e.static_camera_distance(a.x,a.y,a.z,b.x,b.y,b.z)>.98;
function scene(minute,extra={}){
  const state={program:C.schedule(minute),time:4.2,world:{},rain:0,clear,
    eye:[N.SPAWN.x,N.F+1.64,N.SPAWN.z,N.SPAWN.yaw,.1],aspect:16/9,...extra};
  state.cast=C.ensemble(state);
  return state;
}
function render(state,los=reach){
  const b=new G.Builder("night"),audio=[];
  b.skinPoses=[];b.skinEye=state.eye;
  const metrics=C.draw(b,audio,state,los);
  return {b,audio,metrics};
}
const actor=(state,id)=>state.cast.people.find(a=>a.id==="neon-"+id).pose;
test("the same camera sees a rehearsal, three live stages, a winding-down party and no concert after 03:00",t=>{
  const [day,open,peak,late,closed]=[720,1081,1270,179,180].map(m=>render(scene(m)));
  assert.deepEqual([day,open,peak,late,closed].map(f=>f.metrics.phase),["rehearsal","opening","peak","last-call","closed"]);
  const n=peak.metrics;
  assert.ok(!day.metrics.lit&&n.lit&&!late.metrics.lit);
  assert.ok(n.people>190&&n.people>day.metrics.people*8&&n.visible>80);
  assert.ok(n.stationary>n.passing*2&&n.passing>=30&&n.seats>20);
  assert.ok(open.metrics.people>day.metrics.people&&open.metrics.people<n.people&&late.metrics.people<open.metrics.people);
  assert.deepEqual([n.dance,n.ring,n.mic],[2,1,1]);
  assert.equal(closed.metrics.stationary,0);
  assert.equal(closed.audio.length,0);
  assert.ok(peak.b.skinPoses.length>30);
  assert.ok(peak.b.skinPoses.every(p=>p.joints.every(Number.isFinite)));
  assert.ok(peak.b.objects.every(o=>o.values.every(Number.isFinite)));
  const next=render(scene(1270,{time:4.48})),obj=(frame,name)=>frame.b.objects.find(o=>o.id.endsWith("/"+name)).values;
  assert.notDeepEqual(obj(peak,"air-hoop-0-0").slice(0,3),obj(next,"air-hoop-0-0").slice(0,3));
  assert.notDeepEqual(obj(peak,"show-meter0"),obj(next,"show-meter0"));
  assert.equal(actor(scene(1270,{world:{dancer:"blue"}}),"blue").name,"蓝帽");
  t.diagnostic(JSON.stringify(n));
});
test("rain moves the cascade under a physical roof; two final shows move the guest, the watching crowd and the billboard",()=>{
  const wet=scene(1270,{rain:.66}),dry=scene(1270);
  function roof(state){
    const {x,y,z}=actor(state,"ring");
    return e.static_camera_distance(x,y+1,z,x,y+20,z)<.98;
  }
  assert.equal(roof(wet),true);assert.equal(roof(dry),false);
  assert.ok(wet.cast.people.some(p=>p.gear==="umbrella"));
  const shows=["square","lanes"].map(show=>scene(1270,{world:{show,singer:"guest"}}));
  assert.notEqual(actor(shows[0],"mic").z,actor(shows[1],"mic").z);
  assert.notEqual(shows[0].cast.people.filter(p=>p.place==="dance").length,shows[1].cast.people.filter(p=>p.place==="dance").length);
  assert.deepEqual(shows.map(s=>render(s).b.objects.find(o=>o.id.endsWith("/show-feature")).values[18]),[N.index["整座城合唱"],N.index["唱遍整条街"]]);
});
test("live slots clear the actual stalls in dry, wet and changeover frames; queues do not snap from side to side",t=>{
  let checked=0;
  for(const m of [720,1081,1270,170,203])for(const rain of [0,.23,.35,.57]){
    let prev=new Map();
    for(let tick=0;tick<40;tick++){
      const state=scene(m,{time:tick*.1,rain,world:{spread:true,show:"lanes",singer:"guest",dancer:"blue"}});
      const {people}=state.cast;
      const next=new Map();
      for(const {id,pose,role} of people){
        assert.ok(!next.has(id));next.set(id,pose);
        const {x,y,z}=pose;
        assert.ok(clear(x,y+.8,z,.265)&&clear(x,y+1.17,z,.265)&&clear(x,y+1.53,z,.202),id);
        if(role==="line"&&prev.has(id))assert.ok(Math.hypot(prev.get(id).x-x,prev.get(id).z-z)<.05,id);
        checked++;
      }
      prev=next;
    }
  }
  t.diagnostic(JSON.stringify({poses:checked}));
});
test("the three musical leads, call-and-response groups, repeat notes, distance and occlusion reach the positional mixer",()=>{
  const tea=N.NODES.tea,eye=[tea.x,tea.y+1.61,tea.z,0,0];
  const sounds=(lead,noteSeq,blocked=false)=>render(scene(1300,{eye,world:{lead,noteSeq,focus:"tea",note:"high",response:"balcony"}}),()=>!blocked).audio;
  const a=sounds("drum",8),b=sounds("voice",9),c=sounds("crowd",9),d=sounds("crowd",9,true);
  assert.ok(a.some(o=>o.kind==="neon-break")&&b.some(o=>o.kind==="neon-solo"));
  assert.equal(c.filter(o=>o.kind==="neon-outro").length,2);
  const cup=f=>f.find(o=>o.kind==="neon-cup");
  assert.equal(cup(a).oneShot,true);
  assert.deepEqual([a,b,c].map(f=>cup(f).event),[8,9,9]);
  assert.ok(cup(c).muffle<cup(d).muffle&&cup(c).gain>cup(d).gain);
  assert.equal(render(scene(1300,{eye:[N.X+75,2,N.Z,0,0]})).audio.length,0);
});
test("only a current, nearby, on-foot ticket can change the clock or story; both cancel on leaving",()=>{
  const street=Street.create({clear,reach,seed:91});
  const update=(player=N.SPAWN,minutes=720,busy=false)=>{
    street.update({dt:.02,time:1,eye:[player.x,player.y+1.6,player.z,0,0],clock:{minutes},rain:0,aspect:1.4,player,busy});
    return street.view();
  };
  const at=update(),wait={serial:at.serial,at:"",key:"wait"};
  assert.equal(at.target,"screen");
  assert.equal(street.act(wait,N.PT(5,0)),false);
  assert.equal(street.act(wait,N.SPAWN).minute,1260);
  assert.equal(street.act(wait,N.SPAWN),false);
  const night=update(N.SPAWN,1260);
  assert.equal(night.wait,720);
  const intro=update(N.NODES.screen,1260);
  assert.equal(intro.at,"screen");
  const accept={serial:intro.serial,at:"screen",key:"E"};
  assert.equal(street.act(accept,N.NODES.tea),false);
  assert.ok(street.act(accept,N.NODES.screen).ledger);
  assert.equal(street.act(accept,N.NODES.screen),false);
  assert.equal(update(N.NODES.screen,1260).world.stage,1);
  assert.equal(update(N.NODES.screen,1260,true),null);
  assert.equal(update(N.PT(-200,-200),1260),null);
});

test("the front row changes leaders smoothly without walkers cutting across the entry lens",t=>{
  let poses=0,closest=Infinity,nearestLens=Infinity,step=0;
  const p=N.SPAWN,{sin,cos}=Math;
  // Mirror the ordinary third-person shoulder offset in the Worker.
  const eyeX=p.x-sin(p.yaw)*cos(p.pitch)*4.15+cos(p.yaw)*.61;
  const eyeZ=p.z+cos(p.yaw)*cos(p.pitch)*4.15+sin(p.yaw)*.61;
  for(const rain of [0,.65]){
    let previous=new Map();
    for(let tick=0;tick<=560;tick++){
      const {cast}=scene(1270,{time:tick*.1,rain,observer:N.SPAWN});
      const frame=new Map();
      for(const {id,pose:{x,z}} of cast.people){
        frame.set(id,[x,z]);poses++;
        const d=Math.hypot(x-N.SPAWN.x,z-N.SPAWN.z);
        closest=Math.min(closest,d);
        nearestLens=Math.min(nearestLens,Math.hypot(x-eyeX,z-eyeZ));
        if(previous.has(id)){
          const [a,b]=previous.get(id);
          step=Math.max(step,Math.hypot(a-x,b-z));
        }
      }
      assert.equal(cast.people.filter(a=>a.role==="passing").length,42);
      previous=frame;
    }
  }
  assert.ok(closest>2&&nearestLens>2.5&&step<.245);
  t.diagnostic(JSON.stringify({poses,closest,nearestLens,step}));
});

test("night lamps are small, local, respect the light limit and leave motion reduction steady",()=>{
  const lamps=(m,time,reduced)=>render(scene(m,{time,reduced})).b.objects
    .filter(o=>o.id.includes("/lens-")).map(o=>o.values);
  assert.equal(lamps(720,1,false).length,0);
  const a=lamps(1270,1,true),b=lamps(1270,1.8,true);
  assert.equal(a.length,14);
  assert.deepEqual(a,b);
  assert.notDeepEqual(a,lamps(1270,1.8,false));
  for(const f of a){
    assert.equal(f[10],6);
    assert.ok(f[12]>1.8&&f[23]<=18&&f[17]===0&&Math.max(f[3],f[4],f[5])<.1);
  }
});

test("alternate real-night playlists use two physical prop kits, stage letters, body phrases and distinct played sources",t=>{
  const report={};
  for(const minute of [1091,1270,1490,150])for(const rain of [0,.82]){
    const options={time:6.81,rain,aspect:390/844};
    const frames=[1,2].map(nightOrdinal=>scene(minute,{...options,world:{nightOrdinal}}));
    const by=frames.map(s=>render(s)),prop=(f,id)=>f.b.objects.filter(o=>o.id.includes(id)),voice=f=>f.audio.find(a=>a.id==="neon-singer")?.kind,
      drum=f=>f.audio.find(a=>a.id==="neon-drum")?.kind,screen=f=>f.b.objects.find(o=>o.id.endsWith("/show-feature")).values[18];
    assert.deepEqual(by.map(f=>f.metrics.bill),["brass","silk"]);
    assert.deepEqual(by.map(f=>[f.metrics.dance,f.metrics.ring,f.metrics.mic]),[[2,1,1],[2,1,1]]);
    assert.deepEqual(by.map(f=>[prop(f,"/air-hoop-").length,prop(f,"/falling-silk-").length]),[[36,0],[0,18]]);
    assert.deepEqual(by.map(voice),["neon-voice","neon-solo"]);
    assert.deepEqual(by.map(drum),["neon-drum","neon-break"]);
    assert.deepEqual(by.map(screen),minute<360?[N.index["末班副歌"],N.index["末班副歌"]]:[N.index["金丝杂技"],N.index["反拍俱乐部"]]);
    assert.notDeepEqual(actor(frames[0],"dance").handTargets,actor(frames[1],"dance").handTargets);
    assert.ok(Math.abs(by[0].metrics.people-by[1].metrics.people)<=6);
    report[minute+"/"+rain]=by.map(f=>[f.metrics.people,f.metrics.visible,voice(f),drum(f)]);
    for(const [i,f] of by.entries()){
      assert.ok(f.b.objects.filter(o=>o.id.includes("/neon-stage/")).length<360);
      assert.ok(prop(f,i?"/falling-silk-":"/air-hoop-").every(o=>o.values[17]===0&&
        o.values.every(Number.isFinite)&&o.values[1]>.88&&o.values[1]<3.31));
    }
  }
  for(const world of [
    {nightOrdinal:2,focus:"ring",event:"ring",cue:"high"},
    {nightOrdinal:2,show:"lanes",singer:"guest"},
    {nightOrdinal:2,focus:"mic",lead:"voice"}
  ]){
    const f=render(scene(1270,{world}));
    assert.equal(f.metrics.billProp,"balls");
    assert.equal(f.b.objects.filter(o=>/\/trick\d$/.test(o.id)).length,3);
  }
  const audio=require("../js/city-shuttle-audio");
  for(const pair of [["neon-voice","neon-solo"],["neon-drum","neon-break"]]){
    const [a,b]=pair.map(k=>audio.synthesize(k,12000,7.2,7));
    assert.equal(a.length,b.length);
    const power=a.reduce((n,x,i)=>n+(x-b[i])**2,0)/a.length;
    assert.ok(power>.00015,JSON.stringify({pair,power}));
  }
  t.diagnostic(JSON.stringify(report));
});
test("physical circus migrates as the same actor under the canopy; ring and silk traces freeze with reduced motion",t=>{
  let steps=0,wet=null;
  for(const nightOrdinal of [1,2]){
    let previous=null;
    for(let k=0;k<=100;k++){
      const rain=k*.01,time=5.91+k*.04,world={nightOrdinal},s=scene(1270,{rain,time,world});
      const q=actor(s,"ring");
      const sky=e.static_camera_distance(q.x,q.y+1,q.z,q.x,q.y+18,q.z);
      if(!k)assert.ok(sky>.99);
      if(k===100){assert.ok(sky<.40);wet=q.x;}
      if(previous)assert.ok(q.x>=previous.x&&Math.hypot(q.x-previous.x,q.z-previous.z)<.37);
      previous=q;steps++;
      assert.ok([.33,.68,1.08,1.52].every(h=>clear(q.x,q.y+h,q.z,.257)));
    }
    const still=time=>render(scene(1270,{time,rain:.82,world:{nightOrdinal},reduced:true})).b.objects
      .filter(o=>o.id.includes(nightOrdinal===1?"air-hoop":"falling-silk")).map(o=>o.values);
    assert.deepEqual(still(1.67),still(472.8));
  }
  t.diagnostic(JSON.stringify({steps,coveredX:wet}));
});
test("the real street controller keeps one night across midnight and resumes right after a reopened second night",()=>{
  const hook={seed:41,clear,reach},street=Street.create(hook);
  const p=N.SPAWN,eye=[p.x,p.y+1.64,p.z,p.yaw,p.pitch];
  const slice=(street,minutes,time)=>{
    const out=street.update({dt:.073,time,eye,clock:{minutes},rain:0,aspect:390/844,reduced:false,player:p,busy:false});
    const b=new G.Builder("current"),audio=[];
    assert.ok(out);const m=out(b,audio);
    return {m,ledger:street.drain(),state:street.view(),audio};
  };
  assert.equal(slice(street,968,1).m.bill,"");
  assert.equal(slice(street,1250,2).m.bill,"brass");
  assert.deepEqual([slice(street,1439.77,3).m.night,slice(street,.1,4).m.night],[1,1]);
  assert.equal(slice(street,142,5).m.lastCall,true);
  const stopped=slice(street,180.25,6);
  assert.equal(stopped.m.phase,"closed");assert.equal(stopped.m.bill,"");assert.equal(stopped.audio.length,0);
  assert.equal(slice(street,930,7).m.phase,"rehearsal");
  const second=slice(street,1270,8);
  assert.equal(second.m.bill,"silk");assert.equal(second.m.night,2);
  assert.equal(second.ledger.night,2);
  const reopened=Street.create({...hook,ledger:second.ledger});
  const resumed=slice(reopened,1270,9);
  assert.equal(resumed.m.night,2);assert.equal(resumed.m.bill,"silk");
});
