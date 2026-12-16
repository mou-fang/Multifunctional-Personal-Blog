'use strict';
// Optional, slower path: production Worker, native WASM movement, no editing
// the player/score/timer in memory. --frames PREFIX also captures GL input.
const assert=require('node:assert/strict');
const {boot,note,evidence}=require('./city-shuttle-east-port-walk.cjs');
const T=require('../js/city-shuttle-east-court'),R=require('../js/city-shuttle-east-port-row');
(async()=>{
 const g=await boot(T.SPAWN);
 let f=await g.frame(),travel=0,worst=0;
 const audio=new Set(),results=[];
 const atCourt=()=>f.eastCourt;
 const press=async cmd=>{
   const result=await g.send({type:'east-court',...cmd});
   assert.equal(result.length,0);
 };
 async function step(flags=0,dt=.1,turnX=0){
   const p=f.player;
   f=await g.frame(dt,flags,{turnX});
   const change=Math.hypot(f.player.x-p.x,f.player.z-p.z);
   travel+=change;worst=Math.max(worst,change);
   assert.ok(change<1.51,'jump '+change+' at '+f.serial);
   assert(!f.vehicle&&!f.player.traversal&&!f.interaction?.dialogue);
   for(const a of f.audio)if(a.id?.startsWith('east-port-court-'))audio.add(a.id+':'+a.event);
 }
 const turn=async a=>{const d=a-f.player.yaw;await step(0,.021,Math.atan2(Math.sin(d),Math.cos(d))/(.021*1.7));};
 async function go(x,z){
   const dist=()=>Math.hypot(f.player.x-x,f.player.z-z),yaw=()=>Math.atan2(x-f.player.x,f.player.z-z);
   if(dist()>.08)await turn(yaw());
   for(let i=0;i<430&&dist()>.073;i++){
     const a=yaw()-f.player.yaw,dt=Math.min(.1,dist()/6.6);
     await step(dist()>.58?17:1,dt,Math.atan2(Math.sin(a),Math.cos(a))/(dt*1.7));
   }
   assert.ok(dist()<=.076,'failed to approach '+x+','+z);
 }
 assert.equal(atCourt()?.spot,-1);note(f,'court');
 const shots=[0,2,0,2,1];
 for(const [index,spot] of shots.entries()){
   await go(...T.floorPoint(...T.SPOTS[spot]));await turn(T.SPAWN.yaw);
   const cmd=atCourt()?.command;
   assert.equal(cmd?.id,'bank-'+spot);assert.equal(cmd.kind,'ready');
   await press(cmd);await press(cmd);
   await step(0,.02);
   assert.equal(atCourt().kind,'throw');
   const target=index===2?.01:T.idealPower(spot);
   for(let i=0;i<30&&atCourt().power<target-.005;i++)await step(0,Math.min(.1,Math.max(.011,(target-atCourt().power)*T.period)));
   const power=atCourt().power;
   assert.ok(Math.abs(power-target)<.02);
   if(!index)note(f,'charging');
   await press({...atCourt().command,power:1-power,score:5});
   await step();assert.equal(atCourt().kind,'flight');
   // The original input can't cancel the in-flight ball or spend another try.
   await press(cmd);
   for(let i=0;i<62&&atCourt().kind==='flight';i++){
     await step();
     if(!index&&i===5)note(f,'arc');
     if(index===4&&atCourt().shots===5&&!results.some(r=>r.service)){
       assert.equal(atCourt().lit,7);assert.ok(atCourt().hint.includes('菜齐了'));
       note(f,'full-table');
       results.push({service:true});
     }
   }
   const {shots:attempts,score,lit,hits}=atCourt();
   results.push({spot,power,attempts,score,lit,hits});
   assert.equal(attempts,index+1);
   assert.equal(score,index<2?index+1:index);
   assert.equal(lit,[1,5,5,5,7][index]);
 }
 assert.equal(atCourt().kind,'replay');assert.equal(atCourt().hits,27);
 assert.equal([...audio].filter(v=>v.startsWith('east-port-court-rice:')).length,1);
 assert.equal([...audio].filter(v=>v.startsWith('east-port-court-make:')).length,4);
 assert.equal([...audio].filter(v=>v.startsWith('east-port-court-bounce:')).length,5);
 await press(atCourt().command);await step();
 assert.equal(atCourt().shots,0);assert.equal(atCourt().kind,'throw');
 await go(...T.floorPoint(...T.SPOTS[0]));await turn(T.SPAWN.yaw);
 assert.equal(atCourt().kind,'ready');assert.equal(atCourt().lit,0);
 for(const p of T.WALKS.court.slice(0,-1).reverse())await go(...p);
 for(const p of T.WALKS.kitchen)await go(...p);
 assert(!atCourt());note(f,'east-slope');
 for(const p of T.WALKS.kitchen.slice(7,-1).reverse())await go(...p);
 for(const p of T.WALKS.supper.slice(0,-1).reverse())await go(...p);
 for(const p of R.WALK.lantern.slice(0,-1).reverse())await go(...p);
 for(const p of R.WALK.tea.slice(0,-1).reverse())await go(...p);
 assert(Math.hypot(f.player.x-1471.16,f.player.z+819)<.085);
 console.log(JSON.stringify({...evidence,travel,worst,results,audio:[...audio],pass:true}));
})().catch(e=>{console.error(e.stack);process.exitCode=1});
