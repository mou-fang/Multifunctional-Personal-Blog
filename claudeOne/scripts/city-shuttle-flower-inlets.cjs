/* Physical controller probes for three arterial mouths. Paths follow
 * straight lanes and tangent turns. No teleporting over a kerb. */
'use strict';
const G=require('../js/city-shuttle-geometry'),S=require('../js/city-shuttle-streets');
const Drive=require('../js/city-shuttle-road-drive'),C=require('./city-shuttle-clearance.cjs');
const {hooks,pedestrian}=require('./city-shuttle-corridor-probes.cjs');
const {loadPhysics}=require('./city-shuttle-civic-seams.cjs');
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const H=Math.PI/2;
function tangent({x,z,a,b=a,r=16,start=34,end=34},sign,offset){
  const turn=Math.sign(b-a),radius=r-turn*offset*sign,lead=r*Math.tan(Math.abs(b-a)/2);
  const cx=x-lead*Math.sin(a)+turn*r*Math.cos(a),cz=z-lead*Math.cos(a)-turn*r*Math.sin(a);
  const length=b===a?start+end:start+end+radius*Math.abs(b-a);
  function at(d){
    const t=(sign>0?d:length-d)-start;
    const theta=turn*Math.min(Math.abs(b-a),Math.max(0,t/radius)),u=t-Math.abs(theta)*radius;
    const yaw=a+theta,s=Math.sin(yaw),c=Math.cos(yaw);
    const ox=turn?cx-turn*radius*c:x+offset*sign*c,oz=turn?cz+turn*radius*s:z-offset*sign*s;
    return {x:ox+u*s,z:oz+u*c,yaw:yaw+(sign<0?Math.PI:0)};
  }
  return {length,at};
}
const runs={
  gate:[1740,1180,0],port:[1740,1180,H,0],northGate:[1740,1180,H,Math.PI],
  marina:[1740,1890,0,H],river:[1740,1890,Math.PI,H],straight:[1740,1890,0],
};
const GATE_RUNS=Object.keys(runs);
function route(name,sign,d){
  const [x,z,a,b,r,start,end]=Array.isArray(name)?name:runs[name];
  return tangent({x,z,a,b,r,start,end},sign,d);
}
function drive(e,name,sign,offset){
  const path=route(name,sign,offset),v0=path.at(0);
  const car={id:'inlet',type:'car',paint:'teal',...v0,y:.27};
  const h=hooks(e),clear=h.clear,driver=Drive.create([car]);
  let hit=null;
  h.clear=(...p)=>clear(...p)||((hit=p),false);
  const start={x:v0.x+1.62*Math.cos(v0.yaw),z:v0.z-1.62*Math.sin(v0.yaw),y:.27};
  assert.ok(driver.board(car.id,start,h),'cannot board at '+[name,sign,offset]);
  let v=driver.vehicle(),tick=0,d=0,worst=0;
  const nonRoad=[],wheels=[];
  while(tick<2400){
    const p=v.pose,guide=path.at(d+2.6),a=Math.atan2(guide.x-p.x,guide.z-p.z)-p.yaw;
    const err=Math.atan2(Math.sin(a),Math.cos(a));
    const brake=path.length-d<=v.speed*v.speed/25.2+.13;
    v=driver.update(1/60,(brake?32:v.speed>6?0:1)|(err>.004?4:err<-.004?8:0),h);tick++;
    const {x,z,yaw}=v.pose;
    d+=Math.hypot(x-p.x,z-p.z);
    const want=path.at(d),dx=x-want.x,dz=z-want.z;
    d+=Math.min(.2,Math.max(-.2,dx*Math.sin(want.yaw)+dz*Math.cos(want.yaw)));
    worst=Math.max(worst,Math.hypot(dx,dz));
    for(const side of [-1.94*.43,1.94*.43])for(const axle of [-1.46,1.46]){
      const u=x+side*Math.cos(yaw)+axle*Math.sin(yaw),w=z-side*Math.sin(yaw)+axle*Math.cos(yaw);
      const m=e.floor_material(u,w,1,1.6),y=e.floor_height(u,w,1,1.6);
      const q={x:u,z:w,m,y,tick};
      if(m!==11)nonRoad.push(q);
      wheels.push(q);
    }
    if(v.blocked||brake&&v.speed===0)break;
  }
  const exit=!v.blocked&&driver.leave(h),reboard=!!(exit&&driver.board(car.id,exit,h));
  return {name,sign,offset,length:path.length,distance:v.travel,blocked:v.blocked,reboard,tick,worst,nonRoad,wheels,hit};
}
function candidates(scene){
  const result=[];
  for(const [i,o] of scene.objects.entries()){
    const v=scene.packed.subarray(26*i,26*i+26);
    if(!v[17])continue;
    const a=C.envelope(v);
    if(!C.overlap(a,[1040,1040,1850,2275])||a[4]>3||a[5]<.26)continue;
    result.push({v,id:o.id,a});
  }
  return result;
}
function source(objects,p){
  if(!p)return [];
  const [x,y,z,r]=p;
  // The engine receives Float32. A rounded centre at a box edge can
  // overlap even when the caller's double looks a few microns outside.
  // Pad the broad phase only; the native hit itself must still occur.
  const b=r+.001;
  return objects.filter(o=>C.overlap(o.a,[x-b,z-b,x+b,z+b])&&y+b>=o.a[4]&&y-b<=o.a[5]&&
    !loadPhysics({packed:o.v}).static_space_clear(...p)).map(o=>o.id.replace('metro/road-',''));
}

const GF=[
 ['flower-local-north',0,-1,0,595],['flower-local-north',0,1,0,595],
 ['raffles-gate',0,-1,0,820],['raffles-gate',0,1,0,820],
 ['raffles-gate',1,-1,0,806.56,'-before-drive-0'],['raffles-gate',1,1,0,860],
 ['wetland-west-link',0,1,0,310]
];
const GATE_HASH='316fb06f13836beae062014d6fd33e1990a63a991b3070d5421cf213415f9401';
// Reset just these seven original Float32 works, not the whole district.
// New fragments may have different names or order. Verify the old bytes
// and restore only the matching arm(s) to a separate physics buffer.
function originals(list,hash){
  const h=crypto.createHash('sha256'),rows=[];
  for(const [id,i,side,from,to,tag=''] of list){
    const road=S.ROADS.find(r=>r.id===id),seg=S.segments(road).segments[i];
    const a=seg.a,d=seg.delta,t=(from+to)/2/seg.length,yaw=Math.atan2(d[0],d[2]);
    const owner='road-'+id,label='sidewalk-'+i+'-'+side,b=new G.Builder('metro');
    const w=(road.width/2+2)*side;
    b.site(owner,'',0,0,'',()=>b.part(label+tag,a[0]+d[0]*t+w*Math.cos(yaw),a[1]+d[1]*t+.19,
      a[2]+d[2]*t-w*Math.sin(yaw),3.9,.28,to-from,'stone',{material:2,wx:2.7,wy:3,yaw,pitch:0}));
    const q=b.finish(),key=q.objects[0].id;
    rows.push({key,start:'metro/'+owner+'/'+label,v:q.packed,seg,from,to});
    h.update(key).update(q.packed);
  }
  assert.equal(h.digest('hex'),hash);
  return rows;
}
function restore(scene,list=GF,hash=GATE_HASH,which=()=>true){
  const rows=originals(list,hash).filter(which),packed=scene.packed.slice(),objects=scene.objects.slice();
  const first=new Map();
  for(const [i,o] of objects.entries()){
    const row=rows.find(r=>{
      if(!o.id.startsWith(r.start))return false;
      const {a,delta:d,length}=r.seg,t=((packed[i*26]-a[0])*d[0]+(packed[i*26+2]-a[2])*d[2])/length;
      return t>r.from-.01&&t<r.to+.01;
    });
    if(!row)continue;
    packed[26*i+17]=0;
    if(!first.has(row))first.set(row,i);
  }
  for(const row of rows){
    const i=first.get(row);
    assert.ok(Number.isInteger(i),'lost arm '+row.key);
    objects[i]={...objects[i],id:row.key};packed.set(row.v,26*i);
  }
  return {...scene,packed,objects};
}
const GATE_PATHS=[
  [[1695,1168],[1756,1168]],[[1695,1192],[1756,1192]],[[1724,1144],[1724,1220]],
  [[1724,1874],[1724,1882],[1755,1882],[1755,1874],[1791,1874]],[[1728.5,1906],[1791,1906]],[[1756.5,1845],[1756.5,1867],[1755,1871],[1755,1906]],
  [[1751.5,1874],[1751.5,1940]]
];
function walk(e,paths=GATE_PATHS){
  let distance=0,frames=0,worst=0,legs=0;
  for(const line of paths)for(const points of [line,line.slice().reverse()]){
    const [[x,z],[a,b]]=points,y=e.floor_height(x,z,1,1.6);
    assert.ok(y>.24&&y<.46);assert.equal(e.reset_player(x,y,z,Math.atan2(a-x,z-b),0),1);
    const p=pedestrian(e);
    for(const [u,v] of points.slice(1))p.walk(u,v);
    const q=p.report();distance+=q.distance;frames+=q.frames;worst=Math.max(worst,q.worstStep);legs++;
  }
  return {distance,frames,worst,legs};
}
function cars(e,names=GATE_RUNS){
  return names.flatMap(name=>[-1,1].flatMap(sign=>[3,5].map(d=>drive(e,name,sign,d))));
}
function isolated(){
  const b=new G.Builder('metro');S.author(b);
  const old=restore(b.finish()),fixed=candidates(old),rows=originals(GF,GATE_HASH);
  const traces=[['gate',-1],['gate',-1],['port',1],['river',1],['straight',1],['straight',1],['river',-1]];
  return rows.map(({key},n)=>{
    const keep=fixed.filter(o=>!rows.some(r=>o.id===r.key&&o.id!==key));
    const packed=new Float32Array(26*keep.length);
    keep.forEach((o,i)=>packed.set(o.v,26*i));
    const [name,sign]=traces[n],q=drive(loadPhysics({packed}),name,sign,3);
    return {key,blocked:q.blocked,hit:q.hit,sources:source(keep,q.hit)};
  });
}
// Use the actual smoothed timetable paths, not the guiding curves used by
// the player probes above. Test only windows local to this intervention.
function fleet(e,windows=[[1740,1180],[1740,1890]],names=/^(flower-neighbours|waterfront)-/,anchor){
  const routes=new(require('../js/city-shuttle-life').World)().routes;
  const bus=require('../js/city-shuttle-actors').BOARDABLE,rows=[];
  for(const route of routes.filter(r=>names.test(r.id))){
    const path=S.segments(route),length=path.length;
    const start=anchor?anchor(route,path.segments):0,phase=start-Math.floor(4*start)/4;
    let count=0,nonRoad=0,blocked=0,low=Infinity,high=-Infinity;
    for(let i=0;i/4+phase<length;i++){
      const {x,z,yaw}=S.sample(route,i/4+phase,route.lane),s=Math.sin(yaw),c=Math.cos(yaw);
      if(!windows.some(([u,v])=>Math.abs(x-u)<=35&&Math.abs(z-v)<=35))continue;
      for(const [track,rear,front] of [[bus.track,bus.rearAxle,bus.frontAxle],[.43*1.94,-1.46,1.46]]){
        for(const dx of [-track,track])for(const dz of [rear,front]){
          const a=x+dx*c+dz*s,b=z-dx*s+dz*c,y=e.floor_height(a,b,1,1.6);
          count++;if(e.floor_material(a,b,1,1.6)!==11)nonRoad++;
          low=Math.min(low,y);high=Math.max(high,y);
          if(!e.static_space_clear(a,y+.7,b,.46))blocked++;
        }
      }
    }
    rows.push({id:route.id,count,nonRoad,blocked,low,high});
  }
  return rows;
}
module.exports={fleet,isolated,GF,GATE_HASH,candidates,source,walk,cars,drive,originals,restore};
