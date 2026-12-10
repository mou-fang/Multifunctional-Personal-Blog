/* One crate and two passengers follow the same timed, walk-on crossing. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-ferry-sites.js"):root.CityShuttleFerrySites,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-streets.js"):root.CityShuttleStreets,
    node?require("./city-shuttle-transit.js"):root.CityShuttleTransit);
  if(node)module.exports=api;
  if(root)root.CityShuttleFerry=api;
})(typeof window!=="undefined"?window:globalThis,function(Sites,Actors,Streets,Transit){
  "use strict";
  var X=Sites.X,DECK=Sites.DECK,N=Sites.NORTH,S=Sites.SOUTH,ID=Sites.ID;
  var E=Math.PI/2,W=-E,UP=Math.PI,DOWN=0;
  var READY=31.2,SAIL=37.0,HALF=8.32,RAMP=2.15,RAMP_WIDTH=2.12;
  var FIRST_STOP=38,STOP=25,OPEN_DELAY=.25,OPEN_DURATION=2.02,CLOSE_LEAD=2.10,CLOSE_DURATION=1.81;
  var HELMS=Object.freeze({
    "-1":Object.freeze({x:1.76,z:-3.95,yaw:UP,watchX:-1.78,watchZ:-5.37}),
    "1":Object.freeze({x:-1.76,z:4.99,yaw:DOWN,watchX:1.78,watchZ:5.22})
  });
  var CONSOLE_REACH=.59;
  var RACK={x:1.74,z:3.62,y:.744},COURIER_SEAT={x:-1.73,z:3.62},RIDER_SEAT={x:-1.73,z:-1.72};
  var PICKUP=[-5.86,S.counter.z],LOAD=[.87,S.berth+RACK.z],UNLOAD=[.87,N.berth+RACK.z],DROP=[6.43,N.counter.z];
  var GREEN=[.291,.447,.397],STEEL=[.464,.538,.475],CREAM=[.753,.744,.611],INK=[.254,.322,.293];
  var RUST=[.449,.290,.207],GOLD=[.652,.501,.278],JUTE=[.554,.433,.284],WOOD=[.543,.395,.238];
  var METAL={material:21}, SKIN={material:21,solid:false}, WOODEN={material:26,solid:false};
  var GLASS={material:16,solid:false}, TREAD={material:22,wx:.10,wy:.12};
  var PEOPLE={courier:Object.assign({},Actors.PROFILES[20],{apron:true,worn:true,bag:false,top:[.51,.43,.30],bottom:[.30,.37,.30],height:1.74}),
    passenger:Object.assign({},Actors.PROFILES[6],{bag:true,top:[.28,.47,.54],bottom:[.46,.39,.30],height:1.70}),
    captain:Object.assign({},Actors.PROFILES[12],{top:[.362,.493,.436],bottom:[.285,.355,.317],bag:false,height:1.76}),
    barista:Object.assign({},Actors.PROFILES[17],{jewelry:true,apron:true,bag:false,top:[.69,.57,.394],bottom:[.305,.333,.268],height:1.69})};
  var STATUS={loading:"老城果籃攤 · 理好送江對岸的貨",boarding:"舊渡口落板 · 果籃上船",seating:"果籃入架 · 乘客坐定",
    waiting:"渡口候船 · 讓開沿江水巴",casting:"收跳板 · 解纜出發",crossing:"過江小輪 · 正送果籃到北岸",
    docking:"靠妥北岸 · 放下跳板",ashore:"金融區渡口 · 提籃下船",receiving:"咖啡窗口 · 對貨簿收果",delivered:"同一籃水果，已送到江岸咖啡窗"};

  function clamp(t){return Math.max(0,Math.min(1,t));}
  function smooth(t){var f=clamp(t);return f*f*(3-2*f);}
  function lerp(a,b,t){return a+(b-a)*t;}
  function angle(a,b,t){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;}
  function bend(a,b,c){
    return Array.from({length:11},function(_,i){var t=i/10,s=1-t;
      return [s*s*a[0]+2*s*t*b[0]+t*t*c[0],s*s*a[1]+2*s*t*b[1]+t*t*c[1]];});
  }
  function route(points){var line={points:points.map(function(a){return [a[0],0,a[1]];})};line._path=Streets.segments(line);return line;}
  var BOARD=route([PICKUP].concat(bend([-1.13,S.counter.z],[0,S.counter.z],[0,S.counter.z-1.13]),
    bend([0,LOAD[1]+.88],[0,LOAD[1]],LOAD)));
  var BOARD_RIDER=route([[3.75,994.43]].concat(bend([.64,992.12],[0,991.62],[0,990.48]),
    bend([0,S.berth+RIDER_SEAT.z+.96],[0,S.berth+RIDER_SEAT.z],[-.96,S.berth+RIDER_SEAT.z]),[[RIDER_SEAT.x,S.berth+RIDER_SEAT.z]]));
  var LEAVE=route([UNLOAD].concat(bend([.50,UNLOAD[1]],[0,UNLOAD[1]],[0,UNLOAD[1]-.72]),
    bend([0,N.counter.z+1.26],[0,N.counter.z],[1.26,N.counter.z]),[DROP]));
  var LEAVE_RIDER=route([[RIDER_SEAT.x,N.berth+RIDER_SEAT.z]].concat(
    bend([-.78,N.berth+RIDER_SEAT.z],[0,N.berth+RIDER_SEAT.z],[0,N.berth+RIDER_SEAT.z-.92]),
    bend([0,702.69],[0,701.68],[-1.08,701.68]),[[-4.52,701.68]]));
  var SIT=route([LOAD,[COURIER_SEAT.x,LOAD[1]]]),RISE=route([[COURIER_SEAT.x,UNLOAD[1]],UNLOAD]);

  function berthZ(progress,from,to){return lerp(from.berth,to.berth,smooth(progress));}
  function crossingClear(depart,direction=-1,river){
    var from=direction>0?N:S,to=direction>0?S:N;
    for(var dt=0;dt<=SAIL;dt+=.25){
      var z=berthZ(dt/SAIL,from,to);
      for(var [index,service] of Transit.FERRY_SERVICES.entries()){
        var bus=river?river.pose(depart+dt,index):Transit.ferryPose(depart+dt,service[0],service[1]);
        if(Math.abs(bus.x-X)<37&&Math.abs(bus.z-z)<17.8)return false;
      }
    }
    return true;
  }
  function nextDeparture(earliest,direction,river){
    for(var t=earliest;t<=earliest+590;t+=.35)if(crossingClear(t,direction,river))return t;
    return Infinity;
  }
  function ramp(boat,side,down){
    var theta=1.205*(1-down),hinge=boat.z+side*HALF;
    return {side:side,down:down,hinge:hinge,tip:hinge+side*RAMP*Math.cos(theta),tipY:boat.y+RAMP*Math.sin(theta),pitch:-side*theta};
  }
  function boatAt(t,leg,down){
    var u=clamp((t-leg.departure)/SAIL);
    var speed=6*Math.abs(leg.destination.berth-leg.origin.berth)/SAIL*u*(1-u);
    var lift=.069*clamp(speed/4.0)*Math.sin((t-leg.departure)*1.72);
    var boat={x:X,y:DECK+(speed>0?lift:0),z:berthZ(u,leg.origin,leg.destination),speed:speed};
    boat.south=ramp(boat,1,leg.origin===S?down:0);
    boat.north=ramp(boat,-1,leg.origin===N?down:0);
    return boat;
  }
  function crewBoat(x,z,yaw,speed,t,bank,down,reverse){
    var lift=.069*clamp(speed/4.0)*Math.sin(t*1.72);
    var boat={x:x,y:DECK+lift,z:z,yaw:yaw,speed:speed,reverse:reverse};
    boat.south=ramp(boat,1,bank===S?down:0);
    boat.north=ramp(boat,-1,bank===N?down:0);
    return boat;
  }
  function deckPoint(boat,x,y,z){
    var yaw=boat.yaw||0,s=Math.sin(yaw),c=Math.cos(yaw);
    return [boat.x+x*c+z*s,boat.y+y,boat.z-x*s+z*c];
  }
  function bodyOnBoat(body,boat){
    var p=deckPoint(boat,body.x,body.y-boat.y,body.z-boat.z);
    return {...body,x:p[0]-X,z:p[2],yaw:body.yaw+(boat.yaw||0)};
  }
  function journey(origin,destination,departure){
    return {origin:origin,destination:destination,departure:departure,arrival:departure+SAIL,
      direction:Math.sign(destination.berth-origin.berth)};
  }
  function person(x,y,z,yaw){return {x:x,y:y,z:z,yaw:yaw,mode:"wait",speed:0,travel:0};}
  function pathPose(line,time,begin,end,y,yawFrom,yawTo){
    var t=clamp((time-begin)/(end-begin)),length=line._path.length,edge=.12;
    var f=t<edge?t*t/(2*edge*(1-edge)):t>1-edge?1-(1-t)**2/(2*edge*(1-edge)):(t-edge/2)/(1-edge);
    function at(d){return Streets.sample(line,Math.max(0,Math.min(length-1e-7,d)),0);}
    var d=f*length,p=at(d),a=at(d-.11),b=at(d+.11),dir=Math.atan2(b.x-a.x,b.z-a.z);
    var yaw=angle(angle(yawFrom,dir,smooth(t/.10)),yawTo,smooth((t-.91)/.09));
    var pose=person(p.x,y,p.z,yaw);
    pose.speed=Math.min(1,t/edge,(1-t)/edge)*length/((end-begin)*(1-edge));
    pose.travel=d;
    if(pose.speed>.03)pose.mode="walk";
    return pose;
  }
  function point(p,x,y,z){var c=Math.cos(p.yaw),s=Math.sin(p.yaw);return [p.x+c*x+s*z,p.y+y,p.z-s*x+c*z];}
  function crate(x,y,z,yaw){return {x:x,y:y,z:z,yaw:yaw};}
  function carried(p){return crate(...point(p,0,.880+(p.speed>.02?.022*Math.sin(p.travel*8):0),.53),p.yaw);}
  function rack(boat,yaw){return crate(RACK.x,boat.y+RACK.y,boat.z+RACK.z,yaw);}
  function blend(a,b,f){return crate(lerp(a.x,b.x,f),lerp(a.y,b.y,f),lerp(a.z,b.z,f),angle(a.yaw,b.yaw,f));}
  function hands(p,targets,f){
    var s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    p.handTargets=targets.map(function(pt,i){var x=pt[0]-p.x,z=pt[2]-p.z;
      return [lerp(i? .22:-.22,x*c-z*s,f),lerp(.95,pt[1]-p.y,f),lerp(.08,x*s+z*c,f)];});
  }
  function hold(p,c,f,back){
    var reach=back?.197:-.190;
    hands(p,back?[point(c,.282,.193,reach),point(c,-.282,.193,reach)]:
      [point(c,-.282,.193,reach),point(c,.282,.193,reach)],f);
  }
  function seat(boat,place,f){
    var p=person(place.x,boat.y,boat.z+place.z,E);
    p.mode=f>=.99?"sit":"exit";
    p.seatBlend=f;
    return p;
  }
  function courierAt(t,after,boat){
    var first=crate(S.counter.x,S.counter.y,S.counter.z,W),owner="stand",cargo=first;
    var p=person(PICKUP[0],DECK,PICKUP[1],W);
    if(t<3.42){
      var f=smooth((t-1.33)/2.09);
      cargo=blend(first,carried(p),f);
      if(f>0)owner="courier";
      p.inspect=.16*Math.sin(Math.PI*f);
      hold(p,cargo,smooth((t-.49)/.84));
    }else if(t<24.63){
      p=pathPose(BOARD,t,4.45,24.63,DECK,E,E);
      if(t<4.45)p.yaw=angle(W,E,smooth((t-3.42)/1.03));
      cargo=carried(p);owner="courier";hold(p,cargo,1);
    }else if(t<26.35){
      p=person(LOAD[0],DECK,LOAD[1],E);
      var f=smooth((t-24.63)/1.42);
      cargo=blend(carried(p),rack(boat,E),f);owner=f<1?"courier":"rack";
      hold(p,cargo,1-smooth((t-26.06)/.29));
    }else if(after<2.42){
      p=t<28.71?pathPose(SIT,t,26.35,28.71,DECK,E,E):seat(boat,COURIER_SEAT,smooth((t-28.71)/1.41));
      cargo=rack(boat,E);owner="rack";
    }else if(after<7.08){
      p=after<3.76?seat(boat,COURIER_SEAT,1-smooth((after-2.42)/1.34)):
        pathPose(RISE,after,3.76,5.80,DECK,E,E);
      var f=smooth((after-5.81)/1.27);
      cargo=blend(rack(boat,E),carried(p),f);owner=f>0?"courier":"rack";
      if(after>5.48)hold(p,cargo,smooth((after-5.48)/.34));
    }else if(after<24.82){
      p=pathPose(LEAVE,after,7.08,24.82,DECK,E,E);
      cargo=carried(p);owner="courier";hold(p,cargo,1);
    }else{
      p=person(DROP[0],DECK,DROP[1],E);
      var f=smooth((after-24.82)/1.54);
      cargo=blend(carried(p),crate(N.counter.x,N.counter.y,N.counter.z,E),f);
      owner=f>=1?"cafe":"courier";
      hold(p,cargo,1-smooth((after-26.36)/.62));
      if(after>27.42)p.mode="talk";
    }
    return {pose:p,cargo:cargo,owner:owner};
  }
  function riderAt(t,after,boat){
    if(t<20.58)return pathPose(BOARD_RIDER,t,2.15,20.58,DECK,-2.25,E);
    if(after<2.32)return seat(boat,RIDER_SEAT,smooth((t-20.58)/1.20));
    if(after<3.74)return seat(boat,RIDER_SEAT,1-smooth((after-2.32)/1.42));
    return pathPose(LEAVE_RIDER,after,3.74,20.12,DECK,E,.85);
  }
  function baristaAt(after,cargo){
    var p=person(8.22,DECK,N.counter.z,W);
    if(after>25.0&&after<27.62)hold(p,cargo,smooth((after-25.0)/1.25)*(1-smooth((after-26.6)/1.02)),true);
    if(after>=27.62&&after<30.65){
      var use=smooth((after-27.62)/.69)*(1-smooth((after-30.12)/.53)),a=N.counter;
      var stamp=.09*(1-smooth(1-Math.abs(after-29.23)*4.2));
      p.yaw=angle(W,-.95,use*.45);p.inspect=.17*use;
      hands(p,[[a.x+.25,a.y+.119,a.z+.43],[a.x+.14,a.y+.083+stamp,a.z+.62]],use);
    }
    if(after>=30.65)p.mode="talk";
    return p;
  }
  function ridersAt(t,after,boat){
    var delivery=courierAt(t,after,boat),passenger=riderAt(t,after,boat);
    if(t>=26.35&&after<2.42){delivery.pose=bodyOnBoat(delivery.pose,boat);delivery.cargo=bodyOnBoat(delivery.cargo,boat);}
    if(t>=21.78&&after<2.32)passenger=bodyOnBoat(passenger,boat);
    return {delivery:delivery,passenger:passenger};
  }
  function walkBetween(from,to){
    return route([[from[0],from[1]],[0,from[1]],[0,to[1]],[to[0],to[1]]]);
  }
  var CAPTAINS={};
  for(var direction of [-1,1]){
    var helm=HELMS[direction],other=HELMS[-direction],current=[helm.x,helm.z],standby=[helm.watchX,helm.watchZ];
    CAPTAINS[direction]={away:walkBetween(current,standby),same:walkBetween(standby,current),
      other:walkBetween(standby,[other.x,other.z]),turn:walkBetween([other.x,other.z],current)};
  }
  function helmPose(boat,direction,rudder){
    var h=HELMS[direction],pose=person(h.x,boat.y,boat.z+h.z,h.yaw);
    pose.handTargets=[wheelPoint(Math.PI+rudder*.72),wheelPoint(rudder*.72)].map(function(p){return [p[0],p[1],p[2]+CONSOLE_REACH];});
    return bodyOnBoat(pose,boat);
  }
  function captainAt(t,service){
    var crew=service.crew,dir=crew?.direction||service.direction,h=HELMS[dir],boat=service.boat;
    var route=CAPTAINS[dir],pose,elapsed=t-service.previousArrival;
    if(crew&&!crew.recovering){
      if(crew.leaving){
        var to=crew.turnaround?HELMS[-dir]:h;
        pose=pathPose(crew.turnaround?route.other:route.same,crew.returnTime,0,crew.turnaround?7.3:3.3,boat.y,h.yaw,to.yaw);
      }else pose=pathPose(route.away,crew.boardTime,0,3.4,boat.y,h.yaw,h.yaw);
    }else if(!crew&&service.atBank&&elapsed>=0&&elapsed<7.1){
      pose=pathPose(route.turn,elapsed,0,7.1,boat.y,HELMS[-dir].yaw,h.yaw);
    }else return helmPose(boat,dir,crew?.rudder||0);
    pose.z+=boat.z;
    return bodyOnBoat(pose,boat);
  }
  function stateAt(t,depart,arrival,service){
    var after=t-arrival,boat=service.boat,people=ridersAt(t,after,boat),delivery=people.delivery;
    var phase=t<4.45?"loading":t<24.63?"boarding":t<30.16?"seating":
      service.manual&&after<0?(service.phase==="casting"?"casting":service.atBank?"waiting":"crossing"):
      t<depart-2.1?"waiting":t<depart?"casting":after<0?"crossing":after<2.32?"docking":after<24.82?"ashore":after<30.65?"receiving":"delivered";
    return {boat:boat,service:service,courier:delivery.pose,passenger:people.passenger,captain:captainAt(t,service),barista:baristaAt(after,delivery.cargo),
      cargo:delivery.cargo,owner:delivery.owner,phase:phase};
  }

  function cargoModel(b,load){
    b.site(ID+"-fruit-crate","同一籃過江水果",X+load.x,load.z,"有通風木條、麻繩把手和兩層柑橘的運貨果籃",function(){
      var e=new Actors.Emitter(b,{x:0,y:load.y,z:0,yaw:load.yaw},"crate-");
      e.part("bottom",[0,.034,0],[.64,.068,.503],WOOD,WOODEN);
      for(var s of [-1,1]){
        for(var i=0;i<3;i++){
          var y=.091+i*.078;
          e.part("long-slat-"+s+"-"+i,[0,y,s*.233],[.642,.056,.034],i===1?JUTE:WOOD,WOODEN);
          e.part("end-slat-"+s+"-"+i,[s*.304,y,0],[.034,.056,.458],i===1?JUTE:WOOD,WOODEN);
        }
        for(var k of [-1,1])e.part("corner-"+s+"-"+k,[s*.293,.158,k*.219],[.063,.316,.063],JUTE,WOODEN);
        var u=s*.324;
        e.beam("twisted-rope-a-"+s,[u,.208,-.137],[u+s*.035,.173,-.061],.031,JUTE,WOODEN);
        e.beam("twisted-rope-b-"+s,[u+s*.035,.173,-.061],[u+s*.038,.171,.066],.031,JUTE,WOODEN);
        e.beam("twisted-rope-c-"+s,[u+s*.038,.171,.066],[u,.208,.139],.031,JUTE,WOODEN);
      }
      e.part("paper-order-tag",[.171,.232,.254],[.109,.117,.011],[.796,.758,.587],SKIN);
      for(var i=0;i<12;i++){
        var x=(i%4-1.5)*.137,z=(Math.floor(i/4)-1)*.134,y=.265+(i%3)*.018;
        e.ball("orange-"+i,[x,y,z],[.084,.078,.082],i%4===1?[.832,.466,.111]:[.926,.529,.083],{material:27});
        if(i%3!==1)e.part("leaf-"+i,[x+.024,y+.075,z],[.086,.014,.031],[.304,.457,.227],{roll:.27,yaw:i*.91,material:27});
      }
    });
  }

  function outline(w,l){return [[-w*.48,-l],[w*.48,-l],[w*.88,-l*.90],[w,-l*.59],[w,l*.59],[w*.88,l*.90],
    [w*.48,l],[-w*.48,l],[-w*.88,l*.90],[-w,l*.59],[-w,-l*.59],[-w*.88,-l*.90]];}
  function hull(b){
    var bottom=outline(1.69,6.84),chine=outline(2.47,7.85),water=outline(2.56,8.01),top=outline(2.73,HALF);
    b.loft("keel-and-chine",[{y:-1.93,points:bottom},{y:-1.60,points:chine},{y:-1.42,points:water}],RUST,{material:21,solid:false,caps:false});
    b.loft("riveted-side-shell",[{y:-1.42,points:water},{y:-.185,points:top}],GREEN,{material:21,solid:false,caps:false});
    b.loft("cream-sheer-stripe",[{y:-.42,points:outline(2.696,8.254)},{y:-.305,points:outline(2.718,8.291)}],CREAM,
      {material:21,solid:false,caps:false});
    b.loft("deck-surface",[{y:-.185,points:top},{y:-.018,points:top}],[.482,.524,.438],{material:21,solid:false});
    b.part("walkable-center-deck",0,-.093,0,2.52,.186,16.64,[.482,.524,.438],{material:22,wx:.138,wy:.154});
    for(var s of [-1,1]){
      b.part("walkable-side-deck-"+s,s*1.92,-.092,0,1.32,.182,13.42,[.482,.524,.438],{material:22,wx:.138,wy:.154});
      b.beam("stern-quarter-rubrail-"+s,[s*2.64,-.361,-5.05],[s*2.64,-.361,5.05],.176,INK,METAL);
    }
    for(var j=0;j<top.length;j++){
      var a=top[j],c=top[(j+1)%top.length];
      if(j!==0&&j!==6)b.beam("gunwale-"+j,[a[0],.059,a[1]],[c[0],.059,c[1]],.147,INK,METAL);
    }
  }
  function gangway(b,boat,link){
    var s=link.side,z=link.hinge-boat.z,tip=link.tip-boat.z,top=link.tipY-boat.y;
    var y=top*.5-.052*Math.cos(link.pitch),center=(z+tip)/2-.052*Math.sin(link.pitch);
    b.part("plated-ramp-"+s,0,y,center,RAMP_WIDTH,.104,RAMP,[.513,.546,.457],Object.assign({pitch:link.pitch},TREAD));
    for(var edge of [-1,1]){
      var x=edge*(RAMP_WIDTH/2-.035);
      b.beam("ramp-curb-"+s+"-"+edge,[x,.027,z],[x,top+.027,tip],.056,INK,METAL);
      b.part("ramp-hinge-pin-"+s+"-"+edge,x,-.026,z,.154,.164,.199,GOLD,METAL);
      var swing=(1-link.down)*Math.PI/2;
      var post=[edge*1.09,1.01,z-s*.26],end=[post[0]-edge*1.07*Math.sin(swing),post[1],post[2]-s*1.07*Math.cos(swing)];
      b.beam("gate-hinge-"+s+"-"+edge,[post[0],.035,post[2]],post,.087,GREEN,METAL);
      b.beam("gate-bar-"+s+"-"+edge,post,end,.085,GREEN,METAL);
      b.beam("gate-low-"+s+"-"+edge,[post[0],.49,post[2]],[end[0],.49,end[2]],.063,GREEN,METAL);
      b.beam("gate-endpost-"+s+"-"+edge,[end[0],.46,end[2]],end,.069,GREEN,METAL);
      b.beam("bow-wing-"+s+"-"+edge,post,[edge*2.29,1.01,s*7.18],.079,GREEN,METAL);
      b.beam("bow-wing-stand-"+s+"-"+edge,[edge*2.29,.087,s*7.18],[edge*2.29,1.01,s*7.18],.086,GREEN,METAL);
    }
    for(var j=0;j<8;j++){
      var f=.105+j*.115;
      b.part("ramp-grip-"+s+"-"+j,0,top*f+.014,lerp(z,tip,f),1.97,.027,.037,j===0||j===7?GOLD:INK,
        {pitch:link.pitch,material:21,solid:false});
    }
  }
  function cabin(b){
    for(var s of [-1,1]){
      b.part("raised-side-kick-"+s,s*2.56,.28,0,.18,.53,12.64,GREEN,METAL);
      b.part("window-sill-"+s,s*2.54,.754,0,.26,.111,12.5,CREAM,METAL);
      for(var i=0;i<7;i++){
        var z=(i-3)*2.02;
        b.part("weather-post-"+s+"-"+i,s*2.56,1.42,z,.112,2.42,.128,GREEN,METAL);
        if(i<6){
          b.part("saloon-pane-"+s+"-"+i,s*2.574,1.65,z+1.01,.051,1.65,1.89,[.474,.645,.580],GLASS);
          b.part("skirt-panel-"+s+"-"+i,s*2.57,.641,z+1.01,.098,.16,1.88,CREAM,SKIN);
        }
      }
      b.beam("eaves-gutter-"+s,[s*2.72,2.64,-6.91],[s*2.72,2.64,6.91],.111,GREEN,METAL);
      for(var end of [-1,1]){
        b.part("vestibule-glass-"+s+"-"+end,s*1.91,1.63,end*6.17,1.14,1.65,.057,[.477,.622,.557],GLASS);
        b.part("vestibule-jamb-"+s+"-"+end,s*1.32,1.28,end*6.16,.128,2.56,.12,GREEN,METAL);
        b.part("vestibule-kick-"+s+"-"+end,s*1.91,.426,end*6.16,1.13,.81,.111,GREEN,METAL);
      }
    }
    b.loft("raised-cabin-roof",[{y:2.635,points:outline(2.79,6.96)},{y:2.771,points:outline(2.70,6.87)},
      {y:2.912,points:outline(2.19,6.31)}],CREAM,{material:21,solid:false});
    b.part("roof-collision",0,2.717,0,5.14,.16,12.66,CREAM,METAL);
    for(var z of [-4.68,-2.38,0,2.38,4.68]){
      b.beam("ceiling-cross-rib-"+z,[-2.54,2.605,z],[2.54,2.605,z],.092,GREEN,METAL);
      b.part("saloon-ceiling-light-"+z,0,2.49,z,1.20,.07,.20,[.857,.841,.633],{material:6,emission:1.20,parameter:6,solid:false});
    }
    b.cylinder("ventilator",-.87,2.977,-1.98,.48,.28,.48,GREEN,METAL);
    b.cylinder("ventilator-cap",-.87,3.159,-1.98,.56,.11,.56,CREAM,METAL);
    b.part("navigation-mast",0,3.46,-2.43,.147,1.25,.15,CREAM,METAL);
    b.beam("navigation-yard",[-1.07,3.91,-2.43],[1.07,3.91,-2.43],.082,CREAM,METAL);
    b.light("marker-port",-1.11,3.91,-2.43,[.787,.206,.092],7,{emission:1.26});
    b.light("marker-starboard",1.11,3.91,-2.43,[.284,.645,.348],7,{emission:1.26});
    for(var s of [-1,1]){
      b.part("vessel-nameboard-"+s,s*2.636,2.284,0,.124,.48,3.16,GREEN,METAL);
      b.text("vessel-name-"+s,"RIVER 07",s*2.706,2.277,0,CREAM,.339,{yaw:s*E});
      var ring=Array.from({length:16},function(_,i){var a=i*Math.PI/8;return [s*2.67,1.51+.352*Math.cos(a),4.13+.352*Math.sin(a)];});
      b.ring("lifebuoy-"+s,ring,.136,[.772,.418,.247],SKIN);
      for(var i=0;i<4;i++)b.beam("lifebuoy-binding-"+s+"-"+i,ring[i*4],ring[i*4+1],.142,CREAM,SKIN);
    }
  }
  function wheelPoint(a){return [.222*Math.cos(a),1.174+.190*Math.sin(a),-.179+.077*Math.sin(a)];}
  function helmFittings(b,direction,crew){
    var h=HELMS[direction],active=crew?.direction===direction,rudder=active?crew.rudder||0:0,throttle=active?crew.throttle||0:0;
    var e=new Actors.Emitter(b,{yaw:h.yaw},"helm-"+direction+"-");
    var z=h.z+direction*CONSOLE_REACH;
    e.point=function(p){
      return [h.x+direction*p[0],p[1],z+direction*p[2]];
    };
    e.part("plinth",[0,.416,.067],[.72,.831,.34],GREEN,{solid:true,material:21});
    e.part("desk",[0,.953,.03],[.946,.238,.493],CREAM,{solid:true,material:21});
    e.part("meter-back",[0,1.105,.032],[.694,.128,.208],INK,{pitch:-.17,material:21});
    e.beam("shaft",[0,1.163,.028],[0,1.174,-.179],.046,STEEL,METAL);
    var center=[0,1.174,-.179];
    for(var i=0;i<12;i++){
      var a=i*Math.PI/6+rudder*.72;
      e.beam("rim-"+i,wheelPoint(a),wheelPoint(a+Math.PI/6),.037,INK,METAL);
      if(i%4===0)e.beam("spoke-"+i,center,wheelPoint(a),.028,STEEL,METAL);
    }
    e.ball("hub",center,[.057,.049,.045],GOLD,METAL);
    for(var [index,color] of [[0,[.397,.697,.508]],[1,[.819,.661,.324]],[2,[.706,.310,.226]]]){
      var lit=active&&(index===0?crew.gangwayOpen:index===1?crew.waiting:crew.blocked);
      e.part("pilot-light-"+index,[-.243+index*.16,1.177,.036],[.076,.025,.088],color,{material:6,emission:lit?1.38:.13});
    }
    var tip=[.359,1.335,.085+throttle*.123];
    e.beam("throttle",[.359,1.075,.085],tip,.036,STEEL,METAL);
    e.ball("throttle-grip",tip,[.047,.036,.037],[.576,.337,.218],METAL);
  }
  function fittings(b,service){
    for(var spot of [COURIER_SEAT,RIDER_SEAT,{x:1.80,z:-1.73},{x:-1.73,z:-4.10}]){
      var x=spot.x,z=spot.z,id=(x<0?"west-":"east-")+z;
      b.part("seat-pan-"+id,x,.424,z,.67,.112,1.15,[.383,.475,.397],METAL);
      b.part("seat-back-"+id,x+Math.sign(x)*.335,.691,z,.113,.453,1.15,CREAM,METAL);
      for(var s of [-1,1])b.part("seat-leg-"+id+"-"+s,x,.186,z+s*.477,.512,.372,.100,GREEN,METAL);
    }
    b.part("cargo-rack-top",RACK.x,RACK.y-.054,RACK.z,.965,.108,.831,CREAM,METAL);
    for(var i of [-1,1]){
      b.part("cargo-cradle-"+i,RACK.x,RACK.y+.039,RACK.z+i*.388,.957,.078,.058,GREEN,METAL);
      b.part("cargo-rack-foot-"+i,RACK.x,.314,RACK.z+i*.344,.80,.628,.074,GREEN,METAL);
    }
    b.part("cargo-rack-backstop",2.208,.794,RACK.z,.077,.178,.837,GREEN,METAL);
    for(var direction of [-1,1])helmFittings(b,direction,service.crew);
  }
  function water(b,boat,t,direction){
    var force=clamp(boat.speed/8.1);
    if(force<.065)return;
    var surface=-.561-boat.y,astern=-direction;
    for(var s of [-1,1])for(var i=0;i<12;i++){
      var f=(i+((t*.91)%1))/12,z=astern*(7.72+f*(13+16*force)),x=s*(1.43+f*(6.8+force*3.42));
      var w=(.17+f*.43)*force,trail=1.05+f*1.8;
      var tint=[.335+(.14*(1-f)),.496+(.14*(1-f)),.467+(.105*(1-f))];
      b.triangle("wake-"+s+"-"+i,[[x-astern*w,surface,z],[x+s*.86,surface,z+astern*trail],[x+astern*w,surface,z]],tint,
        {material:21,solid:false});
    }
  }
  function moored(b,boat,bank){
    var side=Math.sign(bank.edge-boat.z),end=bank.edge-side*1.05-boat.z;
    for(var s of [-1,1]){
      var a=[s*2.33,.17,side*6.94],m=[s*2.47,.14,(side*6.94+end)/2],c=[s*2.66,.613,end];
      b.beam("mooring-line-"+s+"a",a,m,.059,JUTE,SKIN);
      b.beam("mooring-line-"+s+"b",m,c,.059,JUTE,SKIN);
    }
  }
  function vessel(b,service,t,distance){
    var boat=service.boat,bank=service.atBank;
    var start=b.objects.length;
    b.site(ID+"-vessel","榕橋過江小輪",boat.x,boat.z,"雙頭輪船的兩端有可收放跳板，座位、貨架和托繩隨船過江",function(){
      b.atElevation(boat.y,function(){
        hull(b);cabin(b);
        gangway(b,boat,boat.south);gangway(b,boat,boat.north);
        if(distance<225)fittings(b,service);
        if(service.phase!=="casting"&&(bank===S&&boat.south.down>.78||bank===N&&boat.north.down>.68))moored(b,boat,bank);
        water(b,boat,t,boat.reverse?-service.direction:service.direction);
      });
    });
    if(boat.yaw){
      var cos=Math.cos(boat.yaw),sin=Math.sin(boat.yaw);
      for(var index=start;index<b.objects.length;index++){
        var v=b.objects[index].values,triangle=v[16]===3;
        for(var coordinate=0;coordinate<(triangle?9:3);coordinate+=3){
          var x=v[coordinate]-boat.x,z=v[coordinate+2]-boat.z;
          v[coordinate]=boat.x+x*cos+z*sin;
          v[coordinate+2]=boat.z-x*sin+z*cos;
        }
        if(!triangle)v[6]+=boat.yaw;
      }
    }
  }

  function Controller(earliest){
    this.river=Transit.createRiverTraffic();
    this.depart=nextDeparture(earliest==null?READY:Math.max(READY,earliest),-1,this.river);
    this.journeys=[journey(S,N,this.depart)];
    this.manual=null;
    this.update(0);
  }
  Controller.prototype.serviceAt=function(t){
    if(this.manual&&t>=this.manual.since)return this.manual.service;
    var journeys=this.journeys,last=journeys.at(-1);
    // Generate the same departures even when a caller skips past several stops.
    while(t>=last.arrival){
      var dwell=journeys.length===1?FIRST_STOP:STOP;
      var next=nextDeparture(Math.max(last.arrival+dwell,last.releaseTime||0),-last.direction,this.river);
      last=journey(last.destination,last.origin,next);
      journeys.push(last);
    }
    var low=0,high=journeys.length-1;
    while(low<high){
      var mid=Math.floor((low+high)/2);
      if(t<journeys[mid].arrival)high=mid;else low=mid+1;
    }
    var leg=journeys[low],docked=t<leg.departure,down=0,phase="crossing";
    var opening=low?journeys[low-1].arrival+OPEN_DELAY:0;
    var openFrom=low?opening+OPEN_DURATION:0,openUntil=leg.departure-CLOSE_LEAD;
    if(docked){
      phase=t<openFrom?"docking":t<openUntil?"docked":"casting";
      if(phase==="docking")down=smooth((t-opening)/OPEN_DURATION);
      else if(phase==="casting")down=1-smooth((t-openUntil)/CLOSE_DURATION);
      else down=1;
    }
    return {boat:boatAt(t,leg,down),atBank:docked?leg.origin:null,destination:leg.destination,index:low,
      previousArrival:low?journeys[low-1].arrival:-Infinity,
      arrival:leg.arrival,departure:leg.departure,openFrom:openFrom,openUntil:openUntil,
      open:phase==="docked",direction:leg.direction,phase:phase};
  };
  Controller.prototype.claim=function(now){
    var service=this.serviceAt(now);
    if(this.manual||!service.atBank||!service.open)return null;
    this.manual={since:now,index:service.index,origin:service.atBank,destination:service.destination,
      direction:service.direction,departure:Infinity,arrival:Infinity,
      service:{...service,manual:true,departure:Infinity,openUntil:Infinity}};
    return this.manual;
  };
  Controller.prototype.firstArrival=function(){return this.manual?.index===0?this.manual.arrival:this.journeys[0].arrival;};
  Controller.prototype.canCast=function(time){
    if(this.manual?.index===0)return time>=READY;
    return this.manual?.origin!==N||time>=this.firstArrival()+17;
  };
  Controller.prototype.release=function(lease,bank,time){
    if(this.manual!==lease||!bank)return false;
    var index=lease.index;
    this.journeys.length=index;
    if(bank===lease.destination){
      this.journeys.push({...journey(lease.origin,bank,lease.departure),arrival:lease.arrival,releaseTime:time+13});
      if(index===0)this.depart=lease.departure;
    }else{
      var departure=nextDeparture(Math.max(time+13,index===0?READY:0),lease.direction,this.river);
      this.journeys.push(journey(bank,lease.destination,departure));
      if(index===0)this.depart=departure;
    }
    this.manual=null;
    return true;
  };
  Controller.prototype.peopleAt=function(t,boat){
    var after=t-this.firstArrival();
    if(after>=26.36)return [];
    boat=boat||this.serviceAt(t).boat;
    var riders=ridersAt(t,after,boat),courier=riders.delivery.pose,passenger=riders.passenger;
    return [[X+courier.x,courier.y,courier.z],[X+passenger.x,passenger.y,passenger.z]];
  };
  Controller.prototype.update=function(t){
    this.river.update(t,this.manual?.service.boat);
    this.current=stateAt(t,this.depart,this.firstArrival(),this.serviceAt(t));
  };
  Controller.prototype.draw=function(b,camera,inView,t,driver){
    var state=this.current,boat=state.boat,boats=0,visiblePeople=0,audio=[];
    var distance=Math.hypot(boat.x-camera[0],boat.y-camera[1],boat.z-camera[2]);
    if(distance<2300){vessel(b,state.service,t,distance);boats=1;}
    if(distance<205)audio.push({id:ID+"-motor",kind:"boat",x:boat.x+1.6,y:boat.y-.6,z:boat.z+2.8,radius:205,
      gain:boat.speed>.08?.54:.21,pitch:.65+boat.speed*.046,speed:boat.speed});
    for(var id of Object.keys(PEOPLE)){
      var p=state[id],x=X+p.x,d=Math.hypot(x-camera[0],p.y-camera[1],p.z-camera[2]);
      if(inView({x:x,y:p.y+.91,z:p.z},2.0,290)){
        Actors.drawPerson(b,ID+"-"+id,Object.assign({},p,{x:x}),PEOPLE[id],p.mode,t,p.speed,d,p.travel);
        visiblePeople++;
      }
    }
    var crew=state.service.crew;
    if(crew&&driver){
      var profile=driver.profile;
      var body=helmPose(boat,crew.direction,crew.rudder),at={...body,x:X+body.x};
      if(driver.firstPerson){
        b.site(ID+"-helm-hands","舵輪上的雙手",at.x,at.z,"舵位和雙手跟隨同一支舵輪。",function(){
          var e=new Actors.Emitter(b,at,"");
          at.handTargets.forEach(function(hand,i){
            var wrist=[hand[0]*1.19,hand[1]-.134,hand[2]-.271];
            var sleeve=[lerp(wrist[0],hand[0],.66),lerp(wrist[1],hand[1],.66),lerp(wrist[2],hand[2],.66)];
            e.beam("sleeve-"+i,wrist,sleeve,.092,profile.top,{material:13});
            e.beam("wrist-"+i,sleeve,hand,.071,profile.skin,{material:28});
            e.ball("grip-"+i,hand,[.036,.041,.046],profile.skin,{material:28});
          });
        });
      }else Actors.drawPerson(b,"controlled-player",at,profile,"wait",t,0,distance,0);
    }
    var c=state.cargo;
    if(Math.hypot(X+c.x-camera[0],c.y-camera[1],c.z-camera[2])<185)cargoModel(b,c);
    var anchor=state.phase==="crossing"?{x:boat.x-X,y:boat.y,z:boat.z}:state.phase==="docking"?N.counter:state.cargo;
    return {audio:audio,boats:boats,visiblePeople:visiblePeople,events:[{id:ID,kind:"street-life",label:STATUS[state.phase],
      phase:state.phase,owner:state.owner,range:53,x:X+anchor.x,y:anchor.y+.62,z:anchor.z}]};
  };
  return Object.freeze({Controller:Controller,PEOPLE_COUNT:Object.keys(PEOPLE).length,SAIL:SAIL,HALF:HALF,RAMP:RAMP,RACK:RACK,
    HELMS:HELMS,OPEN_DELAY:OPEN_DELAY,OPEN_DURATION:OPEN_DURATION,CLOSE_DURATION:CLOSE_DURATION,
    crewBoat:crewBoat,deckPoint:deckPoint,crossingClear:crossingClear});
});
