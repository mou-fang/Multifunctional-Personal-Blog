/* Two inhabited lower storeys and a shared upper landing in Flower Back Alley. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-alley.js"):root.CityShuttleAlley);
  if(node)module.exports=api;
  if(root)root.CityShuttleStairSupperSites=api;
})(typeof window!=="undefined"?window:globalThis,function(Alley){
  "use strict";
  var ID="flower-stair-supper",NAME="花背巷 · 折梯连廊";
  var GROUND=.3775,STOREY=3.18,MIDDLE=GROUND+STOREY,UPPER=MIDDLE+STOREY,CEILING=UPPER+3.10;
  var BRIDGE={north:-2.75,south:-.035,mealLane:-.75,walkLane:-1.86};
  var PICKUP=[-5.125,1.285,-.57],TABLE=[3.00,UPPER+.789,-6.12],TUBE=[-3.58,MIDDLE+2.45,-1.49];
  var WEST={id:"keys",up:-2.31,down:-4.53,front:-2.36,back:-5.81,landing:-7.84,min:-5.57,max:-1.27};
  var EAST={id:"enamel",up:8.37,down:6.12,front:-2.71,back:-6.21,landing:-8.43,min:5.08,max:9.41};
  var PUTTY=[.64,.601,.499],GREEN=[.357,.480,.406],JADE=[.292,.423,.356],CEMENT=[.48,.463,.411];
  var STEEL=[.377,.412,.370],OXIDE=[.480,.30,.224],PINE=[.426,.309,.195],PALE=[.728,.704,.590];
  var PLASTER={material:23,wx:.61,wy:.47,detail:1},TILE={material:24,wx:.226,wy:.21,glyph:":"};
  var STONE={material:27,wx:.80,wy:.64},METAL={material:21},WOOD={material:26};
  var SHEET={material:22,wx:.165,wy:.19},WIRE={material:10,wx:.142,wy:.165,detail:4};

  function box(b,id,x0,x1,y0,y1,z0,z1,tint,material){
    b.part(id,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,tint,material);
  }

  function floor(b,id,x0,x1,z0,z1,top,tint,material){
    box(b,id,x0,x1,top-.213,top,z0,z1,tint,material);
  }

  function climb(stair,base,outsideZ){
    var half=base+STOREY/2,top=base+STOREY,turn=stair.back-1.01;
    return [[stair.up,base,outsideZ],[stair.up,base,stair.front],[stair.up,half,stair.back],
      [stair.up,half,turn],[stair.down,half,turn],[stair.down,half,stair.back],
      [stair.down,top,stair.front],[stair.down,top,outsideZ]];
  }

  function stairRail(b,id,x,fromZ,toZ,fromY,toY,tint){
    b.beam(id+"-grip",[x,fromY+.945,fromZ],[x,toY+.945,toZ],.052,tint,METAL);
    b.beam(id+"-belly",[x,fromY+.476,fromZ],[x,toY+.476,toZ],.035,tint,METAL);
    for(var n=0;n<5;n++){
      var f=(n+.055)/4.11,z=fromZ+(toZ-fromZ)*f,y=fromY+(toY-fromY)*f;
      b.part(id+"-post-"+n,x,y+.427,z,.046,.917,.055,tint,METAL);
    }
  }

  function stairFlight(b,id,x,fromZ,toZ,fromY,toY,stepTint,railTint){
    var count=15,run=(toZ-fromZ)/count;
    for(var n=0;n<count;n++){
      var z=fromZ+(n+.5)*run,top=fromY+(toY-fromY)*(n+.5)/count;
      var tread=n%5===2?stepTint.map(function(c){return c*.88;}):stepTint;
      b.part(id+"-tread-"+n,x,top-.104,z,1.97,.208,Math.abs(run)+.016,tread,STONE);
      b.part(id+"-nosing-"+n,x,top+.006,z-run*.41,1.88,.012,.056,railTint,{material:21,solid:false});
    }
    for(var side of [-1,1]){
      var edge=x+side*.975;
      b.beam(id+"-stringer-"+side,[edge,fromY-.16,fromZ],[edge,toY-.16,toZ],.151,railTint,METAL);
      stairRail(b,id+"-rail-"+side,edge,fromZ,toZ,fromY,toY,railTint);
    }
  }

  function stairwell(b,stair,minX,maxX,old){
    var tint=old?[.467,.439,.379]:[.560,.548,.475],rail=old?JADE:STEEL;
    for(var [level,base] of [GROUND,MIDDLE].entries()){
      var id=stair.id+"-flight-"+(level+1),half=base+STOREY/2,top=base+STOREY;
      stairFlight(b,id+"a",stair.up,stair.front,stair.back,base,half,tint,rail);
      stairFlight(b,id+"b",stair.down,stair.back,stair.front,half,top,tint,rail);
      floor(b,id+"-turn",stair.min,stair.max,stair.landing,stair.back+.014,half,tint,STONE);
      stairRail(b,id+"-outer-land-rail",stair.min+.065,stair.landing+.06,stair.back+.04,half,half,rail);
      stairRail(b,id+"-inner-land-rail",stair.max-.065,stair.landing+.06,stair.back+.04,half,half,rail);
      box(b,id+"-landing-rear-guard",stair.min,stair.max,half,half+.98,stair.landing,stair.landing+.10,rail,WIRE);
      floor(b,id+"-front-landing",minX,maxX,stair.front-.012,0,top,tint,STONE);
      floor(b,id+"-side-landing-w",minX,stair.min,stair.landing,stair.front-.002,top,tint,STONE);
      floor(b,id+"-side-landing-e",stair.max,maxX,stair.landing,stair.front-.002,top,tint,STONE);
      floor(b,id+"-back-landing",minX,maxX,-9.12,stair.landing+.005,top,tint,STONE);
      stairRail(b,id+"-void-w",stair.min-.026,stair.landing+.12,stair.front-.08,top,top,rail);
      stairRail(b,id+"-void-e",stair.max+.026,stair.landing+.12,stair.front-.08,top,top,rail);
      box(b,id+"-void-back",stair.min,stair.max,top,top+.98,stair.landing-.049,stair.landing+.027,rail,WIRE);
      for(var [i,x] of [stair.down,stair.up].entries()){
        b.part(id+"-floor-marker-"+i,x,top+.009,stair.front+.36,1.54,.016,.068,
          old?[.659,.546,.341]:[.285,.448,.367],{material:24,solid:false});
      }
    }
    b.beam(stair.id+"-riser",[stair.min-.28,.55,-7.88],[stair.min-.28,CEILING-.24,-7.88],.092,OXIDE,METAL);
    for(var y of [1.02,4.24,7.34]){
      b.part(stair.id+"-riser-collar-"+y,stair.min-.28,y,-7.88,.152,.066,.153,STEEL,METAL);
    }
  }

  function sharedWall(b,id,x0,x1,north,tint,window){
    var z0=BRIDGE.north,z1=BRIDGE.south,head=UPPER+2.54,depth=x1-x0;
    var windows=window?[{near:-7.48,far:-5.14,bottom:UPPER+.99,top:UPPER+2.26}]:[
      {near:-4.66,far:-3.31,bottom:MIDDLE+.70,top:MIDDLE+2.09}];
    var segments=windows.concat([{near:z0,far:z1,bottom:UPPER,top:head}]),start=north;
    for(var [i,cut] of segments.entries()){
      box(b,id+"-wall-"+i,x0,x1,GROUND,CEILING,start,cut.near,tint,PLASTER);
      box(b,id+"-sill-"+i,x0,x1,GROUND,cut.bottom,cut.near,cut.far,tint,PLASTER);
      box(b,id+"-head-"+i,x0,x1,cut.top,CEILING,cut.near,cut.far,tint,PLASTER);
      b.part(id+"-cut-head-"+i,(x0+x1)/2,cut.top+.021,(cut.near+cut.far)/2,depth+.083,.078,
        cut.far-cut.near+.084,window?STEEL:JADE,METAL);
      if(i===0){
        var edge=window?x0:x1;
        b.part(id+"-window-sill",edge,cut.bottom-.047,(cut.near+cut.far)/2,depth+.137,.094,
          cut.far-cut.near+.154,CEMENT,TILE);
        for(var n=0;n<6;n++){
          var z=cut.near+(n+.50)*(cut.far-cut.near)/6;
          b.part(id+"-bar-"+n,edge, (cut.bottom+cut.top)/2,z,.038,cut.top-cut.bottom,.043,STEEL,METAL);
        }
        box(b,id+"-window-pane",edge-.033,edge+.033,cut.bottom+.085,cut.top-.067,cut.near+.09,
          cut.near+(cut.far-cut.near)*.47,[.322,.433,.402],{material:16});
      }
      start=cut.far;
    }
    box(b,id+"-return",x0,x1,GROUND,CEILING,start,.014,tint,PLASTER);
  }

  function streetBand(b,id,left,right,lo,hi,tint,openings){
    var start=left;
    for(var [i,opening] of openings.entries()){
      var [x0,x1,base,head,glass]=opening;
      box(b,id+"-pier-"+i,start,x0,lo,hi,-.214,0,tint,PLASTER);
      if(base>lo+.01)box(b,id+"-panel-"+i,x0,x1,lo,base,-.212,.019,tint,TILE);
      box(b,id+"-head-"+i,x0,x1,head,hi,-.214,.018,tint,PLASTER);
      for(var x of [x0,x1]){
        b.part(id+"-jamb-"+i+"-"+x,x,(base+head)/2,-.10,.080,head-base,.206,glass?STEEL:JADE,METAL);
      }
      b.part(id+"-lintel-"+i,(x0+x1)/2,head-.047,.037,x1-x0+.05,.094,.267,glass?STEEL:JADE,METAL);
      if(glass){
        b.part(id+"-pane-"+i,(x0+x1)/2,(base+head)/2,-.085,x1-x0-.054,head-base,.047,
          [.310,.422,.397],{material:16});
        for(var s of [.29,.56,.80]){
          b.part(id+"-window-frame-"+i+"-"+s,x0+(x1-x0)*s,(base+head)/2,-.033,.045,head-base,.087,STEEL,METAL);
        }
        b.part(id+"-projecting-sill-"+i,(x0+x1)/2,base-.034,.073,x1-x0+.24,.076,.322,CEMENT,STONE);
      }
      start=x1;
    }
    box(b,id+"-end",start,right,lo,hi,-.214,.007,tint,PLASTER);
    b.part(id+"-belt",(left+right)/2,hi-.066,.070,right-left+.053,.132,.247,tint,STONE);
  }

  function cabinet(b,id,x,y,z,w,h,d,tint){
    b.part(id+"-case",x,y+h*.5,z,w,h,d,tint,WOOD);
    b.part(id+"-worktop",x,y+h+.027,z,w+.07,.054,d+.062,PALE,TILE);
    for(var s of [-.28,0,.28]){
      b.part(id+"-handle-"+s,x+s*w,y+h*.63,z+d*.503,w*.18,.035,.042,STEEL,METAL);
    }
  }

  function keys(b){
    var benchFloor=.425;
    floor(b,"key-stall-paving",-10.92,-5.84,-3.47,-.019,benchFloor,[.453,.483,.417],TILE);
    Alley.chineseSign(b,"key-stall-board",-8.31,3.11,.223,3.55,.465,0,3,[.27,.36,.37]);
    b.part("key-folding-canopy",-8.26,2.79,.239,4.48,.077,1.09,[.361,.425,.366],
      Object.assign({pitch:.087},SHEET));
    cabinet(b,"key-glass-counter",-8.27,benchFloor,-.325,4.40,.714,.582,[.334,.388,.354]);
    for(var side of [-1,1]){
      b.part("counter-brass-strip-"+side,-8.27,1.18,-.325+side*.26,4.32,.034,.042,[.570,.465,.270],METAL);
    }
    cabinet(b,"key-workbench",-8.68,benchFloor,-2.84,3.62,.801,.70,PINE);
    b.part("key-pegboard",-8.77,1.97,-3.21,3.45,1.45,.058,[.425,.389,.292],
      {material:10,wx:.087,wy:.113,detail:4});
    b.part("key-cutter-casting",-9.18,1.465,-2.78,.62,.335,.37,[.32,.41,.35],METAL);
    b.cylinder("key-cutter-disc",-9.09,1.645,-2.581,.108,.023,.108,[.71,.69,.56],{pitch:Math.PI/2,material:21});
    b.part("key-cutter-vise",-8.86,1.485,-2.52,.274,.117,.278,[.388,.426,.358],METAL);
    for(var n=0;n<17;n++){
      var x=-10.18+n%7*.397,y=2.47-Math.floor(n/7)*.311;
      b.cylinder("key-ring-"+n,x,y,-3.144,.034,.026,.034,[.624,.531,.328],{pitch:Math.PI/2,material:21});
      b.part("key-blank-"+n,x,y-.063,-3.128,.032,.092+(n%3)*.019,.024,
        n%3===2?[.59,.61,.55]:[.641,.547,.343],METAL);
    }
    b.part("key-worklight",-8.74,2.83,-2.68,1.02,.058,.252,[.92,.776,.55],
      {material:6,emission:2.55,parameter:6.4,solid:false});
    cabinet(b,"landing-pickup-shelf",PICKUP[0],GROUND,PICKUP[2],.69,PICKUP[1]-GROUND-.054,.482,[.455,.355,.244]);
    b.part("rolled-shutter",-5.757,1.61,-.147,.123,2.38,.27,STEEL,SHEET);
    for(var n=0;n<4;n++){
      b.part("shutter-fold-"+n,-5.792,1.61,-.31-(n*.052),.031,2.23,.047,STEEL,METAL);
    }
  }

  function entryFittings(b){
    b.cylinder("rain-umbrella-pot",10.215,.65,-.74,.291,.545,.249,[.447,.332,.240],TILE);
    b.beam("folded-umbrella-a",[10.14,.75,-.72],[10.02,1.63,-.82],.088,[.331,.401,.357],SHEET);
    b.beam("folded-umbrella-b",[10.27,.71,-.81],[10.45,1.47,-.67],.067,[.57,.377,.263],SHEET);
    b.part("enamel-mailbox-bank",9.79,1.65,-1.93,1.06,.83,.238,[.47,.51,.42],METAL);
    for(var [i,x] of [9.48,9.80,10.13].entries())for(var y of [1.48,1.77]){
      b.part("enamel-letter-slot-"+i+"-"+y,x,y,-1.796,.212,.037,.031,[.214,.242,.217],METAL);
    }
    b.text("entry-number","22",8.08,2.96,.209,[.844,.799,.65],.118);
    b.text("key-entry-number","20",-2.32,2.96,.205,[.844,.799,.65],.118);
  }

  function stairServices(b){
    for(var [i,y] of [GROUND,MIDDLE,UPPER].entries()){
      b.beam("west-cable-run-"+i,[-.38,y+2.49,-.24],[-.38,y+2.46,-8.87],.034,[.252,.270,.227],METAL);
      b.beam("east-water-pipe-"+i,[2.09,y+2.68,-.22],[2.09,y+2.64,-8.82],.069,[.438,.502,.442],METAL);
      b.part("east-ceiling-bulkhead-"+i,7.12,y+2.733,-1.3,.812,.082,.138,[.83,.873,.714],
        {material:6,emission:1.91,parameter:5.4,solid:false});
      b.part("west-amber-wall-lamp-"+i,-.269,y+2.11,-3.15,.136,.282,.18,[.92,.678,.328],
        {material:6,emission:1.2,parameter:3.8,solid:false});
      var plaque=i===2?-3.06:-1.42;
      b.part("stair-floor-number-board-"+i,-.243,y+1.62,plaque,.053,.46,.45,JADE,PLASTER);
      b.text("stair-floor-number-"+i,String(i+1),-.295,y+1.62,plaque,PALE,.156,{yaw:-Math.PI/2});
    }
    b.part("old-tube-housing",TUBE[0],TUBE[1]+.084,TUBE[2],1.15,.151,.245,JADE,METAL);
    b.beam("old-tube-feed",[TUBE[0]-.50,TUBE[1]+.141,TUBE[2]],[-4.99,TUBE[1]+.172,TUBE[2]],.033,JADE,METAL);
    for(var [i,p] of [[-1.33,1.31,-.028],[-3.02,4.02,-.018],[-.18,5.08,-4.8],[-.241,7.22,-3.10]].entries()){
      var [x,y,z]=p;
      b.part("plaster-repair-"+i,x,y,z,.196+i*.022,.543+i*.083,.054,[.527,.479,.378],
        {material:23,detail:1,solid:false});
    }
  }

  function hall(b){
    var [x,y,z]=TABLE;
    for(var side of [-1,1])for(var end of [-1,1]){
      b.part("meal-table-leg-"+side+"-"+end,x+side*.42,UPPER+.345,z+end*.55,.083,.69,.083,JADE,METAL);
    }
    b.part("meal-table-edge",x,y-.068,z,1.137,.103,1.459,JADE,METAL);
    b.part("meal-table-surface",x,y-.025,z,1.165,.050,1.482,[.651,.593,.454],WOOD);
    for(var [i,p] of [[-.347,-.47],[-.351,.012],[-.343,.434]].entries()){
      b.cylinder("porcelain-bowl-"+i,x+p[0],y+.049,z+p[1],.10,.098,.10,[.831,.779,.632],{material:27,parameter:.64});
      b.cylinder("bowl-interior-"+i,x+p[0],y+.099,z+p[1],.079,.013,.079,[.809,.777,.666],STONE);
      b.beam("chopstick-"+i,[x+p[0]-.13,y+.021,z+p[1]-.129],[x+p[0]-.13,y+.022,z+p[1]+.121],.019,PINE,WOOD);
      b.beam("chopstick-second-"+i,[x+p[0]-.15,y+.021,z+p[1]-.117],[x+p[0]-.15,y+.018,z+p[1]+.132],.016,PINE,WOOD);
    }
    for(var [i,p] of [[2.40,-7.76],[3.54,-7.59],[2.37,-5.06]].entries()){
      var [sx,sz]=p;
      b.part("folding-seat-"+i,sx,UPPER+.441,sz,.37,.061,.356,i===1?[.567,.334,.245]:JADE,WOOD);
      b.beam("stool-outer-"+i,[sx-.167,UPPER+.015,sz+.118],[sx+.141,UPPER+.410,sz+.118],.048,STEEL,METAL);
      b.beam("stool-inner-"+i,[sx+.167,UPPER+.015,sz-.118],[sx-.141,UPPER+.410,sz-.118],.048,STEEL,METAL);
    }
    cabinet(b,"tea-sideboard",2.91,UPPER,-8.69,1.65,.91,.57,[.409,.423,.341]);
    b.cylinder("insulated-tea-pot",2.52,UPPER+1.204,-8.66,.119,.471,.121,[.589,.302,.237],METAL);
    b.cylinder("tea-pot-lid",2.52,UPPER+1.461,-8.66,.093,.048,.093,STEEL,METAL);
    b.beam("tea-pot-handle",[2.68,UPPER+1.107,-8.66],[2.66,UPPER+1.335,-8.66],.043,OXIDE,METAL);
    b.part("hall-window-hung-towel",2.10,UPPER+1.315,-7.12,.035,.62,.385,[.59,.52,.399],
      {material:13,solid:false});
    b.part("hall-pendant-canopy",3.35,UPPER+2.665,-6.18,.75,.105,.78,JADE,METAL);
    b.part("hall-pendant",3.35,UPPER+2.590,-6.18,.503,.065,.532,[.94,.767,.484],
      {material:6,emission:2.50,parameter:6,solid:false});
  }

  function bridge(b,gap){
    var x0=-.065,x1=gap+.065,z0=BRIDGE.north,z1=BRIDGE.south,center=(z0+z1)/2;
    floor(b,"shared-bridge-slab",x0,x1,z0,z1,UPPER,[.483,.5,.429],STONE);
    for(var [i,z] of [z0+.084,z1-.083].entries()){
      box(b,"bridge-spandrel-"+i,x0,x1,UPPER-.010,UPPER+.585,z-.055,z+.055,JADE,TILE);
      box(b,"bridge-grille-"+i,x0,x1,UPPER+.583,UPPER+1.56,z-.027,z+.029,STEEL,WIRE);
      b.beam("bridge-rail-"+i,[x0,UPPER+1.57,z],[x1,UPPER+1.57,z],.063,JADE,METAL);
      b.beam("bridge-bearing-"+i,[x0,UPPER-.593,z],[x1,UPPER-.174,z],.096,OXIDE,METAL);
      for(var x of [x0+.10,gap*.5,x1-.10]){
        b.part("bridge-post-"+i+"-"+x,x,UPPER+1.18,z,.082,2.36,.092,JADE,METAL);
      }
    }
    b.part("bridge-roof-north",gap*.5,UPPER+2.51,center-.748,gap+.32,.117,1.647,JADE,
      Object.assign({pitch:-.119},SHEET));
    b.part("bridge-roof-south",gap*.5,UPPER+2.49,center+.713,gap+.32,.133,1.598,[.459,.391,.293],
      Object.assign({pitch:.123},SHEET));
    b.part("bridge-roof-patch",gap*.78,UPPER+2.524,center+.674,.31,.035,.654,[.491,.487,.394],
      Object.assign({pitch:.123},SHEET));
    b.part("bridge-belly-plank",gap*.5,UPPER-.274,z1-.023,gap+.21,.453,.103,JADE,METAL);
    b.part("bridge-underside-lamp",gap*.5,UPPER-.270,center,.68,.066,.144,[.915,.796,.586],
      {material:6,emission:1.53,parameter:7.0,solid:false});
  }

  function rearRooms(b,id,left,right,north,limits,tint){
    var [doorLeft,doorRight,sillBack]=limits,back=-9.10;
    var finish={material:30,wx:2.93,wy:STOREY,detail:.63,phase:.46,trim:PALE};
    box(b,id+"-rear-west",left,doorLeft,GROUND,CEILING,north,back,tint,finish);
    box(b,id+"-rear-east",doorRight,right,GROUND,CEILING,north,back,tint,finish);
    box(b,id+"-rear-inside",doorLeft,doorRight,GROUND,CEILING,sillBack,back,tint,finish);
    box(b,id+"-rear-head",doorLeft,doorRight,3.21,CEILING,north,sillBack,tint,finish);
  }

  function create(west,east,marketZ){
    var x=west.right,z=west.south,gap=east.left-x,left=west.left-x,right=east.right-x,north=west.north-z;
    west.lowerHallHeight=east.lowerHallHeight=CEILING-.36;
    var rearDoors=[west,east].map(function(lot){
      var plan=Alley.rearEntryPlan(lot,1);
      return [plan.cut[0]-x,plan.cut[1]-x,plan.inner-z];
    });
    function world(p){return [x+p[0],p[1],z+p[2]];}
    function camera(id,label,p,yaw,pitch){
      var at=world(p);
      return {id:ID+"-"+id,name:"花背巷 · "+label,x:at[0],y:at[1],z:at[2],yaw:yaw,pitch:pitch};
    }
    var market=marketZ-z;
    var westPath=climb(WEST,GROUND,-1.12).concat(climb(WEST,MIDDLE,-1.12));
    var eastPath=climb(EAST,GROUND,-1.38).concat(climb(EAST,MIDDLE,-1.38));
    var link=[[WEST.down,UPPER,-1.38],[EAST.down,UPPER,-1.38]];
    var through=[[EAST.up,GROUND,market],[EAST.up,GROUND,.19]].concat(eastPath,
      [[EAST.down,UPPER,BRIDGE.walkLane],[-.77,UPPER,BRIDGE.walkLane]]);
    function passage(id,route){
      return {id:ID+"-"+id,site:"metro/"+ID,precise:true,
        points:route.map(function(p){return world([p[0],p[1]+1.60,p[2]]);})};
    }
    return Object.freeze({id:ID,x:x,z:z,world:world,market:market,ground:GROUND,middle:MIDDLE,upper:UPPER,
      west:WEST,east:EAST,bridge:BRIDGE,pickup:PICKUP,table:TABLE,tube:TUBE,climb:climb,
      walks:[{id:ID+"-evening-resident",people:1,profiles:[10],points:through.map(world),speed:1.04,phase:.43,
        corridor:.29,laneOffset:0,followTreads:true}],
      passages:[passage("street-to-bridge",[[WEST.up,GROUND,market]].concat(westPath)),
        passage("shared-bridge",link),passage("enamel-stairs",through.slice(0,-2))],
      spawns:[camera("street","折梯口与配匙铺",[-.72,2.34,2.72],-.76,.025),
        camera("landing","二楼折梯平台",[-6.52,MIDDLE+1.65,-2.59],2.055,-.169),
        camera("bridge","三楼夹巷连廊",[-1.56,UPPER+1.67,-1.22],1.47,-.055),
        camera("supper","窗边饭桌",[4.14,UPPER+1.65,-2.69],-.298,-.129)],
      author:function(b){
        b.site(ID,NAME,x,z,"楼下一段市场街连接两栋房子的折梯、三楼连廊与窗边饭桌",function(){
          for(var [i,h] of [{id:"west",lo:left,hi:0,stair:WEST,finish:GREEN,old:true},
            {id:"east",lo:gap,hi:right,stair:EAST,finish:PUTTY,old:false}].entries()){
            var tint=h.finish,side=h.old?h.lo:h.hi-.216;
            box(b,h.id+"-neighbour-wall",side,side+.216,GROUND,CEILING,north,0,tint,PLASTER);
            rearRooms(b,h.id,h.lo,h.hi,north,rearDoors[i],tint);
            floor(b,h.id+"-street-sill",h.lo,h.hi,-9.11,.045,GROUND+.018,CEMENT,STONE);
            stairwell(b,h.stair,h.lo,h.hi,h.old);
            var openings=h.old?[[left+.53,-5.86,GROUND,2.68,false],[-5.625,-.91,GROUND,2.903,false]]:
              [[gap+.67,4.52,GROUND+.83,2.713,true],[6.64,9.44,GROUND,2.903,false]];
            streetBand(b,h.id+"-front-street",h.lo,h.hi,GROUND,MIDDLE,tint,openings);
            for(var [level,lo] of [MIDDLE,UPPER].entries()){
              var slots=h.old?[[left+.71,-6.78],[-4.94,-1.35]]:[[gap+.66,4.57],[6.65,level?11.34:10.58]];
              openings=slots.map(function(s){return [s[0],s[1],lo+.80,lo+2.31,true];});
              streetBand(b,h.id+"-front-floor-"+(level+2),h.lo,h.hi,lo,level?CEILING:UPPER,tint,openings);
            }
          }
          sharedWall(b,"west-lane",-.219,0,north,GREEN,false);
          sharedWall(b,"east-lane",gap,gap+.218,north,PUTTY,true);
          keys(b);entryFittings(b);stairServices(b);hall(b);bridge(b,gap);
        },{kind:"urban-village-interior",bounds:[west.left,east.right,west.north,z+market]});
      }});
  }
  return Object.freeze({create:create});
});
