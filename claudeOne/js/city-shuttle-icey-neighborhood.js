/* Original service buildings and public walks behind the two exhibit stations. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.CityShuttleIceyNeighborhood = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  var X = -571, Z = -1019.35, DECK = .427;
  var EDGE = 50.45, FRONT = 2.04, BACK = 5.77;
  var BOUNDS = Object.freeze([X-EDGE,X+EDGE,-1039.55,Z+BACK]);
  var GALLERY_LINKS = Object.freeze([-595,-547]);
  var BONE = [.74,.83,.93], STONE = [.30,.39,.50], INK = [.030,.052,.082];
  var ELECTRIC = [.20,.64,1], SLATE_BLUE = [.14,.30,.48], PORCELAIN = [.91,.965,1];
  var NAVY = [.092,.171,.32], BLUE = [.18,.33,.58], COBALT = [.153,.251,.422];
  var PANELS = {material:21}, TILE = {material:24,wx:.78,wy:.67}, BRICK = {material:22,wx:.22,wy:.105};
  var PAINT = {material:21,solid:false}, GLASS = {material:16,solid:false};

  function station(x, prop) {
    var y = 1.86, z = -1017.53;
    return Object.freeze({x:x,y:y,z:z,prop:prop,use:Object.freeze({x:x,y:y,z:z-.55})});
  }
  var STATIONS = Object.freeze({
    repair:station(-603,"repair-terminal-screen"),
    ticket:station(-541,"ticket-stamp-lamp")
  });
  var RECEIPT = Object.freeze({x:STATIONS.ticket.x,y:1.65,z:STATIONS.ticket.z-.03,trayY:1.16});

  function point(x,y,z) { return Object.freeze([x,y,z]); }
  function walk(id,width,points) {
    return Object.freeze({id:"icey-market-"+id,type:"walk",width:width,points:Object.freeze(points)});
  }
  var ROUTES = Object.freeze([
    walk("service-walk",3.1,[point(-620,DECK,Z),point(-522,DECK,Z)]),
    walk("inner-west",3.3,[point(GALLERY_LINKS[0],DECK,-1027),point(GALLERY_LINKS[0],DECK,Z)]),
    walk("inner-east",3.3,[point(GALLERY_LINKS[1],DECK,-1027),point(GALLERY_LINKS[1],DECK,Z)]),
    walk("return-west",2.55,[point(-620,.41,-1039.5),point(-620,DECK,-1038.3),point(-620,DECK,Z)]),
    walk("return-east",2.55,[point(-522,.41,-1039.5),point(-522,DECK,-1038.3),point(-522,DECK,Z)])
  ]);

  function glow(emission) { return {material:6,solid:false,emission:emission,parameter:4.5}; }

  function paving(b) {
    var front = -4.075, length = BACK-front;
    b.part("connected-stone-walk",0,DECK-.235,(front+BACK)/2,EDGE*2,.47,length,STONE,TILE);
    for (var x of [-620-X,-522-X]) {
      var tag = x<0?"west":"east";
      var start = -1038.67-Z, end = front+.19;
      b.part(tag+"-return-walk",x,DECK-.235,(start+end)/2,2.90,.47,end-start,STONE,TILE);
      for (var side of [-1,1]) {
        var edge = x+side*1.35;
        b.part(tag+"-return-edge-"+side,edge,DECK+.018,(start+end)/2, .12,.036,end-start,BONE,PAINT);
      }
      for (var i=0;i<4;i++) {
        b.part(tag+"-arrival-tile-"+i,x,DECK+.006,start+.3+i*.18,2.55,.013,.065,PORCELAIN,PAINT);
      }
    }
    for (var i=0;i<33;i++) {
      var x = -48.7+i*3.045;
      b.part("gutter-channel-"+i,x,DECK+.009,1.63,2.81,.018,.16,INK,PAINT);
      for (var rib=0;rib<4;rib++) {
        b.part("gutter-rib-"+i+"-"+rib,x-.90+rib*.6,DECK+.011,1.63,.050,.018,.152,STONE,PAINT);
      }
    }
    for (var link of GALLERY_LINKS) {
      var x = link-X;
      var tag = x<0?"west":"east";
      for (var i=0;i<8;i++) {
        b.part(tag+"-cut-through-tile-"+i,x,DECK+.005,front+.25+i*.21,
          3.14,.011,.081,i%2?SLATE_BLUE:BONE,PAINT);
      }
    }
  }

  function sign(b,id,word,x,y,z,w,tint,size) {
    b.part(id+"-face",x,y,z,w,.54,.115,INK,PANELS);
    b.part(id+"-underline",x,y-.213,z-.07,w-.15,.022,.028,tint,glow(.75));
    b.text(id+"-type",word,x,y+.035,z-.151,tint,size,{yaw:Math.PI});
  }

  function pane(b,id,x,y,z,w,h,tint,display) {
    var reveal = display?1.05:.055;
    b.part(id+"-reveal",x,y,z+reveal,w+.15,h+.16,.114,INK,PANELS);
    if (display) {
      b.part(id+"-head",x,y+h*.50,z+.52,w+.15,.072,1.10,NAVY,PANELS);
      b.part(id+"-bay-light",x,y+h*.45,z+.42,w*.65,.024,.059,PORCELAIN,glow(.72));
    }
    b.part(id+"-glass",x,y,z,w,h,.055,tint,GLASS);
    for (var side of [-1,1]) {
      b.part(id+"-jamb-"+side,x+side*w*.49,y,z-.029,.072,h+.051,.098,BONE,PANELS);
      b.part(id+"-sash-"+side,x,y+side*h*.49,z-.03,w,.054,.094,BONE,PANELS);
    }
    b.part(id+"-meeting-rail",x,y-.085,z-.046,w,.047,.075,BONE,PANELS);
    b.part(id+"-mullion",x,y,z-.045,.055,h,.095,BONE,PANELS);
  }

  function shell(b,id,x,w,p,upper) {
    var depth = BACK-FRONT;
    var height = 3.29;
    b.part(id+"-back",x,DECK+height/2,BACK-.14,w,height,.27,p.wall,p.finish);
    for (var side of [-1,1]) {
      b.part(id+"-party-wall-"+side,x+side*(w/2-.12),DECK+height/2,(FRONT+BACK)/2,
        .24,height,depth,p.wall,p.finish);
      b.part(id+"-pier-base-"+side,x+side*(w/2-.26),DECK+.18,FRONT+.07,.52,.36,.66,STONE,TILE);
    }
    b.part(id+"-first-floor",x,DECK+height,FRONT+depth/2,w+.15,.26,depth+.16,INK,PANELS);
    var eave = p.eave;
    b.part(id+"-canopy",x,3.29,FRONT+(eave-.89)/2,w+.42,.125,eave+.89,p.metal,PANELS);
    b.part(id+"-gutter",x,3.279,FRONT-.445,w+.48,.14,.114,INK,PANELS);
    b.part(id+"-drain-lead",x+w/2-.20,1.86,FRONT-.075,.071,2.64,.074,p.metal,PANELS);
    for (var i=0;i<Math.max(2,Math.floor(w/3));i++) {
      var cableX=x-w/2+.87+i*(w-1.74)/Math.max(1,Math.floor(w/3)-1);
      b.beam(id+"-cantilever-"+i,[cableX,3.31,FRONT-.42],[cableX,4.00,FRONT+.10],.073,INK,PANELS);
      b.part(id+"-awning-lamp-"+i,cableX,3.216,FRONT-.14,.38,.031,.16,p.accent,glow(.88));
    }
    for (var level=0;level<upper;level++) {
      var y = 4.78+level*2.42, setback = level*(p.setback||.12);
      var inset = FRONT+setback, upperW = w-level*.61;
      b.part(id+"-story-"+level,x,y,(inset+BACK)/2,upperW,2.42,BACK-inset,p.wall,p.finish);
      b.part(id+"-string-course-"+level,x,y-1.03,inset-.049,upperW+.11,.14,.125,p.metal,PANELS);
      var count=Math.max(2,Math.floor(upperW/2.2));
      for (var bay=0;bay<count;bay++) {
        var winX=x+(bay-(count-1)/2)*(upperW/count);
        pane(b,id+"-upper-"+level+"-"+bay,winX,y,inset-.07,upperW/count*.70,1.17,p.window);
        if (bay%2===level%2) {
          b.part(id+"-window-vent-"+level+"-"+bay,winX,y+.86,inset-.12,.51,.21,.17,p.metal,PANELS);
        }
      }
    }
    var top = 5.99+(upper-1)*2.42;
    b.part(id+"-roof-cap",x,top+.08,(FRONT+BACK+.24)/2,w+.20,.18,BACK-FRONT+.04,p.metal,PANELS);
    b.part(id+"-parapet",x,top+.45,FRONT+.29,w,.60,.18,p.wall,p.finish);
    b.part(id+"-parapet-trim",x,top+.76,FRONT+.29,w+.15,.07,.28,INK,PANELS);
    b.part(id+"-service-box",x+w*.25,top+.56,BACK-.91,1.14,.88,1.05,p.metal,PANELS);
  }

  var WORKSHOP = {wall:STONE,finish:BRICK,metal:SLATE_BLUE,window:[.18,.36,.58],accent:ELECTRIC,eave:1.38,setback:.24};
  var CIVIC = {wall:BONE,finish:TILE,metal:NAVY,window:[.31,.45,.58],accent:PORCELAIN,eave:1.26,setback:.51};
  var STUDIO = {wall:[.38,.49,.64],finish:TILE,metal:BLUE,window:[.21,.36,.58],accent:ELECTRIC,eave:1.10,setback:.36};

  function counter(b,id,x,w,tint) {
    b.part(id+"-foot",x,.553,FRONT+.075,w-.11,.25,.50,INK,PANELS);
    b.part(id+"-front",x,.80,FRONT+.075,w,.45,.52,tint,PANELS);
    b.part(id+"-top",x,1.06,FRONT-.01,w+.25,.08,.74,COBALT,PANELS);
    b.part(id+"-kick-strip",x,.538,FRONT-.212,w-.11,.089,.035,STONE,PAINT);
  }

  function repair(b) {
    var x = STATIONS.repair.x-X, front = STATIONS.repair.z-Z;
    shell(b,"repair",x,10.45,WORKSHOP,2);
    sign(b,"repair-sign","ARROW REPAIR",x,2.89,FRONT-.18,7.5,ELECTRIC,.378);
    counter(b,"repair-bench",x,3.64,SLATE_BLUE);
    b.part("repair-board",x,2.17,FRONT+.34,2.92,1.68,.122,INK,PANELS);
    b.part("repair-terminal-case",x,1.86,front+.09,.93,.72,.165,INK,PANELS);
    b.part(STATIONS.repair.prop,x,1.86,front,.75,.535,.028,[.14,.33,.61],GLASS);
    b.part("repair-terminal-power",x+.43,1.61,front-.018,.043,.043,.022,ELECTRIC,glow(1.22));
    for (var column of [-1,1]) {
      var side=x+column*3.72;
      pane(b,"repair-showcase-"+column,side,1.76,FRONT+.05,1.70,1.72,[.17,.34,.51],true);
      b.part("repair-window-sill-"+column,side,.887,FRONT+.11,1.94,.12,.48,BONE,TILE);
      for (var n=0;n<4;n++) {
        var xi=side-.55+n*.37;
        b.part("repair-parts-bin-"+column+"-"+n,xi,1.014,FRONT+.52,.285,.17,.235,n%2?NAVY:ELECTRIC,PANELS);
        b.beam("repair-arrow-shaft-"+column+"-"+n,[xi,.99,FRONT+.52],[xi+.07,1.27+n*.11,FRONT+.54],
          .044,INK,PANELS);
        b.part("repair-arrow-point-"+column+"-"+n,xi+.091,1.271+n*.11,FRONT+.54,.24,.102,.079,n%2?PORCELAIN:ELECTRIC,
          {material:21,roll:(n-1.5)*.25});
      }
    }
    b.light("repair-shop-light",x,2.91,FRONT-.33,[.44,.69,1],8,{emission:.51});
  }

  function ticket(b) {
    var x = STATIONS.ticket.x-X, front = STATIONS.ticket.z-Z;
    shell(b,"ticket",x,10.15,CIVIC,2);
    sign(b,"ticket-sign","RETURN TICKETS",x,2.9,FRONT-.18,7.72,PORCELAIN,.357);
    counter(b,"ticket-left-counter",x-2.16,2.12,NAVY);
    counter(b,"ticket-right-counter",x+2.18,2.12,NAVY);
    for (var side of [-1,1]) {
      pane(b,"ticket-window-"+side,x+side*2.77,1.88,FRONT+.21,2.58,1.48,[.46,.57,.71],true);
      b.part("ticket-lintel-"+side,x+side*2.78,2.68,FRONT+.13,2.74,.13,.145,BONE,TILE);
      for (var slot=0;slot<4;slot++) {
        b.part("ticket-box-"+side+"-"+slot,x+side*2.77+(slot-1.5)*.45,1.25,FRONT+.63,
          .37,.25,.41,slot%2?COBALT:INK,PANELS);
      }
    }
    b.part("ticket-cabinet",x,1.73,front+.26,1.44,2.02,.49,NAVY,PANELS);
    b.part("ticket-receipt-backplate",x,1.47,front+.014,.52,.694,.035,INK,PANELS);
    b.part("ticket-receipt-slot",RECEIPT.x-X,RECEIPT.y,RECEIPT.z-Z,.35,.038,.025,INK,PAINT);
    b.part("ticket-slot-bezel",x,1.688,front-.037,.52,.045,.119,PORCELAIN,PANELS);
    b.part("ticket-tray",x,RECEIPT.trayY-.03,front-.06,.55,.060,.39,INK,PANELS);
    b.part("ticket-tray-lip",x,1.179,front-.26,.54,.055,.041,PORCELAIN,PANELS);
    b.part(STATIONS.ticket.prop,x,1.86,front,.18,.114,.044,PORCELAIN,glow(.96));
    b.text("ticket-number","02",x,2.30,front-.119,PORCELAIN,.25,{yaw:Math.PI});
    b.light("ticket-shop-light",x,2.9,FRONT-.35,[.83,.91,1],8,{emission:.46});
  }

  function studio(b,id,x,w,label,palette,upper) {
    shell(b,id,x,w,palette,upper);
    sign(b,id+"-sign",label,x,2.90,FRONT-.18,w-.55,palette.accent,Math.min(.29,(w-.42)/label.length));
    for (var side of [-1,1]) {
      var center=x+side*(w*.25+.03);
      pane(b,id+"-front-pane-"+side,center,1.81,FRONT+.28,w*.43,1.64,palette.window,true);
      b.part(id+"-ledge-"+side,center,1.022,FRONT+.34,w*.44,.12,.67,COBALT,PANELS);
      for (var item=0;item<3;item++) {
        var at=center+(item-1)*w*.106;
        b.part(id+"-display-holder-"+side+"-"+item,at,1.146,FRONT+.61,.34,.19,.235,INK,PANELS);
        b.part(id+"-display-item-"+side+"-"+item,at,1.375,FRONT+.623,.265,.39,.052,
          item===1?PORCELAIN:palette.accent,{material:21,roll:side*(item-1)*.14});
      }
    }
    b.part(id+"-front-door",x,1.55,FRONT+.06,.047,2.24,.3,BONE,PANELS);
    b.part(id+"-door-handles",x,1.42,FRONT-.035,.19,.21,.075,PORCELAIN,PANELS);
  }

  function mural(b,id,x,y,z,w,h,drawing) {
    b.part(id+"-brick",x,y,z+.048,w,h,.109,NAVY,BRICK);
    var layer = 0;
    function shape(label,points,tint) {
      var depth=z-.003*++layer;
      var vertices=points.map(function(p){return [x+p[0]*w*.48,y+p[1]*h*.48,depth];});
      for (var i=1;i<vertices.length-1;i++) {
        b.triangle(id+"-"+label+"-"+i,[vertices[0],vertices[i],vertices[i+1]],tint,PAINT);
      }
    }
    drawing(shape);
    for (var i=0;i<25;i++) {
      var a=(i*53)%97/96, c=(i*67)%89/88;
      var mark=.011+((i*7)%5)*.005;
      b.ball(id+"-spray-"+i,x+(a-.5)*w*.96,y+(c-.5)*h*.93,z-.047,mark,mark*.79,.005,
        i%4===0?PORCELAIN:i%4===1?ELECTRIC:STONE,PAINT);
    }
  }

  function murals(b) {
    mural(b,"split-route-mural",-12.3,1.98,FRONT+.51,1.97,2.34,function(paint){
      paint("wash-low",[[-1,-.95],[.81,-.62],[.46,-.30],[-1,-.54]],SLATE_BLUE);
      paint("wash-high",[[-.95,.04],[.90,.95],[.99,.75],[-.91,-.22]],BLUE);
      paint("shadow",[[-.67,-.78],[-.15,-.71],[.56,.62],[.30,.78]],INK);
      paint("branch-one",[[-.66,-.69],[-.30,-.65],[.52,.73],[.22,.87]],ELECTRIC);
      paint("branch-two",[[-.16,-.33],[.15,-.34],[.86,.04],[.72,.27]],BONE);
      paint("branch-three",[[-.09,-.04],[.18,.09],[-.18,.71],[-.44,.60]],PORCELAIN);
      paint("chevron",[[.08,.61],[.71,.54],[.59,.94]],ELECTRIC);
    });
    mural(b,"broken-loop-mural",-5.12,3.06,FRONT+3.12,5.76,2.78,function(paint){
      paint("wash-noise",[[-1,-.89],[1,-.68],[1,-.16],[-1,-.34]],SLATE_BLUE);
      paint("wash-pale",[[-.91,.12],[.98,.55],[.81,.75],[-.98,.31]],BLUE);
      paint("loop-top-left",[[-.78,.29],[-.52,.75],[.07,.77],[-.03,.48],[-.38,.46],[-.59,.20]],PORCELAIN);
      paint("loop-back-left",[[-.81,.12],[-.57,.01],[-.38,-.40],[-.55,-.59],[-.77,-.24]],ELECTRIC);
      paint("loop-foot",[[-.46,-.64],[.29,-.69],[.43,-.41],[-.33,-.39]],ELECTRIC);
      paint("loop-top-right",[[.25,.72],[.62,.63],[.82,.22],[.60,.11],[.45,.38],[.14,.41]],BONE);
      paint("loop-bottom-right",[[.64,-.02],[.86,-.05],[.77,-.42],[.54,-.62],[.38,-.43]],PORCELAIN);
      paint("loop-gap",[[.08,.19],[.43,.31],[.31,-.17],[-.04,-.27]],INK);
      paint("pulse",[[.01,.04],[.25,.11],[.16,-.12]],ELECTRIC);
    });
    mural(b,"street-mask-mural",36.66,2.22,FRONT+.54,2.24,2.85,function(paint){
      paint("wash-side",[[-.94,-.89],[-.42,-.63],[-.23,.98],[-.79,.97]],BLUE);
      paint("wash-raster",[[.54,-.90],[.97,-.71],[.81,.91],[.42,.96]],SLATE_BLUE);
      paint("mask-back",[[-.76,.49],[-.33,.86],[.36,.80],[.74,.50],[.61,-.48],[.13,-.85],[-.44,-.68]],INK);
      paint("mask-left",[[-.64,.44],[-.31,.77],[.13,.68],[.12,-.71],[-.38,-.57]],PORCELAIN);
      paint("mask-right",[[.23,.64],[.57,.45],[.46,-.39],[.23,-.52]],ELECTRIC);
      paint("mask-cut",[[-.43,.23],[.23,.36],[.54,.28],[.18,.06],[-.49,-.02]],INK);
      paint("mask-eye",[[-.39,.128],[-.04,.18],[-.16,.063]],BONE);
    });
  }

  function fixtures(b) {
    for (var x of [-39.5,-16.6,15.3,39.4]) {
      var z=-3.56, id="path-light-"+x;
      b.part(id+"-foot",x,.623,z,.205,.392,.28,INK,PANELS);
      b.part(id+"-head",x,.842,z,.211,.115,.279,BLUE,PANELS);
      b.part(id+"-lens",x,.827,z+.14,.158,.045,.028,x<0?ELECTRIC:PORCELAIN,glow(.62));
    }
    for (var i=0;i<3;i++) {
      var x = -6.85+i*4.35, z=FRONT+1.81, id="waiting-bench-"+i;
      b.part(id+"-seat",x,.91,z,2.14,.105,.48,COBALT,PANELS);
      for (var side of [-1,1]) {
        b.beam(id+"-leg-"+side,[x+side*.85,DECK,z-.108],[x+side*.85,.858,z-.039],.082,INK,PANELS);
        b.beam(id+"-upright-"+side,[x+side*.86,.78,z+.194],[x+side*.86,1.43,z+.235],.072,INK,PANELS);
      }
      b.part(id+"-back",x,1.218,z+.244,2.14,.272,.072,COBALT,PANELS);
    }
    b.part("waiting-canopy-roof",-1.14,4.78,FRONT+1.895,18.89,.134,3.75,NAVY,{material:21,pitch:-.067});
    b.part("waiting-canopy-leader",-1.14,4.645,FRONT+.028,18.94,.116,.148,INK,PANELS);
    for (var x of [-10.34,8.03]) {
      b.part("waiting-canopy-foot-"+x,x,.597,FRONT+.38,.26,.340,.26,STONE,TILE);
      b.beam("waiting-canopy-post-"+x,[x,.60,FRONT+.38],[x,4.69,FRONT+.38],.124,BLUE,PANELS);
      b.beam("waiting-canopy-brace-"+x,[x,3.99,FRONT+.38],[x,4.73,FRONT+1.21],.080,INK,PANELS);
    }
    for (var x of [-6.85,-2.5,1.85]) {
      b.part("waiting-canopy-light-"+x,x,4.652,FRONT+.95,2.12,.042,.11,PORCELAIN,glow(.96));
    }
    b.part("public-clock-back",-.55,2.83,FRONT+2.56,2.3,1.46,.12,INK,PANELS);
    b.text("public-clock-display","NOW",-.55,2.99,FRONT+2.42,ELECTRIC,.35,{yaw:Math.PI});
    b.text("public-clock-time","LATER",-.55,2.53,FRONT+2.42,PORCELAIN,.15,{yaw:Math.PI});
    for (var x of [-10.7,8.62]) {
      b.part("public-planter-"+x,x,.711,FRONT+2.46,1.40,.57,1.28,NAVY,BRICK);
      for (var i=0;i<5;i++) {
        b.ball("public-planter-leaves-"+x+"-"+i,x+(i-2)*.235,1.08+(i%2)*.109,FRONT+2.4+(i%2)*.17,
          .30,.34,.35,i%2?SLATE_BLUE:COBALT,{material:4,solid:false,detail:6});
      }
    }
  }

  function guideStand(b) {
    b.site("icey-guide-lectern","展街问讯台",-565.8,-1024.045,"旧展街的志愿讲解和路线问讯处。",function(b) {
      b.part("lectern-foot",0,.47,0,.44,.085,.30,INK,PANELS);
      b.part("lectern-post",0,.79,.03,.112,.64,.116,SLATE_BLUE,PANELS);
      b.part("lectern-top",0,1.115,0,.52,.069,.32,BONE,{material:21,pitch:-.22});
      b.part("lectern-route-card",-.03,1.154,-.019,.24,.012,.21,ELECTRIC,{material:21,pitch:-.22,solid:false});
      b.part("lectern-lip",0,1.137,-.152,.49,.058,.027,COBALT,PANELS);
    },{kind:"exhibit"});
  }

  function author(b) {
    b.site("icey-market-arcade","艾希城 · 返程骑楼",X,Z,
      "从两处展站穿过门廊，沿钴蓝修理铺和黑白返程票窗逛完整条骑楼。",function(b) {
        paving(b);
        studio(b,"index-print",-42.57,6.54,"ROUTE PRINT",STUDIO,1);
        repair(b);
        shell(b,"stone-pot-shop",-18.96,10.44,CIVIC,1);
        fixtures(b);
        studio(b,"return-library",16.44,10.97,"RULE LIBRARY",STUDIO,2);
        ticket(b);
        studio(b,"night-dispatch",42.29,8.64,"NIGHT DISPATCH",WORKSHOP,1);
        murals(b);
      },{kind:"exhibit",bounds:BOUNDS});
    guideStand(b);
  }

  return Object.freeze({BOUNDS:BOUNDS,GALLERY_LINKS:GALLERY_LINKS,ROUTES:ROUTES,STATIONS:STATIONS,RECEIPT:RECEIPT,author:author});
});
