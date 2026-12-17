/* A small, local shift cast and lit stencil hardware. No geometry or sound
 * lives on the high road/water. World position, not a UI state, gates draw. */
(function(root,factory){
  const n=typeof module==="object"&&module.exports;
  const api=factory(n?require("./city-shuttle-sail-light-lot"):root.CityShuttleSailLightLot,
    n?require("./city-shuttle-sail-light"):root.CityShuttleSailLight,
    n?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(n)module.exports=api;else root.CityShuttleSailLightLive=api;
})(typeof globalThis==="object"?globalThis:this,function(L,M,A){
  "use strict";
  const LIVE="port-repair-north-live",{Y,HANDOFF,DRY,LAMP}=L;
  const PAD=.034,PI=Math.PI,steel=[.47,.55,.54],soot=[.12,.19,.23],ink=[.31,.48,.47],
    shell=[.73,.519,.306],gold=[1,.73,.32],cool=[.43,.79,.87],linen=[.66,.73,.62],amber=[.91,.42,.24],snow=[.9,.879,.75];
  const soft={material:21,solid:false},fib={material:13,solid:false,wx:.15,wy:.12},
    paper={material:26,solid:false,wx:.17,wy:.2},glass={material:16,solid:false,emission:.20},
    lit={material:6,solid:false,emission:.68},beam={...lit,emission:1.48,parameter:9};
  const clamp=(x,a=1)=>Math.max(0,Math.min(a,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const vec=(x,z)=>Object.freeze({x,y:Y,z});
  const choose=(id,profile,job,timing,needs,route)=>Object.freeze({id,profile,job,timing,needs,
    route:Object.freeze(route.map(([x,z])=>vec(x,z)))});
  const CAST=Object.freeze([
    choose("picking-lamp",17,"phone",2,"always",[[2769.15,-1370.38],[2769.62,-1371.47],[2769.38,-1373.15]]),
    choose("soup-friend",13,"talk",4,"always",[[2773.12,-1370.12],[2772.65,-1370.89],[2772.53,-1372.14]]),
    choose("reading-light",10,"buy",8,"tea",[[2773.78,-1370.02],[2773.77,-1372.08],[2774.44,-1372.78]]),
    choose("west-patch",9,"vendor",1,"always",[[2743.34,-1416.43],[2743.32,-1413.18],[2742.44,-1408.46],[2742.60,-1403.50],[2744.87,-1398.56]]),
    choose("template-hander",12,"phone",6,"always",[[2747.8,-1387.62],[2747.30,-1389.31],[2744.66,-1388.95],[2744.42,-1391.10]]),
    choose("cold-check",20,"buy",3,"always",[[2757.41,-1419.23],[2757.53,-1411.00],[2757.53,-1407.44],[2760.09,-1407.44]]),
    choose("check-visitor",8,"talk",11,"night",[[2767.5,-1404.62],[2765.34,-1405.83],[2763.44,-1406.46]]),
    choose("dry-helmet",11,"phone",5,"walk",[[2759.55,-1370.66],[2760.55,-1371.41],[2761.59,-1372.63],[2760.96,-1375.82]]),
    choose("checking-stitch",6,"talk",12,"always",[[2738.58,-1371.9],[2740.25,-1372.31],[2742.11,-1373.21]]),
    choose("gate-cloth-shift",21,"buy",5,"always",[[2763.38,-1367.57],[2763.52,-1379.66],[2754.82,-1383.16],[2754.76,-1391.91],[2748.11,-1392.15],[2747.60,-1394.83]]),
    choose("gate-night-light",15,"talk",8,"night",[[2766.62,-1368.08],[2766.59,-1378.94],[2753.20,-1382.58],[2753.33,-1406.74],[2759.03,-1406.14]])
  ]);
  const helpers=Object.freeze([
    Object.freeze({id:"汤师傅",profile:19,job:"vendor",...vec(2772.67,-1376.22),yaw:.09}),
    Object.freeze({id:"验灯师傅",profile:21,job:"vendor",...vec(2764.48,-1410.82),yaw:.4})
  ]);
  function active(a,w){
    return a.needs==="always"||a.needs==="night"&&w.mode.night||a.needs==="walk"&&w.stage==="done"&&w.which==="walk"||
      a.needs==="tea"&&w.stage==="done"&&w.which==="tea";
  }
  function path(points){
    let length=0;
    const rails=points.slice(1).map((q,i)=>{
      const p=points[i],dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz),lo=length;
      length+=d;return {dx,dz,lo,hi:length,p,d,yaw:Math.atan2(dx,dz)};
    });
    return {length,pose(d,back){
      d=clamp(d,length);const j=Math.max(0,rails.findIndex(a=>d<=a.hi)),seg=rails[j],f=(d-seg.lo)/seg.d;
      const turn=a=>Math.atan2(Math.sin(a-seg.yaw),Math.cos(a-seg.yaw));
      const prev=rails[j-1]?.yaw??seg.yaw,next=rails[j+1]?.yaw??seg.yaw;
      const yaw=seg.yaw+.5*turn(prev)*clamp(1-(d-seg.lo)/.72)+.5*turn(next)*clamp(1-(seg.hi-d)/.72);
      return {x:seg.p.x+f*seg.dx,y:Y,z:seg.p.z+f*seg.dz,yaw:yaw+(back?PI:0)};
    }};
  }
  function create(){
    const people=CAST.map((q,i)=>({q,route:path(q.route),pace:.94+(i%3)*.089,mode:0,step:0,shown:false,
      time:q.timing,travel:0,pose:null}));
    function update(dt,w,p,hooks){
      dt=clamp(dt,.12);
      for(const a of people){
        const open=active(a.q,w);
        if(a.mode===0){a.time-=dt;if(open&&a.time<=0){a.mode=1;a.shown=true;}}
        else if(a.mode===2){
          a.time-=dt;if(a.time<=0||!open)a.mode=3;
        }else{
          const back=a.mode===3,q=a.route,goal=back?0:q.length,
            pace=a.pace*(w.mode.rain?.91:1),old=a.step,next=clamp(a.step+(back?-1:1)*pace*dt,q.length),pose=q.pose(next,back);
          const before=a.pose||pose;
          if(p&&dist(p,pose)<1.02&&dist(p,pose)<dist(p,before)-.001)continue;
          if(people.some(o=>o!==a&&o.shown&&o.pose&&dist(o.pose,pose)<.66&&dist(o.pose,pose)<dist(o.pose,before)-.002))continue;
          if(hooks){
            const y=hooks.ground(pose.x,pose.z,pose.y+.45);
            if(!Number.isFinite(y)||Math.abs(y-Y)>.12||[.33,.42,.68,.81,1.13,1.22,1.55,1.57].some(k=>!hooks.clear(pose.x,y+k,pose.z,.24)))continue;
            pose.y=y;
          }
          a.pose=pose;a.step=next;a.travel+=Math.abs(next-old);
          if(next===goal){
            if(back){a.mode=0;a.shown=false;a.time=5.6+a.q.timing*.4;}
            else{a.mode=2;a.time=(13+a.q.timing*.63)*(w.mode.night?1.15:1);}
          }
        }
      }
    }
    function poses(w){
      const visitors=people.filter(a=>a.shown&&a.pose)
        .map(a=>({id:a.q.id,...a.pose,profile:a.q.profile,mode:a.mode===2?a.q.job:"walk",travel:a.travel,realVisit:a.mode===2}));
      return visitors.concat(helpers.map(p=>({...p,mode:p.job,travel:0,realVisit:true})));
    }
    return Object.freeze({update,poses});
  }
  const far=(eye,q,m)=>Math.hypot(eye[0]-q.x,eye[2]-q.z)>m||Math.abs(eye[1]-Y)>32;
  function shape(b,id,type,x,y,z,r,t,opt){
    if(type===0)b.cylinder(id,x,y,z,r,PAD,r,t,{...opt,pitch:PI/2});
    else if(type===1)b.triangle(id,[[x-r,y-r*.8,z],[x+r,y-r*.8,z],[x,y+r,z]],t,opt);
    else b.part(id,x,y,z,2*r,r*1.79,PAD,t,opt);
  }
  function labelBoard(b,id,line,x,y,z,u){
    for(const [i,ch] of line.entries())shape(b,id+"-shape-"+i,ch,x+(i-1)*u*2.55,y,z,u,M.lamps[ch],lit);
  }
  function benchVisual(b,w){
    b.site("test-optics","三槽实体透灯",0,0,"窗孔与实照目标使用同一帆片和同一组移相。",()=>{
      b.part("target-strip",2762.64,Y+2.13,-1408.418,1.76,.188,.149,soot,soft);
      if(w.job)labelBoard(b,"target",w.job.code,2762.64,Y+2.133,-1408.323,.065);
      const active=w.stage==="test"?.24+Math.min(.7,w.verifyAge*.92):w.stage==="carry"||w.stage==="done"?1:.12;
      for(const [i,x] of [2761.92,2762.64,2763.36].entries()){
        const mark=w.pattern?.[i];if(mark==null)continue;
        const type=w.job?.code[i],color=M.lamps[mark],litPass=type===mark&&active>.32;
        shape(b,"backlit-hole-"+i,mark,x,Y+1.723,-1408.322,.177,color,{...glass,emission:.34+active});
        b.part("checking-edge-"+i,x,Y+1.387,-1408.270,.466,.083,.11,litPass?cool:w.result==="wrong"?amber:soot,
          litPass?beam:lit);
        if(active>.42&&litPass)b.part("wash-on-ledge-"+i,x,Y+.996,-1408.01,.295,.012,.31,color,beam);
      }
      const angle=w.turn*2*PI/3;
      b.cylinder("lens-wheel",2764.46,Y+1.165,-1408.63,.29,.103,.29,steel,soft);
      b.beam("lens-arm",[2764.46,Y+1.192,-1408.63],[2764.46+Math.cos(angle)*.31,Y+1.35,-1408.63+Math.sin(angle)*.31],
        .086,gold,soft);
      b.ball("lens-knob",2764.46+Math.cos(angle)*.31,Y+1.35,-1408.63+Math.sin(angle)*.31,.073,.073,.073,soot,soft);
    });
  }
  function rackVisual(b,w){
    b.site("workcloth","晒帆架挂布",0,0,"槽上的三种孔板以及夹具随选布更换。",()=>{
      const base=2743.87,ofs=DRY.z,pattern=M.FABRIC[w.selected].code;
      const color=[[.48,.67,.58],[.58,.68,.71],[.67,.52,.37]][w.selected];
      for(const [i,v] of pattern.entries()){
        const z=ofs+(i-1)*.61;
        b.part("cloth-cuff-"+i,base,Y+1.373,z,.089,.093,.514,color,fib);
        b.part("cloth-panel-"+i,base+.045,Y+1.677,z,.094,.53,.573,color,fib);
        const x=base+.100,r=.126,h=Y+1.676;
        if(v===0)b.cylinder("cloth-circle-"+i,x,h,z,r,.041,r,soot,{...soft,roll:PI*.5});
        if(v===1)b.triangle("cloth-chevron-"+i,[[x,h-r*.75,z-r],[x,h-r*.75,z+r],[x,h+r,z]],
          soot,soft);
        if(v===2)b.part("cloth-window-"+i,x,h,z,.025,.232,.253,soot,soft);
        if(w.fitted===w.selected)b.part("clip-latch-"+i,base+.10,Y+1.144,z,.095,.096,.105,cool,lit);
      }
    });
  }
  function kitchenVisual(b,w,reduced){
    b.site("hot-soup","热汤、灯纸和临时交班灯",0,0,"灯回来才挂架，雨天则沿檐边落水。",()=>{
      if(w.job)labelBoard(b,"instruction",w.job.code,2771.33,Y+.973,HANDOFF.z+.6,.085);
      if(w.stage==="done"&&w.which){
        const tea=w.which==="tea",x=tea?2773.92:2760.70,z=tea?-1372.2:-1374.2,c=tea?gold:cool;
        b.beam("hook-pipe",[x,Y+2.71,z],[x,Y+2.96,z],.046,steel,soft);
        b.part("lamp-crown",x,Y+2.724,z,.42,.098,.32,shell,soft);
        b.part("returned-lamp",x,Y+2.464,z,.36,.463,.293,c,beam);
        b.part("lamp-boot",x,Y+2.205,z,.41,.07,.32,soot,soft);
      }
      if(!reduced)for(let i=0;i<(w.mode.rain?9:5);i++){
        const t=(w.now*(w.mode.rain?1.52:.61)+i*.146)%1;
        if(w.mode.rain)b.part("awning-drop-"+i,2769.74+i*.55,Y+2.53-t*2.38,-1369.64,.023,.137,.024,cool,glass);
        else b.ball("pot-steam-"+i,2773.24+(i-2)*.47+Math.sin(w.now+i)*.080,Y+1.42+.85*t,-1375.3,
          .047+.065*t,.10,.038+.047*t,snow,glass);
      }
      if(w.mode.night)b.part("working-eave-light",2772.22,Y+2.493,-1371.32,4.89,.075,.142,gold,beam);
    });
  }
  const audioKind=Object.freeze({
    slip:["browse-bell",.40,1.06],cloth:["door",.24,1.43],clamp:["trail-stamp",.32,1.1],wheel:["door",.28,1.64],
    click:["door",.29,1.38],match:["browse-bell",.48,1.45],misfit:["door",.37,.69],hang:["browse-bell",.52,1.25]
  });
  function draw(b,audio,game,cast,eye,reduced){
    if(!eye||far(eye,HANDOFF,126))return {people:0,visible:0};
    const w=game.world(),people=cast.poses(w);
    if(!far(eye,DRY,87))rackVisual(b,w);
    if(!far(eye,LAMP,86))benchVisual(b,w);
    if(!far(eye,HANDOFF,94))kitchenVisual(b,w,reduced);
    if(w.mode.rain&&!far(eye,HANDOFF,22))audio.push({id:"sail-light-eaves",kind:"puddle-step",x:2772.23,y:Y+.182,
      z:-1369.71,radius:19,pitch:1.25,gain:w.mode.wet*.23,oneShot:true,event:Math.floor(w.now*1.34)});
    let n=0;
    for(const p of people){
      if(far(eye,p,76))continue;
      const d=Math.hypot(eye[0]-p.x,eye[2]-p.z);
      A.drawPerson(b,"sail-north-"+p.id,p,A.PROFILES[p.profile],p.mode,reduced?0:w.now,p.mode==="walk"?1.61:0,d,p.travel);
      n++;
    }
    const ping=game.takeSound();if(ping&&audioKind[ping.k]){
      const [kind,gain,pitch]=audioKind[ping.k],q=ping.q;
      audio.unshift({id:"sail-light-"+ping.k,kind,gain,pitch,x:q.x,y:q.y+.90,z:q.z,radius:23,oneShot:true,event:ping.id});
    }
    return {people:people.length,visible:n};
  }
  return Object.freeze({create,draw,CAST,helpers,LIVE});
});
