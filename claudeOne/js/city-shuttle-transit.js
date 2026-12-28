/* Fixed rail, ferry and aviation infrastructure and timetables; no infinite or random city. */
(function(root,factory){var node=typeof module==="object"&&module.exports,api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
  node?require("./city-shuttle-sky.js"):root.CityShuttleSky,node?require("./city-shuttle-airport.js"):root.CityShuttleAirport,
  node?require("./city-shuttle-waterbus-sites.js"):root.CityShuttleWaterBusSites,
  node?require("./city-shuttle-rail-loops.js"):root.CityShuttleRailLoops);
  if(node)module.exports=api;if(root)root.CityShuttleTransit=api;})(typeof window!=="undefined"?window:globalThis,function(A,Sky,Airport,WaterBus,Loops){
  "use strict";
  var RAIL_Z=-2220,TRACK_OFFSET=4.68,HALF_GAUGE=.76,RAIL_HEAD=14.23;
  var WHEEL_Y=.39,WHEEL_RADIUS=.36,TRAIN_Y=RAIL_HEAD-WHEEL_Y+WHEEL_RADIUS;
  var FLOOR_Y=TRAIN_Y+.92,CAR_HALF_WIDTH=1.50,PLATFORM_HALF=TRACK_OFFSET-CAR_HALF_WIDTH-.10;
  var CAR_COUNT=4,CAR_SPACING=20.5,CAR_HALF_LENGTH=9.75,TRACK_HALF_LENGTH=2440;
  var DOOR_POSITIONS=[-4.5,4.5],TRAIN_END=(CAR_COUNT-1)/2*CAR_SPACING+CAR_HALF_LENGTH;
  var STAIRS=Object.freeze({upperX:70,turnX:56,lowerX:71.4,turnY:8.12,groundY:.36,flightZ:1.08,width:1.76,
    upperSteps:37,lowerSteps:40});
  function carCentre(index){return ((CAR_COUNT-1)/2-index)*CAR_SPACING;}
  var passengerBays=Object.freeze([1,2].flatMap(function(car){
    return DOOR_POSITIONS.map(function(offset){
      return Object.freeze({car:car,centre:carCentre(car),door:carCentre(car)+offset,seat:Math.sign(offset)*2.6});
    });
  }));
  var STATIONS=Object.freeze([
    {id:"western-terminal",name:"西城终点站",title:"WEST TERMINAL",x:-2300,access:[[-2230,-2124],[-2241,-2116],[-2241,-2029]]},
    {id:"west",name:"西湾站",title:"WEST BAY",x:-1490,access:[[-1420,-2110],[-1420,-2029]]},
    {id:"central",name:"北城站",title:"NORTH CITY",x:-610,access:[[-540,-2104],[-528,-2029]]},
    {id:"east",name:"东港站",title:"EAST PORT",x:1710,access:[[1780,-2132],[1721,-2132],[1721,-2029]]},
    {id:"eastern-terminal",name:"东港终点站",title:"PORT TERMINAL",x:2300,access:[[2370,-2127],[2311,-2110],[2311,-2029]]}
  ]);
  if(typeof module==="object"&&module.exports)require("./city-shuttle-rail-world.js");
  var eastStation=STATIONS.find(function(s){return s.id==="east";});
  var PASSENGER_SPAWN=Object.freeze({id:"metro-passenger",name:eastStation.name+" · 街面地铁入口",
    x:eastStation.x+STAIRS.lowerX+1.4,y:STAIRS.groundY,z:RAIL_Z+71,yaw:0,pitch:-.04});

  function stairFlight(b,name,from,to,high,low,z,count){
    var tread=(to-from)/count,rise=(high-low)/count,w=STAIRS.width;
    for(var i=1;i<=count;i++)b.part(name+"-stair-"+i,from+(i-.5)*tread,high-(i+.5)*rise,z,
      Math.abs(tread)+.012,rise,w,"stone",{material:21});
    [-1,1].forEach(function(side){
      var edge=z+side*(w/2-.05);
      b.beam(name+"-stringer-"+side,[from,high-.23,edge],[to,low-.23,edge],.15,"silver");
      b.beam(name+"-handrail-"+side,[from,high+.98,edge],[to,low+.98,edge],.055,"silver");
      for(var i=1;i<=6;i++){
        var t=i/7,x=from+(to-from)*t,y=high+(low-high)*t;
        b.beam(name+"-rail-post-"+side+"-"+i,[x,y-.08,edge],[x,y+.97,edge],.067,"silver");
      }
    });
  }

  function boardingSign(b,x,z,title,board){
    b.part("boarding-panel-"+title,x,18.42,z,board,.58,.16,"ink",{material:21});
    b.part("boarding-hanger-"+title,x,18.98,z,.075,.62,.075,"silver");
    b.text("boarding-type-"+title,title,x,18.44,z+.086,"ivory",.28);
    b.text("boarding-return-"+title,title,x,18.44,z-.086,"ivory",.28,{yaw:Math.PI});
  }
  function accessWalk(b,s){
    var points=[[s.x+70,-2149],...s.access];
    for(var i=1;i<points.length;i++){
      var a=points[i-1],c=points[i],dx=c[0]-a[0],dz=c[1]-a[1];
      b.part("station-approach-"+i,(a[0]+c[0])/2-s.x,.18,(a[1]+c[1])/2-RAIL_Z,6.8,.36,Math.hypot(dx,dz)+1,"stone",{yaw:Math.atan2(dx,dz),material:2});
    }
  }
  function author(b){
    if(Loops){
      Loops.infrastructure(b);
      globalThis.CityShuttleRailWorld?.author(b,Loops);
    }
    b.site("transit-north-rail","北城轨道走廊",0,RAIL_Z,"北部五站保留街面入口，双轨接入跨海观光环线",function(b){
      [-1,1].forEach(function(side){
        var z=side*TRACK_OFFSET,length=TRACK_HALF_LENGTH;
        b.part("rail-deck-"+side,0,13.6,z,length*2,.8,4.3,"stone");
        b.part("longitudinal-girder-"+side,0,12.55,z,length*2,1.4,2.35,"silver");
        b.part("track-bed-"+side,0,14.035,z,length*2,.10,3.05,"roof");
        [-HALF_GAUGE,HALF_GAUGE].forEach(function(gauge,i){
          b.beam("rail-"+side+"-"+i,[-length,RAIL_HEAD-.07,z+gauge],[length,RAIL_HEAD-.07,z+gauge],.14,"silver");
        });
        for(var x=-2420;x<length;x+=3.2)b.part("sleeper-"+side+"-"+Math.round(x),x,14.095,z,.28,.13,2.4,"stone");
        for(var x=-2380;x<2400;x+=106){
          b.cylinder("pier-"+side+"-"+x,x,5.82,z,1,12.2,1,"stone");
          b.part("pier-head-"+side+"-"+x,x,11.91,z,2.8,.9,3.9,"silver");
        }
        var outer=z+side*2.06;
        b.beam("outer-guard-"+side,[-length,15.1,outer],[length,15.1,outer],.14,"silver");
        for(var x=-2410;x<2410;x+=64){
          b.cylinder("power-mast-"+side+"-"+x,x,16.62,outer,.10,5.25,.10,"silver");
          b.beam("power-arm-"+side+"-"+x,[x,19.22,outer],[x,19.22,z],.09,"silver");
          b.cylinder("insulator-"+side+"-"+x,x,19.1,z,.09,.28,.09,"ivory");
        }
        b.beam("contact-wire-"+side,[-length,18.92,z],[length,18.92,z],.035,"silver",{solid:false});
        // Buffers belong only to the old trailer set, never across a live loop.
        if(!Loops)[-2397,2397].forEach(function(x,i){
          b.part("buffer-base-"+side+"-"+i,x,14.35,z,3,.6,2.6,"stone");
          b.part("buffer-stop-"+side+"-"+i,x,15.01,z,.8,1,2.4,"red");
        });
      });
    },{kind:"rail"});
    STATIONS.forEach(function(s,index){b.site("transit-station-"+s.id,s.name,s.x,RAIL_Z,"中央站台、实际贯穿桥面的折返楼梯和连续街道接驳",function(b){
      b.part("platform",-12,FLOOR_Y-.32,0,140,.64,PLATFORM_HALF*2,"ivory",{material:2,wx:1.8,wy:2.1});
      b.part("east-landing",76,FLOOR_Y-.32,0,12,.64,PLATFORM_HALF*2,"ivory",{material:2});
      [-67,-34,3,42,77].forEach(function(x,i){
        b.part("platform-support-"+i,x,7.3,0,1.25,14.8,2.0,"stone");
        b.part("platform-cap-"+i,x,14.48,0,3.3,.64,5.9,"silver");
      });
      [-1,1].forEach(function(sign){
        var inner=STAIRS.flightZ+STAIRS.width/2,outer=PLATFORM_HALF-.08,bypass=PLATFORM_HALF-inner;
        b.part("stair-opening-edge-"+sign,64,FLOOR_Y-.32,sign*(inner+bypass/2),12.024,.64,bypass,"ivory",{material:2});
        b.part("tactile-edge-"+sign,-12,FLOOR_Y+.015,sign*(PLATFORM_HALF-.29),139,.03,.35,"gold",{material:5,glyph:"=",solid:false});
        [inner+.035,outer].forEach(function(edge,k){
          var z=sign*edge;
          b.beam("stair-opening-rail-"+sign+"-"+k,[58,FLOOR_Y+.98,z],[70,FLOOR_Y+.98,z],.055,"silver");
          [58,62,66,70].forEach(function(x,i){b.beam("opening-post-"+sign+"-"+k+"-"+i,[x,FLOOR_Y,z],[x,FLOOR_Y+.96,z],.061,"silver");});
        });
        b.part("bypass-guide-"+sign,64,FLOOR_Y+.013,sign*(inner+.22),11.5,.022,.085,"gold",{solid:false});
        passengerBays.forEach(function(bay){
          b.part("boarding-marker-"+sign+"-"+bay.door,bay.door,FLOOR_Y+.024,sign*(PLATFORM_HALF-.77),
            1.07,.022,.42,"teal",{material:21,solid:false});
          b.part("boarding-line-"+sign+"-"+bay.door,bay.door,FLOOR_Y+.026,sign*(PLATFORM_HALF-.77),
            .71,.026,.051,"ivory",{material:21,solid:false});
        });
      });
      b.part("platform-canopy",-18.5,19.4,0,143,.5,9.2,index===1?"gold":"silver");
      [-68,-34,0,34].forEach(function(x,i){b.cylinder("canopy-column-"+i,x,17.14,0,.12,4.07,.12,"silver");});
      b.part("stair-canopy",68,20.6,0,29,.4,6.24,"gold");
      [55,80].forEach(function(x,i){b.cylinder("stair-canopy-leg-"+i,x,17.77,-2.99,.11,5.3,.11,"silver");});
      [-48,-18,19,49].forEach(function(x,i){b.part("waiting-seat-"+i,x,15.6,0,2,.16,.7,"silver");b.part("waiting-back-"+i,x,15.93,-.28,2,.62,.10,"silver");});b.part("station-display",17,18.3,1.6,13,1.4,.18,"ink",{material:5,glyph:"=",emission:.2});b.text("station-title",s.title,-22,18.3,1.7,"warm",1.2);
      stairFlight(b,"upper",STAIRS.upperX,STAIRS.turnX,FLOOR_Y,STAIRS.turnY,-STAIRS.flightZ,STAIRS.upperSteps);
      b.part("stair-mid-landing",54.76,STAIRS.turnY-.15,0,2.52,.3,4.18,"ivory");
      b.beam("landing-end-rail",[53.56,STAIRS.turnY+.98,-1.98],[53.56,STAIRS.turnY+.98,1.98],.055,"silver");
      [-1.98,0,1.98].forEach(function(z,i){b.beam("landing-end-post-"+i,[53.56,STAIRS.turnY,z],[53.56,STAIRS.turnY+.98,z],.061,"silver");});
      stairFlight(b,"lower",STAIRS.turnX,STAIRS.lowerX,STAIRS.turnY,STAIRS.groundY,STAIRS.flightZ,STAIRS.lowerSteps);
      boardingSign(b,0,0,"BOARDING",5.5);
      boardingSign(b,35,0,"DRIVER",4.1);
      boardingSign(b,-35,0,"DRIVER WEST",5.7);
      boardingSign(b,53,0,"EXIT",2.9);
      b.part("ground-entry",70,.18,0,40,.36,21,"ivory",{material:2});b.part("entry-south-walk",70,.18,38,8,.36,66,"stone",{material:2});b.part("street-canopy",70,4.5,64,13,.4,13,"gold");[[-5,59],[5,59],[-5,69],[5,69]].forEach(function(p,i){b.cylinder("entry-canopy-leg-"+i,70+p[0],2.33,p[1],.13,3.94,.13,"silver");});
      accessWalk(b,s);
      b.text("entry-sign","METRO",70,3.4,71,"warm",.75);b.light("platform-lamp",-21,18.2,0,"warm",38);
      b.part("at-foot-sign",74.1,2.75,6.4,4,.55,.14,"ink");
      b.text("at-foot-way","PLATFORM",74.46,2.78,6.48,"ivory",.31);
      b.beam("at-foot-arrow",[72.35,2.77,6.5],[72.87,2.77,6.5],.039,"ivory",{solid:false});
      [2.65,2.89].forEach(function(y,i){
        b.beam("at-foot-arrow-tip-"+i,[72.35,2.77,6.5],[72.55,y,6.5],.039,"ivory",{solid:false});
      });
      b.part("at-foot-post",75.7,1.46,6.4,.076,2.6,.076,"silver");
      if(s.id==="western-terminal"){b.part("terminal-ticket-office",91,3.36,63,21,6,18,"brick",{material:1,wx:4,wy:3.1});b.text("terminal-ticket-sign","TICKETS",91,4.8,73,"warm",.75);b.part("terminal-dropoff",70,.18,83,67,.36,25,"stone",{material:2});}
      if(s.id==="eastern-terminal"){b.part("bus-interchange",26,.18,87,79,.36,73,"stone",{material:2});b.part("bus-interchange-roof",22,5.3,65,48,.45,13,"gold");[-18,18].forEach(function(x,i){b.cylinder("bus-roof-leg-"+i,22+x,2.65,60,.14,4.58,.14,"silver");b.part("bus-waiting-seat-"+i,22+x,1.05,66,2.7,.16,.66,"warm");});b.part("bus-information",0,2.4,65,.2,3,1.4,"teal");b.text("bus-title","CITY BUS",20,4.1,72,"warm",1);}
    },{kind:"station"});});
    b.site("transit-west-depot","西城轨道车辆段",-2140,-2134,"从正线道岔接入的高架检修线、停放车厢、开放检修棚和结构支墩构成可进入的轨道作业空间",function(b){
      b.part("depot-deck",0,13.6,0,350,.8,101,"stone");[-122,-35,57,137].forEach(function(x,i){[-35,35].forEach(function(z,j){b.part("depot-pier-"+i+"-"+j,x,6.5,z,2.5,13,2.5,"stone");});b.part("depot-pier-cap-"+i,x,12.8,0,3.7,1.2,94,"silver");});
      [-27,0,27].forEach(function(z,i){[-1,1].forEach(function(side){b.beam("depot-rail-"+i+"-"+side,[-170,14.16,z+side*.76],[170,14.16,z+side*.76],.14,"silver");});for(var x=-166;x<167;x+=3.2)b.part("depot-sleeper-"+i+"-"+Math.round(x),x,14.1,z,.28,.12,2.4,"stone");});
      var branch=[[-244,14.16,-81.32],[-204,14.16,-75],[-165,14.16,-54],[-128,14.16,-29],[-77,14.16,-27]];for(var i=0;i<branch.length-1;i++){var a=branch[i],c=branch[i+1],dx=c[0]-a[0],dz=c[2]-a[2],length=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz);b.part("branch-deck-"+i,(a[0]+c[0])/2,13.6,(a[2]+c[2])/2,6.1,.8,length+.6,"stone",{yaw:yaw});[-1,1].forEach(function(side){var ox=dz/length*.76*side,oz=-dx/length*.76*side;b.beam("branch-rail-"+i+"-"+side,[a[0]+ox,a[1],a[2]+oz],[c[0]+ox,c[1],c[2]+oz],.14,"silver");});}
      b.part("maintenance-roof",31,23.1,0,224,.6,87,"silver");[-67,-11,46,126].forEach(function(x,i){[-39,39].forEach(function(z,j){b.cylinder("maintenance-column-"+i+"-"+j,x,18.38,z,.22,8.75,.22,"ivory");});b.beam("maintenance-roof-beam-"+i,[x,22.7,-39],[x,22.7,39],.40,"silver");});
      [-54,-33,-12,9].forEach(function(x,i){b.part("parked-carriage-floor-"+i,x,15.025,0,19.5,.19,2.95,"stone");b.part("parked-carriage-roof-"+i,x,17.65,0,19.5,.22,3.05,"silver");[-1,1].forEach(function(side){b.part("parked-carriage-panel-"+i+"-"+side,x,15.75,side*1.45,19.4,1.28,.1,"ivory");b.part("parked-carriage-window-"+i+"-"+side,x,16.55,side*1.49,18.8,1.12,.04,"glass",{material:16,solid:false});[-6.5,6.5].forEach(function(k,j){b.ball("parked-wheel-"+i+"-"+side+"-"+j,x+k,14.62,side*.76,.36,.39,.085,"ink");});});});
      b.part("maintenance-control",109,16.5,29,34,5,29,"blue",{material:1,wx:4.1,wy:3.3});b.text("depot-name","CITY RAIL DEPOT",27,22.1,44,"warm",2.4);b.light("inspection-light",27,21,0,"warm",45);
    },{kind:"rail-depot"});
    b.site("transit-central-hall","北城综合车站",-1090,-2149,"通透大厅、曲面屋顶、票务服务与公交落客把轨道和北城公共街道连在一起",function(b){
      b.part("station-floor",0,.18,0,1160,.36,94,"ivory",{material:2});b.part("west-service",-471,7,-19,143,13.4,49,"stone",{material:1,wx:6,wy:4.5});b.part("east-service",474,8,-11,140,15.4,62,"silver",{material:1,wx:6.4,wy:4.3});
      var arch=[[-56,12],[-38,19],[0,23],[39,19],[55,12]];for(var i=0;i<arch.length-1;i++){var a=arch[i],c=arch[i+1];b.triangle("station-roof-"+i+"a",[[-580,a[1],a[0]],[580,a[1],a[0]],[580,c[1],c[0]]],"silver");b.triangle("station-roof-"+i+"b",[[-580,a[1],a[0]],[580,c[1],c[0]],[-580,c[1],c[0]]],"silver");}
      [-353,-193,-19,174,353].forEach(function(x,i){b.cylinder("roof-support-"+i,x,8.2,-26,.42,15.6,.42,"ivory");b.part("ticket-counter-"+i,x,1.6,-2,15,2.5,3,"ivory");});b.text("station-name","NORTH CITY STATION",0,10.8,44,"warm",4.8);b.part("dropoff-canopy",0,6.1,70,830,.5,38,"gold");b.light("hall-light-west",-153,13,0,"warm",91);b.light("hall-light-east",167,13,0,"warm",91);
      [-555,-353,-193,-19,174,353,555].forEach(function(x,j){for(var i=0;i<arch.length-1;i++)b.beam("structural-arch-"+j+"-"+i,[x,arch[i][1]-.25,arch[i][0]],[x,arch[i+1][1]-.25,arch[i+1][0]],.65,"silver");[-54,54].forEach(function(z,i){b.cylinder("arch-leg-"+j+"-"+i,x,6.0,z,.32,11.3,.32,"ivory");});b.beam("column-head-"+j,[x,15.9,-26],[x,21.5,-26],.42,"silver");});
      [-375,375].forEach(function(x,i){b.cylinder("dropoff-canopy-leg-"+i,x,3.09,86,.22,5.46,.22,"silver");});
    },{kind:"station"});
    b.site("transit-ferry-west","西岸渡口",-1860,701,"栈桥、候船棚、系缆柱与水上巴士相连，码头保留开放的临水空间",function(b){
      b.part("pontoon",0,.06,0,104,.5,35,"ivory",{material:2});b.part("boarding-roof",-13,5.4,0,64,.5,19,"gold");[-41,13].forEach(function(x,i){b.cylinder("canopy-post-"+i,x,2.9,0,.12,5,.12,"silver");});[-44,-15,17,44].forEach(function(x,i){b.cylinder("mooring-bollard-"+i,x,.83,16,.22,1.1,.22,"silver");});
      b.part("waiting-seat",-10,.75,2,17,.16,.65,"warm");b.part("waiting-back",-10,1.03,1.72,17,.58,.12,"warm");b.text("ferry-title","WEST FERRY",-9,4.3,10,"warm",1.8);b.light("pier-light",38,4.5,0,"warm",35);
    },{kind:"dock"});
    WaterBus.author(b);
    [1498,2324].forEach(function(z,index){
      b.site("flight-school-stand-"+index,"西湾空港 · 教练机停车位",-2205,z,"原有滑行道旁的飞行学校机位、停机标线和编号牌",function(b){
        var side=index?1:-1;
        [-5.8,5.8].forEach(function(x,i){b.part("stand-marking-"+i,x,.245,0,.11,.023,12.8,"gold",{material:6,solid:false});});
        b.part("stop-bar",-2.95,.247,0,.15,.023,4.1,"gold",{material:6,solid:false});
        b.part("stand-name",4,.81,side*8.1,3.85,.65,.13,"ink",{material:21,solid:false});
        b.text("stand-lettering",index?"SCHOOL B":"SCHOOL A",4,.81,side*8.1+(-side)*.078,"warm",.34,{yaw:index?Math.PI:0});
        [-1,1].forEach(function(s,i){b.part("name-foot-"+i,4+s*1.27,.42,side*8.1,.13,.38,.27,"silver");});
      },{kind:"airport"});
    });
  }
  var ACCELERATION=1.0,TOP_SPEED=23;
  var stopOrder=STATIONS.concat(STATIONS.slice(1,-1).reverse());
  var railLegs=stopOrder.map(function(station,i){
    var next=stopOrder[(i+1)%stopOrder.length],dx=next.x-station.x,length=Math.abs(dx);
    var limit=Math.min(TOP_SPEED,Math.sqrt(length*ACCELERATION));
    var ramp=limit/ACCELERATION,duration=2*ramp+(length-limit*ramp)/limit;
    var terminal=i===0||i===STATIONS.length-1;
    return {station:station,direction:Math.sign(dx),dwell:terminal?19:14,terminal:terminal,limit:limit,ramp:ramp,duration:duration,length:length};
  });
  var railPeriod=railLegs.reduce(function(total,leg){return total+leg.duration+leg.dwell;},0);
  var WEST_BAY_PHASE=railLegs[0].duration+railLegs[0].dwell+4;
  var RAIL=Object.freeze({z:RAIL_Z,platformY:FLOOR_Y,platformHalf:PLATFORM_HALF,carHalfWidth:CAR_HALF_WIDTH,
    maxSpeed:TOP_SPEED,end:TRAIN_END,stairs:STAIRS,passengerBays:passengerBays,
    crewDoors:Object.freeze([0,CAR_COUNT-1].flatMap(function(car){
      return DOOR_POSITIONS.map(function(offset){return carCentre(car)+offset;});
    })),
    doors:Object.freeze(Array.from({length:CAR_COUNT},function(_,i){
      return DOOR_POSITIONS.map(function(offset){return carCentre(i)+offset;});
    }).flat())});
  function railPhase(track){return track===0?WEST_BAY_PHASE:railPeriod*.51;}
  function wrapRailTime(time){return (time%railPeriod+railPeriod)%railPeriod;}
  function railNextStation(x,direction){
    if(direction===1)return STATIONS.find(function(station){return station.x>x+.001;})||null;
    if(direction===-1)return STATIONS.findLast(function(station){return station.x<x-.001;})||null;
    return null;
  }
  function railArrival(time,track,station){
    var elapsed=wrapRailTime(time+railPhase(track)),start=0,soon=Infinity;
    for(var leg of railLegs){
      if(leg.station.id===station)soon=Math.min(soon,wrapRailTime(start-elapsed));
      start+=leg.duration+leg.dwell;
    }
    return Number.isFinite(soon)?soon:null;
  }
  function railResumeTime(track,station,direction){
    var start=0;
    for(var leg of railLegs){
      if(leg.station.id===station&&(leg.terminal||leg.direction===direction)){
        var stop=leg.terminal&&leg.direction===direction?leg.dwell*.57:2.65;
        return start+stop-railPhase(track);
      }
      start+=leg.dwell+leg.duration;
    }
    return null;
  }
  function shuttle(time,phase){
    var t=wrapRailTime(time+(phase||0));
    for(var leg of railLegs){
      if(t<leg.dwell){
        var closing=leg.dwell-2.75,open=Math.max(0,Math.min(1,(t-1)/1.3,(closing+1.35-t)/1.35));
        var cab=leg.terminal&&t<leg.dwell*.55?-leg.direction:leg.direction;
        return {x:leg.station.x,speed:0,direction:cab,serviceDirection:leg.direction,station:leg.station.id,open:open,
          fullyOpenFor:open>=.999?Math.max(0,closing-t):0,secondsToDeparture:leg.dwell-t,braking:false};
      }
      t-=leg.dwell;
      if(t<leg.duration){
        var remaining=leg.duration-t;
        var speed=Math.min(leg.limit,t*ACCELERATION,remaining*ACCELERATION);
        var distance=t<leg.ramp?.5*ACCELERATION*t*t:
          remaining<leg.ramp?leg.length-.5*ACCELERATION*remaining*remaining:(t-leg.ramp*.5)*leg.limit;
        return {x:leg.station.x+distance*leg.direction,speed:speed,direction:leg.direction,station:null,open:0,braking:remaining<leg.ramp};
      }
      t-=leg.duration;
    }
    return {x:STATIONS[0].x,speed:0,direction:-1,station:STATIONS[0].id,open:0,braking:false};
  }
  function railPose(time,track){
    var schedule=shuttle(time,railPhase(track));
    // Both ends have a cab. The car bodies keep their orientation through a reversal.
    return Object.assign(schedule,{y:TRAIN_Y,z:RAIL_Z+(track===0?-TRACK_OFFSET:TRACK_OFFSET),yaw:Math.PI/2,doorSide:track===0?-1:1});
  }
  function seatRider(e,id,anchor,turn,profile,mode,time){
    var facing=Object.create(e),sin=Math.sin(turn),cos=Math.cos(turn);
    facing.pose=Object.assign({},e.pose,{yaw:e.pose.yaw+turn});
    facing.point=function(p){return e.point([anchor[0]+p[0]*cos+p[2]*sin,anchor[1]+p[1],anchor[2]-p[0]*sin+p[2]*cos]);};
    A.person(facing,id,profile,mode,time,0,true,[0,0,0]);
  }
  function carSide(e,i,side,z,opening,near){
    var x=side*(CAR_HALF_WIDTH-.035),name=i+"-"+side+"-",windowMaterial=near?16:5;
    var doors=DOOR_POSITIONS,half=.74,from=-CAR_HALF_LENGTH+.06;
    function section(index,to){
      var centre=z+(from+to)/2,length=to-from;
      e.part("side-sill-"+name+index,[x,1.32,centre],[.07,.80,length],"ivory");
      e.part("body-stripe-"+name+index,[side*(CAR_HALF_WIDTH+.005),1.53,centre],[.024,.21,length],"teal");
      e.part("window-band-"+name+index,[x,2.53,centre],[.05,1.60,length],"blue",{material:windowMaterial,glyph:" "});
      if(near){
        var divisions=Math.max(1,Math.ceil(length/1.95));
        for(var panel=1;panel<divisions;panel++){
          var at=centre+length*(panel/divisions-.5);
          e.part("window-post-"+name+index+"-"+panel,[x,2.53,at],[.083,1.62,.082],"silver",{material:21,glyph:"|"});
        }
        e.part("window-gasket-"+name+index,[side*(CAR_HALF_WIDTH+.004),1.735,centre],[.028,.053,length],"ink",{material:21,glyph:"-"});
        e.part("side-skirt-"+name+index,[side*(CAR_HALF_WIDTH-.085),.85,centre],[.102,.185,length],"stone",{material:21,glyph:"-"});
      }
    }
    doors.forEach(function(door,j){
      section(j,door-half);
      from=door+half;
      [-1,1].forEach(function(direction){
        var pos=z+door+direction*(half*.5+opening*(half+.02)),outer=side*(CAR_HALF_WIDTH+.025),id=name+j+"-"+direction;
        e.part("door-leaf-lower-"+id,[outer,1.35,pos],[.065,.86,half],"silver");
        e.part("door-leaf-glass-"+id,[outer,2.43,pos],[.06,1.30,half],near?"glass":"blue",{material:windowMaterial,glyph:" "});
        e.part("door-leaf-frame-"+id,[outer,2.11,pos-direction*(half*.5-.055)],[.075,2.38,.11],"stone");
        if(near){
          e.part("door-leaf-seal-"+id,[outer+side*.023,2.01,pos-direction*(half*.5-.025)],[.036,2.29,.045],"ink",{material:21,glyph:"|"});
          e.part("door-leaf-handle-"+id,[outer+side*.039,1.58,pos+direction*.134],[.034,.19,.075],"silver",{material:21,glyph:"|"});
        }
      });
      e.part("door-header-"+name+j,[x,3.19,z+door],[.09,.23,half*2.12],"ivory");
      if(near)e.part("threshold-"+name+j,[side*(CAR_HALF_WIDTH-.04),.929,z+door],[.17,.024,half*2.03],[.63,.53,.30],{material:21,glyph:"="});
    });
    section(2,CAR_HALF_LENGTH-.06);
  }
  function trainControls(e,direction,z,pose){
    var id="cab-controls-"+direction+"-",panel=z-direction*.94,driver=-.5*direction;
    e.part(id+"panel",[driver,1.973,panel],[.99,.21,.35],[.21,.29,.32],{material:21,pitch:-direction*.13});
    e.part(id+"display",[driver,2.065,panel-direction*.016],[.46,.034,.236],[.069,.201,.225],{material:6,emission:.43});
    for(var i=0;i<8;i++){
      var lit=pose.speed>i*4;
      e.part(id+"speed-"+i,[driver+(i-3.5)*.044*direction,2.087,panel-direction*.027],
        [.025,.016,.115],lit?[.35,.81,.65]:[.14,.29,.30],{material:6,emission:lit?.52:.09});
    }
    var brake=driver-.35*direction,lever=z-direction*1.05;
    e.part(id+"throttle-slot",[driver+.34*direction,1.941,lever],[.086,.034,.29],"ink");
    e.part(id+"brake-slot",[brake,1.941,lever],[.086,.034,.29],"ink");
    e.beam(id+"throttle",[driver+.34*direction,1.951,lever],[driver+.34*direction,2.11,lever+direction*Math.min(.13,pose.speed*.01)],.034,"ink");
    e.beam(id+"brake",[brake,1.951,lever],[brake,2.12,lever-direction*(pose.braking?.087:.017)],.044,"warm",{material:21});
    e.part(id+"door-indicator",[driver,2.085,panel+direction*.064],[.061,.023,.05],pose.open>0?"gold":"green",{material:6,emission:.56});
  }
  function drawTrain(b,id,time,track,camera,controller,firstPerson,driverProfile,live,controls){
    var pose=live||(controller?controller.pose(track,time):railPose(time,track));
    var distance=Math.hypot(pose.x-camera[0],pose.y-camera[1],pose.z-camera[2]);
    if(distance>4800)return null;
    b.site("train-"+id,"城市列车",pose.x,pose.z,"四节双端驾驶列车，只有面向月台的门会停站打开",function(b){
      function carriage(centre){
        if(!live)return new A.Emitter(b,pose,id+"-");
        var coach=controller.carPose(pose,centre),emitter=new A.Emitter(b,coach,id+"-");
        var transform=emitter.point.bind(emitter);
        emitter.point=function(p){
          var q=transform(p);q[0]+=coach.x-pose.x;q[2]+=coach.z-pose.z;return q;
        };
        return emitter;
      }
      var e,brief=live&&distance>230;
      for(var i=0;i<CAR_COUNT;i++){
        e=carriage(carCentre(i));
        var z=live?0:carCentre(i);
        if(brief){
          e.part("coach-low-"+i,[0,1.42,0],[2.98,1.11,19.5],pose.lineId==="L2"?"teal":"ivory");
          e.part("coach-band-"+i,[0,2.60,0],[2.97,1.27,19.38],"blue",{material:5});
          e.part("coach-cap-"+i,[0,3.35,0],[3.01,.25,19.56],"silver");
          continue;
        }
        var encounter=controls?.railEncounter;
        var acting=pose.playerCar===i&&encounter?.active&&encounter.phase==="cab"&&globalThis.CityShuttleRailEvents?.drawCabin;
        if(acting)acting(e,encounter,time,i,controls.reducedMotion);
        e.part("car-floor-"+i,[0,.825,z],[CAR_HALF_WIDTH*2,.19,CAR_HALF_LENGTH*2],
          pose.suspended?"glass":"stone",pose.suspended?{material:16}:undefined);
        if(pose.suspended){
          for(var edge of [-1,1])e.part("glass-rim-"+i+"-"+edge,[edge*1.41,.822,z],[.14,.22,19.46],"teal",{material:6,emission:.65});
          for(var bracket of [-6.7,6.7])e.part("roof-bogie-"+i+"-"+bracket,[0,4.08,z+bracket],[1.58,1.13,1.27],"ink",{material:21});
        }
        e.part("car-roof-"+i,[0,3.4,z],[CAR_HALF_WIDTH*2,.24,19.6],"silver");
        e.part("roof-unit-"+i,[0,3.66,z-2],[1.78,.30,4.5],"stone");
        if(distance<140){
          e.part("roof-intake-"+i,[0,3.825,z-2],[1.51,.035,3.72],[.37,.45,.45],{material:22,wx:.115,wy:.115,glyph:"="});
          e.part("ceiling-strip-"+i,[0,3.265,z],[.35,.048,17.7],[.83,.86,.73],{material:6,emission:.38,glyph:"-"});
          e.beam("aisle-overhead-"+i,[-.37,2.91,z-7.4],[-.37,2.91,z+7.4],.045,"silver",{material:21,glyph:"-"});
          if(!acting)for(var post of [-3.55,0,3.55]){
            e.beam("aisle-post-"+i+"-"+post,[-.37,.929,z+post],[-.37,3.21,z+post],.049,"silver",{material:21,glyph:"|"});
          }
        }
        if(distance>450){
          e.part("distant-body-"+i,[0,1.34,z],[CAR_HALF_WIDTH*2,.84,CAR_HALF_LENGTH*2],"ivory");
          e.part("distant-windows-"+i,[0,2.53,z],[CAR_HALF_WIDTH*1.99,1.60,19.3],"blue");
        }else{
          [-1,1].forEach(function(side){
            carSide(e,i,side,z,pose.doorSide===side?pose.open:0,distance<95);
            if(!pose.suspended)[-6.7,6.7].forEach(function(k,j){[-.62,.62].forEach(function(a,n){
              e.ball("wheel-"+i+"-"+side+"-"+j+"-"+n,[side*HALF_GAUGE,WHEEL_Y,z+k+a],[.10,WHEEL_RADIUS,WHEEL_RADIUS],"ink");
              if(distance<95)e.ball("wheel-rim-"+i+"-"+side+"-"+j+"-"+n,[side*(HALF_GAUGE+.10),WHEEL_Y,z+k+a],[.018,.23,.23],"silver");
            });});
          });
          if(!pose.suspended)[-6.7,6.7].forEach(function(k,j){e.part("bogie-frame-"+i+"-"+j,[0,.46,z+k],[1.6,.22,2.05],"stone");});
        }
        if(i<CAR_COUNT-1)e.part("inter-car-coupler-"+i,[0,1.72,z-CAR_SPACING*.5],[1.8,1.82,1.08],"roof",{material:5,glyph:"="});
        if(!live&&(i===1||i===2)){
          e.part("pantograph-base-"+i,[0,3.66,z+3.1],[.9,.31,1.7],"stone");
          e.beam("pantograph-arm-"+i,[0,3.81,z+2.4],[0,4.65,z+3.2],.08,"silver");
          e.part("pantograph-contact-"+i,[0,4.685,z+3.2],[1.65,.07,.12],"silver");
        }
        if(distance<95)for(var j=0;j<6;j++){
          var side=j%2?1:-1,seat=2.6-Math.floor(j/2)*2.6,k=z+seat;
          e.part("seat-"+i+"-"+j,[side*.92,1.32,k],[.65,.18,.67],"teal");
          e.part("seat-back-"+i+"-"+j,[side*1.22,1.67,k],[.16,.68,.70],"teal");
          if(!acting&&(side===pose.doorSide||!passengerBays.some(function(bay){return bay.car===i&&bay.seat===seat;}))){
            seatRider(e,"passenger-"+i+"-"+j+"-",[side*.80,.87,k],-side*Math.PI/2,A.PROFILES[(i*4+j+3)%24],"ride",time);
          }
        }
      }
      if(brief)return;
      var end=live?CAR_HALF_LENGTH:TRAIN_END;
      [-1,1].forEach(function(direction){
        e=carriage(direction*carCentre(0));
        var leading=pose.direction===direction,z=end*direction;
        e.part("cab-end-panel-"+direction,[0,1.33,z],[2.96,.83,.14],"ivory");
        e.part("cab-windscreen-"+direction,[0,2.54,z],[2.66,1.62,.12],"glass",{material:distance<95?16:5,glyph:" "});
        [-1,1].forEach(function(side){
          e.part("cab-pillar-"+direction+"-"+side,[side*1.41,2.55,z],[.16,1.60,.16],"silver");
          if(leading&&distance<160)e.light("headlight-"+direction+"-"+side,[side*.99,1.24,z+direction*.10],"white",55,{yaw:direction>0?0:Math.PI});
          else e.part("marker-"+direction+"-"+side,[side*.99,1.24,z+direction*.1],[.31,.20,.1],leading?"white":"red",{material:6,glyph:" ",emission:.18});
        });
        if(distance<95){
          e.part("cab-seat-"+direction,[-.5*direction,1.30,z-direction*1.85],[.65,.2,.69],"teal");
          e.part("cab-console-"+direction,[0,1.8,z-direction*.9],[2.3,.16,.55],"ink");
          if(leading&&pose.manual)trainControls(e,direction,z,pose);
          if(leading&&(!pose.manual||!firstPerson))seatRider(e,"driver-"+direction+"-",
            [-.5*direction,.86,z-direction*1.85],direction===1?0:Math.PI,
            pose.manual&&driverProfile?driverProfile:A.PROFILES[12],"drive",time);
        }
      });
    });
    return {id:id,kind:"rail",x:pose.x,y:pose.y,z:pose.z,radius:390,gain:.8,pitch:.66+pose.speed*.023,speed:pose.speed,braking:pose.braking,doors:pose.open>0};
  }
  var FERRY_SERVICES=Object.freeze([[0,811],[180,884],[370,961]].map(Object.freeze));
  function ferryPose(time,phase,z){
    var [localPhase,localLane]=FERRY_SERVICES[WaterBus.INDEX];
    if(phase===localPhase&&z===localLane)return WaterBus.schedule(time+WaterBus.INITIAL_DOCK_AGE);
    var period=590,t=(time+phase)%period,direction=t<period/2?1:-1,segment=t%(period/2),f=Math.max(0,Math.min(1,(segment-12)/(period/2-24)));
    return {x:direction>0?-2360+f*4720:2360-f*4720,y:-.13+Math.sin(time*.91+phase)*.05,z:z,yaw:direction*Math.PI/2,speed:segment<12||segment>period/2-12?0:4720/(period/2-24)};
  }
  function createRiverTraffic(){
    var now=0,waterBus=null,clocks=FERRY_SERVICES.map(function(){return {time:0,factor:1};});
    function pose(time,index){
      var [phase,z]=FERRY_SERVICES[index],entry=clocks[index];
      if(index===WaterBus.INDEX)return waterBus?waterBus(time):ferryPose(time,phase,z);
      var p=ferryPose(Math.max(0,entry.time+time-now),phase,z);
      if(Math.abs(time-now)<.012)p.speed*=entry.factor;
      p.y=-.13+Math.sin(time*.91+phase)*.05;
      return p;
    }
    function update(time,crossing){
      var dt=time-now;
      if(dt<=0)return;
      for(var [index,entry] of clocks.entries()){
        if(index===WaterBus.INDEX)continue;
        var p=pose(now,index),direction=Math.sign(p.yaw),headroom=Infinity;
        if(crossing&&Math.abs(p.z-crossing.z)<16.65){
          var ahead=(crossing.x-p.x)*direction;
          if(ahead>0)headroom=Math.max(0,ahead-21.5);
        }
        var target=Math.min(1,headroom/43),accel=target<entry.factor?2.1:.32;
        entry.factor+=Math.max(-accel*dt,Math.min(accel*dt,target-entry.factor));
        var travelled=Math.min(dt*entry.factor,headroom/(4720/271));
        entry.factor=travelled/dt;
        entry.time+=travelled;
      }
      now=time;
    }
    return Object.freeze({pose:pose,update:update,setWaterBus:function(read){waterBus=read;}});
  }
  function drawFerry(b,id,time,phase,z,camera,pose){pose=pose||ferryPose(time,phase,z);var distance=Math.hypot(pose.x-camera[0],pose.y-camera[1],pose.z-camera[2]);if(distance>6000)return null;
    b.site("ferry-"+id,"水上巴士",pose.x,pose.z,"双层甲板、透明船窗、船长和乘客随船沿河运行，水线与船尾波纹同步运动",function(b){var e=new A.Emitter(b,pose,id+"-");e.ball("hull",[0,.5,0],[5.2,1.1,14.8],"ivory");e.part("main-deck",[0,1.6,0],[9.8,.4,25.8],"silver");e.part("cabin-roof",[0,5.6,1],[8.2,.4,23.0],"white");e.part("upper-deck",[0,6.1,-2],[7.8,.3,17.5],"ivory");
      [-1,1].forEach(function(s){e.part("cabin-glass-"+s,[s*4.1,3.8,1],[.05,3.1,22.5],"blue",{material:16});e.beam("upper-rail-"+s,[s*3.6,7.2,-10],[s*3.6,7.2,6],.12,"silver");});e.part("front-windshield",[0,3.8,12.6],[7.7,3.1,.05],"glass",{material:16});e.part("wheelhouse-roof",[0,7.9,7.1],[5.8,.3,5.8],"gold");e.part("wheelhouse-glass",[0,7.1,10],[5.4,1.4,.05],"glass",{material:16});e.part("mast",[0,10.1,7],[.17,4.4,.17],"silver");e.light("navigation-starboard",[4.2,4.9,10.8],"green",12,{material:6,emission:1.3});e.light("navigation-port",[-4.2,4.9,10.8],"red",12,{material:6,emission:1.3});
      if(distance<110){for(var j=0;j<8;j++){var x=j%2?1.7:-1.7,k=7-Math.floor(j/2)*3.7;e.part("passenger-seat-"+j,[x,2.18,k],[.85,.21,.9],"teal");A.person(e,"passenger-"+j+"-",A.PROFILES[(j+4)%24],"ride",time,0,true,[x,1.6,k]);}e.part("captain-console",[0,7.12,8.25],[1.9,.16,.48],"stone");A.person(e,"captain-",A.PROFILES[12],"drive",time,0,true,[-.8,6.08,7.5]);}
      if(pose.speed>0){e.part("wake-a",[-4,.01,-19],[2.5,.02,14],"water",{material:3,solid:false});e.part("wake-b",[4,.01,-19],[2.5,.02,14],"water",{material:3,solid:false});}
    });return {id:id,kind:"boat",x:pose.x,y:2,z:pose.z,radius:340,gain:.72,pitch:.68+pose.speed*.023,speed:pose.speed};
  }
  var RUNWAY_START=[-2305,.24,1557];
  var AIRPORT_CIRCUIT=[
    [0,RUNWAY_START,[0,0,0]],[8,RUNWAY_START,[0,0,0]],[32,[-2305,.24,2170],[0,0,51.1]],
    [37,[-2305,50,2450],[0,15.5,59]],[50,[-2305,278,3450],[0,20,64]],
    [73,[-2950,610,4260],[-48,10,0]],
    [100,[-4200,675,2920],[-12,0,-66]],[142,[-4300,620,-150],[3,-5,-65]],
    [174,[-3300,370,-1580],[53,-5,-15]],[199,[-2305,196,-750],[0,-8,60]],
    [223,[-2305,47,780],[0,-4.8,63]],[236,[-2305,.24,1610],[0,0,64]],
    [256,[-2305,.24,2264],[0,0,7]],[263,[-2275,.24,2303],[8,0,0]],
    [274,[-2208,.24,2303],[5,0,0]],[281,[-2189,.24,2275],[0,0,-8]],
    [349,[-2189,.24,1547],[0,0,-10]],[355,[-2217,.24,1519],[-8,0,0]],
    [368,[-2274,.24,1519],[-8,0,0]],[375,[-2305,.24,1542],[0,0,6]],
    [380,RUNWAY_START,[0,0,0]]
  ];
  function planePose(time,phase){
    var sample=Sky.sampleFlight(AIRPORT_CIRCUIT,time,phase),p=sample.position,v=sample.velocity;
    var horizontal=Math.hypot(v[0],v[2]);
    return {x:p[0],y:p[1],z:p[2],yaw:horizontal>.001?Math.atan2(v[0],v[2]):0,pitch:-Math.atan2(v[1],Math.max(horizontal,1)),speed:Math.hypot(...v),gear:p[1]<135};
  }
  var AIR_RATE=1.60,CLOSE_TIME=5.6,TURN_TIME=14,TAXI_X=-2189,STAND=Airport.STAND;
  var TAXI_ENVELOPE=[
    [0,[TAXI_X,STAND.y,STAND.z],[0,0,0]],[13,[TAXI_X,STAND.y,1547],[0,0,-10]],
    [19,[-2217,STAND.y,1519],[-8,0,0]],[28,[-2274,STAND.y,1519],[-8,0,0]],
    [35,[-2305,STAND.y,1542],[0,0,6]],[40,RUNWAY_START,[0,0,0]]
  ];
  var RETURN_ENVELOPE=[
    [0,[TAXI_X,STAND.y,2275],[0,0,-8*AIR_RATE]],
    [34,[TAXI_X,STAND.y,STAND.z+36],[0,0,-9]],
    [41,[TAXI_X,STAND.y,STAND.z],[0,0,0]]
  ];
  var AIR_SECONDS=281/AIR_RATE,DOCK_TIME=4.8;
  var SCENIC_DURATION=CLOSE_TIME+TURN_TIME*2+40+AIR_SECONDS+41+DOCK_TIME;
  function unit(value){return Math.max(0,Math.min(1,value));}
  function flightPoint(keys,time,yaw){
    var motion=Sky.sampleFlight(keys,time),p=motion.position,v=motion.velocity;
    return {x:p[0],y:p[1],z:p[2],yaw:Math.hypot(v[0],v[2])>.0001?Math.atan2(v[0],v[2]):yaw,
      pitch:0,gear:true,speed:Math.hypot(...v)};
  }
  function swingAt(time,returning){
    // The tail pushes away from the jet bridge before the nose can point up the taxiway.
    var s=unit(time/TURN_TIME),angle=Math.PI*s*s*(3-2*s);
    if(returning)angle=Math.PI-angle;
    var radius=(STAND.x-TAXI_X)/2;
    return {x:STAND.x-radius*(1-Math.cos(angle)),y:STAND.y,z:STAND.z-radius*Math.sin(angle),
      yaw:angle,pitch:0,gear:true,speed:radius*Math.PI*6*s*(1-s)/TURN_TIME};
  }
  function scenicFlight(time){
    var t=Math.max(0,time),pose,phase,door=0,bridge=0;
    if(t<CLOSE_TIME){
      pose=STAND;phase="closing";door=unit(1-t/2.18);bridge=unit(1-(t-2.18)/3.07);
    }else if((t-=CLOSE_TIME)<TURN_TIME){
      pose=swingAt(t,false);phase="pushback";
    }else if((t-=TURN_TIME)<40){
      pose=flightPoint(TAXI_ENVELOPE,t,Math.PI);phase="taxi-out";
    }else if((t-=40)<AIR_SECONDS){
      var circuitTime=t*AIR_RATE;
      pose=planePose(circuitTime,0);pose.speed*=AIR_RATE;
      if(circuitTime>=50&&circuitTime<=199){
        // Take the inland side of the loop at cruising altitude for a city view.
        pose.x=2*RUNWAY_START[0]-pose.x;
        pose.yaw=-pose.yaw;
      }
      phase=circuitTime<8?"line-up":circuitTime<32?"takeoff":circuitTime<50?"climb":circuitTime<199?"scenic":
        circuitTime<236?"approach":"rollout";
    }else if((t-=AIR_SECONDS)<41){
      pose=flightPoint(RETURN_ENVELOPE,t,Math.PI);phase="taxi-in";
    }else if((t-=41)<TURN_TIME){
      pose=swingAt(t,true);phase="turn-in";
    }else{
      t-=TURN_TIME;pose=STAND;phase=t<DOCK_TIME?"docking":"parked";
      bridge=unit(t/2.72);door=unit((t-2.72)/1.8);
    }
    return {pose:pose,phase:phase,door:door,bridge:bridge};
  }
  function flyoverPose(time){
    var angularSpeed=2*Math.PI/227,a=time*angularSpeed-1.40;
    var vx=-2300*Math.sin(a)*angularSpeed,vz=1760*Math.cos(a)*angularSpeed;
    var y=906+63*Math.cos(a*2+.45),vy=-126*Math.sin(a*2+.45)*angularSpeed;
    return {x:600+2300*Math.cos(a),y:y,z:-170+1760*Math.sin(a),yaw:Math.atan2(vx,vz),pitch:-Math.atan2(vy,Math.hypot(vx,vz)),speed:Math.hypot(vx,vy,vz),gear:false};
  }
  function airplane(b,id,pose,time,distance,tint,flight){b.site("plane-"+id,flight?"西湾空港 · WB27 观景航班":"空港客机",pose.x,pose.z,"客机有独立机翼、发动机和起落架，机上可透过舷窗看见机组与乘客",function(b){var e=new A.Emitter(b,pose,id+"-");
    var close=distance<150;
    if(close){
      e.ball("lower-fuselage",[0,1.06,0],[2.18,flight?.85:1.0,16.5],tint);
      e.ball("nose",[0,1.32,16.1],[2.08,1.24,3.0],tint);
      e.ball("rear-taper",[0,flight?2.08:1.78,flight?-16.4:-15],[1.98,flight?2.05:1.59,flight?3.9:4.1],tint);
      if(flight)Airport.cabin(e,flight,time,A,tint);
      else{
        e.part("cabin-roof",[0,3.55,-.15],[3.94,.55,29.8],tint);
        e.part("cabin-floor",[0,1.84,0],[3.88,.22,29],"silver");
        [-1,1].forEach(function(s){
          e.part("cabin-sill-"+s,[s*1.99,2.12,-.1],[.16,.71,29.5],tint);
          e.part("window-strip-"+s,[s*2.02,2.87,-.1],[.07,.86,29.45],"glass",{material:16});
          e.part("cockpit-side-"+s,[s*1.63,2.75,15.1],[.10,1.19,3.5],"glass",{material:16});
          for(var z=-12;z<=12;z+=2.8)e.part("window-divider-"+s+"-"+z,[s*2.02,2.88,z],[.13,.90,.20],tint);
        });
        e.part("windscreen",[0,2.86,16.83],[3.12,1.24,.10],"glass",{material:16,pitch:-.11});
      }
    }else{
      e.ball("fuselage",[0,flight?2.24:1.94,0],[2.19,flight?2.24:1.94,19.1],tint);
      e.part("cabin-livery",[0,1.79,-2],[4.04,.21,28],"teal");
    }
    [-1,1].forEach(function(s){
      e.ball("engine-"+s,[s*6.8,1.18,-.7],[1.24,.90,3.0],"silver");
      if(close)e.ball("engine-intake-"+s,[s*6.8,1.18,1.90],[.98,.75,.32],"ink",{material:5,glyph:"@"});
      var wing=[[s*1.9,1.26,5.3],[s*20.2,1.58,-5.5],[s*17.1,1.43,-8.5],[s*1.9,1.25,-2.3]],world=wing.map(function(p){return e.point(p);});
      var thickness=[.43,.135,.085,.25];
      var under=wing.map(function(p,i){return e.point([p[0],p[1]-thickness[i],p[2]]);});
      var skin={material:21,wx:2.2,wy:1.4,solid:false,glyph:"-"};
      b.triangle(id+"-wing-"+s+"a",[world[0],world[1],world[2]],"silver",skin);
      b.triangle(id+"-wing-"+s+"b",[world[0],world[2],world[3]],"silver",skin);
      b.triangle(id+"-wing-underside-"+s+"a",[under[0],under[2],under[1]],"stone",skin);
      b.triangle(id+"-wing-underside-"+s+"b",[under[0],under[3],under[2]],"stone",skin);
      for(var edge=0;edge<4;edge++){
        var next=(edge+1)%4;
        b.triangle(id+"-wing-edge-"+s+"-"+edge+"a",[world[edge],under[edge],under[next]],"silver",skin);
        b.triangle(id+"-wing-edge-"+s+"-"+edge+"b",[world[edge],under[next],world[next]],"silver",skin);
      }
      if(distance<460){
        e.beam("flap-seam-"+s,[s*3.05,1.273,-2.2],[s*16.65,1.415,-7.68],.043,"stone",{material:21,glyph:"-"});
        e.part("engine-pylon-"+s,[s*6.75,1.69,-1.02],[.51,1.0,3.24],"silver",{pitch:.09,material:21,glyph:"-"});
      }
      e.part("winglet-"+s,[s*20,2.6,-5.6],[.2,2.2,2.1],"teal");e.part("tailplane-"+s,[s*4.9,2.45,-15.2],[9.5,.25,4.4],"silver",{yaw:s*.23});
      e.part("navigation-light-"+s,[s*20.1,1.6,-5.4],[.18,.15,.13],s<0?"red":"green",{material:6,emission:1.3});if(pose.gear){e.ball("main-wheel-"+s,[s*1.66,.52,-2.3],[.18,.52,.52],"ink");e.part("gear-strut-"+s,[s*1.66,.83,-2.3],[.12,.9,.12],"silver");}
    });
    var fin=[[0,2.63,-11.7],[0,7.95,-16.3],[0,7.46,-18.4],[0,2.05,-18.1]].map(function(p){return e.point(p);});
    b.triangle(id+"-fin-a",[fin[0],fin[1],fin[2]],"teal",{solid:false});
    b.triangle(id+"-fin-b",[fin[0],fin[2],fin[3]],"teal",{solid:false});
    if(pose.gear)e.ball("nose-wheel",[0,.40,12.1],[.15,.40,.40],"ink");
    if(flight?.phase==="pushback"&&distance<240){
      e.beam("towbar",[0,.33,12.28],[0,.39,14.50],.083,"gold",{material:21});
      e.part("tug-deck",[0,.52,15.31],[1.47,.48,1.99],"gold",{material:21});
      e.part("tug-operator-screen",[0,1.11,15.84],[1.15,.45,.060],"glass",{material:16});
      [-1,1].forEach(function(side){
        [14.69,15.93].forEach(function(z){e.ball("tug-wheel-"+side+"-"+z,[side*.68,.23,z],[.14,.23,.23],"ink");});
        e.part("tug-marker-"+side,[side*.53,.72,16.34],[.18,.12,.09],"warm",{material:6,emission:.9});
      });
      if(distance<105)A.person(e,"tow-operator-",A.PROFILES[6],"drive",time,0,true,[0,.28,15.39]);
    }
    if(!flight&&distance<110){A.person(e,"pilot-",A.PROFILES[12],"drive",time,0,true,[-.66,1.78,15.1]);A.person(e,"copilot-",A.PROFILES[4],"drive",time,0,true,[.66,1.78,15.1]);for(var i=0;i<6;i++){var x=i%2?.8:-.8,z=10.5-Math.floor(i/2)*3.8,profile=A.PROFILES[(i+5)%24];e.part("seat-"+i,[x,2.2,z],[.69,.21,.76],"blue");A.person(e,"traveller-"+i+"-",profile,"ride",time,0,true,[x,profile.child?1.96:1.78,z]);}}
  });}
  function trainingPlane(b,plane,time,distance,inside){
    var pose=plane.pose,id=plane.id,paint=[.61,.69,.68],stripe=[.12,.43,.45],wingSkin={material:21,solid:false};
    b.site("plane-"+id,plane.label,pose.x,pose.z,"高翼双座教练机，带独立舱窗、仪表、转动螺旋桨与三点式起落架",function(b){
      var e=new A.Emitter(b,pose,id+"-"),localPoint=e.point.bind(e),roll=pose.roll||0,c=Math.cos(roll),s=Math.sin(roll);
      var localPart=e.part.bind(e);
      e.point=function(p){return localPoint([p[0]*c-p[1]*s,p[0]*s+p[1]*c,p[2]]);};
      e.part=function(id,p,size,tint,options){localPart(id,p,size,tint,Object.assign({},options,{roll:(options?.roll||0)+roll}));};
      function panel(name,vertices,tint,options){
        var points=vertices.map(function(p){return e.point(p);});
        b.triangle(id+"-"+name+"-a",[points[0],points[1],points[2]],tint,options);
        b.triangle(id+"-"+name+"-b",[points[0],points[2],points[3]],tint,options);
      }
      e.ball("fuselage",[0,.98,-.11],[.65,.43,2.19],paint);
      e.ball("tailcone",[0,1.13,-2.54],[.34,.28,1.32],paint);
      e.ball("engine-cowling",[0,1.16,1.64],[.56,.34,.90],paint,{material:21});
      e.ball("propeller-spinner",[0,1.18,2.63],[.133,.133,.24],"silver");
      e.part("cabin-floor",[0,1.007,-.13],[1.16,.14,1.54],"ink");
      e.part("cabin-roof",[0,2.02,-.26],[1.23,.15,1.85],paint);
      e.part("dash",[0,1.36,.85],[1.04,.30,.35],"ink");
      panel("front-windscreen",[[-.52,1.42,1],[-.55,1.98,.55],[.55,1.98,.55],[.52,1.42,1]],"glass",{material:16,solid:false});
      panel("rear-window",[[-.52,1.84,-1.01],[-.52,1.37,-1.44],[.52,1.37,-1.44],[.52,1.84,-1.01]],"glass",{material:16,solid:false});
      [-1,1].forEach(function(side){
        var x=side*.575,skin=side<0?"red":"green";
        e.part("side-sill-"+side,[x,1.23,-.07],[.105,.34,1.84],paint);
        e.part("livery-"+side,[x,1.16,-.02],[.129,.106,1.94],stripe);
        e.part("side-glass-"+side,[x,1.70,-.21],[.035,.49,1.4],"glass",{material:16});
        e.beam("windscreen-rail-"+side,[side*.53,1.42,1],[side*.55,2.012,.55],.074,paint);
        e.beam("rear-post-"+side,[x,1.33,-1.46],[x,2.016,-.91],.072,paint);
        e.part("window-upright-"+side,[x,1.68,-.47],[.062,.60,.059],paint);
        e.part("side-handle-"+side,[side*.64,1.37,-.48],[.032,.037,.18],"silver");
        var tip=side*4.84,root=side*.50;
        panel("wing-upper-"+side,[[root,2.146,.54],[tip,2.196,.25],[tip,2.126,-.68],[root,2.12,-1.08]],paint,wingSkin);
        panel("wing-lower-"+side,[[root,1.99,-1.08],[tip,2.063,-.68],[tip,2.118,.25],[root,2.001,.54]],"silver",wingSkin);
        panel("leading-edge-"+side,[[root,2.146,.54],[root,2.001,.54],[tip,2.118,.25],[tip,2.196,.25]],paint,wingSkin);
        panel("trailing-edge-"+side,[[root,2.12,-1.08],[tip,2.126,-.68],[tip,2.063,-.68],[root,1.99,-1.08]],stripe,wingSkin);
        e.beam("wing-strut-"+side,[side*.57,1.05,.05],[side*2.8,2.06,-.16],.09,paint,wingSkin);
        e.part("wingtip-"+side,[side*4.83,2.145,-.23],[.13,.15,.97],stripe);
        e.part("wing-light-"+side,[side*4.912,2.15,.025],[.11,.085,.20],skin,{material:6,emission:1.05});
        panel("tailplane-"+side,[[0,1.35,-2.53],[side*1.61,1.42,-3.14],[side*1.55,1.40,-3.68],[0,1.31,-3.58]],paint,wingSkin);
        e.beam("main-gear-"+side,[side*.43,.88,-.51],[side*.89,.26,-.54],.112,"silver");
        e.ball("main-tyre-"+side,[side*.92,.245,-.55],[.105,.245,.245],"ink");
        e.ball("main-hub-"+side,[side*1.015,.245,-.55],[.016,.111,.111],"silver");
        if(distance<105){
          e.part("seat-bottom-"+side,[side*.326,1.105,-.16],[.43,.10,.45],"blue");
          e.part("seat-back-"+side,[side*.326,1.43,-.43],[.42,.50,.11],"blue",{pitch:.13});
          e.beam("stick-"+side,[side*.315,1.08,.36],[side*.315,1.38,.41],.035,"ink");
        }
      });
      panel("tail-fin",[[0,1.32,-2.55],[0,2.62,-3.18],[0,2.51,-3.47],[0,1.35,-3.73]],stripe,wingSkin);
      e.part("tail-beacon",[0,2.591,-3.20],[.102,.081,.13],"red",{material:6,emission:plane.occupied&&Math.sin(time*9)>.15?1.50:.32});
      e.beam("nose-gear",[0,.99,1.68],[0,.18,1.56],.087,"silver");
      e.ball("nose-tyre",[0,.184,1.56],[.079,.184,.183],"ink");
      var turning=plane.occupied&&(plane.speed>.08||plane.phase!=="parked"),spin=turning?time*(18+Math.min(15,plane.speed)):0;
      [-1,1].forEach(function(side){
        var a=spin+side*Math.PI/2;
        e.beam("propeller-"+side,[Math.sin(a)*.12,1.18+Math.cos(a)*.12,2.616],[Math.sin(a)*1.009,1.18+Math.cos(a)*1.009,2.616],.093,"ink");
        e.beam("tip-stripe-"+side,[Math.sin(a)*.896,1.18+Math.cos(a)*.896,2.616],[Math.sin(a)*1.009,1.18+Math.cos(a)*1.009,2.616],.097,"warm");
      });
      if(distance<105){
        for(var i=0;i<4;i++)e.part("instrument-"+i,[-.46+.18*i,1.433,.673],[.105,.105,.022],i===2?"blue":"silver",{shape:2,pitch:Math.PI/2,material:6,emission:.24});
        if(plane.occupied&&!inside)A.person(e,"student-",A.PROFILES[2],"drive",time,plane.speed,true,[-.318,.24,-.14]);
      }
    });
  }
  function portHoistY(time){return 27+Math.sin(time*.12)*15;}
  function props(b,time,camera){
    if(Math.hypot(-2239-camera[0],-462-camera[2])<700)b.site("park-basketball","篮球活动",-2238.72,-461.68,"篮球和手部动作使用同一个节奏，球每次触地都有独立音效",function(b){b.ball("ball",0,.66+Math.abs(Math.sin(time*5))*.78,0,.15,.15,.15,"warm",{material:5,glyph:"+",solid:false});});
    if(Math.hypot(976-camera[0],1685-camera[2])<1100)b.site("garden-fountain-jets","花园喷泉",976,1685,"独立水柱随水泵节奏变化",function(b){for(var i=0;i<7;i++){var a=i*Math.PI*2/7,h=2.6+.6*Math.sin(time*2.0+i*.8);b.cylinder("jet-"+i,Math.cos(a)*4,.83+h/2,Math.sin(a)*4,.09,h,.09,"white",{material:3,solid:false});b.ball("jet-droplets-"+i,Math.cos(a)*4,.85+h,Math.sin(a)*4,.16,.28,.16,"water",{material:3,solid:false});}});
    if(Math.hypot(-2331.5-camera[0],-314-camera[2])<900)b.site("park-swing","亲子公园秋千",-2331.5,-314,"座板、链条和儿童随秋千一起摆动",function(b){
      var angle=Math.sin(time*1.5)*.27,z=Math.sin(angle)*2.6,y=3.8-Math.cos(angle)*2.6;
      b.part("seat",0,y,z,.64,.074,.35,[.52,.27,.21],{pitch:-angle,material:21,glyph:"-",solid:false});
      for(var side of [-1,1])b.beam("chain-"+side,[side*.27,3.8,0],[side*.27,y,z],.027,"silver",{material:21,glyph:"|",solid:false});
      var child=A.PROFILES[9],offset=.037-(.883-.32-.120)*child.height/1.77;
      var e=new A.Emitter(b,{y:y+offset*Math.cos(angle),yaw:0,pitch:-angle},"swing-"),transform=e.point.bind(e);
      e.point=function(p){var q=transform(p);q[2]+=z-offset*Math.sin(angle);return q;};
      A.person(e,"child-",child,"swing",time,0,true,[0,0,0]);
    });
    if(Math.hypot(2758-camera[0],-1520-camera[2])<2000)b.site("port-hoist","东港岸吊起升",2758,-1520,"吊具、钢索与集装箱上下移动，体现正在作业的码头",function(b){var y=portHoistY(time);b.beam("hoist-cable-left",[-4,70,-4],[-4,y+4,-4],.05,"silver",{solid:false});b.beam("hoist-cable-right",[4,70,4],[4,y+4,4],.05,"silver",{solid:false});b.part("spreader",0,y+4,0,11,.6,12,"gold",{solid:false});b.part("lifted-container",0,y,0,10,7,12,"red",{material:5,glyph:"|",solid:false});});
  }
  function draw(b,time,camera,controls,driverProfile,player){
    var sounds=[],metrics={trains:0,boats:0,planes:0};
    if(controls?.rail?.nearby){
      const photos=controls.trainPhotos;
      // Only the Kowloon audience needs the poses from the fleet pass.
      if(!photos)globalThis.CityShuttleRailWorld?.draw(b,time,camera,controls.railEncounter,controls.reducedMotion);
      controls.rail.nearby(camera,function(train,distance){
        if(photos)photos.observe(train,controls.rail,carCentre(0),CAR_HALF_LENGTH);
        var sound=drawTrain(b,train.unit,time,train.service,camera,controls.rail,controls.firstPerson,driverProfile,train,controls);
        if(sound){metrics.trains++;if(distance<sound.radius)sounds.push(sound);}
      });
      if(photos){
        photos.finish(sounds);
        globalThis.CityShuttleRailWorld?.draw(b,time,camera,controls.railEncounter,controls.reducedMotion,photos);
      }
    }else [0,1].forEach(function(track){var sound=drawTrain(b,"metro-"+track,time,track,camera,controls?.rail,controls?.firstPerson,driverProfile);if(sound){metrics.trains++;sounds.push(sound);}});
    FERRY_SERVICES.forEach(function(v,i){
      var pose=controls?.riverTraffic?.pose(time,i)||ferryPose(time,v[0],v[1]);
      var sound=i===WaterBus.INDEX&&controls?.drawWaterBus?
        controls.drawWaterBus(b,time,camera,pose,driverProfile,player,controls.firstPerson):
        drawFerry(b,"water-bus-"+i,time,v[0],v[1],camera,pose);
      if(sound){metrics.boats++;sounds.push(sound);}
    });
    var launch=controls?.boat?.draw(b,time,camera,controls.firstPerson);
    if(launch){metrics.boats++;if(launch.kind)sounds.push(launch);}
    var trainer=controls?.air?.display(),scenic=controls?.planeRide?.display(time);
    var airportTraffic=scenic?.pose||(trainer?.occupied?{x:-2093,y:.17,z:2105,yaw:Math.PI,pitch:0,gear:true,speed:0}:planePose(time,18));
    [airportTraffic,flyoverPose(time)].forEach(function(pose,i){
      var d=Math.hypot(pose.x-camera[0],pose.y-camera[1],pose.z-camera[2]),flight=i?null:scenic;
      if(d>=6800)return;
      airplane(b,flight?.id||"flying-"+i,pose,time,d,i?"white":"ivory",flight);metrics.planes++;
      if(d<1400&&(pose.speed>.02||pose.y>4))sounds.push({id:flight?.id||"aircraft-"+i,kind:"plane",x:pose.x,y:pose.y,z:pose.z,
        radius:1400,gain:flight?.riding ? .32 : .86,speed:pose.speed,pitch:.55+Math.min(.85,pose.speed*.008)});
    });
    if(scenic)Airport.drawGate(b,scenic,camera);
    if(trainer){
      var p=trainer.pose,distance=Math.hypot(p.x-camera[0],p.y-camera[1],p.z-camera[2]);
      if(distance<2400){trainingPlane(b,trainer,time,distance,trainer.occupied&&controls.firstPerson);metrics.planes++;}
      if(trainer.occupied&&distance<420)sounds.push({id:trainer.id,kind:"plane",x:p.x,y:p.y+1.18,z:p.z,radius:420,gain:.24+.21*Math.min(1,trainer.speed/36),pitch:.73+Math.min(.91,trainer.speed*.021)});
    }
    [[-2148,1676,0],[-2148,1857,Math.PI],[-2148,1941,0]].forEach(function(v,i){
      if(scenic&&i===0)return;
      var pose={x:v[0],y:.25,z:v[1],yaw:v[2],gear:true,speed:0},d=Math.hypot(pose.x-camera[0],pose.z-camera[2]);
      if(d<4000){airplane(b,"gate-"+i,pose,time,d,i===1?"white":"ivory");metrics.planes++;}
    });props(b,time,camera);return {audio:sounds,metrics:metrics};}
  return Object.freeze({author:author,draw:draw,shuttle:shuttle,railPose:railPose,railArrival:railArrival,railNextStation:railNextStation,railResumeTime:railResumeTime,railPeriod:railPeriod,
    drawTrain:drawTrain,drawFerry:drawFerry,drawAirplane:airplane,
    RAIL:RAIL,ferryPose:ferryPose,FERRY_SERVICES:FERRY_SERVICES,createRiverTraffic:createRiverTraffic,WATER_BUS:WaterBus,planePose:planePose,flyoverPose:flyoverPose,scenicFlight:scenicFlight,
    SCENIC_DURATION:SCENIC_DURATION,portHoistY:portHoistY,STATIONS:STATIONS,PASSENGER_SPAWN:PASSENGER_SPAWN});
});
