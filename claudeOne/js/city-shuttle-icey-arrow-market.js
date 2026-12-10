/* The cut-through from the performance plaza to Clip Alley doubles as a market. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-icey-arrow-stalls"):root.CityShuttleIceyArrowStalls,
    node?require("./city-shuttle-icey-arrow-swap"):root.CityShuttleIceyArrowSwap);
  if(node)module.exports=api;
  if(root)root.CityShuttleIceyArrowMarket=api;
})(typeof window!=="undefined"?window:globalThis,function(Stalls,Swap){
  "use strict";
  var ID="icey-arrow-market",NAME="艾希城 · 二手箭头市集",FLOOR=.427;
  var DISTRICT={id:ID,name:NAME,bounds:[-387.6,-366.35,-1037.10,-1013.65]};
  var STALLS={id:ID+"-stalls",name:"箭头修造与交换摊",x:-377.30,z:-1018.20,floor:FLOOR,yaw:Math.PI,district:ID};
  var stallPoints=Stalls.points(STALLS);
  var INK=[.032,.062,.107],INDIGO=[.107,.179,.296],COBALT=[.155,.324,.621],ICE=[.365,.659,.96],WHITE=[.868,.923,.981];
  var PAVING={material:24,wx:.69,wy:.54},ENAMEL={material:21},
    PAINT={material:21,solid:false},LIGHT={material:6,solid:false,emission:.41};
  var CROSS=-1027,FRONT=-1022.72,BACK=-1013.72;

  function point(x,z,y){return {x:x,y:y??FLOOR,z:z};}
  function walk(id,name,width,points,people){
    return {id:ID+"-"+id,name:name,width:width,points:points.map(function(p){return [p.x,p.y,p.z];}),
      people:people,type:"walk",speed:1.14,laneOffset:.35,corridor:.64,spread:.45,appendRoster:true};
  }
  var SPAWN={id:ID,name:NAME,...point(-380.46,-1028.31)};
  var SIGN={...point(-376.7,-1024.27,3.12),ground:FLOOR,yaw:Math.PI};
  var STAND={id:ID+"-lever",...point(-379.86,-1023.04,FLOOR+1.11),
    zone:point(-379.86,-1023.55,FLOOR+1.11),yaw:Math.PI,reach:1.47};
  var HOST={id:ID+"-dealer",name:"梁折",...point(-381.53,-1021.38),yaw:Math.PI,reach:1.71};
  var MARKS=[{id:ID+"-counter",name:"二手箭头市集",...stallPoints.entrance}];
  var WALK_IN=walk("west","从街演广场进入箭头市集",2.48,[
    point(-391.42,CROSS),point(-386.45,CROSS),point(-385.88,FRONT),point(-383.39,-1021.22)
  ],3);
  var WALK_EAST=walk("east","从错帧里走进市集",2.62,[
    point(-363.70,CROSS),point(-366.94,CROSS),point(-368.24,FRONT),point(-370.92,-1021.03)
  ],3);
  var WALK_ARCADE=walk("arcade","二手摊棚下过道",1.91,[
    stallPoints.aisleEast,stallPoints.aisle,stallPoints.aisleWest
  ],2);
  var WALK_NORTH=walk("north","科创生活横街接箭头市集",3.16,[
    point(-380.46,-1038.23,.41),point(-380.46,-1031.49),point(-380.46,CROSS)
  ],2);
  var WALKS=[WALK_IN,WALK_EAST,WALK_ARCADE,WALK_NORTH];
  var STAFF=[
    {id:ID+"-enamel-dealer",...stallPoints.sparesStaff,profile:11,mode:"vendor"},
    {id:ID+"-sign-picker",...point(-374.08,-1021.45),yaw:Math.PI*.2,profile:21,mode:"buy"}
  ];
  var ERRAND=Swap.create({ID:ID,HOST:HOST,STAND:STAND,SIGN:SIGN,VISITORS:[
    {id:ID+"-buyer-a",path:[point(-375.15,-1025.02),point(-379.16,-1025.10),point(-383.74,-1024.13),point(-384.33,-1022.18)],
      wrongPath:[point(-375.15,-1025.02),point(-373.49,-1026.62),point(-372.61,-1028.53),point(-371.90,-1029.67)]},
    {id:ID+"-buyer-b",path:[point(-374.07,-1024.46),point(-378.48,-1024.47),point(-382.22,-1024.31),point(-383.86,-1022.92)],
      wrongPath:[point(-374.07,-1024.46),point(-371.94,-1025.16),point(-370.93,-1027.52),point(-371.04,-1029.34)]}
  ]});

  function slab(b,id,x1,x2,z1,z2,tint){
    b.part(id,(x1+x2)*.5,FLOOR-.31,(z1+z2)*.5,x2-x1,.62,z2-z1,tint,PAVING);
  }
  function paving(b){
    slab(b,"sellers-court",-387.61,-366.31,-1025.28,-1013.66,[.248,.333,.472]);
    slab(b,"queue-apron",-387.61,-366.31,-1031.49,-1028.72,[.22,.30,.42]);
    slab(b,"north-walk",-382.04,-378.88,-1037.10,-1031.48,[.248,.333,.472]);
    for(var side of [-1,1]){
      b.part("threshold-stud-"+side,-377+side*8.25,FLOOR+.013,-1026.94,.108,.021,2.59,WHITE,PAINT);
      b.part("walk-margin-"+side,-380.46+side*1.36,FLOOR+.014,-1034.25,.095,.017,5.29,ICE,PAINT);
    }
    for(var x=-386.70,n=0;x<-366.75;x+=1.58,n++){
      b.part("service-course-"+n,x,FLOOR+.008,-1019.47,.027,.013,11.49,INDIGO,PAINT);
      b.part("handcart-inlay-"+n,x,FLOOR+.017,FRONT,.58,.013,.083,n%3===1?ICE:WHITE,LIGHT);
      if(n%3===0){
        b.part("grate-"+n,x,FLOOR+.019,-1024.37,.71,.026,.25,INDIGO,PAINT);
        for(var i=0;i<7;i++)b.part("grate-bar-"+n+"-"+i,x-.274+i*.092,FLOOR+.033,-1024.37,.026,.009,.218,INK,PAINT);
      }
    }
  }
  function backdrop(b){
    var x=-377.47;
    b.part("north-face-undercoat",x,5.36,BACK,19.91,9.87,.11,INDIGO,ENAMEL);
    b.part("base-recoat",x,1.38,BACK-.071,19.89,1.88,.078,INK,ENAMEL);
    b.part("top-flashing",x,10.35,BACK-.109,20.02,.145,.147,WHITE,ENAMEL);
    for(var i=0;i<10;i++){
      var u=x-8.96+i*1.993;
      b.part("rainscreen-"+i,u,6.16,BACK-.081,1.976,7.71,.059,i%3===0?INK:i%3===1?COBALT:INDIGO,
        {material:22,wx:.26,wy:.34,solid:false});
      b.part("panel-joint-"+i,u+.99,6.16,BACK-.113,.041,7.70,.023,INK,PAINT);
      if(i%3===2){
        b.part("vent-lining-"+i,u,8.92,BACK-.139,1.34,.92,.071,INK,ENAMEL);
        for(var row=0;row<6;row++)b.part("vent-slot-"+i+"-"+row,u,8.57+row*.139,BACK-.194,1.13,.037,.046,COBALT,PAINT);
      }
    }
    // Broad overlapping wedges read as sprayed paint even from the promenade.
    var z=BACK-.149,art=[
      [[-385.68,5.05],[-382.09,8.11],[-379.31,8.10],[-383.64,4.64],ICE],
      [[-382.99,5.13],[-378.02,9.16],[-376.38,7.87],[-380.07,4.86],WHITE],
      [[-379.10,4.74],[-375.47,7.78],[-376.45,8.71],[-372.32,8.09],ICE],
      [[-375.64,5.25],[-372.56,7.78],[-371.48,7.35],[-373.24,5.68],WHITE],
      [[-371.54,5.48],[-370.35,6.85],[-369.25,6.25],[-370.32,5.09],ICE]
    ];
    art.forEach(function(shape,i){
      var points=shape.slice(0,4).map(function(p){return [p[0],p[1],z];});
      b.triangle("paint-wedge-a-"+i,[points[0],points[1],points[2]],shape[4],PAINT);
      b.triangle("paint-wedge-b-"+i,[points[0],points[2],points[3]],shape[4],PAINT);
    });
    for(var x of [-386.83,-368.83]){
      b.beam("rain-pipe-"+x,[x,9.80,BACK-.26],[x,.73,BACK-.26],.095,INK,ENAMEL);
      b.beam("rain-elbow-"+x,[x,.73,BACK-.26],[x,.58,BACK-.52],.095,INDIGO,ENAMEL);
    }
  }
  function mirror(b){
    var x=-370.81,z=-1030.89;
    b.part("return-board-foot",x,FLOOR+.093,z,2.38,.186,.65,INK,ENAMEL);
    b.part("return-board-casing",x,FLOOR+1.24,z,2.22,2.34,.225,INDIGO,ENAMEL);
    b.part("return-board-face",x,FLOOR+1.18,z+.124,2.03,1.73,.06,COBALT,{material:16,solid:false});
    b.text("return-caption","YOU ARE HERE",x,FLOOR+2.20,z+.156,WHITE,.133);
    b.text("return-subtitle","STILL HERE",x,FLOOR+.39,z+.168,ICE,.128);
    b.beam("return-arrow-start",[x-.53,FLOOR+1.37,z+.187],[x,FLOOR+1.59,z+.187],.051,WHITE,LIGHT);
    b.beam("return-arrow-elbow",[x,FLOOR+1.59,z+.187],[x+.50,FLOOR+1.37,z+.187],.051,WHITE,LIGHT);
    b.beam("return-arrow-down",[x+.50,FLOOR+1.37,z+.187],[x+.21,FLOOR+1.10,z+.187],.051,WHITE,LIGHT);
    b.beam("return-arrow-tail",[x+.21,FLOOR+1.10,z+.187],[x+.18,FLOOR+1.31,z+.187],.051,WHITE,LIGHT);
    b.light("queue-lamp",x,FLOOR+2.63,z+.37,ICE,7,{emission:.57});
  }
  function author(b){
    b.site(ID,NAME,0,0,"旧路牌摊、可拨向的二手箭头和永远写着还在这儿的指示牌。",function(){
      paving(b);
      backdrop(b);
      mirror(b);
    },{kind:"market",district:ID,bounds:DISTRICT.bounds});
    Stalls.author(b,STALLS);
    ERRAND.author(b);
  }
  return Object.freeze({ID:ID,NAME:NAME,DISTRICT:DISTRICT,SPAWN:SPAWN,MARKS:MARKS,WALKS:WALKS,STAFF:STAFF,ERRAND:ERRAND,author:author});
});
