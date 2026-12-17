"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const G=require("../js/city-shuttle-geometry"),S=require("../js/city-shuttle-scene"),D=require("../js/city-shuttle-daily-street");
const L=require("../js/city-shuttle-life");
const {loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs");
const C=require("../scripts/city-shuttle-clearance.cjs");
const scene=S.build(),site=scene.sites.find(s=>s.id===D.PREFIX+"/"+D.MARKET.id);
const objects=scene.objects.slice(site.start,site.start+site.count),lookup=new Map(objects.map((q,i)=>[q.id,{...q,i:site.start+i}]));
const e=loadPhysics(scene);
const floor=(f,x,z,y=.81)=>f.floor_height(x,z,y,1.5);
const mat=(f,x,z,y=.81)=>f.floor_material(x,z,y,1.5);
const body=(f,x,y,z,r=.258)=>[.31,.72,1.13,1.51].every(h=>f.static_space_clear(x,y+h,z,r));
const line=(x,y)=>e.static_camera_distance(x.x,x.y,x.z,y.x,y.y,y.z)>.98;
function substrate(discard){
  const packed=scene.packed.slice();
  for(const [i,o] of scene.objects.entries())if(discard(o))packed[i*26+17]=0;
  return loadPhysics({packed});
}

test("four installed old storefronts carry raised, framed glass and arm-supported perpendicular signs",t=>{
  assert.equal(objects.length,677);
  assert.ok(scene.objects.length<460000);
  assert.equal(site.streetObjects.length,54);
  const instanceIds=new Set(site.streetObjects.flatMap(p=>p.instanceRefs)),base=substrate(o=>instanceIds.has(o.id));
  let band=0,meshes=0;
  assert.equal(instanceIds.size,site.streetObjects.reduce((k,p)=>k+p.instanceRefs.length,0));
  for(const r of site.streetObjects){
    for(const id of r.instanceRefs){
      const o=lookup.get(id);
      assert.ok(o&&o.owner===site.id,id);
      const v=scene.packed.subarray(o.i*26,(o.i+1)*26),at=i=>(v[16]===3?(v[i]+v[i+3]+v[i+6])/3:v[i]);
      const x=at(0),y=at(1),z=at(2),fy=floor(base,x,z,r.groundY+.12),fm=mat(base,x,z,r.groundY+.12);
      assert.ok([2,7,23,24].includes(fm)&&Math.abs(fy-r.groundY)<.091,id+" has no native footing "+[x,fy,z,fm]);
      meshes++;
      if(y>=fy&&y<=fy+4)band++;
    }
  }
  const boards=site.streetObjects.filter(q=>q.kind==="sign");
  assert.equal(boards.length,4);
  for(const s of D.SHOPS){
    const sign=boards.find(q=>q.id===site.id+"/"+s.id+"-blade"),[x,z]=sign.wall;
    assert.equal(sign.normal.join(","),"0,-1");
    assert.ok(e.static_space_clear(x,sign.y,z+.14,.09)===0,s.id+" original wall");
    for(const side of [-1,1]){
      const h=sign.y+side*.57;
      assert.ok(e.static_space_clear(x,h,z-.22,.04)===0,s.id+" arm");
    }
    const main=lookup.get(sign.id+"-body"),bounds=C.envelope(main.values);
    assert.ok(Math.abs(z-bounds[1]-sign.projection)<.001);
    const prefix=site.id+"/"+s.id+"-window-";
    const glass=lookup.get(prefix+"shop-glass"),pier=lookup.get(prefix+"reveal--1");
    assert.ok(glass.values[17]===0&&glass.values[10]===16);
    assert.ok(glass.values[2]>C.envelope(pier.values)[1]+.385);
    const roof=lookup.get(prefix+"stripe-0"),outward=s.z-C.envelope(roof.values)[1];
    assert.ok(outward>2.3,s.id+" one metre solid bay + 1.60m striped eave");
    assert.ok(s.z-C.envelope(roof.values)[3]<.84);
  }
  t.diagnostic(JSON.stringify({rows:objects.length,registered:site.streetObjects.length,meshes,band,signs:boards.length}));
});

test("market furniture stays to its real narrow strips, physically 15–25m per cluster on both sides",t=>{
  const base=substrate(o=>o.owner===site.id);
  let foot=0,wheels=0,low=Infinity,high=0;
  for(let j=0;j<=1185;j++){
    const d=465+j*(641-465)/1185;
    for(const side of [-1,1])for(const off of [6.60,6.81,7.02,7.25,7.46]){
      const p=D.along(D.MARKET,d,side*off),h=floor(e,p.x,p.z),old=floor(base,p.x,p.z);
      assert.ok(Math.abs(h-old)<.014&&body(e,p.x,h,p.z),[d,side,off,h,old]);
      foot++;
    }
    for(const off of [-4.45,-2.47,0,2.47,4.45]){
      const p=D.along(D.MARKET,d,off),h=floor(e,p.x,p.z);
      assert.ok(Math.abs(h-floor(base,p.x,p.z))<.002&&body(e,p.x,h,p.z,.29),[d,off]);
      wheels++;
    }
  }
  for(const side of [-1,1]){
    const ds=D.MARKET.stations.map(({d})=>{
      const q=site.streetObjects.filter(v=>v.station===d&&v.side===side);
      assert.equal(q.length,2);
      assert.notEqual(q[0].fixture,q[1].fixture);
      return (q[0].distance+q[1].distance)/2;
    });
    for(let i=1;i<ds.length;i++){
      let km=0,p=D.along(D.MARKET,ds[i-1],side*7.06);
      for(let j=1;j<=400;j++){
        const q=D.along(D.MARKET,ds[i-1]+(ds[i]-ds[i-1])*j/400,side*7.06);
        km+=Math.hypot(q.x-p.x,q.z-p.z);p=q;
      }
      assert.ok(km>=15&&km<=25,[side,ds[i-1],ds[i],km]);
      low=Math.min(low,km);high=Math.max(high,km);
    }
  }
  t.diagnostic(JSON.stringify({foot,wheels,low,high}));
});

test("original WASM walking reaches all four shopfronts and returns to the curved sidewalk",t=>{
  let metres=0,steps=0;
  const state=()=>new Float32Array(e.memory.buffer,e.state_ptr(),8);
  function march([x,,z]){
    for(let i=0;i<1020;i++){
      const [a,,b,yaw]=state(),distance=Math.hypot(x-a,z-b);
      if(distance<.065)return;
      const angle=Math.atan2(x-a,b-z)-yaw;
      e.player_tick(1/60,1,Math.atan2(Math.sin(angle),Math.cos(angle))*60/1.7,0);
      const q=state(),step=Math.hypot(q[0]-a,q[2]-b);
      assert.ok(step<.14);
      metres+=step;steps++;
    }
    assert.fail("stuck near "+[...state().slice(0,3)]+" on the way to "+[x,z]);
  }
  for(const s of D.SHOPS){
    const p=D.along(D.MARKET,s.d,-7.07);
    assert.equal(e.reset_player(p.x,p.y,p.z,0,0),1);
    const way=D.marketApproach(s);
    for(const q of way)march(q);
    assert.ok(Math.abs(state()[1]-.36)<.015);
    for(const q of way.slice().reverse())march(q);
    march([p.x,p.y,p.z]);
    assert.ok(Math.abs(state()[1]-.43)<.009);
  }
  assert.ok(metres>64);
  t.diagnostic(JSON.stringify({steps,metres}));
});

test("the actual scale stand is on the correct floor, within a clear reach of the brass needle",()=>{
  const Scale=require("../js/city-shuttle-market-scale");
  assert.ok(Math.abs(floor(e,D.marketFeet.x,D.marketFeet.z)-D.marketFeet.y)<.015);
  assert.ok(Scale.supported(D.marketFeet,line));
  assert.equal(Scale.supported({...D.marketFeet,z:D.marketFeet.z-8},line),false);
  assert.equal(Scale.supported({...D.marketFeet,y:1.4},line),false);
});

test("the new market really connects to the registered South Warehouse market entrance and back",t=>{
  const legacy=S.PLAYER_SPAWNS.find(s=>s.id==="nancang-market-entry"),foot=(plan,d,side)=>D.along(plan,d,side*7.07);
  assert.ok(legacy);
  const coords=({x,z})=>[x,z],route=[];
  const tail=(plan,from,to,side)=>{
    const n=Math.ceil(Math.abs(to-from)/1.7);
    for(let k=0;k<=n;k++)route.push(coords(foot(plan,from+(to-from)*k/n,side)));
  };
  tail(D.MARKET,517,641.9,-1);
  // Cross the same original motor lane and lowered corners as ordinary
  // people; there is no invisible guide road through the apartment lots.
  route.push([-1068.05,1450.9],[-1067.12,1450.88],[-1061.85,1450.87],[-1057.52,1450.88],[-1052.95,1450.9]);
  let a=460,b=548;
  for(let i=0;i<36;i++){
    const mid=(a+b)/2;
    if(foot(D.BEND,mid,1).z<1669)a=mid;else b=mid;
  }
  assert.ok(Math.abs(foot(D.BEND,a,1).z-1669)<.01);
  tail(D.BEND,285,a,1);
  route.push([-1052.5,1669],[-1046.25,1669],[legacy.x,legacy.z]);
  assert.equal(e.reset_player(D.MARKET_SPAWN.x,D.MARKET_SPAWN.y,D.MARKET_SPAWN.z,0,0),1);
  const state=()=>new Float32Array(e.memory.buffer,e.state_ptr(),8);
  const metrics={steps:0,distance:0,worstRise:0};
  const travel=points=>{
    for(const [x,z] of points){
      const allow=Math.ceil(Math.hypot(x-state()[0],z-state()[2])*42+350);
      for(let t=0;t<allow;t++){
        const [p,y,q,yaw]=state(),distance=Math.hypot(x-p,z-q);
        if(distance<.077)break;
        const turn=Math.atan2(x-p,q-z)-yaw;
        e.player_tick(1/60,1,Math.atan2(Math.sin(turn),Math.cos(turn))*60/1.7,0);
        metrics.steps++;metrics.distance+=Math.hypot(state()[0]-p,state()[2]-q);
        metrics.worstRise=Math.max(metrics.worstRise,Math.abs(state()[1]-y));
      }
      assert.ok(Math.hypot(state()[0]-x,state()[2]-z)<.08,"native path blocked at "+[...state().slice(0,3)]+", next "+[x,z]);
    }
  };
  travel(route);
  assert.ok(Math.hypot(state()[0]-legacy.x,state()[2]-legacy.z)<.08);
  const out=metrics.distance;
  travel(route.slice(0,-1).reverse());
  travel([coords(D.MARKET_SPAWN)]);
  assert.ok(out>430&&metrics.distance>860&&metrics.worstRise<.18);
  t.diagnostic(JSON.stringify({legacy:legacy.id,out,...metrics}));
});

test("stock keepers stay on real pads while the market-route residents visit and return",t=>{
  const w=new L.World(),watch=D.along(D.MARKET,546,-7.07),arrive=new Set(),returning=new Set(),foot=[];
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,1.54),clear:(...a)=>e.static_space_clear(...a)===1};
  const by=w.people.filter(p=>D.MARKET_PEOPLE.some(q=>q.id===p.id));
  assert.equal(by.length,4);
  for(const point of by){
    const p=point.pose;
    assert.ok(Math.abs(floor(e,p.x,p.z)-p.y)<.018&&body(e,p.x,p.y,p.z),point.id+" has no physical placement");
  }
  const people=w.people.filter(p=>p.path?.id===D.MARKET_WALKS[0].id);
  assert.equal(people.length,3);
  for(let i=0;i<=2040;i++){
    w.update(i*.1,hooks,[watch.x,watch.y+1.63,watch.z],{clock:{minutes:710},weather:{rain:0}});
    for(const p of people){
      const trip=p.activityTrip;
      if(!trip)continue;
      if(trip.phase==="dwell"){
        arrive.add(trip.anchor.id);
        assert.ok(w.activityAnchors.match(p));
      }
      if(trip.phase==="return"&&trip.seconds>=trip.slot.seconds-.1)returning.add(trip.anchor.id);
    }
  }
  assert.ok(returning.size>=3,[...returning].join(","));
  assert.ok(people.every(p=>p.travel>70));
  t.diagnostic(JSON.stringify({arrive:[...arrive],returning:[...returning]}));
});
