"use strict";
/* Reproduce the independently fixed [-1293,1071,117,1115] river sample.
 * No population is swapped, no observer approaches are inserted, and the
 * first 2.5 seconds are left out in every weather, including the baseline. */
const assert=require("node:assert/strict"),path=require("node:path");
const {supportedPerch}=require("./city-shuttle-river-perch-support.cjs");
const app=path.resolve(process.env.PTA_APP||path.join(__dirname,".."));
const src=p=>require(path.join(app,p));
const Scene=src("js/city-shuttle-scene"),Life=src("js/city-shuttle-life"),packet=Scene.buildPacket(),
  E=src("scripts/city-shuttle-civic-seams.cjs").loadPhysics(packet);
const hooks={ground:(x,z,y)=>E.floor_height(x,z,y,2),clear:(x,y,z,r)=>E.static_space_clear(x,y,z,r)===1,
  roofed:(x,y,z)=>E.static_camera_distance(x,y,z,x,y+24,z)<.985};
const inRiver=({x,y,z})=>x>=-1293&&x<=117&&z>=1071&&z<=1115&&y>=.1&&y<.85;
const oldId=id=>/^oldtown-river-(shops|east)-\d+$/.test(id);
const covered=id=>id?.startsWith("river-duty-"),windowWork=id=>id?.startsWith("river-window-");
const seatWait=id=>id?.startsWith("river-ferry-perch-");
const measured=id=>covered(id)||windowWork(id)||seatWait(id);
const compact=s=>+s.toFixed(3);
function valid(p,sit){
  const {x,y,z,yaw}=p.pose,k=(p.profile?.height??1.77)/1.77;
  if(Math.abs(E.floor_height(x,z,y+.1,1.2)-y)>=.065)return false;
  const samples=sit?[[1.17,.18],[1.40,.19]]:[[.38,.17],[.76,.23],[1.18,.23],[1.52,.21]];
  if(!samples.every(([h,r])=>hooks.clear(x,y+h*k,z,r*k)))return false;
  if(!sit)return true;
  return [-.15,-.1,0,.1,.15].filter(u=>{
    const v=E.floor_height(x+u*Math.cos(yaw),z-u*Math.sin(yaw),y+.64,1.2)-y;
    return v>=.38&&v<=.59;
  }).length>=3;
}
// The additional docking window was fixed before any full-city sample:
// use the same original region, ≥3-second checks, 126 seconds and person
// denominator, with the original world running unobserved through t=250.
const WINDOW=1260,PREHEAT=25;
function makeSample(mode,first,rain,actualMembers){
  const roster=new Set(),held=new Map(),stages=new Map(),returning=[],
    ledger={fixed:0,mobile:0,populationSeconds:0,blocked:0,eventOwned:0,stops:0,windowWork:0,seatWait:0},by={},layout={};
  function observe(w,j){
    if(j<first||j>first+WINDOW)return;
    const t=j/10;
    const local=w.people.filter(p=>!p.hidden&&p.pose&&inRiver(p.pose));
    const now=new Set();
    for(const p of actualMembers){
      const trip=p.activityTrip,old=stages.get(p.id);
      if(trip&&measured(trip.anchor.id)){
        assert.ok(oldId(p.id)&&!p.eventOwned);
        if(!old){
          stages.set(p.id,{id:p.id,anchor:trip.anchor.id,entry:trip.entry.slice(),distance:p.distance,stages:new Set(),
            from:t,to:t,walked:0,max:0,stand:0,short:trip.slot.id.endsWith("/low"),previous:p.pose});layout[trip.anchor.id]=trip.slot.pose;
        }
        const step=stages.get(p.id);
        const gap=Math.hypot(step.previous.x-p.pose.x,step.previous.z-p.pose.z);
        assert.ok(gap<.17,JSON.stringify({gap,p:p.pose,before:step.previous}));
        step.max=Math.max(step.max,gap);step.walked+=gap;step.previous=p.pose;step.stages.add(trip.phase);step.to=t;
        if(trip.phase==="dwell"){
          assert.equal(hooks.roofed(p.pose.x,p.pose.y+1.53,p.pose.z),covered(trip.anchor.id));
          if(seatWait(trip.anchor.id))assert.equal(trip.seatProgress,1);
          step.stand++;
        }
      }else if(old){
        goingBack(p,old);stages.delete(p.id);
        if(old.stages.has("dwell"))returning.push(old);
      }
    }
    if(j<=first+PREHEAT)return;
    for(const p of local){
      if(p.eventOwned){ledger.eventOwned+=.1;continue;}
      ledger.populationSeconds+=.1;roster.add(p.id);
      const m=w.activityAnchors.match(p),h=Math.abs((p.path?p.movingSpeed:p.shiftSpeed)??0);
      if(!m||h>.08||Math.hypot(p.pose.x-m.slot.pose[0],p.pose.z-m.slot.pose[2])>.18||Math.abs(p.pose.y-m.slot.pose[1])>.10){
        if(p.blocked&&!m)ledger.blocked+=.1;
        continue;
      }
      if(local.some(q=>q!==p&&Math.abs(q.pose.y-p.pose.y)<.62&&Math.hypot(q.pose.x-p.pose.x,q.pose.z-p.pose.z)<.68))continue;
      const supported=seatWait(m.anchor.id)?supportedPerch(E,p):valid(p,["sit","sit-phone","eat"].includes(m.slot.mode));
      if(!supported)continue;
      now.add(p.id);
      let act=held.get(p.id);
      if(!act||act.id!==m.slot.id){act={id:m.slot.id,seen:0,counted:0};held.set(p.id,act);}
      act.seen++;if(act.seen<30)continue;
      const credited=(act.seen-act.counted)/10;act.counted=act.seen;
      ledger[m.mobile?"mobile":"fixed"]+=credited;
      by[m.anchor.id]=(by[m.anchor.id]||0)+credited;
      if(covered(m.anchor.id))ledger.stops+=credited;
      if(windowWork(m.anchor.id))ledger.windowWork+=credited;
      if(seatWait(m.anchor.id))ledger.seatWait+=credited;
    }
    for(const p of held.keys())if(!now.has(p))held.delete(p);
  }
  function goingBack(p,old){
    const d=Math.hypot(p.pose.x-old.entry[0],p.pose.z-old.entry[2]);
    // On the releasing tick the ordinary route is still at the point of
    // departure. Native Float32 floor variation is not a horizontal jump.
    assert.ok(d<.012&&Math.abs(p.distance-old.distance)<.012,JSON.stringify({d,old,p:p.pose,path:p.distance}));
  }
  function result(w){
    return {mode,rain,startSeconds:first/10,windowSeconds:126,warmupSeconds:2.5,area:[-1293,1071,117,1115],staticRows:packet.packed.length/Scene.STRIDE,
    people:roster.size,wholeRoster:w.people.length,metrics:Object.fromEntries(Object.entries(ledger).map(([k,n])=>[k,compact(n)])),
    share:compact(100*(ledger.fixed+ledger.mobile)/ledger.populationSeconds),
    by:Object.fromEntries(Object.entries(by).map(([k,n])=>[k,compact(n)])),layout,
    returned:returning.map(({id,anchor,stages,from,to,max,walked,stand,short})=>({id,anchor,stages:[...stages],from,to,max:compact(max),metres:compact(walked),seconds:compact(stand/10),short})),
    pending:[...stages.values()].map(({id,anchor,stages,walked,stand})=>({id,anchor,stages:[...stages],metres:compact(walked),seconds:compact(stand/10)}))};
  }
  return {observe,result};
}
function simulate(mode,Runtime=Life,onTick){
  assert.ok(["day","rain","closing","boarding","day-and-boarding"].includes(mode));
  const rain=mode==="rain"?.82:0,c=mode==="closing",w=new Runtime.World({streetShift:true}),
    actualMembers=w.people.filter(p=>oldId(p.id)),base=mode==="day-and-boarding",
    cases=base?[["day",0],["boarding",2500]]:[[mode,mode==="boarding"?2500:0]],
    samples=cases.map(([key,start])=>makeSample(key,start,rain,actualMembers));
  assert.equal(actualMembers.filter(p=>p.path?.id==="oldtown-river-shops").length,35);
  assert.equal(actualMembers.filter(p=>p.path?.id==="oldtown-river-east").length,32);
  const end=Math.max(...cases.map(q=>q[1]))+WINDOW;
  for(let j=0;j<=end;j++){
    const t=j/10,minute=c&&t>=70?1390:750;
    w.update(t,hooks,[-1130,2,1366],{clock:{minutes:minute},weather:{rain,time:t}});
    for(const sample of samples)sample.observe(w,j);
    onTick?.(w,t,hooks,minute,rain);
  }
  return samples.map(s=>s.result(w));
}
function replay(mode){return simulate(mode)[0];}
if(require.main===module){
  for(const mode of (process.argv[2]?[process.argv[2]]:["day","rain","closing"]))
    for(const sample of simulate(mode))console.log(JSON.stringify(sample));
}
module.exports={replay,simulate,packet};
