'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const Scene=require('../js/city-shuttle-scene'),Streets=require('../js/city-shuttle-streets');
const Fabric=require('../js/city-shuttle-fabric'),Life=require('../js/city-shuttle-life');
const Audit=require('../js/city-shuttle-city-audit'),Atlas=require('../js/city-shuttle-atlas');
const Visits=require('../js/city-shuttle-street-visits'),Maps=require('../js/city-shuttle-map');
const root=path.join(__dirname,'..');
const asset=fs.readFileSync(path.join(root,'js/city-shuttle-engine-url.js'),'utf8').match(/"([^"]+\.wasm)"/)[1];
const xyz=([x,y,z])=>({x,y,z});
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);

function ground(scene){
  const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(root,asset)))).exports;
  const n=scene.objects.reduce((n,o)=>n+Number(o.values[17]>.5),0);
  const ptr=e.scene_buffer(n);assert.ok(ptr>0);
  const dst=new Float32Array(e.memory.buffer,ptr,n*26);
  for(let i=0,k=0;i<scene.packed.length;i+=26)if(scene.packed[i+17]>.5){
    dst.set(scene.packed.subarray(i,i+26),k);k+=26;
  }
  assert.equal(e.scene_commit(n),n);
  return e;
}

function walkingGraph(){
  const original=global.Path2D;
  global.Path2D=class{moveTo(){}lineTo(){}rect(){}ellipse(){}closePath(){}addPath(){}};
  try{
    let roads;
    Maps.create({getContext:()=>({})},{atlas:{attachWorld:x=>{roads=x.roads;}}});
    const atlas=new Atlas.WorldMetadataRegistry();
    atlas.setRoads('city',roads);
    return {roads,graph:atlas.graph('foot')};
  }finally{
    if(original)global.Path2D=original;else delete global.Path2D;
  }
}

// Use ordinary turning + forward input at 60 Hz. No position writes at
// bends, pavement joins, or switching between alleys in the same tour.
function walk(e,points){
  const [a,b]=points;
  assert.equal(e.reset_player(...a,Math.atan2(b[0]-a[0],a[2]-b[2]),0),1);
  const state=()=>Array.from(new Float32Array(e.memory.buffer,e.state_ptr(),4));
  let p=state(),meters=0,maxStep=0;
  for(const q of points.slice(1)){
    let budget=Math.ceil((distance(q,p)/2+3)*60);
    while(distance(p,q)>.22&&budget-->0){
      const err=Math.atan2(q[0]-p[0],p[2]-q[2])-p[3];
      const turn=Math.atan2(Math.sin(err),Math.cos(err));
      e.player_tick(1/60,Math.abs(turn)<.36?1:0,Math.max(-6,Math.min(6,turn*60/1.7)),0);
      const next=state();
      meters+=distance(next,p);maxStep=Math.max(maxStep,Math.abs(next[1]-p[1]));p=next;
    }
    assert.ok(distance(p,q)<=.22,'unreachable '+q+' from '+p);
  }
  return {meters,maxStep};
}

function contains(points,x,z){
  let inside=false;
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    let [a,b]=points[i],[c,d]=points[j];
    if((b>z)!==(d>z)&&x<a+(c-a)*(z-b)/(d-b))inside=!inside;
  }
  return inside;
}

const district='oldtown-courts';
test('South Arcade connects the grocery window to the 14 outer passages and the original 27 inner cuts',t=>{
  const scene=Scene.build(),e=ground(scene);
  const owner='metro/'+district,site=scene.sites.find(s=>s.id===owner);
  const parts=new Map(scene.objects.slice(site.start,site.start+site.count).map(o=>[o.id.slice(owner.length+1),o.values]));
  const {graph,roads}=walkingGraph();
  const shop=Visits.SPAWNS.find(s=>s.id===district+'-window');
  const start=[shop.x,e.floor_height(shop.x,shop.z,shop.y,2),shop.z];
  for(const row of [0,5]){
    const lanes=Fabric.LANES.filter(l=>l.id.startsWith(district+'-side-alley-'+row+'-')&&l.bays);
    assert.equal(lanes.length,7);
    const route=[start];
    for(const [i,lane] of lanes.entries()){
      const points=lane.points.slice();
      if(i%2===(row===0?0:1))points.reverse();
      const link=graph.route(xyz(route.at(-1)),xyz(points[0]));
      assert.ok(link&&link.last<1,'missing signed link '+lane.id);
      route.push(...link.points.map(p=>[p.x,e.floor_height(p.x,p.z,1,2),p.z]),...points);
    }
    const trips=[walk(e,route),walk(e,route.slice().reverse())];
    const planned=route.slice(1).reduce((m,p,i)=>m+distance(p,route[i]),0);
    assert.ok(trips.every(r=>r.meters>planned-route.length*.45&&r.meters>(row?730:540)&&r.maxStep<.05));
    t.diagnostic(JSON.stringify({row,planned,trips}));
  }
  for(const row of [1,2,3,4]){
    const lanes=Fabric.LANES.filter(l=>l.id.startsWith(district+'-side-alley-'+row+'-')&&l.sections);
    assert.equal(lanes.length,row===2?6:7);
    const tour=[];
    let samples=0;
    for(const [i,lane] of lanes.entries()){
      const {points,id}=lane;
      assert.equal(roads.filter(r=>r.id===id).length,1);
      assert.equal(roads.find(r=>r.id===id).points,points);
      assert.ok(!parts.has(id+'-walkable-slab'));
      assert.ok(Audit.roadAudit(Streets.ROADS,[lane]).fabric.lengthShare>.5);
      assert.equal(points[0][0],points.at(-1)[0]);
      assert.ok(points.some(([x,,z])=>z>points[1][2]&&z<points.at(-2)[2]&&e.static_space_clear(points[0][0],1.45,z,.19)===0),
        id+' is still traversable along its obsolete axis');
      const r={points,_path:Streets.segments(lane)};
      const curbs=[parts.get(district+'-court-'+row+'-0-0-kerb-1'),parts.get(district+'-court-'+(row+1)+'-0-0-kerb--1')];
      for(let s=.06;s<r._path.length;s+=.2)for(const offset of [-1,0,1]){
        const p=Streets.sample(r,s,offset);
        const y=e.floor_height(p.x,p.z,p.y+.7,1.5);
        // The existing 15 cm court kerb intersects the ramp top by 7 mm.
        // Only accept its own material within its measured footprint.
        const curb=curbs.find(v=>Math.abs(v[2]-p.z)<v[5]+.001&&Math.abs(v[0]-p.x)<v[3]&&Math.abs(y-v[1]-v[4])<.0001);
        const mat=e.floor_material(p.x,p.z,p.y+.7,1.5);
        assert.ok(Math.abs(y-p.y)<.015&&(mat===24||curb&&mat===curb[10]),id+' missing tile '+s);
        for(const [h,radius] of [[.60,.42],[1.08,.42],[1.60,.24]])
          assert.equal(e.static_space_clear(p.x,y+h,p.z,radius),1,id+' blocked shoulder '+s);
        samples++;
      }
      tour.push(...(i%2?points.slice().reverse():points));
    }
    const entry=Visits.SPAWNS.find(s=>s.id===district+'-window');
    const start=[entry.x,e.floor_height(entry.x,entry.z,entry.y,2),entry.z];
    const approach=graph.route(xyz(start),xyz(tour[0]));
    assert.ok(approach&&approach.last<1);
    const route=[start,...approach.points.map(p=>[p.x,e.floor_height(p.x,p.z,1,2),p.z]),...tour];
    const trips=[walk(e,route),walk(e,route.slice().reverse())];
    const planned=route.slice(1).reduce((m,p,i)=>m+distance(p,route[i]),0);
    // The shallow first row has a shorter walk than the original second
    // row. Require the full surveyed path, less the .22 m stop radius
    // at each turn, and retain the second row's absolute distance gate.
    assert.ok(trips.every(r=>r.meters>planned-.45*route.length&&r.meters>(row===2?550:450)&&r.maxStep<.09),
      JSON.stringify({row,planned,trips}));
    let masonry=0,doors=0;
    for(let i=0;i<=lanes.length;i++){
      const id='parcel-'+row+'-0-'+i;
      const outline=Fabric.GROUND_OUTLINES.find(p=>p.id===owner+'/'+id).points;
      assert.ok(Audit.outline(outline).nonRectangular);
      for(const [j,p] of outline.entries()){
        const v=parts.get(id+'-elm-podium-0-'+j+'a'),q=outline[(j+1)%outline.length];
        assert.deepEqual([v[0],v[2],v[3],v[5],v[16],v[17]],[...p,...q,3,1]);
      }
      const x=outline.map(p=>p[0]);
      for(let z=lanes[0].points[1][2]+1.6;z<lanes[0].points.at(-2)[2]-1.2;z+=.48)for(let u=Math.min(...x)+.17;u<Math.max(...x);u+=.48){
        if(contains(outline,u,z))for(const h of [.75,1.55,3.25]){
          assert.equal(e.static_space_clear(u,h,z,.22),0,id+' spawn inside masonry '+[u,h,z]);masonry++;
        }
      }
      for(const kind of ['side','frontage'])for(const side of [-1,1]){
        const [x,y,z,w,,d,yaw]=parts.get(id+'-'+kind+'-'+side+'-threshold');
        const [dx,dz,depth]=kind==='side'?[side*Math.cos(yaw),-side*Math.sin(yaw),w]:[0,side,d];
        if(kind==='side'){
          // Cross the 15 mm edge that used to open between a recessed
          // sill and the adjacent stone, including each angled door jamb.
          for(let n=-1;n<=84;n++)for(const along of [-.43,0,.43]){
            const t=depth+n*.01;
            const u=x+t*dx+along*Math.sin(yaw),v=z+t*dz+along*Math.cos(yaw);
            assert.ok(e.floor_height(u,v,1,1.6)>.37,id+' unbridged side doorway '+[side,u,v]);
          }
        }
        const steps=[depth+1.1,.12].map(t=>[x+t*dx,y,z+t*dz]);
        for(const path of [steps,steps.slice().reverse()])
          assert.ok(walk(e,path).meters>depth+.65);
        doors++;
      }
    }
    const actors=new Life.World(),ids=lanes.map(l=>l.id+'-0');
    actors.people=actors.people.filter(p=>ids.includes(p.id));actors.vehicles=[];actors.routes=[];
    assert.equal(actors.people.length,lanes.length);
    const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
    for(let i=0;i<=1300;i++)actors.update(i/20,hooks,[-380,1.8,2282]);
    const minTravel=Math.min(...actors.people.map(p=>p.routeTravel));
    assert.ok(minTravel>60);
    assert.equal(doors,4*(lanes.length+1));
    t.diagnostic(JSON.stringify({row,objects:scene.objects.length,samples,masonry,doors,minTravel,trips}));
  }
});
