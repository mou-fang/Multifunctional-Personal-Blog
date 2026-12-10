/* A worn desk fan is carried into Wa Feng's recessed workshop and tested on its original bench. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-amenities.js"):root.CityShuttleAmenities,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-flower-bus.js"):root.CityShuttleFlowerBus);
  if(node)module.exports=api;
  if(root)root.CityShuttleFanRepair=api;
})(typeof window!=="undefined"?window:globalThis,function(Amenities,Actors,Motion){
  "use strict";
  var ID="fan-repair",FLOOR=.421,ALLEY=.3775,TOP=1.298,WEST=-Math.PI/2,EAST=Math.PI/2,TAU=Math.PI*2;
  var ROOM={id:ID,name:"试风间",width:4.76,depth:4.09,sign:52,color:[.428,.533,.480]};
  var WOOD=[.49,.335,.236],EDGE=[.326,.245,.184],JADE=[.300,.446,.410],LACQUER=[.397,.553,.494];
  var DARK=[.248,.294,.27],WIRE=[.548,.564,.494],BRASS=[.692,.513,.253],CREAM=[.791,.756,.582],PAPER=[.894,.841,.644];
  var METAL={material:21,solid:false},ENAMEL={material:22,wx:.14,wy:.19,solid:false},
    TIMBER={material:26,wx:.23,wy:.40},CARD={material:24,wx:.21,wy:.23,solid:false};
  var OWNER=Object.assign({},Actors.PROFILES[2],{bag:false,worn:true,cloth:[2,1],top:[.646,.394,.302]});
  var REPAIRER=Object.assign({},Actors.PROFILES[21],{bag:false,worn:true,cloth:[3,2],top:[.392,.521,.457]});
  var NEIGHBOUR=Object.assign({},Actors.PROFILES[18],{top:[.535,.377,.256],vest:false,cloth:[2,1]});
  var LABELS={approach:"街坊抱旧风扇进门",receive:"把风扇放上木台",open:"卸开正面护网",repair:"换好松脱的轴套",close:"扣回护网",test:"在木台上试风",papers:"风把收据吹到来客面前",return:"把修好的风扇抱回巷里",done:"试风结束，街坊收好散落的票据"};

  function at(room,depth,y,offset){return [room.x-room.side*depth,y,room.z+offset];}
  function clamp(t){return Math.min(1,Math.max(0,t));}
  function ease(t){t=clamp(t);return t*t*(3-2*t);}
  function mix(a,b,t){return a.map(function(value,i){return value+(b[i]-value)*t;});}
  function pose(p,yaw){return {x:p[0],y:p[1],z:p[2],yaw:yaw};}
  function xyz(p){return [p.x,p.y,p.z];}
  function direction(a,b){return Math.atan2(b[0]-a[0],b[2]-a[2]);}
  function angleDiff(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a));}
  function blend(a,b,t){return pose(mix(xyz(a),xyz(b),t),a.yaw+angleDiff(a.yaw,b.yaw)*t);}

  function shop(part,pipe,disk,drain){
    part("bench-top",3.343,TOP-.047,.177,1.016,.094,3.96,WOOD,TIMBER);
    part("bench-edge",2.810,TOP-.056,.177,.057,.102,3.99,EDGE,TIMBER);
    part("low-shelf",3.401,.775,.177,.842,.062,3.85,JADE,TIMBER);
    for(var end of [-1.62,1.96]){
      part("workbench-leg-"+end,3.376,.852,end,.735,.862,.105,EDGE,TIMBER);
      pipe("bench-brace-"+end,[2.986,.652,end],[3.727,1.15,end],.051,DARK);
    }
    part("wall-pegboard",4.022,2.056,.027,.066,1.04,3.77,[.569,.488,.356],{material:10,wx:.095,wy:.088,detail:4});
    for(var i=0;i<4;i++){
      var v=-1.52+i*.184;
      pipe("hanging-tool-"+i,[3.949,2.408-i*.067,v],[3.945,2.217-i*.129,v+.044],.030,WIRE);
      part("tool-handle-"+i,3.947,2.158-i*.129,v+.046,.062,.120,.048,i%2?JADE:BRASS,ENAMEL);
    }
    part("rubber-work-mat",3.405,TOP+.012,.072,.66,.023,.74,DARK,{material:13,solid:false});
    part("hub-parts-tray",3.020,TOP+.043,.54,.237,.086,.292,[.522,.437,.311],ENAMEL);
    part("tray-divider",3.024,TOP+.092,.553,.237,.020,.019,WIRE,METAL);
    part("guard-rest",3.127,TOP+.051,1.047,.303,.102,.096,EDGE,TIMBER);
    pipe("guard-rest-strut",[3.320,TOP+.043,.901],[3.411,TOP+.347,1.031],.049,DARK);
    part("bench-power-strip",3.955,1.431,1.53,.095,.124,.393,CREAM,ENAMEL);
    for(var g of [-1,1])part("socket-"+g,3.901,1.434,1.53+g*.111,.018,.074,.078,DARK,METAL);
    pipe("visible-conduit",[4.006,1.377,1.688],[4.005,2.744,1.688],.042,JADE);
    part("strip-switch",3.902,1.435,1.53,.018,.042,.027,[.682,.353,.241],ENAMEL);
    part("bench-lamp-casing",3.389,2.808,.067,.223,.096,1.36,JADE,ENAMEL);
    part("bench-lamp-lens",3.389,2.75,.067,.157,.028,1.267,[.91,.831,.596],
      {material:6,emission:3.58,parameter:5.78,solid:false});
    part("receipt-ledge",2.253,1.459,.914,.49,.058,.456,WOOD,TIMBER);
    pipe("receipt-ledge-brace",[2.381,1.424,.914],[2.473,.955,1.015],.059,DARK);
    part("spares-box-case",1.388,.722,1.678,.791,.592,.792,[.403,.404,.319],TIMBER);
    part("spares-box-lid",1.388,1.040,1.678,.828,.046,.830,WOOD,TIMBER);
    part("spares-box-handle",1.405,.916,1.236,.230,.061,.062,BRASS,ENAMEL);
    part("paper-notice-board",1.24,2.106,-2.299,.816,.596,.061,JADE,TIMBER);
    for(var i=0;i<3;i++)part("posted-work-ticket-"+i,.97+i*.24,2.19-(i%2)*.103,-2.260,.158,.228,.017,PAPER,CARD);
    part("under-bench-spares-crate",3.445,.614,-1.068,.58,.368,.444,WOOD,TIMBER);
    part("floor-patch",1.635,FLOOR+.006,-.051,1.326,.010,1.010,[.520,.547,.488],CARD);
    drain("alley-grate",.185,1.626,.212,.381);
  }

  function connect(plan){
    var room=Amenities.attach([plan],[[plan.district.id,"3-0-2",-1,ROOM,.54,1]])[0];
    var market=plan.network.roads.find(function(road){return road.id===plan.district.id+"-cross-street-3";});
    room.author=function(b){Amenities.draw(b,room,shop);};
    function spawn(id,label,p,target){
      var eye=at(room,...p),look=at(room,...target);
      return {id:ID+"-"+id,name:"瓦缝北坊 · "+label,x:eye[0],y:eye[1],z:eye[2],
        yaw:Math.atan2(look[0]-eye[0],eye[2]-look[2]),
        pitch:Math.atan2(look[1]-eye[1],Math.hypot(look[0]-eye[0],look[2]-eye[2]))};
    }
    var passage=Amenities.passage(room,"metro/dieyan-lanes");
    var entranceOffset=-.23;
    passage.points=[at(room,room.lane-room.x,2.16,entranceOffset),at(room,2.32,2.16,entranceOffset)];
    return {room:room,spawns:[spawn("door","试风间门口",[room.lane-room.x,2.16,entranceOffset],[3.06,2.16,entranceOffset]),
      spawn("bench","修风扇工作台",[1.03,2.08,-1.23],[3.09,1.70,.10]),
      spawn("test","纸带试风",[.075,2.205,.43],[2.09,1.46,.99])],passage:passage,market:market.cross};
  }

  function circle(base,radius,z,count){
    return Array.from({length:count},function(_,i){
      var theta=i*TAU/count;
      return Motion.worldPoint(base,[radius*Math.cos(theta),.455+radius*Math.sin(theta),z]);
    });
  }
  function disk(b,id,base,point,radius,depth,tint){
    b.cylinder(id,...Motion.worldPoint(base,point),radius,depth,radius,tint,
      {yaw:base.yaw,pitch:Math.PI/2,material:21,solid:false});
  }
  function fanModel(b,fan,guard,hub,wornHub,turns,spin){
    var p=function(q){return Motion.worldPoint(fan,q);};
    b.cylinder("pressed-enamel-foot",...p([0,.035,-.035]),.208,.070,.170,JADE,
      {yaw:fan.yaw,material:21,parameter:.91,solid:false});
    b.part("base-rubber-hem",...p([0,.013,-.03]),.374,.025,.279,DARK,Object.assign({yaw:fan.yaw},ENAMEL));
    b.part("front-switch",...p([.061,.078,.072]),.081,.022,.051,[.58,.346,.247],Object.assign({yaw:fan.yaw},ENAMEL));
    b.ball("pilot-light",...p([.114,.069,.095]),.012,.013,.012,spin>.045?[.59,.92,.45]:[.25,.35,.21],
      {material:6,emission:spin>.045?.82:0,solid:false});
    b.beam("cast-neck",p([0,.066,-.081]),p([0,.431,-.101]),.101,LACQUER,METAL);
    disk(b,"motor-shell",fan,[0,.455,-.120],.101,.170,LACQUER);
    disk(b,"vent-endcap",fan,[0,.455,-.211],.081,.035,DARK);
    disk(b,"shaft",fan,[0,.455,.024],.033,.107,BRASS);
    for(var side of [-1,1])b.beam("transport-bail-"+side,p([side*.09,.606,-.117]),p([side*.087,.738,-.116]),.023,DARK,METAL);
    b.beam("transport-handle",p([-.094,.734,-.116]),p([.094,.734,-.116]),.035,JADE,METAL);
    var rear=circle(fan,.258,-.016,18);
    b.ring("rear-ring",rear,.019,WIRE,METAL);
    for(var i=0;i<rear.length;i+=2)b.beam("rear-spoke-"+i,p([0,.455,-.090]),rear[i],.010,WIRE,METAL);

    for(var blade=0;blade<3;blade++){
      var theta=turns+blade*TAU/3,c=Math.cos(theta),s=Math.sin(theta);
      var shape=[[.047,-.026,.067],[.150,-.057,.086],[.209,-.036,.078],[.214,.017,.054],[.166,.076,.033],[.074,.025,.045]];
      var points=shape.map(function(v){return p([v[0]*c-v[1]*s,.455+v[0]*s+v[1]*c,v[2]]);});
      for(var i=1;i<5;i++)b.triangle("blade-"+blade+"-"+i,[points[0],points[i],points[i+1]],CREAM,ENAMEL);
    }
    if(spin>.55)b.cylinder("spinning-blade-sweep",...p([0,.455,.056]),.211,.017,.211,[.716,.767,.689],
      {yaw:fan.yaw,pitch:Math.PI/2,material:16,solid:false});
    b.cylinder("replacement-brass-bushing",...hub,.037,.021,.037,BRASS,{yaw:fan.yaw,pitch:Math.PI/2,material:21,solid:false});
    b.cylinder("old-brass-bushing",...wornHub,.039,.022,.039,[.428,.334,.196],
      {yaw:fan.yaw,pitch:Math.PI/2,roll:.20,material:21,solid:false});

    var rim=circle(guard,.258,.151,24),inner=circle(guard,.191,.192,16),centre=Motion.worldPoint(guard,[0,.455,.219]);
    b.ring("guard-rolled-edge",rim,.022,WIRE,METAL);
    b.ring("guard-inner-hoop",inner,.008,WIRE,METAL);
    for(var i=0;i<rim.length;i++)b.beam("guard-wire-"+i,rim[i],centre,.0075,WIRE,METAL);
    disk(b,"faded-centre-emblem",guard,[0,.455,.218],.049,.019,JADE);
    for(var i of [0,12,18]){
      var p0=rim[i];
      b.part("guard-spring-clip-"+i,p0[0],p0[1],p0[2],.072,.021,.023,DARK,Object.assign({yaw:guard.yaw},ENAMEL));
    }
  }

  function Controller(site){
    this.site=site;
    var room=site.room;
    this.entry=at(room,room.lane-room.x,ALLEY,1.40);
    this.work=at(room,2.438,FLOOR,-.265);
    this.exitTurn=[room.lane,ALLEY,site.market];
    this.exit=[room.lane+3.71,ALLEY,site.market+1.47];
    this.bench=pose(at(room,3.052,TOP+.025,.085),WEST);
    this.testPose=pose(xyz(this.bench),-.73);
    this.guardRest=pose(at(room,3.26,TOP+.102-.455+.258,1.047),WEST);
    this.tray=at(room,3.023,TOP+.105,.616);
    this.retired=at(room,3.023,TOP+.105,.481);
    this.repairer=pose(at(room,2.466,FLOOR,.580),2.26);
    this.neighbour=pose(at(room,1.38,FLOOR,.892),1.61);
    this.runner={pose:pose(this.entry,0),travel:0,speed:0,state:"approach",elapsed:0,plan:null};
    this.fan=this.carried();
    this.guard=this.fan;
    this.hub=this.tray;this.wornHub=Motion.worldPoint(this.fan,[0,.455,.103]);this.changed=false;
    this.spin=0;this.turns=0;this.oneShot=-Infinity;this.paperTime=-1;
  }
  Controller.prototype.carried=function(){
    var p=this.runner.pose;
    return pose(Motion.worldPoint(p,[0,.813,.428]),p.yaw+Math.PI);
  };
  Controller.prototype.state=function(name){
    this.runner.state=name;this.runner.elapsed=0;this.runner.plan=null;
  };
  Controller.prototype.mouthClear=function(people){
    var room=this.site.room;
    return !people.some(function(p){
      return !p.hidden&&Math.abs(p.pose.x-room.lane)<.88&&Math.abs(p.pose.z-room.z)<1.01&&p.pose.y<1.25;
    });
  };
  Controller.prototype.walk=function(dt,ground,people){
    var r=this.runner,previous=Object.assign({},r.pose),travel=r.travel,index=r.plan.index;
    var completed=Motion.advanceRider(r,dt,ground),p=r.pose;
    var conflict=people.some(function(q){
      if(q.hidden||Math.abs(q.pose.y-p.y)>.86)return false;
      var dx=q.pose.x-p.x,dz=q.pose.z-p.z;
      if(Math.abs(dx)>=.74||Math.abs(dz)>=.74)return false;
      var distance=dx*dx+dz*dz;
      return distance<.74**2&&distance<(q.pose.x-previous.x)**2+(q.pose.z-previous.z)**2;
    });
    if(conflict){
      Object.assign(r.pose,previous);r.speed=0;r.travel=travel;r.plan.index=index;
    }else if(completed){
      this.state(r.state==="approach"?"receive":"done");
    }
  };
  Controller.prototype.update=function(dt,time,ground,people){
    var r=this.runner,room=this.site.room;
    r.elapsed+=dt;r.speed=0;
    var age=r.elapsed;
    if(r.plan){
      this.walk(dt,ground,people);
    }else if(r.state==="approach"&&this.mouthClear(people)){
      Motion.startMotion(r,"approach",[at(room,room.lane-room.x,ALLEY,.55),at(room,.56,FLOOR,-.16),this.work],1.09);
    }else if(r.state==="return"&&age>2.2&&this.mouthClear(people)){
      Motion.startMotion(r,"return",[at(room,.56,FLOOR,-.21),at(room,room.lane-room.x,ALLEY,-.87),this.exitTurn,this.exit],1.19);
    }else{
      var next={receive:[2.40,"open"],open:[3.32,"repair"],repair:[4.60,"close"],close:[3.44,"test"],
        test:[3.14,"papers"],papers:[5.62,"return"]}[r.state];
      if(next&&age>=next[0]){
        this.state(next[1]);
        if(next[1]==="papers"){this.paperTime=time;this.oneShot=time;}
      }
    }

    age=r.elapsed;
    var state=r.state,carry=this.carried(),fan=this.bench,guard=this.bench;
    if(state==="approach"||state==="done"||state==="return"&&r.plan)fan=carry;
    else if(state==="receive")fan=blend(carry,this.bench,ease((age-.18)/1.85));
    else if(state==="test")fan=blend(this.bench,this.testPose,ease(age/.95));
    else if(state==="papers")fan=this.testPose;
    else if(state==="return")fan=blend(this.testPose,carry,ease((age-.34)/1.73));
    var lift=state==="open"?ease((age-.36)/2.42):state==="repair"?1:state==="close"?1-ease((age-.21)/2.46):0;
    guard=lift>0?blend(this.bench,this.guardRest,lift):fan;
    if(lift>0){
      guard.x-=Math.sin(Math.PI*lift)*.244;guard.y+=Math.sin(Math.PI*lift)*.152;
    }
    var target=Motion.worldPoint(fan,[0,.455,.103]);
    this.changed=!['approach','receive','open','repair'].includes(state)||state==="repair"&&age>=2.96;
    this.hub=this.changed?target:state==="repair"?mix(this.tray,target,ease((age-1.1)/1.86)):this.tray;
    this.wornHub=this.changed?this.retired:state==="repair"?mix(target,this.retired,ease((age-.20)/.86)):target;
    this.fan=fan;this.guard=guard;
    this.spin=state==="test"?ease(age/2.28):state==="papers"?1-ease((age-1.45)/1.49):0;
    this.turns=(this.turns+dt*this.spin*TAU*8.5)%TAU;
  };
  Controller.prototype.blocks=function(p,radius){
    var room=this.site.room,limit=(radius+.34)**2;
    if(Math.abs(p.x-room.x)>5.2||Math.abs(p.y-FLOOR)>1.1)return false;
    var laneOffset=p.z-room.z;
    if(laneOffset>3.4||laneOffset<this.site.market-room.z-1.4)return false;
    var runner=this.runner.pose;
    if((p.x-runner.x)**2+(p.z-runner.z)**2<limit)return true;
    if(Math.abs(laneOffset)>3.2)return false;
    return (p.x-this.repairer.x)**2+(p.z-this.repairer.z)**2<limit||
      (p.x-this.neighbour.x)**2+(p.z-this.neighbour.z)**2<limit;
  };

  function person(b,id,p,profile,hands,inspect,speed,travel,camera,time){
    var model=Object.assign({},p,{inspect:inspect});
    if(hands)model.handTargets=hands.map(function(h){
      if(!h)return null;
      var dx=h[0]-p.x,dz=h[2]-p.z,s=Math.sin(p.yaw),c=Math.cos(p.yaw);
      return [dx*c-dz*s,h[1]-p.y,dx*s+dz*c];
    });
    var distance=Math.hypot(p.x-camera[0],p.y-camera[1],p.z-camera[2]);
    Actors.drawPerson(b,ID+"-"+id,model,profile,speed>.018?"walk":"wait",time,speed,distance,travel);
  }
  function note(u,y,v,w,turn){return {u:u,y:y,v:v,w:w,turn:turn};}
  var RECEIPTS=[note(2.31,1.496,.914,.134,0),note(2.342,1.504,.771,.107,.21),note(2.282,1.507,1.041,.116,.41)];
  function receipts(time){
    if(time<0)return RECEIPTS;
    return RECEIPTS.map(function(start,i){
      var t=clamp((time-i*.14)/(1.49+i*.24)),carry=ease(t),gather=ease((time-3.02-i*.16)/.86);
      var u=start.u+(1.53-i*.15-start.u)*carry,y=start.y+Math.sin(t*Math.PI)*(.54-i*.096)+(1.070-start.y)*t*t;
      var v=start.v+(1.52+i*.15-start.v)*carry;
      return note(u+(1.47-u)*gather,y+i*.010*gather,v+(1.58-v)*gather,start.w,start.turn+(2.5+i*.37)*Math.sin(t*5)*Math.sin(Math.PI*t));
    });
  }
  Controller.prototype.draw=function(b,camera,inView,time){
    var room=this.site.room,r=this.runner,age=r.elapsed,state=r.state;
    var centre={x:room.lane,y:1.25,z:room.z};
    var result={visiblePeople:0,audio:[],events:[]};
    if(!inView(centre,7,91))return result;
    var paperAge=this.paperTime<0?-1:time-this.paperTime;
    var notes=receipts(paperAge);
    var fan=this.fan,grid=this.guard,hub=this.hub,wornHub=this.wornHub,neighbour=this.neighbour,repairer=this.repairer;
    var holds=state==="approach"||state==="receive"&&age<2.06||state==="return"&&(r.plan||age>1.08)||state==="done";
    var hands=holds?[Motion.worldPoint(fan,[.162,.12,-.021]),Motion.worldPoint(fan,[-.161,.120,-.023])]:null;
    person(b,"owner",r.pose,OWNER,hands,state==="receive"?.19*Math.sin(Math.PI*clamp(age/2.40)):0,r.speed,r.travel,camera,time);
    var technician=null,tool=null;
    if(state==="open"||state==="close"){
      technician=[Motion.worldPoint(grid,[.147,.428,.186]),Motion.worldPoint(grid,[-.161,.374,.178])];
    }else if(state==="repair"){
      var turn=.023*Math.sin(age*8.9),part=age<1.09?wornHub:hub;
      technician=[Motion.worldPoint(fan,[.142,.292,.012]),[part[0]-.128,part[1]+.019+turn,part[2]+.034]];
      tool=technician[1];
    }else if(state==="test"&&age<1.05){
      technician=[null,Motion.worldPoint(fan,[.062,.094,.081])];
    }
    person(b,"technician",repairer,REPAIRER,technician,technician?.27:0,0,0,camera,time);
    var startle=paperAge<0?0:ease(paperAge/.46)*(1-ease((paperAge-1.62)/.51));
    var collecting=paperAge<0?0:ease((paperAge-2.18)/.41)*(1-ease((paperAge-3.39)/.69));
    var observer=Object.assign({},neighbour,{yaw:neighbour.yaw-.29*startle-1.34*collecting});
    var neighbourHands=null;
    if(startle>.008){
      neighbourHands=[Motion.worldPoint(observer,[-.32,1.05+.45*startle,.292]),Motion.worldPoint(observer,[.29,1.06+.43*startle,.30])];
    }else if(collecting>.009){
      var slip=notes[Math.min(2,Math.max(0,Math.floor((paperAge-3.02)/.16)))];
      neighbourHands=[at(room,1.152,1.12,1.45),at(room,slip.u,slip.y+.056,slip.v)];
    }
    person(b,"neighbour",observer,NEIGHBOUR,neighbourHands,collecting*.92,0,0,camera,time);
    b.site(ID+"-objects","瓦缝试风间的风扇、护网与收据",0,0,"旧风扇随街坊移动，修理后用散票试风",function(){
      fanModel(b,fan,grid,hub,wornHub,this.turns,this.spin);
      if(tool){
        b.beam("screwdriver-shank",tool,[part[0]-.024,part[1]+.011,part[2]],.017,WIRE,METAL);
        b.part("screwdriver-handle",tool[0]-.037,tool[1],tool[2],.083,.039,.043,[.687,.339,.223],ENAMEL);
      }
      for(var [i,n] of notes.entries()){
        var p=at(room,n.u,n.y,n.v),options=Object.assign({pitch:n.turn,roll:-n.turn*.61,yaw:i*.46+n.turn},CARD);
        b.part("receipt-"+i,...p,.166,.009,n.w,PAPER,options);
      }
    }.bind(this));
    result.visiblePeople=3;
    if(this.spin>.045)result.audio.push({id:ID+"-motor",kind:"machinery",x:fan.x,y:fan.y+.46,z:fan.z,
      radius:12,gain:.12+.13*this.spin,pitch:1.16+.73*this.spin});
    if(time-this.oneShot<.6)result.audio.push({id:ID+"-paper",kind:"paper-rustle",x:room.x+2,y:1.19,z:room.z,
      radius:9,gain:.50,pitch:1.19,oneShot:true,event:1});
    if(r.speed>.028)result.audio.push({id:ID+"-steps",kind:"footsteps",x:r.pose.x,y:r.pose.y+.68,z:r.pose.z,
      radius:12,gain:.23,pitch:1,oneShot:true,event:Math.floor(Actors.gaitPhase("walk",OWNER,r.travel,time)/Math.PI)});
    result.events.push({id:ID,kind:"street-life",phase:state,label:"瓦缝试风间 · "+LABELS[state],x:centre.x,y:centre.y,z:centre.z,
      range:11,spinning:this.spin>.55,guardOff:state==="repair"});
    return result;
  };
  return Object.freeze({connect:connect,Controller:Controller,PEOPLE_COUNT:3,ID:ID,at:at});
});
