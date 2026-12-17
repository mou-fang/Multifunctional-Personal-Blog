'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const C=require('../scripts/city-shuttle-clearance.cjs');
const Q=require('../scripts/city-shuttle-quay-clearance.cjs');
const X=require('../scripts/city-shuttle-quay-voids.cjs');
const report=X.inspect();

test('resurveying a filled apron retires stale examples instead of hiding gaps in design reserves',t=>{
  const {parent,north,core}=report;
  assert.equal(report.count,null);
  assert.ok(C.inside(parent.bounds,core.bounds)&&!C.overlap(parent.bounds,north.bounds));
  assert.deepEqual(core.bounds,Q.CORE);
  for(const region of [parent,north,core]){
    assert.ok(Math.abs(region.levels.floorY-.36)<.002&&Math.abs(region.levels.buriedY+.1)<.002);
    assert.equal(region.claim,region.examples.length?'existence-only':'unknown');
    for(const [i,a] of region.examples.entries()){
      assert.ok(a.side>15&&C.inside(region.bounds,a.rect)&&a.points>900);
      assert.ok(!region.examples.slice(i+1).some(b=>C.overlap(a.rect,b.rect)));
      assert.deepEqual(a.overlaps,Object.keys(Q.BANDS).filter(name=>C.overlap(a.rect,Q.BANDS[name])));
    }
  }
  if(report.parent.checkedMeshes){
    assert.ok(parent.examples.every(a=>a.side<114.67),'the old full-size square survived a new obstacle');
    assert.ok(parent.examples.some(a=>a.overlaps.length),'an operating reserve was incorrectly dropped');
  }
  t.diagnostic(JSON.stringify({key:report.worldKey,examples:[parent,north,core].map(r=>({
    n:r.examples.length,points:r.examples.reduce((sum,o)=>sum+o.points,0),largest:r.examples[0]||null}))}));
});

test('a clear projection cannot replace the walkable surface, its material or a standing clearance check',()=>{
  const b=[2750,-1418,2767,-1401];
  const h={floor_height:()=>.36,floor_material:()=>2,static_space_clear:()=>1};
  assert.ok(X.probe(h,b,report.parent.levels)>0);
  for(const y of [NaN,-.1,.37])
    assert.throws(()=>X.probe({...h,floor_height:()=>y},b,report.parent.levels),/lost walkable/);
  assert.throws(()=>X.probe({...h,floor_material:()=>7},b,report.parent.levels),/lost walkable/);
  assert.throws(()=>X.probe({...h,static_space_clear:(_,y)=>+(y<1.8)},b,report.parent.levels),/occupied prism/);
});
