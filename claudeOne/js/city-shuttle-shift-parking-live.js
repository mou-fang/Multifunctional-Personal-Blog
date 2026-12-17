/* Active holiday and shift queues use real raised platforms, returning
 * via the original footway. This does not patch or duplicate traffic. */
(function(root,factory){
  const n=typeof module==="object"&&module.exports;
  const api=factory(n?require("./city-shuttle-shift-parking"):root.CityShuttleShiftParking,
    n?require("./city-shuttle-shift-parking-lot"):root.CityShuttleShiftParkingLot,
    n?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(n)module.exports=api;else root.CityShuttleShiftParkingLive=api;
})(typeof globalThis==="object"?globalThis:this,function(P,L,A){
  "use strict";
  const PREFIX="port-park-wait-live",{Y,ISLAND,BOARD,CREW}=P;
  const at=(x,z)=>({x,y:Y,z});
  const SHELTER=Object.freeze([
    Object.freeze({id:"porter",who:CREW[0],side:"west",profile:10,verb:"talk",speed:1.14,x:2146.65,from:2139.62,walkZ:-873.96,crossZ:-880.37,hold:18.2,wait:0}),
    Object.freeze({id:"sorter",who:CREW[1],side:"east",profile:18,verb:"phone",speed:1.19,x:2161.34,from:2169.46,walkZ:-872.99,crossZ:-879.04,hold:19.7,wait:1.4}),
    Object.freeze({id:"quiet-watcher",who:{id:"quiet-watcher",spot:{x:2144.98,y:ISLAND,z:-897.67}},side:"west",profile:16,verb:"phone",speed:1.02,x:2145.58,from:2141.12,walkZ:-874.88,gate:"north-west",hold:13,wait:5}),
    Object.freeze({id:"late-queue",who:{id:"late-queue",spot:{x:2162.83,y:ISLAND,z:-891.14}},side:"east",profile:7,verb:"talk",speed:1.06,x:2162.38,from:2167.60,walkZ:-874.32,gate:"north",hold:16,wait:8})
  ]);
  const gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const angle=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
  const clamp=(d,a,b)=>Math.min(b,Math.max(a,d));
  const paths=q=>{
    if(q.gate==="north")return [at(q.from,-909.18),at(2163.05,-909.18),at(2163.05,L.END_N),
      at(2163.05,-895.20),at(2162.86,-893.90),q.who.spot];
    if(q.gate==="north-west")return [at(2141.28,-909.13),at(2145.10,-909.13),at(2145.10,L.END_N),at(2145.10,-899.01),q.who.spot];
    const standard=[at(q.from,q.walkZ),at(q.x,q.walkZ),at(q.x,-879.18),at(q.x,L.END_S)];
    if(q.id==="quiet-watcher")return standard.concat([at(2145.88,-888.86),at(2145.62,-889.72),at(2145.62,-896.83),q.who.spot]);
    return standard.concat(q.who.spot);
  };
  function line(points){
    const list=points.filter((q,i)=>!i||gap(points[i-1],q)>.007);
    let length=0;
    const legs=list.slice(1).map((q,i)=>{const a=list[i],from=length,len=gap(a,q);length+=len;return {a,q,from,len,to:length};});
    if(!legs.length)return {length:0,at:()=>({...list[0],yaw:0})};
    return {length,at(p){
      const q=legs.find(a=>p<=a.to+1e-8)||legs.at(-1),r=clamp((p-q.from)/q.len,0,1);
      return {x:q.a.x+(q.q.x-q.a.x)*r,y:Y,z:q.a.z+(q.q.z-q.a.z)*r,yaw:angle(q.a,q.q)};
    }};
  }
  function towardBay(q,start,bay){
    const lane=row=>row==="west"?(q.id==="sorter"?2146.43:2147.11):(q.id==="sorter"?2160.89:2161.57);
    const own=lane(q.side),far=lane(bay.row),target={x:far,y:ISLAND,z:bay.board.z+.94};
    // Two directional feet lanes on each island. The north-origin sorter
    // uses the north end, the south-origin porter uses the south end.
    // This keeps even simultaneous same-island escorts clear of each other.
    if(bay.row===q.side)return [start,at(own,start.z),target];
    const ramp=q.id==="sorter"?L.END_N:L.END_S,turn=q.id==="sorter"?-909.78:-879.78;
    return [start,at(own,start.z),at(own,ramp),at(own,turn),at(far,turn),at(far,ramp),target];
  }
  function native(q,hooks){
    if(!hooks)return q;
    const h=hooks.ground(q.x,q.z,Y+.73);
    if(!Number.isFinite(h)||h<Y-.033||h>ISLAND+.035||
       [.34,.68,1.08,1.51].some(v=>!hooks.clear(q.x,h+v,q.z,.256)))return null;
    return {...q,y:h};
  }
  function create(){
    const people=SHELTER.map(q=>({meta:q,path:line(paths(q)),state:"off",wait:q.wait,point:null,
      d:0,walked:0,held:0,assigned:"",departure:null,departures:0,claims:0}));
    let now=0,emitted=0;
    function plan(a,points,state){
      a.path=line(points);a.state=state;a.d=0;a.held=0;
    }
    function makeRoom(a,player,hooks){
      const q=a.meta,spot=q.who.spot;
      for(const [dx,dz] of [[1.02,.17],[-1.02,.17],[.68,-.96],[-.68,-.96],[.19,1.13],[.18,-1.12]]){
        const x=spot.x+dx,z=spot.z+dz,path=[a.point,{x,y:ISLAND,z}],distance=gap(path[1],player);
        if(distance<.94||distance>1.56)continue;
        let last=gap(a.point,player),clear=true;
        for(let i=1;i<=12;i++){
          const t=i/12,p=native({x:a.point.x+(x-a.point.x)*t,z:a.point.z+(z-a.point.z)*t},hooks),d=p&&gap(p,player);
          if(!p||Math.abs(p.y-ISLAND)>.028||d<last-.0003||people.some(other=>other!==a&&other.point&&gap(p,other.point)<.68)){
            clear=false;break;
          }
          last=d;
        }
        if(clear){plan(a,path,"arriving");return true;}
      }
      return false;
    }
    function update(dt,time,w,player,hooks){
      now=time;dt=clamp(dt,0,.12);
      const late=w.weather.startsWith("night");
      for(const a of people){
        const q=a.meta,must=w.crew===q.id,match=w.assignments.find(v=>v.crew===q.id),job=match?P.find(match.bay):null;
        if(!job&&a.state!=="claiming"&&a.state!=="claimed")a.assigned="";
        if(a.state==="off"){
          if(q.id==="late-queue"&&!late||job&&a.assigned===job.id)continue;
          a.wait-=dt;
          if(a.wait<=0||must){
            const points=paths(q),spot=native({...points[0],yaw:angle(points[0],points[1])},hooks);
            if(spot){a.point=spot;plan(a,points,"arriving");}
          }
          continue;
        }
        if(a.state==="waiting"){
          a.held+=dt;
          if(must&&player&&gap(a.point,player)<.83&&makeRoom(a,player,hooks))continue;
          if(job&&job.id!==a.assigned){
            a.assigned=job.id;a.departure=towardBay(q,a.point,job);
            plan(a,a.departure,"claiming");
          }else if(!must&&a.held>q.hold){
            const back=[...paths(q)].reverse();
            plan(a,[a.point,...back.slice(1)],"leaving");
          }
          continue;
        }
        if(a.state==="claimed"){
          a.held+=dt;
          if(a.held>9.2){
            const x=a.departure.at(-1).x;
            plan(a,[a.point,at(x,L.END_S),at(x,-879.70),at(x,q.walkZ),at(q.from,q.walkZ)],"leaving");
          }
          continue;
        }
        const k=a.state==="claiming"?1.02:1,d=clamp(a.d+q.speed*k*dt*(w.weather.includes("rain")?.88:1),0,a.path.length),
          p=native(a.path.at(d),hooks),prev=a.point;
        if(!p)continue;
        if(player&&gap(p,player)<.86&&gap(p,player)<gap(prev,player)-.0004){
          // If the meeting area is occupied, say hello from the clear spot
          // we actually reached, not from inside the player's character.
          if(must&&a.state==="arriving"&&gap(prev,q.who.spot)<1.53&&Math.abs(prev.y-ISLAND)<.04){
            a.state="waiting";a.held=0;a.point.yaw=angle(a.point,player);
          }
          continue;
        }
        if(people.some(other=>other!==a&&other.point&&gap(p,other.point)<.65&&gap(p,other.point)<gap(prev,other.point)-.0004))continue;
        if(gap(prev,p)>.001)p.yaw=angle(prev,p);
        a.walked+=gap(prev,p);a.d=d;a.point=p;
        if(d>=a.path.length-.0005){
          if(a.state==="leaving"){a.departures++;a.state="off";a.point=null;a.wait=q.id==="late-queue"?23:12.8;}
          else if(a.state==="claiming"){a.claims++;a.state="claimed";a.held=0;a.point.yaw=angle(a.point,job?.lens||BOARD);}
          else {a.state="waiting";a.held=0;a.point.yaw=angle(a.point,BOARD);}
        }
      }
    }
    const actors=()=>people.filter(a=>a.point).map(a=>({...a.point,id:a.meta.id,profile:a.meta.profile,
      mode:a.state==="waiting"||a.state==="claimed"?a.meta.verb:"walk",state:a.state,held:a.held,travel:a.walked}));
    const crew=()=>actors().filter(q=>CREW.some(c=>q.id===c.id)&&q.state==="waiting");
    function sound(game){
      const r=game.takeReceipt();
      if(!r||r.serial===emitted)return null;
      emitted=r.serial;return r;
    }
    const journeys=()=>people.map(a=>({id:a.meta.id,departures:a.departures,claims:a.claims,travel:a.walked}));
    return Object.freeze({update,actors,crew,sound,journeys,now:()=>now});
  }
  function draw(b,audio,g,live,eye,reduced){
    if(!eye||Math.hypot(eye[0]-2154,eye[2]+893)>93)return {people:0,visible:0};
    const s=g.snapshot(),list=live.actors(),cold=s.weather.startsWith("night");
    b.site(PREFIX,"港区场内 · 候车票据",0,0,"本地任务席位和两张实际已验的临停提示。",()=>{
      for(const fill of s.assignments){
        const q=P.find(fill.bay);
        if(!q)continue;
        b.part("signed-mark-"+q.id,q.post.x-q.side*.041,q.post.y+.124,q.post.z,.043,.044,.24,
          [.30,.69,.576],{material:6,emission:cold?1.6:.73,solid:false});
      }
      if(s.last){
        b.part("shift-return-slip",2162.99,ISLAND+1.330,-884.75,.112,.026,.184,[.96,.856,.64],
          {material:26,solid:false});
      }
    });
    let visible=0;
    for(const p of list){
      const d=Math.hypot(eye[0]-p.x,eye[2]-p.z);
      if(d>64)continue;
      A.drawPerson(b,"parking-"+p.id,p,A.PROFILES[p.profile],p.mode,reduced?0:live.now(),p.mode==="walk"?1.23:0,d,p.travel);
      visible++;
    }
    const r=live.sound(g);
    if(r){
      const q=P.find(r.mark)?.board??BOARD;
      audio.push({id:"shift-parking-local-signal",kind:r.phase==="done"?"browse-bell":"trail-stamp",
        x:q.x,y:q.y+.73,z:q.z,oneShot:true,event:r.serial,radius:18,gain:.34,pitch:r.phase==="done"?1.11:1.37});
    }
    return {people:list.length,visible,atTasks:list.filter(q=>q.held>=3&&(q.state==="waiting"||q.state==="claimed")).length};
  }
  return Object.freeze({PREFIX,create,draw,paths,SHELTER,towardBay});
});
