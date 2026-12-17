/* Actors occupy the same coordinates the portrait verifies. The wall's
 * tiny photos are actual local frame thumbnails with a physical clip. */
(function(root,factory){
  const n=typeof module==="object"&&module.exports;
  const api=factory(n?require("./city-shuttle-shift-photo"):root.CityShuttleShiftPhoto,
    n?require("./city-shuttle-shift-photo-lot"):root.CityShuttleShiftPhotoLot,
    n?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(n)module.exports=api;else root.CityShuttleShiftPhotoLive=api;
})(typeof globalThis==="object"?globalThis:this,function(P,L,A){
  "use strict";
  const {Y,PLATE,BOOTH,CREW,TW,TH}=P;
  const ABS=[2758,-1657],ID="port-shift-photo-live";
  const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),C=(x,a,b)=>Math.min(b,Math.max(a,x));
  const V=(x,z,y=Y)=>({x,y,z}), yaw=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
  const crewA=["rollcall-crew-a",12,"talk",1.30,"crew",[[2745.8,-1655.2],[2747.8,-1654.9],[2751.3,-1652.7],[CREW[0].x,CREW[0].z]]];
  const crewB=["rollcall-crew-b",22,"talk",1.36,"crew",[[2762.5,-1643.7],[2760.1,-1646.2],[2757.3,-1647.9],[CREW[1].x,CREW[1].z]]];
  const SET=[
    crewA,crewB,
    ["dry-rack-runner",6,"buy",1.04,"always",[[2786.9,-1652.82],[2787.96,-1648.31],[2788.42,-1643.61],[2786.3,-1640.15]]],
    ["print-waiter",15,"phone",.91,"always",[[2768.4,-1672.8],[2767.9,-1665.7],[2764.2,-1664.3],[2763.24,-1666.70]]],
    ["night-returner",19,"talk",1.06,"night",[[2783.2,-1657.7],[2778.9,-1655.0],[2771.18,-1651.75],[2771.15,-1643.72]]]
  ];
  const HOST={id:"darkroom-keeper",x:2777.37,y:Y+.136,z:-1642.44,yaw:-Math.PI*.5,profile:8,mode:"vendor",travel:0};
  const FILL=Object.freeze([
    Object.freeze({id:"west",x:2749.10,z:-1655.14,color:Object.freeze([1,.876,.656]),power:16.2,reach:17.8}),
    Object.freeze({id:"east",x:2758.80,z:-1655.35,color:Object.freeze([.826,.914,1]),power:13.9,reach:17.6})
  ]);
  const clean=[.811,.799,.675],metal=[.397,.431,.431],warm=[1,.639,.335],paper=[.935,.887,.749],leaf=[.273,.616,.621];
  const eyeLed={material:6,solid:false,emission:.54},phosphor={...eyeLed,emission:1.32,parameter:8},ink={material:21,solid:false},col={material:6,emission:.16,solid:false};
  function path(route){
    let length=0;
    const pts=route.map(([x,z])=>V(x,z));
    const parts=pts.slice(1).map((to,i)=>{
      const a=pts[i],n=length,d=D(a,to);
      length+=d;
      return {a,to,n,end:length,d};
    });
    return {length,at(s,back){
      const r=parts.find(q=>s<=q.end+1e-9)??parts.at(-1);
      const f=C((s-r.n)/r.d,0,1);
      return {x:r.a.x+(r.to.x-r.a.x)*f,y:Y,z:r.a.z+(r.to.z-r.a.z)*f,yaw:yaw(r.a,r.to)+(back?Math.PI:0)};
    }};
  }
  function create(){
    const actors=SET.map(([id,profile,verb,speed,beat,route],i)=>({id,profile,verb,speed,beat,route:path(route),
      wait:beat==="crew"?0:(i-1)*1.8,stage:"off",distance:0,pose:null,travel:0}));
    let time=0,rev=0,last="",mouth=null;
    function update(dt,now,game,player,hooks){
      dt=C(dt,0,.12);time=now;
      const urgent=game.mode==="crew"&&["framing","exposure","await"].includes(game.phase);
      const night=game.weather==="night"||game.weather==="rain-night",wet=game.weather.startsWith("rain");
      for(const a of actors){
        const stage=a.stage,on=a.beat!=="night"||night;
        if(stage==="off"){
          a.wait-=dt;
          if(on&&(a.wait<=0||urgent&&a.beat==="crew"))a.stage="arrive",a.pose=a.route.at(0,false);
          continue;
        }
        if(stage==="rest"){
          a.wait-=dt;
          if((a.beat!=="crew"||!urgent)&&(a.wait<=0||!on))a.stage="leave";
          continue;
        }
        const back=stage==="leave";
        const n=C(a.distance+(back?-1:1)*a.speed*(wet?.88:1)*dt,0,a.route.length);
        const q=a.route.at(n,back),prev=a.pose||q;
        if(player&&D(q,player)<.94&&D(q,player)<D(prev,player)-.0004)continue;
        if(actors.some(f=>f!==a&&f.stage!=="off"&&f.pose&&D(q,f.pose)<.66&&D(q,f.pose)<D(prev,f.pose)-.0004))continue;
        if(hooks){
          q.y=hooks.ground(q.x,q.z,Y+.65);
          if(!Number.isFinite(q.y)||Math.abs(q.y-Y)>.14||[.34,.68,1.12,1.51].some(h=>!hooks.clear(q.x,q.y+h,q.z,.256)))continue;
        }
        if(D(prev,q)>.001)q.yaw=yaw(prev,q);
        a.travel+=Math.abs(a.distance-n);a.pose=q;a.distance=n;
        if(!back&&n>=a.route.length){
          a.stage="rest";a.wait=a.beat==="crew"?8.6:16.7;
          q.yaw=yaw(q,a.beat==="crew"?PLATE:BOOTH);
        }else if(back&&n<=0){a.stage="off";a.wait=a.beat==="crew"?4.1:10.6;a.pose=null;}
      }
      if(game.phase!==last){
        if(game.phase==="await"||game.phase==="done")mouth={kind:game.phase,event:++rev};
        last=game.phase;
      }
    }
    const subjects=()=>actors.slice(0,2).map(a=>a.pose?{...a.pose,id:a.id,ready:a.stage==="rest"}:null);
    const poses=()=>actors.filter(a=>a.pose).map(a=>({...a.pose,id:a.id,mode:a.stage==="rest"?a.verb:"walk",working:a.stage==="rest",profile:a.profile,travel:a.travel})).concat(HOST);
    const pulse=()=>{const q=mouth;mouth=null;return q;};
    return Object.freeze({update,subjects,poses,pulse,now:()=>time});
  }
  function printed(b,w,eye){
    if(D({x:eye[0],z:eye[2]},BOOTH)>12)return;
    const {x,z}=L.PANEL;
    for(const [i,k] of ["crew","hoist"].entries()){
      const p=w.printed[k];
      if(!p||p.print!=="wall")continue;
      const z0=z+(i?1:-1)*.413,y0=Y+1.523;
      b.part("paper-"+k,x-.142,y0,z0,.066,.491,.628,paper,ink);
      b.part("silver-clip-"+k,x-.180,y0+.222,z0,.052,.053,.151,metal,ink);
      const tiny=P.thumbnail(p.thumb);
      if(tiny)for(let u=0;u<TW;u++)for(let v=0;v<TH;v++){
        const i=(u+v*TW)*6;
        const tint=[0,2,4].map(j=>parseInt(tiny.slice(i+j,i+j+2),16)/255);
        b.part("photo-"+k+"-"+u+"-"+v,x-.180,y0+.175-(v+.5)*.344/TH,z0+((u+.5)/TW-.5)*.557,
          .018,.346/TH,.558/TW,tint,col);
      }
    }
  }
  function portraitFill(b,w){
    const armed=w.mode==="crew"&&w.weather.includes("night")&&
      ["framing","exposure","await"].includes(w.phase);
    for(const q of FILL){
      const p="portrait-fill-"+q.id;
      // Both real lamp stands are off the reserved spine. They do not
      // flash: preparing, exposing and encoding use exactly the same value.
      for(const s of [-1,1]){
        b.part(p+"-pad"+s,q.x+s*.13,Y+.029,q.z,.089,.058,.37,metal,ink);
        b.beam(p+"-brace"+s,[q.x+s*.13,Y+.056,q.z],[q.x,Y+.81,q.z],.039,metal,ink);
      }
      b.cylinder(p+"-pole",q.x,Y+1.208,q.z,.034,2.35,.034,metal,ink);
      b.part(p+"-head",q.x,Y+2.355,q.z,.261,.183,.201,metal,ink);
      b.part(p+"-shade",q.x,Y+2.451,q.z+.05,.289,.105,.306,leaf,ink);
      b.part(p+"-lamp",q.x,Y+2.352,q.z+.112,.194,.134,.026,q.color,
        armed?{material:6,emission:q.power,parameter:q.reach,solid:false}:ink);
    }
  }
  function draw(b,audio,g,live,eye,reduced){
    if(!eye||Math.hypot(eye[0]-ABS[0],eye[2]-ABS[1])>96)return {people:0,visible:0};
    const w=g.snapshot(),night=w.weather.includes("night"),rain=w.weather.startsWith("rain");
    b.site(ID,"北岸交班相纸与晚灯",0,0,"只改这一条岸边的收工队列和相纸。",()=>{
      printed(b,w,eye);
      if(Math.hypot(eye[0]-PLATE.x,eye[2]-PLATE.z)<36)portraitFill(b,w);
      if(night)for(const [i,z] of [-1644.89,-1638.01].entries())
        b.part("porch-lit-"+i,2775.995,Y+2.648,z,.129,.024,.162,warm,phosphor);
      if(rain&&!reduced){
        const t=live.now();
        for(let i=0;i<7;i++){
          const f=(t*1.47+i*.23)%1;
          b.part("eave drip-"+i,2774.29,Y+2.55-f*2.42,-1645.42+i*1.24,.020,.135,.021,leaf,eyeLed);
        }
      }
    });
    const list=live.poses();let visible=0;
    for(const q of list){
      const d=Math.hypot(q.x-eye[0],q.z-eye[2]);
      if(d>59)continue;
      A.drawPerson(b,q.id,q,A.PROFILES[q.profile],q.mode,reduced?0:live.now(),q.mode==="walk"?1.40:0,d,q.travel);
      visible++;
    }
    const cue=live.pulse(),plate=cue?.kind==="await"?PLATE:BOOTH;
    if(cue)audio.unshift({id:"shift-photo-"+cue.kind,kind:cue.kind==="await"?"trail-stamp":"browse-bell",x:plate.x,y:Y+1,z:plate.z,
      gain:.48,pitch:cue.kind==="await"?1.62:.86,radius:24,oneShot:true,event:cue.event});
    return {people:list.length,visible};
  }
  return Object.freeze({create,draw,FILL,PREFIX:ID,ROUTES:Object.freeze(SET.map(q=>Object.freeze({id:q[0],path:Object.freeze(q[5].map(a=>Object.freeze(a.slice())))})))});
});
