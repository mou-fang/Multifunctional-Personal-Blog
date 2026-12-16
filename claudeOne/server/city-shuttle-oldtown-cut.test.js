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
const Audit=require("../js/city-shuttle-city-audit.js");
const asset=fs.readFileSync(path.join(__dirname,"../js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
const wasm=fs.readFileSync(path.join(__dirname,"..",asset));
const noodle=Fabric.LANES.find(l=>l.id==="oldtown-noodle-lane");
const kitchen=Fabric.LANES.find(l=>l.id==="arcade-kitchen-lane");
const grocery=Fabric.LANES.find(l=>l.id==="oldtown-east-grocery-lane");
const lanes=[noodle,kitchen,grocery];
const place=p=>({x:p[0],y:p[1],z:p[2]});
const end=r=>r.points.at(-1);
const key=p=>p.x+","+p.z;
const state=e=>Array.from(new Float32Array(e.memory.buffer,e.state_ptr(),8));
test("oldtown lane geometry replaces the axis entries and supplies the real map, junctions and residents",t=>{
  assert.deepEqual(lanes.map(l=>Math.round(Streets.segments(l).length)),[70,127,28]);
  assert.equal(kitchen.points[5],end(noodle));
  assert.equal(end(kitchen),end(grocery));
  for(const l of lanes){
    assert.equal(Fabric.LANES.filter(f=>f.id===l.id).length,1);
    assert.equal(l.axis,undefined,"do not emit a second axis centerline");
    assert.ok(Math.max(...l.widths)>Math.min(...l.widths)&&Math.max(...l.widths)<4.3);
    assert.equal(Life.WALK_PATHS.find(w=>w.id===l.id).points,l.points);
  }
  const previous=global.Path2D;
  global.Path2D=class{moveTo(){}lineTo(){}rect(){}ellipse(){}closePath(){}addPath(){}};
  t.after(()=>{if(previous)global.Path2D=previous;else delete global.Path2D;});
  let fromMap;
  assert.ok(Maps.create({getContext:()=>({})},{atlas:{attachWorld:x=>{fromMap=x.roads;}}}));
  for(const l of lanes){
    assert.equal(fromMap.filter(r=>r.id===l.id).length,1);
    assert.equal(fromMap.find(r=>r.id===l.id).points,l.points,"the atlas traces the exact path of the re-laid alley");
  }
  const registry=new Atlas.WorldMetadataRegistry();
  registry.setRoads("map",fromMap);
  const oldTownMain={x:-530,y:.08,z:1450};
  const known=new Set(lanes.flatMap(r=>r.points.map(p=>key(place(p)))));
  for(const [start,finish] of [[noodle.points[0],kitchen.points[0]],[noodle.points[0],grocery.points[0]],
    [grocery.points[0],noodle.points[0]],[grocery.points[0],[-530,.08,1450]]]){
    const r=registry.graph("foot").route(place(start),place(finish));
    assert.ok(r&&r.points.length>=9,"approaches and the side of the existing trunk connect in the normal map");
    assert.ok(r.points.some(p=>key(p)===key(place(end(kitchen))))||r.points.some(p=>key(p)===key(place(end(noodle)))));
    assert.ok(r.points.filter(p=>known.has(key(p))).length>=8,"the guide cannot invent a shortcut through a new wall");
  }
  assert.ok(registry.graph("foot").route(oldTownMain,place(noodle.points[0])),"local exits still join the city's public routes");
});
function walking(e,points){
  const a=points[0],b=points[1],firstYaw=Math.atan2(b[0]-a[0],a[2]-b[2]);
  assert.equal(e.reset_player(...a,firstYaw,0),1);
  let traveled=0,steps=0,maxSlip=0;
  for(let i=1;i<points.length;i++){
    let p=state(e),stepsLeft=65*Math.ceil(Math.hypot(points[i][0]-p[0],points[i][2]-p[2])/2.15+3),hit=false;
    do {
      const dx=points[i][0]-p[0],dz=points[i][2]-p[2],d=Math.hypot(dx,dz);
      if(d<.24){maxSlip=Math.max(maxSlip,d);hit=true;break;}
      const desired=Math.atan2(dx,-dz)-p[3],turn=Math.atan2(Math.sin(desired),Math.cos(desired));
      // Turn via the ordinary mouse-input API, never teleport between corners.
      e.player_tick(1/60,Math.abs(turn)<.42?1:0,Math.max(-6,Math.min(6,turn*60/1.7)),0);
      const next=state(e);
      traveled+=Math.hypot(next[0]-p[0],next[2]-p[2]);steps++;p=next;
    } while(--stepsLeft>0);
    assert.ok(hit,"WASM player did not reach "+points[i]+"; actual "+p.slice(0,3));
  }
  return {traveled,steps,maxSlip};
}
test("real WASM feet and both shoulders clear rebuilt oldtown passages in both directions",async()=>{
  const {instance:{exports:e}}=await WebAssembly.instantiate(wasm);
  const village=Scene.build(),ptr=e.scene_buffer(village.objects.length);
  new Float32Array(e.memory.buffer,ptr,village.packed.length).set(village.packed);
  assert.equal(e.scene_commit(village.objects.length),village.objects.length);
  const collar=Scene.PLAYER_SPAWNS.find(p=>p.id==="oldtown-crooked-arcade");
  assert.ok(collar&&e.reset_player(collar.x,collar.y,collar.z,collar.yaw,collar.pitch));
  for(const lane of lanes){
    const site=village.sites.find(s=>s.id==="metro/"+lane.id);
    assert.ok(site&&site.count>0);
    const owner=village.objects.slice(site.start,site.start+site.count);
    assert.equal(owner.filter(o=>o.id.includes("/cut-paving-")).length,(lane.points.length-1)*2);
    assert.equal(owner.some(o=>o.id.includes("-walkable-slab")),false);
    assert.ok(owner.some(o=>o.id.includes("/fixture-0-lamp")),"each existing lane keeps its own real street lighting");
  }
  // This is a true setback, not a paint path through the former bounding box.
  const wing=village.objects.filter(o=>/^metro\/block-oldtown-east-north\/west-home-0-\d+a$/.test(o.id));
  assert.equal(wing.length,8);
  const boundary=wing.map(o=>[o.values[0],o.values[2]]);
  assert.ok(Audit.outline(boundary)?.nonRectangular);
  assert.equal(e.static_space_clear(-435.4,1.49,1363.4,.4),1,"the slanted public cut no longer meets a rectangular wall");
  assert.equal(e.floor_material(-440.25,1363.4,1.3,2),2,"the retired straight path is not an extra material-24 pavement");
  let supported=0,maxGradeError=0;
  for(const lane of lanes){
    const r={points:lane.points,_path:Streets.segments(lane)};
    for(let d=.12;d<r._path.length;d+=.25)for(const side of [0,-.85,.85]){
      const p=Streets.sample(r,d,side),floor=e.floor_height(p.x,p.z,p.y+.34,2);
      const mat=e.floor_material(p.x,p.z,p.y+.34,2);
      assert.ok(Number.isFinite(floor)&&[2,24].includes(mat),lane.id+" has no continuous tread at "+d);
      maxGradeError=Math.max(maxGradeError,Math.abs(floor-p.y));
      for(const [h,radius] of [[.45,.39],[.63,.39],[1.06,.39],[1.54,.24]])
        assert.equal(e.static_space_clear(p.x,floor+h,p.z,radius),1,lane.id+" body clearance at "+d+"/"+side+"/"+h);
      supported++;
    }
  }
  assert.equal(supported,2703);assert.ok(maxGradeError<.026);
  const westToEast=[...kitchen.points,...grocery.points.slice(0,-1).reverse()];
  const westToNorth=[...kitchen.points.slice(0,6),...noodle.points.slice(0,-1).reverse()];
  const trips=[];
  for(const route of [westToEast,westToNorth]){
    const meters=Streets.segments({points:route}).length;
    for(const points of [route,route.slice().reverse()]){
      const travel=walking(e,points);
      assert.ok(travel.traveled>meters-2.0&&travel.traveled<meters+5,"player must actually cover the alley distance");
      assert.equal(e.player_crouched(),0);
      trips.push(travel);
    }
  }
  const life=new Life.World(),worldNames=new Set(lanes.map(r=>r.id));
  life.people=life.people.filter(p=>worldNames.has(p.path?.id));life.vehicles=[];life.routes=[];
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  life.update(0,hooks);
  const count=life.people.length;assert.equal(count,13,"do not remove the district's existing residents");
  for(let i=1;i<=900;i++){
    life.update(i/20,hooks,[-459,1.8,1380]);
    if(i%10)continue;
    for(const p of life.people){
      const a=p.pose,g=hooks.ground(a.x,a.z,a.y+.3);
      const s=p.profile.height/1.77;
      assert.ok(Number.isFinite(g)&&Math.abs(g-a.y)<.051,p.id+" player and NPC use the same real ground");
      assert.ok(hooks.clear(a.x,g+.60*s,a.z,.38*s)&&hooks.clear(a.x,g+1.52*s,a.z,.22*s),p.id+" collides with the new facade");
    }
  }
  const minTravel=Math.min(...life.people.map(p=>p.routeTravel));
  assert.ok(minTravel>41,"no original resident is glued to the new shopfront");
  const output=process.env.CITY_SHUTTLE_ARCADE_EVIDENCE;
  if(output){
    const scene=createHash("sha256").update(Buffer.from(village.packed.buffer)).digest("hex");
    const id="metro/block-oldtown-east-north/west-home";
    const manifest={scene,source:Audit.SOURCES.buildings.manifest,ids:[id]};
    const evidence={scene,source:Audit.SOURCES.buildings.evidence,coverage:"partial",
      records:[{id,firstFloor:boundary,floorY:.36,boundaryRef:wing[0].id}]};
    fs.writeFileSync(output,JSON.stringify({scene,coverage:"local-only",manifest,evidence,supported,maxGradeError,trips,count,minTravel},null,2)+"\n");
  }
});
