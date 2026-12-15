/* One shuttered produce stand inside the old Nancang market hall. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-west-gate"):root.CityShuttleWestGate,
    node?require("./city-shuttle-alley"):root.CityShuttleAlley,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-streets.js"):root.CityShuttleStreets);
  if(node)module.exports=api;
  if(root)root.CityShuttleMarketRoutine=api;
})(typeof window!=="undefined"?window:globalThis,function(Gate,Alley,Actors,Streets){
  "use strict";

  var ID="nancang-market-routine",NAME="南倉里街市 · 早秤檔",X=-904.4,Z=1678.6,FLOOR=.382;
  var SPAWN=Object.freeze({id:ID,name:NAME,x:X-.3,y:FLOOR,z:Z-6.12,yaw:Math.PI-.046,pitch:-.08});
  var FRAME=[.31,.38,.34],STEEL=[.59,.59,.48],TILE=[.52,.58,.46],WOOD=[.49,.34,.22];
  var DARK=[.20,.24,.21],BRASS=[.69,.53,.28],LAMP=[.95,.72,.40],CERAMIC=[.71,.70,.58];
  var METAL={material:21},BRICK={material:23,wx:.28,wy:.13},PANEL={material:22,wx:.12,wy:.15};
  var WOVEN={material:13},TRIM={material:21,solid:false},LIGHT={material:6,solid:false};
  var SELLER={...Actors.PROFILES[11],top:[.48,.40,.29],bottom:[.26,.32,.28],apron:true,bag:false};
  var HELPER={...Actors.PROFILES[16],top:[.67,.42,.25],bottom:[.30,.30,.27],worn:true,bag:false};
  var BUYER={...Actors.PROFILES[19],top:[.40,.48,.56],bottom:[.30,.32,.40],bag:true};
  var WATCH={...Actors.PROFILES[21],top:[.22,.33,.38],bottom:[.20,.25,.31],hat:[.20,.29,.33],patrol:true,bag:false};
  var PREP=345,OPEN=405,CLOSE=1095,NIGHT=1155;
  var LOAD=[[377,384],[387,394],[397,404]],PACK=[[1114,1121],[1106,1112],[1098,1104]];
  var CRANK_POINT=[-1.224,-2.037],COUNTER_POINT=[.73,.059];
  var TURN_SERVICE=[CRANK_POINT,[2.17,-2.12],[2.17,.12],[.60,.12],[.60,1.50]];
  var PRODUCT=[[[.26,.45,.21],[.34,.56,.22]],[[.64,.44,.20],[.75,.55,.26]],[[.27,.44,.35],[.37,.54,.36]]];

  function clamp(t){return Math.min(1,Math.max(0,t));}
  function ease(t){t=clamp(t);return t*t*(3-2*t);}
  function phase(t,a,c){return ease((t-a)/(c-a));}
  function mix(a,b,t){return a+(b-a)*t;}
  function lerp(a,b,t){return a.map(function(x,i){return mix(x,b[i],t);});}

  function sample(minutes){
    var t=Number.isFinite(minutes)?((minutes%1440)+1440)%1440:720;
    var name=t<PREP||t>=NIGHT?"watch":t<OPEN?"prep":t<CLOSE?"open":"close";
    var opening=phase(t,351,368)-phase(t,1127,1142);
    var workLight=phase(t,350,358)-phase(t,1144,1150);
    return {minutes:t,phase:name,opening:opening,workLight:workLight};
  }
  function hallLights(minutes){
    return Number.isFinite(minutes)?phase(minutes,342,398)*(1-phase(minutes,1105,1167)):1;
  }
  function stallHours(index){
    return {open:391+(index%10)*2,close:1092+(index*3%11)*4};
  }
  function vendorRoute(pitch,home){
    var {marketX,marketZ,x,z,side,index}=pitch;
    var wing=Math.sign(x-marketX),door=Math.sign(z-marketZ),turnX=x+wing*3.1,front=z+side*3.9;
    var points=[
      [home.x,home.y,home.z],[turnX,home.y,home.z],[turnX,home.y,front],
      [marketX+wing*2.25,home.y,front],[marketX+wing*2.25,home.y,marketZ+door*2.90],
      [marketX+wing*77.2,home.y,marketZ+door*2.90]
    ],road={points:points};
    road._path=Streets.segments(road);
    var speed=1.48+(index%5)*.055;
    return {home:home,road:road,speed:speed,duration:road._path.length*1.2/speed,hours:stallHours(index)};
  }
  function vendorAt(shift,minutes){
    var {open,close}=shift.hours;
    var depart=close+10,returning=minutes<open;
    if(minutes<open-shift.duration||minutes>=depart+shift.duration)return null;
    if(!returning&&minutes<depart)return {pose:shift.home,speed:0,travel:0};
    var length=shift.road._path.length;
    var distance=length*clamp(returning?(open-minutes)/shift.duration:(minutes-depart)/shift.duration);
    var pose=Streets.sample(shift.road,Math.min(distance,length-.0001));
    var ahead=Streets.sample(shift.road,Math.min(distance+.48,length-.0001));
    var behind=Streets.sample(shift.road,Math.max(0,distance-.48));
    var direction=returning?-1:1;
    pose.yaw=Math.atan2((ahead.x-behind.x)*direction,(ahead.z-behind.z)*direction);
    if(returning&&distance<.9){
      var delta=shift.home.yaw-pose.yaw;
      pose.yaw+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-ease(distance/.9));
    }
    return {pose:pose,speed:shift.speed,travel:returning?length-distance:distance};
  }
  function drawCovers(b,camera,counters,minutes){
    var visible=counters.filter(function(counter){return Math.hypot(counter.x-camera[0],counter.z-camera[2])<104;});
    if(!visible.length)return;
    b.site("oldtown-market-covers","南倉里 · 摊位盖布",0,0,"盖布沿实物案台展开，覆盖当天未收进后间的木盘。",function(){
      for(var counter of visible){
        var {open,close}=stallHours(counter.index);
        var amount=1-phase(minutes,open-14,open)+phase(minutes,close,close+16);
        if(amount<.015)continue;
        var z=counter.z+counter.side*(amount-1)*.45;
        var tint=counter.goods==="fish"?[.337,.396,.401]:counter.goods==="fruit"?[.408,.370,.300]:[.304,.364,.308];
        var front=z+counter.side*.423*amount;
        var id="cover-"+counter.index;
        b.part(id,counter.x,1.642,z,2.25,.029,.90*amount,tint,{...WOVEN,solid:false});
        for(var i of [-1,1]){
          b.part(id+"-side-"+i,counter.x+i*1.115,1.512,z,.021,.242,.852*amount,tint,{...WOVEN,solid:false});
        }
        b.part(id+"-hem",counter.x,1.53,front,2.25,.228,.021,tint,{...WOVEN,solid:false});
        b.part(id+"-stitch",counter.x,1.423,front,2.22,.022,.028,tint.map(function(c){return c*.81;}),TRIM);
      }
    });
  }

  function author(b){
    Gate.author(b,Alley.SIGNS.length-Gate.signs.length);
    b.site(ID,NAME,X,Z,"市場內的活動掛號牌、老卷簾、石案面與推車收納格",function(){
      b.part("rear-tiled-wall",0,1.53,1.98,3.83,2.30,.13,TILE,BRICK);
      b.part("west-return",-1.83,1.49,.15,.13,2.21,3.62,TILE,BRICK);
      b.part("east-service-screen",1.83,1.56,1.42,.13,2.35,1.18,STEEL,PANEL);
      for(var side of [-1,1]){
        b.part("door-pillar-"+side,side*1.73,1.68,-1.63,.11,2.60,.22,FRAME,METAL);
        b.part("track-"+side,side*1.674,1.63,-1.66,.041,2.49,.07,BRASS,TRIM);
        b.part("pillar-foot-"+side,side*1.73,.461,-1.63,.27,.158,.32,TILE,BRICK);
        b.beam("canopy-corner-"+side,[side*1.69,2.94,-1.20],[side*1.69,2.85,-1.99],.052,FRAME,METAL);
      }
      b.part("shutter-drum",0,2.925,-1.60,3.57,.268,.38,FRAME,PANEL);
      b.part("canopy",0,3.08,-1.09,3.86,.10,1.94,FRAME,PANEL);
      b.part("wood-sign",0,3.04,-2.04,2.32,.38,.085,WOOD,METAL);
      b.text("name","PRODUCE",0,3.05,-2.102,CERAMIC,.144,{yaw:Math.PI});
      b.part("hours-board",1.30,2.07,-1.79,.70,.38,.086,DARK,METAL);
      b.text("hours-open","06:45",1.30,2.145,-1.854,CERAMIC,.095,{yaw:Math.PI});
      b.text("hours-close","18:15",1.30,1.995,-1.854,CERAMIC,.095,{yaw:Math.PI});

      for(var side of [-1,1]){
        b.part("counter-shell-"+side,side*.775,.79,-.93,1.45,.81,.83,TILE,BRICK);
        b.part("counter-worktop-"+side,side*.775,1.244,-.93,1.54,.103,.94,CERAMIC,{material:24,wx:.72,wy:.44});
        b.part("counter-rim-"+side,side*.775,1.245,-1.416,1.54,.083,.043,FRAME,TRIM);
      }
      b.part("scale-plinth",1.15,1.325,-.88,.47,.09,.36,DARK,METAL);
      b.part("scale-dial",1.15,1.447,-1.04,.31,.165,.052,CERAMIC,METAL);
      b.part("scale-pan",1.15,1.410,-.849,.43,.038,.34,STEEL,METAL);
      b.part("rear-utility-bench",-.96,1.202,1.544,1.53,.092,.59,WOOD,METAL);
      for(var i=0;i<3;i++){
        b.part("bench-rack-"+i,-1.37+i*.42,.76,1.53,.35,.67,.48,STEEL,PANEL);
        b.part("rack-pull-"+i,-1.37+i*.42,.86,1.272,.11,.042,.047,FRAME,TRIM);
      }
      b.part("hook-board",-1.18,2.24,1.889,.83,.159,.072,WOOD,PANEL);
      for(var i=0;i<4;i++)b.beam("utensil-hook-"+i,[-1.48+i*.19,2.249,1.849],[-1.48+i*.19,2.178,1.778],.028,STEEL,TRIM);
      b.part("crank-socket",-1.63,1.31,-1.795,.206,.156,.081,FRAME,METAL);
      b.part("drain-cover",.28,.392,-1.97,1.88,.021,.11,STEEL,TRIM);
      for(var i=0;i<9;i++)b.part("drain-slot-"+i,-.47+i*.177,.405,-1.97,.106,.005,.018,DARK,TRIM);
    },{kind:"market-stall",district:"nancang"});
  }

  function shutter(b,opening){
    var height=2.438*(1-opening),top=2.826;
    if(height>.012){
      b.part("shutter-panel",0,top-height*.5,-1.68,3.32,height,.079,STEEL,PANEL);
      for(var y=top-.11,i=0;y>top-height+.027;y-=.118,i++){
        b.part("shutter-fold-"+i,0,y,-1.729,3.317,.021,.027,FRAME,{material:21,solid:false});
      }
      b.part("shutter-lock-bar",0,top-height+.014,-1.732,3.34,.069,.067,FRAME,TRIM);
      b.part("shutter-lock",.04,top-height+.061,-1.786,.099,.106,.057,BRASS,TRIM);
    }
    for(var side of [-1,1]){
      var pulled=side===-1?opening:1-opening;
      b.part("sash-cord-"+side,side*1.60,2.12-.21*pulled,-1.79,.017,1.37+.42*pulled,.021,DARK,TRIM);
      b.cylinder("sash-pull-"+side,side*1.60,1.37-.42*pulled,-1.79,.034,.17,.034,WOOD,TRIM);
    }
  }

  function crate(b,id,c,i){
    var [x,y,z]=c,wood=i===1?WOOD:[.38,.42,.32],dim=.48;
    b.part(id+"-base",x,y+.025,z,dim,.05,.337,wood,TRIM);
    for(var side of [-1,1]){
      b.part(id+"-brace-"+side,x+side*.224,y+.077,z,.029,.15,.336,wood,TRIM);
      b.part(id+"-lid-rail-"+side,x,y+.128,z+side*.161,dim,.047,.022,WOOD,TRIM);
      for(var j=0;j<3;j++)b.part(id+"-slat-"+side+"-"+j,x,y+.052+j*.031,z+side*.16,dim,.020,.027,WOOD,TRIM);
    }
    for(var j=0;j<7;j++){
      var u=(j%3-1)*.129,v=(Math.floor(j/3)-1)*.092,k=.061+(j%2)*.016;
      var color=PRODUCT[i][j%PRODUCT[i].length];
      b.ball(id+"-produce-"+j,x+u,y+.141+(j%2)*.015,z+v,k,k*.72,k*.924,color,{material:4,solid:false,phase:j*.41});
      b.ball(id+"-stem-"+j,x+u+.018,y+.179,z+v-.019,.015,.012,.022,DARK,{solid:false});
    }
  }

  function cart(b,cartZ){
    var x=1.23,z=cartZ;
    b.part("cart-platform",x,.59,z,.66,.09,.75,FRAME,PANEL);
    b.part("cart-underframe",x,.51,z,.58,.08,.66,STEEL,TRIM);
    for(var side of [-1,1]){
      for(var end of [-1,1]){
        b.part("wheel-"+side+"-"+end,x+side*.306,.483,z+end*.27,.065,.194,.194,DARK,{material:21,shape:2,pitch:Math.PI/2,yaw:Math.PI/2,solid:false});
      }
      b.beam("cart-handle-"+side,[x+side*.24,.636,z+.30],[x+side*.24,1.37,z+.431],.040,STEEL,TRIM);
    }
    b.beam("cart-handle-grip",[x-.28,1.37,z+.431],[x+.28,1.37,z+.431],.049,WOOD,TRIM);
  }

  function localActor(pose){
    return {...pose,x:pose.x+X,y:FLOOR,z:pose.z+Z};
  }
  function hands(pose,points){
    var c=Math.cos(pose.yaw),s=Math.sin(pose.yaw);
    return points.map(function(point){
      var dx=point[0]-pose.x,dz=point[2]-pose.z;
      return [dx*c-dz*s,point[1]-FLOOR,dx*s+dz*c];
    });
  }
  function carryPose(c){
    var [x,y,z]=c,actor={x:x,z:Math.min(1.55,z+.69),yaw:Math.PI,inspect:Math.max(0,1-(y-.62))*.33};
    actor.handTargets=hands(actor,[[x+.26,y+.101,z],[x-.26,y+.101,z]]);
    return actor;
  }
  function movingCrate(home,shelf,f){
    var carry=phase(f,.09,.92),lift=phase(f,0,.18)*(1-phase(f,.79,1));
    var c=lerp(home,shelf,carry);
    c[1]+=lift*.225;
    c[2]+=lift*.22;
    return c;
  }

  function move(points,t,a,b){
    var segments=[],total=0;
    for(var i=1;i<points.length;i++){
      var from=points[i-1],to=points[i],dx=to[0]-from[0],dz=to[1]-from[1],length=Math.hypot(dx,dz);
      if(length>.001){segments.push({from:from,to:to,length:length,start:total,yaw:Math.atan2(dx,dz)});total+=length;}
    }
    var progress=clamp((t-a)/(b-a)),distance=total*ease(progress),segment=segments.find(function(s){
      return distance<s.start+s.length;
    })||segments.at(-1);
    var at=lerp(segment.from,segment.to,clamp((distance-segment.start)/segment.length));
    return {pose:{x:at[0],z:at[1],yaw:segment.yaw},mode:"walk",speed:total*7.2*progress*(1-progress)/(b-a),travel:distance};
  }

  function work(state,time,cartZ){
    var t=state.minutes,cargo=[],job=null;
    var backPoint=[1.23,Math.min(1.55,cartZ+.69)],frontZ=-.234;
    function atShelf(i){return [-1.16+i*.69,frontZ];}
    for(var i=0;i<3;i++){
      var home=[1.23,.637+i*.218,cartZ],shelf=[-1.16+i*.69,1.300,-.924];
      var f=state.phase==="open"?1:state.phase==="prep"?phase(t,...LOAD[i]):
        state.phase==="close"?1-phase(t,...PACK[i]):0;
      var c=movingCrate(home,shelf,f);
      cargo.push(c);
      if(state.phase==="prep"&&t>=LOAD[i][0]&&t<LOAD[i][1] ||
          state.phase==="close"&&t>=PACK[i][0]&&t<PACK[i][1])job=carryPose(c);
    }
    if(!job){
      if(t>=PREP&&t<351)job=move([[-2.66,-3.75],CRANK_POINT],t,PREP,351);
      else if(t>=351&&t<368||t>=1127&&t<1142){
        var pull={x:CRANK_POINT[0],z:CRANK_POINT[1],yaw:-1.03,inspect:.08};
        var target=[-1.609,1.44-.32*state.opening,-1.811];
        pull.handTargets=hands(pull,[target,[target[0]+.10,target[1]-.11,target[2]-.01]]);
        job={pose:pull,mode:"wait",speed:0};
      }else if(t>=368&&t<377)job=move(TURN_SERVICE.concat([backPoint]),t,368,377);
      else if(t>=384&&t<387)job=move([atShelf(0),backPoint],t,384,387);
      else if(t>=394&&t<397)job=move([atShelf(1),backPoint],t,394,397);
      else if(t>=404&&t<407)job=move([atShelf(2),COUNTER_POINT],t,404,407);
      else if(t>=1095&&t<1098)job=move([COUNTER_POINT,atShelf(2)],t,1095,1098);
      else if(t>=1104&&t<1106)job=move([backPoint,atShelf(1)],t,1104,1106);
      else if(t>=1112&&t<1114)job=move([backPoint,atShelf(0)],t,1112,1114);
      else if(t>=1121&&t<1127)job=move([backPoint].concat(TURN_SERVICE.slice().reverse()),t,1121,1127);
      else if(t>=1142&&t<1151)job=move(TURN_SERVICE.concat([backPoint]),t,1142,1151);
      else {
        var sale=state.phase==="open",scaleMotion=sale?Math.sin(time*2)*.11:0;
        var seller={x:COUNTER_POINT[0],z:COUNTER_POINT[1],yaw:Math.PI,inspect:sale?.17:.08};
        seller.handTargets=sale?hands(seller,[[1.18,1.505+scaleMotion,-.52],[.61,1.446,-.48]]):null;
        job={pose:seller,mode:sale?"vendor":"wait",speed:0};
      }
    }else {
      job={pose:job,mode:"walk",speed:.34};
    }
    return {...job,cargo:cargo};
  }

  function shopper(minute){
    var t=((minute-OPEN)%62+62)%62;
    if(t>25)return null;
    var entry=t<7,leave=t>17,travel=entry?phase(t,0,7):leave?1-phase(t,17,25):1;
    var x=mix(.62,.57,travel),z=mix(-5.48,-2.43,travel);
    return {pose:{x:x,z:z,yaw:leave?Math.PI:0,inspect:entry||leave?0:.21},
      mode:entry||leave?"walk":"buy",speed:entry||leave?.73:0,travel:travel*3.05};
  }
  function guard(minute,time){
    var theta=((minute+1440-NIGHT)%1440)*Math.PI*2/42;
    var pose={x:2.76*Math.cos(theta),z:-3.86+.528*Math.sin(theta),
      yaw:Math.atan2(-2.76*Math.sin(theta),.528*Math.cos(theta))};
    var lamp=[.243,.779+Math.sin(time*4.4)*.026,.255];
    pose.handTargets=[null,[lamp[0],lamp[1]+.242,lamp[2]]];
    return {pose:pose,lamp:lamp,travel:theta*1.82};
  }

  function light(b,id,x,y,z,gain,range){
    b.part(id+"-body",x,y+.055,z,.19,.095,.26,DARK,TRIM);
    b.part(id+"-tube",x,y,z,.155,.056,.21,LAMP,{...LIGHT,emission:.26+gain*.9});
    if(gain>.01)b.light(id+"-cast",x,y-.08,z,LAMP,range,{emission:gain*1.73});
  }

  function draw(b,context){
    var c=context?.camera,state=sample(context?.minutes),inView=context?.inView,time=context?.time||0;
    var events=[],audio=[],visiblePeople=Gate.animate(b,context,Actors);
    var site={x:X,y:FLOOR+1.52,z:Z};
    if(!inView?.(site,5,175))return {events:events,audio:audio,visiblePeople:visiblePeople};
    var current=state.minutes;
    var cartZ=1.28-.49*phase(current,367,374)+.49*phase(current,1126,1145);
    var order=work(state,time,cartZ);
    var watch=state.phase==="watch"?guard(current,time):null;
    b.site(ID+"-activity",NAME,X,Z,"實際隨市集作息改變的庫存、卷簾和班表燈",function(){
      shutter(b,state.opening);
      if(state.phase!=="watch"&&current<1151){
        cart(b,cartZ);
        for(var i=0;i<order.cargo.length;i++)crate(b,"basket-"+i,order.cargo[i],i);
      }
      light(b,"work-bench-light",-.74,2.747,-.10,state.workLight,4.9);
      if(state.phase==="open"){
        b.part("scale-window",1.15,1.471,-1.072,.186,.058,.009,[.45,.63,.41],{...LIGHT,emission:.51});
        b.part("open-lamp",1.60,2.30,-1.73,.163,.085,.05,[.53,.72,.42],{...LIGHT,emission:.72});
      }
      if(watch){
        var e=new Actors.Emitter(b,{...watch.pose,y:FLOOR},"patrol-");
        var [x,y,z]=watch.lamp;
        e.beam("lantern-handle",[x-.069,y+.23,z],[x+.078,y+.234,z],.024,BRASS,TRIM);
        e.part("lantern-cage",[x,y+.087,z],[.153,.191,.132],DARK);
        e.part("lantern-glass",[x,y+.106,z+.069],[.112,.134,.011],LAMP,{...LIGHT,emission:1.24});
        e.part("lantern-light",[x,y+.072,z+.12],[.063,.06,.063],LAMP,{...LIGHT,emission:1.94,parameter:5.2});
      }
    });

    function emit(id,spec,profile,speed,travel){
      var pose=localActor(spec.pose);
      if(!inView(pose,1,69))return;
      var range=Math.hypot(c[0]-pose.x,c[1]-pose.y,c[2]-pose.z);
      Actors.drawPerson(b,ID+"-"+id,pose,profile,spec.mode||"walk",time,speed,range,travel);
      visiblePeople++;
    }
    if(state.phase!=="watch"&&current<1151){
      emit("seller",order,SELLER,order.speed,order.travel??time*order.speed);
      var delivery=current>=367&&current<374;
      if(delivery||current>=1118&&current<1127){
        var helper={x:.52,z:cartZ+.08,yaw:1.07};
        helper.handTargets=hands(helper,[[1.10,1.36,cartZ+.415],[.99,1.34,cartZ+.409]]);
        emit("helper",{pose:helper,mode:delivery?"walk":"wait"},HELPER,delivery?.28:0,time*.28);
      }
      var client=state.phase==="open"?shopper(current):null;
      if(client)emit("customer",client,BUYER,client.speed,client.travel);
    }
    if(watch)emit("guard",watch,WATCH,.30,watch.travel);
    if(Math.hypot(c[0]-X,c[2]-Z)<19){
      var labels={prep:"早秤檔 · 推車備貨",open:"早秤檔 · 當班稱重",
        close:current<1127?"早秤檔 · 裝箱收檔":"早秤檔 · 放下卷簾",watch:"早秤檔 · 市場夜巡"};
      events.push({id:ID,kind:"street-life",x:X,z:Z-1.83,range:12,phase:state.phase,label:labels[state.phase]});
      if(current>351&&current<368||current>1127&&current<1142){
        audio.push({id:ID+"-shutter",kind:"machinery",x:X,y:2.5,z:Z-1.68,gain:.17,pitch:1.21,radius:13});
      }
    }
    return {events:events,audio:audio,visiblePeople:visiblePeople};
  }

  return Object.freeze({SPAWN:SPAWN,STORE:Gate.site,PEOPLE_COUNT:6,author:author,draw:draw,sample:sample,
    hallLights:hallLights,vendorRoute:vendorRoute,vendorAt:vendorAt,drawCovers:drawCovers});
});
