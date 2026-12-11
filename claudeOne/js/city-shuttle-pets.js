/* Neighbourhood pet walks and the boardwalk's human-walking demonstration. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-streets.js"):root.CityShuttleStreets,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-dog-models.js"):root.CityShuttleDogModels,
    node?require("./city-shuttle-pet-sites.js"):root.CityShuttlePetSites);
  if(node)module.exports=api;
  if(root)root.CityShuttlePets=api;
})(typeof window!=="undefined"?window:globalThis,function(S,A,D,Sites){
  "use strict";
  var TAU=Math.PI*2,PI=Math.PI,CLUB=Sites.CLUB;
  var HUMAN_LABELS={idle:"宣传摊准备中",queue:"排队领取养人守则",rules:"核验牵引带与守则",walk:"人形狗带人散步",
    herbs:"嗅闻迷迭香 · 路人驻足",return:"带人散步回摊",checkin:"归还演示牵引带",complete:"示范散步结束"};
  var WALK_LABELS={walk:"沿步道遛狗",yield:"停步让行",sniff:"停下闻气味",drink:"低头喝水"};
  var LEAD={...A.PROFILES[2],height:1.86,id:"dog-steward-guest",skin:[.72,.53,.35],hair:[.68,.45,.27],
    tailored:true,hat:null,bag:false,top:[.26,.34,.49],bottom:[.25,.29,.34],shoes:[.68,.61,.50],
    clubCrest:[.75,.63,.33],species:"canine",headModel:D.uprightHead};
  var GUEST={...A.PROFILES[12],bag:false,hat:null,worn:true,top:[.65,.56,.34],bottom:[.33,.36,.35]};
  var STEWARD={...A.PROFILES[11],tailored:true,top:[.33,.50,.47],bottom:[.30,.34,.33]};
  var WATCHERS=[A.PROFILES[18],A.PROFILES[7]];
  var DEMO_STRAP=[.78,.38,.20];

  function mix(a,b,t){return a+(b-a)*t;}
  function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
  function ease(t){t=clamp(t,0,1);return t*t*(3-2*t);}
  function angle(a,b){return ((a-b+3*PI)%TAU)-PI;}
  function facing(a,b){return Math.atan2(b.x-a.x,b.z-a.z);}
  function distance(a,b){return Math.hypot(a.x-b.x,a.z-b.z);}
  function toPose(x,z,yaw,hint,ground){
    var y=ground?.(x,z,hint+.65);
    return {x:x,y:Number.isFinite(y)?y:hint,z:z,yaw:yaw};
  }
  function hand(pose,profile,side,target,base){
    var goal=facing(pose,target),turn=angle(goal,pose.yaw),scale=profile.height/1.77;
    return [(side*.233+Math.sin(turn)*.088)*scale,base*scale,(.189+Math.cos(turn)*.165)*scale];
  }
  function cord(a,b,slack){
    var span=Math.hypot(...a.map(function(v,i){return v-b[i];}));
    var sag=clamp((slack-span)*.30,.022,.25);
    return Array.from({length:9},function(_,i){
      var t=i/8;
      return [mix(a[0],b[0],t),mix(a[1],b[1],t)-sag*4*t*(1-t),mix(a[2],b[2],t)];
    });
  }
  function solidPath(p,profile,clear){
    if(!clear)return true;
    var s=profile.height/1.77;
    return clear(p.x,p.y+.58*s,p.z,.365*s)&&clear(p.x,p.y+1.09*s,p.z,.387*s)
      &&clear(p.x,p.y+1.55*s,p.z,.241*s);
  }
  function ropeClear(points,clear){
    return !clear||points.every(function(p,i){return i===0||clear(p[0],p[1],p[2],.021);});
  }
  function nearRope(pose,points,radius){
    if(!points.length)return false;
    for(var i=1;i<points.length;i++){
      var a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[2]-a[2],l2=dx*dx+dz*dz;
      var t=clamp(((pose.x-a[0])*dx+(pose.z-a[2])*dz)/Math.max(.0001,l2),0,1);
      if(Math.abs(pose.y+.72-mix(a[1],b[1],t))<.63
        &&(a[0]+t*dx-pose.x)**2+(a[2]+t*dz-pose.z)**2<(radius+.095)**2)return true;
    }
    return false;
  }
  function within(p,q,r){return Math.abs(p.x-q.x)<r&&Math.abs(p.z-q.z)<r&&Math.abs(p.y-q.y)<1.12
    &&(p.x-q.x)**2+(p.z-q.z)**2<r*r;}
  function blocked(occupants,rope,pose,radius){
    return occupants.some(function(actor){return within(pose,actor.pose,radius+actor.radius+.10);})
      ||nearRope(pose,rope,radius);
  }
  function lobe(pose,profile){return {pose:pose,radius:profile.height/1.77*.42};}
  function dogLobes(dog){
    var data=D.DOGS[dog.model],span=data.front*.9;
    return [-span,span].map(function(offset){
      return {pose:{x:dog.pose.x+Math.sin(dog.pose.yaw)*offset,y:dog.pose.y,z:dog.pose.z+Math.cos(dog.pose.yaw)*offset},radius:data.width+.085};
    });
  }
  function pairSpace(state,clear,crowd){
    var dog=state.dog,form=D.DOGS[dog.model];
    var room=solidPath(state.handler.pose,state.handler.profile,clear)&&ropeClear(state.rope,clear);
    if(!room)return false;
    for(var body of state.occupants.slice(1)){
      var p=body.pose;
      if(clear&&!clear(p.x,p.y+form.shoulder*.95,p.z,form.width+.045))return false;
    }
    return !crowd.some(function(p){return blocked(state.occupants,state.rope,p.pose,.39);});
  }
  function groundPoint(route,dist,side,ground){
    var p=S.sample(route,dist),a=S.sample(route,dist-.37),c=S.sample(route,dist+.37),yaw=facing(a,c);
    return toPose(p.x+Math.cos(yaw)*side,p.z-Math.sin(yaw)*side,yaw,p.y,ground);
  }
  function petProfile(walk){
    var base=A.PROFILES[walk.profile];
    return walk.model==="shiba"?{...base,bag:false,hat:null,tailored:true,watch:true,top:[.73,.70,.56],bottom:[.37,.41,.44]}:
      {...base,bag:false,hat:null,worn:true,top:[.36,.49,.47],bottom:[.29,.32,.32]};
  }
  function Walk(walk){
    this.layout=walk;this.profile=petProfile(walk);
    var points=walk.points.map(function(p){return [p[0],walk.floor,p[1]];});
    var route={points:points.concat([points[0]])};route._path=S.segments(route);
    this.route=route;this.length=route._path.length;this.distance=walk.start;this.cycle=0;
    this.markers=[{distance:route._path.segments[walk.sniff].start,action:"sniff",seconds:4.2},
      {distance:route._path.segments[walk.drink].start,action:"drink",seconds:6.0}];
    this.next=this.markers.findIndex(function(mark){return mark.distance>=walk.start;});
    if(this.next<0)this.next=0;
    this.stop=null;this.time=0;this.state=this.place(walk.start,null,0,"walk",0,0);
  }
  Walk.prototype.place=function(dist,ground,inspect,action,age,dt){
    var walk=this.layout,prev=this.state,dogPose=groundPoint(this.route,dist,0,ground),
      personPose=groundPoint(this.route,dist-walk.lead,walk.side,ground),profile=this.profile;
    var target;
    if(action==="drink"){
      target=[walk.bowl[0],walk.bowl[1]+.018,walk.bowl[2]];
    }else if(action==="sniff"){
      target=D.world(dogPose,[-.10,.059,walk.model==="shiba"?.60:.53]);
      var groundY=ground?.(target[0],target[2],dogPose.y+.32);
      if(Number.isFinite(groundY)&&Math.abs(groundY-dogPose.y)<.25)target[1]=groundY+.059;
    }
    if(action==="sniff"){
      var look=Math.atan2(target[0]-dogPose.x,target[2]-dogPose.z);
      dogPose.yaw+=clamp(angle(look,dogPose.yaw),-.74,.74)*inspect;
    }
    var travel=dt&&prev?distance(dogPose,prev.dog.pose):0,steps=dt&&prev?distance(personPose,prev.handler.pose):0;
    var dog={model:walk.model,id:walk.id,pose:dogPose,action:action,inspect:inspect,target:target,
      travel:(prev?.dog.travel||0)+travel,speed:dt?travel/dt:0,age:age,bark:action==="sniff"&&age>2.65&&age<2.87};
    personPose.lookYaw=clamp(angle(facing(personPose,dogPose),personPose.yaw),-.68,.68);
    personPose.handTargets=[hand(personPose,profile,-1,dogPose,.962+inspect*.058),null];
    var handler={id:walk.id+"-handler",pose:personPose,profile:profile,travel:(prev?.handler.travel||0)+steps,speed:dt?steps/dt:0};
    var rope=cord(D.world(personPose,personPose.handTargets[0]),D.anchor(dog),1.69);
    return {dog:dog,handler:handler,rope:rope,occupants:[lobe(personPose,profile),...dogLobes(dog)]};
  };
  Walk.prototype.prepare=function(ground){this.state=this.place(this.distance,ground,0,"walk",0,0);};
  Walk.prototype.step=function(dt,hooks,crowd){
    this.time+=dt;
    var ahead=this.markers[this.next],gap=(ahead.distance-this.distance+this.length)%this.length;
    var advance=Math.min(this.layout.pace,.36+gap*.7)*dt,stop=this.stop,dist=this.distance;
    if(this.stop){
      stop={...this.stop,age:Math.min(this.stop.seconds,this.stop.age+dt)};
    }else if(gap<=advance){
      dist=ahead.distance;stop={...ahead,age:0};
    }else dist=(dist+advance)%this.length;
    var inspect=stop?ease(stop.age/.74)*ease((stop.seconds-stop.age)/.81):0;
    var next=this.place(dist,hooks?.ground,inspect,stop?.action||"walk",stop?.age??this.time,dt);
    if(!pairSpace(next,hooks?.clear,crowd)){
      this.state.dog.speed=this.state.handler.speed=0;this.yielding=true;
      return;
    }
    this.yielding=false;this.state=next;
    if(dist<this.distance-1)this.cycle++;
    this.distance=dist;
    if(stop&&stop.age>=stop.seconds){
      this.next=(this.next+1)%this.markers.length;this.stop=null;
    }else this.stop=stop;
  };

  // Each pose is anchored to measured positions on the terrace. Side-by-side
  // performers take the broad aisle and leave the main boardwalk to traffic.
  var WALKTHROUGH=[
    {t:0,phase:"idle",lead:[1517.38,2709.08,PI],guest:[1519.19,2709.42,PI]},
    {t:CLUB.start,phase:"queue",lead:[1517.38,2709.08,PI],guest:[1519.19,2709.42,PI]},
    {t:13.6,phase:"rules",lead:[1517.22,2707.11,PI],guest:[1518.92,2707.56,PI]},
    {t:15.20,lead:[1517.22,2707.11,PI],guest:[1518.92,2707.56,PI]},
    {t:17.2,phase:"walk",lead:[1517.22,2707.11,1.04],guest:[1518.92,2707.56,1.61]},
    {t:21.9,lead:[1519.98,2708.57,1.25],guest:[1521.31,2708.06,1.49]},
    {t:26.7,lead:[1523.40,2709.31,1.61],guest:[1524.50,2708.55,2.24]},
    {t:30.1,phase:"herbs",lead:[1524.05,2708.07,2.08],guest:[1525.26,2707.07,PI]},
    {t:31.0,inspect:1,lead:[1524.05,2708.07,2.08],guest:[1525.26,2707.07,PI]},
    {t:35.7,inspect:1,lead:[1524.05,2708.07,2.08],guest:[1525.26,2707.07,PI]},
    {t:36.8,phase:"return",lead:[1524.05,2708.07,-1.92],guest:[1525.26,2707.07,-1.27]},
    {t:40.5,lead:[1521.98,2708.52,-1.41],guest:[1523.21,2708.04,-1.39]},
    {t:46.3,phase:"checkin",lead:[1517.24,2707.13,PI],guest:[1518.92,2707.56,PI]},
    {t:50.1,phase:"complete",lead:[1517.24,2707.13,PI],guest:[1518.92,2707.56,PI]},
    {t:57.2,lead:[1517.38,2709.08,PI],guest:[1519.19,2709.42,PI]},
    {t:CLUB.period,lead:[1517.38,2709.08,PI],guest:[1519.19,2709.42,PI]}
  ];
  var PASSERS=[
    [[0,1516.18,2711.24],[11,1516.18,2711.24],[26,1523.67,2711.24],[38.5,1523.67,2711.24],
      [47,1518.94,2711.24],[55,1516.18,2711.24],[CLUB.period,1516.18,2711.24]],
    [[0,1522.66,2712.40],[19,1522.66,2712.40],[28,1520.43,2712.40],[37.2,1520.43,2712.40],
      [46,1522.66,2712.40],[CLUB.period,1522.66,2712.40]]
  ];
  function phaseAt(time){
    for(var i=WALKTHROUGH.length-1;i>=0;i--){
      var key=WALKTHROUGH[i];if(key.phase&&time>=key.t)return key.phase;
    }
    return "idle";
  }
  function takes(time,keys,stamp){
    for(var i=1;i<keys.length-1&&time>=stamp(keys[i]);i++){}
    var from=keys[i-1],to=keys[i],t=ease((time-stamp(from))/(stamp(to)-stamp(from)));
    return [from,to,t];
  }
  function humanPose(ground,a,b,t){
    return toPose(mix(a[0],b[0],t),mix(a[1],b[1],t),a[2]+angle(b[2],a[2])*t,CLUB.floor,ground);
  }
  function performer(id,pose,profile,prev,dt,mode){
    var steps=prev&&dt?distance(prev.pose,pose):0;
    return {id:id,pose:pose,profile:profile,travel:(prev?.travel||0)+steps,speed:dt?steps/dt:0,mode:mode||(steps>.001?"walk":"wait")};
  }
  function observe(i,time,ground,guest,prev,dt){
    var [a,c,t]=takes(time,PASSERS[i],function(k){return k[0];});
    var notice=time>=(i?28:26)&&time<(i?37.2:38.5),look=c[1]-a[1]<0?-PI/2:PI/2;
    var p=toPose(mix(a[1],c[1],t),a[2],look,CLUB.floor,ground);
    if(notice)p.yaw=facing(p,guest);
    return performer("human-walk-onlooker-"+i,p,WATCHERS[i],prev,dt,notice?(i?"talk":"photograph"):null);
  }
  function Demo(){
    this.time=0;this.cycle=0;this.state=this.place(0,null,0);
  }
  Demo.prototype.place=function(time,ground,dt){
    var prev=this.state,phase=phaseAt(time),[a,c,t]=takes(time,WALKTHROUGH,function(k){return k.t;});
    var lead=humanPose(ground,a.lead,c.lead,t),guest=humanPose(ground,a.guest,c.guest,t);
    guest.inspect=mix(a.inspect||0,c.inspect||0,t);
    var held=time>=16.1&&time<48.3,checking=phase==="rules"||phase==="checkin";
    lead.lookYaw=held?clamp(angle(facing(lead,guest),lead.yaw),-.68,.68):0;
    if(held)guest.handTargets=[null,hand(guest,GUEST,1,lead,1.015-guest.inspect*.145)];
    var lifted=phase==="rules"?ease((time-15.2)/1.08):phase==="checkin"?1-ease((time-47.15)/1.55):1;
    var leaflet=checking?[.242,mix(1.039,1.213,lifted),mix(.574,.350,lifted)]:[.235,.926,.175];
    lead.handTargets=[held?hand(lead,LEAD,-1,guest,1.045):null,checking||held?leaflet:null];
    var stewardPose=toPose(CLUB.steward[0],CLUB.steward[1],0,CLUB.floor,ground);
    if(checking)stewardPose.handTargets=[null,[.214,1.12,.46]];
    var members=[
      performer("human-walk-lead",lead,LEAD,prev?.members[0],dt,checking?"talk":null),
      performer("human-walk-guest",guest,GUEST,prev?.members[1],dt,guest.inspect>.04?"wait":null),
      performer("human-walk-steward",stewardPose,STEWARD,prev?.members[2],dt,checking?"talk":"wait"),
      ...PASSERS.map(function(_,i){return observe(i,time,ground,guest,prev?.members[i+3],dt);})
    ];
    var rope=held?cord(D.world(lead,lead.handTargets[0]),D.world(guest,guest.handTargets[1]),2.14):[];
    return {phase:phase,members:members,rope:rope,leaflet:time>=15.20&&time<49.0,
      occupants:members.map(function(p){return lobe(p.pose,p.profile);})};
  };
  Demo.prototype.prepare=function(ground){this.state=this.place(0,ground,0);};
  Demo.prototype.step=function(dt,hooks,crowd,other){
    var time=(this.time+dt)%CLUB.period,next=this.place(time,hooks?.ground,dt);
    if(!next.members.every(function(p){return solidPath(p.pose,p.profile,hooks?.clear);})||!ropeClear(next.rope,hooks?.clear))return;
    if(crowd.some(function(p){return blocked(next.occupants,next.rope,p.pose,.39);}))return;
    if(other.some(function(f){return blocked(next.occupants,next.rope,f.pose,f.radius);}))return;
    if(time<this.time)this.cycle++;
    this.time=time;this.state=next;
  };

  function leash(b,id,rope,tint){
    if(rope.length<2)return;
    var a=rope[0],style={material:21,glyph:"-",solid:false};
    b.site(id,"牵引带",a[0],a[2],"有松弛弧度的牵引带连接真实手部与扣点",function(b){
      function local(p){return [p[0]-a[0],p[1],p[2]-a[2]];}
      for(var i=1;i<rope.length;i++)b.beam("strap-"+i,local(rope[i-1]),local(rope[i]),.023,tint,style);
      for(var end of [0,rope.length-1]){
        var p=local(rope[end]);
        b.ball("clip-"+end,p[0],p[1],p[2],.033,.022,.027,[.75,.65,.43],style);
      }
      b.beam("padded-grip",local(a),local(rope[1]),.045,tint,{material:13,glyph:"-",solid:false});
    });
  }
  function laps(b,walk,audio,camera){
    var dog=walk.state.dog,l=walk.layout;
    if(dog.action==="drink"&&dog.inspect>.96){
      var [x,y,z]=l.bowl,r=.027+.085*((dog.age*3.28)%1);
      b.site(l.id+"-water-rings","水碗波纹",x,z,"喝水时从碗中同一个接触点荡开",function(b){
        var points=[];
        for(var step=0;step<12;step++)points.push([r*Math.cos(step*PI/6),y+.006,r*Math.sin(step*PI/6)]);
        b.ring("ripples",points,.006,[.65,.72,.67],{material:21,glyph:"~",solid:false});
      });
      if(Math.hypot(camera[0]-x,camera[2]-z)<12)
        audio.push({id:l.id+"-lap",kind:"dog-lap",x:x,y:y,z:z,oneShot:true,event:walk.cycle*128+Math.floor(dog.age*3.28),gain:.26,radius:12});
    }
    if(dog.bark&&Math.hypot(camera[0]-dog.pose.x,camera[2]-dog.pose.z)<29)
      audio.push({id:l.id+"-call",kind:"dog-bark",x:dog.pose.x,y:dog.pose.y+.41,z:dog.pose.z,
        oneShot:true,event:walk.cycle,gain:.43,pitch:l.model==="shiba"?1:1.19,radius:29});
  }
  function walkerAudio(audio,p,camera,time){
    if(p.speed>.22&&Math.hypot(camera[0]-p.pose.x,camera[2]-p.pose.z)<31)
      audio.push({id:p.id,kind:"footsteps",x:p.pose.x,y:p.pose.y+.13,z:p.pose.z,gain:.22,radius:31,
        oneShot:true,event:Math.floor(A.gaitPhase("walk",p.profile,p.travel,time)/PI)});
  }
  function drawsHuman(b,p,camera,time){
    var mode=p.mode||(p.speed>.045?"walk":"wait");
    A.drawPerson(b,p.id,p.pose,p.profile,mode,time,p.speed,Math.hypot(p.pose.x-camera[0],p.pose.y-camera[1],p.pose.z-camera[2]),p.travel);
  }
  function drawDemoDog(b,lead,time,detail){
    var pose=lead.pose;
    b.observeResident?.(lead.id,pose,lead.profile,lead.mode,"人形狗示范员");
    b.site("person-"+lead.id,"人形狗 · 示范员",pose.x,pose.z,"穿西装和领巾的犬形示范员，和来参加体验的人一起沿休憩台走。",function(b){
      var e=new A.Emitter(b,pose,"");
      e.ball("ground-contact",[0,.020,0],[.405,.004,.299],[.12,.116,.091],{material:25,glyph:"."});
      A.person(e,"",lead.profile,lead.mode,time,lead.speed,detail,null,false,lead.travel);
      D.uprightTail(e,"dog-tail",lead.profile.height,time,detail);
    });
  }
  function drawLeaflet(b,demo){
    var lead=demo.members[0],wrist=lead.pose.handTargets[1];
    if(!wrist)return;
    var point=D.world(lead.pose,wrist),yaw=lead.pose.yaw;
    b.site("human-walk-rules","养人守则",point[0],point[2],"示范员从摊位取走的折叠守则",function(b){
      var flat=lead.pose.handTargets[1][2]>.47;
      b.part("paper",0,point[1]+(flat?.014:.07),0,.18,.24,.011,[.82,.75,.54],
        {material:13,yaw:yaw,pitch:flat?PI/2:-.12,solid:false});
      if(!flat)for(var line=0;line<3;line++)
        b.part("rule-"+line,Math.sin(yaw)*.009,point[1]+.132-line*.042,Math.cos(yaw)*.009,.116,.011,.008,
          [.32,.35,.31],{material:21,yaw:yaw,glyph:"-",solid:false});
    });
  }
  function Controller(){this.walks=Sites.WALKS.map(function(layout){return new Walk(layout);});this.demo=new Demo();this.ready=false;}
  Controller.prototype.prepare=function(hooks){
    if(this.ready)return;
    if(!hooks)return;
    this.ready=true;this.walks.forEach(function(w){w.prepare(hooks.ground);});this.demo.prepare(hooks.ground);
  };
  Controller.prototype.blocks=function(pose,radius){
    if(Math.abs(pose.x+828)<22&&Math.abs(pose.z-1795)<20){
      var old=this.walks[0].state;return blocked(old.occupants,old.rope,pose,radius);
    }
    if(Math.abs(pose.x-1529)<22&&Math.abs(pose.z-2711)<16){
      var coast=this.walks[1].state,demo=this.demo.state;
      return blocked(coast.occupants,coast.rope,pose,radius)||blocked(demo.occupants,demo.rope,pose,radius);
    }
    return false;
  };
  Controller.prototype.update=function(dt,hooks,people){
    var old=[],coast=[];
    for(var p of people){
      if(p.hidden)continue;var pose=p.pose;
      if(Math.abs(pose.x+828)<22&&Math.abs(pose.z-1795)<20)old.push(p);
      else if(Math.abs(pose.x-1529)<22&&Math.abs(pose.z-2711)<16)coast.push(p);
    }
    this.walks[0].step(dt,hooks,old);
    this.walks[1].step(dt,hooks,coast.concat(this.demo.state.occupants));
    this.demo.step(dt,hooks,coast,this.walks[1].state.occupants);
  };
  Controller.prototype.glance=function(pose){
    if(this.demo.state.phase!=="herbs")return null;
    var target=this.demo.state.members[1].pose;
    if(Math.abs(pose.x-target.x)>10||Math.abs(pose.z-target.z)>10||Math.abs(pose.y-target.y)>1.25)return null;
    return clamp(angle(facing(pose,target),pose.yaw),-.78,.78);
  };
  Controller.prototype.draw=function(b,camera,ground,inView){
    var audio=[],events=[],count=0,visiblePeople=0;
    for(var walk of this.walks){
      var {dog,handler,rope}=walk.state,pose=dog.pose,phase=walk.yielding?"yield":dog.action;
      events.push({kind:"street-life",id:walk.layout.id,phase:phase,label:(dog.model==="shiba"?"浅湾柴犬":"榕樹里短腿狗")+" · "+WALK_LABELS[phase],
        x:pose.x,z:pose.z,cycle:walk.cycle,inspect:dog.inspect,pose:[pose.x,pose.y,pose.z],mouth:D.mouthWorld(dog)});
      if(!inView(pose,2,130))continue;
      count++;visiblePeople++;
      D.draw(b,dog,ground,Math.hypot(camera[0]-pose.x,camera[2]-pose.z)<24);
      drawsHuman(b,handler,camera,walk.time);
      leash(b,walk.layout.id+"-leash",rope,walk.layout.strap);
      laps(b,walk,audio,camera);
      walkerAudio(audio,handler,camera,walk.time);
    }
    var demo=this.demo.state,[lead,guest]=demo.members,here=lead.pose;
    events.push({kind:"street-life",id:CLUB.id,phase:demo.phase,label:HUMAN_LABELS[demo.phase],x:here.x,z:here.z,
      time:this.demo.time,cycle:this.demo.cycle,attached:demo.rope.length>0,inspect:guest.pose.inspect,
      reactions:demo.members.slice(3).map(function(p){return p.mode;})});
    if(inView(here,13,130)){
      visiblePeople+=demo.members.length;
      drawDemoDog(b,lead,this.demo.time,Math.hypot(camera[0]-here.x,camera[2]-here.z)<45);
      for(var i=1;i<demo.members.length;i++)drawsHuman(b,demo.members[i],camera,this.demo.time);
      if(demo.leaflet)drawLeaflet(b,demo);
      leash(b,"human-walk-strap",demo.rope,DEMO_STRAP);
      for(var p of demo.members)walkerAudio(audio,p,camera,this.demo.time);
    }
    return {audio:audio,events:events,metrics:{pets:this.walks.length,visiblePets:count,petPeople:visiblePeople,petResidents:this.walks.length+demo.members.length}};
  };
  return Object.freeze({Controller:Controller,leadProfile:LEAD});
});
