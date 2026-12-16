const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const Streets=require("../js/city-shuttle-streets.js");
const City=require("../js/city-shuttle-city.js");
const Scene=require("../js/city-shuttle-scene.js");
const Life=require("../js/city-shuttle-life.js");
const Atlas=require("../js/city-shuttle-atlas.js");
const Sites=require("../js/city-shuttle-woodland-sites.js");
const asset=fs.readFileSync(path.join(__dirname,"../js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
const wasm=fs.readFileSync(path.join(__dirname,"..",asset));
const east=Streets.ROADS.find(r=>r.id==="woodland-east-link");
const loop=Streets.ROADS.find(r=>r.id==="woodland-return");
const west=Streets.ROADS.find(r=>r.id==="woodland-west-link");
const trunk=Streets.ROADS.find(r=>r.id==="west-connector");
const links=[east,loop,west];
const end=r=>r.points.at(-1);
const asPlace=p=>({x:p[0],y:p[1],z:p[2]});
function totalSegmentDistance(line,pt){
  return Math.min(...line.points.slice(1).map((p,i)=>{
    const q=line.points[i],dx=p[0]-q[0],dz=p[2]-q[2];
    const t=Math.max(0,Math.min(1,((pt.x-q[0])*dx+(pt.z-q[2])*dz)/(dx*dx+dz*dz)));
    return Math.hypot(pt.x-q[0]-t*dx,pt.z-q[2]-t*dz);
  }));
}
test("three homed branches replace the old rectangles; Atlas plots the actual continuously linked carriageways",()=>{
  assert.equal(City.ROADS,Streets.ROADS);
  assert.equal(end(east),loop.points[0]);assert.equal(end(loop),west.points[0]);
  assert.equal(east.points[0][2],-630);assert.equal(end(west)[2],-630);
  assert.equal(Sites.CROSS.z,-630);
  assert.deepEqual(trunk.pedestrianCuts.find(c=>c[0]===Sites.CROSS.x),[Sites.CROSS.x,Sites.CROSS.z,Sites.CROSS.span]);
  assert.deepEqual(Streets.WOODLAND_ROUTE,[end(west),...east.points,...loop.points.slice(1),...west.points.slice(1,-1)]);
  assert.equal(Life.CIRCUITS.find(r=>r.id==="woodland-bus").points,Streets.WOODLAND_ROUTE);
  assert.deepEqual(links.map(r=>Math.round(Streets.segments(r).length)),[108,373,92]);
  assert.ok(east.points.some(p=>p[0]>-2095&&p[2]>-592));
  assert.ok(loop.points.some(p=>p[2]>-529)&&loop.points.some(p=>p[2]<-545));
  assert.ok(west.points.some(p=>p[0]<-2425&&p[2]>-601));
  const registry=new Atlas.WorldMetadataRegistry();
  registry.setRoads("city",City.ROADS);
  for(const [start,finish] of [[loop.points[0],end(loop)],[end(loop),loop.points[0]]]){
    const route=registry.graph("drive").route(asPlace(start),asPlace(finish));
    assert.ok(route,"a real two-way road graph links both park approaches");
    assert.ok(route.length>372&&route.length<375,JSON.stringify(route));
    assert.ok(route.points.length>12,"a diagonal does not hide the actual bends");
    for(const p of route.points)assert.ok(totalSegmentDistance(loop,p)<.04,"the road planner follows authored road coordinates");
  }
  for(const street of [east,west]){
    const from=street===east?street.points[0]:end(street);
    const to=street===east?end(street):street.points[0];
    const route=registry.graph("drive").route(asPlace(from),asPlace(to));
    assert.ok(route&&Math.abs(route.length-Streets.segments(street).length)<.25,
      "the branch rejoins the established trunk and is not a detached curve");
  }
});

test("the two bus directions clear the new geometry, including wheel width, body and the original stops",async()=>{
  const {instance:{exports:e}}=await WebAssembly.instantiate(wasm);
  const scene=Scene.build(),ptr=e.scene_buffer(scene.objects.length);
  new Float32Array(e.memory.buffer,ptr,scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length),scene.objects.length);
  for(const road of links){
    const actual=scene.objects.filter(o=>o.owner==="metro/road-"+road.id&&o.id.includes("/surface-"));
    assert.equal(actual.length,road.points.length-1);
    assert.ok(actual.every(o=>o.values[10]===11&&o.values[17]===1),"asphalt is physically present, not a map-only line");
  }
  const world=new Life.World();
  const routes=world.routes.filter(r=>r.id.startsWith("woodland-bus-"));
  assert.equal(routes.length,2);
  assert.ok(routes.flatMap(r=>r.busStops).some(s=>s.id==="park-loop"&&s.x===Sites.X+28.4&&s.z===Sites.Z));
  for(const r of routes){
    assert.ok(r._path.length>867&&r._path.length<869,r.id+" loops through all three links");
    let checked=0,maxError=0;
    for(let d=.125;d<r._path.length-.01;d+=.5){
      const p=Streets.sample(r,d,r.lane),sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
      assert.equal(e.static_space_clear(p.x,p.y+1.5,p.z,.9),1,r.id+" centre intersects at "+d);
      for(const side of [-1.15,1.15])for(const along of [-4.3,4.3]){
        const x=p.x+side*cos+along*sin*Math.cos(p.pitch),z=p.z-side*sin+along*cos*Math.cos(p.pitch);
        const y=p.y+.19-along*Math.sin(p.pitch);
        const floor=e.floor_height(x,z,y+.6,2),material=e.floor_material(x,z,y+.6,2);
        assert.ok(Number.isFinite(floor)&&[2,5,11].includes(material),r.id+" unsupported wheel at "+d);
        maxError=Math.max(maxError,Math.abs(floor-y));
        assert.equal(e.static_space_clear(x,y+1.4,z,.1),1,r.id+" body corner intersects at "+d);
        checked++;
      }
    }
    assert.ok(maxError<.16,r.id+" departs the supported grade");
    assert.equal(checked,6944);
  }
  // The former centre is physically retired, not left beneath the new street
  // as merged crisscross asphalt. The point is outside every new carriageway.
  assert.notEqual(e.floor_material(-2410,-580,2,4),11,"the old west line cannot be left as a false shortcut");
  assert.notEqual(e.floor_material(-2105,-559,2,4),11,"the old east line cannot be left as a false shortcut");
});
