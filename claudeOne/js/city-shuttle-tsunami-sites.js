/* The cape's below-grade refuge and upper evacuation deck share one walkable approach. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-south-shore.js"):root.CityShuttleSouthShore);
  if(node)module.exports=api;
  if(root)root.CityShuttleTsunamiSites=api;
})(typeof window!=="undefined"?window:globalThis,function(Shore){
  "use strict";
  var CONCRETE=[.449,.478,.462],STONE=[.346,.388,.376],PAVING=[.485,.511,.466],WALL=[.59,.629,.567],
    DARK=[.213,.271,.277],STEEL=[.335,.409,.426],GREEN=[.181,.347,.301],YELLOW=[.802,.693,.391],
    IVORY=[.856,.862,.766],BLUE=[.246,.404,.516],TURF=[.255,.330,.237];
  var CEMENT={material:24,wx:.94,wy:.77},METAL={material:21,wx:.49,wy:.36},
    PLATE={material:23,wx:.55,wy:.12},GRASS={material:7,wx:1.6,wy:1.3};
  var FLOOR=19.95,PORCH=20.55,UPPER=33.99,ROOM={left:501.9,right:525.1,north:3026.2,south:3042.9};
  var FORK={x:514,y:PORCH,z:3050.5};
  var LOWER={id:"underground",name:"地下防护室",x:514,y:FLOOR,z:3034};
  var HIGH={id:"high",name:"高处应急平台",x:532.1,y:UPPER,z:3048.5};
  var CONSOLE={id:"tsunami-cctv",name:"海岸监控台",x:514,y:FLOOR,z:3030.8};
  var LANE_A=529.25,LANE_B=532.1,STAIR_NORTH=3038.1,STAIR_SOUTH=3044.95;
  var FLIGHT_RISE=3.36,STAIR_WIDTH=2.48,HIGH_EDGES={left:526.7,right:537.75,north:3045.7,south:3053.1};
  var APPROACH=[
    [514,6.79,3167],[514,7.05,3164],[514,8.36,3151],[514,9.94,3136],
    [514,11.52,3121],[514,13.10,3106],[514,14.68,3091],[514,16.26,3076],
    [514,17.84,3061],[514,19.55,3055],[514,PORCH,3051.3],[514,PORCH,3049.4],[514,PORCH,3044.88]
  ];
  var CAMERAS=Object.freeze([
    {id:"tsunami-cam-shore",name:"01 · 海堤步道",x:510.8,y:21.85,z:3118.8,yaw:3.03,pitch:-.123},
    {id:"tsunami-cam-underground",name:"02 · 防护室外",x:505.9,y:26.4,z:3044.5,yaw:3.035,pitch:-.171},
    {id:"tsunami-cam-upper",name:"03 · 高处平台",x:535.5,y:36.4,z:3052.55,yaw:3.40,pitch:-.22}
  ]);
  var SPAWNS=Object.freeze([
    {id:"tsunami-watch-cape",name:"望潮岬 · 海堤避难口",x:514,y:7.05,z:3164,yaw:0,pitch:-.048},
    {id:"tsunami-underground-entry",name:"望潮岬 · 地下防护室",x:514,y:FLOOR,z:3038.1,yaw:0,pitch:-.035},
    {id:"tsunami-high-refuge",name:"望潮岬 · 高处应急平台",x:532.1,y:UPPER,z:3048.5,yaw:Math.PI,pitch:-.16}
  ]);
  var RESIDENTS={
    approach:APPROACH.slice(0,-1),
    shelter:[[514,PORCH,3049.4],[514,PORCH,3044.88],[514,20.4,3043.8],[514,20.10,3042.3],
      [514,FLOOR,3040.65],[514,FLOOR,3036.0],[516.5,FLOOR,3034.0]],
    high:[[514,PORCH,3049.4],[524.7,PORCH,3049.4],[LANE_A,PORCH,3048.9],[LANE_A,PORCH,STAIR_SOUTH],
      [LANE_A,23.91,STAIR_NORTH],[LANE_A,23.91,3036.4],[LANE_B,23.91,3036.4],[LANE_B,23.91,STAIR_NORTH],
      [LANE_B,27.27,STAIR_SOUTH],[LANE_B,27.27,3046.05],[LANE_A,27.27,3046.05],[LANE_A,27.27,STAIR_SOUTH],
      [LANE_A,30.63,STAIR_NORTH],[LANE_A,30.63,3036.4],[LANE_B,30.63,3036.4],[LANE_B,30.63,STAIR_NORTH],
      [LANE_B,UPPER,STAIR_SOUTH],[LANE_B,UPPER,3048.6]],
    shelterSlots:[[517.3,FLOOR,3032.4],[517.3,FLOOR,3033.5],[518.5,FLOOR,3032.7],
      [519.5,FLOOR,3032.4],[518.7,FLOOR,3034.4],[521.3,FLOOR,3033.2]],
    highSlots:[[533.05,UPPER,3050.6],[534.65,UPPER,3050.45],[531.85,UPPER,3051.75]],
    entranceStaff:[519.35,PORCH,3049.7,Math.PI],roomStaff:[520.3,FLOOR,3034.5,-Math.PI/2],
    towerStaff:[535.6,UPPER,3049.1,-Math.PI/2]
  };
  var SITE=Object.freeze({id:SPAWNS[0].id,name:"望潮岬 · 岩坡避难设施",x:514,y:7.05,z:3164,
    underground:LOWER,high:HIGH,console:CONSOLE,fork:FORK,residents:RESIDENTS});
  var PASSAGES=Object.freeze([
    {id:"tsunami-evacuation-approach",name:"海堤疏散通道",kind:"walk",points:APPROACH},
    {id:"tsunami-evacuation-room",name:"地下防护室入口",kind:"walk",points:RESIDENTS.shelter},
    {id:"tsunami-evacuation-tower",name:"应急平台折梯",kind:"walk",points:RESIDENTS.high}
  ]);
  function safeZone(player){
    if(!player||!Number.isFinite(player.y))return null;
    var {x,y,z}=player;
    if(x>ROOM.left+.48&&x<ROOM.right-.48&&z>ROOM.north+.5&&z<3041.28&&y>FLOOR-.24&&y<FLOOR+1.1)return LOWER;
    if(x>HIGH_EDGES.left+.18&&x<HIGH_EDGES.right-.18&&z>HIGH_EDGES.north&&z<HIGH_EDGES.south-.2&&
      y>UPPER-.27&&y<UPPER+1.8)return HIGH;
    return null;
  }
  function tri(b,id,a,c,d,tint,opts){
    var turn=(c[0]-a[0])*(d[2]-a[2])-(c[2]-a[2])*(d[0]-a[0]);
    b.triangle(id,turn>=0?[a,c,d]:[a,d,c],tint,opts);
  }
  function quad(b,id,a,c,d,e,tint,opts){
    tri(b,id+"-a",a,c,d,tint,opts);tri(b,id+"-b",a,d,e,tint,opts);
  }
  function plate(b,id,x0,x1,z0,z1,y,depth,tint=PAVING){
    b.part(id,(x0+x1)/2,y-depth/2,(z0+z1)/2,x1-x0,depth,z1-z0,tint,CEMENT);
  }
  function rail(b,id,from,to){
    var length=Math.hypot(to[0]-from[0],to[2]-from[2]),count=Math.max(1,Math.ceil(length/2.8));
    for(var j=0;j<=count;j++){
      var f=j/count,x=from[0]+(to[0]-from[0])*f,y=from[1]+(to[1]-from[1])*f,z=from[2]+(to[2]-from[2])*f;
      b.cylinder(id+"-post-"+j,x,y+.535,z,.049,1.07,.049,STEEL,METAL);
    }
    for(var [name,ht,size] of [["hand",1.07,.072],["knee",.55,.046]]){
      b.beam(id+"-"+name,[from[0],from[1]+ht,from[2]],[to[0],to[1]+ht,to[2]],size,STEEL,METAL);
    }
  }
  function chevron(b,id,x,y,z,turn=1){
    var tail=z+turn*.48,tip=z-turn*.55;
    b.beam(id+"-left",[x-.45,y,tail],[x,y,tip],.11,YELLOW,{...PLATE,solid:false});
    b.beam(id+"-right",[x+.45,y,tail],[x,y,tip],.11,YELLOW,{...PLATE,solid:false});
  }
  function directionBoard(b,id,x,y,z,title,tail){
    for(var side of [-1,1])
      b.part(id+"-post-"+side,x+side*.96,y+1.14,z,.12,2.28,.14,STEEL,METAL);
    b.part(id+"-plate",x,y+2.0,z,2.4,.63,.15,GREEN,METAL);
    b.text(id+"-text",title,x,y+2.09,z+.135,IVORY,.145,{});
    b.text(id+"-tail",tail,x,y+1.87,z+.133,YELLOW,.107,{});
  }
  function cameraPole(b,id,view,height){
    var foot=view.y-height;
    b.part(id+"-socket",view.x,foot+.12,view.z+.27,.39,.24,.39,STONE,CEMENT);
    b.cylinder(id+"-mast",view.x,foot+height*.5,view.z+.27,.064,height,.064,STEEL,METAL);
    b.part(id+"-junction",view.x,foot+.84,view.z+.21,.25,.34,.19,DARK,METAL);
    b.beam(id+"-arm",[view.x,view.y+.22,view.z+.27],[view.x,view.y+.22,view.z+.71],.073,DARK,METAL);
    b.part(id+"-housing",view.x,view.y+.09,view.z+.34,.25,.23,.64,IVORY,METAL);
    b.part(id+"-hood",view.x,view.y+.22,view.z+.39,.34,.064,.69,STEEL,METAL);
    b.part(id+"-lens",view.x,view.y+.08,view.z+.675,.15,.12,.05,DARK,METAL);
  }
  function approach(b){
    b.site("tsunami-cape-approach","海堤疏散通道",0,0,"沿岬坡向上，可通往岩覆防护室和折返登高梯。",function(){
      var half=2.62;
      for(var i=0;i<APPROACH.length-1;i++){
        var from=APPROACH[i],to=APPROACH[i+1],a=[from[0]-half,from[1],from[2]],c=[from[0]+half,from[1],from[2]],
          d=[to[0]+half,to[1],to[2]],e=[to[0]-half,to[1],to[2]];
        quad(b,"paved-incline-"+i,a,c,d,e,PAVING,CEMENT);
        for(var side of [-1,1]){
          var x=from[0]+side*(half-.05);
          b.beam("edge-channel-"+i+"-"+side,[x,from[1]-.12,from[2]],[x,to[1]-.12,to[2]],.16,STONE,CEMENT);
          if(i%2===0&&i<10)rail(b,"spine-rail-"+i+"-"+side,[x,from[1],from[2]],[x,to[1],to[2]]);
          for(var u of [.28,.72]){
            var z=from[2]+(to[2]-from[2])*u,y=from[1]+(to[1]-from[1])*u,under=Shore.heightAt(x,z);
            var rise=y-under;
            if(Number.isFinite(rise)&&rise>.19)
              b.part("spine-pier-"+i+"-"+side+"-"+u,x,under+rise*.48,z,.53,rise+.06,.57,CONCRETE,CEMENT);
          }
        }
        if(i>0)chevron(b,"grade-marker-"+i,514,from[1]+.035,from[2]-.22);
      }
      plate(b,"fork-apron",511.35,531.1,3047.88,3051.15,PORCH,.31);
      plate(b,"stair-base-approach",527.86,530.65,3044.8,3049.95,PORCH,.26);
      for(var x of [514,519.5,526.5,530.6]){
        var foothill=Shore.heightAt(x,3050.8);
        if(Number.isFinite(foothill)&&foothill<PORCH-.3)
          b.part("fork-pier-"+x,x,(foothill+PORCH)*.5,3050.8,.45,PORCH-foothill,.48,STONE,CEMENT);
      }
      rail(b,"fork-seaward",[517.15,PORCH,3051.06],[530.93,PORCH,3051.06]);
      rail(b,"fork-inland",[517.15,PORCH,3047.98],[526.67,PORCH,3047.98]);
      directionBoard(b,"lower-direction",511.4,7.61,3158.45,"REFUGE","UPHILL");
      directionBoard(b,"fork-left",509.95,PORCH,3047.8,"B1 REFUGE","LOWER DOOR");
      directionBoard(b,"fork-right",522.95,PORCH,3047.8,"HIGH DECK","STAIRS");
      for(var i=0;i<6;i++)
        b.part("yellow-fork-guide-"+i,517.9+i*1.74,PORCH+.009,3050.11,.91,.018,.095,YELLOW,{...PLATE,solid:false});
      var view=CAMERAS[0],foot=Shore.heightAt(view.x,view.z);
      cameraPole(b,"coast-camera",view,view.y-foot);
      for(var side of [-1,1]){
        b.beam("camera-stay-"+side,[view.x-.64,foot+.18,view.z+.27+side*.91],
          [view.x,view.y-3.5,view.z+.27],.075,STEEL,METAL);
      }
    },{kind:"walk"});
  }
  function fixture(b,id,x,z,lamp){
    b.part(id+"-shell",x,23.18,z,1.44,.13,.33,STEEL,METAL);
    b.part(id+"-diffuser",x,23.095,z,1.30,.055,.23,IVORY,{material:6,emission:1.25,solid:false});
    if(lamp)b.light(id+"-light",x,22.97,z,[.80,.90,.78],9);
  }
  function consoleDesk(b){
    b.part("console-desk",514,20.91,3028.9,5.63,.15,1.17,DARK,METAL);
    for(var side of [-1,1]){
      b.part("desk-leg-"+side,514+side*2.47,20.42,3028.81,.22,.94,.95,STEEL,METAL);
      b.part("desk-rail-"+side,514,20.66,3028.9+side*.42,4.84,.12,.10,STEEL,METAL);
    }
    for(var i=0;i<3;i++){
      var x=512.28+i*1.72;
      b.part("monitor-shell-"+i,x,21.66,3028.64,1.59,.97,.18,DARK,METAL);
      b.part("monitor-stand-"+i,x,21.18,3028.7,.15,.41,.14,STEEL,METAL);
      b.part("monitor-face-"+i,x,21.67,3028.744,1.45,.81,.022,i===1?BLUE:GREEN,
        {material:6,emission:.27,detail:1,solid:false});
      for(var j=0;j<4;j++)
        b.part("monitor-line-"+i+"-"+j,x,21.40+j*.18,3028.758,1.34,.012,.010,IVORY,
          {material:6,emission:.13,solid:false});
      b.text("monitor-channel-"+i,"0"+(i+1),x-.48,21.93,3028.78,IVORY,.078,{});
      b.part("monitor-led-"+i,x+.59,21.22,3028.749,.038,.038,.03,i===0?YELLOW:IVORY,
        {material:6,emission:1.3,solid:false});
    }
    b.part("console-keyboard",514,21.045,3029.24,.81,.067,.30,DARK,METAL);
    for(var col=0;col<10;col++)for(var row=0;row<3;row++)
      b.part("key-"+col+"-"+row,513.66+col*.075,21.086,3029.15+row*.072,.049,.012,.049,STEEL,
        {...METAL,solid:false});
    b.part("headphone-case",515.77,21.095,3029.12,.32,.19,.27,YELLOW,METAL);
    b.part("cctv-plaque",514,22.69,3026.55,2.87,.45,.11,GREEN,METAL);
    b.text("cctv-label","COAST CCTV",514,22.70,3026.67,IVORY,.165,{});
  }
  function bench(b,id,x,z,length){
    b.part(id+"-seat",x,20.49,z,length,.17,.54,BLUE,METAL);
    b.part(id+"-back",x,20.9,z-.245,length,.64,.086,BLUE,METAL);
    for(var side of [-1,1])b.part(id+"-leg-"+side,x+side*(length*.39),20.22,z,.12,.54,.38,STEEL,METAL);
  }
  function berth(b,id,x,z,supplies){
    var bounds=[x-1.5,x+1.5,z-.58,z+.58];
    for(var side of [-1,1])for(var edge of [-1,1])
      b.part(id+"-upright-"+side+"-"+edge,x+side*1.4,21.22,z+edge*.51,.087,2.53,.087,STEEL,METAL);
    for(var story=0;story<3;story++){
      var y=20.43+story*.66;
      plate(b,id+"-shelf-"+story,...bounds,y,.079,STEEL);
      for(var slot=0;slot<3;slot++){
        var tint=supplies?GREEN:BLUE,w=.59,h=.25+(slot+story)%3*.082,at=x+(slot-1)*.86;
        b.part(id+"-case-"+story+"-"+slot,at,y+h*.5,z,w,h,.72,tint,METAL);
        b.part(id+"-catch-"+story+"-"+slot,at,y+h*.56,z+.378,.18,.041,.03,YELLOW,{...METAL,solid:false});
      }
    }
  }
  function entrance(b){
    var steps=4,run=.69;
    for(var i=0;i<steps;i++){
      var y=PORCH-(i+1)*.15,z=3044.88-(i+.5)*run;
      plate(b,"entry-step-"+i,511.74,516.26,z-run*.5-.013,z+run*.5+.015,y,.22,CONCRETE);
      b.part("entry-tread-mark-"+i,514,y+.008,z+run*.5-.068,4.44,.016,.065,YELLOW,{...PLATE,solid:false});
    }
    plate(b,"entry-sill",511.74,516.26,3041.32,3042.15,FLOOR,.25,CONCRETE);
    b.part("door-left-lining",511.84,21.655,3042.46,.22,3.42,1.35,DARK,METAL);
    b.part("door-right-lining",516.16,21.655,3042.46,.22,3.42,1.35,DARK,METAL);
    b.part("door-head-lining",514,23.30,3042.46,4.30,.22,1.35,DARK,METAL);
    b.part("portal-label",514,23.84,3043.01,4.7,.63,.17,GREEN,METAL);
    b.text("portal-text","B1    COAST REFUGE",514,23.83,3043.16,IVORY,.165,{});
    for(var side of [-1,1]){
      var x=514+side*2.14;
      b.beam("portal-handrail-"+side,[x,21.37,3044.72],[x,20.92,3041.85],.066,STEEL,METAL);
      b.part("portal-pilot-"+side,514+side*2.42,22.85,3042.98,.13,.22,.13,YELLOW,
        {material:6,emission:1.75,solid:false});
    }
  }
  function bunker(b){
    b.site("tsunami-cape-bunker","地下防护室",0,0,"进入护墙后沿短梯降到岩覆混凝土室，后墙设海岸监控台。",function(){
      plate(b,"refuge-floor",ROOM.left,ROOM.right,ROOM.north,3041.68,FLOOR,.47);
      plate(b,"refuge-roof",ROOM.left-.38,ROOM.right+.34,ROOM.north-.37,ROOM.south+.32,24.0,.54,STONE);
      var h=3.86,mid=FLOOR+h*.5,width=ROOM.right-ROOM.left,depth=ROOM.south-ROOM.north;
      b.part("refuge-west-wall",ROOM.left+.31,mid,(ROOM.north+ROOM.south)*.5,.62,h,depth,WALL,CEMENT);
      b.part("refuge-east-wall",ROOM.right-.31,mid,(ROOM.north+ROOM.south)*.5,.62,h,depth,WALL,CEMENT);
      b.part("refuge-north-wall",(ROOM.left+ROOM.right)*.5,mid,ROOM.north+.30,width,h,.60,WALL,CEMENT);
      b.part("entrance-west",(ROOM.left+511.79)*.5,mid,ROOM.south-.37,511.79-ROOM.left,h,.74,CONCRETE,CEMENT);
      b.part("entrance-east",(516.21+ROOM.right)*.5,mid,ROOM.south-.37,ROOM.right-516.21,h,.74,CONCRETE,CEMENT);
      entrance(b);
      var levels=[
        {y:24.0,points:[[501.55,3025.85],[525.43,3025.85],[525.43,3043.03],[501.55,3043.03]]},
        {y:25.55,points:[[503.6,3027.5],[524.1,3027.8],[523.45,3041.8],[504.2,3041.5]]},
        {y:26.23,points:[[504.85,3029.7],[522.39,3029.7],[521.72,3040.3],[505.65,3039.65]]}
      ];
      b.loft("coastal-rock-overburden",levels,TURF,{...GRASS,caps:false});
      quad(b,"coastal-roof-turf",...[...levels[2].points].map(p=>[p[0],26.23,p[1]]),TURF,GRASS);
      for(var side of [-1,1]){
        var x=side<0?502.28:524.72;
        b.beam("interior-handrail-"+side,[x,21.03,3027.17],[x,21.03,3041.65],.066,STEEL,METAL);
        b.beam("interior-conduit-"+side,[x,22.92,3027],[x,22.92,3041.48],.10,DARK,METAL);
        for(var j=0;j<4;j++){
          var z=3027.7+j*3.98;
          b.part("conduit-junction-"+side+"-"+j,x,22.91,z,.17,.18,.23,STEEL,METAL);
          b.part("wall-datum-"+side+"-"+j,x,20.47,z,.043,.073,3.99,GREEN,{...METAL,solid:false});
        }
      }
      fixture(b,"aisle-light",514,3040.08,true);fixture(b,"room-light-west",508.7,3034.2,true);
      fixture(b,"room-light-center",514,3034.2,true);fixture(b,"room-light-east",519.2,3034.2,true);
      fixture(b,"cctv-light",514,3029.1,true);
      bench(b,"west-waiting-bench-1",507.03,3036.2,4.15);
      bench(b,"west-waiting-bench-2",507.03,3033.8,4.15);
      bench(b,"east-waiting-bench",520.35,3036.35,3.6);
      berth(b,"water-cases",505.2,3027.65,true);berth(b,"blanket-cases",522.0,3027.65,false);
      b.part("vent-grille",523.5,22.64,3026.558,1.82,.6,.087,STEEL,{material:22,wx:.086,wy:.12});
      for(var i=0;i<3;i++)
        b.cylinder("vent-pipe-"+i,521.8+i*.29,24.76,3029.68,.087,1.54,.087,DARK,METAL);
      b.part("first-aid-case",522.9,21.31,3030.92,.57,.66,.22,IVORY,METAL);
      b.part("first-aid-cross-h",522.9,21.31,3031.05,.32,.082,.047,GREEN,{...PLATE,solid:false});
      b.part("first-aid-cross-v",522.9,21.31,3031.051,.082,.32,.048,GREEN,{...PLATE,solid:false});
      consoleDesk(b);
      b.text("inside-exit-label","EXIT",514,23.18,3042.14,IVORY,.17,{yaw:Math.PI});
      var under=Shore.heightAt(CAMERAS[1].x,CAMERAS[1].z);
      if(Number.isFinite(under))cameraPole(b,"bunker-camera",CAMERAS[1],CAMERAS[1].y-under);
    },{kind:"landmark"});
  }
  function flight(b,index,cx,north,base){
    var begin=north?STAIR_SOUTH:STAIR_NORTH,end=north?STAIR_NORTH:STAIR_SOUTH,n=21,z0=begin;
    var quarter=(end-begin)/n;
    for(var i=0;i<n;i++){
      var z1=begin+(i+1)*quarter,z=(z0+z1)*.5,y=base+(i+1)*FLIGHT_RISE/n;
      b.part("stair-tread-"+index+"-"+i,cx,y-.125,z,STAIR_WIDTH,.25,Math.abs(quarter)+.016,PAVING,CEMENT);
      b.part("stair-nosing-"+index+"-"+i,cx,y+.009,z0+quarter*.13,STAIR_WIDTH-.11,.018,.048,
        YELLOW,{...PLATE,solid:false});
      z0=z1;
    }
    for(var side of [-1,1]){
      var x=cx+side*(STAIR_WIDTH*.5-.02);
      b.beam("stair-stringer-"+index+"-"+side,[x,base-.29,begin],[x,base+FLIGHT_RISE-.29,end],.21,STEEL,METAL);
      rail(b,"stair-hand-"+index+"-"+side,[x,base,begin],[x,base+FLIGHT_RISE,end]);
    }
  }
  function tower(b){
    b.site("tsunami-cape-high","高处应急平台",0,0,"沿四段折返楼梯，走到高于海堤的开阔平台。",function(){
      var left=LANE_A-STAIR_WIDTH*.5-.02,right=LANE_B+STAIR_WIDTH*.5+.02;
      for(var i=0;i<4;i++){
        var north=i%2===0,cx=north?LANE_A:LANE_B,base=PORCH+i*FLIGHT_RISE,top=base+FLIGHT_RISE;
        flight(b,i,cx,north,base);
        if(i===3)continue;
        var z0=north?3035.05:STAIR_SOUTH-.018,z1=north?STAIR_NORTH+.016:3047.15;
        plate(b,"stair-landing-"+i,left,right,z0,z1,top,.25,CONCRETE);
        rail(b,"stair-landing-end-"+i,[left,top,north?z0+.02:z1-.02],[right,top,north?z0+.02:z1-.02]);
        for(var side of [-1,1]){
          var x=side<0?left:right;
          rail(b,"stair-landing-side-"+i+"-"+side,[x,top,z0+.018],[x,top,z1-.018]);
        }
        b.part("stair-landing-number-"+i,LANE_A+.7,top+1.39,north?z0+.03:z1-.03,.62,.33,.11,BLUE,METAL);
        b.text("stair-flight-number-"+i,String(i+1),LANE_A+.7,top+1.39,north?z0+.132:z1-.14,
          IVORY,.176,{yaw:north?0:Math.PI});
      }
      plate(b,"high-south-deck",HIGH_EDGES.left,HIGH_EDGES.right,STAIR_SOUTH-.016,HIGH_EDGES.south,UPPER,.38);
      rail(b,"high-edge-south",[HIGH_EDGES.left+.08,UPPER,HIGH_EDGES.south-.10],
        [HIGH_EDGES.right-.07,UPPER,HIGH_EDGES.south-.10]);
      rail(b,"high-edge-east",[HIGH_EDGES.right-.07,UPPER,STAIR_SOUTH],
        [HIGH_EDGES.right-.07,UPPER,HIGH_EDGES.south-.10]);
      rail(b,"high-edge-west",[HIGH_EDGES.left+.08,UPPER,STAIR_SOUTH],
        [HIGH_EDGES.left+.08,UPPER,HIGH_EDGES.south-.10]);
      rail(b,"high-edge-inland-west",[HIGH_EDGES.left+.08,UPPER,STAIR_SOUTH+.06],[LANE_B-1.30,UPPER,STAIR_SOUTH+.06]);
      rail(b,"high-edge-inland-east",[LANE_B+1.30,UPPER,STAIR_SOUTH+.06],
        [HIGH_EDGES.right-.07,UPPER,STAIR_SOUTH+.06]);
      for(var x of [left-.14,right+.14,537.10])for(var z of [3035.62,3045.21,3052.12]){
        if(x>535&&z<3044)continue;
        var ground=Shore.heightAt(x,z),y0=Number.isFinite(ground)?ground-.19:16.8;
        var top=z<3037?31.82:z<3047&&x<535?33.68:UPPER-.11;
        b.part("tower-foot-"+x+"-"+z,x,y0+.39,z,.95,.82,.94,CONCRETE,CEMENT);
        b.part("tower-column-"+x+"-"+z,x,(y0+top)*.5,z,.38,top-y0,.38,STEEL,METAL);
      }
      for(var side of [left-.14,right+.14])for(var step=0;step<3;step++){
        var y=20.44+step*4.35;
        b.beam("tower-brace-"+side+"-"+step,[side,y,3035.62],[side,y+4.35,3045.21],.18,STEEL,METAL);
      }
      for(var at of [523.8,526.9,536.7]){
        if(at<526.6)continue;
        b.part("upper-tactile-"+at,at,UPPER+.01,3050.55,.8,.018,.19,YELLOW,{...PLATE,solid:false});
      }
      directionBoard(b,"high-position-board",536.36,UPPER,3048.1,"ASSEMBLY","STAIR 04");
      cameraPole(b,"upper-camera",CAMERAS[2],CAMERAS[2].y-UPPER);
      b.part("deck-bench",528.18,UPPER+.48,3051.94,2.16,.15,.54,GREEN,METAL);
      b.part("deck-bench-foot",528.18,UPPER+.23,3051.94,1.76,.47,.37,STEEL,METAL);
    },{kind:"landmark"});
  }
  function author(b){approach(b);bunker(b);tower(b);}
  return Object.freeze({SITE:SITE,SPAWNS:SPAWNS,CAMERAS:CAMERAS,PASSAGES:PASSAGES,safeZone:safeZone,author:author});
});
