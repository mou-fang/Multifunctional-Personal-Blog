/* Offline second opinion: replay real civic lane offsets at the two axles.
 * A 2 m cadence can skip the short end face of a tilted bridge slab. */
'use strict';
const fs=require('node:fs'),path=require('node:path');
const Streets=require('../js/city-shuttle-streets'),Life=require('../js/city-shuttle-life');
const Scene=require('../js/city-shuttle-scene');
function loadPhysics(scene){
  const dir=path.join(__dirname,'..'),url=fs.readFileSync(path.join(dir,'js/city-shuttle-engine-url.js'),'utf8');
  const wasm=fs.readFileSync(path.join(dir,url.match(/"([^"]+\.wasm)"/)[1]));
  const e=new WebAssembly.Instance(new WebAssembly.Module(wasm)).exports;
  let n=0;
  for(let i=0;i<scene.packed.length;i+=26)if(scene.packed[i+17]>.5)n++;
  const ptr=e.scene_buffer(n);if(!ptr)throw Error('No space for static collision geometry');
  const dst=new Float32Array(e.memory.buffer,ptr,26*n);
  for(let i=0,j=0;i<scene.packed.length;i+=26)if(scene.packed[i+17]>.5){
    dst.set(scene.packed.subarray(i,i+26),j);j+=26;
  }
  if(e.scene_commit(n)!==n)throw Error('Partial collision geometry');
  return e;
}
function axle(route,d,offset,longitudinal){
  const p=Streets.sample(route,d,route.lane),s=Math.sin(p.yaw),c=Math.cos(p.yaw);
  return [p.x+offset*c+longitudinal*s*Math.cos(p.pitch),p.y+.19-longitudinal*Math.sin(p.pitch),
    p.z-offset*s+longitudinal*c*Math.cos(p.pitch)];
}
function probe(e,x,y,z){
  const floor=e.floor_height(x,z,y+.6,2),material=e.floor_material(x,z,y+.6,2);
  return {x,z,expected:y,floor,material,ok:Number.isFinite(floor)&&Math.abs(floor-y)<.28&&[2,5,11].includes(material)};
}
function civicReplay(e,routes=new Life.World().routes){
  const result=[];
  for(const road of Streets.ROADS.filter(r=>/^civic-(north|south)-bridge$/.test(r.id))){
    const z=road.points[0][2];
    for(const route of routes.filter(r=>r.id==='civic--1'||r.id==='civic-1')){
      const samples=route._path.segments.filter(s=>s.a[2]===z&&s.b[2]===z);
      const summary={road:road.id,route:route.id,lane:route.lane,probes:0,failures:0,affected:[]};
      for(let i=1;i<road.points.length-1;i++){
        const p=road.points[i],q=road.points[i+1],last=road.points[i-1];
        if(q[1]===p[1]&&last[1]===p[1])continue;
        const seam={at:i,probes:0,failures:0,worst:0};
        for(const length of [-4.3,4.3]){
          const sign=Math.sign(samples[0].delta[0]),x=p[0]-sign*length;
          const section=samples.find(s=>(x-s.a[0])*(x-s.b[0])<=0);
          if(!section)throw Error('Lost real civic route near '+p);
          let centre=section.start+section.length*(x-section.a[0])/section.delta[0];
          // Calibrate with the actual tilted axle, never a guessed X offset.
          for(let k=0;k<6;k++)centre+=sign*(p[0]-axle(route,centre,0,length)[0]);
          if(Math.abs(axle(route,centre,0,length)[0]-p[0])>.001)throw Error('Axle calibration failed');
          for(const offset of [-1.15,1.15])for(let j=-245;j<=245;j++){
            const distance=centre+j*.001;
            const pt=probe(e,...axle(route,distance,offset,length));
            summary.probes++;seam.probes++;
            if(pt.ok)continue;
            summary.failures++;seam.failures++;
            const miss=Math.abs(pt.floor-pt.expected);
            if(!seam.example||miss>seam.worst){
              seam.worst=miss;seam.example={distance,offset,length,...pt};
            }
          }
        }
        if(seam.failures)summary.affected.push(seam);
      }
      result.push(summary);
    }
  }
  if(result.length!==4||result.some(s=>!s.probes))throw Error('Missing civic crossing coverage');
  return result;
}
module.exports={loadPhysics,axle,probe,civicReplay};
if(require.main===module)console.log(JSON.stringify(civicReplay(loadPhysics(Scene.build({render:true}))),null,2));
