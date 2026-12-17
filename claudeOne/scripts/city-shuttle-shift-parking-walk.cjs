"use strict";
/* Production scene, Worker, walking controller and shipped WASM. Coordinates
 * describe the old public walking approach and test positions, not new spawns. */
const assert=require("node:assert/strict"),path=require("node:path");
const {boot}=require("./city-shuttle-sail-light-walk.cjs");
const root=path.resolve(process.env.PTA_APP||path.join(__dirname,".."));
const P=require(path.join(root,"js","city-shuttle-shift-parking"));
const L=require(path.join(root,"js","city-shuttle-shift-parking-lot"));
const START="tornado-port-watch";
const entry=[[2061.2,-1175.2],[2061.2,-1155.2],[2110.8,-967.6],[2110.8,-893.6],[2048.4,-876],[2048.4,-875.2],[2154,-873.6]];
const p=(x,z)=>({x,z}),D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),a=n=>Math.atan2(Math.sin(n),Math.cos(n));
async function run(night=false){
  const app=await boot(START),stats={frames:0,metres:0,buttons:0,replays:0,wrongTags:0,peopled:0,atTasks:0,objects:app.ready.objects,phases:[]};
  let f,minute=night?1270:755;
  const q=()=>f.shiftParking;
  async function tick(dt=.1,flags=0,tx=0){
    const old=f?.player;
    f=await app.send({type:"frame",serial:++stats.frames,dt,flags,turnX:tx,turnY:0,weather:night?"rain":"clear",
      ...(minute==null?{}:{clockMinute:minute}),view:"original",perspective:"first",aspect:320/568,reducedMotion:false});minute=null;
    assert.equal(f.type,"frame");assert.ok(!f.vehicle&&!f.player.traversal&&f.state.every(Number.isFinite));
    if(old){
      const d=D(old,f.player);assert.ok(d<.99);stats.metres+=d;
    }
    if(q()&&q().phase!==stats.phases.at(-1))stats.phases.push(q().phase);
    stats.peopled=Math.max(stats.peopled,f.life?.shiftParking?.visible||0);
    stats.atTasks=Math.max(stats.atTasks,f.life?.shiftParking?.atTasks||0);
  }
  async function move(to){
    for(let i=0;i<490;i++){
      const d=D(f.player,to);if(d<.086)return;
      const dt=Math.min(.11,d/6.65),yaw=Math.atan2(to.x-f.player.x,f.player.z-to.z);
      await tick(dt,d>.59?17:1,a(yaw-f.player.yaw)/(1.7*dt));
    }
    assert.fail(JSON.stringify({to,at:f.player,frames:stats.frames,prompt:q()}));
  }
  async function way(coords){for(const pt of coords)await move(Array.isArray(pt)?p(...pt):pt);}
  async function action(key){
    const cue=q();assert.ok(cue?.[key.toLowerCase()],JSON.stringify(cue));
    const message={type:"shift-parking",id:cue.id,at:cue.at,serial:cue.serial,key};
    assert.equal((await app.send({...message,at:"other"},true)).length,0);
    const out=await app.send(message,true);stats.buttons++;
    assert.equal((await app.send(message,true)).length,0);stats.replays++;
    await tick(.035);return out;
  }
  async function fromYard(goal,row){
    const lane=row==="west"?2146.69:2161.53;
    await way([[2154,-879.26],[lane,-879.26],[lane,L.END_S+.022],[lane,goal.z],goal]);
  }
  async function returnYard(from,row){
    const lane=row==="west"?2146.69:2161.53;
    await way([[lane,from.z],[lane,L.END_S+.016],[lane,-879.26],[2154,-879.26]]);
  }
  const y=p(2154,-879.26);
  await tick(.016);assert.equal(q(),undefined);
  await way(entry);console.error("原入口抵达北人行",stats.frames,stats.metres);
  await way([y]);await fromYard(P.BOARD,"east");
  assert.equal(q()?.at,"board");await action("E");
  const plans=[],old={porter:p(2146.69,-886.03),sorter:p(2161.34,-904.90)};
  await returnYard(P.BOARD,"east");
  for(const [index,who] of (night?P.CREW.slice().reverse():P.CREW).entries()){
    // In the rain this stays on the old problematic feet. The other run
    // takes the new place suggested on the map and wait board.
    const at=night?old[who.id]:who.meet,row=who.id==="porter"?"west":"east";
    assert.equal(q()?.target.id,who.meet.id);
    await fromYard(at,row);
    const stopped={...f.player};
    for(let s=0;s<440&&q()?.e!=="问哪张牌";s++)await tick(.093);
    assert.equal(q()?.e,"问哪张牌",JSON.stringify({who,at:q(),f:f.player,stats}));
    assert.ok(D(f.player,stopped)<.10);
    await action("E");assert.equal(q().phase,"search");
    const tag=P.BAYS.find(b=>q().line.includes(b.mark)&&q().line.includes("号尾 "+b.digit));
    assert.ok(tag);plans.push(tag.id);
    await returnYard(at,row);
    if(index===0){
      const wrong=P.BAYS.find(t=>t.id!==tag.id&&t.row===tag.row);
      await fromYard(wrong.board,wrong.row);await action("F");
      assert.equal(q()?.e,"");assert.ok(q()?.line.includes(wrong.mark));
      stats.wrongTags++;
      await returnYard(wrong.board,wrong.row);
    }
    await fromYard(tag.board,tag.row);
    assert.equal(q()?.e,"");await action("F");assert.equal(q()?.e,"指认这辆");
    await action("E");
    await returnYard(tag.board,tag.row);
  }
  await fromYard(P.BOARD,"east");assert.equal(q()?.phase,"return");
  const saved=(await action("E")).find(x=>x.type==="shift-parking-ledger")?.ledger;
  assert.equal(q()?.phase,"done");assert.deepEqual(Array.from(saved?.cars||[]),plans);
  assert.equal(saved.weather,night?"night-rain":"day");
  assert.ok(stats.peopled>=(night?4:3));assert.ok(stats.atTasks>=2);
  await returnYard(P.BOARD,"east");await way(entry.slice(0,-1).reverse());
  const oldDoor=p(2099.8,-1177.6);await move(oldDoor);
  assert.equal(q(),undefined);assert.ok(D(f.player,oldDoor)<.087);
  return {...stats,night,receipt:saved,originalEntrance:START};
}
module.exports={run,entry,START};
if(require.main===module)run(process.argv[2]==="rain").then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e.stack);process.exitCode=1;});
