/* Short trips from the sidewalk to measured displays in the existing building plinths. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleStreetVisits=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var WINDOWS=[
    {id:"east-river-blocks",title:"金融城東岸 · 門廳指引",label:"對照樓層與手機",at:[-853.4329,.350,-566.988],person:13,wear:{role:"office",kit:0},item:"phone"},
    {id:"financial-south-blocks",title:"金融城南巷 · 金鏈貓尾通勤",label:"參會人正核對門廳地址",at:[-1702.3250,.389,-564.988],person:16,wear:{role:"office",kit:4,cat:true,chains:4},item:"phone"},
    {id:"west-river-blocks",title:"西岸臨江 · 服務處",label:"看濱江散步路線",at:[-1714.4627,.350,502.012],person:5,wear:{role:"river",kit:0},item:"paper"},
    {id:"north-courts",title:"北城槐蔭 · 街坊告示",label:"核對服務時間",at:[936.5442,.350,-1600.988],person:15,wear:{role:"civic",kit:0},item:"paper"},
    {id:"port-mixed",title:"東港後街 · 工料清單",label:"核對工料與工單",at:[2421.9244,.350,-2030.988],person:6,wear:{role:"port",kit:0},item:"paper"},
    {id:"oldtown-courts",title:"騎樓南院 · 雜貨橱窗",label:"在街坊雜貨窗前對照單子",at:[-500.3939,.350,2221.012],person:2,wear:{role:"market",kit:0},item:"paper"},
    {id:"oldtown-east-courts",title:"東榆里 · 雜貨窗下",label:"看窗格與提菜的人",at:[-139.4635,.350,2220.012],person:7,wear:{role:"market",kit:1},item:"paper"},
    {id:"oldtown-midrise",title:"老城夾街 · 雜貨與街坊",label:"站到窗前看貨",at:[-135.7004,.350,1496.012],person:22,wear:{role:"market",kit:4},item:"paper"}
  ].map(function(site){return Object.assign(site,{display:"metro/"+site.id+"/parcel-0-0-0-frontage-1-pier-west-display-glass"});});
  var WALKS=WINDOWS.map(function(site,i){
    var [x,y,z]=site.at;
    // Walk on the outer half of the sidewalk and step in beside the wall to pause.
    return {id:site.id+"-window-visitor",points:[[x+6.8,y,z+1.97],[x,y,z+1.97],[x,y,z+.93]],
      speed:[.98,1.06,1.03,1.01,1.08,.94,.88,.98][i],people:1,phase:.39,spread:0,corridor:.45,laneOffset:0,
      profiles:[site.person],wardrobe:site.wear,visit:{mode:"browse",seconds:6.8+(i%3)*.6,window:site}};
  });
  var SPAWNS=WINDOWS.map(function(site){
    var [x,y,z]=site.at,dx=-2.65,dz=2.58;
    return {id:site.id+"-window",name:site.title,x:x+dx,y:y+1.51,z:z+dz,yaw:Math.atan2(-dx,dz-1.47),pitch:.045};
  });
  // Branch off an ordinary resident's current route, walk to a real facility,
  // hold a reserved role/seat and return through a tested approach. No new
  // person is created on arrival and no path-distance jump is needed to leave.
  var OCCUPATIONS=new Set(["buy","talk","eat","sit","sit-phone","work","phone"]);
  var vec3=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
  var xyDistance=(p,v)=>Math.hypot(p.x-v[0],p.z-v[2]);
  var wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
  function anchorIndex(sites){
    var anchors=new Map(),gateByRoute=new Map(),fixed=new Map(),groups=new Map(),slotIds=new Set();
    for(var a of sites){
      if(!a.id||anchors.has(a.id)||!a.facilityId||!a.group||!Number.isInteger(a.capacity)||a.capacity!==a.slots?.length||!a.capacity)
        throw new Error("Invalid activity anchor "+a.id);
      anchors.set(a.id,a);
      for(var s of a.slots){
        if(!s.id||slotIds.has(s.id)||!vec3(s.pose)||!Number.isFinite(s.yaw)||!OCCUPATIONS.has(s.mode))
          throw new Error("Invalid activity slot "+s.id);
        slotIds.add(s.id);
        if(s.fixed){
          if(fixed.has(s.fixed))throw new Error("Duplicate fixed resident "+s.fixed);
          fixed.set(s.fixed,{anchor:a,slot:s});
          continue;
        }
        if(!Number.isInteger(a.groupCapacity)||a.groupCapacity<1||!a.gate?.route||!vec3(a.gate.pose)||!(a.gate.radius>0)||
            !Array.isArray(s.inbound)||!s.inbound.length||!s.inbound.every(vec3)||
            !Array.isArray(s.outbound)||!s.outbound.length||!s.outbound.every(vec3)||!(s.seconds>=3))
          throw new Error("Unreachable activity slot "+s.id);
        var current=groups.get(a.group);
        if(current&&current.capacity!==a.groupCapacity)throw new Error("Conflicting activity capacity "+a.group);
        if(!current)groups.set(a.group,{capacity:a.groupCapacity,holders:new Set()});
        if(!gateByRoute.has(a.gate.route))gateByRoute.set(a.gate.route,[]);
        gateByRoute.get(a.gate.route).push({anchor:a,slot:s});
      }
    }
    return {anchors,gateByRoute,fixed,groups};
  }
  // Store finished conversations only. A queue, a reserved stool or a
  // half-finished fitting must never follow the player across a reload.
  const regularsKey="claudeOne:city-shuttle-shop-regulars:v1";
  function loadRegulars(storage){
    try{
      const value=JSON.parse((storage||globalThis.localStorage).getItem(regularsKey));
      return Array.isArray(value)?value:null;
    }catch{return null;}
  }
  function saveRegulars(entries,storage){
    try{(storage||globalThis.localStorage).setItem(regularsKey,JSON.stringify(entries));}
    catch{/* Storage may be disabled. Keep the in-memory visits. */}
  }
  const tapeKey="claudeOne:city-shuttle-tangxi-tape:v1";
  function readTape(storage){
    try{
      const stamp=(storage||globalThis.localStorage).getItem(tapeKey);
      return ["1","2","3"].includes(stamp)?Number(stamp):0;
    }catch{return 0;}
  }
  function fileTape(reels,storage){
    if(![1,2,3].includes(reels))return;
    try{
      const store=storage||globalThis.localStorage;
      store.setItem(tapeKey,String(reels|readTape(store)));
    }catch{/* Still playable without persistent storage. */}
  }
  const rubbingKey="claudeOne:city-shuttle-dock-rubbing:v1";
  function readRubbing(storage){
    try{
      const mark=(storage||globalThis.localStorage).getItem(rubbingKey);
      return typeof mark==="string"&&/^[1-5]$/.test(mark)?Number(mark):0;
    }catch{return 0;}
  }
  function fileRubbing(stage,storage){
    if(!Number.isInteger(stage)||stage<1||stage>5)return;
    try{
      const store=storage||globalThis.localStorage;
      if(stage>readRubbing(store))store.setItem(rubbingKey,String(stage));
    }catch{/* The Worker retains the completed impressions for this visit. */}
  }
  function ActivityAnchors(sites){
    this.index=anchorIndex(sites);
    this.reserved=new Map();
    this.active=new Map();
    // A market on another street must not reorder a shared local queue.
    this.cursor=new Map();
  }
  ActivityAnchors.prototype.restoreRegulars=function(people,entries){
    if(!Array.isArray(entries)||!entries.length)return;
    const locals=new Map(people.filter(p=>p.shopStreet).map(p=>[p.id,p]));
    for(const entry of entries){
      if(!Array.isArray(entry)||entry.length!==2)continue;
      const site=this.index.anchors.get(entry[0]),p=locals.get(entry[1]);
      if(site?.shop?.regulars&&p?.shopStreet.id===site.gate.route)site.shop.regulars.add(p);
    }
  };
  ActivityAnchors.prototype.takeRegulars=function(){
    if(!this.regularsChanged)return null;
    this.regularsChanged=false;
    const entries=[];
    for(const site of this.index.anchors.values()){
      if(site.shop?.regulars)for(const p of site.shop.regulars)entries.push([site.id,p.id]);
    }
    return entries;
  };
  ActivityAnchors.prototype.drop=function(p,trip,external){
    if(this.reserved.get(trip.slot.id)===p.id)this.reserved.delete(trip.slot.id);
    this.index.groups.get(trip.anchor.group).holders.delete(p.id);
    this.active.delete(p.id);
    p.activityTrip=null;
    if(p.activity===trip.slot.mode)p.activity=null;
    if(!external)p.blocked=false;
    // A late order counts only once the visitor has actually rejoined
    // the street. Displaced or interrupted guests never hand in a slip.
    if(!external&&trip.supper&&trip.supper===trip.anchor.shop?.supper&&trip.phase==="return"&&
      trip.seconds+1e-8>=trip.slot.seconds)trip.supper.served();
  };
  function shelterAllows(slot,context){
    if(!context.heavyRain)return true;
    return !!(slot.covered&&context.covered?.(slot.pose[0],slot.pose[1]+1.53,slot.pose[2]));
  }
  function riverDuringRain(anchor,slot,context){
    return context.riverRain&&anchor.id.startsWith("river-duty-")&&slot.covered;
  }
  function playerInWay(player,from,to){
    if(!player||Math.abs(player.y-to.y)>1)return false;
    const next=(player.x-to.x)**2+(player.z-to.z)**2;
    return next<.92**2&&next<(player.x-from.x)**2+(player.z-from.z)**2;
  }
  // A player can stop on the way back after the shopper left the pavement.
  // Only the straight market walks have these lateral exits. Walk a
  // checked dogleg to the same lane, then move its cursor on physical arrival.
  function passBlockedExit(p,trip,ctx){
    if(!ctx.shopExit||trip.blocked<(trip.retryAt??1.1))return;
    trip.retryAt=trip.blocked+1;
    // The last counter on a short frontage may have less than two
    // metres to the end of the pavement. Try a shorter turn on that
    // side before testing a wider arc around a crowded entry.
    const options=[[p.distance,2.1],[p.distance,1.2],[p.distance,3.1]],player=ctx.seatPlayer;
    if(player&&Math.abs(player.y-p.pose.y)<1&&Math.hypot(player.x-p.pose.x,player.z-p.pose.z)<1.6){
      // These market walks run east. A visitor can arrive off centre, so
      // also check each side of the actual obstruction. The last option
      // takes a diagonal first step past a projecting door jamb.
      const centred=p.distance+player.x-trip.entry[0];
      options.push([centred,.98],[centred,.98,.32]);
    }
    for(const [origin,span,advance=0] of options)for(const direction of [p.direction,-p.direction]){
      const distance=origin+direction*span;
      if(distance<=0||distance>=p.path._path.length)continue;
      const end=ctx.shopExit(p,distance);
      const dz=end.z-p.pose.z;
      const bend={x:end.x,y:p.pose.y,z:p.pose.z+Math.sign(dz)*Math.min(advance,Math.abs(dz))};
      let last=p.pose,clear=true;
      for(const target of [bend,end]){
        const from=last,dx=target.x-from.x,dz=target.z-from.z;
        const steps=Math.ceil(Math.hypot(dx,dz)/.15);
        for(let i=1;i<=steps;i++){
          const at=ctx.placement(p,{x:from.x+dx*i/steps,y:last.y,z:from.z+dz*i/steps});
          if(!at||playerInWay(ctx.seatPlayer,last,at)||!ctx.free(p,at)){clear=false;break;}
          last=at;
        }
        if(!clear)break;
      }
      if(!clear)continue;
      trip.points=[[bend.x,bend.y,bend.z],[end.x,end.y,end.z]];
      trip.index=0;trip.rejoin={distance,direction};
      return;
    }
  }
  ActivityAnchors.prototype.begin=function(p,context){
    var list=this.index.gateByRoute.get(p.path?.id);
    if(!list||!context.enabled&&!context.allowDistantEvent&&!context.riverRain||!p.pose||p.mode!=="walk"||p.eventOwned||p.hidden||
        p.shelter||p.photoTime>0||p.waiting>0||p.meteorEscape||p.activityCooldown>0)return null;
    var cursor=this.cursor.get(p.path.id)||0;
    for(var i=0;i<list.length;i++){
      var option=list[(cursor+i)%list.length],a=option.anchor,s=option.slot;
      var clock=context.minute;
      if(a.hours&&(!Number.isFinite(clock)||clock<a.hours[0]||clock>=(a.shop?.supper?.until??a.hours[1])))continue;
      var g=this.index.groups.get(a.group);
      if(g.holders.size>=g.capacity||this.reserved.has(s.id)||
          (a.gate.accepts&&!a.gate.accepts(p,context))||(s.accepts&&!s.accepts(p,context))||
          xyDistance(p.pose,a.gate.pose)>a.gate.radius||
          Math.abs(p.pose.y-a.gate.pose[1])>.17||
          (a.gate.northOnly&&p.pose.z>a.gate.pose[2]))continue;
      if(!shelterAllows(s,context)||
        (!context.enabled&&!context.allowDistantEvent?.(a)&&!riverDuringRain(a,s,context)))continue;
      this.cursor.set(p.path.id,(cursor+i+1)%list.length);
      this.reserved.set(s.id,p.id);g.holders.add(p.id);
      var trip={anchor:a,slot:s,entry:[p.pose.x,p.pose.y,p.pose.z],route:p.path.id,
        phase:"approach",points:s.inbound.concat([s.motion?.stand||s.pose]),index:0,blocked:0,seconds:0};
      if(a.shop?.supper)trip.supper=a.shop.supper;
      if(s.motion)trip.seatService=s.motion.initial(context);
      p.activityTrip=trip;
      this.active.set(p.id,p);
      return trip;
    }
    return null;
  };
  ActivityAnchors.prototype.sweep=function(people,onStreet){
    // World.walk already indexed the current roster. Check membership there
    // before scanning thousands of IDs for each of the market visitors.
    for(var p of this.active.values())if(p.hidden||p.eventOwned||!p.activityTrip||p.path?.id!==p.activityTrip.route||
      (!onStreet?.(p)&&!people.includes(p))){
      if(p.activityTrip){
        const trip=p.activityTrip;
        // Give the counter back immediately. While the event still uses
        // the original street, retrace the approach instead of jumping
        // from the till to an old path sample several metres away.
        if((p.eventOwned||p.hidden)&&trip.anchor.shop&&p.path?.id===trip.route)
          p.shopDeparture={trip,path:p.path};
        this.drop(p,trip,true);
      }else{
        // A higher-priority world event may clear the route itself. Release
        // its leases, never put that person back at an out-of-date waypoint.
        this.active.delete(p.id);
        for(var [s,id] of this.reserved)if(id===p.id)this.reserved.delete(s);
        for(var g of this.index.groups.values())g.holders.delete(p.id);
      }
    }
  };
  ActivityAnchors.prototype.step=function(p,dt,context){
    if(p.shopDeparture&&p.path!==p.shopDeparture.path)p.shopDeparture=null;
    var trip=p.activityTrip||p.shopDeparture?.trip;
    if(!(dt>0)||dt>.12||!context.placement)return Boolean(trip);
    if(!trip){
      if(!this.index.gateByRoute.has(p.path?.id))return false;
      if(p.activityCooldown>0)p.activityCooldown=Math.max(0,p.activityCooldown-dt);
      trip=this.begin(p,context);
      if(!trip)return false;
    }
    const motion=trip.slot.motion,interrupted=!!p.shopDeparture||context.returnAnchor===trip.anchor||!shelterAllows(trip.slot,context)||
      (context.interrupt&&!context.allowDistantEvent?.(trip.anchor)&&!riverDuringRain(trip.anchor,trip.slot,context))||
      (trip.supper&&trip.supper!==trip.anchor.shop?.supper)||
      (trip.anchor.shop&&!trip.anchor.shop.staffed(context))||motion?.interrupted(trip,context);
    if(motion?.step(p,trip,dt,context,interrupted))return true;
    if(trip.phase==="dwell"){
      var yaw=trip.slot.yaw;
      p.yaw+=wrapAngle(yaw-p.yaw)*Math.min(1,dt*8);
      p.activity=trip.slot.mode;
      p.movingSpeed=0;p.blocked=false;
      if(!interrupted){
        trip.seconds+=dt;
        if(trip.seconds+1e-8<trip.slot.seconds)return true;
        const regulars=trip.anchor.shop?.regulars;
        if(regulars&&!regulars.has(p)){
          regulars.add(p);
          this.regularsChanged=true;
        }
      }
      trip.phase="return";p.activity=null;
      trip.points=trip.slot.outbound.concat([trip.entry]);trip.index=0;trip.blocked=0;
    }
    if(trip.phase==="approach"&&(interrupted||trip.blocked>3.2)){
      // Back out along the branch already walked, not a chord through the shop.
      trip.phase="return";p.activity=null;
      trip.points=trip.points.slice(0,trip.index).reverse().concat([trip.entry]);trip.index=0;trip.blocked=0;
    }
    var target=trip.points[trip.index],pose=p.pose;
    var dx=target[0]-pose.x,dz=target[2]-pose.z,dist=Math.hypot(dx,dz),speed=Math.max(.78,Math.min(1.42,Number.isFinite(trip.slot.speed)?trip.slot.speed:p.speed));
    var move=Math.min(dist,speed*dt),t=dist?move/dist:1;
    var next=context.placement(p,{x:pose.x+dx*t,y:pose.y+(target[1]-pose.y)*t,z:pose.z+dz*t});
    if(!next||((trip.anchor.shop||trip.anchor.counter)&&playerInWay(context.seatPlayer,pose,next))||!context.free(p,next)){
      trip.blocked+=dt;p.movingSpeed=0;p.blocked=true;
      if(trip.anchor.shop&&trip.phase==="return"&&(trip.blocked>3.2||next&&playerInWay(context.seatPlayer,pose,next)))
        passBlockedExit(p,trip,context);
      return true;
    }
    if(trip.retryAt)trip.retryAt=null;
    trip.blocked=0;p.blocked=false;
    if(dist>.012)p.yaw+=wrapAngle(Math.atan2(dx,dz)-p.yaw)*Math.min(1,dt*9);
    next.yaw=p.yaw;
    p.travel=(p.travel||0)+move;p.movingSpeed=move/dt;context.occupy(p,next);
    if(t!==1)return true;
    trip.index++;
    if(trip.index<trip.points.length)return true;
    if(trip.phase==="approach"){
      if(motion){motion.start(p,trip,context);return true;}
      trip.phase="dwell";p.activity=trip.slot.mode;p.movingSpeed=0;
      const shop=trip.anchor.shop;
      if(shop){
        // Freeze the exchange at arrival. A shower should not swap lines
        // halfway through an answer, or turn an interrupted visit into a sale.
        trip.rainWrap=context.rain>.16&&!!RAIN_LINES[shop.trade];
        trip.lines=trip.supper?trip.supper.lines:trip.rainWrap?RAIN_LINES[shop.trade]:shop.regulars?.has(p)?shop.returnLines:
          shop.special?.(context.minute)||shop.lines;
      }
    }else{
      if(trip.rejoin){
        p.distance=trip.rejoin.distance;p.direction=trip.rejoin.direction;
        p.detourSide=null;p.stuck=0;
      }
      if(p.shopDeparture)p.shopDeparture=null;
      else this.drop(p,trip);
      p.activityCooldown=trip.slot.cooldown??9;
    }
    return true;
  };
  ActivityAnchors.prototype.match=function(p){
    if(p.hidden||p.eventOwned||p.blocked||p.shelter||p.photoTime>0||p.meteorEscape)return null;
    var trip=p.activityTrip;
    if(trip?.phase==="dwell"&&p.activity===trip.slot.mode&&this.reserved.get(trip.slot.id)===p.id)
      return {anchor:trip.anchor,slot:trip.slot,mobile:true};
    var fixed=this.index.fixed.get(p.id);
    return fixed&&p.activityAnchor===fixed.anchor.id&&p.mode===fixed.slot.mode?fixed:null;
  };
  // Existing market walks. Match trades to the visible fascia. Keep the tea
  // passage, the cycle rack, two blocked thresholds and the loom delivery
  // counter (7-1-1) free of reservations.
  const SHOP_ROWS=[
    ["rongqiao","rongqiao-market",2304,[
      ["4-0-0","tea"],["4-0-4","store"],["4-0-6","fan"],["4-1-1","fan"],
      ["4-1-3","store"],["4-1-5","tea"],["4-1-7","key"],
      ["5-0-0","noodle"],["5-0-2","barber"],["5-0-4","noodle"],["5-0-6","sew"],
      ["5-1-1","sew"],["5-1-5","fishball"],["5-1-7","tea"]]],
    ["tangxi","tangxi-workshops",2296,[
      ["3-0-0","key"],["3-0-2","ice"],["3-0-4","noodle"],["3-0-6","noodle"],["3-0-8","sew"],
      ["3-1-1","noodle"],["3-1-3","sew"],["4-0-0","tea"],["4-0-2","tea"],["4-0-4","shoe"],
      ["4-0-6","sew"],["4-1-1","sew"],["4-1-3","key"],["4-1-5","store"]]],
    ["loom-court","loom-market-west",2136.2,[
      ["7-0-0","sew"],["7-0-2","sew"],["7-0-4","key"],["8-0-0","noodle"],["8-0-2","key"],["8-0-4","noodle"]]],
    ["loom-court","loom-market-east",2136.2,[
      ["7-1-5","fan"],["7-1-7","store"],["7-2-0","store"],
      ["8-1-1","shoe"],["8-1-5","noodle"],["8-1-7","sew"],["8-2-0","sew"]]],
    ["nancang","nancang-market-through",1669,[
      ["2-0-2","tea"],["2-1-1","fishball"],["3-0-0","barber"],["3-0-2","store"],["3-1-1","noodle"]]],
    ["nancang","nancang-tailor-row",1815.9,[
      ["6-0-0","sew"],["6-0-2","tea"],["6-1-1","fishball"],["7-0-0","barber"],["7-0-2","store"]]],
    ["nancang","nancang-south-row",2042.6,[
      ["11-0-0","sew"],["11-0-2","tea"],["11-1-1","fishball"],["12-0-0","barber"]]],
    // The north and south noodle shops share a fascia, but use different
    // bowls. The opening in the middle remains clear for the school crossing.
    ["shidong-south","shidong-south-market-4",2059.6,[
      ["3-0-0","barber"],["3-0-2","soap"],["3-1-1","fan"],["3-1-3","redBowl"],
      ["4-0-0","blueBowl"],["4-0-2","ginger"],["4-1-1","key"],["4-1-3","egg"]]]
  ];
  const ERRANDS={
    redBowl:["buy","bowl",10.8,[365,1275],"红边的碗，还是给夜班那位？","对，葱花另放，他快下班了。","把空碗带去街西头也行。"],
    blueBowl:["buy","bowl",11.4,[340,1260],"东头又借了咱家几个碗？","三个。蓝边的先还你。","蓝边的给你，装干挑面。"],
    soap:["buy","count",9.4,[415,1160],"要桂花皂还是洗衣皂？","桂花的，给楼上裁缝留一块。","写在纸上了，带花的那块归她。"],
    ginger:["buy","count",9.1,[380,1250],"豆花的姜汁要另装吗？","小瓶就行。隔壁那碗怕辣。","在单子上画了个圈。"],
    egg:["buy","count",10.6,[365,1190],"鸡蛋装满一格，还剩两个。","留给对街煮面的师傅吧。","好，凭这张票取。"],
    tea:["buy","cup",8.6,[350,1100],"奶茶照旧？","少甜，多士切两半。","另一半给看摊的阿姨。"],
    noodle:["buy","bowl",10.2,[390,1280],"两碗面，都要细的吗？","一碗宽的，一碗细的。","碗沿有蓝花的是宽面。"],
    ice:["buy","cup",9.4,[580,1320],"球场那桌还要一杯？","冰块分开装，走过去要化了。","带上这个冰袋。"],
    fishball:["buy","skewer",8.3,[450,1180],"鱼蛋，辣的还是原味？","分两串，小的那串别放辣。","好，红签才是辣的。"],
    store:["buy","count",11.3,[400,1310],"单上还有一包盐。","小袋的，上回一大包都潮了。","换成小袋，别忘了收好。"],
    shoe:["talk","measure",14.7,[505,1150],"右脚后跟又磨偏了？","看这道线，再往里一点。","两只一起留着，明天下午取。"],
    key:["buy","count",9.7,[455,1140],"取件单尾号多少？","七零三，蓝绳的那串。","两把，都在蓝绳上。"],
    fan:["talk","count",12.4,[510,1190],"那台风扇还会唱歌吗？","听，转三圈响一下。","录下来了，回头给师傅听。"],
    barber:["talk","mirror",10.7,[500,1250],"照旧剪这么短？","前面多留一指。","记住了，下一位就到你。"],
    sew:["talk","measure",13.8,[495,1120],"袖口照单子收两指？","举手晾衣还得够得着。","那就只收一指，留点余量。"]
  };
  const RAIN_LINES={
    redBowl:["雨大，换个带盖的红碗？","好，等车的人怕汤洒了。","拎稳这只提篮，碗底烫。"],
    blueBowl:["蓝碗扣紧了，面要拌开吗？","别，等雨小一点再拌。","油纸压在盖子下头。"],
    tea:["下雨了，多士另外包？","对，别让奶茶洇湿了。","杯盖替你扣好了。"],
    ice:["冰袋挂在伞把上？","装杯子里吧，雨大路滑。","盖拧紧了，慢走。"],
    noodle:["雨没停，汤面分开装？","好，汤碗给个盖。","这边压一下，听到响就好了。"]
  };
  const RETURN_LINES={
    redBowl:["他下了夜班还吃得惯吗？","连葱花都拌进去了。","那今天给你多包一小勺。"],
    blueBowl:["上回带去的蓝碗呢？","东头在用，说好今晚送回来。","这两家哪还分得清！"],
    sew:["上次留的袖口还合适吗？","晾衣够得着，再照着改一件。","老样子，收一指。"],
    shoe:["再试试这双，后跟垫平了。","这回两边一样高了。","明天下雨，记得绕开水洼。"],
    fan:["那台风扇还唱歌吗？","不响了，倒是屋里太静了。","那就开着收音机吧。"],
    barber:["前面多留一指，对吧？","还记得啊，这次两边剪短些。","好，给你看看后面。"]
  };
  // A passer-by, or a local who already settled one kind of errand.
  // Without this distinction a shop at a turnaround takes every visit
  // before anyone gets to see the shop opposite.
  const SETTLED={bowl:1,skewer:1,cup:2,count:3,measure:4,mirror:4};
  function villageShops(people){
    const vendors=new Map(),sites=[];
    const streets=new Set(SHOP_ROWS.map(row=>row[1]));
    for(const p of people){
      if(p.mode==="vendor")vendors.set(p.id,p);
      // A customer may return past the same player seconds or minutes
      // later. Apply clearance on the original walks for as long
      // as they use that street, including the turn at either end.
      if(streets.has(p.path?.id))p.shopStreet=p.path;
    }
    for(const [district,route,street,addresses] of SHOP_ROWS)for(const [address,trade] of addresses){
      const stem=district+"-parcel-"+address,id="neighbours-"+stem,keeper=vendors.get(stem+"-vendor");
      if(!keeper)throw Error("Missing shopkeeper "+stem);
      const [mode,gesture,seconds,hours,...lines]=ERRANDS[trade];
      const {x,z,yaw}=keeper.pose,side=Math.sign(Math.cos(yaw)),gateX=x+.28;
      // Stand past the projecting jambs. A tall customer needs a clear
      // sideways first step when someone waits just behind them.
      const pose=[gateX,.3775,z+side*1.50],turn=[gateX,.3775,street-side*1.47];
      const slot={id:id+"/guest",pose,yaw:Math.atan2(x-gateX,z-pose[2]),mode,
        inbound:[turn],outbound:[turn],seconds,cooldown:38};
      const shop={keeper:keeper.id,gesture,lines,trade,returnLines:RETURN_LINES[trade],
        regulars:RETURN_LINES[trade]?new Set():null,staffed:ctx=>
        !keeper.hidden&&!keeper.eventOwned&&keeper.mode==="vendor"&&ctx.onStreet(keeper)&&
        Math.hypot(keeper.pose.x-x,keeper.pose.y-.425,keeper.pose.z-z)<.1};
      const gate={route,pose:[gateX,.3775,street-side*.53],radius:.61,accepts(p,ctx){
        // Turn out of the neighbouring lane only. Leave a genuinely passing
        // cohort and give each shopper a stretch of ordinary walking afterwards.
        if(p.direction!==side||p.blocked||Math.abs(p.pose.x-gateX)>.61||
          (street-p.pose.z)*side<.20)return false;
        const number=Number(p.id.slice(route.length+1));
        const errands=(number+Math.floor(ctx.minute/120))%5;
        if(!shop.supper&&(!errands||errands===SETTLED[gesture]))return false;
        const player=ctx.seatPlayer;
        if(player&&Math.abs(player.y-pose[1])<1&&Math.abs(player.x-gateX)<1.13&&
          (street-player.z)*side>-.35&&(pose[2]-player.z)*side<.96)return false;
        return !shop.talkingToPlayer&&shop.staffed(ctx);
      }};
      const site={id,shop,facilityId:"metro/"+district+"/parcel-"+address+"-steel-countertop",
        group:id,groupCapacity:1,capacity:1,gate,hours,slots:[slot]};
      // Keepers already have a job and a position in this World. They reply
      // to the current visitor but are never credited as new dwell time.
      keeper.shopCounter=id;
      sites.push(site);
    }
    return sites;
  }
  // Each object follows the actual vendor's wrist. Its short draw distance
  // and non-solid material keep the visit out of the static street packet.
  function shopProp(e,gesture,hands,s,rainWrap,trade){
    const [left,right]=hands,[x,y,z]=right;
    if(gesture==="measure"){
      e.beam("ribbon",left,right,.028*s,"warm");
      for(const f of [.25,.50,.75])e.part("tick-"+f,left.map((v,i)=>v+(right[i]-v)*f),[.012,.032,.032],"ink");
    }else if(gesture==="mirror"){
      e.part("handle",[x,y+.053*s,z],[.032,.145,.032],"roof");
      e.ball("mirror",[x,y+.183*s,z],[.088,.104,.017],"silver");
      e.ball("glass",[x,y+.183*s,z+.009],[.075,.090,.014],"blue");
    }else if(gesture==="skewer"){
      e.beam("pick",right,[x,y+.31*s,z],.013,"red");
      for(let j=0;j<3;j++)e.ball("fish-"+j,[x,y+(.099+j*.074)*s,z],[.038,.038,.038],"warm");
    }else if(gesture==="count"){
      e.part("ticket",[x,y+.044*s,z],[.158,.118,.011],"ivory");
      e.part("stamp",[x+.041,y+.063*s,z+.008],[.044,.031,.009],"red");
    }else{
      const bowl=gesture==="bowl",r=bowl?.118:.058,h=bowl?.098:.163;
      e.part(gesture,[x,y+.046,z+r],[2*r,h,2*r],"white",{shape:2,parameter:bowl?.57:.82});
      e.part("rim",[x,y+.046+h*.42,z+r],[2*r+.01,.02,2*r+.01],bowl?(trade==="redBowl"?"red":"blue"):"teal",{shape:2});
      if(rainWrap)e.part("lid",[x,y+.046+h*.54,z+r],[2*r+.018,.022,2*r+.018],"ivory",{shape:2});
      else e.part("broth",[x,y+.046+h*.50,z+r],[1.86*r,.008,1.86*r],"warm",{shape:2});
    }
  }
  // The last bowl changes hands once. Both bites and the empty dish
  // use the visit clock, so an off-camera diner keeps the same schedule.
  function eatNoodles(b,Emitter,site,pose,s,progress,still,distance){
    const phase=Math.min(1,(progress-.5)*2);
    const bite=still?.35:Math.sin(Math.PI*2*phase)**2;
    const left=[-.066*s,(1.125+.142*bite)*s,.302*s];
    const tip=[(-.053+.055*bite)*s,(1.22+.348*bite)*s,(.304-.18*bite)*s];
    const right=[tip[0]+.187*s,tip[1]+(.104-.077*bite)*s,tip[2]+.047*s];
    pose.handTargets=[left,right];
    pose.lookPitch=.18-.09*bite;
    if(distance>=19)return;
    b.site(site.id,"街坊吃面",pose.x,pose.z,"一碗留给夜归的人",()=>{
      const e=new Emitter(b,pose),x=left[0],y=left[1]+.057*s,z=left[2];
      const rim=site.shop.trade==="redBowl"?"red":"blue";
      e.part("bowl",[x,y,z],[.14*s,.103*s,.14*s],"white",{shape:2,parameter:1.72});
      e.part("rim",[x,y+.05*s,z],[.251*s,.017*s,.251*s],rim,{shape:2});
      if(phase<.86)e.part("noodles",[x,y+.062*s,z],[(.212-.16*phase)*s,.009*s,(.212-.16*phase)*s],"warm",{shape:2});
      for(const j of [-1,1]){
        e.beam("stick-"+j,[tip[0],tip[1],tip[2]+j*.007*s],
          [right[0]+.031*s,right[1],right[2]+j*.015*s],.012*s,"ivory");
        if(bite>.11&&phase<.86)e.beam("strand-"+j,[tip[0],tip[1],tip[2]+j*.005*s],
          [tip[0]-.014*s,tip[1]-.13*bite*s,tip[2]+j*.015*s],.009*s,"warm");
      }
    });
  }
  ActivityAnchors.prototype.shopChat=function(p,pose,mode,b,Emitter,events,audio,distance,still,gear){
    const host=!!p.shopCounter;
    const site=host?this.index.anchors.get(p.shopCounter):p.activityTrip?.anchor;
    if(!site?.shop)return false;
    const guest=this.active.get(this.reserved.get(site.slots[0].id)),trip=guest?.activityTrip;
    if(trip?.phase!=="dwell"||trip.anchor!==site||guest.blocked||guest.hidden||guest.eventOwned||
        mode!==(host?"vendor":trip.slot.mode))return false;
    const {gesture,trade}=site.shop,lines=trip.lines,progress=trip.seconds/trip.slot.seconds;
    const eating=trip.supper&&progress>=.5;
    const turn=trip.supper?(progress<.18?0:progress<.38?1:2):(progress<.32?0:progress<.67?1:2);
    const speaking=!eating&&host===(turn!==1);
    // The shopkeeper shows the item, listens, then raises it to confirm.
    // The visitor keeps a carrying hand free while pointing or measuring.
    const s=p.profile.height/1.77,beat=still?0:Math.sin(trip.seconds*4.8);
    const offer=still?.58:Math.sin(Math.PI*progress)**2;
    const lift=speaking?.1+.034*beat:0;
    pose.lookPitch=(speaking?.045:.105)+.026*beat;
    pose.lookYaw=host?Math.sign(Math.cos(pose.yaw))*.2:0;
    const hand=(x,y,z)=>[x*s,y*s,z*s];
    if(eating){
      if(!host&&gear!=="umbrella")eatNoodles(b,Emitter,site,pose,s,progress,still,distance);
      return true;
    }
    if(host){
      const span=gesture==="measure"?.17+.165*offer:.165;
      pose.handTargets=[hand(-span,1.11+lift,.31),hand(span,1.11+lift,.31+.105*offer)];
      if(gear!=="umbrella"&&distance<19)b.site(site.id,"街坊看货",pose.x,pose.z,lines[turn],()=>{
        shopProp(new Emitter(b,pose),gesture,pose.handTargets,s,trip.rainWrap,trade);
      });
    }else{
      const show=trade==="barber"&&speaking;
      pose.handTargets=[null,show?hand(.15,1.65,.16):hand(.20,1.03+lift,.26+.19*offer)];
    }
    if(speaking&&distance<10){
      const {x,y,z}=pose;
      const label=(host?"店主":"街坊")+"「"+lines[turn]+"」";
      events.push({id:site.id,kind:"street-life",phase:"shop-chat",label,speaker:p.id,turn,x,y:y+1.4*s,z,range:5.5});
      audio.push({id:p.id,kind:"voice",x,y:y+1.36*s,z,gain:.23,pitch:p.profile.child?1.4:p.profile.elder?.85:1,radius:7});
    }
    return true;
  };
  // Each inlet branches from one of the two *existing* shop walks. One
  // customer uses its swept aisle at a time. The two people sitting at the
  // board are opponents, never applicants for an artificial guest score.
  function riverVisits(coves){
    var people=[],sites=[];
    var shifts={buns:[315,1035],ticket:[350,1240],fish:[300,950],
      chess:[360,1320],coffee:[360,1245],fruit:[330,1255]};
    coves.forEach(function(c,index){
      var slots=[],x=c.x,z=c.z,id=c.id,chess=c.key==="chess";
      function duty(role,dx,dz,yaw,mode,profile){
        var fixed=id+"-"+role,pose=[x+dx,.43,z+dz];
        slots.push({id:id+"/"+role,fixed,pose,mode,yaw});
        people.push({id:fixed,anchor:id,x:pose[0],y:pose[1],z:pose[2],yaw,mode,profile});
      }
      if(chess){
        duty("west",-1.22,0,Math.PI/2,"sit",7);
        duty("east",1.22,0,-Math.PI/2,"sit",17);
      }else duty("keeper",.83,-1.13,-.43,"talk",[19,12,4,0,15,10][index]);
      slots.push({id:id+"/guest",pose:[x-(chess?0:.30),.43,z+1.34],
        yaw:chess?Math.PI:Math.PI-.43,mode:chess?"talk":"buy",
        seconds:[8.3,6.4,8.7,14.2,10.2,7.1][index],
        inbound:[[x+.96,.43,1098.38],[x+.96,.43,z+2.54]],
        outbound:[[x-.96,.43,z+2.54],[x-.96,.43,1098.38]]});
      var route=x< -530?"oldtown-river-shops":"oldtown-river-east";
      sites.push({id,facilityId:"metro/"+id+"/counter",group:id,groupCapacity:1,
        gate:{route,pose:[x,.43,1100],radius:1.24,northOnly:true},
        hours:shifts[c.key],capacity:slots.length,slots});
    });
    return {sites,people};
  }
  // Six storefront notes, one hand bell. Each storefront lights one note
  // of the phrase; the final shop plays it back in the order you walked.
  // Everything runs on the simulation clock (pause freezes the sweep).
  var RIVER_TONES={
    buns:["掀笼",1.40,.75,"笼盖一开，白汽里有人抢着加单。"],
    ticket:["剪票",1.16,.84,"咔嚓！船票多了个小月牙。"],
    fish:["拨秤",1.32,.94,"这条鱼自己跳上了秤。"],
    chess:["落子",1.50,1.12,"「点得好！这步可不能悔。」"],
    coffee:["接杯",1.24,1.26,"接住了，奶泡刚到杯口。"],
    fruit:["颠橙",1.06,1.50,"三个橙子跳了个满分。"]
  };
  function RiverChime(coves){
    var self=this;
    this.notes=new Map();this.order=[];this.time=0;this.turn=null;this.serial=0;
    this.mission={targets:[],nodes:{}};
    for(const c of coves){
      // Aim at the instrument, above the coffee nozzle rather than
      // through it. The chessboard has no counter-height machine.
      const id="river-chime-"+c.key;
      const zone=c.key==="chess"?{x:c.x,y:2.07,z:c.z+.48}:{x:c.x,y:2.32,z:c.z+.68};
      const [verb,beat,pitch,reply]=RIVER_TONES[c.key];
      this.notes.set(id,{c,id,zone,verb,beat,pitch,reply});
      this.mission.targets.push({id,kind:"object",objectId:"metro/"+c.id+"/counter",
        speaker:c.name,zone,requiresSight:true,reach:2.44,entry:id,
        get label(){return self.status(id).prompt;}});
      this.mission.nodes[id]={text:"指针进青灯时再敲一下。",choices:[{id:"close",label:"松手"}]};
    }
  }
  RiverChime.prototype.tick=function(time,observer){
    this.time=time;
    var t=this.turn;if(!t)return;
    var q=this.notes.get(t.id).zone;
    if(time<t.time||time-t.time>(t.outcome?3.8:6.8)||
        (observer&&Math.hypot(observer[0]-q.x,observer[1]-q.y,observer[2]-q.z)>5))
      this.turn=null;
  };
  RiverChime.prototype.status=function(id){
    var note=this.notes.get(id),t=this.turn?.id===id?this.turn:null;
    var elapsed=t?this.time-t.time:0;
    // Triangle sweep: linear across the strike zone. A low frame-rate
    // device gets the same 0.66 s-wide window as a high frame-rate one.
    var offset=1-Math.abs((elapsed/note.beat)%4-2);
    var window=.33/note.beat,inside=Math.abs(offset)<=window;
    var phase=!t?"idle":t.outcome||(inside?"strike":"sweep");
    var count=this.order.length+"/"+this.notes.size,stamped=this.order.includes(id);
    var prompt=phase==="sweep"?"等青灯再敲":phase==="strike"?"现在！"+note.verb:
      phase==="miss"?"错拍 · 再试":phase==="chorus"?"六声齐了 · 听合奏":
      phase==="hit"?"正中 · "+count:(stamped?"重奏":"试拍")+" · "+note.verb;
    var label=phase==="sweep"?"指针进青灯时再敲一下。":phase==="strike"?note.verb+"！":
      phase==="chorus"?"六声过江 · 这串旋律照你走过的顺序演奏。":
      phase==="hit"?note.reply:phase==="miss"?"差半拍，听铃再试。":
      "六声过江 · "+note.c.name+" "+count;
    return {phase,prompt,label,stamped,elapsed,offset,window};
  };
  RiverChime.prototype.play=function(id,time){
    if(!this.notes.has(id))return false;
    this.tick(time);
    var t=this.turn;
    if(t?.id===id&&time-t.time<(t.outcome==="chorus"?1.65:t.outcome ? .55 : .18))return true;
    if(!t||t.id!==id||t.outcome){
      this.turn={id,time,event:++this.serial};return true;
    }
    var outcome="miss";
    if(this.status(id).phase==="strike"){
      if(!this.order.includes(id))this.order.push(id);
      outcome=this.order.length===this.notes.size?"chorus":"hit";
    }
    this.turn={id,time,outcome,event:++this.serial};
    return true;
  };
  function chimeProps(b,c,win,elapsed,still){
    var bounce=win&&!still?Math.sin(Math.PI*Math.min(1,elapsed/.78)):0;
    var art={solid:false,material:22};
    if(c.key==="chess"){
      if(win)b.cylinder("last-move",0,1.22+.34*bounce,0,.059,.05,.059,"gold",art);
    }else if(c.key==="buns"||c.key==="coffee"){
      var steam=c.key==="buns",x=steam?.72:-.51,top=steam?2.03:1.65;
      if(steam)b.cylinder("lid",x,top+.34*bounce,0,.316,.042,.316,"warm",art);
      else if(win)b.cylinder("foam",x,top+.012,.2,.076,.02,.076,"white",art);
      if(!still)for(var i=0;i<(win?8:3);i++){
        var f=(elapsed*1.12+i*.373)%1,r=.027+f*.022;
        b.ball("steam-"+i,x+Math.sin(f*4+i)*.09,top+.05+f*.53,steam?.14:.23,r,r*1.64,r,"ivory",art);
      }
    }else if(win&&c.key==="ticket"){
      b.part("ticket",-.68,1.75+.26*bounce,.28,.32,.14,.018,"ivory",art);
      b.part("punch",-.56,1.75+.26*bounce,.29,.038,.076,.01,"red",art);
    }else if(win&&c.key==="fish"){
      b.ball("catch",0,1.87+.41*bounce,.04,.25,.08,.068,"teal",art);
      b.part("fin",-.23,1.88+.41*bounce,.04,.09,.16,.024,"blue",art);
    }else if(win&&c.key==="fruit"){
      for(var k=-1;k<=1;k++)b.ball("orange-"+k,k*.4,1.894+(.35+k*.11)*bounce,.13,.117,.12,.119,"gold",art);
    }
  }
  RiverChime.prototype.draw=function(b,audio,events,eye,still){
    var self=this;
    for(const note of this.notes.values()){
      const {id,c,zone}=note,d=Math.hypot(eye[0]-zone.x,eye[1]-zone.y,eye[2]-zone.z);
      if(d>29)continue;
      const s=this.status(id),lit=s.phase==="strike",playing=lit||s.phase==="sweep";
      const win=s.phase==="hit"||s.phase==="chorus";
      // The travel rail is mounted under the awning or on the umbrella
      // mast. It lives in the scene, never under a web modal or HUD mask.
      b.site(id,c.name,c.x,c.z,"六声过江",function(){
        var chess=c.key==="chess",z=chess?-.764:.50,y=chess?1.72:2.35;
        var off={solid:false,material:21},bulb={solid:false,material:6,emission:2.42};
        if(!chess)for(var side of [-1,1])b.part("chain-"+side,side*.65,2.655,z,.031,.58,.032,"roof",off);
        b.part("track",0,y,z,1.68,.208,.08,"roof",off);
        var i=0;
        for(var key of self.notes.keys()){
          var held=self.order.includes(key);
          b.part("key-"+i,(i-2.5)*.256,y-.053,z+.046,.197,.032,.023,held?"gold":"stone",held?bulb:off);i++;
        }
        b.part("strike-zone",0,y+.037,z+.046,1.48*s.window,.093,.024,
          lit||win?[.07,1,.87]:s.phase==="miss"?"red":"teal",lit||win?bulb:off);
        if(playing&&!still)b.part("pointer",s.offset*.74,y+.036,z+.07,.044,.158,.03,"white",bulb);
        chimeProps(b,c,win,win?s.elapsed:self.time,still);
      });
      if(d>13)continue;
      events.push({id,kind:"street-life",...zone,range:13,phase:s.phase,label:s.label,
        collected:this.order.length,stamped:s.stamped});
      if(s.phase==="idle")continue;
      var t=this.turn,chorus=s.phase==="chorus",beat=Math.floor(s.elapsed/.24);
      if(chorus?beat>=this.order.length:!lit&&s.elapsed>.24)continue;
      var ring=chorus?this.notes.get(this.order[beat]):note;
      var event=8*t.event+(chorus?beat:lit?1+Math.floor(s.elapsed/(note.beat*2)):0);
      audio.unshift({id,kind:lit||win?"browse-bell":"trail-stamp",...zone,radius:13,
        oneShot:true,event,pitch:ring.pitch,gain:lit||win ? .42 : .29});
    }
  };
  // A two-sided wind sign: only somebody approaching its painted face
  // turns in. Own the sign per world, never mutate the shared parcel plan.
  function WindMenu(site){
    this.site=site;this.face=0;this.phase="idle";this.served=0;
    this.ring=-Infinity;this.turn=-Infinity;this.from=0;
    var spur=site.at(2.01,0),slot={id:site.id+"-seat",pose:site.at(1.32,0),mode:"buy",
      yaw:site.yaw-Math.PI/2,seconds:4,inbound:[spur],outbound:[spur]};
    this.anchor={id:site.id,facilityId:site.facilityId,group:site.id,capacity:1,groupCapacity:1,
      gate:{route:site.route,pose:site.at(2.8,0),radius:1.28,
        accepts:p=>this.face!==0&&p.direction===-this.face&&this.side(p.pose)===this.face},slots:[slot]};
  }
  WindMenu.prototype.side=function(p){
    var {zone,yaw}=this.site;
    return (p.x-zone.x)*Math.sin(yaw)+(p.z-zone.z)*Math.cos(yaw)>=0?1:-1;
  };
  WindMenu.prototype.flip=function(eye,time){
    if(this.phase!=="idle")return false;
    var face=this.side(eye);
    if(face===this.face)return false;
    this.from=this.angle(time);this.face=face;this.turn=time;
    return true;
  };
  WindMenu.prototype.angle=function(time){
    var target=this.face<0?Math.PI:0;
    return target+(this.from-target)*Math.max(0,1-(time-this.turn)/.27)**2;
  };
  WindMenu.prototype.update=function(anchors,time){
    var trip=anchors.active.get(this.site.route+"-0")?.activityTrip;
    if(trip?.phase==="return"&&this.face&&trip.seconds+1e-8>=trip.slot.seconds){
      this.ring=time;this.served++;this.face=0;this.turn=-Infinity;
    }
    this.phase=trip?.phase||"idle";
  };
  WindMenu.prototype.draw=function(b,audio,events,camera,time,reducedMotion){
    var s=this.site,q=s.zone,d=Math.hypot(camera[0]-q.x,camera[1]-q.y,camera[2]-q.z);
    if(d>42)return;
    var ready=this.face!==0,dwell=this.phase==="dwell";
    var yaw=s.yaw+this.angle(reducedMotion?Infinity:time);
    b.site(s.id,"风碗里",0,0,"朝哪头开张，就只招呼哪头来的人。",function(){
      function paint(id,x,y,z,w,h,depth,tint,roll=0){
        b.part(id,q.x+x*Math.cos(yaw)+z*Math.sin(yaw),q.y+y,q.z-x*Math.sin(yaw)+z*Math.cos(yaw),
          w,h,depth,tint,{yaw,roll,material:6,solid:false,emission:.62});
      }
      paint("enamel",0,0,0,.72,.55,.068,ready?"teal":"brick");
      for(var side of [-1,1]){
        if(side>0&&ready){
          paint("bowl",0,-.075,.044,.32,.105,.023,"white");
          paint("rim",0,.004,.044,.44,.052,.023,"warm");
          for(var i=-1;i<=1;i++)paint("steam-"+i,i*.112,.124,.044,.033,.132,.023,"warm",-.27);
        }else for(var slash of [-1,1])paint("closed-"+side+"-"+slash,0,0,side*.044,.43,.053,.023,"warm",slash*.77);
      }
      var [x,,z]=s.at(.51,-.07);
      if(dwell){
        b.cylinder("soup",x,1.36,z,.151,.14,.151,"ivory",{parameter:.64,solid:false});
        b.cylinder("broth",x,1.43,z,.14,.012,.14,"warm",{solid:false});
      }
      if(d>15||reducedMotion)return;
      for(var j=0;j<4;j++){
        var t=(time*.65+j*.25)%1,p=s.at(.34+.07*Math.sin(t*6),.43+t*.1);
        b.ball("simmer-"+j,p[0],1.59+t*.57,p[2],.04,.072,.04,"ivory",{solid:false});
      }
    });
    if(d>12)return;
    var label=dwell?"「加葱，照旧。」":this.phase==="approach"?"「等等！这边还有一碗！」":
      time-this.ring<3?"空碗归位，再换一头试试。":ready?"汤牌朝"+(this.face>0?"南":"北")+"，只等迎面来的人。":"站在想招呼的那头，扳一下汤牌。";
    events.push({id:s.id,kind:"street-life",phase:this.phase,...q,label,range:12,face:this.face,served:this.served});
    if(time-this.ring<.38)audio.unshift({id:s.id,kind:"browse-bell",...q,radius:12,pitch:1.12,gain:.38,oneShot:true,event:this.served});
  };
  // A report observes actual poses and IDs over time. A 2.99-second pause,
  // obstructed approach, label without a resident or duplicated actor cannot
  // create purposeful seconds. No unsupported "city-wide" coverage flag.
  function ActivitySample(anchors,{bounds,layer=[-Infinity,Infinity],minDwell=3,clear}={}){
    if(!Array.isArray(bounds)||bounds.length!==4||!bounds.every(Number.isFinite)||bounds[0]>=bounds[2]||bounds[1]>=bounds[3]||
      !Array.isArray(layer)||layer.length!==2||!(layer[0]<layer[1])||!(minDwell>=3)||typeof clear!=="function")throw new Error("Activity audit needs a bounded region and native clearance");
    this.anchors=anchors;this.bounds=bounds.slice();this.layer=layer.slice();this.minDwell=minDwell;this.clear=clear;
    this.active=new Map();this.unique=new Set();this.visitors=new Set();this.byAnchor=new Map();
    this.total=0;this.fixedTime=0;this.mobileTime=0;this.elapsed=0;this.skipped=0;this.last=null;
  }
  ActivitySample.prototype.observe=function(people,time){
    if(!Number.isFinite(time)||time<0||this.last!=null&&time<this.last)
      throw new Error("Activity audit requires monotonic simulation time");
    if(this.last==null){this.last=time;return;}
    var dt=time-this.last;this.last=time;
    if(dt===0)return; // paused redraw is not real residence time
    if(dt>.15){this.active.clear();this.skipped+=dt;return;}
    var region=this.bounds,keep=new Set(),seen=new Set();
    var locals=[];
    for(var p of people){
      var pose=p.pose;
      if(!p.id||p.hidden||p.eventOwned||!pose||
          !Number.isFinite(pose.x)||!Number.isFinite(pose.y)||!Number.isFinite(pose.z)||
          pose.y<this.layer[0]||pose.y>this.layer[1]||pose.x<region[0]||pose.z<region[1]||pose.x>region[2]||pose.z>region[3])continue;
      if(seen.has(p.id))throw new Error("Duplicate observed resident "+p.id);
      seen.add(p.id);locals.push(p);
    }
    this.elapsed+=dt;
    for(var p of locals){
      this.total+=dt;this.unique.add(p.id);
      var record=this.anchors.match(p),pose=p.pose;
      if(!record||xyDistance(pose,record.slot.pose)>.18||Math.abs(pose.y-record.slot.pose[1])>.10||
        Math.abs((p.path?p.movingSpeed:p.shiftSpeed)||0)>.08||!this.clear(p,record,locals))continue;
      keep.add(p.id);
      var key=record.slot.id,row=this.active.get(p.id);
      if(!row||row.key!==key){row={key,seconds:0,credited:0};this.active.set(p.id,row);}
      row.seconds+=dt;
      if(row.seconds+1e-8<this.minDwell)continue;
      var credit=row.seconds-row.credited;row.credited=row.seconds;
      if(record.mobile){this.mobileTime+=credit;this.visitors.add(p.id);}
      else this.fixedTime+=credit;
      var id=record.anchor.id;
      this.byAnchor.set(id,(this.byAnchor.get(id)||0)+credit);
    }
    for(var id of this.active.keys())if(!keep.has(id))this.active.delete(id);
  };
  ActivitySample.prototype.report=function(){
    var purposeful=this.fixedTime+this.mobileTime;
    return {coverage:"partial",elapsed:this.elapsed,skippedSeconds:this.skipped,uniqueResidents:this.unique.size,mobileResidents:this.visitors.size,
      personSeconds:this.total,purposefulSeconds:purposeful,fixedSeconds:this.fixedTime,mobileSeconds:this.mobileTime,
      scopedShare:this.total?purposeful/this.total:null,byAnchor:Object.fromEntries(this.byAnchor)};
  };

  return Object.freeze({RiverChime:RiverChime,riverVisits:riverVisits,villageShops,loadRegulars,saveRegulars,readTape,fileTape,readRubbing,fileRubbing,playerInWay,WindMenu:WindMenu,ActivityAnchors:ActivityAnchors,ActivitySample:ActivitySample,WINDOWS:Object.freeze(WINDOWS),WALKS:Object.freeze(WALKS),SPAWNS:Object.freeze(SPAWNS)});
});
