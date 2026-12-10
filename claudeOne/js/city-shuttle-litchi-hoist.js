/* One bundle of scallions moves from the market to the room above it. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-flower-bus.js"):root.CityShuttleFlowerBus,
    node?require("./city-shuttle-litchi-court.js"):root.CityShuttleLitchiCourt);
  if(node)module.exports=api;
  if(root)root.CityShuttleLitchiHoist=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors,Motion,Court){
  "use strict";
  var ID=Court.ID,P=Court.point,B=Court.BASKET,DECK=Court.DECK;
  var WEST=-Math.PI*.5,TWINE=[.627,.531,.352],WOOD=[.515,.366,.235],STEEL=[.328,.383,.348];
  var METAL={material:21,solid:false},SLAT={material:26,wx:.106,wy:.314,solid:false};
  var LOAD=[-1.117,1.017,-3.234],REST=Court.SHELF;
  var READY_END=1.6,LOAD_END=5.25,LIFT_END=16.9,TAKE_START=18.75,TAKE_END=21.43,RETURN_START=25.1,RETURN_END=35.6;
  var LABEL={
    ready:"茶铺备好葱束和空篮",load:"茶铺把一把葱扎成花束，放进吊篮",
    lift:"花束沿墙往上走，市集照常通行",take:"连廊上接过同一把葱",
    carry:"抱着葱花束穿连廊",set:"把葱花束摆上茶桌",
    done:"葱花束留在桌上，空篮回到茶铺"
  };
  var LOADER=Object.assign({},Actors.PROFILES[16],{worn:true,apron:true,bag:false,top:[.585,.461,.369],bottom:[.292,.365,.347]});
  var NEIGHBOUR=Object.assign({},Actors.PROFILES[2],{cat:true,bag:false,worn:true,top:[.389,.543,.470],bottom:[.276,.348,.387],cloth:[1,2]});
  function ease(t){t=Math.min(1,Math.max(0,t));return t*t*(3-2*t);}
  function span(age,start,end){return ease((age-start)/(end-start));}
  function mix(a,b,t){return a.map(function(v,i){return v+(b[i]-v)*t;});}
  function vec(p){return [p.x,p.y,p.z];}
  function pose(point,yaw){
    return {x:point[0],y:point[1],z:point[2],yaw:yaw,pitch:0,roll:0};
  }
  function turn(p,yaw,dt){
    var delta=yaw-p.yaw;
    p.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*8);
  }
  function part(b,id,at,w,h,d,tint,options){b.part(id,...P(...at),w,h,d,tint,options);}
  function beam(b,id,a,c,w,tint,options){b.beam(id,P(...a),P(...c),w,tint,options);}
  function gripPoint(phase){
    var [x,y,z]=Court.CRANK;
    return P(x+.126,y+Math.cos(phase)*.177,z+Math.sin(phase)*.177);
  }
  function bundleInBasket(y){return P(B.x+.162,y+.050,B.z-.042);}
  function heldBundle(person){return Motion.worldPoint(person,[.023,.966,.338]);}
  function local(p,q){
    var c=Math.cos(p.yaw),s=Math.sin(p.yaw),dx=q[0]-p.x,dz=q[2]-p.z;
    return [dx*c-dz*s,q[1]-p.y,dx*s+dz*c];
  }
  function flowerBundle(b,position,yaw,time){
    var holder=pose(position,yaw);
    function at(x,y,z){return Motion.worldPoint(holder,[x,y,z]);}
    b.site(ID+"-bouquet","送到连廊对面的葱花束",0,0,"同一把葱从茶铺上篮，经过绳轮、双手与茶桌",function(){
      for(var i=0;i<6;i++){
        var angle=i*2.399,dx=Math.cos(angle),dz=Math.sin(angle),length=.53+.044*(i%4);
        var base=at(dx*(.047+i*.007),.02,dz*.071),bulb=at(dx*.097,.223+i*.017,dz*.088);
        var tip=at(dx*(.148+.026*(i%3)),length,dz*.156);
        b.beam("pale-shank-"+i,base,bulb,.045,[.709,.744,.530],SLAT);
        b.ball("trimmed-root-"+i,...base,.022,.034,.023,[.801,.756,.577],{material:28,solid:false});
        b.beam("folded-leaf-"+i,bulb,tip,.037,i%2?[.307,.542,.262]:[.380,.611,.319],{material:4,solid:false});
        b.beam("leaf-curl-"+i,tip,at(dx*(.197+.019*i),length+.123-i*.008,dz*.197),.022,[.251,.508,.274],{material:4,solid:false});
      }
      for(var i=0;i<5;i++){
        var angle=i*Math.PI*2/5,end=angle+Math.PI*2/5;
        var a=at(.132*Math.cos(angle),.275,.128*Math.sin(angle)),c=at(.132*Math.cos(end),.274,.128*Math.sin(end));
        b.beam("cloth-tie-"+i,a,c,.021,[.665,.246,.191],{material:13,solid:false});
      }
      var flutter=.033*Math.sin(time*2.6),knot=at(.142,.277,.028);
      b.beam("ribbon-short",knot,at(.244,.181,.041+flutter),.021,[.696,.268,.198],{material:13,solid:false});
      b.beam("ribbon-long",knot,at(.194,.107,.117+flutter),.019,[.562,.192,.152],{material:13,solid:false});
    });
  }
  function drawLift(b,height,angle){
    b.site(ID+"-lift","绳轮、木篮和导轨",0,0,"篮底和吊绳沿同一根导轨升降",function(){
      part(b,"basket-base",[B.x,height+.031,B.z],.724,.062,.546,WOOD,SLAT);
      for(var side of [-1,1]){
        var x=B.x+side*.344,z=B.z+side*.258;
        part(b,"basket-guide-shoe-"+side,[B.x+side*.415,height+.161,B.z-.338],.118,.208,.08,STEEL,METAL);
        beam(b,"guide-shoe-arm-"+side,[x,height+.166,B.z-.216],[B.x+side*.401,height+.166,B.z-.338],.063,STEEL,METAL);
        for(var end of [-1,1]){
          var corner=[x,height+.356,B.z+end*.254];
          beam(b,"basket-stanchion-"+side+"-"+end,[x,height+.011,corner[2]],corner,.047,STEEL,METAL);
          beam(b,"bridle-"+side+"-"+end,corner,[B.x,height+.693,B.z],.013,TWINE,METAL);
        }
        for(var level of [.112,.205,.298]){
          part(b,"basket-cross-slat-"+side+"-"+level,[B.x,height+level,z],.716,.066,.024,WOOD,SLAT);
          part(b,"basket-side-slat-"+side+"-"+level,[x,height+level,B.z],.025,.066,.534,WOOD,SLAT);
        }
      }
      part(b,"lift-tag",[B.x,height+.203,B.z+.274],.174,.103,.019,[.61,.49,.284],METAL);
      beam(b,"lifting-rope",[B.x,height+.694,B.z],[B.x,B.pulley-.041,B.z],.019,TWINE,METAL);
      beam(b,"return-line-outside",[B.x-.232,height+.026,B.z-.145],[B.x-.214,.812,-2.308],.014,TWINE,METAL);
      beam(b,"return-line-inside",[B.x-.214,.812,-2.308],[B.x-.152,1.431,-2.842],.014,TWINE,METAL);
      b.cylinder("sheave",...P(B.x,B.pulley,B.z),.143,.077,.143,STEEL,{material:21,solid:false,roll:Math.PI*.5});
      beam(b,"pulley-axle",[B.x-.135,B.pulley,B.z],[B.x+.130,B.pulley,B.z],.053,WOOD,METAL);
      var [x,y,z]=Court.CRANK;
      var center=[x+.023,y,z],tip=[x+.023,y+Math.cos(angle)*.177,z+Math.sin(angle)*.177];
      beam(b,"crank-arm",center,tip,.042,STEEL,METAL);
      beam(b,"crank-grip",tip,[x+.187,tip[1],tip[2]],.052,WOOD,SLAT);
      beam(b,"crank-fixed-rope",[x-.032,y+.127,z],[x-.032,B.pulley-.127,z],.022,TWINE,METAL);
      beam(b,"crank-guide-rope",[x-.032,B.pulley-.127,z],[B.x,B.pulley-.127,B.z],.022,TWINE,METAL);
    });
  }
  function Controller(){
    this.started=false;this.age=0;this.phase="ready";this.basketY=B.low;this.angle=.19;
    this.bundle=P(...LOAD);this.bundleYaw=-.27;
    this.loader=pose(P(...Court.LOADER),.958);
    this.operator={pose:pose(P(...Court.OPERATOR),WEST),speed:0,travel:0,plan:null,arrived:null};
  }
  Controller.prototype.update=function(dt,observer,ground){
    var pivot=P(0,3,0);
    if(!this.started){
      if(!observer||Math.hypot(observer[0]-pivot[0],observer[1]-pivot[1],observer[2]-pivot[2])>26)return;
      this.started=true;
    }
    if(this.phase==="done")return;
    this.age+=dt;
    var age=this.age,actor=this.operator,p=actor.pose;
    var lift=span(age,LOAD_END,LIFT_END),down=span(age,RETURN_START,RETURN_END);
    this.basketY=B.low+(B.high-B.low)*(lift-down);
    this.angle=(this.basketY-B.low)/.154+.19;
    actor.speed=0;
    turn(this.loader,.958*(1-span(age,READY_END+.31,LOAD_END-.10)),dt);
    if(age<READY_END){
      this.phase="ready";
    }else if(age<LOAD_END){
      this.phase="load";
      var toBasket=span(age,READY_END+.51,LOAD_END-.28);
      this.bundle=mix(P(...LOAD),bundleInBasket(this.basketY),toBasket);
      this.bundle[1]+=.22*Math.sin(Math.PI*toBasket);
      this.bundleYaw=-.27+toBasket*.78;
    }else if(age<LIFT_END){
      this.phase="lift";this.bundle=bundleInBasket(this.basketY);
    }else if(age<TAKE_END){
      this.phase="take";
      var position=mix(P(...Court.OPERATOR),P(...Court.TAKE),span(age,LIFT_END,TAKE_START-.12));
      var moved=Math.hypot(position[0]-p.x,position[2]-p.z);
      actor.speed=moved/dt;actor.travel+=moved;
      Object.assign(p,pose(position,WEST));
      var held=span(age,TAKE_START,TAKE_END-.31);
      this.bundle=mix(bundleInBasket(this.basketY),heldBundle(p),held);
      this.bundle[1]+=.19*Math.sin(Math.PI*held);
      this.bundleYaw=.51+p.yaw*held;
    }else if(actor.arrived===null){
      if(!actor.plan)Motion.startMotion(actor,"carry",[
        P(-.69,DECK,-1.32),P(-.53,DECK,.32),P(-.50,DECK,2.34),P(-.31,DECK,3.71),P(-.45,DECK,4.82)
      ],.99);
      this.phase="carry";
      if(Motion.advanceRider(actor,dt,ground)){actor.plan=null;actor.arrived=age;}
      this.bundle=heldBundle(p);this.bundleYaw=p.yaw+.51;
    }else{
      this.phase="set";
      turn(p,0,dt);
      var place=span(age,actor.arrived+.32,actor.arrived+2.57);
      this.bundle=mix(heldBundle(p),P(...REST),place);
      this.bundleYaw=p.yaw*(1-place)+.22;
      if(age>=Math.max(RETURN_END,actor.arrived+3.17)){this.phase="done";this.bundle=P(...REST);}
    }
  };
  Controller.prototype.blocks=function(p,radius){
    var [x,,z]=P(0,0,0);
    if(Math.abs(p.x-x)>5.6||Math.abs(p.z-z)>6.7)return false;
    return [this.loader,this.operator.pose].some(function(actor){
      return Math.abs(actor.y-p.y)<1.07&&Math.hypot(actor.x-p.x,actor.z-p.z)<radius+.38;
    });
  };
  function drawPerson(b,id,p,profile,camera,time,speed,travel,hands){
    var drawn=Object.assign({},p);
    if(hands)drawn.handTargets=hands.map(function(hand){return hand?local(p,hand):null;});
    var distance=Math.hypot(p.x-camera[0],p.y-camera[1],p.z-camera[2]);
    Actors.drawPerson(b,ID+"-"+id,drawn,profile,speed>.063?"walk":"wait",time,speed,distance,travel);
  }
  function hands(at,side){
    return [at.map(function(v,i){return v+side[i];}),at.map(function(v,i){return v-side[i];})];
  }
  Controller.prototype.draw=function(b,camera,inView,time){
    var [x,y,z]=P(0,4.3,0),out={audio:[],events:[],visiblePeople:0};
    if(!inView({x:x,y:y,z:z},7,120))return out;
    drawLift(b,this.basketY,this.angle);
    flowerBundle(b,this.bundle,this.bundleYaw,time);
    var actor=this.operator,p=actor.pose,age=this.age;
    var bottom=this.phase==="load"&&age>READY_END+.26?hands(this.bundle.map(function(v,i){return i===1?v+.181:v;}),[.102,0,0]):null;
    if(age>RETURN_START&&age<RETURN_END){
      var draw=Math.sin((age-RETURN_START)*4.6);
      bottom=[P(B.x-.144,1.20+draw*.19,-2.824),P(B.x-.126,1.22-draw*.15,-2.836)];
    }
    var upper=null;
    if(this.phase==="lift"){upper=[null,gripPoint(this.angle)];}
    if((this.phase==="take"&&age>TAKE_START-.13)||this.phase==="carry"||(this.phase==="set"&&age<actor.arrived+2.85)){
      var s=Math.sin(p.yaw),c=Math.cos(p.yaw);
      upper=hands(this.bundle.map(function(v,i){return i===1?v+.171:v;}),[.109*c,0,-.109*s]);
    }
    drawPerson(b,"loader",this.loader,LOADER,camera,time,0,0,bottom);
    drawPerson(b,"neighbour",p,NEIGHBOUR,camera,time,actor.speed,actor.travel,upper);
    if(this.phase==="lift"||age>RETURN_START&&age<RETURN_END){
      var origin=P(...Court.CRANK);
      out.audio.push({id:ID+"-turning",kind:"machinery",x:origin[0],y:origin[1],z:origin[2],radius:15,gain:.14,pitch:.77});
    }
    if(actor.speed>.09){
      out.audio.push({id:ID+"-steps",kind:"footsteps",x:p.x,y:p.y+.22,z:p.z,radius:9,gain:.19,pitch:.95,
        oneShot:true,event:Math.floor(Actors.gaitPhase("walk",NEIGHBOUR,actor.travel,time)/Math.PI)});
    }
    out.visiblePeople=2;
    out.events.push({id:ID,kind:"street-life",phase:this.phase,label:"荔枝围吊篮 · "+LABEL[this.phase],
      x:x,y:this.bundle[1],z:z,range:18});
    return out;
  };
  return Object.freeze({Controller:Controller,PEOPLE_COUNT:2});
});
