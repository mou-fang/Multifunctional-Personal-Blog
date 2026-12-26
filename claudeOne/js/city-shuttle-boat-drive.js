/* A small player-operated launch uses the same river and quay approach as the other vessels. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-ferry-sites.js"):root.CityShuttleFerrySites,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-transit.js"):root.CityShuttleTransit);
  if(node)module.exports=api;
  if(root)root.CityShuttleBoatDrive=api;
})(typeof self!=="undefined"?self:globalThis,function(FerrySites,Actors,Transit){
  "use strict";
  var ID="river-launch",LABEL="滨江小艇",WATER=-.575,DECK=.16,STREET=.37;
  var PIER=FerrySites.X+31.5,EDGE=PIER+2.30,BERTH=EDGE+1.58,BOARD=EDGE-.55;
  var DOCKS=[
    {id:"oldtown-launch",name:"老城渡口 · 小艇泊位",z:991,inner:1057,head:982,yaw:Math.PI},
    {id:"financial-launch",name:"金融区渡口 · 小艇泊位",z:714,inner:649,head:722,yaw:0}
  ];
  var SPAWN=Object.freeze({id:DOCKS[0].id,name:DOCKS[0].name,x:BOARD,y:DECK+1.30,z:DOCKS[0].z,yaw:Math.PI/2,pitch:-.14});
  var CAMERA=Object.freeze({eye:[-.36,1.61,.92],distance:9.0,height:3.48,look:-.095});
  var HALF=3.15,WIDE=1.04,PIER_WIDTH=4.6;
  var TIMBER=[.448,.370,.282],BRUSH=[.318,.388,.364],CREAM=[.762,.748,.602],HULL=[.207,.468,.450];
  var WOOD={material:26,wx:.29,wy:.47},METAL={material:21},NON_SOLID={material:21,solid:false};
  var DOCK_RADIUS=1.88,STATIONARY=.045;

  function clamp(n,min,max){return Math.max(min,Math.min(max,n));}
  function approach(from,to,amount){return from+clamp(to-from,-amount,amount);}
  function at(p,x,z){
    var c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    return [p.x+c*x+s*z,p.z-s*x+c*z];
  }
  function sorted(a,b){return [Math.min(a,b),Math.max(a,b)];}
  function berth(dock){return {x:BERTH,y:WATER,z:dock.z,yaw:dock.yaw,pitch:0};}
  function addPier(b,dock){
    var direction=Math.sign(dock.head-dock.inner),ramp=dock.inner+direction*12,segments=sorted(ramp,dock.head);
    var opposite=direction<0?1050:652;
    b.site(dock.id,dock.name,PIER,0,"江堤步道、低坡、系缆木栈桥和小艇上下船的位置",function(){
      var tie=sorted(opposite,dock.inner);
      b.part("riverwalk-approach",0,STREET-.22,(tie[0]+tie[1])*.5,PIER_WIDTH,.44,tie[1]-tie[0]+1.2,BRUSH,{material:24,wx:.83,wy:.70});
      var run=direction*12,pitch=-Math.atan((DECK-STREET)/run),finish=(DECK+STREET)*.5;
      b.part("gangway",0,finish-.086,(dock.inner+ramp)*.5,PIER_WIDTH,.172,Math.hypot(run,DECK-STREET)+.08,CREAM,{material:22,pitch:pitch,wy:.16});
      b.part("timber-deck",0,DECK-.125,(segments[0]+segments[1])*.5,PIER_WIDTH,.25,segments[1]-segments[0],TIMBER,WOOD);
      for(var side of [-1,1]){
        var lane=side*(PIER_WIDTH*.5-.21);
        for(var k=0;k<=Math.floor((segments[1]-segments[0])/5);k++){
          var z=segments[0]+.56+k*5;
          if(z>segments[1]-.43)break;
          b.cylinder("pile-"+side+"-"+k,lane,-.754,z,.153,1.58,.149,BRUSH,METAL);
        }
        var limits=side<0?[segments]:[[segments[0],dock.z-2.31],[dock.z+2.31,segments[1]]];
        for(var i=0;i<limits.length;i++){
          var [a,c]=limits[i];
          b.beam("rail-"+side+"-"+i,[lane,DECK+.94,a],[lane,DECK+.94,c],.106,BRUSH,METAL);
          for(var z=a+.20;z<c-.08;z+=2.59){
            b.part("rail-post-"+side+"-"+i+"-"+z,lane,DECK+.465,z,.10,.93,.105,BRUSH,METAL);
          }
        }
      }
      b.beam("head-rail",[-2.12,DECK+.94,dock.head-direction*.13],[2.12,DECK+.94,dock.head-direction*.13],.104,BRUSH,METAL);
      for(var x of [-1.95,0,1.95])b.part("head-post-"+x,x,DECK+.472,dock.head-direction*.13,.103,.945,.103,BRUSH,METAL);
      for(var side of [-1,1]){
        var z=dock.z+side*2.02;
        b.cylinder("bollard-stem-"+side,1.97,DECK+.177,z,.087,.364,.087,BRUSH,METAL);
        b.cylinder("bollard-cap-"+side,1.97,DECK+.377,z,.128,.05,.128,CREAM,METAL);
        b.part("buffer-"+side,2.287,DECK-.194,z,.185,.23,.42,[.197,.215,.185],{material:13});
        b.part("step-edge-"+side,2.06,DECK+.013,dock.z+side*.89,.157,.025,1.30,CREAM,NON_SOLID);
      }
      for(var i=0;i<8;i++){
        var z=dock.z-1.45+i*.41;
        b.part("anti-slip-"+i,1.38,DECK+.009,z,.39,.018,.094,[.460,.499,.454],NON_SOLID);
      }
    },{kind:"river-landing",bounds:[PIER-2.32,PIER+2.32,Math.min(opposite,dock.head),Math.max(opposite,dock.head)]});
  }
  function author(b){for(var dock of DOCKS)addPier(b,dock);}
  var ESTUARY_X=3100,NORTH_OUTLET=-2515;
  function waterEdge(p){
    return Math.abs(p.x)>ESTUARY_X-9?(p.x<0?"西":"东"):p.z<NORTH_OUTLET+9?"北":null;
  }
  function channel(x,z){
    return x>-ESTUARY_X&&x<ESTUARY_X&&z>674.98&&z<1025.02||x>290&&x<470&&z>NORTH_OUTLET&&z<=675.02;
  }
  function nearBerth(p){
    for(var dock of DOCKS){
      if(Math.abs(p.x-BERTH)<.86&&Math.abs(p.z-dock.z)<2.55&&Math.abs(Math.sin(p.yaw))<.41)return dock;
    }
    return null;
  }
  function toDock(p,dock){
    var z=clamp(p.z,dock.z-1.48,dock.z+1.48);
    return {x:BOARD,y:DECK,z:z,yaw:-Math.PI/2,pitch:-.11};
  }
  function supported(spawn,hooks){
    var y=hooks.ground?.(spawn.x,spawn.z,DECK+.35,.58);
    if(!Number.isFinite(y)||Math.abs(y-DECK)>.095)return null;
    var radius=.27;
    for(var h of [.31,.72,1.13,1.53])if(hooks.clear?.(spawn.x,y+h,spawn.z,radius)===false)return null;
    if(hooks.traffic?.(spawn.x,spawn.z,y+.73,radius,ID))return null;
    return {...spawn,y:y};
  }
  function navigable(p,world,hooks){
    for(var z of [-HALF,-1.8,0,1.8,HALF]){
      var width=Math.abs(z)===HALF?.36:WIDE;
      for(var side of [-width,0,width]){
        var [x,posZ]=at(p,side,z);
        if(!channel(x,posZ)||hooks.clear?.(x,WATER+.25,posZ,.34)===false||
          hooks.clear?.(x,WATER+.90,posZ,.39)===false)return false;
      }
    }
    var time=hooks.time?.()||0;
    for(var [index,[phase,z]] of Transit.FERRY_SERVICES.entries()){
      if(Math.abs(p.z-z)>10.9)continue;
      var bus=world?.ferry?.river?.pose(time,index)||Transit.ferryPose(time,phase,z);
      if(Math.abs(p.x-bus.x)<19.3&&Math.abs(p.z-z)<9.2)return false;
    }
    var crossing=world?.ferry?.manual?.service.boat||world?.ferry?.current?.boat;
    return !crossing||Math.abs(p.x-crossing.x)>8.5||Math.abs(p.z-crossing.z)>11.6;
  }

  function smallBoat(b,pose,time,speed,active,first){
    var navy=[.209,.339,.349],foam=[.678,.813,.815],rubber=[.225,.267,.248];
    var points=[[-.72,-3.04],[.72,-3.04],[.99,-2.42],[1.07,.12],[.89,1.75],[.45,2.79],[0,3.27],[-.45,2.79],[-.89,1.75],[-1.07,.12],[-.99,-2.42]];
    b.site(ID,LABEL,pose.x,pose.z,"小艇的驾驶台、挡风玻璃和双侧尾迹随位置与方向移动",function(){
      var e=new Actors.Emitter(b,pose,"");
      for(var i=0;i<points.length;i++){
        var [x,z]=points[i],[nx,nz]=points[(i+1)%points.length];
        var low=e.point([x*.66,-.095,z*.93]),nextLow=e.point([nx*.66,-.095,nz*.93]);
        var mid=e.point([x*.92,.35,z*.988]),nextMid=e.point([nx*.92,.35,nz*.988]);
        var top=e.point([x,.70,z]),nextTop=e.point([nx,.70,nz]);
        for(var [key,a,c,d,f,tint] of [["shade",low,nextLow,nextMid,mid,navy],["gelcoat",mid,nextMid,nextTop,top,HULL]]){
          b.triangle(key+"-"+i+"a",[a,c,d],tint,NON_SOLID);
          b.triangle(key+"-"+i+"b",[a,d,f],tint,NON_SOLID);
        }
        b.triangle("deck-"+i,[e.point([0,.683,0]),top,nextTop],CREAM,NON_SOLID);
        e.beam("rubrail-"+i,[x,.703,z],[nx,.703,nz],.073,rubber);
      }
      for(var side of [-1,1]){
        e.beam("bow-rail-low-"+side,[side*.84,.91,1.18],[side*.44,1.03,2.51],.037,CREAM,NON_SOLID);
        e.beam("bow-rail-tip-"+side,[side*.44,1.03,2.51],[0,.99,3.02],.035,CREAM,NON_SOLID);
        e.beam("bow-stanchion-"+side,[side*.81,.70,1.25],[side*.84,.91,1.18],.03,CREAM,NON_SOLID);
        e.part("cleat-"+side,[side*.67,.798,-2.34],[.215,.073,.093],CREAM,NON_SOLID);
        e.part("side-fender-"+side,[side*1.005,.573,-1.52],[.14,.37,.17],rubber,{shape:2});
      }
      e.part("drive-pedestal",[-.28,.99,1.11],[.70,.58,.39],HULL);
      e.part("gauge-panel",[-.30,1.228,.938],[.579,.087,.16],navy,{pitch:.28});
      e.part("binnacle",[-.311,1.275,.982],[.111,.022,.11],CREAM,{shape:2,emission:.21,material:6});
      e.beam("helm-shaft",[-.34,1.317,.854],[-.34,1.285,.956],.054,navy);
      var helm=[-.34,1.32,.854];
      function rim(angle){return [helm[0]+.163*Math.cos(angle),helm[1]+.141*Math.sin(angle),helm[2]+.066*Math.sin(angle)];}
      for(var i=0;i<12;i++){
        var a=i*Math.PI/6,c=(i+1)*Math.PI/6;
        e.beam("helm-rim-"+i,rim(a),rim(c),.031,navy);
        if(i%4===0)e.beam("helm-spoke-"+i,helm,rim(a),.029,navy);
      }
      e.part("windshield-frame",[0,1.43,1.43],[1.40,.046,.069],navy);
      e.part("windshield",[0,1.568,1.48],[1.34,.315,.022],[.493,.680,.682],{material:16,pitch:.23});
      e.part("windshield-top",[0,1.719,1.45],[1.37,.037,.048],navy);
      e.part("driver-seat",[-.34,.962,.03],[.505,.15,.572],navy,{material:13});
      e.part("driver-back",[-.34,1.202,-.251],[.526,.414,.119],navy,{material:13,pitch:-.09});
      e.part("passenger-bench",[0,.973,-1.38],[1.55,.14,.58],navy,{material:13});
      e.part("passenger-back",[0,1.212,-1.63],[1.56,.408,.13],navy,{material:13,pitch:-.10});
      e.part("non-slip-foredeck",[.42,.710,1.62],[.63,.020,1.25],[.536,.580,.548],{material:13});
      e.part("non-slip-step",[0,.711,-2.39],[1.22,.020,.61],[.488,.536,.508],{material:13});
      e.part("bilge-cover",[.47,.711,-2.8],[.18,.023,.103],navy,NON_SOLID);
      e.part("outboard-motor",[0,.53,-3.14],[.572,.47,.46],rubber);
      e.part("motor-band",[0,.557,-3.377],[.377,.083,.044],CREAM,NON_SOLID);
      e.part("waterline-skeg",[0,.06,-3.16],[.154,.56,.216],rubber,{yaw:speed<-.08?.10:0});
      e.light("navigation-red",[-.858,1.009,1.39],"red",3.4,{material:6,emission:.62});
      e.light("navigation-green",[.858,1.009,1.39],"green",3.4,{material:6,emission:.62});
      if(active&&!first){
        e.pose.handTargets=[[-.505,1.32,.852],[-.174,1.32,.852]];
        Actors.person(e,"driver-",Actors.PROFILES[12],"drive",time,0,true,[-.34,.50,.16]);
      }
      if(!active&&nearBerth(pose)){
        var [x,z]=at(pose,Math.cos(pose.yaw)<0?.78:-.78,-.65);
        b.beam("shore-line",[x-pose.x,pose.y+.76,z-pose.z],[EDGE-.32-pose.x,DECK+.29,nearBerth(pose).z+1.90-pose.z],.029,TIMBER,NON_SOLID);
      }
      if(Math.abs(speed)>.55){
        var strength=clamp(Math.abs(speed)/9,.1,1),direction=Math.sign(speed);
        function foamPoint(side,depth,edge) {
          var wobble=Math.sin(depth*1.37-time*4.4)*Math.min(.105,depth*.036);
          var width=.08+Math.sin(depth*.66)*.042;
          var [x,z]=at(pose,side*(.43+depth*.173+wobble)+edge*width,-direction*(HALF+depth));
          return [x-pose.x,WATER+.026,z-pose.z];
        }
        for(var side of [-1,1]){
          for(var i=0;i<9;i++){
            var step=.44+strength*.64,depth=.03+i*step,next=depth+step;
            var a=foamPoint(side,depth,-1),c=foamPoint(side,depth,1);
            var d=foamPoint(side,next,1),f=foamPoint(side,next,-1);
            var intensity=.62-i*.046+.075*Math.sin(depth*1.23-time*6.4);
            var wake={material:34,detail:clamp(intensity*strength,.18,.72),solid:false};
            b.triangle("wake-"+side+"-"+i+"a",[a,c,d],foam,wake);
            b.triangle("wake-"+side+"-"+i+"b",[a,d,f],foam,wake);
          }
        }
      }
    });
  }

  function create(world){
    var home=DOCKS[0],pose=berth(home),aboard=false,speed=0,rudder=0,travel=0,blocked=false,notice="";
    function candidate(raw,hooks){
      if(aboard||!raw)return null;
      var p=Array.isArray(raw)||ArrayBuffer.isView(raw)?{x:raw[0],y:raw[1],z:raw[2]}:raw;
      var dock=nearBerth(pose);
      if(!dock||Math.abs(p.y-DECK)>.32)return null;
      var entry=toDock(pose,dock),distance=Math.hypot(p.x-entry.x,p.z-entry.z);
      if(distance>DOCK_RADIUS||p.x>EDGE+.04||!supported(entry,hooks))return null;
      for(var t of [.33,.67])if(hooks.clear?.(p.x+(entry.x-p.x)*t,DECK+.86,p.z+(entry.z-p.z)*t,.23)===false)return null;
      return {id:ID,kind:"boat",label:LABEL,distance:distance,position:entry};
    }
    function board(id,p,hooks){
      if(id!==ID||!candidate(p,hooks)||!navigable(pose,world,hooks))return false;
      aboard=true;speed=0;rudder=0;travel=0;blocked=false;notice="";
      return true;
    }
    function update(dt,flags,hooks,holdAtWaterline){
      if(!aboard)return null;
      if(holdAtWaterline&&waterEdge(pose)){speed=0;rudder=0;return vehicle();}
      var left=clamp(dt,0,.12),thrust=(flags&1?1:0)-(flags&2?1:0),steer=(flags&4?1:0)-(flags&8?1:0);
      var brake=(flags&32)!==0||(flags&3)===3;
      var precise=!!(flags&128),distance=Infinity;
      for(var dock of DOCKS)distance=Math.min(distance,Math.hypot(pose.x-BERTH,pose.z-dock.z));
      var berthLimit=2.0+Math.max(0,distance-3.2)*.385;
      if(thrust||brake)notice="";
      while(left>.000001){
        var slice=Math.min(left,1/80);
        left-=slice;
        var previous=speed;
        var forward=Math.min(berthLimit,precise?2.25:13.15),reverse=Math.min(berthLimit,precise?1.7:3.7);
        var target=brake||thrust*speed<-.025?0:thrust>0?forward:thrust<0?-reverse:0;
        var force=brake?5.25:thrust*speed<-.025?3.65:thrust?Math.abs(speed)>Math.abs(target)?5.0:2.8:1.22;
        speed=approach(speed,target,force*slice);
        rudder=approach(rudder,steer*.84,slice*2.1);
        if(Math.abs(speed)<.006){speed=0;continue;}
        var step=(previous+speed)*.5*slice;
        var yaw=pose.yaw+step*rudder/(3.42+Math.abs(speed)*.34);
        var move={x:pose.x+Math.sin((pose.yaw+yaw)*.5)*step,y:WATER,z:pose.z+Math.cos((pose.yaw+yaw)*.5)*step,
          yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),pitch:0};
        if(navigable(move,world,hooks)){
          pose=move;travel+=Math.abs(step);blocked=false;
        }else{
          speed=0;blocked=true;
        }
      }
      return vehicle();
    }
    function vehicle(){
      if(!aboard)return null;
      var dock=nearBerth(pose);
      var next=DOCKS[(speed<-.05?-1:1)*Math.cos(pose.yaw)<0?1:0];
      var remaining=Math.round(Math.hypot(pose.x-BERTH,pose.z-next.z));
      const edge=waterEdge(pose);
      return {id:ID,kind:"boat",label:LABEL,boundary:!!edge,waterEdge:edge,pose:{...pose},speed:speed,travel:travel,camera:CAMERA,
        blocked:blocked,notice:notice,canLeave:Math.abs(speed)<=STATIONARY&&!!dock,canReverse:true,
        detail:dock?"木栈桥泊位 · 停稳后可下船":(next===DOCKS[0]?"老城":"金融区")+"泊位 "+remaining+" 米"};
    }
    function leave(hooks){
      if(!aboard)return null;
      if(Math.abs(speed)>STATIONARY){notice="停稳小艇后再下船";return null;}
      var dock=nearBerth(pose);
      if(!dock){notice="请将小艇停到两岸的木栈桥泊位旁";return null;}
      var point=supported(toDock(pose,dock),hooks);
      if(!point||hooks.placePlayer&&!hooks.placePlayer(point)){notice="泊位暂时无法下船";return null;}
      home=dock;aboard=false;speed=0;blocked=false;
      return point;
    }
    function reset(){
      if(!aboard)return;
      home=nearBerth(pose)||home;
      pose=berth(home);aboard=false;speed=0;blocked=false;notice="";
    }
    function draw(b,time,camera,first){
      var distance=Math.hypot(camera[0]-pose.x,camera[1]-WATER,camera[2]-pose.z);
      if(distance>2180)return null;
      var amplitude=nearBerth(pose)?.010:.038;
      var hull={...pose,y:WATER+Math.sin(time*1.7)*amplitude,pitch:Math.sin(time*1.33)*amplitude*.51};
      smallBoat(b,hull,time,speed,aboard,aboard&&first);
      if(!aboard)return {id:ID};
      return {id:ID,kind:"boat",x:pose.x,y:WATER+.45,z:pose.z,radius:145,
        gain:.30+Math.min(.35,Math.abs(speed)*.033),pitch:.70+Math.abs(speed)*.025,speed:Math.abs(speed)};
    }
    return Object.freeze({candidate:candidate,board:board,update:update,vehicle:vehicle,reset:reset,leave:leave,draw:draw});
  }
  return Object.freeze({ID:ID,SPAWN:SPAWN,DOCKS:Object.freeze(DOCKS),WATER:WATER,channel:channel,create:create,author:author});
});
