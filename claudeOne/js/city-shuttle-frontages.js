/* Street-level details on the working docks and in the east-bank office court. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors);
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleFrontages=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";
  var PAINT_BASE=104,PALETTE_COUNT=2,QUAY_SIGN=53;
  var DOCK={x:1510.30,z:-752.40},QUAY={x:-831.22,z:-566.94};
  var SPAWNS=[
    {id:"dock-repair-painted-shutter",name:"东港机修村 · 藍蟹捲閘",x:1507.65,y:2.10,z:-748.02,yaw:.50,pitch:-.05},
    {id:"dock-repair-salvage-mark",name:"东港机修村 · 工料手繪牌",x:1479.74,y:2.12,z:-749.50,yaw:2.44,pitch:-.045},
    {id:"finance-quay-arcade",name:"金融城东岸 · 濱廊內街",x:-843.9,y:2.18,z:-558.75,yaw:1.24,pitch:-.105}
  ];
  var STEEL={material:21},PAINTED={material:22,detail:44,wx:.13,wy:.135},WOOD={material:26,wx:.19,wy:.33};
  var STONE={material:41,wx:1.1,wy:.58},PAVING={material:24,wx:.95,wy:.63,solid:false};

  function paintFor(lot){
    if(lot==="parcel-2-0-1")return PAINT_BASE;
    if(lot==="parcel-3-0-0")return PAINT_BASE+1;
  }

  function paintTile(ctx,index,x,y,w,h){
    ctx.save();ctx.translate(x,y);ctx.scale(w/256,h/128);
    ctx.beginPath();ctx.rect(4,4,248,120);ctx.clip();
    ctx.lineCap="round";ctx.lineJoin="round";
    function stroke(d,tint,width){ctx.strokeStyle=tint;ctx.lineWidth=width;ctx.stroke(new Path2D(d));}
    function fill(d,tint){ctx.fillStyle=tint;ctx.fill(new Path2D(d));}
    if(index===0){
      var claws="M109 54Q81 64 65 44Q51 29 57 12L71 30L86 20Q92 35 75 44Q89 55 104 48 M153 51Q173 49 181 37Q168 30 176 15L191 26L204 12Q210 32 192 43Q185 58 155 59";
      var shell="M99 42Q115 37 129 43Q147 38 161 47L166 63Q158 73 144 78L109 77Q94 70 93 58Z";
      var legs="M103 58L83 65L72 80 M110 69L96 80L92 91 M149 69L164 82L166 93 M158 58L181 67L191 83";
      stroke(claws,"#29464d",8.5);stroke(legs,"#29464d",6.6);stroke(shell,"#263c43",8.2);
      fill(claws,"#508d93");fill(shell,"#66a9a9");
      stroke(claws,"#699da2",4.7);stroke(legs,"#609a99",3.6);
      stroke("M110 52Q119 49 129 53Q138 51 146 54 M112 60L111 63 M145 60L145 63 M119 67Q129 71 139 68","#293e42",2.6);
      stroke("M100 45L95 37 M149 45L154 36 M124 78L124 84 M185 74L182 90","#6ba2a1",2.1);
      stroke("M62 102Q103 87 156 98T207 94 M95 112Q148 104 184 108","#d79955",2.6);
      stroke("M61 108L55 116 M197 93L212 88","#c28555",2.2);
      ctx.font="italic bold 15px 'Arial',sans-serif";ctx.textAlign="center";ctx.fillStyle="#e3c89c";
      ctx.fillText("BLUE CRAB / 04",132,102,141);
    }else{
      var ribbon="M40 95L58 45L74 62L102 27L120 49L144 34L161 60L188 46L211 74L194 92L173 79L148 100L121 75L94 89L72 77L47 108Z";
      stroke(ribbon,"#44372d",8.1);fill(ribbon,"#8e5844");
      stroke("M50 90L65 56L76 72L105 38L120 60L140 46L158 74L187 56L200 72 M68 102L95 99L114 87 M148 111L165 101L184 99","#d59b69",3.9);
      stroke("M41 81L53 60 M172 68L182 77 M79 86L73 98 M198 87L200 100","#5b4639",2.4);
      ctx.font="italic bold 15px 'Arial',sans-serif";ctx.textAlign="center";ctx.fillStyle="#f4d6a6";
      ctx.fillText("GEAR & BOLT",133,74,130);
    }
    ctx.restore();
  }

  function dock(b){b.site("dock-repair-frontage","东港蓝蟹修理铺",DOCK.x,DOCK.z,"旧卷闸上的手绘招贴，贴墙停着手推架、轮胎和整理旧料用的窄台。",function(b){
    var iron=[.306,.345,.322],rust=[.484,.369,.257],rubber=[.195,.209,.194],paper=[.574,.521,.407];
    var x=3.80,z=.32;
    for(var foot of [-.46,.46]){
      b.part("trolley-runner-"+foot,x+foot,.51,z,.13,.28,.53,rust,STEEL);
      b.beam("trolley-upright-"+foot,[x+foot,.53,z-.18],[x+foot,1.31,z-.18],.065,iron,STEEL);
      b.cylinder("trolley-wheel-"+foot,x+foot,.478,z+.19,.105,.11,.105,rubber,{roll:Math.PI/2,material:21});
    }
    b.part("trolley-deck",x,.67,z,.99,.112,.52,[.46,.372,.273],WOOD);
    b.beam("trolley-handle",[x-.46,1.31,z-.18],[x+.46,1.31,z-.18],.074,iron,STEEL);
    b.part("parts-tray",x+.11,.779,z,.58,.11,.36,iron,PAINTED);
    for(var i=0;i<7;i++){
      var px=x-.12+(i%4)*.131,pz=z-.09+Math.floor(i/4)*.143;
      b.cylinder("mixed-fasteners-"+i,px,.844,pz,.042+(i%3)*.012,.041,.045,i%2?rust:iron,{material:21,solid:false});
    }
    b.part("reused-wall-bracket",x-.58,2.24,-.008,.68,.18,.092,rust,STEEL);
    for(var i=0;i<2;i++)b.part("backing-patch-"+i,-3.13-i*.32,2.21-i*.28,-.019,.168,.245,.012,paper,
      {material:26,roll:i*.07,solid:false});
    for(var [i,p] of [[-3.5,.37,0],[2.47,.65,.20],[3.83,.95,.06],[4.38,1.22,.11]].entries()){
      b.part("fallen-scrap-"+i,p[0],.388,p[1],.134+i*.035,.012,.087+i*.031,i%2?paper:rust,
        {material:26,yaw:p[2]+i*.419,solid:false});
    }
    b.part("previous-threshold-repair",.08,.386,.52,5.7,.015,.63,[.373,.369,.322],PAVING);
  },{kind:"frontage-art"});}

  function quay(b,Alley){b.site("finance-quay-frontage","金融城滨廊内街",QUAY.x,QUAY.z,"玻璃楼的内街保留双向步行线，中间是整石座椅、绿植、照明与线性排水。",function(b){
    var brass=[.606,.482,.301],dark=[.235,.291,.280],limestone=[.684,.676,.584],oak=[.512,.392,.266];
    b.part("directory-frame",-2.80,1.80,.050,2.30,.65,.098,brass,STEEL);
    Alley.chineseSign(b,"quay-directory",-2.80,1.80,.111,2.18,.54,0,QUAY_SIGN,dark,false);
    for(var [i,x] of [-7.30,-2.15,3.03].entries()){
      var z=6.28;
      b.part("stone-island-"+i,x,.39,z,3.67,.049,1.54,limestone,PAVING);
      b.part("seat-support-"+i,x,.601,z,2.53,.39,.61,limestone,STONE);
      for(var j=0;j<7;j++)b.part("oak-seat-"+i+"-"+j,x,.836,z-.303+j*.101,2.88,.083,.088,oak,WOOD);
      for(var end of [-1,1])b.beam("seat-metal-edge-"+i+"-"+end,[x-1.44,.836,z+end*.365],[x+1.44,.836,z+end*.365],.028,brass,STEEL);
      var lampX=x+1.62,lampZ=z+.37;
      b.cylinder("court-lamp-sock-"+i,lampX,.49,lampZ,.135,.26,.135,dark,STEEL);
      b.cylinder("court-lamp-stem-"+i,lampX,1.54,lampZ,.044,2.0,.044,brass,STEEL);
      b.part("court-lamp-hood-"+i,lampX,2.62,lampZ,.57,.12,.245,dark,STEEL);
      b.part("court-lamp-diffuser-"+i,lampX,2.544,lampZ,.48,.046,.19,[.983,.855,.634],
        {material:6,emission:1.96,parameter:4.8,solid:false});
    }
    for(var [i,x] of [-9.30,-4.67,.50,5.06].entries()){
      var z=6.25;
      b.cylinder("stone-planter-"+i,x,.73,z,.470,.74,.472,limestone,{material:41,parameter:1.14});
      b.cylinder("mulch-"+i,x,1.074,z,.438,.05,.438,[.24,.209,.161],{material:7,parameter:1});
      b.cylinder("shade-tree-trunk-"+i,x,1.79,z,.052,1.41,.052,[.399,.344,.252],WOOD);
      for(var j=0;j<6;j++){
        var angle=j*2.399;
        b.ball("wax-tree-crown-"+i+"-"+j,x+Math.cos(angle)*.39,2.38+(j%3)*.175,z+Math.sin(angle)*.39,
          .44,.372,.427,[.269+(j%3)*.029,.419+(j%2)*.042,.291],{material:4,detail:6,solid:false});
      }
    }
    b.part("drain-channel",-2.13,.385,4.93,18.01,.013,.138,[.227,.287,.277],PAVING);
    for(var i=0;i<40;i++)b.part("drain-grate-"+i,-11.00+i*.449,.395,4.93,.029,.011,.142,brass,{material:21,solid:false});
  },{kind:"frontage-court"});}

  // The lot lies beyond the dock-village foundations, behind the north
  // sidewalk. No city lane or existing building is replaced by this infill.
  var YARD_WALK=.35,YARD_PARK=.18;
  var YARD_ROUTE=Object.freeze([
    [1471.16,-819],[1471.16,-834.12],[1484.50,-834.12],[1484.50,-859.25]
  ].map(Object.freeze));
  var YARD_BOUNDS=Object.freeze([1474,-861,1494,-840]);
  var YARD_ANCHORS=Object.freeze([
    {id:"dock-yard-tea-drinker",anchor:"dock-yard-tea-table",x:1488.67,y:YARD_WALK,z:-850.65,yaw:Math.PI/2,profile:6,mode:"eat"},
    {id:"dock-yard-game-partner",anchor:"dock-yard-tea-table",x:1490.65,y:YARD_WALK,z:-850.65,yaw:-Math.PI/2,profile:23,mode:"sit"},
    {id:"dock-yard-tea-keeper",anchor:"dock-yard-tea-counter",x:1492.31,y:YARD_WALK,z:-847.24,yaw:-Math.PI/2,profile:16,mode:"talk"},
    {id:"dock-yard-bench-reader",anchor:"dock-yard-rest-bench",x:1490.37,y:YARD_WALK,z:-856.98,yaw:-Math.PI/2,profile:18,mode:"sit-phone"}
  ].map(Object.freeze));
  var YARD_GATE=Object.freeze({route:"dock-village-perimeter-0",pose:Object.freeze([1484.5,.389,-834.12]),
    radius:1.13,northOnly:true});
  var YARD_HOURS=Object.freeze([360,1320]);
  function fixedSlots(id){
    return YARD_ANCHORS.filter(function(a){return a.anchor===id;}).map(function(a){
      return Object.freeze({id:id+"/"+a.id,pose:Object.freeze([a.x,a.y,a.z]),yaw:a.yaw,mode:a.mode,fixed:a.id});
    });
  }
  function activity(id,facility,guest){
    var slots=fixedSlots(id);
    if(guest)slots.push(Object.freeze({...guest,pose:Object.freeze(guest.pose),
      inbound:Object.freeze(guest.inbound.map(Object.freeze)),outbound:Object.freeze(guest.outbound.map(Object.freeze))}));
    return Object.freeze({id:id,facilityId:"metro/dock-yard-microlot/"+facility,hours:YARD_HOURS,
      group:"dock-yard-gate",groupCapacity:1,gate:YARD_GATE,capacity:slots.length,slots:Object.freeze(slots)});
  }
  var YARD_ACTIVITY_SITES=Object.freeze([
    activity("dock-yard-tea-counter","tea-counter",{
      id:"dock-yard-tea-counter/order",pose:[1490.43,YARD_WALK,-846.63],yaw:Math.PI/2,mode:"buy",seconds:8.6,
      inbound:[[1484.10,.389,-835.15],[1484.10,YARD_WALK,-846.25],[1487.00,YARD_WALK,-846.63]],
      outbound:[[1489.56,YARD_WALK,-847.50],[1485.06,YARD_WALK,-847.50],[1485.06,.389,-835.12]]
    }),
    activity("dock-yard-tea-table","tea-game-table",{
      id:"dock-yard-tea-table/chat",pose:[1489.64,YARD_WALK,-851.91],yaw:0,mode:"talk",seconds:10.2,
      inbound:[[1484.10,.389,-835.15],[1484.10,YARD_WALK,-852.40],[1489.64,YARD_WALK,-852.40]],
      outbound:[[1489.00,YARD_WALK,-853.21],[1485.06,YARD_WALK,-853.21],[1485.06,.389,-835.12]]
    }),
    activity("dock-yard-rest-bench","rest-bench",null)
  ]);
  var CORD={material:21,glyph:"-",solid:false};
  var IRON=[.252,.320,.319],UNDERCOAT=[.302,.299,.277],DECK=[.47,.46,.411],MILK=[.82,.756,.572],
    RED=[.645,.304,.227],TEAL=[.177,.476,.442],AMBER=[.98,.67,.32],
    ASPHALT=[.21,.229,.212],WOODBLOCK=[.491,.348,.233];
  function feature(b,records,id,evidence,draw){
    var start=b.objects.length,site=b.current.id;
    draw();
    records.push(Object.freeze(Object.assign({id:site+"/"+id,groundY:YARD_WALK,
      render:"native-webgl2-instanced",instanceRefs:Object.freeze(b.objects.slice(start).map(function(p){return p.id;}))},evidence)));
  }
  function projection(b,records,Alley,id,x,z,direction,trade){
    var horizontal=direction==="west",y=5.48,boxWidth=1.33,boxY=1.67,
      faceX=horizontal?x-.88:x,faceZ=horizontal?z:z-.88,rot=horizontal?0:Math.PI/2;
    feature(b,records,id,{kind:"sign",mount:"projecting",groundY:.389,y:y,projection:1.60},function(){
      for(var k of [-1,1]){
        var braceY=y+k*.69;
        b.beam(id+"-hanger-"+k,[x,braceY,z],[faceX,braceY,faceZ],.084,IRON,STEEL);
      }
      b.part(id+"-body",faceX,y,faceZ,boxWidth,boxY,.176,IRON,{yaw:rot,material:21});
      for(var side of [-1,1]){
        var panelX=horizontal?faceX:faceX+side*.104,panelZ=horizontal?faceZ+side*.104:faceZ,
          insetRot=rot+(side<0?Math.PI:0);
        b.part(id+"-rubber-seam-"+side,panelX,y,panelZ,1.22,1.52,.045,UNDERCOAT,{yaw:insetRot,material:21});
        for(var j of [-1,1]){
          var dd=j*.575;
          b.part(id+"-border-"+side+"-"+j,panelX+(horizontal?dd:side*.027),y,panelZ+(horizontal?side*.027:dd),
            .052,1.53,.039,trade?TEAL:RED,{yaw:insetRot,material:6,emission:1.52,solid:false});
        }
        // Existing atlas lettering is not squeezed into a fake vertical texture:
        // this sign carries a stacked route number above a two-sided maker tile.
        b.text(id+"-mark-"+side,trade?"04":"07",panelX+(horizontal?0:side*.049),y+.33,
          panelZ+(horizontal?side*.049:0),MILK,.27,{yaw:insetRot});
      }
      Alley.chineseSign(b,id+"-enamel",faceX,y-.43,faceZ,1.06,.48,rot,trade?1:10,IRON,true);
    });
  }
  function paintedAwning(b,records,id,x,z){
    feature(b,records,id,{kind:"street-prop",groundY:.389,y:3.25,overhang:1.80},function(){
      var z0=z-1.90,cell=.38,span=1.80;
      for(var i=0;i<10;i++){
        var a=z0+i*cell,c=a+cell+.008;
        var A=[x,3.62,a],B=[x,3.62,c],C=[x-span,3.20,c],D=[x-span,3.20,a];
        var tint=i%2===0?RED:MILK,cloth={material:13,solid:true,glyph:"-"};
        b.triangle(id+"-skin-"+i+"a",[A,B,C],tint,cloth);b.triangle(id+"-skin-"+i+"b",[A,C,D],tint,cloth);
        b.part(id+"-scallop-"+i,x-span,3.105,(a+c)/2,.043,.195,c-a,tint,{material:13,solid:false});
      }
      for(var side of [-1,1]){
        var e=z+side*1.86;
        b.beam(id+"-rib-"+side,[x,3.62,e],[x-span,3.194,e],.061,IRON,STEEL);
        b.beam(id+"-brace-"+side,[x,3.14,e],[x-span,3.19,e],.044,IRON,STEEL);
      }
      b.beam(id+"-gutter",[x-span,3.187,z0],[x-span,3.187,z0+cell*10],.052,IRON,STEEL);
    });
  }
  function lamp(b,records,id,x,z,h){
    feature(b,records,id,{kind:"street-prop",y:YARD_WALK+Math.min(h*.53,3.22)},function(){
      b.cylinder(id+"-socket",x,YARD_WALK+.14,z,.139,.28,.139,UNDERCOAT,{material:41});
      b.cylinder(id+"-shaft",x,YARD_WALK+h/2,z,.061,h,.063,IRON,STEEL);
      b.beam(id+"-gooseneck",[x,YARD_WALK+h-.06,z],[x-.52,YARD_WALK+h+.05,z],.067,IRON,STEEL);
      b.part(id+"-hood",x-.50,YARD_WALK+h+.028,z,.37,.104,.271,IRON,STEEL);
      b.part(id+"-light",x-.50,YARD_WALK+h-.045,z,.32,.060,.220,AMBER,
        {material:6,emission:2.9,parameter:13,solid:false});
    });
  }
  function festoon(b,records,id,a,d,drop){
    feature(b,records,id,{kind:"street-prop",y:(a[1]+d[1])*.5-drop*.75},function(){
      // Cubic Bézier, with the two inner control points pulled below span.
      var b1=[(2*a[0]+d[0])/3,(2*a[1]+d[1])/3-drop,(2*a[2]+d[2])/3],
        c=[(a[0]+2*d[0])/3,(a[1]+2*d[1])/3-drop,(a[2]+2*d[2])/3];
      function at(t){
        var u=1-t;
        return a.map(function(v,i){return v*u*u*u+3*b1[i]*u*u*t+3*c[i]*u*t*t+d[i]*t*t*t;});
      }
      for(var i=0;i<20;i++){
        var p=at(i/20),q=at((i+1)/20);
        b.beam(id+"-cord-"+i,p,q,.039,IRON,CORD);
        if(i%3!==2)continue;
        b.cylinder(id+"-cap-"+i,q[0],q[1]-.084,q[2],.057,.145,.057,IRON,CORD);
        var tint=i%2?AMBER:[.66,.82,.68];
        b.ball(id+"-bulb-"+i,q[0],q[1]-.193,q[2],.079,.105,.073,tint,
          {material:6,emission:1.48,parameter:3.5,solid:false});
      }
    });
  }
  function bench(b,records,id,x,z){
    feature(b,records,id,{kind:"street-prop",y:YARD_WALK+.54,activity:"dock-yard-rest-bench"},function(){
      for(var k of [-1,1]){
        b.part(id+"-cast-foot-"+k,x,YARD_WALK+.24,z+k*.71,.43,.48,.087,IRON,STEEL);
        b.beam(id+"-back-angle-"+k,[x+.14,YARD_WALK+.33,z+k*.71],[x+.25,YARD_WALK+1.02,z+k*.71],.073,IRON,STEEL);
      }
      for(var slat=0;slat<5;slat++){
        b.part(id+"-seat-slat-"+slat,x-.209+slat*.083,YARD_WALK+.48,z,.074,.065,1.84,WOODBLOCK,WOOD);
      }
      for(var r=0;r<3;r++)b.part(id+"-back-slat-"+r,x+.23+r*.015,YARD_WALK+.73+r*.108,z,.078,.089,1.83,WOODBLOCK,WOOD);
    });
  }
  function changeBoard(b,records,Alley,x,z){
    feature(b,records,"change-board",{kind:"street-prop",y:YARD_WALK+1.6},function(){
      for(var k of [-1,1])b.beam("chalk-leg-"+k,[x,YARD_WALK,z+k*.55],[x,YARD_WALK+2.17,z+k*.55],.082,IRON,STEEL);
      b.part("chalk-bezel",x,YARD_WALK+1.55,z,.142,.935,1.25,WOODBLOCK,WOOD);
      b.part("chalk-slate",x-.083,YARD_WALK+1.55,z,.028,.81,1.125,[.153,.231,.209],{material:24,solid:false});
      b.text("chalk-board-route","04",x-.105,YARD_WALK+1.67,z,MILK,.242,{yaw:-Math.PI/2});
      Alley.chineseSign(b,"yard-direction",x-.104,YARD_WALK+1.29,z,1.08,.38,-Math.PI/2,1,IRON);
      b.part("board-top-tin",x,YARD_WALK+2.082,z,.375,.072,1.43,IRON,STEEL);
    });
  }
  function teaStall(b,records,Alley){
    var x=1490.40,z=-847.05,top=YARD_WALK+1.07;
    feature(b,records,"tea-shed",{kind:"street-prop",y:3.12},function(){
      for(var side of [-1,1])for(var end of [-1,1]){
        var px=x+side*2.78,pz=z+end*2.19,roof=3.58+end*.208;
        b.part("shed-post-base-"+side+"-"+end,px,YARD_WALK+.102,pz,.28,.204,.28,DECK,{material:41});
        b.beam("shed-column-"+side+"-"+end,[px,YARD_WALK+.19,pz],[px,roof,pz],.103,IRON,STEEL);
      }
      for(var j=0;j<29;j++){
        var dx=x-2.98+j*.211,tint=j%6===0?MILK:j%3===0?[.266,.434,.387]:TEAL;
        b.beam("shed-rib-"+j,[dx,3.31,z-2.39],[dx,3.83,z+2.39],.239,tint,{material:22,glyph:"=",wy:.100});
      }
      b.beam("shed-north-fascia",[x-3.03,3.30,z-2.42],[x+3.06,3.30,z-2.42],.123,IRON,STEEL);
      b.beam("shed-south-fascia",[x-3.03,3.78,z+2.42],[x+3.06,3.78,z+2.42],.123,IRON,STEEL);
      b.part("shed-hot-light",x,3.316,z-.73,2.88,.073,.136,MILK,
        {material:6,emission:3.2,parameter:11,solid:false});
      Alley.chineseSign(b,"shift-tea-board",x+.16,2.97,z+2.41,2.49,.48,0,1,IRON,true);
    });
    feature(b,records,"tea-counter",{kind:"street-prop",y:top,activity:"dock-yard-tea-counter"},function(){
      b.part("counter-frame",1491.56,YARD_WALK+.53,-846.73,.73,1.06,2.19,IRON,STEEL);
      b.part("counter-top",1491.56,top,-846.73,.81,.092,2.26,WOODBLOCK,WOOD);
      for(var k=0;k<9;k++)b.part("counter-enameled-tile-"+k,1491.184,YARD_WALK+.59,-847.70+k*.243,
        .024,.418,.235,k%4===0?MILK:TEAL,{material:23,solid:false});
      b.cylinder("water-urn-body",1491.51,top+.34,-847.34,.213,.545,.219,IRON,{material:21,glyph:"o"});
      b.cylinder("water-urn-lid",1491.51,top+.625,-847.34,.225,.043,.226,AMBER,{material:21});
      b.cylinder("water-urn-grip",1491.51,top+.675,-847.34,.056,.057,.056,WOODBLOCK,{material:26});
      b.beam("water-urn-tap",[1491.24,top+.188,-847.35],[1491.35,top+.188,-847.35],.049,AMBER,STEEL);
      for(var c=0;c<5;c++)b.cylinder("paper-cup-stack-"+c,1491.47+(c%2)*.126,
        top+.105+Math.floor(c/2)*.083,-846.38+(c%3)*.125,.051,.111,.050,c%2?MILK:RED,{material:13,solid:false});
    });
    feature(b,records,"bottle-cooler",{kind:"street-prop",y:YARD_WALK+.85},function(){
      b.part("cooler-body",1492.65,YARD_WALK+.89,-845.67,.71,1.78,.81,[.408,.52,.432],{material:22});
      b.glass("cooler-window",1492.294,YARD_WALK+1.18,-845.67,.036,1.06,.661,[.248,.447,.44],{material:16,emission:.23,solid:false});
      b.part("cooler-night-light",1492.271,YARD_WALK+1.62,-845.67,.028,.083,.58,[.59,.91,.75],{material:6,emission:1.15,solid:false});
      b.part("cooler-handle",1492.248,YARD_WALK+1.16,-845.347,.053,.36,.063,IRON,STEEL);
      for(var row=0;row<3;row++)for(var col=0;col<4;col++){
        b.cylinder("cooler-drink-"+row+"-"+col,1492.284,YARD_WALK+.86+row*.239,-845.91+col*.155,
          .057,.156,.055,col%3===0?AMBER:TEAL,{material:21,solid:false});
      }
    });
  }
  function gameTable(b,records){
    var x=1489.66,z=-850.65,tableY=YARD_WALK+.756;
    feature(b,records,"tea-game-table",{kind:"street-prop",y:tableY,activity:"dock-yard-tea-table"},function(){
      b.part("checker-table-slab",x,tableY-.034,z,1.28,.086,1.27,WOODBLOCK,WOOD);
      for(var ix of [-1,1])for(var iz of [-1,1]){
        b.part("checker-frame-"+ix+"-"+iz,x+ix*.51,YARD_WALK+.355,z+iz*.51,.073,.71,.075,IRON,STEEL);
      }
      for(var row=0;row<8;row++)for(var col=0;col<8;col++){
        b.part("checker-square-"+row+"-"+col,x-.357+col*.102,tableY+.019,z-.357+row*.102,.102,.014,.102,
          (row+col)%2===0?IRON:MILK,{material:26,solid:false});
      }
      for(var [i,p] of [[-2,-2],[0,2],[2,0],[-2,2],[1,-3],[3,1]].entries()){
        b.cylinder("checker-chip-"+i,x+(p[0]-.5)*.102,tableY+.042,z+(p[1]-.5)*.102,.035,.035,.035,
          i%2===0?RED:TEAL,{material:21,solid:false});
      }
      for(var side of [-1,1]){
        var sx=x+side*.99;
        b.part("folding-stool-seat-"+side,sx,YARD_WALK+.448,z,.403,.069,.43,side<0?RED:TEAL,{material:13});
        for(var k of [-1,1])b.beam("folding-stool-leg-"+side+"-"+k,
          [sx-.177,YARD_WALK+.032,z+k*.153],[sx+.155,YARD_WALK+.428,z+k*.153],.037,IRON,STEEL);
        b.beam("folding-stool-cross-"+side,[sx+.174,YARD_WALK+.035,z-.165],[sx-.156,YARD_WALK+.431,z+.165],.038,IRON,STEEL);
      }
      for(var j of [-1,1])b.cylinder("glazed-tea-cup-"+j,x+j*.51,tableY+.055,z+j*.461,.069,.104,.069,MILK,{material:21,solid:false});
    });
  }
  function parkedCar(b,id,spec){
    var x=1479.94,z=spec.z,start=b.objects.length;
    // Reuse the same road-vehicle meshes and use real visible body pieces as
    // colliders. Glass and fine decoration don't become invisible blockers.
    var geometry={site:function(slot,name,px,pz,description,draw){
      b.site(slot,name,px,pz,"停在自有停车岛的无司机车辆",function(){draw(geometry);},{kind:"curb-parked"});
    },part:function(name,a,y,c,w,h,d,tint,options){
      var solid=/^(chassis|cabin-floor|front-body|rear-body|hood|boot|cabin-roof|lower-sill-|door-[+-]?1$|.*wheel-.*rubber)/.test(name.slice(id.length));
      b.part(name,a,y,c,w,h,d,tint,Object.assign({},options,{solid:solid}));
    },beam:b.beam.bind(b),ring:b.ring.bind(b)};
    Actors.drawVehicle(geometry,id,{x:x,y:YARD_PARK-.009,z:z,yaw:spec.yaw},
      {type:spec.type,paint:spec.tint,driver:false,parked:true,hideDriver:true},0,66);
    var site=b.sites[b.sites.length-1];
    site.streetObjects=Object.freeze([Object.freeze({
      id:site.id+"/parked",kind:"vehicle",placement:"curb",stationary:true,
      x:x,z:z,groundY:YARD_PARK,y:spec.type==="van"?1.44:1.18,
      length:spec.type==="van"?5.2:4.6,width:spec.type==="van"?2.12:1.94,
      render:"native-webgl2-instanced",instanceRefs:Object.freeze(b.objects.slice(start).map(function(o){return o.id;}))
    })]);
  }
  function dockYard(b,Alley){
    var social=[],outer=[];
    var entry=b.site("dock-yard-wayfinding","東港機修村 · 北口棚牌",0,0,"沿用現有西側、北側步行線。舊街屋上有焊接挑牌、條紋雨棚與通往茶檔的燈線。",function(){
      paintedAwning(b,outer,"west-rolled-awning",1473.00,-824.61);
      projection(b,outer,Alley,"repair-blade",1472.99,-821.94,"west",false);
      projection(b,outer,Alley,"tea-yard-blade",1482.02,-832.00,"north",true);
    },{kind:"frontage-art"});
    entry.streetObjects=Object.freeze(outer);
    var site=b.site("dock-yard-microlot","東港機修村 · 交班茶棚",0,0,
      "空草地改成不占道路的修車停放灣、交班茶棚與棋桌；帶延續既有步行線的北口。",function(){
      b.part("service-bay-asphalt",1484,.035,-850.5,20,.290,21,ASPHALT,{material:24,wx:2.95,wy:1.31});
      b.part("raised-pedestrian-island",1487.65,.256,-850.5,12.70,.188,21,DECK,
        {material:24,wx:.86,wy:.675,glyph:"-"});
      // The west lip is 17cm higher than the parking lane; corners far from
      // the through walking path carry gutters and physically separate tyres.
      b.part("island-curb",1481.33,.266,-850.50,.173,.168,20.95,MILK,{material:41});
      b.part("island-drain",1481.180,.183,-850.50,.159,.012,20.67,IRON,{material:21,solid:false});
      Alley.approach(b,{id:"north-yard-walk-approach",axis:"z",cross:1484.5,start:-840.04,end:-837.72,
        low:YARD_WALK,high:.36,width:2.97});
      for(var j=0;j<13;j++)b.part("entrance-tactile-"+j,1483.32+j*.196,.363,-839.62,.138,.019,.458,[.59,.46,.271],
        {material:24,solid:false});
      for(var row=0;row<3;row++){
        var pz=-857.6+row*6.17;
        b.part("bay-marking-west-"+row,1478.58,YARD_PARK+.008,pz,.092,.013,5.73,MILK,{material:24,solid:false});
        for(var end of [-1,1]){
          b.part("bay-marking-end-"+row+"-"+end,1479.80,YARD_PARK+.009,pz+end*2.88,2.55,.013,.089,MILK,{material:24,solid:false});
        }
      }
      changeBoard(b,social,Alley,1486.72,-840.96);
      lamp(b,social,"nearest-worklamp",1487.48,-842.34,5.84);
      lamp(b,social,"last-worklamp",1486.87,-858.66,5.24);
      festoon(b,social,"across-entrance-string",[1482.05,6.37,-832.02],[1487.48,6.14,-842.34],.94);
      festoon(b,social,"yard-light-string",[1487.48,6.14,-842.34],[1486.87,5.56,-858.66],1.13);
      teaStall(b,social,Alley);
      gameTable(b,social);
      bench(b,social,"rest-bench",1490.37,-856.98);
      feature(b,social,"windbreak-planter",{kind:"street-prop",y:YARD_WALK+.66},function(){
        var x=1491.86,z=-858.96;
        b.cylinder("steel-planter-foot",x,YARD_WALK+.244,z,.79,.488,.73,IRON,{material:22,wy:.045});
        b.cylinder("planter-soil",x,YARD_WALK+.506,z,.731,.072,.66,[.252,.205,.142],{material:7});
        b.tree("planter-oil-tea",x,z,[[0,0,0,0,2.99,.06,.152],[0,2.68,.04,-.43,3.52,.14,.041]],
          [[.04,3.25,.13,1.30,1.10,1.13],[-.71,2.94,.19,.718,.73,.82],[.45,3.59,-.39,.64,.91,.77]],
          [.26,.44,.253],YARD_WALK+.48,6);
      });
      feature(b,social,"closed-lid-bin",{kind:"street-prop",y:YARD_WALK+.53},function(){
        b.part("rolling-bin-case",1487.71,YARD_WALK+.462,-855.50,.56,.879,.63,[.237,.359,.288],{material:22});
        b.part("rolling-bin-lid",1487.71,YARD_WALK+.946,-855.52,.61,.096,.69,IRON,STEEL);
        for(var side of [-1,1])b.cylinder("rolling-bin-wheel-"+side,1487.71+side*.23,YARD_WALK+.092,-855.28,
          .102,.083,.102,UNDERCOAT,{material:21,roll:Math.PI/2});
      });
    },{kind:"micro-lot",bounds:YARD_BOUNDS});
    Object.assign(site,{x:1484.50,z:-849.95,streetObjects:Object.freeze(social)});
    parkedCar(b,"dock-yard-van",{type:"van",z:-857.60,yaw:Math.PI,tint:[.468,.541,.485]});
    parkedCar(b,"dock-yard-saloon",{type:"car",z:-851.43,yaw:Math.PI,tint:[.551,.292,.224]});
    parkedCar(b,"dock-yard-blue",{type:"car",z:-845.26,yaw:0,tint:[.30,.431,.536]});
  }

  // A bench backs directly onto the recess wall. All measurements are
  // relative to the operator, with the same axes as the wrist targets.
  function dockBench(b,Alley,bay){
    const {id,trade,sign,signboard,anchor}=bay,slot=anchor.slots[0];
    const [x,floor,z]=slot.pose,px=depth=>x+sign*depth,pz=side=>z-sign*side;
    function box(key,side,y,depth,w,h,d,tint,finish=STEEL){
      b.part(id+key,px(depth),y,pz(side),d,h,w,tint,finish);
    }
    function disc(key,y,depth,radius,length,tint){
      b.cylinder(id+key,px(depth),y,z,radius,length,radius,tint,{material:21,roll:Math.PI/2});
    }
    const tint=trade==="rim"?RED:trade==="reel"?TEAL:IRON;
    box("",0,(floor+1.06)/2,.811,1.96,1.06-floor,.53,tint,PAINTED);
    box("-top",0,1.095,.788,2.02,.07,.57,WOODBLOCK,WOOD);
    for(const side of [-1,1]){
      box("-drawer"+side,side*.475,.817,.54,.88,.292,.029,UNDERCOAT);
      box("-pull"+side,side*.475,.875,.516,.36,.036,.045,MILK);
      box("-bracket"+side,side*.778,2.38,.848,.057,.156,.456,tint);
    }
    box("-shade",0,2.502,.753,2.14,.077,.646,tint);
    box("-strip",0,2.456,.57,1.68,.026,.098,MILK,{material:6,emission:1.56,solid:false});
    Alley.chineseSign(b,id+"-board",px(1.005),2.91,z,2.05,.526,-slot.yaw,signboard,MILK);
    if(trade==="lamp"){
      box("-switchboard",0,1.388,.834,1.43,.513,.366,TEAL);
      box("-track",.177,1.398,.643,.055,.309,.043,IRON);
      for(const side of [-1,1]){
        const lens=side<0?AMBER:[.51,.86,.82];
        b.cylinder(id+"-foot"+side,px(.801),1.682,pz(.43*side),.174,.08,.174,IRON,STEEL);
        b.cylinder(id+"-lens"+side,px(.801),1.878,pz(.43*side),.144,.313,.144,lens,
          {material:16,emission:.27,glyph:"o"});
        b.cylinder(id+"-hood"+side,px(.801),2.064,pz(.43*side),.177,.068,.177,IRON,STEEL);
        for(const bar of [-1,1])box("-guard"+side+"-"+bar,.43*side+.123*bar,1.886,.72,.021,.36,.021,MILK);
      }
    }else{
      const reel=trade==="reel";
      box("-stand",0,1.395,.996,.16,.526,.123,tint);
      disc("-axle",1.56,.827,.053,.374,IRON);
      if(reel){
        disc("-rear",1.56,.906,.269,.035,tint);
        disc("-rope",1.56,.765,.213,.252,WOODBLOCK);
        disc("-flange",1.56,.625,.269,.036,tint);
        for(let i=0;i<5;i++)disc("-turn"+i,1.56,.68+i*.044,.218,.016,MILK);
        box("-guide",-.387,1.393,.814,.071,.53,.106,IRON);
        box("-line",-.265,1.594,.726,.316,.03,.032,MILK);
      }else{
        disc("-tread",1.56,.755,.337,.23,[.113,.139,.137]);
        disc("-rim",1.56,.63,.245,.052,MILK);
        disc("-hub",1.56,.60,.184,.022,IRON);
        box("-gauge",-.396,1.382,.748,.059,.502,.051,TEAL);
        box("-feeler",-.379,1.59,.748,.083,.034,.027,MILK);
      }
      // The left hand braces the fixed guide while the right one turns.
      box("-grip",-.387,1.55,.673,.042,.056,.232,UNDERCOAT);
      disc("-cap",1.56,.586,.062,.039,AMBER);
    }
  }

  // The worker operates the mechanism only after reaching the bench.
  // The moving pointer and glow are visual parts of the physical machine.
  function dockWork(p,pose,mode,b,events,audio,distance,still){
    const trip=p.activityTrip;
    if(trip.phase!=="dwell"||mode!==trip.slot.mode||p.eventOwned||p.blocked)return false;
    const {slot,anchor,seconds}=trip,job=anchor.dockJob,[x,,z]=slot.pose;
    const lamp=job==="lamp",reel=job==="reel";
    const reach=still?1:Math.min(1,seconds/.55,(slot.seconds-seconds)/.55);
    const clock=still?.86:seconds,step=Math.floor(clock/1.6);
    const angle=clock*(reel?3.5:2.5),radius=reel?.137:.16;
    const grip=lamp?[.177,1.397+.122*Math.cos(clock*Math.PI/1.6),.537]:
      [Math.cos(angle)*radius,1.56+Math.sin(angle)*radius,.511];
    // Blend at the start and end without sliding the crank off its axis.
    const hand=([u,v,w],side)=>[u*reach+side*.18*(1-reach),v-pose.y-.17*(1-reach),w*reach+.24*(1-reach)];
    pose.handTargets=[hand(lamp?[-.25,1.59,.594]:[-.387,1.55,.575],-1),hand(grip,1)];
    pose.lookPitch=.155;
    if(distance>18)return true;
    const title=lamp?"试航灯":reel?"收缆绳":"校轮圈";
    b.site(anchor.id,title,x,z,"",()=>{
      const e=new Actors.Emitter(b,{yaw:slot.yaw});
      if(lamp){
        const side=step%2?1:-1;
        e.beam("lever",[.177,1.397,.651],grip,.031,MILK);
        e.ball("knob",grip,[.042,.042,.042],RED);
        e.ball("signal",[side*.43,1.879,.676],[.111,.132,.065],side<0?AMBER:[.49,.98,.94],
          {material:6,emission:2.76});
      }else{
        e.beam("crank",[0,1.56,.554],[grip[0],grip[1],.554],.039,MILK);
        e.beam("handle",[grip[0],grip[1],.59],grip,.048,RED);
        const r=reel?.226:.302;
        e.part("chalk",[-Math.cos(angle)*r,1.56-Math.sin(angle)*r,reel?.598:.631],[.046,.063,.022],AMBER,{roll:angle});
      }
    });
    audio.push({id:anchor.id+"-"+p.id,kind:lamp?"trail-stamp":"machinery",x,y:1.56,z,
      pitch:lamp?1.32:reel?1.18:.74,gain:lamp?.22:.13,radius:10,oneShot:lamp,event:step});
    if(distance<8){
      const label=lamp?(step%2?"试航灯 · 青灯亮了":"试航灯 · 暖灯亮了"):reel?"收缆绳 · 沿着导轮慢慢收":"校轮圈 · 看黄线过量规";
      events.push({id:anchor.id,kind:"street-life",phase:"dock-work",label,x,y:1.59,z,range:8});
    }
    return true;
  }

  function author(b,Alley){dock(b);quay(b,Alley);dockYard(b,Alley);}
  return Object.freeze({dockBench,dockWork,PAINT_BASE:PAINT_BASE,PALETTE_COUNT:PALETTE_COUNT,SPAWNS:Object.freeze(SPAWNS),YARD_ROUTE:YARD_ROUTE,YARD_BOUNDS:YARD_BOUNDS,YARD_ANCHORS:YARD_ANCHORS,YARD_ACTIVITY_SITES:YARD_ACTIVITY_SITES,paintFor:paintFor,paintTile:paintTile,author:author});
});
