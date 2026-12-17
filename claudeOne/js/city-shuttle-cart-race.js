/* Fictional trolley downhill: one rider, three physical routes and a local timebook. */
(function(root,factory){
  const api=factory();if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleCartRace=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  const ID="qing-cape-trolley",HEADING="青岬 · 归车下坡赛",DT=1/120;
  const CASTER=Object.freeze({halfTrack:.327,halfBase:.532,radius:.126});
  const LIMITS=Object.freeze({top:17.8,low:-1.1,bumpGap:.38,abortSec:85});
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
  const local=(p,x,z)=>({x:p.x+x*Math.cos(p.yaw)+z*Math.sin(p.yaw),z:p.z+x*Math.sin(p.yaw)-z*Math.cos(p.yaw)});
  function compile(config){
    let ids=new Set(),lines=config.branches.map(spec=>{
      if(typeof spec.id!=="string"||ids.has(spec.id))throw Error("duplicate trolley lane");
      ids.add(spec.id);const points=spec.points.map(([x,z])=>Object.freeze({x,z}));
      let total=0;
      const legs=points.slice(1).map((to,index)=>{
        const from=points[index],dx=to.x-from.x,dz=to.z-from.z,length=Math.hypot(dx,dz);
        if(length<.15)throw Error("short trolley leg");
        const leg={from,to,dx,dz,length,yaw:Math.atan2(dx,-dz),start:total};
        total+=length;return Object.freeze(leg);
      });
      return Object.freeze({...spec,points:Object.freeze(points),legs:Object.freeze(legs),length:total,
        fork:legs[0].length,finish:legs.at(-1).start,gates:Object.freeze(spec.gates.map(i=>legs[i].start))});
    });
    const start=lines[0].points[0],split=lines[0].points[1],finish=lines[0].points.at(-2);
    if(lines.some(line=>distance(start,line.points[0])>.005||distance(split,line.points[1])>.005||
      distance(finish,line.points.at(-2))>.005||!line.gates.length))throw Error("all lanes share the top and the actual finish");
    return Object.freeze({start,split,finish,lines:Object.freeze(lines),byId:Object.freeze(Object.fromEntries(lines.map(l=>[l.id,l])))});
  }
  function nearest(p,lines){
    let hit=null,best=Infinity;
    for(const line of lines)for(let i=0;i<line.legs.length;i++){
      const g=line.legs[i],u=clamp(((p.x-g.from.x)*g.dx+(p.z-g.from.z)*g.dz)/(g.length*g.length),0,1);
      const x=g.from.x+u*g.dx,z=g.from.z+u*g.dz,d=Math.hypot(p.x-x,p.z-z);
      if(d>=best)continue;
      best=d;hit={line,leg:i,x,z,d,progress:g.start+g.length*u,yaw:g.yaw};
    }
    return hit;
  }
  function atLength(line,metres){
    const d=clamp(metres,0,line.length);
    const leg=line.legs.find(l=>d<=l.start+l.length)||line.legs.at(-1);
    const f=(d-leg.start)/leg.length;
    return {x:leg.from.x+leg.dx*f,z:leg.from.z+leg.dz*f,yaw:leg.yaw};
  }
  function support(poses,ground){
    const readings=[];
    for(const [side,axle] of [[-1,1],[1,1],[-1,-1],[1,-1]]){
      const point=local(poses,side*CASTER.halfTrack,axle*CASTER.halfBase);
      const y=ground(point.x,point.z);
      if(!Number.isFinite(y))return null;
      readings.push({...point,y});
    }
    const [fl,fr,rl,rr]=readings.map(a=>a.y);
    const front=(fl+fr)/2,back=(rl+rr)/2,roll=Math.atan2((fr+rr-fl-rl)/2,CASTER.halfTrack*2);
    return {y:(front+back)/2,pitch:Math.atan2(front-back,CASTER.halfBase*2),roll,
      twist:Math.abs(fl+rr-fr-rl)*.5,readings};
  }
  function basketPoint(p,wheels){
    const gx=Math.tan(wheels.roll),gz=Math.tan(wheels.pitch),normal=.52/Math.hypot(1,gx,gz);
    return {...local(p,-gx*normal,-gz*normal),y:wheels.y+normal};
  }
  function dismount(p,ground,clear,land){
    for(const [x,z] of [[.73,-.12],[-.73,-.12],[0,-.74],[0,0],[.96,.55],[-.96,.55]]){
      const q=local(p,x,z),y=ground(q.x,q.z);
      if(!Number.isFinite(y)||Math.abs(y-p.y)>.91||
        ![.51,1.03,1.57].every(h=>clear(q.x,y+h,q.z,.29)))continue;
      const safe={...q,y,yaw:p.yaw,pitch:0};
      if(!land||land(safe))return safe;
    }
    return null;
  }
  function exitAt(p,ground,clear,land,recovery){
    const nearby=dismount(p,ground,clear,land);
    if(nearby)return nearby;
    if(!recovery||!land)return null;
    const y=ground(recovery.x,recovery.z);
    if(!Number.isFinite(y))return null;
    const landing={x:recovery.x,y,z:recovery.z,yaw:recovery.yaw||0,pitch:0};
    return land(landing)?landing:null;
  }
  function clean(raw,course){
    const source=raw?.v===1?raw:{},times={};
    for(const line of course.lines){
      const row=source.times?.[line.id];
      if(!row||!Number.isSafeInteger(row.ms)||row.ms<1700||row.ms>LIMITS.abortSec*1000||
        !Number.isSafeInteger(row.touches)||row.touches<0||row.touches>999)continue;
      times[line.id]={ms:row.ms,touches:row.touches,clean:row.touches===0};
    }
    return {v:1,rev:Number.isSafeInteger(source.rev)&&source.rev>=0&&source.rev<1000000?source.rev:0,times};
  }
  function create({course,ground,clear=()=>true,land,recovery,ledger}){
    const data=clean(ledger,course);
    let phase="parked",guided=null,pose=null,clock=0,acc=0,travel=0,
      touches=0,recent=0,gate=0,peak=0,paced=0,brakeWhen=-99,nonce=0,prompt=null,pending=null,result=null,bell=0;
    function park(){
      phase="parked";guided=null;clock=0;travel=0;acc=0;touches=0;recent=0;gate=0;peak=0;paced=0;brakeWhen=-99;result=null;
      const start={...course.start,yaw:course.lines[0].legs[0].yaw},under=support(start,ground);
      pose=under?{...start,...under,speed:0}:null;prompt=null;nonce++;
    }
    function launch(){
      park();
      if(!pose)return false;
      phase="driving";pose.speed=1.95;bell++;
      return true;
    }
    function complete(){
      phase="coast";
      const badge=guided.id==="pine"&&touches===0?"松针清洁章":
        guided.id==="chute"&&peak>=11.3&&touches<=1?"风线银章":
        guided.id==="gravel"&&paced===guided.gates.length&&touches<=1?"碎石持稳章":null;
      result={route:guided.id,ms:Math.round(clock*1000),touches,newBest:false,peak,paced,badge};
      if(result.ms>=1700&&result.ms<=LIMITS.abortSec*1000&&(!data.times[guided.id]||result.ms<data.times[guided.id].ms)){
        result.newBest=true;
        data.times[guided.id]={ms:result.ms,touches,clean:touches===0};
        data.rev=Math.min(999999,data.rev+1);
        pending=clean(data,course);
      }
      bell++;
    }
    function bump(safe){
      if(recent===0){touches++;bell++;recent=.35;}
      pose.speed=Math.max(0,pose.speed*.33-.42);
      if(phase==="coast"&&pose.speed<.16){pose.speed=0;phase="result";nonce++;return;}
      if(safe&&pose.speed<2.8)pose.yaw=wrap(pose.yaw+clamp(wrap(safe.yaw-pose.yaw),-.14,.14));
    }
    function tick(controls){
      if(phase!=="driving"&&phase!=="coast")return;
      const lineList=guided?[guided]:course.lines,prev=nearest(pose,lineList);
      const braking=phase==="coast"||!!controls.brake;
      const steer=clamp(Number.isFinite(controls.steer)?controls.steer:0,-1,1);
      const kick=phase==="driving"&&controls.push,wet=clamp(Number.isFinite(controls.wet)?controls.wet:0,0,1);
      if(phase==="driving"){clock+=DT;if(braking)brakeWhen=clock;}
      recent=Math.max(0,recent-DT);
      if(clock>LIMITS.abortSec){
        phase="coast";result={route:guided?.id||null,ms:0,touches,tooLate:true};bell++;
      }
      const rough=guided?.drag??.35, downhill=-9.2*Math.sin(pose.pitch);
      const aerodynamic=pose.speed*Math.abs(pose.speed)*.024, slowing=braking?Math.min(18,pose.speed*12):0;
      const gains=downhill+(kick?pose.speed<4?2.6:.48:0)-slowing-aerodynamic-(Math.abs(pose.speed)>.05?rough:0);
      let speed=clamp(pose.speed+gains*DT,0,LIMITS.top);
      if(braking&&pose.speed<.40)speed=0;
      const steerGain=(.94+Math.min(speed,6)*.15)/(1+Math.max(0,speed-6)*(.085+wet*.055));
      const direction=wrap(pose.yaw+steer*steerGain*DT);
      // Each 120Hz advance sweeps a short physical distance and tests all four unsuspended wheel contacts.
      const moved=local({...pose,yaw:direction},0,speed*DT);
      const estimate=nearest(moved,lineList),previousRange=prev.d;
      const wide=(prev.line.width??3.1)/2-.31;
      if(speed>0&&estimate.d>wide&&estimate.d>=previousRange-1e-5){
        bump(estimate);
        return;
      }
      const wheels=support({...moved,yaw:direction},ground);
      const body=wheels&&basketPoint({...moved,yaw:direction},wheels);
      if(!wheels||Math.abs(wheels.y-pose.y)>.20||wheels.twist>.17||
        (speed>0&&(!clear(body.x,body.y,body.z,.38)||
          !wheels.readings.every(q=>clear(q.x,q.y+.24,q.z,CASTER.radius+.036))))){
        bump(prev);return;
      }
      travel+=distance(pose,moved);
      pose={...moved,...wheels,yaw:direction,speed};peak=Math.max(peak,speed);
      if(phase==="coast"){
        if(speed<.16||estimate.progress>=estimate.line.length-.24){pose.speed=0;phase="result";nonce++;}
        return;
      }
      // The branch is decided by where the player actually steered after the fork.
      if(!guided&&estimate.progress>estimate.line.fork+5.9&&estimate.d<1.25){
        const nextOther=course.lines.filter(l=>l!==estimate.line).map(l=>nearest(moved,[l]).d);
        if(nextOther.every(d=>d>estimate.d+1.35)){guided=estimate.line;gate=0;bell++;}
      }
      if(guided){
        const locked=nearest(moved,[guided]);
        if(locked.progress>=guided.gates[gate]&&locked.d<wide){
          if(speed<5.9&&clock-brakeWhen<1.64)paced++;
          gate++;bell++;
        }
        if(gate===guided.gates.length&&locked.progress>=guided.finish&&locked.d<wide)complete();
      }
    }
    function view(p,busy){
      let tag="",out=null;
      if(phase!=="parked"){
        const line=guided||nearest(pose,course.lines).line;
        const here=nearest(pose,[line]);
        const next=guided?atLength(line,Math.min(here.progress+5,line.length)):
          here.progress<line.fork-.7?course.split:null;
        tag=phase;
        out={phase,e:phase==="result"?"再跑一趟":null,f:phase==="result"?"安全退场":phase==="driving"&&pose.speed<.47?"弃赛退场":null,x:pose.x,y:pose.y,z:pose.z,
          speed:pose.speed,route:guided?.id||null,side:guided?line.label:"共同坡段",tip:guided?line.caption:"低速进岔口：左碎石、正前直槽、右松弯。",
          time:clock,peak,paced,touches,gate,gateCount:guided?.gates.length??0,travel,next,
          best:guided?data.times[guided.id]||null:null,result,bell};
      }else if(!busy&&finite(p)&&pose&&Math.abs(p.y-pose.y)<.52&&distance(p,course.start)<2){
        tag="start";out={phase:"start",e:"坐进购物车",f:null,times:clean(data,course).times,bell};
      }
      if(tag!==prompt){prompt=tag;nonce++;}
      return out?{...out,serial:nonce,title:HEADING}:null;
    }
    function act(packet,p,busy=false){
      if(!packet||packet.serial!==nonce||!["E","F"].includes(packet.key))return false;
      if(phase==="parked"){
        if(packet.key!=="E"||!view(p,busy)?.e||packet.serial!==nonce)return false;
        return launch();
      }
      if(packet.key==="E"&&phase==="result")return launch();
      if(packet.key!=="F"||!pose||phase!=="result"&&(phase!=="driving"||pose.speed>=.47))return false;
      const leave=exitAt(pose,ground,clear,land,recovery);
      if(!leave)return false;
      park();return leave;
    }
    function advance(dt,input={}){
      acc+=clamp(Number.isFinite(dt)?dt:0,0,.14);
      while(acc>=DT){acc-=DT;tick(input);}
    }
    park();
    return Object.freeze({advance,view,act,reset:park,pose:()=>pose,active:()=>phase!=="parked",
      ledger:()=>clean(data,course),takeLedger:()=>{const row=pending;pending=null;return row;}});
  }
  return Object.freeze({ID,HEADING,DT,CASTER,LIMITS,compile,nearest,atLength,support,basketPoint,dismount,exitAt,clean,create});
});
