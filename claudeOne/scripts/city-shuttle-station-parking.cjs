/* The station vehicles are live actors initially parked at signed stands,
 * not immutable street furniture. Keep their evidence separate. */
'use strict';
const fs=require('node:fs'),crypto=require('node:crypto');
const Scene=require('../js/city-shuttle-scene'),Streets=require('../js/city-shuttle-streets');
const Life=require('../js/city-shuttle-life'),Drive=require('../js/city-shuttle-road-drive');
const {loadPhysics}=require('./city-shuttle-civic-seams.cjs');
const check=(x,message)=>{if(!x)throw Error(message);};
const close=(x,y,t=.002)=>Math.abs(x-y)<t;
function hooks(e){
  return {ground:(x,z,y,d=2)=>e.floor_height(x,z,y,d),floorMaterial:e.floor_material,
    clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1,
    placePlayer:p=>e.reset_player(p.x,p.y,p.z,p.yaw,p.pitch)===1};
}
function baySurface(v,x,z){
  if(v[16]!==3||v[17]!==1||v[12]!==11||![1,4,7].every(i=>close(v[i],.272)))return false;
  const cross=[0,3,6].map(i=>{
    const j=(i+3)%9;
    return (v[j]-v[i])*(z-v[i+2])-(v[j+2]-v[i+2])*(x-v[i]);
  });
  return cross.every(n=>n>=0)||cross.every(n=>n<=0);
}
function indexBay(scene,r){
  const owner='metro/road-'+r.id,s=scene.sites.find(o=>o.kind==='road'&&o.id===owner&&o.roadId===r.id);
  check(s,'missing-station-road:'+r.id);
  const pavement=[],rims=[],marks=new Map();
  for(let i=s.start;i<s.start+s.count;i++){
    const name=scene.objects[i].id.slice(owner.length+1),v=scene.packed.subarray(26*i,26*i+26);
    if(!/^(sidewalk-.*-bay-[ab]|station-rim-.*|stand-.*)$/.test(name))continue;
    check(scene.objects[i].owner===owner,'bad-station-owner:'+name);
    if(name.startsWith('sidewalk-'))pavement.push({i,v});
    else if(name.startsWith('stand-'))marks.set(name,{i,v});
    else if(v[16]===2&&v[17]===1&&v[10]===23)rims.push({i,v});
  }
  return {owner,pavement,rims,marks};
}
function marking(bay,record,slot){
  const c=Math.cos(record.yaw),s=Math.sin(record.yaw),indices=[];
  for(const side of [-1,1])for(const sign of [-1,1])for(const line of [true,false]){
    const name='stand-'+slot+'-'+side+'-'+sign+(line?'-line':'-cap'),o=bay.marks.get(name);
    const x=side*(line?1.23:.985),z=sign*(line?2.165:2.63);
    check(o&&o.v[16]===2&&!o.v[17]&&o.v[10]===6&&close(o.v[4],line?.465:.245)&&
      close(o.v[0],record.x+c*x+s*z)&&close(o.v[1],.289)&&close(o.v[2],record.z-s*x+c*z),
      'unverified-stand-mark:'+record.id+'/'+name);
    indices.push(o.i);
  }
  return indices;
}
function rimDistance(v,x,z){
  const s=Math.sin(v[6]),c=Math.cos(v[6]),u=x-v[0],w=z-v[2];
  const t=Math.max(-v[4],Math.min(v[4],u*s+w*c));
  return Math.hypot(u-s*t,w-c*t);
}
function renderState(frame,car){
  const owner='living/vehicle-'+car.id,parts=[];
  for(let i=0;i<frame.objects.length;i++){
    const o=frame.objects[i];
    if(o.owner===owner)parts.push({id:o.id,v:frame.packed.subarray(i*26,i*26+26)});
  }
  const shells=parts.filter(o=>o.id===owner+'/'+car.id+'chassis');
  const tyres=parts.filter(o=>o.id.endsWith('rubber'));
  check(shells.length===1&&tyres.length===4,'missing-or-double-vehicle:'+car.id);
  const v=shells[0].v;
  check(close(v[0],car.x)&&close(v[2],car.z)&&close(v[6],car.yaw)&&
    parts.filter(o=>o.id.includes('headlight-')).every(o=>o.v[12]===0),'not-standing-at-original-stop:'+car.id);
  return {owner,tyres,componentCount:parts.length,body:Array.from(v.subarray(0,7))};
}
function checkStand(bay,r,car,initial,later,e,world){
  const stop=r.station.stop,slot=stop.cars.indexOf(car);
  check(slot>=0&&Life.PARKED.filter(p=>p.id===car.id).length===1&&Life.PARKED.includes(car)&&
    Streets.STATION_CARS.includes(car)&&car.type==='car','not-an-original-station-car:'+car.id);
  const marks=marking(bay,car,slot);
  const a=renderState(initial,car),b=renderState(later,car);
  check(a.body.every((x,i)=>x===b.body[i]),'moved-while-waiting:'+car.id);
  const tyres=[];
  for(const {v,id} of a.tyres){
    const x=v[0],z=v[2],y=e.floor_height(x,z,.94,1.48);
    const support=bay.pavement.find(o=>baySurface(o.v,x,z));
    check(support&&e.floor_material(x,z,.94,1.48)===11&&close(y,.272,.004)&&close(v[1]-v[3],y,.004),
      'unverified-station-tyre:'+id);
    const nearest=bay.rims.map(o=>({rimIndex:o.i,dist:rimDistance(o.v,x,z)})).sort((a,b)=>a.dist-b.dist)[0];
    check(nearest&&nearest.dist>.16,'rim-intersection:'+id);
    tyres.push({id,x,z,y,index:support.i,...nearest});
  }
  check(tyres.filter(t=>t.dist<2).length===2,'wrong-curb-side:'+car.id);
  const driver=Drive.create(world),h={...hooks(e),traffic:(x,z,y,rad,id)=>world.trafficNear(x,z,y,rad,id,driver)};
  world.trafficFootprints=null;
  const waiting=driver.parked(car,h.ground);
  check(waiting?.spec.parked===true&&waiting.spec.speed===0,'not-in-parked-pool:'+car.id);
  const x=car.x+1.65*stop.side*Math.cos(car.yaw),z=car.z-1.65*stop.side*Math.sin(car.yaw);
  const entry={x,z,y:e.floor_height(x,z,.94,1.48)};
  check(e.reset_player(x,entry.y,z,0,0)===1&&driver.candidate(entry,h)?.id===car.id&&
    driver.board(car.id,entry,h)&&driver.parked(car,h.ground)===null&&driver.vehicle().spec.parked===false,
    'not-boardable-or-duplicate:'+car.id);
  const exit=driver.leave(h);
  check(exit&&driver.parked(car,h.ground)?.spec.parked===true&&driver.board(car.id,exit,h),'not-reboardable:'+car.id);
  return {id:car.id,road:r.id,owner:a.owner,body:a.body,components:a.componentCount,frames:[initial.time,later.time],marks,tyres,entry,exit};
}
function survey(scene=Scene.build({render:true}),e=loadPhysics(scene)){
  check(scene.stride===26&&!scene.paintRuns?.length&&scene.packed.length===scene.objects.length*26,'expected-full-render-scene');
  const worldKey=crypto.createHash('sha256').update(scene.packed).digest('hex');
  const world=new Life.World(),h=hooks(e),records=[];
  const roads=Streets.ROADS.filter(r=>r.station?.stop);
  const ids=Streets.STATION_CARS.map(o=>o.id);
  check(ids.length>0&&new Set(ids).size===ids.length,'invalid-station-car-manifest');
  for(const r of roads){
    const bay=indexBay(scene,r),stop=r.station.stop,camera=[stop.x,1.9,stop.z-10,Math.PI,0];
    const first=world.frame(camera,h.ground,16/9,true);
    world.update(world.time+.25,h);
    const later=world.frame(camera,h.ground,16/9,true);
    check(later.time>first.time,'stale-station-frame');
    for(const car of stop.cars)records.push(checkStand(bay,r,car,first,later,e,world));
  }
  check(records.length===ids.length&&records.every((o,i)=>o.id===ids[i]),'station-car-manifest-mismatch');
  return {worldKey,domain:'initial-station-actors',ids,records,otherParked:Life.PARKED.filter(p=>!ids.includes(p.id)).map(p=>p.id),
    staticCount:null,citywideCount:null};
}
module.exports={hooks,baySurface,indexBay,marking,rimDistance,renderState,checkStand,survey};
if(require.main===module){
  const args=process.argv.slice(2);
  if(args.length&&(args.length!==2||args[0]!=='--out'))throw Error('Usage: node scripts/city-shuttle-station-parking.cjs [--out evidence.json]');
  const result=survey();
  if(args.length)fs.writeFileSync(args[1],JSON.stringify(result,null,2)+'\n');
  console.log(JSON.stringify({worldKey:result.worldKey,domain:result.domain,observed:result.records.length,otherParked:result.otherParked,
    tyres:result.records.reduce((n,r)=>n+r.tyres.length,0),staticCount:null,citywideCount:null}));
}
