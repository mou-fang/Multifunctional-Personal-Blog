/* The mending hall shares its two public paths with the map and resident routes. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-alley.js"):root.CityShuttleAlley);
  if(node)module.exports=api;
  if(root)root.CityShuttlePassageSites=api;
})(typeof window!=="undefined"?window:globalThis,function(Alley){
  "use strict";

  var ID="shidong-mending-hall",NAME="市东围 · 缝补楼";
  var FLOOR=.3775,RISE=2.78,DECK=FLOOR+RISE,HEIGHT=6.25,FLIGHT=6.90,STEPS=27,STAIR_WIDTH=1.88;
  var STONE=[.486,.473,.426],PLASTER=[.633,.611,.517],DAMP=[.416,.445,.412],JADE=[.382,.463,.420];
  var IRON=[.273,.331,.304],RUST=[.410,.292,.226],BRASS=[.633,.489,.287],CREAM=[.773,.732,.608],WOOD=[.458,.337,.237];
  var TILE={material:23,wx:.21,wy:.163,detail:2},CONCRETE={material:27,wx:1.30,wy:1.50};
  var PAVING={material:24,wx:.39,wy:.47},METAL={material:21,wx:.13,wy:.24},TIMBER={material:26,wx:.20,wy:.32};
  var SURFACE={solid:false},FABRIC={material:13,solid:false},TIN={material:22,wx:.14,wy:.18};

  function point(x,y,z){return Object.freeze([x,y,z]);}
  function mapRoute(id,width,points){
    return Object.freeze({id:id,type:"walk",width:width,points:Object.freeze(points)});
  }

  function create(lot,entrances){
    var {north,south,left,right,z}=lot;
    var hall=left+7.25,stair=right-2.05,balcony=hall-.18;
    var northStair=north+1.98,southStair=south-1.98;
    var northDeck=northStair+FLIGHT,southDeck=southStair-FLIGHT;
    var northTurn=north+1.03,southTurn=south-1.03;
    var start=point(hall,FLOOR,entrances.northZ),exit=point(hall,FLOOR,entrances.southZ);
    var route=mapRoute(ID,2.90,[start,point(hall,FLOOR,north),point(hall,FLOOR,south),exit]);
    var upperRoute=mapRoute(ID+"-upper",STAIR_WIDTH,[
      start,point(hall,FLOOR,northTurn),point(stair,FLOOR,northTurn),point(stair,FLOOR,northStair),
      point(stair,DECK,northDeck),point(stair,DECK,northDeck+1.27),point(balcony,DECK,northDeck+1.27),
      point(balcony,DECK,southDeck-1.26),point(stair,DECK,southDeck-1.26),point(stair,DECK,southDeck),
      point(stair,FLOOR,southStair),point(stair,FLOOR,southTurn),point(hall,FLOOR,southTurn),exit
    ]);
    var counter=point(hall-2.62,FLOOR+.89,z),visitor=point(hall-2.17,FLOOR,z);
    var life=Object.freeze({
      id:ID,counter:counter,
      approach:Object.freeze([start,point(hall-.57,FLOOR,north+1.68),point(hall-1.02,FLOOR,z-3.1),
        point(hall-2.17,FLOOR,z-1.94),visitor]),
      depart:Object.freeze([visitor,point(hall-2.17,FLOOR,z+1.62),point(hall-1.02,FLOOR,z+3.1),
        point(hall-.57,FLOOR,south-1.68),exit]),
      keeper:Object.freeze({at:point(hall-3.84,FLOOR,z-.12),yaw:Math.PI/2})
    });
    var spawn=Object.freeze({id:ID,name:NAME,x:hall,y:FLOOR,z:north-1.5,yaw:Math.PI,pitch:-.04});

    function author(b){
      // This slab meets the existing perimeter sidewalks without a raised threshold.
      b.part(ID+"-floor",lot.x,(.36+FLOOR)/2,z,lot.w,FLOOR-.36,lot.d,[.534,.518,.452],PAVING);
      for(var x of [hall-1.25,hall+1.25]){
        b.part(ID+"-worn-tile-border-"+x,x,FLOOR+.002,z,.13,.004,lot.d-.36,JADE,{...TILE,...SURFACE});
      }
      for(var side of [-1,1]){
        var face=side<0?north:south;
        frontWall(b,lot,hall,face,side);
        for(var i=0;i<4;i++){
          var x=hall-.94+i*.63;
          b.part(ID+"-threshold-"+side+"-"+i,x,FLOOR+.005,face,.53,.01,.27,
            i%2?JADE:STONE,{...PAVING,...SURFACE});
        }
      }
      sideWall(b,left+.13,north,south,-1);
      sideWall(b,right-.13,north,south,1);

      var westEdge=hall-1.32,eastEdge=right-.24;
      b.part(ID+"-balcony-slab",(westEdge+eastEdge)/2,DECK-.14,z,eastEdge-westEdge,.28,southDeck-northDeck,STONE,CONCRETE);
      b.part(ID+"-balcony-bearing",hall+1.16,DECK-.23,z,.42,.28,southDeck-northDeck-.18,JADE,CONCRETE);
      for(var edge of [northDeck,southDeck]){
        b.part(ID+"-deck-column-"+edge,hall+1.22,(FLOOR+DECK)/2,edge+(edge===northDeck?.43:-.43),
          .28,RISE,.37,JADE,TILE);
        // Leave a full doorway between the end rail and the matching stair rail.
        guard(b,ID+"-deck-end-"+edge,[westEdge,DECK,edge],[stair-STAIR_WIDTH/2,DECK,edge]);
        guard(b,ID+"-deck-end-east-"+edge,[stair+STAIR_WIDTH/2,DECK,edge],[eastEdge,DECK,edge]);
      }
      guard(b,ID+"-balcony-lookout",[westEdge,DECK,northDeck],[westEdge,DECK,southDeck]);
      flight(b,ID+"-north-stair",stair,northStair,northDeck);
      flight(b,ID+"-south-stair",stair,southStair,southDeck);

      for(var index=0;index<4;index++){
        var beamZ=north+2.5+index*5.94;
        b.part(ID+"-ceiling-rib-"+index,lot.x,FLOOR+HEIGHT-.21,beamZ,lot.w-.28,.26,.36,DAMP,CONCRETE);
        lamp(b,ID+"-main-lamp-"+index,hall,FLOOR+HEIGHT-.37,beamZ,[.94,.903,.753],9.25);
      }
      for(var i=0;i<3;i++){
        var lampZ=z+(i-1)*2.22;
        lamp(b,ID+"-soffit-lamp-"+i,hall,DECK-.36,lampZ,[.911,.797,.592],4.9);
        b.part(ID+"-deck-channel-"+i,stair+.75,DECK+.009,lampZ,.23,.018,1.55,DAMP,{...METAL,...SURFACE});
      }
      mendingBay(b,left,life);
      windowsAndNotices(b,lot,hall,stair,northDeck,southDeck);
    }
    return Object.freeze({id:ID,name:NAME,spawn:spawn,route:route,upperRoute:upperRoute,lowerHallHeight:HEIGHT,life:life,author:author});
  }

  function lamp(b,id,x,y,z,tint,reach){
    b.part(id+"-housing",x,y+.046,z,.97,.106,.24,IRON,METAL);
    b.part(id+"-diffuser",x,y-.033,z,.86,.052,.143,tint,{material:6,emission:2.06,parameter:reach,solid:false});
    for(var side of [-1,1]){
      b.part(id+"-clip-"+side,x+side*.40,y-.002,z,.039,.097,.23,BRASS,{...METAL,...SURFACE});
    }
  }

  function frontWall(b,lot,hall,z,side){
    var id=ID+"-portal-"+side,low=hall-1.45,high=hall+1.45;
    var wallFace=z-side*.122,bottom=FLOOR,top=FLOOR+HEIGHT;
    function panel(tag,left,right,y0,y1,tint,material){
      b.part(id+"-"+tag,(left+right)/2,(y0+y1)/2,wallFace,right-left,y1-y0,.244,tint,material);
    }
    var southDoor=lot.x-lot.w*.18;
    var piers=side<0?[[lot.left,low],[high,lot.right]]:[
      [lot.left,southDoor-.79],[southDoor+.79,low],[high,lot.right]
    ];
    piers.forEach(function([left,right],i){
      panel("tile-"+i,left,right,bottom,bottom+1.49,DAMP,TILE);
      panel("wall-"+i,left,right,bottom+1.49,bottom+3.71,PLASTER,CONCRETE);
    });
    // The existing small rear entry keeps its original recess in the south facade.
    if(side>0)panel("rear-door-head",southDoor-.79,southDoor+.79,3.47,bottom+3.71,STONE,CONCRETE);
    panel("sill",lot.left,lot.right,bottom+3.71,bottom+4.12,STONE,CONCRETE);
    panel("head",lot.left,lot.right,bottom+5.35,top,PLASTER,CONCRETE);
    var openings=[lot.left+.65,low-.44,high+.38,lot.right-.68];
    openings.forEach(function(x,i){
      panel("upper-mullion-"+i,x-.155,x+.155,bottom+4.12,bottom+5.35,STONE,CONCRETE);
    });
    b.part(id+"-upper-guard",lot.x,bottom+4.73,wallFace,lot.w,1.22,.068,
      [.422,.453,.405],{material:10,wx:.11,wy:.225,detail:4});
    panel("entrance-head",low,high,bottom+2.78,bottom+3.71,JADE,TILE);
    for(var edge of [low,high]){
      b.part(id+"-jamb-"+edge,edge,bottom+1.48,z,.161,2.96,.31,JADE,TILE);
      b.part(id+"-foot-"+edge,edge,bottom+.18,z+side*.034,.215,.36,.31,STONE,CONCRETE);
    }
    Alley.chineseSign(b,id+"-tailor-sign",hall,bottom+3.11,z+side*.166,2.49,.43,side>0?0:Math.PI,4,JADE);
    b.part(id+"-rain-cover",hall,bottom+3.59,z+side*.35,3.48,.097,.74,IRON,{...TIN,pitch:-side*.062});
    b.part(id+"-rain-cover-trim",hall,bottom+3.60,z+side*.73,3.58,.096,.081,RUST,METAL);
    for(var i=0;i<2;i++){
      var x=hall+(i===0?-1:1)*1.34;
      b.beam(id+"-awning-strut-"+i,[x,bottom+3.24,z+side*.142],[x,bottom+3.54,z+side*.64],.074,IRON,METAL);
    }
    lamp(b,id+"-entrance-lamp",hall,bottom+2.68,z-side*.30,[.93,.848,.61],6.3);
  }

  function sideWall(b,x,north,south,side){
    var id=ID+"-alley-wall-"+side,d=south-north,z=(north+south)/2;
    b.part(id+"-skirt",x,FLOOR+.81,z,.26,1.62,d,JADE,TILE);
    b.part(id+"-floor-beam",x,FLOOR+3.01,z,.26,1.26,d,PLASTER,CONCRETE);
    b.part(id+"-eaves",x,FLOOR+5.67,z,.26,1.16,d,PLASTER,CONCRETE);
    var spans=side<0?[north+3.15,north+7.5,north+12.88,north+18.95]:
      [north+2.49,north+7.87,north+12.54,north+19.67];
    var last=north;
    for(var [i,opening] of spans.entries()){
      var start=opening-.67,end=opening+.67;
      for(var [level,base,head] of [[0,1.62,2.38],[1,3.64,5.09]]){
        b.part(id+"-pier-"+level+"-"+i,x,FLOOR+(base+head)/2,(start+last)/2,.26,head-base,start-last,
          i%2?PLASTER:[.586,.572,.483],CONCRETE);
        b.part(id+"-sill-"+level+"-"+i,x,FLOOR+base-.015,opening,.34,.139,1.45,STONE,CONCRETE);
        b.part(id+"-grate-"+level+"-"+i,x,FLOOR+(base+head)/2,opening,.093,head-base,1.34,
          [side<0?.377:.418,.456,.419],{material:10,wx:.116,wy:.166,detail:4});
      }
      last=end;
    }
    for(var [level,base,head] of [[0,1.62,2.38],[1,3.64,5.09]]){
      b.part(id+"-end-pier-"+level,x,FLOOR+(base+head)/2,(last+south)/2,.26,head-base,south-last,
        PLASTER,CONCRETE);
    }
    // Patched downpipes and conduits remain tight against the solid sidewalls.
    for(var i=0;i<2;i++){
      var drain=spans[i*2]+.95,outer=x+side*.139;
      b.beam(id+"-downpipe-"+i,[outer,FLOOR+.10,drain],[outer,FLOOR+5.85,drain],.081,
        i===0?IRON:RUST,METAL);
      for(var y of [.94,2.68,4.55]){
        b.part(id+"-strap-"+i+"-"+y,outer,FLOOR+y,drain,.15,.085,.149,BRASS,METAL);
      }
    }
  }

  function guard(b,id,a,c){
    var delta=c.map(function(value,i){return value-a[i];});
    var span=Math.hypot(delta[0],delta[2]);
    var posts=Math.max(1,Math.ceil(span/.195));
    for(var n=0;n<=posts;n++){
      var t=n/posts,x=a[0]+delta[0]*t,y=a[1]+delta[1]*t,z=a[2]+delta[2]*t;
      b.part(id+"-picket-"+n,x,y+.505,z,n%5===0?.065:.038,1.01,n%5===0?.065:.052,IRON,METAL);
    }
    b.beam(id+"-rail",[a[0],a[1]+1.025,a[2]],[c[0],c[1]+1.025,c[2]],.058,IRON,METAL);
    b.beam(id+"-toe",[a[0],a[1]+.147,a[2]],[c[0],c[1]+.147,c[2]],.068,JADE,METAL);
  }

  function flight(b,id,x,start,end){
    var sign=Math.sign(end-start),run=Math.abs(end-start)/STEPS,rise=RISE/STEPS;
    for(var i=0;i<STEPS;i++){
      var z=start+sign*(i+.5)*run,top=FLOOR+(i+1)*rise;
      b.part(id+"-tread-"+i,x,top-.066,z,STAIR_WIDTH,.132,run+.012,STONE,PAVING);
      b.part(id+"-nosing-"+i,x,top-.027,z-sign*(run/2-.017),STAIR_WIDTH-.05,.029,.028,
        i%4===0?BRASS:DAMP,{...METAL,...SURFACE});
    }
    for(var side of [-1,1]){
      var edge=x+side*STAIR_WIDTH*.5;
      b.beam(id+"-stringer-"+side,[edge,FLOOR-.11,start],[edge,DECK-.11,end],.14,IRON,METAL);
      guard(b,id+"-guard-"+side,[edge,FLOOR,start],[edge,DECK,end]);
    }
  }

  function mendingBay(b,left,life){
    var id=ID+"-mending",x=life.counter[0]-.27,z=life.counter[2],top=life.counter[1];
    b.part(id+"-bench",x,top-.041,z,.72,.082,2.28,WOOD,TIMBER);
    b.part(id+"-bench-trim",x+.356,top-.107,z,.044,.082,2.29,[.362,.269,.193],TIMBER);
    b.part(id+"-bench-shelf",x,FLOOR+.265,z,.61,.058,2.15,[.493,.374,.26],TIMBER);
    for(var s of [-1,1]){
      b.part(id+"-bench-leg-"+s,x,FLOOR+.445,z+s*.96,.51,.86,.103,WOOD,TIMBER);
      b.beam(id+"-bench-brace-"+s,[x-.215,FLOOR+.28,z+s*.88],[x+.08,FLOOR+.73,z+s*.88],.05,IRON,METAL);
    }
    var toolX=x-.28;
    for(var i=0;i<5;i++){
      b.cylinder(id+"-thread-spool-"+i,toolX+(i%2)*.083,top+.051,z-.94+i*.102,.032,.104,.032,
        [[.619,.34,.278],[.47,.544,.39],[.681,.598,.419]][i%3],FABRIC);
      b.cylinder(id+"-thread-core-"+i,toolX+(i%2)*.083,top+.105,z-.94+i*.102,.013,.012,.014,IRON,{...METAL,...SURFACE});
    }
    b.part(id+"-cloth-box",x,FLOOR+.34,z-.52,.53,.11,.63,[.456,.50,.403],{...TIN,...SURFACE});
    for(var i=0;i<3;i++){
      b.part(id+"-fabric-stack-"+i,x-.06,FLOOR+.344+i*.06,z+.58,.45-i*.032,.071,.44-i*.024,
        [[.533,.375,.291],[.361,.462,.421],[.627,.526,.356]][i],{...FABRIC,yaw:(i-1)*.07});
    }
    var sewZ=z+2.29,sewY=FLOOR+.865;
    b.part(id+"-treadle-table",x,sewY-.045,sewZ,.62,.09,1.10,WOOD,TIMBER);
    for(var s of [-1,1]){
      b.part(id+"-treadle-frame-"+s,x,FLOOR+.42,sewZ+s*.47,.48,.84,.084,IRON,METAL);
      b.beam(id+"-treadle-support-"+s,[x-.234,FLOOR+.1,sewZ+s*.45],[x+.132,FLOOR+.62,sewZ+s*.45],.07,IRON,METAL);
    }
    b.part(id+"-machine-foot",x,sewY+.045,sewZ,.35,.09,.62,IRON,METAL);
    b.part(id+"-machine-heel",x,sewY+.208,sewZ+.20,.18,.33,.182,IRON,METAL);
    b.part(id+"-machine-arm",x,sewY+.365,sewZ+.031,.15,.132,.45,IRON,{...METAL,pitch:.12});
    b.part(id+"-machine-needle-case",x,sewY+.262,sewZ-.17,.114,.164,.102,IRON,METAL);
    b.beam(id+"-needle",[x,sewY+.078,sewZ-.17],[x,sewY+.23,sewZ-.17],.014,BRASS,METAL);
    b.cylinder(id+"-handwheel",x,sewY+.223,sewZ+.326,.136,.048,.136,RUST,{...METAL,pitch:Math.PI/2});
    b.cylinder(id+"-handwheel-hub",x,sewY+.223,sewZ+.36,.042,.054,.042,BRASS,{...METAL,pitch:Math.PI/2});
    b.part(id+"-treadle",x+.04,FLOOR+.177,sewZ,.372,.047,.61,IRON,{...TIN,roll:.22});
    var cabinetX=left+.49;
    for(var i=0;i<3;i++){
      var y=FLOOR+.46+i*.49;
      b.part(id+"-stock-shelf-"+i,cabinetX,y,z-.94,.56,.065,2.35,WOOD,TIMBER);
      for(var k=0;k<4;k++){
        b.part(id+"-stock-parcel-"+i+"-"+k,cabinetX-.014,y+.111+(k%2)*.018,z-1.79+k*.51,.41,.185,.36,
          [[.49,.47,.366],[.645,.52,.381],[.391,.471,.433]][(i+k)%3],{...FABRIC,yaw:(k-1.5)*.033});
      }
    }
    b.part(id+"-stock-back",left+.242,FLOOR+1.15,z-.94,.08,1.73,2.37,JADE,TIMBER);
    b.part(id+"-backboard",left+.293,FLOOR+1.91,sewZ,.11,.74,1.17,[.482,.524,.449],{material:10,wx:.094,wy:.104,detail:4});
    for(var [i,tint] of [[0,[.671,.437,.306]],[1,[.409,.488,.417]],[2,[.606,.578,.459]]]){
      b.part(id+"-sample-"+i,left+.38,FLOOR+1.80+(i%2)*.22,sewZ-.39+i*.34,.041,.319,.258,tint,{...FABRIC,roll:(i-1)*.08});
    }
    var lampX=x+.26,lampY=FLOOR+2.41,ceiling=FLOOR+HEIGHT;
    lamp(b,id+"-warm-lamp",lampX,lampY,z,[.96,.821,.519],4.5);
    for(var side of [-1,1]){
      var boltX=lampX+side*.31;
      b.beam(id+"-lamp-drop-"+side,[boltX,lampY+.081,z],[boltX,ceiling-.085,z],.035,
        IRON,{...METAL,...SURFACE});
      b.part(id+"-lamp-anchor-"+side,boltX,ceiling-.046,z,.14,.097,.16,
        IRON,{...METAL,...SURFACE});
    }
  }

  function windowsAndNotices(b,lot,hall,stair,northDeck,southDeck){
    var id=ID+"-notices";
    var rackX=lot.right-.58,z=(northDeck+southDeck)/2;
    for(var i=0;i<4;i++){
      var parcelZ=z-2.52+i*1.68;
      b.part(id+"-mailbox-"+i,rackX,DECK+1.16,parcelZ,.46,.40,1.04,i%2?JADE:IRON,METAL);
      for(var n of [-1,0,1]){
        var boxZ=parcelZ+n*.32;
        b.part(id+"-mail-slot-"+i+"-"+n,rackX-.244,DECK+1.237,boxZ,.024,.036,.245,[.226,.246,.219],{...METAL,...SURFACE});
        b.part(id+"-mail-label-"+i+"-"+n,rackX-.247,DECK+1.140,boxZ,.024,.075,.127,CREAM,{...METAL,...SURFACE});
      }
    }
    for(var side of [-1,1]){
      var face=side<0?lot.north:lot.south,x=hall+1.94,z=face+side*.029;
      Alley.chineseSign(b,id+"-notice-board-"+side,x,FLOOR+1.95,z,.72,.26,side>0?0:Math.PI,41,JADE);
      b.part(id+"-notice-panel-"+side,x,FLOOR+1.52,z,.74,.64,.063,WOOD,{...TIMBER,...SURFACE});
      for(var [i,tint] of [[0,[.748,.715,.588]],[1,[.731,.618,.51]],[2,[.633,.678,.59]]]){
        b.part(id+"-notice-sheet-"+side+"-"+i,x+(i-1)*.206,FLOOR+1.51+i*.042,z+side*.047,.163,.297,.012,tint,
          {material:24,wx:.06,wy:.06,roll:(i-1)*.036,solid:false});
      }
    }
    // Enamel plates are legible from both the deck and the approach to the stairs.
    for(var side of [-1,1]){
      var z=side<0?northDeck+.23:southDeck-.23;
      b.part(id+"-upper-badge-"+side,stair,DECK+2.16,z,.48,.276,.14,IRON,{...METAL,...SURFACE});
      b.text(id+"-upper-text-"+side,"2F",stair,DECK+2.165,z+side*.18,CREAM,.109,{yaw:side>0?0:Math.PI});
      for(var x of [stair-.14,stair+.14]){
        b.beam(id+"-sign-hanger-"+side+"-"+x,[x,DECK+2.29,z],[x,FLOOR+HEIGHT-.04,z],.025,
          IRON,{...METAL,...SURFACE});
      }
    }
  }

  return Object.freeze({create:create});
});
