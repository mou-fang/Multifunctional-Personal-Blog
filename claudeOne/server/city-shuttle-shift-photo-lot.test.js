"use strict";
const assert=require("node:assert/strict"),test=require("node:test");
const P=require("../js/city-shuttle-shift-photo"),L=require("../js/city-shuttle-shift-photo-lot"),G=require("../js/city-shuttle-geometry");
const C=require("../scripts/city-shuttle-clearance.cjs");
const {pedestrian}=require("../scripts/city-shuttle-corridor-probes.cjs"),{loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs");
const b=new G.Builder(P.PREFIX),Y=P.Y,owner=P.PREFIX+"/"+P.ID;
// Match the unmodified deck height/dimensions; the neighboring fixed
// cranes and original outdoor approach are independently tested in City.
b.site("old-deck","old deck",0,0,"",()=>b.part("pavement",2771,.18,-1490,161,.36,1320,"asphalt",{material:2}));
const manifest=L.author(b),s=b.finish(),engine=loadPhysics(s);
const all=s.objects.map((r,i)=>({...r,v:s.packed.subarray(i*26,(i+1)*26)}));
const rows=all.filter(r=>r.owner===owner).map(r=>({...r,box:C.envelope(r.v)}));
const map=new Map(rows.map(q=>[q.id,q]));
const paint=q=>/\/(?:footprint-|guide-cyan-|east-footprint-)/.test(q.id);
test("only low supported art enters the quay, with a truly separate camera spine and east gate",t=>{
  assert.equal(rows.length,201);assert.equal(manifest.length,8);
  const slots=new Set();let h=0;
  for(const q of rows){
    assert.ok(C.inside(P.BOUNDS,q.box)&&q.box[5]<=P.RIM.high,q.id);
    if(C.overlap(P.SPINE,q.box))assert.ok(paint(q)&&q.v[17]===0&&q.box[5]<Y+.015,q.id);
    assert.ok(!C.overlap(L.EXIT,q.box),q.id);
    if(paint(q))assert.ok(q.v[17]===0&&q.box[4]>=Y&&q.box[5]<=Y+.014,q.id);
    h=Math.max(h,q.box[5]);
  }
  for(const r of manifest){
    assert.equal(r.groundY,Y);assert.equal(r.render,"native-webgl2-instanced");
    assert.ok(r.instanceRefs.some(id=>map.get(id)?.v[17]===1&&map.get(id).box[4]<Y+.002),r.id);
    for(const id of r.instanceRefs){
      const q=map.get(id);assert.ok(q&&!slots.has(id)&&!paint(q),id);
      const y=engine.floor_height(q.v[0],q.v[2],Y+.05,1.2);
      assert.ok(Math.abs(y-Y)<.00002&&q.box[4]>=Y-.001&&q.box[5]<=Y+4,id);
      assert.equal(engine.floor_material(q.v[0],q.v[2],Y+.05,1.2),2,id);
      slots.add(id);
    }
  }
  assert.equal(slots.size,93);
  const pieces=rows.filter(q=>!paint(q)),base=new Set(pieces.map((r,i)=>i).filter(i=>pieces[i].box[4]<=Y+.0015));
  let left=pieces.map((r,i)=>i).filter(i=>!base.has(i));
  function gap(i,j){
    const a=pieces[i].box,b=pieces[j].box;
    return Math.hypot(...[[0,2],[1,3],[4,5]].map(([k,m])=>Math.max(0,a[k]-b[m],b[k]-a[m])));
  }
  for(const i of base)left=left.filter(j=>{if(gap(i,j)>.0055)return true;base.add(j);return false;});
  assert.deepEqual(left.map(i=>pieces[i].id),[]);
  const fascia=map.get(owner+"/fascia").box[0],awning=Math.min(...rows.filter(q=>/\/(?:stripe-|awning-heart)/.test(q.id)).map(q=>q.box[0]));
  const projection=fascia-awning;
  assert.ok(projection>=1.5&&projection<=2,projection);
  t.diagnostic(JSON.stringify({rows:rows.length,registered:8,slots:slots.size,highest:h,projection}));
});
test("real standing and walking from the preserved east corridor to both photo positions",t=>{
  const points=[P.PLATE,P.BOOTH,...P.CREW];
  for(const q of points)assert.equal(engine.reset_player(q.x,Y,q.z,0,0),1);
  function paintedWalkable(rect){
    let count=0;
    const [x0,z0,x1,z1]=rect,nx=Math.ceil((x1-x0)*2),nz=Math.ceil((z1-z0)*2);
    for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
      const x=x0+(x1-x0)*i/nx,z=z0+(z1-z0)*j/nz;
      assert.ok(Math.abs(engine.floor_height(x,z,Y+.7,1.1)-Y)<.00002,[x,z]);
      for(const h of [.31,.74,1.15,1.55])assert.equal(engine.static_space_clear(x,Y+h,z,.28),1,[x,z,h]);
      count++;
    }
    return count;
  }
  const spine=paintedWalkable([2750.31,-1686.69,2757.69,-1628.31]);
  const gate=paintedWalkable([2788.96,-1654.19,2790.69,-1647.81]);
  const walks=[];
  for(const side of [-.21,0,.21]){
    const route=L.ACCESS.map(([x,z])=>[x,z+side]);
    assert.equal(engine.reset_player(route[0][0],Y,route[0][1],-Math.PI/2,0),1);
    const w=pedestrian(engine);
    for(const [x,z] of route.concat(route.slice(0,-1).reverse()))w.walk(x,z);
    const q=w.report();assert.ok(q.distance>102&&q.worstStep<.003);walks.push(q);
  }
  let cameraRays=0;
  for(const x of [-5,5])for(const z of [-6,6])for(const y of [8.5,15.5,38.5,45.5]){
    assert.ok(engine.static_camera_distance(P.PLATE.x,P.PLATE.y+1.70,P.PLATE.z,P.HOIST[0]+x,y,P.HOIST[1]+z)>.99);
    cameraRays++;
  }
  t.diagnostic(JSON.stringify({spine,gate,walks,cameraRays}));
});
