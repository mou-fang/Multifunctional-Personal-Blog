/* Local working cast and actually moving tabletop pieces. The rendered
 * pieces consume authoritative positions, not an animated score overlay. */
(function(root,factory){
  const n=typeof module==="object"&&module.exports;
  const api=factory(n?require("./city-shuttle-drift-table-lot"):root.CityShuttleDriftTableLot,
    n?require("./city-shuttle-drift-table"):root.CityShuttleDriftTable,
    n?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(n)module.exports=api;else root.CityShuttleDriftTableLive=api;
})(typeof globalThis==="object"?globalThis:this,function(L,M,A){
  "use strict";
  const LIVE="port-shift-table-live",{TABLE,DESK,Y,TEA,BOUNDS}=L;
  const black=[.15,.22,.24],bone=[.85,.81,.674],metal=[.43,.52,.53],warm=[1,.73,.40],
    yel=[.96,.76,.37],blue=[.38,.76,.78],bright=[.93,.98,.83],ink=[.29,.56,.54],maple=[.65,.48,.292];
  const led={material:6,solid:false,emission:.61},beam={...led,emission:1.62,parameter:9},
    steel={material:21,solid:false},glass={material:16,solid:false,emission:.15},wood={material:26,solid:false};
  const clamp=(n,m=1)=>Math.max(0,Math.min(m,n)),hyp=(x,z)=>Math.hypot(x,z);
  const dist=(a,b)=>hyp(a.x-b.x,a.z-b.z),angle=x=>Math.atan2(Math.sin(x),Math.cos(x));
  const P=(x,z)=>Object.freeze({x,y:Y,z});
  const cast=(id,profile,role,delay,hold,shift,points)=>Object.freeze({id,profile,role,delay,hold,shift,
    walk:Object.freeze(points.map(([x,z])=>P(x,z)))});
  const CAST=Object.freeze([
    cast("marksqueuer",23,"phone",0,14,"all",[[2801.07,-1409.66],[2801.18,-1413.01],[2801.08,-1415.58]]),
    cast("tag-watcher",16,"talk",4,13,"all",[[2801.33,-1418.82],[2801.17,-1420.09],[2800.69,-1420.39]]),
    cast("tea-watcher",13,"buy",7,19,"all",[[2800.91,-1428.41],[2801.08,-1427.61],[2800.96,-1426.62]]),
    cast("late-watch",17,"phone",4,16,"night",[[2801.14,-1435.99],[2801.10,-1434.48],[2800.82,-1432.24]]),
    cast("closing-watch",8,"talk",10,18,"night",[[2800.91,-1424.46],[2801.04,-1423.5],[2800.93,-1421.88]])
  ]);
  const HOSTS=Object.freeze([
    Object.freeze({id:"yard-rival",profile:5,role:"vendor",...P(2806.87,-1417.49),yaw:-Math.PI*.51}),
    Object.freeze({id:"yard-canteen",profile:12,role:"vendor",...P(2800.42,-1423.47),yaw:.7})
  ]);
  function trajectory(pts){
    let len=0;
    const rs=pts.slice(1).map((q,i)=>{
      const a=pts[i],dx=q.x-a.x,dz=q.z-a.z,lo=len,d=hyp(dx,dz);len+=d;
      return {a,dx,dz,lo,hi:len,d,yaw:Math.atan2(dx,dz)};
    });
    return {len,at(x,back){
      x=clamp(x,len);const j=Math.max(0,rs.findIndex(z=>x<=z.hi)),b=rs[j],f=(x-b.lo)/b.d;
      const origin=rs[j-1]?.yaw??b.yaw,dest=rs[j+1]?.yaw??b.yaw;
      const yaw=b.yaw+.5*angle(origin-b.yaw)*clamp(1-(x-b.lo)/.69)+.5*angle(dest-b.yaw)*clamp(1-(b.hi-x)/.69);
      return {x:b.a.x+b.dx*f,y:Y,z:b.a.z+b.dz*f,yaw:yaw+(back?Math.PI:0)};
    }};
  }
  function create(){
    const people=CAST.map((q,i)=>({q,path:trajectory(q.walk),pace:.90+(i%3)*.072,mode:"wait",hold:q.delay,
      distance:0,travel:0,pose:null,show:false}));
    let t=0;
    function update(dt,now,weather,p,hooks){
      dt=clamp(dt,.12);t=now;
      for(const a of people){
        const open=a.q.shift==="all"||weather.night;
        if(a.mode==="wait"){
          a.hold-=dt;
          if(a.hold<=0&&open){a.mode="arrive";a.show=true;}
        }else if(a.mode==="stay"){
          a.hold-=dt;
          if(a.hold<=0||!open)a.mode="leave";
        }else{
          const back=a.mode==="leave",pace=a.pace*(weather.wet?.92:1),next=clamp(a.distance+(back?-1:1)*pace*dt,a.path.len);
          const q=a.path.at(next,back),last=a.pose||q;
          if(p&&dist(q,p)<.995&&dist(last,p)>dist(q,p)+.002)continue;
          if(people.some(z=>z!==a&&z.show&&z.pose&&dist(z.pose,q)<.63&&dist(z.pose,last)>dist(z.pose,q)+.002))continue;
          if(hooks){
            const y=hooks.ground(q.x,q.z,Y+.57);
            if(!Number.isFinite(y)||Math.abs(y-Y)>.125||[.32,.63,1.1,1.54].some(h=>!hooks.clear(q.x,y+h,q.z,.26)))continue;
            q.y=y;
          }
          a.travel+=Math.abs(a.distance-next);a.distance=next;a.pose=q;
          if(!back&&next>=a.path.len){a.mode="stay";a.hold=a.q.hold*(weather.night?1.18:1);}
          if(back&&next<=0){a.mode="wait";a.hold=a.q.delay*.62+4;a.show=false;}
        }
      }
    }
    const poses=()=>people.filter(a=>a.show&&a.pose).map(a=>({id:a.q.id,...a.pose,profile:a.q.profile,
      mode:a.mode==="stay"?a.q.role:"walk",working:a.mode==="stay",travel:a.travel})).concat(
      HOSTS.map(q=>({...q,mode:q.role,working:true,travel:0})));
    return Object.freeze({update,poses,now:()=>t});
  }
  const audioDefs=Object.freeze({
    start:["browse-bell",.35,.96],aim:["door",.235,1.62],send:["trail-stamp",.32,1.49],
    reply:["trail-stamp",.28,1.28],knock:["door",.30,1.58],drop:["trail-stamp",.41,.82],
    result:["browse-bell",.49,1.33]
  });
  function tabletop(b,w,t,reduced){
    b.site("table-pieces","原木台面的实物滑签",0,0,"尺、停靠圈和桌端回收槽用成绩判定的真实坐标。",()=>{
      for(const p of w.board){
        const q=L.at(p.u,p.v),color=p.side==="you"?yel:blue;
        if(p.lost&&p.drop>.54)continue;
        const catchAge=Math.max(0,p.drop-.094);
        const sink=p.lost?Math.min(TABLE.top-TABLE.trayTop,catchAge*catchAge*2.14):0,y=q.y+.033-sink;
        b.cylinder("puck-"+p.id,q.x,y,q.z,M.R,.066,M.R,color,wood);
        b.cylinder("rim-"+p.id,q.x,y+.039,q.z,M.R*.825,.010,M.R*.825,black,steel);
        b.cylinder("seal-"+p.id,q.x,y+.048,q.z,M.R*.48,.017,M.R*.48,color,led);
        if(!p.lost)b.cylinder("stamp-pin-"+p.id,q.x,y+.056,q.z,M.R*.168,.011,M.R*.168,bone,steel);
      }
      if(w.phase==="lineup"){
        const a=M.DIRECTIONS[w.aim],p=L.at(-.092,TABLE.throat),v=TABLE.throat+1.16;
        const e=L.at(-.092+Math.tan(a)*1.16,v);
        for(let j=0;j<9;j++){
          const t=(j+1)/10,x=p.x+(e.x-p.x)*t,z=p.z+(e.z-p.z)*t;
          b.cylinder("aim-dot-"+j,x,p.y+.015,z,.026,.014,.026,yel,led);
        }
        for(let i=0;i<10;i++){
          const on=(i+1)/10<=w.power;
          b.part("power-"+i,TABLE.x+.713,TABLE.top+.087,TABLE.startZ-.13-i*.077,.033,.032,.063,on?yel:black,on?beam:steel);
        }
      }
      const x=TABLE.x,z=TABLE.startZ+.15;
      // The card's digits are duplicated on the attached lower apron; the
      // player can play and see the scores with temporary HUD hidden.
      for(const [i,n] of [w.score.you,w.score.rival].entries()){
        b.text("head-score-"+i,String(n),x+(i===0?-.187:.187),Y+.794,z,i===0?yel:blue,.143,led);
      }
      if(w.phase==="rival"&&w.age<.24&&!reduced){
        const q=L.at(.098,TABLE.throat+.15+w.age*3.3,qHeight());
        b.beam("other-pusher",[2806.59,TABLE.top+.066,TABLE.startZ-.16],[q.x,q.y,q.z],.040,maple,wood);
      }
      if(w.weather.night){
        for(const [i,oz] of [-1426.401,-1419.841].entries())
          b.part("canopy-shift-light-"+i,2805.856,Y+2.645,oz,.148,.030,2.93,warm,beam);
      }
      if(w.weather.wet&&!reduced){
        for(let j=0;j<7;j++){
          const f=(t*1.49+j*.183)%1;
          b.part("drip-"+j,2804.72,Y+2.89-2.63*f,-1417.34-j*1.69,.021,.142,.025,blue,glass);
        }
      }
    });
  }
  function qHeight(){return TABLE.top+.066;}
  function draw(b,audio,game,local,eye,reduced){
    if(!eye)return {people:0,visible:0};
    const r=hyp(eye[0]-2803,eye[2]+1422);
    if(r>108||Math.abs(eye[1]-Y)>35)return {people:0,visible:0};
    const w=game.snapshot(),list=local.poses();
    if(r<87)tabletop(b,w,local.now(),reduced);
    if(r<22&&w.weather.wet)audio.push({id:"shift-table-eaves",kind:"puddle-step",x:2804.74,y:Y+.25,z:-1421.72,
      gain:.16*w.weather.rain,radius:21,oneShot:true,event:Math.floor(local.now()*1.26),pitch:1.56});
    let visible=0;
    for(const p of list){
      const d=hyp(p.x-eye[0],p.z-eye[2]);if(d>67)continue;
      A.drawPerson(b,"drift-table-"+p.id,p,A.PROFILES[p.profile],p.mode,reduced?0:local.now(),
        p.mode==="walk"?1.61:0,d,p.travel);visible++;
    }
    const sound=game.takeSound();
    if(sound&&audioDefs[sound.kind]){
      const [kind,gain,pitch]=audioDefs[sound.kind],q=sound.spot;
      audio.unshift({id:"shift-table-"+sound.kind,kind,gain,pitch,x:q.x,y:q.y+.04,z:q.z,
        radius:23,oneShot:true,event:sound.n});
    }
    return {people:list.length,visible};
  }
  return Object.freeze({create,draw,LIVE,CAST,HOSTS});
});
