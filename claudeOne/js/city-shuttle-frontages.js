/* Street-level details on the working docks and in the east-bank office court. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleFrontages=api;
})(typeof window!=="undefined"?window:globalThis,function(){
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

  function author(b,Alley){dock(b);quay(b,Alley);}
  return Object.freeze({PAINT_BASE:PAINT_BASE,PALETTE_COUNT:PALETTE_COUNT,SPAWNS:Object.freeze(SPAWNS),paintFor:paintFor,paintTile:paintTile,author:author});
});
