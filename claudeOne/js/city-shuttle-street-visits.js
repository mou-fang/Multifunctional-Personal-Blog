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
  function ActivityAnchors(sites){
    this.index=anchorIndex(sites);
    this.reserved=new Map();
    this.active=new Map();
    this.cursor=0;
  }
  ActivityAnchors.prototype.drop=function(p,trip,external){
    if(this.reserved.get(trip.slot.id)===p.id)this.reserved.delete(trip.slot.id);
    this.index.groups.get(trip.anchor.group).holders.delete(p.id);
    this.active.delete(p.id);
    p.activityTrip=null;
    if(p.activity===trip.slot.mode)p.activity=null;
    if(!external)p.blocked=false;
  };
  ActivityAnchors.prototype.begin=function(p,context){
    var list=this.index.gateByRoute.get(p.path?.id);
    if(!list||!context.enabled||!p.pose||p.mode!=="walk"||p.eventOwned||p.hidden||
        p.shelter||p.photoTime>0||p.waiting>0||p.meteorEscape||p.activityCooldown>0)return null;
    for(var i=0;i<list.length;i++){
      var option=list[(this.cursor+i)%list.length],a=option.anchor,s=option.slot;
      var clock=context.minute;
      if(a.hours&&(!Number.isFinite(clock)||clock<a.hours[0]||clock>=a.hours[1]))continue;
      var g=this.index.groups.get(a.group);
      if(g.holders.size>=g.capacity||this.reserved.has(s.id)||
          (a.gate.accepts&&!a.gate.accepts(p))||
          xyDistance(p.pose,a.gate.pose)>a.gate.radius||
          Math.abs(p.pose.y-a.gate.pose[1])>.17||
          (a.gate.northOnly&&p.pose.z>a.gate.pose[2]))continue;
      this.cursor=(this.cursor+i+1)%list.length;
      this.reserved.set(s.id,p.id);g.holders.add(p.id);
      var trip={anchor:a,slot:s,entry:[p.pose.x,p.pose.y,p.pose.z],route:p.path.id,
        phase:"approach",points:s.inbound.concat([s.pose]),index:0,blocked:0,seconds:0};
      p.activityTrip=trip;
      this.active.set(p.id,p);
      return trip;
    }
    return null;
  };
  ActivityAnchors.prototype.sweep=function(people){
    for(var p of this.active.values())if(!people.includes(p)||p.hidden||p.eventOwned||!p.activityTrip||p.path?.id!==p.activityTrip.route){
      if(p.activityTrip)this.drop(p,p.activityTrip,true);
      else{
        // A higher-priority world event may clear the route itself. Release
        // its leases, never put that person back at an out-of-date waypoint.
        this.active.delete(p.id);
        for(var [s,id] of this.reserved)if(id===p.id)this.reserved.delete(s);
        for(var g of this.index.groups.values())g.holders.delete(p.id);
      }
    }
  };
  ActivityAnchors.prototype.step=function(p,dt,context){
    var trip=p.activityTrip;
    if(!(dt>0)||dt>.12||!context.placement)return Boolean(trip);
    if(!trip){
      if(!this.index.gateByRoute.has(p.path?.id))return false;
      if(p.activityCooldown>0)p.activityCooldown=Math.max(0,p.activityCooldown-dt);
      trip=this.begin(p,context);
      if(!trip)return false;
    }
    if(trip.phase==="dwell"){
      var yaw=trip.slot.yaw;
      p.yaw+=wrapAngle(yaw-p.yaw)*Math.min(1,dt*8);
      p.activity=trip.slot.mode;
      p.movingSpeed=0;p.blocked=false;
      if(!context.interrupt){
        trip.seconds+=dt;
        if(trip.seconds+1e-8<trip.slot.seconds)return true;
      }
      trip.phase="return";p.activity=null;
      trip.points=trip.slot.outbound.concat([trip.entry]);trip.index=0;trip.blocked=0;
    }
    if(trip.phase==="approach"&&(context.interrupt||trip.blocked>3.2)){
      // Back out along the branch already walked, not a chord through the shop.
      trip.phase="return";p.activity=null;
      trip.points=trip.points.slice(0,trip.index).reverse().concat([trip.entry]);trip.index=0;trip.blocked=0;
    }
    var target=trip.points[trip.index],pose=p.pose;
    var dx=target[0]-pose.x,dz=target[2]-pose.z,dist=Math.hypot(dx,dz),speed=Math.max(.78,Math.min(1.42,p.speed));
    var move=Math.min(dist,speed*dt),t=dist?move/dist:1;
    var next=context.placement(p,{x:pose.x+dx*t,y:pose.y+(target[1]-pose.y)*t,z:pose.z+dz*t});
    if(!next||!context.free(p,next)){
      trip.blocked+=dt;p.movingSpeed=0;p.blocked=true;
      return true;
    }
    trip.blocked=0;p.blocked=false;
    if(dist>.012)p.yaw+=wrapAngle(Math.atan2(dx,dz)-p.yaw)*Math.min(1,dt*9);
    next.yaw=p.yaw;
    p.travel=(p.travel||0)+move;p.movingSpeed=move/dt;context.occupy(p,next);
    if(t!==1)return true;
    trip.index++;
    if(trip.index<trip.points.length)return true;
    if(trip.phase==="approach"){
      trip.phase="dwell";p.activity=trip.slot.mode;p.movingSpeed=0;
    }else{
      this.drop(p,trip);
      p.activityCooldown=9;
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

  return Object.freeze({WindMenu:WindMenu,ActivityAnchors:ActivityAnchors,ActivitySample:ActivitySample,WINDOWS:Object.freeze(WINDOWS),WALKS:Object.freeze(WALKS),SPAWNS:Object.freeze(SPAWNS)});
});
