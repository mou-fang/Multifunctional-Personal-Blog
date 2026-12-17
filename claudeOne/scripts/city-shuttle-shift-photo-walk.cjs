"use strict";
/* Uses the game's actual Worker, walking entrance, camera math and shipping
 * WASM in Node. The browser's independent capture callback is simulated here;
 * this script does not claim to read back a WebGL image. */
const assert=require("node:assert/strict"),path=require("node:path");
const {boot}=require("./city-shuttle-sail-light-walk.cjs");
const root=path.resolve(process.env.PTA_APP||path.join(__dirname,".."));
const P=require(path.join(root,"js","city-shuttle-shift-photo"));
const L=require(path.join(root,"js","city-shuttle-shift-photo-lot"));
const Sail=require(path.join(root,"js","city-shuttle-sail-light-lot"));
const entry=[[2765,-1367],[2765,-1358],[2789,-1358],[2798,-1358],[2802.9,-1358],[2802.9,-1442.8],[2808,-1442.8],[2808,-1651]];
const p=(x,z)=>({x,z}),D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
async function run(hoist=false,pocket=false){
  const mode=hoist?"hoist":"crew",app=await boot(),moved=[];
  const stats={frames:0,metres:0,highestStep:0,byPhase:[],requests:0,mosaics:0,people:0,static:app.ready.objects,inputs:0,replays:0};
  let f,minute=hoist?1280:760;
  const view=()=>f.shiftPhoto;
  async function tick(dt=.1,flags=0,tx=0,ty=0){
    const before=f?.player;
    f=await app.send({type:"frame",serial:++stats.frames,dt,flags,turnX:tx,turnY:ty,weather:hoist?"rain":"clear",
      ...(minute==null?{}:{clockMinute:minute}),view:"original",perspective:"first",aspect:320/568,reducedMotion:false});minute=null;
    assert.equal(f.type,"frame");assert.ok(!f.vehicle&&!f.player.traversal&&f.state.every(Number.isFinite));
    if(before){
      const d=D(before,f.player);assert.ok(d<.96);stats.metres+=d;stats.highestStep=Math.max(stats.highestStep,d);
    }
    const q=view(),last=stats.byPhase.at(-1);
    if(q&&last!==q.phase)stats.byPhase.push(q.phase);
    stats.people=Math.max(stats.people,f.life.shiftPhoto?.visible??0);
    if(f.shiftPhotoCapture)stats.requests++;
    if(q?.phase==="done"){
      const g=f.geometry;
      for(let i=0;i<g.length;i+=app.stride)if(Math.abs(g[i]-(L.PANEL.x-.18))<.001&&Math.abs(g[i+3]-.009)<.001&&g[i+2]>-1640.07&&g[i+2]<-1638.57)stats.mosaics++;
    }
  }
  async function move(q){
    for(let i=0;i<380;i++){
      const gap=D(f.player,q);if(gap<.079)return;
      const dt=Math.min(.11,gap/6.60),yaw=Math.atan2(q.x-f.player.x,f.player.z-q.z);
      await tick(dt,gap>.61?17:1,wrap(yaw-f.player.yaw)/(1.7*dt));
    }
    assert.fail(JSON.stringify({q,actual:f.player}));
  }
  async function look(at){
    const dt=.09,yaw=Math.atan2(at.x-f.state[0],f.state[2]-at.z);
    const pitch=Math.atan2(at.y-f.state[1],Math.hypot(at.x-f.state[0],at.z-f.state[2]));
    await tick(dt,0,wrap(yaw-f.state[3])/(1.7*dt),(pitch-f.state[4])/(1.3*dt));
  }
  async function key(k){
    const q=view();assert.ok(q[k.toLowerCase()],JSON.stringify(q));
    const m={type:"shift-photo",id:q.id,key:k,at:q.at,serial:q.serial,score:9999};
    await app.send({...m,at:"other"});
    const observed=await app.send(m,true);stats.inputs++;
    await app.send(m);stats.replays++;
    await tick(.029);return observed;
  }
  await tick(.016);assert.equal(view(),undefined);assert.equal(f.sailLight?.phase,"idle");
  for(const a of [...entry,...L.ACCESS.slice(0,4)]){await move(p(...a));moved.push(a);console.error("走到",a,stats.frames);}
  assert.equal(view()?.at,"booth");await key(hoist?"F":"E");assert.equal(view()?.mode,mode);
  for(const a of L.ACCESS.slice(4)){await move(p(...a));moved.push(a);}
  assert.equal(view()?.at,"plate");
  for(let i=0;i<115&&view()?.f!=="按快门";i++){
    await look(hoist?{x:2758,y:27,z:-1520}:{x:2753.965,y:1.27,z:-1649.18});
  }
  assert.equal(view()?.f,"按快门",JSON.stringify(view()));
  await key("F");const shot=f.shiftPhotoCapture;
  assert.equal(shot?.kind,"port-shift");assert.equal(shot.selection,hoist?"panorama":"portrait");
  assert.equal(shot.weather,hoist?"rain-night":"day");
  await app.send({type:"shift-photo-result",ticket:shot.ticket+7,ready:true,thumb:"7bc3d1".repeat(P.TW*P.TH)});
  await tick(.07);assert.equal(view()?.phase,"await");
  await app.send({type:"shift-photo-result",ticket:shot.ticket,ready:true,thumb:"7bc3d1".repeat(P.TW*P.TH)});
  await tick(.015);assert.equal(view()?.phase,"return");
  for(const a of L.ACCESS.slice(3,-1).reverse())await move(p(...a));
  assert.equal(view()?.at,"booth");const stored=await key(pocket?"F":"E");
  const ledger=stored.find(m=>m.type==="shift-photo-ledger")?.ledger;
  assert.equal(view()?.phase,"done");assert.equal(stats.requests,1);
  if(pocket){
    assert.equal(stored.find(m=>m.type==="shift-photo-preview")?.ticket,shot.ticket);
    assert.equal(stats.mosaics,0);
  }else assert.ok(stats.mosaics>=P.TW*P.TH);
  assert.equal(ledger?.[mode]?.print,pocket?"pocket":"wall");
  assert.equal(ledger[mode].thumb,"7bc3d1".repeat(P.TW*P.TH));
  stats.print=ledger[mode].print;
  for(const a of [...L.ACCESS.slice(0,3).reverse(),...entry.slice().reverse()])await move(p(...a));
  await move(Sail.SPAWN);
  assert.equal(view(),undefined);assert.equal(f.sailLight?.phase,"idle");
  assert.deepEqual(await app.reopenShiftPhoto(ledger),JSON.parse(JSON.stringify(ledger)));
  return {...stats,weather:shot.weather,mode,reopened:true};
}
module.exports={run};
if(require.main===module)run(process.argv[2]==="hoist",process.argv[3]==="pocket").then(r=>console.log(JSON.stringify(r)))
 .catch(e=>{console.error(e.stack);process.exitCode=1;});
