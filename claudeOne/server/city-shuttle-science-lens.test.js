'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../js/city-shuttle-geometry'),Streets=require('../js/city-shuttle-streets');
const Life=require('../js/city-shuttle-life'),Actors=require('../js/city-shuttle-actors');
const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');

test('the Science Street east light clears the actual returning bus roof and still lights the lane',t=>{
  const b=new G.Builder('metro'); Streets.author(b);
  const scene=b.finish(),e=loadPhysics(scene),w=new Life.World();
  const bus=w.vehicles.find(v=>v.route.id==='science-local--1'&&v.spec.type==='bus');
  const r=bus.route,oldX=-797.9,oldZ=-1048;
  // The two new bends are upstream of this turn. Measure from the
  // unchanged stop-line tangent. Reproduce all old chord-normal probes
  // as a control, then sweep the actual mitered bus on the same turn.
  const turn=r._path.segments.find(s=>s.a[0]===-800&&s.a[2]===-1050);
  const shift=turn.start-1488.618525625393;
  const old={_path:Streets.segments({points:r.points})};
  const p=Streets.sample(old,1491.26+shift,r.lane);
  const model=new G.Builder('test');
  Actors.drawVehicle(model,bus.id,{...p,y:e.floor_height(p.x,p.z,p.y+.8,1.5)},bus.spec,4,15);
  const [x,y,z,halfW,,halfL,yaw]=model.objects.find(o=>o.id.endsWith('roof')).values;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  assert.ok(Math.abs(x+801.9542)<.001&&Math.abs(z+1046.8548)<.001&&Math.abs(y-3.49)<.001);
  assert.ok(Math.abs((oldX-x)*c-(oldZ-z)*s)<halfW&&Math.abs((oldX-x)*s+(oldZ-z)*c)<halfL);
  function sweep(route){
    let through=0;
    for(let d=1478;d<1505;d+=.015){
      const q=Streets.sample(route,d+shift,r.lane),dx=oldX-q.x,dz=oldZ-q.z,c=Math.cos(q.yaw),s=Math.sin(q.yaw);
      if(Math.abs(dx*c-dz*s)>=halfW||Math.abs(dx*s+dz*c)>=halfL)continue;
      const floor=e.floor_height(q.x,q.z,q.y+.8,1.5);
      assert.equal(e.static_space_clear(oldX,floor+3.08,oldZ,.035),1);
      through++;
    }
    return through;
  }
  assert.equal(sweep(old),751,'the original bus must still pass through the former pole');
  const through=sweep(r);
  assert.equal(through,754,'the current return service also crosses the old pole');
  const lamp=k=>scene.objects.find(o=>o.id==='metro/road-science-west/lamp-'+k+'-332').values;
  const [px,py,pz,radius,h]=lamp('post'),head=lamp('head'),arm=lamp('arm');
  assert.equal(px,oldX);
  assert.equal(pz,-1030);
  assert.equal(e.floor_material(px,pz,.9,1.3),2);
  assert.ok(Math.abs(e.floor_height(px,pz,.9,1.3)-(py-h))<.001);
  assert.equal(e.static_space_clear(px,2,pz,.035),0);
  assert.ok(Math.abs(head[0]+799.2)<.001&&head[2]===pz&&head[10]===6&&head[12]===43);
  assert.ok(Math.abs(arm[0]-(px+head[0])*.5)<.001&&head[1]===arm[1]&&arm[2]===pz&&Math.abs(py+h-head[1])<.001);
  const routes=new Set(w.vehicles.filter(v=>v.spec.type==='bus').map(v=>v.route));
  let probes=0,minGap=Infinity;
  for(const route of routes)for(let d=.01;d<route._path.length;d+=.13){
    const q=Streets.sample(route,d,route.lane),dx=px-q.x,dz=pz-q.z;
    probes++;
    if(Math.abs(dx)>12||Math.abs(dz)>12)continue;
    const c=Math.cos(q.yaw),s=Math.sin(q.yaw);
    const gap=Math.hypot(Math.max(0,Math.abs(dx*c-dz*s)-halfW-.25),
      Math.max(0,Math.abs(dx*s+dz*c)-halfL-.20))-radius;
    minGap=Math.min(gap,minGap);
    assert.ok(gap>.13,route.id+' new obstruction at '+d);
  }
  assert.ok(routes.size>=28&&probes>770000&&Number.isFinite(minGap));
  t.diagnostic(JSON.stringify({through,routes:routes.size,probes,minGap}));
});
