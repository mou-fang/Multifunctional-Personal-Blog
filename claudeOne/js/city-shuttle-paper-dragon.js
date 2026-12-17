/* The paper dragon lives in an old-town service strip; it never occupies the road or the through footways. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttlePaperDragon=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  const ID="oldtown-paper-dragon",TITLE="清洁车追纸龙",ARRIVAL_ID="oldtown-crooked-arcade",Y=.315;
  const point=(id,title,x,z,r=1.02)=>Object.freeze({id,title,x,y:Y,z,r});
  const N=Object.freeze({
    watch:point("watch","夹街风旗", -133.92,1500.63),
    gate:point("gate","夹街 · 拢纸板", -128.70,1500.57),
    sweep:point("sweep","夹街 · 边刷控制位", -122.43,1506.20,.93),
    bin:point("bin","夹街 · 清扫车回收盘", -116.65,1501.33),
    hat:point("hat","保洁员帽钩", -117.80,1500.79,.78),
    ribbon:point("ribbon","夹街纸结窗", -115.19,1501.20,.79)
  });
  const ACCESS=Object.freeze([[-515.96,1407.82],[-506.94,1407.82],[-506.12,1408.64],[-488.9,1427.5],[-488.9,1446.36],[-488.9,1465.22],[-488.9,1484.08],[-488.9,1502.94],[-488.9,1520.98],[-488.08,1531.64],[-486.44,1532.46],[-467.58,1532.46],[-448.72,1532.46],[-429.86,1532.46],[-411,1532.46],[-392.14,1532.46],[-373.28,1532.46],[-354.42,1532.46],[-335.56,1532.46],[-316.7,1532.46],[-297.84,1532.46],[-278.98,1532.46],[-260.12,1532.46],[-241.26,1532.46],[-222.4,1532.46],[-203.54,1532.46],[-184.68,1527.54],[-176.48,1522.62],[-175.66,1522.62],[-169.1,1516.06],[-168.28,1516.06],[-158.44,1516.06],[-157.62,1516.06],[-151.88,1510.32],[-151.06,1509.5],[-132.2,1503.76],[-133.92,1500.63]].map(Object.freeze));
  const FIELD=Object.freeze({x:-125.8,y:Y,z:1503.12,w:23,d:6.8});
  const SCREEN=Object.freeze({x:-126.85,z:1503.15,width:.68});
  const TAIL=8,ZONE=.84,SPEED=1.22;
  const DRAWER=Object.freeze({x:-117.22,y:Y+.47,z:1502.36});
  const PATH=Object.freeze([[-133.70,1504.73],[-130.7,1504.42],[-127.3,1504.10],[-124.05,1503.87],[-121.15,1503.92],[-118.2,1502.72]].map(Object.freeze));
  const TARGETS=Object.freeze([3.20,7.11,11.01]);
  const SWEEP_SIDES=Object.freeze([-1,1,-1]);
  const STORIES=Object.freeze({
    hat:{title:"扫到一条纸尾",end:"保洁员把洗干净的一小截留在帽边。回收簸到了，不把新垃圾带到街上。",visit:"那一小段纸尾还别在帽边。她说小狗每次看到都抬头，已经不追车了。"},
    ribbon:{title:"窗边的纸结",end:"湿的纸进回收槽，能留的一截压平挂进窗框。让风从窗边过，不再往路口吹。",visit:"窗里的龙尾是昨天那段纸。风旗还在，但窗角的小纸结系紧了。"}
  });
  const clamp=(k,a,b)=>Math.min(Math.max(k,a),b),mix=(a,b,u)=>a+(b-a)*u,
    smooth=u=>{const p=clamp(u,0,1);return p*p*(3-2*p);},
    len=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),finite=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
  const routeSegments=Object.freeze(PATH.slice(1).map((b,i)=>Math.hypot(b[0]-PATH[i][0],b[1]-PATH[i][1])));
  const LENGTH=routeSegments.reduce((a,b)=>a+b,0);
  function routeAt(dist,ground=()=>Y){
    let d=clamp(dist,0,LENGTH);
    for(let i=0;i<routeSegments.length;i++){
      const length=routeSegments[i],a=PATH[i],b=PATH[i+1];
      if(d<=length||i===routeSegments.length-1){
        const f=clamp(d/length,0,1),x=mix(a[0],b[0],f),z=mix(a[1],b[1],f);
        const heading=(u,v)=>Math.atan2(v[0]-u[0],v[1]-u[1]),prior=PATH[Math.max(0,i-1)],next=PATH[Math.min(i+2,PATH.length-1)],
          l=heading(prior,b),r=heading(a,next),yaw=l+Math.atan2(Math.sin(r-l),Math.cos(r-l))*f;
        return {x,y:ground(x,z),z,yaw,d:dist};
      }
      d-=length;
    }
  }
  function local(p,side,forward=0){
    return {x:p.x+side*Math.cos(p.yaw)+forward*Math.sin(p.yaw),y:p.y,z:p.z-side*Math.sin(p.yaw)+forward*Math.cos(p.yaw)};
  }
  function bristle(p,side){return local(p,.463*side,.53);}
  function strip(u,wet,wind,i=0){
    const lag=u-i*.029,progress=clamp(lag,-.19,1.10),x=mix(-135.8,SCREEN.x,progress),
      z=SCREEN.z+wind*ZONE*(.69+progress*.31)+Math.sin(progress*7.5+i*.30)*(1-progress)*.24;
    const height=wet?.035+Math.sin(Math.PI*clamp(progress,0,1))*.092:.53+.76*Math.sin(Math.PI*clamp(progress,0,1))+.083*Math.sin(progress*10+i*.43);
    return {x,y:Y+height,z,index:i};
  }
  function gustMiss(u,wet,wind,i){
    const p=clamp(u,0,1);
    // Continue forwards out of the wrong gate, circle the painted court and return to the same wind mouth.
    const a=strip(1,wet,wind,i),d=strip(0,wet,wind,i);
    const f=smooth(p),bend=Math.sin(p*Math.PI);
    return {
      x:mix(a.x,d.x,f)+bend*(1.40+p*.24),
      y:mix(a.y,d.y,f)+bend*(wet?.053:.36),
      z:mix(a.z,d.z,f)-wind*bend*1.66,index:i
    };
  }
  function lanes(wet,wind){
    return TARGETS.map((d,i)=>{
      const side=SWEEP_SIDES[i]*wind*(wet&&i===2?-1:1);
      return Object.freeze({...local(routeAt(d),side*.461),d,side,id:i});
    });
  }
  function overlaps(cart,points,radius=1.13){
    return (points||[]).some(p=>finite(p)&&Math.abs(p.y-cart.y)<.88&&len(p,cart)<radius);
  }
  function clean(raw){
    const v=raw?.v===1?raw:{},kind=typeof v.kind==="string"&&Object.hasOwn(STORIES,v.kind)?v.kind:null;
    return {v:1,rev:Number.isSafeInteger(v.rev)&&v.rev>0&&v.rev<1e9?v.rev:0,kind,wet:!!kind&&v.wet===true,seen:!!kind&&v.seen===true};
  }
  function rand(seed){let a=seed>>>0;return ()=>((a=(Math.imul(a,1664525)+1013904223)>>>0)/4294967296);}
  function create({ledger,reach,ground=()=>Y,seed=(Math.random()*0x100000000)>>>0}={}){
    const saved=clean(ledger),rng=rand(seed);
    let t=0,phase="idle",changed=0,episode=0,serial=0,at=null,view=null,viewKey="",
      angle=-1,wind=1,wet=false,weather=0,armed=false,progress=0,misses=0,
      sweepD=0,brush=0,running=false,blocked=false,yielded=false,dwell=0,pieces=[],stored=[],
      dirty=null,pending=!!saved.kind&&!saved.seen,signals=[],seq=0,awayAt=null,note="",noteEnd=0,
      dogD=0,dogTravel=0,dogSpeed=0,dogFacing=1,noticed=false;
    function floor(x,z){const n=ground(x,z);return Number.isFinite(n)?n:Y;}
    function sound(kind,q=N.watch){signals.push({id:ID+"-"+kind,kind,seq:++seq,x:q.x,y:q.y??Y,z:q.z});if(signals.length>24)signals.shift();}
    function move(next){phase=next;changed=t;note="";noteEnd=0;}
    function say(s){note=s;noteEnd=t+3.3;}
    function age(){return t-changed;}
    function near(p,q){
      return finite(p)&&Math.abs(p.y-floor(q.x,q.z))<.58&&len(p,q)<=q.r&&(!reach||reach(p,{...q,y:floor(q.x,q.z)}));
    }
    function field(p,dist=20){return finite(p)&&len(p,FIELD)<dist&&Math.abs(p.y-floor(p.x,p.z))<.63;}
    function target(p,busy){
      if(!finite(p)||busy)return null;
      const sites=phase==="choice"||phase==="revisit"?[N.hat,N.ribbon,N.bin]:
        phase==="sweep"||phase==="fold"?[N.sweep]:phase==="finish"?[N.bin]:
        phase==="watch"||phase==="wind"||phase==="loop"?[N.gate]:[N.watch];
      return sites.filter(z=>near(p,z)).sort((a,b)=>len(p,a)-len(p,b))[0]||null;
    }
    function meter(){
      if(phase!=="sweep")return null;
      const part=pieces.find(x=>!stored.includes(x.id)),missing=part?part.side:null;
      return {done:stored.length,total:TARGETS.length,brush,blocked,ready:brush===missing,wet};
    }
    function build(p,busy){
      if(busy||!field(p,22))return null;
      const site=at?.id||"";
      let line="",e=null,f=null,mark=null;
      if(phase==="idle"){
        if(site!=="watch")return null;
        line="韩姐只扫两条走线中间的铺面。要不要先看纸尾往哪边飘？";e="看风旗并帮一把";
      }else if(phase==="watch"||phase==="wind"||phase==="loop"){
        const toward=wind>0?"南侧红线":"北侧白线";
        line=t<noteEnd?note:wet?"湿纸贴着"+toward+"滑。转到对应线再立板。":"看风旗：纸尾朝"+toward+"。先把板转过来，再等纸撞上。";
        if(site==="gate"){
          e=armed?"放倒拢纸板":angle<0?"立板朝北白线":"立板朝南红线";
          f=angle<0?"改朝南侧红线":"改朝北侧白线";
        }
        mark=N.gate;
      }else if(phase==="fold"){
        line="真纸拢进了服务带。走到刷柄旁，选一个边刷，不用开进人行线。";
        if(site==="sweep"){e="开左边刷";f="开右边刷";}
        mark=N.sweep;
      }else if(phase==="sweep"){
        const missing=pieces.find(x=>!stored.includes(x.id));
        line=t<noteEnd?note:blocked?"有人经过，清扫车原地等。过了才接着转":
          !missing?"三段都进了集尘盘，车正在靠回收位。":
          wet?(missing.side>0?"湿团贴左边，左刷要多停一会儿。":"右边的湿纸成了团，给右刷一点时间。"):
          (missing.side>0?"下一段在左刷那一边。":"下一段在右刷那一边。");
        if(site==="sweep"&&missing){e=brush>0?"保持左刷":"切向左刷";f=brush<0?"保持右刷":"切向右刷";}
        mark=missing?N.sweep:N.bin;
      }else if(phase==="finish"){
        line="车停稳。拉开回收盘，让收下来的纸真正落入分拣筐。";
        if(site==="bin")e="打开回收盘";
        mark=N.bin;
      }else if(phase==="unload"){
        line="回收盘在下降。这些纸现在才落进去，不会又吹到通道上。";
      }else if(phase==="choice"){
        line="干净的一截能别在帽边，也能给原来的窗框挂个纸结。";
        if(site==="hat")e="给韩姐系上最后一截";
        if(site==="ribbon")e="把纸结挂到窗框里";
        mark=len(p,N.hat)<len(p,N.ribbon)?N.hat:N.ribbon;
      }else if(phase==="result"){
        line=STORIES[saved.kind]?.end||"地面拢干净了。";
      }else if(phase==="revisit"){
        mark=saved.kind==="hat"?N.hat:N.ribbon;line=STORIES[saved.kind]?.visit||"纸结还在。";
        if(site===mark.id&&!saved.seen)e="看看昨天留下的东西";
      }else return null;
      return {title:TITLE,phase,at:site,line,e,f,marker:mark,angle,wind,wet,meter:meter(),outcome:saved.kind,misses,armed};
    }
    function refresh(p,busy){
      at=target(p,busy);
      const q=build(p,busy);
      // An animation changing from watch to wind never swaps the physical gate controls.
      // Keep the token for that exact control, but invalidate it when the side, target or verb changes.
      const family=q&&["watch","wind","loop"].includes(q.phase)?"gate":q?.phase;
      const key=q?[family,q.at,q.e,q.f,q.angle,q.meter?.done,q.meter?.brush].join("|"):"";
      if(key!==viewKey){viewKey=key;serial++;}
      view=q?{...q,serial}:null;
      return view;
    }
    function abandon(){
      armed=false;brush=0;running=false;blocked=false;dwell=0;awayAt=null;stored=[];pieces=[];
      move(sweepD>.001?"return":"idle");
    }
    function drawer(piece){stored.push(piece.id);dwell=0;sound("paper-in",piece);}
    function update(p,dt,rain,busy=false,occupied=()=>false){
      const delta=clamp(Number.isFinite(dt)?dt:0,0,.12);t+=delta;
      if(Number.isFinite(rain))weather=rain;
      const inside=field(p);
      if(finite(p)&&!inside&&saved.kind&&!saved.seen)pending=true;
      if(pending&&inside&&!busy&&phase==="idle"&&saved.kind&&!saved.seen){
        pending=false;move("revisit");sound(saved.kind==="hat"?"bell":"flutter",saved.kind==="hat"?N.hat:N.ribbon);
      }
      if(finite(p)&&!inside&&!["idle","return","result","revisit"].includes(phase)){
        if(awayAt==null)awayAt=t;
        if(t-awayAt>7.5)abandon();
      }else if(inside)awayAt=null;
      if(["watch","wind","loop"].includes(phase)&&t-episode>51)abandon();
      if(phase==="watch"&&age()>(wet?1.38:1.10)){move("wind");sound(wet?"wet":"wind");}
      if(phase==="wind"){
        const previous=progress;
        progress=Math.min(1,progress+delta/(wet?5.85:3.80));
        if(previous<1&&progress>=1){
          const a=strip(progress,wet,wind);
          const offset=Math.abs(a.z-(SCREEN.z+angle*ZONE));
          if(armed&&offset<SCREEN.width*.5){
            armed=false;pieces=lanes(wet,wind);stored=[];sweepD=0;
            move("fold");sound("caught",a);
          }else{
            if(armed)misses++;
            armed=false;move("loop");sound(wet?"wet":"miss",a);
            say("纸贴着板侧绕开了。转对红白方向，再等它沿原风口回来。");
          }
        }
      }else if(phase==="loop"&&age()>2.8){
        progress=0;move("wind");
      }else if(phase==="sweep"&&running&&!busy){
        const next=pieces.find(a=>!stored.includes(a.id)),pos=routeAt(sweepD,floor),
          limit=next?Math.max(sweepD,next.d-.51):LENGTH,end=Math.min(limit,sweepD+delta*SPEED),ahead=routeAt(end,floor);
        blocked=overlaps(ahead,[p])||occupied(pos,ahead);
        if(blocked&&!yielded)sound("yield",pos);
        yielded=blocked;
        if(!blocked){
          sweepD=end;
          if(next&&len(bristle(ahead,brush),next)<.238){
            if(wet)dwell+=delta;
            if(!wet||dwell>=.30)drawer(next);
          }else if(next)dwell=0;
          if(sweepD>=LENGTH-.00001&&stored.length===pieces.length){
            move("finish");running=false;sound("park",ahead);
          }
        }
      }else if(phase==="unload"&&age()>=1.12){
        move("choice");sound("drop",DRAWER);
      }else if(phase==="result"&&age()>=5.0){
        abandon();
      }else if(phase==="return"&&!busy){
        const here=routeAt(sweepD,floor),dest=Math.max(0,sweepD-delta*.82),next=routeAt(dest,floor);
        if(!overlaps(next,[p])&&!occupied(here,next))sweepD=dest;
        if(sweepD<=.00001)move("idle");
      }else if(phase==="revisit"&&(age()>18||saved.seen&&age()>4||finite(p)&&!inside))move("idle");
      const dogGoal=!busy&&phase==="wind"?Math.min(2.38,progress*2.7):0;
      const previousDog=dogD,step=clamp(dogGoal-dogD,-1.26*delta,1.26*delta);
      dogD+=step;dogTravel+=Math.abs(step);dogSpeed=delta?Math.abs(step)/delta:0;
      if(Math.abs(step)>.0001)dogFacing=step>0?1:-1;
      if(phase==="wind"&&progress>.29&&!noticed){
        noticed=true;sound("dog",{x:-134.17+previousDog,y:Y,z:1501.36});
      }
      return refresh(p,busy);
    }
    function act(input,p){
      if(!view||!at||!near(p,at)||input?.serial!==serial||input.at!==at.id||
        !(input.key==="E"?view.e:input.key==="F"?view.f:false))return false;
      serial++;
      if(phase==="idle"){
        wet=weather>=.27;wind=rng()<.5?-1:1;angle=-1;episode=t;progress=0;
        misses=0;stored=[];pieces=[];armed=blocked=yielded=noticed=false;
        move("watch");sound(wet?"wet":"wind");
      }else if(["watch","wind","loop"].includes(phase)){
        if(input.key==="F"){angle=-angle;sound("flip",N.gate);}
        else{armed=!armed;sound(armed?"snap":"flip",N.gate);}
      }else if(phase==="fold"||phase==="sweep"){
        const next=input.key==="E"?1:-1;
        if(brush!==next)dwell=0;
        brush=next;
        if(phase==="fold"){
          running=true;move("sweep");sound("start",routeAt(sweepD,floor));
        }else sound("switch",routeAt(sweepD,floor));
      }else if(phase==="finish"){
        move("unload");sound("dump",N.bin);
      }else if(phase==="choice"){
        saved.rev=Math.min(999999999,saved.rev+1);
        saved.kind=at.id==="hat"?"hat":"ribbon";saved.seen=false;saved.wet=wet;pending=false;
        dirty={...saved};move("result");sound("done",at);
      }else if(phase==="revisit"){
        saved.seen=true;saved.rev=Math.min(999999999,saved.rev+1);
        dirty={...saved};changed=t;sound("paper",at);
      }else return false;
      return !!refresh(p,false);
    }
    function world(){
      const paper=phase==="watch"||phase==="wind"||phase==="loop",packet=[];
      if(paper)for(let i=0;i<TAIL;i++)packet.push(phase==="loop"?gustMiss(age()/2.8,wet,wind,i):strip(progress,wet,wind,i));
      const q=routeAt(sweepD,floor);

      const bits=pieces.filter(p=>!stored.includes(p.id)).map(p=>({...p,y:floor(p.x,p.z)+(wet?.009:.016)}));
      return {phase,t,age:age(),angle,wind,wet,armed,paper:packet,cart:q,pieces:bits,stored:stored.length,
        brush,blocked,running:running&&!blocked,unload:phase==="unload"?clamp(age()/1.12,0,1):null,
        dog:{x:-134.17+dogD,z:1501.36+Math.sin(dogD)*.12,speed:dogSpeed,travel:dogTravel,yaw:dogFacing*Math.PI*.5},
        kind:saved.kind,writtenWet:saved.wet,seen:saved.seen};
    }
    function reset(){sweepD=0;abandon();pending=!!saved.kind&&!saved.seen;at=view=null;serial++;viewKey="";signals=[];}
    return Object.freeze({update,act,reset,world,view:()=>view,
      takeLedger:()=>{const x=dirty;dirty=null;return x;},record:()=>({...saved}),
      takeSounds:()=>{const x=signals;signals=[];return x;}});
  }
  return Object.freeze({ID,TITLE,ARRIVAL_ID,Y,N,ACCESS,FIELD,SCREEN,DRAWER,PATH,STORIES,routeAt,bristle,strip,lanes,overlaps,create,clean});
});
