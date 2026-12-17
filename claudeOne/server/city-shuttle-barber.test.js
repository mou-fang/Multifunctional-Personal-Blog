'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const B=require('../js/city-shuttle-barber');
const N=B.NODES;
function play(ledger){
  const g=B.create({ledger});let p=N.photo;
  function go(id){p=N[id];return g.update(p,0);}
  function step(n=1){
    let v;for(let i=0;i<n;i++)v=g.update(p,.1);
    return v;
  }
  function until(f){
    for(let i=0;i<160;i++){let v=g.view();if(f(v))return v;step();}
    assert.fail(JSON.stringify(g.world()));
  }
  function key(k){
    const v=g.view(),input={serial:v.serial,at:v.at,key:k,style:'gold-block',answer:'moss'};
    assert.ok(v[k.toLowerCase()],JSON.stringify(v));
    assert.equal(g.act(input,p),true);assert.equal(g.act(input,p),false);
    return g.view();
  }
  function select(id){
    go('rack');
    for(let i=0;i<B.IDS.length&&g.world().selected!==id;i++)key('E');
    assert.equal(g.world().selected,id);
  }
  function fit(id){
    select(id);go('photo');until(v=>!!v.e);key('E');
    assert.equal(g.view().phase,'fitting');assert.equal(g.view().e,null);
    until(v=>!!v.e);key('E');
    return g.takeLedger();
  }
  go('photo');return {g,go,step,until,key,select,fit};
}
test('wardrobe styles are exact, in-world stations stay divided, and unknown ledgers cannot dress the player',()=>{
  assert.equal(B.IDS.length,4);
  assert.equal(Object.values(N).every(p=>B.nearest(p)===p),true);
  assert.equal(B.nearest(N.chair,()=>false),null);
  assert.equal(B.nearest({...N.chair,y:N.chair.y+.64}),null);
  const profile={hair:[.1,.2,.3],hat:'old'};
  assert.equal(B.wear('natural',profile),profile);
  assert.equal(B.wear(['moss'],profile),profile);
  assert.equal(B.wear('ps-one',profile).headStyle,'ps-one');
  assert.equal(B.wear('ps-one',profile).hat,null);
  assert.equal(profile.hat,'old');
  assert.deepEqual(B.clean({v:1,rev:1e10,look:['moss'],kind:'fixed',tried:'ps-one',seen:true}),
    {v:1,rev:0,look:'natural',kind:'open',tried:null,seen:false});
});
test('preview differs from a confirmed third person look, stepping away or cancelling restores it, and pay-free reset survives reload',()=>{
  const r=play();
  r.select('ps-one');r.go('chair');r.key('E');
  assert.equal(r.g.world().preview,'ps-one');assert.equal(r.g.look(),'ps-one');
  assert.equal(r.g.takeLedger(),null);
  r.go('docket');assert.equal(r.g.look(),'natural');assert.equal(r.g.world().preview,null);
  r.go('chair');r.key('E');r.key('F');assert.equal(r.g.look(),'natural');
  r.key('E');r.key('E');
  const saved=r.g.takeLedger();assert.equal(saved.look,'ps-one');
  const rejoin=play(saved);assert.equal(rejoin.g.look(),'ps-one');
  rejoin.go('chair');rejoin.key('F');
  assert.equal(rejoin.g.look(),'natural');assert.equal(rejoin.g.takeLedger().look,'natural');
});
test('read two complementary clues locally and fit a different person without changing the player style',()=>{
  const r=play();r.key('E');
  assert.equal(r.g.world().guest.mode,'walk');
  assert.equal(r.g.view().e,null);r.key('F');assert.match(r.g.view().line,/细线/);
  r.go('docket');r.key('E');assert.match(r.g.view().line,/花圃/);
  assert.equal(r.g.world().clues,3);
  const saved=r.fit('moss');
  assert.equal(saved.kind,'original');assert.equal(r.g.look(),'natural');
  assert.equal(r.g.world().guest.look,'moss');assert.equal(r.g.view().e,null);
  r.until(v=>v.phase==='followup'&&v.e);r.key('E');
  assert.match(r.g.view().line,/反光/);assert.equal(r.g.takeLedger().seen,true);
});
test('wrong trial gets a separate followup, later corrects and saves without teleporting the guest',()=>{
  const r=play();r.key('E');r.key('F');const first=r.fit('gold-block');
  assert.equal(first.kind,'wrong');assert.equal(first.seen,false);
  let last=r.g.world().guest;assert.equal(last.look,'gold-block');
  for(let i=0;i<55;i++){
    r.step();const next=r.g.world().guest;
    if(next&&last)assert.ok(Math.hypot(next.x-last.x,next.z-last.z)<=.117);
    last=next;
  }
  const back=play(first);back.until(v=>v.e);back.key('E');
  const note=back.g.takeLedger();assert.equal(note.seen,true);
  assert.match(back.g.view().line,/摊平|折角/);
  back.until(v=>v.phase==='offer');back.key('E');
  assert.ok(back.g.world().clues&4);
  const fixed=back.fit('moss');
  assert.equal(fixed.kind,'fixed');assert.equal(fixed.seen,false);
  assert.equal(back.g.look(),'natural');
});
test('buttons, clocks and old photos cannot be acted on outside their exact station or against a paused control',()=>{
  const r=play();const cue=r.g.view();
  const wrong={key:'E',serial:cue.serial,at:cue.at};
  assert.equal(r.g.act(wrong,N.chair),false);
  assert.equal(r.g.update(N.photo,0,true),null);
  assert.equal(r.g.act(wrong,N.photo),false);
  r.go('photo');r.key('E');r.key('F');r.select('gold-block');r.go('photo');
  r.until(v=>v.e);r.key('E');
  const fit=r.g.world().fit;r.g.update(N.photo,90,true);
  assert.equal(r.g.world().fit,fit);assert.equal(r.g.takeLedger(),null);
});

test('four head meshes are visually distinct shapes using the actual actor path, not painted portraits',()=>{
  const Actors=require('../js/city-shuttle-actors'),geometry=require('../js/city-shuttle-geometry');
  for(const [id,marker,minimum] of [['natural','hair',1],['ps-one','ps-face',64],['moss','moss-leaf',14],['gold-block','gold-pixel',32]]){
    const b=new geometry.Builder();
    b.skinPoses=[];b.skinEye=[0,2,-4];
    Actors.drawPerson(b,'check',{x:0,y:0,z:0,yaw:0},B.wear(id,Actors.PROFILES[0]),'wait',0,0,2,0);
    assert.ok(b.objects.filter(p=>p.id.includes(marker)).length>=minimum,id);
    if(id!=='natural')assert.equal(b.skinPoses.length,0,'base silhouette must not hide the actual head');
  }
});
test('a verified portrait action uses the local mirror and does not save an unaccepted look',()=>{
  const r=play();r.select('ps-one');r.go('chair');r.key('E');
  const v=r.g.view(),pass={serial:v.serial,at:v.at};
  assert.equal(r.g.takePhoto(pass,N.photo),null);
  const shot=r.g.takePhoto(pass,N.chair);
  assert.equal(shot.look,'ps-one');assert.equal(shot.kind,'barber');
  assert.equal(r.g.takePhoto(pass,N.chair),null);
  assert.equal(r.g.takeLedger(),null);
});
test('original stone street target, recess, mirror sightline and Alin’s path pass on the original WASM',t=>{
  const fs=require('node:fs'),path=require('node:path'),Scene=require('../js/city-shuttle-scene'),City=require('../js/city-shuttle-city'),
    Lot=require('../js/city-shuttle-barber-lot'),Fabric=require('../js/city-shuttle-fabric');
  assert.equal(City.MAP.landmarks.find(p=>p.id==='shiqu-barber'),Fabric.BARBER_MARK);
  assert.ok(Fabric.VENDORS.some(p=>p.id===B.LOT+'-vendor'));
  const dir=path.resolve(__dirname,'..'),url=fs.readFileSync(path.join(dir,'js/city-shuttle-engine-url.js'),'utf8').split('"')[1],
    e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(dir,url)))).exports,
    data=Scene.buildPacket().packed,stride=Scene.STRIDE;
  let solids=0;for(let i=17;i<data.length;i+=stride)if(data[i]>.5)solids++;
  const ptr=e.scene_buffer(solids),out=new Float32Array(e.memory.buffer,ptr,solids*stride);
  for(let i=0,j=0;i<data.length;i+=stride)if(data[i+17]>.5){out.set(data.subarray(i,i+stride),j);j+=stride;}
  assert.equal(e.scene_commit(solids),solids);
  const read=()=>new Float32Array(e.memory.buffer,e.state_ptr(),8);
  const reach=(a,q)=>e.static_camera_distance(a.x,a.y,a.z,q.x,q.y,q.z)>.98;
  const origin=Scene.PLAYER_SPAWNS.find(p=>p.id==='shiqu-stone-steps');
  assert.ok(origin);
  for(const p of Object.values(N)){
    assert.ok(Math.abs(e.floor_height(p.x,p.z,p.y+.6,.8)-p.y)<.008);
    for(const h of [.29,.90,1.40,1.65])assert.equal(e.static_space_clear(p.x,p.y+h,p.z,.24),1);
  }
  const cam=Lot.portrait(N.chair,reach);
  assert.ok(cam&&Math.abs(cam[2]-N.chair.z)>1.25);
  assert.equal(e.static_space_clear(cam[0],cam[1],cam[2],.08),1);
  const pt=(x,z)=>({x,y:.3775,z});
  function walk(route){
    let distance=0,ticks=0;const start=route[0];
    assert.equal(e.reset_player(start.x,start.y,start.z,start.yaw||0,0),1);
    for(const q of route.slice(1)){
      for(let i=0;i<240;i++){
        const [x,,z,yaw]=read();
        if(Math.hypot(q.x-x,q.z-z)<.075)break;
        const angle=Math.atan2(q.x-x,z-q.z)-yaw;
        e.player_tick(1/60,17,Math.atan2(Math.sin(angle),Math.cos(angle))*60/1.7,0);
        const [ax,,az]=read();distance+=Math.hypot(ax-x,az-z);ticks++;
      }
      const [x,y,z]=read();
      assert.ok(Math.hypot(q.x-x,q.z-z)<.078,JSON.stringify({q,x,y,z}));
      if(q.id&&Object.hasOwn(N,q.id)){
        assert.ok(Math.abs(q.y-y)<.06);
        assert.equal(B.nearest({x,y,z},(a,b)=>reach({...a,y:a.y+.82},{...b,y:b.y+.82})),q);
      }
    }
    return {distance,ticks};
  }
  const points=[origin,pt(640.7,1696.01),N.docket,pt(640.7,1698.73),N.photo,pt(640.7,1698.58),
    pt(642.49,1698.64),N.chair,pt(642.72,1698.62),N.rack,pt(642.72,1697.35),origin];
  const guest=B.GUEST_PATH.map(([x,y,z])=>({x,y,z}));
  t.diagnostic(JSON.stringify({route:walk(points),guest:walk([...guest,...guest.slice(0,-1).reverse()]),static:data.length/stride,solids}));
});

test('live sample indicator and mirror preview draw in a registered geometry builder scope',()=>{
  const Lot=require('../js/city-shuttle-barber-lot'),G=require('../js/city-shuttle-geometry'),A=require('../js/city-shuttle-actors');
  const r=play();r.select('ps-one');const b=new G.Builder(),eye=[642,2,1698];
  assert.equal(Lot.draw(b,[],r.g,eye,1,true,A),0);
  assert.ok(b.objects.some(p=>p.id.includes('barber-sample-selected')));
  r.go('chair');r.key('E');
  assert.equal(Lot.draw(b,[],r.g,eye,1,true,A),0);
  assert.ok(b.objects.some(p=>p.id.includes('shiqu-mirror-sample-preview-ps-face')));
});
