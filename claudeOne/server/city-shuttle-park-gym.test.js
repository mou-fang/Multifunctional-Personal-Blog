"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const G=require("../js/city-shuttle-geometry"),N=require("../js/city-shuttle-neighborhoods"),S=require("../js/city-shuttle-scene"),
  L=require("../js/city-shuttle-park-gym-lot"),Gym=require("../js/city-shuttle-park-gym"),Audio=require("../js/city-shuttle-audio");
const {upload}=require("../scripts/city-shuttle-audit-physics.cjs");
const d=path.join(__dirname,".."),wasm=fs.readFileSync(path.join(d,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
const engine=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(d,wasm)))).exports;
const b=new G.Builder("gym-proof"),add=b.site;
b.site=function(id,...args){if(id==="block-west-playground")return add.call(this,id,...args);};
N.author(b);b.site=add;
b.site("old-ground","原地",0,0,"",()=>{
  b.part("north-west-land",-1180,-1.1,-950,2940,2,3250,"green",{material:7});
  b.part("west-park-earth",-2250,.02,-1000,720,.14,2210,"green",{material:7});
});
const baseline=b.finish(),old={...baseline,objects:baseline.objects.slice()},baseCount=b.objects.length,oldValues=Array.from(old.packed);
L.author(b);
const scene=b.finish();
const solids=upload(engine,scene),oldDoor=old.objects.find(o=>o.id.endsWith("/park-cafe-lintel"));
const entry=S.PLAYER_SPAWNS.find(s=>s.id==="park-children");
const p=L.NODES,x=L.X,z=L.Z,gx=L.DOOR.wideX,gz=L.DOOR.wideZ,narrow=L.DOOR.z;
const pose=()=>{const [x,y,z,yaw,,,speed=0]=new Float32Array(engine.memory.buffer,engine.state_ptr(),8);
  return {x,y,z,yaw,speed};};
const reach=(a,b)=>engine.static_camera_distance(a.x,a.y,a.z,b.x,b.y,b.z)>.98;
const extent=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const maxStep=1/60,plain=[x,z+.30],inside=[x,narrow-.94],outside=[x,narrow+.95],
  wideIn=[x+3.66,gz],wideOut=[gx+1.15,gz],wideCorner=[gx+1.15,narrow+1.22];

function start(raw=null){
  assert.ok(entry);
  assert.equal(engine.reset_player(entry.x,entry.y,entry.z,entry.yaw,entry.pitch),1);
  const g=Gym.create({ledger:raw,reach});
  let old=pose(),metres=0,steps=0,worst=0,bad=false;
  function step(target=null,fast=17,seconds=maxStep){
    const a=pose(),diff=target?wrap(Math.atan2(target.x-a.x,a.z-target.z)-a.yaw):0;
    const dt=target?Math.min(seconds,extent(a,target)/6.6):seconds,turn=diff/(dt*1.7);
    const flags=target&&Math.abs(diff)<.68?extent(a,target)>.59?fast:1:0;
    const result=g.gate(flags,a,dt,turn);
    bad||=result!==flags;
    engine.player_tick(dt,result,turn,0);
    const at=pose(),gap=extent(at,old);metres+=gap;steps++;worst=Math.max(gap,worst);old=at;
    assert.ok(Number.isFinite(at.y)&&gap<.40);
    return g.update(at,dt);
  }
  function go(to,{fast=17,block=false,dt=maxStep}={}){
    const target=Array.isArray(to)?{x:to[0],z:to[1]}:to;
    const bound=Math.ceil(extent(target,pose())*44)+210;
    for(let i=0;i<bound;i++){
      if(extent(target,pose())<.092)return true;
      step(target,fast,dt);
      if(block&&i>35&&g.view()?.blocked)return false;
    }
    assert.fail("not walkable "+JSON.stringify({from:pose(),to,game:g.view()}));
  }
  function hold(n,dt=.05){for(let i=0;i<n;i++)step(null,0,dt);return g.view();}
  function press(key){
    const v=g.view();
    assert.ok(v&&v[key.toLowerCase()],JSON.stringify(v));
    const ticket={at:v.at,key,serial:v.serial};
    assert.equal(g.act({...ticket,serial:v.serial+1},pose()),false);
    assert.equal(g.act(ticket,pose()),true);
    assert.equal(g.act(ticket,pose()),false);
    return g.view();
  }
  for(const q of L.PATH)go(q);
  go(plain);
  return {g,go,hold,press,stats:()=>({metres,steps,worst,bad})};
}

test("original cafe south door, gym narrow and alternate exits are real floor-to-floor paths",t=>{
  assert.equal(oldDoor.values[3]*2,12);
  assert.equal(S.PLAYER_SPAWNS.length,109);
  assert.deepEqual(Array.from(scene.packed.slice(0,baseCount*scene.stride)),oldValues);
  assert.equal(scene.objects.length-baseCount,55);
  assert.equal(scene.objects.filter(o=>o.id.includes(L.ID)&&o.values[17]>.5).length,40);
  let probes=0;
  upload(engine,old);
  for(let x=-4.2;x<4.2;x+=.21)for(let z=-3.7;z<3.7;z+=.21){
    assert.ok(Math.abs(engine.floor_height(L.X+x,L.Z+z,.402,.35)-L.F)<.00001);probes++;
  }
  upload(engine,scene);
  const out=start();
  for(const q of [p.step,plain,p.balance,plain,p.rack,plain,inside,outside,inside,plain,wideIn,wideOut,wideIn,plain,inside,outside])out.go(q);
  for(const q of L.PATH.slice(0,-1).reverse())out.go(q);
  out.go(entry);
  assert.ok(extent(pose(),entry)<.10);
  const {metres,worst,bad}=out.stats();assert.ok(metres>440&&!bad&&worst<.135);
  t.diagnostic(JSON.stringify({solids,probes,...out.stats(),static:scene.objects.length-baseCount}));
});

test("two different working machines, wrong foot and mid-exit do not write score",t=>{
  const a=start();
  a.go(p.step);a.press("E");a.press("E");assert.equal(a.g.get().marks,0);
  a.hold(9);const v=a.g.view(),k=v.cue==="gold"?"F":"E";
  a.press(k);assert.match(a.g.view().line,/另一只脚/);
  a.go(plain);assert.equal(a.g.get().marks,0);assert.equal(a.g.drain(),null);
  a.go(p.step);a.press("E");
  const notes=[];
  for(let i=0;i<4;i++){
    a.hold(10);const next=a.g.view(),cue=next.cue;
    assert.ok(cue);notes.push(cue);
    a.press(cue==="gold"?"E":"F");
    if(i<3){
      const animation=a.g.pose();assert.ok(animation&&animation.t>0&&animation.kind==="step");
      const art=new G.Builder("gym-proof-pedal"),s=[];
      L.draw(art,s,[L.X,L.F+1,L.Z],a.g.world());
      assert.ok(s.some(q=>q.kind==="neon-cup"&&q.oneShot));
      const foot=art.objects.find(o=>o.id.endsWith("soft-plate-"+animation.side));
      assert.ok(foot.values[1]<L.F+.178);
      const rig=L.playerRig({...pose(),crouch:0},{...animation,t:.5});
      assert.ok(rig.practiceFoot&&rig.practiceFoot.blend>.9);
    }
  }
  assert.deepEqual(notes,["gold","mint","gold","mint"]);
  assert.equal(a.g.drain().marks,1);
  a.go(plain);a.go(p.balance);a.press("E");
  const from=a.g.world().rail;assert.ok(from<-.8);
  a.press("E");a.hold(16);assert.ok(a.g.world().rail<from+.12);
  for(let i=0;i<3;i++){a.press("F");a.hold(4);}
  assert.equal(a.g.get().marks,1,"the slider cannot record completion before settling");
  a.hold(60);const saved=a.g.drain();
  assert.equal(saved.marks,3);assert.equal(saved.rounds,2);
  assert.equal(a.g.world().success,true);assert.ok(Audio.KINDS.includes("trail-stamp"));
  const reopened=Gym.create({ledger:saved,reach});
  assert.equal(reopened.get().marks,3);assert.equal(reopened.wear(),false);
  t.diagnostic(JSON.stringify({notes,sliderStart:from,marks:saved.marks,rounds:saved.rounds}));
});

test("wear a visible pad, back away, fold at the narrow gate, and recover from either direction",t=>{
  const a=start({v:1,rev:2,marks:3});
  a.go(p.rack);a.press("E");assert.ok(a.g.wear());assert.equal(a.g.width(),Gym.WIDTH);
  const avatar=new G.Builder("gym-proof-coat");
  L.actorParts(avatar,{...pose(),yaw:0},a.g.wear());
  const pads=avatar.objects.filter(o=>o.id.includes("foam-shoulder"));
  assert.equal(pads.length,2);
  const actual=avatar.objects.filter(o=>/foam-(shoulder|core)-/.test(o.id));
  assert.equal(actual.length,4);
  const widths=[];
  for(let a=0;a<720;a++){
    const yaw=a/720*2*Math.PI,c=Math.cos(yaw),s=Math.sin(yaw),end=o=>{
      const v=o.values;return Math.abs((v[0]-pose().x)*c+(v[2]-pose().z)*s)+Math.hypot(v[3]*c,v[5]*s);
    };
    const half=Math.max(...actual.map(end));widths.push(2*half);
    assert.ok(Math.abs(half-L.padHalfWidth(yaw))<1e-8);
  }
  assert.ok(Math.min(...widths)>L.DOOR.width+.04);
  assert.ok(Math.abs(pads[1].values[0]+pads[1].values[3]-pads[0].values[0]+pads[0].values[3]-Gym.WIDTH)<1e-10);
  a.go(plain);a.go(inside);assert.equal(a.go(outside,{block:true}),false);
  assert.ok(pose().z<narrow-.287&&a.g.view()?.f==="摘护肩");
  const denied=a.g.view();
  a.go(plain);assert.equal(a.g.act({key:"F",serial:denied.serial,at:denied.at},pose()),false);
  a.go(inside);a.go(outside,{block:true});a.press("F");
  assert.equal(a.g.wear(),false);assert.equal(a.g.drain().returned,1);
  assert.ok(a.go(outside));assert.ok(a.go(inside));
  a.go(plain);a.go(p.rack);a.press("E");a.go(plain);a.go(wideIn);a.go(wideOut);
  assert.ok(a.g.wear(),"the wide exit must pass with padding still physically worn");
  a.go(wideCorner);a.go(outside);assert.equal(a.go(inside,{block:true}),false);
  assert.ok(pose().z>narrow+.287);
  a.press("F");assert.equal(a.g.wear(),false);assert.equal(a.g.drain().returned,2);
  a.go(inside);
  assert.ok(a.stats().bad);
  t.diagnostic(JSON.stringify({...a.stats(),minWidth:Math.min(...widths),maxWidth:Math.max(...widths)}));
});

test("native step sizes, offsets, idle and unrelated input cannot wedge the user",()=>{
  for(const [side,dt] of [[1,1/60],[-1,1/60],[1,1/28],[-1,1/28],[1,.05],[-1,.05]]){
    const current=start({v:1,rev:2,marks:3});
    const g=current.g;
    current.go(p.rack);current.press("E");
    const turn=side>0?0:Math.PI;
    for(const a of [-.6,-.19,0,.19,.6]){
      const foot={x:x+a,y:L.F,z:narrow+side*.69,yaw:turn};
      assert.equal(g.gate(17,foot,dt)&15,0);
      assert.equal(g.gate(2,foot,dt),2,"backward still works");
      assert.equal(g.gate(8,foot,dt),8,"sideways is available");
      assert.equal(g.gate(2048,foot,dt),0);
      assert.equal(g.gate(17,{...foot,y:.95},dt),17,"other floors are not bound");
      assert.equal(g.gate(17,{...foot,x:x+12},dt),17,"unrelated pavement unchanged");
    }
    assert.equal(g.gate(2049,{x,y:L.F,z:narrow+side*1.3,yaw:turn},dt),1,"can't begin vaulting toward the gate with the foam harness");
    g.reset();assert.equal(g.wear(),false);assert.ok(!g.view());
    assert.equal(g.gate(2049,{x,y:L.F,z:narrow+side*1.3,yaw:turn},dt),2049,"normal game vault is untouched");
  }
});

test("authentic mesh joints keep the bone lengths and touch the live plates and near handles",t=>{
  const Actors=require("../js/city-shuttle-actors"),profile=require("../js/city-shuttle-life").PLAYER_PROFILE;
  const models=new G.Builder("gym-rig"),origin=G.Builder.prototype.site;
  let stepFrames=0,gripFrames=0,maxShin=0,maxForearm=0,pads=0;
  const euclid=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]));
  function replay(q,rig){
    models.objects=[];models.sites=[];models.skinPoses=[];models.skinEye=[q.x,q.y+1.55,q.z+2];
    models.ids.clear();models.current=null;models.site=origin;
    const original={...q,yaw:Math.PI,crouch:0,footGround:()=>L.F};
    const next=L.playerRig(original,rig);
    Actors.drawPerson(models,"player",next,profile,"wait",.5,0,3,0);
    assert.equal(models.skinPoses.length,1);
    const j=models.skinPoses[0].joints;
    return i=>j.slice(i*3,i*3+3);
  }
  for(let dx=-.19;dx<=.191;dx+=.063)for(let dz=-.14;dz<=.141;dz+=.047){
    const pt={...p.step,x:p.step.x+dx,z:p.step.z+dz};
    if(L.stepFit(pt)){
      for(const side of [-1,1])for(const draw of [.08,.19,.3,.48,.52,.68,.83,.94]){
        const joint=replay(pt,{kind:"step",side,t:draw}),i=side===1?13:17;
        const hi=joint(i),k=joint(i+1),foot=joint(i+2);
        maxShin=Math.max(maxShin,euclid(k,foot));
        assert.ok(Math.abs(euclid(hi,k)-.431)<.0007);
        assert.ok(Math.abs(euclid(k,foot)-.423)<.0007);
        if(draw>=.24&&draw<=.70){
          const q=L.stepTarget(side);
          assert.ok(euclid(foot,[q.x,q.y,q.z+.048])<.003,"peak foot lost the physical board");
          const sole=foot[1]-.071,top=L.F+.183-.018+.0195;
          assert.ok(sole>=top&&sole-top<.003);pads++;
        }
        stepFrames++;
      }
    }
    const ph={...p.balance,x:p.balance.x+dx,z:p.balance.z+dz};
    if(L.balanceFit(ph)){
      for(const side of [-1,1])for(const depth of [0,.1,.29,.61,.82,1]){
        const joint=replay(ph,{kind:"balance",rail:.84*side,lever:side,push:depth});
        for(const i of [5,9]){
          const shoulder=joint(i),e=joint(i+1),w=joint(i+2),sgn=i===5?1:-1;
          assert.ok(Math.abs(euclid(shoulder,e)-.303)<.0007);
          maxForearm=Math.max(maxForearm,euclid(e,w));
          assert.ok(Math.abs(euclid(e,w)-.237)<.0007);
          const at=L.grip(sgn,sgn===side?depth:0);
          assert.ok(euclid(w,[at.x,at.y,at.z])<.001,"wrist fell away from the actual near handle");
        }
        gripFrames++;
      }
    }
  }
  assert.ok(stepFrames>=576&&gripFrames>330&&pads>250,[stepFrames,gripFrames,pads]);
  assert.equal(L.stepFit({...p.step,crouched:true}),false);
  assert.equal(L.balanceFit({...p.balance,crouched:true}),false);
  assert.equal(L.stepFit({...p.step,z:p.step.z+.65}),false);
  assert.equal(L.balanceFit({...p.balance,z:p.balance.z+.65}),false);
  t.diagnostic(JSON.stringify({stepFrames,gripFrames,pads,maxShin,maxForearm}));
});

test("the new card is lower priority, only captures an offered secondary key, and allows a harmless quick fold",()=>{
  const s=fs.readFileSync(path.join(d,"js/city-shuttle.js"),"utf8");
  const start=s.indexOf("  function parkGymCue()"),stop=s.indexOf("  function parkGymAction",start);
  assert.ok(start>0&&stop>start);
  const cue=new Function("lastFrame","golf",s.slice(start,stop)+"\nreturn parkGymCue();");
  const idle={at:"step",e:"跟四拍",f:"",coat:false},fold={at:"door",e:"看宽门",f:"摘护肩",coat:true};
  assert.equal(cue({parkGym:idle}).f,"");
  assert.equal(cue({parkGym:fold}).f,"摘护肩");
  assert.equal(cue({parkGym:idle,interaction:{nearby:{id:"earlier"}}}),null);
  assert.deepEqual(cue({parkGym:fold,interaction:{nearby:{id:"earlier"}}}),{...fold,e:""});
  const vehicle={id:"old-dock-cycle",kind:"cycle",distance:1.15};
  assert.equal(cue({parkGym:idle,vehicleNearby:vehicle}),null);
  assert.deepEqual(cue({parkGym:fold,vehicleNearby:vehicle}),{...fold,e:""});
  assert.deepEqual(cue({parkGym:idle,vehicleNearby:null}),idle);
  for(const old of ["nightStreet","mart","fishing","marketScale","barber","portRepair","cartRace","sailLight","vending",
    "driftTable","moonCaddie","shiftPhoto","paperDragon","shiftParking","signMixup","eastCourt","interaction"]){
    assert.equal(cue({parkGym:fold,[old]:{at:"old",command:{},dialogue:{}}}),null,old);
  }
  assert.equal(cue({parkGym:fold},{locked:true}),null);
  assert.match(s,/event\.code==="KeyF"&&!event\.shiftKey&&parkGymCue\(\)\?\.f/);
  assert.doesNotMatch(s,/event\.code==="KeyF"&&!event\.shiftKey&&parkGymCue\(\)\?\.at/);
  assert.ok(s.indexOf('action:"sign-mixup",label:lastFrame.signMixup.e')<s.indexOf('action:"park-gym",label:gym.e'));
});

test("coach loan uses the real scale, fresh stamps, a worn board and a return to the table",t=>{
  const actors=require("../js/city-shuttle-actors");
  const a=start({v:1,marks:3,rounds:0,returned:1}),c=a.g;
  const viaEast=()=>{a.go([x+3.65,z+.18]);a.go(p.desk);};
  const render=(reduced=false)=>{
    const b=new G.Builder("coach-test"),at=pose();
    assert.equal(L.draw(b,[],[at.x,at.y+1.64,at.z],c.world(),actors,reduced),1);
    assert.ok(b.objects.every(o=>o.values.every(Number.isFinite)));
    return b.objects;
  };
  const bricks=objects=>objects.filter(o=>/\/brick-\d$/.test(o.id));
  viaEast();
  a.press("E");assert.equal(c.view().f,"");
  const raised=bricks(render())[0].values[1];
  a.hold(10);assert.ok(bricks(render())[0].values[1]<raised-.06);
  assert.equal(c.view().f,"");
  a.go([x+3.65,z]);assert.equal(c.world().tray,null);
  a.go(p.desk);
  a.press("E");a.hold(10);
  for(let i=0;i<3;i++){a.press("E");a.hold(10);}
  a.press("F");assert.match(c.view().line,/颠倒/);
  assert.equal(c.drain(),null);
  for(let w=1;w<=3;w++){
    for(let i=0;i<3&&c.world().tray.weights[c.world().tray.selected]!==w;i++){
      a.press("E");a.hold(10);
    }
    a.press("F");a.hold(10);
  }
  assert.equal(c.world().tray.placed,3);
  assert.equal(c.view().marks,0,"an old stamp does not light the borrowed board");
  a.go([x+3.65,z]);a.go(plain);a.go(p.rack);
  assert.equal(c.view().e,"","old badges must not authorize the new loan");
  a.go(plain);a.go(p.step);a.press("E");
  for(const side of ["E","F","E","F"]){a.hold(10);a.press(side);}
  a.go(plain);a.go(p.balance);a.press("E");
  for(let i=0;i<3;i++){a.press("F");a.hold(4);}
  a.hold(40);a.go(plain);a.go(p.rack);a.press("E");
  assert.ok(c.board()&&c.wear());
  const avatar=new G.Builder("coach-bearer");
  L.actorParts(avatar,pose(),true,c.board());
  assert.equal(avatar.objects.filter(o=>o.id.includes("/loan-mark-")).length,2);
  a.go(plain);viaEast();assert.equal(c.view().e,"交训练板");
  a.press("E");
  const saved=c.drain();assert.equal(saved.tray,1);assert.ok(!c.board()&&c.wear());
  const back=Gym.create({reach,ledger:saved});
  back.update(p.desk,.1);
  assert.match(back.view().line,/上回/);
  const sorted=bricks(render(true));
  assert.ok(sorted[0].values[1]>sorted[1].values[1]&&sorted[1].values[1]>sorted[2].values[1]);
  assert.deepEqual(back.world().tray,c.world().tray);assert.equal(back.wear(),false);
  assert.equal(Gym.sanitize({...saved,tray:8}).tray,undefined);
  a.press("F");assert.equal(c.wear(),false);
  t.diagnostic(JSON.stringify(a.stats()));
});

test("all six tray arrangements have distinct readings and an optional return",()=>{
  const orders=new Set();
  for(let rounds=0;rounds<6;rounds++){
    const c=Gym.create({ledger:{v:1,rounds,marks:3},reach});
    function touch(key){
      const ticket={...c.view(),key};
      assert.equal(c.act(ticket,p.desk),true);
      assert.equal(c.act(ticket,p.desk),false);
    }
    function settle(){for(let i=0;i<3;i++)c.update(p.desk,.17);}
    c.update(p.desk,.05);touch("E");
    const tray=c.world().tray,tones=[];
    orders.add(tray.weights.join(""));
    for(let i=0;i<3;i++){
      assert.equal(c.view().f,"");settle();
      tones[tray.weights[i]-1]=c.world().sound.pitch;
      if(i<2)touch("E");
    }
    assert.ok(tones[0]>tones[1]&&tones[1]>tones[2]);
    for(let w=1;w<=3;w++){
      for(let i=0;i<3&&tray.weights[c.world().tray.selected]!==w;i++){touch("E");settle();}
      touch("F");settle();
    }
    assert.equal(c.view().e,"归还旧板");
    touch("E");assert.equal(c.world().tray,null);
    assert.equal(c.drain(),null);assert.equal(c.get().rounds,rounds);
  }
  assert.equal(orders.size,6);
});
