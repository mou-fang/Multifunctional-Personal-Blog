const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {createHash}=require("node:crypto");
const Streets=require("../js/city-shuttle-streets.js");
const Fabric=require("../js/city-shuttle-fabric.js");
const Maps=require("../js/city-shuttle-map.js");
const Atlas=require("../js/city-shuttle-atlas.js");
const Scene=require("../js/city-shuttle-scene.js");
const Life=require("../js/city-shuttle-life.js");
const Visits=require("../js/city-shuttle-street-visits.js");
const Audit=require("../js/city-shuttle-city-audit.js");
const district="oldtown-east-courts",owner="metro/"+district;
const visitor=Visits.WALKS.find(w=>w.id===district+"-window-visitor");
const approach=Visits.SPAWNS.find(w=>w.id===district+"-window");
const asset=fs.readFileSync(path.join(__dirname,"../js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
const wasm=fs.readFileSync(path.join(__dirname,"..",asset));
const place=p=>({x:p[0],y:p[1],z:p[2]});
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const near=(a,b,max=.02)=>Math.hypot(a.x-b.x,a.z-b.z)<max;
const routeKey=l=>Streets.segments(l).length;
function approvedMap(t){
  const previous=global.Path2D;
  global.Path2D=class{moveTo(){}lineTo(){}rect(){}ellipse(){}closePath(){}addPath(){}};
  t.after(()=>{if(previous)global.Path2D=previous;else delete global.Path2D;});
  let roads;
  Maps.create({getContext:()=>({})},{atlas:{attachWorld:details=>{roads=details.roads;}}});
  const registry=new Atlas.WorldMetadataRegistry();
  registry.setRoads("world",roads);
  return {roads,graph:registry.graph("foot")};
}
function walk(e,points){
  const state=()=>Array.from(new Float32Array(e.memory.buffer,e.state_ptr(),8));
  const a=points[0],b=points[1],yaw=Math.atan2(b[0]-a[0],a[2]-b[2]);
  assert.equal(e.reset_player(...a,yaw,0),1);
  let meters=0,frames=0;
  for(let i=1;i<points.length;i++){
    let p=state(),hit=false;
    let budget=Math.ceil((dist(p,points[i])/2.15+3.2)*65);
    while(budget-->0){
      const dx=points[i][0]-p[0],dz=points[i][2]-p[2];
      if(Math.hypot(dx,dz)<.24){hit=true;break;}
      const desired=Math.atan2(dx,-dz)-p[3],turn=Math.atan2(Math.sin(desired),Math.cos(desired));
      e.player_tick(1/60,Math.abs(turn)<.42?1:0,Math.max(-6,Math.min(6,turn*60/1.7)),0);
      const next=state();meters+=dist(p,next);p=next;frames++;
    }
    assert.ok(hit,"ordinary mouse+W could not reach "+points[i]+"; actual "+p.slice(0,3));
  }
  return {meters,frames};
}
for(const band of [0,1]){
const old=band?[104.72820512820513,148.94358974358977,188.7692307692308,235.1794871794872,282.6871794871795]
    :[-111.25153374233129,-72.84662576687117,-26.840490797546018,18.079754601226988];
const laneIds=old.map((_,i)=>district+"-side-alley-2-"+(band?i+5:i));
const lanes=laneIds.map(id=>Fabric.LANES.find(l=>l.id===id));
const accessIds=[2,3].map(i=>district+"-court-"+i+"-"+band+"-"+band);
const lotIds=Array.from({length:lanes.length+1},(_,i)=>"parcel-2-"+band+"-"+i);
test("East Elm band "+band+" replaces existing lanes and joins both public courts in Atlas",t=>{
  const {roads,graph}=approvedMap(t);

  assert.deepEqual(lanes.map(l=>l.points[0][0]),old);
  for(const [i,lane] of lanes.entries()){
    assert.equal(lane.axis,undefined);
    assert.equal(lane.points.at(-1)[0],old[i]);
    const length=routeKey(lane);
    assert.ok(length>(band?45:46)&&length<50);
    let curved=0;
    for(const s of Streets.segments(lane).segments)
      if(Math.atan2(Math.abs(s.delta[0]),Math.abs(s.delta[2]))>Math.PI/36)curved+=Math.hypot(s.delta[0],s.delta[2]);
    assert.ok(curved/length>.50,"there must be real slanted length, not vertex noise");
    assert.equal(roads.filter(r=>r.id===lane.id).length,1);
    assert.equal(roads.find(r=>r.id===lane.id).points,lane.points);
    const actor=Life.WALK_PATHS.find(w=>w.id===lane.id);
    assert.equal(actor.people,1);
    assert.deepEqual(actor.points.slice(3,-3),lane.points.slice(1,-1));
    for(const [j,p] of [lane.points[0],lane.points.at(-1)].entries()){
      const court=Fabric.LANES.find(l=>l.id===accessIds[j]);
      assert.equal(p[2],court.cross);
      assert.ok(p[0]>court.start&&p[0]<court.end,"existing sidewalk still connects");
    }
    const parent=graph.edges.filter(e=>e.road.id===lane.id);
    assert.ok(parent.length>=lane.points.length-1);
    assert.ok(parent.some(e=>e.a.links.some(([,q])=>q.road===null))&&parent.some(e=>e.b.links.some(([,q])=>q.road===null)));
    const a=lane.points[2],b=lane.points.at(-3),other=lanes[(i+1)%lanes.length];
    for(const [start,end] of [[place(a),place(b)],[place(b),place(a)],
      [place(a),place(other.points[2])],[place(b),place(other.points.at(-3))]]){
      const r=graph.route(start,end);
      assert.ok(r&&r.approach<.03&&r.last<.03,"guidance cannot replace a route with a straight-line hint");
      assert.ok(r.points.some(p=>lane.points.some(q=>near(p,place(q)))),"guide must actually enter the surveyed lane");
    }
  }
  const from={x:approach.x,y:.35,z:approach.z};
  const to=place(lanes[0].points[2]);
  assert.ok(graph.route(from,to),"the original published visitor area remains connected to the Elm lanes");
});

test("East Elm band "+band+" floors, doors, residents and original shop visitor run in native WASM",async t=>{
  const {instance:{exports:e}}=await WebAssembly.instantiate(wasm);
  const scene=Scene.build(),ptr=e.scene_buffer(scene.objects.length);
  new Float32Array(e.memory.buffer,ptr,scene.packed.length).set(scene.packed);
  const loaded=e.scene_commit(scene.objects.length);
  assert.equal(loaded,scene.objects.length);
  const site=scene.sites.find(s=>s.id===owner);
  const objects=scene.objects.slice(site.start,site.start+site.count);
  const find=id=>objects.find(o=>o.id===owner+"/"+id);
  const records=[],trips=[],doors=[];
  let masonryProbes=0;
  for(const id of lotIds){
    const faces=objects.filter(o=>o.id.startsWith(owner+"/"+id+"-elm-podium-0-")&&o.id.endsWith("a"));
    assert.ok(faces.length>16);
    const boundary=faces.map(o=>[o.values[0],o.values[2]]);
    assert.ok(Audit.outline(boundary)?.nonRectangular,id+" needs a real simple nonrectangular footprint");
    assert.deepEqual(Fabric.GROUND_OUTLINES.find(l=>l.id===owner+"/"+id).points,boundary,
      "the cartographic outline must match the actual native boundary vertex for vertex");
    for(const [i,{values:v}] of faces.entries()){
      const next=faces[(i+1)%faces.length].values;
      assert.equal(v[1],.36);assert.equal(v[4],.36);assert.equal(v[16],3);assert.equal(v[17],1);
      assert.deepEqual(v.slice(3,6),next.slice(0,3),"every native render/collision segment shares its end vertex");
    }
    records.push({id:owner+"/"+id,firstFloor:boundary,floorY:.36,boundaryRef:faces[0].id});
    const [left,right,north,south]=[Math.min(...boundary.map(p=>p[0])),Math.max(...boundary.map(p=>p[0])),
      Math.min(...boundary.map(p=>p[1])),Math.max(...boundary.map(p=>p[1]))];
    for(let z=north+1.65;z<south-1.27;z+=.55)for(let x=left+.23;x<right;x+=.55){
      let inside=false;
      for(let i=0,j=boundary.length-1;i<boundary.length;j=i++){
        const [a,b]=boundary[i],[c,d]=boundary[j];
        if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
      }
      if(inside)for(const y of [.75,1.48,3.20]){
        assert.equal(e.static_space_clear(x,y,z,.22),0,id+" unwalkable interior contains a hidden legal spawn: "+[x,y,z]);
        masonryProbes++;
      }
    }
    for(const side of [-1,1])for(const type of ["frontage","side"]){
      const name=id+"-"+type+"-"+side+"-threshold",threshold=find(name)?.values;
      assert.ok(threshold, name+" was lost");
      const [x,y,z,w,,d,yaw]=threshold;
      const outward=type==="frontage"?[0,side]:[Math.cos(yaw)*side,-Math.sin(yaw)*side];
      const span=type==="frontage"?d:w;
      const p=[span+1.05,.15].map(amount=>[x+outward[0]*amount,y,z+outward[1]*amount]);
      const trip=walk(e,p);assert.ok(trip.meters>span+.63,name);
      doors.push({name,meters:trip.meters});
    }
  }
  assert.equal(doors.length,lotIds.length*4);assert.ok(masonryProbes>(band?55_000:43_000));
  const oldGlass=find("parcel-0-0-0-frontage-1-pier-west-display-glass");
  assert.ok(oldGlass&&oldGlass.id===visitor.visit.window.display,"the existing window exhibit is not a replacement asset");
  assert.equal(e.reset_player(approach.x,approach.y,approach.z,approach.yaw,approach.pitch),1);
  let samples=0,maximumGradeError=0;
  const clear=(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1;
  const ground=(x,z,y)=>e.floor_height(x,z,y,2);
  for(const lane of lanes){
    const points=lane.points,segments=Streets.segments(lane),r={points,_path:segments};
    assert.equal(objects.filter(o=>o.id.startsWith(owner+"/"+lane.id+"-relaid-")).length,(lane.sections.length-1)*2);
    assert.equal(objects.filter(o=>o.id.startsWith(owner+"/"+lane.id+"-entry-")).length,4);
    assert.equal(find(lane.id+"-walkable-slab"),undefined,"the old paving axis cannot remain as a parallel route");
    let physicalWallOnOldAxis=false;
    for(let z=2274;z<2306;z+=.15)if(!clear(points[0][0],1.4,z,.19)){physicalWallOnOldAxis=true;break;}
    assert.ok(physicalWallOnOldAxis,lane.id+" used to be straight; a real wall must now cross the old axis");
    for(let s=.15;s<segments.length;s+=.25)for(const offset of [0,-.9,.9]){
      const p=Streets.sample(r,s,offset),f=ground(p.x,p.z,p.y+.34),material=e.floor_material(p.x,p.z,p.y+.34,2);
      assert.ok(Number.isFinite(f)&&[23,24].includes(material),lane.id+" no real paving at "+s+"/"+offset+"; material "+material);
      maximumGradeError=Math.max(maximumGradeError,Math.abs(f-p.y));
      for(const [h,body] of [[.45,.39],[.63,.39],[1.06,.39],[1.54,.24]])
        assert.ok(clear(p.x,f+h,p.z,body),lane.id+" shoulder collision at "+s+"/"+offset+"/"+h);
      samples++;
    }
    for(const p of [points,points.slice().reverse()]){
      const trip=walk(e,p);assert.ok(Math.abs(trip.meters-segments.length)<1);
      trips.push(trip);
    }
  }
  assert.ok(maximumGradeError<.075&&samples>(band?2700:2200));
  if(band){
    const spine=district+"-side-alley-2-4",road=Fabric.LANES.find(l=>l.id===spine);
    assert.equal(road.cross,64.5);assert.ok(Math.abs(road.width-11)<1e-6);
    assert.deepEqual(Life.WALK_PATHS.find(w=>w.id===spine).points,[[64.5,.36,2273.45],[64.5,.36,2306.55]]);
    for(const z of [2224.5,2268.5,2312,2355,2389]){
      assert.ok(Math.abs(ground(64.5,z,.8)-.35)<.001);
      assert.equal(e.floor_material(64.5,z,.8,2),24);
    }
    const line=[[64.5,.3775,2194],[64.5,.3775,2417]];
    for(const p of [line,line.slice().reverse()])assert.ok(walk(e,p).meters>222.6);
  }
  // Prove the two preserved public courts connect all real alleys.
  const first=lanes[0].points,last=lanes.at(-1).points;
  const graph=approvedMap(t).graph;
  const oldEntry=[approach.x,ground(approach.x,approach.z,approach.y),approach.z];
  const guide=graph.route(place(oldEntry),place(first[2]));
  const walkFromVisitor=[oldEntry,...guide.points.map(p=>[p.x,ground(p.x,p.z,.91),p.z])];
  const approachTrip=walk(e,walkFromVisitor);
  assert.ok(approachTrip.meters>83&&Math.abs(approachTrip.meters-guide.lengthTotal)<2);
  const counterTrips=[];
  if(band){
    // The Worker test starts at the stall. Prove both E positions are
    // actually reachable from a published entrance without spawning there.
    const menu=Fabric.ELM_MENU,q=menu.zone;
    for(const side of [-1,1]){
      const end=menu.at(1.58,-.56+1.26*side);
      const route=graph.route(place(oldEntry),place(end));
      assert.ok(route&&route.last<1.6);
      const trip=walk(e,[oldEntry,...route.points.map(p=>[p.x,ground(p.x,p.z,.91),p.z]),end]);
      const [x,y,z]=new Float32Array(e.memory.buffer,e.state_ptr(),3);
      assert.ok(Math.hypot(x-q.x,z-q.z)<menu.mission.targets[0].reach);
      assert.equal(Math.sign((x-q.x)*Math.sin(menu.yaw)+(z-q.z)*Math.cos(menu.yaw)),side);
      assert.ok(e.static_camera_distance(x,y+e.player_eye_height(),z,q.x,q.y,q.z)>.98);
      counterTrips.push({side,...trip});
    }
  }
  const loop=first.concat(last.slice().reverse(),[first[0]]);
  for(const p of [loop,loop.slice().reverse()]){
    const trip=walk(e,p);
    assert.ok(trip.meters>(band?420:345)&&Math.abs(trip.meters-Streets.segments({points:loop}).length)<2);
    trips.push(trip);
  }
  const life=new Life.World(),residents=life.people.filter(p=>laneIds.includes(p.path?.id));
  assert.deepEqual(residents.map(p=>p.id),laneIds.map(id=>id+"-0"));
  life.people=life.people.filter(p=>residents.includes(p)||p.path?.id===visitor.id);
  const olderVisitor=life.people.find(p=>p.path?.id===visitor.id);
  assert.ok(olderVisitor&&olderVisitor.id===visitor.id+"-0");
  life.vehicles=[];life.routes=[];
  const hooks={ground,clear};life.update(0,hooks);
  let browseFrames=0;
  for(let n=1;n<=1200;n++){
    life.update(n/20,hooks,[band?189:-76,1.8,2292]);
    if(olderVisitor.activity==="browse")browseFrames++;
    if(n%10)continue;
    for(const p of life.people){
      const a=p.pose,s=p.profile.height/1.77,g=ground(a.x,a.z,a.y+.3);
      assert.ok(Number.isFinite(g)&&Math.abs(g-a.y)<.052,p.id+" floated over the new street");
      assert.ok(clear(a.x,g+.60*s,a.z,.38*s)&&clear(a.x,g+1.52*s,a.z,.22*s),p.id+" got trapped");
    }
  }
  const minTravel=Math.min(...residents.map(p=>p.routeTravel));
  assert.ok(minTravel>56&&browseFrames>=120,"the old side-alley residents and shop visitor must both complete real trips");
  const key=createHash("sha256").update(Buffer.from(scene.packed.buffer)).digest("hex");
  const manifest={scene:key,source:Audit.SOURCES.buildings.manifest,ids:records.map(r=>r.id)};
  const evidence={scene:key,source:Audit.SOURCES.buildings.evidence,coverage:"partial",records};
  const report=Audit.report({roads:Streets.ROADS,lanes:Fabric.LANES,worldKey:key,manifests:{buildings:manifest},evidence:{buildings:evidence}});
  assert.equal(report.buildings?.status,"incomplete","a strip of lots is not a citywide building census");
  const evidenceFile=process.env[band?"CITY_SHUTTLE_ELM_EAST_EVIDENCE":"CITY_SHUTTLE_ELM_EVIDENCE"];
  t.diagnostic(JSON.stringify({key,loaded,samples,maximumGradeError,meters:trips.reduce((s,r)=>s+r.meters,0),doors:doors.length,masonryProbes,approachTrip,counterTrips,minTravel}));
  if(evidenceFile){
    fs.writeFileSync(evidenceFile,JSON.stringify({scene:key,loaded,
      coverage:"local-only",manifest,evidence,roads:lanes.map(l=>({id:l.id,length:routeKey(l),width:l.width})),
      samples,maximumGradeError,trips,doors,masonryProbes,approachTrip,counterTrips,nativeResidentCount:residents.length,minTravel,olderVisitor:olderVisitor.id,
      browseSeconds:browseFrames/20},null,2)+"\n");
  }
});
}
