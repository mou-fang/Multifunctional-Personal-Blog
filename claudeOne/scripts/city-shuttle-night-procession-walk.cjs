"use strict";
/* Follow the added physical cast from a valid last-act save through the
 * real registered night-street entrance. Native Worker, no teleports,
 * no fabricated camera frames, no save changes outside the test realm. */
const assert=require("node:assert/strict");
const {boot}=require("./city-shuttle-night-walk.cjs");
const N=require("../js/city-shuttle-night-lot");
const P=N.PT,n=N.NODES;
const round=x=>Math.round(x*1000)/1000;
function wrap(x){return Math.atan2(Math.sin(x),Math.cos(x));}
async function play(route){
  const square=route==="square",stats={route,frames:0,distance:0,inputs:0,duplicateRejects:0,
    main:{cast:0,arrived:0,travelling:0},callback:{cast:0,arrived:0,travelling:0,outside:0,lightDots:0},sound:Object.create(null)};
  const ledger={v:1,stage:6,route,order:square?"caption":"torch",marks:7,rng:1031,revision:1,
    cup:5,tune:"EEF",firstNight:1,singer:square?"guest":"corner",mix:square?"rain":"cup",night:3};
  let session=await boot(ledger),f,save,stage="main";
  function write(s){if(s)save=JSON.parse(JSON.stringify(s));}
  function countDots(buf,stride){
    let c=0;for(let i=0;i<buf.length;i+=stride){
      if(buf[i+10]===6&&buf[i+2]>N.Z-17.28&&buf[i+2]<N.Z-17.20&&
        buf[i+1]>N.F+6.09&&buf[i+1]<N.F+6.54&&Math.abs(buf[i]-N.X)<8.3)c++;
    }return c;
  }
  async function step(dt=.1,flags=0,turnX=0){
    const prev=f?.player,serial=++stats.frames;
    const [m]=await session.send({type:"frame",serial,dt,flags,turnX,turnY:0,weather:square?"clear":"rain",
      view:"original",perspective:"first",aspect:390/844,reducedMotion:false});
    f=m;
    assert.equal(f.type,"frame");assert.equal(f.serial,serial);
    assert.ok(f.state.every(Number.isFinite)&&f.geometry.length>0&&f.geometry.length%session.stride===0);
    assert.ok(!f.vehicle&&!f.player.traversal&&!f.interaction?.dialogue);
    if(prev){
      const d=Math.hypot(prev.x-f.player.x,prev.z-f.player.z);
      assert.ok(d<1.51,"position jump "+d);
      stats.distance+=d;
    }
    write(f.nightLedger);
    const motion=f.life?.neon?.procession;
    if(motion&&motion.mode===(stage==="main"?"flow":route)){
      const a=stats[stage];
      for(const key of Object.keys(a))if(key!=="lightDots")a[key]=Math.max(a[key],motion[key]);
      if(stage==="callback"&&a.lightDots===0)a.lightDots=countDots(f.geometry,session.stride);
    }
    if(stage==="callback")for(const a of f.audio||[]){
      if(a.id.startsWith("neon-procession-")){
        const key=a.id+":"+a.kind,line=stats.sound[key]||=[];
        const point=[round(a.x),round(a.y),round(a.z)];
        if(!line.some(s=>s[0]===point[0]&&s[2]===point[2]))line.push(point);
      }
    }
  }
  async function move({x,z}){
    const d=()=>Math.hypot(x-f.player.x,z-f.player.z);
    const turn=dt=>wrap(Math.atan2(x-f.player.x,f.player.z-z)-f.player.yaw)/(dt*1.7);
    if(d()>.08)await step(.021,0,turn(.021));
    const bound=Math.ceil(d()*5)+40;
    for(let i=0;i<bound&&d()>.076;i++){
      const dt=Math.min(.10,d()/6.6);
      await step(dt,d()>.58?17:1,turn(dt));
    }
    assert.ok(d()<.085,"original pavement blocked "+JSON.stringify({target:[x,z],actual:f.player,route,stage}));
  }
  async function press(key){
    const v=f.nightStreet;
    assert.ok(v&&(key==="wait"?v.wait!=null:v[key.toLowerCase()]),key+" unavailable "+JSON.stringify(v));
    const msg={type:"night-street",serial:v.serial,at:v.at,key};
    for(const row of await session.send(msg)){assert.equal(row.type,"night-ledger");write(row.ledger);}
    stats.inputs++;
    const duplicate=await session.send(msg);
    assert.equal(duplicate.length,0);
    stats.duplicateRejects++;
    await step(.025);
    assert.notEqual(f.nightStreet?.serial,v.serial);
  }
  const station=square?n.balcony:n.dance;
  await step(0);assert.ok(f.nightStreet?.wait!=null);
  await press("wait");
  for(const p of square?[P(5,3),P(10.8,9),P(10.8,16),station]:[P(5,3),station])await move(p);
  assert.equal(f.nightStreet.world.stage,6);
  assert.equal(f.nightStreet.e,"领路");
  await press("E");
  for(let i=0;i<2;i++){
    const reply=f.nightStreet.world.response;
    assert.ok(["tea","balcony"].includes(reply));
    await press(reply==="tea"?"E":"F");
  }
  assert.equal(f.nightStreet.world.flow.state,"sent");
  assert.equal(f.nightStreet.world.stage,7);
  // Watch from the ground after the commands, leaving the original raised
  // audience aisles entirely free. The two acts use different curtain sites.
  for(const p of square?[P(10.8,16),P(10.8,9),P(5,3),P(1,-4),P(-2,-7),n.screen]:
    [P(5,3),P(-9.15,7.6),P(-9.15,10.4),n.tea])await move(p);
  for(let n=0;n<410&&stats.main.arrived<12;n++)await step();
  assert.equal(stats.main.cast,12);
  assert.equal(stats.main.arrived,12);
  assert.ok(stats.main.travelling>2);
  for(let n=0;n<4;n++)await press("E");
  assert.equal(save.stage,8);assert.equal(save.show,route);
  assert.equal(save.singer,ledger.singer);assert.equal(save.cup,5);
  assert.equal(save.flow,undefined);
  console.log(JSON.stringify({check:"main",route,frames:stats.frames,distance:round(stats.distance),stats:stats.main}));
  session=await boot(save);stage="callback";f=null;
  await step(0);await press("wait");
  assert.equal(f.nightStreet.world.show,route);
  for(const p of square?[P(5,3),P(1,-4),P(-2,-7),P(-2,-10.4)]:
    [P(15.4,9.75),P(28.22,10.01),P(29.77,12.84)])await move(p);
  const wanted=square?8:6;
  for(let n=0;n<540&&!(stats.callback.arrived===wanted&&stats.callback.lightDots>20&&
       Object.keys(stats.sound).length>=(square?2:1));n++)await step();
  assert.equal(stats.callback.cast,wanted);assert.equal(stats.callback.arrived,wanted);
  assert.ok(stats.callback.lightDots>20,route+" no physical marquee dots");
  if(square){
    assert.equal(stats.callback.outside,0);
    assert.ok(stats.sound["neon-procession-coda:neon-outro"]?.length===1);
    assert.ok(stats.sound["neon-procession-guest:neon-eaves"]?.length===1);
  }else{
    assert.ok(stats.callback.outside>=1);
    assert.ok(stats.sound["neon-procession-coda:neon-chorus"]?.length>9);
    assert.ok(!Object.keys(stats.sound).some(x=>x.includes("-guest:")));
  }
  for(let n=0;n<370&&f.life.neon?.procession?.cast;n++)await step();
  assert.equal(f.life.neon?.procession?.cast,0,"an original audience member never got home");
  stats.callback.released=true;
  console.log(JSON.stringify({...stats,distance:round(stats.distance),sound:Object.fromEntries(Object.entries(stats.sound).map(([k,v])=>[k,{steps:v.length,first:v[0],last:v.at(-1)}]))}));
}
(async()=>{
  const only=process.argv[2];
  assert.ok(!only||["square","lanes"].includes(only));
  for(const r of only?[only]:["square","lanes"])await play(r);
})().catch(e=>{console.error(e);process.exitCode=1;});
