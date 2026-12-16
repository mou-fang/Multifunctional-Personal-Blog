'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const Scene=require('../js/city-shuttle-scene'),Street=require('../js/city-shuttle-streets');
const Radio=require('../js/city-shuttle-bridge-radio'),G=require('../js/city-shuttle-geometry');
const I=require('../js/city-shuttle-interactions'),C=require('../scripts/city-shuttle-clearance.cjs');
const root=path.join(__dirname,'..'),script=name=>fs.readFileSync(path.join(root,'js',name.split('?')[0]),'utf8');
const abi=script('city-shuttle-engine-url.js').match(/"([^"]+\.wasm)"/)[1];
const wasm=fs.readFileSync(path.join(root,abi)),scene=Scene.build();
const sum=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const additions=scene.objects.filter(o=>o.owner==='bridge/north-ring-greenway'||o.owner==='bridge/north-ring-radio');
const byId=new Map(additions.map(o=>[o.id,o]));
const engine=new WebAssembly.Instance(new WebAssembly.Module(wasm)).exports;
const solids=scene.objects.reduce((n,o)=>n+Number(o.values[17]>.5),0);
const ptr=engine.scene_buffer(solids);assert.ok(ptr>0);
const dest=new Float32Array(engine.memory.buffer,ptr,26*solids);
for(let k=0,j=0;k<scene.packed.length;k+=26)if(scene.packed[k+17]>.5){
  dest.set(scene.packed.subarray(k,k+26),j);j+=26;
}
assert.equal(engine.scene_commit(solids),solids);
const floor=(x,z)=>engine.floor_height(x,z,.55,1.15);
const open=(x,y,z)=>engine.static_space_clear(x,y,z,.24)===1;
const canReach=(a,b)=>engine.static_camera_distance(a.x,a.y,a.z,b.x,b.y,b.z)>.98;
const state=()=>new Float32Array(engine.memory.buffer,engine.state_ptr(),8);
const eye=()=>({x:state()[0],y:state()[1]+engine.player_eye_height(),z:state()[2]});
function standing(i){const [x,z]=Radio.WALK[i];return {x,z,y:floor(x,z)+1.64};}
test('two independent sites, protected infrastructure untouched, four real clue panels not duplicated counts',t=>{
  const site=scene.sites.find(s=>s.id==='bridge/north-ring-radio');
  const path=scene.sites.find(s=>s.id==='bridge/north-ring-greenway');
  assert.deepEqual(site.bounds,Radio.BOUNDS);
  assert.equal(site.count+path.count,additions.length);assert.ok(additions.length<=500);
  for(const target of Radio.MISSION.targets)assert.ok(byId.has(target.objectId),target.id);
  const refs=new Set();
  for(const obj of [...site.streetObjects,...path.streetObjects]){
    assert.equal(obj.render,'native-webgl2-instanced');
    for(const id of obj.instanceRefs){
      assert.ok(!refs.has(id)&&byId.has(id));refs.add(id);
    }
  }
  const near=[],problems=[],separated=[];
  for(let i=0;i<scene.objects.length;i++){
    const o=scene.objects[i];
    if(byId.has(o.id)||o.id==='metro/city-ground/north-east-land')continue;
    const a=C.envelope(scene.packed.subarray(26*i,26*i+26));
    if(C.overlap(a,[1499,-2411,1698,-2148])&&a[5]>-.14&&a[4]<5)near.push([o.id,a]);
  }
  for(const o of additions){
    const a=C.envelope(new Float32Array(o.values));
    assert.ok(a[5]<4.5&&a[4]>-.22,o.id);
    if(o.owner===site.id)assert.ok(C.inside(site.bounds,a),o.id);
    for(const [id,r] of near){
      if(!C.overlap(a,r)||a[5]<=r[4]||a[4]>=r[5])continue;
      // A few cm lap only at the high end of the 4.8m wheelchair slope.
      if(id==='metro/road-rail-access-east/sidewalk-0--1'&&o.id.endsWith('/sidewalk-lip')){
        assert.ok(a[2]-r[0]<.055);continue;
      }
      // AABB of a long diagonal path intersects several pier envelopes.
      // Use the complete old envelope projected onto both axes of the new
      // flat slab as an additional separating-axis certificate.
      const v=new Float32Array(o.values);
      if(v[16]===0&&v[24]===0&&v[25]===0){
        const c=Math.cos(v[6]),s=Math.sin(v[6]),q=C.corners(r);
        const u=q.map(([x,z])=>(x-v[0])*c-(z-v[2])*s);
        const w=q.map(([x,z])=>(x-v[0])*s+(z-v[2])*c);
        const gap=Math.max(Math.min(...u)-v[3],-Math.max(...u)-v[3],Math.min(...w)-v[5],-Math.max(...w)-v[5]);
        if(gap>C.PAD){separated.push(gap);continue;}
      }
      problems.push([o.id,id]);
    }
  }
  assert.deepEqual(problems,[]);
  const access=Street.ROADS.find(r=>r.id==='rail-access-east');
  assert.ok(access.lanes>0&&access.points[0][0]-access.width/2-Radio.WALK[0][0]===2);
  assert.ok(Math.abs(floor(...Radio.WALK[0])-.41)<.002);
  t.diagnostic(JSON.stringify({world:sum(scene.packed),render:scene.objects.length,solids,
    added:additions.length,newSolids:additions.filter(o=>o.values[17]).length,
    inside:site.count,path:path.count,attached:refs.size,eligibleContacts:near.length,confirmedSeparations:separated.length,minExtraGap:Math.min(...separated)}));
});

test('an actual standing capsule goes sidewalk → listening post → bench → street without reset or jump',t=>{
  let probes=0,steps=0,meters=0,peak=0;
  for(let i=1;i<Radio.WALK.length;i++){
    const [x,z]=Radio.WALK[i-1],[u,v]=Radio.WALK[i],l=Math.hypot(u-x,v-z),n=Math.ceil(l/.14);
    for(const side of [-.64,0,.64])for(let j=0;j<=n;j++){
      const a=x+(u-x)*j/n+(v-z)*side/l,c=z+(v-z)*j/n-(u-x)*side/l,y=floor(a,c);
      assert.ok(Number.isFinite(y)&&y>-.07&&y<.43,[i,a,c,y].join(','));
      for(const h of [.31,.72,1.18,1.58]){assert.ok(open(a,y+h,c));probes++;}
    }
  }
  const [x,z]=Radio.WALK[0];
  assert.equal(engine.reset_player(x,floor(x,z),z,0,0),1);
  const play=I.createSession([Radio.MISSION]),visited=[];
  const path=[...Radio.WALK,[1511,-2398.65],[1511,-2400],...Radio.WALK.slice(0,-1).reverse()];
  for(const [u,v] of path){
    let guard=0;
    while(Math.hypot(state()[0]-u,state()[2]-v)>.075&&guard++<4400){
      const [a,y,c,yaw]=state(),d=Math.atan2(u-a,c-v)-yaw;
      engine.player_tick(1/60,1,Math.atan2(Math.sin(d),Math.cos(d))*60/1.7,0);
      const s=state(),dx=Math.hypot(s[0]-a,s[2]-c);
      peak=Math.max(peak,Math.abs(s[1]-y));
      assert.ok(dx<.065);assert.equal(s[7],0);assert.equal(engine.player_crouched(),0);
      steps++;meters+=dx;
    }
    assert.ok(guard<4400,u+','+v);
    const hit=play.nearby(eye(),{canReach});
    if(hit)visited.push(hit.id);
  }
  const out=['ring-trail-arrow','ring-trail-hole','ring-trail-repair','ring-trail-bench',
    'ring-radio-start','ring-radio-chart','ring-radio-speaker'];
  assert.deepEqual(visited,[...out,...out.slice().reverse()]);assert.ok(meters>690&&meters<710&&peak<.075);
  t.diagnostic(JSON.stringify({meters,steps,peak,probes,visited}));
});

test('the orange fish and two replayable sides use real line of sight, failed attempts and spatial sources',()=>{
  const story=I.createSession([Radio.MISSION]),ctx={canReach,time:0};
  const a=standing(7),b=standing(8),c=standing(9);
  const act=(id,pos)=>story.respond(id,pos,ctx),open=(id,pos)=>story.interact(pos,id,ctx);
  assert.equal(open('ring-radio-chart',a),null);
  assert.ok(open('ring-radio-start',a));
  assert.equal(act('ring-print',b),null,'walking away invalidates a stale reply');
  assert.equal(story.step(Radio.ID),'start');
  assert.equal(act('ring-print',a).task.step,'fish');act('close',a);
  assert.equal(open('ring-radio-chart',{...b,z:-2403.73}),null,'the back of the wall occludes the front');
  assert.ok(open('ring-radio-chart',b));
  assert.equal(act('ring-east',b).task.step,'fish');
  assert.equal(act('ring-west',b),null,'must look again after the wrong response');
  assert.equal(act('ring-look-again',b).task.step,'fish');
  assert.equal(act('ring-west',b).task.step,'mix');act('close',b);
  const orangeEye=byId.get('bridge/north-ring-radio/west-fish-eye').values;
  const orangeFin=byId.get('bridge/north-ring-radio/west-fish-fin2').values;
  assert.ok(orangeEye[0]<Math.min(orangeFin[0],orangeFin[3],orangeFin[6]),'eye is physically west of tail');
  const capture=(time,reduced=false)=>{
    const builder=new G.Builder('living'),sounds=[];
    Radio.listen(story,[c.x,c.y,c.z],time,reduced)(builder,sounds);
    const rows=builder.finish().objects;
    assert.ok(rows.length===7&&rows.every(o=>!o.values[17]));
    return {sounds,heights:rows.map(o=>o.values[4])};
  };
  assert.equal(capture(0).sounds.length,0);
  assert.ok(open('ring-radio-speaker',c));
  ctx.time=8;
  assert.equal(act('ring-tide',c).task.status,'complete');act('close',c);
  assert.deepEqual(capture(8.11).sounds.map(s=>s.kind),['water','browse-bell']);
  assert.deepEqual(capture(8.44).sounds.map(s=>s.kind),['water']);
  assert.notDeepEqual(capture(9).heights,capture(9.31).heights);
  assert.deepEqual(capture(9,true).heights,capture(9.31,true).heights);
  assert.equal(capture(22).sounds.length,0);
  assert.equal(Radio.listen(story,[1699,2,-2159],8.44,false),null);
  assert.ok(open('ring-radio-speaker',c));ctx.time=28;
  assert.equal(act('ring-flip',c).task.step,'mix');
  assert.equal(act('ring-dawn',c).task.status,'complete');
  assert.deepEqual(capture(28.1).sounds.map(s=>s.kind),['birds','browse-bell']);
  assert.equal(story.outcome(Radio.ID).run,2);
});
