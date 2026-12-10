/* Flower West Road frontage, curb cuts and the flock's route share one survey. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-streets"):root.CityShuttleStreets);
  if(node)module.exports=api;
  if(root)root.CityShuttleGooseSites=api;
})(typeof window!=="undefined"?window:globalThis,function(Streets){
  "use strict";
  var ID="flower-goose-crossing",CROSS=Streets.GOOSE_CROSSING,X=CROSS.x,Z=CROSS.z;
  var HOST={id:ID+"-keeper",name:"许婶",x:X-17.65,y:.53,z:Z+5.78,yaw:1.22};
  var BUCKET={id:ID+"-feed",x:X-16.25,y:1.135,z:Z+6.75};
  var EAST={id:ID+"-lookout",name:"梁叔",x:X+17.45,y:.405,z:Z-3.65,yaw:-.63};
  var RALLY={id:ID+"-rattle",x:X+16.28,y:1.23,z:Z+1.50};
  var SPAWN=Object.freeze({id:ID,name:"石渠坊 · 花城西路鹅群路口",x:X-16.05,y:.53,z:Z+5.55,yaw:-Math.PI*.5,pitch:.025});
  var ROUTE=[
    [X-20.1,.53,Z+2.12],[X-16.62,.34,Z+1.15],[X-14.42,.34,Z+.31],[X-12.26,.395,Z],
    [X-9.85,.27,Z],[X+9.85,.27,Z],[X+12.26,.395,Z],[X+16.05,.405,Z],
    [X+20.05,.405,Z+1.77],[X+23.3,.405,Z+3.18]
  ];
  var WALKS=Object.freeze([
    {id:ID+"-west-walk",appendRoster:true,people:6,speed:1.10,spread:.44,corridor:.72,laneOffset:.42,profiles:[7,21,3,6,16,0],
      points:[[X-12.25,.41,Z-29],[X-12.25,.395,Z],[X-12.25,.41,Z+29]]},
    {id:ID+"-east-walk",appendRoster:true,people:6,speed:1.17,spread:.46,corridor:.74,laneOffset:.46,profiles:[4,16,19,13,23,3],
      points:[[X+12.25,.41,Z-29],[X+12.25,.395,Z],[X+12.25,.41,Z+29]]}
  ]);
  var MAP_WALKS=WALKS.map(function(w){return {points:w.points,type:"walk",width:3.75};}).concat(
    {points:ROUTE.slice(3,7),type:"walk",width:CROSS.span});
  var SCRUB=[.32,.34,.25],OLD_GREEN=[.21,.31,.27],RUST=[.40,.22,.13],PAINT=[.77,.755,.65],NEW=[.47,.495,.46];
  var SIGNAL_OFFSET=13.58;
  var METAL={material:21,wx:.21,wy:.22},PAVING={material:2,wx:.48,wy:.42},MARK={solid:false,material:6,emission:.065};

  function ramp(b,id,x1,x2,y1,y2,z,depth){
    var width=x2-x1,roll=Math.atan2(y2-y1,width);
    b.part(id,(x1+x2)*.5,(y1+y2)*.5-.075,z||0,Math.hypot(width,y2-y1)+.03,.15,depth||CROSS.span,
      [ .43,.435,.385],{...PAVING,roll:roll});
  }
  function marker(b,id,x,z){
    b.part(id+"-socket",x,.49,z,.47,.19,.49,"stone",PAVING);
    b.cylinder(id+"-post",x,1.42,z,.049,2.08,.049,OLD_GREEN,METAL);
    b.part(id+"-plate",x,2.31,z,.70,.54,.065,[.84,.64,.286],{...METAL,yaw:Math.PI/2});
    b.text(id+"-lettering","GEESE",x+.046,2.31,z,OLD_GREEN,.108,{yaw:Math.PI/2});
    b.part(id+"-hood",x,1.73,z,.24,.29,.25,[.096,.131,.128],METAL);
  }
  function paving(b){
    ramp(b,"west-curb-landing",-13.98,-11.0,.353,.403);
    ramp(b,"west-curb-ramp",-11.01,-9.85,.403,.274);
    ramp(b,"east-curb-ramp",9.85,11.01,.274,.403);
    ramp(b,"east-curb-landing",11.0,13.96,.403,.403);
    b.part("east-infilled-verge",19,.282,.49,10.18,.246,16.34,NEW,PAVING);
    for(var side of [-1,1]){
      for(var row of [-1,1])b.part("tactile-band-"+side+"-"+row,side*11.24,.416,row*1.22,.43,.035,2.42,[.74,.58,.28],
        {...PAVING,material:24,wx:.14,wy:.15,solid:false});
      b.part("stop-bar-"+side,side*4.81,.274,-side*CROSS.stop,9.48,.007,.32,PAINT,MARK);
    }
    for(var i=0;i<16;i++){
      b.part("zebra-"+i,(i-7.5)*1.201,.275,(i%3-1)*.036,i%4===1?.53:.63,.009,4.12,PAINT,MARK);
      if(i%3===1)b.part("paint-chip-"+i,(i-7.5)*1.201+.12,.281,-.63+i*.13,.22,.007,.29,"asphalt",{solid:false,roll:.001});
    }
    marker(b,"west-crossing",-SIGNAL_OFFSET,-4.25);
    marker(b,"east-crossing",SIGNAL_OFFSET,4.25);
  }
  function courtyard(b){
    // The lane is open on the road side and the flock can actually enter it.
    b.part("patchwork-yard",-18.91,.437,3.15,9.6,.179,7.4,[.425,.415,.343],{...PAVING,wx:.62,wy:.43});
    ramp(b,"yard-exit-slope",-14.26,-12.76,.532,.390,.72,2.8);
    for(var i=0;i<14;i++){
      var x=-23.28+(i%7)*1.45,z=1.0+Math.floor(i/7)*2.45;
      b.part("old-slab-"+i,x,.534,z,1.31,.013,1.84,i%4===1?[.47,.433,.352]:[.399,.411,.358],{...PAVING,solid:false,yaw:(i%3-1)*.022});
    }
    b.part("yard-back-wall",-23.68,.967,3.1,.27,.86,7.36,[.375,.316,.247],{...PAVING,material:31});
    b.part("yard-coping",-23.68,1.44,3.1,.36,.12,7.48,[.51,.45,.352],PAVING);
    b.part("shelter-plinth",-20.8,.56,6.93,5.3,.18,2.4,SCRUB,PAVING);
    for(var x of [-23.15,-18.45])for(var z of [5.88,8.0]){
      b.part("shelter-post-"+x+"-"+z,x,1.54,z,.10,2.12,.11,OLD_GREEN,METAL);
      b.part("post-shoe-"+x+"-"+z,x,.66,z,.23,.37,.23,RUST,METAL);
    }
    for(var i=0;i<14;i++)b.part("corrugated-canopy-"+i,-23.48+i*.407,2.54,7.08,.417,.113,2.76,
      i%4===1?[.354,.355,.266]:OLD_GREEN,{...METAL,pitch:.145});
    b.beam("drain-pipe",[-23.12,.61,5.81],[-23.12,2.45,5.81],.12,RUST,METAL);
    b.cylinder("wash-tub",-21.62,.77,7.07,.48,.36,.535,[.39,.446,.41],METAL);
    b.cylinder("wash-rim",-21.62,.949,7.07,.515,.065,.56,[.57,.612,.546],METAL);
    b.cylinder("wash-water",-21.62,.99,7.07,.457,.014,.492,[.18,.33,.315],{material:3,solid:false});
    b.part("threshold-grate",-15.62,.353,3.7,1.12,.021,.59,RUST,{...METAL,solid:false});
    for(var i=0;i<7;i++)b.part("threshold-grate-slot-"+i,-16.045+i*.14,.368,3.7,.035,.01,.53,[.17,.155,.115],{solid:false});
    for(var i=0;i<2;i++){
      b.part("feed-shelf-foot-"+i,-16.65+i*.8,.81,6.93,.075,.54,.47,OLD_GREEN,METAL);
      b.part("feed-crate-"+i,-22.36+i*.48,.78+i*.157,6.28,.71,.34,.50,i?SCRUB:RUST,{material:30,yaw:i*.12,wx:.18,wy:.17});
    }
    b.part("feed-shelf",-16.22,1.096,6.73,1.12,.075,.64,[.435,.302,.18],{material:30,wx:.22,wy:.14});
    b.part("yard-board",-20.67,1.78,5.69,2.16,.42,.05,[.58,.505,.384],{material:30,wx:.30,wy:.18});
    b.text("yard-lettering","HUSH YARD",-20.67,1.79,5.617,OLD_GREEN,.17,{yaw:Math.PI});
    b.cylinder("moss-planter",-22.78,.68,-.25,.38,.34,.35,RUST,PAVING);
    for(var i=0;i<6;i++)b.ball("moss-leaf-"+i,-22.78+.27*Math.sin(i*2.41),1.02+(i%3)*.12,-.25+.22*Math.cos(i*2.41),
      .16,.22,.17,i%2?"green":"leaf",{material:4,solid:false});
  }
  function eastCorner(b){
    for(var i=0;i<8;i++)b.part("new-paving-joint-"+i,18.9,.408,-6.7+2.0*i,9.91,.013,.029,[.29,.32,.30],{solid:false});
    b.part("plaza-edge",24.07,.535,-1.60,.34,.28,9.42,[.48,.54,.52],PAVING);
    b.part("seat-slab",21.25,.889,-3.54,3.62,.11,.56,[.40,.29,.177],{material:30,wx:.18,wy:.16});
    for(var x of [19.8,22.7])b.part("bench-frame-"+x,x,.65,-3.54,.12,.47,.44,[.22,.29,.28],METAL);
    for(var x of [17.1,20,22.96]){
      b.cylinder("bay-post-"+x,x,.892,5.64,.066,.975,.066,[.34,.47,.47],METAL);
      b.cylinder("bay-post-cap-"+x,x,1.399,5.64,.088,.07,.088,[.71,.735,.65],METAL);
    }
    b.beam("viewing-rail",[17.1,1.214,5.64],[22.96,1.214,5.64],.071,[.34,.47,.47],METAL);
    b.cylinder("basin-body",22.38,.55,3.98,.565,.28,.398,[.446,.501,.481],PAVING);
    b.cylinder("basin-rim",22.38,.718,3.98,.604,.088,.428,[.638,.710,.661],PAVING);
    b.cylinder("basin-water",22.38,.767,3.98,.537,.02,.369,[.179,.359,.349],{material:3,solid:false});
    b.part("rally-paver",16.28,.416,1.50,1.65,.016,1.82,[.43,.53,.472],{...PAVING,solid:false});
    for(var side of [-1,1]){
      for(var i=0;i<3;i++)b.part("flock-print-"+side+"-"+i,16.28+side*.27+(i-1)*.088,.429,1.50+side*.23,
        .043,.008,.16,[.66,.69,.564],{yaw:(i-1)*.45,solid:false});
    }
  }
  function author(b){
    b.site(ID,SPAWN.name,X,Z,"石渠坊旧院、带真实缘石坡道的斑马线和东侧的让鹅等候区。",function(){
      paving(b);courtyard(b);eastCorner(b);
    },{kind:"street-event",district:"shiqu"});
  }
  return Object.freeze({ID:ID,CROSS:CROSS,HOST:HOST,BUCKET:BUCKET,EAST:EAST,RALLY:RALLY,SPAWN:SPAWN,
    ROUTE:ROUTE,WALKS:WALKS,MAP_WALKS:MAP_WALKS,SIGNAL_OFFSET:SIGNAL_OFFSET,author:author});
});
