'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../js/city-shuttle-streets'),Scene=require('../js/city-shuttle-scene');
const {loadPhysics,civicReplay}=require('../scripts/city-shuttle-civic-seams.cjs');
const scene=Scene.build({render:true}),e=loadPhysics(scene);
const bridges=S.ROADS.filter(r=>/^civic-(north|south)-bridge$/.test(r.id));
test('the two canal bridges have welded top faces at the real declared grade, width and height',()=>{
  assert.equal(bridges.length,2);
  for(const r of bridges){
    const id='metro/road-'+r.id;
    const pieces=new Map(scene.objects.filter(o=>o.owner===id).map(o=>[o.id.slice(id.length+1),o.values]));
    assert.equal([...pieces.keys()].filter(k=>k.startsWith('wearing-course-')).length,2*(r.points.length-1));
    let last;
    for(let i=0;i<r.points.length-1;i++){
      const p=r.points[i],q=r.points[i+1],w=r.width/2;
      const a=pieces.get('wearing-course-'+i+'a'),b=pieces.get('wearing-course-'+i+'b');
      assert.equal(p[2],q[2]);assert.ok(q[0]>p[0]);
      const side=(u,sign)=>[u[0],u[1]+.19,u[2]+sign*w];
      assert.deepEqual(a.slice(0,9),[...side(p,1),...side(q,1),...side(q,-1)]);
      assert.deepEqual(b.slice(0,9),[...side(p,1),...side(q,-1),...side(p,-1)]);
      if(last)assert.deepEqual(last,[...a.slice(0,3),...b.slice(6,9)]);
      last=a.slice(3,9);
      for(const face of [a,b]){
        assert.equal(face[12],11);assert.equal(face[16],3);assert.equal(face[17],1);
      }
      const slab=pieces.get('surface-'+i);
      assert.equal(slab[17],1);assert.equal(slab[16],0);assert.equal(slab[10],11);
      // At the downhill lip, even the lower adjacent plane is above the
      // old tilted block, with room for the Float32 collision tolerance.
      const x1=p[0],x2=q[0],slope=(q[1]-p[1])/(x2-x1);
      for(const f of [-1,1]){
        const x=slab[0]+f*slab[5]*Math.cos(slab[24])+slab[4]*Math.sin(slab[24]);
        const y=slab[1]-f*slab[5]*Math.sin(slab[24])+slab[4]*Math.cos(slab[24]);
        const j=f<0?i-1:i+1;
        let deck=p[1]+.19+(x-x1)*slope;
        if(j>=0&&j<r.points.length-1){
          const n=r.points[j],m=r.points[j+1];deck=n[1]+.19+(x-n[0])*(m[1]-n[1])/(m[0]-n[0]);
        }
        assert.ok(deck-y>.06,'exposed slab end: '+r.id+'/'+i);
      }
    }
  }
});

test('both real civic routes, four wheel probes every millimetre across every grade seam',t=>{
  const samples=civicReplay(e);
  for(const r of samples){
    assert.equal(r.failures,0,JSON.stringify(r.affected.slice(0,1)));
    assert.ok(r.probes>=70000);
  }
  t.diagnostic(JSON.stringify(samples));
});

test('former head-on probe and both official axle regressions are now supported by asphalt',()=>{
  for(const [x,z,y] of [[298.190959,-2010,8.11444],[286.357738,-2012.1,6.89691],[292.219543,-1387.9,7.39887]]){
    assert.equal(e.floor_material(x,z,y+.6,2),11);
    assert.ok(Math.abs(e.floor_height(x,z,y+.6,2)-y)<.15);
  }
});
