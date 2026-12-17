'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const Q=require('../scripts/city-shuttle-quay-clearance.cjs');
const Life=require('../js/city-shuttle-life');
const data=Q.inspect();

test('the landside work envelope leaves the bridge, cranes, fishing approach, cargo stacks and quay wall outside',()=>{
  const {fixed,fishing,apron}=data.prior;
  assert.deepEqual(apron.slice(0,4),[2690.5,-2150,2851.5,-830]);
  assert.ok(fixed.ring.distance>=16.3&&fixed.piers.distance>25&&fixed.ramp.distance>190&&fixed.rail.distance>136);
  assert.ok(fixed.crane.distance>17.99&&fixed.stacks.distance>=29&&fixed.wall.distance>=46);
  assert.ok(fishing.distance>25&&fishing.pegs===3&&fixed.fishing.distance>42);
  assert.equal(fixed.sea.distance,16);
  assert.ok(data.vehicles.surface.distance>300&&data.vehicles.express.every(row=>row.distance>18.9));
});

test('the moving load, active vessel routes, and the three real rendered fishing lines remain separated',()=>{
  const {hoist,vessels,casts}=data;
  assert.ok(hoist.parts===36&&hoist.distance===195&&hoist.low===8.5&&hoist.high===45.5);
  assert.equal(vessels.seaDistance,16);
  assert.ok(vessels.distance>1849&&vessels.sampled.length===3);
  for(const row of vessels.sampled){
    assert.equal(row.poses,4*row.period+1);
    assert.ok(row.parts>1000&&row.centreDistance>2000);
  }
  assert.deepEqual(casts.phases,['float','fight','landed','release']);
  assert.ok(casts.parts>1000&&casts.distance>60);
});

test('two 4.5m gates, full-width 8m goods aisle and four 15m side reserves retain native material and access',()=>{
  const {surface,walks}=data;
  assert.deepEqual(Object.keys(surface),Object.keys(Q.BANDS));
  assert.equal(Object.values(surface).reduce((a,b)=>a+b),26908);
  assert.ok(walks.primary.distance>221&&walks.primary.frames>6300);
  assert.ok(walks.total.distance>2044&&walks.total.frames>57000&&walks.total.worstStep===0);
});

test('a gate obstruction, upper freight obstruction or stray visual instance cannot hide behind an owner name',()=>{
  const piece=(a,solid=1)=>({id:'box',a,v:{17:solid}});
  assert.throws(()=>Q.checkPiece(piece([2752,-1241,2755,-1240,.36,1.4])),/gateWest/);
  assert.throws(()=>Q.checkPiece(piece([2785,-1241,2787,-1240,3.15,4.4],0)),/gateEast/);
  Q.checkPiece(piece([2752,-1241,2755,-1240,3.35,3.81]));
  assert.throws(()=>Q.checkPiece(piece([2752,-1258,2755,-1254,6.31,6.90],0)),/freight/);
  assert.throws(()=>Q.checkPiece(piece([2710.98,-1276,2715,-1267,10,12],0)),/outside/);
  Q.checkPiece(piece([2752,-1258,2755,-1254,.36,.37],0));
  assert.throws(()=>Q.checkPiece(piece([2752,-1258,2755,-1254,.36,.37])),/freight/);
});

test('a rerouted express vehicle crossing the apron cannot pass as an ordinary surface circuit',()=>{
  const world=new Life.World(),r=world.routes.find(r=>r.id==='express-1');
  r._path={...r._path,segments:r._path.segments.concat({a:[2660,24,-1266],b:[2820,24,-1266]})};
  assert.throws(()=>Q.vehicles(world),/traffic reserve/);
});
