'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Streets=require('../js/city-shuttle-streets'),G=require('../js/city-shuttle-geometry');
const Dock=require('../scripts/city-shuttle-dock-coverage.cjs'),Life=require('../js/city-shuttle-life');
const Link=require('../scripts/city-shuttle-link-coverage.cjs'),Width=require('../scripts/city-shuttle-corridor-width.cjs');
const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
const {surfaces}=require('../scripts/city-shuttle-express-coverage.cjs');
const b=new G.Builder('metro');Streets.author(b);
const scene=b.finish(),ids=['port-west','port-gate'],host='civic-north';
const catalogue=Width.catalogue(scene,r=>ids.includes(r.id)||r.id===host);
const feeder=catalogue.get(host),graph=Link.graph();

test('every edge from the host through to the actual blind end is needed',()=>{
  for(const id of ids){
    const {road}=catalogue.get(id),links=graph.edges.filter(e=>e.road===road);
    const valid=Dock.connected(graph,road,feeder.road);
    assert.equal(valid.links,links.length);assert.ok(valid.links>220&&valid.feeder>=2);
    for(const edge of links)
      assert.equal(Dock.connected({edges:graph.edges.filter(e=>e!==edge)},road,feeder.road),null);
    assert.equal(Dock.connected({edges:graph.edges.filter(e=>e.road!==feeder.road)},road,feeder.road),null);
  }
});
test('a replaced table, a shortened lip, the wrong pitch and a non-solid arm all lose their proof',()=>{
  const {top,arms}=Dock.crossing(scene);
  for(const [o,k,v] of [[top,1,.27],[arms[0],5,2.50],[arms[1],24,-.028],[arms[1],17,0]]){
    const packed=scene.packed.slice();packed[o.index*26+k]=v;
    assert.equal(Dock.crossing({...scene,packed}),null);
  }
});
test('drive out, turn on each actual cap and return; a broken tip or missing crossing cannot certify',t=>{
  const e=loadPhysics(scene),world=new Life.World(),branch=surfaces(feeder);
  for(const id of ids){
    const item=catalogue.get(id),deck=surfaces(item),r=item.road;
    const table=id==='port-gate'?Dock.crossing(scene):null;
    const testDrive=Dock.drive(r,e,world,deck,branch,table,(k,v)=>assert.fail(k+' '+JSON.stringify(v)));
    const {summary:q,points}=testDrive;
    assert.equal(q.wheels,q.tick*4);assert.ok(q.tip>=100&&q.maxGrade<.03&&q.worst<1);
    assert.ok(q.distance>Streets.segments(r).length*2+100);
    assert.equal(q.ends[0].tick,1);assert.equal(q.ends[1].tick,q.tick);
    for(const a of q.ends){
      assert.ok(branch.onRoad(a));assert.equal(deck.onRoad(a),null);
      assert.equal(scene.objects[a.index].owner,'metro/road-civic-north');
    }
    const cert=Width.certificate(deck.parts,points);
    assert.ok(cert.traffic.length>3000&&cert.upper<7.49);
    for(const direction of [-1,1])assert.ok(cert.traffic.some(a=>a.direction===direction));
    const end=r.points.at(-1);
    assert.ok(points.some(a=>a.z>end[2]+6&&Math.abs(a.x-end[0])<.5));
    const withoutTurn=points.filter(p=>p.z<end[2]-8);
    assert.equal(Width.certificate(deck.parts,withoutTurn),null);
    if(table){
      const overlays=[table.top,...table.arms].map(o=>o.index);
      assert.deepEqual(new Set(cert.traffic.map(q=>q.overlay).filter(i=>i!==undefined)),new Set(overlays));
      const flat=points.filter(q=>!table.arms.some(a=>a.index===q.overlay));
      assert.equal(Width.certificate(deck.parts,flat),null);
    }
    t.diagnostic(JSON.stringify({id,...q,used:cert.traffic.length,exterior:cert.external,max:cert.upper}));
  }
});
