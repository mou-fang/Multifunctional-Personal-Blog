/* The invitation, the accidental vote, and the same agenda sheet use one local clock. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-streets.js"):root.CityShuttleStreets,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-boardroom-sites.js"):root.CityShuttleBoardroomSites,
    node?require("./city-shuttle-pigeon.js"):root.CityShuttlePigeon);
  if(node)module.exports=api;
  if(root)root.CityShuttleBoardroom=api;
})(typeof window!=="undefined"?window:globalThis,function(Streets,Actors,Sites,Pigeon){
  "use strict";
  var FLOOR=Sites.FLOOR,TABLE=Sites.TABLE,CHAIRS=Sites.CHAIRS,BUTTON=Sites.BUTTON,PERCH=Sites.PERCH;
  var ARM=4.5,ENTER=6.72,HOP=22.15,SEATED=23.35,TABLE_HOP=29.68,TABLE_WALK=30.57,
    PRESS=32.64,VOTE=33.28,RELEASE=34.68,DEPART=35.62,REST=39.68,
    FALL=35.93,LANDED=37.18,CLEAN=37.75,REACH=43.89,PICKUP=45.04,
    CARRY=46.47,RETURN=53.05,FILED=54.78;
  var LABELS=Object.freeze({
    waiting:"铜廊会客厅 · 预留一张空椅",arrival:"城鸽从露台进来了",
    seated:"会议进行中 · 给坐在空椅上的鸽子递议程",
    inspecting:"它对桌上的表决按钮感兴趣",voted:"表决通过 1 票 · 鸽子弃会",
    recovery:"保洁正在回收掉落的议程",complete:"议程已归档 · 表决仍为 1 票"
  });
  var CHAIR_MARK=[CHAIRS.vacant.x,Sites.SEAT,.536],GROUND_MARK=[10.12,FLOOR,1.54],
    TABLE_MARK=[9.481,TABLE,.55],SWITCH_MARK=[BUTTON.x+.083,TABLE+.007,BUTTON.z+.046];
  var PAPER_START=[8.20,TABLE+.013,1.432],PAPER_ON_TABLE=[8.56,TABLE+.013,1.334],
    PAPER_ON_FLOOR=[8.66,FLOOR+.008,3.612],CARRY_LOCAL=[.128,.912,.312],
    CLEAN_START=[2.80,FLOOR,4.60],CLEAN_END=[8.68,FLOOR,4.252];
  var CREAM=[.84,.786,.646],DARK=[.186,.235,.224],BRASS=[.655,.486,.253];
  var CONSOLE=[Sites.SEAT_CONSOLE.x,TABLE,Sites.SEAT_CONSOLE.z],GATE=[4.38,2.38,6.43];
  var DIRECTOR={label:"DIR  01",ink:[.96,.73,.31],side:-1};
  var OBSERVER={label:"OBS  00",ink:[.54,.76,.88],side:1};
  var SLIP_START=[9.22,TABLE+.026,1.008],SLIP_END=[Sites.TRAY[0]+.032,Sites.TRAY[1]+.024,Sites.TRAY[2]-.026];
  var SLIP_PICKUP=[9.29,TABLE+.010,.932],SLIP_ROOST=[Sites.TRAY[0]-.133,Sites.TRAY[1]+.008,Sites.TRAY[2]+.026];
  var ROLE_VOTE=7.56,ROLE_CARRY=9.84,ROLE_DROP=12.08,ROLE_RETURN=12.64,ROLE_END=Sites.SEAT_RUN_SECONDS;
  function attire(index,options){return Object.assign({},Actors.PROFILES[index],options);}
  var PEOPLE={
    chair:attire(13,{tailored:true,watch:true,top:[.272,.332,.401],bottom:[.18,.218,.258]}),
    partner:attire(23,{tailored:true,jewelry:3,watch:true,top:[.475,.371,.300],bottom:[.286,.239,.213],height:1.71}),
    secretary:attire(16,{bag:false,tailored:true,top:[.390,.248,.282],bottom:[.265,.218,.238],height:1.70}),
    analyst:attire(4,{tailored:true,watch:true,top:[.597,.638,.626]}),
    serve:attire(11,{top:[.480,.582,.480],bottom:[.278,.32,.287]}),
    cleaner:attire(21,{apron:true,top:[.326,.450,.409],bottom:[.235,.302,.279],height:1.68})
  };
  function clamp(v,a,c){return Math.max(a,Math.min(c,v));}
  function fraction(t,a,c){return clamp((t-a)/(c-a),0,1);}
  function smooth(t){return t*t*(3-2*t);}
  function ease(t,a,c){return smooth(fraction(t,a,c));}
  function pulse(t,a,c,edge){return ease(t,a,a+edge)*(1-ease(t,c-edge,c));}
  function mix(a,c,t){return a+(c-a)*t;}
  function blend(a,c,t){return a.map(function(v,i){return mix(v,c[i],t);});}
  function yaw(a,c){return Math.atan2(c[0]-a[0],c[2]-a[2]);}
  function turn(a,c,t){var diff=Math.atan2(Math.sin(c-a),Math.cos(c-a));return a+diff*t;}
  function route(points){
    var track={points:points};track._path=Streets.segments(track);return track;
  }
  // Paths are in site metres (Y is the height of the support surface).
  var ENTRY=route([[4.45,FLOOR,7.99],[4.45,FLOOR,5.84],[5.28,FLOOR,4.70],
    [7.84,FLOOR,4.40],[9.58,FLOOR,3.40],[10.12,FLOOR,2.96],GROUND_MARK]);
  var APPROACH=route([TABLE_MARK,[9.35,TABLE+.007,.61],SWITCH_MARK]);
  var SECRETARY=route([[.38,FLOOR,-3.431],[2.31,FLOOR,-3.431],[2.32,FLOOR,3.78],
    [7.37,FLOOR,3.78],[7.37,FLOOR,CHAIRS.secretary.z]]);
  var OUT=route([CLEAN_START,[3.95,FLOOR,4.62],[6.62,FLOOR,4.50],CLEAN_END]);
  var BACK=route(OUT.points.slice().reverse());
  function posePoint(p){return [p.x,p.y,p.z];}
  function endOf(track){return track.points.at(-1);}
  function pathPose(track,d){
    var cap=track._path.length;
    function sample(at){
      if(at>=cap)return endOf(track);
      return posePoint(Streets.sample(track,Math.max(0,at)));
    }
    var p=sample(d),a=sample(d-.32),c=sample(d+.32);
    return {p:p,yaw:yaw(a,c)};
  }
  function walk(track,t,start,end){
    var u=fraction(t,start,end),length=track._path.length;
    // Keep a near-constant pace with short ramps at both ends.
    var eased=u<.10?u*u/0.18:u>.90?1-(1-u)**2/.18:(u-.05)/.90;
    var d=length*eased,frame=pathPose(track,d);
    frame.distance=d;
    frame.speed=length/(end-start)*Math.min(u*10,1,(1-u)*10)/.90;
    return frame;
  }
  function hop(a,c,t,height){
    var p=blend(a,c,smooth(t));p[1]+=height*Math.sin(Math.PI*t);
    return p;
  }
  function pedal(t){
    return {stroke:BUTTON.stroke*pulse(t,VOTE-.21,RELEASE,.21),
      reach:pulse(t,PRESS,RELEASE+.42,.34),
      lift:.047*(pulse(t,PRESS,VOTE-.12,.20)+pulse(t,RELEASE-.05,RELEASE+.42,.14))};
  }
  function cubic(a,b,c,d,t){
    var u=1-t;
    return a.map(function(v,i){return u*u*u*v+3*u*u*t*b[i]+3*u*t*t*c[i]+t*t*t*d[i];});
  }
  var TURN=[4.44,2.69,5.53];
  function flyAt(t){
    if(t<=.57){
      var u=t/.57;
      return cubic(SWITCH_MARK,[8.09,2.86,1.85],[4.69,2.71,3.85],TURN,u);
    }
    var u=(t-.57)/.43;
    return cubic(TURN,[4.25,2.68,6.80],[5.35,1.54,8.37],PERCH,u);
  }
  function bird(t){
    var p=PERCH,direction=-2.67,travel=0,walking=0,spread=0,flap=0,press=null,dip=0;
    if(t<5.11){
      direction=-2.67+Math.sin((t+1)*1.8)*.15;
    }else if(t<ENTER){
      var u=fraction(t,5.11,ENTER);
      p=hop(PERCH,ENTRY.points[0],u,.26);
      direction=yaw(PERCH,ENTRY.points[0]);spread=Math.sin(Math.PI*u)*.87;
      flap=Math.sin(u*12*Math.PI)*.71;
    }else if(t<HOP){
      var walkIn=walk(ENTRY,t,ENTER,HOP);
      p=walkIn.p;direction=walkIn.yaw;travel=walkIn.distance;walking=clamp(walkIn.speed/.31,0,1);
    }else if(t<SEATED){
      var u=fraction(t,HOP,SEATED);
      p=hop(GROUND_MARK,CHAIR_MARK,u,.26);spread=Math.sin(Math.PI*u)*.67;flap=Math.sin(u*8*Math.PI)*.58;
      direction=turn(Math.PI,-Math.PI/2,smooth(u));
    }else if(t<TABLE_HOP){
      p=CHAIR_MARK;direction=-Math.PI/2+.24*Math.sin((t-SEATED)*1.9);
      dip=.24+.20*Math.sin((t-SEATED)*1.8);
    }else if(t<TABLE_WALK){
      var u=fraction(t,TABLE_HOP,TABLE_WALK);
      p=hop(CHAIR_MARK,TABLE_MARK,u,.184);direction=yaw(CHAIR_MARK,TABLE_MARK);
      spread=Math.sin(Math.PI*u)*.41;flap=Math.sin(u*8*Math.PI)*.46;
    }else if(t<PRESS){
      var across=walk(APPROACH,t,TABLE_WALK,PRESS);
      p=across.p;direction=across.yaw;travel=across.distance;walking=clamp(across.speed/.24,0,1);
      direction=turn(direction,-Math.PI/2,ease(t,PRESS-.46,PRESS));
    }else if(t<DEPART){
      p=SWITCH_MARK;direction=-Math.PI/2;
      var switchPose=pedal(t);
      press={center:[BUTTON.z-p[2],BUTTON.top-switchPose.stroke+.005-p[1],p[0]-BUTTON.x],
        reach:switchPose.reach,lift:switchPose.lift};
      dip=.92*pulse(t,PRESS+.10,DEPART-.20,.47);
    }else if(t<REST){
      var u=fraction(t,DEPART,REST);
      p=flyAt(u);
      direction=yaw(flyAt(Math.max(0,u-.01)),flyAt(Math.min(1,u+.01)));
      direction=turn(-Math.PI/2,direction,smooth(Math.min(1,u/.10)));
      spread=pulse(u,0,1,.12);
      flap=Math.sin((t-DEPART)*Math.PI*12.4)*.93;
    }else{
      direction=turn(yaw(flyAt(.98),PERCH),-2.30,ease(t,REST,REST+.88));
    }
    var [x,y,z]=Sites.world(...p);
    return {x:x,y:y,z:z,yaw:direction,walk:walking,travel:travel,spread:spread,flap:flap,press:press,dip:dip,
      look:.2*Math.sin(t*1.36)};
  }
  function missionView(control){
    if(!control)return null;
    var phase=control.phase,program=control.program,finished=phase==="file"||phase==="done";
    var t=finished?ROLE_END:clamp(control.elapsed||0,0,ROLE_END);
    var role=program==="director"?DIRECTOR:program==="observer"?OBSERVER:null;
    return {phase:phase,program:program,run:control.run,elapsed:t,role:role,
      active:phase==="present"&&Boolean(role),show:!!role&&["present","file","done"].includes(phase),
      votes:Number(role===DIRECTOR&&t>=ROLE_VOTE)};
  }
  function missionLabel(mission){
    if(mission?.phase==="file")return "铜廊会议 · 回单已送达";
    if(!mission?.active)return null;
    if(mission.elapsed>=ROLE_DROP+.44)return "铜廊会议 · 回单已送达";
    if(mission.elapsed>=ROLE_CARRY)return "铜廊会议 · 鸽子送回单";
    if(mission.votes)return "铜廊会议 · 董事表决 1 票";
    if(mission.role===OBSERVER&&mission.elapsed>=3.25)return "铜廊会议 · 观察席已签到";
    return "铜廊会议 · 确认席牌";
  }
  function meetingFlight(from,to,u){
    var leaving=(from[2]<GATE[2])!==(to[2]<GATE[2]);
    var a=leaving&&u>=.5?GATE:from,c=leaving&&u<.5?GATE:to;
    var t=leaving?(u<.5?u*2:(u-.5)*2):u;
    return {p:hop(a,c,t,.49),yaw:yaw(a,c),spread:.91*pulse(u,0,1,.16),flap:.83*Math.sin(u*Math.PI*23)};
  }
  function errandBird(base,mission){
    var t=mission.elapsed,source=[base.x-Sites.X,base.y,base.z-Sites.Z];
    var frame={p:CHAIR_MARK,yaw:-Math.PI/2},press=null,dip=.10,walking=0,travel=0;
    if(t<.54)return base;
    if(t<3.25){
      var u=fraction(t,.54,3.25);
      frame=meetingFlight(source,CHAIR_MARK,u);
      frame.yaw=turn(base.yaw,frame.yaw,ease(u,0,.15));
      frame.yaw=turn(frame.yaw,-Math.PI/2,ease(u,.84,1));
    }else if(t<4.57||mission.role===OBSERVER&&t<8.59){
      frame.yaw=-1.9+.36*Math.sin(t*2.1);
      dip=.20+.71*(pulse(t,4.1,4.79,.24)+pulse(t,6.25,7.2,.36));
    }else if(mission.role===DIRECTOR&&t<8.98){
      if(t<5.62){
        var u=fraction(t,4.57,5.62);
        frame={p:hop(CHAIR_MARK,TABLE_MARK,u,.23),yaw:yaw(CHAIR_MARK,TABLE_MARK),spread:.58*Math.sin(u*Math.PI)};
      }else if(t<6.90){
        frame=walk(APPROACH,t,5.62,6.90);walking=clamp(frame.speed/.26,0,1);travel=frame.distance;
        frame.yaw=turn(frame.yaw,-Math.PI/2,ease(t,6.52,6.90));
      }else{
        frame={p:SWITCH_MARK,yaw:-Math.PI/2};
        var movement=pedal(VOTE+t-ROLE_VOTE);
        press={center:[BUTTON.z-frame.p[2],BUTTON.top-movement.stroke+.005-frame.p[1],frame.p[0]-BUTTON.x],
          reach:movement.reach,lift:movement.lift};
        dip=.96*pulse(t,6.93,8.92,.38);
      }
    }else if(t<ROLE_CARRY){
      var last=mission.role===DIRECTOR?SWITCH_MARK:CHAIR_MARK;
      var u=fraction(t,mission.role===DIRECTOR?8.98:8.59,ROLE_CARRY-.20);
      frame={p:hop(last,SLIP_PICKUP,u,.12),yaw:turn(yaw(last,SLIP_PICKUP),-.76,ease(u,.66,1))};
      dip=ease(t,ROLE_CARRY-.30,ROLE_CARRY);
    }else if(t<ROLE_DROP){
      frame=meetingFlight(SLIP_PICKUP,SLIP_ROOST,fraction(t,ROLE_CARRY,ROLE_DROP));
    }else if(t<ROLE_RETURN){
      frame={p:SLIP_ROOST,yaw:turn(yaw(SLIP_PICKUP,SLIP_ROOST),yaw(SLIP_ROOST,SLIP_END),ease(t,ROLE_DROP,ROLE_DROP+.26))};
      dip=.88*ease(t,ROLE_DROP+.10,ROLE_DROP+.37);
    }else{
      var u=fraction(t,ROLE_RETURN,ROLE_END);
      frame=meetingFlight(SLIP_ROOST,source,u);
      frame.yaw=turn(frame.yaw,base.yaw,ease(u,.77,1));
    }
    var [x,y,z]=Sites.world(...frame.p);
    var restored=ease(t,ROLE_END-.26,ROLE_END);
    return {x:x,y:y,z:z,yaw:frame.yaw,spread:mix(frame.spread||0,base.spread||0,restored),
      flap:mix(frame.flap||0,base.flap||0,restored),dip:mix(dip,base.dip||0,restored),
      press:press,look:.17*Math.sin(t*2.1),walk:walking,travel:travel};
  }
  function seat(id){
    return {p:[CHAIRS[id].x,FLOOR,CHAIRS[id].z],yaw:CHAIRS[id].yaw,mode:"sit",speed:0,distance:0};
  }
  function aims(a,w){
    var dx=w[0]-a.p[0],dz=w[2]-a.p[2],s=Math.sin(a.yaw),c=Math.cos(a.yaw);
    return [dx*c-dz*s,w[1]-a.p[1],dx*s+dz*c];
  }
  function wristWorld(actor,hand){
    var s=Math.sin(actor.yaw),c=Math.cos(actor.yaw);
    return [actor.p[0]+hand[0]*c+hand[2]*s,actor.p[1]+hand[1],actor.p[2]-hand[0]*s+hand[2]*c];
  }
  function look(actor,target,mix){
    var a=yaw(actor.p,target)-actor.yaw;
    return clamp(Math.atan2(Math.sin(a),Math.cos(a)),-1.24,1.24)*mix;
  }
  function activeWalk(track,t,from,to){
    return Object.assign(walk(track,t,from,to),{mode:"walk"});
  }
  function secretary(t){
    if(t<.92)return Object.assign(pathPose(SECRETARY,0),{mode:"wait",distance:0,speed:0,yaw:Math.PI/2});
    if(t<16.30)return activeWalk(SECRETARY,t,.92,16.30);
    var state=seat("secretary"),u=ease(t,16.30,17.65);
    if(u<1){
      state.p=blend(endOf(SECRETARY),state.p,u);
      state.yaw=turn(Math.PI,CHAIRS.secretary.yaw,u);
      state.mode="exit";state.seatBlend=u;
    }
    return state;
  }
  function cleaner(t){
    if(t>=CLEAN&&t<REACH)return activeWalk(OUT,t,CLEAN,REACH);
    if(t>=CARRY&&t<RETURN)return activeWalk(BACK,t,CARRY,RETURN);
    var out=t>=REACH&&t<CARRY;
    var state={p:out?CLEAN_END:CLEAN_START,yaw:out?Math.PI:0,mode:out?"exit":"wait",distance:0,speed:0};
    if(t>=REACH&&t<REACH+.38)state.yaw=turn(pathPose(OUT,OUT._path.length).yaw,Math.PI,ease(t,REACH,REACH+.38));
    if(t>=RETURN&&t<RETURN+.48)state.yaw=turn(pathPose(BACK,BACK._path.length).yaw,0,ease(t,RETURN,RETURN+.48));
    if(out){
      var down=pulse(t,REACH+.33,CARRY,.64);
      state.inspect=down*1.19;state.seatBlend=down;
      state.yaw=turn(state.yaw,pathPose(BACK,0).yaw,ease(t,CARRY-.53,CARRY));
    }
    return state;
  }
  function pageAndHand(t,staff){
    if(t<FALL){
      return {center:blend(PAPER_START,PAPER_ON_TABLE,ease(t,25.73,28.58)),yaw:.11,pitch:0,roll:0};
    }
    if(t<LANDED){
      var u=fraction(t,FALL,LANDED),center=blend(PAPER_ON_TABLE,PAPER_ON_FLOOR,u);
      center[1]=mix(PAPER_ON_TABLE[1],PAPER_ON_FLOOR[1],u*u)+.167*Math.sin(Math.PI*u);
      center[0]+=.138*Math.sin(u*Math.PI*2)*Math.sin(u*Math.PI);
      return {center:center,yaw:.11+u*1.08,pitch:.52*Math.sin(u*Math.PI*3)*Math.sin(Math.PI*u),
        roll:.45*Math.sin(u*Math.PI*2)};
    }
    if(t<PICKUP)return {center:PAPER_ON_FLOOR,yaw:1.19,pitch:0,roll:0};
    if(t>=FILED)return {center:[Sites.TRAY[0],Sites.TRAY[1]+.008,Sites.TRAY[2]],yaw:0,pitch:0,roll:0};
    var carry=wristWorld(staff,CARRY_LOCAL);
    carry[1]-=.040;
    var center,pitch,ang;
    if(t<CARRY){
      var u=ease(t,PICKUP,CARRY);
      center=blend(PAPER_ON_FLOOR,carry,u);
      pitch= -.19*u;ang=turn(1.19,staff.yaw,u);
    }else if(t>=RETURN+.50){
      var u=ease(t,RETURN+.50,FILED);
      center=blend(carry,[Sites.TRAY[0],Sites.TRAY[1]+.008,Sites.TRAY[2]],u);
      pitch=-.19*(1-u);ang=turn(staff.yaw,0,u);
    }else{
      center=carry;pitch=-.19;ang=staff.yaw;
    }
    staff.hands=[null,aims(staff,[center[0],center[1]+.043,center[2]])];
    return {center:center,yaw:ang,pitch:pitch,roll:0};
  }
  function phaseAt(t,voted){
    if(t>=FILED)return "complete";
    if(t>=LANDED)return "recovery";
    if(voted)return "voted";
    if(t>=TABLE_HOP)return "inspecting";
    if(t>=SEATED)return "seated";
    if(t>=5.11)return "arrival";
    return "waiting";
  }
  function cup(b,id,p,yaw){
    var [x,y,z]=p;
    b.cylinder(id+"-porcelain",x,y+.036,z,.035,.071,.035,CREAM,{material:21,parameter:1.22,solid:false,glyph:"u"});
    b.cylinder(id+"-lip",x,y+.073,z,.045,.007,.045,[.87,.839,.726],{material:21,solid:false,glyph:"-"});
    b.cylinder(id+"-coffee",x,y+.077,z,.038,.002,.038,[.302,.144,.071],{material:38,solid:false,glyph:"~"});
    var points=[];
    for(var i=0;i<8;i++){
      var angle=i*Math.PI/4,r=.054+.021*Math.cos(angle);
      points.push([x+Math.cos(yaw)*r,y+.043+.025*Math.sin(angle),z-Math.sin(yaw)*r]);
    }
    b.ring(id+"-handle",points,.011,CREAM,{material:21,solid:false,glyph:")"});
  }
  function drawPage(b,page){
    var [x,y,z]=page.center,opts={yaw:page.yaw,pitch:page.pitch,roll:page.roll,solid:false};
    b.part("agenda-sheet",x,y,z,.282,.010,.225,CREAM,Object.assign({material:13,glyph:"="},opts));
    // The heading and rules retain a fixed place on the same moving sheet.
    var c=Math.cos(page.yaw),s=Math.sin(page.yaw);
    for(var i=0;i<4;i++){
      var forward=(i-1.5)*.036;
      b.part("agenda-ink-"+i,x+s*forward,y+.007-Math.sin(page.pitch)*forward,z+c*forward,
        .19-i*.022,.003,i===0?.011:.006,i===0?BRASS:DARK,Object.assign({material:21,glyph:"-"},opts));
    }
  }
  function receiptPose(mission,pigeon){
    var t=mission.elapsed;
    if(t<ROLE_CARRY-.28)return {p:SLIP_START,yaw:.18,pitch:0};
    if(t>=ROLE_DROP+.44)return {p:SLIP_END,yaw:-.39,pitch:0};
    var beak=[pigeon.x-Sites.X+Math.sin(pigeon.yaw)*.153,pigeon.y+.161+(1-pigeon.dip)*.067,
      pigeon.z-Sites.Z+Math.cos(pigeon.yaw)*.153];
    if(t<ROLE_CARRY){
      var lift=ease(t,ROLE_CARRY-.28,ROLE_CARRY);
      return {p:blend(SLIP_START,beak,lift),yaw:turn(.18,pigeon.yaw,lift),pitch:-.67*lift};
    }
    var release=ease(t,ROLE_DROP+.12,ROLE_DROP+.44);
    return {p:blend(beak,SLIP_END,release),yaw:turn(pigeon.yaw,-.39,release),pitch:-.67*(1-release)};
  }
  function missionDesk(b,mission,pigeon){
    var [x,y,z]=CONSOLE,t=mission?.elapsed||0,role=mission?.role;
    var metal={material:21,solid:false},light={material:6,solid:false};
    b.part("guest-console-foot",x,y+.027,z,.57,.052,.245,BRASS,metal);
    b.part("guest-console-face",x,y+.070,z+.009,.50,.069,.225,DARK,metal);
    for(var key of [DIRECTOR,OBSERVER]){
      var selected=mission?.show&&key===role;
      var stroke=selected?.013*pulse(t,0,.61,.20):0;
      b.cylinder("guest-key-"+key.side,x+key.side*.155,y+.117-stroke,z+.032,.066,.040,.058,
        selected?key.ink:blend(key.ink,DARK,.69),{...metal,emission:selected?.3:0});
    }
    b.part("guest-console-line",x,y+.111,z+.090,.458,.013,.018,mission?.show?role.ink:BRASS,light);
    if(mission?.phase==="agenda"||mission?.phase==="choose"){
      b.part("guest-folio",Sites.TRAY[0],Sites.TRAY[1]+.029,Sites.TRAY[2],.255,.047,.206,[.39,.24,.16],{material:13,solid:false});
      b.part("guest-folio-binding",Sites.TRAY[0]-.102,Sites.TRAY[1]+.054,Sites.TRAY[2],.030,.012,.199,BRASS,metal);
    }
    if(!mission?.show)return;
    var mark=mission.role===DIRECTOR&&t<ROLE_VOTE?"DIR  --":role.label;
    b.text("guest-ledger",mark,Sites.DISPLAY.x,2.460,Sites.DISPLAY.z+.039,role.ink,.126);
    b.part("guest-ledger-rail",Sites.DISPLAY.x,2.351,Sites.DISPLAY.z-.015,1.125,.023,.049,role.ink,{...light,emission:.55});
    b.part("guest-nameplate",9.335,TABLE+.070,.398,.432,.131,.085,role===DIRECTOR?BRASS:[.29,.37,.41],metal);
    b.part("guest-nameplate-inlay",9.335,TABLE+.082,.444,.353,.027,.013,role.ink,{...metal,emission:.18});
    if(mission.phase==="done"){
      b.cylinder("guest-archive-seal",Sites.TRAY[0]-.172,Sites.TRAY[1]+.013,Sites.TRAY[2]+.075,.047,.025,.046,role.ink,metal);
      return;
    }
    if(t<3.25)return;
    var slip=receiptPose(mission,pigeon),opts={solid:false,yaw:slip.yaw,pitch:slip.pitch};
    var [wx,wy,wz]=slip.p,c=Math.cos(slip.yaw),s=Math.sin(slip.yaw);
    b.part("guest-receipt",wx,wy,wz,.205,.012,.145,CREAM,{...opts,material:13});
    for(var i=0;i<3;i++){
      var forward=(i-1)*.032;
      b.part("guest-receipt-ink-"+i,wx+s*forward,wy+.007-Math.sin(slip.pitch)*forward,wz+c*forward,
        .16-i*.020,.003,i===0?.023:.008,i===0?role.ink:DARK,{...opts,material:21});
    }
  }
  function Controller(){
    this.arm=0;
    this.elapsed=0;
    this.started=false;
    this.voteAt=null;
  }
  Controller.prototype.update=function(dt,camera,control){
    if(control?.phase==="present")return;
    if(!dt||this.elapsed>=FILED+1.2)return;
    if(!this.started){
      var near=camera&&camera[1]<10&&Math.hypot(camera[0]-Sites.X,camera[2]-Sites.Z)<27.0;
      this.arm=near?this.arm+dt:0;
      if(this.arm<ARM)return;
      this.started=true;
    }
    this.elapsed=Math.min(FILED+1.2,this.elapsed+dt);
    if(this.voteAt==null&&this.elapsed>=PRESS&&this.elapsed<RELEASE){
      var movement=pedal(this.elapsed);
      // The switch latches once the supporting toe is on the cap at full travel.
      if(movement.reach===1&&movement.lift===0&&movement.stroke>=BUTTON.stroke-.0001)this.voteAt=this.elapsed;
    }
  };
  Controller.prototype.draw=function(b,camera,inView,worldTime,control){
    var t=this.elapsed,votes=Number(this.voteAt!=null),phase=phaseAt(t,votes),audio=[],visiblePeople=0,visibleAnimals=0;
    var voteAt=this.voteAt??Infinity;
    var mission=missionView(control);
    var area={x:Sites.X,y:2.2,z:Sites.Z},event={id:Sites.ID,kind:"street-life",phase:phase,label:missionLabel(mission)||LABELS[phase],
      x:area.x,z:area.z,range:26,localTime:t,votes:votes};
    if(mission)event.errand={phase:mission.phase,elapsed:mission.elapsed,program:mission.program,run:mission.run,votes:mission.votes};
    if(!inView(area,16,180))return {audio:audio,events:[event],visiblePeople:0,visibleAnimals:0};
    function range(x,y,z){return Math.hypot(x-camera[0],y-camera[1],z-camera[2]);}
    function emit(id,actor,profile){
      var [x,y,z]=Sites.world(...actor.p),p={x:x,y:y,z:z,yaw:actor.yaw,lookYaw:actor.lookYaw||0,
        seatBlend:actor.seatBlend,inspect:actor.inspect,handTargets:actor.hands};
      if(!inView(p,1,130))return;
      Actors.drawPerson(b,"copper-"+id,p,profile,actor.mode,worldTime,actor.speed,range(x,y,z),actor.distance);
      visiblePeople++;
      if(actor.speed>.08&&range(x,y,z)<22)audio.push({id:"copper-"+id,kind:"footsteps",x:x,y:y+.08,z:z,gain:.28,
        radius:23,oneShot:true,event:Math.floor(Actors.gaitPhase(actor.mode,profile,actor.distance,worldTime)/Math.PI)});
    }
    function sound(id,kind,p,gain,begin,end,radius,clock=t,run=1){
      if(clock<begin||clock>=end)return;
      var [x,y,z]=Sites.world(...p);
      audio.push({id:"copper-"+id,kind:kind,x:x,y:y,z:z,gain:gain,radius:radius,oneShot:true,event:run});
    }
    var pigeon=bird(t),host=seat("host"),partner=seat("partner");
    if(mission?.active)pigeon=errandBird(pigeon,mission);
    var birdLocal=[pigeon.x-Sites.X,pigeon.y,pigeon.z-Sites.Z];
    var secretaryPose=secretary(t),staff=cleaner(t),page=pageAndHand(t,staff);
    var notice=pulse(t,SEATED-.68,LANDED+3.9,1.14);
    host.lookYaw=look(host,birdLocal,notice);
    partner.lookYaw=look(partner,birdLocal,notice);
    secretaryPose.lookYaw=look(secretaryPose,birdLocal,notice*.85);
    var gesture=pulse(t,24.13,27.45,.65)+pulse(t,VOTE+.21,VOTE+2.8,.57);
    if(gesture>.001){
      host.hands=[null,[.223,.741+gesture*.171,.275+gesture*.27]];
      partner.hands=[[-.204,.761+gesture*.125,.30+gesture*.179],null];
    }
    var sliding=pulse(t,25.09,29.34,.64);
    if(sliding>0){
      var wrist=aims(secretaryPose,[page.center[0]-.087,page.center[1]+.043,page.center[2]+.096]);
      secretaryPose.hands=[blend([-.192,.759,.272],wrist,sliding),null];
      secretaryPose.inspect=sliding*.50;
    }
    var beginReach=ease(t,REACH+.39,PICKUP-.12);
    if(beginReach>0&&t<PICKUP){
      var palm=aims(staff,[PAPER_ON_FLOOR[0],PAPER_ON_FLOOR[1]+.043,PAPER_ON_FLOOR[2]]);
      staff.hands=[null,blend([.19,.861,.078],palm,beginReach)];
    }
    if(t>FALL&&t<CLEAN)staff.lookYaw=look(staff,PAPER_ON_FLOOR,ease(t,FALL,LANDED));
    if(mission?.active){
      var rt=mission.elapsed,attention=pulse(rt,.35,14.94,.89),director=mission.role===DIRECTOR;
      host.lookYaw=mix(host.lookYaw,look(host,birdLocal,1),attention);
      partner.lookYaw=mix(partner.lookYaw,look(partner,birdLocal,1),attention);
      secretaryPose.lookYaw=mix(secretaryPose.lookYaw,look(secretaryPose,birdLocal,1),attention*.90);
      var salute=director?pulse(rt,ROLE_VOTE,9.19,.51):pulse(rt,3.35,5.63,.47);
      if(salute>.001){
        host.hands=director?[null,[.229,.79+salute*.42,.27+salute*.23]]:
          [[-.23-salute*.15,.79+salute*.15,.24+salute*.33],null];
        partner.hands=director?[[ -.206,.779+salute*.26,.28+salute*.28],null]:
          [null,[.225+salute*.074,.78+salute*.103,.31+salute*.21]];
        partner.inspect=director?.06*salute:.26*salute;
      }
    }
    emit("chair",host,PEOPLE.chair);
    emit("gold-partner",partner,PEOPLE.partner);
    emit("secretary",secretaryPose,PEOPLE.secretary);
    emit("cleaner",staff,PEOPLE.cleaner);

    var analyst=seat("analyst"),cycle=worldTime%20;
    var sip=pulse(cycle,13.12,16.67,1.01),grip=pulse(cycle,12.43,17.46,.69);
    var coffee=blend(Sites.SAUCER,[-6.83,FLOOR+1.252,-2.463],sip);
    var typing=1-grip;
    var handRight=blend([.14,.801+Math.sin(worldTime*9.6)*.007*typing,.461],
      aims(analyst,[coffee[0]+.056,coffee[1]+.045,coffee[2]]),grip);
    analyst.mode="work";
    analyst.hands=[[-.142,.804+Math.sin(worldTime*9.1)*.008*typing,.456],handRight];
    analyst.lookYaw=Math.sin(worldTime*.65)*.12;
    if(t>=VOTE&&t<VOTE+2.2)analyst.lookYaw=look(analyst,[2.4,1.62,-3.2],.84);
    emit("laptop-analyst",analyst,PEOPLE.analyst);
    var barista={p:[-7.52,FLOOR,4.23],yaw:0,mode:"wait",speed:0,distance:0};
    var steam=pulse((worldTime+1.87)%12,4.3,8.6,1.12);
    barista.hands=[[-.215,1.192+steam*.183,.277+steam*.315],[.12,1.016+steam*.09,.251+steam*.24]];
    emit("barista",barista,PEOPLE.serve);

    if(inView(pigeon,.7,89)){
      Pigeon.draw(b,"copper-pigeon",pigeon,worldTime,range(pigeon.x,pigeon.y,pigeon.z));
      visibleAnimals++;
    }
    b.site("copper-meeting-props","铜廊会客厅会中物件",Sites.X,Sites.Z,"议程从桌面落下再被拾起，桌面按键与计票联动。",function(b){
      var press=mission?.active?(mission.role===DIRECTOR?pedal(VOTE+mission.elapsed-ROLE_VOTE).stroke:0):pedal(t).stroke;
      var visibleVotes=mission?.show?mission.votes:votes;
      b.part("switch-cap",BUTTON.x,BUTTON.top-press-.014,BUTTON.z,.104,.028,.078,visibleVotes?[.29,.58,.45]:BRASS,
        {material:21,glyph:"=",solid:false});
      b.part("tally-indicator",Sites.DISPLAY.x+.976,2.086,Sites.DISPLAY.z-.012,.074,.34,.038,
        visibleVotes?[.47,.84,.622]:[.35,.46,.36],{material:6,emission:visibleVotes?.8:0,solid:false,glyph:"|"});
      b.text("vote-count",visibleVotes?"01":"00",Sites.DISPLAY.x,Sites.DISPLAY.y,Sites.DISPLAY.z+.027,
        visibleVotes?[.76,.94,.78]:[.54,.66,.58],.326);
      drawPage(b,page);
      missionDesk(b,mission,pigeon);
      cup(b,"analyst-coffee",coffee,analyst.yaw);
      cup(b,"barista-cup",[-7.65,FLOOR+1.009,4.891],.05);
    });
    if(mission?.active){
      var rt=mission.elapsed,run=mission.run;
      sound("guest-call","boardroom-call",CONSOLE,.61,0,1.05,19,rt,run);
      sound("guest-coo","pigeon-coo",birdLocal,.60,3.40,4.43,19,rt,run);
      if(mission.role===DIRECTOR)sound("guest-vote","vote-tap",[BUTTON.x,BUTTON.top,BUTTON.z],.63,ROLE_VOTE,ROLE_VOTE+.66,16,rt,run);
      sound("guest-slip","paper-rustle",birdLocal,.45,ROLE_CARRY-.20,ROLE_CARRY+.55,14,rt,run);
      sound("guest-filed","boardroom-filed",SLIP_END,.56,ROLE_DROP+.42,ROLE_DROP+1.22,17,rt,run);
    }else{
      sound("coo","pigeon-coo",birdLocal,.65,SEATED+.31,SEATED+1.22,19);
      sound("table-tap","vote-tap",[BUTTON.x,BUTTON.top-BUTTON.stroke,BUTTON.z],.64,voteAt,voteAt+.54,16);
      sound("paper-flutter","paper-rustle",page.center,.44,FALL,FALL+.49,13);
      sound("picked-up","paper-rustle",page.center,.34,PICKUP,PICKUP+.48,10);
      sound("surprise","voice",[8.0,FLOOR+1.43,1.93],.27,VOTE+.37,VOTE+1.05,13);
    }
    return {audio:audio,events:[event],visiblePeople:visiblePeople,visibleAnimals:visibleAnimals};
  };
  return Object.freeze({Controller:Controller});
});
