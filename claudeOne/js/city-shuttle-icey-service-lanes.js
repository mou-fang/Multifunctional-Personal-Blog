/* A working backstreet between Clip Alley and the east avenue. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-icey-service-frontage"):root.CityShuttleIceyServiceFrontage,
    node?require("./city-shuttle-streets"):root.CityShuttleStreets);
  if(node)module.exports=api;
  if(root)root.CityShuttleIceyServiceLanes=api;
})(typeof window!=="undefined"?window:globalThis,function(Frontage,Streets){
  "use strict";
  var ID="icey-service-lanes",NAME="艾希城 · 补帧巷",FLOOR=.427,DECK=3.21;
  var DISTRICT={id:ID,name:NAME,bounds:[-313.54,-282.64,-1039.06,-980.65]};
  var ARCADE={id:ID+"-arcade",x:-293.46,z:-1019.54,floor:FLOOR,yaw:-Math.PI*.5};
  var points=Frontage.points(ARCADE);
  var HOST={...points.attendant,id:ID+"-keeper",name:"许岑"};
  var STAND={...points.service,id:ID+"-umbrella",yaw:-Math.PI*.5};
  var STAFF=Object.freeze([
    {id:ID+"-tailor",x:-293.18,y:FLOOR,z:-1017.80,yaw:-Math.PI*.5,profile:11,mode:"vendor"},
    {id:ID+"-returns",x:-293.18,y:FLOOR,z:-1013.08,yaw:-Math.PI*.5,profile:21,mode:"vendor"}
  ]);
  var MARKS=Object.freeze([{id:ARCADE.id,name:"补帧巷修伞档",...points.entry}]);
  var INK=[.034,.066,.121],NAVY=[.119,.20,.334],BLUE=[.17,.349,.62],ICE=[.343,.678,.99],BONE=[.672,.764,.877],WHITE=[.88,.93,.985];
  var TILE={material:24,wx:.66,wy:.59}, WALL={material:21,wx:.34,wy:.29};
  var LIGHT={material:6,emission:.57,solid:false}, TRIM={material:21,solid:false};
  var laneX=-301.25,rearZ=-982.79,crossZ=-996.78;
  var UP={start:-312.25,end:-304.50},DOWN={start:-292.09,end:-284.07},WIDTH=2.36;
  var LOTS=[
    ["w1",-312.51,-304.15,-1035.71,-1026.55,5,BLUE,0,1],
    ["w2",-312.68,-304.05,-1024.04,-1013.39,7,BONE,0,2],
    ["w3",-312.37,-304.18,-1010.64,-1000.95,6,NAVY,0,3],
    ["w4",-312.58,-304.30,-994.68,-985.13,5,BLUE,0,4],
    ["e1",-298.11,-285.31,-1036.18,-1028.84,5,BONE,0,4],
    ["arcade",-296.57,-290.36,-1027.12,-1011.94,5,NAVY,3.24,1],
    ["e3",-297.69,-286.22,-1009.98,-1000.96,7,BLUE,0,2],
    ["e4",-297.70,-286.10,-994.53,-985.17,6,BONE,0,3]
  ];
  function p(x,z,y){return [x,y??FLOOR,z];}
  function walk(id,name,points,width,people){
    return {id:ID+"-"+id,name:name,points:points,width:width,type:"walk",people:people,speed:1.12,
      corridor:.63,laneOffset:.42,spread:.50,appendRoster:true};
  }
  var NORTH=walk("north","补帧巷北口",[
    p(laneX,-1038.15,.41),p(laneX,-1023.5),p(laneX,-1001.4),p(laneX,rearZ)
  ],3.58,8);
  var REAR=walk("rear","错帧里接补帧巷",[
    p(-327.66,rearZ),p(laneX,rearZ),p(-282.54,rearZ,.41)
  ],3.22,6);
  var ARCADE_WALK=walk("arcade","修伞与缝补骑楼",[
    p(-301.25,-1026.41),p(-297.45,-1026.41),p(-297.45,-1012.54),p(-301.25,-1012.54)
  ],2.25,3);
  var UPPER={...walk("upper","补帧巷二层天桥",[
    p(-313.02,-998.98),p(-312.85,crossZ),p(UP.start,crossZ),p(UP.end,crossZ,DECK),
    p(DOWN.start,crossZ,DECK),p(DOWN.end,crossZ),p(-283.4,crossZ,.41)
  ],WIDTH,4),corridor:.46,followTreads:true};
  var WALKS=Object.freeze([NORTH,REAR,ARCADE_WALK,UPPER]);
  var MAP_ROUTES=Object.freeze([NORTH,REAR,ARCADE_WALK,
    {...UPPER,type:"bridge",points:UPPER.points.slice(3,5)},
    {...UPPER,id:ID+"-west-stair",points:UPPER.points.slice(0,4)},
    {...UPPER,id:ID+"-east-stair",points:UPPER.points.slice(4)}
  ]);

  function shade(tint,k){return tint.map(function(c){return c*k;});}
  function slab(b,id,x1,x2,z1,z2,top,thickness,tint,options){
    b.part(id,(x1+x2)*.5,top-thickness*.5,(z1+z2)*.5,x2-x1,thickness,z2-z1,tint,options||TILE);
  }
  function lift(b,id,points,tint){
    for(var i=1;i<points.length;i++)b.beam(id+"-"+i,points[i-1],points[i],.052,tint,TRIM);
  }
  function pavement(b){
    slab(b,"main-foundation",-313.69,-282.65,-1038.17,-980.63,FLOOR,.57,[.24,.335,.457]);
    slab(b,"sloped-repair-front",-298.25,-297.68,-1026.55,-1012.34,FLOOR,.08,NAVY);
    for(var i=0;i<26;i++){
      var z=-1036.01+i*2.059;
      b.part("alley-joint-"+i,laneX,FLOOR+.015,z,3.72,.012,.039,INK,TRIM);
      if(i%3===0){
        b.part("grate-"+i,-303.37,FLOOR+.018,z,.288,.021,.723,NAVY,TRIM);
        for(var k=0;k<6;k++)b.part("grate-slot-"+i+"-"+k,-303.37,FLOOR+.032,z-.27+k*.108,.244,.007,.022,INK,TRIM);
      }
    }
    for(var side of [-1,1]){
      b.part("rear-conductors-"+side,-298.05,FLOOR+.020,rearZ+side*.92,28.64,.012,.078,ICE,LIGHT);
      b.part("alley-drain-"+side,laneX+side*1.75,FLOOR+.012,-1010.43,.098,.014,51.57,INK,TRIM);
    }
    b.part("rear-gate-head",-313.43,3.79,rearZ,.31,.49,3.97,NAVY,WALL);
    b.text("rear-gate-title","PATCH SERVICE",-313.63,3.80,rearZ,WHITE,.197,{yaw:-Math.PI*.5});
    b.part("north-gate-head",laneX,3.94,-1036.01,4.08,.47,.27,INK,WALL);
    b.text("north-gate-title","REPAIR LANE",laneX,3.96,-1036.19,WHITE,.219,{yaw:Math.PI});
  }
  function facade(b,id,x,z,yaw,width,base,storeys,tint,pattern){
    var sin=Math.sin(yaw),cos=Math.cos(yaw),n=Math.max(2,Math.floor(width/2.60)),pitch=width/n;
    function part(label,u,y,depth,w,h,d,t,option){
      b.part(id+"-"+label,x+u*cos+depth*sin,y,z-u*sin+depth*cos,w,h,d,t,{...option,yaw:yaw});
    }
    for(var row=0;row<storeys;row++){
      var y=base+1.53+row*2.53;
      part("band-"+row,0,y-.79,.185,width+.09,.16,.385,row%4===pattern%4?BLUE:shade(tint,.75),TRIM);
      for(var col=0;col<n;col++){
        var u=(col+.5)*pitch-width*.5,key=row+"-"+col,bright=(row*7+col*3+pattern)%9<3,w=Math.min(1.56,pitch*.71);
        if((row+pattern+col*3)%11===0){
          part("panel-"+key,u,y,.083,w+.16,1.43,.145,NAVY,TRIM);
          for(var i=0;i<4;i++)part("panel-slot-"+key+"-"+i,u,y-.37+i*.21,.167,w-.045,.032,.022,BLUE,TRIM);
          continue;
        }
        part("window-casing-"+key,u,y,.108,w+.19,1.49,.21,INK,TRIM);
        part("glazed-pane-"+key,u,y,.222,w,1.27,.027,bright?ICE:[.155,.26,.43],
          {material:1,solid:false,emission:bright?.38:.017,wx:.82,wy:1.25});
        part("mullion-"+key,u+(col%2?.12:-.16),y,.24,.039,1.25,.037,BONE,TRIM);
        if((row+col+pattern)%3===1){
          part("shutter-"+key,u-.40,y+.05,.275,.37,1.22,.069,bright?WHITE:BLUE,TRIM);
        }
        if((row*4+col*3+pattern)%13===0){
          part("rack-"+key,u,y-.52,.449,w+.18,.48,.54,NAVY,TRIM);
          part("rack-screen-"+key,u,y-.45,.739,w+.17,.33,.043,BONE,{material:10,wx:.12,wy:.12,detail:4,solid:false});
          part("compressor-"+key,u+.29,y-.43,.657,.51,.28,.26,shade(tint,.80),TRIM);
        }
      }
    }
  }
  function building(b,lot){
    var [id,x1,x2,z1,z2,floors,tint,stilt,pattern]=lot;
    var occupied=stilt||FLOOR,base=stilt||FLOOR+2.72;
    var split=floors-(pattern%2?2:1),shoulder=base+split*2.53,top=base+floors*2.53;
    var w=x2-x1,d=z2-z1,cx=(x1+x2)*.5,cz=(z1+z2)*.5;
    slab(b,id+"-lower-block",x1,x2,z1,z2,shoulder,shoulder-occupied,tint,WALL);
    slab(b,id+"-weathered-apron",x1-.10,x2+.13,z1-.15,z2+.12,shoulder+.13,.18,NAVY,WALL);
    if(!stilt){
      b.part(id+"-entry-sill",cx,1.62,z2+.076,Math.min(3.4,w*.71),2.31,.156,INK,TRIM);
      b.part(id+"-entry-awning",cx,2.89,z2+.34,Math.min(4.34,w*.84),.14,.790,BLUE,TRIM);
      b.part(id+"-entry-run",cx,2.83,z2+.695,Math.min(3.41,w*.75),.043,.052,ICE,LIGHT);
    }
    var ux1=x1+(pattern%2?.67:1.15),uz1=z1+.92,ux2=x2-.69,uz2=z2-(pattern<=2?1.36:.76);
    slab(b,id+"-stepback",ux1,ux2,uz1,uz2,top,top-shoulder,shade(tint,.86),WALL);
    slab(b,id+"-roof",ux1-.12,ux2+.12,uz1-.12,uz2+.12,top+.14,.19,NAVY,WALL);
    for(var side of [-1,1]){
      facade(b,id+"-alley-"+side,side<0?x1:x2,cz,side*Math.PI*.5,d,base,split,tint,pattern);
      facade(b,id+"-upper-"+side,side<0?ux1:ux2,(uz1+uz2)*.5,side*Math.PI*.5,uz2-uz1,shoulder,floors-split,shade(tint,.86),pattern);
    }
    facade(b,id+"-street",cx,z1,Math.PI,w,base,split,tint,pattern+1);
    if(pattern%2===1)facade(b,id+"-yard",cx,z2,0,w,base,split,tint,pattern+2);
    b.part(id+"-short-roof-room",(ux1+ux2)*.5+.42,top+.77,uz2-1.9,2.05,1.28,2.31,shade(tint,.74),WALL);
    b.part(id+"-roof-slope",(ux1+ux2)*.5+.42,top+1.455,uz2-1.9,2.24,.19,2.49,INK,{...WALL,pitch:.12});
    for(var i=0;i<3;i++){
      b.cylinder(id+"-extract-"+i,ux2-.57,top+.46,uz1+.84+i*.85,.273,.63,.284,NAVY,WALL);
      b.cylinder(id+"-extract-cap-"+i,ux2-.57,top+.811,uz1+.84+i*.85,.33,.095,.34,ICE,TRIM);
    }
    lift(b,id+"-pipe",[[x2+.19,1.12,z1+.55],[x2+.19,3.14,z1+.55],[x2+.19,3.47,z1+.86],[x2+.19,shoulder,z1+.86]],INK);
  }
  function rail(b,id,a,c){
    var d=c.map(function(value,i){return value-a[i];}),n=Math.ceil(Math.hypot(d[0],d[2])/1.35);
    for(var i=0;i<=n;i++){
      var t=i/n;
      b.part(id+"-upright-"+i,a[0]+d[0]*t,a[1]+d[1]*t+.48,a[2]+d[2]*t,.063,.96,.067,NAVY,WALL);
    }
    for(var h of [.31,.64,1.002])b.beam(id+"-bar-"+h,[a[0],a[1]+h,a[2]],[c[0],c[1]+h,c[2]],h>1?.074:.043,h>1?BONE:BLUE,WALL);
  }
  function stairs(b,id,from,to,up){
    var n=18,step=(to-from)/n;
    for(var i=0;i<n;i++){
      var h=FLOOR+(DECK-FLOOR)*(up?(i+1)/n:1-i/n);
      slab(b,id+"-tread-"+i,from+step*i,from+step*(i+1)+.012,crossZ-WIDTH*.5,crossZ+WIDTH*.5,h,.28,i%4?BONE:BLUE);
    }
    for(var side of [-1,1]){
      var z=crossZ+side*WIDTH*.5;
      rail(b,id+"-side-"+side,[from,up?FLOOR:DECK,z],[to,up?DECK:FLOOR,z]);
    }
  }
  function bridge(b){
    stairs(b,"west-stair",UP.start,UP.end,true);
    stairs(b,"east-stair",DOWN.start,DOWN.end,false);
    slab(b,"public-upper-deck",UP.end-.02,DOWN.start+.03,crossZ-WIDTH*.52,crossZ+WIDTH*.52,DECK,.31,NAVY);
    for(var side of [-1,1]){
      var edge=crossZ+side*WIDTH*.5;
      rail(b,"bridge-side-"+side,[UP.end,DECK,edge],[DOWN.start,DECK,edge]);
      var tileWidth=(DOWN.start-UP.end)/10;
      for(var i=0;i<10;i++){
        b.part("bridge-tile-"+side+"-"+i,UP.end+(i+.5)*tileWidth,DECK-.224,edge+side*.106,tileWidth-.035,.105,.106,i%3===0?WHITE:BLUE,TRIM);
      }
    }
    for(var x of [-304.12,-296.15,-292.46]){
      for(var side of [-1,1])b.part("bridge-pier-"+x+"-"+side,x,(DECK+.33)*.5,crossZ+side*1.09,.20,DECK-.33,.20,INK,WALL);
    }
  }
  function fixtures(b){
    for(var [i,z] of [-1031.8,-1019.4,-1008.2,-989.74].entries()){
      var run=[[-304.35,4.65,z],[-302.7,4.37,z+.09],[-300.84,4.31,z+.18],[-298.3,4.62,z+.21]];
      lift(b,"cable-"+i,run,INK);
      b.part("lane-lamp-"+i,-303.46,3.13,z+.49,.641,.141,.32,ICE,LIGHT);
      b.light("lane-wash-"+i,-303.42,3.02,z+.47,ICE,11,{emission:.71});
    }
    for(var [x,z] of [[-309.5,-984.60],[-297.4,-1000.0],[-286.41,-1025.69]]){
      for(var i=0;i<3;i++){
        b.part("sorter-"+x+"-"+i,x+i*.647,FLOOR+.38,z,.51,.74,.52,i%2?BLUE:INK,WALL);
        b.part("sorter-top-"+x+"-"+i,x+i*.647,FLOOR+.78,z,.527,.065,.527,BONE,TRIM);
      }
    }
  }
  function district(b){
    pavement(b);
    for(var lot of LOTS)building(b,lot);
    bridge(b);fixtures(b);
  }
  // The shop has its own site and remains in the base packet.
  function authorBlock(b,visit){
    var run;
    b.site(ID,NAME,0,0,"旧巷、东路和修伞骑楼由地面通路与可行走的二层连桥接在一起。",function(){
      run=Streets.blockRelief(b,ID,district,visit);
    },{kind:"neighborhood",district:ID,bounds:DISTRICT.bounds});
    return run;
  }
  function author(b){
    authorBlock(b);
    Frontage.author(b,ARCADE);
  }
  return Object.freeze({ID:ID,DISTRICT:DISTRICT,HOST:HOST,STAND:STAND,POINTS:points,FLOOR:FLOOR,STAFF:STAFF,
    MARKS:MARKS,WALKS:WALKS,MAP_ROUTES:MAP_ROUTES,author:author,authorBlock:authorBlock});
});
