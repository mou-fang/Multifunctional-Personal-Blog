/* Two northbound stops on the existing Flower West Road. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleFlowerBusSites=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";
  var ID="flower-west-bus",ROUTE="flower-1",ROAD_X=825,ROAD_FLOOR=.27;
  var STOPS=[
    {id:"repair-lane",name:"补衣后巷站",word:"MEND LANE",x:ROAD_X,z:1787.70,direction:1,curb:816.11,berth:817.72,merge:39,
      landing:.446,frontage:.427,shelterX:810.56,shelterZ:1788.38,weathered:true},
    {id:"stone-quay",name:"石渠坊北口站",word:"STONE QUAY",x:ROAD_X,z:1678.30,direction:1,curb:815.15,berth:816.84,merge:30,
      landing:.482,frontage:.41,shelterX:810.96,shelterZ:1684.47,weathered:false}
  ];
  var SPAWNS=[
    {id:ID+"-repair",name:"花城西路 · 补衣后巷站",x:810.75,y:2.16,z:1779.55,yaw:2.30,pitch:-.040},
    {id:ID+"-quay",name:"花城西路 · 石渠坊北口站",x:810.81,y:2.29,z:1669.76,yaw:2.49,pitch:-.048},
    {id:ID+"-goods",name:"花城西路 · 石渠收货窗",x:814.20,y:2.23,z:1687.60,yaw:-2.31,pitch:-.21}
  ];
  var RIDE_SPAWN=Object.freeze({id:ID+"-ride",name:"花城西路 · 补衣后巷站 · 搭乘 17 路",
    x:STOPS[0].curb-1.70,y:.432,z:STOPS[0].z-Actors.BOARDABLE.door,yaw:Math.PI/2,pitch:-.08});
  function crewPoint(stop){return [stop.curb-1.55,stop.frontage,stop.z-Actors.BOARDABLE.door+2.62];}
  var crewStart=crewPoint(STOPS[0]);
  var DRIVE_SPAWN=Object.freeze({id:ID+"-drive",name:"花城西路 · 补衣后巷站 · 17 路驾驶交班",
    x:crewStart[0],y:crewStart[1],z:crewStart[2],yaw:1.25,pitch:-.13});
  var MARKS=Object.freeze(STOPS.map(function(stop){
    var [x,,z]=crewPoint(stop);
    return Object.freeze({id:ID+"-stop-"+stop.id,name:stop.name+" · 17 路",x:x,z:z});
  }));
  var TONES={
    old:{wall:[.395,.433,.394],frame:[.25,.328,.307],roof:[.385,.438,.403],seat:[.39,.303,.219],
      pavement:[.431,.426,.367],label:[.249,.365,.336]},
    new:{wall:[.51,.598,.559],frame:[.39,.492,.45],roof:[.512,.591,.536],seat:[.51,.367,.19],
      pavement:[.581,.607,.558],label:[.21,.372,.345]}
  };
  var STONE={material:24,wx:.55,wy:1.02,glyph:"."};
  var METAL={material:21,glyph:"|"},TIN={material:22,wx:.17,wy:.38,glyph:"/"};
  var GLASS={material:35,detail:.16,solid:false};
  var INK=[.112,.154,.142],IVORY=[.84,.858,.777],AMBER=[.741,.538,.25];
  function slab(b,id,x0,x1,z0,z1,top,tint,options){
    b.part(id,(x0+x1)/2,top-.20,(z0+z1)/2,x1-x0,.40,z1-z0,tint,options);
  }
  function grade(b,id,x0,x1,z0,z1,y0,y1,tint){
    var a=[x0,y0,z0],p=[x1,y1,z0],q=[x1,y1,z1],r=[x0,y0,z1];
    b.triangle(id+"-a",[a,r,q],tint,STONE);
    b.triangle(id+"-b",[a,q,p],tint,STONE);
  }
  function station(b,stop,tint){
    var door=stop.z-Actors.BOARDABLE.door,c=stop.curb,z=stop.shelterZ,x=stop.shelterX;
    if(!stop.weathered)slab(b,"shelter-foundation",809.12,815.04,1668.95,1692.65,.412,tint.pavement,STONE);
    slab(b,"door-edge",c-.77,c,door-2.30,door+2.28,stop.landing,tint.pavement,STONE);
    grade(b,"door-approach",c-2.03,c-.77,door-2.30,door+2.28,stop.frontage,stop.landing,tint.pavement);
    for(var k=0;k<11;k++){
      var mark=door-1.98+k*.39;
      b.part("rib-pad-"+k,c-.40,stop.landing+.012,mark,.405,.016,.365,AMBER,{material:21,glyph:"=",solid:false});
      for(var ridge=0;ridge<4;ridge++){
        b.part("rib-"+k+"-"+ridge,c-.40,stop.landing+.023,mark+(ridge-1.5)*.085,.339,.010,.032,[.81,.612,.284],
          {material:21,solid:false});
      }
    }
    var [crewX,crewY,crewZ]=crewPoint(stop);
    for(var side of [-1,1]){
      for(var end of [-1,1]){
        b.part("crew-box-long-"+side+"-"+end,crewX+side*.47,crewY+.012,crewZ+end*.36,.042,.012,.24,AMBER,{...METAL,solid:false});
        b.part("crew-box-short-"+side+"-"+end,crewX+side*.36,crewY+.012,crewZ+end*.47,.24,.012,.042,AMBER,{...METAL,solid:false});
      }
    }
    for(var i=0;i<3;i++){
      b.beam("crew-arrow-bar-"+i,[crewX-.13+i*.12,crewY+.015,crewZ-.18],
        [crewX+.005+i*.12,crewY+.015,crewZ-.055],.021,IVORY,{...METAL,solid:false});
      b.beam("crew-arrow-return-"+i,[crewX+.005+i*.12,crewY+.015,crewZ-.055],
        [crewX-.13+i*.12,crewY+.015,crewZ+.07],.021,IVORY,{...METAL,solid:false});
    }
    // The painted stopping box remains level with the traffic surface.
    var line=c+.27;
    for(var end of [-1,1]){
      b.part("bay-end-"+end,line+1.63,ROAD_FLOOR+.009,stop.z+end*6.2,3.33,.011,.098,AMBER,{material:24,solid:false});
    }
    b.part("bay-kerb-mark",line,ROAD_FLOOR+.009,stop.z,.089,.011,12.52,AMBER,{material:24,solid:false});
    for(var i=0;i<6;i++){
      b.part("bay-dash-"+i,line+3.26,ROAD_FLOOR+.009,stop.z+(i-2.5)*1.87,.091,.011,.89,AMBER,{material:24,solid:false});
    }
    var top=stop.weathered?2.93:3.16,base=stop.frontage;
    b.part("canopy-panel",x+.23,top,z,2.53,.116,7.21,tint.roof,Object.assign({roll:stop.weathered?.058:-.024},TIN));
    b.part("strip-light",x+.45,top-.098,z,.083,.092,2.30,[.86,.838,.675],
      {material:6,emission:1.21,parameter:6.2,solid:false,glyph:"-"});
    b.part("gutter",x+1.44,top-.064,z,.104,.105,7.32,tint.frame,METAL);
    for(var side of [-1,1]){
      var end=z+side*3.33;
      b.part("column-shoe-"+side,x-.72,base+.082,end,.252,.158,.24,tint.wall,STONE);
      b.beam("column-"+side,[x-.72,base+.16,end],[x-.72,top-.04,end],.103,tint.frame,METAL);
      b.beam("canopy-outrigger-"+side,[x-.72,top-.62,end],[x+1.14,top-.10,end],.091,tint.frame,METAL);
      b.beam("fastener-bar-"+side,[x-.91,top-.079,end],[x+1.43,top-.076,end],.08,tint.frame,METAL);
    }
    if(stop.weathered){
      b.part("replacement-sheet",x-.12,top+.077,z-.61,1.65,.035,2.56,[.48,.453,.358],Object.assign({roll:.058},TIN));
      b.part("patched-back-screen",x-.76,base+.88,z,.093,1.45,6.19,tint.wall,{material:23,wx:.24,wy:.15,detail:2,parameter:70.74});
      b.beam("drainpipe",[x-.71,base+.15,z+3.33],[x-.71,top,z+3.33],.062,tint.frame,METAL);
    }else{
      for(var j of [-1,1]){
        b.part("glass-back-"+j,x-.72,base+1.42,z+j*1.58,.04,1.89,3.06,[.40,.55,.53],GLASS);
        b.part("glass-guard-"+j,x-.718,base+.46,z+j*1.58,.11,.14,3.07,tint.frame,METAL);
      }
      b.part("glazing-mullion",x-.72,base+1.35,z,.096,2.59,.056,tint.frame,METAL);
    }
    for(var i=0;i<6;i++){
      b.part("bench-slat-"+i,x-.39+i*.063,base+.455,z-.15,.056,.068,2.53,tint.seat,{material:26,wx:.16,wy:.59});
    }
    for(var side of [-1,1]){
      b.part("seat-standard-"+side,x-.23,base+.215,z-.15+side*.99,.331,.42,.089,tint.frame,METAL);
    }
    var boardZ=door-1.96,pole=c-1.18;
    b.cylinder("stop-pole",pole,base+1.47,boardZ,.045,2.94,.045,tint.frame,METAL);
    b.part("route-board",pole,base+2.62,boardZ,.074,.70,1.17,tint.label,METAL);
    b.part("paper-timetable",pole,base+1.32,boardZ,.061,.49,.340,IVORY,{material:24,wx:.085,wy:.071});
    for(var side of [-1,1]){
      b.text("route-number-"+side,"17",pole+side*.088,base+2.73,boardZ,IVORY,.20,{yaw:side*Math.PI/2});
      b.text("stop-name-"+side,stop.word,pole+side*.087,base+2.46,boardZ,IVORY,.096,{yaw:side*Math.PI/2});
      for(var row=0;row<6;row++){
        b.part("schedule-holder-line-"+side+"-"+row,pole+side*.033,base+1.48-row*.064,boardZ,.010,.012,.261,INK,
          {material:21,solid:false});
      }
    }
  }
  var COUNTER={x:811.95,y:1.112,z:1689.71};
  function collectionWindow(b){
    var x=COUNTER.x,z=COUNTER.z;
    slab(b,"kiosk-sill-support",809.34,812.14,1688.45,1691.17,.411,TONES.new.pavement,STONE);
    b.part("counter-cabinet",x-.65,.735,z,1.33,.65,1.93,[.395,.477,.414],METAL);
    b.part("copper-counter-rail",x+.024,1.059,z,.044,.052,1.93,[.60,.45,.269],METAL);
    b.part("counter-tile-band",x+.025,.729,z,.042,.58,1.84,[.59,.627,.576],
      {material:41,wx:.219,wy:.148});
    b.part("counter-top",x-.31,COUNTER.y-.031,z,1.25,.062,1.98,[.547,.413,.253],{material:26});
    b.part("backwall",x-2.42,1.77,z,.12,2.72,2.26,[.561,.596,.545],{material:23,detail:2,wx:.21,wy:.14});
    b.part("front-beam",x-.24,2.89,z,.10,.113,2.169,TONES.new.frame,METAL);
    b.part("steel-hood",x-1.14,2.99,z,2.95,.12,2.40,TONES.new.roof,Object.assign({roll:.053},TIN));
    for(var end of [-1,1]){
      b.part("side-frame-"+end,x-.24,1.90,z+end*1.025,.072,2.04,.070,TONES.new.frame,METAL);
      b.part("window-cheek-"+end,x-.81,1.90,z+end*1.064,1.11,1.94,.04,[.39,.53,.49],GLASS);
    }
    b.part("pickup-sign-frame",x-.08,2.66,z,.039,.31,1.44,TONES.new.label,METAL);
    b.text("pickup-sign","PARCELS",x+.045,2.66,z,IVORY,.137,{yaw:Math.PI/2});
    for(var i=0;i<4;i++){
      b.part("receipt-stack-"+i,x-.22,COUNTER.y+.035+i*.008,z+.51+i*.015,.261,.022,.145,[.781,.739,.630],{material:24,solid:false});
    }
  }
  function author(b){
    for(var stop of STOPS){
      b.site(ID+"-"+stop.id,stop.name,0,0,"花城西路北行公交站，有候车棚、路缘、站牌和上车净空",function(){
        station(b,stop,stop.weathered?TONES.old:TONES.new);
        if(!stop.weathered)collectionWindow(b);
      },{kind:"bus-stop"});
    }
  }
  return Object.freeze({ID:ID,ROUTE:ROUTE,ROAD_X:ROAD_X,ROAD_FLOOR:ROAD_FLOOR,STOPS:STOPS,SPAWNS:SPAWNS,
    RIDE_SPAWN:RIDE_SPAWN,DRIVE_SPAWN:DRIVE_SPAWN,MARKS:MARKS,crewPoint:crewPoint,COUNTER:COUNTER,author:author});
});
