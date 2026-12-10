/* Civil-time dispatch, ordinary bus occupancy, and the sorting yard's night shift. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleTrafficRoutine=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";

  var DAY=1440, NIGHT_START=1200, NIGHT_END=300, LIFT_CYCLE=18;
  var COMMUTER=["financial","science","science-local","civic","city-link"];
  var FREIGHT=["port","port-shift"];
  var ROSTER=[3,4,8,10,16,18,0,7];
  var X=2040.5,Z=-1774,DOCK=2.45;
  var SPAWN=Object.freeze({id:"east-port-night-sorting",name:"东港 · 二号装卸口",
    x:X+8.55,y:.36,z:Z+4.05,yaw:-1.05,pitch:-.045});
  var AMBER=[.73,.44,.14], STEEL=[.26,.32,.33], LATE=[.13,.17,.18], WHITE=[.79,.84,.81];
  var BOX=[.59,.45,.29], BOARD=[.47,.34,.19];
  var PROP={material:21,solid:false}, WOOD={material:26,solid:false}, MARK={material:24,solid:false};
  var WATCH=Object.freeze({...Actors.PROFILES[15],top:[.17,.26,.32],bottom:[.16,.2,.23],sleeves:true,bag:false});
  var LOADER=Object.freeze({...Actors.PROFILES[6],top:[.64,.35,.12],bottom:[.22,.27,.29],sleeves:true,
    hat:[.66,.54,.17],bag:false});

  function smooth(from,to,value){
    var t=Math.max(0,Math.min(1,(value-from)/(to-from)));
    return t*t*(3-2*t);
  }
  function mix(a,b,t){return a+(b-a)*t;}
  function interval(minute,start,end,fade){
    return smooth(start-fade,start,minute)*(1-smooth(end,end+fade,minute));
  }
  function schedule(minutes){
    if(!Number.isFinite(minutes))return null;
    var minute=(minutes%DAY+DAY)%DAY;
    var commute=Math.max(interval(minute,420,535,40),interval(minute,1015,1130,40));
    var local=interval(minute,685,820,45);
    var day=interval(minute,390,1305,55);
    var dispatch=Math.max(1-smooth(NIGHT_END,NIGHT_END+28,minute),smooth(NIGHT_START-28,NIGHT_START,minute));
    var dockMinutes=(minute-NIGHT_START+DAY)%DAY;
    return {minute:minute,commute:commute,local:local,day:day,dispatch:dispatch,
      loading:dockMinutes<DAY-NIGHT_START+NIGHT_END,dockMinutes:dockMinutes};
  }
  function belongs(route,ids){
    var key=route?.id;
    return !!key&&ids.some(function(id){return key===id||key===id+"-1"||key===id+"--1";});
  }
  function automatic(vehicle){
    return !vehicle.manual&&!vehicle.shift&&!vehicle.spec?.boardable&&!vehicle.spec?.emergency&&!vehicle.spec?.taxi;
  }
  function pace(vehicle,target,shift){
    if(!shift||!automatic(vehicle)||!Number.isFinite(vehicle.maxSpeed))return target;
    var kind=vehicle.spec?.type,cap=1;
    if(kind==="truck"&&belongs(vehicle.route,FREIGHT)){
      // Loaded trailers use the same circuit after dark, with less conflict at the worker entrances.
      cap=mix(.72-.07*shift.commute,1,shift.dispatch);
    }else if(belongs(vehicle.route,COMMUTER)){
      cap=1-shift.commute*(kind==="bus"?.10:.15);
    }else if(belongs(vehicle.route,["oldtown","waterfront","rain-avenue"])){
      cap=1-.10*shift.local-.05*(1-shift.day);
    }
    return Math.min(target,vehicle.maxSpeed*cap);
  }
  function stop(vehicle,shift){
    if(!shift||vehicle.spec?.type!=="bus"||!automatic(vehicle))return {seconds:8};
    var demand=Math.max(shift.commute,.60*shift.local,.53*shift.day);
    var flow=Math.round(2+6*demand),first=(vehicle.id.length+Math.round(shift.minute/80))%ROSTER.length;
    var passengers=Array.from({length:flow},function(_,i){return ROSTER[(i+first)%ROSTER.length];});
    return {seconds:mix(4.4,12.6,demand),passengers:passengers};
  }
  function range(p,camera){return Math.hypot(p.x-camera[0],p.y-camera[1],p.z-camera[2]);}

  function moveCargo(progress){
    var transfer=smooth(.060,.215,progress)-smooth(.800,.970,progress);
    var lower=smooth(.255,.475,progress)-smooth(.550,.755,progress);
    return {x:mix(-1.52,1.38,transfer),y:mix(DOCK,.64,lower),transfer:transfer,lower:lower};
  }
  function pallet(b,x,y){
    for(var i=0;i<5;i++){
      var z=(i-2)*.176;
      b.part("pallet-slat-"+i,x,y+.075,z,1.12,.055,.135,BOARD,WOOD);
    }
    for(var i of [-1,0,1])b.part("pallet-runner-"+i,x+i*.405,y+.029,0,.099,.054,.90,BOARD,WOOD);
    var cartons=[[-.23,.338,-.20,.48,.47,.46],[.275,.31,-.19,.46,.415,.44],[.027,.315,.253,.98,.381,.365],[-.13,.728,-.142,.62,.311,.33]];
    cartons.forEach(function(c,i){
      var [dx,dy,z,w,h,d]=c;
      b.part("parcel-"+i,x+dx,y+dy,z,w,h,d,i===1?[.50,.36,.23]:BOX,WOOD);
      b.part("parcel-tape-"+i,x+dx,y+dy+h*.50+.004,z,.051,.009,d+.006,[.78,.64,.42],MARK);
      b.part("parcel-mark-"+i,x+dx+w*.50+.005,y+dy+.03,z-.012,.010,.087,d*.60,WHITE,MARK);
      b.part("parcel-barcode-"+i,x+dx+w*.50+.011,y+dy+.037,z,.006,.044,d*.32,LATE,MARK);
    });
    for(var z of [-.32,.33]){
      b.part("strap-across-"+z,x,y+.905,z,1.02,.017,.044,LATE,PROP);
      for(var side of [-1,1])b.part("strap-down-"+side+"-"+z,x+side*.514,y+.511,z,.018,.785,.042,LATE,PROP);
    }
  }
  function lift(b,deck,floor,shift,time){
    var centre=1.38,foot=floor+.08;
    b.part("lift-base",centre,foot,0,2.71,.16,2.24,LATE,PROP);
    b.part("lift-deck",centre,deck-.065,0,2.71,.13,2.17,STEEL,PROP);
    b.part("platform-flush-apron",.055,deck-.036,0,.34,.072,1.66,STEEL,PROP);
    for(var i=0;i<16;i++){
      var x=-2.17+i*.31,onLift=x>=0;
      b.cylinder("transfer-roller-"+i,x,(onLift?deck:DOCK)+.001,0,.032,1.13,.032,
        i%3===0?LATE:STEEL,{...PROP,pitch:Math.PI*.5});
    }
    for(var side of [-1,1]){
      var z=side*.83,hinge=[centre,(floor+deck)*.5,z];
      b.beam("lower-scissor-"+side,[centre-1.12,foot+.09,z],[centre+1.11,deck-.143,z],.114,AMBER,PROP);
      b.beam("upper-scissor-"+side,[centre+1.12,foot+.09,z],[centre-1.11,deck-.143,z],.114,AMBER,PROP);
      b.cylinder("pivot-"+side,...hinge,.085,.077,.085,STEEL,{...PROP,roll:Math.PI*.5});
      for(var i=0;i<4;i++){
        b.part("checker-"+side+"-"+i,centre-.92+i*.61,deck+.006,z,.281,.012,.11,AMBER,MARK);
      }
    }
    b.beam("hydraulic-cylinder",[2.07,foot+.04,0],[1.72,mix(foot,deck,.58),0],.21,STEEL,PROP);
    b.beam("hydraulic-rod",[1.72,mix(foot,deck,.58),0],[1.06,deck-.19,0],.091,WHITE,PROP);
    b.part("control-column",3.16,floor+.63,1.19,.131,1.26,.131,LATE,PROP);
    b.part("control-box",3.16,floor+1.29,1.19,.278,.28,.20,STEEL,PROP);
    b.ball("control-indicator",3.17,floor+1.34,1.299,.038,.037,.024,shift.loading?[.51,.84,.48]:AMBER,
      {material:6,emission:shift.loading?.65+.16*Math.sin(time*2.4):.17,solid:false});
  }
  function drawDock(b,camera,ground,shift,time){
    var cameraDistance=range({x:X,y:DOCK,z:Z},camera);
    if(!shift||cameraDistance>110)return {visiblePeople:0,event:null,audio:[]};
    var floor=ground?.(X+1.38,Z,1.4);
    if(!Number.isFinite(floor))floor=.36;
    var progress=shift.loading?(shift.dockMinutes%LIFT_CYCLE)/LIFT_CYCLE:0;
    var cargo=moveCargo(progress),deck=mix(DOCK,.64,cargo.lower);
    b.site("east-port-sorting-shift","东港二号装卸口",X,Z,"仓台交货，剪叉升降台将同一板货物送到地面的转运区",function(){
      lift(b,deck,floor,shift,time);
      pallet(b,cargo.x,cargo.y+.02);
      b.part("signboard",-.18,4.68,-1.90,.098,.50,2.19,LATE,PROP);
      b.text("shift-sign",shift.loading?"NIGHT LOAD":"BAY 02",-.116,4.70,-1.90,WHITE,.193,{yaw:Math.PI*.5});
      b.part("dispatch-lamp-cover",-.13,5.4,0,.36,.16,.64,STEEL,PROP);
      b.light("dispatch-lamp",.09,5.31,0,[.95,.78,.51],20,{emission:.22+shift.dispatch*2.3});
      b.beam("task-light-bracket",[.16,4.15,-1.44],[.98,4.15,-1.44],.087,STEEL,PROP);
      b.part("task-light-housing",1.03,4.13,-1.44,.29,.14,.48,STEEL,PROP);
      b.light("task-light",1.03,4.046,-1.44,[.84,.91,.97],13,{emission:.14+shift.dispatch*3.5});
    });
    var pose=shift.loading?
      {x:X-2.06+cargo.transfer*.89,y:DOCK,z:Z+.04,yaw:Math.PI*.5,
        handTargets:[[-.21,1.12,.34],[.21,1.105,.32]]}:
      {x:X-2.91,y:DOCK,z:Z+.9,yaw:1.13,handTargets:[[-.137,1.10,.40],[.111,1.20,.35]],lookYaw:.07};
    if(!shift.loading)b.site("east-port-sorting-clipboard","装卸清单",pose.x,pose.z,"白班核对出入库编号",function(){
      var e=new Actors.Emitter(b,{...pose,x:0,z:0},"");
      e.part("board",[-.015,1.12,.41],[.24,.020,.31],BOARD,{...WOOD,pitch:.32});
      e.part("manifest",[-.016,1.135,.41],[.21,.006,.266],WHITE,{...MARK,pitch:.32});
      for(var row=0;row<5;row++)e.part("manifest-line-"+row,[-.01,1.129+row*.012,.45-row*.033],
        [.17,.004,.008],LATE,MARK);
    });
    Actors.drawPerson(b,"east-port-sorting-clerk",pose,shift.loading?LOADER:WATCH,
      shift.loading&&((progress>.062&&progress<.215)||(progress>.8&&progress<.97))?"walk":"wait",
      time,shift.loading?.49:0,range(pose,camera),time*.48);
    var audio=[];
    if(shift.loading&&cargo.lower>0&&cargo.lower<1)audio.push({
      id:"east-port-lift",kind:"machinery",x:X+1.38,y:deck,z:Z,gain:.37,radius:22,pitch:.74
    });
    return {visiblePeople:1,audio:audio,event:{id:SPAWN.id,kind:"street-life",x:X,y:DOCK,z:Z,range:28,
      phase:shift.loading?"loading":"day-watch",label:shift.loading?"东港二号装卸口 · 夜班分拣":"东港二号装卸口 · 白班核单"}};
  }
  return Object.freeze({schedule:schedule,pace:pace,stop:stop,drawDock:drawDock,SPAWN:SPAWN});
});
