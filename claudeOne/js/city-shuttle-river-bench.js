/* The two existing west-quay wooden seats. Nothing here authors static
 * geometry, or adds a trip until the real south-crossing ferry is in sight. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.CityShuttleRiverBench=api;
})(typeof globalThis==="object"?globalThis:this,function(){
  "use strict";
  const ID="river-ferry-perch",Y=.43,SEAT_Y=.91,WALK=1100,
    FOOT=.47,READY=.527,STAND=.648,ANG=.75,EDGE=.26,END=1.006,MOVE=1.38;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>{const u=clamp(x);return u*u*(3-2*u);};
  const wrap=x=>Math.atan2(Math.sin(x),Math.cos(x));
  const BENCHES=Object.freeze([
    ["pier-east","metro/river-cove-ticket/arcade--1-4-slats",-1026,1089.6933095125773,-1],
    ["pier-west","metro/river-cove-ticket/arcade--1-7-slats",-1050,1092.1141174380746,1]
  ].map(([key,part,x,z,side])=>{
    const yaw=Math.PI-side*ANG,forward=[Math.sin(yaw),Math.cos(yaw)],
      seat=[x+side*END,Y,z-EDGE],
      at=t=>[seat[0]+forward[0]*t,Y,seat[2]+forward[1]*t],
      stand=at(STAND),entry=[x+side*1.69,Y,WALK],
      corner=[entry[0],Y,stand[2]-.21];
    return Object.freeze({key,part,x,z,side,yaw,forward,seat,stand,entry,corner,ankle:at(FOOT)});
  }));
  function fits(profile){
    const h=profile?.height;
    // Keep the entire original cohort in the world. This is a physical
    // eligibility check for this exact corner pose, not a population filter.
    return Number.isFinite(h)&&h>=1.74&&h<=1.82&&!profile.skirt&&!profile.longCoat;
  }
  function pose(bench,profile,progress,arrived,service,time){
    if(!fits(profile))return null;
    const s=profile.height/1.77,t=clamp(progress),swing=clamp((t-.27)/.73),
      forward=t<.27?STAND+(READY-STAND)*ease(t/.27):READY*(1-ease(swing)),
      lower=ease((swing-.19)/.81),fitted=(.755-(SEAT_Y-Y)/s)/.32,seatY=Y-.008*s,
      yaw=(arrived?.yaw??bench.yaw)+wrap(bench.yaw-(arrived?.yaw??bench.yaw))*ease(t/.09);
    const ox=(arrived?.x??bench.stand[0])-bench.stand[0],oz=(arrived?.z??bench.stand[2])-bench.stand[2],
      x=bench.seat[0]+bench.forward[0]*forward+ox*(1-ease(swing)),
      z=bench.seat[2]+bench.forward[1]*forward+oz*(1-ease(swing)),
      y=seatY+((arrived?.y??seatY)-seatY)*(1-ease(swing));
    // From the wide standing spot, set the nearer foot and then the other
    // before moving any weight over the board. Each step clears the paving;
    // the other foot remains planted. Afterwards both feet stay still.
    const planting=[clamp((t-.074)/.097),clamp((t-.171)/.099)];
    const state={x,y,z,yaw,seatBlend:fitted*lower,
      benchAnkle:FOOT-forward,benchLift:seatY-y,
      benchStep:planting.map(u=>({z:STAND+(FOOT-STAND)*ease(u)-forward,lift:.042*Math.sin(Math.PI*u)}))};
    if(t===1&&service?.boat){
      const b=service.boat,looking=Number.isFinite(time)?ease((Math.cos(time*1.1)+.30)*1.18):1,
        az=wrap(Math.atan2(b.x-x,b.z-z)-bench.yaw);
      state.lookYaw=Math.max(-.86,Math.min(.86,az))*looking;
      state.lookPitch=.18*(1-looking)-.06*looking;
    }
    return state;
  }
  function visibleService(service){
    const b=service?.boat;
    return b&&b.x>-1052&&b.x< -1024&&b.z>903&&b.z<1001;
  }
  const CLOSED=1340,OPEN=360,RAIN_LIMIT=.24;
  const length=(p,x,z)=>Math.hypot(p.x-x,p.z-z);
  function parked(player,q){
    if(!player||Math.abs(player.y-Y)>1.0)return false;
    const [a,b]=[q.stand,q.seat],dx=b[0]-a[0],dz=b[2]-a[2],
      u=clamp(((player.x-a[0])*dx+(player.z-a[2])*dz)/(dx*dx+dz*dz));
    return length(player,a[0]+dx*u,a[2]+dz*u)<.82;
  }
  function usable(q,ctx){
    return visibleService(ctx.ferryService)&&Number.isInteger(ctx.ferryService.index)&&
      ctx.minute>=OPEN&&ctx.minute<CLOSED&&(ctx.rain??0)<RAIN_LIMIT&&!parked(ctx.seatPlayer,q);
  }
  function reading(service){
    const b=service?.boat;
    return b?{x:b.x,z:b.z,index:service.index,direction:service.direction,atBank:service.atBank?.id||""}:null;
  }
  function samePass(before,after){
    if(!before||!after||Math.hypot(before.x-after.x,before.z-after.z)>2.45)return false;
    if(before.index===after.index)return true;
    // An approaching hull and its immediately following southern dock
    // entry are still the same boat. An unrelated time jump never is.
    return !before.atBank&&before.direction===1&&after.index===before.index+1&&after.atBank==="oldtown-quay";
  }
  function support(q,ctx){
    if(!ctx.seatGround||!ctx.seatClear)return false;
    const board=ctx.seatGround(q.seat[0],q.seat[2],SEAT_Y+.15);
    return Math.abs(board-SEAT_Y)<.019&&
      Math.abs(ctx.seatGround(q.ankle[0],q.ankle[2],Y+.21)-Y)<.025&&
      ctx.seatClear(q.seat[0],Y+1.32,q.seat[2],.24);
  }
  function retreat(p,trip){
    trip.phase="return";trip.points=trip.slot.outbound.concat([trip.entry]);
    trip.index=0;trip.blocked=0;p.blocked=false;p.activity=null;
  }
  function motion(q){
    return Object.freeze({
      stand:q.stand,initial:ctx=>reading(ctx.ferryService),
      interrupted(trip,ctx){
        const sample=reading(ctx.ferryService);
        if(!usable(q,ctx)||!samePass(trip.seatService,sample))return true;
        trip.seatService=sample;
        return false;
      },
      start(p,trip,ctx){
        if(!support(q,ctx)){retreat(p,trip);return;}
        trip.phase="sit-in";trip.seatProgress=0;trip.arrived={...p.pose};
        p.activity="wait";p.movingSpeed=0;p.blocked=false;
      },
      step(p,trip,dt,ctx,interrupted){
        if(trip.phase!=="sit-in"&&trip.phase!=="sit-out"&&trip.phase!=="dwell")return false;
        if((trip.phase==="dwell"||trip.phase==="sit-in")&&interrupted)trip.phase="sit-out";
        if(trip.phase==="dwell"&&trip.seconds>=trip.slot.seconds)trip.phase="sit-out";
        const sitting=trip.phase==="dwell",rising=trip.phase==="sit-out",prev=trip.seatProgress,
          progress=sitting?1:clamp(prev+(rising?-1:1)*dt/MOVE),
          next=pose(q,p.profile,progress,trip.arrived,ctx.ferryService,ctx.time);
        if(!next){retreat(p,trip);return false;}
        const player=ctx.seatPlayer, near=player&&Math.abs(player.y-Y)<1,
          old=near?length(player,p.pose.x,p.pose.z):Infinity,
          gap=near?length(player,next.x,next.z):Infinity;
        // Never force a rising character through the player beside a bench.
        // Wait for space; if they were interrupted mid-motion, use the exact
        // reversed arc and do not credit either waiting-out animation.
        if(!ctx.free(p,next)||(gap<.78&&gap<=old+.001)){
          p.blocked=true;p.movingSpeed=0;trip.blocked+=dt;
          if(trip.phase==="sit-in"&&trip.blocked>.5)trip.phase="sit-out";
          return true;
        }
        const d=Math.hypot(next.x-p.pose.x,next.z-p.pose.z);
        ctx.occupy(p,next);trip.seatProgress=progress;p.travel=(p.travel||0)+d;
        p.yaw=next.yaw;p.movingSpeed=d/dt;p.blocked=false;trip.blocked=0;
        if(rising&&progress===0){
          delete next.benchAnkle;delete next.benchLift;delete next.benchStep;delete next.seatBlend;
          retreat(p,trip);
        }else if(!rising&&progress===1){
          trip.phase="dwell";p.activity=trip.slot.mode;p.movingSpeed=0;
          if(sitting)trip.seconds+=dt;
        }else p.activity="wait";
        return true;
      }
    });
  }
  function anchors(){
    return BENCHES.map(q=>({
      id:ID+"-"+q.key,facilityId:q.part,group:ID+"-"+q.key,groupCapacity:1,capacity:1,
      hours:[OPEN,CLOSED],gate:{route:"oldtown-river-shops",pose:q.entry,radius:2.30,
        accepts:(p,ctx)=>fits(p.profile)&&usable(q,ctx)},
      slots:[{id:ID+"/"+q.key,mode:"sit-phone",pose:q.seat,yaw:q.yaw,seconds:10.8,
        covered:false,accepts:p=>fits(p.profile),inbound:[q.corner],outbound:[q.corner],motion:motion(q)}]
    }));
  }
  return Object.freeze({ID,Y,SEAT_Y,WALK,MOVE,BENCHES,fits,pose,visibleService,anchors});
});
