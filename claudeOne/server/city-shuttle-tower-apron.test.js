const test=require('node:test'),assert=require('node:assert/strict');
const Scene=require('../js/city-shuttle-scene');
const A=require('../scripts/city-shuttle-tower-apron.cjs');
const T=require('../scripts/city-shuttle-flower-inlets.cjs');
const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
let world;
function scene(){return world||=Scene.build({render:true});}
function footways(e){
  const p=T.walk(e,A.CULTURE_PATHS);
  assert.equal(p.legs,8);assert.ok(p.frames>17000&&p.distance>599&&p.worst<.141);
}
test('old tower plaza and every one of four crossing walks stop a real car at the bridge',()=>{
  const old=A.initial(scene()),os=T.candidates(old),e=loadPhysics(old);
  const ids=T.originals(A.CF,A.CULTURE_HASH).map(o=>o.key.replace('metro/road-','')).concat(A.PAVING);
  const collisions=A.vehicles(e).map(q=>{
    assert.equal(q.nonRoad.length,0);
    if(!q.blocked){assert.ok(q.reboard);return -1;}
    assert.equal(q.hit[3],.46);
    const [id,...rest]=T.source(os,q.hit);
    assert.equal(rest.length,0);assert.ok(ids.includes(id),id);return ids.indexOf(id);
  });
  assert.deepEqual(collisions,[-1,-1,3,3,1,1,4,4,0,3,4,4,0,0,4,4,1,1,3,3,1,1,2,1]);
  footways(e);
});
test('preserve the tower structure, public frontages and both original views',()=>{
  assert.deepEqual(A.snapshot(scene()),[1219,'393192dfad2fbf3822e25c33a356a1a9baee456bc205d51d049a9a8e5ebde906']);
  assert.deepEqual(Scene.SPAWNS.filter(o=>o.id.startsWith('canton-')).map(p=>[p.id,p.x,p.y,p.z,p.yaw,p.pitch]),[
    ['canton-boulevard',1000,10,1950,0,.20],['canton-sky',1170,510,1400,-.83,-.15]
  ]);
});

test('after trimming the four footways, the original plaza still independently stops each bridge route',()=>{
  const stage=A.initial(scene(),false,true),e=loadPhysics(stage),os=T.candidates(stage);
  const cases=A.vehicles(e);
  assert.equal(cases.filter(q=>q.blocked).length,12);
  for(const q of cases){
    if(q.name[2]===A.CULTURE.culture[2]){
      assert.ok(q.blocked);assert.deepEqual(T.source(os,q.hit),[A.PAVING]);
    }else assert.ok(!q.blocked&&q.reboard&&!q.nonRoad.length);
  }
  footways(e);
});

function seam(e) {
  let n=0,hi=0,cap=0;
  function verify(x,z,material,y){
    const floor=e.floor_height(x,z,1,1.6),m=e.floor_material(x,z,1,1.6);n++;
    const hit=material?m===material&&Math.abs(floor-y)<.0015:[11,2].includes(m)&&floor>.268&&floor<.412;
    assert.ok(hit,[x,z,material,y,floor,m].join(' '));
    if(!material)cap++;
    hi=Math.max(hi,floor);
  }
  // Independent line equation from the authored 145 x 40 tangent.
  // Test both sides and the exact float boundary, not just car centres.
  const outside=x=>1180+(x-1145)*(40/145)+15.5*Math.hypot(145,40)/145;
  for(let i=0;i<8660;i++){
    const x=1032.4+i/100,z=outside(x);
    for(const d of [-.024,-.012,-.001,0,.001,.012,.024])
      verify(x,z+d,Math.abs(d)<.01?0:d<0?11:2,d<0?.27:.36);
  }
  for(let i=0;i<388;i++){
    const x=1126.06+i/100;
    for(const side of [-1,1]){
      const z=1180+(x-1145)*(40/145)+side*15.5*Math.hypot(145,40)/145;
      for(const d of [-.04,-.016,-.001,0,.001,.016,.04]){
        verify(x,z+side*d,Math.abs(d)<.01?0:d<0?11:2,d<0?.27:.41);
      }
    }
  }
  return {n,hi,cap};
}
function substrate(scene){
  // Remove the original bridge guard rail, raised curb and nearby posts
  // for a second *substrate* pass. The controller and pedestrian tests
  // above use the entire native scene with these still present.
  const packed=[];
  scene.objects.forEach((o,i)=>{
    if(o.id.startsWith(A.PAVING)||o.id.startsWith('metro/road-cultural-bridge/wearing-course-27')||
       o.id.startsWith('metro/road-cultural-bridge/deck-join-28')||
       /^metro\/road-flower-east\/(sidewalk-0--1|tower-walk-)/.test(o.id))
      packed.push(...scene.packed.subarray(i*26,i*26+26));
  });
  return loadPhysics({packed:new Float32Array(packed)});
}
test('keep the sloping bridge and plaza floor intact up to both cut edges',()=>{
  const stage=scene(),h=require('node:crypto').createHash('sha256');
  let n=0;
  for(const [i,o] of stage.objects.entries())if(o.id.startsWith('metro/road-cultural-bridge/')){
    h.update(o.id).update(stage.packed.subarray(i*26,i*26+26));n++;
  }
  assert.equal(n,545);
  assert.equal(h.digest('hex'),'2515bf70d5f47290e910256e1a16ccbc5e0711e93cd549e37be79cf7ce419e31');
  const e=substrate(stage);
  assert.equal(seam(e).n,66052);
  // Original solid west and south rectangles, plus their join to the
  // splayed stone. The tower structure itself was checked separately.
  for(let x=881.2;x<1119;x+=.65)for(let z=1165.2;z<1375;z+=.7){
    const bevel=1180+(x-1145)*(40/145)+15.5*Math.hypot(145,40)/145;
    if(z<bevel+.02)continue;
    assert.ok(Math.abs(e.floor_height(x,z,1,1.6)-.36)<.0015);
    assert.equal(e.floor_material(x,z,1,1.6),2);
  }
});
test('six real turns and both walking directions clear the complete plaza, without inventing a bridge bus',()=>{
  const stage=scene(),e=loadPhysics(stage),cases=A.vehicles(e);
  assert.equal(cases.length,24);
  let distance=0,wheels=0;
  for(const q of cases){
    assert.ok(!q.blocked&&q.reboard&&q.tick<2400&&q.distance>q.length-.6);
    assert.ok(q.worst<.3);assert.equal(q.nonRoad.length,0);
    assert.ok(q.wheels.every(p=>Math.abs(p.y-.27)<.001));
    wheels+=q.wheels.length;distance+=q.distance;
  }
  assert.ok(wheels>=112000&&distance>2683);
  footways(e);
  const nearby=A.localFleet(e);
  assert.deepEqual(nearby,A.localFleet(loadPhysics(A.initial(stage))));
  assert.deepEqual(nearby.map(q=>q.count),[2240,2240,2368,2376]);
  assert.ok(nearby.every(q=>q.blocked===0));
  // Only the actual tower stop is all-asphalt. The more distant city
  // connector still needs its own crossing review on the west bank.
  assert.equal(nearby.filter(q=>q.id.startsWith('flower-')).reduce((n,q)=>n+q.nonRoad,0),0);
});
