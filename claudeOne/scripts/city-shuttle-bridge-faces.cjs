/* Continuous lower bound on the relief between a driving triangle and
 * every overlapping slab/box girder. Offline; catches buried tilted ends
 * that poke through on the inside of a curved, descending bridge. */
'use strict';
const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function clip(polygon,tri){
  const sign=Math.sign(cross(...tri));
  if(!sign)throw Error('Degenerate bridge face');
  for(let i=0;i<3&&polygon.length;i++){
    const side=p=>sign*cross(tri[i],tri[(i+1)%3],p);
    const out=[];
    let prev=polygon.at(-1),a=side(prev);
    for(const p of polygon){
      const b=side(p);
      if((b>=0)!==(a>=0))out.push(prev.map((x,j)=>x+(p[j]-x)*a/(a-b)));
      if(b>=0)out.push(p);
      a=b;prev=p;
    }
    polygon=out;
  }
  return polygon;
}
function relief(bridge,scene){
  const prefix='metro/road-'+bridge.id+'/',tiles=[],under=[];
  for(let i=0;i<scene.objects.length;i++){
    const id=scene.objects[i].id;
    if(!id.startsWith(prefix))continue;
    const name=id.slice(prefix.length),v=scene.packed.subarray(i*26,i*26+26);
    if(name.startsWith('wearing-course-')){
      if(v[16]!==3||v[17]!==1||v[12]!==11)throw Error('Invalid physical deck '+id);
      const tri=[0,3,6].map(k=>[v[k],v[k+2],v[k+1]]);
      tiles.push({name,tri});
    }else if(name.startsWith('surface-')||name.startsWith('box-girder-')){
      if(v[16]!==0||v[17]!==1||v[25]!==0)throw Error('Invalid support '+id);
      const cy=Math.cos(v[6]),sy=Math.sin(v[6]),cp=Math.cos(v[24]),sp=Math.sin(v[24]);
      if(cp<=0)throw Error('Upside-down support '+id);
      // Project the entire solid, and conservatively extrapolate its top
      // plane as an upper bound even over the pitched end caps.
      const w=v[3],d=cp*v[5]+Math.abs(sp)*v[4];
      const poly=[[-w,-d],[-w,d],[w,d],[w,-d]].map(([x,z])=>[v[0]+x*cy+z*sy,v[2]-x*sy+z*cy,v[1]+(v[4]-sp*z)/cp]);
      under.push({name,poly});
    }
  }
  if(tiles.length!==2*(bridge.points.length-1)||under.length!==tiles.length)throw Error('Missing deck geometry: '+bridge.id);
  let least=Infinity,worst=null,overlaps=0;
  for(const {name,tri} of tiles){
    const denom=cross(...tri);
    for(const o of under){
      const overlap=clip(o.poly,tri);
      if(overlap.length)overlaps++;
      // On a convex intersection, the difference of the planes is affine.
      // Its minimum lies at a vertex, not necessarily on either midline.
      for(const p of overlap){
        const y=tri.reduce((sum,q,k)=>sum+q[2]*cross(tri[(k+1)%3],tri[(k+2)%3],p),0)/denom;
        const gap=y-p[2];
        if(gap<least){least=gap;worst={name,support:o.name,x:p[0],z:p[1],deck:y,slab:p[2]};}
      }
    }
  }
  if(!Number.isFinite(least))throw Error('No support overlaps');
  return {id:bridge.id,triangles:tiles.length,overlaps,least,worst};
}
module.exports={clip,relief};
if(require.main===module){
  const scene=require('../js/city-shuttle-scene').build({render:true});
  const roads=require('../js/city-shuttle-streets').ROADS.filter(r=>r.type==='bridge'&&r.gradeSkin);
  console.log(JSON.stringify(roads.map(r=>relief(r,scene)),null,2));
}
