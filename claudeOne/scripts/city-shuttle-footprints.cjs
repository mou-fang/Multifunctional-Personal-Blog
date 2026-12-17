/* Offline first-floor census. No drawing, scan or file I/O in the browser/Worker. */
'use strict';
const crypto=require('node:crypto');
const G=require('../js/city-shuttle-geometry');
const Fabric=require('../js/city-shuttle-fabric');
const Audit=require('../js/city-shuttle-city-audit');
const City=require('../js/city-shuttle-city');
const Scene=require('../js/city-shuttle-scene');
const {manifest,evidence}=Audit.SOURCES.buildings;
const EPS=.0006; // metres; packed floats on this map lose up to ~0.25 mm
const near=(a,b)=>Math.abs(a-b)<EPS;
const same=(a,b)=>a.length===b.length&&a.every((v,i)=>near(v,b[i]));
const check=(ok,reason)=>{if(!ok)throw Error(reason);};
const rect=([l,r,n,s])=>[[l,n],[r,n],[r,s],[l,s]];
const at=(r,x,z)=>x>r[0]&&x<r[1]&&z>r[2]&&z<r[3];
const asWorld=(b,[l,r,n,s])=>[b.current.x+l,b.current.x+r,b.current.z+n,b.current.z+s];

// Each authored address is independent of whether its mesh exists in the
// verification pass. Never use the number of object prefixes for a denominator.
function inventory(){
  const b=new G.Builder('metro'), plans=new Map();
  function add(plan){
    check(!plans.has(plan.id),'duplicate-building:'+plan.id);
    plans.set(plan.id,plan);
  }
  // Pass 1 replays the actual dispatch only. No second heavyweight scene.
  b.part=b.beam=b.triangle=b.record=()=>{};
  b.indexBuilding=function(lot,village,base){
    const offset=village?0:.06;
    const id=this.current.id+'/'+lot.id;
    const skip=lot.lowerHallHeight?'special-hall':lot.sideRoom?'annex':
      lot.court?'open-court':lot.utility?'through-passage':null;
    const kind=lot.elmGround?'elm':lot.steppedOutline?(village?'workshop':'stepped'):village?'village':'podium';
    const plan={id,kind,skip,floorY:this.elevation+base,cuts:[],
      bounds:asWorld(this,[lot.left-offset,lot.right+offset,lot.north-offset,lot.south+offset])};
    if(lot.steppedOutline){
      plan.envelope=lot.steppedOutline.map(([x,z])=>[x+this.current.x,z+this.current.z]);
      plan.top=plan.floorY+(village?3.50:lot.type==='s'?4.65:3.55);
    }
    if(lot.elmGround){
      const world=([x,z])=>[x+this.current.x,z+this.current.z];
      plan.envelope=lot.elmGround.envelope.map(world);
      plan.doorRing=lot.elmGround.contour.map(world);
      // Validate side panels against their actual full storey, not merely
      // the low sill around the two door and window facades.
      const {east,west,contour}=lot.elmGround;
      const onFlank=(edge,a,b)=>edge.includes(a)&&edge.includes(b);
      plan.topByFace=contour.map((a,i)=>{
        const next=contour[(i+1)%contour.length];
        const lateral=onFlank(east.edge,a,next)||onFlank(west.edge,a,next);
        return plan.floorY+(lateral?(lot.type==='s'?4.65:3.55):.62);
      });
    }
    add(plan);
  };
  b.indexDoor=function(lot,hole){
    plans.get(this.current.id+'/'+lot.id).cuts.push(asWorld(this,hole));
  };
  b.indexLitchi=function(lot,opening,back){
    const {x,z,w,d,side}=lot;
    const skip=lot.gate?'through-passage':
      ['unit-0-3-6','unit-0-4-6'].includes(lot.id)?'hoist-stairs':null;
    add({id:this.current.id+'/'+lot.id,kind:'litchi',skip,floorY:this.elevation+.36,
      bounds:asWorld(this,[x-w/2,x+w/2,z-d/2,z+d/2]),side,opening,back});
  };
  Fabric.author(b);
  // Explicit authored ground buildings from Neighborhoods.fabric/oldtown:
  // include the conventional buildings on these blocks, not only the features.
  const blocks=[
    ['fabric-science-north',['west-court-wing','east-court-wing','north-homes','centre-workshop'],['south-bookstore','south-makers']],
    ['fabric-science-south',['west-wall','south-wall','centre-homes','nursery-house'],['north-wall','east-tower']],
    ['oldtown-east-north',['north-home','east-old-school','south-shops'],[],['west-home']]
  ];
  for(const [owner,box,prism,loft=[]] of blocks){
    for(const [kind,labels] of Object.entries({box,prism,loft}))
      for(const label of labels)add({id:'metro/block-'+owner+'/'+label,kind,floorY:.36});
  }
  return plans;
}
function collect(scene,plans){
  check(scene.stride===26&&scene.packed.length===scene.objects.length*26,'scene-stride');
  const groups=new Map();
  for(let i=0;i<scene.objects.length;i++){
    const id=scene.objects[i].id;
    // Select only structural parts of a registered address. In particular a
    // matching roof, cornice or sign cannot supply a missing wall.
    const v=scene.packed.subarray(i*26,i*26+26);
    let key=id,plan=plans.get(id);
    if(!plan){
      const match=/^(.+?)(-pier--?1|-inner-wall|-ground-wall-\d+|-podium-core-\d+|-frontage--?1-pier-(?:west|east)(?:-west|-east|-knee-wall)?|-elm-podium-0-\d+[ab]|-exterior-\d+[ab]|-0-\d+[ab])$/.exec(id);
      if(!match)continue;
      key=match[1];plan=plans.get(key);
      if(!plan)continue;
      const suffix=match[2],kind=(suffix.startsWith('-pier')||suffix==='-inner-wall')?'litchi':
        suffix.startsWith('-ground')?'village':
        suffix.startsWith('-elm')?'elm':suffix.startsWith('-exterior')?'prism':
        suffix.startsWith('-0-')?'loft':'podium';
      if(kind!==plan.kind&&!(kind==='podium'&&plan.kind==='stepped')&&
         !(kind==='village'&&plan.kind==='workshop'))continue;
    }
    if(!groups.has(key))groups.set(key,[]);
    groups.get(key).push({id,v,index:i});
  }
  return groups;
}
function readBox({v},floorY){
  check(v[17]===1&&v[16]===0&&!v[6]&&!v[24]&&!v[25],'not-solid-axis-box');
  check(near(v[1]-v[4],floorY)&&v[4]*2>=.6&&v[3]>0&&v[5]>0,'not-ground-wall');
  return [v[0]-v[3],v[0]+v[3],v[2]-v[5],v[2]+v[5]];
}
function walls(plan,parts){
  // At 0.35 m above grade the pier, knee wall under each display, and the
  // split cores are all present. Verify the continuous union, not corners or
  // samples on a grid. Only predeclared door apertures may be left unfilled.
  const boxes=parts.map(p=>readBox(p,plan.floorY));
  if(plan.kind==='box'){
    check(boxes.length===1,'extra-wall');
    return rect(boxes[0]);
  }
  const {bounds,cuts}=plan;
  // Litchi's back infill intentionally overlaps both jambs by 10 mm.
  // Check each witness, rather than loosening the overlap rule city-wide.
  if(plan.kind==='litchi'){
    const [l,r,n,s]=bounds,x=(l+r)/2,w=plan.opening/2;
    const left=boxes.find(box=>same(box,[l,x-w,n,s]));
    const right=boxes.find(box=>same(box,[x+w,r,n,s]));
    const inner=[x-w-.01,x+w+.01,plan.side<0?n+plan.back:n,plan.side>0?s-plan.back:s];
    check(boxes.length===3&&left&&right&&boxes.some(box=>same(box,inner)),'pier-or-infill');
    return [rect(left)[0],rect(right)[1],rect(right)[2],rect(left)[3]];
  }
  check(cuts.length===4,'unregistered-opening');
  const folded=plan.kind==='stepped'||plan.kind==='workshop';
  const outline=folded?plan.envelope:rect(bounds);
  if(folded){
    check(outline?.length>=8&&Audit.outline(outline)?.nonRectangular,'unregistered-bay');
    check(outline.every(([x,z],i)=>{
      const [a,b]=outline[(i+1)%outline.length];
      return (x===a)!==(z===b);
    }),'diagonal-step');
    for(const {id,v} of parts){
      if(plan.kind==='workshop'){
        check(/-ground-wall-\d+$/.test(id)&&near(v[1]+v[4],plan.top),'short-workshop');
      }else if(/-podium-core-\d+$/.test(id))check(near(v[1]+v[4],plan.top),'short-podium');
    }
  }
  // Resolve every cell boundary from the actual solid boxes AND declared
  // sides. Neither an unbuilt notch nor an extra internal wall can pass.
  const all=[bounds,...boxes,...cuts,...outline.map(([x,z])=>[x,x,z,z])];
  const endpoints=k=>all.flatMap(r=>r.slice(k,k+2)).sort((a,b)=>a-b)
    .filter((n,i,s)=>!i||!near(n,s[i-1]));
  const xs=endpoints(0),zs=endpoints(2);
  for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){
    const x=(xs[i-1]+xs[i])/2,z=(zs[j-1]+zs[j])/2;
    const occupied=boxes.filter(r=>at(r,x,z)).length;
    const door=cuts.some(r=>at(r,x,z));
    let inside=false;
    for(let k=0;k<outline.length;k++){
      const [edge,from]=outline[k],to=outline[(k+1)%outline.length][1];
      if(edge>x&&(from>z)!==(to>z))inside=!inside;
    }
    check(!door||inside,'out-of-bounds-opening');
    check(occupied===Number(inside&&!door),'mesh-gap-or-overlap');
  }
  // Having proved all cells and openings, derive the real corner
  // witnesses from packed masonry. No invented corners or lot AABBs.
  const corners=boxes.flatMap(rect);
  return outline.map(p=>{
    const corner=corners.find(q=>same(q,p));
    check(corner,'missing-corner');return corner;
  });
}
function skin(plan,parts){
  // Match each floor edge with its other triangle. Both must form a solid
  // vertical face, share the same diagonal and close into a single ring.
  const poly=[],low=plan.floorY,prism=plan.kind==='prism';
  check(parts.length>=6&&parts.length%2===0,'missing-wall-pair');
  let cap;
  for(let i=0;i<parts.length;i+=2){
    const a=parts[i].v,b=parts[i+1].v;
    check(a[16]===3&&b[16]===3&&a[17]===1&&b[17]===1,'not-solid-face');
    const A=[a[0],a[1],a[2]],B=Array.from(prism?a.slice(6,9):a.slice(3,6));
    const C=Array.from(prism?a.slice(3,6):a.slice(6,9));
    if(plan.kind==='elm')cap=plan.topByFace[i/2];else cap??=C[1];
    check(near(A[1],low)&&near(B[1],low)&&cap>low+.5&&same(C,[B[0],cap,B[2]]),'wrong-wall-level');
    const D=[A[0],cap,A[2]];
    check(same(b.subarray(0,9),prism?[...A,...D,...C]:[...A,...C,...D]),'open-face');
    const next=parts[(i+2)%parts.length].v;
    check(same(B,next.subarray(0,3)),'open-perimeter');
    poly.push([A[0],A[2]]);
  }
  if(plan.kind!=='elm')return poly;
  // East Elm's strip follows four recesses. Restore the pre-recess structural
  // line only after every packed opening and every actual bend is witnessed.
  check(poly.length===plan.doorRing.length&&poly.every((p,i)=>same(p,plan.doorRing[i])),'elm-perimeter');
  return plan.envelope.map(p=>{
    const corner=poly.find(q=>same(q,p));
    check(corner,'missing-elm-corner');return corner;
  });
}
function verify(plan,parts){
  check(!plan.skip,plan.skip);
  check(parts?.length,'missing-wall');
  const firstFloor=['prism','elm','loft'].includes(plan.kind)?skin(plan,parts):walls(plan,parts);
  check(Audit.outline(firstFloor),'bad-ring');
  return {id:plan.id,floorY:plan.floorY,firstFloor,boundaryRef:parts[0].id};
}
// Two valid wall groups may overlap. In that case a separate authored name
// does not prove that each is an independent building. Keep the pair and
// an interior witness for rework; neither is eligible for the trusted count.
function overlap(a,b){
  const sides=p=>p.map((u,i)=>[u,p[(i+1)%p.length]]);
  const xs=a.concat(b).map(p=>p[0]),left=sides(a),right=sides(b);
  // A sweep strip changes its vertical ordering only at a vertex or a
  // crossing. Adding crossings also catches slender angled intersections.
  for(const [[x,z],[u,v]] of left)for(const [[p,q],[r,s]] of right){
    const det=(u-x)*(s-q)-(v-z)*(r-p);
    if(!det)continue;
    const t=((p-x)*(s-q)-(q-z)*(r-p))/det;
    const w=((p-x)*(v-z)-(q-z)*(u-x))/det;
    if(t>0&&t<1&&w>0&&w<1)xs.push(x+t*(u-x));
  }
  xs.sort((a,b)=>a-b);
  function crossings(edges,x){
    const zz=[];
    for(const [[l,n],[r,s]] of edges)if((l>x)!==(r>x))zz.push(n+(s-n)*(x-l)/(r-l));
    return zz.sort((a,b)=>a-b);
  }
  for(let i=1;i<xs.length;i++){
    if(xs[i]-xs[i-1]<EPS)continue;
    const x=(xs[i-1]+xs[i])/2,u=crossings(left,x),v=crossings(right,x);
    for(let j=0;j<u.length;j+=2)for(let k=0;k<v.length;k+=2){
      const low=Math.max(u[j],v[k]),high=Math.min(u[j+1],v[k+1]);
      if(high-low>EPS)return [x,(low+high)/2];
    }
  }
  return null;
}
function conflicts(records){
  const hits=[];
  const rows=records.map(r=>{
    const x=r.firstFloor.map(p=>p[0]),z=r.firstFloor.map(p=>p[1]);
    return {r,l:Math.min(...x),h:Math.max(...x),n:Math.min(...z),s:Math.max(...z)};
  }).sort((a,b)=>a.l-b.l);
  for(let i=0;i<rows.length;i++){
    const a=rows[i];
    for(let j=i+1;j<rows.length&&rows[j].l<a.h-EPS;j++){
      const b=rows[j];
      if(a.s<b.n+EPS||b.s<a.n+EPS)continue;
      const point=overlap(a.r.firstFloor,b.r.firstFloor);
      if(point)hits.push({ids:[a.r.id,b.r.id],point});
    }
  }
  return hits;
}
function survey(scene=Scene.build({render:true})){
  if(scene.paintRuns?.length)throw Error('Audit requires Scene.build({render:true}) with aligned lane paint IDs');
  const worldKey=crypto.createHash('sha256').update(scene.packed).digest('hex');
  const plans=inventory(),groups=collect(scene,plans);
  const manifests={buildings:{source:manifest,scene:worldKey,ids:[...plans.keys()]}};
  const candidates=[],pending=[],byKind={};
  for(const plan of plans.values()){
    const tally=byKind[plan.kind]??={expected:0,verified:0,nonRectangular:0};
    tally.expected++;
    try{
      const record=verify(plan,groups.get(plan.id));
      candidates.push(record);
    }catch(err){pending.push({id:plan.id,reason:err.message});}
  }
  const intersections=conflicts(candidates);
  const flagged=new Set(intersections.flatMap(p=>p.ids));
  const records=candidates.filter(r=>!flagged.has(r.id));
  const disputed=candidates.filter(r=>flagged.has(r.id));
  for(const id of flagged)pending.push({id,reason:'overlapping-footprints'});
  for(const record of records){
    const tally=byKind[plans.get(record.id).kind];
    tally.verified++;
    if(Audit.outline(record.firstFloor).nonRectangular)tally.nonRectangular++;
  }
  const proof={buildings:{source:evidence,scene:worldKey,coverage:'partial',records}};
  const audit=Audit.report({roads:City.ROADS,lanes:Fabric.LANES,worldKey,manifests,evidence:proof}).buildings;
  return {worldKey,scope:'Fabric.building + Litchi.house + two Science blocks + oldtown-east-north; not citywide',
    byKind,pending,intersections,disputed,manifests,evidence:proof,audit};
}
if(require.main===module){
  const r=survey(),reasons={};
  for(const p of r.pending)reasons[p.reason]=(reasons[p.reason]||0)+1;
  const {status,expected,observed,observedNonRectangular,share}=r.audit;
  console.log(JSON.stringify(process.argv.includes('--full')?r:{
    worldKey:r.worldKey,scope:r.scope,status,expected,observed,observedNonRectangular,
    citywideShare:share,byKind:r.byKind,pending:reasons,intersections:r.intersections
  },null,2));
}
module.exports={inventory,collect,verify,conflicts,survey};
