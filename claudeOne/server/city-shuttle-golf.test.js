const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const Scene=require("../js/city-shuttle-scene.js");
const Course=require("../js/city-shuttle-course.js");
const Club=require("../js/city-shuttle-club.js");
const Golf=require("../js/city-shuttle-golf.js");
const GolfPlay=require("../js/city-shuttle-golf-play.js");
const City=require("../js/city-shuttle-city.js");
const Geometry=require("../js/city-shuttle-geometry.js");
const Life=require("../js/city-shuttle-life.js");
const Streets=require("../js/city-shuttle-streets.js");
const Audio=require("../js/city-shuttle-audio.js");
const root=path.resolve(__dirname,"..");
const asset=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
const wasm=fs.readFileSync(path.join(root,asset));

async function engine(packed){
  const e=(await WebAssembly.instantiate(wasm,{})).instance.exports;
  const count=packed.length/Scene.STRIDE,ptr=e.scene_buffer(count);
  assert.ok(ptr);
  new Float32Array(e.memory.buffer,ptr,packed.length).set(packed);
  assert.equal(e.scene_commit(count),count);
  return e;
}
let loaded;
function city(){
  loaded||=engine(Scene.build().packed);
  return loaded;
}
function floor(e,x,z,y){return e.floor_height(x,z,y+.85,2.9);}

function roundPlayer(e){
  const game=GolfPlay.create();
  let time=0;
  function place(p){return e.reset_player(p.x,p.y,p.z,p.yaw||0,p.pitch||0)===1;}
  function feet(){const [x,y,z]=new Float32Array(e.memory.buffer,e.state_ptr(),3);return {x,y,z};}
  const hooks={
    ground:(x,z,up,depth)=>e.floor_height(x,z,up,depth),
    clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1,
    placePlayer:place,
    sight:(p,q)=>e.static_camera_distance(p.x,p.y+.89,p.z,q[0],q[1]+.89,q[2])>.98,
  };
  function action(name,id){return game.action(name,id,feet(),time,hooks);}
  function state(){return game.hud(feet(),time,hooks);}
  function steps(seconds,turn=0){
    for(let i=0;i<Math.ceil(seconds*60);i++){time+=1/60;game.update(1/60,turn,time,hooks,feet());}
  }
  function wait(phase){
    for(let i=0;i<176;i++){if(state().phase===phase)return;steps(1/8);}
    assert.equal(state().phase,phase);
  }
  function walkTo(target){
    const [x,z]=target,y=Course.heightAt(x,z);
    assert.ok(place({x,y,z}),"the golfer cannot stand beside the target");
  }
  function approachBall(){
    const {marker}=state();
    walkTo([marker.x-.42,marker.z+.78]);
  }
  function takeShot(power){
    assert.ok(action("charge"));
    steps(power*GolfPlay.CHARGE_SECONDS);
    assert.ok(action("strike"));
    assert.ok(game.locked());
    const camera=()=>1;
    const third=game.playerPose(false,time,Life.PLAYER_PROFILE,camera),first=game.playerPose(true,time,Life.PLAYER_PROFILE,camera);
    assert.ok(third.player.showBody&&!first.player.showBody&&first.golfAction.pose.golf.hands.length===2);
    assert.notDeepEqual(third.state.slice(0,3),first.state.slice(0,3));
    assert.equal(first.player.x,third.player.x);
  }
  return {game,place,action,state,steps,wait,walkTo,approachBall,takeShot,world:()=>game.world(time),time:()=>time};
}

test("a player can borrow clubs, play and retrieve both balls, then return the course to its scheduled golfers",async()=>{
  const e=await city(),run=roundPlayer(e);
  for(const station of Club.PLAY_STATIONS){
    assert.ok(Scene.PLAYER_SPAWNS.includes(station.spawn));
    assert.ok(City.MAP.landmarks.includes(station.spawn));
    assert.ok(run.place(station.spawn));
  }
  for(const [index,hole] of Course.HOLES.entries()){
    assert.ok(run.place(Club.PLAY_STATIONS[index].spawn));
    assert.ok(run.action("activate",hole.id));
    run.wait("ready");
    const reserved=run.world().reservations[hole.id];
    assert.equal(reserved.aside,1);
    assert.ok(reserved.reserved);
    run.approachBall();
    assert.ok(run.action("activate","golf-address"));
    assert.ok(run.action("club"));assert.match(run.state().club,/挖起/);
    assert.ok(run.action("club"));assert.match(run.state().club,/推杆/);
    assert.ok(run.action("club"));
    run.steps(.02,1);
    run.steps(.02,-1);
    run.takeShot(index===0?.795:.735);
    run.wait("flight");
    assert.ok(run.world().ball[1]>Course.heightAt(...hole.tee)+3);
    run.wait("ready");
    assert.equal(run.state().lie,"果岭");
    assert.ok(run.state().guide>.15&&run.state().guide<.59);
    assert.equal(run.world().reservations[hole.id].clock,reserved.clock);
    run.approachBall();
    assert.ok(run.action("activate","golf-address"));
    run.takeShot(run.state().guide);
    run.wait("collect");
    assert.ok(run.world().ball[1]<Course.heightAt(...hole.cup)-.08);
    run.approachBall();
    assert.ok(run.action("activate","golf-collect"));
    run.wait(index===0?"next":"score");
    assert.equal(run.state().card[index].strokes,2);
    assert.equal(run.world().ball,null);
    if(index===0)assert.equal(run.state().marker,Club.PLAY_STATIONS[1].spawn);
    run.steps(2.2);
    assert.ok(!run.world().reservations[hole.id].reserved);
    assert.ok(run.world().reservations[hole.id].clock>reserved.clock);
  }
  assert.deepEqual(run.state().card.map(result=>result.id),Course.HOLES.map(hole=>hole.id));
  assert.ok(run.action("finish"));
  assert.equal(run.state().phase,undefined);
});

test("putting guidance obeys cancellation, out-of-bounds drops cost a stroke, and the second tee walk is physically continuous",async()=>{
  const e=await city(),run=roundPlayer(e);
  assert.ok(run.place(Club.PLAY_STATIONS[2].spawn));
  assert.ok(run.action("activate",Course.PRACTICE.id));
  run.wait("ready");
  run.approachBall();
  assert.ok(run.action("activate","golf-address"));
  assert.ok(run.action("charge"));run.steps(.38);
  assert.ok(run.action("cancel-power"));assert.ok(!run.action("strike"));
  assert.equal(run.state().power,0);assert.equal(run.state().strokes,0);
  run.takeShot(run.state().guide);run.wait("collect");
  run.approachBall();assert.ok(run.action("activate","golf-collect"));run.wait("score");
  assert.equal(run.state().card[0].strokes,1);

  assert.ok(run.place(Club.PLAY_STATIONS[0].spawn));
  assert.ok(run.action("activate",Course.HOLES[0].id));run.wait("ready");
  run.approachBall();assert.ok(run.action("activate","golf-address"));
  run.steps(Math.PI/.64,1);run.takeShot(1);run.wait("drop");
  assert.match(run.state().detail,/出界/);assert.equal(run.state().strokes,2);
  run.walkTo([1460,2565]);assert.equal(run.action("activate","golf-drop"),false);
  run.approachBall();assert.ok(run.action("activate","golf-drop"));assert.equal(run.state().phase,"ready");
  const away=Scene.PLAYER_SPAWNS[0];
  assert.ok(run.place(away));run.game.resetView(run.time(),away);run.steps(2.1);
  assert.equal(run.state().phase,undefined);
  assert.ok(!run.world().reservations[Course.HOLES[0].id].reserved);

  const pond=Course.POND,[x,z]=[pond.x-35,pond.z];
  const water=Golf.hit([x,Course.heightAt(x,z)+Course.BALL_RADIUS,z],0,.55,GolfPlay.CLUBS[1],null);
  assert.equal(water.state,"water");
  assert.ok(Math.abs(water.end[1]-(pond.water+Course.BALL_RADIUS))<.001);
  assert.ok(Scene.PLAYER_SPAWNS.includes(Club.PAVILION)&&run.place(Club.PAVILION));
  for(const walk of Club.TEE_WALKS){
    assert.ok(City.MAP.golfWalks.includes(walk));
    for(let i=1;i<walk.points.length;i++){
      const a=walk.points[i-1],b=walk.points[i];
      for(let piece=0;piece<=8;piece++){
        const [x,y,z]=a.map((n,j)=>n+(b[j]-n)*piece/8),ground=floor(e,x,z,y);
        assert.ok(Math.abs(ground-y)<.18,walk.id+" loses its walking surface");
        assert.equal(e.static_space_clear(x,ground+.87,z,.34),1,walk.id+" is blocked");
      }
    }
  }
  const link=Club.TEE_WALKS.at(-1).points;
  for(const index of [38,51,54]){
    const p=link[index],a=link[index-1],b=link[index+1];
    const dx=b[0]-a[0],dz=b[2]-a[2],span=Math.hypot(dx,dz);
    for(const sign of [-1,1]){
      const nx=sign*dz/span,nz=-sign*dx/span,x=p[0]+nx*3.1,z=p[2]+nz*3.1;
      const y=floor(e,x,z,Course.heightAt(x,z)),yaw=Math.atan2(-nx,nz);
      assert.ok(run.place({x,y,z,yaw}));
      for(let step=0;step<135;step++)e.player_tick(1/60,1,0,0);
      const [endX,,endZ]=new Float32Array(e.memory.buffer,e.state_ptr(),3);
      assert.ok((endX-p[0])*nx+(endZ-p[2])*nz<-.66,"the player is blocked at the path shoulder");
    }
  }
});

test("the course has continuous playable contours, three hollow cups and stable transitions into the public road",async()=>{
  const e=await city();
  for(const hole of [...Course.HOLES,Course.PRACTICE]){
    const [x,z]=hole.cup,y=Course.heightAt(x,z);
    assert.ok(Math.abs(floor(e,x,z,y)-(y-Course.CUP_DEPTH))<.001);
    assert.equal(e.static_space_clear(x,y-.05,z,.016),1,"the cup interior is open enough for the ball");
    for(const dx of [-1.735,-1,-.075,.075,1,1.735])for(const dz of [-1.735,-.59,0,.59,1.735]){
      const px=x+dx,pz=z+dz,top=Course.heightAt(px,pz);
      assert.ok(Math.abs(floor(e,px,pz,top)-top)<.014,hole.id+" has a gap around its cup");
      assert.equal(e.floor_material(px,pz,top+.83,2),39);
    }
  }
  for(const bunker of Course.BUNKERS){
    const y=Course.heightAt(bunker.x,bunker.z);
    assert.equal(e.floor_material(bunker.x,bunker.z,y+.83,2),40);
    assert.ok(y<Course.heightAt(bunker.x,bunker.z+bunker.rz+2.3)+.12,"the sand is part of a cut in the landscape");
  }
  const source=Club.WALKS[0].points[0];
  assert.ok(Math.abs(source[1]-floor(e,source[0],source[2],source[1]))<.007);
  assert.ok(Math.abs(floor(e,1591,2211.4,.41)-.41)<.007,"the access route reaches the existing sidewalk");
  for(const sp of Club.SPAWNS)assert.equal(e.static_space_clear(sp.x,sp.y,sp.z,.8),1);
  for(const access of Club.PASSAGES) {
    const [a,c]=access.points;
    for(let step=0;step<=40;step++){
      const p=a.map((v,i)=>v+(c[i]-v)*step/40);
      assert.equal(e.static_space_clear(...p,.8),1,access.id+" intersects a building");
    }
  }
});

test("each cart completes a full outing on the paved lane while the golfer uses the actual floor",async()=>{
  const e=await city(),ground=(x,z,above)=>e.floor_height(x,z,above,2);
  for(const r of Golf.rounds()){
    let golfUse=0,returning=0,maxCart=0,sites=new Set();
    for(let t=0;t<r.period;t+=.09){
      const a=Golf.group(r,t,ground),p=a.actor.pose;
      sites.add(a.phase);
      const onFloor=floor(e,p.x,p.z,p.y);
      assert.ok(Number.isFinite(onFloor)&&Math.abs(onFloor-p.y)<.10,r.hole.id+" golfer floats or sinks at "+t);
      assert.equal(e.static_space_clear(p.x,p.y+1,p.z,.26),1,r.hole.id+" golfer intersects the grounds");
      if(!a.cart)continue;
      const c=a.cart.pose;
      assert.ok(Math.abs(floor(e,c.x,c.z,c.y)-c.y)<.035,r.hole.id+" cart is off the built lane");
      assert.equal(e.static_space_clear(c.x,c.y+.9,c.z,.45),1);
      for(const side of [-1,1])for(const end of [-1,1]){
        const wheel=a.cart.wheelY[side+"-"+end],z=end*.766,x=side*.544;
        const rotated=wheel*Math.sin(c.pitch)+z*Math.cos(c.pitch);
        const px=c.x+x*Math.cos(c.yaw)+rotated*Math.sin(c.yaw),pz=c.z-x*Math.sin(c.yaw)+rotated*Math.cos(c.yaw);
        const tyre=c.y+wheel*Math.cos(c.pitch)-z*Math.sin(c.pitch)-.245;
        assert.ok(Math.abs(floor(e,px,pz,tyre)-tyre)<.014,r.hole.id+" loses tyre contact at "+t);
      }
      if(a.cart.speed>0){
        if(t<r.exit)golfUse++;else returning++;
      }
      maxCart=Math.max(maxCart,a.cart.travel);
    }
    if(r.iron){
      assert.ok(golfUse>150&&returning>150&&maxCart>235);
      assert.ok(sites.has("carry")&&sites.has("bounce")&&sites.has("walk"));
    }
    assert.ok(sites.has("putt")&&sites.has("holed")&&sites.has("retrieve"));
  }
  for(const p of Club.CART_PATHS.concat(Club.CART_RETURNS)){
    const r={points:p.points},track=Streets.segments(r);
    for(let d=.2;d<track.length;d+=.73){
      for(const wheel of [-.56,.56]){
        const at=Streets.sample(r,d,wheel);
        const y=floor(e,at.x,at.z,at.y);
        assert.ok(Math.abs(y-at.y)<.156&&e.floor_material(at.x,at.z,y+.8,2)===24,p.id+" has a gap in the lane");
      }
    }
  }
});

test("both grips and the clubface coincide at impact and physically simulated shots finish below the rim",async()=>{
  const e=await city();
  for(const r of Golf.rounds()){
    for(const shot of [r.iron,r.putting].filter(Boolean)){
      const putting=shot===r.putting,at=Golf.stroke(shot.start,shot.aim,r.profile,0,putting);
      const p=at.pose,ball=[shot.start[0]-p.x,shot.start[1]-p.y,shot.start[2]-p.z];
      const center=[ball[0]*Math.cos(p.yaw)-ball[2]*Math.sin(p.yaw),ball[1],ball[0]*Math.sin(p.yaw)+ball[2]*Math.cos(p.yaw)];
      const dx=at.club.head[0]-(putting?.029:.032)-center[0];
      assert.ok(Math.abs(dx-Course.BALL_RADIUS)<.0008&&Math.abs(at.club.head[2]-center[2])<.0008);
      for(const hand of p.golf.hands){
        const v=hand.map((n,i)=>n-at.club.grip[i]),axis=at.club.axis;
        const along=v.reduce((sum,v,i)=>sum+v*axis[i],0);
        assert.ok(Math.hypot(...v.map((v,i)=>v-along*axis[i]))<.0001,"the hand wanders away from the shaft");
      }
      let maxHeight=0;
      for(const ball of shot.samples.filter((_,i)=>i%11===0)){
        const terrain=Course.heightAt(ball.x,ball.z),surface=floor(e,ball.x,ball.z,terrain);
        maxHeight=Math.max(maxHeight,ball.y-terrain);
        assert.ok(ball.y+ .006>=surface+Course.BALL_RADIUS,"the ball clips through solid turf");
      }
      if(putting){
        assert.equal(shot.state,"holed");
        const [x,z]=r.hole.cup,base=Course.heightAt(x,z)-Course.CUP_DEPTH;
        assert.ok(Math.hypot(shot.end[0]-x,shot.end[2]-z)<.033);
        assert.ok(Math.abs(shot.end[1]-base-Course.BALL_RADIUS)<.001);
      }else{
        assert.ok(maxHeight>12&&shot.bounces>=2&&shot.firstImpact&&shot.duration>7);
        assert.equal(Course.surfaceAt(shot.end[0],shot.end[2]).turf.detail,3);
      }
    }
  }
});

test("original and character views keep the same shot and score while supplying positioned sound cues",()=>{
  const r=Golf.rounds()[0],camera=[r.hole.tee[0]-2,4,r.hole.tee[1]-2,2.15,-.09];
  const world=new Life.World();
  world.update(r.hit+.04,null,camera);
  const text=world.frame(camera,null,16/9,false),original=world.frame(camera,null,16/9,true);
  const event=text.events.find(e=>e.id===r.hole.id);
  assert.equal(event.phase,"carry");assert.equal(event.strokes,1);
  assert.deepEqual(text.events,original.events);
  assert.deepEqual(text.packed,original.packed);
  assert.ok(original.people.length>0);
  const hit=original.audio.find(source=>source.id===r.hole.id+"-iron");
  assert.ok(hit&&hit.oneShot&&hit.x===r.iron.start[0]&&hit.z===r.iron.start[2]);
  for(const kind of ["golf-strike","golf-cup","golf-cart"]) {
    const sample=Audio.synthesize(kind,22050,.4,1);
    assert.ok(sample.some(x=>Math.abs(x)>.05)&&sample.every(Number.isFinite));
  }
});

test("a sub-cell golf ball appears in ASCII at its measured point and vanishes behind an obstruction",async()=>{
  const columns=118,rows=60,aspect=1.7;
  async function render(blocked){
    const staticParts=new Geometry.Builder("test");
    if(blocked)staticParts.site("screen","Screen",0,0,"A partition in the exact sightline",b=>b.part("block",.13,4,-28.5,.085,1,.18,"stone"));
    const moving=new Geometry.Builder("test");
    moving.site("ball","Ball",0,0,"A forty-two millimetre ball between the main rays",b=>{
      const r=Course.BALL_RADIUS;
      b.ball("actual",.26,4,-57,r,r,r,"ivory",{material:42,solid:false});
    });
    const e=await engine(staticParts.finish().packed),ptr=e.dynamic_buffer(1);
    new Float32Array(e.memory.buffer,ptr,26).set(moving.finish().packed);
    assert.equal(e.dynamic_commit(1),1);
    e.reset_flight(0,4,0,0,0);
    const data=e.render_ascii(columns,rows,aspect);
    return String.fromCharCode(new Uint8Array(e.memory.buffer,data,columns*rows*4)[(30*columns+59)*4]);
  }
  assert.equal(await render(false),"*");
  assert.equal(await render(true)," ");
});
