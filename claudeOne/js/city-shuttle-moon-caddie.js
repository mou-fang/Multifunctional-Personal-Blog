/* A separate soft-ball diversion off the shallow-bay practice green. No scorecard or traffic mutation. */
(function(root,factory){
  const value=factory();
  if(typeof module==="object"&&module.exports)module.exports=value;
  if(root)root.CityShuttleMoonCaddie=value;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  const ID="shallow-moon-caddie",TITLE="球童追月",ARRIVAL_ID="shallow-bay-putt";
  const point=(id,title,x,y,z,r=.90)=>Object.freeze({id,title,x,y,z,r});
  const N=Object.freeze({
    tee:point("tee","浅湾软球台",1496.18,2.655,2520.19),
    signal:point("signal","白线口 · 让车牌",1507.80,2.794,2520.58,1.02),
    pickup:point("pickup","白线口 · 接灯罩",1508.06,2.786,2520.58,.89),
    end:point("end","维修车停好的一侧",1516.25,3.003,2520.82,.95),
    repair:point("repair","月灯底座",1501.68,2.565,2518.20,.88),
    exhibit:point("exhibit","练习果岭展台",1518.07,3.054,2518.76,.96)
  });
  const LIGHT=Object.freeze({x:1500.80,y:3.740,z:2519.10,r:.238});
  const LAUNCH=Object.freeze({x:1496.12,y:2.684,z:2519.588});
  const ROUTE=Object.freeze([[1503.08,2519.32],[1505.10,2519.58],[1508.10,2521.98],[1512.68,2523.51],[1515.46,2520.12]].map(Object.freeze));
  const CART_SPEED=2.42,SIGNAL_INDEX=2,WINDUP=.47;
  const PROFILE=Object.freeze([{id:"low",name:"贴线短抛",seconds:.86,target:.56},{id:"arc",name:"高弧过灯",seconds:1.12,target:.71}].map(Object.freeze));
  const TALES=Object.freeze({
    repair:{title:"灯回原位",end:"没有给记分卡加一划。胡师傅把罩扣正，球童给你留了把看海椅。",visit:"月灯又亮了。今天练球的人把旧草线让给了路过的人。"},
    exhibit:{title:"软球小月亮",end:"球童把软球留在透明的旧灯罩里，摆一块牌：看可以，别记进洞。",visit:"旧灯罩在展台，软球留在透明罩里。球童说它第一次上榜，就不用算杆。"}
  });
  const clamp=(n,a,b)=>Math.min(Math.max(n,a),b),mix=(a,b,t)=>a+(b-a)*t,
    len=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),finite=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
  const stations=Object.freeze(Object.values(N));
  // Short service choreographies follow a sampled spline; station stops are exact spline knots.
  function servicePath(){
    const samples=[];let s=0,stop=0;
    const q=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
    for(let i=0;i<ROUTE.length-1;i++){
      const a=ROUTE[Math.max(0,i-1)],b=ROUTE[i],c=ROUTE[i+1],d=ROUTE[Math.min(i+2,ROUTE.length-1)];
      for(let j=i?1:0;j<=20;j++){
        const t=j/20,x=q(a[0],b[0],c[0],d[0],t),z=q(a[1],b[1],c[1],d[1],t);
        const prev=samples.at(-1);if(prev)s+=Math.hypot(x-prev.x,z-prev.z);
        samples.push({x,z,s});
      }
      if(i+1===SIGNAL_INDEX)stop=s;
    }
    return {samples,s,stop};
  }
  const TRACK=servicePath(),routeLength=TRACK.s,stopLength=TRACK.stop;
  function cartAt(distance,ground){
    const d=clamp(distance,0,routeLength),path=TRACK.samples;
    let k=path.findIndex(q=>q.s>d)-1;
    if(k<0)k=path.length-2;
    const a=path[k],b=path[k+1],f=clamp((d-a.s)/(b.s-a.s),0,1),x=mix(a.x,b.x,f),z=mix(a.z,b.z,f);
    function head(i){
      const prior=path[Math.max(0,i-2)],next=path[Math.min(path.length-1,i+2)];
      return Math.atan2(next.x-prior.x,next.z-prior.z);
    }
    const h=head(k),dh=head(k+1)-h,yaw=h+Math.atan2(Math.sin(dh),Math.cos(dh))*f;
    return {x,y:ground(x,z),z,yaw,distance};
  }
  function aimPower(elapsed,target=.56){
    // Near the window the player settles their wrist: ~.25 s green even at 10 Hz.
    // The displayed power and shot model still use exactly the same aperture.
    const k=(elapsed%3.20+3.20)%3.20,s=k<1.60?k:3.20-k,low=target-.035,high=target+.035;
    if(s<.56)return mix(.10,low,s/.56);
    if(s<1.23)return mix(low,high,(s-.56)/.67);
    return mix(high,.94,(s-1.23)/.37);
  }
  function launch(mode,amount,wet){
    const profile=PROFILE[mode]||PROFILE[0],power=clamp(Number.isFinite(amount)?amount:0,0,1);
    const drift=wet?.134:.021,dt=profile.seconds,delta=power-profile.target;
    const vx=(LIGHT.x-LAUNCH.x)/dt*(1+.65*delta),vy=(LIGHT.y-LAUNCH.y+4.90*dt*dt)/dt*(1+1.62*delta);
    const vz=(LIGHT.z-LAUNCH.z-drift*.38)/dt,plane=(LIGHT.x-LAUNCH.x)/vx;
    return Object.freeze({profile:profile.id,power,wet:wet===true,vx,vy,vz,drift,plane});
  }
  function sample(shot,t){
    const dx=shot.vx*t,dy=shot.vy*t-4.90*t*t,dz=shot.vz*t+shot.drift*.38*t*t;
    return {x:LAUNCH.x+dx,y:LAUNCH.y+dy,z:LAUNCH.z+dz};
  }
  const returnTime=p=>Math.max(2.0,len(p,LAUNCH)/2.45+.38);
  function hit(shot){
    const p=sample(shot,shot.plane);
    return Math.hypot(p.y-LIGHT.y,p.z-LIGHT.z)<LIGHT.r-.043;
  }
  const WINDOWS=Object.freeze([false,true].map(wet=>Object.freeze(PROFILE.map((k,i)=>{
    function bound(far){
      let a=k.target,b=far;
      for(let j=0;j<27;j++){
        const centre=(a+b)*.5;
        if(hit(launch(i,centre,wet)))a=centre;else b=centre;
      }
      return a;
    }
    return Object.freeze([bound(.1),bound(.94)]);
  }))));
  function clean(raw){
    const v=raw?.v===1?raw:{},kind=typeof v.kind==="string"&&Object.hasOwn(TALES,v.kind)?v.kind:null;
    return {v:1,rev:Number.isSafeInteger(v.rev)&&v.rev>0&&v.rev<1e9?v.rev:0,kind,seen:!!kind&&v.seen===true};
  }
  function create({ledger,reach,ground=(x,z)=>N.tee.y}={}){
    const saved=clean(ledger);
    let t=0,phase="idle",serial=0,at=null,view=null,viewKey="",started=0,changed=0,mode=0,wet=false,
      shot=null,landed=null,success=false,dist=0,signal=false,early=false,held=false,
      pending=!!saved.kind&&!saved.seen,dirty=null,outsideAt=null,note="",noteEnd=0,signals=[],seq=0,misses=0;
    function y(x,z){const a=ground(x,z);return Number.isFinite(a)?a:N.tee.y;}
    function change(next){phase=next;changed=t;}
    function say(line){note=line;noteEnd=t+3.2;}
    function speak(kind,p){
      signals.push({id:ID+"-"+kind,kind,event:++seq,x:p.x,y:p.y??N.tee.y,z:p.z});
      if(signals.length>18)signals.shift();
    }
    function clock(){return t-changed;}
    function near(p,q){
      return finite(p)&&Math.abs(p.y-y(q.x,q.z))<.69&&len(p,q)<=q.r&&(!reach||reach(p,{...q,y:y(q.x,q.z)}));
    }
    function findAt(p,busy){
      if(!finite(p)||busy)return null;
      let best=null,m=Infinity;
      for(const q of stations){
        if(phase==="cart"&&q.id==="pickup"||phase==="park"&&(early?q.id==="signal":q.id==="pickup"))continue;
        if(near(p,q)&&len(p,q)<m){m=len(p,q);best=q;}
      }
      return best;
    }
    function build(p,busy){
      if(!finite(p)||busy)return null;
      const d=Math.min(...[N.tee,N.signal,N.exhibit,LIGHT].map(q=>len(p,q)));
      if(d>9.4||Math.abs(p.y-y(p.x,p.z))>.96)return null;
      const site=at?.id||"",title=TITLE;
      let line="",e=null,f=null,meter=null,marker=null;
      if(phase==="idle"){
        if(site!=="tee")return null;
        line="球童阿准把一盒软球放在白线外。只试灯罩，不算正式杆数。";
        e="借一颗软球";
      }else if(phase==="aim"){
        const profile=PROFILE[mode],power=aimPower(t-started,profile.target);
        meter={power,target:profile.target,range:WINDOWS[wet?1:0][mode],green:hit(launch(mode,power,wet)),style:profile.name};
        marker=N.tee;
        line=t<noteEnd?note:wet?"今天软球吃一点横风。等试灯标进黄格再出手。":"看试灯的黄格选力度，淡白过轻，红格会打高。";
        if(site==="tee"){e="按当前力道挥杆";f="改成"+PROFILE[1-mode].name;}
      }else if(phase==="swing"){
        line="软杆抬起了，球还在白线边。";
      }else if(phase==="flight"||phase==="miss"){
        line=phase==="flight"?"球飞向透明灯罩。看它在哪一侧落。":"软球落到草地上，沿边坡滚回测试架。没记杆。";
      }else if(phase==="caught"){
        line="球进了罩，不是进洞。胡师傅正在把灯罩扣到手推车上。";marker=N.signal;
      }else if(phase==="cart"){
        line=signal?"胡师傅看见白牌，推车会停过去。":"别踩球道，沿白线到让车牌边，给胡师傅示意。错过可从终点接。";
        marker=signal?N.pickup:N.signal;
        if(site==="signal"&&!signal&&dist<stopLength-.60)e="举白牌请他靠边停";
      }else if(phase==="park"){
        marker=early?N.pickup:N.end;
        line=early?"车已在白线口停稳。隔着车沿接住旧灯罩。":"维修车停到了尽头。去车尾接灯罩，不必再追。";
        if(site===(early?"pickup":"end"))e="接过带球的灯罩";
      }else if(phase==="carry"){
        line="可以换回会亮的月灯，也可以把旧灯罩带去展台留个笑话。";
        marker=len(p,N.repair)<len(p,N.exhibit)?N.repair:N.exhibit;
        if(site==="repair")e="把发光灯罩归回灯座";
        if(site==="exhibit")e="留在展台作今日小月亮";
      }else if(phase==="result"){
        line=TALES[saved.kind]?.end||"物件归位了。";
      }else if(phase==="revisit"){
        line=TALES[saved.kind].visit;marker=saved.kind==="repair"?N.repair:N.exhibit;
        if(site===marker.id&&!saved.seen)e="看球童留下的便签";
      }else return null;
      return {title,phase,at:site,line,e,f,marker,meter,held,outcome:saved.kind,misses,wet};
    }
    function refresh(p,busy){
      at=findAt(p,busy);
      const q=build(p,busy),key=q?[q.phase,q.at,q.e,q.f,q.meter?.style].join("|"):"";
      if(key!==viewKey){viewKey=key;serial++;}
      view=q?{...q,serial}:null;
      return view;
    }
    function relaunch(){
      started=t;shot=landed=null;success=false;change("aim");
    }
    function abandon(){
      held=signal=early=false;shot=landed=null;dist=0;misses=0;outsideAt=null;change("idle");
    }
    function update(p,dt,rain,busy=false){
      const delta=clamp(Number.isFinite(dt)?dt:0,0,.12);t+=delta;
      const onSite=finite(p)&&len(p,LIGHT)<=22&&Math.abs(p.y-y(p.x,p.z))<1.31;
      if(finite(p)&&!onSite&&saved.kind&&!saved.seen)pending=true;
      if(pending&&onSite&&!busy&&phase==="idle"&&saved.kind&&!saved.seen){
        pending=false;change("revisit");speak("return",saved.kind==="repair"?N.repair:N.exhibit);
      }
      if(finite(p)&&!onSite&&!["idle","result","revisit"].includes(phase)){
        if(outsideAt==null)outsideAt=t;
        if(t-outsideAt>8)abandon();
      }else if(onSite)outsideAt=null;
      if(phase==="aim"&&clock()>24)abandon();
      if(phase==="swing"&&clock()>=WINDUP){change("flight");speak("strike",LAUNCH);}
      if(phase==="flight"){
        const elapsed=clock(),q=sample(shot,elapsed);
        if(elapsed>=shot.plane&&hit(shot)){
          success=true;speak("bell",LIGHT);change("caught");
        }else if(elapsed>.040&&q.y<=y(q.x,q.z)+.043){
          let a=Math.max(0,elapsed-delta),b=elapsed;
          for(let i=0;i<8;i++){
            const m=(a+b)*.5,p=sample(shot,m);
            if(p.y>y(p.x,p.z)+.043)a=m;else b=m;
          }
          const p=sample(shot,b);
          landed={...p,y:y(p.x,p.z)+.043};misses++;speak("grass",landed);change("miss");
        }
      }else if(phase==="miss"&&clock()>returnTime(landed)){
        relaunch();say("球回来了。短抛和高弧的黄格不在同一个位置。");
      }else if(phase==="caught"&&clock()>1.85){
        dist=0;signal=false;early=false;change("cart");speak("cart",cartAt(dist,y));
      }else if(phase==="cart"){
        const target=signal?stopLength:routeLength;
        dist=Math.min(target,dist+delta*CART_SPEED);
        if(dist>=target-.00001){early=signal;speak("park",cartAt(dist,y));change("park");}
      }else if(phase==="result"){
        if(clock()>.65)dist=Math.max(0,dist-delta*CART_SPEED);
        if(clock()>6&&dist===0)abandon();
      }else if(phase==="revisit"&&(saved.seen&&clock()>3||!onSite&&finite(p)||clock()>17)){
        abandon();
      }
      return refresh(p,busy);
    }
    function act(input,p){
      if(!view||!at||!near(p,at)||input?.serial!==serial||input.at!==at.id||
        !(input.key==="E"?view.e:input.key==="F"?view.f:false))return false;
      serial++;
      if(phase==="idle"){
        wet=lastRain>=.22;outsideAt=null;mode=misses=0;dist=0;signal=early=held=false;relaunch();
        speak("ready",N.tee);
      }else if(phase==="aim"){
        if(input.key==="F"){mode=1-mode;started=t;speak("switch",N.tee);}
        else{
          shot=launch(mode,aimPower(t-started,PROFILE[mode].target),wet);change("swing");
        }
      }else if(phase==="cart"){
        signal=true;speak("signal",N.signal);
      }else if(phase==="park"){
        held=true;change("carry");speak("lift",early?N.pickup:N.end);
      }else if(phase==="carry"){
        const kind=at.id==="repair"?"repair":"exhibit";held=false;
        saved.kind=kind;saved.seen=false;saved.rev=Math.min(999999999,saved.rev+1);pending=false;dirty={...saved};
        speak(kind,at);change("result");
      }else if(phase==="revisit"){
        saved.seen=true;saved.rev=Math.min(999999999,saved.rev+1);dirty={...saved};speak("paper",at);changed=t;
      }else return false;
      return !!refresh(p,false);
    }
    let lastRain=0;
    function frame(p,dt,rain,busy){if(Number.isFinite(rain))lastRain=rain;return update(p,dt,rain,busy);}
    function world(){
      const nearCart=["caught","cart","park","carry"].includes(phase)||phase==="result"&&dist>0,cart=nearCart?cartAt(dist,y):null;
      if(cart&&phase==="result")cart.yaw+=Math.PI*clamp(clock()/.65,0,1);
      const useLift=phase==="caught",meter=phase==="aim"?{power:aimPower(t-started,PROFILE[mode].target),range:WINDOWS[wet?1:0][mode],target:PROFILE[mode].target,mode}:null;
      let ball=phase==="flight"?sample(shot,clock()):(phase==="aim"||phase==="swing")?LAUNCH:success&&phase==="caught"?LIGHT:null;
      if(phase==="miss"){
        const f=clamp((clock()-.30)/(returnTime(landed)-.30),0,1),x=mix(landed.x,LAUNCH.x,f),z=mix(landed.z,LAUNCH.z,f);
        ball={x,y:y(x,z)+.043,z};
      }
      const stroke=phase==="swing"?clock()-WINDUP:phase==="flight"&&clock()<.72?clock():null;
      return {phase,t,age:clock(),meter,ball,stroke,cart,signal,early,held,kind:saved.kind,seen:saved.seen,
        attached:nearCart&&!held&&!useLift&&phase!=="result",transfer:useLift?clamp((clock()-.56)/1.19,0,1):null,misses,wet};
    }
    function reset(){abandon();pending=!!saved.kind&&!saved.seen;at=view=null;viewKey="";serial++;signals=[];}
    return Object.freeze({update:frame,act,reset,world,view:()=>view,
      takeLedger:()=>{const n=dirty;dirty=null;return n;},record:()=>({...saved}),
      takeSounds:()=>{const n=signals;signals=[];return n;}});
  }
  return Object.freeze({ID,TITLE,ARRIVAL_ID,N,LIGHT,LAUNCH,ROUTE,SIGNAL_INDEX,PROFILE,TALES,
    routeLength,stopLength,cartAt,aimPower,launch,sample,hit,WINDOWS,create,clean});
});
