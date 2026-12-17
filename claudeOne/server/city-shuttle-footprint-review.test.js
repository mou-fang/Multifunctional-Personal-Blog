'use strict';
const A=require('node:assert/strict'),test=require('node:test');
const {classify,survey}=require('../scripts/city-shuttle-footprint-review.cjs');

test('a rotated rectangle is not a non-rectangular first floor, but genuine chamfer and L are',()=>{
  function translate(poly, angle){
    const c=Math.cos(angle),s=Math.sin(angle);
    return poly.map(([x,z])=>[Math.fround(2350+x*c-z*s),Math.fround(-1720+x*s+z*c)]);
  }
  const box=[[0,0],[14,0],[14,11],[0,11]];
  for(const angle of [0,Math.PI/7,Math.PI/4,-Math.PI/9]){
    A.equal(classify(translate(box,angle)).nonRectangular,false);
    const chamfer=[[0,0],[11,0],[14,3],[14,11],[0,11]],el=[[0,0],[14,0],[14,7],[9,7],[9,11],[0,11]];
    A.ok(classify(translate(chamfer,angle)).ratio>.029);
    A.ok(classify(translate(el,angle)).ratio>.129);
  }
});
test('the independently classified registered rings do not certify pending houses or landmark sites',()=>{
  const r=survey();
  A.ok(r.registered>=2161&&r.verified>=2066&&r.nonRectangular>=286);
  A.equal(r.verified+r.pending,r.registered);
  A.equal(Object.values(r.missing).reduce((n,a)=>n+a,0),r.pending);
  A.ok(r.pending>0&&r.outsideRegisteredLandmarkSites.length>0);
  A.match(r.outsideRegisteredScope,/counts and shapes have not been verified/);
  A.equal(r.citywideShare,null);
  A.ok(r.candidateDistricts.some(x=>x.eligible>x.options.length));
  A.match(r.optionsScope,/zero acceptance gain/);
});
