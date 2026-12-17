"use strict";
/* Shipped Worker/WASM, no resets or new entrance. Clock is set via the actual
 * timeline control; dialogue uses the same messages as keyboard/touch. */
const assert=require("node:assert/strict"),path=require("node:path");
const {boot}=require("./city-shuttle-sail-light-walk.cjs");
const root=path.resolve(process.env.PTA_APP||path.join(__dirname,".."));
const M=require(path.join(root,"js/city-shuttle-river-morning"));
const S=require(path.join(root,"js/city-shuttle-streets")),C=require(path.join(root,"js/city-shuttle-scene"));
const ID="river-chime-chess",START=C.PLAYER_SPAWNS.find(x=>x.id===ID),
  F=S.RIVER_COVES.find(x=>x.key==="fish"),p=(x,z)=>({x,z}),watch=p(M.WATCH[0],M.WATCH[2]),
  instrument=p(F.x,F.z+1.50),via=[p(START.x,1099.40),p(watch.x,1099.40)],
  nearF=p(watch.x,F.z+2.51),wrap=n=>Math.atan2(Math.sin(n),Math.cos(n)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
async function run(){
  const app=await boot(ID),stats={frames:0,travel:0,biggestStep:0,ready:app.ready.objects,
    spawn:ID,options:[],duplicates:0};let f,minute=361;
  async function tick(dt=.1,flags=0,turnX=0,turnY=0){
    const old=f?.player;
    f=await app.send({type:"frame",serial:++stats.frames,dt,flags,turnX,turnY,weather:"clear",
      ...(minute==null?{}:{clockMinute:minute}),view:"original",perspective:"first",aspect:390/844,reducedMotion:false});minute=null;
    assert.equal(f.type,"frame");
    assert.ok(!f.vehicle&&!f.player.traversal&&f.state.every(Number.isFinite));
    if(old){const d=dist(old,f.player);assert.ok(d<.85);stats.travel+=d;stats.biggestStep=Math.max(stats.biggestStep,d);}
  }
  async function move(q){
    for(let i=0;i<590;i++){
      const d=dist(f.player,q);if(d<.094)return;
      const dt=Math.min(.106,d/6.61),yaw=Math.atan2(q.x-f.player.x,f.player.z-q.z);
      await tick(dt,d>.58?17:1,wrap(yaw-f.player.yaw)/(1.7*dt));
    }
    assert.fail(JSON.stringify({to:q,at:f.player,frames:stats.frames}));
  }
  async function go(...points){for(const q of points)await move(q);}
  const choose=choice=>app.send({type:"interaction",action:"choose",choice},true);
  const talk=targetId=>app.send({type:"interaction",action:"open",targetId},true);
  const dsrc=()=>f.audio.find(a=>a.id===M.ID+"-issued");
  function hasTag(op){
    const y=M.TOP+.011,z=F.z+.493+(op.id==="ice"?-.009:.01);
    for(let i=0;i<f.geometry.length;i+=app.stride){
      const x=f.geometry[i];
      if(Math.abs(x-F.x-op.x1)<.006&&Math.abs(f.geometry[i+1]-y)<.002&&Math.abs(f.geometry[i+2]-z)<.005&&f.geometry[i+17]===0)
        return true;
    }
    return false;
  }
  await tick(.016);assert.ok(dist(f.player,START)<.15);
  await go(...via,nearF,watch);
  console.error("cold counter",JSON.stringify({frame:stats.frames,time:f.clock.minutes,at:f.player,near:f.interaction.nearby?.id}));
  assert.equal(f.interaction.nearby?.id,M.ID);
  assert.ok((await talk(M.ID))[0].state.dialogue.choices.some(c=>c.label==="不插手"));
  assert.equal((await choose("close"))[0].state.dialogue,null);
  await tick(.08);assert.equal(dsrc(),undefined);
  for(const [j,op] of M.OPTIONS.entries()){
    assert.ok((await talk(M.ID))[0].state.dialogue.choices.some(c=>c.id===op.key&&!c.disabled));
    const response=(await choose(op.key))[0].state.dialogue;
    assert.equal(response.text,op.line);
    // Generic open/choose always acknowledges with the current state.
    // The replay must not change that state or the actual receipt sequence.
    assert.deepEqual((await choose(op.key))[0].state.dialogue,response);stats.duplicates++;
    await tick(.061);const sound=dsrc();
    assert.ok(sound?.event===j+1&&sound.oneShot&&sound.pitch===op.pitch);
    for(let k=0;k<8;k++)await tick();
    assert.ok(hasTag(op));
    stats.options.push({id:op.id,clip:sound.kind,issue:sound.event,actualSurface:true});
    console.error("issued tag",JSON.stringify({option:stats.options.at(-1),frames:stats.frames}));
    await choose("close");
    if(j===0){
      // Physical centre instrument remains independent of the side board.
      await go(p(watch.x,F.z+2.47),p(F.x,F.z+2.47),instrument);
      assert.equal(f.interaction.nearby?.id,"river-chime-fish");
      await talk("river-chime-fish");await tick();
      assert.equal(f.events.find(x=>x.id==="river-chime-fish")?.phase,"sweep");
      for(let k=0;k<30&&f.events.find(x=>x.id==="river-chime-fish")?.phase!=="strike";k++)await tick(.068);
      assert.equal(f.events.find(x=>x.id==="river-chime-fish")?.phase,"strike");
      await talk("river-chime-fish");await tick();
      assert.equal(f.events.find(x=>x.id==="river-chime-fish")?.phase,"hit");
      stats.olderNotes=true;
      // A second pass after the receipt cooldown; the ordinary game clock
      // continues cycling. Do not signal a reset or reload the Worker.
      for(let k=0;k<210;k++)await tick(.12);
      await go(p(F.x,F.z+2.47),p(watch.x,F.z+2.47),watch);
    }
  }
  minute=554;await tick(.02);
  assert.notEqual(f.interaction.nearby?.id,M.ID);
  assert.equal(dsrc(),undefined);
  await go(nearF,...via.slice().reverse(),p(START.x,START.z));
  assert.ok(dist(f.player,START)<.10&&f.interaction.nearby?.id!==M.ID);
  return stats;
}
module.exports={run};
if(require.main===module)run().then(data=>console.log(JSON.stringify(data))).catch(e=>{console.error(e.stack);process.exitCode=1;});
