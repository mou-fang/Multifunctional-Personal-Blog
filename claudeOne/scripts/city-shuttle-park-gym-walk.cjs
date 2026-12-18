"use strict";
/* Optional full replay; builds the normal city once. Uses the registered
 * park-children start, real Worker/WASM movement and only its own tickets.
 * Run from repo root with node claudeOne/scripts/city-shuttle-park-gym-walk.cjs. */
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const app=path.resolve(process.env.PTA_APP||path.join(__dirname,"..")),js=n=>path.join(app,"js",n.split("?")[0]);
const source=n=>fs.readFileSync(js(n),"utf8");
const asset=source("city-shuttle-engine-url.js").match(/"([^"]+\.wasm)"/)[1];
const wasm=fs.readFileSync(path.join(app,asset));
const L=require(js("city-shuttle-park-gym-lot.js"));
const {X,Z,F,DOOR:D,NODES:N,PATH}=L;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),round=n=>Math.round(n*1000)/1000;
async function boot(){
  const messages=[];
  const s={console,WebAssembly,Float32Array,Uint8Array,performance,postMessage:v=>messages.push(v),
    fetch:async url=>{
      assert.equal(url,asset);
      return {ok:true,url:"http://127.0.0.1/"+url,
        arrayBuffer:async()=>wasm.buffer.slice(wasm.byteOffset,wasm.byteOffset+wasm.byteLength)};
    }};
  s.self=s;
  const context=vm.createContext(s);
  s.importScripts=(...urls)=>urls.forEach(u=>vm.runInContext(source(u),context,{filename:u.split("?")[0]}));
  s.importScripts("city-shuttle-worker.js");
  async function send(data){
    messages.length=0;await s.onmessage({data});
    const fault=messages.find(m=>m.type==="error");
    if(fault)throw Error(fault.message);
    return messages.slice();
  }
  assert.equal(s.CityShuttleScene.PLAYER_SPAWNS.length,109);
  const point=s.CityShuttleScene.PLAYER_SPAWNS.find(p=>p.id==="park-children");
  assert.ok(point);
  const [ready]=await send({type:"init",control:"walk",spawn:point,stride:26,wasmUrl:asset});
  assert.equal(ready?.type,"ready");assert.ok(ready.objects>ready.collisionObjects&&ready.collisionObjects>300000);
  return {send,ready,point};
}
async function run(){
  const {send,ready,point}=await boot();
  let f=null,frameNo=0,meters=0,maxStep=0,actions=0,replays=0,save=null;
  const view=()=>f.parkGym,player=()=>f.player;
  function collect(messages){
    for(const m of messages){
      const next=m.type==="gym-ledger"?m.ledger:m.gymLedger;
      if(!next)continue;
      if(save)assert.ok(next.rev>save.rev,"repeated or stale gym ledger");
      save=JSON.parse(JSON.stringify(next));
    }
  }
  async function tick(dt=.10,flags=0,turnX=0,weather="clear",perspective="third"){
    const prior=f?.player;
    const messages=await send({type:"frame",view:"original",serial:++frameNo,dt,flags,turnX,turnY:0,weather,perspective,aspect:1.22,reducedMotion:false});
    collect(messages);
    f=messages.find(m=>m.type==="frame");assert.equal(f?.serial,frameNo);
    assert.ok(f.player&&!f.vehicle&&!f.duel&&f.geometry.length%26===0);
    if(prior){
      const d=distance(prior,player());
      assert.ok(d<.82,"not a continuous step "+JSON.stringify([prior,player()]));
      meters+=d;maxStep=Math.max(maxStep,d);
    }
    return view();
  }
  function props(){
    let pads=0,lowest=Infinity;
    for(let i=0;i<f.geometry.length;i+=26){
      const a=f.geometry.subarray(i,i+26);
      if(Math.hypot(a[0]-player().x,a[2]-player().z)<.65&&Math.abs(a[16]-1)<.001&&a[10]===13&&
         (Math.abs(a[3]-.202)<.002&&Math.abs(a[5]-.235)<.002||Math.abs(a[3]-.235)<.002&&Math.abs(a[5]-.202)<.002)){
        pads++;lowest=Math.min(lowest,a[1]-a[4]);
      }
    }
    return {pads,lowest:round(lowest)};
  }
  async function visit(v,{blocked=false,weather="clear"}={}){
    const q=Array.isArray(v)?{x:v[0],z:v[1]}:v;
    function steering(){
      const p=player();return wrap(Math.atan2(q.x-p.x,p.z-q.z)-p.yaw);
    }
    if(distance(player(),q)>.11)await tick(.022,0,steering()/(.022*1.7),weather);
    const bound=Math.ceil(distance(player(),q)*5)+48;
    for(let i=0;i<bound;i++){
      const d=distance(player(),q);
      if(d<.10)return true;
      const dt=Math.min(.10,d/6.5);
      await tick(dt,(d>.68?17:1),steering()/(dt*1.7),weather);
      if(blocked&&view()?.blocked)return false;
    }
    assert.fail("walk blocked: "+JSON.stringify({frameNo,target:q,actual:player(),view:view()}));
  }
  async function press(key,weather){
    const v=view();assert.ok(v?.[key.toLowerCase()],JSON.stringify(v));
    const msg={type:"park-gym",at:v.at,key,serial:v.serial};
    const original=await send(msg);collect(original);actions++;
    // The same rendered ticket may not start a second exercise or write
    // a second record. A subsequent visible frame provides the next ticket.
    const duplicate=await send(msg);
    assert.equal(duplicate.length,0);replays++;
    return tick(.01,0,0,weather);
  }
  await tick(0);
  assert.equal(view(),undefined);
  assert.ok(distance(player(),point)<.3);
  for(const q of PATH)await visit(q);
  await visit([X,Z+.30]);
  await visit(N.step);
  await press("E");
  await press("F");assert.ok(!save);
  const beats=[];
  for(let i=0;i<4;i++){
    for(let t=0;t<9&&!view()?.cue;t++)await tick();
    const cue=view()?.cue;
    assert.ok(cue);
    beats.push(cue);
    await press(cue==="gold"?"E":"F");
  }
  assert.deepEqual(beats,["gold","mint","gold","mint"]);
  assert.equal(save?.marks,1);
  const throughDry=meters;
  await visit([X,Z+.30],{weather:"rain"});
  await visit(N.balance,{weather:"rain"});
  await press("E","rain");
  for(let j=0;j<3;j++)await press("F","rain");
  for(let j=0;j<33&&save.marks!==3;j++)await tick(.10,0,0,"rain");
  assert.equal(save?.marks,3);
  assert.equal(save?.rounds,2);
  await visit([X,Z+.30]);await visit(N.rack);await press("E");
  assert.equal(view()?.coat,true);assert.equal(player().showBody,true);
  const worn=props();assert.equal(worn.pads,4);
  assert.ok(worn.lowest>F+.90);
  await visit([X,Z+.30]);await visit([X,D.z-.96]);
  assert.equal(await visit([X,D.z+.97],{blocked:true}),false);
  const stop=player();assert.ok(stop.z<D.z-.31);
  assert.ok(view().f.includes("摘护肩"));
  await press("F");
  assert.equal(save.returned,1);
  assert.equal(props().pads,0);
  await visit([X,D.z+.97]);await visit([X,D.z-.96]);await visit([X,Z+.30]);
  await visit(N.rack);await press("E");
  const touched=meters;
  const gateIn=[X+3.66,D.wideZ],wide=[D.wideX+1.4,D.wideZ];
  await visit([X,Z+1.55]);await visit(gateIn);await visit(wide);
  assert.ok(Math.abs(player().x-D.wideX)>1.28);assert.equal(props().pads,4);
  await visit([D.wideX+2.75,D.wideZ]);
  assert.equal(save.returned,2);assert.equal(save.rounds,2);
  assert.equal(props().pads,0);assert.equal(view(),undefined);
  await visit([D.wideX+2.75,-201.4]);await visit([-2396,-201.4]);
  for(const q of PATH.slice(0,-2).reverse())await visit(q);
  await visit(point);
  assert.ok(distance(player(),point)<.12);assert.equal(view(),undefined);
  assert.equal(props().pads,0);
  console.log(JSON.stringify({objects:ready.objects,collisionObjects:ready.collisionObjects,entrance:point.id,
    frames:frameNo,travel:round(meters),maxStep:round(maxStep),actions,replays,dryToStep:round(throughDry),
    wideTravel:round(meters-touched),narrowStop:round(D.z-stop.z),worn,beats,save},null,2));
}
if(require.main===module)run().catch(error=>{console.error(error);process.exitCode=1;});
module.exports={boot,run};
