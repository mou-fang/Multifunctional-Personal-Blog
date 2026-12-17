/* Deduplicate real horizontal city collision surfaces. For each X band,
 * a convex solid contains the product of the band and the intersection
 * of its two end fibres. The Z projection of the clipped solid encloses
 * that same band. Merge the inner and outer intervals separately; no
 * centre samples, repeated cap area or curb/footpath extrapolation. */
'use strict';
const {topPolygon}=require('./city-shuttle-road-coverage.cjs');
const EPS=.00001;
function fibre(v){
  if(v.length!==26||!v.every(Number.isFinite)||v[10]!==11||v[17]!==1||v[24]||v[25]||
     !(v[3]>0&&v[4]>0&&v[5]>0))return null;
  const [x,,z,a,,b,yaw]=v;
  if(v[16]===2&&a===b&&v[23]===1){
    function at(q){
      const h=Math.sqrt(Math.max(0,a*a-(q-x)**2));return [z-h,z+h];
    }
    return {left:x-a,right:x+a,at,tips:[[x,z-a],[x,z+a]]};
  }
  if(v[16]!==0)return null;
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const tips=topPolygon(v).map(([p,,q])=>[p,q]),xs=tips.map(p=>p[0]);
  function at(q){
    const u=q-x;
    let l=-Infinity,h=Infinity;
    if(s!==0){
      const p=(c*u-a)/s,r=(c*u+a)/s;
      l=Math.min(p,r);h=Math.max(p,r);
    }
    if(c!==0){
      const p=(-s*u-b)/c,r=(-s*u+b)/c;
      l=Math.max(l,Math.min(p,r));h=Math.min(h,Math.max(p,r));
    }
    return [z+l,z+h];
  }
  return {left:Math.min(...xs),right:Math.max(...xs),at,tips};
}
function unionLength(rows){
  rows.sort((a,b)=>a[0]-b[0]);let right=-Infinity,n=0;
  for(const [lo,hi] of rows){n+=Math.max(0,hi-Math.max(right,lo));right=Math.max(right,hi);}
  return n;
}
function measure(vs,step=.002){
  if(!vs.length||!Number.isFinite(step)||step<=0)return null;
  const y=vs[0][1]+vs[0][4],shapes=vs.map(fibre);
  if(shapes.some((p,i)=>!p||Math.abs(vs[i][1]+vs[i][4]-y)>.000001))return null;
  const lo=Math.min(...shapes.map(p=>p.left)),hi=Math.max(...shapes.map(p=>p.right));
  const count=Math.ceil((hi-lo)/step);
  if(count>1000000)return null;
  let lower=0,upper=0;
  for(let i=0;i<count;i++){
    const a=lo+i*step,b=Math.min(hi,lo+(i+1)*step),inside=[],outside=[];
    for(const p of shapes){
      if(p.right<a||p.left>b)continue;
      const l=p.at(Math.max(a,p.left)),r=p.at(Math.min(b,p.right));
      const low=Math.max(l[0],r[0])+EPS,high=Math.min(l[1],r[1])-EPS;
      if(a>p.left+EPS&&b<p.right-EPS&&low<high)inside.push([low,high]);
      let x=Math.min(l[0],r[0]),z=Math.max(l[1],r[1]);
      for(const [u,v] of p.tips)if(a<=u&&u<=b){x=Math.min(x,v);z=Math.max(z,v);}
      outside.push([x-EPS,z+EPS]);
    }
    lower+=unionLength(inside)*(b-a);upper+=unionLength(outside)*(b-a);
  }
  if(!(upper>=lower&&Number.isFinite(upper)))return null;
  return {lower:Math.floor((lower-1e-6)*1000)/1000,upper:Math.ceil((upper+1e-6)*1000)/1000,
    step,count,parts:vs.length,height:y,scope:'horizontal-asphalt-union-only'};
}
module.exports={measure};
