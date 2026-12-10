/* Visitors, ticket clerk and shop staff for the narrator district. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-icey-show.js"):root.CityShuttleIceyShow);
  if(node)module.exports=api;
  if(root)root.CityShuttleIceyVisitors=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors,Show){
  "use strict";

  var DECK=.427, METAL={material:21}, CLOTH={material:13};
  var ICE=[.32,.69,.97], WHITE=[.82,.89,.98], BLUE=[.31,.48,.84], INK=[.060,.096,.155];
  var STEEL=[.20,.28,.43], CARBON=[.026,.042,.064];
  var LEATHER_TINT=[.18,.39,1];
  var ATTENDANT=Object.freeze({id:"icey-ticket-attendant",name:"罗栖",x:-565.8,y:DECK,z:-1025.15,yaw:Math.PI});
  var ARROW_LOUNGE=-1028.74, WALK_LANE=-1020.42;
  var STREET_CLOTHES=[
    {top:[.16,.31,.58],bottom:[.078,.134,.234],hat:[.61,.73,.91],cloth:[1,1]},
    {top:[.70,.82,.96],bottom:[.12,.23,.42],hat:[.15,.25,.43],cloth:[3,1]},
    {top:[.093,.147,.26],bottom:[.23,.35,.57],hat:[.29,.49,.78],cloth:[1,2]},
    {top:[.34,.57,.83],bottom:[.11,.18,.32],hat:[.65,.78,.95],cloth:[2,1]},
    {top:[.39,.48,.67],bottom:[.07,.11,.20],hat:[.08,.14,.23],cloth:[4,1]}
  ];
  var styled=new WeakMap();

  function dress(profile,id){
    var name=String(id??profile.id??""), seed=0;
    for(var i=0;i<name.length;i++)seed=(Math.imul(seed,31)+name.charCodeAt(i))>>>0;
    var index=seed%STREET_CLOTHES.length, variants=styled.get(profile);
    if(!variants){variants=[];styled.set(profile,variants);}
    if(!variants[index]){
      var swatch=STREET_CLOTHES[index];
      variants[index]=Object.freeze({...profile,...swatch,hat:profile.hat?swatch.hat:null,shoes:CARBON,shoeTint:LEATHER_TINT,iceyPatch:index%3+1,
        bag:false,apron:false,tailored:false,worn:false,jewelry:0,watch:false,wardrobeGear:null,
        sleeves:profile.sleeves||profile.bag||profile.apron||profile.tailored});
    }
    return variants[index];
  }

  function look(x,z){return [x,z];}
  function stop(x,z,wait,action,lookingAt){return {x:x,z:z,wait:wait||0,action:action,look:lookingAt};}
  function costume(index,style){
    return Object.freeze(Object.assign({},Actors.PROFILES[index],
      {bag:false,apron:false,hat:null,sleeves:true,shoes:CARBON,shoeTint:LEATHER_TINT,iceyPatch:index%3+1},style));
  }

  function route(speed,offset,stops){
    var duration=0,distance=0;
    var legs=stops.map(function(from,index){
      var to=stops[(index+1)%stops.length], dx=to.x-from.x, dz=to.z-from.z;
      var length=Math.hypot(dx,dz), ramp=Math.min(.28,length/(speed*2)), walk=length/speed+ramp;
      var leg={from:from,to:to,dx:dx,dz:dz,length:length,yaw:Math.atan2(dx,dz),ramp:ramp,
        walk:walk,begin:duration,distance:distance};
      duration+=from.wait+walk;
      distance+=length;
      return leg;
    });
    return {legs:legs,seconds:duration,metres:distance,speed:speed,offset:offset};
  }

  var VISITORS=Object.freeze([
    {id:"icey-arrow-photographer",name:"陆筠",detail:"跟着旁白指路，在蓝色光学展站拍照",prop:"camera",accent:ICE,mark:"arrow",satchel:true,
      profile:costume(19,{top:[.73,.84,.96],bottom:[.13,.23,.46],height:1.66}),
      route:route(1.16,2,[
        stop(-570.15,-1036.55,2.8,"read",look(-571,-1024.5)),stop(-570.15,ARROW_LOUNGE),
        stop(-541.6,ARROW_LOUNGE,1.7,"read",look(-531,-1027)),stop(-536.4,-1027.80,5.2,"photograph",look(-531,-1027)),
        stop(-538.2,-1029.32),stop(-570.06,-1029.32)
      ])},
    {id:"icey-archive-habitue",name:"严阑",detail:"把自己的票和编号牌反复对照",prop:"ticket",accent:WHITE,mark:"ledger",
      profile:costume(23,{top:[.24,.35,.64],bottom:[.08,.13,.23],height:1.61,skirt:true}),
      route:route(.87,4.6,[
        stop(-571.90,-1036.75,3.1,"read",look(-571,-1024.5)),stop(-571.90,-1028.83),
        stop(-603,-1028.83),stop(-606.6,-1027.72,7.6,"read",look(-613,-1027)),stop(-602.4,-1029.46),
        stop(-571.98,-1029.46)
      ])},
    {id:"icey-archive-surveyor",name:"周砚",detail:"拿着样票从档案柜边逐块核对路牌",prop:"ticket",accent:BLUE,mark:"ledger",
      profile:costume(13,{height:1.80,top:[.145,.218,.37],bottom:[.096,.14,.23],hat:[.32,.43,.65]}),
      route:route(.98,1.8,[
        stop(-605.8,-1025.47,5.2,"photograph",look(-613,-1027)),stop(-597.7,-1025.47,2.7,"read",look(-599.4,-1023.4)),
        stop(-598.08,-1026.33),stop(-603.7,-1026.33)
      ])},
    {id:"icey-ticket-applicant",name:"许纳",detail:"排队等候后低头核对盖章位置",prop:"ticket",accent:WHITE,mark:"blocks",satchel:true,
      profile:costume(3,{height:1.72,top:[.285,.47,.78],bottom:[.20,.27,.42],hat:[.64,.76,.96]}),
      route:route(.38,0,[
        stop(-564.04,-1025.52,4.8,"read",look(ATTENDANT.x,ATTENDANT.z)),
        stop(-564.28,-1025.76,3.9,"wait",look(ATTENDANT.x,ATTENDANT.z))
      ])},
    {id:"icey-form-collector",name:"郑闻",detail:"抱着回执在队尾整理页角",prop:"forms",accent:BLUE,mark:"blocks",
      profile:costume(0,{height:1.76,top:[.514,.67,.89],bottom:[.10,.16,.29],bodyWidth:1.11}),
      route:route(.39,2.6,[
        stop(-562.84,-1025.15,5.7,"wait",look(ATTENDANT.x,ATTENDANT.z)),
        stop(-562.57,-1024.98,4.9,"read",look(ATTENDANT.x,ATTENDANT.z))
      ])},
    {id:"icey-sign-technician",name:"霍颂",detail:"给翻转指路牌装上新的导光片",prop:"arrow",accent:ICE,mark:"arrow",vest:true,
      profile:costume(21,{height:1.70,top:[.16,.33,.59],bottom:[.068,.133,.25],hat:[.14,.28,.49]}),
      route:route(.95,3,[
        stop(-602,-1019.54,6.4,"inspect",look(-603,-1017.1)),stop(-602,WALK_LANE),
        stop(-598,WALK_LANE,3.8,"read",look(-595,-1025)),stop(-598.6,-1019.75),
        stop(-601.42,-1019.80)
      ])},
    {id:"icey-archive-courier",name:"林见",detail:"送来了一箱已经盖过章的空白表格",prop:"forms",accent:WHITE,mark:"ledger",vest:true,
      profile:costume(16,{height:1.69,top:[.19,.30,.51],bottom:[.09,.14,.25],bodyWidth:1.02}),
      route:route(1.04,5.1,[
        stop(-538,-1019.5,5.5,"read",look(-541,-1017.1)),stop(-535.3,-1019.70),
        stop(-533.5,WALK_LANE),stop(-544.5,WALK_LANE,2.6,"wait",look(-547,-1024)),
        stop(-542.6,-1019.79),stop(-541.5,-1019.79)
      ])},
    {id:"icey-gallery-commuter",name:"洪野",detail:"抄近路穿过修理铺与展街后门",prop:"ticket",accent:ICE,mark:"arrow",
      profile:costume(1,{height:1.83,top:[.20,.42,.74],bottom:[.12,.20,.36]}),
      route:route(1.15,12,[
        stop(-595,-1027.16),stop(-595,-1018.94),stop(-589.8,-1018.94),
        stop(-550.1,-1018.94),stop(-547,-1018.94),stop(-547,-1025.06,2.4,"wait",look(-541,-1027)),
        stop(-548.2,-1027.16)
      ])},
    {id:"icey-optical-curator",name:"顾筝",detail:"在室内沿着光谱图核对反光，转身拍下倒着照出来的箭头",prop:"ticket",accent:ICE,mark:"arrow",vest:true,
      profile:costume(2,{height:1.67,top:[.67,.81,.95],bottom:[.10,.18,.36],hat:[.21,.37,.68]}),
      route:route(.86,3.8,[
        stop(-510.65,-1030.82,2.3,"wait",look(-504.5,-1032)),
        stop(-510.65,-1027.4,3.8,"read",look(-512.19,-1028.93)),
        stop(-510.6,-1020.2,4.8,"inspect",look(-512.19,-1020.3)),
        stop(-508.95,-1018.26,5.2,"photograph",look(-504.5,-1017.1)),
        stop(-508.14,-1022.74),stop(-507.25,-1028),stop(-507.67,-1030.9)
      ])},
    {id:"icey-mask-conservator",name:"詹瑕",detail:"抱着成套面谱登记簿，在展柜前确认同一张脸的各个版次",prop:"forms",accent:WHITE,mark:"blocks",vest:true,
      profile:costume(12,{height:1.78,top:[.12,.19,.34],bottom:[.062,.096,.181],hat:[.52,.65,.86]}),
      route:route(.80,5.6,[
        stop(-464.42,-1031.2,3.3,"read",look(-461.22,-1030)),
        stop(-464.04,-1027.3,6.1,"inspect",look(-461.22,-1026.51)),
        stop(-463.85,-1022.55,3.8,"read",look(-461.22,-1022.95)),
        stop(-463.9,-1019.2,6.3,"wait",look(-467,-1017.1)),
        stop(-464.6,-1018.6),stop(-464.60,-1024.9),stop(-464.61,-1030.7)
      ])}
  ]);
  var CLERK={...ATTENDANT,detail:"在旁白入口验票，给每张回执盖上反方向的印记",prop:"stamp",accent:WHITE,mark:"ledger",vest:true,
    profile:costume(2,{height:1.71,top:[.198,.32,.57],bottom:[.077,.116,.231],longHair:false,
      hair:[.132,.095,.074],hat:[.095,.174,.324]})};
  var PLAZA_CAST=[
    {id:"icey-statue-photographer",name:"梁彻",detail:"退到西侧取景，让巨像从脚到头进同一张照片",prop:"camera",accent:WHITE,mark:"arrow",satchel:true,
      profile:costume(13,{height:1.79,top:[.24,.43,.71],bottom:[.096,.134,.251],hat:[.55,.74,.92]}),
      route:route(.69,2.4,[
        stop(-489.25,-1033.42,5.40,"photograph",look(-486,-1024)),
        stop(-489.05,-1031.75,2.35,"wait",look(-486,-1024)),stop(-489.15,-1032.11)
      ])},
    {id:"icey-statue-portrait",name:"窦澄",detail:"站在巨像前给同伴摆姿势，轮到自己时也拍一张",prop:"camera",accent:ICE,mark:"blocks",
      profile:costume(5,{height:1.64,top:[.70,.82,.97],bottom:[.12,.24,.43]}),
      route:route(.62,1.32,[
        stop(-482.85,-1032.95,4.3,"portrait",look(-489.25,-1033.42)),
        stop(-483.25,-1031.45,4.0,"photograph",look(-486,-1024)),stop(-483.10,-1032.13)
      ])},
    {id:"icey-plaza-market-vendor",name:"庞荷",detail:"在蓝棚下举着手作纪念杯跟客人议价",accent:ICE,mark:"blocks",vest:true,
      profile:costume(11,{height:1.64,top:[.23,.42,.70],bottom:[.08,.18,.32],hat:[.63,.77,.94]}),
      position:{x:-442,y:DECK,z:-1028.05,yaw:Math.PI,action:"sell",offset:0}},
    {id:"icey-plaza-print-vendor",name:"兰隽",detail:"在另一辆摊车后整理蓝白两色明信片",prop:"ticket",accent:WHITE,mark:"ledger",vest:true,
      profile:costume(6,{height:1.76,top:[.11,.25,.51],bottom:[.14,.22,.37],hat:[.11,.21,.365]}),
      position:{x:-435,y:DECK,z:-1028.05,yaw:Math.PI,action:"sell",offset:3.7}},
    {id:"icey-plaza-market-customer",name:"纪文芊",detail:"在两家摊位之间对比价格，掏出票夹问价",prop:"ticket",accent:ICE,mark:"ledger",satchel:true,
      profile:costume(10,{height:1.72,top:[.45,.64,.89],bottom:[.105,.178,.35]}),
      route:route(.79,1.90,[
        stop(-442.3,-1030.76,4.5,"bargain",look(-442,-1028.05)),
        stop(-442.3,-1031.79),stop(-435.4,-1031.79),
        stop(-435.4,-1030.77,6.1,"bargain",look(-435,-1028.05)),
        stop(-436.7,-1032.5),stop(-441.2,-1032.5)
      ])},
    {id:"icey-plaza-patrol",name:"陶岳",detail:"巡警沿摊位北面的长路巡视，在人流边减速观察",accent:WHITE,mark:"blocks",vest:true,patrol:true,
      profile:costume(12,{height:1.81,top:[.095,.16,.29],bottom:[.059,.102,.18],hat:[.071,.135,.26]}),
      route:route(.94,5.1,[
        stop(-447,-1034.55,4.0,"watch",look(-442,-1028)),stop(-435,-1034.55),
        stop(-411,-1034.55,3.2,"watch",look(-420,-1017.1)),stop(-393.8,-1034.55),
        stop(-393,-1033.50,3.0,"watch",look(-399,-1023)),stop(-396,-1035.18),
        stop(-422,-1035.18),stop(-445,-1035.18)
      ])},
    {id:"icey-plaza-singer",name:"闻弦",detail:"抱着六弦琴在广场唱蓝调小曲",accent:ICE,mark:"arrow",stageRole:"singer",
      profile:costume(19,{height:1.69,top:[.72,.84,.95],bottom:[.14,.259,.48]}),
      position:{x:-424,y:.867,z:-1017.15,yaw:Math.PI,action:"sing",offset:0}},
    {id:"icey-plaza-juggler",name:"关棱",detail:"蓝白小丑在场上做三球抛接表演",accent:WHITE,mark:"blocks",clown:true,stageRole:"juggler",
      profile:costume(13,{height:1.72,bodyWidth:1.09,top:[.17,.33,.69],bottom:[.103,.19,.37],
        hat:[.609,.739,.947],hair:[.065,.11,.27]}),
      position:{x:-420,y:.867,z:-1017.15,yaw:Math.PI,action:"juggle",offset:0}},
    {id:"icey-plaza-spectator",name:"林妙",detail:"驻足听歌，也会在抛接结束时鼓掌",accent:ICE,mark:"arrow",clapDelay:0,
      profile:costume(19,{height:1.64,top:[.44,.64,.89],bottom:[.117,.212,.37]}),
      route:route(.67,1.2,[
        stop(-426.2,-1022.65,8.3,"applaud",look(-421,-1017.15)),
        stop(-427.4,-1023.48,2.4,"wait",look(-424,-1017.15)),
        stop(-426.95,-1023.21)
      ])},
    {id:"icey-plaza-fan",name:"骆稚",detail:"边看三球抛接边拍下落球那刻",prop:"camera",accent:WHITE,mark:"ledger",clapDelay:.13,
      profile:costume(3,{height:1.75,top:[.16,.27,.49],bottom:[.08,.136,.25],hat:[.63,.77,.93]}),
      route:route(.62,2.7,[
        stop(-417.8,-1023.00,4.65,"photograph",look(-420,-1017.15)),
        stop(-417.4,-1021.75,5.7,"applaud",look(-420,-1017.15)),stop(-417.55,-1022.39)
      ])},
    {id:"icey-plaza-skater",name:"齐弈",detail:"沿街角绕圈滑行，在标线前压板起跳又落回四轮",accent:ICE,mark:"arrow",skate:true,
      profile:costume(1,{height:1.74,top:[.27,.54,.86],bottom:[.10,.18,.30],hat:[.135,.26,.47]})}
  ];
  var ACTORS=[CLERK,...VISITORS,...PLAZA_CAST];
  var PEOPLE=Object.freeze(ACTORS.map(function(person){return Object.freeze({id:person.id,name:person.name});}));

  function smooth(t){
    var u=Math.max(0,Math.min(1,t));
    return u*u*(3-2*u);
  }

  function turn(a,b,t){
    return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*smooth(t);
  }

  function schedule(person,time){
    var track=person.route, elapsed=(time+track.offset)%track.seconds;
    var lap=Math.floor((time+track.offset)/track.seconds);
    var index=track.legs.findLastIndex(function(leg){return elapsed>=leg.begin;});
    var leg=track.legs[index], from=leg.from, to=leg.to, progress=elapsed-leg.begin;
    var previous=track.legs[(index+track.legs.length-1)%track.legs.length];
    var base={id:person.id,name:person.name,y:DECK};
    var travel=lap*track.metres+leg.distance;
    var waiting=from.look?Math.atan2(from.look[0]-from.x,from.look[1]-from.z):leg.yaw;
    if(progress<from.wait){
      return {...base,x:from.x,z:from.z,yaw:turn(previous.yaw,waiting,progress/.50),
        speed:0,travel:travel,mode:from.action==="photograph"?"photograph":"wait",
        action:from.action==="photograph"?"photograph":from.action||"wait",phase:progress};
    }
    var moving=progress-from.wait, left=leg.walk-moving;
    var length=track.speed*(moving-leg.ramp*.5);
    if(moving<leg.ramp)length=track.speed*moving*moving/(2*leg.ramp);
    if(left<leg.ramp)length=leg.length-track.speed*left*left/(2*leg.ramp);
    var fraction=Math.max(0,Math.min(1,length/leg.length));
    var incoming=from.wait?waiting:previous.yaw;
    return {...base,x:from.x+leg.dx*fraction,z:from.z+leg.dz*fraction,yaw:turn(incoming,leg.yaw,moving/.58),
      speed:track.speed*Math.min(1,moving/leg.ramp,left/leg.ramp),travel:travel+length,mode:"walk",action:"walk",phase:moving};
  }

  function clock(time){return Number.isFinite(time)?Math.max(0,time):0;}
  function skatePose(person,time){
    var seconds=11.4, cycle=time/seconds+.19, lap=Math.floor(cycle), progress=cycle-lap;
    var angle=progress*Math.PI*2, tangentX=-5.85*Math.sin(angle), tangentZ=3.36*Math.cos(angle);
    var boardYaw=Math.atan2(tangentX,tangentZ);
    var jumpStart=progress<.5?.16:.649, jump=(progress-jumpStart)*seconds;
    var jumpPhase=Math.max(0,Math.min(1,jump/.635));
    var lift=.235*Math.sin(jumpPhase*Math.PI);
    var boardPitch=.20*Math.sin(jumpPhase*Math.PI*2)*Math.sin(jumpPhase*Math.PI);
    var crouch=smooth((jump+.26)/.20)*(1-smooth((jump+.02)/.13))+
      smooth((jump-.52)/.12)*(1-smooth((jump-.66)/.24));
    var bodyYaw=boardYaw+Math.PI*.5-.27;
    var s=Math.sin(boardYaw-bodyYaw), c=Math.cos(boardYaw-bodyYaw), bank=Math.sin(angle)*.09;
    function foot(x,z){
      var lip=.143, deckZ=z*Math.cos(boardPitch)+lip*Math.sin(boardPitch);
      var deckY=lip*Math.cos(boardPitch)-z*Math.sin(boardPitch);
      var heelHeight=.072*person.profile.height/1.77;
      return [x*c+deckZ*s,deckY+heelHeight,-x*s+deckZ*c];
    }
    var stance={
      lower:.14+crouch*.14,hipDrop:.114+crouch*.14,lean:.067+crouch*.15,turn:bank,
      feet:[foot(.024,.264),foot(-.054,-.244)],
      hands:[[-.385,1.01+crouch*.04,.216-bank*.44],[.415,.973+crouch*.13,.187+bank*.75]]
    };
    return {id:person.id,name:person.name,x:-399+Math.cos(angle)*5.85,y:DECK+lift,z:-1022.4+Math.sin(angle)*3.36,
      yaw:bodyYaw,speed:Math.hypot(tangentX,tangentZ)*Math.PI*2/seconds,travel:time*2.6,mode:"wait",
      action:lift>.006?"ollie":"skate",phase:progress,boardYaw:boardYaw,boardPitch:boardPitch,golf:stance,
      onDeck:lift<=.006,landing:jump>=.635&&jump<.757?lap*2+(progress>=.5?1:0):null};
  }

  function plazaPose(person,time){
    if(person.skate)return skatePose(person,time);
    if(!person.position)return schedule(person,time);
    var spot=person.position;
    return {id:person.id,name:person.name,x:spot.x,y:spot.y,z:spot.z,yaw:spot.yaw,
      speed:0,travel:0,mode:"wait",action:spot.action,phase:(time+spot.offset)%9};
  }

  function stagePose(person,pose,show){
    if(show?.phase!=="playing"||!Number.isFinite(show.elapsed)||(!person.stageRole&&person.clapDelay==null))return pose;
    var {start,turn:handoff,applause}=Show.TIMING;
    var elapsed=show.elapsed,end=Show.DURATION,reverse=show.program==="reverse";
    var isFirst=elapsed<handoff,singerLeads=isFirst!==reverse;
    var finish=1-smooth((elapsed-end+.26)/.26);
    var blend=smooth(elapsed/.35)*finish;
    if(person.stageRole){
      var leadStart=(person.stageRole==="singer")!==reverse?start:handoff;
      var leadEnd=leadStart===start?handoff:applause;
      var accent=smooth((elapsed-leadStart)/.26)*(1-smooth((elapsed-leadEnd+.31)/.31));
      if(person.stageRole==="singer"){
        return {...pose,strum:1+(.13+.96*accent-1)*blend,lookYaw:(reverse?-.10:.10)*accent*Math.sin(elapsed*4.2),
          song:elapsed>=leadStart&&elapsed<leadEnd?{program:show.program,run:show.run,offset:elapsed-leadStart}:null};
      }
      var arc=.42+(reverse?.47:.88)*accent;
      return {...pose,juggleArc:1+(arc-1)*blend,
        lookYaw:(reverse?-.18:.17)*accent*Math.sin(elapsed*3.3)};
    }
    var clapPhase=elapsed-applause-person.clapDelay;
    if(clapPhase>=0){
      return {...pose,mode:pose.mode==="photograph"?"wait":pose.mode,action:"applaud",clapPhase:clapPhase,
        clapStrength:smooth(clapPhase/.20)*finish,showRun:show.run};
    }
    if(pose.speed>.09||pose.mode==="photograph")return pose;
    var stage=Show.STAGE,targetX=stage.x+(singerLeads?-2:2),heading=Math.atan2(targetX-pose.x,stage.z-pose.z);
    var glance=Math.atan2(Math.sin(heading-pose.yaw),Math.cos(heading-pose.yaw));
    return {...pose,lookYaw:Math.max(-.42,Math.min(.42,glance))*smooth(pose.phase/.4)*smooth(elapsed/.4),
      action:pose.action==="applaud"?"wait":pose.action};
  }

  function poses(time,show){
    var t=clock(time);
    var standing={...ATTENDANT,speed:0,travel:0,mode:"wait",action:"stamp",phase:t%9};
    return [standing,...VISITORS.map(function(person){return schedule(person,t);}),
      ...PLAZA_CAST.map(function(person){return stagePose(person,plazaPose(person,t),show);})];
  }

  function juggleHand(side,time,scale){
    var handBeat=Math.sin(time*Math.PI/.74+side*Math.PI*.5);
    return [side*(.228+.043*handBeat)*scale,(1.137+.091*handBeat)*scale,(.324+.042*handBeat)*scale];
  }

  function applaud(time){
    return (time+1.6)%11.2<1.68;
  }

  function handTargets(person,pose,time){
    var scale=person.profile.height/1.77;
    if(pose.action==="juggle")return [juggleHand(-1,time,scale),juggleHand(1,time,scale)];
    if(pose.action==="sing"){
      var effort=pose.strum??1;
      var fret=Math.sin(time*2.32)*effort,strum=Math.sin(time*Math.PI*5)*effort;
      return [[-.378+fret*.061,1.228+fret*.030,.419],[.035,1.026+strum*.066,.467]];
    }
    if(pose.action==="portrait"){
      var wave=Math.sin(pose.phase*7.5);
      return [null,[.346+wave*.055,1.576+wave*.049,.184]];
    }
    if(pose.action==="applaud"&&(pose.clapPhase!=null||applaud(time))){
      var beat=pose.clapPhase??time,strength=pose.clapStrength??1;
      var opening=.20+(.112+.103*Math.cos(beat*Math.PI*5)-.20)*strength;
      var chest=.87+.296*strength,front=.17+.231*strength;
      return [[-opening,chest,front],[opening,chest,front]];
    }
    if(pose.action==="sell"&&!person.prop){
      var offer=smooth((pose.phase-1.6)/.55)*(1-smooth((pose.phase-4.8)/.68));
      return [[-.214,.986,.31],[.177,1.082+offer*.089,.304+offer*.174]];
    }
    if(pose.mode==="photograph"||person.prop==="camera"||!person.prop)return null;
    var hold=pose.action==="read"||pose.action==="inspect"?smooth(pose.phase/.38):0;
    var bob=pose.mode==="walk"?.014*Math.sin(time*6+pose.travel):0;
    if(pose.action==="bargain")hold=.36+.28*Math.sin(pose.phase*2.4);
    if(pose.action==="sell")hold=.43+.25*Math.sin(pose.phase*2.1);
    if(person.prop==="ticket")return [null,[.190*scale,(.99+.237*hold+bob)*scale,(.238+.105*hold)*scale]];
    if(person.prop==="stamp"){
      var stamping=smooth((pose.phase-2.4)/.49)*(1-smooth((pose.phase-3.0)/.51));
      return [[-.154*scale,1.035*scale,.352*scale],[.018*scale,(1.265-.092*stamping)*scale,.388*scale]];
    }
    var half=person.prop==="arrow"?.206:.161, rise=person.prop==="arrow"?.25:.088;
    return [[-half*scale,(1.00+hold*rise+bob)*scale,.355*scale],
      [half*scale,(1.00+hold*rise+bob)*scale,.355*scale]];
  }

  function ticket(e,id,w,accent){
    var [x,y,z]=w;
    e.part(id+"-stock",[x-.010,y+.063,z+.017],[.119,.176,.012],WHITE,{...METAL,roll:.12,pitch:-.18});
    e.part(id+"-edge",[x-.012,y+.129,z+.034],[.110,.021,.006],accent,METAL);
    e.part(id+"-ink",[x-.045,y+.065,z+.027],[.032,.026,.005],INK,METAL);
    for(var line=0;line<3;line++)e.part(id+"-rule-"+line,[x+.012,y+.065-line*.021,z+.021+line*.004],[.034,.006,.004],accent,METAL);
  }

  function props(e,person,pose,targets){
    var accent=person.accent;
    if(pose.mode!=="photograph"&&person.prop==="ticket")ticket(e,"ticket",targets[1],accent);
    if(person.prop==="forms"){
      var y=targets[0][1], z=targets[0][2];
      e.part("return-file",[0,y+.027,z+.03],[.314,.172,.130],BLUE,{...METAL,pitch:-.21});
      e.part("return-papers",[0,y+.080,z+.043],[.295,.072,.124],WHITE,{...METAL,pitch:-.21});
      for(var side of [-1,1]){
        e.part("return-strap-"+side,[side*.106,y+.047,z+.095],[.020,.154,.014],INK,{...CLOTH,pitch:-.21});
        e.part("return-label-"+side,[side*.062,y+.055,z+.101],[.054,.064,.007],accent,METAL);
      }
    }
    if(person.prop==="arrow"){
      var a=targets[0], c=targets[1], arrowY=(a[1]+c[1])*.5+.052, arrowZ=(a[2]+c[2])*.5+.020;
      e.part("arrow-part-base",[0,arrowY,arrowZ],[.422,.093,.120],INK,METAL);
      e.beam("arrow-part-stem",[-.181,arrowY,arrowZ+.063],[.188,arrowY,arrowZ+.063],.024,accent,METAL);
      for(var dir of [-1,1]){
        e.beam("arrow-part-tip-"+dir,[.104,arrowY+dir*.083,arrowZ+.064],[.199,arrowY,arrowZ+.064],.029,accent,METAL);
        e.part("arrow-part-ferrule-"+dir,[dir*.192,arrowY,arrowZ],[.026,.096,.122],WHITE,METAL);
      }
    }
    if(person.prop==="stamp"){
      var [paper,stamp]=targets;
      e.part("clerk-clipboard",[-.076,paper[1]+.017,paper[2]+.054],[.224,.023,.288],STEEL,{...METAL,pitch:.11});
      e.part("clerk-page",[-.073,paper[1]+.034,paper[2]+.054],[.197,.012,.241],WHITE,{...METAL,pitch:.11});
      e.part("clerk-page-imprint",[.020,paper[1]+.048,paper[2]+.044],[.049,.007,.034],BLUE,METAL);
      e.part("clerk-stamp",[stamp[0],stamp[1]-.025,stamp[2]+.020],[.077,.114,.065],INK,{...METAL,shape:2});
      e.part("clerk-stamp-base",[stamp[0],stamp[1]-.082,stamp[2]+.020],[.092,.026,.080],ICE,METAL);
    }
  }

  function guitar(e,close){
    e.ball("guitar-lower-bout",[.075,.984,.384],[.188,.204,.053],INK,METAL);
    e.ball("guitar-upper-bout",[-.032,1.124,.380],[.157,.122,.051],STEEL,METAL);
    e.ball("guitar-face",[.058,1.011,.423],[.158,.172,.022],BLUE,METAL);
    e.ball("guitar-sound-hole",[.026,1.072,.447],[.061,.063,.009],CARBON,METAL);
    e.beam("guitar-neck",[-.094,1.145,.415],[-.530,1.349,.415],.071,INK,CLOTH);
    e.part("guitar-nut",[-.543,1.367,.415],[.112,.138,.048],WHITE,{...METAL,roll:-.81});
    e.part("guitar-bridge",[.090,.954,.446],[.102,.047,.022],INK,{...METAL,roll:.24});
    if(close){
      for(var i=0;i<6;i++){
        var offset=(i-2.5)*.007;
        e.beam("guitar-string-"+i,[.096+offset*.58,.940+offset,.458],[-.53+offset*.60,1.35+offset,.450],.0038,WHITE,METAL);
      }
      for(var f=0;f<5;f++){
        var x=-.153-f*.077,y=1.17+f*.035;
        e.beam("guitar-fret-"+f,[x-.012,y-.034,.45],[x+.011,y+.029,.45],.0065,ICE,METAL);
      }
    }
    e.part("mic-foot",[.221,.026,.548],[.28,.05,.28],INK,{...METAL,shape:2});
    e.beam("mic-tripod",[.221,.05,.548],[.221,1.40,.548],.030,INK,METAL);
    e.beam("mic-boom",[.221,1.40,.548],[.032,1.48,.264],.027,CARBON,METAL);
    e.ball("mic-capsule",[.018,1.486,.249],[.043,.037,.049],CARBON,METAL);
  }

  function juggle(e,time,scale,close,arc){
    var pass=.74, grip=.23;
    for(var i=0;i<3;i++){
      var beat=(time/pass+i*2/3)%2, elapsed=beat%1, side=beat<1?-1:1, p;
      if(elapsed<grip)p=juggleHand(side,time,scale);
      else{
        var fraction=(elapsed-grip)/(1-grip);
        var from=juggleHand(side,time-(elapsed-grip)*pass,scale);
        var to=juggleHand(-side,time+(1-elapsed)*pass,scale);
        p=from.map(function(value,axis){return value+(to[axis]-value)*fraction;});
        p[1]+=4*fraction*(1-fraction)*(.75+i*.045)*scale*arc;
        p[2]+=Math.sin(Math.PI*fraction)*.124*scale;
      }
      p=[p[0],p[1]+.034*scale,p[2]];
      e.ball("juggling-ball-"+i,p,[.057,.057,.057],[ICE,WHITE,BLUE][i],METAL);
      if(close)e.ball("juggling-seam-"+i,[p[0],p[1]+.013*Math.sin(time*12+i),p[2]-.052],
        [.026,.006,.008],[WHITE,BLUE,ICE][i],METAL);
    }
  }

  function skateboard(e,pose,close,time){
    var board=new Actors.Emitter(e.b,{x:pose.x,y:pose.y,z:pose.z,yaw:pose.boardYaw,pitch:pose.boardPitch},"skate-");
    board.part("deck",[0,.118,0],[.270,.026,.763],BLUE,METAL);
    board.part("grip",[0,.135,0],[.251,.016,.742],CARBON,CLOTH);
    for(var axle of [-1,1]){
      var z=axle*.293;
      board.part("kicker-"+axle,[0,.146,axle*.382],[.246,.027,.142],STEEL,{...METAL,pitch:axle*.287});
      board.beam("axle-"+axle,[-.126,.054,z],[.126,.054,z],.023,STEEL,METAL);
      for(var side of [-1,1]){
        var x=side*.107;
        board.part("wheel-"+axle+"-"+side,[x,.052,z],[.100,.039,.100],WHITE,{...METAL,shape:2,roll:Math.PI*.5});
        if(close)board.ball("hub-"+axle+"-"+side,[x+side*.023,.052+.014*Math.sin(time*27),z+.010*Math.cos(time*27)],
          [.009,.015,.020],BLUE,METAL);
      }
    }
  }

  function activity(e,person,pose,targets,time,close){
    if(pose.action==="sing")guitar(e,close);
    if(pose.action==="juggle")juggle(e,time,person.profile.height/1.77,close,pose.juggleArc??1);
    if(person.skate)skateboard(e,pose,close,time);
    if(close&&pose.mode==="photograph"&&pose.phase%1.93<.115){
      var s=person.profile.height/1.77;
      e.ball("phone-flash",[.046*s,1.423*s,.372*s],[.023,.019,.011],WHITE,{material:6,emission:2.7});
    }
    if(close&&pose.action==="sell"&&!person.prop){
      var p=targets[1];
      e.part("sample-cup",[p[0],p[1]+.066,p[2]+.034],[.114,.172,.114],BLUE,{...METAL,shape:2});
      e.part("sample-cup-rim",[p[0],p[1]+.155,p[2]+.034],[.121,.025,.121],WHITE,{...METAL,shape:2});
      e.beam("sample-cup-handle",[p[0]-.074,p[1]+.081,p[2]+.034],[p[0]-.074,p[1]+.130,p[2]+.034],.027,ICE,METAL);
    }
  }

  function uniform(e,person,pose){
    var scale=person.profile.height/1.77, bend=pose.inspect||0;
    var rise=1.19-bend*.3, front=.122+bend*.39, width=person.profile.bodyWidth||1;
    function at(x,y,z){return [x*width*scale,y*scale,z*scale];}
    function patch(id,x,y,z,w,h,tint,tilt){
      e.part("uniform-"+id,at(x,y,z),[w*scale,h*scale,.016*scale],tint,{...CLOTH,roll:tilt||0});
    }
    patch("side-tab",.129,rise+.01,front-.029,.083,.231,INK,-.07);
    patch("main-patch",-.060,rise+.078,front,.147,.117,INK);
    patch("back-panel",0,rise-.012,-.105+bend*.39,.207,.202,INK);
    patch("back-band",0,rise+.038,-.118+bend*.39,.174,.031,person.accent);
    if(person.mark==="arrow"){
      for(var side of [-1,1]){
        e.beam("uniform-arrow-"+side,at(-.111,rise+.081+side*.032,front+.016),
          at(-.018,rise+.081,front+.016),.014*scale,person.accent,CLOTH);
      }
    }else{
      for(var i=0;i<3;i++){
        var columns=person.mark==="blocks";
        patch("mark-"+i,-.067+(columns?(i-1)*.038:0),rise+.107-(columns?0:i*.025),front+.013,
          columns?.026:.083-i*.009,columns?.043:.011,i===1?ICE:person.accent);
      }
    }
    if(person.vest){
      for(var sign of [-1,1]){
        e.beam("uniform-reflector-"+sign,at(sign*.128,rise+.17,front-.045),
          at(sign*.145,rise-.12,front-.04),.026*scale,WHITE,CLOTH);
      }
      patch("reflector-waist",0,rise-.113,front-.015,.290,.033,person.accent);
    }
    if(person.satchel){
      e.part("uniform-satchel",at(-.197,.972,-.087),[.140*scale,.225*scale,.159*scale],INK,CLOTH);
      patch("satchel-binding",-.205,1.043,.004,.125,.033,person.accent);
      e.beam("uniform-satchel-strap",at(.109,1.435,.079),at(-.197,1.047,.071),.022*scale,STEEL,CLOTH);
    }
    if(person.patrol){
      patch("patrol-chevron",.161,rise+.120,front-.035,.054,.071,WHITE,-.34);
      patch("patrol-back-collar",0,rise+.106,-.121,.221,.043,WHITE);
      e.part("uniform-patrol-radio",at(-.155,1.289,.116),[.065,.132,.035],INK,METAL);
      e.beam("uniform-patrol-whip",at(-.155,1.338,.117),at(-.159,1.510,.101),.014,CARBON,METAL);
      e.part("uniform-patrol-cap-stay",at(0,1.746,.071),[.121,.027,.085],WHITE,METAL);
    }
    if(person.clown){
      e.ball("uniform-clown-ruff",at(0,1.434,.022),[.194,.062,.141],WHITE,CLOTH);
      e.ball("uniform-clown-ruff-spine",at(0,1.458,.018),[.158,.049,.137],ICE,CLOTH);
      e.ball("uniform-clown-nose",at(0,1.631,.112),[.044,.035,.039],BLUE,METAL);
      for(var point of [-1,1]){
        e.beam("uniform-clown-cap-flare-"+point,at(point*.073,1.730,.015),at(point*.171,1.847,.009),.064,WHITE,CLOTH);
        e.ball("uniform-clown-cap-tip-"+point,at(point*.172,1.847,.010),[.043,.039,.043],BLUE,CLOTH);
      }
    }
  }

  function drawPerson(b,person,pose,time,distance){
    var close=distance<=36, equipped=person.skate||((pose.action==="sing"||pose.action==="juggle")&&distance<65);
    if(!close&&!equipped){
      Actors.drawPerson(b,person.id,pose,person.profile,pose.mode,time,pose.speed,distance,pose.travel);
      return;
    }
    b.observeResident?.(person.id,pose,person.profile,pose.mode,person.name);
    var targets=handTargets(person,pose,time);
    var looking=pose.action==="read"||pose.action==="inspect";
    var readyPose={...pose,handTargets:targets,lookYaw:pose.lookYaw??(looking?Math.sin(time*1.33)*.19:undefined),
      inspect:pose.action==="inspect"?.13*smooth(pose.phase/.4):0};
    b.site("person-"+person.id,person.name,pose.x,pose.z,person.detail,function(){
      var e=new Actors.Emitter(b,readyPose,"");
      if(pose.onDeck!==false)e.ball("ground-contact",[0,.019,0],[.35,.004,.28],[.105,.12,.15],{material:25,glyph:"."});
      Actors.person(e,"",person.profile,pose.mode,time,pose.speed,close,null,distance>80,pose.travel);
      activity(e,person,pose,targets,time,close);
      if(close){
        uniform(e,person,readyPose);
        if(targets)props(e,person,pose,targets);
      }
    });
  }

  function sound(person,pose,time,distance,output){
    function play(name,kind,radius,gain,height,pitch,event,offset){
      if(distance>=radius)return;
      var source={id:person.id+"-"+name,kind:kind,x:pose.x,y:pose.y+height,z:pose.z,radius:radius,gain:gain,pitch:pitch};
      if(event!=null){source.oneShot=true;source.event=event;}
      if(offset!=null)source.offset=offset;
      output.push(source);
    }
    if(pose.action==="sing"){
      var song=pose.song;
      if(song)play("song-"+song.program+"-"+song.run,song.program==="reverse"?"icey-plaza-song-reverse":"icey-plaza-song",
        29,.48,1.39,1,undefined,song.offset);
      else if(song===undefined)play("song","icey-plaza-song",24,.40,1.39,1);
    }
    if(person.skate){
      if(pose.onDeck)play("wheels","cycle",16,.32,.10,.72+pose.speed*.071);
      if(pose.landing!=null)play("landing","footsteps",17,.35,.09,.74,pose.landing);
    }
    if(person.patrol&&pose.speed>.25){
      play("boots","footsteps",15,.27,.18,.87,Math.floor(Actors.gaitPhase("walk",person.profile,pose.travel,time)/Math.PI));
    }
    if(["sell","bargain"].includes(pose.action)&&pose.phase%5.8<4.2){
      play("market","voice",16,.23,1.50,person.prop==="ticket"?1.14:1.05);
    }
    if(pose.clapPhase!=null){
      if(pose.clapPhase<.28)play("show-applause","opening-clap",23,.39,1.12,1,pose.showRun);
    }else if(pose.action==="applaud"&&applaud(time)){
      play("applause","opening-clap",19,.32,1.12,1,Math.floor((time+1.6)/11.2));
    }
    if(pose.mode==="photograph"&&pose.phase%1.93<.115){
      var shutter=Math.round((time-pose.phase)*100)+Math.floor(pose.phase/1.93);
      play("shutter","vote-tap",8,.28,1.42,1.3,shutter);
    }
  }

  function draw(b,camera,inView,time,show){
    var result={people:PEOPLE.length,visiblePeople:0,audio:[]};
    if(Math.hypot(camera[0]+502,camera[1]-DECK,camera[2]+1027)>231)return result;
    var t=clock(time), states=poses(t,show);
    ACTORS.forEach(function(person,index){
      var p=states[index], distance=Math.hypot(p.x-camera[0],p.y+.9-camera[1],p.z-camera[2]);
      sound(person,p,t,distance,result.audio);
      if(distance>118||!inView({x:p.x,y:p.y+.9,z:p.z},1.2,118))return;
      drawPerson(b,person,p,t,distance);
      result.visiblePeople++;
    });
    return result;
  }

  return Object.freeze({ATTENDANT:ATTENDANT,PEOPLE:PEOPLE,poses:poses,draw:draw,dress:dress});
});
