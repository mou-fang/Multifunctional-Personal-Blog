'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const vm=require('node:vm'),path=require('node:path'),fs=require('node:fs');
const Scene=require('../js/city-shuttle-scene'),City=require('../js/city-shuttle-city');
const Visits=require('../js/city-shuttle-street-visits'),Streets=require('../js/city-shuttle-streets');
const G=require('../js/city-shuttle-geometry'),Sessions=require('../js/city-shuttle-interactions');
const stops=City.MAP.landmarks.filter(p=>p.id.startsWith('river-chime-'));
const start=Scene.PLAYER_SPAWNS.find(p=>p.id==='river-chime-chess');
const instrument=()=>new Visits.RiverChime(Streets.RIVER_COVES);
function draw(r,p,still=false){
  const b=new G.Builder('test'),audio=[],events=[];
  r.draw(b,audio,events,[p.x,2.02,p.z],still);
  const built=b.finish();
  assert.ok(built.packed.every(Number.isFinite));
  return {ids:built.objects.map(o=>o.id.split('/').at(-1)),events,audio};
}

test('six real counters double as instruments, with sight, departure, pause and late-click guards',()=>{
  assert.deepEqual(stops.map(s=>s.id),['buns','ticket','fish','chess','coffee','fruit'].map(key=>'river-chime-'+key));
  assert.deepEqual(Scene.PLAYER_SPAWNS.filter(p=>p.id.startsWith('river-chime-')),[start]);
  assert.equal(start.name,'滨江 · 六声棋摊');
  const r=instrument(),session=Sessions.createSession([r.mission]),yes={canReach:()=>true};
  const scene=Scene.build(),facilities=new Set(scene.objects.filter(o=>o.id.endsWith('/counter')).map(o=>o.id));
  const effects=['lid','ticket','catch','last-move','foam','orange-0'];
  const outer=draw(r,{x:2000,z:2000});
  assert.equal(outer.ids.length+outer.events.length+outer.audio.length,0);
  let time=0;
  for(const [index,p] of stops.entries()){
    const eye={...p,y:2.02},near=session.nearby(eye,yes);
    assert.equal(near?.id,p.id);assert.ok(facilities.has(near.objectId));
    assert.equal(session.nearby(eye,{canReach:()=>false}),null);
    assert.equal(session.nearby({...eye,y:5},yes),null);
    assert.equal(session.nearby({...eye,x:p.x+3},yes),null);
    r.play(p.id,time);r.play(p.id,time); // repeated input on one frame cannot stamp
    r.tick(time+.39);assert.equal(r.status(p.id).phase,'sweep');
    const moving=draw(r,p);assert.ok(moving.ids.includes('pointer'));
    const still=draw(r,p,true);assert.ok(!still.ids.includes('pointer'));
    for(let i=0;i<80;i++)r.tick(time+.39);
    assert.equal(r.status(p.id).phase,'sweep');
    r.play(p.id,time+.39);
    assert.equal(r.status(p.id).phase,'miss');assert.equal(r.order.length,index);
    r.play(p.id,time+1.1);r.tick(time+1.3,[p.x,2,p.z+7]);
    assert.equal(r.status(p.id).phase,'idle');
    r.play(p.id,time+2);r.tick(time+9);
    assert.equal(r.status(p.id).phase,'idle');
    r.play(p.id,time+10);const mid=time+10+r.notes.get(p.id).beat;
    r.tick(mid);assert.equal(r.status(p.id).phase,'strike');
    assert.match(session.nearby(eye,yes).label,/现在/);
    r.play(p.id,mid);
    const success=draw(r,p);
    assert.equal(success.events[0].phase,index===5?'chorus':'hit');
    assert.ok(success.ids.includes(effects[index]));assert.equal(success.events[0].collected,index+1);
    assert.equal(success.audio[0].oneShot,true);
    r.play(p.id,mid);assert.equal(r.order.length,index+1);
    time+=17;
  }
  const repeat=stops[0];r.play(repeat.id,time);r.play(repeat.id,time+1.4);
  assert.deepEqual(r.order,stops.map(p=>p.id));
  assert.deepEqual(instrument().order,[],'a fresh session never inherits another player’s seals');
});

test('original Worker, transferred city and real WASM: hear a six-stop phrase in the order played',async t=>{
  const root=path.resolve(__dirname,'..');
  const source=file=>fs.readFileSync(path.join(root,'js',file.split('?')[0]),'utf8');
  const engine=source('city-shuttle-engine-url.js').match(/"([^"]+\.wasm)"/)[1];
  const bytes=fs.readFileSync(path.join(root,engine)),out=[];
  const box={WebAssembly,Float32Array,Uint8Array,performance,
    postMessage:(data,transfer=[])=>out.push(structuredClone(data,{transfer})),
    fetch:async url=>{
      assert.equal(url,engine);
      return {ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};
    }};
  box.self=box;
  const context=vm.createContext(box);
  box.importScripts=(...urls)=>urls.forEach(file=>vm.runInContext(source(file),context,{filename:file}));
  box.importScripts('city-shuttle-worker.js');
  async function send(data){
    out.length=0;
    await box.onmessage({data});
    const fail=out.find(m=>m.type==='error');if(fail)assert.fail(fail.message);
    return out[0];
  }
  const ready=await send({type:'init',control:'walk',spawn:start,stride:Scene.STRIDE,wasmUrl:engine});
  assert.equal(ready.type,'ready');
  let serial=0;
  async function frame(){
    const f=await send({type:'frame',serial:++serial,dt:.10,flags:0,turnX:0,turnY:0,
      view:'original',aspect:16/9,perspective:'first',reducedMotion:serial%2===0});
    assert.equal(f.interaction.dialogue,null);
    if(serial===1){
      assert.equal(f.scene.length,Scene.STRIDE*ready.objects);
      assert.ok(f.paintRuns.length>0);
    }else assert.equal(f.scene,undefined);
    assert.ok(f.geometry.length>0&&f.geometry.length%Scene.STRIDE===0);
    return f;
  }
  const tap=async id=>{
    const reply=await send({type:'interaction',action:'open',targetId:id});
    assert.equal(reply.type,'interaction');assert.equal(reply.state.dialogue,null);
  };
  const order=[3,4,1,0,5,2],recordings=new Map();
  let count=0;
  for(const idx of order){
    const p=stops[idx],event=f=>f.events.find(ev=>ev.id===p.id);
    // Reuse the real reset entry point to isolate each long walk. This test
    // checks the six physical endpoints, not a continuous 1.3 km traversal.
    if(count)assert.equal(await send({type:'reset',spawn:p}),undefined);
    let f=await frame();
    assert.equal(f.interaction.nearby?.id,p.id);
    assert.equal(event(f)?.phase,'idle');
    await tap(p.id);
    for(let i=0;i<28;i++){
      f=await frame();
      if(event(f)?.phase==='strike')break;
    }
    assert.equal(event(f)?.phase,'strike');assert.match(f.interaction.nearby.label,/现在/);
    await tap(p.id);count++;
    f=await frame();
    assert.equal(event(f).collected,count);
    assert.equal(event(f).phase,count===6?'chorus':'hit');
    for(let i=0;i<16&&count===6;i++){
      for(const a of f.audio)if(a.id===p.id&&a.oneShot)recordings.set(a.event,a.pitch);
      f=await frame();
    }
  }
  assert.deepEqual([...recordings.values()],[1.12,1.26,.84,.75,1.5,.94]);
  t.diagnostic(JSON.stringify({serial,objects:ready.objects,solids:ready.collisionObjects,order,notes:[...recordings.values()]}));
});
