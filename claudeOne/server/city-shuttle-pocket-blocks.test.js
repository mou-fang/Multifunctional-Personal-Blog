'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..');
const Scene=require('../js/city-shuttle-scene'),Streets=require('../js/city-shuttle-streets');
const Fabric=require('../js/city-shuttle-fabric'),Life=require('../js/city-shuttle-life');
const Audit=require('../js/city-shuttle-city-audit'),Maps=require('../js/city-shuttle-map');
const {upload}=require('../scripts/city-shuttle-audit-physics.cjs');
const {pedestrian,hooks}=require('../scripts/city-shuttle-corridor-probes.cjs');
const Census=require('../scripts/city-shuttle-footprints.cjs');
const {classify}=require('../scripts/city-shuttle-footprint-review.cjs');

// Frozen from the uncut street blocks at 0285071: all threshold geometry,
// plus each walk's two endpoints, speed, phase, identity and head count.
const blocks=[
  // Old Elm at 4a44855, including the service spine and the Wind Bowl.
  ['oldtown-east-courts',54,300,'a3a4b2c6a0a606904802c608',122,302,'ebf48217e2dbc38d9c097599'],
  // Both floor recesses, both side doors and every route at 4d3fcc3.
  ['tangxi',135,636,'56cbba65a15c3f3f83a389a8',159,368,'8b820d6690c3498345b5a172'],
  // The west/east approaches, four service rooms and roof link predate
  // the seven rows of dock courts. Freeze each doorstep from dd489ce.
  ['dock-village',47,276,'aa7e9b9bea2ce262c728e3b3',69,183,'4f927b6ba3eea704cfb8fd61'],
  // Preserve every original market and mill threshold at cccec49.
  ['loom-court',21,233,'31c5a8c4de5c26192b70d785',60,162,'d59f27c14cd551ec1f30d660'],
  // At 626eb2b. Keep all six stallholders and the covered pottery lane.
  ['shijing-wai-well',42,228,'fe55e7a2673da7372ea7837c',60,118,'f41c42d9f19cfffd55255418'],
  // At bffa8a4, including the old sewing loft passage and roof crossing.
  ['shijing-wai-tiles',32,204,'68bc6446ed165cf456fc636e',54,110,'0653eb3608d32c3a01b1cddd'],
  // Mill at ce91fdb, retaining the two occupied side alleys entirely.
  ['shijing-wai-mill',27,168,'84e76a791ced80f37dfed168',50,100,'9ba3c7bdb8c112b8bd217ba9'],
  // At f5d39a0, inner alleys only. The four Shijing quarters share one site.
  ['shijing-wai-herbs',30,164,'acf1f5578a11c2a80bf8d12c',44,91,'7c5a7348c7122eaf2b288ef8'],
  // At e9365b8, before cutting the approaches to the garment market.
  ['shijing-east',38,253,'9161f432b5a2ef4f08f2f824',70,144,'29828d46be830fcff4eb743a'],
  // At 31ffdfa, including both markets and the mending hall rear entry.
  ['shidong-north',79,445,'6f56809ea9360f1bdd913200',119,270,'5fe770cdc37fef2f5c440615'],
  // At 4a78437, before the undercrofts beside the school crossing.
  ['shidong-south',43,256,'a34bb937d2881f0942e4584a',70,152,'035d8d9978e4507a9c8a1e03'],
  // Corner shop, delivery aisle and courtyard turns at 87e2715.
  ['banyan-lanes',27,232,'d966ac8a927e2083656a5d55',101,151,'7945589eeedececceb83935e'],
  // Nancang houses only. Market, school and gallery approaches at 7d15c08.
  ['nancang',35,308,'1c23561d8da2d24633c0404b',73,291,'a18d9378f20d380d8b6b7106'],
  // Before the courts at 6645212. Includes the markets, upper galleries,
  // original perimeter loops, service passages and the protected shortcuts.
  ['rongqiao',96,570,'d8928affc6bab6f999fc834e',144,326,'55295d034fab59c03c8646a6'],
  ['ferry-village',81,443,'b85bf9ae6a9eba9344c618d4',110,258,'303b0d5aed531c3be5f5e1ad'],
  // Both edges of South Arcade, keeping its old four inhabited rows.
  ['oldtown-courts',14,188,'f1af287aa73c859ab3aadca6',77,209,'3acc2a410219af3165045bc2'],
  // Silver bay: preserve every old threshold and the protected dogleg at 4a44855.
  ['west-river-blocks',42,200,'6ae2da67f558c13a86097721',75,233,'63f779da8f4694aaf1c095ea'],
  // All 224 thresholds and 99 route descriptors frozen at d720b5f.
  ['financial-south-blocks',46,224,'a678d6a49e4fc71e3b6b399d',99,289,'cab39995cc3a5e5b300ac7db'],
  ['oldtown-midrise',58,256,'26e7c6753a3ae189e7245b58',84,282,'505308b80397e3f9d9cc358c'],
  ['port-mixed',40,200,'518372f13843f5da0d791be4',81,241,'3f0bd1f989500800ab47d6be'],
  ['east-river-blocks',75,336,'fde9c4c10a7128f3a4e7c09c',114,405,'b960513533d00b3907188797'],
  ['north-courts',36,176,'e7d4d4eba04b038e3c1f9e79',69,201,'b8c75ea359ea731414dc5f0b']
];
const digest=rows=>createHash('sha256').update(JSON.stringify(rows)).digest('hex').slice(0,24);
function survey(){
  const saved=global.Path2D;
  global.Path2D=class{moveTo(){}lineTo(){}rect(){}ellipse(){}closePath(){}addPath(){}};
  try{
    let map;
    Maps.create({getContext:()=>({})},{atlas:{attachWorld:g=>{map=g.roads;}}});
    return map;
  }finally{global.Path2D=saved;}
}
function through(e,player,path){
  const [[x,z],[u,v]]=path;
  const y=e.floor_height(x,z,1,1.6);
  assert.ok(y>.3&&y<.45,'bad departure '+[x,y,z]);
  assert.equal(e.reset_player(x,y,z,Math.atan2(u-x,z-v),0),1);
  assert.ok(Math.hypot(player.pose[0]-x,player.pose[2]-z)<.001,'displaced spawn '+[x,z]);
  for(const [x,z] of path.slice(1))player.walk(x,z);
}
function residentAccess(sill,walks,outward,shortTurns=false){
  const [x,,z,w,,d]=sill.values;
  const face=sill.id.includes('-side-')?0:2,along=2-face;
  const sign=outward??(sill.id.endsWith('--1-threshold')?-1:1);
  const edge=(face?d:w),point=[x,0,z];
  const landings=[];
  for(const walk of walks)for(let i=1;i<walk.points.length;i++){
    const a=walk.points[i-1],b=walk.points[i],span=b[along]-a[along],delta=b[face]-a[face];
    // The village doors face the approach to a tight bend. Intersect
    // the actual transverse walk even when it has a short angled leg.
    const elbow=shortTurns&&!face&&walk.miterOffset;
    if(!span||(!elbow&&Math.abs(span)<=Math.max(3,Math.abs(delta)*3)))continue;
    const t=(point[along]-a[along])/span;
    if(t<0||t>1)continue;
    if(shortTurns&&a[1]+t*(b[1]-a[1])>.50)continue;
    const gap=(a[face]+t*delta-point[face])*sign-edge;
    if(gap>.38&&gap<8)landings.push(gap);
  }
  assert.ok(landings.length,'no occupied street outside '+sill.id);
  const at=n=>face?[x,z+n*sign]:[x+n*sign,z];
  return [at(.12),at(edge+Math.min(...landings))];
}

function verifyVillage(id,lanes,walks,plans,masonry,t){
  const prefix=id.startsWith('shijing-wai-')?'metro/shijing-wai/'+id.slice('shijing-wai-'.length)+'-':'metro/'+id+'/';
  const [count,walkHash]={
    rongqiao:[118,'cf89953da3b69df6aa7a0047'],
    'ferry-village':[103,'ec71a523b68e833d2b852f97'],
    tangxi:[155,'8bb7d96aabdbd9fee544db10'],
    'dock-village':[64,'c4c7dd38355cda9db4c2ce0a'],
    'shijing-wai-well':[56,'cc1c564618f7791b15ee96ad'],
    'shijing-wai-tiles':[45,'ef5351b2cd66d560d6777ed4'],
    'shijing-wai-mill':[37,'756fd76d2ebe3531a97185dd'],
    'shijing-wai-herbs':[40,'3b8525b85f53a300c11c384d'],
    'shijing-east':[54,'188928830f69a439a1f543b2'],
    'shidong-north':[108,'de47ea252de7c33b598071ed'],
    'shidong-south':[60,'30a0bf9f608b01353d2bcc11'],
    'banyan-lanes':[41,'d345833ce205a3432f04a4fe'],
    nancang:[58,'78558e4b1ddd4e47909176b3'],
    'loom-court':[38,'fb32e95909d6273a58f97186']
  }[id];
  const changed=new Map(lanes.map(l=>[l.id,l]));
  // Strip ONLY the newly inserted segment between the original turns.
  // Compare every waypoint in both cross streets and every unaffected walk.
  const restored=walks.map(({points,miterOffset,...original})=>{
    if(original.id==='loom-workers-terrace'){
      // Move only the two level crossing points 1.19 m north of
      // the laundry turn. Compare both original stair flights below.
      assert.deepEqual(points.slice(2,4),[[-1102.6,5.65,2043.7-1.19],[-1098.5,5.65,2043.7-1.19]]);
      points=points.map((p,i)=>i===2||i===3?[p[0],p[1],2043.7]:p);
    }
    if(original.id==='ferry-village-terrace'||original.id==='dock-village-terrace'){
      // The old west stair began in front of a side entrance. Only the
      // new level approaches may intervene between original waypoints.
      const dock=original.id==='dock-village-terrace';
      assert.deepEqual(points[1],dock?[1589,.3775,-797.57]:[-706,.3775,470.32]);
      assert.deepEqual(points.at(-2),dock?[1594,5.23,-764.30]:[-702,points.at(-3)[1],496.42]);
      points=[points[0],...points.slice(2,-2),points.at(-1)];
    }
    const lane=changed.get(original.id);
    if(!lane){assert.ok(!miterOffset);return [original,points];}
    const before=points[0][0]===lane.cross?1:3,after=points.at(-1)[0]===lane.cross?1:3;
    assert.deepEqual(points.slice(before,-after),lane.points.slice(1,-1));
    assert.ok(points.every((p,i)=>!i||p[2]>=points[i-1][2]),original.id);
    return [original,points.slice(0,before).concat(points.slice(-after))];
  });
  assert.equal(digest(restored),walkHash);
  const outlines=new Map(Fabric.VILLAGE_OUTLINES.filter(o=>o.id.startsWith(prefix)).map(o=>[o.id,o.points]));
  const records=[];
  for(const plan of plans.values()){
    if(!plan.id.startsWith(prefix)||plan.skip)continue;
    // The old west jamb extends 86 mm beyond its untouched address.
    // Check that it is still excluded from verified residential rings.
    if(plan.id==='metro/shidong-north/parcel-11-0-3'){
      assert.ok(!outlines.has(plan.id));
      assert.throws(()=>Census.verify(plan,masonry.get(plan.id)),/out-of-bounds-opening/);
      continue;
    }
    const record=Census.verify(plan,masonry.get(plan.id));
    records.push(record);
    if(plan.kind!=='workshop')continue;
    const ring=record.firstFloor;
    assert.deepEqual(outlines.get(plan.id),plan.envelope);
    // Keep the old appliance row at its independently surveyed floor.
    const minimum=plan.id.startsWith('metro/tangxi/parcel-5-1-')?.055:.06;
    assert.ok(ring.length>=8&&classify(ring).ratio>minimum,plan.id+' shallow cut');
  }
  assert.deepEqual(Census.conflicts(records),[]);
  const folded=records.filter(r=>outlines.has(r.id));
  assert.equal(folded.length,count);
  assert.equal(folded.length,outlines.size);
  const summary=Audit.roadAudit([],lanes).fabric;
  assert.equal(summary.nonOrthogonalRoutes,lanes.length);
  assert.ok(summary.lengthShare>.57);
  t.diagnostic(JSON.stringify({id,houses:folded.length,doors:4*folded.length,
    minimumCut:Math.min(...folded.map(r=>classify(r.firstFloor).ratio)),summary}));
  return outlines;
}

function shopApproach(e,sill,sign,path,fixtures){
  const base=sill.id.slice(0,-'-recess-floor'.length);
  const shutter=fixtures.get(base+'-rolling-shutter'),counter=fixtures.get(base+'-open-stall-counter');
  if(!shutter&&!counter)return;
  assert.notEqual(!!shutter,!!counter);
  // Closed shops stop at the shutter. At open stalls enter to the
  // left of the solid counter, clearing the stallholder and the awning.
  const [x,,z,halfWidth,,depth]=sill.values;
  const dx=shutter&&!base.endsWith('ferry-village/parcel-4-0-1')?0:-1.85;
  assert.ok(Math.abs(dx)+.34<halfWidth);
  for(const p of path)p[0]+=dx;
  if(shutter){
    path[0][1]=z+sign*(depth+.13);
    assert.equal(e.static_space_clear(x+dx,1.32,shutter[2],.04),0);
  }else{
    assert.equal(e.static_space_clear(counter[0],counter[1],counter[2],.04),0);
  }
}
test('each pocket block keeps four real doorways, opens new passages and reroutes the original neighbours',t=>{
  const scene=Scene.build(),asset=fs.readFileSync(path.join(root,'js/city-shuttle-engine-url.js'),'utf8').match(/"([^"]+\.wasm)"/)[1];
  assert.ok(scene.objects.length<=460000);
  const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(root,asset)))).exports;
  const solids=upload(e,scene),map=survey(),player=pedestrian(e);
  const world=new Life.World(),native=hooks(e);
  const changed=new Set();
  const plans=Census.inventory(),masonry=Census.collect(scene,plans);
  let walkSamples=0,doorSamples=0,doorCount=0;
  for(const [id,n,doors,doorHash,routes,people,routeHash] of blocks){
    const lanes=Fabric.LANES.filter(l=>l.id.startsWith(id+'-side-alley-')&&l.bays);
    const prefix=id==='loom-court'?'loom-':id+'-';
    const walks=Life.WALK_PATHS.filter(w=>w.id.startsWith(prefix));
    const herbs=id==='shijing-wai-herbs',mill=id==='shijing-wai-mill',tiles=id==='shijing-wai-tiles';
    const well=id==='shijing-wai-well',shijing=herbs||mill||tiles||well;
    const owner=shijing?'metro/shijing-wai':'metro/'+id,sector=shijing?id.slice('shijing-wai-'.length)+'-':'';
    const village=shijing||id==='rongqiao'||id==='ferry-village'||id==='tangxi'||id==='dock-village'||id==='loom-court'||id==='nancang'||id==='banyan-lanes'||id==='shidong-south'||id==='shidong-north'||id==='shijing-east';
    const sills=scene.objects.filter(o=>o.id.startsWith(owner+'/'+sector)&&
      (village?o.id.includes('/'+sector+'parcel-')&&/(recess-floor|threshold)$/.test(o.id):o.id.endsWith('-threshold')));
    assert.equal(lanes.length,n);
    if(id==='tangxi'){
      // Join the west bank without moving the elevated gallery spine or
      // changing the ten earlier east alleys, paths and service hardware.
      const spine=Fabric.LANES.filter(r=>r.id==='tangxi-side-alley-5-8');
      assert.equal(digest(spine),'085a8502b58ee330b8ccd4e8');
      assert.ok(Math.abs(spine[0].width-7)<.001&&!spine[0].bays);
      const early=walks.filter(w=>/^tangxi-side-alley-5-(9|1[0-8])$/.test(w.id));
      assert.equal(early.length,10);
      assert.equal(digest(early.map(w=>[w.id,w.points.slice(0,3),w.points.slice(-3)])),'77be2bfde843b18e43b3f212');
      assert.equal(digest(early),'7137c36138aab5873891af43');
      const routeId=/tangxi-side-alley-5-([0-7]|9|1[0-8])$/;
      const initial=walks.filter(r=>routeId.test(r.id)).map(w=>[w.id,w.points.slice(0,3),w.points.slice(-3)]);
      assert.equal(initial.length,18);
      assert.equal(digest(initial),'c152637c3d42d056f94ed22b');
      assert.equal(digest(lanes.filter(l=>routeId.test(l.id))),'248cfa86ea06f1c1528ecfcb');
      const next=new Map(lanes.filter(l=>!routeId.test(l.id)).map(l=>[l.id,l]));
      assert.equal(next.size,117);
      const prior=walks.filter(w=>!routeId.test(w.id)).map(w=>{
        if(!next.has(w.id))return w;
        const {points,miterOffset}=w,cross=next.get(w.id).cross;
        assert.ok(miterOffset);
        const start=points[0][0]===cross?1:3,end=points.at(-1)[0]===cross?1:3;
        return {...w,points:points.slice(0,start).concat(points.slice(-end)),miterOffset:undefined};
      });
      assert.equal(digest(prior),'9141f036c0dba114c5483612');
      assert.equal(digest(Fabric.SPAWNS.filter(s=>s.id.startsWith('tangxi-'))),'affef91e87845af83181ef85');
      const objects=scene.objects.filter(o=>o.owner==='metro/tangxi');
      const freeze=a=>[a.length,digest(a.map(o=>[o.id,...o.values]))];
      const earlier=objects.filter(o=>o.values[17]&&/parcel-5-1-|side-alley-5-(9|1[0-8])-/.test(o.id));
      assert.deepEqual(freeze(earlier),[1236,'3bd2a803e6c0efbd5af4fed3']);
      // Everything solid outside the new wall/slab pairs is frozen at
      // 6489002 except the two shifted stalls and three service desks.
      // Compare by address because wall fixtures now share the street pass.
      const lots=new Set(Fabric.VILLAGE_OUTLINES.filter(o=>o.id.startsWith('metro/tangxi/')&&
        !o.id.includes('/parcel-5-')).map(o=>o.id));
      const locked=objects.filter(o=>o.values[17]&&!/\/(stall-[24]-|tangxi-(radio|tea|parcels))/.test(o.id)&&
        !next.has(o.id.match(/\/(tangxi-side-alley-\d+-\d+)-/)?.[1])&&
        !lots.has(o.id.match(/^(.*?)-(ground-wall|winding)-/)?.[1])).sort((a,b)=>a.id>b.id?1:-1);
      assert.deepEqual(freeze(locked),[16312,'2687b2ab045dbdc7c69b8b08']);
      const stalls=objects.filter(o=>/\/stall-[24]-/.test(o.id)).map(({id,values})=>{
        const v=values.slice();v[0]+=id.includes('/stall-2-')?.91:-.82;
        return {id,values:v};
      });
      assert.deepEqual(freeze(stalls),[64,'35d71948b0a60ca71d90897e']);
      assert.deepEqual(freeze(objects.filter(o=>o.values[16]!==3&&o.values[12]>=1.8)),[496,'2aa5ee42e00442149c568938']);
      assert.deepEqual(freeze(objects.filter(o=>o.id.includes('-side-')&&/-meter$|-storm-pipe$/.test(o.id))),[632,'0cc769e75f00ac6f0e0d8bdb']);
      // The opposite door outlines were 2.694 mm apart in x; losing the
      // thin slice opened the first 83 cm of the rear wall at number 7.
      const l=-655.1950684931509,r=-655.192374429224;
      for(let i=1;i<=4;i++)for(let j=1;j<=16;j++)for(let k=1;k<=9;k++)
        assert.equal(e.static_space_clear(l+(r-l)*i/5,.36+k*.35,2328+j*.05,.00021),0,'open back wall');
      // The original slit was far smaller than the player. A body must
      // still stop on both masonry probes and reach the real recessed sill
      // beside them, not pass through the closed door into the building.
      for(const [x,atDoor] of [[(l+r)/2,false],[-655.615,false],[-654.4023744,true]]){
        const y=e.floor_height(x,2327.35,1,1.6);
        assert.equal(e.reset_player(x,y,2327.35,Math.PI,0),1);
        for(let i=0;i<100;i++)e.player_tick(1/60,1,0,0);
        const [u,h,z]=player.pose;
        assert.ok(Math.abs(u-x)<.005);
        if(atDoor)assert.ok(z>2328.4&&z<2328.5&&Math.abs(h-.398)<.002);
        else assert.ok(z>2327.7&&z<2327.79&&Math.abs(h-.3775)<.002);
      }
      assert.equal(objects.filter(o=>o.id.endsWith('-case')&&o.id.includes('-winding-')).length,135);
      const ledges=objects.filter(o=>o.id.includes('/parcel-5-')&&o.id.endsWith('-enamel-ledge'));
      assert.equal(ledges.length,8);
      const fronts=new Set();
      for(const {id,values:v} of ledges){
        const glass=objects.find(o=>o.id===id.replace(/enamel-ledge$/,'case')).values;
        const blind=objects.find(o=>o.id===id.replace(/enamel-ledge$/,'blind')).values;
        assert.ok(id.includes('/parcel-5-0-')&&v[17]&&Math.abs(v[2]-glass[2])<.001);
        const side=id.includes('-winding--1-')?-1:1;
        assert.ok(side*(v[0]-glass[0])+v[3]>glass[3]);
        assert.ok(side*(v[0]-glass[0])-v[3]<-glass[3]);
        assert.ok(v[5]<glass[5]);
        assert.ok(v[1]-v[4]>glass[1]-glass[4]&&v[1]+v[4]<glass[1]+glass[4]);
        fronts.add(blind[4]);
      }
      assert.ok(fronts.size>=3);
      const retained=keepRoutes(e,walks);
      assert.ok(retained.distance>1100&&retained.checks===50&&retained.worst<.13);
      t.diagnostic(JSON.stringify({tangxi:retained}));
    }
    if(id==='oldtown-courts'){
      // Compare the old middle four rows with 930f93d. Only residents of
      // the 14 end passages change, and then only between the two mouths.
      const old=/oldtown-courts-side-alley-[1-4]-/,ends=/oldtown-courts-side-alley-[05]-/;
      const prior=Fabric.LANES.filter(l=>old.test(l.id));
      assert.equal(prior.length,27);
      assert.equal(digest(prior),'0e02c2d804de427958913549');
      assert.equal(digest(walks.filter(w=>!ends.test(w.id))),'3cd4bd947fbf95a1fde42ae0');
      const original=walks.filter(w=>ends.test(w.id)).map(w=>{
        const x=lanes.find(l=>l.id===w.id).cross,p=w.points;
        return [w.id,p.slice(0,p[0][0]===x?1:3).concat(p.slice(p.at(-1)[0]===x?-1:-3))];
      });
      assert.equal(digest(original),'96bb01654c0e0ce83d3d455f');
      const objects=scene.objects.filter(o=>o.owner==='metro/oldtown-courts');
      const freeze=a=>[a.length,digest(a.map(o=>[o.id,...o.values]))];
      const middle=objects.filter(o=>o.values[17]&&(old.test(o.id)||/parcel-[1-4]-/.test(o.id)));
      assert.deepEqual(freeze(middle),[7124,'7d4bf7b3a4e002936372f377']);
      // Keep all old shop displays, including the playable grocery window.
      const fronts=objects.filter(o=>o.id.includes('parcel-')&&o.id.includes('-frontage-')&&
        !/parcel-[05]-\d+-\d+-frontage--?1-landing$/.test(o.id));
      assert.deepEqual(freeze(fronts),[1626,'e0facb8e77a2e5eb2e5498de']);
      const records=new Map(objects.map(o=>[o.id,o.values]));
      // The approach survey moves four electrical sets out of the new
      // mouths. Only their backs reach further towards the masonry. Do
      // not claim a wall attachment by overlapping glass or a door panel.
      const oldX=[-497.0632,-427.7832,-358.5032,-289.2232,-219.9432,-489.7976,-419.8509333,-349.9042667,-279.9576,-210.0109333];
      const nextX=[-497.0632,-427.7832,-361.4989873,-290.0012658,-219.9432,-489.7976,-420.2184202,-345.7132773,-279.9576,-210.0109333];
      const masonry=objects.filter(o=>o.values[17]&&!o.values[6]&&!o.values[16]&&/-pier-(east|west)(-(east|west))?$/.test(o.id));
      for(const [j,x] of nextX.entries()){
        const front=j<5,side=front?-1:1,z=front?2221:2386;
        const base='metro/oldtown-courts/oldtown-courts-court-'+(front?1:5)+'-0-0-';
        const read=kind=>records.get(base+kind+'-'+side+'-'+2*(j%5));
        const box=read('service-box'),arm=read('wall-light-arm'),lamp=read('wall-light');
        const same=(a,b)=>Math.abs(a-b)<.00001;
        assert.ok([box,arm,lamp].every(v=>same(v[0],x)));
        assert.ok(same(box[2]-side*box[5],z-side*.275));
        assert.ok(same(arm[2]-side*arm[5],z-side*.665));
        assert.ok(same(lamp[2],z-side*.64)&&same(lamp[1],3.1)&&lamp[12]>=1.8);
        for(const v of [box,arm])assert.ok(masonry.some(({values:u})=>
          Math.abs(v[0]-u[0])<=u[3]&&Math.abs(v[1]-u[1])<=u[4]&&Math.abs(v[2]-u[2])<=u[5]+v[5]-.004));
        for(const a of new Set([oldX[j],x])){
          assert.equal(e.static_space_clear(a,1.53,z-side*.18,.025),Number(a!==x));
          const path=[[a,z-side*.71],[a,z-side*1.92]];
          through(e,player,path);through(e,player,path.reverse());
        }
      }
      const projecting=objects.filter(o=>o.id.endsWith('-workshop-1-projecting')||o.id.endsWith('-workshop--1-projecting'));
      assert.equal(projecting.length,14);
      assert.equal(new Set(projecting.map(o=>o.values[18])).size,7);
      for(const {id,values:face} of projecting){
        const back=records.get(id+'-reverse'),casework=records.get(id+'-box'),arm=records.get(id.replace(/projecting$/,'iron-arm'));
        assert.equal(face[18],back[18]);
        assert.ok(face[12]>0&&back[12]>0&&face[2]>casework[2]&&back[2]<casework[2]);
        assert.ok(arm[17]&&casework[17]&&casework[1]-casework[4]>2.99);
        const side=id.includes('-workshop--1-')?-1:1,reach=casework[3]*2+.12;
        const wall=casework[0]-side*reach*.54;
        assert.ok(Math.abs(arm[0]+side*arm[3]-wall-side*reach)<.00001);
        const tip=Math.fround(wall+side*reach*.5)+side*Math.fround(reach*.5);
        assert.equal(Math.fround(arm[0])+side*Math.fround(arm[3]),tip);
        const anchor=id.split('-workshop-')[0]+'-podium-core-';
        assert.ok(objects.some(o=>{
          if(!o.values[17]||!o.id.startsWith(anchor))return false;
          const u=o.values.map(Math.fround),v=arm.map(Math.fround);
          const bite=(u[0]-v[0])*side+u[3]+v[3];
          return Math.abs(bite-.015)<.0001&&Math.abs(v[2]-u[2])+v[5]<u[5]&&Math.abs(v[1]-u[1])+v[4]<u[4];
        }),id+' must be held by masonry, not by its display faces');
        for(let i=0;i<3;i++)assert.ok(Math.abs(casework[i]-arm[i])<casework[i+3]+arm[i+3]);
      }
    }
    if(id==='oldtown-east-courts'){
      // Freeze the first 22 shop passages, their 22 walkers, and the
      // glass at the published starting window. Do not move any older wall.
      const first=scene.objects.filter(o=>o.id.startsWith('metro/'+id+'/')&&
        /parcel-(1|3)-|side-alley-(1|3)-/.test(o.id)&&o.values[17]);
      assert.equal(first.length,2600);
      assert.equal(digest(first.map(o=>[o.id,...o.values])),'a6926bdc23b9497278c00072');
      const early=lanes.filter(l=>/side-alley-(1|3)-/.test(l.id));
      assert.equal(early.length,22);
      assert.equal(digest(early),'ed411862a389ae3a31d201bc');
      assert.equal(digest(walks.filter(w=>early.some(l=>l.id===w.id))),'d5c8447b8aeb45effad79f7e');
      const grocery=scene.objects.filter(o=>o.id.startsWith('metro/'+id+'/parcel-0-0-0-frontage-1-pier-west-display'));
      assert.equal(grocery.length,4);
      assert.equal(digest(grocery.map(o=>[o.id,...o.values])),'35159ad6fa0656ee080280f3');
      // A ledge, hatch and rolling blind must meet a real wall. A
      // floating texture in the alley, or a freestanding box, fails.
      const short=scene.objects.filter(o=>o.id.startsWith('metro/'+id+'/')&&/parcel-[045]-/.test(o.id));
      const faces=new Map(short.map(o=>[o.id,o.values]));
      const panes=short.filter(o=>o.id.endsWith('-hatch'));
      assert.equal(panes.length,32);
      const drop=new Set();
      for(const {id:key,values:glass} of panes){
        const wall=key.slice(0,key.indexOf('-workshop-'))+'-podium-core-';
        const ledge=faces.get(key.slice(0,-5)+'ledge'),blind=faces.get(key.slice(0,-5)+'shutter');
        assert.ok(glass[17]&&ledge[17]&&blind[17]&&glass[10]===16&&blind[10]===22);
        drop.add(blind[4]);
        assert.ok(glass[1]-glass[4]<ledge[1]&&blind[1]-blind[4]<glass[1]+glass[4]);
        assert.ok(Math.abs(glass[0]-ledge[0])+glass[3]<ledge[3]);
        assert.ok(Math.abs(glass[0]-blind[0])<glass[3]+blind[3]);
        for(const v of [glass,ledge,blind])assert.ok(short.some(({id:name,values:q})=>
          name.startsWith(wall)&&q[17]&&q[10]===23&&Math.abs(q[0]-v[0])<q[3]+v[3]-.002&&
          Math.abs(q[1]-v[1])<q[4]-v[4]&&Math.abs(q[2]-v[2])<q[5]-v[5]),key);
      }
      assert.equal(drop.size,5);
      const kept=Fabric.LANES.filter(l=>l.id.startsWith(id+'-side-alley-')&&(l.width>9||l.sections));
      assert.equal(kept.length,15);
      assert.equal(digest(kept),'26a37d6faa9a559607c0f271');
      assert.equal(digest(walks.filter(w=>kept.some(l=>l.id===w.id))),'991efa0ee3f66a040443278d');
    }
    if(id==='west-river-blocks'){
      // The flight path uses two legacy side streets; both have real
      // residents and must remain unbent. Freeze the original wall meter
      // at the elbow and all upper levels of the three Silver offices.
      const straight=Fabric.LANES.filter(l=>l.id.startsWith(id+'-side-alley-')&&!l.bays);
      assert.deepEqual(straight.map(l=>l.id),['west-river-blocks-side-alley-1-9','west-river-blocks-side-alley-2-10']);
      assert.ok(straight.every(l=>walks.some(w=>w.id===l.id&&!w.miterOffset)));
      // The original 20 mm lap onto the bridge apron is 8.5 mm higher
      // than residential paving. Sample before and on it at every mouth.
      const bridge=lanes.filter(a=>/side-alley-2-[0-6]$/.test(a.id));
      assert.equal(bridge.length,7);
      for(const a of bridge)for(const dx of [-1.34,-.85,0,.85,1.34])
        for(const [z,y] of [[594.772,.3775],[594.79,.386],[594.82,.386]]){
          assert.ok(Math.abs(e.floor_height(a.cross+dx,z,1,1.6)-y)<.0002);
          assert.equal(e.floor_material(a.cross+dx,z,1,1.6),24);
        }
      const prefix='metro/'+id+'/';
      const items=scene.objects.filter(o=>o.id.startsWith(prefix));
      const old=items.filter(o=>/parcel-2-1-[123]-/.test(o.id)&&o.values[1]-o.values[4]>5&&!o.id.includes('-workshop-'));
      assert.equal(old.length,105);
      assert.equal(digest(old.map(o=>[o.id,...o.values])),'af49f547cf4857a35577f2b7');
      const box=items.filter(o=>o.id===prefix+'west-river-blocks-court-2-1-1-service-box--1-2');
      assert.equal(digest(box.map(o=>[o.id,...o.values])),'2101fccc83ee65b35d5dec5e');
      const rooms=new Map(items.filter(o=>o.id.includes('-workshop-')).map(o=>[o.id,o.values]));
      const counters=[...rooms.keys()].filter(k=>k.endsWith('-shutter'));
      assert.equal(counters.length,n);
      const menus=new Set();
      for(const k of counters){
        const part=s=>rooms.get(k.slice(0,-7)+s);
        const shutter=part('shutter'),window=part('pane'),tray=part('tray');
        const side=Math.sign(tray[0]-window[0]);
        assert.ok(window[17]&&tray[17]&&shutter[17]);
        assert.ok(Math.abs(window[0]-tray[0])<=window[3]+tray[3]);
        assert.ok(tray[1]>window[1]-window[4]&&shutter[1]-shutter[4]<window[1]+window[4]);
        const menu=part('serving');menus.add(menu[18]);
        assert.equal(menu[10],20);assert.equal(menu[17],0);
        let last;
        for(let i=0;i<5;i++){
          const v=part('shade-'+i),dx=Math.cos(v[25])*v[3],dy=Math.sin(v[25])*v[3]*side;
          const lip=(v[0]-shutter[0])*side+dx-shutter[3];
          assert.ok(v[17]===1&&v[1]+dy-v[4]>3.15&&dy<0);
          assert.ok(lip>=1.5&&lip<=2&&((v[0]-window[0])*side-dx)<-window[3]);
          if(last){
            assert.ok(Math.abs(v[2]-last[2]-v[5]-last[5])<.0002);
            assert.notDeepEqual(v.slice(7,10),last.slice(7,10));
          }
          last=v;
        }
        for(const end of [-1,1]){
          const tie=part('tie-'+end);
          const dx=Math.sin(tie[24])*tie[4]*Math.sin(tie[6]),dy=Math.cos(tie[24])*tie[4];
          const x=tie[0]+dx,y=tie[1]+dy;
          assert.ok((tie[0]-dx-window[0])*side<-window[3]);
          assert.ok(Math.abs(x-last[0])<Math.cos(last[25])*last[3]);
          assert.ok(Math.abs(y-last[1]-(x-last[0])*Math.tan(last[25]))<last[4]);
          assert.ok(Math.abs(tie[2]-part('shade-'+(end<0?0:4))[2])<last[5]);
        }
      }
      assert.equal(menus.size,7);
    }
    if(id==='financial-south-blocks'){
      // Freeze the first phase as well as the four original thresholds
      // per address. Extending the south court must not move its bank row.
      const first=i=>/side-alley-(0-|1-[0-2]$|1-[0-2]-)|parcel-(0-|1-0-)/.test(i);
      const fixed=scene.objects.filter(o=>o.id.startsWith('metro/'+id+'/')&&first(o.id)&&o.values[17]);
      assert.equal(fixed.length,2017);
      assert.equal(digest(fixed.map(o=>[o.id,...o.values])),'185452606c40a8a63d0c8400');
      assert.equal(digest(lanes.filter(q=>first(q.id))),'fa38dd3a8cfc7c605354486b');
      assert.equal(digest(walks.filter(q=>first(q.id))),'c5e6c1b4583aa854cf799d98');
      // The end door once stepped directly from .389 m to bare ground.
      assert.ok(e.floor_height(-913.902,-535.2556,1,1.6)>.35);
      const glass=new Map(scene.objects.filter(o=>o.id.startsWith('metro/'+id+'/')&&o.id.includes('-workshop-')).map(o=>[o.id,o]));
      const rooms=[...glass.values()].filter(o=>o.id.endsWith('-marquee'));
      assert.equal(rooms.length,n);
      for(const o of rooms){
        const u=o.id.substring(0,o.id.length-'marquee'.length);
        const display=glass.get(u+'display');
        const reach=Math.abs(o.values[0]-display.values[0])+o.values[3]-display.values[3];
        assert.ok(reach>=1.5&&reach<2&&o.values[17]===1&&o.values[1]-o.values[4]>3.20);
      }
    }
    if(id==='oldtown-midrise'){
      const projecting=scene.objects.filter(o=>o.id.startsWith('metro/'+id+'/')&&o.id.endsWith('-projecting'));
      assert.equal(projecting.length,n);
      assert.ok(new Set(projecting.map(o=>o.values[18])).size>=7);
      assert.ok(projecting.every(({values:v})=>v[1]-v[4]>3&&v[10]===20&&v[12]>0&&v[17]===0));
      assert.equal(scene.objects.filter(o=>o.id.startsWith('metro/'+id+'/')&&o.id.endsWith('-projecting-reverse')).length,n);
    }
    if(id==='port-mixed'){
      const sheds=scene.objects.filter(o=>o.id.startsWith('metro/'+id+'/')&&o.id.endsWith('-shed')&&o.id.includes('-workshop-'));
      assert.equal(sheds.length,40);
      const shutters=new Map(scene.objects.filter(o=>o.id.startsWith('metro/'+id+'/')&&o.id.endsWith('-shutter')).map(o=>[o.id,o.values]));
      for(const {id:key,values:v} of sheds){
        const door=shutters.get(key.replace(/shed$/,'shutter'));
        const dx=Math.abs(v[0]-door[0])+Math.cos(v[25])*v[3]+Math.abs(Math.sin(v[25]))*v[4];
        assert.ok(dx-door[3]>1.5&&dx+door[3]<2&&v[1]-v[4]>3.30&&v[17]===1);
      }
    }
    if(id==='east-river-blocks'){
      const signs=scene.objects.filter(o=>o.id.startsWith('metro/'+id+'/')&&o.id.endsWith('-glass-label'));
      assert.equal(signs.length,75);assert.equal(new Set(signs.map(o=>o.values[18])).size,7);
      assert.ok(signs.every(o=>o.values[10]===20&&o.values[17]===0&&o.values[12]>0));
    }
    assert.equal(sills.length,doors);doorCount+=doors;
    assert.equal(digest(sills.map(o=>[o.id,...o.values])),doorHash);
    assert.equal(walks.length,routes);
    assert.equal(walks.reduce((sum,w)=>sum+w.people,0),people);
    assert.equal(digest(walks.map(({points,miterOffset,...original})=>[original,points[0],points.at(-1)])),routeHash);
    for(const lane of lanes){
      const {id,cross,start,end,points,bays}=lane;
      const resident=walks.find(w=>w.id===id),roads=map.filter(r=>r.id===id);
      assert.equal(roads.length,1);assert.equal(roads[0].points,points);
      assert.deepEqual(points[0],[cross,.3775,start]);
      assert.deepEqual(points.at(-1),[cross,.3775,end]);
      assert.ok(resident.miterOffset&&resident.people===1);
      assert.ok(points.slice(1,-1).every(p=>resident.points.includes(p)));
      changed.add(id+'-0');
      // The obsolete route runs into solid workshop rooms, not a bollard.
      const wing=bays[(bays.length-1)/2],middle=(wing.from+wing.to)/2;
      assert.ok(wing.left-cross>.7||cross-wing.right>.7);
      for(const h of [.9,1.48,3.30])for(const z of [wing.from+.31,middle,wing.to-.31])
        assert.equal(e.static_space_clear(cross,h,z,.18),0,id+' missing room');
      const path={points,smoothLane:true},segments=Streets.segments(path);path._path=segments;
      const offsets=[-.85,0,.85];
      if(village){
        // The street map stops at the mouth. A resident turns in from
        // under the market canopy and walks on to the next cross street.
        const route={points:resident.points,smoothLane:true};
        route._path=Streets.segments(route);
        for(const offset of offsets){
          const stops=route._path.segments.map(s=>s.start);
          stops.push(route._path.length-.0001); // sample wraps exactly at length
          const trace=stops.map((d,j)=>{
            // At the two old turns, follow the resident's full spread.
            // These 2.10–2.17 m cross streets cannot fit 85 cm offsets plus
            // player radii. Still test every new alley at ±85 cm below.
            const turn=/^(shidong-north|shijing-east|shijing-wai-(herbs|mill|tiles|well))-/.test(id)&&!points.includes(resident.points[j]);
            const p=Streets.sample(route,d,turn?Math.sign(offset)*resident.spread:offset);
            return [p.x,p.z];
          });
          through(e,player,trace);through(e,player,trace.reverse());
        }
      }
      if(id.startsWith('oldtown-courts-')||id.startsWith('financial-south-blocks-')||id.startsWith('west-river-blocks-')||id.startsWith('oldtown-east-courts-'))offsets.push(-1.34,1.34);
      for(const offset of offsets){
        const trace=segments.segments.map(s=>{const p=Streets.sample(path,s.start,offset);return [p.x,p.z];});
        trace.push([cross+offset,end]);
        through(e,player,trace);through(e,player,trace.reverse());
        for(let d=.02;d<segments.length;d+=.16){
          const {x,z}=Streets.sample(path,d,offset),y=e.floor_height(x,z,1,1.6);
          const apron=/^west-river-blocks-side-alley-2-[0-6]$/.test(id)&&z>=594.78;
          assert.ok(Math.abs(y-(apron?.386:.3775))<.001,id+' bad floor '+[x,y,z]);
          assert.equal(e.floor_material(x,z,1,1.6),24);
          const body=Math.abs(offset)>1?[[1,.24],[1.91,.24]]:[[1,.34],[1.91,.28]];
          for(const [h,r] of body)
            assert.equal(e.static_space_clear(x,h,z,r),1,id+' blocked '+[x,h,z]);
          walkSamples++;
        }
      }
    }
    // The old nine irregular Wind Bowl lanes have slanted door frames
    // and a separate continuous walk in the East Elm test.
    const villageLots=village&&verifyVillage(id,lanes,walks,plans,masonry,t);
    if(id==='dock-village'){
      // Keep every cross street, the seven-metre gallery spine, side
      // rooms, original painted shutters, roof link and workshop doors.
      const fixed=Fabric.LANES.filter(r=>r.id.startsWith(id+'-')&&!r.bays);
      assert.equal(fixed.length,26);
      assert.equal(digest(fixed),'39027dba7b558fc5037d2fa0');
      const cuts=new Set(lanes.map(l=>l.id));
      const retained=scene.objects.filter(o=>o.owner==='metro/'+id&&o.values[17]&&
        !/\/(stall-[123]-|dock-village-(reel|rim|lamp)|workshop-gallery-(west-stair|east-))/.test(o.id)&&
        !cuts.has(o.id.match(/\/(dock-village-side-alley-\d+-\d+)-/)?.[1])&&
        !villageLots.has(o.id.match(/^(.*?)-(ground-wall|winding)-/)?.[1])).sort((a,b)=>a.id>b.id?1:-1);
      assert.equal(retained.length,7232);
      assert.equal(digest(retained.map(o=>[o.id,...o.values])),'0083da10905c167113e1680d');
      const crossing=keepRoutes(e,walks.concat(Life.WALK_PATHS.find(w=>w.id==='dock-roof-link-walk')));
      assert.equal(crossing.checks,52);
      assert.ok(crossing.distance>182&&crossing.worst<.13);
      t.diagnostic(JSON.stringify({dock:crossing}));
    }
    if(id==='loom-court'){
      // The two markets, the steps, the bicycle and aquarium passages
      // and the school throughway stay in use while the side alleys bend.
      const fixed=Fabric.LANES.filter(r=>r.id.startsWith(id+'-')&&!r.bays);
      assert.equal(fixed.length,49);
      assert.equal(digest(fixed),'e163eda6aee0f38b285c520f');
      assert.equal(digest(Fabric.SPAWNS.filter(r=>r.id.startsWith('loom-'))),'290845341e8082db0bea2a43');
      const cuts=new Set(lanes.map(l=>l.id));
      const retained=scene.objects.filter(o=>o.owner==='metro/'+id&&o.values[17]&&
        !/\/(stall-[13]-|cobbler-shed-)|parcel-(2-1-1|7-2-0)-(roof-downpipe|offset-drain|pipe-collar)/.test(o.id)&&
        !cuts.has(o.id.match(/\/(loom-court-side-alley-\d+-\d+)-/)?.[1])&&
        !villageLots.has(o.id.match(/^(.*?)-(ground-wall|winding)-/)?.[1])).sort((a,b)=>a.id>b.id?1:-1);
      assert.equal(retained.length,7015);
      assert.equal(digest(retained.map(o=>[o.id,...o.values])),'9ac8428f4ae5f365edb7e72a');
      const crossing=keepRoutes(e,walks);
      assert.equal(crossing.checks,48);
      assert.ok(crossing.distance>170&&crossing.worst<.13);
      const spawn=Fabric.SPAWNS.find(s=>s.id==='loom-court-market');
      const soup=[[spawn.x,spawn.z],[-1223,2136.2],[-1223,2157.15]];
      const streets=walks.filter(w=>/^loom-(market-|cycle-)/.test(w.id));
      assert.equal(streets.length,3);
      for(const path of [soup,...streets.map(w=>w.points.map(([x,,z])=>[x,z]))]){
        through(e,player,path);through(e,player,path.reverse());
      }
      const district=Audit.roadAudit([],lanes.concat(fixed)).fabric;
      assert.deepEqual([district.nonOrthogonalRoutes,district.routes],[21,70]);
      assert.equal(district.nonOrthogonalMeters.toFixed(3),"307.321");
      assert.equal(district.meters.toFixed(3),"2457.352");
      t.diagnostic(JSON.stringify({loom:crossing,district}));
    }
    if(shijing){
      // The stock loft, both meter walls, roof bridge, original upper
      // storeys, standing tap and occupied service rooms keep their solids.
      const cuts=new Set(Fabric.LANES.filter(l=>l.id.startsWith('shijing-wai-')&&l.bays).map(l=>l.id));
      const yards=new Set(Fabric.VILLAGE_OUTLINES.filter(o=>o.id.startsWith(owner+'/')).map(o=>o.id));
      const retained=scene.objects.filter(o=>o.owner===owner&&o.values[17]&&
        !/\/(oil-trolley-|shijing-wai-mill-(sieve|press|bottle)\b)/.test(o.id)&&
        !/\/shijing-wai-well-(cord|hoop|windlass)\b/.test(o.id)&&
        !/\/shijing-wai-tiles-(form|glaze|chime)\b/.test(o.id)&&
        !/\/shijing-wai-herbs-(orange|rind|tea)\b/.test(o.id)&&!o.id.endsWith('-shop-landing')&&
        !cuts.has(o.id.match(/\/(shijing-wai-(?:herbs|mill|tiles|well)-side-alley-\d+-\d+)-/)?.[1])&&
        !yards.has(o.id.match(/^(.*?)-(ground-wall|winding)-/)?.[1])).sort((a,b)=>a.id>b.id?1:-1);
      assert.equal(retained.length,19519);
      assert.equal(digest(retained.map(o=>[o.id,...o.values])),'106f3373a5855cd052b27cfb');
      for(const lane of lanes)for(const side of [-1,1]){
        const [x,,z]=lane.points.find(([x])=>(x-lane.cross)*side>lane.width/2+.4);
        assert.equal(e.static_space_clear(x,1.32,z,.34),1,lane.id);
        assert.equal(e.static_space_clear(x,4.15,z,.12),0,lane.id);
      }
    }
    if(well){
      const fixed=Fabric.LANES.filter(r=>r.id.startsWith(id+'-')&&!r.bays);
      assert.deepEqual([fixed.length,digest(fixed)],[14,'2d7539d14ca8fa97e91c65b8']);
      assert.equal(digest(Fabric.VENDORS.filter(v=>v.id.startsWith(id+'-'))),'15cdbd7e538a11736b398fdb');
      const pottery=fixed.find(l=>l.id===id+'-side-alley-4-0');
      assert.equal(e.static_space_clear(pottery.cross,1.35,1374.7,.34),1);
      assert.equal(e.static_space_clear(pottery.cross,4.44,1374.7,.12),0);
      for(const name of ['market','inner-lane','side-alley-4-0']){
        const path=walks.find(w=>w.id===id+'-'+name).points.map(([x,,z])=>[x,z]);
        through(e,player,path);
        for(const [x,z] of path.reverse().slice(1))player.walk(x,z);
      }
      const district=Audit.roadAudit([],lanes.concat(fixed)).fabric;
      assert.deepEqual([district.nonOrthogonalRoutes,district.routes,district.aliases],[42,56,0]);
      assert.equal(district.nonOrthogonalMeters.toFixed(3),'1039.175');
      assert.equal(district.meters.toFixed(3),'2373.874');
      const yards=Fabric.ACTIVITY_ANCHORS.filter(a=>a.wellJob);
      assert.equal(yards.length,3);
      for(const a of yards){
        const slot=a.slots[0],path=[a.gate.pose,...slot.inbound,slot.pose,...slot.outbound,a.gate.pose];
        through(e,player,path.map(([x,,z])=>[x,z]));
        const [x,y,z]=slot.pose;
        assert.equal(e.static_space_clear(x+.87,a.wellJob==='windlass'?.48:1.13,z,.05),0);
        if(a.wellJob==='windlass')for(const h of [.72,.92,1.2,1.43])
          assert.equal(e.static_space_clear(x+.87,h,z-.06,.145),1,'pail blocked in well');
        for(const scale of [1.60/1.77,1.90/1.77]){
          for(const [h,r] of [[.63,.41],[1.04,.41],[1.54,.24]])
            assert.equal(e.static_space_clear(x,y+h*scale,z,r*scale),1,a.id+' blocks worker');
        }
      }
      t.diagnostic(JSON.stringify({well:district}));
    }
    if(tiles){
      const fixed=Fabric.LANES.filter(r=>r.id.startsWith(id+'-')&&!r.bays);
      assert.deepEqual([fixed.length,digest(fixed)],[18,'358914e5f1275fc6fb55d91a']);
      assert.equal(digest(Fabric.VENDORS.filter(v=>v.id.startsWith(id+'-'))),'1788f06a378824485b740007');
      const protectedPath=v=>/^shijing-wai-(tiles-service-lane|tile-roof-bridge|rooftop-link|litchi-crossing)$/.test(v.id);
      assert.equal(digest(Fabric.SPAWNS.filter(protectedPath)),'e2c4bdfaf3aeb39afdb633c4');
      assert.equal(digest(Fabric.PASSAGES.filter(protectedPath)),'2c2f25c196e269b65aa561b9');
      assert.equal(digest(Fabric.WALK_PATHS.filter(protectedPath)),'f77cbb66b167e5fcb234fb3e');
      const bridge=keepRoutes(e,Fabric.WALK_PATHS.filter(r=>r.id==='shijing-wai-tile-roof-bridge'));
      assert.equal(bridge.checks,6);
      for(const name of ['market','inner-lane','side-alley-4-0']){
        const path=walks.find(w=>w.id===id+'-'+name).points.map(([x,,z])=>[x,z]);
        through(e,player,path);
        for(const [x,z] of path.reverse().slice(1))player.walk(x,z);
      }
      const district=Audit.roadAudit([],lanes.concat(fixed)).fabric;
      assert.deepEqual([district.nonOrthogonalRoutes,district.routes,district.aliases],[32,50,0]);
      assert.equal(district.nonOrthogonalMeters.toFixed(3),'808.834');
      assert.equal(district.meters.toFixed(3),'2243.102');
      for(const a of Fabric.ACTIVITY_ANCHORS.filter(a=>a.tileJob)){
        const slot=a.slots[0],path=[a.gate.pose,...slot.inbound,slot.pose,...slot.outbound,a.gate.pose];
        through(e,player,path.map(([x,,z])=>[x,z]));
        const [x,,z]=slot.pose;
        assert.equal(e.static_space_clear(x+.89,1.166,z,.06),0);
      }
      t.diagnostic(JSON.stringify({tiles:district,bridge}));
    }
    if(mill){
      const fixed=Fabric.LANES.filter(r=>r.id.startsWith(id+'-')&&!r.bays);
      assert.deepEqual([fixed.length,digest(fixed)],[15,'ea0367fe6759ffa6ec8eefb6']);
      assert.equal(digest(Fabric.VENDORS.filter(v=>v.id.startsWith(id+'-'))),'be417025d4761708a585ebd6');
      assert.equal(digest(Fabric.SPAWNS.filter(v=>v.id.startsWith(id+'-'))),'878d544ff6879896cfee0f1f');
      assert.equal(digest(Fabric.PASSAGES.filter(v=>v.id.startsWith(id+'-'))),'80fce09763025b3a5006091f');
      const district=Audit.roadAudit([],lanes.concat(fixed)).fabric;
      assert.deepEqual([district.nonOrthogonalRoutes,district.routes,district.aliases],[27,42,0]);
      assert.equal(district.nonOrthogonalMeters.toFixed(3),'664.480');
      assert.equal(district.meters.toFixed(3),'1823.405');
      const markets=[id+'-market',id+'-inner-lane',id+'-standpipe',id+'-side-alley-3-0',id+'-side-alley-2-1'];
      for(const name of markets){
        const path=walks.find(w=>w.id===name).points.map(([x,,z])=>[x,z]);
        through(e,player,path);
        for(const [x,z] of path.reverse().slice(1))player.walk(x,z);
      }
      for(const a of Fabric.ACTIVITY_ANCHORS.filter(a=>a.oilJob)){
        const slot=a.slots[0],path=[a.gate.pose,...slot.inbound,slot.pose,...slot.outbound,a.gate.pose];
        through(e,player,path.map(([x,,z])=>[x,z]));
        const [x,,z]=slot.pose;
        assert.equal(e.static_space_clear(x+.86,1.05,z,.06),0);
      }
      t.diagnostic(JSON.stringify({oil:district}));
    }
    if(herbs){
      const fixed=Fabric.LANES.filter(r=>r.id.startsWith(id+'-')&&!r.bays);
      assert.deepEqual([fixed.length,digest(fixed)],[10,'d73d86b3c4c524d267f72332']);
      assert.equal(digest(Fabric.VENDORS.filter(v=>v.id.startsWith(id+'-'))),'e071e1b3276f108d12287a09');
      assert.equal(digest(Fabric.SPAWNS.filter(v=>v.id.startsWith(id+'-'))),'d10c23791d349ad7299d757d');
      assert.equal(digest(Fabric.PASSAGES.filter(v=>v.id.startsWith(id+'-'))),'d0d4feea3ab7e9bc1db684c8');
      for(const name of [id+'-market',id+'-inner-lane','shijing-east-herb-market']){
        const street=Life.WALK_PATHS.find(w=>w.id===name).points.map(([x,,z])=>[x,z]);
        through(e,player,street);
        for(const [x,z] of street.reverse().slice(1))player.walk(x,z);
      }
      const district=Audit.roadAudit([],lanes.concat(fixed)).fabric;
      assert.deepEqual([district.nonOrthogonalRoutes,district.routes,district.aliases],[30,40,0]);
      assert.equal(district.nonOrthogonalMeters.toFixed(3),'739.562');
      assert.equal(district.meters.toFixed(3),'1704.755');
      t.diagnostic(JSON.stringify({herbs:district}));
    }
    if(id==='shijing-east'){
      // Retain both mill entrances, the covered dogleg, all traders,
      // every unchanged lane and each solid outside the paired cuts.
      const fixed=Fabric.LANES.filter(r=>r.id.startsWith(id+'-')&&!r.bays);
      assert.deepEqual([fixed.length,digest(fixed)],[29,'eea2b123b0a31b54275b2bb3']);
      assert.equal(digest(Fabric.VENDORS.filter(v=>v.id.startsWith(id+'-'))),'1a0fea1d323363a9a7861140');
      const cuts=new Set(lanes.map(l=>l.id));
      const solids=scene.objects.filter(o=>o.owner==='metro/'+id&&o.values[17]);
      const retained=solids.filter(o=>!o.id.includes('/dye-rack-')&&!o.id.endsWith('-shop-landing')&&
        !cuts.has(o.id.match(/\/(shijing-east-side-alley-\d+-\d+)-/)?.[1])&&
        !villageLots.has(o.id.match(/^(.*?)-(ground-wall|winding)-/)?.[1])).sort((a,b)=>a.id>b.id?1:-1);
      assert.equal(retained.length,6524);
      assert.equal(digest(retained.map(o=>[o.id,...o.values])),'469141477f658a54b5919b28');
      const bolts=solids.filter(o=>o.id.includes('/dye-rack-')&&o.id.includes('-bolt-'));
      assert.equal(bolts.length,12);
      for(const {values:[x,y,z,,h]} of bolts){
        assert.ok(y-h>2.42);
        assert.equal(e.static_space_clear(x,1.5,z,.34),1);
        assert.equal(e.static_space_clear(x,y,z,.01),0);
      }
      for(const lane of lanes)for(const side of [-1,1]){
        const [x,,z]=lane.points.find(([x])=>(x-lane.cross)*side>lane.width/2+.4);
        assert.equal(e.static_space_clear(x,1.32,z,.34),1,lane.id);
        assert.equal(e.static_space_clear(x,4.15,z,.12),0,lane.id);
      }
      for(const name of ['market-6','crooked-spine','water']){
        const street=walks.find(w=>w.id===id+'-'+name).points.map(([x,,z])=>[x,z]);
        through(e,player,street);
        for(const [x,z] of street.reverse().slice(1))player.walk(x,z);
      }
      const mill=keepRoutes(e,Fabric.MILL.walks);
      assert.equal(mill.checks,132);
      const district=Audit.roadAudit([],lanes.concat(fixed)).fabric;
      assert.deepEqual([district.nonOrthogonalRoutes,district.routes,district.aliases],[38,67,0]);
      assert.equal(district.nonOrthogonalMeters.toFixed(3),'825.793');
      assert.equal(district.meters.toFixed(3),'2822.845');
      t.diagnostic(JSON.stringify({weavers:district,mill}));
    }
    if(id==='shidong-north'){
      // The market and school entrances, upper and lower hall, all
      // traders and the 36 unmodified streets are frozen at 31ffdfa.
      const fixed=Fabric.LANES.filter(r=>r.id.startsWith(id+'-')&&!r.bays);
      assert.equal(fixed.length,36);
      assert.equal(digest(fixed),'fd52b8c56b738ec9c83750cb');
      assert.equal(digest(Fabric.VENDORS.filter(v=>v.id.startsWith(id+'-'))),'c83417e94de5b05507ac42d0');
      const cuts=new Set(lanes.map(l=>l.id));
      const retained=scene.objects.filter(o=>o.owner==='metro/'+id&&o.values[17]&&
        !/(roof-downpipe|offset-drain|pipe-collar|meter-label-box|shop-landing)$/.test(o.id)&&
        !cuts.has(o.id.match(/\/(shidong-north-side-alley-\d+-\d+)-/)?.[1])&&
        !villageLots.has(o.id.match(/^(.*?)-(ground-wall|winding)-/)?.[1])).sort((a,b)=>a.id>b.id?1:-1);
      assert.equal(retained.length,11323);
      assert.equal(digest(retained.map(o=>[o.id,...o.values])),'400164dc877c9978ae711d5c');
      for(const lane of lanes)for(const side of [-1,1]){
        const [x,,z]=lane.points.find(([x])=>(x-lane.cross)*side>lane.width/2+.40);
        assert.equal(e.static_space_clear(x,1.32,z,.34),1,lane.id);
        assert.equal(e.static_space_clear(x,4.15,z,.12),0,lane.id);
      }
      const path=name=>walks.find(w=>w.id===id+'-'+name).points.map(([x,,z])=>[x,z]);
      const hall=Fabric.MENDING_HALL;
      const school=path('crooked-spine').concat([[-609.6,1943.20]]);
      const north=path('market-6').concat([[-541.70,1722.40]]);
      const south=[[-719.20,1854.80],...path('market-11'),[-541.70,1854.80]];
      for(const street of [school,north,south,hall.route.points.map(([x,,z])=>[x,z])]){
        through(e,player,street);
        for(const [x,z] of street.reverse().slice(1))player.walk(x,z);
      }
      const stairs=keepRoutes(e,[hall.upperRoute]);
      assert.equal(stairs.checks,26);
      const district=Audit.roadAudit([],lanes.concat(fixed)).fabric;
      assert.deepEqual([district.nonOrthogonalRoutes,district.routes,district.aliases],[79,115,0]);
      assert.equal(district.nonOrthogonalMeters.toFixed(3),'1908.342');
      assert.equal(district.meters.toFixed(3),'5131.707');
      t.diagnostic(JSON.stringify({north:district,stairs}));
    }
    if(id==='shidong-south'){
      // Freeze the school crossing, market and roof link, including the
      // two bearing houses. The changes outside the courts are confined
      // to the existing downpipes, meter labels and market landings.
      const fixed=Fabric.LANES.filter(r=>r.id.startsWith(id+'-')&&!r.bays);
      assert.equal(fixed.length,24);
      assert.equal(digest(fixed),'8ed03a80a99d9a4b999c7cee');
      assert.equal(digest(Fabric.SPAWNS.filter(r=>r.id.startsWith('shidong-'))),'6bdce4861a0e1a3645c109a2');
      assert.equal(digest(Fabric.PASSAGES.filter(r=>r.id.startsWith('shidong-'))),'f90c7210b1ba4a4c4fb8735f');
      assert.equal(digest(Fabric.VENDORS.filter(v=>v.id.startsWith(id+'-'))),'5fa4a7d00d56e81c934c7aee');
      const cuts=new Set(lanes.map(l=>l.id));
      const retained=scene.objects.filter(o=>o.owner==='metro/'+id&&o.values[17]&&
        !/(roof-downpipe|offset-drain|pipe-collar|meter-label-box|shop-landing)$/.test(o.id)&&
        !cuts.has(o.id.match(/\/(shidong-south-side-alley-\d+-\d+)-/)?.[1])&&
        !villageLots.has(o.id.match(/^(.*?)-(ground-wall|winding)-/)?.[1])).sort((a,b)=>a.id>b.id?1:-1);
      assert.equal(retained.length,6227);
      assert.equal(digest(retained.map(o=>[o.id,...o.values])),'d91f4f8565a6e9a96609804a');
      for(const lane of lanes)for(const side of [-1,1]){
        const [x,,z]=lane.points.find(([x])=>(x-lane.cross)*side>lane.width/2+.40);
        assert.equal(e.static_space_clear(x,1.32,z,.34),1,lane.id);
        assert.equal(e.static_space_clear(x,4.15,z,.12),0,lane.id);
      }
      const path=name=>walks.find(w=>w.id===id+'-'+name).points.map(([x,,z])=>[x,z]);
      const school=[[-609.6,1956.80],...path('crooked-spine')];
      const market=path('market-4').concat([[-541.70,2059.6]]);
      for(const street of [school,market]){
        through(e,player,street);
        for(const [x,z] of street.reverse().slice(1))player.walk(x,z);
      }
      const bridge=Life.WALK_PATHS.find(w=>w.id==='shidong-roof-link').points;
      const [[x,y,z],[u,,v]]=bridge;
      const roof=pedestrian(e,(_,h)=>Math.abs(h-y)<.03);
      assert.equal(e.reset_player(x,y,z,Math.PI/2,0),1);
      roof.walk(u,v);roof.walk(x,z);
      const district=Audit.roadAudit([],lanes.concat(fixed)).fabric;
      assert.deepEqual([district.nonOrthogonalRoutes,district.routes,district.aliases],[43,67,0]);
      assert.equal(district.nonOrthogonalMeters.toFixed(3),'947.044');
      assert.equal(district.meters.toFixed(3),'2841.484');
      t.diagnostic(JSON.stringify({shidong:district,roof:roof.report()}));
    }
    if(id==='banyan-lanes'){
      const fixed=Fabric.LANES.filter(r=>r.id.startsWith(id+'-')&&!r.bays);
      assert.equal(fixed.length,66);
      assert.equal(digest(fixed.map(({servicePier,...road})=>road)),'96ddef260ffcb55f873348a8');
      assert.equal(digest(Fabric.SPAWNS.filter(r=>r.id.startsWith('banyan-'))),'608e0a5af7ef72926d66091c');
      const site=scene.sites.find(s=>s.id==='metro/'+id);
      assert.equal(site.surfaceCondition,'market');
      const hardware=new Map(scene.objects.slice(site.start,site.start+site.count)
        .map(o=>[o.id.slice(site.id.length+1),o.values]));
      const piers=fixed.filter(r=>r.servicePier);
      assert.equal(piers.length,4);
      for(const {id,cross,width,servicePier:{side,x}} of piers){
        const face=cross+side*width/2;
        for(const part of ['service-box','wall-light-arm']){
          const v=hardware.get(id+'-'+part+'-'+side+'-0');
          assert.equal(v[0],x);
          assert.ok(Math.abs(side*(v[2]-face)+v[5]-.015)<.001);
          assert.equal(e.static_space_clear(x,v[1],face+side*.12,.04),0);
        }
      }
      for(const lane of lanes){
        // A cart can pass under the old upper storey, not straight
        // through the lower room. Preserve StreetCare's late paving pass.
        const [x,,z]=lane.points.find(([x])=>Math.abs(x-lane.cross)>lane.width/2+.44);
        assert.equal(e.static_space_clear(x,1.32,z,.34),1);
        assert.equal(e.static_space_clear(x,4.15,z,.14),0);
        const slab=hardware.get(lane.id+'-walkable-slab');
        assert.ok(slab[18]>70&&slab[22]===.30);
      }
      // The old south door extended past the soap corner by 45 mm.
      // Check its new west pier all the way to the original front jamb.
      const [x,,,half]=hardware.get('parcel-2-2-1-recess-floor');
      for(const z of [1804,1805,1806.9])for(const y of [.88,2.12,3.54])
        assert.equal(e.static_space_clear(x-half-.11,y,z,.04),0);
      const district=Audit.roadAudit([],lanes.concat(fixed)).fabric;
      assert.deepEqual([district.nonOrthogonalRoutes,district.routes,district.aliases],[27,87,6]);
      assert.equal(district.nonOrthogonalMeters.toFixed(3),'484.158');
      assert.equal(district.meters.toFixed(3),'2426.342');
      t.diagnostic(JSON.stringify({banyan:district}));
    }
    if(id==='nancang'){
      // Keep the covered market, school, gallery, four annexes, all other
      // original doors and the residential walks at their existing addresses.
      const fixed=Fabric.LANES.filter(r=>r.id.startsWith(id+'-')&&!r.bays);
      assert.equal(fixed.length,49);
      assert.equal(digest(fixed),'7383e69d0e749dfb75082a91');
      assert.equal(digest(Fabric.SPAWNS.filter(r=>r.id.startsWith('nancang-'))),'56b80c47930aa2b6e2fe6764');
      const cuts=new Set(lanes.map(l=>l.id));
      const retained=scene.objects.filter(o=>o.owner==='metro/'+id&&o.values[17]&&
        !/\/stall-[45]-/.test(o.id)&&!cuts.has(o.id.match(/\/(nancang-side-alley-\d+-\d+)-/)?.[1])&&
        !villageLots.has(o.id.match(/^(.*?)-(ground-wall|winding)-/)?.[1])).sort((a,b)=>a.id>b.id?1:-1);
      assert.equal(retained.length,8514);
      assert.equal(digest(retained.map(o=>[o.id,...o.values])),'0d7fdcddf7e2115b352950ac');
      // Both yards carry the walking line underneath real upper storeys
      // on opposite sides of the former straight lane.
      for(const lane of lanes)for(const side of [-1,1]){
        const point=lane.points.find(([x])=>(x-lane.cross)*side>lane.width/2+.24);
        assert.ok(point,lane.id+' misses yard '+side);
        const [x,,z]=point;
        assert.equal(e.static_space_clear(x,1.32,z,.34),1);
        assert.equal(e.static_space_clear(x,4.15,z,.12),0);
      }
      const crossing=keepRoutes(e,walks);
      assert.equal(crossing.checks,42);
      assert.ok(crossing.distance>153&&crossing.worst<.13);
      const streets=walks.filter(w=>/^nancang-(tailor-row|south-row)$/.test(w.id));
      assert.equal(streets.length,2);
      for(const street of streets){
        const path=street.points.map(([x,,z])=>[x,z]);
        through(e,player,path);through(e,player,path.reverse());
      }
      const district=Audit.roadAudit([],lanes.concat(fixed)).fabric;
      assert.deepEqual([district.nonOrthogonalRoutes,district.routes],[35,84]);
      assert.equal(district.nonOrthogonalMeters.toFixed(3),"1124.140");
      assert.equal(district.meters.toFixed(3),"5086.247");
      t.diagnostic(JSON.stringify({nancang:crossing,district}));
    }
    if(id==='ferry-village'){
      const crossing=keepRoutes(e,walks.filter(w=>w.id==='ferry-village-terrace'));
      assert.equal(crossing.checks,14);
      assert.ok(crossing.distance>85&&crossing.worst<.14);
      t.diagnostic(JSON.stringify({gallery:crossing}));
    }
    const entries=village?sills.filter(o=>villageLots.has(o.id.split('-side-')[0].replace(/-(rear-entry-threshold|recess-floor)$/,''))):
      id==='oldtown-courts'?sills.filter(o=>/parcel-[05]-/.test(o.id)):
      id==='oldtown-east-courts'?sills.filter(o=>/parcel-[01345]-/.test(o.id)):sills;
    const front=village&&new Map(scene.objects.filter(o=>o.id.endsWith('-wall')&&villageLots.has(o.id.slice(0,-5)))
      .map(o=>[o.id.slice(0,-5),o.values[2]]));
    if(village){assert.equal(entries.length,villageLots.size*4);assert.equal(front.size,villageLots.size);}
    // The west row opens on the sidewalk that serves all four blocks.
    const access=shijing?walks.concat(Life.WALK_PATHS.find(w=>w.id==='shijing-wai-oldtown-sidewalk')):walks;
    const fixtures=village&&new Map(scene.objects.filter(o=>o.owner===owner&&
      /-(open-stall-counter|rolling-shutter)$/.test(o.id)).map(o=>[o.id,o.values]));
    if(id==='tangxi'){assert.equal(entries.length,620);assert.equal(front.size,155);}
    if(id==='oldtown-courts')assert.equal(entries.length,64);
    if(id==='oldtown-east-courts')assert.equal(entries.length,256);
    for(const sill of entries){
      const face=village&&!sill.id.includes('-side-');
      const sign=face?Math.sign(sill.values[2]-front.get(sill.id.replace(/-(rear-entry-threshold|recess-floor)$/,''))):undefined;
      const path=residentAccess(sill,access,sign,village);
      if(village&&sill.id.endsWith('-recess-floor'))shopApproach(e,sill,sign,path,fixtures);
      const [[x,z],[u,v]]=path;
      for(let i=0;i<=30;i++){
        const a=x+(u-x)*i/30,b=z+(v-z)*i/30,y=e.floor_height(a,b,1,1.6);
        assert.ok(y>.30&&y<.45,sill.id+' bad landing '+[a,y,b]);
        assert.equal(e.static_space_clear(a,1.32,b,.24),1,sill.id+' blocked access '+[a,b]);
        doorSamples++;
      }
      through(e,player,path);through(e,player,path.reverse());
    }
  }
  world.people=world.people.filter(p=>changed.has(p.id));world.routes=[];world.vehicles=[];
  assert.equal(world.people.length,changed.size);
  for(let i=0;i<=1300;i++)world.update(i/20,native);
  const minTravel=Math.min(...world.people.map(p=>p.routeTravel));
  assert.ok(minTravel>60,'a resident did not clear both entrances: '+minTravel);
  const summary=Audit.roadAudit(Streets.ROADS,Fabric.LANES.filter(l=>l.bays)).fabric;
  assert.equal(summary.nonOrthogonalRoutes,changed.size);
  assert.ok(summary.lengthShare>.8);
  t.diagnostic(JSON.stringify({objects:scene.objects.length,solids,walkSamples,doorSamples,doorCount,doorsWalked:doorSamples/31,minTravel,summary,...player.report()}));
});

function keepRoutes(e,walks){
  const pose=new Float32Array(e.memory.buffer,e.state_ptr(),8);
  let distance=0,frames=0,worst=0,checks=0;
  for(const r of walks.filter(v=>v.id.startsWith('weavers-mill-')||v.id==='shidong-mending-hall-upper'||v.id==='shijing-wai-tile-roof-bridge'||/-(workshops|terrace|roof-link-walk|(?:repair|mail|water|laundry)-bay-visit)$/.test(v.id))){
    for(const line of [r.points,r.points.slice().reverse()]){
      const [[x,y,z],[u,,v]]=line,h=e.floor_height(x,z,y+.74,1.6);
      assert.ok(Math.abs(h-y)<.16,'missing ground '+r.id+[h,y]);
      assert.ok(e.reset_player(x,h,z,Math.atan2(u-x,z-v),0),r.id);
      for(const [x,y,z] of line.slice(1)){
        let count=0;
        const limit=Math.ceil(Math.hypot(x-pose[0],z-pose[2])*39)+80;
        for(;count<limit;count++){
          const [px,py,pz,yaw]=pose,d=Math.hypot(x-px,z-pz);
          if(d<.047)break;
          const turn=Math.atan2(x-px,pz-z)-yaw,t=Math.min(1/60,d/2.12);
          e.player_tick(t,1,Math.atan2(Math.sin(turn),Math.cos(turn))/(t*1.7),0);
          const step=Math.hypot(pose[0]-px,pose[2]-pz),rise=Math.abs(pose[1]-py);
          assert.ok(step<.062&&rise<.345,'unexpected step '+r.id+[step,rise]);
          distance+=step;frames++;worst=Math.max(worst,rise);
        }
        assert.ok(count<limit&&Math.abs(y-pose[1])<.27,'lost access '+r.id+' '+[x,y,z]+' at '+pose.slice(0,3));
        checks++;
      }
    }
  }
  return {distance,frames,worst,checks};
}
