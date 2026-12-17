"use strict";
/* Optional production Worker replay. One boot, the same two physical legs
 * under six schedules. Never write a pose, patch the clock internals, or
 * inject people. "visible" is a view-frustum submission, not a pixel count.
 * Run with node scripts/city-shuttle-night-shift.cjs from claudeOne. */
const assert=require("node:assert/strict");
const path=require("node:path");
const {boot}=require("./city-shuttle-night-walk.cjs");
const root=path.resolve(process.env.PTA_APP||path.join(__dirname,".."));
const {SPAWN,NODES}=require(path.join(root,"js/city-shuttle-night-lot.js"));
const round=x=>Math.round(x*1000)/1000;
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
async function run(){
  const {send,stride,loaded}=await boot();
  const stats={loaded,frames:0,metres:0,step:0,passes:{}};
  let f,weather="clear";
  async function frame(dt=0,flags=0,turnX=0,clockMinute){
    const [row]=await send({type:"frame",serial:++stats.frames,flags,turnX,turnY:0,
      clockMinute,dt,weather,view:"original",perspective:"first",aspect:16/9,reducedMotion:true});
    assert.equal(row.type,"frame");
    assert.equal(row.serial,stats.frames);
    assert.ok(row.geometry.length>0&&row.geometry.length%stride===0);
    assert.ok(row.life?.neon&&row.nightStreet&&row.player);
    if(f){
      const step=dist(row.player,f.player);
      stats.step=Math.max(step,stats.step);
      stats.metres+=step;
      assert.ok(step<=.80,"unexpected jump or reset");
      assert.equal(row.interaction?.trackedTaskId,f.interaction?.trackedTaskId);
    }
    f=row;
  }
  async function changeTime(){
    const {at,serial,wait}=f.nightStreet;
    assert.ok(Number.isFinite(wait));
    await send({type:"night-street",at,serial,key:"wait"});
    await frame();
    assert.ok(Math.abs(f.clock.minutes-wait)<.05);
  }
  async function leg(destination,trace){
    const distance=()=>dist(f.player,destination);
    for(let i=0;i<110&&distance()>.075;i++){
      const dt=Math.min(.10,distance()/6.6);
      const heading=Math.atan2(destination.x-f.player.x,f.player.z-destination.z);
      await frame(dt,distance()>.58?17:1,wrap(heading-f.player.yaw)/(dt*1.7));
      const {at}=f.nightStreet;
      if(at&&trace.at(-1)!==at)trace.push(at);
    }
    assert.ok(distance()<.08,"blocked at "+JSON.stringify(f.player));
  }
  async function pass(name,phase){
    assert.ok(dist(f.player,SPAWN)<.08);
    const trace=[],start=stats.metres;
    const {neon:n}=f.life;
    assert.equal(n.phase,phase);
    const snapshot={...n,clock:f.clock.text,rain:round(f.weather?.rain||0),
      objects:f.geometry.length/stride,poses:f.people?.length||0,
      stems:f.audio.filter(s=>s.id.startsWith("neon-")).map(s=>s.kind)};
    await leg(NODES.screen,trace);
    await leg(SPAWN,trace);
    assert.deepEqual(trace,["dance","screen","dance"]);
    assert.equal(f.life.neon.phase,phase);
    snapshot.wetEnd=round(f.weather?.wetness||0);
    await frame(.025,0,wrap(SPAWN.yaw-f.player.yaw)/(.025*1.7));
    assert.ok(Math.abs(wrap(SPAWN.yaw-f.player.yaw))<.001);
    snapshot.metres=round(stats.metres-start);
    stats.passes[name]=snapshot;
    console.log(name,JSON.stringify(snapshot));
  }
  await frame(0,0,0,720);
  await pass("noon","rehearsal");
  await changeTime();
  await pass("rush","peak");
  await changeTime(); // Let the previous service finish; midnight alone would not make a new bill.
  await changeTime();
  await pass("second","peak");
  weather="heavy";
  await frame();
  await pass("storm","peak");
  weather="clear";
  await frame(0,0,0,142);
  await pass("late","last-call");
  await frame(0,0,0,179.96);
  assert.equal(f.life.neon.phase,"last-call");
  await frame(.1);
  assert.equal(f.life.neon.phase,"closed");
  await pass("closed","closed");
  const {noon,rush,second,storm,late,closed}=stats.passes;
  assert.ok(noon.people*7<rush.people&&noon.visible*4<rush.visible&&noon.poses*2<rush.poses);
  assert.deepEqual([rush.bill,rush.night,rush.billProp],["brass",1,"hoops"]);
  assert.deepEqual([second.bill,second.night,second.billProp],["silk",2,"silks"]);
  assert.ok(rush.stems.includes("neon-voice")&&second.stems.includes("neon-solo"));
  for(const n of [rush,second,storm,late]){
    assert.ok(n.stationary>n.passing&&n.mic===1&&n.ring===1&&n.dance===2);
    assert.ok(n.stems.includes("neon-bass")&&n.stems.includes(n.night===1?"neon-voice":"neon-solo"));
  }
  assert.equal(late.night,second.night);
  assert.ok(rush.lit&&storm.sheltered&&!rush.sheltered&&storm.wetEnd>.3);
  assert.ok(late.people<rush.people&&!closed.lit&&!closed.stems.length&&closed.stationary===0);
  assert.ok(stats.metres>285);
  console.log("PASS",JSON.stringify({frames:stats.frames,loaded,metres:round(stats.metres),largestStep:round(stats.step)}));
  return stats;
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={run};
