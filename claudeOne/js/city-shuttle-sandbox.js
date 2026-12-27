/* Street scenes are transient. The static city, resident schedules and the player's save
   are never rewritten. Frame time drives the simulation, including all cooldowns. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-street-actors.js"):root.CityShuttleStreetActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleSandbox=api;
})(typeof window!=="undefined"?window:globalThis,function(Art){
  "use strict";

  function registry(rows){
    return Object.freeze(Object.fromEntries(rows.map(row=>[row.id,Object.freeze(row)])));
  }
  // The two sides compete for the same space or object. The loser of a bout is more
  // inclined to show up again, and complaints shorten the next window for intervention.
  const Factions=registry([
    {id:"ward",name:"街坊纠察队",rival:"vendor"},
    {id:"vendor",name:"走鬼夜市",rival:"pigeon"},
    {id:"cone",name:"圆锥互助会",rival:"live"},
    {id:"live",name:"竖屏探店团",rival:"cone"},
    {id:"pigeon",name:"胸肌鸽会",rival:"vendor"},
    {id:"lab",name:"市政试验班",rival:"ward"}
  ]);
  const EventRegistry=registry([
    {id:"duck",title:"黄鸭脱缰",a:"ward",b:"live",goal:3,limit:48,help:"扣住缆绳",bad:"再充点气",
      start:"鸭子本来是楼顶广告。现在楼顶在招租，鸭子在逛街。",
      win:"三条缆绳都扣上了。那只鸭最后被登记成了路边摊。",
      lost:"黄鸭飘走，围观的人还在替它喊『倒，倒，倒』。",
      prank:"气泵接反了。鸭子成功申请到第二个车位。"},
    {id:"flock",title:"热狗保卫战",a:"vendor",b:"pigeon",goal:2,limit:38,help:"接住热狗",bad:"给鸽子加餐",
      start:"一只鸽子抢走半根热狗，又排到队尾来要番茄酱。",
      win:"两根都接住了。摊主多递来一包酱，说是出场费。",
      lost:"热狗摊改卖面包。鸽子只拿走里面的肠。",
      prank:"胸肌鸽加了餐，开始把摊主当私教。"},
    {id:"blackout",title:"全城只剩一格网",a:"lab",b:"live",goal:3,limit:47,help:"锁定信号",bad:"改掉密码",
      start:"金路由器底下挤着半条街。队首那位正在下载另一家运营商的应用。",
      win:"信号满了。整条街同时响起『您刚才的消息发送失败』。",
      lost:"维修员拔插了一遍电源。好消息是，大家已经学会了面对面聊天。",
      prank:"新密码是『问旁边的』。人群开始绕圈。"},
    {id:"gravity",title:"地心假条",a:"lab",b:"ward",goal:3,limit:60,help:"收样入箱",bad:"反转重力",
      start:"市政试验班调错小数点。路上的零碎东西轮流上天。",
      win:"样品全部归箱。写着『此面向上』的标签贴到了箱底。",
      lost:"自动断电器跳了。账本上多出一项天空保洁费。",
      prank:"实验员嘴上说没事，脚却死死勾着椅子。"},
    {id:"cone",title:"圆锥占座",a:"cone",b:"live",goal:3,limit:42,help:"扶正雪糕筒",bad:"挪走 C 位",
      start:"探店团拿走祭坛上的雪糕筒当脚架。圆锥互助会要求补一个机位。",
      win:"大家终于同意：锥顶朝天，手机横拍。",
      lost:"互助会和探店团合并了，直播教人占车位。",
      prank:"锥王被摆成横屏。围观群众要求重拍。"},
    {id:"dance",title:"广场舞抢拍",a:"ward",b:"vendor",goal:4,limit:38,help:"踩下静音",bad:"再来一首",
      start:"夜市音箱跟舞队音箱串台了。整条街都在听四拍一斤的荔枝。",
      win:"四拍对齐，两边同频。摊主送了领舞一袋荔枝。",
      lost:"摊主干脆不收钱了。一袋荔枝换一支舞。",
      prank:"音量又拧大一格。邻居开始用锅盖打拍子。"},
    {id:"fans",title:"前排借个位",a:"live",b:"cone",goal:1,limit:30,help:"一起合影",bad:"假装替身",
      start:"粉丝追到路口，一群人把手机递给唯一没认出你的保安。",
      win:"合影拍好了。保安调成了前置，后台全是他的自拍。",
      lost:"赶不上合照，粉丝改跟路边那顶雪糕筒拍了。",
      prank:"『本人看起来没这么像本人。』粉丝越听越信。"}
  ]);
  const ranks=["","物业追单","巡街搭档","圆锥封路","墨镜专员","违停机甲","管理员上线"];
  const press=["","物业骑上平衡车，喇叭里还有昨晚卖菜的录音。","巡查搭档闻着热狗味赶来了。",
    "圆锥队宣布：临时停车不包括临时停在天上。","墨镜专员正在复印你的复印件。","违停机甲把整条街当成了斑马线。","艾希城广播：谁把鼠标还给管理员了？"];
  const finished=new Set(["idle","clear","restored","complete","done","resolved"]);
  const activeNotice=x=>!!x&&!finished.has(x.phase);
  const finite=Number.isFinite,clamp=(v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const dist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z),point=p=>({x:p.x,y:p.y,z:p.z});
  // Some hazards publish notices only if the player is in range. A SECURED, distant
  // meteor remains mineable for minutes and should not suppress the whole street scene.
  function conflict(player,signals={}){
    if(!player)return true;
    if(["tsunami","swarm","tornado","lightning","visitor"].some(k=>activeNotice(signals[k])))return true;
    const v=signals.volcano,m=signals.meteor;
    if(activeNotice(v)&&(v.phase!=="cool"||v.opacity>.001||v.ash>.02||!v.target||dist(player,v.target)<90))return true;
    if(activeNotice(m)&&(m.phase!=="secured"||m.opacity>.001||!m.target||dist(player,m.target)<100||
      ["arrival","deploy","suppress"].includes(m.fire?.phase)))return true;
    return false;
  }
  function turn(p,t){
    const a=Math.atan2(t.x-p.x,p.z-t.z)-(p.yaw||0);
    return Math.atan2(Math.sin(a),Math.cos(a));
  }
  function guide(p,t){
    const a=turn(p,t),bearing=["前方","右前","右边","右后","背后","左后","左边","左前"];
    return bearing[(Math.round(a*4/Math.PI)+8)%8]+Math.max(1,Math.round(dist(p,t)))+"米";
  }
  function local(site,u,v,h=0){
    const c=Math.cos(site.yaw),s=Math.sin(site.yaw);
    return {x:site.x+u*c+v*s,y:site.y+h,z:site.z-u*s+v*c,yaw:site.yaw};
  }
  function floor(ctx,q,r=.26){
    const y=ctx.ground?ctx.ground(q.x,q.z,q.y+.45,1.25):q.y;
    if(!finite(y)||Math.abs(y-q.y)>.38)return null;
    if(ctx.clear&&(!ctx.clear(q.x,y+.46,q.z,r)||!ctx.clear(q.x,y+1.40,q.z,r)))return null;
    return {...q,y};
  }
  function corridor(ctx,a,b){
    const steps=Math.ceil(dist(a,b)/.55);
    for(let i=1;i<steps;i++){
      const f=i/steps;
      if(!floor(ctx,{x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f}))return false;
    }
    return true;
  }
  // Place only where a real player can approach: not across a fence, through a window,
  // or on another storey. A compact arrangement fits the starting market's narrow aisle.
  function stage(ctx,p,kind){
    for(const offset of [0,-.51,.51,-.96,.96,1.62,-1.62,Math.PI]){
      const yaw=(p.yaw||0)+offset;
      for(const d of [5.25,3.65,7.1]){
        const c=floor(ctx,{x:p.x+Math.sin(yaw)*d,y:p.y,z:p.z-Math.cos(yaw)*d,yaw:-yaw});
        if(!c||!corridor(ctx,p,c))continue;
        for(const r of [2.04,1.45,1.12]){
          const height=kind==="duck"?r*1.4:kind==="gravity"?r*1.2:1.85;
          if(ctx.clear&&!ctx.clear(c.x,c.y+Math.max(1.75,height),c.z,Math.min(.95,r*.55)))continue;
          const ring=[],pegs=[],cast=[];
          for(let i=0;i<12;i++){
            const a=i*Math.PI/6;
            const q=floor(ctx,local(c,Math.sin(a)*r,Math.cos(a)*r));
            if(!q||Math.abs(q.y-c.y)>.21)break;
            ring.push(q);
          }
          if(ring.length!==12)continue;
          for(const i of [0,4,8])pegs.push(ring[i]);
          for(const i of [9,3,6,10])cast.push(ring[i]);
          if(!pegs.every(q=>corridor(ctx,c,q)))continue;
          if(ctx.people?.some(person=>person.pose&&Math.abs(person.pose.y-c.y)<1&&dist(person.pose,c)<.68))continue;
          return {...c,r,pegs,cast};
        }
      }
    }
    return null;
  }
  function conditions(ctx){
    const w=ctx.weather||{},minutes=ctx.clock?.minutes??720;
    const mood=w.exposure===0?"clear":w.hail>.05?"hail":w.snow>.1||w.snowCover>.35?"snow":
      w.rain>.15?"rain":w.heat>.22?"heat":w.aurora>.1?"aurora":"clear";
    return {mood,night:minutes>=1180||minutes<340,rush:minutes>=420&&minutes<570||minutes>=1020&&minutes<1140};
  }
  // All timing is readable as text as well as by motion/colour. No success is awarded
  // simply for repeatedly pressing help in a single open beat.
  function goalFor(a,player){
    const {site:s,age,kind,progress:n}=a;
    let target=s,reach=2.35,open=true,beat=-1,next=0,prompt="",mark="",value=0;
    if(kind==="duck"||kind==="cone"){
      target=s.pegs[a.order[n]];reach=Math.min(1.38,s.r*.84);
      prompt=kind==="duck"?"跟着白环扣绳":"扶起白环里的锥";mark=kind==="duck"?"缆扣":"倒锥";
    }else if(kind==="gravity"){
      target=s.pegs[a.order[n]];reach=Math.min(1.52,s.r*.96);
      const u=(age+a.shift)%6.4;
      value=u<3.2?.1:3;open=value===3;next=3.2-u;
      prompt=open?"3G · 收地上的箱子":"0.1G · 等箱子落地";mark="样品箱";
    }else if(kind==="fans"){
      target=s.pegs[0];reach=1.45;mark="合影脚印";
      if(dist(player,target)<=reach){
        open=Math.abs(player.speed||0)<.35&&Math.abs(turn(player,s))<.95;
        prompt=open?"看镜头，茄子！":"停稳，朝人群看";
      }else prompt="站进白环看镜头";
    }else{
      target=s.pegs[0];reach=2.02;
      const period=kind==="dance"?1.88:kind==="flock"?3.4:2.95;
      const u=(age+a.shift)/period,f=u%1;
      beat=Math.floor(u);value=f;
      const begin=kind==="dance"?.52:kind==="flock"?.38:.56;
      const end=kind==="dance"?.98:kind==="flock"?.72:.985;
      open=f>=begin&&f<=end&&beat!==a.last;
      next=(begin-f+(f>=begin?1:0))*period;
      if(kind==="dance"){prompt=open?"重拍 · 现在踩":"等金圈碰到白环";mark="静音踏板";}
      if(kind==="flock"){prompt=open?"热狗飞过来了！":"等鸽子把热狗抛过来";mark="接球位";}
      if(kind==="blackout"){prompt=open?"满格 · 现在锁":"等亮齐四格";mark="信号台";}
    }
    const distance=dist(player,target),near=distance<=reach&&Math.abs(player.y-target.y)<.64;
    return {target,reach,open,near,beat,value,prompt,mark,next:open?0:Math.max(0,next),distance};
  }
  function create(options={}){
    let seed=(options.seed??0x952742)>>>0;
    function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
    let t=0,time=0,serial=0,sceneNo=0,active=null,order=null,goal=null,player=null,env={},reduced=false;
    let blocked=false,disaster=false,vehicle=false,canHonk=false,readyIn=options.firstDelay??26,fanDelay=0,wasFamous=false;
    let lastKind="",actionLock=0,note="",noteUntil=0,counts={solved:0,escaped:0,caught:0};
    const events=[],standing=Object.fromEntries(Object.keys(Factions).map(k=>[k,0]));
    function announce(item,phase,text){
      const q=item.site;
      events.push({id:"street-"+(++serial),incidentId:item.id,kind:item.kind,title:item.title,text,
        ...point(q),time,phase,level:order?.rank||0});
      if(events.length>8)events.shift();
    }
    function say(s,delay=2.8){note=s;noteUntil=t+delay;}
    function reset(){
      active=null;goal=null;order=null;actionLock=0;note="";noteUntil=0;readyIn=options.firstDelay??26;
      blocked=false;disaster=false;vehicle=false;canHonk=false;player=null;
    }
    function choose(famous,forced){
      if(forced&&Object.hasOwn(EventRegistry,forced)&&(forced!=="fans"||famous))return forced;
      if(famous&&fanDelay<=0)return "fans";
      if(!lastKind)return env.night?"blackout":"duck";
      const weights={duck:env.mood==="rain"?5:2,flock:env.mood==="heat"?5:2,
        gravity:env.mood==="snow"||env.mood==="aurora"?5:1.8,blackout:env.night?5:1.35,
        cone:env.rush?4:1.4,dance:env.night?3:1.8};
      weights[lastKind]=0;
      const kinds=Object.keys(weights);
      for(const k of kinds)weights[k]*=1-Math.min(0,standing[EventRegistry[k].a])*.2;
      let v=random()*Object.values(weights).reduce((a,b)=>a+b,0);
      return kinds.find(k=>(v-=weights[k])<0)||"duck";
    }
    function begin(ctx,forced,manual){
      if(active||order?.rank===6||vehicle)return;
      const kind=choose(ctx.phoneFamous,forced),def=EventRegistry[kind],site=stage(ctx,player,kind);
      if(!site){
        if(manual)say("脚下太挤了，往开阔的平地走两步。");
        readyIn=10;return;
      }
      const limit=def.limit+Math.min(0,standing[def.a])*2+(env.mood==="rain"?4:0);
      active={id:"street-case-"+(++sceneNo),title:def.title,kind,site,age:0,limit,progress:0,chaos:0,
        order:random()<.5?[0,1,2]:[0,2,1],last:-1,shift:0,salt:Math.floor(random()*10000),
        phase:"start",parties:[def.a,def.b],stare:0,observed:-1,heard:0,shot:false};
      active.cast=Art.cast(kind,env,active.salt);
      if(kind==="fans")fanDelay=120;
      note="";noteUntil=0;lastKind=kind;announce(active,"start",def.start);
    }
    function support(a,winner){
      for(const k of a.parties)standing[k]=clamp(standing[k]+(k===winner?1:-1),-4,4);
    }
    function end(phase,reason){
      if(!active)return;
      const def=EventRegistry[active.kind],win=phase==="resolve";
      const text=reason||(win?def.win:def.lost);
      if(win||phase==="timeout")support(active,win?def.a:def.b);
      announce(active,phase,text);
      if(win){counts.solved++;calm(2,"给街坊搭了把手，刚才的账就此勾销。");}
      active=null;goal=null;readyIn=32+random()*29;say(text,4.5);
    }
    function calm(by,text,phase="resolve"){
      if(!order)return;
      order.rank=Math.max(0,order.rank-by);
      if(order.rank){
        order.title=ranks[order.rank];order.cursor=null;order.hold=0;
        order.grace=5;
      }else{
        announce(order,phase,text);
        order=null;
      }
    }
    function report(ctx){
      if(order?.rank===6)return;
      if(!order){
        const site={...point(player),yaw:-(player.yaw||0)};
        let deputy=null;
        for(const side of [1,-1,0]){
          const q=floor(ctx,local(site,side*1.1,-3.1));
          if(q&&corridor(ctx,player,q)){deputy=q;break;}
        }
        order={id:"street-warrant-"+(++sceneNo),kind:"wanted",site,age:0,rank:0,
          deputy:deputy||{...(active?.site||site)},travel:0,pace:0,grace:0,hold:0,goose:random()<.1};
      }
      order.rank++;order.title=ranks[order.rank];order.grace=13;order.hold=0;
      if(order.rank===6){
        if(active)end("cancel","管理员接管现场。摊主先把气泵拔了。");
        order.cursor={...point(player),yaw:-(player.yaw||0),age:0,bound:vehicle?3:1.85,vehicle};
      }
      announce(order,"chaos",order.goose&&order.rank===2?"巡查队今天没带狗。来的是一只自带扩音器的鹅。":press[order.rank]);
    }
    function prank(ctx){
      if(order?.rank===6||vehicle&&!canHonk)return;
      if(active&&!vehicle){
        if(!goal.near&&dist(player,active.site)>4.8){say("先走到现场再捣乱。",1.5);return;}
        const a=active,def=EventRegistry[a.kind];
        a.chaos++;a.progress=Math.max(0,a.progress-1);a.phase="chaos";
        if(a.kind==="gravity")a.shift+=3.2;
        if(a.kind==="blackout")a.progress=0;
        if(a.kind==="cone"||a.kind==="duck")a.order.push(a.order.shift());
        if(a.kind==="flock"||a.kind==="dance")a.shift+=.77;
        if(a.chaos===1)announce(a,"chaos",def.prank);
        say(def.prank,1.55);
      }else noteUntil=0;
      report(ctx);
      if(vehicle)order.honk=t;
      actionLock=.64;
    }
    function help(ctx){
      if(vehicle)return;
      if(!active){
        if(order&&order.rank<6){
          calm(1,"扰民登记撕掉了。物业要你下次记得带笔。");
          actionLock=.9;say(order?"捡走一顶雪糕筒，少记一笔。":"收工，街面又归大家了。",1.5);
        }
        return;
      }
      const a=active,g=goal,def=EventRegistry[a.kind];
      if(!g.near||!corridor(ctx,player,g.target)){say(g.near?"被挡住了，绕到白环边上。":guide(player,g.target)+" · "+g.prompt,1.15);return;}
      if(!g.open){
        if(g.beat!==a.last&&a.kind==="dance")a.progress=Math.max(0,a.progress-1);
        actionLock=.19;say(a.kind==="dance"?"抢拍了，听下一拍！":g.prompt,.4);return;
      }
      a.last=g.beat;a.progress++;a.phase="help";note="";noteUntil=0;actionLock=.34;
      if(a.progress===def.goal)end("resolve");
    }
    function patrol(dt,ctx){
      if(!order)return;
      const o=order,rank=o.rank,q=o.deputy;
      o.age+=dt;
      if(o.cursor){
        const c=o.cursor;
        c.age+=dt;
        if(c.age>=4.5){
          const escaped=dist(c,player)>c.bound||Math.abs(c.y-player.y)>1.5;
          if(escaped){
            counts.escaped++;calm(6,"管理员只框到一块地砖。","resolve");
            say("选中对象：地砖 × 1。你溜出了选框。",4);
          }else{
            const receipt=c.vehicle?"物业把车牌拖进回收站，立刻被驾驶员撤销了。":"回收站拒收活人，改收了整张违停单。";
            counts.caught++;calm(6,receipt,"caught");say(receipt,4);
            actionLock=3;
          }
        }
        return;
      }
      // A ground probe, not teleportation, gates each step by the comic patrol. Its
      // influence radius is fixed at the address on the ticket, not attached to the player.
      const d=dist(q,player),range=dist(o.site,player);
      o.pace=0;
      if(d>1.51&&d<28&&Math.abs(q.y-player.y)<2&&dt>0){
        q.yaw=Math.atan2(player.x-q.x,player.z-q.z);
        const step=Math.min(dt*(1.36+rank*.39),d-1.5);
        const n=floor(ctx,local(q,0,step));
        if(n){Object.assign(q,n);o.travel+=step;o.pace=step/dt;}
      }
      if(range>radius(o)||Math.abs(o.site.y-player.y)>5){
        o.hold+=dt;
        if(o.hold>=3){counts.escaped++;calm(6,"巡查队绕回原地，决定先去交班。");say("出了巡查圈，物业撤单。");}
      }else{
        o.hold=0;o.grace-=dt;
        if(o.grace<=0){calm(1,"纠察队等够了，收了喇叭回家。");}
      }
    }
    function radius(o){return o.cursor?.bound??(8+o.rank*2.7);}
    function refresh(){
      if(!active){goal=null;return;}
      if(dist(player,active.site)>43||Math.abs(player.y-active.site.y)>8){end("cancel","人走远了，现场交还给街坊。");return;}
      goal=goalFor(active,player);
    }
    // Looking at one of the principals elicits a personal line instead of opening a
    // second dialogue UI over the city's normal duel/interact controls.
    function overhear(a,dt){
      if(vehicle||dt<=0||order?.cursor)return;
      const index=a.cast.findIndex((code,i)=>{
        const q=a.site.cast[i];
        return dist(player,q)<(code==="oracle"?8:3.5)&&Math.abs(turn(player,q))<.16;
      });
      if(index!==a.observed){a.stare=0;a.observed=index;}
      if(index<0||(a.heard&(1<<index)))return;
      a.stare+=dt;
      const code=a.cast[index];
      if(a.stare<(code==="oracle"?3:1.25))return;
      a.heard|=1<<index;
      if(code==="oracle")a.shot=true;
      say(Art.line(code),2.3);
    }
    function update(elapsed,ctx={}){
      const dt=finite(elapsed)?clamp(elapsed,0,.25):0,p=ctx.player;
      time=finite(ctx.worldTime)?ctx.worldTime:time+dt;
      disaster=!!ctx.disaster;
      blocked=disaster||!!ctx.blocked||!p||![p.x,p.y,p.z].every(finite);
      if(disaster){
        if(active)end("cancel","街坊让出应急通道，临时活动撤场。");
        if(order)calm(6,"巡查队去维持秩序了。","cancel");
        readyIn=Math.max(readyIn,12);return;
      }
      if(blocked)return;
      player={...point(p),yaw:p.yaw||0,speed:p.speed||0};
      vehicle=!!ctx.vehicle;
      canHonk=vehicle&&["car","van","truck","cycle"].includes(ctx.vehicle.kind);
      env=conditions(ctx);reduced=!!ctx.reducedMotion;
      t+=dt;actionLock=Math.max(0,actionLock-dt);fanDelay=Math.max(0,fanDelay-dt);
      if(ctx.phoneFamous&&!wasFamous&&fanDelay===0)readyIn=Math.min(readyIn,2);
      wasFamous=!!ctx.phoneFamous;
      if(active){
        active.age+=dt;
        overhear(active,dt);
        if(active.age>=active.limit)end("timeout");
      }else if(!vehicle&&!order)readyIn=Math.max(0,readyIn-dt);
      patrol(dt,ctx);
      refresh();
      const [cmd,kind]=typeof ctx.action==="string"?ctx.action.split(":",2):[];
      if(cmd==="rest"){
        if(order)calm(6,"在街边歇了口气，告示栏换班了。");
      }else if(cmd==="leave"&&active)end("cancel","你先走了，摊子留给街坊收。");
      else if(!actionLock&&cmd==="help")help(ctx);
      else if(!actionLock&&cmd==="mischief")prank(ctx);
      else if(cmd==="hunt"||(!cmd&&!ctx.deferAmbient&&dt>0&&!vehicle&&!active&&!order&&!readyIn&&Math.abs(player.speed)<1.9)){
        begin(ctx,kind,cmd==="hunt");
      }
      refresh();
    }
    function reaction(p,pose,mode,speed){
      if(!active||blocked||speed>.12||p.shelter||p.profile?.child||p.eventOwned||p.marketDuty||p.photoTime>0||
        !["wait","talk","phone"].includes(mode)||dist(pose,active.site)>11||Math.abs(pose.y-active.site.y)>1.1)return false;
      let h=active.salt;for(const c of String(p.id))h=Math.imul(31,h)+c.charCodeAt(0);
      if(h&1)return false;
      pose.yaw=Math.atan2(active.site.x-pose.x,active.site.z-pose.z);pose.lookYaw=0;
      return true;
    }
    function snapshot(){
      const a=active,o=order,r=o?.rank||0,g=goal;
      const data={wanted:r,heat:Math.round(100*r/6),blocked,title:o?.title||"街头实况",hint:"",
        actionLabel:"",mischiefLabel:"",huntLabel:"",leaveLabel:"",active:null,events:events.map(e=>({...e})),
        markers:[],canHelp:false,stats:{...counts},standing:{...standing}};
      if(o){
        const pos=o.cursor||o.site;
        data.markers.push({id:o.id,...point(pos),name:o.title,kind:"danger",radius:radius(o),
          detail:o.cursor?"白色选框 · 移到框外":"离开橙圈 3 秒，巡查队撤单"});
        data.warrant={...point(o.site),radius:radius(o),deputy:point(o.deputy),goose:o.goose,cursor:o.cursor?{...o.cursor}:null};
      }
      if(a&&g){
        const def=EventRegistry[a.kind],seconds=Math.ceil(a.limit-a.age);
        data.active={id:a.id,kind:a.kind,title:a.title,phase:a.phase,...point(a.site),radius:a.site.r+1,
          seconds,progress:a.progress,goal:def.goal,cast:a.cast.slice(),parties:a.parties.slice(),weather:env.mood,
          target:{...point(g.target),name:g.mark,reach:g.reach,near:g.near,open:g.open,beat:g.beat,value:g.value}};
        data.markers.push({id:a.id,...point(g.target),name:a.title+" · "+g.mark,kind:"event",
          radius:g.reach,detail:g.prompt+" · "+a.progress+"/"+def.goal+" · "+seconds+"秒"});
        data.hint=(g.near?"":guide(player,g.target)+" · ")+g.prompt+
          (g.next>0&&g.near?" "+g.next.toFixed(1)+"s":"")+" · "+a.progress+"/"+def.goal+" · "+seconds+"秒";
        data.actionLabel=def.help;data.mischiefLabel=def.bad;data.leaveLabel="先离开";
        data.canHelp=g.near&&g.open&&!actionLock;
      }else if(o?.cursor){
        const c=o.cursor,away=dist(c,player)>c.bound||Math.abs(c.y-player.y)>1.5;
        data.hint=(away?"留在框外！":vehicle?"快把车开出选框！":"跑出白色选框！")+" · "+Math.ceil(4.5-c.age)+"秒";
      }else{
        data.mischiefLabel=o?"再摆一顶":"乱摆锥筒";data.huntLabel="找热闹";
        if(o){
          data.actionLabel="收锥减星";data.canHelp=!actionLock;
          data.hint=o.hold?"在圈外再待 "+Math.ceil(3-o.hold)+" 秒":"走出橙圈，或者帮街坊收拾。";
        }else data.hint="附近随时可能出点怪事。";
      }
      if(note&&t<noteUntil&&!o?.cursor)data.hint=note;
      if(vehicle&&!o?.cursor){
        if(!note||t>=noteUntil)data.hint=o?"开出巡查圈，或下车收锥。":canHonk?"当街乱按喇叭，物业会来找你。":"下车以后才能凑热闹。";
        data.huntLabel="";data.actionLabel="";data.mischiefLabel=canHonk?"乱按喇叭":"";data.canHelp=false;
      }
      if(blocked){
        data.hint=disaster?"先给应急通道让路。":"现场暂停。";
        data.huntLabel=data.leaveLabel=data.mischiefLabel=data.actionLabel="";data.canHelp=false;
      }
      return data;
    }
    function draw(b,camera,aspect){
      return Art.draw(b,camera,aspect,{t,player,active,order,goal,reduced,env,disaster});
    }
    return Object.freeze({update,draw,reaction,snapshot,reset});
  }
  return Object.freeze({create,conflict,Factions,EventRegistry,NPCRecipeRegistry:Art.NPCRecipeRegistry});
});
