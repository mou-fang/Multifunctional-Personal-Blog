/* Two stops and a small exhibition off the existing Huacheng neighbourhood road. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-alley.js"):root.CityShuttleAlley);
  if(node)module.exports=api;
  if(root)root.CityShuttleBalloonBusSites=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors,Alley){
  "use strict";
  var ID="balloon-bus",ROUTE="flower-neighbours-1",VEHICLE=ROUTE+"-8";
  var STOPS=[
    {id:"lantern-shed",name:"彩灯工棚站",x:1570,z:1867.20,direction:1,curb:1559.96,berth:1561.67,merge:29,frontage:.410,landing:.445},
    {id:"glass-shelter",name:"花城艺术角站",x:1570,z:1734.30,direction:1,curb:1559.96,berth:1561.68,merge:29,frontage:.410,landing:.465}
  ];
  var WORK=[1551.78,.410,1865.16],ARTIST=[1550.80,.410,1726.83],RACK=[1549.26,1.077,1721.52];
  var DRIFT=[1554.83,3.739,1729.18],CATCH_FEET=[1554.42,.410,1729.42],CORD=1.94;
  var SPAWNS=[
    {id:ID+"-shed",name:"23路 · 彩灯工棚",x:1549.08,y:2.20,z:1861.72,yaw:2.45,pitch:-.075},
    {id:ID+"-board",name:"23路 · 长颈鹿折颈上车",x:1554.80,y:2.27,z:1858.82,yaw:2.28,pitch:.045},
    {id:ID+"-road",name:"23路 · 邻里路车窗",x:1553.31,y:3.13,z:1798.7,yaw:1.75,pitch:-.055},
    {id:ID+"-exit",name:"23路 · 玻璃亭下车",x:1553.5,y:2.32,z:1725.09,yaw:2.35,pitch:.025},
    {id:ID+"-catch",name:"23路 · 玻璃檐下接气球",x:1556,y:2.27,z:1733.75,yaw:-.34,pitch:.12},
    {id:ID+"-exhibit",name:"23路 · 艺术角的长颈鹿",x:1545.72,y:2.22,z:1719.07,yaw:2.13,pitch:.080}
  ];
  var WALKS=[
    {id:ID+"-workshop-footpath",points:[[1556.77,.41,1848.06],[1556.77,.41,1878.6]],speed:1.04,people:5,phase:.31,corridor:.64,spread:.49,profiles:[2,7,10,17,19]},
    {id:ID+"-gallery-sidewalk",points:[[1557.91,.41,1711.1],[1557.91,.41,1746.5]],speed:1.09,people:6,phase:.58,corridor:.61,spread:.46,profiles:[4,5,13,15,19,23]},
    {id:ID+"-gallery-lookout",points:[[1545.1,.41,1718.9],[1550.75,.41,1718.9],[1553.72,.41,1720.3]],speed:.87,people:2,phase:.56,corridor:.45,spread:.30,profiles:[0,16]}
  ];
  var OLD=[.49,.455,.369],BRICK=[.53,.400,.306],TIN=[.415,.476,.442],TEAL=[.303,.474,.455];
  var STEEL=[.432,.527,.486],BRASS=[.672,.538,.308],IVORY=[.729,.724,.623],DARK=[.260,.315,.281];
  var STONE={material:24,wx:.57,wy:.89},METAL={material:21,wx:.29,wy:.47},WOOD={material:26,wx:.19,wy:.48};
  var SHEET={material:22,wx:.21,wy:.38},GLASS={material:16};
  function slab(b,id,x0,x1,z0,z1,top,tint){
    b.part(id,(x0+x1)/2,top-.188,(z0+z1)/2,x1-x0,.376,z1-z0,tint,STONE);
  }
  function platform(b,stop){
    var x=stop.curb,z=stop.z-Actors.BOARDABLE.door,near=z-2.20,far=z+2.20;
    var low=stop.frontage,high=stop.landing,a=x-2.0,c=x-.75;
    slab(b,"raised-door-edge",c,x,near,far,high,IVORY);
    b.triangle("ramp-north",[[a,low,near],[a,low,far],[c,high,far]],IVORY,STONE);
    b.triangle("ramp-south",[[a,low,near],[c,high,far],[c,high,near]],IVORY,STONE);
    for(var i=0;i<9;i++){
      var s=near+.31+i*.477;
      b.part("tactile-"+i,x-.38,high+.014,s,.465,.022,.408,BRASS,{material:24,solid:false,wx:.12,wy:.14});
    }
    for(var sign of [-1,1]){
      b.part("bay-tip-"+sign,x+1.85,.282,stop.z+sign*6.18,3.14,.012,.10,IVORY,{material:24,solid:false});
    }
    for(var i=0;i<6;i++)b.part("bay-dash-"+i,x+3.34,.282,stop.z+(i-2.5)*1.91,.092,.012,.91,IVORY,{material:24,solid:false});
    var pole=x-1.01,poleZ=z-2.76;
    b.cylinder("stop-pole",pole,low+1.48,poleZ,.046,2.96,.046,STEEL,METAL);
    b.part("timetable",pole,low+1.33,poleZ,.073,.49,.405,IVORY,STONE);
    for(var i=0;i<6;i++)b.part("time-line-"+i,pole+.039,low+1.50-i*.060,poleZ-.019,.010,.013,.29,DARK,{material:21,solid:false});
    Alley.chineseSign(b,"stop-sign",pole+.075,low+2.67,poleZ,1.03,.59,Math.PI/2,stop===STOPS[0]?48:49,DARK,true);
  }
  function workbench(b){
    var x=1551.6,z=1866.84;
    b.part("bench-worktop",x,1.265,z,3.16,.101,.91,[.483,.347,.238],WOOD);
    for(var side of [-1,1]){
      b.part("bench-foot-"+side,x+side*1.37,.825,z,.104,.831,.716,TIN,METAL);
      b.part("bench-patch-"+side,x+side*.86,1.177,z+.421,1.12,.090,.098,OLD,WOOD);
    }
    b.part("foot-pump-base",x+.83,.463,z-.88,.525,.109,.292,DARK,METAL);
    b.beam("pump-cylinder",[x+.90,.51,z-.88],[x+.76,1.119,z-.795],.157,TEAL,METAL);
    b.beam("pump-grip",[x+.52,1.154,z-.79],[x+.98,1.154,z-.79],.062,BRICK,METAL);
    var hose=[[x+.88,.532,z-.72],[x+1.16,.471,z-.86],[x+1.32,.77,z-.824],[x+1.18,1.269,z-.20]];
    for(var i=1;i<hose.length;i++)b.beam("pump-hose-"+i,hose[i-1],hose[i],.033,DARK,METAL);
    for(var i=0;i<5;i++){
      var tint=[[.72,.425,.317],[.705,.546,.229],[.285,.484,.504],[.735,.651,.437],[.52,.60,.39]][i];
      var dx=x-.98+i*.257;
      b.cylinder("ribbon-spool-"+i,dx,1.367,z+.14,.087,.112,.092,tint,WOOD);
      b.cylinder("reel-flange-"+i,dx,1.418,z+.14,.103,.024,.108,OLD,METAL);
    }
    b.part("folded-decoration",x+.51,1.339,z+.04,.44,.047,.296,BRICK,SHEET);
    b.part("sketch-board",x-.81,1.345,z-.11,.665,.053,.411,IVORY,STONE);
    for(var i=0;i<6;i++){
      b.part("sketch-"+i,x-1.01+i*.085,1.378,z-.107,.032,.012,.245,BRASS,{material:21,solid:false});
    }
  }
  function shed(b,stop){
    slab(b,"workshop-foundation",1544.90,1557.28,1855.88,1874.90,.407,OLD);
    for(var z of [1857.2,1870.45]){
      b.beam("old-steel-post-"+z,[1548.28,.41,z],[1548.28,4.062,z],.146,TIN,METAL);
      b.beam("outer-steel-post-"+z,[1554.16,.41,z],[1554.16,3.991,z],.117,TIN,METAL);
      b.beam("old-knee-brace-"+z,[1548.31,3.51,z],[1549.54,4.01,z],.101,BRICK,METAL);
    }
    var west=1547.84,east=1554.97,mid=1863.82;
    b.part("rippled-main-cover",(west+east)/2,4.11,mid,east-west,.122,14.01,TIN,{material:22,wy:.149,roll:-.033});
    b.part("replacement-tin",1552.71,4.215,1867.56,4.31,.057,4.08,[.522,.497,.404],{material:22,wy:.216,roll:-.033});
    b.part("wooden-back-screen",1548.19,1.86,1865.28,.118,2.44,10.30,[.403,.348,.279],WOOD);
    b.part("shedstrip",1552.87,3.986,1865.30,.092,.072,3.80,IVORY,{material:6,emission:.79,solid:false});
    b.beam("drain-run",[1555.00,3.99,1856.8],[1555.00,3.95,1870.72],.102,BRICK,METAL);
    b.beam("patched-downpipe",[1554.22,.46,1870.45],[1554.22,3.95,1870.45],.109,TIN,METAL);
    Alley.chineseSign(b,"lantern-shop",1554.80,3.66,1866.18,3.06,.59,Math.PI/2,48,BRICK,true);
    workbench(b);
    platform(b,stop);
  }
  function gallery(b,stop){
    slab(b,"art-corner-ground",1544.42,1557.25,1716.96,1742.15,.410,[.61,.634,.586]);
    var x0=1547.39,x1=1556.34,split=1552.38,z0=1723.64,z1=1737.21;
    for(var x of [x0,x1])for(var z of [z0,z1]){
      b.part("stone-shoe-"+x+"-"+z,x,.494,z,.367,.164,.323,IVORY,STONE);
      b.beam("slender-standard-"+x+"-"+z,[x,.57,z],[x,4.18,z],.102,TEAL,METAL);
    }
    for(var i=0;i<5;i++){
      var a=z0+i*2.714,c=a+2.714-.052,top=4.493+(i%2)*.11;
      b.triangle("glass-west-a-"+i,[[x0,4.15,a],[x0,4.15,c],[split,top,c]],STEEL,GLASS);
      b.triangle("glass-west-b-"+i,[[x0,4.15,a],[split,top,c],[split,top,a]],STEEL,GLASS);
      b.triangle("glass-east-a-"+i,[[split,top,a],[split,top,c],[x1,4.18,c]],STEEL,GLASS);
      b.triangle("glass-east-b-"+i,[[split,top,a],[x1,4.18,c],[x1,4.18,a]],STEEL,GLASS);
      b.beam("ridge-fold-"+i,[x0,4.136,a],[split,top-.023,a],.072,TEAL,METAL);
      b.beam("eave-fold-"+i,[split,top-.023,a],[x1,4.161,a],.072,TEAL,METAL);
    }
    for(var x of [x0,x1]){
      b.beam("bronze-edge-"+x,[x,4.127,z0],[x,4.159,z1],.116,BRASS,METAL);
      b.beam("evening-strip-"+x,[x,4.064,z0+1.27],[x,4.064,z1-1.27],.053,IVORY,{material:6,emission:.41,solid:false});
    }
    var q=RACK;
    b.part("terrazzo-plinth",q[0],.555,q[2],2.33,.291,1.33,IVORY,STONE);
    var bottom=.696;
    for(var side of [-1,1]){
      b.beam("railing-mount-"+side,[q[0]+side*.87,bottom,q[2]],[q[0]+side*.87,q[1],q[2]],.074,BRASS,METAL);
      b.cylinder("rail-collar-"+side,q[0]+side*.86,bottom+.029,q[2],.104,.053,.105,TEAL,METAL);
    }
    b.beam("bundle-rail",[q[0]-.97,q[1],q[2]],[q[0]+.97,q[1],q[2]],.068,BRASS,METAL);
    b.part("exhibition-post",1547.68,1.47,1723.03,.108,1.93,.091,TEAL,METAL);
    Alley.chineseSign(b,"exhibition-card",1547.76,2.13,1723.03,.93,.57,Math.PI/2,49,TEAL,true);
    platform(b,stop);
  }
  function author(b){
    for(var i=0;i<STOPS.length;i++){
      var stop=STOPS[i],draw=i?gallery:shed;
      b.site(ID+"-"+stop.id,stop.name,0,0,"邻里路的公交站和可实际通行的候车平台",function(){draw(b,stop);},{kind:"bus-stop"});
    }
  }
  return Object.freeze({ID:ID,ROUTE:ROUTE,VEHICLE:VEHICLE,STOPS:STOPS,SPAWNS:SPAWNS,WALKS:WALKS,WORK:WORK,ARTIST:ARTIST,
    RACK:RACK,DRIFT:DRIFT,CATCH_FEET:CATCH_FEET,CORD:CORD,author:author});
});
