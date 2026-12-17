"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const L=require("../js/city-shuttle-port-repair-lot"),Live=require("../js/city-shuttle-port-repair-live"),
  G=require("../js/city-shuttle-geometry"),{loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs");
const b=new G.Builder(L.PREFIX);
b.site("apron-proxy","原岸吊实心承托",0,0,"单片局部底面等同原实心岸吊路面，所有市集障碍继续使用生产源码。",
  ()=>b.part("base",2771,.18,-1490,161,.36,1320,"asphalt",{material:2}));
L.author(b);
const e=loadPhysics(b.finish()),s=new Float32Array(e.memory.buffer,e.state_ptr(),8);
const X=2754,Z=-1256.75,DT=1/60;
function cross(shift,side,delay,reverse){
  const live=Live.create();
  for(let j=0;j<2300;j++){
    live.update(.1,j/10,shift,null,null);
    const a=live.fleet();
    if(Math.abs(a.z-Z)<.2&&a.forward!==reverse&&(reverse?a.x>X-8:a.x<X+8))break;
    assert.ok(j<2299);
  }
  assert.equal(e.reset_player(X,.36,Z+side*8,side>0?0:Math.PI,0),1);
  let min=Infinity,stops=0,nearStopped=0,beyond=false,p=live.fleet(),maxStep=0,checked=0;
  for(let i=0;i<275;i++){
    e.player_tick(DT,i>=2*delay?17:0,0,0);
    const observer={x:s[0],y:s[1],z:s[2]};
    live.update(DT,i*DT,shift,observer,null);
    const a=live.fleet(),d=Math.hypot(a.x-s[0],a.z-s[2]),step=Math.hypot(a.x-p.x,a.z-p.z);
    if(a.speed>.02){
      assert.ok(Live.freightRoom(a,observer),JSON.stringify({shift,delay,side,reverse,i,a,observer,d}));
      min=Math.min(min,d);checked++;
    }else{
      if(d<8)stops++;
      if(d<1.15)nearStopped++;
    }
    maxStep=Math.max(maxStep,step);
    assert.ok(step<.063);
    if(side*(s[2]-Z)<-.5)beyond=true;
    p=a;
  }
  assert.ok(beyond&&checked,JSON.stringify({min,shift,delay,side,reverse,beyond,checked}));
  return {min,stops,nearStopped,maxStep,checked};
}
test("all 340 reported foot-cross timings, then 340 opposite and 680 wet crossings, keep the moving tug's body clear",t=>{
  const proofs=[];
  for(const wet of [false,true])for(const reverse of [false,true]){
    const totals={wet,reverse,samples:0,min:Infinity,stops:0,nearStopped:0,maxStep:0,checks:0};
    for(const night of [false,true])for(const side of [-1,1])for(let k=0;k<85;k++){
      const a=cross({wet,night},side,k,reverse);
      totals.samples++;totals.min=Math.min(a.min,totals.min);totals.stops+=a.stops;
      totals.nearStopped+=a.nearStopped;totals.maxStep=Math.max(totals.maxStep,a.maxStep);totals.checks+=a.checked;
    }
    assert.ok(totals.samples===340&&totals.min>=1.27&&totals.stops>0&&totals.checks>1000,[wet,reverse,totals]);
    proofs.push(totals);
  }
  t.diagnostic(JSON.stringify(proofs));
});
test("unobstructed turns reuse real pavement and the day, night and rain schedules retain their speed and loading dwell",t=>{
  let probes=0;
  const reports=[];
  for(const shift of [{wet:false,night:false},{wet:false,night:true},{wet:true,night:true}]){
    const live=Live.create(),maximum=shift.wet?2.8:shift.night?3.65:3.16;
    let P=null,arrivals=[],loops=0,max=0,corner=0;
    for(let i=1;i<=3400;i++){
      live.update(.1,i*.1,shift,null,null);
      const a=live.fleet(),c=Math.cos(a.yaw),d=Math.sin(a.yaw);
      max=Math.max(max,a.speed);if(P&&a.forward!==P.forward){
        arrivals.push(i*.1);
        const q=live.fleet(),y=q.y;
        assert.ok(q.speed===0&&q.x===P.x&&Math.abs(y-.36)<.001&&Math.abs(q.z-P.z)<.37);
        loops++;
      }
      for(const x of [-.81,.81])for(const z of [-.93,.93]){
        const nx=a.x+c*x+d*z,nz=a.z+d*x-c*z,ground=e.floor_height(nx,nz,.9,1.3);
        assert.ok(Math.abs(ground-.36)<.016&&e.floor_material(nx,nz,.9,1.3)===2,[shift,i,nx,nz,ground]);probes++;
      }
      if(P)corner=Math.max(corner,Math.abs(Math.atan2(Math.sin(a.yaw-P.yaw),Math.cos(a.yaw-P.yaw))));
      P=a;
    }
    assert.equal(max,maximum);assert.ok(loops>=4&&corner<.30,[shift,loops,corner]);
    reports.push({shift,arrivals,max,corner});
  }
  t.diagnostic(JSON.stringify({probes,reports}));
});
