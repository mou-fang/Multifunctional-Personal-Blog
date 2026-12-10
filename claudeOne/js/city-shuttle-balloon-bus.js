/* One trip on route 23. The prop stays with its bearer and outlives the trip on the exhibition rail. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-flower-bus.js"):root.CityShuttleFlowerBus,
    node?require("./city-shuttle-balloon-bus-sites.js"):root.CityShuttleBalloonBusSites);
  if(node)module.exports=api;
  if(root)root.CityShuttleBalloonBus=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors,Transit,Sites){
  "use strict";
  var ID=Sites.ID,STOPS=Sites.STOPS,ENTRY=Actors.BOARDABLE,SEAT=0;
  var MAIN=Object.assign({},Actors.PROFILES[2],{top:[.607,.325,.234],bottom:[.255,.38,.324],worn:true,cloth:[2,1]});
  var HOST=Object.assign({},Actors.PROFILES[11],{top:[.663,.737,.661],bottom:[.243,.383,.365],cat:true,apron:true,cloth:[1,1]});
  var FILM={material:21,wx:.8,wy:.6},SEAM={material:21,wx:.42,wy:.5},CORD={material:13,glyph:"|"};
  var YELLOW=[.919,.636,.237],CARAMEL=[.617,.326,.139],HONEY=[.824,.511,.166],BONE=[.953,.782,.426],INK=[.213,.156,.098];
  var CYAN=[.259,.655,.637],PINK=[.808,.387,.419],ROSE=[.591,.301,.315],TAPE=[.621,.435,.297];
  var MAIN_TIE=[Sites.RACK[0]+.26,Sites.RACK[1]+.028,Sites.RACK[2]],LOOSE_TIE=[Sites.RACK[0]-.63,Sites.RACK[1]+.028,Sites.RACK[2]];
  var FLOAT=Sites.DRIFT,RING=[FLOAT[0],FLOAT[1]-Sites.CORD,FLOAT[2]];
  function clamp(value){return Math.max(0,Math.min(1,value));}
  function smooth(value){value=clamp(value);return value*value*(3-2*value);}
  function mix(a,b,t){return a.map(function(value,i){return value+(b[i]-value)*t;});}
  function add(a,x,y,z){return [a[0]+x,a[1]+y,a[2]+z];}
  function point(a,yaw){return {x:a[0],y:a[1],z:a[2],yaw:yaw};}
  function xyz(p){return [p.x,p.y,p.z];}
  function heading(a,b){return Math.atan2(b[0]-a[0],b[2]-a[2]);}
  function toward(p,yaw,dt){
    p.yaw+=Math.atan2(Math.sin(yaw-p.yaw),Math.cos(yaw-p.yaw))*Math.min(1,dt*8);
  }
  function local(pose,a){
    var dx=a[0]-pose.x,dy=a[1]-pose.y,dz=a[2]-pose.z,sin=Math.sin(pose.yaw),cos=Math.cos(pose.yaw);
    var yawZ=dx*sin+dz*cos,level=Math.cos(pose.pitch||0),slope=Math.sin(pose.pitch||0);
    return [dx*cos-dz*sin,dy*level+yawZ*slope,yawZ*level-dy*slope];
  }
  function wrist(pose,profile,x,y,z){
    var s=profile.height/1.77;
    return Transit.worldPoint(pose,[x*s,y*s,z*s]);
  }
  function doorAt(stop){return stop.z-ENTRY.door;}
  function mainGrip(rider){
    var pose=rider.pose,seat=pose.seatBlend||0;
    var grip=wrist(pose,MAIN,.193+seat*.128,1.086-seat*.158,.305-seat*.061);
    if(rider.state==="workshop")grip[1]+=.065*Math.sin(Math.PI*clamp(rider.elapsed/2.46));
    if(rider.state==="tie")grip=mix(grip,MAIN_TIE,smooth(rider.elapsed/1.20));
    return rider.tied?MAIN_TIE:grip;
  }
  function mainLoad(rider,time){
    var pose=rider.pose,grip=mainGrip(rider),packed=rider.bus?smooth((pose.x-(STOPS[0].curb-1.45))/.99):0;
    var tying=rider.tied?1:rider.state==="tie"?smooth(rider.elapsed/1.20):0;
    var angle=-.42-pose.yaw,yaw=pose.yaw+Math.atan2(Math.sin(angle),Math.cos(angle))*tying;
    if(rider.bus&&Math.abs(pose.z-doorAt(rider.at))<.51&&pose.x>rider.at.curb-.84){
      // Across the entry the long axis of the load points through the opening.
      yaw=rider.state==="exit"?-Math.PI/2:Math.PI/2;
    }
    var float=.026*Math.sin(time*3.7)*(1-packed*.82),offset=.117+(pose.seatBlend||0)*.293+.023*tying;
    var body=add(grip,Math.cos(yaw)*offset+Math.sin(yaw)*.19,.66-.47*packed+float,
      -Math.sin(yaw)*offset+Math.cos(yaw)*.19);
    var small=[
      add(grip,-Math.cos(yaw)*(.43-.37*packed)-Math.sin(yaw)*.065,.68-.13*packed+float,Math.sin(yaw)*(.43-.37*packed)-Math.cos(yaw)*.065),
      add(grip,Math.cos(yaw)*(.34-.19*packed)-Math.sin(yaw)*(.36+.22*packed),.79-.31*packed-float,-Math.sin(yaw)*(.34-.19*packed)-Math.cos(yaw)*(.36+.22*packed))
    ];
    return {grip:grip,body:body,yaw:yaw,packed:packed,small:small};
  }
  function newRider(at,yaw,role){
    return {pose:point(at,yaw),state:role,travel:0,speed:0,elapsed:0,plan:null,tied:false};
  }
  function Controller(vehicles){
    this.bus=vehicles.find(function(v){return v.id===Sites.VEHICLE;});
    this.rider=newRider(Sites.WORK,1.58,"workshop");
    this.rider.at=STOPS[0];
    this.host=newRider(Sites.ARTIST,1.13,"watch");
    this.release=null;
    this.complete=false;
    if(this.bus){
      this.bus.distance=this.bus.route.busStops.find(function(s){return s.id===STOPS[0].id;}).distance-22.2;
      this.bus.speed=5.6;
    }
  }
  function ringAt(centre){return add(centre,0,-Sites.CORD,0);}
  function hostGrip(host){
    if(host.state==="reach")return mix(wrist(host.pose,HOST,.228,.99,.153),RING,smooth(host.elapsed/.72));
    var carrying=wrist(host.pose,HOST,.244,1.07,.242);
    if(host.state==="coil")return mix(RING,carrying,smooth(host.elapsed/1.18));
    if(host.state==="knot")return mix(carrying,LOOSE_TIE,smooth(host.elapsed/1.04));
    return host.tied?LOOSE_TIE:carrying;
  }
  function looseLoad(control,time){
    var release=control.release,host=control.host,elapsed=time-release.time;
    if(!release.caught){
      var t=smooth(elapsed/3.40),u=1-t,start=release.start,way=release.controls;
      var centre=start.map(function(value,i){return u*u*u*value+3*u*u*t*way[0][i]+3*u*t*t*way[1][i]+t*t*t*FLOAT[i];});
      var ring=mix(release.grip,ringAt(centre),smooth(elapsed/2.84));
      return {centre:centre,grip:ring};
    }
    var grip=hostGrip(host),height=host.state==="coil"?Sites.CORD+(1.166-Sites.CORD)*smooth(host.elapsed/1.18):1.166;
    var bob=.018*Math.sin(time*3.2)*(host.state==="coil"?smooth(host.elapsed/1.18):1);
    return {centre:add(grip,bob,height,-bob*.62),grip:grip};
  }
  function beginRelease(control,time){
    var load=mainLoad(control.rider,time),start=load.small[0];
    control.release={time:time,start:start,grip:load.grip,caught:false,controls:[
      add(start,-1.18,.65,.105),add(FLOAT,1.06,-.12,.22)
    ]};
    Transit.startMotion(control.host,"fetch",[[1552.22,.41,1727.20],[1553.59,.41,1728.85],Sites.CATCH_FEET],1.06);
  }
  Controller.prototype.moveHost=function(dt,time,ground){
    var host=this.host;
    host.elapsed+=dt;host.speed=0;
    if(host.plan&&Transit.advanceRider(host,dt,ground)){
      host.plan=null;host.elapsed=0;
      if(host.state==="fetch")host.state="reach";
      else if(host.state==="carry")host.state="knot";
      else if(host.state==="leave")host.state="done";
    }
    if(host.state==="reach"){
      toward(host.pose,heading(xyz(host.pose),RING),dt);
      if(time>=this.release.time+3.40&&host.elapsed>=.72){
        this.release.caught=true;this.release.caughtAt=time;host.state="coil";host.elapsed=0;
      }
    }
    if(host.state==="coil"&&host.elapsed>=1.18){
      Transit.startMotion(host,"carry",[[1552.52,.41,1726.23],[1549.01,.41,1723.62],[1548.62,.41,1722.27]],.93);
    }
    if(host.state==="knot"){
      toward(host.pose,heading(xyz(host.pose),LOOSE_TIE),dt);
      if(host.elapsed>=1.23){
        host.tied=true;
        Transit.startMotion(host,"leave",[[1548.22,.41,1724.32],[1548.48,.41,1726.50]],.84);
      }
    }
  };
  Controller.prototype.update=function(dt,time,ground,vehicles){
    var rider=this.rider,bus=this.bus;
    if(!bus||!vehicles.includes(bus))return;
    rider.elapsed+=dt;rider.speed=0;
    if(rider.state==="workshop"&&rider.elapsed>=2.46){
      Transit.startMotion(rider,"walk-queue",[[1553.57,.41,1865.27],[1556.69,.41,1864.81],
        [STOPS[0].curb-1.70,.41,doorAt(STOPS[0])]],1.09);
    }
    if(rider.plan&&Transit.advanceRider(rider,dt,ground)){
      rider.plan=null;rider.elapsed=0;
      if(rider.state==="walk-queue")rider.state="queue";
      else if(rider.state==="board")rider.state="sit";
      else if(rider.state==="exit"){
        rider.bus=null;delete rider.pose.pitch;
        Transit.startMotion(rider,"gallery",[[1556.64,.41,1729.86],[1554.97,.41,1728.84],
          [1551.96,.41,1725.73],[1550.41,.41,1722.31]],1.03);
      }else if(rider.state==="gallery")rider.state="tie";
      else if(rider.state==="depart")rider.state="done";
    }
    if(rider.state==="queue")toward(rider.pose,Math.PI/2,dt);
    var pose=Transit.vehiclePose(bus,ground);
    if(rider.state==="sit"||rider.state==="ride"||rider.state==="rise"){
      var seated=rider.state==="sit"?smooth(rider.elapsed/.86):rider.state==="rise"?1-smooth(rider.elapsed/.78):1;
      Transit.mergeState(rider,seated,pose,dt);
      if(rider.state==="sit"&&seated===1)rider.state="ride";
      if(rider.state==="rise"&&seated===0){
        delete rider.pose.seatBlend;
        Transit.startMotion(rider,"exit",Transit.doorPath(STOPS[1],pose,SEAT).reverse(),.95);
      }
    }
    if(Transit.advanceEntrance(bus,dt)){
      var service=bus.service,first=service.stop.id===STOPS[0].id;
      if(first&&rider.state==="queue"){
        rider.bus=bus;rider.seat=SEAT;
        var path=Transit.doorPath(STOPS[0],pose,SEAT);
        path.push(Transit.seatPoint(pose,SEAT,.38));
        Transit.startMotion(rider,"board",path,.97);
      }else if(!first&&rider.state==="ride"){
        rider.state="rise";rider.elapsed=0;rider.at=STOPS[1];
      }else{
        var busy=first?["workshop","walk-queue","board","sit"].includes(rider.state):
          (rider.state==="rise"||rider.state==="exit");
        if(!busy&&service.elapsed>=5.8)service.closing=dt;
      }
    }
    if(!this.release&&(rider.state==="gallery"||(rider.state==="exit"&&rider.pose.x<STOPS[1].curb-1.22))){
      beginRelease(this,time);
    }
    if(rider.state==="tie"){
      toward(rider.pose,heading(xyz(rider.pose),MAIN_TIE),dt);
      if(rider.elapsed>=1.44){
        rider.tied=true;
        Transit.startMotion(rider,"depart",[[1551.04,.41,1722.94],[1551.04,.41,1720.02],[1547.60,.41,1718.57]],.87);
      }
    }
    this.moveHost(dt,time,ground);
    if(rider.tied&&this.host.tied)this.complete=true;
  };
  Controller.prototype.blocks=function(p,r){
    if(p.x<1544||p.x>1561||p.z<1716||p.z>1877)return false;
    return [this.rider,this.host].some(function(person){
      return !person.bus&&Math.abs(p.y-person.pose.y)<1.02&&Math.hypot(p.x-person.pose.x,p.z-person.pose.z)<r+.38;
    });
  };
  Controller.prototype.photo=function(person){
    if(!this.release||this.complete||!person.id.startsWith(ID+"-gallery"))return null;
    var p=person.pose;
    if(Math.hypot(p.x-FLOAT[0],p.z-FLOAT[2])>6.8)return null;
    return {stamp:ID+"-loose",yaw:heading(xyz(p),FLOAT)};
  };
  function foilSpot(e,id,rx,ry,rz,heading,latitude,size){
    function mark(theta,phi){return [rx*1.006*Math.cos(phi)*Math.sin(theta),ry*1.008*Math.sin(phi),rz*1.006*Math.cos(phi)*Math.cos(theta)];}
    var centre=e.point(mark(heading,latitude)),rim=[];
    for(var i=0;i<6;i++){
      var angle=i*Math.PI/3,r=size*(1+.13*Math.sin(i*3.1));
      rim.push(e.point(mark(heading+r*Math.cos(angle),latitude+r*.86*Math.sin(angle))));
    }
    for(var i=0;i<6;i++)e.b.triangle(id+"-"+i,[centre,rim[i],rim[(i+1)%6]],CARAMEL,{material:21,solid:false});
  }
  function giraffe(b,load,near){
    var q=load.body,t=load.packed;
    b.site(ID+"-giraffe","随人移动的长颈鹿气球",q[0],q[2],"顶部和脖子能弯折的充气长颈鹿，有牵带、薄膜缝和斑块",function(){
      var e=new Actors.Emitter(b,{y:q[1],yaw:load.yaw});
      e.ball("torso",[0,0,0],[.184,.199,.395],YELLOW,FILM);
      e.ball("belly-film",[0,-.088,.003],[.166,.128,.345],BONE,FILM);
      for(var side of [-1,1])for(var end of [-1,1]){
        var z=end*.246,x=side*.122,toe=[x+side*.020,-.478+t*.093,z+end*.033];
        e.beam("air-leg-"+side+"-"+end,[x,-.093,z],toe,.112,YELLOW,FILM);
        e.ball("foil-hoof-"+side+"-"+end,toe,[.067,.072,.070],CARAMEL,SEAM);
        e.ball("leg-weld-"+side+"-"+end,[x+side*.006,-.23,z+end*.008],[.063,.048,.061],HONEY,SEAM);
      }
      var p=[0,.110,.303],angle=.14+t*1.25;
      for(var i=0;i<3;i++){
        var a=angle+t*i*.038,length=[.289,.304,.316][i],next=add(p,0,Math.cos(a)*length,-Math.sin(a)*length+.048*(1-t));
        e.beam("neck-panel-"+i,p,next,.224-i*.035,YELLOW,FILM);
        e.ball("neck-join-"+i,next,[.109-i*.013,.106-i*.013,.108-i*.015],HONEY,SEAM);
        p=next;
      }
      var head=add(p,0,.035,.085);
      e.ball("foil-head",head,[.116,.111,.179],YELLOW,FILM);
      e.ball("muzzle",add(head,0,-.040,.118),[.102,.067,.109],BONE,FILM);
      for(var side of [-1,1]){
        var ear=add(head,side*.127,.058,-.032),horn=add(head,side*.051,.175,-.066);
        e.beam("ear-weld-"+side,add(head,side*.062,.041,-.033),ear,.053,YELLOW,FILM);
        e.ball("ear-"+side,ear,[.057,.042,.047],HONEY,FILM);
        e.beam("horn-"+side,add(head,side*.055,.082,-.058),horn,.031,YELLOW,FILM);
        e.ball("horn-top-"+side,horn,[.034,.032,.036],CARAMEL,FILM);
        e.ball("eye-"+side,add(head,side*.102,.015,.054),[.022,.024,.027],INK,FILM);
        e.ball("eye-spark-"+side,add(head,side*.118,.026,.063),[.008,.008,.007],BONE,FILM);
        e.ball("nostril-"+side,add(head,side*.044,-.017,.199),[.016,.009,.012],HONEY,FILM);
      }
      e.beam("tail",[0,.034,-.348],[.028,-.135,-.543],.036,HONEY,SEAM);
      e.ball("tail-knot",[.031,-.148,-.552],[.046,.058,.039],CARAMEL,FILM);
      if(near)for(var [i,spot] of [[.72,.41,.34],[1.72,-.01,.37],[2.45,.44,.35],[2.83,-.39,.30],
        [3.74,.35,.39],[4.71,-.24,.41],[5.38,.43,.31],[.19,-.42,.30],[1.28,.59,.26],[4.37,.61,.27]].entries()){
        foilSpot(e,"foil-patch-"+i,.184,.199,.395,spot[0],spot[1],spot[2]);
      }
    });
  }
  function ribbon(b,id,end,grip,time,light){
    var mid=mix(grip,end,.51);
    mid[0]+=.051*Math.sin(time*3.6+end[1]);mid[2]+=.046*Math.cos(time*2.24+end[0]);
    b.beam(id+"-low",grip,mid,.016,light,CORD);
    b.beam(id+"-high",mid,end,.015,light,CORD);
    b.ball(id+"-bow",grip[0],grip[1],grip[2],.033,.023,.025,light,{material:21,solid:false});
  }
  function bubble(b,id,centre,grip,tint,edge,time,radius){
    var [x,y,z]=centre,ty=y-radius*.88;
    b.ball(id+"-film",x,y,z,radius*.91,radius,radius*.78,tint,Object.assign({solid:false},FILM));
    b.ball(id+"-nozzle",x,ty-.026,z,.052,.053,.041,edge,{material:21,solid:false});
    ribbon(b,id+"-ribbon",[x,ty-.06,z],grip,time,edge);
  }
  function framePerson(b,id,person,profile,target,distance,time){
    var pose=Object.assign({},person.pose),mode=person.pose.seatBlend>0?"ride":person.speed>.03?"walk":"wait";
    if(target){
      var right=local(pose,target);
      var left=person.state==="workshop"?add(right,-.091,.023,.013):null;
      pose.handTargets=[left,right];
    }
    Actors.drawPerson(b,ID+"-"+id,pose,profile,mode,time,person.speed,distance,person.travel);
  }
  function stage(control,stop){
    var rider=control.rider,bus=control.bus,state=rider.state;
    if(stop===STOPS[0]){
      if(state==="workshop")return ["workshop","工棚给长颈鹿系好彩带"];
      if(state==="walk-queue"||state==="queue")return ["waiting","提着长颈鹿等 23 路"];
      if(state==="board"||state==="sit")return ["boarding","把长颈鹿的脖子折低过车门"];
      if(bus.spec.atStop&&state==="ride")return ["seated","抱住彩带，坐稳发车"];
      return ["departed","23 路刚驶向艺术角"];
    }
    if(control.complete)return ["exhibit","气球系在展架上"];
    if(control.release)return control.release.caught?["recover","志愿者卷起彩带去展架"]:["loose","一只气球飘到了玻璃檐下"];
    if(state==="rise"||state==="exit")return ["alighting","长颈鹿跟着乘客下车"];
    return ["approach","23 路即将到艺术角"];
  }
  Controller.prototype.draw=function(b,camera,inView,time){
    var audio=[],events=[],count=0,bus=this.bus;
    if(!bus)return {audio:audio,events:events,visiblePeople:count};
    var r=this.rider,h=this.host,load=mainLoad(r,time),loose=this.release&&looseLoad(this,time);
    var dist=function(a){return Math.hypot(a[0]-camera[0],a[1]-camera[1],a[2]-camera[2]);};
    if(inView(r.pose,2.4,180)){
      framePerson(b,"passenger",r,MAIN,r.tied?null:load.grip,dist(xyz(r.pose)),time);count++;
    }
    if(inView(h.pose,2.4,155)){
      var hand=["reach","coil","carry","knot"].includes(h.state)?hostGrip(h):null;
      framePerson(b,"volunteer",h,HOST,hand,dist(xyz(h.pose)),time);count++;
    }
    if(inView(point(load.body,0),3.1,320)){
      giraffe(b,load,dist(load.body)<65);
      b.site(ID+"-bundle","同一束气球",0,0,"随同一名乘客上车和下车的气球",function(){
        ribbon(b,"giraffe-tether",add(load.body,0,-.164,0),load.grip,time,TAPE);
        bubble(b,"rose",load.small[1],load.grip,PINK,ROSE,time,.169);
      });
    }
    var moving=loose||{centre:load.small[0],grip:load.grip};
    if(inView(point(moving.centre,0),2.8,270)){
      b.site(ID+"-blue-balloon","跑掉的蓝气球",0,0,"从手中飘出，接住后系到同一座展架",function(){
        bubble(b,"balloon",moving.centre,moving.grip,CYAN,TEAL_EDGE,time,.184);
      });
    }
    for(var stop of STOPS){
      var p={x:stop.curb-3,z:doorAt(stop),y:1};
      if(!inView(p,14,78))continue;
      var [phase,label]=stage(this,stop);
      events.push({id:ID+"-"+stop.id,kind:"street-life",phase:phase,label:stop.name+" · "+label,
        x:p.x,y:p.y,z:p.z,range:24,bus:bus.id});
    }
    var seen=xyz(r.pose);
    if(r.bus&&r.state==="ride"&&bus.speed>.25&&dist(seen)<25){
      events.push({id:ID+"-in-transit",kind:"street-life",phase:"ride",label:"23 路 · 长颈鹿坐在车里",
        x:seen[0],y:seen[1],z:seen[2],range:20,bus:bus.id});
    }
    for(var [i,person] of [r,h].entries()){
      var p=person.pose;
      if(person.speed>.04&&dist(xyz(p))<27){
        audio.push({id:ID+"-step-"+i,kind:"footsteps",x:p.x,y:p.y+.22,z:p.z,radius:24,
          gain:.21,pitch:1,oneShot:true,event:Math.floor(Actors.gaitPhase("walk",i?HOST:MAIN,person.travel,time)/Math.PI)});
      }
    }
    if(this.release?.caught&&time-this.release.caughtAt<1.2&&dist(FLOAT)<23){
      audio.push({id:ID+"-ribbon-bell",kind:"browse-bell",x:RING[0],y:RING[1],z:RING[2],radius:21,
        gain:.33,pitch:1.36,oneShot:true,event:1});
    }
    return {audio:audio,events:events,visiblePeople:count};
  };
  var TEAL_EDGE=[.274,.480,.434];
  return Object.freeze({Controller:Controller,PEOPLE_COUNT:2,mainLoad:mainLoad,hostGrip:hostGrip,looseLoad:looseLoad,RING:RING});
});
