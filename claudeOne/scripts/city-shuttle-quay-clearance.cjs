/* Offline MOD-11A authoring guard. This is a no-encroachment test, not a
 * vacancy certificate and not a declaration that the port is disused. */
'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const Scene=require('../js/city-shuttle-scene'),City=require('../js/city-shuttle-city');
const C=require('./city-shuttle-clearance.cjs'),V=require('./city-shuttle-vacancy.cjs');
const {loadPhysics}=require('./city-shuttle-civic-seams.cjs');
const {pedestrian}=require('./city-shuttle-corridor-probes.cjs');
const Fish=require('../js/city-shuttle-toxic-fishing'),Life=require('../js/city-shuttle-life');
const FishLot=require('../js/city-shuttle-toxic-fishing-lot');
const G=require('../js/city-shuttle-geometry'),T=require('../js/city-shuttle-transit');
const Ferry=require('../js/city-shuttle-ferry-sites'),WaterBus=require('../js/city-shuttle-waterbus');
const OWNER='port-repair/crane-seven',Y=.36;
const LAND='metro/city-ground/north-east-land',YARD='metro/block-port-crane-yard',APRON=YARD+'/quay';
const CORE=[2711,-1319,2794,-1235],FRAME=C.expand(CORE,15);
const BANDS={
  west:[2696,-1334,2711,-1220],east:[2794,-1334,2809,-1220],
  north:[2711,-1334,2794,-1319],south:[2711,-1235,2794,-1220],
  freight:[2711,-1260,2794,-1252],
  gateWest:[2751.75,-1252,2756.25,-1235],gateEast:[2783.75,-1252,2788.25,-1235]
};
function gap(a,b=CORE){
  return Math.hypot(Math.max(0,a[0]-b[2],b[0]-a[2]),Math.max(0,a[1]-b[3],b[1]-a[3]));
}
function nearest(rows,filter=()=>true){
  let best=null,count=0;
  for(const row of rows)if(filter(row)){
    const distance=gap(row.a);
    assert.ok(Number.isFinite(distance),'invalid projection '+row.id);
    if(!best||distance<best.distance)best={id:row.id,distance,box:row.a};
    count++;
  }
  assert.ok(best,'missing protected geometry');
  return {...best,count};
}
function fishing(){
  assert.equal(City.MAP.fishingWalk,Fish.ACCESS);
  const points=Fish.ACCESS.points.map(([x,,z])=>({x,z})).concat(Fish.PEGS,Fish.PEGS.map(p=>p.cast),Fish.TABLE,Fish.SPAWN);
  const x=points.map(p=>p.x),z=points.map(p=>p.z);
  const box=C.expand([Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)],Fish.RAMP_WIDTH);
  assert.ok(gap(box)>25&&!C.overlap(box,FRAME),'fishing access / casting conflict');
  return {box,distance:gap(box),pegs:Fish.PEGS.length};
}
// The frame and 8m cross-aisle are design reserves, not measurements of
// existing freight. Include all overhangs in world space.
function checkPiece(o){
  assert.ok(C.inside(C.expand(CORE,C.PAD),o.a),'outside repair lot: '+o.id);
  if(o.a[5]<Y-C.PAD||o.a[4]>Y+6+C.PAD||o.v[17]===0&&o.a[5]<Y+.04)return;
  for(const [name,rect] of Object.entries(BANDS)){
    if(name.startsWith('gate')&&o.a[4]>Y+2.8+C.PAD)continue;
    if(C.overlap(C.expand(rect,-C.PAD),o.a))throw Error(name+' clearance: '+o.id);
  }
}
function oldUse(scene){
  // Query at least 500m on every side. Any omitted AABB is farther
  // than the accepted minimum in each reported local category.
  const bounds=C.expand(CORE,500);
  const idx=V.indexScene(scene,[LAND,APRON].map(surface=>({surface,bounds})));
  const rows=idx.query(bounds),quay=idx.lookup.get(APRON),land=idx.lookup.get(LAND);
  for(const [o,mat,h] of [[quay,2,Y],[land,7,-.1]]){
    assert.ok(o&&o.v[17]===1&&o.v[10]===mat&&Math.abs(o.a[5]-h)<C.PAD&&C.flatContains(o.v,FRAME),'broken quay support');
  }
  const added=rows.filter(o=>o.site?.id===OWNER);
  assert.equal(added.length,scene.objects.filter(o=>o.owner===OWNER).length,'unresolved repair instance');
  added.forEach(checkPiece);
  for(const o of rows)if(o!==quay&&o.site?.id!==OWNER&&o.a[5]>=Y-C.PAD)
    assert.ok(!C.overlap(o.a,FRAME),'existing apron use: '+o.id);
  const reserved=V.reservations({bounds:FRAME},Y,idx);
  const spawns=new Set(Scene.PLAYER_SPAWNS.filter(p=>p.siteId===OWNER).map(p=>'entry/'+p.id));
  for(const {id,rect} of reserved)
    assert.ok(spawns.has(id)&&C.inside(CORE,rect),'existing reservation: '+id);
  const probes={
    crane:o=>o.id.startsWith(YARD+'/crane-'),stacks:o=>o.id.startsWith(YARD+'/container-stack-'),
    wall:o=>o.id===YARD+'/quay-wall',ring:o=>o.site?.id==='metro/road-ring-express',
    piers:o=>o.site?.id==='metro/road-ring-express'&&/\/(?:pier-|viaduct-pier)/.test(o.id),
    ramp:o=>o.site?.id==='metro/road-port-ramp',rail:o=>o.site?.id==='metro/metro-loop-L1',
    sea:o=>o.id==='metro/city-ground/open-water-2'&&o.v[10]===3&&o.v[17]===0,
    fishing:o=>o.id.startsWith('fishing/'),desk:o=>o.id==='fishing/toxic-fishing/scoreboard'
  };
  const fixed={};
  for(const [id,filter] of Object.entries(probes)){
    const hit=nearest(rows,filter);
    assert.ok(hit.distance>=15&&hit.distance<500,id+' projection changed');fixed[id]=hit;
  }
  return {fixed,added:added.length,apron:quay.a,fishing:fishing()};
}
function surface(e){
  const result={};
  for(const [id,[x0,z0,x1,z1]] of Object.entries(BANDS)){
    let points=0;
    const nx=Math.ceil((x1-x0-.70)*2),nz=Math.ceil((z1-z0-.70)*2);
    for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
      const x=x0+.35+(x1-x0-.7)*i/nx,z=z0+.35+(z1-z0-.7)*j/nz;
      const h=e.floor_height(x,z,Y+.7,1.1);
      if(Math.abs(h-Y)>C.PAD||!Number.isFinite(h)||e.floor_material(x,z,Y+.7,1.1)!==2)
        throw Error('broken apron '+[id,x,z,h]);
      for(const dy of [.31,.74,1.15,1.55])if(e.static_space_clear(x,h+dy,z,.28)!==1)
        throw Error('blocked apron '+[id,x,z,dy]);
      points++;
    }
    result[id]=points;
  }
  return result;
}
function walks(e){
  const {x,y,z,yaw,pitch}=Fish.SPAWN;
  assert.equal(e.reset_player(x,y,z,yaw,pitch),1);
  const p=pedestrian(e);
  const west=[[2812,-1199.2],[2754,-1199.2],[2754,-1235]];
  const east=[[2817,-1198],[2817,-1226],[2786,-1226],[2786,-1235]];
  const gate=[[2754,-1256],[2786,-1256]],reverse=a=>a.slice().reverse();
  function trace(a){for(const [u,v] of a)p.walk(u,v);}
  trace([...west,...reverse(west).slice(1),[x,z]]);
  const primary=p.report();
  trace([...east,...reverse(gate),...reverse(west),[x,z],...west,...gate,...reverse(east),[x,z]]);
  const ring=[[2801.5,-1226],[2801.5,-1256],[2703.5,-1256],[2703.5,-1326],[2801.5,-1326],
    [2801.5,-1256],[2703.5,-1256],[2703.5,-1226],[2801.5,-1226]];
  trace([[2817,-1198],[2817,-1226],...ring,...reverse(ring),[2817,-1226],[2817,-1198],[x,z]]);
  const total=p.report();
  assert.ok(total.worstStep<C.PAD&&total.distance>1300);
  return {primary,total};
}

function casts(){
  // Sample real E/F responses and rendered rods, float, flexing line and
  // releases. Movement from the station is a separate native walk test.
  const {box}=fishing(),game=Fish.create(),seen=new Set();
  let time=0,parts=0,frames=0,min=Infinity;
  const update=(p,dt=0)=>game.update({p,dt,minutes:785});
  function act(p,key){
    const {at,serial}=game.view();
    assert.equal(game.act({key,at,serial},p),true);update(p);
  }
  update(Fish.TABLE);act(Fish.TABLE,'E');
  for(const p of Fish.PEGS){
    update(p);act(p,'E');
    let landed=false;
    for(let i=0;i<240;i++){
      const b=new G.Builder('fishing-live');
      assert.equal(FishLot.draw(b,[],game,[p.x,p.y,p.z],time,false),true);
      const w=game.world();
      if(!w)break;
      seen.add(w.phase);
      const meshes=geometry(b).filter(o=>o.id.startsWith('fishing-live/glow-cast/'));
      // A glove is recycled ashore; it disappears without a splash ring.
      assert.ok(meshes.length||w.phase==='release'&&w.id==='glove'&&w.age>=.96*.92,'missing cast geometry');
      for(const o of meshes){
        assert.ok(C.inside(box,o.a),'cast reached outside its reserve: '+o.id);
        min=Math.min(min,gap(o.a));parts++;
      }
      const {phase,pulse}=game.view();
      if(pulse==='sink'||phase==='fight'&&(pulse==='pull'||pulse==='give'))act(p,pulse==='give'?'F':'E');
      else if(phase==='landed'){act(p,'E');landed=true;}
      update(p,.1);time+=.1;frames++;
    }
    assert.ok(landed);
  }
  assert.equal(update(Fish.TABLE).phase,'finish');
  return {phases:[...seen],parts,frames,distance:min};
}
function vehicles(world=new Life.World()){
  // World adds the two express services outside Life.CIRCUITS.
  const paths=world.routes.flatMap(r=>r._path.segments.map(({a,b},i)=>{
    const rect=[Math.min(a[0],b[0]),Math.min(a[2],b[2]),Math.max(a[0],b[0]),Math.max(a[2],b[2])];
    // Express lanes have no stops. Reserve extra manoeuvring space for
    // buses pulling over and the shift taxi on the other routes.
    const pad=Math.abs(r.lane)+(/^express-/.test(r.id)?9:22);
    return {id:r.id+'/'+i,route:r.id,a:C.expand(rect,pad)};
  }));
  const express=[-1,1].map(d=>nearest(paths,o=>o.route==='express-'+d));
  const surface=nearest(paths,o=>!/^express-/.test(o.route));
  assert.ok([...express,surface].every(h=>h.distance>15),'traffic reserve intersects apron');
  return {routes:world.routes.length,express,surface};
}
function geometry(b){
  const s=b.finish();
  return s.objects.map((o,i)=>({id:o.id,a:C.envelope(s.packed.subarray(26*i,26*i+26))}));
}
function hoist(){
  // Height alone oscillates (27 + 15 sin(0.12t)); test both extrema,
  // cable lengths and phase changes against the actual Transit renderer.
  const reserve=[2752.5,-1526,2763.5,-1514];
  let low=Infinity,high=-Infinity,top=-Infinity,parts=0;
  for(let i=0;i<=8;i++){
    const b=new G.Builder('motion'),t=i*Math.PI/(4*.12);
    T.draw(b,t,[2758,60,-1520]);
    const pieces=geometry(b).filter(o=>o.id.startsWith('motion/port-hoist/'));
    assert.equal(pieces.length,4);
    for(const {id,a} of pieces){
      assert.ok(C.inside(C.expand(reserve,C.PAD),a),'moving load left its sweep: '+id);
      top=Math.max(top,a[5]);parts++;
      if(id.endsWith('/lifted-container')){
        low=Math.min(low,a[4]);high=Math.max(high,a[5]);
      }
    }
  }
  assert.ok(Math.abs(low-8.5)<C.PAD&&Math.abs(high-45.5)<C.PAD&&Math.abs(top-70)<C.PAD);
  // The whole hoist box lies east of the supporting line from the
  // fishing spawn to its southwest corner. Keep the lot on the other
  // side, so even an arbitrarily tall stall cannot block these rays.
  const {x,z}=Fish.SPAWN,dx=reserve[0]-x,dz=reserve[3]-z;
  const signed=([u,v])=>(dx*(v-z)-dz*(u-x))/Math.hypot(dx,dz);
  assert.ok(C.corners(reserve).every(p=>signed(p)>=-C.PAD));
  const sight=-Math.max(...C.corners(CORE).map(signed));
  assert.ok(sight>5,'lot blocks load sightline');
  return {reserve,distance:gap(reserve),low,high,top,parts,sight};
}
function vessels(){
  const water=id=>{
    const {x,z,width,depth}=City.MAP.surfaces.find(s=>s.id===id&&s.water);
    return [x-width/2,z-depth/2,x+width/2,z+depth/2];
  };
  const river=water('main-river'),canal=water('north-canal'),sea=water('open-water-2');
  // Supersets of the launch's channels and the short ferry's limits.
  // Reserve the entire eastern sea separately, not just a sampled track.
  const crossing=[Ferry.X-Ferry.CHANNEL_HALF,Ferry.NORTH.edge,Ferry.X+Ferry.CHANNEL_HALF,Ferry.SOUTH.edge];
  assert.ok(C.inside(river,crossing)&&!C.overlap(sea,FRAME));
  const bus=T.WATER_BUS,[west,east]=bus.PORTS;
  assert.ok(C.inside(river,[west.x-92,bus.LANE-29,east.x+89,Math.max(west.z,east.z)+.23]));
  for(const [x,,z] of bus.ROUTE.points)assert.ok(C.inside(river,[x,z,x,z]));
  // The native launch channel extends 2 cm beyond the bank. Reserve
  // the entire river and canal plus 60m for hull, turn and wake.
  // Full-speed waterbus foam reaches 52.82m aft and 18.9m abeam.
  const channels=[river,canal].map(a=>C.expand(a,60.02));
  const distance=Math.min(...channels.map(a=>gap(a)));
  assert.ok(distance>1800);
  const sampled=T.FERRY_SERVICES.map(([phase,z],i)=>{
    const period=i===bus.INDEX?2*(bus.DWELL+bus.SAIL):590;
    let poses=0,parts=0,min=Infinity;
    for(let k=0;k<=4*period;k++){
      const t=k/4,p=T.ferryPose(t,phase,z),point=[p.x,p.z,p.x,p.z];
      assert.ok(C.inside(river,point),'ferry departed reserved river');
      min=Math.min(min,gap(point));poses++;
      if(k%period===0){
        const b=new G.Builder('check');
        if(i===bus.INDEX)WaterBus.draw(b,t,[p.x,p.y,p.z],p);
        else T.drawFerry(b,'boat-'+i,t,phase,z,[p.x,p.y,p.z],p);
        const mesh=geometry(b);
        assert.ok(mesh.length>0);
        for(const {id,a} of mesh){
          assert.ok(C.inside(C.expand(point,60),a),'ferry / wake outside margin: '+id);parts++;
        }
      }
    }
    return {id:i,poses,parts,period,centreDistance:min};
  });
  return {channels,distance,sea,seaDistance:gap(sea),crossing,sampled};
}
function inspect(scene=Scene.build({render:true})){
  const prior=oldUse(scene),worldKey=crypto.createHash('sha256').update(scene.packed).digest('hex');
  const e=loadPhysics(scene);
  return {worldKey,objects:scene.objects.length,core:CORE,frame:FRAME,bands:BANDS,
    prior,casts:casts(),vehicles:vehicles(),hoist:hoist(),vessels:vessels(),surface:surface(e),walks:walks(e)};
}
module.exports={CORE,FRAME,BANDS,gap,nearest,checkPiece,oldUse,surface,walks,casts,vehicles,hoist,vessels,inspect};
if(require.main===module)console.log(JSON.stringify(inspect(),null,2));
