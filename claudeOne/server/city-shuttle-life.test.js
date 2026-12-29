const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const Scene=require("../js/city-shuttle-scene.js"),Life=require("../js/city-shuttle-life.js"),Road=require("../js/city-shuttle-streets.js"),Transit=require("../js/city-shuttle-transit.js");
const root=path.resolve(__dirname,".."),asset=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^\"]+\.wasm)"/)[1],wasm=fs.readFileSync(path.join(root,asset));
const Actors=require("../js/city-shuttle-actors.js");
const People=require("../js/city-shuttle-people.js");
const Sky=require("../js/city-shuttle-sky.js"),Geometry=require("../js/city-shuttle-geometry.js");
const Fabric=require("../js/city-shuttle-fabric.js");
async function engine(){const {instance}=await WebAssembly.instantiate(wasm,{}),e=instance.exports,s=Scene.build(),ptr=e.scene_buffer(s.objects.length);new Float32Array(e.memory.buffer,ptr,s.packed.length).set(s.packed);assert.equal(e.scene_commit(s.objects.length),s.objects.length);return e;}

test("a walking resident plants the supporting foot as their body advances",()=>{
  const profile=Actors.PROFILES[0];
  function shoes(travel,time,speed){
    const b=new Geometry.Builder("walk");
    Actors.drawPerson(b,"resident",{x:0,y:0,z:travel,yaw:0},profile,"walk",time,speed,2,travel);
    return [-1,1].map(side=>b.objects.find(o=>o.id.endsWith("shoe-"+side)).values.slice(0,3));
  }
  const early=shoes(.04,.12,.56),later=shoes(.26,.53,.56);
  assert.deepEqual(shoes(.04,42,.56),early,"stationary world time cannot slide a planted foot");
  assert.ok(Math.abs(early[0][2]-later[0][2])<1e-6,"the supporting foot stays in the same world position");
  assert.equal(early[0][1],later[0][1]);
  assert.ok(later[1][1]>early[1][1]+.05,"the advancing foot lifts from the floor");
});

test("the original view's weighted shoes keep the same planted and lifted feet",()=>{
  const data=fs.readFileSync(path.join(root,"libs/city-shuttle-people-20261110/people.data"));
  const pack=People.decode(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength));
  function shoeHeight(travel){
    const b=new Geometry.Builder("walk");b.skinPoses=[];b.skinEye=[0,1,2];
    Actors.drawPerson(b,"resident",{x:0,y:0,z:travel,yaw:0},Actors.PROFILES[0],"walk",.12,.56,2,travel);
    const pose=b.skinPoses[0],mesh=pack.models[pose.outfit];
    const matrices=People.poseMatrices(pose,mesh.rest,new Float32Array(256));
    const vertices=new DataView(mesh.geometry.buffer,mesh.geometry.byteOffset,mesh.geometry.byteLength);
    const sole=[Infinity,Infinity];
    for(let at=0;at<vertices.byteLength;at+=24){
      if(vertices.getUint8(at+10)!==4)continue;
      const bone=vertices.getUint8(at+16),foot=bone===12?0:bone===15?1:-1;
      if(foot<0||vertices.getUint8(at+20)<200)continue;
      let y=0;
      for(let i=0;i<4;i++){
        const k=vertices.getUint8(at+16+i)*16;
        const x=vertices.getInt16(at,true)*2/32767,localY=vertices.getInt16(at+2,true)*2/32767,z=vertices.getInt16(at+4,true)*2/32767;
        y+=(matrices[k+1]*x+matrices[k+5]*localY+matrices[k+9]*z+matrices[k+13])*vertices.getUint8(at+20+i)/255;
      }
      sole[foot]=Math.min(sole[foot],y);
    }
    return sole;
  }
  const early=shoeHeight(.04),later=shoeHeight(.26);
  assert.ok(early[0]>=0&&early[0]<.03,"the original shoe meets the actual ground");
  assert.ok(Math.abs(early[0]-later[0])<.004,"the mesh sole remains planted through the stance phase");
  assert.ok(later[1]>early[1]+.05,"the mesh sole lifts in sync with the advancing ankle");
});

test("every walking corridor has a supported route for a full adult body around street furniture",async()=>{
  const e=await engine();for(const walk of Life.WALK_PATHS){const road={points:walk.points},track=Road.segments(road);for(let distance=.25;distance<track.length;distance+=.35){
    let clear=false;for(const lane of [0,-.47,.47,-.8,.8]){const p=Road.sample(road,distance,lane),floor=e.floor_height(p.x,p.z,p.y+.8,2);if(Number.isFinite(floor)&&Math.abs(floor-p.y)<(walk.followTreads ? .176 : .12)&&e.static_space_clear(p.x,floor+.65,p.z,.41)&&e.static_space_clear(p.x,floor+1.1,p.z,.41)&&e.static_space_clear(p.x,floor+1.55,p.z,.24)){clear=true;break;}}
    assert.ok(clear,`${walk.id}: no body-sized route around the obstacle at ${distance}`);
  }}
});

test("science plaza pedestrians route around the real ICEY staircase and stay visible in both directions",async()=>{
  const e=await engine(),w=new Life.World(),name="science-shops-south";
  const park=w.people.filter(p=>p.path?.id===name);
  assert.equal(park.length,28);
  const path=park[0].path,x0=-545,x1=-482;
  assert.deepEqual([path.points[0],path.points.at(-1)],[[-760,.39,-1039],[-320,.39,-1039]]);
  assert(path.points.length>56,"the narrow bends should be physical curve samples");
  w.routes=[];w.vehicles=[];
  const east=park.filter(p=>p.direction>0).slice(0,3),west=park.filter(p=>p.direction<0).slice(0,3);
  const actors=east.concat(west),going=new Map(actors.map(p=>[p,p.direction])),cleared=new Set();
  w.people=actors;
  for(const [group,start] of [[east,223],[west,path._path.length-167]])group.forEach((p,i)=>{
    p.distance=start-p.direction*i*3.8;
    p.pose=Road.sample(path,p.distance,p.side);
  });
  const camera=[-514,2.1,-1033.55,0,-.06],present=new Set(),
    ground=(x,z,y)=>e.floor_height(x,z,y,2),clear=(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1;
  let probes=0, closest=Infinity, blockedTicks=0;
  for(let j=0;j<=1360;j++){
    w.update(j/16,{ground,clear},camera);
    for(const p of actors){
      const q=p.pose,scale=p.profile.height/1.77;
      assert.equal(p.direction,going.get(p),p.id+" incorrectly doubled back into the crowd");
      const f=ground(q.x,q.z,q.y+.8);
      assert(Math.abs(q.y-f)<.035,p.id+" lost the real pavement");
      assert(q.z>-1040.81,p.id+" entered the travel lane");
      for(const [height,radius] of [[.63,.41],[1.04,.41],[1.54,.24]]){
        assert(clear(q.x,f+height*scale,q.z,radius*scale),p.id+" clipped the station");
        probes++;
      }
      if(q.x>x0&&q.x<x1&&p.blocked)blockedTicks++;
      if(p.direction>0?q.x>x1:q.x<x0)cleared.add(p.id);
      for(const other of actors){
        if(other===p)continue;
        const sep=Math.hypot(q.x-other.pose.x,q.z-other.pose.z);
        assert(sep>=.43*(p.profile.height+other.profile.height)/1.77-.005,"people intersect as they pass");
        closest=Math.min(closest,sep);
      }
    }
    if(j===470){
      const view=w.frame(camera,ground,1.7,true,null,{},(id,pose,profile,mode)=>{
        if(!id.startsWith(name+"-"))return;
        assert(Number.isFinite(pose.x)&&Number.isFinite(profile.height)&&["walk","wait"].includes(mode));
        present.add(id);
      });
      assert.ok(view.metrics.visiblePeople>=6&&view.packed.length>0,"the real street view dropped the actors");
    }
  }
  assert.equal(present.size,6,"the fixed street view lost a resident");
  assert.equal(cleared.size,6,"one direction remained stuck on the staircase approach");
  if(process.env.CS_SCIENCE_WALK_EVIDENCE)fs.writeFileSync(process.env.CS_SCIENCE_WALK_EVIDENCE,JSON.stringify({
    scene:"staged pairs on the actual full WASM world, no synthetic obstacles",
    path:name,duration:85,frames:1361,probes,closest,blockedTicks,visible:[...present],cleared:[...cleared]
  },null,2)+"\n");
});

test("the market apron is a dense walkable neighbourhood with a clear old-tree courtyard",async()=>{
  const s=Scene.build(),e=await engine(),quarter=s.sites.find(p=>p.id==="metro/banyan-lanes");
  const walls=s.objects.slice(quarter.start,quarter.start+quarter.count).filter(o=>/\/parcel-\d+-\d+-\d+-wall$/.test(o.id));
  const [west,east,north,south]=quarter.bounds;
  assert.ok(walls.length>=50,"the former open apron needs actual homes");
  assert.ok(walls.reduce((sum,o)=>sum+4*o.values[3]*o.values[5],0)/((east-west)*(south-north))>.58,"the market neighbourhood still has an oversized empty apron");
  for(let z=1767;z<1783;z+=.4){
    assert.equal(e.static_space_clear(-902.95,2.12,z,.8),1,"the supply alley must admit the flying camera");
    assert.ok(Math.abs(e.floor_height(-902.95,z,2.12,2)-.3775)<.01,"the alley must have continuous ground");
  }
  for(const id of ["square-seat-east-seat","square-seat-south-seat","market-bin-body"]){
    const o=s.objects.find(o=>o.id==="metro/block-oldtown-market-middle/"+id),[x,,z]=o.values;
    assert.equal(e.static_space_clear(x,2.05,z,.20),1,id+" was left inside the new buildings");
  }
});

test("the cafe worker types over the actual keyboard with planted shoes and retained clothing details",()=>{
  const s=Scene.build(),person=new Life.World().people.find(p=>p.id==="axis-cafe-reader");
  const keyboard=s.objects.find(o=>o.id.endsWith("/office-laptop-keyboard")).values;
  const hands=[];
  for(const time of [.05,.23]){
    const b=new Geometry.Builder("office");b.skinPoses=[];b.skinEye=[1023,2,1653];
    Actors.drawPerson(b,"worker",person.pose,person.profile,person.mode,time,0,2,0);
    const pose=b.skinPoses[0];
    for(const hand of b.objects.filter(o=>/hand--?1$/.test(o.id))){
      const [x,y,z]=hand.values;
      assert.ok(Math.abs(x-keyboard[0])<=keyboard[3]+.015&&Math.abs(z-keyboard[2])<keyboard[5],"typing happens outside the keyboard");
      assert.ok(Math.abs(y-keyboard[1])<.035,"hands must meet the keyboard height");
      hands.push(y);
    }
    for(const shoe of b.objects.filter(o=>/sole--?1$/.test(o.id)))assert.ok(Math.abs(shoe.values[1]-shoe.values[4]-person.pose.y)<.025,"the office worker's shoes float above the terrace");
    const accessories=pose.accessories.map(i=>b.objects[i].id);
    assert.ok(accessories.some(id=>id.endsWith("watch-face"))&&accessories.some(id=>id.endsWith("jacket-lapel-0")),"the original mesh pass discards the office clothing");
    assert.equal(pose.outfit,"sleeved");
  }
  assert.notEqual(hands[0],hands[2],"typing must move the hands");
});

test("market neighbours keep walking through the new supply alley and restaurant street",async()=>{
  const e=await engine(),w=new Life.World(),prefixes=["banyan-lanes-side-alley-1-1-","banyan-market-street-"];
  w.routes=[];w.vehicles=[];
  w.people=w.people.filter(p=>prefixes.some(id=>p.id.startsWith(id))||(!p.path&&p.pose.x>-950&&p.pose.x<-720&&p.pose.z>1740&&p.pose.z<1860));
  const walkers=w.people.filter(p=>p.path);
  assert.ok(walkers.some(p=>p.id.startsWith(prefixes[0]))&&walkers.some(p=>p.id.startsWith(prefixes[1])));
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  for(let step=0;step<=900;step++){
    w.update(step*.08,hooks);
    if(step%30===0)for(const p of walkers){
      assert.ok(Math.abs(e.floor_height(p.pose.x,p.pose.z,p.pose.y+.8,2)-p.pose.y)<.10,p.id+" loses its pavement");
      assert.equal(e.static_space_clear(p.pose.x,p.pose.y+1.1,p.pose.z,.32),1,p.id+" walks through a wall or the market furniture");
    }
  }
  for(const p of walkers)assert.ok(p.travel>20,p.id+" never advances through its actual neighbourhood");
});

test("the cat cafe resident keeps solid ears and an attached moving tail in the original mesh pass",()=>{
  const resident=new Life.World().people.find(p=>p.id==="axis-cafe-waiter");
  function draw(time){
    const b=new Geometry.Builder("cat");b.skinPoses=[];b.skinEye=[1024,2,1660];
    Actors.drawPerson(b,"resident",resident.pose,resident.profile,resident.mode,time,0,2,0);
    const pose=b.skinPoses[0],kept=pose.accessories.map(i=>b.objects[i]);
    assert.ok(kept.filter(o=>o.id.includes("cat-ear-")&&o.values[16]===3).length>=8,"the mesh pass hides the volumetric ears");
    const root=kept.find(o=>o.id.endsWith("cat-tail-1")).values;
    assert.ok(Math.hypot(...root.slice(0,3).map((v,i)=>v-pose.joints[i]))<.25,"the tail detaches from the pelvis");
    return kept.find(o=>o.id.endsWith("cat-tail-tip")).values.slice(0,3);
  }
  assert.deepEqual(draw(0),draw(0),"a paused tail must remain still");
  assert.notDeepEqual(draw(0),draw(1),"the live resident must move its tail");
});
test("every dense parcel has pedestrian frontage on all four faces and its new entrances are recessed",async()=>{
  // The grille can be reconstructed at upload. Inspect its actual render
  // position and retain the compact native scene for door collisions.
  const scene=Scene.build({render:true}),e=await engine(),byId=new Map(scene.objects.map(o=>[o.id,o]));
  const segments=[[],[]],paths=[],ground=new Set(Fabric.GROUND_OUTLINES.map(o=>o.id));
  for(const walk of Life.WALK_PATHS){
    if(!walk.people)continue;
    for(let i=1;i<walk.points.length;i++){
      const a=walk.points[i-1],b=walk.points[i];
      if(Math.abs(a[1]-.38)>.20||Math.abs(b[1]-.38)>.20)continue;
      paths.push([a,b]);
      const dx=Math.abs(a[0]-b[0]),dz=Math.abs(a[2]-b[2]);
      const axis=dx>dz*3?0:dz>dx*3?2:-1;
      if(axis<0)continue;
      const cross=2-axis;
      segments[axis/2].push({start:Math.min(a[axis],b[axis]),end:Math.max(a[axis],b[axis]),cross:(a[cross]+b[cross])/2});
    }
  }
  const blocks=scene.sites.filter(site=>site.kind==="urban-village"||site.kind==="infill"||site.kind==="market-quarter");
  let lots=0,entries=0,sideKits=0;
  for(const block of blocks){
    const walls=scene.objects.slice(block.start,block.start+block.count).filter(o=>/\/(?:\w+-|shijing-wellback-|dieyan-lanes-[a-z-]+-)?parcel-\d+-\d+-\d+-wall$/.test(o.id));
    for(const wall of walls){
      const [x,,z,w,,d]=wall.values,stem=wall.id.slice(0,-5);
      const faces=[[0,x-w,x+w,z-d,-1],[0,x-w,x+w,z+d,1],[1,z-d,z+d,x-w,-1],[1,z-d,z+d,x+w,1]];
      // On a surveyed dogleg the upper-storey box is a setback, not
      // the street wall. In the frame of each ground-floor threshold,
      // require an occupied, locally parallel route crossing its normal.
      if(ground.delete(stem)){
        for(const sign of [-1,1])for(const type of ["frontage","side"]){
          const sill=byId.get(stem+"-"+type+"-"+sign+"-threshold");
          assert.ok(sill,stem+" lacks its measured first-floor doorway");
          const [tx,,tz,sw,,sd,yaw]=sill.values;
          const [nx,nz,depth]=type==="side"?[Math.cos(yaw)*sign,-Math.sin(yaw)*sign,sw]:[0,sign,sd];
          const tangent=p=>-(p[0]-tx)*nz+(p[2]-tz)*nx;
          const normal=p=>(p[0]-tx)*nx+(p[2]-tz)*nz-depth;
          assert.ok(paths.some(([a,b])=>{
            const ta=tangent(a),tb=tangent(b),span=tb-ta;
            if(ta*tb>0||Math.abs(span)<=3)return false;
            const na=normal(a),delta=normal(b)-na,gap=na-delta*ta/span;
            return Math.abs(span)>3*Math.abs(delta)&&gap>.38&&gap<=8;
          }),sill.id+" does not face a walkable resident route");
        }
      }else for(const [axis,from,to,edge,sign] of faces){
        const hasWalk=segments[axis].some(s=>{
          const gap=(s.cross-edge)*sign;
          return gap>.38&&gap<=8&&Math.min(s.end,to)-Math.max(s.start,from)>Math.min(3,(to-from)*.26);
        });
        assert.ok(hasWalk,`${stem} has no parallel walking route outside ${edge}`);
      }
      if(block.kind!=="infill"){
        for(const side of [-1,1]){
          const kit=byId.get(stem+"-side-kit-"+side+"-air-cabinet")||byId.get(stem+"-side-kit-"+side+"-grille");
          assert.ok(kit,stem+" lacks hardware on a side facade");
          const offset=(kit.values[0]-x)*side-w;
          assert.ok(offset>0&&offset<.45&&kit.values[1]>7.4,kit.id+" must be fixed to the wall above the alley");
          sideKits++;
        }
      }
      const thresholdNames=block.kind==="infill"?["-side--1-threshold","-side-1-threshold"]:
        ["-rear-entry-threshold"].filter(()=>!byId.has(stem+"-utility-sign--1"));
      for(const name of thresholdNames){
        const threshold=byId.get(stem+name);
        assert.ok(threshold,stem+name+" is missing");
        const [tx,y,tz,,h]=threshold.values;
        assert.ok(Math.abs(e.floor_height(tx,tz,1.14,.99)-y-h)<.012,stem+name+" has no supported sill");
        assert.equal(e.static_space_clear(tx,1.60,tz,.20),1,stem+name+" is painted on a solid wall");
        entries++;
      }
      lots++;
    }
  }
  assert.deepEqual([...ground],[],"a surveyed parcel was omitted from the frontage check");
  assert.equal(lots,1897);
  assert.equal(entries,2364);
  assert.equal(sideKits,2854);
});
test("residents cross both village streets and keep clear of the actual traffic",async()=>{
  const e=await engine(),world=new Life.World();
  const crossings=[
    {id:"dieyan-lanes-tiles-crossing",axis:"z",near:1189.7,far:1210.3},
    {id:"dieyan-lanes-flower-market-crossing",axis:"x",near:814.7,far:835.3}
  ];
  world.people=world.people.filter(person=>crossings.some(path=>person.id.startsWith(path.id+"-")));
  assert.equal(world.people.length,15);
  const seen=new Map(world.people.map(person=>{
    const crossing=crossings.find(path=>person.id.startsWith(path.id+"-"));
    return [person.id,{...crossing,before:false,after:false,road:false}];
  }));
  world.routes=world.routes.filter(route=>route.id.startsWith("city-link-"));
  world.vehicles=world.vehicles.filter(vehicle=>world.routes.includes(vehicle.route));
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  let waited=false,yielded=false;
  const stopped=new Map();
  for(let step=0;step<=6000;step++){
    world.update(step*.1,hooks);
    for(const person of world.people){
      const crossing=seen.get(person.id),position=person.pose[crossing.axis];
      crossing.before||=position<crossing.near;
      crossing.after||=position>crossing.far;
      crossing.road||=position>crossing.near+2&&position<crossing.far-2&&Math.abs(person.pose.y-.27)<.02;
      waited||=!!person.blocked&&(position<crossing.near||position>crossing.far);
      crossing.still=crossing.distance===person.distance?(crossing.still||0)+1:0;
      crossing.distance=person.distance;
      assert.ok(crossing.still<450,person.id+" blocked around the corner or at a turnaround");
      if(crossing.last)assert.ok(Math.hypot(person.pose.x-crossing.last.x,person.pose.z-crossing.last.z)<.20,
        person.id+" jumps to another lane at a corner");
      crossing.last=person.pose;
      crossing.onStreet=position>=crossing.near&&position<=crossing.far?(crossing.onStreet||0)+1:0;
      assert.ok(crossing.onStreet<450,person.id+" cannot get through the waiting queue at the far curb");
    }
    for(const vehicle of world.vehicles){
      const pose=Road.sample(vehicle.route,vehicle.distance,vehicle.route.lane);
      if(pose.x<790||pose.x>846||pose.z<1186||pose.z>1382)continue;
      const holding=vehicle.speed<.4&&world.occupiedCrossings.size>0;
      yielded||=holding;
      stopped.set(vehicle,holding?(stopped.get(vehicle)||0)+1:0);
      assert.ok(stopped.get(vehicle)<450,vehicle.id+" never leaves a crossing queue");
      for(const person of world.people){
        const x=person.pose.x-pose.x,z=person.pose.z-pose.z;
        const sin=Math.sin(pose.yaw),cos=Math.cos(pose.yaw);
        assert.ok(Math.abs(x*cos-z*sin)>=1.52||Math.abs(z*cos+x*sin)>=vehicle.length/2+.25,
          person.id+" overlaps "+vehicle.id);
      }
    }
  }
  for(const [id,path] of seen)assert.ok(path.before&&path.road&&path.after,id+" never crosses the actual road");
  assert.ok(waited&&yielded,"the crossings must exercise both curb waits and vehicle yielding");
});
test("the same pedestrians cross the new ground-floor utility passages in both directions",async()=>{
  const e=await engine(),world=new Life.World();
  const ids=["rongqiao-washroom","loom-cycle-passage","ferry-meter-passage"];
  const rooms=Scene.PASSAGES.filter(p=>ids.includes(p.id));
  assert.equal(rooms.length,ids.length);
  world.people=world.people.filter(p=>ids.some(id=>p.id.startsWith(id+"-walk-")));
  world.routes=[];world.vehicles=[];
  assert.equal(world.people.length,ids.length*2);
  const ends=new Map(world.people.map(p=>[p.id,{north:false,south:false}]));
  for(let step=0;step<=800;step++){
    world.update(step*.10,{ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1});
    for(const person of world.people){
      const room=rooms.find(r=>person.id.startsWith(r.id+"-walk-")),record=ends.get(person.id);
      if(person.pose.z<room.points[0][2]+.40)record.north=true;
      if(person.pose.z>room.points[1][2]-.40)record.south=true;
    }
  }
  for(const [id,record] of ends)assert.ok(record.north&&record.south,id+" never crossed both thresholds");
});
test("residents cross the market in both axes and take the school street crossing",async()=>{
  const e=await engine(),world=new Life.World();
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  const gates=[
    {id:"nancang-market-through",axis:"x",low:-940,high:-790},
    {id:"nancang-market-square",axis:"z",low:1596,high:1738},
    {id:"nancang-spine",axis:"z",low:1943,high:1957}
  ];
  world.people=world.people.filter(p=>p.id.startsWith("nancang-")||p.id.startsWith("oldtown-stall-"));
  const routes=gates.map(gate=>({gate,walkers:world.people.filter(p=>p.id.startsWith(gate.id+"-")).map(person=>({person,sides:0}))}));
  world.update(0,hooks);
  for(let step=1;step<=2800;step++){
    world.update(step*.12,hooks);
    for(const {gate,walkers} of routes)for(const walker of walkers){
      const along=walker.person.pose[gate.axis];
      if(along<gate.low)walker.sides|=1;
      if(along>gate.high)walker.sides|=2;
    }
  }
  for(const {gate,walkers} of routes){
    assert.ok(walkers.filter(walker=>walker.sides===3).length>=2,gate.id+" did not carry residents through both ends");
  }
});
test("residents turn from their alleys into all the side rooms, use the facility and return",async()=>{
  const e=await engine(),world=new Life.World();
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  const visits=new Map(Fabric.SIDE_ROOMS.map(room=>[room.id+"-visit-0",{room,usedFor:0,returned:false}]));
  assert.equal(visits.size,34);
  world.people=world.people.filter(person=>visits.has(person.id)||Fabric.SIDE_ROOMS.some(room=>
    Math.abs(room.x-person.pose.x)<11&&Math.abs(room.z-person.pose.z)<16));
  world.update(0,hooks);
  let waterStarted=false,waterStopped=false;
  for(let step=1;step<=1200;step++){
    world.update(step*.1,hooks);
    for(const person of world.people){
      const visit=visits.get(person.id);
      if(!visit)continue;
      const {room}=visit,depth=(room.x-person.pose.x)*room.side;
      if(person.activity&&depth>1){
        assert.equal(person.activity,person.path.visit.mode);
        assert.equal(person.movingSpeed,0);
        assert.ok(Math.abs(person.pose.z-room.z)<.06,person.id+" must face the station from its centreline");
        visit.usedFor+=.1;
      }
      if(visit.usedFor>0&&depth<-.60)visit.returned=true;
      if(room.id==="nancang-water-bay"&&(!waterStarted&&person.activity||waterStarted&&!waterStopped&&visit.returned)){
        const camera=[room.lane,2.16,room.z,-room.side*Math.PI/2,0,0];
        const frame=world.frame(camera,hooks.ground,1.7,true),tap=person.id+"-tap";
        assert.equal(frame.objects.some(object=>object.id==="living/"+tap+"/stream"),!waterStarted);
        assert.equal(frame.audio.some(sound=>sound.id===tap&&sound.kind==="water"),!waterStarted);
        if(waterStarted)waterStopped=true;
        else waterStarted=true;
      }
    }
  }
  for(const [id,visit] of visits)assert.ok(visit.usedFor>2&&visit.returned,id+" did not use the room and return to the alley");
  assert.ok(waterStarted&&waterStopped);
});
test("the passages between adjacent blocks have physical paving, drainage, services and walkers",async()=>{
  // Visual drains retain their original names in the expanded view.
  // Use the independently loaded compact packet for native footing.
  const scene=Scene.build({render:true}),e=await engine(),objects=new Map(scene.objects.map(o=>[o.id,o]));
  const owners=new Map();
  for(const o of scene.objects){
    const name=o.id.split("/").at(-1),lane=name.replace(/-(walkable-slab|relaid-1-a)$/,"");
    if(lane!==name)owners.set(lane,o.owner);
  }
  const sites=new Map(scene.sites.map(s=>[s.id,s]));
  const walks=new Set(Life.WALK_PATHS.map(w=>w.id));
  const sideLanes=Fabric.LANES.filter(lane=>lane.kind==="side");
  assert.ok(sideLanes.length>800);
  for(const lane of sideLanes){
    const site=sites.get(owners.get(lane.id));
    assert.ok(site,lane.id+" lacks a named pavement");
    const prefix=site.id+"/"+lane.id;
    function part(suffix){
      const o=objects.get(prefix+"-"+suffix);
      assert.ok(o&&o.owner===site.id,lane.id+" lacks "+suffix);
      return o.values;
    }
    part("inspection-grate");part("wall-junction-box");
    if(lane.sections){
      const last=lane.sections.length-1,points=lane.points;
      assert.equal(points.length,last+3);
      assert.ok(points[1][1]>points[0][1]&&points.at(-2)[1]>points.at(-1)[1],lane.id+" has no approach ramps");
      for(let i=1;i<points.length;i++){
        const entry=i===1||i===points.length-1;
        const surface=entry?"entry-"+(i===1?0:last):"relaid-"+(i-1);
        for(const face of ["a","b"]){
          const v=part(surface+"-"+face);
          assert.deepEqual([v[12],v[16],v[17]],[24,3,1],lane.id+" panel does not provide a solid tile surface");
        }
        if(!entry)for(const side of [-1,1]){
          const v=part("gutter-"+side+"-"+(i-1)),edge=side<0?"left":"right";
          const [a,b]=[lane.sections[i-2],lane.sections[i-1]];
          assert.equal(v[10],21);
          const inset=side*((a[edge]+b[edge])/2-v[0]);
          assert.ok(Math.abs(inset-.195)<.012&&Math.abs(v[2]-(a.z+b.z)/2)<.01,
            lane.id+" drainage is not on the edge of its pavement section");
        }
        const a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
        // Sample each physical deck and both ramps, rather than the old
        // straight-line chord. The native floor may include the overlapping
        // court slab at a ramp foot, but must match its authored grade.
        for(const f of [.1,.5,.9])for(const shoulder of [-.9,0,.9]){
          const x=a[0]+dx*f+shoulder*dz/length,z=a[2]+dz*f-shoulder*dx/length,y=a[1]+(b[1]-a[1])*f;
          assert.equal(e.floor_material(x,z,y+.34,1),24,lane.id+" lacks physical tile on section "+i);
          assert.ok(Math.abs(e.floor_height(x,z,y+.34,1)-y)<.012,lane.id+" wrong floor height on section "+i);
        }
      }
    }else if(lane.bays){
      // Shidong courts and the Shijing dye, well, herb, oil and tile yards also turn at the end piers.
      const extra=/^(loom-court|nancang)-/.test(lane.id)||lane.id==="banyan-lanes-side-alley-2-5";
      assert.equal(lane.bays.length,/^(shidong-(north|south)|shijing-east|shijing-wai-(herbs|mill|tiles|well))-/.test(lane.id)?9:extra?7:5);
      const cabinet=part("wall-junction-box"),central=lane.bays[(lane.bays.length-1)/2];
      const service=central.left>lane.cross?central.right-.076:central.left+.076;
      assert.ok(Math.abs(service-cabinet[0])<.001&&Math.abs(cabinet[2]-(central.from+central.to)/2)<.001);
      for(const [i,bay] of lane.bays.entries()){
        const slab=part("walkable-slab"+(i?"-"+i:""));
        assert.deepEqual([slab[10],slab[16],slab[17]],[24,0,1]);
        assert.ok(Math.abs(slab[0]-slab[3]-bay.left+.006)<.001&&Math.abs(slab[0]+slab[3]-bay.right-.006)<.001);
        assert.ok(slab[2]-slab[5]<bay.from&&slab[2]+slab[5]>bay.to);
        for(const sign of [-1,1]){
          const edge=sign<0?bay.left:bay.right,v=part("gutter-"+sign+"-"+i);
          assert.equal(v[10],21);
          assert.ok(Math.abs(v[0]-edge+sign*.19)<.001);
          if(i){
            const prev=part("gutter-"+sign+"-"+(i-1));
            assert.ok(Math.abs(prev[2]+prev[5]-v[2]+v[5])<.001);
            if(Math.abs(v[0]-prev[0])>.1){
              const across=part("gutter-return-"+i);
              assert.ok(Math.abs(across[2]-v[2]+v[5])<.001);
              assert.ok([prev,v].every(end=>Math.abs(end[0]-across[0])<across[3]));
            }
          }
        }
        if(i)assert.equal(part("gutter-return-"+i)[10],21);
        for(const f of [.1,.5,.9])for(const x of [bay.left+.48,(bay.left+bay.right)*.5,bay.right-.48]){
          const z=bay.from+(bay.to-bay.from)*f;
          assert.equal(e.floor_material(x,z,1.1,1),24,lane.id+" lacks physical tile in bay "+i);
          assert.ok(Math.abs(e.floor_height(x,z,1.1,1)-.3775)<.001,lane.id+" missing bay floor "+i);
        }
      }
    }else{
      for(const suffix of ["walkable-slab","gutter--1","gutter-1"])part(suffix);
      for(const fraction of [.1,.5,.9]){
        const along=lane.start+(lane.end-lane.start)*fraction;
        const [x,z]=lane.axis==="z"?[lane.cross,along]:[along,lane.cross];
        assert.equal(e.floor_material(x,z,1.1+(lane.elevation||0),1),24,lane.id+" lacks a physical pedestrian surface");
      }
    }
    if(site.kind!=="urban-village"||lane.width<5.5)assert.ok(walks.has(lane.walkId||lane.id),lane.id+" has no resident route");
  }
  for(const vendor of Fabric.VENDORS){
    assert.ok(Math.abs(e.floor_height(vendor.x,vendor.z,vendor.y+.7,1)-vendor.y)<.01,vendor.id+" has no floor");
    assert.equal(e.static_space_clear(vendor.x,vendor.y+.80,vendor.z,.38),1,vendor.id+" intersects the shop equipment");
  }
});

test("stone-channel residents use the switchback stairs, bridge and three street levels",async()=>{
  const e=await engine(),world=new Life.World();
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  world.people=world.people.filter(p=>p.id.startsWith("shiqu-")||p.id.startsWith("shijing-east-")&&p.pose.z>1549);
  world.routes=[];world.vehicles=[];
  world.update(0,hooks);
  const across=new Map(),market=new Map();
  for(let i=1;i<=3600;i++){
    world.update(i*.10,hooks,[680,31,1688,0,0]);
    for(const p of world.people){
      const {x,y,z}=p.pose;
      if(p.id.startsWith("shiqu-flower-bridge-")){
        let seen=across.get(p.id)||0;
        if(z<1613&&y<.55)seen|=1;
        if(z>1617&&z<1643&&y>6.0)seen|=2;
        if(z>1647.6&&y<.55)seen|=4;
        across.set(p.id,seen);
      }
      if(p.id.startsWith("shiqu-stone-market-")){
        let levels=market.get(p.id)||0;
        if(x<649&&y<.55)levels|=1;
        if(x>655&&x<724&&Math.abs(y-2.29)<.06)levels|=2;
        if(x>731&&x<798&&Math.abs(y-4.20)<.06)levels|=4;
        market.set(p.id,levels);
      }
    }
  }
  assert.ok([...across.values()].filter(p=>p===7).length>=3,"multiple people need to reach both ground entrances via the deck");
  assert.ok([...market.values()].some(p=>p===7),"one person must personally use all three market landings");
  const child=world.people.find(p=>p.id.startsWith("shiqu-flower-bridge-")&&p.profile.child);
  assert.ok(child&&child.routeTravel>25,"a shorter resident must climb the risers without reversing at the same tread");
  const profile=Actors.PROFILES[0],scale=profile.height/1.77,x=652.85,z=1695.55;
  const floor=hooks.ground(x,z,2.50),pose={x,y:floor-.014*scale,z,yaw:Math.PI/2,footGround:hooks.ground};
  let differentTreads=false;
  for(let i=0;i<10;i++){
    const b=new Geometry.Builder("stair");
    Actors.drawPerson(b,"resident",pose,profile,"walk",0,1,3,i*.13);
    const contact=[-1,1].map(side=>{
      const v=b.objects.find(o=>o.id.endsWith("sole-"+side)).values,base=hooks.ground(v[0],v[2],2.50);
      assert.ok(v[1]-v[4]>base-.014,"each shoe follows the actual tread below it");
      return base;
    });
    differentTreads||=Math.abs(contact[0]-contact[1])>.11;
  }
  assert.ok(differentTreads,"walking poses must include feet on two different treads");
});

test("Shijing residents cross into Litchi, visit the standpipe and pass under the two overbuilds",async()=>{
  const e=await engine(),w=new Life.World();
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  w.people=w.people.filter(p=>p.id.startsWith("shijing-wai-litchi-crossing")||p.id.startsWith("shijing-wai-mill-standpipe")||p.id.startsWith("shijing-wai-mill-side-alley-3-0-"));
  w.update(0,hooks);
  const residents=w.people.filter(p=>p.id.includes("-litchi-crossing"));
  const seen=new Set(),wash=w.people.find(p=>p.id.includes("-standpipe"));
  const walker=w.people.find(p=>p.id.startsWith("shijing-wai-mill-side-alley-3-0-"));
  const under=[new Set(),new Set()];
  let crossed=false,washed=false,returned=false;
  for(let step=1;step<=960;step++){
    w.update(step/10,hooks);
    for(const p of residents){
      if(p.pose.z<2155)seen.add(p.id);
      if(p.pose.z>2185.5&&seen.has(p.id))crossed=true;
    }
    if(wash.activity==="wash"){
      const tap=w.frame([wash.pose.x,2.2,wash.pose.z-2,Math.PI,0],hooks.ground).audio.find(s=>s.id===wash.id+"-tap");
      assert.ok(tap,"water is emitted at the wall-mounted faucet");
      washed=true;
    }
    if(washed&&wash.activity!=="wash"&&wash.pose.z<1742.0)returned=true;
    [1750.92,1764.62].forEach((z,i)=>{
      if(Math.abs(walker.pose.z-z)<.5&&walker.movingSpeed>.5)under[i].add(walker.direction);
    });
    if(crossed&&returned&&under.every(directions=>directions.size===2))break;
  }
  assert.ok(crossed,"the same resident has to walk across the road and into the north gate");
  assert.ok(washed&&returned,"a resident approaches the standpipe, washes and walks back into the market");
  assert.ok(under.every(directions=>directions.size===2),"the same walker passes under both dwellings in both directions");
});
test("parallel infill rows have continuous frontage walks on both sides and residents turn into them",async()=>{
  const courts=Fabric.LANES.filter(lane=>lane.kind==="court");
  assert.ok(courts.length>=38);
  const scene=Scene.build(),e=await engine(),byId=new Map(scene.objects.map(o=>[o.id,o]));
  const walks=new Map(Life.WALK_PATHS.map(w=>[w.id,w]));
  for(const court of courts){
    const site=scene.sites.find(s=>["infill","market-quarter"].includes(s.kind)&&court.id.startsWith(s.id.slice(6)+"-court-"));
    assert.ok(site,court.id);
    const prefix=site.id+"/"+court.id;
    for(const side of [-1,1]){
      const pavement=byId.get(prefix+"-walk-"+side);
      const route=walks.get(court.id+(side<0?"-north":"-south"));
      assert.ok(pavement&&route?.people>0,court.id+" has an empty frontage");
      const z=pavement.values[2];
      for(const t of [.07,.31,.53,.79,.91]){
        const x=court.start+(court.end-court.start)*t;
        assert.ok(Math.abs(e.floor_height(x,z,1.15,1.05)-.35)<.09,court.id+" is missing a supported sidewalk at "+x);
      }
    }
  }
  const doors=scene.objects.filter(o=>o.id.endsWith("-glazed-doors")&&o.id.includes("-frontage-"));
  assert.equal(doors.length,940);
  for(const door of doors){
    const threshold=byId.get(door.id.replace("-glazed-doors","-threshold"));
    const [x,,z]=threshold.values;
    assert.ok(e.static_space_clear(x,1.42,z,.23),door.id+" has no actual recess");
    assert.ok(Math.abs(e.floor_height(x,z,1.3,1.2)-.398)<.004,door.id+" lacks a threshold");
    assert.equal(e.static_space_clear(door.values[0]+.24,1.42,door.values[2],.07),0,door.id+" loses physical glass");
  }
  const corners=Fabric.WALK_PATHS.filter(w=>w.id.includes("-side-alley-")&&w.points.length>2);
  assert.ok(corners.length>=700);
  const selected=corners.find(w=>w.id==="oldtown-courts-side-alley-1-0");
  const road=Fabric.LANES.find(l=>l.id===selected.id);
  assert.ok(selected.miterOffset);
  assert.equal(selected.points.length,6+road.sections.length);
  assert.deepEqual(selected.points.slice(3,-3),road.points.slice(1,-1));
  const w=new Life.World(),walker=w.people.find(p=>p.id===selected.id+"-0");
  assert.ok(walker);
  w.people=[walker];
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  const x0=selected.points[2][0],midZ=selected.points[2][2],bend=road.sections[2];
  assert.ok(Math.abs(bend.x-x0)>4);
  let street=false,alley=false;
  for(let i=0;i<700;i++){
    w.update(i*.12,hooks);
    const p=walker.pose;
    street||=Math.abs(p.x-x0)>2.3&&Math.abs(p.z-midZ)<1.5;
    alley||=Math.hypot(p.x-bend.x,p.z-bend.z)<1.1;
  }
  assert.ok(street&&alley,"a single resident should use the turn between street and side alley");
});
test("residents cross each roof bridge and reach the slabs at both ends",async()=>{
  const routes=Fabric.WALK_PATHS.filter(w=>w.id.endsWith("-roof-link-walk"));
  assert.equal(routes.length,5);
  const e=await engine(),w=new Life.World();
  const seen=new Map(routes.map(r=>[r.id+"-0",{route:r,west:false,east:false}]));
  const laundry=Fabric.EAVES_WALKS.find(route=>route.id==="dieyan-lanes-roof-bridge");
  for(let i=0;i<2;i++)seen.set(laundry.id+"-"+i,{route:laundry,west:false,east:false});
  w.people=w.people.filter(p=>seen.has(p.id));
  assert.equal(w.people.length,routes.length+2);
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  for(let i=0;i<420;i++){
    w.update(i*.1,hooks);
    for(const p of w.people){
      const result=seen.get(p.id),points=result.route.points;
      result.west||=p.pose.x<points[1][0]-.60&&Math.abs(p.pose.y-points[0][1])<.1;
      result.east||=p.pose.x>points[2][0]+.60&&Math.abs(p.pose.y-points[3][1])<.1;
    }
  }
  for(const result of seen.values())assert.ok(result.west&&result.east,result.route.id+" does not connect the two roofs");
});
test("residents use the stairs and the elevated walkway in every village",async()=>{
  const e=await engine(),w=new Life.World();
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  const terraces=Fabric.WALK_PATHS.filter(p=>p.id.endsWith("-terrace"));
  assert.equal(terraces.length,6);
  const actors=new Map(terraces.map(route=>[route.id+"-0",{route,west:false,bridge:false,east:false}]));
  w.people=w.people.filter(p=>actors.has(p.id));
  w.update(0,hooks);
  for(let step=1;step<=1650;step++){
    w.update(step*.1,hooks);
    for(const person of w.people){
      const data=actors.get(person.id),points=data.route.points,p=person.pose;
      // Level approach and landing points can precede the crossing.
      const crossing=points.findIndex(([x,y,z],i)=>points[i+1]?.[0]>x+1.6&&
        y>4&&y===points[i+1][1]&&z===points[i+1][2]);
      assert.ok(crossing>0,data.route.id);
      const [x0,y,z]=points[crossing],x1=points[crossing+1][0];
      if(p.z<points[0][2]+1.1&&p.y<.82)data.west=true;
      if(p.x>x0+.8&&p.x<x1-.8&&Math.abs(p.y-y)<.09&&Math.abs(p.z-z)<.53)data.bridge=true;
      if(p.z>points.at(-1)[2]-1.1&&p.y<.82)data.east=true;
    }
  }
  for(const [id,walk] of actors)assert.ok(walk.west&&walk.bridge&&walk.east,id+" must reach both lower lanes through the upper walkway");
});
test("residents step from all six covered galleries onto the drying decks, hang linen and return",async()=>{
  const e=await engine(),world=new Life.World();
  const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  const routes=Fabric.WALK_PATHS.filter(route=>route.id.endsWith("-drying-deck-walk"));
  assert.equal(routes.length,6);
  const visits=new Map(routes.map(route=>[route.id+"-0",{route,used:0,returned:false}]));
  world.people=world.people.filter(person=>visits.has(person.id)||person.id.endsWith("-terrace-0"));
  world.update(0,hooks);
  let towelShown=false,towelRemoved=false;
  for(let step=1;step<=1500;step++){
    world.update(step*.1,hooks);
    for(const person of world.people){
      const visit=visits.get(person.id);
      if(!visit)continue;
      if(person.activity==="hang"){
        const [x,y,z]=visit.route.points.at(-1);
        assert.ok(Math.hypot(person.pose.x-x,person.pose.y-y,person.pose.z-z)<.08,person.id+" is away from its clothesline");
        visit.used+=.1;
      }
      if(visit.used>0&&person.pose.z<visit.route.points[1][2]+.2)visit.returned=true;
      if(person.id!=="nancang-gallery-drying-deck-walk-0")continue;
      const showing=!towelShown&&person.activity==="hang",leaving=towelShown&&!towelRemoved&&visit.returned;
      if(showing||leaving){
        const spawn=Scene.SPAWNS.find(p=>p.id==="nancang-gallery-drying-deck");
        const frame=world.frame([spawn.x,spawn.y,spawn.z,spawn.yaw,spawn.pitch,0],hooks.ground,1.7,true);
        const pieces=frame.objects.flatMap((o,i)=>o.owner==="living/person-"+person.id&&/hanging-towel-[0-2]$/.test(o.id)?[i]:[]);
        assert.equal(pieces.length,showing?3:0);
        if(showing)assert.ok(frame.people.some(pose=>pieces.every(i=>pose.accessories.includes(i))));
        if(showing)towelShown=true;
        else towelRemoved=true;
      }
    }
  }
  for(const [id,visit] of visits)assert.ok(visit.used>4&&visit.returned,id+" never used the deck and returned");
  assert.ok(towelShown&&towelRemoved);
});
test("scheduling distant residents preserves walking time and near-camera movement",async()=>{
  const e=await engine(),hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
  function resident(){
    const w=new Life.World();
    w.people=w.people.filter(p=>p.id==="rongqiao-cross-3");
    w.update(0,hooks);
    return w;
  }
  const reference=resident(),near=resident(),far=resident(),p=near.people[0].pose;
  const nearby=[p.x,p.y+3,p.z],distant=[p.x+1200,p.y+3,p.z];
  for(let i=1;i<=90;i++){
    const time=i/60;
    reference.update(time,hooks);near.update(time,hooks,nearby);far.update(time,hooks,distant);
  }
  assert.deepEqual(near.people[0].pose,reference.people[0].pose);
  assert.ok(far.people[0].routeTravel>1);
  assert.ok(Math.abs(far.people[0].routeTravel-reference.people[0].routeTravel)<.13);
});
test("the child stays on the moving swing seat with hands aligned to the suspension chains",()=>{
  const w=new Life.World();
  for(const time of [0,.63,1.15,2.19,3.12]){
    w.update(time);
    const f=w.frame([-2330,2.15,-309,-.29,-.055,0]);
    const part=suffix=>f.objects.find(o=>o.id==="living/park-swing/"+suffix).values;
    const seat=part("seat"),pelvis=part("swing-child-pelvis");
    const y=pelvis[1]-seat[1],z=pelvis[2]-seat[2],normal=[Math.cos(seat[24]),Math.sin(seat[24])];
    assert.ok(Math.abs(y*normal[0]+z*normal[1]-pelvis[4]-seat[4])<.008,"the seat supports the child at every swing angle");
    for(const side of [-1,1]){
      const hand=part("swing-child-hand-"+side);
      assert.ok(Math.abs(hand[0]-seat[0]-side*.27)<.009,"hands should reach the chain");
    }
  }
});
test("city traffic and elevated routes have physical clearance, including ramp junctions",async()=>{
  const e=await engine(),w=new Life.World();for(const route of w.routes)for(let d=1;d<route._path.length;d+=3){const p=Road.sample(route,d,route.lane);assert.equal(e.is_space_clear(p.x,p.y+1.5,p.z,.9),1,route.id+" intersects a building or barrier at "+p.x+","+p.z);}
});

test("complete bus footprints are on physical roads at bends, ramp merges and bridge transitions",async()=>{
  const e=await engine(),w=new Life.World();for(const route of w.routes)for(let d=1;d<route._path.length;d+=2){const p=Road.sample(route,d,route.lane),sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
    for(const x of [-1.15,1.15])for(const z of [-4.3,4.3]){const px=p.x+x*cos+z*sin*Math.cos(p.pitch),pz=p.z-x*sin+z*cos*Math.cos(p.pitch),expected=p.y+.19-z*Math.sin(p.pitch),floor=e.floor_height(px,pz,expected+.6,2),material=e.floor_material(px,pz,expected+.6,2);
      assert.ok(Number.isFinite(floor)&&Math.abs(floor-expected)<.28&&[2,5,11].includes(material),`${route.id}: wheel leaves the actual road at ${px},${pz}; material ${material}, height ${floor}`);
      assert.equal(e.static_space_clear(px,expected+1.4,pz,.1),1,`${route.id}: body corner intersects scenery at ${px},${pz}`);
    }
  }
});

test("moving pedestrians keep body clearance and separation while continuing through real streets",async()=>{
  const e=await engine(),w=new Life.World(),hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};w.update(0,hooks);
  for(let step=1;step<=1200;step++){w.update(step/30,hooks);if(step%30)continue;for(const p of w.people.filter(p=>p.path)){const s=p.profile.height/1.77,f=e.floor_height(p.pose.x,p.pose.z,p.pose.y+.8,2);assert.ok(Number.isFinite(f)&&Math.abs(f-p.pose.y)<.04,p.id+" loses ground support");assert.equal(e.static_space_clear(p.pose.x,f+.63*s,p.pose.z,(p.mode==="cycle"?.60:.41)*s),1,p.id+" clips scenery with the real body");assert.equal(e.static_space_clear(p.pose.x,f+1.54*s,p.pose.z,.24*s),1,p.id+" clips scenery with the head");
      for(const q of w.people){if(q===p||Math.abs(q.pose.y-p.pose.y)>1.1)continue;const min=(p.mode==="cycle"?.85:.43*s)+(q.mode==="cycle"?.85:.43*q.profile.height/1.77);assert.ok(Math.hypot(q.pose.x-p.pose.x,q.pose.z-p.pose.z)>=min-.005,p.id+" walks through "+q.id);}
    }}
  for(const p of w.people.filter(p=>p.path))assert.ok(p.routeTravel>2,p.id+" is permanently frozen or only shuffling instead of progressing along its street");
});
test("parked vehicles occupy real open space, and children ride as passengers rather than drivers",async()=>{
  const e=await engine(),w=new Life.World();for(const p of Life.PARKED)assert.equal(e.is_space_clear(p.x,p.y+1.1,p.z,.8),1,"parked vehicle is hidden inside scenery: "+p.id);for(const v of w.vehicles)assert.equal(Actors.PROFILES[v.spec.driver].child===true,false,v.id+" has a child driver");
});
test("ten minutes of actual traffic maintain headway, stop for red signals and use bus stops",()=>{
  const w=new Life.World();let minGap=Infinity,redStops=0,busStops=0;
  for(let step=1;step<=18000;step++){w.update(step/30);for(const route of w.routes){const cars=w.vehicles.filter(v=>v.route===route).sort((a,b)=>a.distance-b.distance);for(let i=0;i<cars.length;i++){const a=cars[i],b=cars[(i+1)%cars.length],gap=(b.distance-a.distance+route._path.length)%route._path.length-(a.length+b.length)/2;minGap=Math.min(minGap,gap);if(a.spec.atStop)busStops++;if(a.speed<.1&&route.stops.some(stop=>!Life.green(w.time,stop.junction,stop.northSouth)))redStops++;}}}
  assert.ok(minGap>2.8,"vehicles collide or stack up: "+minGap);assert.ok(redStops>300);assert.ok(busStops>100);
});
test("pausing freezes people, traffic, transport, signals and sound events; resuming changes real geometry",()=>{
  const w=new Life.World(),camera=[1000,5,1740];w.update(.05);const a=w.frame(camera);w.update(.05);const paused=w.frame(camera);assert.deepEqual(paused.packed,a.packed);assert.deepEqual(paused.audio,a.audio);
  w.update(.1);const b=w.frame(camera);assert.notDeepEqual(b.packed,a.packed);assert.ok(b.audio.some(s=>s.kind==="footsteps"&&s.oneShot&&Number.isInteger(s.event)));
  assert.ok(a.metrics.vehicles>0&&a.metrics.trains>0&&a.metrics.boats>0&&a.metrics.planes>0);
});
test("every authored view fits the dynamic ABI budget and includes finite transport and actor geometry",()=>{
  const w=new Life.World();for(const spawn of Scene.SPAWNS){const f=w.frame([spawn.x,spawn.y,spawn.z]);assert.ok(f.packed.length/Scene.STRIDE<24000,spawn.name+" exceeds dynamic capacity");assert.ok(f.packed.every(Number.isFinite));assert.equal(new Set(f.objects.map(o=>o.id)).size,f.objects.length);}
});
test("both trains make a complete timed circuit with stationary boarding and a cab change at the terminals",()=>{
  for(const track of [0,1]){
    const stops=new Set(),directions=new Set();
    for(let t=0;t<Transit.railPeriod;t+=.2){
      const a=Transit.railPose(t,track),b=Transit.railPose(t+.2,track);
      assert.equal(b.yaw,a.yaw,"the car bodies keep their heading through a reversal");
      assert.equal(b.z,a.z,"the train remains on its own track");
      assert.ok(Math.abs(b.x-a.x)<=23*.2+.001&&Math.abs(b.speed-a.speed)<=.201);
      if(a.open>0){assert.equal(a.speed,0);assert.ok(a.station);stops.add(a.station);}
      if(a.direction!==b.direction)assert.equal(a.speed+b.speed,0,"cab changes occur at a standstill");
      directions.add(a.direction);
    }
    assert.equal(stops.size,Transit.STATIONS.length);
    assert.equal(directions.size,2);
  }
});

test("train doors clear the platform opening, and track gauge, stairs and access walks match the actual city",async()=>{
  const e=await engine();
  for(const track of [0,1]){
    const z=Transit.railPose(0,track).z;
    for(let x=-2341;x<=2341;x+=2)for(const offset of [-1.31,0,1.31]){
      assert.equal(e.static_space_clear(x,16.6,z+offset,.18),1,`track ${track} crosses scenery at ${x}`);
    }
  }
  const {stairs,platformY,z:railZ}=Transit.RAIL;
  const feet=new Float32Array(e.memory.buffer,e.state_ptr(),8);
  function walk(axis,target,fast=false){
    const direction=Math.sign(target-feet[axis]);
    if(direction===0)return;
    const key=axis===0?(direction>0?8:4):(direction>0?2:1);
    const tolerance=fast?.15:.07;
    for(let i=0;i<1500&&(target-feet[axis])*direction>tolerance;i++)e.player_tick(.037,key|(fast?16:0),0,0);
    e.player_tick(.02,0,0,0);
    assert.ok(Math.abs(feet[axis]-target)<tolerance+.01,`walk to ${target} from ${[...feet].slice(0,3)}`);
  }
  for(const [index,station] of Transit.STATIONS.entries()){
    const x=station.x,side=index%2===0?-1:1;
    const access=[[x+stairs.upperX,railZ+71],...station.access];
    for(let i=1;i<access.length;i++)for(let f=0;f<=1;f+=.05){
      const [x,z]=access[i].map((value,axis)=>access[i-1][axis]+(value-access[i-1][axis])*f);
      assert.ok(e.floor_height(x,z,.67,.6)>=.30&&e.static_space_clear(x,1.55,z,.35),station.id+" has a supported street approach");
    }
    const streetX=x+stairs.lowerX+1.4,landingX=x+stairs.upperX+2.5,turnX=x+stairs.turnX-.85;
    const lowerZ=railZ+stairs.flightZ,upperZ=railZ-stairs.flightZ,sideZ=railZ+side*2.48;
    assert.equal(e.reset_player(streetX,stairs.groundY,railZ+71,0,0),1,station.id);
    walk(2,lowerZ,true);
    walk(0,turnX);
    assert.ok(Math.abs(feet[1]-stairs.turnY)<.01,station.id+" lower stairs reach the turn");
    walk(2,upperZ);
    walk(0,landingX);
    assert.ok(Math.abs(feet[1]-platformY)<.01,station.id+" upper stairs reach the platform");
    walk(2,sideZ);
    walk(0,x+54);
    walk(0,x+14.75,true);
    const bayZ=railZ+side*(Transit.RAIL.platformHalf-.83);
    walk(2,bayZ);
    assert.ok(Math.abs(feet[1]-platformY)<.01,station.id+" has a continuous route to a boarding line");
    walk(2,sideZ);
    walk(0,landingX,true);
    walk(2,upperZ);
    walk(0,turnX);
    assert.ok(Math.abs(feet[1]-stairs.turnY)<.01,station.id+" upper stairs can be descended");
    walk(2,lowerZ);
    walk(0,streetX);
    assert.ok(Math.abs(feet[1]-stairs.groundY)<.01,station.id+" returns to the street");
  }
  for(const time of [0,11]){
    const b=new Geometry.Builder("rail"),pose=Transit.railPose(time,0);
    Transit.draw(b,time,[-1470,16,-2220]);
    const floor=b.objects.find(o=>o.id.endsWith("metro-0-car-floor-0")).values;
    assert.ok(Math.abs(floor[1]+floor[4]-15.12)<.001);
    const bodyEdge=floor[2]+floor[3],platformEdge=-2223.08;
    assert.ok(platformEdge-bodyEdge>0&&platformEdge-bodyEdge<.12,"platform gap is under 12 cm");
    const wheels=b.objects.filter(o=>o.id.includes("metro-0-wheel-")&&!o.id.includes("rim"));
    assert.ok(wheels.length>8);
    for(const wheel of wheels){
      assert.ok(Math.abs(Math.abs(wheel.values[2]-pose.z)-.76)<.002);
      assert.ok(Math.abs(wheel.values[1]-wheel.values[4]-14.23)<.002);
    }
    const doorCentre=floor[0]-4.5;
    for(const side of [-1,1]){
      const panels=b.objects.filter(o=>o.id.includes("metro-0-door-leaf-lower-0-"+side+"-0-"));
      assert.equal(panels.length,2);
      const gap=Math.min(...panels.map(o=>Math.abs(o.values[0]-doorCentre)-o.values[5]));
      assert.ok(pose.open&&side===pose.doorSide?gap>.70:gap<.01,"only the platform side has an actual open doorway");
    }
  }
});

test("the airport circuit touches down, taxis on supported pavement and the rescue helicopter returns to its pad",async()=>{
  const e=await engine();
  for(let t=0;t<=380;t+=.2){
    const a=Transit.planePose(t,0),b=Transit.planePose(t+.2,0);
    assert.ok(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)<21&&a.y>=.239);
    const transform=(x,y,z)=>{
      const forward=y*Math.sin(a.pitch)+z*Math.cos(a.pitch);
      return [a.x+x*Math.cos(a.yaw)+forward*Math.sin(a.yaw),a.y+y*Math.cos(a.pitch)-z*Math.sin(a.pitch),a.z-x*Math.sin(a.yaw)+forward*Math.cos(a.yaw)];
    };
    for(const p of [[0,2,0],[0,1,17],[0,4,-16],[-18,1.6,-5],[18,1.6,-5]]){
      assert.equal(e.static_space_clear(...transform(...p),.55),1,`aircraft strikes scenery at ${t}`);
    }
    if(a.y<.245)for(const [x,z] of [[1.66,-2.3],[-1.66,-2.3],[0,12.1]]){
      const [wx,,wz]=transform(x,0,z),floor=e.floor_height(wx,wz,.54,.4);
      assert.ok(floor>.17&&floor<.30,`landing gear is off pavement at ${t}`);
    }
  }
  const pad=Sky.helicopterPose(-72);
  assert.ok(Math.abs(e.floor_height(pad.x,pad.z,.8,1)-pad.y)<.01);
  assert.deepEqual(Sky.helicopterPose(224),pad,"the loop returns to the same pad without resetting");
  for(let t=0;t<296;t+=.25){
    const a=Sky.helicopterPose(t),b=Sky.helicopterPose(t+.25);
    assert.ok(Math.hypot(b.x-a.x,b.y-a.y,b.z-a.z)<14);
    for(const [dx,dz] of [[0,0],[-8,0],[8,0],[0,-8],[0,8]])assert.equal(e.static_space_clear(a.x+dx,a.y+4.3,a.z+dz,.65),1);
  }
});
