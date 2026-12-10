/* One group follows the feeding cart across the public threshold and back. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-zoo.js"):root.CityShuttleZoo,
    node?require("./city-shuttle-streets.js"):root.CityShuttleStreets,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-animal-models.js"):root.CityShuttleAnimalModels);
  if(node)module.exports=api;
  if(root)root.CityShuttleDeerEscape=api;
})(typeof window!=="undefined"?window:globalThis,function(Zoo,Streets,Actors,Animals){
  "use strict";
  var SITE=Zoo.DEER_SITE;
  var ID="qing-deer-escape",LEAVE=11.7,OPEN=8.0,CLOSE_SECONDS=3.4,SPACING=2.62;
  var DEER=[
    {id:"qing-doe-chestnut",name:"鹿坡 · 栗栗",scale:1.03,tint:[.58,.34,.20],spotted:true,phase:.2,tag:true},
    {id:"qing-buck-maple",name:"鹿坡 · 阿楓",scale:1.06,tint:[.51,.32,.19],spotted:true,phase:1.6,antlers:true,tag:true},
    {id:"qing-doe-ash",name:"鹿坡 · 灰豆",scale:.99,tint:[.47,.36,.27],spotted:true,phase:2.8}
  ];
  var LABELS={idle:"鹿坡 · 饲养员准备推车",opening:"鹿坡 · 后勤门开启",outbound:"鹿坡 · 鹿群跟着推车",
    outside:"园外步道 · 巡逻员出发",queue:"园外盖章亭 · 鹿群排队",escort:"巡逻到场 · 鹿群跟车回园",
    closing:"鹿坡 · 鹿已回围场",complete:"湖畔步道 · 恢复通行"};
  var GUIDE=Object.assign({},Actors.PROFILES[20],{
    id:"qing-browse-keeper",height:1.75,hat:"gold",bag:false,top:[.45,.49,.27],bottom:[.28,.35,.24]
  });
  var OFFICER=Object.assign({},Actors.PROFILES[17],{
    id:"qing-park-officer",hat:[.16,.25,.33],bag:false,top:[.20,.31,.44],bottom:[.16,.21,.29],reflective:true,
    bikePaint:[.28,.43,.54],patrol:true
  });
  var GRIP=[[-.236,1.035,.55],[.236,1.035,.55]];
  var PAINT=[.25,.41,.33],STEEL=[.36,.41,.38],CREAM=[.80,.74,.54],CRATE=[.52,.42,.26],DARK=[.16,.21,.17];
  function clamp(n,a,b){return Math.max(a,Math.min(b,n));}
  function smooth(n){var q=clamp(n,0,1);return q*q*(3-2*q);}
  function difference(a,b){return Math.atan2(Math.sin(a-b),Math.cos(a-b));}
  function away(a,b){return Math.hypot(a.x-b.x,a.z-b.z);}
  function direction(a,b){return Math.atan2(b.x-a.x,b.z-a.z);}
  function path(points){return {points:points,_path:Streets.segments({points:points})};}
  var ROUTE=path(SITE.outbound.concat(SITE.loop,SITE.outbound.slice(0,-1).reverse()));
  var PATROL=path(SITE.bike);
  function mark(route,point){
    var index=route.points.indexOf(point);
    return index===route.points.length-1?route._path.length:route._path.segments[index].start;
  }
  var ENTRY=ROUTE._path.segments[SITE.outbound.length-1].start;
  var STAMP=mark(ROUTE,SITE.stamp),HOLD=mark(ROUTE,SITE.hold),GUIDE_STOP=mark(ROUTE,SITE.guideStop);
  var BIKE_STOP=mark(PATROL,SITE.bikeStop);
  var PARKED=ROUTE._path.length-2.45,STARTS=[9.00,6.30,3.60],STALL=[PARKED-3.42,PARKED-6.10,PARKED-8.78];

  function at(route,distance){
    return Streets.sample(route,clamp(distance,0,route._path.length-.00001));
  }
  function fitted(ground,x,z,guess){
    var y=ground?.(x,z,guess+.68);
    return Number.isFinite(y)?y:guess;
  }
  function poseAt(route,d,ground){
    var p=at(route,d),a=at(route,d-.63),c=at(route,d+.63);
    p.y=fitted(ground,p.x,p.z,p.y);
    p.yaw=direction(a,c);
    p.pitch=Math.atan2(a.y-c.y,away(a,c));
    return p;
  }
  function cursor(d){return {d:d,start:d,speed:0,atStamp:null,stamped:false};}
  function offset(p,z){
    return {x:p.x+Math.sin(p.yaw)*z,y:p.y,z:p.z+Math.cos(p.yaw)*z};
  }
  function buildBody(p,parts){
    return parts.map(function([z,h,r]){
      return {pose:offset(p,z),height:h,radius:r};
    });
  }
  var DEER_BODY=[[-.61,.78,.32],[-.12,.87,.37],[.40,.95,.27],[.91,1.25,.27]];
  var CART_BODY=[[0,1.00,.37],[.62,.82,.42],[1.31,.82,.58],[1.69,.80,.47]];
  var BIKE_BODY=[[-.69,.47,.34],[0,.93,.54],[.69,.48,.34]];
  function overlap(a,b,tolerance){
    return Math.abs(a.pose.y-b.pose.y)<1.38&&away(a.pose,b.pose)<a.radius+b.radius+tolerance;
  }
  function personBody(p){
    var radius=(p.mode==="cycle"?.61:.412)*(p.profile?.height||1.77)/1.77;
    return {pose:p.pose,radius:radius};
  }
  function room(bodies,hooks){
    if(!hooks?.clear)return true;
    return bodies.every(function(body){
      var p=body.pose,y=fitted(hooks.ground,p.x,p.z,p.y);
      return Math.abs(p.y-y)<.42&&hooks.clear(p.x,y+body.height,p.z,body.radius);
    });
  }
  function clearOf(bodies,obstacles){
    return !bodies.some(function(body){
      return obstacles.some(function(blocker){return overlap(body,blocker,.055);});
    });
  }
  function move(token,route,end,maxSpeed,shape,hooks,others,dt){
    var remaining=Math.max(0,end-token.d);
    if(remaining<.00002){token.speed=0;return;}
    var speed=Math.min(maxSpeed,Math.sqrt(3.6*remaining),token.speed+dt*2.15);
    var proposed=Math.min(end,token.d+dt*Math.max(speed,.075));
    var pose=poseAt(route,proposed,hooks?.ground),bodies=buildBody(pose,shape);
    if(!room(bodies,hooks)||!clearOf(bodies,others)){token.speed=0;return;}
    token.speed=proposed>=end-.00002?0:(proposed-token.d)/dt;
    token.d=proposed;
    token.pose=pose;
    token.bodies=bodies;
  }
  function configure(token,track,shape,ground){
    token.pose=poseAt(track,token.d,ground);token.bodies=buildBody(token.pose,shape);
  }
  function Controller(){
    this.time=0;this.phase="idle";this.gate=0;this.stamps=[];
    this.guide=cursor(12.58);this.patrol=cursor(0);this.deer=STARTS.map(cursor);
    this.outsideAt=null;this.sentHome=false;this.closeAt=null;this.fitted=false;
    this.prepare();
  }
  Controller.prototype.prepare=function(hooks){
    if(this.fitted||(!hooks&&this.guide.pose))return;
    var ground=hooks?.ground;
    configure(this.guide,ROUTE,CART_BODY,ground);
    configure(this.patrol,PATROL,BIKE_BODY,ground);
    for(var token of this.deer)configure(token,ROUTE,DEER_BODY,ground);
    this.fitted=!!hooks;
  };
  Controller.prototype.update=function(dt,time,hooks,people){
    this.prepare(hooks);
    if(!dt)return;
    this.time=time;
    this.gate=smooth((time-OPEN)/(LEAVE-OPEN))*(this.closeAt==null?1:1-smooth((time-this.closeAt)/CLOSE_SECONDS));
    if(time<LEAVE){this.phase=time<OPEN?"idle":"opening";return;}
    var guide=this.guide,bike=this.patrol,deer=this.deer;
    if(this.phase==="complete")return;
    var crowd=people.filter(function(p){
      return !p.hidden&&p.pose.x>=-2746&&p.pose.x<=-2647&&p.pose.z>=-918&&p.pose.z<=-790;
    }).map(personBody);
    var actors=[guide,...deer,bike];
    function obstacles(token){return crowd.concat(actors.filter(function(a){return a!==token;}).flatMap(function(a){return a.bodies;}));}
    move(guide,ROUTE,this.sentHome?PARKED:GUIDE_STOP,1.78,CART_BODY,hooks,obstacles(guide),dt);
    for(var i=0;i<deer.length;i++){
      var a=deer[i],ahead=i===0?guide:deer[i-1];
      var goal=Math.min(this.sentHome?STALL[i]:HOLD,ahead.d-(i===0?3.35:SPACING));
      if(!a.stamped)goal=Math.min(goal,STAMP);
      move(a,ROUTE,goal,1.72,DEER_BODY,hooks,obstacles(a),dt);
      if(!a.stamped&&a.d>=STAMP-.00003){
        a.atStamp??=time;
        if(time-a.atStamp>=.61&&this.stamps[i]==null)this.stamps[i]=time;
        if(time-a.atStamp>=1.84)a.stamped=true;
      }
    }
    if(this.outsideAt==null&&deer[0].pose.z>SITE.threshold+.8)this.outsideAt=time;
    if(this.outsideAt!=null&&time>=this.outsideAt+1.35){
      var patrolGoal=this.closeAt==null?BIKE_STOP:PATROL._path.length-.32;
      move(bike,PATROL,patrolGoal,2.11,BIKE_BODY,hooks,obstacles(bike),dt);
    }
    if(!this.sentHome&&deer.every(function(a){return a.stamped;})&&bike.d>=BIKE_STOP-.00003
      &&guide.d>=GUIDE_STOP-.00003)this.sentHome=true;
    if(this.closeAt==null&&this.sentHome&&deer.every(function(a,i){return a.d>=STALL[i]-.00003;}))this.closeAt=time;
    if(this.closeAt!=null)this.phase=this.gate===0&&bike.d>=PATROL._path.length-.321?"complete":"closing";
    else if(this.sentHome)this.phase="escort";
    else if(deer[0].d>=ENTRY)this.phase="queue";
    else this.phase=this.outsideAt==null?"outbound":"outside";
  };
  Controller.prototype.blocks=function(pose,radius){
    if(pose.x< -2756||pose.x> -2648||pose.z< -926||pose.z> -784)return false;
    var person={pose:pose,radius:radius};
    return [this.guide,...this.deer,this.patrol].some(function(actor){
      return actor.bodies.some(function(body){return overlap(body,person,.065);});
    });
  };
  Controller.prototype.closest=function(pose,range){
    var nearest=null,best=range;
    for(var actor of [this.guide,...this.deer]){
      var d=away(pose,actor.pose);
      if(d<best&&Math.abs(pose.y-actor.pose.y)<2){best=d;nearest=actor.pose;}
    }
    return nearest;
  };
  Controller.prototype.shoulder=function(person){
    if(this.time<LEAVE||this.closeAt!=null||!person.id.startsWith("westland-entry-")&&!person.id.startsWith("zoo-promenade-"))return null;
    if(!this.closest(person.pose,16))return null;
    return Math.sign(Math.abs(person.side)>.10?person.side:person.direction)*person.path.corridor;
  };
  Controller.prototype.photo=function(person){
    if(this.phase!=="queue"&&this.phase!=="escort")return null;
    if(!person.id.startsWith("qing-apron-visitors-")&&(!person.id.startsWith("westland-entry-")||Math.abs(person.side)<1.14))return null;
    var subject=this.closest(person.pose,7.4);
    if(!subject)return null;
    return {stamp:ID,yaw:direction(person.pose,subject)};
  };
  Controller.prototype.glance=function(pose){
    if(this.time<LEAVE||this.closeAt!=null)return null;
    var subject=this.closest(pose,11);
    return subject?clamp(difference(direction(pose,subject),pose.yaw),-.91,.91):null;
  };

  function gateDraw(b,open){
    var g=SITE.gate,leaf=g.width*.5;
    b.site("qing-deer-sliding-gate","鹿坡滑门",g.x,g.z,"两扇栏门平移，鹿群走过后沿原轨关闭",function(b){
      for(var side of [-1,1]){
        var x=side*(leaf*.5+(leaf+.17)*open);
        b.part("lower-"+side,x,g.y+.525,0,leaf,1.06,.135,PAINT,{material:21,wx:.26,wy:.24,glyph:"|"});
        b.part("top-"+side,x,g.y+2.19,0,leaf,.092,.125,STEEL,{material:21});
        for(var i=0;i<10;i++)b.part("upright-"+side+"-"+i,x+(i-4.5)*leaf/10,g.y+1.57,0,.047,1.23,.067,STEEL,{material:21,glyph:"|"});
        b.part("roller-"+side,x,g.y+.11,.084,.23,.218,.104,DARK,{shape:2,roll:Math.PI/2,material:21,solid:false});
      }
    });
  }
  function cartDraw(b,guide,ground,time){
    var p=guide.pose;
    b.site("qing-deer-feed-cart","挂铃饲料车",p.x,p.z,"扶手、托箱和轮子跟着饲养员经过坡道",function(b){
      var e=new Actors.Emitter(b,p),metal={material:21,glyph:"|"};
      e.part("chassis",[0,.40,1.16],[.97,.126,1.30],PAINT,Object.assign({solid:true},metal));
      for(var side of [-1,1]){
        e.part("crate-side-"+side,[side*.43,.676,1.18],[.073,.426,1.14],CRATE,{material:26,glyph:"-"});
        e.beam("grip-"+side,GRIP[side<0?0:1],[side*.365,.59,.923],.055,STEEL,metal);
        var wheel=e.point([side*.47,0,1.21]),y=fitted(ground,p.x+wheel[0],p.z+wheel[2],p.y);
        b.part("rubber-"+side,wheel[0],y+.283,wheel[2],.557,.094,.557,DARK,{shape:2,yaw:p.yaw,roll:Math.PI/2,glyph:"o"});
        b.part("hub-"+side,wheel[0],y+.283,wheel[2],.157,.13,.157,STEEL,{shape:2,yaw:p.yaw,roll:Math.PI/2,material:21,solid:false});
      }
      for(var end of [-1,1])e.part("crate-end-"+end,[0,.676,1.18+end*.58],[.90,.426,.069],CRATE,{material:26});
      for(var i=0;i<7;i++){
        var x=(i%3-1)*.255,z=.93+Math.floor(i/3)*.29;
        e.ball("browse-"+i,[x,.90,z],[.166,.148,.241],i%2?[.32,.46,.20]:[.42,.47,.24],{material:4,glyph:"+"});
      }
      var sway=Math.sin(time*9)*Math.min(.09,guide.speed*.08);
      e.beam("bell-hook",[.21,1.03,.60],[.21+sway,.85,.64],.024,STEEL,metal);
      e.part("brass-bell",[.21+sway,.809,.646],[.141,.113,.131],[.68,.50,.23],{shape:2,parameter:.58,material:21,glyph:"o"});
    });
  }
  function stampsDraw(b,stamps,press,time){
    var q=SITE.stampHead,yaw=SITE.yaw;
    b.site("qing-deer-stamp-press","盖章亭的按钮与票纸",q[0],q[2],"按钮被鹿鼻压下，盖过的票纸落进承纸槽",function(b){
      var flex=press.amount, shown=press.present?1:0;
      var p=SITE.apron(7.46+(1-shown)*.77,1.395,q[1]+.13-flex*.105);
      var m=SITE.apron(8.22,1.395,q[1]+.095);
      b.beam("press-arm",[p[0]-q[0],p[1]-.038,p[2]-q[2]],[m[0]-q[0],m[1],m[2]-q[2]],.048,STEEL,{material:21,solid:false});
      b.ball("rubber-button",p[0]-q[0],p[1],p[2]-q[2],.126,.057,.138,[.76,.26,.13],{yaw:yaw,material:21,glyph:"o",solid:false});
      for(var i=0;i<stamps.length;i++){
        var falling=smooth((time-stamps[i])/.78),u=8.56+i*.355,z=1.49+falling*.23;
        var card=SITE.apron(u,z,SITE.level+1.292-falling*.15+i*.008);
        b.part("ticket-"+i,card[0]-q[0],card[1],card[2]-q[2],.232,.021,.283,CREAM,
          {yaw:yaw+i*.105,pitch:.34*(1-falling),solid:false,glyph:"_"});
        b.part("red-ink-"+i,card[0]-q[0],card[1]+.014,card[2]-q[2],.081,.008,.093,[.67,.24,.19],{yaw:yaw,material:6,glyph:"*",solid:false});
      }
      var number=SITE.apron(9.68,.973,SITE.level+1.591);
      b.text("printed-count",String(stamps.length),number[0]-q[0],number[1],number[2]-q[2],CREAM,.19,{yaw:yaw+Math.PI});
    });
  }
  Controller.prototype.draw=function(b,camera,ground,visible){
    var time=this.time,visibleAnimals=0,visiblePeople=0,audio=[],press={present:false,amount:0};
    function distance(p){return Math.hypot(p.x-camera[0],p.y-camera[1],p.z-camera[2]);}
    function sound(id,kind,p,r,gain,extra){
      if(distance(p)<r)audio.push(Object.assign({id:ID+"-"+id,kind:kind,x:p.x,y:p.y+1,z:p.z,radius:r,gain:gain},extra));
    }
    for(var i=0;i<this.deer.length;i++){
      var a=this.deer[i],p=a.pose,spec=DEER[i],stamping=a.atStamp!=null&&!a.stamped;
      var animal=Object.assign({},p,spec,{species:"deer",travel:a.d-a.start,speed:a.speed,
        walkPitch:p.pitch,behavior:stamping?"stamp":a.speed>.035?"walk":this.phase==="idle"||this.closeAt!=null?"graze":"watch"});
      if(stamping){
        var span=time-a.atStamp,q=smooth(span/.63)*(1-smooth((span-.94)/.72));
        animal.stampDepth=(1.29-1.227/spec.scale)*q;
        press={present:true,amount:q};
      }
      if(visible(animal,4,680)){
        Animals.draw(b,animal,time,distance(animal),function(x,z){return fitted(ground,x,z,p.y);});
        visibleAnimals++;
      }
      if(a.speed>.12)sound(spec.id,"footsteps",p,22,.17,{pitch:1.55,oneShot:true,event:Math.floor((a.d-a.start)*2.5)});
    }
    var guide=this.guide,p=guide.pose;
    if(visible(p,3,450)){
      Actors.drawPerson(b,GUIDE.id,Object.assign({},p,{handTargets:GRIP}),GUIDE,guide.speed>.05?"walk":"wait",time,guide.speed,distance(p),guide.d-guide.start);
      cartDraw(b,guide,ground,time);visiblePeople++;
    }
    var patrol=this.patrol,officer=patrol.pose;
    if(visible(officer,3,450)){
      var gaze=this.closest(officer,13),look=gaze?clamp(difference(direction(officer,gaze),officer.yaw),-.8,.8):0;
      Actors.drawPerson(b,OFFICER.id,Object.assign({},officer,{lookYaw:look,y:officer.y-.01,cycleTravel:patrol.d}),OFFICER,
        "cycle",time,patrol.speed,distance(officer),patrol.d);
      visiblePeople++;
    }
    if(patrol.speed>.1)sound("bike","cycle",officer,36,.31,{speed:patrol.speed});
    if(guide.speed>.08&&guide.d<STAMP-5)sound("feed-bell","browse-bell",p,24,.38,{oneShot:true,event:Math.floor((guide.d-guide.start)/3.8)});
    if(this.outsideAt!=null&&time-this.outsideAt<1.35)sound("radio","radio",officer,58,.40,{oneShot:true,event:1});
    var g=SITE.gate,q={x:g.x,y:g.y,z:g.z},[x,y,z]=SITE.stampHead;
    if(visible(q,6,480))gateDraw(b,this.gate);
    if(this.phase==="opening"||this.phase==="closing"&&this.gate>0)sound("gate","machinery",q,43,.24);
    if(visible({x:x,y:y,z:z},6,360))stampsDraw(b,this.stamps,press,time);
    if(this.stamps.length&&time-this.stamps.at(-1)<.62)sound("stamp","trail-stamp",{x:x,y:y-.65,z:z},37,.56,
      {oneShot:true,event:this.stamps.length});
    var leader=this.deer[0].pose;
    return {audio:audio,visibleAnimals:visibleAnimals,visiblePeople:visiblePeople,event:{
      id:ID,kind:"street-life",phase:this.phase,label:LABELS[this.phase],gate:this.gate,tickets:this.stamps.length,
      x:leader.x,y:leader.y,z:leader.z,range:35,patrol:{x:officer.x,y:officer.y,z:officer.z,speed:patrol.speed},
      herd:this.deer.map(function(a){return [a.pose.x,a.pose.y,a.pose.z];}),cart:[p.x,p.y,p.z]
    }};
  };
  return Object.freeze({Controller:Controller,ID:ID,ROUTE:ROUTE,PATROL:PATROL,STAMP:STAMP,BIKE_STOP:BIKE_STOP,
    FOOTPRINT:DEER_BODY,CART_BODY:CART_BODY,BIKE_BODY:BIKE_BODY});
});
