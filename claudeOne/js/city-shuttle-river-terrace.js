/* A three-level public riverfront inserted between the existing street wall and riverwalk. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-alley.js"):root.CityShuttleAlley,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-lighting.js"):root.CityShuttleLighting);
  if(node)module.exports=api;
  if(root)root.CityShuttleRiverTerrace=api;
})(typeof window!=="undefined"?window:globalThis,function(Alley,Actors,Lighting){
  "use strict";
  var ID="silver-terraces",NAME="银湾叠台",X=-1190,Z=620,GROUND=.37,MID=3.8,HIGH=6.28;
  var ALLEY=-17.49,RAMP_Z=8.62,STEP_Z=-5.82,LOW_W=-86.1,HIGH_W=-31,HIGH_E=42,LOW_E=90.2;
  var FLIGHT_HEIGHT=1.78,CAFE={x:24.80,z:-6.49,y:MID+.757},SCOPE={x:-18.54,z:-2.72,y:HIGH};
  var SEAT_Z=CAFE.z-.815, NOTEBOOK_Z=CAFE.z-.270;
  var SERVICE={x:32.41,z:-9.705};
  var SIGN={x:22.68,y:MID+1.47,z:-.53},SIGN_STANCE=[22.04,.20];
  var CAFE_LAMPS=[
    ["west",15.65,MID+2.489,-6.72,.284,.074,.284,[.96,.79,.53],5.9,6.6],
    ["east",29.45,MID+2.489,-3.51,.284,.074,.284,[.96,.79,.53],5.9,6.6],
    ["desk",24.83,MID+2.892,-6.61,1.12,.034,.13,[.95,.85,.68],4.15,6.4],
    ["counter",33.55,MID+3.067,-8.37,2.069,.035,.145,[.95,.88,.71],4.5,6.8]
  ];
  var WASH={x:ALLEY+3.39,z:6.28,outlet:GROUND+1.185,bowl:GROUND+.72,spout:.158};
  var IVORY=[.682,.681,.611],LIGHT=[.739,.733,.650],COPPER=[.532,.427,.263],DARK=[.308,.395,.367],JADE=[.388,.546,.499];
  var METAL={material:21},FACING={material:27,wx:1.54,wy:1.28},STONE={material:41,wx:1.64,wy:.86},
    GLASS={material:16,solid:false},TRIM={material:21,solid:false},WOOD={material:26},WIRE={material:10,wx:.119,wy:.152,detail:4,solid:false};
  var BOUNDS=[X-91.35,X+94.51,Z-25.43,Z+26.48];

  function world(p){return [X+p[0],p[1],Z+p[2]];}
  function ground(x,z){return [x,GROUND,z];}
  function middle(x,z){return [x,MID,z];}
  var WEST=[ground(LOW_W-2.43,32.18),ground(LOW_W-2.43,RAMP_Z),ground(LOW_W,RAMP_Z),middle(HIGH_W,RAMP_Z),middle(-27.70,RAMP_Z)];
  var EAST=[middle(39.18,RAMP_Z),middle(HIGH_E,RAMP_Z),ground(LOW_E,RAMP_Z),ground(LOW_E+2.37,RAMP_Z),ground(LOW_E+2.37,32.18)];
  var LOWER=[[ALLEY,.3775,-29.32],[ALLEY,.389,-23.35],ground(ALLEY,-21.9),ground(ALLEY,25.4),ground(ALLEY,32.27)];
  var STEPS=[middle(6.64,STEP_Z),middle(5.43,STEP_Z),[-7.22,HIGH,STEP_Z],[-20.83,HIGH,STEP_Z]];
  function walk(id,points,people,corridor,profiles,extras){return Object.assign({id:ID+"-"+id,points:points.map(world),
    people:people,speed:1.15,spread:corridor*.61,corridor:corridor,laneOffset:corridor*.63,profiles:profiles},extras);}
  var WALKS=[
    walk("underpass",LOWER,4,.94,[7,20,23,3]),
    walk("lower-riverwalk",[ground(-84.5,32.1),ground(89.25,32.1)],8,1.38,[16,3,4,10,19,23]),
    walk("terrace",WEST.concat([middle(12,RAMP_Z)],EAST),13,1.0,[13,16,4,0,11,21,23]),
    walk("upper-steps",STEPS,2,.64,[10,16],{speed:.98,followTreads:true}),
    walk("cafe-entry",[middle(32.01,6.15),middle(26.61,4.64),middle(20.04,4.58),middle(20.04,-4.73)],2,.52,[13,16]),
    walk("wash-station",[ground(ALLEY+.82,14.62),ground(WASH.x,11.34),ground(WASH.x,WASH.z+.87)],1,.37,[13],
      {speed:1.08,phase:.23,appendRoster:true,visit:{mode:"wash",seconds:4.9,tap:[X+WASH.x,WASH.outlet,Z+WASH.z+WASH.spout,WASH.bowl]}})
  ];
  function passage(id,line){return {id:ID+"-"+id,site:"metro/"+ID,precise:true,
    points:line.map(function(p){return world([p[0],p[1]+FLIGHT_HEIGHT,p[2]]);})};}
  var PASSAGES=[passage("to-alley",LOWER),passage("west-grade",WEST),passage("upper-bank",[middle(-27.70,RAMP_Z),middle(39.18,RAMP_Z)]),
    passage("east-grade",EAST),passage("stair-flight",STEPS),passage("cafe",[middle(20.04,4.58),middle(20.04,-4.73)])];
  function spawn(id,name,x,y,z,yaw,pitch){return {id:ID+"-"+id,name:NAME+" · "+name,x:X+x,y:y,z:Z+z,yaw:yaw,pitch:pitch};}
  var SPAWNS=[
    spawn("across-river","隔江看北岸",-7.04,14.25,424.5,-.002,-.012),
    spawn("passage","沿江廊下",ALLEY,2.14,23.04,0,0),
    spawn("ramp","西侧上坡",-75.98,2.96,RAMP_Z,Math.PI/2,.047),
    spawn("lookout","高台观景镜",-20.97,HIGH+1.72,-7.66,2.73,-.129),
    spawn("cafe","玻璃咖啡室",22.34,MID+1.71,-4.72,.782,-.264),
    spawn("midriver","江心看叠台",-3.8,34.8,238,0,.018),
    spawn("wash-station","廊下公共盥洗台",ALLEY+.60,GROUND+1.72,9.72,.683,-.126)
  ];
  var CAFE_WALK_START=spawn("cafe-daily","玻璃咖啡室门口",21.80,MID,.27,.40,-.05);

  function box(b,id,x0,x1,y0,y1,z0,z1,tint,material){
    b.part(id,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,tint,material);
  }
  function grade(b,id,a,c,z,span,low,high){
    var dy=high-low,theta=Math.atan2(dy,c-a),depth=.48;
    b.part(id,(a+c)*.5+Math.sin(theta)*depth/2,(low+high)*.5-Math.cos(theta)*depth/2,z,
      Math.hypot(c-a,dy),depth,span,IVORY,{material:41,wx:1.60,wy:.72,roll:theta});
    for(var side of [-1,1]){
      var rail=z+side*(span/2-.106);
      b.beam(id+"-edge-"+side,[a,low-.215,rail],[c,high-.215,rail],.230,DARK,METAL);
      b.beam(id+"-handrail-"+side,[a,low+1.025,rail],[c,high+1.025,rail],.074,COPPER,METAL);
      b.beam(id+"-rail-bottom-"+side,[a,low+.55,rail],[c,high+.55,rail],.040,COPPER,METAL);
      for(var i=0;i<14;i++){
        var f=(i+.17)/13.5,x=a+(c-a)*f,y=low+dy*f;
        b.part(id+"-upright-"+side+"-"+i,x,y+.503,rail,.087,1.055,.093,DARK,METAL);
      }
    }
    for(var i=1;i<=7;i++){
      var f=i/7.8,y=low+dy*f-.32;if(y<.21)continue;
      b.part(id+"-pier-"+i,a+(c-a)*f,y*.50,z,1.24,y,span-1.35,i%2?LIGHT:IVORY,FACING);
    }
  }
  function bench(b,id,x,y,z){
    b.part(id+"-seat",x,y+.488,z,2.92,.105,.70,[.497,.382,.244],WOOD);
    b.part(id+"-slatted-back",x,y+.753,z-.316,2.92,.393,.086,[.460,.369,.244],WOOD);
    for(var s of [-1,1]){
      b.part(id+"-cast-foot-"+s,x+s*1.17,y+.232,z,.127,.47,.54,DARK,METAL);
      b.beam(id+"-arm-"+s,[x+s*1.40,y+.73,z-.295],[x+s*1.40,y+.73,z+.30],.058,COPPER,METAL);
    }
  }
  function plant(b,id,x,y,z,h,tint){
    b.cylinder(id+"-stone-pot",x,y+.329,z,.95,.658,.85,IVORY,{material:41,wx:.74,wy:.51,parameter:1.09});
    b.cylinder(id+"-soil",x,y+.664,z,.893,.042,.794,[.272,.304,.224],{material:7});
    b.tree(id,x,z,[[0,0,0,.04,h*.69,-.13,.143],[.04,h*.51,-.13,.66,h*.92,.30,.085],
      [.08,h*.49,-.05,-.58,h*.83,.10,.082]],[[.47,h*.81,.28,h*.455,h*.255,h*.376],
      [-.55,h*.75,.115,h*.41,h*.269,h*.345],[.06,h*.98,-.15,h*.32,h*.249,h*.305]],tint,y+.66);
  }
  function shore(b){
    box(b,"connected-ground",BOUNDS[0]-X,BOUNDS[1]-X,-.23,GROUND,-23.20,26.48,[.583,.59,.537],STONE);
    box(b,"old-alley-apron",ALLEY-2.17,ALLEY+2.17,-.195,GROUND,-25.43,-20.90,[.481,.503,.465],FACING);
    for(var [i,x] of [-78.5,-56.2,-30.2,37.82,63.72,83.0].entries()){
      var z=i%2?22.93:19.53;
      box(b,"plane-tree-bed-"+i,x-2.05,x+2.05,GROUND,GROUND+.318,z-1.78,z+1.78,IVORY,FACING);
      box(b,"groundcover-"+i,x-1.96,x+1.96,GROUND+.319,GROUND+.35,z-1.69,z+1.69,[.338,.444,.281],{material:7});
      plant(b,"street-tree-"+i,x,GROUND+.348,z,3.04+i*.15,[.312,.445,.281]);
      if(i!==2)bench(b,"riverside-seat-"+i,x,GROUND,z+2.33);
    }
    for(var i=0;i<7;i++){
      var x=-68.55+i*20.40;
      b.part("shore-drain-section-"+i,x,GROUND+.006,25.21,3.42,.012,.138,DARK,{material:22,wx:.067,wy:.086,solid:false});
    }
    b.part("direction-panel-stem",ALLEY+3.19,GROUND+.93,20.62,.08,1.88,.10,DARK,METAL);
    Alley.chineseSign(b,"direction-panel",ALLEY+3.19,GROUND+1.91,20.66,2.4,.53,0,37,DARK,true);
    grade(b,"west-rising-walk",LOW_W,HIGH_W,RAMP_Z,5.52,GROUND,MID);
    grade(b,"east-rising-walk",HIGH_E,LOW_E,RAMP_Z,5.52,MID,GROUND);
  }
  function platforms(b){
    box(b,"middle-deck",-31.06,42.04,MID-.33,MID,-12.19,12.42,IVORY,STONE);
    box(b,"middle-cantilever-beam",-31.19,42.16,MID-.449,MID-.322,11.84,12.54,COPPER,METAL);
    box(b,"low-front-band",-30.50,41.47,MID-.796,MID-.464,10.13,11.94,[.521,.536,.487],FACING);
    for(var [i,x] of [-28.77,-7.64,8.80,26.01,38.94].entries()){
      for(var z of [-10.61,10.71]){
        b.cylinder("fluted-bearing-"+i+"-"+z,x,(GROUND+MID-.35)*.5,z,.545,MID-.35-GROUND,.54,IVORY,
          {material:21,wx:.092,wy:.13,parameter:.77});
        b.part("bearing-cap-"+i+"-"+z,x,MID-.457,z,1.58,.182,1.57,COPPER,METAL);
      }
    }
    box(b,"service-wall",24.65,36.25,GROUND,MID-.333,-10.20,10.20,[.512,.551,.486],STONE);
    box(b,"underpass-paving",ALLEY-2.60,ALLEY+2.60,GROUND-.20,GROUND+.006,-12.48,12.90,[.609,.612,.555],STONE);
    for(var i=0;i<5;i++){
      var z=-9.21+i*4.70;
      b.part("recessed-light-line-"+i,ALLEY,MID-.377,z,1.68,.065,.134,[.907,.859,.665],{material:6,emission:1.96,parameter:7.9,solid:false});
    }
    for(var side of [-1,1]){
      var z=side*12.04;
      b.beam("middle-rail-"+side,[-30.84,MID+1.046,z],[41.80,MID+1.046,z],.082,COPPER,METAL);
      if(side===1)b.part("middle-guard-glass",5.47,MID+.48,z,72.42,.87,.039,[.413,.607,.550],GLASS);
      for(var j=0;j<26;j++){
        var x=-30.58+j*2.87;
        b.part("edge-post-"+side+"-"+j,x,MID+.50,z,.081,1.07,.101,DARK,METAL);
      }
    }
    box(b,"observation-base",-27.11,-7.225,MID-.019,HIGH-.238,-11.38,-.61,[.560,.588,.529],FACING);
    box(b,"observation-floor",-27.20,-7.209,HIGH-.244,HIGH,-11.53,-.55,LIGHT,STONE);
    for(var z of [-11.32,-.77]){
      b.beam("observation-rail-"+z,[-26.94,HIGH+1.02,z],[-7.44,HIGH+1.02,z],.078,COPPER,METAL);
      b.part("observation-fill-"+z,-17.19,HIGH+.49,z,19.44,.89,.044,[.403,.603,.549],GLASS);
      for(var j=0;j<7;j++)b.part("high-glass-post-"+z+"-"+j,-26.92+j*3.23,HIGH+.52,z,.081,1.07,.082,DARK,METAL);
      var inset=z+(z<-6?.075:-.075);
      for(var [i,x] of [-25.72,-19.14,-12.34].entries()){
        b.part("rail-lamp-trim-"+z+"-"+i,x,HIGH+.985,inset,.58,.066,.16,COPPER,TRIM);
        b.part("rail-lamp-lens-"+z+"-"+i,x,HIGH+.942,inset,.48,.026,.099,[.75,.86,.93],
          {material:6,detail:Lighting.TERRACE_LENS,emission:2.31,parameter:3.2,solid:false});
      }
    }
    for(var j=0;j<14;j++){
      var step=(5.43+7.22)/14,x=5.43-(j+.5)*step,top=MID+(j+.5)*(HIGH-MID)/14;
      b.part("observation-tread-"+j,x,(MID+top)/2,STEP_Z,step+.020,top-MID,3.57,j%4?LIGHT:IVORY,STONE);
      b.part("bronze-tread-nose-"+j,x+step*.449,top+.008,STEP_Z,.045,.015,3.42,COPPER,TRIM);
    }
    for(var side of [-1,1]){
      var z=STEP_Z+side*1.79;
      b.beam("terrace-stair-rail-"+side,[5.42,MID+.972,z],[-7.21,HIGH+.972,z],.073,COPPER,METAL);
      for(var j=0;j<=6;j++){
        var f=j/6,x=5.42-12.63*f,y=MID+(HIGH-MID)*f;
        b.part("terrace-stair-spindle-"+side+"-"+j,x,y+.48,z,.069,1.,.075,DARK,METAL);
      }
    }
    plant(b,"lookout-maple",-24.50,HIGH,-8.79,2.44,[.522,.460,.307]);
    bench(b,"lookout-bench",-23.76,HIGH,-2.12);
    for(var [i,x] of [-29.32,-5.82,6.87,35.97].entries()){
      plant(b,"terrace-planter-"+i,x,MID,2.26,2.48+i*.21,[.302,.432,.285]);
      if(i!==1)bench(b,"upper-seat-"+i,x,MID,4.21);
    }
    var p=SCOPE;
    b.cylinder("scope-mount",p.x,HIGH+.057,p.z,.233,.114,.235,COPPER,METAL);
    b.cylinder("scope-pedestal",p.x,HIGH+.687,p.z,.083,1.27,.084,DARK,METAL);
    b.cylinder("scope-swivel-seat",p.x,HIGH+1.281,p.z,.155,.117,.155,COPPER,METAL);
  }
  function passageFinishes(b){
    var drain={material:21,wx:.082,wy:.14,solid:false},dark=[.124,.164,.144];
    for(var side of [-1,1]){
      var x=ALLEY+side*2.24;
      for(var i=0;i<9;i++){
        var z=-11.36+i*2.79,id="passage-slot-"+side+"-"+i;
        b.part(id+"-channel",x,GROUND+.009,z,.094,.012,2.52,dark,drain);
        for(var lip of [-1,1])b.part(id+"-stainless-lip-"+lip,x+lip*.057,GROUND+.012,z,.026,.013,2.55,[.471,.493,.463],drain);
        b.part(id+"-lift-lug",x,GROUND+.017,z+.86,.104,.010,.067,COPPER,drain);
      }
      for(var z of [-12.57,12.99]){
        b.part("passage-end-cap-"+side+"-"+z,x,GROUND+.011,z,.39,.014,.28,[.493,.51,.485],drain);
        for(var notch of [-1,1])b.part("passage-end-notch-"+side+"-"+z+"-"+notch,x,GROUND+.020,z+notch*.058,.247,.009,.029,dark,drain);
      }
    }
    for(var z of [-12.55,12.97]){
      b.part("passage-stone-joint-"+z,ALLEY,GROUND+.009,z,4.02,.012,.145,[.511,.519,.457],
        {material:41,wx:.68,wy:.23,solid:false});
      b.part("passage-bronze-inlay-"+z,ALLEY,GROUND+.016,z,4.02,.009,.034,COPPER,drain);
    }

    var {x,z,outlet,bowl,spout}=WASH;
    var brushed=[.543,.601,.568],slate=[.336,.414,.376];
    b.part("wash-station-plinth",x,GROUND+.084,z,1.82,.168,.69,IVORY,STONE);
    b.part("wash-station-pedestal",x,GROUND+.403,z-.046,1.55,.636,.52,slate,STONE);
    b.part("wash-station-trap-cover",x+.351,GROUND+.35,z+.225,.435,.365,.025,[.402,.463,.427],METAL);
    for(var side of [-1,1]){
      b.cylinder("wash-station-cover-fastener-"+side,x+.35+side*.172,GROUND+.44,z+.240,.012,.012,.012,brushed,METAL);
      b.part("wash-station-stone-side-"+side,x+side*.803,GROUND+.778,z,.216,.147,.703,IVORY,STONE);
    }
    b.part("wash-station-ceramic-base",x,bowl-.024,z,1.44,.046,.535,[.694,.732,.665],FACING);
    b.part("wash-station-front-rim",x,GROUND+.777,z+.319,1.41,.149,.085,IVORY,STONE);
    b.part("wash-station-back-rim",x,GROUND+.778,z-.292,1.41,.152,.141,IVORY,STONE);
    b.part("wash-station-splashback",x,GROUND+1.105,z-.354,1.81,.518,.083,[.624,.652,.591],STONE);
    b.part("wash-station-splashback-cap",x,GROUND+1.369,z-.348,1.84,.027,.104,COPPER,TRIM);
    b.cylinder("wash-station-tap-mount",x,GROUND+.861,z-.275,.072,.032,.072,brushed,METAL);
    b.beam("wash-station-tap-riser",[x,GROUND+.876,z-.275],[x,outlet+.077,z-.275],.061,brushed,METAL);
    b.beam("wash-station-tap-sweep",[x,outlet+.077,z-.275],[x,outlet+.047,z-.018],.060,brushed,METAL);
    b.beam("wash-station-tap-spout",[x,outlet+.047,z-.018],[x,outlet+.018,z+spout],.059,brushed,METAL);
    b.cylinder("wash-station-aerator",x,outlet+.016,z+spout,.034,.032,.035,dark,METAL);
    b.cylinder("wash-station-strainer",x,bowl+.004,z+spout,.077,.012,.077,brushed,{material:21,solid:false});
    for(var i=0;i<5;i++)b.part("wash-station-strainer-slot-"+i,x+(i-2)*.021,bowl+.013,z+spout,.008,.008,.072,dark,drain);
    b.cylinder("wash-station-soap",x+.552,GROUND+.914,z-.225,.078,.149,.075,[.754,.778,.706],FACING);
    b.part("wash-station-soap-pump",x+.552,GROUND+1.004,z-.199,.075,.036,.122,brushed,METAL);
    b.part("wash-station-floor-grate",x,GROUND+.010,z+.61,1.52,.013,.173,brushed,drain);
    for(var i=0;i<12;i++)b.part("wash-station-floor-slot-"+i,x+(i-5.5)*.116,GROUND+.018,z+.61,.039,.008,.114,dark,drain);
  }
  function canopy(b){
    var x=[-30.4,-21.1,-11.6,-1.9,8.7,18.3,29.4,40.3],h=[3.25,3.52,3.65,3.43,3.83,3.94,3.71,3.24];
    for(var i=0;i<x.length-1;i++){
      var a=[x[i],MID+2.96,5.92],c=[x[i+1],MID+2.96,5.92];
      var crest=[x[i],MID+h[i],8.45],crest2=[x[i+1],MID+h[i+1],8.45];
      var lip=[x[i],MID+3.13,11.54],lip2=[x[i+1],MID+3.13,11.54];
      var tint=i%3?LIGHT:[.502,.650,.586];
      var surface=i%3?FACING:GLASS;
      b.triangle("folded-north-"+i+"a",[a,crest,crest2],tint,surface);
      b.triangle("folded-north-"+i+"b",[a,crest2,c],tint,surface);
      b.triangle("folded-south-"+i+"a",[crest,lip,lip2],tint,surface);
      b.triangle("folded-south-"+i+"b",[crest,lip2,crest2],tint,surface);
      b.beam("crest-rib-"+i,crest,crest2,.134,COPPER,METAL);
      b.beam("shore-drip-"+i,lip,lip2,.137,COPPER,METAL);
      var centre=(x[i]+x[i+1])*.5;
      b.part("canopy-light-trim-"+i,centre,MID+3.019,11.51,1.22,.11,.197,DARK,TRIM);
      b.part("canopy-light-lens-"+i,centre,MID+2.955,11.51,1.11,.032,.139,[.71,.85,.97],
        {material:6,detail:Lighting.TERRACE_LENS,emission:12,parameter:10.5,solid:false});
      b.beam("canopy-fold-brace-"+i,a,crest,.111,DARK,METAL);
      b.beam("canopy-lip-brace-"+i,crest,lip,.118,DARK,METAL);
      if(i%2===0){
        var base=[x[i]+.12,MID,11.68],y=MID+3.13;
        b.beam("leaning-copper-column-"+i,base,[x[i],y,11.54],.247,COPPER,METAL);
        b.beam("short-crown-strut-"+i,[x[i]+.08,MID+2.62,11.6],crest,.137,COPPER,METAL);
      }
    }
    b.beam("last-canopy-end",[40.30,MID+2.96,5.92],[40.30,MID+3.24,8.45],.111,DARK,METAL);
  }
  function lounge(b,id,x,z){
    b.cylinder(id+"-table-foot",x,MID+.061,z,.306,.122,.307,COPPER,METAL);
    b.cylinder(id+"-table-column",x,MID+.357,z,.075,.714,.074,DARK,METAL);
    b.cylinder(id+"-tabletop",x,MID+.736,z,.51,.093,.51,[.603,.635,.569],STONE);
    for(var side of [-1,1]){
      var at=x+side*.916;
      b.part(id+"-chair-seat-"+side,at,MID+.443,z,.57,.099,.565,JADE,WOOD);
      b.part(id+"-chair-back-"+side,at+side*.275,MID+.747,z,.091,.478,.56,JADE,WOOD);
      b.part(id+"-chair-stand-"+side,at,MID+.212,z,.450,.424,.421,COPPER,METAL);
    }
    b.cylinder(id+"-dish",x-.151,MID+.789,z-.103,.107,.019,.106,LIGHT,FACING);
    b.cylinder(id+"-bud-vase",x+.12,MID+.861,z+.23,.063,.156,.062,[.624,.689,.624],METAL);
    b.beam(id+"-leaf-a",[x+.12,MID+.91,z+.229],[x+.144,MID+1.08,z+.204],.019,[.431,.537,.300],TRIM);
    b.beam(id+"-leaf-b",[x+.12,MID+.91,z+.229],[x+.085,MID+1.06,z+.241],.019,[.431,.537,.300],TRIM);
  }
  function cafe(b){
    var left=12.56,right=37.97,front=-.81,rear=-11.07;
    box(b,"cafe-pale-roof",left-.62,right+.58,MID+3.16,MID+3.37,rear-.53,front+.46,LIGHT,FACING);
    b.part("cafe-raised-seam",26.95,MID+3.46,-7.51,26.05,.239,6.11,[.437,.556,.500],{material:22,wx:.213,wy:.512,pitch:.091});
    for(var z of [rear,front]){
      var south=z===front;
      for(var [i,span] of (south?[[left,17.18],[22.68,right]]:[[left,right]]).entries()){
        var start=span[0],width=span[1]-start,count=Math.ceil(width/2.19);
        for(var k=0;k<count;k++){
          var segment=width/count,x=start+(k+.5)*segment;
          b.part("cafe-paned-wall-"+z+"-"+i+"-"+k,x,MID+1.70,z,segment-.074,2.70,.042,[.481,.682,.611],GLASS);
          b.part("cafe-base-rail-"+z+"-"+i+"-"+k,x,MID+.225,z,segment,.443,.139,JADE,FACING);
          b.part("cafe-copper-mullion-"+z+"-"+i+"-"+k,start+k*segment,MID+1.59,z,.079,3.16,.122,COPPER,METAL);
        }
      }
    }
    for(var x of [left,right]){
      b.part("cafe-side-glass-"+x,x,MID+1.705,(rear+front)/2,.043,2.70,front-rear,[.482,.644,.569],GLASS);
      for(var i=0;i<6;i++)b.part("cafe-side-rib-"+x+"-"+i,x,MID+1.55,rear+i*(front-rear)/5,.101,3.105,.117,COPPER,METAL);
    }
    b.part("cafe-copper-door-head",19.93,MID+3.00,front,5.51,.275,.205,COPPER,METAL);
    b.part("cafe-escutcheon",22.68,MID+1.59,front,.106,3.14,.135,COPPER,METAL);
    b.part("cafe-threshold-stone",19.93,MID+.010,front,5.46,.020,.44,[.590,.622,.550],{material:41,wx:1.25,wy:.37,solid:false});
    for(var edge of [-1,1])b.part("cafe-threshold-bronze-"+edge,19.93,MID+.023,front+edge*.153,5.42,.013,.025,COPPER,TRIM);
    b.part("cafe-entry-reader-backplate",22.69,MID+1.29,front+.080,.124,.265,.047,COPPER,TRIM);
    b.part("cafe-entry-reader-cover",22.69,MID+1.29,front+.109,.087,.208,.027,DARK,TRIM);
    b.part("cafe-entry-reader-glass",22.69,MID+1.334,front+.126,.068,.084,.013,[.195,.313,.287],GLASS);
    for(var [i,y] of [MID+1.231,MID+1.251].entries())b.part("cafe-entry-reader-key-"+i,22.69,y,front+.126,.045,.011,.013,COPPER,TRIM);
    Alley.chineseSign(b,"cafe-letterboard",30.92,MID+2.73,front+.184,5.27,.62,0,38,DARK);
    var w=CAFE;
    b.part("tabletop-marble",w.x,w.y-.054,w.z,1.58,.108,.847,[.568,.653,.590],STONE);
    for(var i of [-1,1])b.part("table-brass-foot-"+i,w.x+i*.62,MID+.329,w.z,.096,.656,.592,COPPER,METAL);
    var seat=SEAT_Z;
    b.part("analyst-seat",w.x,MID+.427,seat,.568,.102,.549,[.316,.430,.367],WOOD);
    b.part("analyst-back",w.x,MID+.778,seat-.28,.563,.554,.091,[.316,.430,.367],WOOD);
    for(var side of [-1,1])b.part("analyst-chair-leg-"+side,w.x+side*.205,MID+.215,seat,.095,.433,.428,COPPER,METAL);
    b.part("counter-stone",33.82,MID+.51,-8.40,5.16,1.015,1.58,JADE,STONE);
    b.part("coffee-machine-body",33.90,MID+1.31,-8.68,.85,.584,.696,DARK,METAL);
    b.part("coffee-machine-chrome",33.90,MID+1.41,-8.297,.791,.311,.077,[.615,.677,.605],METAL);
    b.beam("coffee-steam-handle",[34.144,MID+1.327,-8.275],[34.333,MID+1.320,-8.04],.054,COPPER,METAL);
    b.part("brewing-ledge",32.52,MID+1.024,-8.89,1.39,.032,.439,[.550,.577,.501],METAL);
    for(var i=0;i<4;i++)b.cylinder("counter-saucer-stack-"+i,31.83,MID+1.043+i*.021,-8.51,.115,.021,.118,LIGHT,FACING);
    b.part("walnut-drawer-wall",30.23,MID+.575,-10.69,5.81,1.15,.56,[.451,.366,.273],WOOD);
    for(var i=0;i<6;i++){
      var x=27.86+i*.93;
      b.part("walnut-drawer-front-"+i,x,MID+.743,-10.396,.858,.284,.032,[.518,.424,.31],WOOD);
      b.beam("copper-drawer-pull-"+i,[x-.106,MID+.743,-10.375],[x+.106,MID+.743,-10.375],.034,COPPER,TRIM);
    }
    lounge(b,"window-table-west",15.65,-6.72);
    lounge(b,"window-table-east",29.45,-3.51);
    for(var i=0;i<2;i++){
      var x=CAFE_LAMPS[i][1],z=CAFE_LAMPS[i][3];
      b.beam("shade-suspension-"+i,[x,MID+3.14,z],[x,MID+2.75,z],.041,COPPER,METAL);
      b.cylinder("folded-cafe-pendant-"+i,x,MID+2.64,z,.197,.222,.199,COPPER,{material:21,parameter:.57});
    }
    var workX=24.83,workZ=-6.61;
    for(var side of [-1,1])b.cylinder("work-lamp-stem-"+side,workX+side*.42,MID+3.057,workZ,.021,.242,.021,COPPER,TRIM);
    b.part("work-lamp-shade",workX,MID+2.947,workZ,1.21,.088,.21,DARK,TRIM);
    b.part("counter-light-trim",33.55,MID+3.122,-8.37,2.23,.088,.23,COPPER,TRIM);
    b.beam("sign-offset-arm",[22.68,MID+1.698,-.80],[SIGN.x,MID+1.698,SIGN.z],.033,COPPER,TRIM);
    b.beam("sign-pivot-pin",[SIGN.x,MID+1.245,SIGN.z],[SIGN.x,MID+1.718,SIGN.z],.023,COPPER,TRIM);
    plant(b,"cafe-indoor-camellia",36.29,MID,-2.74,1.04,[.372,.483,.317]);
  }
  function author(b){b.site(ID,NAME,X,Z,"从北岸步道穿入临江街坊的三层公共台地，带通行坡道、玻璃咖啡室与实际可达的观景高台",function(b){
    shore(b);platforms(b);passageFinishes(b);canopy(b);cafe(b);
  },{kind:"river-terraces",bounds:BOUNDS});}

  /* The existing parcel plinths retain their entrances and footprint. Three different upper envelopes face the river. */
  var RIVER_FORMS={
    "parcel-2-1-1":{tone:[.630,.671,.602],trim:[.507,.606,.555],basePart:.48,top:[.81,.72,-.054,-.090],shape:"stone-steps",lightOrder:1},
    "parcel-2-1-2":{tone:[.543,.638,.598],trim:[.703,.711,.611],basePart:.55,top:[.68,.82,.077,-.079],shape:"glazed-corner",lightOrder:2},
    "parcel-2-1-3":{tone:[.351,.491,.482],trim:[.673,.658,.524],basePart:.32,top:[.78,.70,-.025,-.135],shape:"folded-office",lightOrder:3}
  };
  function office(b,lot,base,podium){
    var f=RIVER_FORMS[lot.id],id=lot.id,x=lot.x,z=lot.z,w=lot.w,d=lot.d,h=lot.h,top=base+h;
    var transition=base+h*f.basePart,remaining=top-transition;
    b.part(id+"-wall",x,(base+podium+transition)*.5,z,w,transition-base-podium,d,f.tone,Alley.windowOptions(lot));
    function lightStrip(name,a,c,width){
      b.beam(id+"-strip-"+name+"-case",a,c,width+.14,[.331,.400,.386],TRIM);
      var front=function(v){return [v[0],v[1],v[2]+.11];};
      b.beam(id+"-strip-"+name+"-lens",front(a),front(c),width,[.459,.529,.499],
        {material:6,detail:Lighting.FACADE_LENS,parameter:f.lightOrder,phase:base+podium,mask:h-podium,solid:false});
    }
    function frontStrips(levels,fractions){
      function edge(level,fraction){
        var a=level.points[5],c=level.points[4];
        return [a[0]+(c[0]-a[0])*fraction,level.y,a[1]+(c[1]-a[1])*fraction+.20];
      }
      for(var [i,fraction] of fractions.entries())for(var j=0;j<levels.length-1;j++){
        lightStrip("glass-"+i+"-"+j,edge(levels[j],fraction),edge(levels[j+1],fraction),.48);
      }
      var crown=levels.at(-1);
      lightStrip("crown",edge(crown,.034),edge(crown,.966),.40);
    }
    for(var [i,at] of [-.26,-.005,.26].entries()){
      var fx=x+w*at,fz=z+d*.5+.19;
      lightStrip("main-"+i,[fx,base+podium+.38,fz],[fx,transition-.21,fz],.45);
    }
    function outline(ww,dd,cx,cz){
      return [[-.43,-.5],[.36,-.5],[.5,-.32],[.5,.28],[.27,.5],[-.35,.49],[-.5,.26],[-.5,-.33]]
        .map(function(p){return [cx+p[0]*ww,cz+p[1]*dd];});
    }
    var q=f.top,tx=x+w*q[2],tz=z+d*q[3],tw=w*q[0],td=d*q[1];
    var curtain={material:1,wx:f.shape==="folded-office"?4.62:3.24,wy:3.71,trim:f.trim,emission:.108};
    if(f.shape==="folded-office"){
      var stepped=[{y:transition-.052,points:outline(w,d,x,z)},
        {y:transition+remaining*.63,points:outline(w*.97,d*.94,x+w*.014,z-d*.032)},
        {y:top,points:outline(tw,td,tx,tz)}];
      b.loft(id+"-folded-glass-tower",stepped,[.298,.473,.468],curtain);
      frontStrips(stepped,[.12,.36,.64,.88]);
      for(var i of [2,3,4,5,6])for(var j=0;j<stepped.length-1;j++){
        var a=stepped[j],c=stepped[j+1],p=a.points[i],k=c.points[i];
        b.beam(id+"-extruded-bronze-seam-"+i+"-"+j,[p[0],a.y,p[1]],[k[0],c.y,k[1]],.60,f.trim,METAL);
      }
      var crown={y:top+2.12,points:outline(tw*.97,td*.94,tx-.60,tz-.46)};
      b.loft(id+"-angled-crown-coping",[{y:top-.14,points:outline(tw+.49,td+.40,tx,tz)},crown],f.trim,FACING);
    }else{
      var shelf=transition+remaining*.45;
      b.part(id+"-step-body",x+w*.025,(transition+shelf)*.5,z-d*.037,w*.92,shelf-transition,d*.87,f.trim,curtain);
      b.part(id+"-band-retaining",x+w*.026,shelf+.19,z-d*.036,w*.93,.38,d*.89,IVORY,FACING);
      var stone=f.shape==="stone-steps",upper=stone?Object.assign({},curtain,{material:19,wx:2.71,wy:3.71}):curtain;
      var setback=[{y:shelf+.04,points:outline(tw+(stone?.30:1.42),td+(stone?.27:1.08),tx,tz)},
        {y:top,points:outline(tw,td,tx,tz)}];
      b.loft(id+"-cut-corner-top",setback,f.tone,upper);
      frontStrips(setback,stone?[.18,.50,.82]:[.09,.36,.64,.91]);
      var south=z-d*.038+d*.432;
      for(var i=0;i<8;i++){
        var vx=x+w*(-.385+i*.115);
        b.part(id+"-terrace-fins-"+i,vx,(transition+shelf)*.5,south+.128,.241,shelf-transition-.39,.48,i%3?f.trim:LIGHT,METAL);
        if(i===1||i===3||i===6)lightStrip("fin-"+i,[vx,transition+.62,south+.39],[vx,shelf-.46,south+.39],.38);
      }
      b.part(id+"-usable-roof-edge",tx,top+.10,tz,tw+.42,.20,td+.40,LIGHT,FACING);
    }
    var y=top+(f.shape==="folded-office"?2.13:.20);
    b.part(id+"-set-in-roof-service",tx-.13*tw,y+1.13,tz-.05*td,tw*.29,2.26,td*.31,f.trim,FACING);
    b.part(id+"-roof-notched-cap",tx-.13*tw,y+2.28,tz-.05*td,tw*.33,.27,td*.36,IVORY,FACING);
    for(var i=0;i<4;i++)b.part(id+"-roof-fan-"+i,tx+tw*(-.06+i*.067),y+.518,tz+td*.17,1.13,1.04,1.36,DARK,{material:22,wx:.136,wy:.169});
  }

  var ANALYST=Object.assign({},Actors.PROFILES[13],{jewelry:4,tailored:true,top:[.47,.42,.331],height:1.79});
  var TOURIST=Object.assign({},Actors.PROFILES[16],{top:[.523,.387,.316],jewelry:2,height:1.69});
  var BARISTA=Object.assign({},Actors.PROFILES[21],{top:[.467,.617,.507],bag:false,apron:true,height:1.72});
  var SECURITY=Object.assign({},Actors.PROFILES[6],{top:[.196,.263,.316],bottom:[.133,.174,.207],hat:[.253,.331,.377],patrol:true,bag:false,height:1.76});
  var OPENING=400,OPEN=430,LUNCH=695,LUNCH_END=850,CLOSING=1110,CLOSED=1148;
  var STAFF_ENTRY=track([[19.94,4.63],[19.94,.82],SIGN_STANCE]);
  var STAFF_COUNTER=track([SIGN_STANCE,[20.57,.18],[20.57,-2.17],[23.56,-4.34],[27.84,-5.78],[30.61,-6.35],[30.61,-9.71],[SERVICE.x,SERVICE.z]]);
  var GUARD_ROUTE=track([[33,4.78],[19.03,4.78],[19.03,6.06],[33,6.06],[33,4.78]],true);
  var OFFICE_DESK={entry:track([[19.63,4.05],[19.63,-2.13],[21.9,-4.94],[23.57,SEAT_Z]]),
    seat:[CAFE.x,SEAT_Z],yaw:0,enter:478,leave:1064};
  var LUNCH_GUESTS=[
    {id:"guest-jin",profile:Object.assign({},Actors.PROFILES[19],{top:[.51,.392,.364],tailored:true,bag:false}),
      entry:track([[20.17,3.09],[20.17,-1.84],[27.95,-1.84],[28.534,-2.83]]),seat:[28.534,-3.51],
      yaw:Math.PI/2,enter:LUNCH,leave:LUNCH_END-22,cup:[29.24,-3.28],offset:0},
    {id:"guest-zhao",profile:Object.assign({},Actors.PROFILES[4],{top:[.278,.364,.402],bottom:[.201,.244,.258],watch:true,bag:false}),
      entry:track([[20.95,3.52],[20.95,-1.59],[31.07,-1.59],[30.366,-2.83]]),seat:[30.366,-3.51],
      yaw:-Math.PI/2,enter:LUNCH+8,leave:LUNCH_END-17,cup:[29.68,-3.56],offset:3.8}
  ];
  function smooth(n){
    var t=Math.min(1,Math.max(0,n));
    return t*t*(3-2*t);
  }
  function angleBetween(a,b){return Math.atan2(b[0]-a[0],b[1]-a[1]);}
  function turn(a,b,t){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;}
  function mix(a,b,t){return a+(b-a)*t;}
  function track(points,loop){
    var length=0;
    var segments=points.slice(1).map(function(end,i){
      var start=points[i],span=Math.hypot(end[0]-start[0],end[1]-start[1]);
      var segment={start:start,end:end,length:span,at:length,yaw:angleBetween(start,end)};
      length+=span;
      return segment;
    });
    return {segments:segments,length:length,end:points[points.length-1],loop:loop};
  }
  function along(route,minutes,from,to,reverse){
    var progress=Math.max(0,Math.min(1,(minutes-from)/(to-from))),distance=(reverse?1-progress:progress)*route.length;
    var i=route.segments.findIndex(function(segment){return distance<segment.at+segment.length;});
    if(i<0)i=route.segments.length-1;
    var segment=route.segments[i],run=distance-segment.at,part=run/segment.length;
    var yaw=segment.yaw,previous=route.segments[i-1]||(route.loop?route.segments.at(-1):null),
      next=route.segments[i+1]||(route.loop?route.segments[0]:null);
    if(previous&&run<.35)yaw=turn(turn(previous.yaw,yaw,.5),yaw,smooth(run/.35));
    if(next&&run>segment.length-.35)yaw=turn(yaw,turn(yaw,next.yaw,.5),smooth((run-segment.length+.35)/.35));
    return {x:mix(segment.start[0],segment.end[0],part)+X,y:MID,z:mix(segment.start[1],segment.end[1],part)+Z,
      yaw:reverse?yaw+Math.PI:yaw,mode:"walk",speed:route.length*1.2/(to-from),travel:progress*route.length};
  }
  function standing(local,yaw){
    return {x:X+local[0],y:MID,z:Z+local[1],yaw:yaw,mode:"wait",speed:0,travel:0,seatBlend:0};
  }
  function positionOfGuest(spec,minutes){
    var walkTime=spec.entry.length*1.03,settling=2.1;
    var last=spec.entry.end,join=spec.enter+walkTime,departure=spec.leave+settling;
    if(minutes<spec.enter||minutes>departure+walkTime)return null;
    if(minutes<join)return along(spec.entry,minutes,spec.enter,join,false);
    if(minutes>departure)return along(spec.entry,minutes,departure,departure+walkTime,true);
    var weight=smooth((minutes-join)/settling)*(1-smooth((minutes-spec.leave)/settling));
    var x=mix(last[0],spec.seat[0],weight),z=mix(last[1],spec.seat[1],weight);
    var yaw=turn(spec.entry.segments.at(-1).yaw,spec.yaw,weight),pose=standing([x,z],yaw);
    pose.mode=weight>=.999?"sit":"exit";pose.seatBlend=weight;
    return pose;
  }
  function schedule(minutes){
    var phase=minutes<OPENING||minutes>=CLOSED?"closed":minutes<OPEN?"opening":
      minutes>=CLOSING?"closing":minutes>=LUNCH&&minutes<LUNCH_END?"lunch":"service";
    var rotate=smooth((minutes-408)/3.2)*(1-smooth((minutes-1140)/3.4));
    var lamps=smooth((minutes-419)/10)*(1-smooth((minutes-1138)/8));
    return {phase:phase,rotation:Math.PI*rotate,lamps:lamps};
  }
  function signboard(b,angle){
    b.site(ID+"-cafe-board","玻璃咖啡室铜牌",SIGN.x+X,SIGN.z+Z,"门边的铜牌与店员一同换班",function(b){
      var e=new Actors.Emitter(b,{x:0,y:SIGN.y,z:0,yaw:angle},"");
      e.part("brass-case",[0,0,0],[.732,.240,.041],COPPER,TRIM);
      for(var face of [-1,1]){
        var open=face<0,word=open?"OPEN":"CLOSED",y=face<0?Math.PI:0;
        e.part("enamel-"+face,[0,0,face*.025],[.686,.194,.014],open?[.197,.349,.291]:[.407,.228,.18],TRIM);
        for(var letter=0;letter<word.length;letter++){
          var step=(letter-(word.length-1)/2)*.098;
          e.part("letters-"+face+"-"+letter,[step*face,0,face*.034],[.08,.139,.010],LIGHT,
            {material:8,glyph:word[letter],solid:false,yaw:y});
        }
        for(var side of [-1,1])e.ball("rivet-"+face+"-"+side,[side*.315,.072,face*.038],[.011,.011,.008],LIGHT,TRIM);
      }
    });
  }
  function cafeLamps(b,level,scheduled){
    b.site(ID+"-cafe-lamps","营业时打开的桌灯",X,Z,"桌灯和柜台灯由开店与关店决定",function(b){
      CAFE_LAMPS.forEach(function([id,x,y,z,w,h,d,tint,strength,range]){
        var opts=level>.001?{material:6,solid:false,emission:strength*level,parameter:range}:
          {material:21,solid:false};
        if(!scheduled)opts.detail=Lighting.TERRACE_LENS;
        var coat=level>.001?tint:[.57,.56,.497];
        if(id==="east"||id==="west")b.cylinder("opal-"+id,x,y,z,w*.5,h,d*.5,coat,opts);
        else b.part("opal-"+id,x,y,z,w,h,d,coat,opts);
      });
    });
  }
  function drawResident(b,id,pose,profile,time,camera,inView){
    if(!inView(pose,1,105))return 0;
    var distance=Math.hypot(pose.x-camera[0],pose.y-camera[1],pose.z-camera[2]);
    Actors.drawPerson(b,ID+"-"+id,pose,profile,pose.mode,time,pose.speed,distance,pose.travel);
    return 1;
  }
  function frontStaff(minutes){
    var facing=angleBetween(SIGN_STANCE,[SIGN.x,SIGN.z]);
    if(minutes<408){
      var approach=along(STAFF_ENTRY,minutes,OPENING,408,false);
      approach.yaw=turn(approach.yaw,facing,smooth((minutes-407)/1));
      return approach;
    }
    if(minutes>1143.4)return along(STAFF_ENTRY,minutes,1143.4,CLOSED,true);
    if(minutes<=411.2||minutes>=1140){
      var pose=standing(SIGN_STANCE,facing),beginning=minutes<420?408:1140;
      var arm=smooth((minutes-beginning)/.70)*(1-smooth((minutes-beginning-2.5)/.9));
      pose.inspect=arm*.16;
      pose.handTargets=[null,[.15,mix(1.01,1.41,arm),mix(.28,.67,arm)]];
      return pose;
    }
    if(minutes<OPEN){
      var entry=along(STAFF_COUNTER,minutes,411.2,OPEN,false);
      entry.yaw=turn(entry.yaw,0,smooth((minutes-(OPEN-1.6))/1.6));
      return entry;
    }
    var exit=along(STAFF_COUNTER,minutes,1122,1140,true);
    exit.yaw=turn(turn(0,exit.yaw,smooth((minutes-1122)/1.3)),facing,smooth((minutes-1138.9)/1.1));
    return exit;
  }
  function lunchCup(b,spec,pose,time){
    var age=(time+spec.offset)%9.3;
    var sip=smooth((age-4.6)/.82)*(1-smooth((age-6.17)/.73));
    var x=mix(X+spec.cup[0],pose.x+Math.sin(pose.yaw)*.267,sip);
    var y=MID+mix(.805,1.204,sip),z=mix(Z+spec.cup[1],pose.z+Math.cos(pose.yaw)*.267,sip);
    b.site(ID+"-"+spec.id+"-cup","午休桌上的杯子",x,z,"客人会把同一只杯子端起来",function(b){
      b.cylinder("ceramic",0,y+.050,0,.050,.095,.050,LIGHT,{material:27,parameter:1.10,solid:false});
      b.cylinder("coffee",0,y+.099,0,.041,.005,.041,[.355,.228,.140],TRIM);
      b.beam("handle",[.042,y+.032,0],[.076,y+.076,0],.017,LIGHT,TRIM);
      if(sip>.001)b.cylinder("saucer",X+spec.cup[0]-x,MID+.795,Z+spec.cup[1]-z,.081,.014,.081,IVORY,TRIM);
    });
    if(sip>.001){
      var s=Math.sin(pose.yaw),c=Math.cos(pose.yaw),dx=x-pose.x,dz=z-pose.z;
      pose.handTargets=[null,[dx*c-dz*s-.044,y-MID+.046,dx*s+dz*c]];
    }
    pose.mode="talk";
  }
  function laptop(b,w){
    var casework=[.432,.485,.459],screen=[.279,.505,.446];
    b.part("notebook-base",w.x,w.y+.019,w.z,.397,.036,.295,casework,TRIM);
    b.part("notebook-key-tray",w.x,w.y+.038,w.z+.022,.361,.010,.143,[.259,.320,.296],TRIM);
    for(var row=0;row<4;row++)for(var key=0;key<10;key++){
      b.part("notebook-key-"+row+"-"+key,w.x+(key-4.5)*.034,w.y+.046,w.z-.027+row*.034,.028,.009,.027,[.485,.527,.481],TRIM);
    }
    b.part("touchpad",w.x,w.y+.041,w.z-.093,.131,.008,.059,[.539,.582,.518],TRIM);
    b.part("notebook-screen-lid",w.x,w.y+.164,w.z+.175,.397,.251,.022,casework,{material:21,pitch:.18,solid:false});
    b.part("notebook-glass-display",w.x,w.y+.155,w.z+.158,.363,.222,.009,screen,{material:6,emission:.38,pitch:.18,solid:false});
    for(var i=0;i<5;i++)b.part("document-line-"+i,w.x-.023-i*.008,w.y+.220-.028*i,w.z+.142-.005*i,.272-(i%3)*.020,.008,.006,
      [.649,.745,.626],{material:6,emission:.46,solid:false});
    var y=w.y+.046,cx=w.x+.472,cz=w.z+.169;
    b.cylinder("ceramic-saucer",cx,w.y+.014,cz,.121,.028,.119,[.806,.788,.684],FACING);
    b.cylinder("coffee-cup",cx,w.y+.073,cz,.073,.088,.071,[.845,.828,.720],{material:27,parameter:1.14,solid:false});
    b.cylinder("coffee",cx,w.y+.115,cz,.066,.006,.063,[.351,.243,.160],{material:26,solid:false});
    b.beam("ceramic-handle",[cx+.059,y,cz],[cx+.106,y+.050,cz],.032,[.850,.823,.715],TRIM);
  }
  function polishCup(b,distance,time){
    var x=SERVICE.x+.158,z=SERVICE.z+.485,lift=.096*(.5+.5*Math.cos(time*1.29));
    var y=MID+1.091+lift;
    b.site(ID+"-polishing-cup","柜台擦杯",X+x,Z+z,"店员双手托住柜台后的搪瓷杯",function(b){
      b.cylinder("porcelain-body",0,y,0,.071,.110,.071,[.852,.828,.711],{material:27,parameter:1.12,solid:false});
      b.cylinder("rim",0,y+.057,0,.081,.014,.079,LIGHT,FACING);
      b.cylinder("cup-interior",0,y+.065,0,.064,.003,.062,[.665,.697,.578],TRIM);
      var twist=time*1.29,px=.083*Math.cos(twist),pz=.083*Math.sin(twist);
      b.beam("turning-handle",[px*.78,y-.020,pz*.78],[px*1.43,y+.022,pz*1.43],.034,COPPER,TRIM);
      b.part("polishing-cloth",-.036,y+.064,-.042,.077,.056,.064,[.628,.65,.525],{material:13,solid:false,yaw:Math.sin(time*3.7)*.26});
    });
    var actor={x:X+SERVICE.x,y:MID,z:Z+SERVICE.z,yaw:0,inspect:.21,
      handTargets:[[.111,1.17+lift,.442],[.225,1.075+lift,.457]]};
    Actors.drawPerson(b,ID+"-barista",actor,BARISTA,"wait",time,0,distance,0);
  }
  function wipeCounter(b,camera,inView,time){
    var wipe=Math.sin(time*2.72)*.24,side=wipe+.151,front=.49+.04*Math.cos(time*2.72);
    b.site(ID+"-counter-cloth","最后一次擦台",X+SERVICE.x,Z+SERVICE.z,"收档时擦净柜台后的接杯台面",function(b){
      b.part("cloth",side,MID+1.045,front,.186,.037,.154,[.66,.64,.50],
        {material:13,yaw:time*.026,solid:false});
    });
    var pose=standing([SERVICE.x,SERVICE.z],0);
    pose.inspect=.55;
    pose.handTargets=[[-.22,1.076,.52],[side,1.086,front]];
    return drawResident(b,"barista",pose,BARISTA,time,camera,inView);
  }
  function draw(b,camera,inView,time,clock){
    var centre={x:X+12,y:MID+1.3,z:Z},events=[],visiblePeople=0;
    if(!inView(centre,39,210))return {events:events,visiblePeople:visiblePeople};
    var scheduled=Number.isFinite(clock?.minutes),minutes=clock?.minutes;
    var status=scheduled?schedule(minutes):{phase:"service",lamps:1,rotation:Math.PI},w=CAFE;
    var cafeDistance=Math.hypot(X+w.x-camera[0],MID-camera[1],Z+SEAT_Z-camera[2]);
    if(cafeDistance<103){
      cafeLamps(b,status.lamps,scheduled);
      signboard(b,status.rotation);
      var analyst=scheduled?positionOfGuest(OFFICE_DESK,minutes):{...standing([w.x,SEAT_Z],0),mode:"sit",seatBlend:1};
      if(analyst){
        if(analyst.mode==="sit"){
          b.site(ID+"-laptop","江岸办公座",X,Z,"实际键盘、屏幕和随打字暂停的手部动作",function(b){
            laptop(b,{x:w.x,y:w.y,z:NOTEBOOK_Z});
          });
          var typing=(time%14.8)<10.2,stroke=typing?.008*Math.sin(time*9.7):0;
          analyst.handTargets=[[-.128,.813+stroke,.57],[.133,.813-stroke,.591]];
          analyst.lookYaw=typing?.047*Math.sin(time*.43):.34;
          analyst.mode="work";
        }
        visiblePeople+=drawResident(b,"analyst",analyst,ANALYST,time,camera,inView);
      }
      if(status.phase==="opening"||status.phase==="closing"&&minutes>=1122){
        visiblePeople+=drawResident(b,"barista",frontStaff(minutes),BARISTA,time,camera,inView);
      }else if(status.phase==="closing"){
        visiblePeople+=wipeCounter(b,camera,inView,time);
      }else if(status.phase!=="closed"){
        polishCup(b,Math.hypot(X+SERVICE.x-camera[0],MID-camera[1],Z+SERVICE.z-camera[2]),time);
        visiblePeople++;
      }
      if(scheduled){
        LUNCH_GUESTS.forEach(function(spec){
          var guest=positionOfGuest(spec,minutes);
          if(!guest)return;
          if(guest.mode==="sit")lunchCup(b,spec,guest,time);
          visiblePeople+=drawResident(b,spec.id,guest,spec.profile,time,camera,inView);
        });
        if(status.phase==="closed"){
          var span=GUARD_ROUTE.length*1.27,march=((minutes-CLOSED+1440)%1440)%span;
          var patrol=along(GUARD_ROUTE,march,0,span,false);
          patrol.lookYaw=Math.sin(time*.64)*.38;
          visiblePeople+=drawResident(b,"night-guard",patrol,SECURITY,time,camera,inView);
        }
      }
    }
    var scope=world([SCOPE.x,SCOPE.y,SCOPE.z]),distance=Math.hypot(scope[0]-camera[0],scope[1]-camera[1],scope[2]-camera[2]);
    if(distance<145&&(!scheduled||minutes>=435&&minutes<1160)){
      // Turn from the old-town landing to the housing further upriver and back.
      var yaw=.105+.381*Math.cos(time*.147),tilt=.092+.041*Math.sin(time*.17);
      var sx=Math.sin(yaw),sz=Math.cos(yaw),axisY=HIGH+1.43;
      var viewer={x:scope[0]-sx*.544,y:HIGH,z:scope[2]-sz*.544,yaw:yaw,lookYaw:0,inspect:.18};
      b.site(ID+"-binoculars","铜壳观景镜",scope[0],scope[2],"镜筒、支轴和观察者一起转动",function(b){
        var e=new Actors.Emitter(b,{x:0,y:axisY,z:0,yaw:yaw,pitch:tilt},"");
        e.part("front-flared-housing",[0,.037,.144],[.381,.241,.356],COPPER,METAL);
        e.part("viewer-grip-rib",[0,.001,-.119],[.351,.168,.073],DARK,METAL);
        for(var s of [-1,1]){
          e.part("objective-lens-"+s,[s*.112,.04,.332],[.133,.147,.029],[.293,.553,.489],{material:35,detail:.52});
          e.part("eyecup-"+s,[s*.104,.042,-.207],[.126,.114,.110],[.196,.275,.249],{material:21});
        }
      });
      viewer.handTargets=[[-.228,1.30,.489],[.225,1.31,.492]];
      Actors.drawPerson(b,ID+"-lookout-visitor",viewer,TOURIST,"wait",time,0,distance,0);
      visiblePeople++;
    }
    if(cafeDistance<48||distance<43){
      var nearerScope=distance<cafeDistance&&(!scheduled||minutes>=435&&minutes<1160);
      var labels={opening:"早班店员开门翻铜牌",service:"临江办公桌与咖啡柜台",lunch:"午休客在江景桌喝咖啡",
        closing:"店员擦净柜台准备歇业",closed:"玻璃咖啡室已歇业 · 沿台夜巡"};
      events.push({id:ID,kind:"street-life",phase:nearerScope?"scope":scheduled?status.phase:"work",
        label:"银湾叠台 · "+(nearerScope?"从铜壳镜看向老城":labels[status.phase]),range:46,
        x:nearerScope?scope[0]:X+w.x,y:nearerScope?HIGH+1.23:MID+1.21,z:nearerScope?scope[2]:Z+SEAT_Z});
      if(scheduled)events.push({id:ID+"-cafe-routine",kind:"street-life",phase:status.phase,label:labels[status.phase],
        range:13,x:X+SIGN.x,y:SIGN.y,z:Z+SIGN.z});
    }
    return {events:events,visiblePeople:visiblePeople};
  }
  return Object.freeze({ID:ID,NAME:NAME,X:X,Z:Z,GROUND:GROUND,MID:MID,HIGH:HIGH,BOUNDS:BOUNDS,WALKS:WALKS,
    SPAWNS:SPAWNS,CAFE_WALK_START:CAFE_WALK_START,PASSAGES:PASSAGES,RIVER_FORMS:RIVER_FORMS,CAFE:CAFE,SCOPE:SCOPE,author:author,office:office,draw:draw,PEOPLE_COUNT:6});
});
