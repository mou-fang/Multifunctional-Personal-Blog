/* A small municipal signal service bay off Arcade North Street. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleLightningSites=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";

  var X=-566,Z=1180,FLOOR=.412,ID="lightning-lantern-street";
  var STONE={material:24,wx:1.11,wy:1.12},BRICK={material:23,wx:.285,wy:.15};
  var STEEL={material:21,wx:.46,wy:.28},PANEL={material:22,wx:.27,wy:.19};
  var PAINT={material:23,wx:.21,wy:.22,solid:false},GLASS={material:16};
  var INDICATOR={material:6,solid:false};
  var DARK=[.17,.20,.20],GREEN=[.238,.377,.328],PALE=[.672,.680,.599],YELLOW=[.74,.556,.266];
  var BASE=[.433,.454,.421],RED=[.617,.274,.188],WARM=[.985,.776,.411],BLUE=[.498,.739,.794];

  function point(x,y,z,yaw=0){return {x:x,y:y,z:z,yaw:yaw};}
  var OUTSIDE=Object.freeze({...point(-597.7,FLOOR,1187.05,1.445),pitch:.19,id:ID,name:"骑楼北街 · 雷雨灯站"});
  var CABIN=Object.freeze({...point(-569.2,FLOOR,1181.66,1.17),pitch:.055,id:"lightning-signal-cabin",name:"骑楼北街 · 灯站雨棚"});
  var TERMINAL=Object.freeze({...point(-565.3,1.62,1181.70),id:"street-lamp-desk",name:"灯站检修台"});
  var TECH=Object.freeze({...point(-562.15,FLOOR,1181.87,.08),id:"street-lamp-technician",name:"刘回路"});
  var MAST={kind:"mast",x:-581.8,y:9.80,z:1184.35};
  var CIRCUIT={kind:"circuit",x:-557.6,y:7.18,z:1183.30};
  var GROUND={kind:"road",x:-548.2,y:.27,z:1197.24};
  var DRAIN={kind:"road",x:-587.7,y:.41,z:1211.87};
  var STRIKES=Object.freeze([MAST,CIRCUIT,GROUND,DRAIN].map(Object.freeze));
  var BYSTANDER=Object.freeze({...point(-549.80,.27,1194.8,1.16),id:"lightning-squall-runner",name:"任小栅",profile:17});
  var LAMPS=[[-595.2,1184.42],[-581.8,1184.35],[-557.6,1183.30],[-544.7,1184.79]];
  var SITE=Object.freeze({...point(X,FLOOR,Z),name:"骑楼北街 · 雷雨灯站",strikes:STRIKES,
    cabin:CABIN,technician:TECH,terminal:TERMINAL,bystander:BYSTANDER,
    mast:MAST,circuit:CIRCUIT,entrance:point(-569.4,FLOOR,1184.36)});
  var SPAWNS=Object.freeze([OUTSIDE,CABIN]),MARKS=Object.freeze([OUTSIDE,CABIN]);
  var PASSAGES=Object.freeze([{id:"lightning-lantern-passage",name:"雷雨灯站沿街雨棚",kind:"walk",points:[
    [OUTSIDE.x,FLOOR,OUTSIDE.z],[-569.4,FLOOR,1187.05],[-569.4,FLOOR,1184.36],[CABIN.x,FLOOR,CABIN.z],
    [-565.3,FLOOR,1181.7],[TECH.x,FLOOR,TECH.z]
  ]}]);

  function insideCabin(p){
    return Boolean(p&&p.x>X-5.12&&p.x<X+5.12&&p.z>Z-3.29&&p.z<Z+3.86&&p.y>FLOOR-.2&&p.y<FLOOR+2.92);
  }
  function wardPad(b){
    b.part("brick-plinth",0,.148,1.89,12.02,.528,12.34,BASE,STONE);
    for(var i=0;i<11;i++){
      var x=(i-5)*1.06;
      b.part("walk-seam-"+i,x,.416,2.48,.027,.008,10.69,[.303,.324,.300],PAINT);
    }
    b.part("apron-lip",0,.344,8.12,12.02,.137,.23,BASE,STONE);
    for(var i=0;i<16;i++){
      var x=(i-7.5)*.55;
      b.part("drain-grate-"+i,x,.431,7.31,.039,.016,.29,[.24,.28,.27],{...STEEL,solid:false});
    }
    b.part("drain-bed",0,.414,7.31,8.78,.027,.31,DARK,{...STEEL,solid:false});
    for(var i=0;i<4;i++)
      b.part("threshold-dashes-"+i,-3.39,.421,4.56+i*.68,1.01,.01,.19,YELLOW,PAINT);
  }
  function serviceCabin(b){
    wardPad(b);
    b.part("cabin-rear-wall",0,1.91,-3.55,10.88,3.00,.41,BASE,BRICK);
    b.part("cabin-lower-west",-5.32,1.09,0,.33,1.36,6.98,BASE,BRICK);
    b.part("cabin-lower-east",5.32,1.09,0,.33,1.36,6.98,BASE,BRICK);
    for(var side of [-1,1]){
      var x=side*5.32;
      b.part("cabin-upper-"+side,x,2.95,0,.34,.73,6.98,BASE,BRICK);
      b.part("cabin-glazing-"+side,x,2.19,0,.066,.80,6.54,[.35,.478,.427],GLASS);
      for(var i=0;i<5;i++)
        b.part("glazing-post-"+side+"-"+i,x,2.225,(i-2)*1.63,.16,.90,.073,GREEN,STEEL);
      b.part("rain-post-"+side,x,2.01,3.61,.21,3.18,.21,GREEN,STEEL);
      b.beam("rain-hood-rake-"+side,[x,3.48,2.76],[x,3.66,4.74],.094,GREEN,STEEL);
      b.beam("gutter-side-"+side,[x,3.58,-3.88],[x,3.58,4.85],.136,GREEN,STEEL);
      b.beam("downpipe-"+side,[x+side*.12,3.62,-3.43],[x+side*.12,.52,-3.43],.107,GREEN,STEEL);
    }
    b.part("steel-canopy",0,3.64,.49,11.61,.18,9.13,GREEN,PANEL);
    b.part("roof-front-fascia",0,3.62,4.93,11.68,.37,.173,GREEN,STEEL);
    b.part("façade-sign-board",0,3.628,5.036,5.68,.27,.073,DARK,PANEL);
    b.text("façade-sign","ARCADE NIGHT SIGNALS",0,3.626,5.165,PALE,.157,{yaw:0,material:8});
    for(var i=0;i<4;i++)
      b.beam("cabin-roof-rib-"+i,[-5.31,3.50,i*1.66-1.69],[5.31,3.50,i*1.66-1.69],.102,GREEN,STEEL);
    b.part("counter-railing",1.46,.98,3.22,5.65,.07,.09,GREEN,STEEL);
    for(var i=0;i<3;i++)b.part("counter-post-"+i,i*2.70-1.25,.719,3.22,.09,.61,.09,GREEN,STEEL);
    b.part("backup-fluorescent-case",.83,3.32,1.24,2.62,.11,.24,DARK,PANEL);
    b.part("tool-rack",3.88,1.41,-2.73,1.35,1.88,.37,GREEN,PANEL);
    for(var i=0;i<3;i++){
      b.part("tool-rack-drawer-"+i,3.87,.86+i*.38,-2.505,1.21,.30,.08,BASE,PANEL);
      b.part("tool-rack-pull-"+i,3.88,.86+i*.38,-2.45,.32,.039,.045,DARK,STEEL);
    }
    terminal(b);
  }
  function terminal(b){
    var x=.70,z=.34;
    b.part("wood-desk-body",x,.909,z,2.04,1.01,.84,BASE,{material:26,wx:.71,wy:.41});
    b.part("desk-top",x,1.447,z,2.26,.093,1.01,[.371,.371,.29],{material:26});
    b.part("panel-housing",x,1.695,z-.28,1.65,.405,.395,GREEN,PANEL);
    b.part("lamp-meter-face",x,1.737,z-.060,1.50,.295,.045,DARK,GLASS);
    for(var i=0;i<4;i++){
      var x2=x+(i-1.5)*.35;
      b.part("terminal-switch-"+i,x2,1.531,z+.224,.112,.125,.062,GREEN,PANEL);
      b.part("meter-divider-"+i,x2+.175,1.733,z-.020,.015,.27,.031,DARK,STEEL);
    }
    b.part("inspection-label",x,1.387,z+.52,1.63,.14,.041,GREEN,PAINT);
    b.text("inspection-brand","CIRCUIT 14",x,1.39,z+.602,PALE,.09,{yaw:0});
    b.part("desk-clipboard",x+.77,1.503,z+.246,.31,.016,.33,[.77,.744,.591],PAINT);
    for(var i=0;i<5;i++)
      b.part("clipboard-row-"+i,x+.77,1.514,z+.153+i*.044,.213,.004,.008,[.44,.405,.321],PAINT);
    b.part("calibration-housing",x-3.77,1.88,-3.31,1.5,.86,.34,GREEN,PANEL);
    b.part("announcement-window",x-3.77,1.93,-3.10,1.32,.53,.08,DARK,GLASS);
    b.text("announcement-header","NIGHT TEST",x-3.77,2.212,-3.035,PALE,.099,{yaw:0});
    for(var side of [-1,1]){
      var x2=x-3.77+side*.529;
      b.cylinder("chime-cone-"+side,x2,2.77,-3.22,.242,.516,.217,GREEN,{...STEEL,pitch:Math.PI/2});
      b.cylinder("chime-rim-"+side,x2,2.77,-2.958,.242,.045,.219,DARK,{...STEEL,pitch:Math.PI/2});
      b.cylinder("chime-driver-"+side,x2,2.77,-2.915,.099,.041,.097,BASE,{...STEEL,pitch:Math.PI/2});
    }
  }
  function streetLamp(b,index){
    var mast=index===1,circuit=index===2;
    b.part("lamp-square-base",0,.22,0,.79,.435,.79,BASE,STONE);
    b.cylinder("lamp-base-jacket",0,.59,0,.235,.59,.229,GREEN,STEEL);
    b.cylinder("lamp-lower-mast",0,2.59,0,.094,3.74,.094,GREEN,STEEL);
    b.cylinder("lamp-upper-mast",0,5.21,0,.057,1.65,.057,GREEN,STEEL);
    var hand=[[0,5.90,0],[0,6.11,.49],[0,6.12,1.21]];
    for(var i=1;i<hand.length;i++)b.beam("lamp-arm-"+i,hand[i-1],hand[i],.103,GREEN,STEEL);
    b.part("lamp-neck",0,6.128,1.40,.39,.12,.73,GREEN,{...PANEL,pitch:.079});
    b.part("lamp-glass-bezel",0,6.051,1.46,.33,.044,.51,DARK,PANEL);
    if(mast||circuit){
      var top=mast?MAST.y:CIRCUIT.y;
      b.beam("lightning-conductor",[0,5.85,0],[0,top,0],.063,[.54,.49,.36],STEEL);
      for(var i=0;i<(mast?4:2);i++){
        var y=6.17+i*.39;
        b.cylinder("drive-ring-"+i,0,y,0,.11,.055,.11,[.50,.41,.272],STEEL);
      }
    }
    if(circuit){
      b.part("feeder-box",.76,.93,-.65,.91,1.38,.62,GREEN,PANEL);
      b.part("feeder-cover",.76,1.02,-.305,.83,.94,.059,BASE,PANEL);
      b.part("feeder-number",.76,1.10,-.264,.28,.151,.042,DARK,PAINT);
      b.text("feeder-label","14",.76,1.10,-.179,PALE,.083,{yaw:0});
      b.beam("service-conduit",[.79,1.64,-.65],[0,2.02,0],.074,GREEN,STEEL);
      for(var i=0;i<3;i++)
        b.part("cue-stripe-"+i,-.70,.423,.46+.37*i,.13,.025,.25,YELLOW,PAINT);
    }
  }
  function author(b){
    b.site("lightning-station","骑楼北街 · 雷雨灯站",X,Z,
      "雨棚、检修台、旧广播终端与街灯支路。",serviceCabin,{kind:"street-infrastructure"});
    for(var [i,[x,z]] of LAMPS.entries()){
      b.site("lightning-lamp-"+i,"骑楼北街支路灯",x,z,
        "带接地杆的街灯和电路接线箱。",function(b){streetLamp(b,i);},{kind:"street-furniture"});
    }
  }
  function light(b,id,x,y,z,on,tint,radius){
    b.part(id,x,y,z,.285,.030,.452,on?tint:[.16,.183,.175],{
      ...INDICATOR,material:on?6:22,emission:on?2.4:0,parameter:on?radius:0
    });
  }
  function facePower(b,index,on,animate){
    var x=.70+(index-1.5)*.35;
    b.part("diag-lens-"+index,x,1.748,.348,.119,.059,.037,on?(animate?BLUE:[.40,.70,.40]):[.22,.25,.17],
      {...INDICATOR,emission:on?.99:0});
    var bars=on?2+((index+1)%3):1;
    for(var i=0;i<bars;i++){
      var y=1.657+i*.031;
      b.part("diag-bar-"+index+"-"+i,x,y,.353,.117,.008,.018,on?[.32,.60,.49]:[.58,.262,.169],
        {...INDICATOR,emission:on?.78:.15});
    }
  }
  var TECH_PROFILE={...Actors.PROFILES[19],top:[.337,.462,.393],bottom:[.239,.271,.260],cloth:[3,2]};
  var REPAIR_PROFILE={...Actors.PROFILES[17],top:[.67,.487,.248],bottom:[.237,.26,.25],cloth:[1,2]};
  function draw(b,state,eye,time){
    var distance=Math.hypot(eye[0]-X,eye[2]-Z);
    if(distance>340)return {visiblePeople:0,people:0};
    var mode=state?.phase||"idle",repair=Math.max(0,Math.min(1,state?.repairProgress||0));
    var outage=mode==="outage"||mode==="repair";
    var backup=Boolean(state?.backup);
    for(var [i,[x,z]] of LAMPS.entries()){
      var restored=!outage||mode==="repair"&&repair>=.87+i*.035;
      b.site("lightning-live-lamp-"+i,"街灯支路状态",x,z,"",function(b){light(b,"lens",0,6.014,1.46,restored,WARM,23);});
    }
    if(distance<95)b.site("lightning-service-live","灯站检修台读数",X,Z,"",function(b){
      var emergency=backup&&outage;
      light(b,"canopy-tube",.83,3.256,1.24,!outage||emergency,emergency?BLUE:WARM,14);
      b.part("canopy-tube-chase",.83,3.266,1.24,2.42,.029,.075,!outage||emergency?(emergency?BLUE:WARM):DARK,
        {...INDICATOR,emission:!outage||emergency?1:0});
      for(var i=0;i<4;i++)facePower(b,i,!outage||repair>.87+i*.035||emergency&&i===0,emergency);
      var restored=mode==="clear"||mode==="idle"&&state?.faultAge>0;
      var message=restored?"DUCK XING":emergency?"BACKUP":outage?"NO LINE":"NIGHT OPS";
      b.text("announcement-state",message,-3.07,1.947,-2.985,restored?WARM:PALE,.097,{yaw:0});
      if(restored){
        var y=state?.reducedMotion?0:.015*Math.sin(time*2.6);
        b.ball("unexpected-duck-body",-3.18,1.764+y,-2.897,.089,.041,.024,YELLOW,INDICATOR);
        b.ball("unexpected-duck-head",-3.10,1.817+y,-2.887,.032,.034,.024,YELLOW,INDICATOR);
        b.part("unexpected-duck-beak",-3.071,1.816+y,-2.886,.032,.012,.022,RED,INDICATOR);
      }
    });
    if(distance>100)return {visiblePeople:0,people:outage?2:1};
    Actors.drawPerson(b,TECH.id,TECH,TECH_PROFILE,outage?"talk":"wait",time,0,distance,0);
    if(outage){
      var progress=Math.min(1,(state?.faultAge||0)/6.2);
      var stepping=progress<.67,walk=Math.min(1,progress/.67);
      var x=-553.4-walk*3.3,z=1184.47+(1-walk)*.79;
      var pose=point(x,FLOOR,z,-1.48),speed=stepping?1.18:0;
      if(!stepping){
        var reach=state?.reducedMotion?0:.045*Math.sin(time*2.4);
        pose.lookYaw=state?.reducedMotion?.29:Math.sin(time*1.8)*.32;
        pose.handTargets=[[-.205,1.23,.36],[.14,1.12+reach,.34]];
        b.site("lightning-field-probe","抢修员手持表笔",x,z,"",function(b){
          var tool=new Actors.Emitter(b,pose,"");
          tool.part("meter",[-.205,1.29,.375],[.124,.161,.045],YELLOW,PANEL);
          tool.part("meter-window",[-.205,1.32,.408],[.069,.045,.013],DARK,PAINT);
          tool.beam("test-probe",[.14,1.11+reach,.36],[.14,1.24+reach,.46],.035,RED,STEEL);
          tool.beam("probe-tip",[.14,1.24+reach,.46],[.14,1.26+reach,.49],.012,PALE,STEEL);
        });
      }
      Actors.drawPerson(b,"lightning-line-electrician",pose,REPAIR_PROFILE,stepping?"walk":"talk",time,speed,
        Math.hypot(eye[0]-x,eye[2]-z),walk*3.4);
      if(!stepping)b.site("lightning-field-kit","路边抢修器材",x-.58,z-.45,"",function(b){
        b.part("box",0,.556,0,.63,.28,.337,YELLOW,PANEL);
        b.beam("kit-handle",[-.14,.71,0],[.14,.71,0],.073,DARK,STEEL);
        b.cylinder("cable-loop",.43,.465,.08,.169,.10,.169,DARK,STEEL);
        b.part("probe-tag",.06,.735,.059,.095,.010,.134,PALE,PAINT);
      });
    }
    return {visiblePeople:outage?2:1,people:outage?2:1};
  }
  return Object.freeze({SITE:SITE,SPAWNS:SPAWNS,MARKS:MARKS,PASSAGES:PASSAGES,insideCabin:insideCabin,author:author,draw:draw});
});
