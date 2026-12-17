'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Scene=require('../js/city-shuttle-scene'),Streets=require('../js/city-shuttle-streets');
const Life=require('../js/city-shuttle-life');
const {loadPhysics,axle,probe}=require('../scripts/city-shuttle-civic-seams.cjs');
const {bridgeGrade}=require('../scripts/city-shuttle-bridge-grades.cjs');
const {relief}=require('../scripts/city-shuttle-bridge-faces.cjs');
const bridges=['cultural-bridge','oldtown-bridge','canal-city-cross'].map(id=>Streets.ROADS.find(r=>r.id===id));
const scene=Scene.build({render:true}),e=loadPhysics(scene);

test('the new top is a welded, convex ribbon above every neighbouring tilted slab and girder',t=>{
  const cross=(a,b,p)=>(b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0]);
  for(const road of bridges){
    const id='metro/road-'+road.id;
    const packed=new Map();
    scene.objects.forEach((o,i)=>{
      if(o.owner===id&&o.id.includes('/wearing-course-'))
        packed.set(o.id.slice(id.length+1),Array.from(scene.packed.subarray(i*26,i*26+9)));
    });
    assert.equal(packed.size,2*(road.points.length-1));
    let tail;
    for(let i=0;i<road.points.length-1;i++){
      const p=road.points[i],q=road.points[i+1];
      const a=packed.get('wearing-course-'+i+'a'),b=packed.get('wearing-course-'+i+'b');
      assert.deepEqual(a.slice(0,3),b.slice(0,3));assert.deepEqual(a.slice(6,9),b.slice(3,6));
      const corners=[a.slice(0,3),a.slice(3,6),a.slice(6),b.slice(6)];
      if(tail)assert.deepEqual(tail,[corners[0],corners[3]]);
      tail=[corners[1],corners[2]];
      const dx=q[0]-p[0],dz=q[2]-p[2],span=Math.hypot(dx,dz);
      const clockwise=Math.sign(cross(...corners));
      for(let j=0;j<4;j++){
        const c=corners[j],at=j===0||j===3?p:q;
        assert.equal(c[1],Math.fround(at[1]+.19));
        assert.ok(clockwise*cross(c,corners[(j+1)%4],corners[(j+2)%4])>.01,'folded deck');
        const offset=((c[0]-at[0])*dz-(c[2]-at[2])*dx)/span;
        assert.ok(Math.abs(offset-(j<2?-1:1)*road.width/2)<.001);
      }
    }
    const m=relief(road,scene);
    assert.ok(m.least>.01,JSON.stringify(m));t.diagnostic(JSON.stringify(m));
  }
});

test('no missing floor on the grade transitions or inside the wedges between chord normals',t=>{
  for(const road of bridges){
    const cases=[bridgeGrade(e,road)];
    if(road.id==='cultural-bridge')cases.push(bridgeGrade(e,road,{miters:true}));
    for(const result of cases){
      assert.ok(result.probes>250000);
      assert.equal(result.invalidMaterial,0);
      assert.equal(result.missingFloor,0);
      assert.equal(result.errors,0,JSON.stringify(result.affected.slice(0,2)));
      assert.ok(result.maxJump<.001);
      t.diagnostic(JSON.stringify(result));
    }
  }
  // Three former holes outside the centre line, including a point whose
  // wheel used to land on grass more than a metre below the running face.
  for(const [x,z,y] of [[1006.51074,1146.04774,1.136],[1010.441,1142.049,1.111],[1000,687.54247,18.91798]]){
    const check=probe(e,x,y,z);assert.ok(check.ok,JSON.stringify(check));assert.equal(check.material,11);
  }
});

test('the city-link bus uses both original west-bridge paths, including all four wheel positions',t=>{
  const routes=new Life.World().routes.filter(r=>r.id.startsWith('city-link-'));
  assert.equal(routes.length,2);
  for(const route of routes){
    const spans=route._path.segments.filter(s=>s.a[0]===-1400&&s.b[0]===-1400&&s.a[2]>=610&&s.a[2]<=1200);
    assert.ok(spans.length>0);
    const first=spans[0].start,last=spans.at(-1).start+spans.at(-1).length;
    assert.ok(last-first>550);
    let probes=0,largest=0;
    for(let d=first;d<=last;d+=.024){
      const p=Streets.sample(route,d,route.lane);
      assert.equal(e.static_space_clear(p.x,p.y+1.5,p.z,.9),1);
      for(const x of [-1.15,1.15])for(const z of [-4.3,4.3]){
        const check=probe(e,...axle(route,d,x,z));
        assert.ok(check.ok,JSON.stringify(check));
        largest=Math.max(largest,Math.abs(check.floor-check.expected));probes++;
      }
    }
    t.diagnostic(JSON.stringify({route:route.id,metres:last-first,probes,largest}));
  }
});
