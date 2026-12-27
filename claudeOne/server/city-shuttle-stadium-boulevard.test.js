'use strict';
const test=require("node:test"),fs=require("node:fs"),path=require('node:path'),assert=require("node:assert/strict"),G=require("../js/city-shuttle-geometry"),N=require("../js/city-shuttle-neighborhoods"),S=require("../js/city-shuttle-streets"),F=require("../js/city-shuttle-fabric");
const {upload}=require("../scripts/city-shuttle-audit-physics.cjs"),A=require("../js/city-shuttle-city-audit");
const {driveBothWays,pedestrian,hooks}=require("../scripts/city-shuttle-corridor-probes.cjs");
const Life=require("../js/city-shuttle-life"),Atlas=require("../js/city-shuttle-atlas");
const b=new G.Builder("metro"),site=b.site,id='civic-north-west',r=S.ROADS.find(r=>r.id===id);
const roads=new Set([id,'rail-terminal-west','rail-access-west','old-west-extension','financial-west','north-link','north-ramp-west','civic-north-bridge']);
b.site('land','北岸',0,0,'',()=>{
 b.part('north-west-land',-1180,-1.1,-950,2940,2,3250,'green',{material:7});
 b.part("west-park-earth",-2250,.02,-1000,720,.14,2210,"green",{material:7});
});
b.site=function(id,n,x,z,...args){
 if(roads.has(id.slice(5))||id==="media-editing-lane"||id.startsWith("block-")&&x<=320&&x>-2700&&z> -2300&&z< -1510)return site.call(this,id,n,x,z,...args);
 return {};
};
b.paintRuns=[];N.author(b);S.author(b);F.author(b);
const url=fs.readFileSync(require.resolve('../js/city-shuttle-engine-url'),'utf8').match(/"([^"]+\.wasm)"/)[1];
const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(__dirname,'..',url)))).exports;
const scene=b.finish();
upload(e,scene);

test("west civic boulevard carries both directions under the ramp and retains both rail spurs",t=>{
  const audit=A.roadAudit([r],[]).motor;
  assert.equal(audit.nonOrthogonalRoutes,1);
  assert.ok(audit.meters>2700&&audit.meters<2800);
  assert.equal(S.ROADS.filter(o=>o.station?.host===id).length,2);
  const registry=new Atlas.WorldMetadataRegistry();
  registry.setRoads("city",S.ROADS.filter(o=>roads.has(o.id)));
  const graph=registry.graph("drive");
  for(const station of S.ROADS.filter(o=>o.station?.host===id)){
    const [x,,z]=station.points.at(-1),end=S.sample(station,4,0);
    for(const dir of [-1,1]){
      const route=graph.route({x:x+dir*23,y:.08,z},end);
      assert.ok(route&&Math.abs(route.lengthTotal-S.segments(station).length-19)<5,station.id);
      assert.ok(Math.abs(e.floor_height(x+dir*5,z+17,.95,1.4)-.41)<.01);
    }
  }
  for(const anchor of [-2230,-1810,-1750,-1660,-215]){
    for(let x=anchor-18;x<=anchor+18;x+=.4)for(const dz of [-13,-7.5,0,7.5,13]){
      const z=-2010+dz;
      assert.equal(e.floor_material(x,z,1,1.6),11,[x,z].join());
      for(const h of [.8,1.65,3.64])assert.equal(e.static_space_clear(x,h,z,.25),1,[x,h,z].join());
    }
  }
  const drive=driveBothWays([r],26000,e);
  assert.ok(drive.distance>2*audit.meters-24&&drive.worst<.52);
  t.diagnostic(JSON.stringify({audit,drive}));
});

test("the two pavements reach the bridge, training and photo stops share the north gate",t=>{
  const {segments,length}=S.segments(r),player=pedestrian(e),oldCorner=pedestrian(e);
  // The retained bank walk has a .43 m surface. Both its kerbs are
  // .16 m above the road. Measure that flat crossing separately.
  const corner=[-1784,-1714];
  for(const side of [-1,1]){
    const pts=segments.map(s=>s.start).concat(length-.05).map(d=>S.sample(r,d,side*17.7));
    const at=pts.findIndex(p=>p.x>corner[0]);
    pts.splice(at,0,...corner.map(x=>({x,z:-2010-side*17.7})));
    for(const dir of [1,-1]){
      const a=pts[0],y=e.floor_height(a.x,a.z,1,2);
      assert.equal(e.reset_player(a.x,y,a.z,dir*Math.PI/2,0),1);
      for(const [i,p] of pts.entries()){
        if(!i)continue;
        const retained=corner.includes(pts[i-1].x)&&corner.includes(p.x);
        (retained?oldCorner:player).walk(p.x,p.z);
      }
      pts.reverse();
    }
  }
  const gate=S.STADIUM_GATE;
  assert.equal(e.reset_player(gate.x,.41,gate.z+17.7,Math.PI,0),1);
  player.walk(gate.x,-1882);player.walk(gate.x,gate.z+17.7);
  const path=player.report(),bank=oldCorner.report();
  assert.ok(bank.distance>279&&bank.distance<281&&Math.abs(bank.worstStep-.16)<.001);
  assert.ok(path.distance+bank.distance>4*length+80&&path.worstStep<.15,JSON.stringify({length,path,bank}));
  const w=new Life.World(),h=hooks(e),seen=new Set(),returned=new Set();
  h.roofed=(x,y,z)=>e.static_camera_distance(x,y,z,x,y+24,z)<.985;
  w.people=w.people.filter(p=>/^stadium-(warmup|photo)-/.test(p.id));
  assert.equal(w.people.length,2);
  w.preparePeople(h);
  // The photo stop is the slower walk. Continue through the return
  // bend instead of ending while the photographer is under the eaves.
  for(let i=1;i<=2650&&returned.size<2;i++){
    w.time=i/10;w.walk(.1,h,null,null,{rain:0},{minutes:720});
    for(const p of w.people){
      if(p.activity){
        assert.ok(Math.abs(p.pose.z+1905)<.02&&Math.abs(p.pose.y-.36)<.04);
        seen.add(p.activity);
      }
      if(seen.has(p.path.visit.mode)&&p.pose.z< -1924&&p.direction<0)returned.add(p.id);
    }
  }
  assert.deepEqual(seen,new Set(["stretch","photograph"]));assert.equal(returned.size,2);
  t.diagnostic(JSON.stringify({path,bank,departed:[...returned]}));
});
