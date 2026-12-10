/* The public camera and its print counter are actual structures beside the gallery entry. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-icey-arts"):root.CityShuttleIceyArts,
    node?require("./city-shuttle-icey-monument"):root.CityShuttleIceyMonument);
  if(node)module.exports=api;
  if(root)root.CityShuttleIceyPhotoSites=api;
})(typeof window!=="undefined"?window:globalThis,function(Arts,Monument){
  "use strict";

  var ID="icey-portrait-booth",NAME="返程照相亭",PLAZA=Arts.PLAZA;
  var INK=[.031,.057,.108],DEEP=[.072,.153,.296],COBALT=[.15,.343,.641],ICE=[.344,.681,.997],PALE=[.71,.836,.976],WHITE=[.902,.945,1];
  var METAL={material:21},SOLID_EDGE={material:21,wx:.44,wy:.29};
  var PAINT={material:21,solid:false},LIT={material:6,emission:.66,solid:false},GLASS={material:16,solid:false};
  var COUNTER={x:-480.63,z:-1038.10};
  var HOST=Object.freeze({id:ID+"-host",name:"周映",x:-480.60,y:PLAZA.y,z:-1037.07,yaw:0,
    zone:Object.freeze({x:-480.60,y:1.73,z:-1037.07})});
  var STAND=Object.freeze({id:ID+"-stand",x:-483.56,y:1.80,z:-1038.04,yaw:-.16,
    zone:Object.freeze({x:-483.34,y:1.67,z:-1037.43}),
    lamp:Object.freeze({x:-483.28,y:1.37,z:-1037.81})});
  var LENS=Object.freeze({x:-483.62,y:2.027,z:-1037.67});
  var SPAWN=Object.freeze({id:ID,name:"艾希城 · 创作广场 · "+NAME,x:-482.07,y:PLAZA.y,z:-1036.20,
    ...Monument.entranceView(-482.07,-1036.20,PLAZA)});

  function shot(x,y,z,lens,title,caption){
    var dx=x-LENS.x,dz=z-LENS.z,dy=y-LENS.y;
    var yaw=Math.atan2(dx,-dz),pitch=Math.atan2(dy,Math.hypot(dx,dz));
    return Object.freeze({state:Object.freeze([LENS.x,LENS.y,LENS.z,yaw,pitch,0]),lens:lens,title:title,caption:caption});
  }
  var SHOTS=Object.freeze({
    monument:shot(PLAZA.x+1.1,10.17,PLAZA.z+.6,1.06,"自由补丁像 · 全景","自由补丁像与创作广场"),
    portrait:shot(PLAZA.x,Monument.HEAD_LEVEL+.9,PLAZA.z,.183,"自由补丁像 · 肖像","冠冕下的老马克肖")
  });

  function sign(b){
    b.part("marquee-back",0,2.39,.46,1.96,.37,.083,INK,METAL);
    b.part("marquee-border",0,2.40,.507,1.91,.32,.018,COBALT,PAINT);
    b.part("marquee-face",0,2.40,.520,1.85,.258,.013,DEEP,PAINT);
    b.text("marquee-label","RETAKE STUDIO",0,2.405,.538,WHITE,.118);
    for(var side of [-1,1]){
      b.part("visor-band-"+side,side*.94,2.62,.029,.071,.057,1.10,ICE,LIT);
      b.part("canopy-band-"+side,side*.936,2.23,.541,.031,.074,.025,ICE,LIT);
    }
  }

  function printer(b){
    var x=.49,y=1.455,z=-.073;
    b.part("printer-riser",x,y-.145,z,.63,.074,.45,INK,METAL);
    b.part("printer",x,y,z,.56,.264,.337,COBALT,SOLID_EDGE);
    b.part("printer-cap",x,y+.149,z-.021,.51,.044,.291,PALE,PAINT);
    b.part("print-slot-plate",x,y-.021,z+.171,.387,.080,.021,DEEP,PAINT);
    b.part("print-slot",x,y-.019,z+.184,.349,.026,.018,INK,PAINT);
    b.part("printer-tray",x,y-.073,z+.244,.398,.032,.17,INK,METAL);
    b.part("printer-tray-rim",x,y-.044,z+.328,.409,.036,.022,COBALT,PAINT);
    b.part("printer-power",x-.18,y+.077,z+.176,.033,.024,.015,ICE,LIT);
    b.text("printer-label","PRINT",x+.05,y+.076,z+.187,PALE,.032);
    for(var i=0;i<6;i++){
      b.part("printer-vent-"+i,x-.169+i*.066,y+.16,z-.045,.025,.012,.086,INK,PAINT);
    }
  }

  function samplePrints(b){
    for(var i=0;i<4;i++){
      var x=-.79+i*.206,z=.255+(i%2)*.016,y=1.462,w=.176,h=.208;
      b.part("sample-slot-"+i,x,y-.097,z,.175,.043,.107,DEEP,METAL);
      b.part("sample-backing-"+i,x,y,z,.186,.213,.024,INK,PAINT);
      b.part("sample-paper-"+i,x,y+.002,z+.015,w,h,.016,WHITE,PAINT);
      b.part("sample-field-"+i,x,y+.022,z+.026,w-.022,h-.054,.012,PALE,PAINT);
      var a=[x-.046,y-.043,z+.039],top=[x-.023,y+.075,z+.039],c=[x+.043,y-.043,z+.039];
      b.triangle("sample-art-"+i,[a,top,c],i%2?COBALT:DEEP,PAINT);
      for(var line=0;line<2;line++){
        b.part("sample-caption-"+i+"-"+line,x-.02,y-.077+line*.014,z+.029,.101-line*.028,.004,.006,COBALT,PAINT);
      }
    }
    for(var row=0;row<2;row++)for(var column=0;column<4;column++){
      var x=-.768+column*.174,y=1.70+row*.222,z=-.312;
      b.part("wall-print-border-"+row+"-"+column,x,y,z,.154,.195,.023,PALE,PAINT);
      b.part("wall-print-"+row+"-"+column,x,y+.016,z+.016,.121,.128,.015,row?COBALT:DEEP,PAINT);
      b.beam("wall-print-stroke-"+row+"-"+column,[x-.033,y-.038,z+.028],[x+.024,y+.067,z+.028],.018,column%2?ICE:WHITE,PAINT);
    }
  }

  function booth(b){
    b.site(ID,NAME,COUNTER.x,COUNTER.z,"创作广场的照相和取片柜台，展示两种裁切的蓝白样张。",function(b){
      b.part("folding-plinth",0,.494,.010,1.99,.133,.792,INK,METAL);
      b.part("cabinet",0,.843,-.015,1.80,.638,.763,DEEP,SOLID_EDGE);
      for(var side of [-1,1]){
        b.part("cabinet-filler-"+side,side*.87,.852,.346,.091,.68,.088,INK,PAINT);
        b.part("cabinet-door-"+side,side*.447,.875,.391,.802,.551,.037,COBALT,SOLID_EDGE);
        b.part("cabinet-grip-"+side,side*.214,.962,.433,.15,.031,.047,PALE,METAL);
        b.part("upright-"+side,side*.88,1.84,-.31,.079,1.02,.081,INK,METAL);
        b.beam("canopy-brace-"+side,[side*.88,1.94,-.30],[side*.88,2.34,.33],.033,PALE,METAL);
        b.part("wing-"+side,side*.895,1.638,-.173,.048,.53,.278,DEEP,METAL);
        b.part("wing-print-"+side,side*.924,1.64,-.171,.016,.385,.203,ICE,PAINT);
      }
      b.part("countertop",0,1.219,.024,1.98,.103,.935,WHITE,SOLID_EDGE);
      b.part("counter-rubber-rim",0,1.193,.507,1.98,.062,.051,INK,PAINT);
      b.part("back-splash",0,1.674,-.384,1.70,.913,.074,DEEP,METAL);
      b.part("print-display-rail",-.5,1.574,-.325,.759,.028,.042,INK,METAL);
      for(var i=0;i<9;i++){
        b.part("canopy-"+i,(i-4)*.207,2.592,-.011,.206,.084,1.117,i%3===0?PALE:COBALT,{...METAL,pitch:.076});
      }
      sign(b);
      printer(b);
      samplePrints(b);
      b.part("service-pool",0,2.487,.101,1.10,.023,.081,PALE,LIT);
      b.light("shade-light",0,2.396,.09,ICE,5,{emission:.46});
    },{kind:"exhibit"});
  }

  function stand(b){
    b.site(STAND.id,"自由补丁像取景台",STAND.x,STAND.z,"广角与肖像从同一台脚架相机取景。",function(b){
      b.cylinder("mount-foot",0,.487,0,.181,.114,.181,INK,METAL);
      for(var i=0;i<3;i++){
        var a=.6+i*Math.PI*2/3,dx=Math.sin(a),dz=Math.cos(a);
        b.beam("strut-"+i,[dx*.07,.92,dz*.07],[dx*.238,.511,dz*.238],.0409,COBALT,METAL);
        b.part("anchor-"+i,dx*.239,.465,dz*.239,.087,.056,.088,PALE,METAL);
      }
      b.cylinder("column",0,1.04,0,.058,1.10,.058,DEEP,METAL);
      b.cylinder("lift-collar",0,1.485,0,.082,.124,.082,COBALT,METAL);
      b.part("mount-head",0,1.632,-.036,.26,.122,.275,INK,{...METAL,yaw:STAND.yaw});
      b.part("level-strip",0,1.687,.054,.081,.031,.027,PALE,LIT);
      b.part("controller-neck",.205,1.37,.168,.142,.069,.053,DEEP,METAL);
      b.part("controller-body",.28,1.37,.187,.156,.149,.091,INK,METAL);
      b.part("controller-face",.28,1.37,.227,.127,.121,.016,COBALT,PAINT);
      b.part("lamp-nest",.28,1.37,.244,.083,.085,.023,INK,PAINT);
      b.part("button-side",.335,1.37,.253,.027,.048,.016,PALE,PAINT);
      b.part("camera-body",.019,STAND.y,-.128,.358,.219,.245,INK,{...PAINT,yaw:STAND.yaw,pitch:-.54});
      b.part("camera-cap",.018,STAND.y+.118,-.169,.270,.032,.166,COBALT,{...PAINT,yaw:STAND.yaw,pitch:-.54});
      var forward=[-.137,.514,.846],origin=[0,STAND.y,0];
      function offset(d){return origin.map(function(v,i){return v+forward[i]*d;});}
      b.beam("focus-barrel",offset(-.127),offset(.35),.179,DEEP,PAINT);
      b.beam("zoom-ring",offset(.138),offset(.226),.193,COBALT,PAINT);
      b.beam("focus-ring",offset(.260),offset(.318),.191,INK,PAINT);
      b.beam("lens-rim",offset(.337),offset(.359),.165,PALE,PAINT);
      b.beam("lens-glass",offset(.359),offset(.367),.134,ICE,GLASS);
      b.part("viewfinder",.071,STAND.y+.028,-.252,.117,.071,.036,DEEP,{...PAINT,yaw:STAND.yaw,pitch:-.54});
      b.part("viewfinder-edge",.072,STAND.y+.027,-.274,.094,.050,.012,PALE,{...PAINT,yaw:STAND.yaw,pitch:-.54});
      b.part("mount-label",-.009,1.55,-.135,.148,.064,.018,COBALT,PAINT);
      b.text("mount-id","PHOTO",-.009,1.549,-.146,WHITE,.025,{yaw:Math.PI});
      for(var side of [-1,1]){
        b.part("floor-side-"+side,side*.442,PLAZA.y+.017,.724,.043,.018,.827,ICE,LIT);
        b.part("floor-end-"+side,0,PLAZA.y+.015,.724+side*.438,.92,.012,.045,PALE,PAINT);
      }
      for(var n=0;n<3;n++){
        b.part("queue-mark-"+n,.921+n*.63,PLAZA.y+.018,.841,.429,.017,.06,COBALT,PAINT);
      }
    },{kind:"exhibit"});
  }

  function author(b){booth(b);stand(b);}
  return Object.freeze({ID:ID,NAME:NAME,HOST:HOST,STAND:STAND,SHOTS:SHOTS,SPAWN:SPAWN,author:author});
});
