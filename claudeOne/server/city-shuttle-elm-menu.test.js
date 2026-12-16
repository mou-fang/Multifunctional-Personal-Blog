"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const Scene=require("../js/city-shuttle-scene"),Life=require("../js/city-shuttle-life");
const G=require("../js/city-shuttle-geometry"),Interactions=require("../js/city-shuttle-interactions");
const menu=require("../js/city-shuttle-fabric").ELM_MENU;
const root=path.resolve(__dirname,"..");
const source=file=>fs.readFileSync(path.join(root,"js",file.split("?")[0]),"utf8");
const asset=source("city-shuttle-engine-url.js").match(/"([^"]+\.wasm)"/)[1];
const bytes=fs.readFileSync(path.join(root,asset));
const eyes=side=>{
  const [x,y,z]=menu.at(1.58,-.56+1.26*side,2.01);
  return {x,y,z,yaw:Math.atan2(menu.zone.x-x,z-menu.zone.z),pitch:.12};
};
const camera=side=>{const p=eyes(side);return [p.x,p.y,p.z,p.yaw,p.pitch,0];};
const actorId=menu.route+"-0";
let loaded;
function scene(){return loaded??=Scene.build();}
function draw(sign,time,eye=camera(1),reduced=false){
  const b=new G.Builder("living"),audio=[],events=[];
  sign.draw(b,audio,events,eye,time,reduced);
  return {audio,events,objects:b.finish().objects};
}
test("East Elm: real counter, no new actor, opposite approaches and an interrupted bowl in native geometry",async t=>{
  const world=scene(),{instance:{exports:e}}=await WebAssembly.instantiate(bytes);
  const ptr=e.scene_buffer(world.objects.length);
  new Float32Array(e.memory.buffer,ptr,world.packed.length).set(world.packed);
  assert.equal(e.scene_commit(world.objects.length),world.objects.length);
  const h={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  const context={canReach:(a,b)=>e.static_camera_distance(a.x,a.y,a.z,b.x,b.y,b.z)>.98};
  const session=Interactions.createSession([menu.mission]);
  const counter=world.objects.find(o=>o.id===menu.facilityId);
  assert.ok(counter&&counter.values[17]===1);
  for(const side of [-1,1]){
    const p=eyes(side);
    assert.equal(e.reset_player(p.x,p.y,p.z,p.yaw,p.pitch),1);
    assert.equal(session.nearby(p,context)?.id,menu.id);
    assert.equal(session.nearby(p,{canReach:()=>false}),null);
    assert.equal(session.nearby({...p,z:p.z+7},context),null);
  }
  for(const [side,interrupt] of [[1,false],[-1,false],[1,true]]){
    const l=new Life.World(),sign=l.elmMenu,p=l.people.find(p=>p.id===actorId);
    assert.equal(l.people.filter(q=>q.path?.id===menu.route).length,1);
    l.people=[p];l.routes=[];l.vehicles=[];
    l.update(0,h);
    const eye=camera(side),stages=[],times=[];
    assert.equal(sign.face,0);
    assert.equal(draw(sign,0,[0,0,0]).objects.length,0);
    assert.ok(sign.flip(eyes(side),0));
    assert.equal(sign.flip(eyes(side),0),false);
    const board=draw(sign,.5).objects.find(o=>o.id.endsWith("/enamel"));
    assert.equal(board.values[6],menu.yaw+(side<0?Math.PI:0));
    let dwell=0,entry,distance,started=false,returned=false,aborted=false;
    for(let i=1;i<=1080;i++){
      const before={...p.pose},prev=sign.phase,sec=i/20;
      const rain=interrupt&&dwell>=17;
      l.time=sec;l.walk(.05,h,eye,null,{rain:rain?1:0});
      const trip=p.activityTrip;
      assert.equal(l.activityAnchors.reserved.size,trip?1:0);
      const stride=Math.hypot(before.x-p.pose.x,before.z-p.pose.z);
      assert.ok(stride<.10,"resident jumped on a bend: "+stride);
      if(trip||prev!=="idle")assert.ok(stride<.06,"resident must not snap to the counter or rejoin point");
      const {x,y,z}=p.pose,g=h.ground(x,z,y+.4);
      assert.ok(Math.abs(g-y)<.045&&h.clear(x,g+.64,z,.38)&&h.clear(x,g+1.51,z,.22));
      if(trip&&!started){
        started=true;entry=trip.entry;distance=p.distance;
        assert.equal(p.direction,-side,"the back of the sign cannot summon a passer-by");
        assert.equal(sign.side(before),side);
      }
      if(trip){
        assert.equal(p.distance,distance,"keep the real path cursor during a purchase");
        assert.equal(sign.flip(eyes(-side),sec),false);
      }
      if(sign.phase!==prev){
        stages.push(sign.phase);times.push(sec);
        const state=draw(sign,sec,eye);
        assert.equal(state.events[0].phase,sign.phase);
        assert.equal(state.objects.filter(o=>o.id.endsWith("/soup")).length,sign.phase==="dwell"?1:0);
        if(sign.phase==="return"){
          assert.equal(state.audio.length,interrupt?0:1);
          aborted=rain;
        }
      }
      if(sign.phase==="dwell"){dwell++;assert.equal(p.activity,"buy");}
      if(started&&!trip){
        assert.ok(Math.hypot(x-entry[0],z-entry[2])<.001);
        assert.equal(l.activityAnchors.active.size,0);
        returned=true;break;
      }
    }
    assert.ok(returned);assert.deepEqual(stages,["approach","dwell","return","idle"]);
    assert.equal(dwell,interrupt?17:80);
    assert.equal(aborted,interrupt);
    assert.equal(sign.served,interrupt?0:1);
    assert.equal(sign.face,interrupt?side:0);
    t.diagnostic(JSON.stringify({side,interrupt,actor:actorId,stages,times,dwell:dwell/20}));
  }
});
test("East Elm: actual Worker handles on-foot E and plays a complete single serving without opening a modal",async t=>{
  const messages=[];
  const box={WebAssembly,Float32Array,Uint8Array,performance,postMessage:v=>messages.push(v),
    fetch:async url=>{assert.equal(url,asset);return {ok:true,arrayBuffer:async()=>bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)};}};
  box.self=box;
  const context=vm.createContext(box);
  box.importScripts=(...urls)=>urls.forEach(filename=>vm.runInContext(source(filename),context,{filename}));
  box.importScripts("city-shuttle-worker.js");
  async function send(data){
    messages.length=0;
    await box.onmessage({data});
    const fail=messages.find(m=>m.type==="error");if(fail)throw Error(fail.message);
    return messages[0];
  }
  const ready=await send({type:"init",control:"walk",spawn:eyes(1),stride:Scene.STRIDE,scene:scene().packed,wasmUrl:asset});
  assert.equal(ready.type,"ready");assert.equal(ready.objects,scene().objects.length);
  let serial=0;
  const frame=()=>send({type:"frame",serial:++serial,dt:.10,flags:0,turnX:0,turnY:0,view:"original",aspect:16/9,perspective:"first",reducedMotion:true});
  const first=await frame(),status=f=>f.events.find(ev=>ev.id===menu.id);
  assert.equal(first.interaction.nearby?.id,menu.id);
  assert.equal(status(first).face,0);
  const open=await send({type:"interaction",action:"open",targetId:menu.id});
  assert.equal(open.type,"interaction");assert.equal(open.state.dialogue,null);
  const seen=new Set();let bell=false,last;
  for(;serial<220;){
    const f=await frame(),s=status(f);last=s;
    if(serial===2)assert.equal(s.face,1);
    assert.equal(f.interaction.dialogue,null);
    assert.ok(f.geometry.length>0&&f.geometry.length%Scene.STRIDE===0);
    seen.add(s.phase);bell||=f.audio.some(a=>a.id===menu.id&&a.oneShot&&a.event===1);
    if(s.served===1&&s.phase==="idle")break;
  }
  assert.deepEqual([...seen],["idle","approach","dwell","return"]);
  assert.ok(bell);assert.equal(last.face,0);assert.equal(last.served,1);assert.equal(last.phase,"idle");
  t.diagnostic(JSON.stringify({serial,objects:ready.objects,solids:ready.collisionObjects,phases:[...seen],bell}));
});
