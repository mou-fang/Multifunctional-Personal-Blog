"use strict";
/* Optional full production Worker plus shipped WASM. Walks from the
 * registered north lamp entrance, uses ordinary E/F, scores six real shapes
 * and returns without editing saved state or the live game. */
const assert=require("node:assert/strict"),path=require("node:path");
const {boot}=require("./city-shuttle-sail-light-walk.cjs");
const root=path.resolve(process.env.PTA_APP||path.join(__dirname,".."));
const L=require(path.join(root,"js","city-shuttle-drift-table-lot"));
const Sail=require(path.join(root,"js","city-shuttle-sail-light-lot"));
const p=(x,z)=>({x,z}),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
async function run(wet){
  const {send,stride,ready}=await boot(),tracked=new Set(),stats={frames:0,dist:0,max:0,shots:[],replays:0,touches:0,people:0};
  let frame,minute=wet?1265:755,puckLow=Infinity,puckHigh=-Infinity,n=0;
  const view=()=>frame.driftTable;
  async function tick(dt=.10,flags=0,turnX=0){
    const before=frame?.player;
    frame=await send({type:"frame",serial:++stats.frames,dt,flags,turnX,turnY:0,
      weather:wet?"rain":"clear",...(minute==null?{}:{clockMinute:minute}),view:"original",
      aspect:16/9,perspective:"first",reducedMotion:false});minute=null;
    assert.equal(frame.type,"frame");assert.ok(frame.geometry.length%stride===0&&frame.geometry.length>0);
    assert.ok(!frame.vehicle&&!frame.player.traversal&&frame.state.every(Number.isFinite));
    stats.people=Math.max(stats.people,frame.life.driftTable?.visible??0);
    if(before){const d=dist(before,frame.player);assert.ok(d<.81);stats.dist+=d;stats.max=Math.max(stats.max,d);}
    for(const audio of frame.audio)if(audio.id.startsWith("shift-table-"))tracked.add(audio.id);
    const g=frame.geometry;
    for(let i=0;i<g.length;i+=stride){
      if(g[i]<2804.7||g[i]>2806.6||Math.abs(g[i+3]-.103)>.00001||Math.abs(g[i+4]-.033)>.00001)continue;
      if(g[i+2]<L.TABLE.startZ-L.TABLE.length-.5||g[i+2]>L.TABLE.startZ+.5)continue;
      n++;puckLow=Math.min(puckLow,g[i+2]);puckHigh=Math.max(puckHigh,g[i+2]);
    }
  }
  async function move(q){
    for(let j=0;j<180;j++){
      const D=dist(frame.player,q);if(D<.08)return;
      const dt=Math.min(.1,D/6.59),a=Math.atan2(q.x-frame.player.x,frame.player.z-q.z);
      await tick(dt,D>.63?17:1,wrap(a-frame.player.yaw)/(1.7*dt));
    }
    assert.fail(JSON.stringify({q,player:frame.player}));
  }
  async function press(key){
    const v=view(),sendIt={type:"drift-table",id:v.id,at:v.at,key,serial:v.serial,playerScore:99};
    assert.ok(v[key.toLowerCase()]);
    await send({...sendIt,at:"not-the-real-desk",score:"800"});await send(sendIt);stats.touches++;
    await send(sendIt);stats.replays++;
    await tick(.022);
  }
  async function wait(phase,max=225){
    for(let j=0;j<max&&view()?.phase!==phase;j++)await tick();
    assert.equal(view()?.phase,phase,JSON.stringify(view()));
  }
  await tick(.017);
  assert.equal(frame.sailLight?.phase,"idle");
  assert.equal(view(),undefined);
  for(const a of L.WALK)await move(p(...a));
  assert.equal(view()?.at,"desk");
  assert.equal(view()?.mode,wet?"rain":"day");
  await press("E");assert.equal(view()?.phase,"lineup");
  for(const [i,want] of [94,52,67].entries()){
    if(i>0)await press("E");
    for(let j=0;j<140;j++){
      const mark=parseInt(view().rank,10);
      if(mark>=want&&mark<want+3)break;
      await tick(.021);
    }
    const mark=parseInt(view().rank,10);
    assert.ok(mark>=want&&mark<want+5,[i,want,mark]);
    await press("F");assert.equal(view().phase,"you");
    await wait(i<2?"lineup":"done");
    stats.shots.push({rank:mark,score:view().score,frame:stats.frames});
    console.error("two actual rolls settled",i,mark,view().score,stats.frames);
  }
  assert.ok(n>70&&puckHigh-puckLow>8.5);
  assert.ok(view().score!=="0 : 0");
  assert.ok(tracked.has("shift-table-drop")&&tracked.has("shift-table-reply")&&tracked.has("shift-table-result"));
  if(wet)assert.ok(tracked.has("shift-table-eaves"));
  const end=view().title;
  for(const a of L.WALK.slice(0,-1).reverse())await move(p(...a));
  await move(Sail.SPAWN);
  assert.equal(view(),undefined);assert.equal(frame.sailLight?.phase,"idle");
  return {...stats,end,puckLow,puckHigh,puckSamples:n,staticRecords:ready.objects,heard:[...tracked]};
}
module.exports={run};
if(require.main===module)run(process.argv[2]!=="dry").then(v=>console.log(JSON.stringify(v)))
 .catch(e=>{console.error(e.stack);process.exitCode=1;});
