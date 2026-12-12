/* Residents and parcels remain in the same world while they use route 17. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-streets.js"):root.CityShuttleStreets,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-flower-bus-sites.js"):root.CityShuttleFlowerBusSites);
  if(node)module.exports=api;
  if(root)root.CityShuttleFlowerBus=api;
})(typeof window!=="undefined"?window:globalThis,function(Streets,Actors,Sites){
  "use strict";
  var model=Actors.BOARDABLE,stops=Sites.STOPS,NEAR_EXIT=.92;
  var CARGO_HEIGHT=.246,CARGO_LENGTH=.348,CARGO_WIDTH=.455;
  var PERSONS=[
    {id:"tea-courier",home:0,delay:0,pace:1.04,cargo:true,profile:21,clothes:{cat:true,worn:true,top:[.258,.411,.374]}},
    {id:"mending-neighbour",home:0,delay:1.16,pace:.94,profile:2,clothes:{worn:true,top:[.636,.355,.266]}},
    {id:"quay-resident",home:1,delay:2.25,pace:1.02,profile:13,clothes:{tailored:true,jewelry:3,watch:true,top:[.497,.525,.41]}}
  ];
  var STAFF=Object.assign({},Actors.PROFILES[11],{top:[.665,.679,.537],longHair:true});
  var PICKUP=Sites.COUNTER;
  var RECEIPT={x:811.157,z:PICKUP.z-.387};
  var STAMP_DOCK={x:811.135,z:PICKUP.z-.102};
  var PRESS_AT=4.05;
  function smooth(t){t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);}
  function point(p){return {x:p[0],y:p[1],z:p[2]};}
  function xyz(p){return [p.x,p.y,p.z];}
  function turn(a,b){return Math.atan2(b[0]-a[0],b[2]-a[2]);}
  function easeTurn(yaw,desired,dt){
    var delta=Math.atan2(Math.sin(desired-yaw),Math.cos(desired-yaw));
    return yaw+delta*Math.min(1,dt*9);
  }
  function worldPoint(pose,local){
    var turn=Math.sin(pose.yaw),forward=Math.cos(pose.yaw);
    var up=Math.sin(pose.pitch||0),level=Math.cos(pose.pitch||0);
    var y=local[1]*level-local[2]*up,z=local[1]*up+local[2]*level;
    return [pose.x+local[0]*forward+z*turn,pose.y+y,pose.z-local[0]*turn+z*forward];
  }
  function routeAhead(v,stop){
    var length=v.route._path.length;
    return (stop.distance-v.distance+length)%length;
  }
  function beginService(v,stop){
    v.distance=stop.distance;
    v.speed=0;
    v.servedStop=stop.id;
    v.approach=null;
    v.service={stop:stop,elapsed:0,closing:0};
    v.spec.atStop=true;
  }
  function traffic(v,target){
    v.approach=null;
    if(v.service)return 0;
    for(var stop of v.route.busStops){
      var ahead=routeAhead(v,stop);
      if(v.servedStop===stop.id){
        if(ahead>50&&ahead<v.route._path.length-48)v.servedStop=null;
        else continue;
      }
      if(ahead>=45)continue;
      if(ahead<=.025&&v.speed<.65){
        beginService(v,stop);
        return 0;
      }
      v.approach=stop;
      target=Math.min(target,Math.sqrt(2*2.26*ahead));
    }
    return target;
  }
  function limitTravel(v,speed,dt){
    return v.approach?Math.min(speed,routeAhead(v,v.approach)/dt):speed;
  }
  function berthOffset(stop){return stop.berthZ===undefined?stop.x-stop.berth:stop.berthZ-stop.z;}
  function curbOffset(stop){return stop.curbZ===undefined?stop.x-stop.curb:stop.curbZ-stop.z;}
  function lane(v,distance){
    var length=v.route._path.length,lateral=v.route.lane;
    for(var stop of v.route.busStops){
      var d=(distance-stop.distance+length*1.5)%length-length*.5;
      var merge=smooth((stop.merge-Math.abs(d))/(stop.merge-8));
      lateral+=(berthOffset(stop)-v.route.lane)*merge;
    }
    return lateral;
  }
  function at(v,distance){
    var length=v.route._path.length,d=(distance+length)%length;
    return Streets.sample(v.route,d,lane(v,d));
  }
  function fittedPose(v,distance,ground){
    var p=at(v,distance),a=at(v,distance-.57),b=at(v,distance+.57);
    p.yaw=Math.atan2(b.x-a.x,b.z-a.z);
    var above=p.y+.8;
    p.y+=.19;
    return wheelSupport(p,ground,above);
  }
  function vehiclePose(v,ground){
    if(v.manual)return wheelSupport({...v.manual.pose},ground,v.manual.pose.y+.50);
    return fittedPose(v,v.distance,ground);
  }
  function wheelSupport(p,ground,above){
    if(!ground)return p;
    var floors=[];
    for(var axle of [model.frontAxle,model.rearAxle])for(var side of [-1,1]){
      var [x,,z]=worldPoint(p,[side*model.track,0,axle]);
      floors.push(ground(x,z,above));
    }
    if(!floors.every(Number.isFinite))return p;
    var front=(floors[0]+floors[1])*.5,rear=(floors[2]+floors[3])*.5;
    p.pitch=Math.atan2(rear-front,model.frontAxle-model.rearAxle);
    var slope=Math.sin(p.pitch),vertical=Math.cos(p.pitch);
    p.y=front+model.frontAxle*slope;
    p.wheelY=floors.map(function(floor,i){
      var axle=i<2?model.frontAxle:model.rearAxle;
      return (floor-p.y+model.wheelRadius+axle*slope)/vertical;
    });
    return p;
  }
  function threshold(stop,extension){
    return {run:(curbOffset(stop)-berthOffset(stop)-model.edge+.045)*extension,
      rise:(stop.landing-Sites.ROAD_FLOOR-model.step)*extension};
  }
  function setEntrance(v,opening,extension){
    v.spec.doorOpen=opening;
    v.spec.threshold=extension>.001?threshold(v.service.stop,extension):null;
  }
  function advanceEntrance(v,dt){
    var service=v.service;
    if(!service)return false;
    service.elapsed+=dt;
    if(service.closing){
      service.closing+=dt;
      setEntrance(v,1-smooth(service.closing/.89),1-smooth(service.closing/.53));
      if(service.closing>=.89){v.service=null;v.spec.atStop=false;}
      return false;
    }
    var extension=smooth((service.elapsed-.59)/.47);
    setEntrance(v,smooth(service.elapsed/.88),extension);
    return extension===1;
  }
  function waitPoint(stop,index){
    return [stop.curb-2.83,stop.frontage,stop.z-model.door+1.36+index*1.04];
  }
  function venue(stop,rider){
    if(stop===stops[0]){
      // The old counter is under the same eaves as the laundry storefront.
      return rider.index===0?[808.69,.427,1783.73]:
        rider.index===1?[808.52,.337,1782.37]:[809.89,.337,1781.58];
    }
    if(rider.cargo)return [812.705,.412,PICKUP.z];
    return [813.29,.412,1691.96-rider.index*.54];
  }
  function access(stop,rider){
    var dest=venue(stop,rider),q=waitPoint(stop,rider.index);
    if(stop===stops[0])return [dest,[811.73,.427,dest[2]],[811.73,.427,q[2]],q];
    return [dest,[813.75,.412,dest[2]-.31],[813.75,.412,q[2]],q];
  }
  function fromDoor(stop,rider){
    var destination=venue(stop,rider);
    if(stop===stops[0])return [[811.73,.427,stop.z-model.door],[811.73,.427,destination[2]],destination];
    return [[814.12,.412,stop.z-model.door],[814.12,.412,destination[2]-.23],destination];
  }
  function startMotion(rider,state,points,pace){
    rider.state=state;
    rider.elapsed=0;
    rider.plan={points:points,index:0,pace:pace};
  }
  function groundRider(rider,ground){
    if(!ground||rider.bus)return;
    var p=rider.pose,floor=ground(p.x,p.z,p.y+.46);
    if(Number.isFinite(floor)&&Math.abs(floor-p.y)<.24)p.y=floor;
  }
  function advance(rider,dt,ground){
    var current=xyz(rider.pose),budget=dt*rider.plan.pace,travel=0,heading=rider.pose.yaw;
    while(budget>0&&rider.plan.index<rider.plan.points.length){
      var goal=rider.plan.points[rider.plan.index],delta=goal.map(function(n,i){return n-current[i];});
      var length=rider.bus?Math.hypot(...delta):Math.hypot(delta[0],delta[2]);
      if(Math.hypot(delta[0],delta[2])>.01)heading=turn(current,goal);
      var step=Math.min(budget,length);
      current=length>.00001?current.map(function(n,i){return n+delta[i]*step/length;}):goal;
      budget-=step;travel+=step;
      if(length-step<.00001)rider.plan.index++;
    }
    Object.assign(rider.pose,point(current),{yaw:easeTurn(rider.pose.yaw,heading,dt)});
    groundRider(rider,ground);
    rider.speed=travel/dt;
    rider.travel+=travel;
    return rider.plan.index===rider.plan.points.length;
  }
  function seatCoordinates(seat){return Array.isArray(seat)?seat:model.seats[seat];}
  function platformPoint(stop,setback,height){
    var [forwardX,forwardZ]=stop.forward||[0,-1],lateral=curbOffset(stop)+setback;
    return [stop.x+forwardX*model.door+forwardZ*lateral,height,stop.z+forwardZ*model.door-forwardX*lateral];
  }
  function onPlatform(stop,player){
    var [forwardX,forwardZ]=stop.forward||[0,-1];
    return (player.x-stop.x)*forwardZ-(player.z-stop.z)*forwardX>=curbOffset(stop)+.24;
  }
  function doorPath(stop,pose,index){
    var ramp=threshold(stop,1),seat=seatCoordinates(index);
    return [
      platformPoint(stop,1.70,stop.frontage),platformPoint(stop,.17,stop.landing),
      worldPoint(pose,[model.edge+ramp.run*.48,model.step+ramp.rise*.48,model.door]),
      worldPoint(pose,[1.02,model.step,model.door]),worldPoint(pose,[.49,model.floor,model.door]),
      worldPoint(pose,[.15,model.floor,model.door]),worldPoint(pose,[.13,model.floor,seat[1]+.38])
    ];
  }
  function seatPoint(pose,index,offset){
    var seat=seatCoordinates(index);
    return worldPoint(pose,[seat[0],model.floor,seat[1]+offset]);
  }
  function mergeState(rider,seatBlend,pose,dt){
    Object.assign(rider.pose,point(seatPoint(pose,rider.seat,.38*(1-seatBlend))),
      {yaw:easeTurn(rider.pose.yaw,pose.yaw,dt),pitch:pose.pitch,seatBlend:seatBlend});
  }
  function Controller(vehicles){
    this.traffic=vehicles;
    this.vehicles=vehicles.filter(function(v){return v.spec.boardable&&v.route.id===Sites.ROUTE;});
    this.stampedVisit=0;
    this.receipts=0;
    this.riders=PERSONS.map(function(data,i){
      var rider=Object.assign({},data,{index:i,at:stops[data.home],state:"visit",elapsed:-data.delay,
        seat:null,bus:null,travel:0,speed:0,visits:0,profile:Object.assign({},Actors.PROFILES[data.profile],data.clothes)});
      rider.pose=Object.assign(point(venue(rider.at,rider)),{yaw:rider.at===stops[0]?1.44:0});
      return rider;
    });
    var first=this.vehicles.find(function(v){return v.id===Sites.ROUTE+"-6";});
    if(first){
      first.distance=first.route.busStops.find(function(s){return s.id===stops[0].id;}).distance-22.3;
      first.speed=5.8;
    }
  }
  Controller.prototype.update=function(dt,ground,vehicles){
    if(vehicles!==this.traffic){
      this.traffic=vehicles;
      this.vehicles=vehicles.filter(function(v){return v.spec.boardable&&v.route.id===Sites.ROUTE;});
    }
    var poses=new Map();
    for(var v of this.vehicles)poses.set(v,vehiclePose(v,ground));
    for(var rider of this.riders){
      rider.elapsed+=dt;
      rider.speed=0;
      if(rider.state==="queue")rider.pose.yaw=easeTurn(rider.pose.yaw,Math.PI*.47,dt);
      if(rider.state==="visit"&&rider.elapsed>=(rider.visits?11+rider.index*2:0)){
        startMotion(rider,"approach",access(rider.at,rider).slice(1),rider.pace);
      }
      if(rider.plan){
        if(!advance(rider,dt,ground))continue;
        rider.plan=null;rider.elapsed=0;
        if(rider.state==="approach")rider.state="queue";
        else if(rider.state==="board")rider.state="sit";
        else if(rider.state==="exit"){
          rider.bus=null;rider.seat=null;
          delete rider.pose.pitch;
          startMotion(rider,"leave",fromDoor(rider.at,rider),rider.pace);
        }else if(rider.state==="leave"){
          rider.state="visit";rider.visits++;
        }
      }
      switch(rider.state){
        case "sit": {
          var seated=smooth(rider.elapsed/.74);
          mergeState(rider,seated,poses.get(rider.bus),dt);
          if(seated===1)rider.state="ride";
          break;
        }
        case "ride":
          mergeState(rider,1,poses.get(rider.bus),dt);
          break;
        case "rise": {
          var standing=smooth(rider.elapsed/.69),pose=poses.get(rider.bus);
          mergeState(rider,1-standing,pose,dt);
          if(standing===1){
            delete rider.pose.seatBlend;
            var order=doorPath(rider.at,pose,rider.seat).reverse();
            startMotion(rider,"exit",order,NEAR_EXIT);
          }
          break;
        }
        case "visit":
          if(rider.cargo&&rider.at===stops[1]){
            rider.pose.yaw=easeTurn(rider.pose.yaw,-Math.PI/2,dt);
            if(rider.elapsed>=PRESS_AT&&rider.visits!==this.stampedVisit){
              this.stampedVisit=rider.visits;
              this.receipts++;
            }
          }
          break;
      }
      groundRider(rider,ground);
    }
    for(var v of this.vehicles){
      if(!advanceEntrance(v,dt))continue;
      var service=v.service;
      if(service.playerCrossing)continue;
      var active=this.riders.filter(function(r){return r.bus===v;});
      if(active.some(function(r){return r.state!=="ride";}))continue;
      var exit=active.find(function(r){return r.dest.id===service.stop.id;});
      var station=stops.find(function(s){return s.id===service.stop.id;});
      if(exit){
        exit.state="rise";exit.elapsed=0;exit.at=station;
        continue;
      }
      var boarding=this.riders.find(function(r){return r.state==="queue"&&r.at===station;});
      var index=model.seats.findIndex(function(seat,i){return !active.some(function(r){return r.seat===i;});});
      if(boarding&&index>=0){
        var pose=poses.get(v),path=doorPath(station,pose,index);
        var seat=seatPoint(pose,index,.38);
        // Finish the sideways step at the real cushion coordinate.
        path.push(seat);
        boarding.bus=v;boarding.dest=stops[1-stops.indexOf(station)];boarding.seat=index;
        startMotion(boarding,"board",path,1.035);
      }else if(!v.manual&&service.elapsed>=6.0)service.closing=dt;
    }
  };
  Controller.prototype.doorsInUse=function(bus){
    var service=bus.service;
    if(!service)return false;
    var active=this.riders.filter(function(rider){return rider.bus===bus;});
    return service.playerCrossing||active.some(function(rider){
      return rider.state!=="ride"||rider.dest.id===service.stop.id;
    })||active.length<model.seats.length&&this.riders.some(function(rider){
      return rider.state==="queue"&&rider.at.id===service.stop.id;
    });
  };
  Controller.prototype.blocks=function(pose,radius){
    if(pose.x<804||pose.x>819||pose.z<1671||pose.z>1795)return false;
    return this.riders.some(function(r){
      if(r.state==="ride"||r.state==="sit"||r.state==="rise")return false;
      return Math.abs(r.pose.y-pose.y)<1.05&&Math.hypot(r.pose.x-pose.x,r.pose.z-pose.z)<radius+.45;
    });
  };
  function parcelLocal(rider,pose){
    var handover=rider.state==="visit"&&rider.visits&&rider.at===stops[1];
    var reach=handover?smooth((rider.elapsed-.63)/.88)*smooth((10.45-rider.elapsed)/.84):0;
    var top=PICKUP.y+CARGO_HEIGHT/2,carry=1.103-(rider.pose.seatBlend||0)*.337;
    if(reach>0)pose.inspect=reach*.49;
    return [0,carry+(top-pose.y-carry)*reach,.754*reach+.419*(1-reach),reach];
  }
  function drawParcel(b,pose,p){
    var id=Sites.ID+"-tea-tin",onCounter=p[3]>.995;
    b.site(id,"茶行布包",pose.x,pose.z,"由补衣巷送到北站收货窗的同一只茶行布包",function(){
      var e=new Actors.Emitter(b,pose),[x,y,z]=p;
      var wrap=[.666,.501,.258],strap=[.292,.381,.313];
      e.part("canvas-tin",[x,y,z],[CARGO_WIDTH,CARGO_HEIGHT,CARGO_LENGTH],wrap,{material:13,glyph:"="});
      e.part("stitched-lid",[x,y+.127,z],[.471,.032,.364],[.715,.572,.309],{material:13});
      for(var side of [-1,1]){
        e.part("cloth-strap-face-"+side,[x+side*.149,y,z+.176],[.026,.244,.011],strap,{material:13});
        e.part("cloth-strap-lid-"+side,[x+side*.149,y+.145,z],[.026,.009,.363],strap,{material:13});
      }
      e.beam("handle",[x-.09,y+.163,z-.045],[x+.09,y+.163,z-.045],.021,strap,{material:13});
      e.part("delivery-label",[x,y+.022,z+.182],[.176,.085,.010],[.76,.724,.506],{material:24});
      e.part("delivery-mark",[x-.046,y+.027,z+.191],[.042,.052,.012],[.277,.36,.305],{material:8,glyph:"T"});
      e.part("cotton-knot",[x+.15,y+.153,z-.062],[.063,.026,.055],strap,{material:13,roll:-.21});
    },{kind:onCounter?"delivered-parcel":"carried-parcel"});
  }
  function boardingSurface(p,ramp,ground){
    return function(x,z,y){
      var dx=x-p.x,dz=z-p.z,cos=Math.cos(p.yaw),sin=Math.sin(p.yaw);
      var across=dx*cos-dz*sin,along=dx*sin+dz*cos;
      if(along>model.doorMin&&along<model.doorMax&&across>.548&&across<model.edge+ramp.run){
        return p.y+model.step+ramp.rise*Math.max(0,(across-model.edge)/ramp.run);
      }
      if(Math.abs(across)<1.21&&along>-5.13&&along<5.23)return p.y+model.floor;
      return ground(x,z,y);
    };
  }
  function stampPose(elapsed){
    var outbound=smooth((elapsed-2.83)/.79),returning=smooth((elapsed-4.65)/.69);
    var across=outbound*(1-returning),lift=.143*(smooth((elapsed-2.57)/.42)-smooth((elapsed-3.62)/.43)+
      smooth((elapsed-4.24)/.41)-smooth((elapsed-5.35)/.39));
    return {x:STAMP_DOCK.x+(RECEIPT.x-STAMP_DOCK.x)*across,y:PICKUP.y+lift+.010*across,
      z:STAMP_DOCK.z+(RECEIPT.z-.029-STAMP_DOCK.z)*across};
  }
  function drawReceipt(b,stamp,marked){
    b.site(Sites.ID+"-receipt","收货凭条",0,0,"柜员取桌上的木章，在同一张凭条上盖收讫章并把章放回原处",function(){
      var paper=PICKUP.y+.004,wood=[.424,.27,.161],ink=[.56,.194,.156];
      b.part("receipt-slip",RECEIPT.x,paper,RECEIPT.z,.210,.008,.200,[.89,.826,.65],{material:24,solid:false});
      for(var j=0;j<3;j++){
        b.part("rule-"+j,RECEIPT.x-.068+j*.031,paper+.005,RECEIPT.z+.024,.009,.002,.109,[.465,.437,.386],
          {material:21,solid:false});
      }
      if(marked){
        var mid=RECEIPT.z-.029,r=.035,y=paper+.006;
        for(var side of [-1,1]){
          b.part("ink-side-"+side,RECEIPT.x+side*r,y,mid,.009,.003,r*2,ink,{material:13,solid:false});
          b.part("ink-end-"+side,RECEIPT.x,y,mid+side*r,r*2+.008,.003,.009,ink,{material:13,solid:false});
        }
        b.part("ink-centre",RECEIPT.x,y,mid,.035,.003,.013,ink,{material:13,solid:false});
      }
      b.part("stamp-base",stamp.x,stamp.y+.022,stamp.z,.102,.044,.105,wood,{material:26,solid:false});
      b.cylinder("stamp-shaft",stamp.x,stamp.y+.077,stamp.z,.020,.069,.020,wood,{material:26,solid:false});
      b.ball("stamp-knob",stamp.x,stamp.y+.118,stamp.z,.046,.035,.041,wood,{material:26,solid:false});
    },{kind:"parcel-receipt"});
  }
  Controller.prototype.draw=function(b,camera,visible,time,ground){
    var count=0,audio=[],events=[];
    for(var r of this.riders){
      if(!visible(r.pose,2,250))continue;
      var distance=Math.hypot(r.pose.x-camera[0],r.pose.y-camera[1],r.pose.z-camera[2]);
      var pose=Object.assign({},r.pose),id=Sites.ID+"-"+r.id;
      var mode=r.speed>.04?"walk":r.state==="ride"?"sit":r.state==="sit"||r.state==="rise"?"exit":"wait";
      var parcel=null;
      if(r.cargo){
        parcel=parcelLocal(r,pose);
        var released=r.elapsed>1.75&&r.elapsed<9.27&&r.at===stops[1]&&r.state==="visit";
        if(!released)pose.handTargets=[[-.224,parcel[1]+.011,parcel[2]+.021],[.224,parcel[1]+.011,parcel[2]+.021]];
      }
      if(ground&&mode==="walk"){
        pose.footGround=r.bus?.spec.threshold?boardingSurface(vehiclePose(r.bus,ground),r.bus.spec.threshold,ground):ground;
      }
      Actors.drawPerson(b,id,pose,r.profile,mode,time,r.speed,distance,r.travel);
      if(parcel&&distance<160)drawParcel(b,pose,parcel);
      if(r.speed>.06&&distance<34)audio.push({id:id,kind:"footsteps",x:pose.x,y:pose.y+.15,z:pose.z,
        event:Math.floor(Actors.gaitPhase("walk",r.profile,r.travel,time)/Math.PI),oneShot:true,gain:.29});
      count++;
    }
    var staff={x:810.42,y:.412,z:PICKUP.z,yaw:Math.PI/2};
    var courier=this.riders[0],atCounter=courier.at===stops[1]&&courier.state==="visit";
    var elapsed=atCounter?courier.elapsed:0,marked=this.stampedVisit>0&&(!atCounter||this.stampedVisit===courier.visits);
    if(visible(staff,2,85)){
      var stamp=stampPose(elapsed),grip=smooth((elapsed-2.05)/.52)*smooth((6.33-elapsed)/.59);
      if(grip>0){
        staff.inspect=.48*grip;
        var target=[staff.z-stamp.z,stamp.y+.130-staff.y,stamp.x-staff.x];
        var idle=[.198,.916,.267];
        staff.handTargets=[[-.194,.924,.425],target.map(function(p,i){return idle[i]+(p-idle[i])*grip;})];
      }
      Actors.drawPerson(b,Sites.ID+"-receiving-clerk",staff,STAFF,"wait",time,0,Math.hypot(staff.x-camera[0],staff.y-camera[1],staff.z-camera[2]));
      drawReceipt(b,stamp,marked);
      if(atCounter&&elapsed>=PRESS_AT&&elapsed<PRESS_AT+.46&&marked){
        audio.push({id:Sites.ID+"-receipt-stamp",kind:"trail-stamp",x:RECEIPT.x,y:PICKUP.y,z:RECEIPT.z,
          radius:12,gain:.32,oneShot:true,event:this.receipts});
      }
      count++;
    }
    for(var stop of stops){
      var bus=this.vehicles.find(function(v){return v.service?.stop.id===stop.id;});
      var crossing=bus&&this.riders.find(function(r){return r.bus===bus&&["board","exit","rise","sit"].includes(r.state);});
      var waiting=this.riders.some(function(r){return r.state==="queue"&&r.at===stop;});
      var parcelAtCounter=stop===stops[1]&&atCounter;
      var phase=parcelAtCounter?(marked?"received":"delivery"):crossing?(crossing.state==="board"||crossing.state==="sit"?"boarding":"alighting"):
        bus?(bus.service.closing?"closing":"docked"):waiting?"waiting":"open";
      var descriptions={boarding:"乘客正在上车",alighting:"乘客正在下车",closing:"关门发车",docked:"公交已到站",
        delivery:"收货窗核对茶行布包",received:"收货窗已盖收讫章",waiting:"街坊候车",open:"17 路北行"};
      events.push({kind:"street-life",id:Sites.ID+"-"+stop.id,phase:phase,x:stop.curb-2,z:stop.z-model.door,
        range:25,label:stop.name+" · "+descriptions[phase],bus:bus?.id||null});
    }
    return {audio:audio,events:events,visiblePeople:count};
  };
  return Object.freeze({Controller:Controller,traffic:traffic,limitTravel:limitTravel,vehiclePose:vehiclePose,fittedPose:fittedPose,beginService:beginService,
    advanceEntrance:advanceEntrance,worldPoint:worldPoint,doorPath:doorPath,platformPoint:platformPoint,onPlatform:onPlatform,seatPoint:seatPoint,mergeState:mergeState,
    startMotion:startMotion,advanceRider:advance,
    PEOPLE_COUNT:PERSONS.length+1});
});
