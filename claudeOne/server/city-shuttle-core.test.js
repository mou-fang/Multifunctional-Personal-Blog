const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const crypto=require("node:crypto");
const Core=require("../js/city-shuttle-core.js");
const Scene=require("../js/city-shuttle-scene.js");
const LowPassage=require("../js/city-shuttle-low-passage.js");
const TraversalSites=require("../js/city-shuttle-traversal-sites.js");
const Life=require("../js/city-shuttle-life.js");
const Actors=require("../js/city-shuttle-actors.js");
const Geometry=require("../js/city-shuttle-geometry.js");
const root=path.resolve(__dirname,"..");
const assetSource=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8");
const wasm=fs.readFileSync(path.join(root,assetSource.match(/"([^\"]+\.wasm)"/)[1]));

async function createEngine(scene) {
  const {instance}=await WebAssembly.instantiate(wasm,{});const e=instance.exports;
  if(scene){const count=scene.length/Scene.STRIDE;const ptr=e.scene_buffer(count);assert.ok(ptr>0,`Wasm rejected ${count} scene records`);new Float32Array(e.memory.buffer,ptr,scene.length).set(scene);assert.equal(e.scene_commit(count),count);}
  return e;
}
function state(e){return Array.from(new Float32Array(e.memory.buffer,e.state_ptr(),8));}
function object(x,y,z,w,h,d,shape=0,yaw=0) {return new Float32Array([x,y,z,w/2,h/2,d/2,yaw,.3,.7,.5,1,35,.1,3,4,53215,shape,1,0,.2,.3,.4,0,0,0,0]);}
function render(e,columns=180,rows=80){const ptr=e.render_ascii(columns,rows,1.7);return Buffer.from(new Uint8Array(e.memory.buffer,ptr,columns*rows*4));}

test("authored composition has stable identities, finite geometry and distinct building silhouettes",()=>{
  const a=Scene.build(),b=Scene.build();assert.deepEqual(a.packed,b.packed);
  assert.equal(new Set(a.objects.map(o=>o.id)).size,a.objects.length);
  assert.ok(a.sites.length>=30);assert.ok(a.objects.length>=600);
  for(const site of a.sites){assert.ok(site.description.length>10);assert.ok(site.count>0);}
  const silhouettes=new Set();
  for(const site of a.sites.filter(s=>!['ground','streets','street-life'].includes(s.id)&&!['road','junction','street-furniture'].includes(s.kind))){
    const geometry=a.objects.slice(site.start,site.start+site.count).map(o=>[...o.values.slice(0,7).map((v,i)=>i===0?v-site.x:i===2?v-site.z:v),o.values[16],...o.values.slice(24,26)]);
    const signature=JSON.stringify(geometry);assert.ok(!silhouettes.has(signature),"duplicate composition: "+site.name);silhouettes.add(signature);
  }
  assert.doesNotMatch(fs.readFileSync(path.join(root,"js/city-shuttle-scene.js"),"utf8"),/Math\.random|describeChunk|towerVariant/);
});

test("elevated building volumes touch load-bearing structure while lightwell windows remain open",async()=>{
  const scene=Scene.build(),e=await createEngine(scene.packed);for(const o of scene.objects){const v=o.values;if(v[16]!==0||v[10]!==1||v[4]<4||v[3]<4||v[5]<4||v[24]||v[25])continue;const base=v[1]-v[4];if(base<2)continue;let supported=false;
    for(const x of [-.97,-.7,0,.7,.97])for(const z of [-.97,-.7,0,.7,.97]){const px=v[0]+x*v[3]*Math.cos(v[6])+z*v[5]*Math.sin(v[6]),pz=v[2]-x*v[3]*Math.sin(v[6])+z*v[5]*Math.cos(v[6]);if(!e.static_space_clear(px,base-.04,pz,.005))supported=true;}
    assert.ok(supported,o.id+" is completely detached from its structural base");
  }
  assert.equal(e.static_space_clear(200,64,-38,.8),1,"the west lightwell opening remains flyable between its new piers");assert.equal(e.static_space_clear(244,53,-42,.8),1,"the east lightwell opening remains flyable");
  assert.equal(e.static_space_clear(688.8,43,1345,.8),1,"the river apartments have an open air gap between the wings");
  assert.equal(e.static_space_clear(680.2,43,1345,.8),0,"the adjacent residential wing has solid mass");
  assert.ok(Math.abs(e.floor_height(691,1390,56,8)-50.36)<.02,"the inset terrace sits on the actual stair core");
});

test("runtime loads the built first-party Wasm and content hash matches build manifest",async()=>{
  const metadata=JSON.parse(fs.readFileSync(path.join(root,"libs/city-shuttle-20261008/build.json"),"utf8"));
  assert.equal(crypto.createHash("sha256").update(wasm).digest("hex"),metadata.sha256);
  assert.equal(wasm.length,metadata.bytes);
  const module=await WebAssembly.compile(wasm);assert.deepEqual(WebAssembly.Module.imports(module),[]);
  const e=await createEngine();
  assert.equal(e.engine_version(),7);
  assert.equal(e.surface_pixels_ptr,undefined);
  const staticCapacity=e.scene_capacity();
  assert.ok(Scene.build().packed.length/Scene.STRIDE<=staticCapacity,"the authored city fits in Wasm");
  assert.ok(e.scene_buffer(staticCapacity)>0,"reserve the supported scene capacity");
  assert.equal(e.scene_buffer(staticCapacity+1),0,"reject oversize geometry before JS writes to Wasm memory");
  assert.equal(e.dynamic_buffer(24001),0,"reject oversize dynamic data before JS writes to Wasm memory");
});

test("each starting view has visible ink and stable printable ASCII glyphs",async()=>{
  const e=await createEngine(Scene.build().packed),empty=await createEngine(),world=new Life.World();
  for(const spawn of Scene.SPAWNS){
    const camera=[spawn.x,spawn.y,spawn.z,spawn.yaw,spawn.pitch];
    const live=world.frame(camera).packed,count=live.length/Scene.STRIDE,ptr=e.dynamic_buffer(count);
    new Float32Array(e.memory.buffer,ptr,live.length).set(live);
    assert.equal(e.dynamic_commit(count),count);
    e.reset_flight(...camera);empty.reset_flight(...camera);
    const pixels=render(e),sky=render(empty);
    let visible=0,glyphs=0;
    const colours=new Set();
    for(let i=0;i<pixels.length;i+=4){
      assert.ok(pixels[i]>=32&&pixels[i]<127,spawn.name+" produced a non-ASCII glyph");
      if(pixels[i]!==32)glyphs++;
      if(pixels[i]!==32&&!pixels.subarray(i,i+4).equals(sky.subarray(i,i+4))){
        visible++;colours.add(pixels.subarray(i+1,i+4).toString("hex"));
      }
    }
    assert.ok(visible>1200,spawn.name+" has insufficient visible geometry");
    assert.ok(colours.size>15&&glyphs>20,spawn.name+" lacks colour or character detail");
    assert.deepEqual(render(e),pixels,"stationary view must be stable");
  }
});

test("flight moves, stops smoothly, can rise and turn without missions or automatic propulsion",async()=>{
  const e=await createEngine();e.reset_flight(0,10,100,0,0);
  for(let i=0;i<60;i++)e.flight_tick(1/60,1,0,0);
  const moved=state(e);assert.ok(moved[2]<80);assert.ok(moved[6]>30);
  for(let i=0;i<300;i++)e.flight_tick(1/60,0,0,0);
  const stop=state(e);assert.ok(Math.abs(stop[6])<.001);
  for(let i=0;i<60;i++)e.flight_tick(1/60,32,1,.1);
  const risen=state(e);assert.ok(risen[1]>25);assert.ok(risen[3]>1);assert.ok(risen[4]>0);
});

test("on-foot movement climbs real steps, sprints on floors and stops at a thin wall",async()=>{
  const items=[object(0,-.25,0,40,.5,50),object(0,.11,-.7,3,.22,1.4),
    object(0,.22,-3.2,3,.44,3.6),object(0,1.9,-4.8,5,3.8,.08)];
  const scene=new Float32Array(items.length*Scene.STRIDE);
  items.forEach((item,i)=>scene.set(item,i*Scene.STRIDE));
  const e=await createEngine(scene);
  const tick=(count,flags,x=0,y=0)=>{for(let i=0;i<count;i++)e.player_tick(1/60,flags,x,y);};
  assert.equal(e.reset_player(0,.15,2,0,0),1);
  const spawn=state(e).slice(0,3);
  tick(60,32|64,0,1);
  assert.deepEqual(state(e).slice(0,3),spawn,"camera look and legacy altitude bits never move the protagonist");
  assert.equal(e.reset_player(0,.15,2,0,0),1);
  tick(150,1);
  assert.ok(Math.abs(state(e)[1]-.44)<.001,"each riser is climbed at walking pace");
  tick(60,17);
  assert.ok(state(e)[2]>-4.53&&state(e)[7]===1,"sprinting cannot tunnel through the wall");
  assert.ok(e.player_camera_distance(0,1.8,-7)<.5,"the trailing camera retracts at a wall");
  tick(175,2);
  assert.ok(Math.abs(state(e)[1])<.001&&state(e)[2]>0,"the same stairs can be descended");
  assert.equal(e.reset_player(8,.12,0,0,0),1);
  tick(60,17);
  assert.ok(state(e)[2]<-6.5&&state(e)[6]>7);
});

test("all public pedestrian starts have actual support and room to walk",async()=>{
  const e=await createEngine(Scene.build().packed);
  assert.ok(Scene.PLAYER_SPAWNS.length>=16);
  for(const p of Scene.PLAYER_SPAWNS){
    assert.equal(e.reset_player(p.x,p.y,p.z,p.yaw,p.pitch),1,p.id);
    const start=state(e);
    assert.ok(Math.abs(e.floor_height(start[0],start[2],start[1]+.15,.35)-start[1])<.002,p.id);
    // Boarding starts face the vehicle. The clear walking line runs along the platform.
    const movement=p.id==="metro-drive"||p.id==="oldtown-launch"?8:1;
    for(let i=0;i<60;i++)e.player_tick(1/60,movement,0,0);
    const end=state(e);
    assert.ok(Math.hypot(end[0]-start[0],end[2]-start[2])>1.15,p.id);
  }
  const steps=Scene.PLAYER_SPAWNS.find(p=>p.id==="shiqu-stone-steps");
  assert.equal(e.reset_player(steps.x,steps.y,steps.z,steps.yaw,steps.pitch),1);
  for(let i=0;i<725;i++)e.player_tick(1/60,1,0,0);
  assert.ok(state(e)[0]>659&&state(e)[1]>2.25,"the protagonist reaches the middle lane over the actual limestone treads");
  for(let i=0;i<725;i++)e.player_tick(1/60,2,0,0);
  assert.ok(state(e)[0]<644&&state(e)[1]<.45,"the protagonist can descend the same stone stair");
});

test("the authored low passage requires crouching, holds the posture under the steel roof, and has a standing bypass",async()=>{
  const e=await createEngine(Scene.build().packed);
  const {x,y,z,yaw,pitch}=LowPassage.SPAWN;
  const route=LowPassage.ROUTE;
  const crouch=Core.walkFlags({KeyW:true,KeyC:true,ShiftLeft:true});
  const walk=Core.walkFlags({KeyW:true});
  assert.equal(crouch,1041);
  assert.equal(Core.driveFlags({KeyW:true,KeyC:true}),513);
  assert.equal(Core.flags({KeyC:true}),0);
  assert.equal(LowPassage.MAP_ROUTE.points,route.points);
  const step=(count,flags,dt=1/60)=>{
    for(let i=0;i<count;i++)e.player_tick(dt,flags,0,0);
    return state(e);
  };
  assert.equal(e.reset_player(x,y,z,yaw,pitch),1);
  const standing=step(150,walk);
  assert.equal(e.player_crouched(),0);
  assert.ok(standing[0] < route.entryX+.05);
  assert.ok(standing[0] > x+1.2);
  const under=step(120,crouch);
  assert.equal(e.player_crouched(),1);
  assert.ok(Math.abs(e.player_eye_height()-1.03)<.001);
  assert.ok(under[0]>route.entryX+1 && under[0]<route.exitX-1);
  assert.ok(under[6]>1.20 && under[6]<1.31,"sprint does not leak into the crouch speed");
  assert.deepEqual(step(1,0,0),under);
  assert.equal(e.player_crouched(),1);
  step(6,0);
  assert.equal(e.player_crouched(),1,"release at rest still cannot stand through a solid ceiling");
  const clear=step(210,walk);
  assert.ok(clear[0]>route.exitX+.30);
  assert.ok(Math.abs(clear[1]-route.floor)<.035);
  assert.equal(e.player_crouched(),0);
  assert.ok(Math.abs(e.player_eye_height()-1.64)<.001);
  assert.equal(e.reset_player(x,y,route.bypassZ,yaw,pitch),1);
  const bypass=step(235,walk);
  assert.ok(bypass[0]>route.exitX+.40);
  assert.equal(e.player_crouched(),0);
});

function traversal(e){
  return Array.from(new Float32Array(e.memory.buffer,e.player_traversal_ptr(),6));
}

test("Space crosses the authored quay divider and climbs the stone delivery deck",async()=>{
  const e=await createEngine(Scene.build().packed);
  const walk=Core.walkFlags({KeyW:true}),space=Core.walkFlags({Space:true});
  assert.equal(space,2048);
  assert.equal(Core.driveFlags({Space:true}),32);
  assert.equal(Core.flags({Space:true}),32);
  for(const site of TraversalSites.ROUTES){
    const {spawn,lip,kind,top}=site;
    assert.equal(TraversalSites.MAP_ROUTES.find(route=>route.id===site.id).points,site.points);
    assert.equal(TraversalSites.MAP_ROUTES.find(route=>route.id===site.id+"-bypass").points,site.bypass);
    assert.equal(e.reset_player(spawn.x,spawn.y,spawn.z,spawn.yaw,spawn.pitch),1,site.id);
    for(let i=0;i<85;i++)e.player_tick(1/60,walk,0,0);
    const start=state(e);
    assert.ok(start[0] > lip[0]-1.05 && start[0] < lip[0]-.20);
    assert.ok(Math.abs(start[1]-spawn.y)<.035);
    e.player_tick(1/60,space,0,0);
    const action=traversal(e),initial=state(e);
    assert.equal(action[0],kind,site.id);
    assert.ok(Math.abs(action[3]-lip[0])<.04&&Math.abs(action[4]-top)<.035);
    e.player_tick(0,0,0,0);
    assert.deepEqual(traversal(e),action);
    assert.deepEqual(state(e),initial);
    let maxHeight=initial[1],planted=false;
    for(let i=0;i<100;i++){
      e.player_tick(1/60,space,0,0);
      const [x,y,z]=state(e);
      maxHeight=Math.max(maxHeight,y);
      const [active,progress,,cx,cy,cz]=traversal(e);
      if(!planted&&active&&progress>.13&&progress<.22){
        const builder=new Geometry.Builder("player-action");
        Actors.drawPerson(builder,"hero",{x,y,z,yaw:Math.PI/2,
          traversal:{kind,progress,contact:[z-cz,cy-y,cx-x]}},Actors.PROFILES[0],kind===1?"vault":"climb",0,0,1,0);
        const hands=kind===1?[-1]:[-1,1];
        planted=hands.every(side=>{
          const values=builder.objects.find(object=>object.id.endsWith("herohand-"+side)).values;
          return Math.abs(values[0]-cx)<.08&&Math.abs(values[1]-cy)<.065;
        });
      }
    }
    const end=state(e);
    assert.equal(traversal(e)[0],0);
    assert.ok(end[0]>lip[0]+.38);
    assert.ok(Math.abs(end[1]-(kind===1?spawn.y:top))<.025);
    assert.ok(maxHeight>top+.045);
    assert.ok(planted,`${site.id} reaches the real surface before lifting`);
  }
});

test("traversal refuses open ground, tall walls, low ceilings and unsupported landings",async()=>{
  const floor=object(0,-.25,0,20,.50,20);
  const barrier=object(0,.32,-.91,3,.64,.22);
  const lowCeiling=object(0,2.16,-1.2,3,.25,3.4);
  const wall=object(0,.9,-.91,3,1.8,.22);
  const water=object(0,.014,-2.50,4,.025,3.04);
  water[10]=3;
  const space=Core.walkFlags({Space:true});
  for(const details of [[],[wall],[barrier,lowCeiling],[barrier,water]]){
    const e=await createEngine(new Float32Array([floor,...details].flatMap(item=>Array.from(item))));
    assert.equal(e.reset_player(0,.04,0,0,0),1);
    const start=state(e);
    for(let i=0;i<50;i++)e.player_tick(1/60,space,0,0);
    assert.deepEqual(state(e).slice(0,3),start.slice(0,3));
    assert.equal(traversal(e)[0],0);
  }
});

test("traversal needs a fresh Space press and retreats if a new obstacle blocks its path",async()=>{
  const floor=object(0,-.25,0,20,.50,20);
  const barrier=object(0,.32,-.91,3,.64,.22);
  const nextBarrier=object(0,.32,-2.10,3,.64,.22);
  const space=Core.walkFlags({Space:true});
  const e=await createEngine(new Float32Array([floor,barrier,nextBarrier].flatMap(item=>Array.from(item))));
  const place=()=>assert.equal(e.reset_player(0,.04,0,0,0),1);
  const tick=(count,flags)=>{for(let i=0;i<count;i++)e.player_tick(1/60,flags,0,0);};
  place();
  tick(130,space);
  const firstLanding=state(e);
  assert.ok(firstLanding[2]<-1.25&&firstLanding[2]>-1.70);
  assert.equal(traversal(e)[0],0);
  tick(1,0);
  tick(1,space);
  assert.equal(traversal(e)[0],1);
  assert.ok(traversal(e)[5]<-1.94,"the second press selects the next real obstacle");
  tick(60,0);
  assert.ok(state(e)[2]<-2.4);

  place();
  tick(10,space);
  assert.equal(traversal(e)[0],1);
  const blocker=object(0,1.3,-1.56,2,2.6,.52);
  const ptr=e.dynamic_buffer(1);
  new Float32Array(e.memory.buffer,ptr,blocker.length).set(blocker);
  assert.equal(e.dynamic_commit(1),1);
  tick(115,0);
  assert.equal(traversal(e)[0],0);
  const returned=state(e);
  assert.ok(Math.abs(returned[1])<.015&&Math.abs(returned[2])<.025,
    "the blocked action returns to its supported start");
});

test("swept collision prevents fast flight through a thin wall and allows parallel sliding",async()=>{
  const e=await createEngine(object(0,10,0,40,40,.4));e.reset_flight(0,10,10,0,0);
  for(let i=0;i<120;i++)e.flight_tick(1/60,17,0,0);
  assert.ok(state(e)[2]>=.9,"must remain in front of thin wall");
  const before=state(e);for(let i=0;i<30;i++)e.flight_tick(1/60,9,0,0);
  assert.ok(state(e)[0]>before[0]+4,"sideways motion should slide along the wall");
});

test("oblique geometry and ellipsoids produce different directional ray hits",async()=>{
  const flat=await createEngine(object(0,10,0,20,20,3));const rotated=await createEngine(object(0,10,0,20,20,3,0,.65));
  flat.reset_flight(0,10,28,0,0);rotated.reset_flight(0,10,28,0,0);assert.notDeepEqual(render(flat),render(rotated));
  const sphere=await createEngine(object(0,10,0,20,20,20,1));sphere.reset_flight(0,10,28,0,0);assert.notDeepEqual(render(flat),render(sphere));
});

test("interior gallery is traversable and its rear wall prevents leaving through solid masonry",async()=>{
  const e=await createEngine(Scene.build().packed);const spawn=Scene.SPAWNS.find(s=>s.id==="arcade");e.reset_flight(spawn.x,spawn.y,spawn.z,spawn.yaw,spawn.pitch);
  e.reset_flight(spawn.x,spawn.y,-190,spawn.yaw,spawn.pitch);
  for(let i=0;i<60;i++)e.flight_tick(1/60,1,0,0);assert.ok(state(e)[2]<-210,"entrance should be open");
  for(let i=0;i<240;i++)e.flight_tick(1/60,17,0,0);assert.ok(state(e)[2]>-270.5,"solid rear wall should stop flight");
});

test("window apertures reveal actual objects outside while retaining physical glass collision",async()=>{
  const front=object(0,10,0,20,20,1);const back=object(0,10,-20,20,20,3);back[7]=1;back[8]=.15;back[9]=.05;back[10]=0;
  const opaque=await createEngine(new Float32Array([...front,...back]));front[10]=10;
  const open=await createEngine(new Float32Array([...front,...back]));opaque.reset_flight(0,10,25,0,0);open.reset_flight(0,10,25,0,0);
  const index=(40*181+90)*4;const a=render(opaque,181,81),b=render(open,181,81);
  assert.ok(a[index+2]>a[index+1],"opaque facade should appear green");assert.ok(b[index+1]>b[index+2],"window should reveal the red object behind it");
  for(let i=0;i<180;i++)open.flight_tick(1/60,17,0,0);assert.ok(state(open)[2]>.9,"glass must remain a physical boundary");
});

test("recessed windows resolve geometry behind the wall plane and still stop flight",async()=>{
  const wall=object(0,3,0,6,6,2);
  wall[10]=30;wall[12]=0;wall[13]=wall[14]=3;wall[15]=0;wall[18]=.62;wall[22]=.60;wall[23]=.33;
  const inWindow=object(-1.16,1.65,.83,.24,.24,.035),behindWall=object(-2.74,1.65,.83,.24,.24,.035);
  for(const marker of [inWindow,behindWall]){
    marker[7]=.95;marker[8]=.08;marker[9]=.03;marker[10]=6;marker[12]=.5;marker[17]=0;
  }
  const e=await createEngine(new Float32Array([...wall,...inWindow,...behindWall])),center=(40*181+90)*4;
  e.reset_flight(-1.16,1.65,5,0,0);
  const window=render(e,181,81);
  assert.ok(window[center+1]>2*window[center+2],"a solid object behind the nominal facade plane must be visible in the recess");
  for(let i=0;i<120;i++)e.flight_tick(1/60,1,0,0);
  assert.ok(state(e)[2]>1.67,"a glazed window is too shallow and narrow to fly into");
  e.reset_flight(-2.74,1.65,5,0,0);
  const masonry=render(e,181,81);
  assert.ok(masonry[center+2]>masonry[center+1],"the same insert behind the concrete must be hidden");
});

test("desktop grid stays within Wasm limits and input expresses only free-flight movement",()=>{
  for(const size of [[1280,720],[1920,1080],[900,600],[3840,2160],[900,1800]])for(const detailed of [false,true]){const g=Core.grid(...size,detailed);assert.ok(g.columns>=32&&g.columns<=840);assert.ok(g.rows>=24&&g.rows<=480);}
  assert.equal(Core.flags({}),0);assert.equal(Core.flags({KeyW:true,ShiftLeft:true,KeyE:true}),49);
  assert.equal(Core.flags({ShiftLeft:true}),0);
  assert.equal(Core.flags({KeyX:true,KeyW:true}),129);
});

test("standard and fine modes keep distinct, readable glyph sizes across desktop viewports",async()=>{
  const e=await createEngine(object(0,10,0,20,20,3));e.reset_flight(0,10,28,0,0);
  for(const detailed of [false,true]){
    const g=Core.grid(1920,1080,detailed);
    assert.deepEqual([g.columns,g.rows],detailed?[384,127]:[320,103]);
    for(const width of [600,820,1216,1920,3840]){
      const grid=Core.grid(width,width*9/16,detailed);
      assert.ok(width/grid.columns>=(detailed?5:6));
      assert.ok(width*9/16/grid.rows>=(detailed?8.5:10.4));
    }
    const pixels=render(e,g.columns,g.rows);
    assert.equal(pixels.length,g.columns*g.rows*4);
    assert.ok(pixels[(g.rows*g.columns-1)*4]>=32,"last cell must contain a rendered glyph");
    const index=(Math.floor(g.rows/2)*g.columns+Math.floor(g.columns/2))*4;
    assert.ok(pixels[index+2]>pixels[index+3],"the centre has the foreground's green colour");
  }
});

test("ASCII outlines follow silhouettes and corners without drawing coplanar triangle seams",async()=>{
  const G=require("../js/city-shuttle-geometry.js"),b=new G.Builder("outline");b.site("plane","plane",0,0,"Coplanar triangles",b=>{b.triangle("a",[[-15,0,-30],[15,0,-30],[15,30,-30]],"silver");b.triangle("b",[[-15,0,-30],[15,30,-30],[-15,30,-30]],"silver");});
  const e=await createEngine(b.finish().packed);e.reset_flight(0,15,0,0,0);const px=render(e,180,80);let vertical=0,horizontal=0;
  for(let i=0;i<px.length;i+=4){if(px[i]===124)vertical++;if(px[i]===95)horizontal++;}assert.ok(vertical>20&&horizontal>25,"the actual plane must have directional silhouette strokes");
  for(let y=29;y<51;y++)for(let x=72;x<108;x++)assert.equal(px[(y*180+x)*4],46,"the diagonal between two coplanar faces must stay invisible");
});

test("a facade 900 metres away keeps storeys and window bays at different horizontal resolutions",async()=>{
  const e=await createEngine(object(0,20,-950,350,350,100));
  e.reset_flight(0,20,0,0,0);
  function facade(columns){
    const pixels=render(e,columns,80);
    return Array.from({length:14},(_,j)=>Array.from({length:24},(_,i)=>String.fromCharCode(pixels[((j+33)*columns+columns/2-12+i)*4])).join(""));
  }
  const standard=facade(180),fine=facade(280);
  const slabs=rows=>rows.map(row=>((row.match(/[=+]/g)||[]).length>=18));
  assert.deepEqual(slabs(standard),slabs(fine),"horizontal sampling must leave the storey bands in place");
  assert.ok(slabs(standard).filter(Boolean).length>=4);
  for(const rows of [standard,fine]){
    const bays=rows.find(row=>row.includes("H"));
    assert.ok(bays&&bays.split("|").length>=5,"visible mullions separate groups of distant windows");
    assert.doesNotMatch(rows.join(""),/ /,"resolved facade ink fills the entire test patch");
  }
  e.reset_flight(0,20,-865,0,0);
  assert.match(facade(180).join(""),/\[\[::\]\]/,"near glass keeps separate mullions, panes and brackets");
});

test("recessed windows retain separate bays and floor bands when their jambs are below one glyph",async()=>{
  const G=require("../js/city-shuttle-geometry.js"),b=new G.Builder("test");
  b.site("distant-facade","Distant facade",0,0,"Recesses have the same profile as village windows",()=>{
    b.part("wall",0,70,-950,260,240,30,[.38,.48,.57],{material:30,detail:.68,phase:.58,parameter:.28,wx:3.35,wy:3.1,mask:2});
  });
  const e=await createEngine(b.finish().packed);
  e.reset_flight(0,70,0,0,0);
  function patch(columns){
    const pixels=render(e,columns,80);
    return Array.from({length:12},(_,y)=>Array.from({length:20},(_,x)=>
      String.fromCharCode(pixels[((y+34)*columns+columns/2-10+x)*4])).join(""));
  }
  const standard=patch(180),fine=patch(280);
  const slabs=rows=>rows.map(row=>/^=+$/.test(row));
  assert.deepEqual(slabs(standard),slabs(fine));
  assert.ok(slabs(fine).filter(Boolean).length>=3);
  for(const rows of [standard,fine]){
    assert.ok(rows.some(row=>row.includes("H")&&row.includes("n")&&row.includes("[")));
    assert.doesNotMatch(rows.join(""),/[_\\/ ]/,"sub-cell jambs should not produce false silhouette strokes across the facade");
  }
});

test("distant adjacent facades retain a sub-cell alley only while it is visible",async()=>{
  const G=require("../js/city-shuttle-geometry.js");
  const columns=160,rows=80,mid=columns/2;
  async function wallInk(fill){
    const b=new G.Builder("pinch");
    b.site("backstreet","Backstreet",0,0,"Two buildings separated by 2.2 metres at 940 metres",()=>{
      const wall={material:30,wx:3.0,wy:3.3,detail:.69,phase:.60,parameter:.27};
      b.part("west",-48.05,150,-950,93.9,220,20,"ivory",wall);
      b.part("east",48.05,150,-950,93.9,220,20,"ivory",wall);
      if(fill)b.part("masonry-in-the-passage",0,150,-950,2.2,220,20,"ivory");
    });
    const e=await createEngine(b.finish().packed);e.reset_flight(0,150,0,0,0);
    return render(e,columns,rows);
  }
  const [open,closed]=await Promise.all([wallInk(false),wallInk(true)]);
  let visibleSeam=0;
  for(let y=35;y<45;y++){
    const i=(y*columns+mid)*4;
    if(open[i]===124&&closed[i]!==124)visibleSeam++;
    assert.equal(open[i+8],closed[i+8],"window ink two columns from the alley stays intact");
  }
  assert.ok(visibleSeam>=5,"a real open gap retains a directional ink stroke between centre rays");
});

test("offset and staggered buildings keep a visible slit outside the fixed centre offsets",async()=>{
  const G=require("../js/city-shuttle-geometry.js"),columns=160,rows=80;
  async function capture(blocked){
    const b=new G.Builder("staggered");
    b.site("walls","Staggered buildings",0,0,"The clear angle lies around column 79.7.",()=>{
      const wall={material:30,wx:3.05,wy:3.35,detail:.63,phase:.58,parameter:.28};
      b.part("west",-56.28,150,-948,104,220,16,"ivory",wall);
      b.part("east",51.59,150,-972,110,220,16,"ivory",wall);
      if(blocked)b.part("obstruction",-3.80,150,-924,2.04,220,.45,"stone");
    });
    const e=await createEngine(b.finish().packed);e.reset_flight(0,150,0,0,0);
    return render(e,columns,rows);
  }
  const [open,closed]=await Promise.all([capture(false),capture(true)]);
  let marks=0;
  for(let y=31;y<49;y++){
    const index=(y*columns+79)*4;
    if(open[index]===124&&open[index+1]+18<closed[index+1])marks++;
    assert.deepEqual(open.subarray(index+4,index+8),closed.subarray(index+4,index+8),
      "the neighboring facade should keep its original ink");
  }
  assert.ok(marks>=12,"visible gap uses the projected boundaries, and an occluder removes the seam");
});

test("a distant diagonal roof edge keeps a character where the cell center misses",async()=>{
  const G=require("../js/city-shuttle-geometry.js"),b=new G.Builder("test");
  const columns=100,rows=60,depth=900,eyeY=160;
  const point=(column,row)=>[(column+.5)*1.24*1.7*depth/columns,eyeY-(row+.5)*1.24*depth/rows,-depth];
  b.site("slope","Sloping skyline",0,0,"A roof edge passes between character centers",()=>{
    b.triangle("roof",[point(-5.36,6),point(6,-5.36),point(6,6)],"silver",{material:27});
  });
  const e=await createEngine(b.finish().packed);
  e.reset_flight(0,eyeY,0,0,0);
  const pixels=render(e,columns,rows),at=(x,y)=>String.fromCharCode(pixels[(y*columns+x)*4]);
  assert.equal(at(50,30),"/");
  assert.match(at(49,30),/^[ .]$/,"sky outside the real outline stays empty");
});

test("a sub-cell antenna survives at 895 metres and disappears behind a real foreground obstruction",async()=>{
  const G=require("../js/city-shuttle-geometry.js");
  async function mast(blocked){
    const b=new G.Builder("distant-detail");
    b.site("roof","Roof",0,0,"A thin antenna offset from every primary ray",()=>{
      b.part("upper-storeys",0,90,-910,140,52,30,"stone");
      b.beam("antenna",[3.1,116,-895],[3.1,141,-895],.13,"silver",{material:21,glyph:"|"});
      if(blocked)b.part("occluder",1.55,132,-447.5,.45,28,.45,"stone");
    });
    const e=await createEngine(b.finish().packed);e.reset_flight(0,132,0,0,0);
    const columns=120,rows=60,pixels=render(e,columns,rows);
    return (x,y)=>String.fromCharCode(pixels[(y*columns+x)*4]);
  }
  const visible=await mast(false),occluded=await mast(true);
  assert.equal(visible(60,29),"|");
  assert.equal(visible(59,29)," ","a stroke must not spill into an adjacent sky cell");
  assert.equal(occluded(60,29)," ","the exact antenna ray is occluded even though the cell centre is sky");
});

test("a thin roof lip at 900 metres retains horizontal detail and obeys occlusion",async()=>{
  const G=require("../js/city-shuttle-geometry.js"),columns=121,rows=61;
  async function lip(blocked){
    const b=new G.Builder("distant-ledge");
    b.site("porch","Porch",0,0,"A floor slab hangs in the gap between primary rays",()=>{
      b.part("roof-lip",0,21,-900,50,.28,4.8,"silver",{material:22,glyph:"-"});
      if(blocked)b.part("rail",0,23.5,-449,27,.50,1.0,"stone");
    });
    const e=await createEngine(b.finish().packed);
    e.reset_flight(0,26,0,0,0);
    const pixels=render(e,columns,rows);
    return Array.from({length:5},(_,i)=>String.fromCharCode(pixels[(30*columns+58+i)*4])).join("");
  }
  assert.equal(await lip(false)," --- ");
  assert.equal(await lip(true),"     ");
});

test("a broad roof slab keeps its real edge between distant character rows",async()=>{
  const G=require("../js/city-shuttle-geometry.js"),columns=121,rows=61;
  async function roof(blocked){
    const b=new G.Builder("roof-deck");
    b.site("terrace","Terrace",0,0,"Wide horizontal slabs have two visible eaves",()=>{
      b.part("roof",0,14,-948,44,.48,18,"silver",{material:27});
      if(blocked)b.part("screen",0,17,-470,28,.65,.42,"stone");
    });
    const e=await createEngine(b.finish().packed);
    e.reset_flight(0,20,0,0,0);
    const pixels=render(e,columns,rows);
    return Array.from({length:7},(_,i)=>String.fromCharCode(pixels[(30*columns+57+i)*4])).join("");
  }
  assert.match(await roof(false),/^ +-+ +$/);
  assert.equal(await roof(true)," ".repeat(7),"the near screen hides the slab along its projected lip");
});

test("the top of a wide facade at 1.3 km keeps a roofline between character rows",async()=>{
  const G=require("../js/city-shuttle-geometry.js"),columns=121,rows=61;
  async function roof(blocked){
    const b=new G.Builder("street");
    b.site("roof","Roof",0,0,"The wall top sits above the neighbour contour probe",()=>{
      b.part("upper-storeys",0,17.25,-1320,94,34.5,4,"ivory",{material:30,wx:3.2,wy:3.1,detail:.58,phase:.62});
      if(blocked)b.part("foreground-slab",0,27.1,-659,51,.95,.40,"stone");
    });
    const e=await createEngine(b.finish().packed);
    e.reset_flight(0,20,0,0,0);
    const p=render(e,columns,rows);
    return Array.from({length:9},(_,i)=>String.fromCharCode(p[(29*columns+56+i)*4])).join("");
  }
  assert.match(await roof(false),/^ +_{3,5} +$/);
  assert.equal(await roof(true)," ".repeat(9),"the real foreground slab hides the projected eave");
});

test("a tower between primary rays keeps its facade 1.7 kilometres away",async()=>{
  const G=require("../js/city-shuttle-geometry.js"),columns=120,rows=60;
  async function profile(blocked){
    const b=new G.Builder("test");
    b.site("tower","Tower",0,0,"The whole tower sits between the two central rays",()=>{
      b.part("wall",4.4,112,-1710,5.8,240,14,[.55,.59,.56],{material:30,detail:.68,phase:.60,parameter:.24,wx:2.9,wy:3.2});
      if(blocked)b.part("screen",2.2,112,-851,1.3,245,3,"stone");
    });
    const e=await createEngine(b.finish().packed);
    e.reset_flight(0,112,0,0,0);
    const pixels=render(e,columns,rows);
    return (x,y)=>String.fromCharCode(pixels[(y*columns+x)*4]);
  }
  const lit=await profile(false),hidden=await profile(true);
  const column=x=>Array.from({length:10},(_,y)=>lit(x,y+25)).join("");
  assert.match(column(60),/[Hn\[\]8]/,"recover window ink along the actual facade");
  assert.match(column(60),/=|_/,"recover the storey break across the same narrow strip");
  assert.equal(column(59)+column(61)," ".repeat(20));
  for(let y=25;y<35;y++)assert.equal(hidden(60,y)," ","use the exact sightline to reject occluded glyphs");
});

test("a distant steel truss keeps its diagonal lettering and respects foreground walls",async()=>{
  const G=require("../js/city-shuttle-geometry.js"),columns=121,rows=61;
  async function steel(covered){
    const b=new G.Builder("truss");
    b.site("frame","Frame",0,0,"A slender member of a distant tower",()=>{
      b.beam("steel",[-62,17,-1450],[65,121,-1450],.94,"silver",{material:14});
      if(covered)b.part("screen",0,65,-725,260,190,2,"stone");
    });
    const e=await createEngine(b.finish().packed);
    e.reset_flight(0,65,0,0,0);
    const pixels=render(e,columns,rows);
    let strokes=0;
    for(let y=27;y<=33;y++)for(let x=57;x<=63;x++)if(pixels[(y*columns+x)*4]===47)strokes++;
    return strokes;
  }
  assert.ok(await steel(false)>=4,"steel that falls between centre rays still has a continuous diagonal");
  assert.equal(await steel(true),0,"the same member is covered by the foreground wall");
});

test("dense villages have solid footprints, and the villages admit flight through their two-metre alleys",async()=>{
  const scene=Scene.build(),e=await createEngine(scene.packed);
  const villages=scene.sites.filter(site=>site.kind==="urban-village");
  assert.equal(villages.length,14);
  for(const site of villages){
    const walls=scene.objects.slice(site.start,site.start+site.count).filter(o=>o.values[10]===30&&o.id.endsWith("-wall"));
    const buildable=(site.regions||[site.bounds]).reduce((sum,[left,right,north,south])=>sum+(right-left)*(south-north),0);
    const area=walls.reduce((sum,o)=>sum+4*o.values[3]*o.values[5],0);
    assert.ok(walls.length>=60&&area/buildable>.62,site.name+" lacks a dense buildable footprint");
    if(site.id==="metro/litchi-lanes"){
      assert.equal(walls.length,176);
      assert.ok(area/buildable>.77);
    }
    if(site.id==="metro/shijing-wai"){
      assert.equal(walls.length,192);
      assert.equal(site.regions.length,4);
      assert.ok(area/buildable>.74);
    }
    if(site.id==="metro/shiqu-quarter"){
      assert.equal(walls.length,72);
      assert.equal(site.regions.length,3);
      for(const z of [1618,1624,1630,1638,1642]){
        assert.ok(Math.abs(e.floor_height(610.64,z,8.1,2.4)-6.18)<.01,"bridge has continuous support");
        assert.ok(Math.abs(e.floor_height(610.64,z,2.5,3)-.27)<.02,"road retains its original surface under the bridge");
        assert.equal(e.static_space_clear(610.64,4.6,z,.44),1,"vehicles have overhead clearance");
      }
    }
    if(site.id==="metro/shijing-wellback"){
      assert.equal(walls.length,66);
      const Fabric=require("../js/city-shuttle-fabric.js");
      const lanes=Fabric.LANES.filter(l=>l.id.startsWith("shijing-wellback-"));
      assert.ok(lanes.filter(l=>l.kind==="side"&&l.width<1.85).length>=36);
      const covered=lanes.find(l=>l.id==="shijing-wellback-side-alley-7-1");
      assert.equal(e.static_space_clear(covered.cross,2.1275,1396.1,.8),1);
      assert.equal(e.static_space_clear(covered.cross,4.12,1396.1,.12),0);
      assert.ok(Math.abs(e.floor_height(covered.cross,1396.1,2.1275,2.5)-.3775)<.002);
    }
    if(site.id==="metro/dieyan-lanes"){
      assert.equal(walls.length,247);
      assert.ok(area/buildable>.66);
      const Fabric=require("../js/city-shuttle-fabric.js");
      const lanes=Fabric.LANES.filter(lane=>lane.id.startsWith("dieyan-lanes-"));
      assert.ok(lanes.filter(lane=>lane.kind==="side"&&lane.width<2).length>=100);
      for(const [prefix,count] of [["tiles",42],["flower-back",24]]){
        assert.ok(lanes.filter(lane=>lane.id.startsWith("dieyan-lanes-"+prefix+"-")&&lane.kind==="side"&&lane.width<1.85).length>=count);
      }
      const covered=lanes.find(lane=>lane.id==="dieyan-lanes-east-side-alley-3-0");
      assert.ok(Math.abs(e.floor_height(covered.cross,1364.91,2.3,2.4)-.3775)<.002);
      assert.equal(e.static_space_clear(covered.cross,2.1275,1364.91,.8),1);
      assert.equal(e.static_space_clear(covered.cross,4.02,1364.91,.06),0);
      const start=Scene.SPAWNS.find(spawn=>spawn.id==="dieyan-lanes-under-eaves");
      e.reset_flight(start.x,start.y,start.z,start.yaw,start.pitch);
      for(let i=0;i<140;i++){
        e.flight_tick(1/60,129,0,0);
        assert.equal(state(e)[7],0);
      }
      assert.ok(state(e)[2]<1356.30,"the flight crosses under the room and reaches the market");
      const bridge=Scene.SPAWNS.find(spawn=>spawn.id==="dieyan-lanes-roof-bridge");
      e.reset_flight(bridge.x,bridge.y,bridge.z,bridge.yaw,bridge.pitch);
      for(let i=0;i<56;i++){
        e.flight_tick(1/60,129,0,0);
        assert.equal(state(e)[7],0,"the roof drainage screen must leave the bridge landing clear");
      }
      assert.ok(state(e)[0]>bridge.x+4.5);
    }
    if(/^metro\/(?:shijing-east|shidong-)/.test(site.id)){
      assert.equal(walls.filter(o=>/parcel-\d+-\d+-\d+-wall$/.test(o.id)).length,site.id.endsWith("-north")?112:64);
      assert.ok(area/buildable>.71,site.name+" must remain densely built after reserving access");
    }
  }
  const sides=require("../js/city-shuttle-litchi.js").LANES.filter(lane=>lane.kind==="side");
  const tight=sides.reduce((a,b)=>a.width<b.width?a:b);
  assert.ok(sides.length>=150&&tight.width>=2&&tight.width<=2.1);
  const z=(tight.start+tight.end)*.5,wall=tight.width*.5;
  assert.equal(e.static_space_clear(tight.cross,2.13,z,.8),1);
  assert.equal(e.static_space_clear(tight.cross-wall-.16,2.13,z,.1),0);
  assert.equal(e.static_space_clear(tight.cross+wall+.16,2.13,z,.1),0);
  assert.equal(e.floor_material(tight.cross,z,2.13,2.4),24);
  for(const z of [2267,2272,2277]){
    assert.equal(e.static_space_clear(-1140,2.45,z,.8),1,"the middle of the alley has flight clearance");
    assert.equal(e.static_space_clear(-1142.35,2.45,z,.12),0,"the west wall is real geometry");
    assert.equal(e.static_space_clear(-1137.65,2.45,z,.12),0,"the east wall is real geometry");
    assert.ok(Math.abs(e.floor_height(-1140,z,2.45,2.4)-.3775)<.001,"the alley has a continuous walkable floor");
    assert.equal(e.floor_material(-1140,z,2.45,2.4),24);
  }
  const Fabric=require("../js/city-shuttle-fabric.js");
  const lanes=Fabric.LANES.filter(l=>l.id.startsWith("shijing-wai-"));
  assert.equal(lanes.length,188);
  const alley=lanes.find(l=>l.id==="shijing-wai-mill-side-alley-3-0");
  for(const [z,upper] of [[1750.92,4.15],[1764.62,4.66]]){
    assert.equal(e.static_space_clear(alley.cross,2.1375,z,.8),1,"the inhabited upper room leaves the alley open");
    assert.equal(e.static_space_clear(alley.cross,upper,z,.12),0,"there is solid structure overhead");
    assert.equal(e.floor_material(alley.cross,z,2.1375,2.4),24);
  }
  const start=Scene.SPAWNS.find(point=>point.id==="shijing-wai-covered-lane");
  e.reset_flight(start.x,start.y,start.z,start.yaw,start.pitch);
  for(let i=0;i<330;i++){
    e.flight_tick(1/60,129,0,0);
    assert.equal(state(e)[7],0,"slow forward flight from the actual starting view must clear both roofs");
  }
  assert.ok(state(e)[2]<1741);
  const covered=Fabric.LANES.find(l=>l.id==="shijing-east-side-alley-7-1");
  assert.ok(covered.width<1.93);
  assert.equal(e.static_space_clear(covered.cross,2.1575,1592.65,.8),1);
  assert.equal(e.static_space_clear(covered.cross,4.76,1592.65,.12),0);
  assert.equal(e.floor_material(covered.cross,1592.65,2.1575,2.4),24);
});

test("every authored portal marked for flight is flyable, including ascending and inclined interior streets",async()=>{
  const scene=Scene.build();const e=await createEngine(scene.packed);
  for(const spawn of Scene.SPAWNS)assert.equal(e.is_space_clear(spawn.x,spawn.y,spawn.z,.8),1,spawn.name+" starts inside a structure");
  const flights=Scene.PASSAGES.filter(p=>p.kind!=="walk");
  assert.ok(flights.length>=161&&Scene.SPAWNS.length>=280);
  for(const passage of flights){
    for(let i=0;i<passage.points.length-1;i++){
      const a=passage.points[i],b=passage.points[i+1],delta=b.map((v,j)=>v-a[j]),length=Math.hypot(...delta),horizontal=Math.hypot(delta[0],delta[2]);
      const yaw=Math.atan2(delta[0],-delta[2]),pitch=Math.atan2(delta[1],horizontal);
      const movement=horizontal<.01?(delta[1]>0?32:64):1,flags=movement|(passage.precise?128:0);
      e.reset_flight(...a,yaw,horizontal<.01?0:pitch);
      let travelled=0;
      for(let frame=0;frame<1800&&travelled<length;frame++){
        e.flight_tick(1/60,flags,0,0);const position=state(e);travelled=Math.hypot(position[0]-a[0],position[1]-a[1],position[2]-a[2]);
        assert.equal(position[7],0,passage.id+" hits a structure in segment "+i);
        assert.equal(e.is_space_clear(...position.slice(0,3),.79),1,passage.id+" clips through geometry");
        if(passage.precise)assert.ok(position[6]<=6.01);
      }
      assert.ok(travelled>=length,passage.id+" cannot traverse the planned space");
    }
  }
});

test("walk portals use sole heights and continuous player control including the seafront evacuation stairs",async t=>{
  const scene=Scene.build(),e=await createEngine(scene.packed);
  const routes=Scene.PASSAGES.filter(p=>p.kind==="walk");
  const {replay}=require("../scripts/city-shuttle-passage-modes.cjs");
  const {walk,flight}=replay(e,routes);
  assert.ok(routes.length>=16&&routes.some(p=>p.id==="tsunami-evacuation-approach"));
  assert.equal(flight.paths,0);
  assert.equal(walk.paths,routes.length);
  assert.deepEqual(walk.failures,[]);
  assert.equal(walk.segments,routes.reduce((n,p)=>n+p.points.length-1,0));
  assert.ok(walk.meters>1460&&walk.frames>41000);
  t.diagnostic(JSON.stringify(walk));
});

test("Silver Bay preserves its physical sign, recessed meter, and two usable approaches",async t=>{
  const scene=Scene.build(),e=await createEngine(scene.packed);
  const values=id=>scene.objects.find(o=>o.id==="metro/"+id).values;
  const sign=part=>values("silver-shift-lane/"+part);
  const post=sign("river-direction-post"),plate=sign("river-direction-plate"),pad=sign("rear-concrete");
  const meter=values("west-river-blocks/west-river-blocks-court-2-1-1-service-box--1-2");
  for(const v of [post,plate,pad,meter])assert.equal(v[17],1);
  assert.ok(Math.abs(post[1]-post[4]-pad[1]-pad[4])<.001);
  assert.ok(Math.abs(post[0]-pad[0])+post[3]<pad[3]&&Math.abs(post[2]-pad[2])+post[5]<pad[5]);
  assert.ok(Math.abs(post[0]-plate[0])<plate[3]&&Math.abs(post[2]-plate[2])<plate[5]+post[5]);
  for(const dx of [-.06,.06])for(const dz of [-.07,0,.07]){
    const y=e.floor_height(post[0]+dx,post[2]+dz,.8,1);
    assert.ok(Math.abs(y-post[1]+post[4])<.001);
  }
  for(const i of [0,1,2,3,4,6,7,8,9]){
    const glyph=sign("river-direction-"+i);
    assert.ok(Math.abs(glyph[0]-plate[0])+glyph[3]<plate[3]);
    assert.ok(Math.abs(glyph[1]-plate[1])+glyph[4]<plate[4]&&glyph[2]<plate[2]);
  }
  assert.ok(meter[1]-meter[4]>.50&&meter[1]+meter[4]<1.18);
  // Original blocking frames (segment/frame): 0/172 on approach,
  // 1/0 at the turn and 3/290 beside the utility box. Retain the old
  // centreline for both the camera and a pedestrian's return journey.
  const route=Scene.PASSAGES.find(p=>p.id==="silver-shift-lane-river");
  assert.deepEqual(route.points.map(([x,,z])=>[x,z]),[
    [-1295.6,492],[-1295.6,510],[-1256,510],[-1256,552],[-1209,552],[-1209,651],[-1207,652]
  ]);
  for(let j=1;j<route.points.length;j++){
    const a=route.points[j-1],b=route.points[j],dx=b[0]-a[0],dz=b[2]-a[2],span=Math.hypot(dx,dz),n=Math.ceil(span*20);
    for(let i=0;i<=n;i++){
      const [x,y,z]=a.map((v,k)=>v+(b[k]-v)*i/n);
      assert.equal(e.is_space_clear(x,y,z,.8),1,"flight elbow "+j+" at "+[x,y,z]);
      for(const side of [-.35,0,.35]){
        const u=x+side*dz/span,v=z-side*dx/span,h=e.floor_height(u,v,1,1.6);
        assert.ok(h>.24&&h<.46);
        assert.equal(e.static_space_clear(u,h+.69,v,.32),1);
        assert.equal(e.static_space_clear(u,h+1.32,v,.24),1);
      }
    }
  }
  const start=Scene.PLAYER_SPAWNS.find(p=>p.id==="silver-shift-lane-street-entry");
  const player=require("../scripts/city-shuttle-corridor-probes.cjs").pedestrian(e);
  assert.equal(e.reset_player(start.x,start.y,start.z,start.yaw,start.pitch),1);
  for(const [x,,z] of route.points)player.walk(x,z);
  for(const [x,,z] of route.points.slice(0,-1).reverse())player.walk(x,z);
  player.walk(start.x,start.z);
  const run=player.report();
  assert.ok(run.distance>515&&run.worstStep<.05);
  t.diagnostic(JSON.stringify(run));
});

test("pitch and roll geometry keeps collision in the actual rotated space",async()=>{
  const ramp=object(0,10,0,50,1,20);ramp[25]=Math.PI/4;
  const e=await createEngine(ramp);assert.equal(e.is_space_clear(5,15,0,.8),0);assert.equal(e.is_space_clear(5,4,0,.8),1);
  e.reset_flight(5,2,0,0,0);let firstHit=null;
  for(let i=0;i<120;i++){e.flight_tick(1/60,32,0,0);const p=state(e);if(p[7]&&!firstHit)firstHit=p;assert.equal(e.is_space_clear(...p.slice(0,3),.79),1,"sliding must not enter the rotated slab");}
  assert.ok(firstHit&&firstHit[1]>12&&firstHit[1]<15,"first contact must occur at the inclined local surface");
});

test("world signs have shaped lettering instead of repeating one glyph across a rectangle",async()=>{
  const front=object(0,10,0,20,20,1);front[10]=8;front[11]="O".charCodeAt(0);front[17]=0;
  const back=object(0,10,-20,20,20,3);back[7]=1;back[8]=.15;back[9]=.05;back[10]=0;
  const e=await createEngine(new Float32Array([...front,...back]));const index=(40*181+90)*4;
  e.reset_flight(0,10,25,0,0);const hole=render(e,181,81);assert.ok(hole[index+1]>hole[index+2],"letter O must reveal the red background at its centre");
  e.reset_flight(-8,10,25,0,0);const stroke=render(e,181,81);assert.ok(stroke[index+2]>stroke[index+1],"letter O must keep the green side stroke");assert.equal(stroke[index],"+".charCodeAt(0));
  const G=require("../js/city-shuttle-geometry"),side=new G.Builder("sign");
  side.site("turned","Turned sign",0,0,"The lettering follows a board facing across the path",b=>{
    b.text("face","PARK",7,2,5,"ivory",.5,{yaw:Math.PI/2});
  });
  const letters=side.finish().objects;
  assert.ok(letters.every(o=>Math.abs(o.values[0]-7)<.0001&&o.values[6]===Math.PI/2));
  assert.deepEqual(letters.map(o=>o.values[2]),[5.75,5.25,4.75,4.25]);
});

test("authored signs show the real ASCII word at distance with no letters drawn through walls",async()=>{
  const G=require("../js/city-shuttle-geometry.js"),columns=120,rows=60;
  async function sign(overlap){
    const b=new G.Builder("sign");
    b.site("market","Market",0,0,"Raised lettering on a street board",()=>{
      b.part("back",0,20,-361,25,12,1,"teal");
      b.text("letters","TEA",0,20,-360,"ivory",6.6);
      if(overlap)b.part("pillar",-1.59,20,-180,4,16,.75,"stone");
    });
    const e=await createEngine(b.finish().packed);
    e.reset_flight(-3.2,20,0,0,0);
    const pixels=render(e,columns,rows);
    return Array.from({length:3},(_,i)=>String.fromCharCode(pixels[(30*columns+59+i)*4])).join("");
  }
  assert.equal(await sign(false),"TEA");
  assert.match(await sign(true),/^T[^E]A$/);
});

test("public route and aliases lead to the trailer, with gameplay in an inert developer template",()=>{
  const site=require("../js/site-pages"),meta=site.pages["city-shuttle"];
  const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
  function template(id){
    const start=html.indexOf('<template id="'+id+'"');
    assert.notEqual(start,-1,id);
    return html.slice(start,html.indexOf("</template>",start));
  }
  for(const old of ["anomaly-bureau","ascii-void"]){
    assert.equal(site.key(old),"city-shuttle");
    assert.equal(site.resolve("#/"+old),"city-shuttle");
    assert.equal(site.pages[old].indexable,false);
  }
  assert.equal(meta.title,"小盗猎车手 Petty Theft Auto");
  assert.equal(meta.lifecycle,"__page_city_shuttle_trailer");
  assert.ok(meta.js.every(url=>/city-shuttle-trailer(?:-cuts|-timeline|-fullscreen)?\.js/.test(url)));
  assert.ok(meta.trailerSceneJs.some(url=>/city-shuttle-trailer-scene\.js/.test(url)));
  assert.ok(meta.trailerSceneJs.every(url=>!/(?:city-shuttle|city-shuttle-engine-url)\.js/.test(url)));
  assert.ok(meta.citySceneJs.some(url=>/city-shuttle-scene\.js/.test(url)));
  assert.ok(meta.citySceneJs.every(url=>!/(?:city-shuttle|city-shuttle-engine-url)\.js/.test(url)));
  assert.ok(meta.developerJs.some(url=>/city-shuttle\.js/.test(url)));
  const publicTemplate=template(meta.templateId);
  assert.match(publicTemplate,/data-trailer-play/);
  assert.match(publicTemplate,/<button\b[^>]*\bdata-trailer-fullscreen(?:\s|>)/);
  assert.match(publicTemplate,/<img\b[^>]*\bdata-trailer-logo\b[^>]*\/logo\/petty-theft-auto-title\.png/);
  assert.doesNotMatch(publicTemplate,/data-cs-root|data-cs-start|114514/);
  const developerTemplate=template("page-city-shuttle-developer");
  assert.doesNotMatch(developerTemplate,/data-cs-score|data-cs-mission|data-cs-seed|随机城市/);
  assert.doesNotMatch(developerTemplate,/data-cs-view|data-cs-terminal/,"the playable stage has only the original view");
  for(const control of ["ground","startpoint","perspective","map-panel","talk-panel"]){
    assert.match(developerTemplate,new RegExp("data-cs-"+control));
  }
});
