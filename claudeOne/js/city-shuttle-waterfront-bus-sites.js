/* Line 28 uses the south pavement of the existing wetland community road. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleWaterfrontBusSites=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";
  var ID="waterfront-bus",ROUTE="waterfront-1",NUMBER="28",ROAD_Z=2200,ROAD_FLOOR=.27,FOOTWAY_Z=2212.56;
  var FRONTAGE=.41,LANDING=.465,CURB_Z=2209.53,BERTH_Z=2207.8,YAW=-Math.PI/2;
  var FORWARD=Object.freeze([-1,0]),DOOR=Actors.BOARDABLE.door;
  function stop(id,name,word,x,older){
    return Object.freeze({id:id,name:name,word:word,x:x,z:ROAD_Z,direction:1,forward:FORWARD,yaw:YAW,
      berthZ:BERTH_Z,curbZ:CURB_Z,frontage:FRONTAGE,landing:LANDING,merge:34,older:older});
  }
  var STOPS=Object.freeze([
    stop("reed-frontage","湿地东岸站","EAST BANK",2318,false),
    stop("wetland-gate","湿地公园口站","WETLAND GATE",2119,true)
  ]);
  var SPAWNS=Object.freeze(STOPS.map(function(s){
    return Object.freeze({id:ID+"-"+s.id,name:"湿地社区路 · "+s.name,x:s.x-DOOR+.15,y:FRONTAGE,
      z:2212.09,yaw:-.32,pitch:-.10});
  }));
  var MARKS=Object.freeze(STOPS.map(function(s){
    return Object.freeze({id:ID+"-stop-"+s.id,name:s.name+" · "+NUMBER+" 路",x:s.x-DOOR,z:FOOTWAY_Z});
  }));
  var WALKS=Object.freeze([
    {id:ID+"-east-footway",points:[[2288,FRONTAGE,FOOTWAY_Z],[2308,FRONTAGE,FOOTWAY_Z],
      [2333,FRONTAGE,FOOTWAY_Z],[2351,FRONTAGE,FOOTWAY_Z]],people:4,speed:1.11,spread:.39,corridor:.68},
    {id:ID+"-park-gate",points:[[2108,FRONTAGE,2214.04],[2105,FRONTAGE,2214.22],
      [2101.58,FRONTAGE,2216.45],[2098.73,FRONTAGE,2222.6]],people:2,speed:.98,spread:.36,corridor:.63}
  ]);
  var DARK=[.152,.227,.222],IVORY=[.854,.838,.75],OCHRE=[.75,.552,.26];
  var STEEL={material:21,wx:.18,wy:.64},PAVE={material:24,wx:.72,wy:1.04},TIN={material:22,wx:.18,wy:.63};
  var WOOD={material:26,wx:.23,wy:.61},PAINT={material:24,solid:false};
  var COLORS={
    old:{steel:[.272,.377,.332],roof:[.42,.469,.361],wood:[.498,.353,.233],floor:[.467,.465,.405],panel:[.207,.354,.334]},
    new:{steel:[.206,.341,.326],roof:[.429,.546,.49],wood:[.526,.418,.294],floor:[.584,.601,.537],panel:[.158,.352,.322]}
  };
  function slab(b,id,x0,x1,z0,z1,top,tint){
    b.part(id,(x0+x1)/2,top-.182,(z0+z1)/2,x1-x0,.364,z1-z0,tint,PAVE);
  }
  function approach(b,x,tint){
    var z0=CURB_Z-ROAD_Z,z1=z0+.84,z2=z1+1.43;
    slab(b,"door-landing",x-2.35,x+2.35,z0,z1,LANDING,tint);
    var a=[x-2.35,LANDING,z1],c=[x+2.35,LANDING,z1];
    var d=[x+2.35,FRONTAGE,z2],e=[x-2.35,FRONTAGE,z2];
    b.triangle("door-ramp-a",[a,e,d],tint,PAVE);
    b.triangle("door-ramp-b",[a,d,c],tint,PAVE);
    for(var i=0;i<11;i++){
      var at=x-2.05+i*.41;
      b.part("tactile-pad-"+i,at,LANDING+.008,z0+.43,.395,.019,.48,OCHRE,PAINT);
      for(var row=0;row<3;row++)for(var column=0;column<3;column++){
        b.cylinder("tactile-"+i+"-"+row+"-"+column,at+(column-1)*.116,LANDING+.023,z0+.43+(row-1)*.132,
          .026,.012,.026,[.859,.663,.329],PAINT);
      }
    }
    var outside=BERTH_Z-ROAD_Z+1.31,inside=BERTH_Z-ROAD_Z-1.65;
    b.part("bay-curb-line",0,ROAD_FLOOR+.012,outside,13.6,.014,.105,OCHRE,PAINT);
    for(var side of [-1,1]){
      b.part("bay-end-"+side,side*6.75,ROAD_FLOOR+.012,(outside+inside)/2,.1,.014,outside-inside,OCHRE,PAINT);
    }
    for(var j=0;j<7;j++){
      b.part("bay-dash-"+j,(j-3)*1.93,ROAD_FLOOR+.012,inside,1.04,.014,.075,OCHRE,PAINT);
    }
  }
  function sit(b,tint,x,z){
    for(var i=0;i<5;i++)b.part("seat-slat-"+i,x,FRONTAGE+.452,z-i*.114,2.92,.07,.1,tint.wood,WOOD);
    for(var j=0;j<3;j++)b.part("back-slat-"+j,x,FRONTAGE+.647+j*.100,z+.047,2.92,.088,.069,tint.wood,WOOD);
    for(var side of [-1,1]){
      var foot=x+side*1.12;
      b.part("bench-shoe-"+side,foot,FRONTAGE+.03,z-.228,.20,.059,.58,DARK,STEEL);
      b.part("bench-leg-"+side,foot,FRONTAGE+.23,z-.155,.102,.406,.092,tint.steel,STEEL);
      b.beam("bench-back-stay-"+side,[foot,FRONTAGE+.33,z-.149],[foot,FRONTAGE+.89,z+.073],.101,tint.steel,STEEL);
      b.beam("bench-arm-"+side,[x+side*1.5,FRONTAGE+.659,z-.46],[x+side*1.5,FRONTAGE+.659,z+.043],.079,tint.steel,STEEL);
    }
  }
  function lineMap(b,s,x,z,tint){
    var y=FRONTAGE+1.55,face=z-.054;
    b.part("information-frame",x,y,z,1.61,1.12,.113,tint.steel,STEEL);
    b.part("information-sheet",x,y,face,1.49,1.01,.034,IVORY,PAINT);
    b.part("information-heading",x,y+.36,face-.024,1.442,.239,.024,tint.panel,PAINT);
    b.text("information-number",NUMBER,x+.433,y+.367,face-.043,IVORY,.181,{yaw:Math.PI});
    b.text("information-title","WETLAND",x-.18,y+.367,face-.043,IVORY,.079,{yaw:Math.PI});
    b.part("diagram-track",x,y+.09,face-.031,1.14,.028,.012,tint.panel,PAINT);
    for(var [i,station] of STOPS.entries()){
      var at=x+(i===0?.545:-.545),here=s.id===station.id;
      b.part("diagram-stop-"+i,at,y+.09,face-.043,here?.105:.064,here?.105:.064,.032,here?OCHRE:DARK,PAINT);
      b.text("diagram-name-"+i,i===0?"EAST BANK":"PARK GATE",x+(i===0?.40:-.40),y-.061,face-.047,DARK,.071,{yaw:Math.PI});
    }
    b.text("diagram-direction","WESTBOUND",x,y-.335,face-.043,tint.panel,.091,{yaw:Math.PI});
  }
  function shelter(b,s,tint,x){
    var z=15.28,roof=s.older?3.07:3.26,depth=3.13;
    slab(b,"shelter-apron",x-5.17,x+5.41,12.89,18.16,FRONTAGE+.004,tint.floor);
    b.part("canopy",x,roof,z,8.93,.117,depth,tint.roof,{...TIN,pitch:.052});
    for(var i=0;i<11;i++)b.part("roof-fold-"+i,x+(i-5)*.79,roof+.075,z,.028,.031,depth-.04,
      i%4===0?tint.steel:tint.roof,{...TIN,pitch:.052});
    b.beam("water-gutter",[x-4.54,roof-.055,z+1.56],[x+4.54,roof-.088,z+1.56],.123,tint.steel,STEEL);
    b.beam("rain-downspout",[x+4.20,roof-.15,z+1.51],[x+4.20,FRONTAGE+.26,z+1.51],.065,tint.steel,STEEL);
    b.part("drop-grate",x+4.2,FRONTAGE+.011,z+1.51,.29,.018,.30,DARK,PAINT);
    for(var side of [-1,1]){
      var pole=x+side*4.21;
      b.part("rear-stanchion-shoe-"+side,pole,FRONTAGE+.069,z+1.38,.288,.14,.265,tint.floor,PAVE);
      b.beam("rear-stanchion-"+side,[pole,FRONTAGE+.10,z+1.38],[pole,roof-.06,z+1.38],.131,tint.steel,STEEL);
      b.beam("signed-outrigger-"+side,[pole,roof-.68,z+1.38],[pole,roof-.073,z-1.44],.068,tint.steel,STEEL);
    }
    b.part("roof-fascia",x,roof-.134,z-1.49,8.72,.262,.082,tint.panel,STEEL);
    b.text("fascia-number",NUMBER,x+3.1,roof-.138,z-1.549,IVORY,.222,{yaw:Math.PI});
    b.text("fascia-name",s.word,x-.31,roof-.139,z-1.547,IVORY,.152,{yaw:Math.PI});
    b.part("shelter-light",x-.1,roof-.123,z-.26,2.3,.064,.105,[.89,.849,.694],
      {material:6,emission:1.36,parameter:6.2,solid:false,glyph:"-"});
    for(var k of [-1,1]){
      var at=x+k*2.078;
      if(s.older){
        b.part("back-panel-"+k,at,FRONTAGE+1.063,z+1.37,4.02,1.57,.104,tint.roof,
          {material:23,detail:2,wx:.19,wy:.16});
        b.part("back-patch-"+k,at+k*.88,FRONTAGE+.619,z+1.309,1.55,.51,.024,tint.steel,TIN);
      }else{
        b.part("laminated-back-"+k,at,FRONTAGE+1.244,z+1.37,4.04,1.693,.047,[.408,.564,.535],
          {material:16,emission:.045});
        for(var n=0;n<13;n++)b.part("glass-dot-"+k+"-"+n,at+(n-6)*.28,FRONTAGE+1.32,z+1.337,
          .058,.053,.016,IVORY,PAINT);
      }
      b.part("rear-base-beam-"+k,at,FRONTAGE+.397,z+1.37,4.116,.059,.102,tint.steel,STEEL);
      b.part("rear-top-beam-"+k,at,FRONTAGE+2.12,z+1.37,4.116,.058,.102,tint.steel,STEEL);
    }
    b.part("rear-division",x,FRONTAGE+1.258,z+1.37,.081,1.78,.122,tint.steel,STEEL);
    sit(b,tint,x-1.78,z+.91);
    lineMap(b,s,x+2.18,z+1.294,tint);
    b.part("bin-shell",x+4.76,FRONTAGE+.429,z+1.08,.453,.861,.442,tint.steel,STEEL);
    b.part("bin-mouth",x+4.76,FRONTAGE+.756,z+.847,.280,.11,.033,DARK,STEEL);
    b.part("pole-foundation",x+5.63,FRONTAGE+.018,13.72,.255,.032,.263,tint.floor,PAVE);
    b.cylinder("route-pole",x+5.63,FRONTAGE+1.377,13.72,.043,2.755,.043,tint.steel,STEEL);
    b.part("route-flag",x+5.63,FRONTAGE+2.36,13.72,1.06,.64,.078,tint.panel,STEEL);
    for(var faceSide of [-1,1]){
      b.text("flag-number-"+faceSide,NUMBER,x+5.63,FRONTAGE+2.365,13.72+faceSide*.053,IVORY,.256,
        {yaw:faceSide<0?Math.PI:0});
    }
  }
  function gateLink(b,s,tint){
    var start=-(s.x-2102.14);
    slab(b,"park-forecourt-link",start,-5.61,13.17,15.64,FRONTAGE+.002,tint.floor);
    slab(b,"park-forecourt-turn",start-.95,start+1.91,14.14,17.41,FRONTAGE+.002,tint.floor);
    for(var i=0;i<6;i++){
      b.part("walkway-joint-"+i,start+1.42+i*1.58,FRONTAGE+.01,14.19,.035,.014,1.62,DARK,PAINT);
    }
  }
  function author(b){
    for(var s of STOPS){
      var tint=s.older?COLORS.old:COLORS.new,x=-DOOR+3.75;
      b.site(ID+"-"+s.id,s.name,s.x,ROAD_Z,"28 路西行公交停靠。缘石停靠面设触感砖和缓坡，候车棚接湿地社区路南侧步道。",
        function(){
          approach(b,-DOOR,tint.floor);
          shelter(b,s,tint,x);
          if(s.older)gateLink(b,s,tint);
        },{kind:"bus-stop",bounds:[s.x-(s.older?20:8.5),s.x+8,2205.9,2218.8]});
    }
  }
  return Object.freeze({ID:ID,ROUTE:ROUTE,NUMBER:NUMBER,STOPS:STOPS,SPAWNS:SPAWNS,WALKS:WALKS,MARKS:MARKS,author:author});
});
