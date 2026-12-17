"use strict";
const assert=require("node:assert/strict"),test=require("node:test"),G=require("../js/city-shuttle-geometry"),
  S=require("../js/city-shuttle-streets"),V=require("../js/city-shuttle-street-visits"),I=require("../js/city-shuttle-interactions"),
  M=require("../js/city-shuttle-river-morning"),Scene=require("../js/city-shuttle-scene"),
  {loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs"),{envelope}=require("../scripts/city-shuttle-clearance.cjs");
const b=new G.Builder("metro");S.author(b);const scene=b.finish(),e=loadPhysics(scene),c=S.RIVER_COVES.find(p=>p.key==="fish");
const board=scene.objects.find(o=>o.id===M.BOARD),bounds=envelope(board.values.map(Math.fround));
const instrument="river-chime-fish",floor=(x,z)=>e.floor_height(x,z,1.25,2);
const eye=(...p)=>({x:p[0],y:p[1]+1.64,z:p[2]});
const canReach=(p,q)=>e.static_camera_distance(p.x,p.y,p.z,q.x,q.y,q.z)>.98;
const ctx=(time=0,m=375,r=0)=>({time,shiftMinutes:m,rainAtLane:r,canReach});
const boot=()=>{const dawn=M.create(),chime=new V.RiverChime(S.RIVER_COVES);return {dawn,chime,session:I.createSession([chime.mission,dawn.mission])};};
const watch=eye(...M.WATCH),oldWatch=eye(c.x,.43,c.z+1.53);
const draw=(dawn,time,minutes=375,rain=0,reduce=false,camera=[watch.x,watch.y,watch.z,Math.PI,-.35])=>{
  const visual=new G.Builder("river-morning"),audio=[];
  dawn.draw(visual,audio,camera,{time,minutes,rain,reducedMotion:reduce});
  return {solids:visual.objects,audio};
};
test("the two different choices are reachable on the original board without hiding the original central six-note interaction",()=>{
  const {dawn,chime,session}=boot();
  assert.ok(board&&Math.abs(bounds[5]-M.TOP)<1e-6);
  assert.equal(session.nearby(watch,ctx())?.id,M.ID);
  assert.equal(session.nearby(oldWatch,ctx())?.id,instrument);
  assert.equal(session.nearby(watch,ctx(0,359))?.id,instrument);
  assert.equal(session.nearby(watch,ctx(0,550))?.id,instrument);
  assert.equal(session.nearby(watch,ctx(0,375,.82))?.id,instrument);
  for(const dz of [-.16,0,.16])for(const dx of [-.16,0,.16]){
    const p=eye(M.WATCH[0]+dx,.43,M.WATCH[2]+dz);
    assert.ok([.29,.85,1.38,1.64].every(y=>e.static_space_clear(p.x,.43+y,p.z,.28)===1));
    assert.ok(canReach(p,M.ZONE));
    assert.equal(session.nearby(p,ctx())?.id,M.ID);
  }
  assert.deepEqual(session.interact(watch,M.ID,ctx()).dialogue.choices.map(c=>c.id),[...M.OPTIONS.map(o=>o.key),"close"]);
  assert.ok(session.respond("close",watch,ctx()));
  assert.equal(dawn.current(0,375,0),null);
  assert.equal(session.interact(oldWatch,instrument,ctx()).dialogue.targetId,instrument);
  assert.equal(chime.play(instrument,3),true);
  assert.equal(dawn.current(3,375,0),null);
  assert.equal(Scene.PLAYER_SPAWNS.filter(p=>p.id==="river-chime-chess").length,1);
});
test("each true choice moves one physical tag across the same old surface and issues one distinct local sound",t=>{
  const records=[];
  for(const op of M.OPTIONS){
    const {dawn,session}=boot();
    const dialog=session.interact(watch,M.ID,ctx(10)).dialogue;
    assert.ok(dialog.choices.some(c=>c.id===op.key&&!c.disabled));
    const response=session.respond(op.key,watch,ctx(10));
    assert.equal(response.dialogue.text,op.line);
    assert.ok(dawn.choose(op.key,ctx(10)));
    assert.equal(session.respond(op.key,watch,ctx(10)),null);
    assert.equal(dawn.choose(op.key,ctx(10)),false);
    let initial,final;
    for(const reduce of [false,true])for(let j=0;j<=75;j++){
      const time=10+j/10,a=draw(dawn,time,375,0,reduce);
      assert.ok(a.solids.length>=5&&a.solids.length<=6);
      for(const part of a.solids){
        const q=envelope(part.values.map(Math.fround));
        assert.ok(q[0]>bounds[0]&&q[2]<bounds[2]&&q[1]>bounds[1]&&q[3]<bounds[3],JSON.stringify({id:part.id,q,bounds}));
        assert.ok(q[4]>=M.TOP-1e-6&&q[5]<M.TOP+.03&&part.values[17]===0);
        if(!part.id.includes(op.id+"-tag")||reduce)continue;
        if(j===0)initial=part.values[0];
        if(j===10)final=part.values[0];
      }
      if(time<10.51)assert.equal(a.audio[0].event,1);
      else assert.equal(a.audio.length,0);
    }
    const move=Math.abs(final-initial),sound=draw(dawn,10.4).audio[0];
    assert.ok(move>.30&&move<.75);
    assert.ok(Math.abs(sound.x-final)<1e-8&&sound.oneShot&&sound.radius===13);
    const wearer={x:c.x+.83,y:.43,z:c.z-1.13,yaw:-.43};
    assert.ok(dawn.decorate(M.OWNER,wearer,10.48,375,0)&&wearer.lookYaw>0);
    const guest={x:c.x-.3,y:.43,z:c.z+1.34,yaw:Math.PI-.43};
    assert.equal(dawn.decorate("another-resident",{},10.48,375,0),false);
    assert.equal(dawn.decorate("original-shop-walker",guest,10.48,375,0,{anchor:{id:c.id},phase:"approach"}),false);
    assert.equal(dawn.decorate("original-shop-walker",guest,10.48,375,0,{anchor:{id:c.id},phase:"dwell"}),true);
    assert.ok(Math.sign(guest.lookYaw)===(op.id==="ferry"?1:-1)&&guest.lookPitch>0);
    assert.deepEqual([guest.x,guest.y,guest.z],[c.x-.3,.43,c.z+1.34]);
    assert.equal(dawn.decorate(M.OWNER,{},13,375,0),false);
    assert.equal(draw(dawn,10.4,375,.82).solids.length,0);
    assert.equal(draw(dawn,10.4,551,0).solids.length,0);
    records.push({tag:op.id,move,kind:sound.kind,pitch:sound.pitch});
  }
  assert.notEqual(records[0].kind,records[1].kind);
  t.diagnostic(JSON.stringify(records));
});
test("walking away, closing, ignored prompts and duplicate messages never reserve or force a tag",()=>{
  const {dawn,session}=boot(),id=M.OPTIONS[0].key;
  assert.equal(session.interact(watch,M.ID,ctx(0)).dialogue.targetId,M.ID);
  const away=eye(watch.x-4,.43,watch.z+4);
  assert.equal(session.respond(id,away,ctx(1)),null);
  assert.equal(dawn.current(1,375,0),null);
  session.interact(watch,M.ID,ctx(2));
  assert.equal(session.respond(id,watch,ctx(3,550)),null);
  assert.equal(dawn.choose(id,ctx(3,550)),false);
  assert.equal(draw(dawn,3,550).solids.length,0);
  assert.equal(session.interact(watch,M.ID,ctx(4)).dialogue.targetId,M.ID);
  assert.ok(session.respond(id,watch,ctx(4)));
  assert.ok(dawn.choose(id,ctx(4)));
  const again=session.interact(watch,M.ID,ctx(8)).dialogue;
  assert.ok(again.choices.filter(c=>c.id!=="close").every(c=>c.disabled));
  assert.equal(session.respond(id,watch,ctx(8)),null);
  assert.equal(dawn.choose(id,ctx(8)),false);
  assert.ok(dawn.choose(id,ctx(29)));
  assert.equal(draw(dawn,29.1).audio[0].event,2);
  assert.equal(draw(dawn,29.1,375,0,true,[8,2,9,0,0]).solids.length,0);
});

test("walk naturally from the registered Six-Note chess entrance to the cold counter and back",t=>{
  const start=Scene.PLAYER_SPAWNS.find(x=>x.id==="river-chime-chess"),
    west=[M.WATCH[0],1099.4],east=[start.x,1099.4],gate=[M.WATCH[0],c.z+2.51],plate=[M.WATCH[0],M.WATCH[2]],
    feet=new Float32Array(e.memory.buffer,e.state_ptr(),8),a=x=>Math.atan2(Math.sin(x),Math.cos(x));
  assert.equal(e.reset_player(start.x,start.y,start.z,start.yaw,start.pitch),1);
  let walked=0,steps=0,highest=0;
  for(const [x,z] of [east,west,gate,plate,gate,west,east,[start.x,start.z]]){
    for(let j=0;j<12500;j++){
      const before=[feet[0],feet[1],feet[2]],d=Math.hypot(x-feet[0],z-feet[2]);
      if(d<.088)break;
      assert.ok(j<12499,JSON.stringify({x,z,at:Array.from(feet)}));
      const dt=Math.min(.022,d/6.5),yaw=a(Math.atan2(x-feet[0],feet[2]-z)-feet[3]);
      e.player_tick(dt,d>.55?17:1,yaw/(1.7*dt),0);
      walked+=Math.hypot(feet[0]-before[0],feet[2]-before[2]);
      highest=Math.max(highest,Math.abs(feet[1]-before[1]));steps++;
    }
  }
  assert.ok(Math.hypot(feet[0]-start.x,feet[2]-start.z)<.09);
  assert.ok(walked>684&&walked<687&&highest<.15); // existing 14cm market crossing curb
  t.diagnostic(JSON.stringify({walked,highest,steps}));
});
