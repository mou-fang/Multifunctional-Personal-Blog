/* Offline only. Replay a moving pallet on the actual transfer tug.
 * A tyre entering a previous static opening is one observed use of that
 * position. It neither fills the area nor exempts the surrounding band. */
'use strict';
const assert=require('node:assert/strict');
const Scene=require('../js/city-shuttle-scene'),G=require('../js/city-shuttle-geometry');
const Lot=require('../js/city-shuttle-port-repair-lot'),Game=require('../js/city-shuttle-port-repair');
const Live=require('../js/city-shuttle-port-repair-live');
const C=require('./city-shuttle-clearance.cjs'),Q=require('./city-shuttle-quay-clearance.cjs');
const X=require('./city-shuttle-quay-voids.cjs'),{loadPhysics}=require('./city-shuttle-civic-seams.cjs');
const {hooks}=require('./city-shuttle-corridor-probes.cjs');
const contains=(a,x,z)=>a[0]<x&&x<a[2]&&a[1]<z&&z<a[3];
function actual(game,live,q){
  const b=new G.Builder('port-repair-live');
  Live.draw(b,[],game,live,[q.x,q.y+2,q.z],false);
  const s=b.finish(),site=s.sites.find(o=>o.id==='port-repair-live/freight-tug');
  assert.ok(site&&site.count>0,'tug absent from live render');
  const tyres=[],lamps=[];
  let body,cargo;
  for(let i=site.start;i<site.start+site.count;i++){
    const id=s.objects[i].id,v=s.packed.subarray(i*26,i*26+26);
    assert.ok(C.inside(Q.FRAME,C.envelope(v)),'tug overhang outside apron: '+id);
    if(id.includes('/tug-tire-'))tyres.push(v);
    if(id.includes('/tug-road-lens-'))lamps.push(v);
    if(id.endsWith('/tug-underframe'))body=v;
    if(id.endsWith('/tug-closed-pallet'))cargo=v;
  }
  assert.ok(tyres.length===4&&lamps.length===2&&body&&cargo);
  assert.ok(Math.hypot(body[0]-q.x,body[2]-q.z)<.001);
  return {body,cargo,tyres,lamps};
}
function check(engine,frame,prior,current,trip,examples){
  const {body,cargo,tyres,lamps}=frame,dx=body[0]-prior.x,dz=body[2]-prior.z,d=Math.hypot(dx,dz);
  if(d>.001&&prior.forward===current.forward){
    const hx=(lamps[0][0]+lamps[1][0])/2-body[0],hz=(lamps[0][2]+lamps[1][2])/2-body[2];
    const direction=(dx*hx+dz*hz)/(d*Math.hypot(hx,hz));
    assert.ok(direction>.85,'headlamps moving backward: '+[body[0],body[2],direction]);
    trip.minDot=Math.min(trip.minDot,direction);trip.moving++;
  }
  assert.ok(engine.static_space_clear(body[0],body[1],body[2],.41)===1,'blocked chassis');
  assert.ok(engine.static_space_clear(cargo[0],cargo[1],cargo[2],.36)===1,'blocked crate');
  const marks=new Set();
  for(const v of tyres){
    const x=v[0],z=v[2],low=C.envelope(v)[4],h=engine.floor_height(x,z,1,1.1);
    assert.ok(engine.floor_material(x,z,1,1.1)===2&&Math.abs(h-Lot.Y)<.002&&Math.abs(h-low)<.002,
      'tyre misses real apron: '+[x,z,low,h]);
    for(const y of [.33,.94,1.42,2.19])assert.equal(engine.static_space_clear(x,h+y,z,.13),1);
    for(const [k,ex] of examples.entries())if(contains(ex.rect,x,z))marks.add(k);
    trip.tyres++;
  }
  for(const k of marks)trip.touched[k]=(trip.touched[k]||0)+1;
  for(const [id,b] of Object.entries(Q.BANDS))if(contains(b,body[0],body[2]))trip.framesInBand[id]=(trip.framesInBand[id]||0)+1;
  trip.frames++;
}
function run(engine,examples,minutes,rain){
  const g=Game.create(),live=Live.create(),h=hooks(engine);
  const observer={x:2754,y:Lot.Y,z:-1256.75};
  let held=0,minSeparation=Infinity,old=live.fleet(),legs=0;
  const trips=[true,false].map(forward=>({forward,frames:0,tyres:0,moving:0,minDot:1,travel:0,touched:{},framesInBand:{}}));
  for(let i=1;i<=3000&&legs<2;i++){
    const p=i>=180&&i<830?observer:Lot.SPAWN;
    g.update({dt:.1,p,minutes,rain});
    live.update(.1,i*.1,g.world().shift,p,h);
    const q=live.fleet(),d=Math.hypot(q.x-old.x,q.z-old.z);
    assert.ok(d<.38,'leap between two checks');
    if(p===observer){
      const dist=Math.hypot(q.x-p.x,q.z-p.z);
      minSeparation=Math.min(minSeparation,dist);
      if(q.speed===0&&dist<7.5&&dist>3)held++;
    }
    trips[legs].travel+=d;
    check(engine,actual(g,live,q),old,q,trips[legs],examples);
    if(q.forward!==old.forward){
      const [x,z]=Live.FREIGHT.at(legs===0?-1:0);
      assert.ok(Math.hypot(q.x-x,q.z-z)<.002);
      legs++;
    }
    old=q;
  }
  assert.ok(legs===2&&held>10&&minSeparation>3,'no observed yield or incomplete duty');
  const touched=examples.map((ex,n)=>({rect:ex.rect,tyreFrames:trips.map(t=>t.touched[n]||0)}));
  return {minutes,rain,held,minSeparation,trips,touched};
}
function survey(scene=Scene.build({render:true})){
  const {parent,worldKey}=X.inspect(scene),e=loadPhysics(scene);
  const shifts=[[770,0],[1260,.88]].map(([minutes,rain])=>run(e,parent.examples,minutes,rain));
  return {worldKey,shifts,staticExamples:parent.examples.length,count:null,
    limit:'Positions touched in this replay only. An untouched sample is not proof of no activity; no strip is exempt.'};
}
module.exports={actual,check,run,survey};
if(require.main===module)console.log(JSON.stringify(survey(),null,2));
