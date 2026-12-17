'use strict';
// Replay each authored passage in its own coordinate convention. A pedestrian
// waypoint is a sole height; a flight waypoint is a camera centre. Never
// grant a flight the smaller pedestrian radius or teleport around a turn.
const fs=require('node:fs'),path=require('node:path');
const Scene=require('../js/city-shuttle-scene');
const {upload}=require('./city-shuttle-audit-physics.cjs');
const root=path.join(__dirname,'..');
function sweep(scene=Scene.build(),passages=Scene.PASSAGES){
  const asset=fs.readFileSync(path.join(root,'js/city-shuttle-engine-url.js'),'utf8').match(/"([^"]+\.wasm)"/)[1];
  const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(root,asset)))).exports;
  const solids=upload(e,scene);
  return {solids,...replay(e,passages)};
}
function replay(e,passages){
  const p=new Float32Array(e.memory.buffer,e.state_ptr(),8);
  const report=()=>({paths:0,segments:0,frames:0,meters:0,failures:[]});
  const walk=report(),flight=report();
  for(const route of passages){
    const {id,points}=route,foot=route.kind==='walk',out=foot?walk:flight;
    if(route.kind!==undefined&&!foot)throw Error('Unsupported passage kind: '+id);
    out.paths++;
    function blocked(segment,frame,reason){
      out.failures.push({id,segment,frame,reason,position:Array.from(p.slice(0,3))});
    }
    const [start,aim]=points;
    if(foot&&!e.reset_player(...start,Math.atan2(aim[0]-start[0],start[2]-aim[2]),0)){
      blocked(0,0,'invalid-foot-start');continue;
    }
    for(let i=0;i<points.length-1;i++){
      const a=points[i],b=points[i+1],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
      const horizontal=Math.hypot(dx,dz),length=Math.hypot(dx,dy,dz);
      out.segments++;
      if(foot){
        const budget=Math.ceil(horizontal*40)+110;
        for(let k=0;k<budget;k++){
          const [x,y,z,yaw]=p,remaining=Math.hypot(b[0]-x,b[2]-z);
          if(remaining<.055){
            if(Math.abs(b[1]-y)>.34)blocked(i,k,'wrong-foot-level');
            break;
          }
          const turn=Math.atan2(b[0]-x,z-b[2])-yaw,dt=Math.min(1/60,remaining/2.12);
          e.player_tick(dt,1,Math.atan2(Math.sin(turn),Math.cos(turn))/(dt*1.7),0);
          out.frames++;out.meters+=Math.hypot(p[0]-x,p[2]-z);
          if(Math.abs(p[1]-y)>.34||k+1===budget){
            blocked(i,k,k+1===budget?'blocked-walk':'uncovered-edge');break;
          }
        }
        if(out.failures.at(-1)?.id===id)break;
      }else{
        const vertical=horizontal<.01,flags=(vertical?(dy>0?32:64):1)|(route.precise?128:0);
        e.reset_flight(...a,Math.atan2(dx,-dz),vertical?0:Math.atan2(dy,horizontal));
        let travelled=0;
        for(let k=0;k<1800&&travelled<length;k++){
          e.flight_tick(1/60,flags,0,0);out.frames++;
          travelled=Math.hypot(p[0]-a[0],p[1]-a[1],p[2]-a[2]);
          if(p[7]||!e.is_space_clear(p[0],p[1],p[2],.79)||route.precise&&p[6]>6.01){
            blocked(i,k,p[7]?'flight-impact':'flight-clearance');break;
          }
          if(k===1799&&travelled<length)blocked(i,k,'flight-timeout');
        }
        out.meters+=travelled;
      }
    }
  }
  return {walk,flight};
}
module.exports={sweep,replay};
if(require.main===module){
  const result=sweep();console.log(JSON.stringify(result,null,2));
  if(result.walk.failures.length||result.flight.failures.length)process.exitCode=1;
}
