/* Cause and control at Science West × Stadium South. Use the same controller
 * and probes for a local street packet and the full physical city. */
'use strict';
const C=require('./city-shuttle-clearance.cjs'),T=require('./city-shuttle-flower-inlets.cjs');
const {loadPhysics}=require('./city-shuttle-civic-seams.cjs');
const {pedestrian}=require('./city-shuttle-corridor-probes.cjs');
const S=require('../js/city-shuttle-streets'),G=require('../js/city-shuttle-geometry');
const x=-810,z=-1340,H=Math.PI/2;
const SHEETS=[['science-west',0,1,0,750],['science-north',0,-1,0,595],['science-north',0,1,0,595]];
const SHA='2b28f51684bdc79cd842a36b707072ac962787e653917835abb8efe8e670e9a7';
const paths=[[x,z,0,0,15,29,32],[x,z,0,H,14,16,26],[x,z,Math.PI,H,14,21,26]];
const walks=[[[-823,-1364],[-823,-1313]],[[-797,-1364],[-797,-1313]],
  [[-819,-1351],[-767,-1351]],[[-819,-1329],[-767,-1329]]];
const sheets=T.originals(SHEETS,SHA);
function streets(){
  const b=new G.Builder('metro');S.author(b);return b.finish();
}
function restore(scene){return T.restore(scene,SHEETS,SHA);}
function candidates(scene){
  const result=[];
  const bounds=[-828,-1376,-759,-1299];
  for(let i=0;i<scene.objects.length;i++){
    if(!scene.packed[26*i+17])continue;
    const v=scene.packed.subarray(i*26,26*i+26),a=C.envelope(v);
    if(C.overlap(a,bounds)&&a[4]<2.5&&a[5]>.26)result.push({v,id:scene.objects[i].id,a});
  }
  return result;
}
function trials(e,offsets=[2.4,4.51,6.4]){
  return paths.flatMap(path=>[-1,1].flatMap(sign=>offsets.map(lane=>T.drive(e,path,sign,lane))));
}
// Sample from the physical turn tangent so future changes to the
// far side of the ring cannot shift this 25 cm axle-probe grid.
function fleet(e){
  return T.fleet(e,[[x,z]],/^science--?1$/,(_,segments)=>segments.find(s=>s.a[0]===x+10&&s.a[2]===z).start);
}
function firstHit(q,local){
  if(!q.blocked)return -1;
  const ids=T.source(local,q.hit);
  if(ids.length!==1||q.hit[3]!==.46)return -2;
  const index=sheets.findIndex(o=>o.key==='metro/road-'+ids[0]);
  return index<0?-2:index;
}
function alone(original){
  // Feed the real contact layer of this junction, withholding only the
  // other two old transverse sheets. Prove that each obstacle is sufficient.
  const os=candidates(original);
  return sheets.map(({key},i)=>{
    const local=os.filter(o=>!sheets.some(row=>o.id===row.key&&o.id!==key));
    const packed=new Float32Array(local.length*26);
    local.forEach(({v},k)=>packed.set(v,k*26));
    const q=T.drive(loadPhysics({packed}),paths[i===0?1:0],i===0?-1:1,4.51);
    return {sheet:firstHit(q,local),distance:q.distance};
  });
}
// The opposing west kerb has a pre-existing 50mm drainage separation.
// Track identical entry speed / step phase and report this separately;
// never use a long step or a reset across the gutter as a passing route.
function west(e){
  return [-1351,-1329].flatMap(z=>[-1,1].map(dir=>{
    const start=dir>0?-823:-767,end=dir>0?-767:-823;
    const startY=e.floor_height(start,z,1,1.6);
    if(!e.reset_player(start,startY,z,dir*H,0))throw Error('west probe failed to start');
    const p=pedestrian(e);
    let blocked=false;
    try{p.walk(end,z);}
    catch(error){
      if(!error.message.startsWith('blocked crossing'))throw error;
      blocked=true;
    }
    return {z,dir,blocked,x:p.pose[0],y:p.pose[1],floor:e.floor_height(-821.025,z,1,1.6),
      mat:e.floor_material(-821.025,z,1,1.6)};
  }));
}
// Replay the intermediate 31m plain rectangular arm, not the original
// 750m obstruction. Its bytes are locked independently of the final stone.
function square(scene){
  return T.restore(scene,[['science-west',0,1,0,31,'-before-drive-0']],
    'f06407f8495905657431544b771371d75d8108841eed34a23853e4b27ad6aa57');
}
// Observing the real controller probes, not a drawn spline. The first
// two points in every group are -.65 and 0 across the rear row. They
// determine each actual (including rejected) 1/90s or residual substep.
function turn(e){
  const probes=[];
  const watched={floor_material:e.floor_material,floor_height:e.floor_height,reset_player:e.reset_player,
    static_space_clear(x,y,z,r){
      if(r===.46)probes.push([x,y,z]);
      return e.static_space_clear(x,y,z,r);
    }};
  const car=T.drive(watched,[-810,-1340,0,H,15,18,28],1,6.2);
  let least=Infinity,worstFront=Infinity,frames=0;
  function clearance(x,z,c,s,edge,depth){
    // At this turn the forbidden corner starts at X >= edge AND
    // Z <= -1349. Minimise max(edge-X, Z+1349) along all four
    // chassis edges. The two linear pieces meet at at most one point.
    const a=[[.97,depth],[.97,-depth],[-.97,-depth],[-.97,depth]]
      .map(([u,v])=>[edge-x-u*c-v*s,z+1349-u*s+v*c]);
    let gap=Infinity;
    for(let k=0;k<4;k++){
      const [x,z]=a[k],[r,t]=a[(k+1)%4],f=(z-x)/(r-x-(t-z));
      gap=Math.min(gap,Math.max(x,z),f>0&&f<1?x+f*(r-x):Infinity);
    }
    return gap;
  }
  for(let i=0;i<probes.length;i+=54){
    const [[u,,v],[p,,q]]=probes.slice(i,i+2),c=(p-u)/.65,s=(v-q)/.65;
    const x=p+1.96*s,z=q+1.96*c;
    if(Math.abs(c*c+s*s-1)>1e-6)throw Error('unexpected controller footprint');
    least=Math.min(least,clearance(x,z,c,s,-799,2.30));
    // Also challenge a longer body envelope against the physical kerb.
    worstFront=Math.min(worstFront,clearance(x,z,c,s,-798.95,2.35));
    frames++;
  }
  return {car,least,worstFront,frames,probes};
}
// Cross the old gutter in each direction without skipping failed phases.
function lateral(e){
  return [-1348.98,-1349.005,-1349.015,-1349.025,-1349.035,-1349.045,-1349.055,-1349.1]
    .flatMap(z=>[-1,1].map(dir=>{
      const x=dir===1?-805:-796.2,end=dir===1?-796.2:-805;
      if(!e.reset_player(x,e.floor_height(x,z,1,1.6),z,dir*H,0))throw Error('bad gutter start');
      const p=pedestrian(e);
      let blocked=false;
      try{p.walk(end,z);}
      catch(error){
        if(!error.message.startsWith('blocked crossing'))throw error;
        blocked=true;
      }
      return {z,dir,blocked,x:p.pose[0],end};
    }));
}
module.exports={streets,restore,candidates,trials,fleet,firstHit,alone,walks,west,square,turn,lateral};
