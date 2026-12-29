'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const P=require('../scripts/city-shuttle-science-throat.cjs');
const T=require('../scripts/city-shuttle-flower-inlets.cjs');
const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
const full=process.env.CITY_SCIENCE_FULL==='1';
// CITY_SCIENCE_FULL=1 node --max-old-space-size=1600 --test server/city-shuttle-science-throat.test.js
const scene=full?require('../js/city-shuttle-scene').build({render:true}):P.streets();
const detour=[-1351,-1329].map(z=>[[-823,z],[-823,-1370],[-819,-1370],[-819,z],[-767,z]]);
function westEdge(e){
  const edge=P.west(e);
  assert.equal(edge.length,4);
  // In the thin fixture the original -0.10m earth is not loaded. At
  // 60Hz it blocks here, on both revisions, unlike the actual city.
  for(const q of edge){
    assert.equal(q.blocked,!full);
    assert.equal(q.mat,full?7:-1);
    if(full){
      assert.ok(Math.abs(q.floor+.10)<.001);
      assert.ok(Math.abs(q.x-(q.dir>0?-767:-823))<.035);
    }else{
      assert.ok(!Number.isFinite(q.floor));
      assert.ok(Math.abs(q.x-(q.dir>0?-821.05:-821))<.004);
    }
  }
  const north=T.walk(e,detour);
  assert.ok(north.legs===4&&north.distance>463&&north.frames>13200&&north.worst<.161);
  return {blocked:edge.filter(q=>q.blocked).length,north};
}
test('each of the three original sheets can arrest a real car in the Science T',t=>{
  const original=P.restore(scene),e=loadPhysics(original),local=P.candidates(original);
  const cars=P.trials(e);
  assert.equal(cars.length,18);
  assert.deepEqual(cars.map(q=>P.firstHit(q,local)),[-1,-1,-1,2,2,2,0,0,0,2,2,2,0,0,0,0,0,0]);
  assert.equal(cars.filter(q=>q.reboard).length,3);
  const isolated=P.alone(original);
  assert.deepEqual(isolated.map(q=>q.sheet),[0,1,2]);
  assert.ok(isolated[1].distance>isolated[2].distance+21);
  const fleet=P.fleet(e);
  assert.deepEqual(fleet.map(q=>[q.id,q.count,q.nonRoad]),[['science--1',2112,267],['science-1',2120,122]]);
  assert.ok(fleet.every(q=>Math.abs(q.high-.41)<.001&&Math.abs(q.low-.27)<.001));
  const walked=T.walk(e,P.walks);
  assert.ok(walked.legs===8&&walked.distance>411&&walked.worst<.141);
  const priorWest=westEdge(e);
  t.diagnostic(JSON.stringify({full,isolated,walked,priorWest}));
});

test('reopen the actual turning envelopes, without removing the street lamps, gutters or opposing pavement',t=>{
  const e=loadPhysics(scene);
  const cars=P.trials(e);
  assert.equal(cars.length,18);
  for(const q of cars){
    const label=[q.name,q.sign,q.offset].join('/');
    assert.ok(!q.blocked&&q.reboard&&q.tick<2400&&q.distance>q.length-.65,label);
    assert.ok(q.worst<.43,label);
    assert.equal(q.nonRoad.length,0,label);
    assert.ok(q.wheels.every(w=>Math.abs(w.y-.27)<.001),label);
  }
  const distance=cars.reduce((s,q)=>s+q.distance,0),wheels=cars.reduce((s,q)=>s+q.wheels.length,0);
  assert.ok(distance>1158.8&&wheels===50072);
  const fleet=P.fleet(e);
  assert.deepEqual(fleet.map(q=>[q.id,q.count,q.nonRoad,q.blocked]),[['science--1',2112,0,0],['science-1',2120,0,0]]);
  assert.ok(fleet.every(q=>Math.abs(q.high-.27)<.001&&Math.abs(q.low-.27)<.001));
  const walked=T.walk(e,P.walks);
  assert.ok(walked.legs===8&&walked.distance>411&&walked.worst<.141);
  const west=westEdge(e);
  // Only the remote road mouths on these two pavements changed.
  // Check all seven new slab extents, and pin every other record.
  let count=0;
  const hash=require('node:crypto').createHash('sha256'),rows=[],stone=[];
  for(let i=0;i<scene.objects.length;i++){
    const {id}=scene.objects[i];
    if(!/^metro\/road-science-(?:north|west)\//.test(id))continue;
    const v=scene.packed.subarray(i*26,i*26+26);
    if(/^metro\/road-science-(?:west|north)\/sidewalk-0--?1/.test(id)){
      if(id.includes('-turn-')){
        const tag=id.split('-turn-')[1];stone.push(tag);
        assert.equal(v[17],1);
        if(tag==='bed'||tag==='rim'){
          assert.equal(v[10],2);assert.equal(v[16],0);
          assert.ok(Math.abs(v[1]+v[4]-(tag==='bed'?.27:.41))<.0001);
        }else{
          assert.equal(v[16],3);assert.equal(v[12],2);
          assert.ok([v[1],v[4],v[7]].every(y=>Math.abs(y-.41)<.0001||Math.abs(y-.27)<.0001));
        }
        continue;
      }
      assert.equal(v[10],2);assert.equal(v[17],1);
      assert.ok(Math.abs(v[1]+v[4]-.41)<.001&&Math.abs(v[3]-1.95)<.001);
      rows.push([v[0],v[2],v[5]]);continue;
    }
    hash.update(id).update(v);count++;
  }
  assert.equal(count,167);
  assert.equal(hash.digest('hex'),'7dcff265577a5510c2057b15b4a699b2506db26ffe94736a536c0c5da84b124c');
  assert.deepEqual(stone,['rim','bed','top-a','top-b','west-a','west-b','south-a','south-b']);
  assert.deepEqual(rows,[[-823,-1006,363],[-797,Math.fround(-1364.525),Math.fround(15.475)],[-797,-987,344],
    [-541,-1329,258],[-240.75,-1329,16.25],[-541,-1351,258],[-240.75,-1351,16.25]]);
  // Actual sides only. Both pieces on the east-facing arm terminate
  // at the existing kerb line, not inside a live lane or in a void.
  let probes=0;
  function pin(x,z,open){
    const y=e.floor_height(x,z,.95,1.6);
    assert.ok(Math.abs(y-(open?.27:.41))<.001,[x,z,y]);
    assert.equal(e.floor_material(x,z,.95,1.6),open?11:2,[x,z].join(','));
    probes++;
  }
  for(let j=-18;j<=18;j++){
    const d=j/10;
    for(const z of [-1351,-1329]){
      for(let i=0;i<109;i++)pin(-809.95+i*.1,z+d,true);
      for(const a of [.005,.03,.3,1.5,2.8,5.5,10])pin(-799+a,z+d,false);
    }
    for(let i=0;i<180;i++)pin(-797+d,-1348.95+i*.1,true);
    for(const a of [.005,.03,.3,1.5,2.8,5.5,10]){
      pin(-797+d,-1349-a,false);pin(-797+d,-1331+a,false);
    }
  }
  assert.equal(probes,15762);
  t.diagnostic(JSON.stringify({full,distance,wheels,walked,west,probes}));
});

test('the 50mm stone has a complete top, load-bearing base and two real kerb faces at the unchanged datum',t=>{
  const original=P.square(scene),was=loadPhysics(original),e=loadPhysics(scene);
  const left=Math.fround(-798.95);
  let corner=0,seam=0,oldEnds=0;
  // Every Float32 coordinate in and slightly beyond the 50x50mm stone,
  // plus six complete scans across the 3.9m arm and its two joins.
  function sample(i,j){
    const x=left+i*2**-14,z=-1349-j*2**-13;
    const y=e.floor_height(x,z,1,1.6),h=was.floor_height(x,z,1,1.6);
    const m=e.floor_material(x,z,1,1.6),k=was.floor_material(x,z,1,1.6);
    if(i>0){
      const road=j<0;
      if(m!==(road?11:2)||!(Math.abs(y-(road?.27:.41))<.0001))assert.fail([x,z,m,y].join(','));
      if(j===0){
        if(k===2&&Math.abs(h-.41)<.0001)oldEnds++;
        return; // the former exact tangent could lose support, unlike its interior
      }
    }else if(j>=0&&j<410&&m===2)assert.fail('filled original drain at '+[x,z]);
    if(m!==k||!(Object.is(y,h)||Math.abs(y-h)<.0001))assert.fail([x,z,m,k,y,h].join(','));
  }
  for(let i=-1;i<=831;i++)for(let j=-1;j<=414;j++){sample(i,j);corner++;}
  for(let i=1;left+i*2**-14<-795.05;i++)for(const j of [-1,0,1,409,410,411]){
    sample(i,j);seam++;
  }
  assert.equal(corner,346528);assert.equal(seam,383382);
  for(const [a,b,c,clear] of [[-798.925,.21,-1349.025,0],[-798.95,.34,-1349.025,0],
    [-798.925,.34,-1349,0],[-798.97,.34,-1349.025,1],[-798.925,.34,-1348.98,1]]){
    assert.equal(e.static_space_clear(a,b,c,.003),clear);
  }
  const feet=[-798.946,-798.936,-798.925,-798.914,-798.907,-798.90,-798.89,-798.86]
    .map(x=>[[x,-1354.3],[x,-1341.9]]);
  const oldFeet=T.walk(was,feet),newFeet=T.walk(e,feet);
  for(const q of [oldFeet,newFeet])assert.ok(q.distance>198&&q.legs===16&&q.worst<.141);
  const prior=P.lateral(was),now=P.lateral(e);
  assert.equal(now.length,16);
  for(const [i,q] of now.entries()){
    assert.ok(prior[i].blocked||!q.blocked,JSON.stringify(q));
    if(!q.blocked)assert.ok(Math.abs(q.x-q.end)<.035);
  }
  t.diagnostic(JSON.stringify({corner,seam,oldEnds,oldFeet,newFeet,
    lateralBlocked:[prior,now].map(a=>a.filter(q=>q.blocked).length)}));
  const a=P.turn(was),b=P.turn(e),hit=a.car.hit;
  assert.ok(a.car.blocked&&Math.abs(a.car.distance-26.667)<.002);
  assert.deepEqual(T.source(P.candidates(original),hit),['science-west/sidewalk-0-1-before-drive-0']);
  assert.ok(Math.hypot(hit[0]+798.95,hit[2]+1349)>.63&&hit[3]===.46);
  assert.equal(was.static_space_clear(...hit),0);assert.equal(e.static_space_clear(...hit),1);
  assert.ok(b.car.reboard&&b.car.distance>59.32&&!b.car.blocked);
  assert.deepEqual([a.frames,b.frames,a.probes.length,b.probes.length],[612,1291,33003,69714]);
  assert.ok(a.probes.every((p,i)=>p.every((v,k)=>v===b.probes[i][k])));
  assert.deepEqual(a.car.wheels.slice(0,-4),b.car.wheels.slice(0,a.car.wheels.length-4));
  for(const q of [a,b]){
    assert.ok(q.least>.192&&q.worstFront>.21);
    assert.ok(q.car.wheels.every(w=>w.m===11&&Math.abs(w.y-.27)<.001));
  }
  // Do not suppress tighter trajectories that still contact the outer arm.
  const unresolved=[],improved=[];
  let passed=0;
  for(const r of [13,14,15,16])for(const d of [2.4,2.7,4.2,4.51,5.8,6,6.1,6.2,6.3,6.4,6.5,6.6]){
    const path=[-810,-1340,0,Math.PI/2,r,18,28],u=T.drive(was,path,1,d),v=T.drive(e,path,1,d);
    assert.ok(!u.reboard||v.reboard,[r,d].join('/'));
    if(!v.reboard)unresolved.push([r,d]);
    else if(!u.reboard)improved.push([r,d]);
    else passed++;
  }
  assert.equal(passed,35);assert.deepEqual(improved,[[15,6.2]]);
  assert.deepEqual(unresolved,[[14,6.6],...[6.3,6.4,6.5,6.6].map(d=>[15,d]),
    ...[6,6.1,6.2,6.3,6.4,6.5,6.6].map(d=>[16,d])]);
  t.diagnostic(JSON.stringify({oldStop:a.car.distance,newRun:b.car.distance,
    edgeGap:b.least,knownTight:unresolved.length,improved}));
});
