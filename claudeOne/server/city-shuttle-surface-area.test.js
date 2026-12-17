const test=require('node:test'),assert=require('node:assert/strict');
const {measure}=require('../scripts/city-shuttle-surface-area.cjs');
const G=require('../js/city-shuttle-geometry'),S=require('../js/city-shuttle-streets');
const W=require('../scripts/city-shuttle-corridor-width.cjs');
function face(x,z,w,d,yaw=0,circle=false){
  const v=new Float32Array(26);
  v.set([x,.08,z,w/2,.19,d/2,yaw]);
  v[10]=11;v[17]=1;
  if(circle){v[16]=2;v[23]=1;}
  return v;
}
function contains(vs,area){
  const a=measure(vs);
  assert.ok(a.lower<=area&&area<=a.upper,JSON.stringify({a,area}));
  assert.ok(a.upper-a.lower<.21);
}
test('bound rotated slabs, round caps and repeated supports without counting overlapping asphalt twice',()=>{
  const a=face(0,0,10,12),b=face(7,0,10,12),c=face(0,0,10,10,0,true);
  contains([a,b,a],17*12);
  contains([a,c],120);
  contains([c,c],Math.PI*25);
  for(const yaw of [.312,.767,Math.PI/2,-2.42])contains([face(-1539,623,10,12,yaw)],120);
  const tilted=a.slice();tilted[24]=.03;
  const lifted=b.slice();lifted[1]+=.01;
  const decor=b.slice();decor[17]=0;
  for(const v of [tilted,lifted,decor])assert.equal(measure([a,v]),null);
});
test('measure all West Bay bends and end caps, not their envelope or the sum of their areas',t=>{
  const b=new G.Builder('metro');S.author(b);
  const id='west-bridge-approach',item=W.catalogue(b.finish(),r=>r.id===id).get(id);
  assert.equal(item.counts.slabs,37);assert.equal(item.counts.caps,38);
  const vs=item.objects.map(o=>o.v),a=measure(vs);
  assert.equal(a.parts,75);
  assert.ok(a.lower>8273&&a.upper<8274&&a.upper-a.lower<.5);
  assert.ok(Math.abs(a.height-.27)<.0001);
  t.diagnostic(JSON.stringify(a));
});
