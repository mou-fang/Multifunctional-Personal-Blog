/* The marked rails, goods, work groups and dock tug are local to East Port.
 * Their motion is on measured ways, with the player always given room. */
(function(root,factory){
  const n=typeof module==="object"&&module.exports;
  const api=factory(n?require("./city-shuttle-port-repair-lot"):root.CityShuttlePortRepairLot,
    n?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(n)module.exports=api;
  else root.CityShuttlePortRepairLive=api;
})(typeof globalThis==="object"?globalThis:this,function(L,A){
  "use strict";
  const {Y,CONSOLE,SWITCHES,SHOPS,RECEIVERS,STALLS,BOUNDS}=L;
  const MINT=[.39,.76,.54],OCHRE=[.90,.67,.29],STEEL=[.40,.48,.49],INK=[.21,.26,.29],
    CHALK=[.88,.82,.64],RED=[.94,.38,.24],GLASS=[.48,.70,.71],WARM=[1,.74,.41],BLUE=[.29,.58,.67],EMERALD=[.28,.47,.41];
  const iron={material:21,solid:false},lit={material:6,solid:false,emission:.63},bright={...lit,emission:1.7,parameter:9},
    clear={material:16,solid:false,emission:.14},wood={material:26,solid:false,wx:.26,wy:.43};
  const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
  const actorPose=p=>({...p,yaw:Math.PI-p.yaw});
  const clamp=(n,min=0,max=1)=>Math.max(min,Math.min(max,n));
  const named=(id,q,mode,profile,pause,delay,pts)=>Object.freeze({id,q,mode,profile,pause,delay,
    path:Object.freeze(pts.map(Object.freeze))});
  // Named visits terminate in a standing or seated work state, and leave as
  // the same actors. Each route remains in its work pocket, not a freight band.
  const VISITS=Object.freeze([
    named("morning-tea","tea","buy",11,12,0,[[2760.7,-1238.98],[2763.14,-1238.92],[2766.35,-1238.92],[2767.75,-1239.02]]),
    named("tea-talk","tea","talk",18,15,3,[[2779.55,-1238.36],[2776.85,-1237.73],[2773.33,-1237.65],[2771.83,-1238.80]]),
    named("warehouse-break","tea","sit",21,21,9,[[2760.2,-1244.37],[2760.3,-1242.30],[2760.7,-1241.48]]),
    named("parts-ticket","ropes","buy",14,16,2,[[2761.55,-1261.68],[2772.38,-1262.1],[2784.10,-1262.34],[2784.1,-1263.20]]),
    named("parts-porter","ropes","work",5,14,6,[[2767.60,-1263.86],[2774.55,-1263.86],[2778.62,-1263.91]]),
    named("hot-soup","rice","eat",23,19,0,[[2767.30,-1288.02],[2768.57,-1286.29],[2773.3,-1285.80]]),
    named("soup-colleague","rice","talk",17,18,12,[[2787.18,-1285.1],[2783.08,-1284.63],[2776.51,-1285.27]]),
    named("mended-glass","glass","work",9,16,1,[[2730.06,-1282.49],[2726.1,-1281.64],[2722.65,-1279.55]]),
    named("mended-sails","canvas","work",4,18,5,[[2730.41,-1300.43],[2726.32,-1299.78],[2723.07,-1299.19]]),
    named("ceramic-collector","enamel","buy",16,12,5,[[2747.0,-1307.6],[2747.0,-1314.86],[2742.0,-1314.86],[2738.15,-1314.86]]),
    named("dry-clerk","shed","work",20,16,3,[[2781.3,-1300.73],[2786.05,-1300.92],[2785.8,-1303.02]]),
    named("tally-clerk","tally","phone",13,20,4,[[2714.95,-1262.83],[2718.11,-1261.60],[2722.22,-1261.35]])
  ]);
  const HOSTS=Object.freeze([
    Object.freeze({id:"tea-host",venue:"tea",x:2766.28,z:-1243.53,y:Y,yaw:Math.PI,profile:6,mode:"buy"}),
    Object.freeze({id:"soup-host",venue:"rice",x:2774.30,z:-1289.85,y:Y,yaw:Math.PI,profile:12,mode:"work"}),
    Object.freeze({id:"parts-host",venue:"ropes",x:2779.56,z:-1267.11,y:Y,yaw:Math.PI,profile:3,mode:"work"})
  ]);
  const FREIGHT=Object.freeze([[2801.56,-1316.50],[2801.56,-1263.12],[2800.31,-1260.12],
    [2797.65,-1257.8],[2794.2,-1256.75],[2712,-1256.75],[2707.72,-1257.82],[2704.41,-1260.4],
    [2703.02,-1263.9],[2703.02,-1316.5]].map(Object.freeze));
  const stepPath=pts=>{
    let length=0;
    const rows=pts.slice(1).map((q,i)=>{
      const p=pts[i],dx=q[0]-p[0],dz=q[1]-p[1],n=Math.hypot(dx,dz),l=length;length+=n;
      return {x:p[0],z:p[1],n,dz,dx,l,h:length,yaw:Math.atan2(dx,-dz)};
    });
    return {length,rows,at(m,back){
      const d=clamp(m,0,length),j=Math.max(0,rows.findIndex(r=>d<=r.h)),r=rows[j],t=(d-r.l)/r.n;
      const a=rows[j-1]?.yaw??r.yaw,b=rows[j+1]?.yaw??r.yaw;
      const yaw=r.yaw+wrap(a-r.yaw)*clamp(1-(d-r.l)/1.6)*.5+wrap(b-r.yaw)*clamp(1-(r.h-d)/1.6)*.5;
      return {x:r.x+r.dx*t,z:r.z+r.dz*t,y:Y,yaw:yaw+(back?Math.PI:0)};
    }};
  };
  const freight=stepPath(FREIGHT);
  // Tire/body extents and rear handle match the rendered tug; yaw is the
  // direction of travel here, not the box renderer's signed local angle.
  function freightRoom(q,p,pad=.28){
    const x=p.x-q.x,z=p.z-q.z,c=Math.cos(q.yaw),s=Math.sin(q.yaw);
    return Math.abs(x*c+z*s)>.99+pad||Math.abs(x*s-z*c)>1.55+pad;
  }
  const isOn=(q,sh)=>q==="tea"||q==="rice"||q==="shed"||q==="tally"||
    q==="ropes"&&!sh.night||q==="glass"&&!sh.night||q==="enamel"&&sh.night||q==="canvas";
  const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
  const viewable=(p,eye,r=77)=>Math.hypot(p.x-eye[0],p.z-eye[2])<r&&Math.abs(eye[1]-p.y)<29;
  function create(){
    const visits=VISITS.map((q,i)=>({q,path:stepPath(q.path),pos:0,mode:0,wait:q.delay,travel:0,profile:A.PROFILES[q.profile],
      pace:.98+(i%3)*.09,pose:null,shown:false}));
    const hosts=HOSTS.map(q=>({q,profile:A.PROFILES[q.profile]}));
    let cart=0,forward=true,pause=3.2,tugSpeed=0,turn=1,worldTick=0,observer=null;
    function update(dt,time,sh,p,hooks){
      dt=clamp(dt,0,.12);worldTick=time;
      const busy=Boolean(p&&p.x>BOUNDS[0]-14&&p.x<BOUNDS[2]+14&&p.z>BOUNDS[1]-8&&p.z<BOUNDS[3]+9);
      const near=busy?p:null;
      function clear(p,r=.24){
        if(!hooks)return true;
        const floor=hooks.ground(p.x,p.z,p.y+.24);
        return Number.isFinite(floor)&&Math.abs(p.y-floor)<.155&&[.48,1.02,1.50].every(h=>hooks.clear(p.x,p.y+h,p.z,r));
      }
      for(const a of visits){
        const open=isOn(a.q.q,sh),pace=a.pace*(sh.wet?.90:1);
        if(!open&&a.mode===0){a.shown=false;continue;}
        if(!open&&a.mode===2){a.mode=3;a.wait=0;}
        if(a.mode===0){a.wait-=dt;a.shown=false;if(open&&a.wait<=0){a.mode=1;a.shown=true;}}
        else if(a.mode===1||a.mode===3){
          const back=a.mode===3,next=clamp(a.pos+dt*pace*(back?-1:1),0,a.path.length),q=a.path.at(next,back);
          const prior=a.pose||q;
          const movingToward=near&&dist(q,near)<.97&&dist(q,near)<dist(prior,near)-.001;
          const other=visits.some(v=>v!==a&&v.shown&&v.pose&&dist(q,v.pose)<.63&&dist(q,v.pose)<dist(prior,v.pose)-.002);
          if(!movingToward&&!other&&clear(q)){
            a.travel+=Math.abs(a.pos-next);a.pos=next;a.pose=q;
            if(a.pos>=a.path.length){a.mode=2;a.wait=a.q.pause*(sh.night?1.18:1);}
            else if(back&&a.pos<=0){a.mode=0;a.wait=5+a.q.delay*.38;a.shown=false;}
          }
        }else if(a.mode===2){
          a.wait-=dt;a.pose=a.path.at(a.path.length,false);
          if(a.wait<=0){a.mode=3;a.wait=0;}
        }
      }
      const crossing=near&&Math.abs(near.y-Y)<2?near:null;
      const measured=crossing&&observer&&dt>.0001&&dist(crossing,observer)<1.7;
      const vx=measured?(crossing.x-observer.x)/dt:0,vz=measured?(crossing.z-observer.z)/dt:0;
      observer=crossing?{x:crossing.x,z:crossing.z}:null;
      if(pause>0){pause=Math.max(0,pause-dt);turn=Math.min(1,turn+dt*.45);}
      else{
        const sign=forward?1:-1,prior=freight.at(cart,!forward),ahead=freight.at(cart+sign*2.4,!forward);
        const stopped=crossing&&!freightRoom(prior,crossing);
        let predicted=false;
        if(measured&&Math.hypot(vx,vz)>.35&&Math.hypot(vx,vz)<10.5&&dist(prior,crossing)<12){
          const aheadSpeed=Math.max(1.35,tugSpeed);
          for(const dtAhead of [.16,.31,.48,.67]){
            const look=freight.at(cart+sign*aheadSpeed*dtAhead,!forward);
            const runner={x:crossing.x+vx*dtAhead,z:crossing.z+vz*dtAhead};
            if(!freightRoom(look,runner,.57)){predicted=true;break;}
          }
        }
        const hold=crossing&&(stopped||predicted||dist(ahead,crossing)<3.95||dist(prior,crossing)<2.15);
        const top=sh.wet?2.8:sh.night?3.65:3.16;
        tugSpeed=stopped?0:clamp(tugSpeed+(hold?(predicted?-9.3:-5.7):2.2)*dt,0,top);
        let end=clamp(cart+sign*tugSpeed*dt,0,freight.length);
        if(crossing&&!freightRoom(freight.at(end,!forward),crossing)){
          // The player has already moved this tick. A new cart pose can
          // never enter their current footprint, even between two sensors.
          tugSpeed=0;end=cart;
        }
        if(!hold&&(end===freight.length&&forward||end===0&&!forward)){
          pause=sh.night?6.3:5.4;forward=!forward;tugSpeed=0;turn=0;
        }
        cart=end;
      }
    }
    function people(sh){
      return visits.filter(a=>a.shown&&a.pose).map(a=>({id:a.q.id,...a.pose,stance:a.mode===2?a.q.mode:"walk",
        intent:a.mode===2?a.q.q:"",travel:a.travel,style:a.profile})).concat(hosts
        .filter(a=>isOn(a.q.venue,sh)).map(a=>({...a.q,stance:a.q.mode,intent:a.q.venue,travel:0,style:a.profile})));
    }
    function fleet(){const p=freight.at(cart,!forward);return {...p,yaw:p.yaw+Math.PI*(1-turn*turn*(3-2*turn)),metres:cart,speed:tugSpeed,forward};}
    return Object.freeze({update,people,fleet,time:()=>worldTick});
  }
  function box(b,key,q){
    const c=Math.cos(q.yaw),s=Math.sin(q.yaw);
    return {
      p(label,u,h,v,w,a,d,tint,opts=iron){b.part(key+"-"+label,q.x+c*u+s*v,Y+h,q.z-s*u+c*v,w,a,d,tint,{...opts,yaw:q.yaw+(opts.yaw||0)});},
      c(label,u,h,v,w,a,tint,opts=iron){b.cylinder(key+"-"+label,q.x+c*u+s*v,Y+h,q.z-s*u+c*v,w,a,w,tint,{...opts,yaw:q.yaw+(opts.yaw||0)});}
    };
  }
  function trolley(b,game){
    const q=game.position;
    b.site("piece-runner","七号手推检修车",0,0,"三条可见运料轨上的真实取送箱。",()=>{
      const p=box(b,"body",{...q,yaw:-q.yaw});
      p.p("deck",0,.31,0,1.12,.157,1.23,EMERALD);
      p.p("frame",0,.243,0,1.32,.087,1.32,INK);
      for(const s of [-1,1]){
        for(const j of [-1,1]){
          p.c("wheel-"+s+"-"+j,s*.31,.1825,j*.45,.156,.092,INK,{...iron,roll:Math.PI/2});
          p.c("hub-"+s+"-"+j,s*.372,.1825,j*.45,.087,.035,STEEL,{...iron,roll:Math.PI/2});
        }
        p.p("handle-"+s,s*.43,.66,.58,.062,.615,.057,STEEL);
        p.p("deck-lip-"+s,s*.542,.423,0,.052,.15,1.33,OCHRE);
      }
      p.p("pushbar",0,.955,.59,.93,.064,.075,STEEL);
      p.p("bumper",0,.284,-.696,.82,.126,.061,STEEL);
      p.p("run-light",0,.677,-.652,.18,.11,.07,game.speed>.08?OCHRE:MINT,lit);
      if(game.loaded&&game.job){
        const i=game.job.to,t=SHOPS[i].color;
        p.p("shipping-crate",0,.551,-.05,.85,.32,.77,STEEL);
        p.p("seal",0,.722,-.05,.72,.029,.628,t,lit);
        if(i===0)p.c("round-pane",0,.785,-.05,.215,.105,t,clear);
        if(i===1){
          for(let j=0;j<3;j++)p.p("folded-fabric-"+j,j*.13-.12,.767+j*.014,-.06,.39,.064,.40,t,{...wood,yaw:j*.232});
        }
        if(i===2){
          p.p("four-sided-cup",0,.846,-.056,.24,.188,.27,t,wood);
          p.p("ceramic-handle",.16,.868,-.029,.14,.127,.072,CHALK);
        }
      }
    });
  }
  function depotPanel(b,w){
    const sites=[CONSOLE,...SWITCHES];
    b.site("throws","岔杆和三灯回签",0,0,"真实岔位和工单回签灯，装运时锁住拨杆。",()=>{
      for(const [i,q] of sites.entries()){
        const raw=w.flags[i-1],x=q.x+1.035,z=q.z;
        b.cylinder("lever-pivot-"+i,x,Y+1.149,z,.152,.128,.152,STEEL,iron);
        b.beam("handle-"+i,[x,Y+1.16,z],[x-(i===0?0:raw?.21:-.21),Y+1.584,z+.046],.085,IRON(),iron);
        b.ball("knob-"+i,x-(i===0?0:raw?.21:-.21),Y+1.587,z+.046,.096,.086,.09,i===0?RED:raw?OCHRE:MINT,iron);
        if(i){
          b.part("way-lamp-"+i,x+.1,Y+1.244,z-.217,.218,.103,.13,raw?OCHRE:MINT,lit);
          const branch=i===1?SHOPS[0].color:SHOPS[1].color;
          b.part("branch-emblem-"+i,x-.18,Y+1.218,z+.232,.148,.048,.13,branch,lit);
        }
      }
      for(const [i,s] of SHOPS.entries()){
        const x=CONSOLE.x+.78+i*.23,z=CONSOLE.z+.286;
        b.part("console-led-"+i,x,Y+1.154,z,.12,.11,.115,w.stamp&(1<<i)?s.color:INK,lit);
        if(w.stamp&(1<<i)){
          const shelf=RECEIVERS[i];
          b.part("received-"+i,shelf.x+1.20,shelf.surface+.10,shelf.z+.47,.37,.20,.29,s.color,wood);
        }
      }
    });
  }
  function IRON(){return [.56,.63,.64];}
  function tug(b,q,w){
    b.site("freight-tug","原货道 · 岸机接驳车",0,0,"跨完整物流横口并为原地步行让路的小型接驳车。",()=>{
      const p=box(b,"tug",{...q,yaw:-q.yaw}),light=q.speed>.1?OCHRE:MINT;
      p.p("underframe",0,.58,0,1.91,.31,2.72,INK);
      p.p("shell",0,.89,-.49,1.68,.516,1.49,BLUE);
      p.p("driver-panel",0,1.67,-.58,1.51,.86,.15,GLASS,clear);
      p.p("roof",0,2.14,-.52,1.80,.15,1.18,INK);
      for(const a of [-1,1]){
        p.p("leg-"+a,a*.79,1.63,-.48,.09,.98,.094,STEEL);
        p.p("road-lens-"+a,a*.58,.94,-1.26,.19,.13,.116,WARM,lit);
        for(const c of [-1,1])p.c("tire-"+a+"-"+c,a*.83,.35,c*.93,.35,.31,INK,{...iron,roll:Math.PI/2});
      }
      p.p("tug-lantern",.28,2.24,-.44,.23,.19,.22,light,bright);
      p.p("cargo-platform",0,.72,.74,1.84,.121,1.59,STEEL);
      p.p("closed-pallet",0,1.08,.74,1.52,.59,1.23,OCHRE,wood);
      p.p("tie-down-1",-.37,1.377,.74,.084,.046,1.23,INK);
      p.p("tie-down-2",.37,1.377,.74,.084,.046,1.23,INK);
      p.p("rear-light",0,.75,1.48,.35,.112,.13,w.shift.night?RED:OCHRE,lit);
    });
  }
  const sounds=Object.freeze({send:["browse-bell",.44,1.17],wrong:["door",.40,.72],
    stamp:["trail-stamp",.48,1.03],lever:["door",.42,1.38],paper:["browse-bell",.28,.90],
    done:["browse-bell",.52,1.51],land:["trail-stamp",.29,.85]});
  function draw(b,audio,game,people,eye,reduced){
    if(!eye||Math.abs(Y-eye[1])>46)return {people:0,visible:0};
    const middle={x:2751,z:-1273,y:Y},gameState=game.world(),scene=people.people(gameState.shift);
    if(!viewable(middle,eye,131))return {people:scene.length,visible:0};
    const q=gameState.position;
    if(viewable(q,eye,100)){
      trolley(b,gameState);
      if(gameState.speed>.08)audio.push({id:"port-repair-runner",kind:"rail",x:q.x,y:q.y+.24,z:q.z,
        gain:.07+gameState.speed*.019,pitch:.76,radius:27});
    }
    if(viewable(CONSOLE,eye,88))depotPanel(b,gameState);
    const tr=people.fleet();if(viewable(tr,eye,120)){
      tug(b,tr,gameState);
      if(tr.speed>.06)audio.push({id:"port-repair-freight",kind:"machinery",x:tr.x,y:tr.y+.66,z:tr.z,
        gain:.23,radius:53,pitch:.73});
    }
    const wet=gameState.shift.wet,night=gameState.shift.night,t=people.time();
    for(const [i,s] of STALLS.entries())if(viewable(s,eye,78)){
      const f=s.z+s.d*.5,w=s.w*.61;
      b.site("eaves-"+s.id,s.name,0,0,"换班灯、檐下雨水与热食蒸汽。",()=>{
        if(night)b.part("lamp",s.x,Y+2.51,f+.66,w,.084,.100,i===1?MINT:WARM,bright);
        if(!reduced&&(wet||i===0||i===2))for(let j=0;j<(wet?7:4);j++){
          const k=(t*(wet?1.49:.63)+j*.137+i*.258)%1;
          if(wet)b.part("drip-"+j,s.x+((j-3)/6)*w,Y+2.58-k*2.53,f+1.57,.021,.12,.024,GLASS,clear);
          else b.ball("steam-"+j,s.x-s.w*.253+(j-1.5)*.48+Math.sin(t+j)*.055,Y+1.19+k*.96,f-.60,
            .044+k*.050,.077,.065+k*.045,CHALK,clear);
        }
      });
      if(wet&&viewable(s,eye,18))audio.push({id:"port-repair-eaves-"+i,kind:"puddle-step",x:s.x,y:Y+.31,z:f+1.36,
        gain:gameState.shift.rain*.20,pitch:1.31,radius:20,oneShot:true,event:Math.floor(t*1.22+i*.3)});
    }
    let drawn=0;
    for(const p of scene){
      const r=Math.hypot(p.x-eye[0],p.z-eye[2]);
      if(r>76)continue;
      const walking=p.stance==="walk";
      const stance=p.stance==="work"?"vendor":p.stance==="eat"?"buy":p.stance;
      A.drawPerson(b,"port-repair-"+p.id,actorPose(p),p.style,stance,reduced?0:t,walking?1.84:0,r,p.travel);
      drawn++;
    }
    const ping=game.takeSound();
    if(ping&&sounds[ping.type]){
      const [kind,gain,pitch]=sounds[ping.type];
      audio.unshift({id:"port-repair-"+ping.type,kind,gain,pitch,radius:25,
        x:ping.q.x,y:Y+.98,z:ping.q.z,oneShot:true,event:ping.id});
    }
    return {people:scene.length,visible:drawn};
  }
  return Object.freeze({create,draw,actorPose,freightRoom,VISITS,HOSTS,FREIGHT});
});
