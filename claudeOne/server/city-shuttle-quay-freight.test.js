'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const H=require('../scripts/city-shuttle-quay-freight.cjs');
const F=require('../js/city-shuttle-port-repair-live'),G=require('../js/city-shuttle-port-repair');
const L=require('../js/city-shuttle-port-repair-lot');

test('the live tug crosses some but not all original static witnesses and yields in both operating shifts',t=>{
  const p=H.survey();
  assert.equal(p.count,null);
  assert.deepEqual(p.shifts.map(s=>[s.minutes,s.rain]),[[770,0],[1260,.88]]);
  for(const s of p.shifts){
    assert.ok(s.held>300&&s.minSeparation>3);
    assert.equal(s.touched.length,p.staticExamples);
    assert.deepEqual(s.trips.map(r=>r.forward),[true,false]);
    for(const [i,trip] of s.trips.entries()){
      assert.ok(trip.travel>210&&trip.moving>650&&trip.minDot>.95);
      assert.equal(trip.tyres,4*trip.frames);
      assert.deepEqual(Object.keys(trip.framesInBand).sort(),['east','freight','west']);
      for(const [n,o] of s.touched.entries())assert.equal(o.tyreFrames[i],trip.touched[n]||0);
    }
    const touched=s.touched.filter(o=>o.tyreFrames.every(k=>k>0));
    assert.ok(touched.length>0&&touched.length<p.staticExamples);
    assert.equal(s.touched.filter(o=>o.tyreFrames.some(k=>k>0)).length,touched.length);
    t.diagnostic(JSON.stringify({minutes:s.minutes,touched:touched.length,total:p.staticExamples,
      trips:s.trips.map(r=>[r.travel,r.tyres,r.minDot]),held:s.held,nearest:s.minSeparation}));
  }
});

test('a reversed chassis or floating wheel cannot supply a freight witness even with a clear deck',()=>{
  const live=F.create(),game=G.create(),p=L.SPAWN;
  game.update({dt:.1,p,minutes:770,rain:0});live.update(.1,.1,game.world().shift,p);
  const q=live.fleet(),frame=H.actual(game,live,q);
  const fake={floor_height:()=>L.Y,floor_material:()=>2,static_space_clear:()=>1};
  const prior={...q,z:q.z-.1},trip={forward:true,minDot:1,moving:0,tyres:0,frames:0,touched:{},framesInBand:{}};
  H.check(fake,frame,prior,q,trip,[]);
  assert.equal(trip.tyres,4);
  assert.throws(()=>H.check(fake,frame,{...prior,z:q.z+.1},q,trip,[]),/headlamps moving backward/);
  frame.tyres[0][1]+=.01;
  assert.throws(()=>H.check(fake,frame,prior,q,trip,[]),/tyre misses real apron/);
});
