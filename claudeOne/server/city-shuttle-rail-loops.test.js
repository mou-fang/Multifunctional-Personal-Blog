const test=require("node:test");
const assert=require("node:assert/strict");
const Geometry=require("../js/city-shuttle-geometry");
const L=require("../js/city-shuttle-rail-loops");
const near=(a,b,epsilon=.00001)=>assert.ok(Math.abs(a-b)<epsilon,a+" vs "+b);

test("two closed nonplanar Catmull-Rom loops have continuous tangents and level islands",()=>{
  assert.deepEqual(L.LINES.map(x=>x.stations.map(s=>s.id)),[
    ["cbd","kowloon","orange","port","eastern-terminal","east","central","west","western-terminal","icey-jct"],
    ["icey","crystal","jungle","lab","ghost404","magma","wild"]]);
  for(const line of L.LINES){
    assert.ok(line.curve instanceof L.CatmullRomCurve3&&line.curve.closed);
    const p=L.sample(line,-.001),q=L.sample(line,.001);
    near(Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z),.002,.0001);
    near(p.dx,q.dx,.0001);near(p.dz,q.dz,.0001);near(p.pitch,q.pitch,.0001);
    for(const s of line.stations){
      for(let u=-60;u<=60;u+=2){
        const at=L.sample(line,s.at+u);
        near(at.x,s.x+u*s.dx);near(at.z,s.z+u*s.dz);near(at.y,s.y);near(at.pitch,0);
        near(at.dx,s.dx);near(at.dz,s.dz);
        const a=L.track(line,s.at+u,1),b=L.track(line,s.at+u,-1);
        near(Math.hypot(a.x-b.x,a.z-b.z),2*L.OFFSET);
        near(Math.cos(a.yaw-b.yaw),-1);
      }
    }
    for(let m=0;m<line.length;m+=2){
      const a=L.sample(line,m),b=L.sample(line,m+2);
      near(Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z),2,.024);
      assert.ok(a.dx*b.dx+a.dz*b.dz>Math.cos(.05),"no cusp at "+m);
      assert.ok(Math.abs(a.pitch-b.pitch)<.08,"no pitch snap at "+m);
    }
    assert.throws(()=>L.sample(line,Infinity),TypeError);
  }
  const [sun,deep]=L.LINES;
  assert.equal(deep.stations.filter(s=>s.y===-94).length,5);
  assert.equal(sun.stations.at(-1).x,deep.stations[0].x);
  assert.equal(sun.stations.at(-1).z,deep.stations[0].z);
  assert.equal(sun.stations.at(-1).y-deep.stations[0].y,9);
});

test("two guideways fit the city record budget and do not add collision fences",()=>{
  const b=new Geometry.Builder("loop");
  L.infrastructure(b);
  assert.equal(b.sites.length,2);
  assert.ok(b.objects.length>6000&&b.objects.length<12000);
  assert.equal(b.objects.filter(r=>r.values[17]).length,0);
  for(const obj of b.objects){
    const v=obj.values;
    if(obj.id.includes("deck-"))assert.ok(!(Math.abs(v[0])<2439&&Math.abs(v[2]+2220)<6),"duplicate north deck");
  }
});
