/* Check the native deck returned between neighbouring chord ends. Unlike
 * a vacancy certificate this is a regression probe, not a continuous proof.
 * On a heading change, inspect each side in its own tangent frame. */
'use strict';
const Streets=require('../js/city-shuttle-streets'),Scene=require('../js/city-shuttle-scene');
const {loadPhysics,probe}=require('./city-shuttle-civic-seams.cjs');
const bridges=Streets.ROADS.filter(r=>r.type==='bridge');
function bridgeGrade(e,r,{step=.0002,radius=.25,miters=false}={}){
  if(!(step>0&&step<=radius&&radius<=.5))throw Error('Bad seam sampling range');
  const points=r.points,n=Math.ceil(radius/step);
  const lanes=(miters?[0,-.9,.9,-1.85,1.85,-4.15,4.15,-6.9,6.9,-10,10,-13,13]:[0,-2.1,2.1,-4.4,4.4,-7.7,7.7]).filter(x=>Math.abs(x)<r.width/2-.3);
  const result={id:r.id,frame:miters?'bisector':'tangent',step:radius/n,radius,lanes,seams:0,probes:0,errors:0,
    invalidMaterial:0,missingFloor:0,maxError:0,maxJump:0,affected:[]};
  for(let i=1;i<points.length-1;i++){
    const p=points[i],a=points[i-1],b=points[i+1];
    const frame=(from,to)=>{
      const x=to[0]-from[0],z=to[2]-from[2],len=Math.hypot(x,z);
      if(len<radius)throw Error('Chord shorter than probe range: '+r.id);
      return [x/len,(to[1]-from[1])/len,z/len];
    };
    const before=frame(a,p),after=frame(p,b);
    const bent=Math.abs(before[0]*after[2]-before[2]*after[0])>1e-6;
    if(miters&&!bent)continue;
    result.seams++;
    // A chord's normal jumps at a bend. A second, unbroken cross-section
    // through the angle bisector also sees the wedge between the normals.
    const norm=Math.hypot(before[0]+after[0],before[2]+after[2]);
    if(!norm)throw Error('Cannot measure a hairpin');
    const ux=(before[0]+after[0])/norm,uz=(before[2]+after[2])/norm;
    const seam={index:i,bent,errors:0};
    for(const lateral of lanes){
      let last;
      for(let k=-n;k<=n;k++){
        const t=k*radius/n,[a,slope,b]=k<0?before:after;
        const u=miters?ux:a,v=miters?uz:b;
        const x=p[0]+t*u+lateral*v,z=p[2]+t*v-lateral*u,y=p[1]+.19+t*slope;
        const pt=probe(e,x,y,z),error=Math.abs(pt.floor-y);
        result.probes++;
        if(Number.isFinite(last)&&Number.isFinite(pt.floor)&&(miters||!bent||k!==0))result.maxJump=Math.max(result.maxJump,Math.abs(last-pt.floor));
        last=pt.floor;
        if(!Number.isFinite(pt.floor))result.missingFloor++;
        if(![2,5,11].includes(pt.material))result.invalidMaterial++;
        if(Number.isFinite(error))result.maxError=Math.max(result.maxError,error);
        if(!pt.ok){
          result.errors++;seam.errors++;
          if(!seam.example||error>Math.abs(seam.example.floor-seam.example.expected))seam.example={...pt,lateral,t};
        }
      }
    }
    if(seam.errors)result.affected.push(seam);
  }
  return result;
}
function report(scene=Scene.build({render:true})){
  const e=loadPhysics(scene);
  const results=bridges.map(r=>bridgeGrade(e,r));
  for(const r of bridges){
    const m=bridgeGrade(e,r,{miters:true});if(m.seams)results.push(m);
  }
  return results;
}
module.exports={bridgeGrade,report};
if(require.main===module)console.log(JSON.stringify(report(),null,2));
