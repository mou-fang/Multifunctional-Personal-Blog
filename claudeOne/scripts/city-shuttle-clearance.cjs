/* Offline only. Coordinates match Float32 records submitted to the renderer.
 * The proof uses two different enclosures. The envelope of a mesh is NOT
 * evidence that it fills an empty lot. Only occupied points can prove that. */
'use strict';
const {THRESHOLDS}=require('../js/city-shuttle-city-audit');
const SIDE=THRESHOLDS.emptySide,R=SIDE/2;
const PAD=.002; // protect against Float32 scene transforms and trig rounding
const finite=Number.isFinite;
function bounds(b){
  return Array.isArray(b)&&b.length===4&&b.every(n=>finite(n)&&Math.abs(n)<100000)&&b[0]<b[2]&&b[1]<b[3];
}
const corners=([a,b,c,d])=>[[a,b],[a,d],[c,d],[c,b]];
const inside=(a,b)=>b[0]>=a[0]&&b[1]>=a[1]&&b[2]<=a[2]&&b[3]<=a[3];
const overlap=(a,b)=>a[0]<=b[2]&&a[1]<=b[3]&&a[2]>=b[0]&&a[3]>=b[1];
const expand=([a,b,c,d],r)=>[a-r,b-r,c+r,d+r];
function envelope(v){
  // Returning [x0,z0,x1,z1,y0,y1] keeps all planar tests in audit order.
  if(v[16]===3){
    return [Math.min(v[0],v[3],v[6]),Math.min(v[2],v[5],v[8]),
      Math.max(v[0],v[3],v[6]),Math.max(v[2],v[5],v[8]),
      Math.min(v[1],v[4],v[7]),Math.max(v[1],v[4],v[7])];
  }
  if(v[16]!==0&&v[16]!==1&&v[16]!==2)throw Error('Unsupported packed primitive: '+v[16]);
  const [x,y,z,w,h,d,yaw]=v,pitch=v[24],roll=v[25];
  const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch),
    sr=Math.sin(roll),cr=Math.cos(roll);
  const scale=v[16]===2?Math.max(1,Math.abs(v[23])):1;
  // Y-X-Z composition, matching city-shuttle's native convention.
  const r=(a,b,c)=>scale*(Math.abs(a)*w+Math.abs(c)*d)+Math.abs(b)*h;
  const dx=r(cy*cr+sy*sp*sr,-cy*sr+sy*sp*cr,sy*cp),
    dy=r(cp*sr,cp*cr,-sp), dz=r(-sy*cr+cy*sp*sr,sy*sr+cy*sp*cr,cy*cp);
  return [x-dx,z-dz,x+dx,z+dz,y-dy,y+dy];
}
function flatContains(v,b){
  if(![0,2].includes(v[16])||v[24]!==0||v[25]!==0)return false;
  if(v[16]===2&&v[23]!==1)return false;
  const c=Math.cos(v[6]),s=Math.sin(v[6]);
  return corners(b).every(([x,z])=>{
    const dx=Math.abs((x-v[0])*c-(z-v[2])*s)+PAD;
    const dz=Math.abs((x-v[0])*s+(z-v[2])*c)+PAD;
    return v[16]===2?Math.hypot(dx/v[3],dz/v[5])<1:dx<v[3]&&dz<v[5];
  });
}
function slopePair(a,b,rect){
  // Two real faces sharing a diagonal. Require a convex projection, full
  // rectangle containment AND a directional grade in the same direction.
  if(![a,b].every(v=>v[16]===3&&v[17]===1&&v[12]===7))return null;
  const tri=v=>[0,3,6].map(i=>[v[i],v[i+2],v[i+1]]);
  const t=tri(a),u=tri(b),eq=(p,q)=>p.every((x,i)=>q[i]===x);
  const common=t.filter(p=>u.some(q=>eq(p,q)));
  if(common.length!==2)return null;
  const rest=v=>v.find(p=>!common.includes(p)&&!common.some(q=>eq(p,q)));
  const poly=[common[0],rest(t),common[1],rest(u)];
  if(poly.some(p=>!p))return null;
  const cross=(p,q,w)=>(q[0]-p[0])*(w[1]-p[1])-(q[1]-p[1])*(w[0]-p[0]);
  const sign=Math.sign(cross(...poly));
  if(!sign||poly.some((p,i)=>{
    const q=poly[(i+1)%4],r=poly[(i+2)%4];
    return sign*cross(p,q,r)<=0||corners(rect).some(w=>sign*cross(p,q,w)<=PAD*Math.hypot(p[0]-q[0],p[1]-q[1]));
  }))return null;
  function gradient([p,q,r]){
    const det=cross(p,q,r),a=q[2]-p[2],b=r[2]-p[2];
    return [(a*(r[1]-p[1])-b*(q[1]-p[1]))/det,((q[0]-p[0])*b-(r[0]-p[0])*a)/det];
  }
  const grad=[gradient(t),gradient(u)];
  const axis=[0,1].find(i=>grad.every(g=>g[i]>.2)||grad.every(g=>g[i]<-.2));
  if(axis===undefined)return null;
  return {triangles:[t,u],grad,axis:axis?'z':'x',minGrade:Math.min(...grad.map(g=>Math.abs(g[axis])))};
}

// Existence of a strict >15 x >15 window is equivalent to an OPEN gap in
// the union of obstructions dilated by 7.5 m in L-infinity, clipped to the
// eroded domain. A gap confined to an edge has zero area and doesn't count.
// Sweep every x boundary, not sampled columns. Compress z boundaries and
// maintain a segment tree over the open spans for O(N log N) time per sweep.
function gap(domain,boxes,r=R,pad=r){
  const zone=expand(domain,-r);
  if(!bounds(zone))return null;
  const [west,north,east,south]=zone,events=[],zs=[north,south];
  for(const rect of boxes){
    const x0=Math.max(west,rect[0]-pad),x1=Math.min(east,rect[2]+pad),
      z0=Math.max(north,rect[1]-pad),z1=Math.min(south,rect[3]+pad);
    if(x1<=x0||z1<=z0)continue;
    events.push([x0,1,z0,z1],[x1,-1,z0,z1]);zs.push(z0,z1);
  }
  if(!events.length)return [(west+east)/2,(north+south)/2];
  events.sort((a,b)=>a[0]-b[0]);
  const axis=Array.from(new Set(zs)).sort((a,b)=>a-b),idx=new Map(axis.map((z,i)=>[z,i]));
  const n=axis.length-1,depth=new Int32Array(4*n+1),full=new Uint8Array(4*n+1);
  function add(i,l,h,from,to,delta){
    if(from<=l&&h<=to)depth[i]+=delta;
    else{
      const m=(l+h)>>1;
      if(from<m)add(2*i,l,m,from,to,delta);
      if(to>m)add(2*i+1,m,h,from,to,delta);
    }
    full[i]=depth[i]>0||(h-l>1&&full[2*i]&&full[2*i+1])?1:0;
  }
  let left=west,j=0;
  while(left<east){
    while(j<events.length&&events[j][0]===left){
      const [,delta,a,b]=events[j++];
      add(1,0,n,idx.get(a),idx.get(b),delta);
    }
    const right=j<events.length?events[j][0]:east;
    if(!full[1]&&right>left){
      let i=1,l=0,h=n;
      while(h-l>1){
        const m=(l+h)>>1;
        if(full[2*i]){i=2*i+1;l=m;}else{i*=2;h=m;}
      }
      return [(left+right)/2,(axis[l]+axis[h])/2];
    }
    left=right;
  }
  return null;
}
function witness(domain,outer){
  const [x,z,u,w]=domain;
  if(u-x<=SIDE||w-z<=SIDE)return null;
  if(!outer.length)return domain.slice();
  let r=R,hi=Math.min(u-x,w-z)/2,seed=gap(domain,outer);
  if(!seed)return null;
  // Optimize presentation only. Existence above is continuous, not a
  // binary-search approximation. Return an inner rectangle rounded inward.
  for(let k=0;k<32&&hi-r>1e-6;k++){
    const m=(r+hi)/2,q=gap(domain,outer,m);
    if(q){seed=q;r=m;}else hi=m;
  }
  const [a,b]=seed;
  const distance=outer.reduce((s,t)=>Math.min(s,Math.max(t[0]-a,t[1]-b,a-t[2],b-t[3])),
    Math.min(a-x,b-z,u-a,w-b));
  if(distance<=R)return null;
  r=(r+distance)/2;
  const box=[a-r,b-r,a+r,b+r];
  if(!inside(domain,box)||outer.some(o=>overlap(o,box))||
      box[2]-box[0]<=SIDE||box[3]-box[1]<=SIDE)return null;
  return box;
}
function classify(domain,outer,points){
  if(!bounds(domain))throw Error('Invalid scan bounds');
  if(domain[2]-domain[0]<=SIDE||domain[3]-domain[1]<=SIDE)
    return {state:'scanned',proof:'strict-threshold-not-reached',emptyRects:[]};
  const found=witness(domain,outer);
  if(found)return {state:'scanned',proof:'clear-prism',emptyRects:[found]};
  const hits=points.map(([x,z])=>[x,z,x,z]);
  // The inscribed circle of ANY rotated >15m square contains a square
  // with half-side 7.5/sqrt(2). A real solid centre inside it blocks that
  // window. No conclusion is drawn from a decorative billboard's AABB.
  if(!gap(domain,hits,R,R/Math.SQRT2-PAD))return {state:'scanned',proof:'occupied-any-orientation',emptyRects:[]};
  return {state:'unknown',proof:gap(domain,hits)?'unresolved-outer-boxes':'unresolved-rotation'};
}
module.exports={SIDE,PAD,expand,bounds,corners,inside,overlap,envelope,flatContains,slopePair,gap,witness,classify};
