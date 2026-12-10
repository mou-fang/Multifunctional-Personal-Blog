/* Bronze Court sits between the financial boulevard pavement and its southern backstreet. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-geometry.js"):root.CityShuttleGeometry);
  if(node)module.exports=api;
  if(root)root.CityShuttleBoardroomSites=api;
})(typeof window!=="undefined"?window:globalThis,function(G){
  "use strict";
  var ID="bronze-court",NAME="陆家嘴 · 铜廊会客厅",X=-1172,Z=-677.35,FLOOR=.416;
  var TABLE=FLOOR+.762,SEAT=FLOOR+.480;
  var BRONZE=[.58,.423,.246],DARK=[.225,.267,.255],STONE=[.69,.667,.596],PEARL=[.77,.753,.667];
  var WALNUT=[.41,.284,.184],LEATHER=[.278,.358,.31],JADE=[.238,.368,.333];
  var METAL={material:21,glyph:"|"},TRAVERTINE={material:24,wx:1.24,wy:1.86,glyph:"."};
  var WOOD={material:38,glyph:":"},GLASS={material:35,detail:.21,glyph:"."};
  var CHAIRS=Object.freeze({
    host:{x:3.35,z:.55,yaw:Math.PI/2,arms:true},
    partner:{x:5.53,z:-1.36,yaw:0,arms:true},
    secretary:{x:8.08,z:2.24,yaw:Math.PI,arms:false},
    vacant:{x:10.14,z:.55,yaw:-Math.PI/2,arms:false},
    analyst:{x:-6.87,z:-2.65,yaw:0,arms:false}
  });
  var BUTTON=Object.freeze({x:8.80,z:.69,top:TABLE+.071,stroke:.025});
  var SEAT_CONSOLE=Object.freeze({x:7.60,z:1.50,top:TABLE+.13});
  var SEAT_RUN_SECONDS=15;
  var DISPLAY=Object.freeze({x:8.48,y:2.081,z:-5.515});
  var PERCH=Object.freeze([8.18,1.442,9.22]);
  var TRAY=Object.freeze([2.80,FLOOR+.908,5.46]);
  var SAUCER=Object.freeze([-6.56,TABLE+.023,-2.20]);
  var BOUNDS=Object.freeze([X-13.46,X+13.60,Z-20.36,Z+31.26]);

  function world(x,y,z){return [X+x,y,Z+z];}
  function onFloor(points){return points.map(function(p){return world(p[0],FLOOR,p[1]);});}
  function spawn(id,name,x,y,z,yaw,pitch){
    return {id:ID+"-"+id,name:NAME+" · "+name,x:X+x,y:y,z:Z+z,yaw:yaw,pitch:pitch};
  }
  function passage(id,points){
    return {id:ID+"-"+id,site:"metro/"+ID,precise:true,points:points.map(function(p){return world(p[0],p[1],p[2]);})};
  }
  var SPAWNS=[
    spawn("street","南街铜檐",-.95,2.21,-13.04,Math.PI,.028),
    spawn("cafe","玻璃咖啡厅",-8.95,2.10,-3.08,1.32,-.15),
    spawn("meeting","会议鸽",7.82,2.43,4.67,.052,-.258),
    spawn("terrace","南院鸽子台",6.66,1.99,11.23,.647,-.149)
  ];
  var MEETING_WALK_START=Object.freeze(spawn("meeting","会议鸽",2.70,FLOOR,2.05,0,-.08));
  var PASSAGES=[
    passage("walk-through",[[-1.10,2.22,-19.65],[-1.10,2.22,12.4],[-1.10,2.22,31.1]]),
    passage("meeting-door",[[-1.10,2.22,-10.75],[-1.10,2.22,-3.43],[4.06,2.22,-3.43]]),
    passage("terrace-door",[[4.28,2.19,11.65],[4.28,2.19,4.09]])
  ];
  var WALKS=[
    {id:ID+"-street-cafe-walk",points:onFloor([[-12.94,-19.65],[-1.16,-19.65],[-1.16,11.83]]),
      people:4,corridor:.67,spread:.38,speed:1.12,phase:.39,profiles:[4,13,16,0]},
    {id:ID+"-southern-link",points:onFloor([[.36,12.84],[-1.76,12.84],[-1.76,31.06]]),
      people:2,corridor:.58,spread:.33,speed:1.04,phase:.42,profiles:[13,16]}
  ];
  var CORNERS=[[-10.73,-5.21],[-8.91,-6.27],[9.82,-6.27],[11.45,-4.64],
    [11.45,4.93],[10.21,6.43],[-9.24,6.43],[-10.73,4.91]];

  function slab(b,id,x,z,width,depth,top,tint){
    b.part(id,x,top-.28,z,width,.56,depth,tint,TRAVERTINE);
  }
  function section(b,id,a,c,panes,base,top){
    var dx=c[0]-a[0],dz=c[1]-a[1],span=Math.hypot(dx,dz),yaw=Math.atan2(-dz,dx);
    var pitch=span/panes;
    function at(t){return [a[0]+dx*t,a[1]+dz*t];}
    var middle=at(.5);
    b.part(id+"-sill",middle[0],base+.12,middle[1],span+.015,.24,.192,STONE,{yaw:yaw,material:27,glyph:"="});
    b.part(id+"-header",middle[0],top-.071,middle[1],span+.02,.154,.146,BRONZE,{yaw:yaw,material:21,glyph:"="});
    for(var i=0;i<panes;i++){
      var p=at((i+.5)/panes),glassHigh=top-base-.30;
      b.part(id+"-glass-"+i,p[0],base+.211+glassHigh*.5,p[1],pitch-.026,glassHigh,.026,[.58,.75,.73],
        Object.assign({yaw:yaw},GLASS));
      if(i%3===1){
        b.part(id+"-glazing-line-"+i,p[0],base+1.035,p[1]-.011,pitch-.055,.021,.039,[.47,.58,.54],
          {yaw:yaw,material:21,glyph:"-"});
      }
    }
    for(var post=0;post<=panes;post++){
      var p=at(post/panes);
      b.part(id+"-mullion-"+post,p[0],(base+top)/2,p[1],post===0||post===panes?.103:.058,top-base,.150,
        post%3===0?BRONZE:DARK,{yaw:yaw,material:21,glyph:"|"});
    }
  }
  function portal(b,id,x,z,span,face){
    var height=4.34-FLOOR;
    for(var side of [-1,1]){
      var post=x+side*span/2;
      b.part(id+"-jamb-"+side,post,FLOOR+height/2,z,.122,height,.32,BRONZE,METAL);
      b.part(id+"-socket-"+side,post,FLOOR+.022,z,.236,.044,.44,DARK,METAL);
    }
    b.part(id+"-beam",x,4.29,z,span+.15,.23,.41,BRONZE,METAL);
    b.part(id+"-flush-threshold",x,FLOOR+.006,z,span-.13,.012,.36,BRONZE,{material:21,glyph:"=",solid:false});
    // Slid-back leaf and handle sit outside the clear threshold.
    var parked=x+span*.5+.56;
    b.part(id+"-parked-leaf",parked,FLOOR+1.69,z+face*.157,1.08,3.37,.035,[.52,.70,.69],GLASS);
    b.part(id+"-parked-rail",parked,FLOOR+3.38,z+face*.157,1.16,.07,.12,BRONZE,METAL);
    b.beam(id+"-pull",[parked-.397,FLOOR+1.01,z+face*.232],[parked-.397,FLOOR+1.48,z+face*.232],.039,BRONZE,METAL);
  }
  function chair(b,id,seat){
    var sin=Math.sin(seat.yaw),cos=Math.cos(seat.yaw);
    function at(x,y,z){return [seat.x+x*cos+z*sin,y,seat.z-x*sin+z*cos];}
    function part(tag,x,y,z,w,h,d,tint,style){
      b.part(id+"-"+tag,...at(x,y,z),w,h,d,tint,Object.assign({yaw:seat.yaw},style));
    }
    b.cylinder(id+"-piston",seat.x,FLOOR+.215,seat.z,.039,.38,.039,BRONZE,METAL);
    for(var i=0;i<5;i++){
      var a=i*Math.PI*2/5,rx=Math.sin(a)*.268,rz=Math.cos(a)*.268;
      b.beam(id+"-spoke-"+i,at(0,FLOOR+.116,0),at(rx,FLOOR+.076,rz),.034,BRONZE,METAL);
      b.ball(id+"-caster-"+i,...at(rx,FLOOR+.043,rz),.035,.038,.032,DARK);
    }
    part("seat-pan",0,SEAT-.069,0,.582,.064,.592,DARK,METAL);
    part("seat-leather",0,SEAT-.023,.015,.550,.046,.556,LEATHER,{material:13,glyph:"_"});
    part("rolled-front",0,SEAT-.019,.284,.528,.047,.040,LEATHER,{material:13,glyph:"_"});
    part("back-shell",0,FLOOR+.754,-.283,.537,.453,.085,WALNUT,Object.assign({pitch:-.13},WOOD));
    part("back-leather",0,FLOOR+.768,-.226,.482,.404,.067,LEATHER,{material:13,pitch:-.13});
    for(var side of [-1,1]){
      b.beam(id+"-back-rib-"+side,at(side*.216,SEAT-.06,-.135),at(side*.226,FLOOR+.902,-.298),.028,BRONZE,METAL);
      if(seat.arms){
        b.beam(id+"-arm-riser-"+side,at(side*.294,SEAT-.049,-.03),at(side*.313,SEAT+.170,.021),.027,BRONZE,METAL);
        part("arm-pad-"+side,side*.313,SEAT+.177,.002,.054,.039,.271,LEATHER,{material:13,glyph:"-"});
      }
    }
  }
  function plinth(b,id,x,z,width,depth,top){
    b.part(id+"-stone",x,(FLOOR+top)/2,z,width,top-FLOOR,depth,STONE,TRAVERTINE);
    b.part(id+"-edge",x,top-.050,z,width+.08,.100,depth+.080,BRONZE,METAL);
    b.part(id+"-lid",x,top-.018,z,width+.038,.036,depth+.038,PEARL,TRAVERTINE);
  }
  function planter(b,id,x,z,w,d,height){
    var top=FLOOR+height;
    b.part(id+"-base",x,FLOOR+.132,z,w-.18,.264,d-.18,STONE,TRAVERTINE);
    b.part(id+"-wall",x,FLOOR+height*.49,z,w,height*.98,d,JADE,TRAVERTINE);
    b.part(id+"-rim",x,top-.047,z,w+.12,.094,d+.10,BRONZE,METAL);
    b.part(id+"-soil",x,top+.012,z,w-.37,.024,d-.31,[.28,.236,.194],{material:7,solid:false});
    for(var i=0;i<6;i++){
      var dist=(i-2.5)*(w-.31)/6,spread=.32+i%3*.12;
      b.tree(id+"-osmanthus-"+i,x+dist,z+(i%2-.5)*d*.30,[[0,0,0,.08,spread,0,.034]],
        [[.08,spread+.21,.01,.27,.30,.29],[.17,spread+.08,.10,.22,.19,.23]],
        i%3===1?[.41,.48,.24]:[.247,.402,.245],top);
    }
  }
  function pendant(b,id,x,z,y,hue){
    b.beam(id+"-rod",[x,4.55,z],[x,y+.22,z],.032,BRONZE,METAL);
    b.cylinder(id+"-shade",x,y+.095,z,.235,.182,.235,BRONZE,{material:21,parameter:.69});
    b.cylinder(id+"-opal",x,y,z,.202,.050,.202,hue,{material:6,emission:.68,parameter:.97,solid:false,glyph:"o"});
    // Keep the illumination distance independent of the diffuser's taper.
    b.part(id+"-emitter",x,y-.008,z,.036,.022,.036,hue,
      {material:6,emission:1.97,parameter:5.2,solid:false,glyph:"."});
  }
  function laptop(b){
    var x=-6.87,z=-2.192;
    b.part("laptop-lower",x,TABLE+.020,z,.362,.029,.266,[.295,.335,.341],METAL);
    b.part("laptop-key-bed",x,TABLE+.035,z+.019,.331,.013,.131,DARK,METAL);
    for(var row=0;row<4;row++)for(var key=0;key<10;key++){
      b.part("laptop-key-"+row+"-"+key,x+(key-4.5)*.031,TABLE+.042,z-.025+row*.032,
        .024,.007,.022,key===0?BRONZE:[.357,.380,.36],{material:21,glyph:".",solid:false});
    }
    b.part("laptop-pad",x,TABLE+.040,z-.087,.113,.008,.072,[.413,.449,.437],METAL);
    b.part("laptop-display-back",x,TABLE+.154,z+.150,.359,.234,.018,DARK,{material:21,pitch:.15});
    b.part("laptop-active-screen",x,TABLE+.153,z+.137,.335,.207,.012,[.192,.404,.402],{material:6,emission:.35,pitch:.15,glyph:":"});
    for(var line=0;line<4;line++)b.part("laptop-row-"+line,x-.047+line*.013,TABLE+.190-line*.027,
      z+.125-line*.004,.188-line*.014,.003,.008,[.57,.71,.64],{material:6,emission:.3,solid:false,glyph:"-"});
  }
  function coffeeBar(b){
    var x=-6.74,z=5.21,y=FLOOR+.961;
    plinth(b,"coffee-bar",x,z,6.65,1.22,y);
    for(var i=0;i<10;i++){
      var at=x+(i-4.5)*.632;
      b.part("bar-oak-flute-"+i,at,FLOOR+.438,z-.628,.048,.829,.039,WALNUT,WOOD);
    }
    b.part("bar-glass-shelf",x,2.40,6.083,6.54,.047,.347,[.54,.73,.65],GLASS);
    for(var i=0;i<7;i++){
      var at=x+(i-3)*.76;
      b.cylinder("coffee-tin-"+i,at,2.544,6.091,.121,.245,.112,i%2?JADE:WALNUT,{material:21,parameter:.89});
      b.cylinder("coffee-tin-lid-"+i,at,2.672,6.091,.119,.038,.111,BRONZE,METAL);
    }
    b.part("espresso-machine-shell",-7.85,y+.255,5.245,.95,.50,.51,DARK,METAL);
    b.part("espresso-face",-7.85,y+.295,4.979,.89,.372,.037,[.57,.600,.590],METAL);
    b.part("espresso-grid",-7.85,y+.025,4.904,.87,.044,.214,BRONZE,{material:22,wy:.031,glyph:"="});
    for(var i of [-1,1]){
      var head=-7.85+i*.203;
      b.cylinder("espresso-group-"+i,head,y+.189,4.916,.076,.052,.069,BRONZE,METAL);
      b.beam("espresso-grip-"+i,[head,y+.181,4.926],[head+i*.04,y+.164,4.752],.029,DARK,METAL);
      b.cylinder("espresso-switch-"+i,head,y+.416,4.951,.026,.034,.026,BRONZE,{material:21,pitch:Math.PI/2});
    }
    b.beam("steam-arm",[-7.505,y+.310,4.952],[-7.439,y+.078,4.835],.019,PEARL,METAL);
    b.cylinder("grinder",-6.81,y+.246,5.269,.138,.404,.121,DARK,{material:21,parameter:.74});
    b.cylinder("grinder-hopper",-6.81,y+.535,5.269,.110,.194,.101,[.41,.51,.48],Object.assign({parameter:1.28},GLASS));
    for(var i=0;i<4;i++)b.cylinder("cup-stack-"+i,-9.20+i*.235,y+.095+(.013*i),5.013,.073,.18+.026*i,.073,PEARL,{material:21,parameter:.85});
    b.text("coffee-board","COFFEE",-6.14,3.48,6.115,PEARL,.254,{yaw:Math.PI});
  }
  function meetingTable(b){
    for(var side of [-1,1]){
      var x=6.72+side*1.482;
      b.cylinder("table-pedestal-"+side,x,FLOOR+.342,.55,.286,.681,.259,DARK,{material:21,parameter:.81});
      b.cylinder("table-foot-"+side,x,FLOOR+.036,.55,.387,.065,.316,BRONZE,METAL);
    }
    b.cylinder("table-bronze-band",6.72,TABLE-.094,.55,2.933,.096,1.220,BRONZE,METAL);
    b.cylinder("table-worktop",6.72,TABLE-.026,.55,2.914,.052,1.205,WALNUT,WOOD);
    b.cylinder("table-stone-inset",6.72,TABLE+.001,.55,2.519,.012,.886,[.584,.603,.544],TRAVERTINE);
    b.part("vote-control-base",BUTTON.x,TABLE+.022,BUTTON.z,.224,.044,.162,DARK,METAL);
    for(var side of [-1,1]){
      b.part("vote-ring-side-"+side,BUTTON.x+side*.066,TABLE+.049,BUTTON.z,.014,.018,.122,BRONZE,METAL);
      b.part("vote-ring-end-"+side,BUTTON.x,TABLE+.049,BUTTON.z+side*.053,.117,.018,.015,BRONZE,METAL);
    }
    b.part("agenda-folder",4.47,TABLE+.017,.47,.321,.029,.235,[.412,.25,.184],{material:13,glyph:"="});
    b.beam("agenda-folder-clip",[4.37,TABLE+.036,.37],[4.59,TABLE+.036,.37],.021,BRONZE,METAL);
    for(var [i,[x,z]] of [[5.31,-.273],[7.60,1.269],[4.16,.83]].entries()){
      b.cylinder("water-coaster-"+i,x,TABLE+.014,z,.078,.018,.077,BRONZE,METAL);
      b.cylinder("water-glass-"+i,x,TABLE+.087,z,.051,.133,.051,[.59,.72,.70],Object.assign({parameter:1.12},GLASS));
      b.cylinder("water-level-"+i,x,TABLE+.060,z,.048,.019,.048,[.35,.54,.55],{material:3,solid:false,glyph:"~"});
    }
    b.part("tally-screen",DISPLAY.x,2.37,DISPLAY.z-.148,2.62,1.163,.182,[.155,.242,.226],{material:0,glyph:":"});
    b.part("tally-upper-edge",DISPLAY.x,2.962,DISPLAY.z-.054,2.67,.057,.153,BRONZE,METAL);
    b.part("tally-lower-edge",DISPLAY.x,1.799,DISPLAY.z-.054,2.67,.057,.153,BRONZE,METAL);
    b.text("tally-title","VOTE",DISPLAY.x,2.690,DISPLAY.z+.008,PEARL,.206);
    plinth(b,"paper-return",TRAY[0],TRAY[2],1.17,.66,TRAY[1]-.023);
    b.part("paper-tray",TRAY[0],TRAY[1]-.014,TRAY[2],.461,.028,.316,WALNUT,WOOD);
    for(var side of [-1,1])b.part("tray-lip-"+side,TRAY[0]+side*.231,TRAY[1]+.034,TRAY[2],.032,.067,.330,BRONZE,METAL);
  }
  function author(b){
    b.site(ID,NAME,X,Z,"铜檐下的玻璃会客厅和街边咖啡接上陆家嘴南街，会议室南门通到露台和安静的后巷。",function(b){
      slab(b,"sidewalk-forecourt",0,-13.27,26.82,14.18,FLOOR,STONE);
      slab(b,"main-floor",.21,.104,24.79,13.09,FLOOR,[.616,.620,.544]);
      slab(b,"southern-terrace",.34,10.05,26.50,7.23,FLOOR,STONE);
      slab(b,"south-passage",-1.55,22.39,4.96,17.73,FLOOR,STONE);
      b.part("cafe-floor",-5.21,FLOOR+.007,.24,10.73,.014,12.64,[.408,.44,.389],{material:38,wx:.21,wy:1.44,solid:false});
      b.part("meeting-floor",6.35,FLOOR+.006,.18,10.22,.012,12.37,[.491,.532,.497],{material:24,wx:.56,wy:.56,solid:false});
      for(var [i,x] of [-5.57,4.14].entries()){
        b.part("apron-bronze-trench-"+i,x,FLOOR+.008,-13.27,.071,.015,13.59,BRONZE,
          {material:22,wx:.16,wy:.071,glyph:"-",solid:false});
      }
      for(var [i,seg] of [
        [CORNERS[0],CORNERS[1],1],[CORNERS[1],[-2.48,-6.27],4],[[1.20,-6.27],CORNERS[2],5],
        [CORNERS[2],CORNERS[3],1],[CORNERS[3],CORNERS[4],6],[CORNERS[4],CORNERS[5],1],
        [CORNERS[5],[5.82,6.43],3],[[2.74,6.43],[.96,6.43],1],[[-2.58,6.43],CORNERS[6],4],
        [CORNERS[6],CORNERS[7],1],[CORNERS[7],CORNERS[0],6]
      ].entries())section(b,"curtain-wall-"+i,...seg,FLOOR,4.47);
      portal(b,"street-portal",-.64,-6.27,3.68,-1);
      portal(b,"public-terrace-portal",-.81,6.43,3.54,1);
      portal(b,"meeting-terrace-portal",4.28,6.43,3.08,1);
      section(b,"conference-divider-north",[1.29,-6.18],[1.29,-4.89],1,FLOOR,4.32);
      section(b,"conference-divider-south",[1.29,-2.02],[1.29,6.34],5,FLOOR,4.32);
      b.part("conference-door-head",1.29,4.215,-3.455,.227,.21,3.04,BRONZE,METAL);
      b.part("conference-passage-line",1.29,FLOOR+.008,-3.455,.214,.015,2.794,BRONZE,{material:21,solid:false});
      b.loft("folded-bronze-roof",[
        {y:4.455,points:CORNERS.map(function(p){return [p[0]*1.075,p[1]*1.120];})},
        {y:4.638,points:CORNERS.map(function(p){return [p[0]*1.101,p[1]*1.157];})},
        {y:5.100,points:CORNERS.map(function(p){return [.32+p[0]*.986,p[1]*.982-.17];})}
      ],BRONZE,{material:27,glyph:"="});
      var cap=G.roundedRectangle(3.62,2.69,.75,0).map(function(p){return [p[0]+6.26,p[1]-.25];});
      b.loft("clerestory-case",[{y:5.095,points:cap},{y:5.908,points:cap.map(function(p){return [p[0]-.21,p[1]*.89];})}],
        JADE,{material:10,wx:1.15,wy:.70,glyph:"|",trim:BRONZE});
      b.loft("clerestory-cap",[{y:5.911,points:cap.map(function(p){return [p[0]-.21,p[1]*.93];})},
        {y:6.058,points:cap.map(function(p){return [p[0]-.23,p[1]*.91];})}],BRONZE,{material:27,glyph:"="});
      for(var i=0;i<29;i++){
        var x=(i-14)*.733;
        b.part("ceiling-oak-"+i,x,4.418,0,.037,.163,10.85,WALNUT,WOOD);
      }
      b.part("apron-marquee",-.65,4.075,-7.35,7.28,.20,2.49,BRONZE,METAL);
      b.text("street-sign","BRONZE COURT",-.65,4.055,-8.610,PEARL,.326,{yaw:Math.PI});
      b.part("opening-wall",-9.89,2.45,-3.34,.118,3.28,2.76,JADE,{material:23,wx:.102,wy:.187,detail:3,glyph:":"});
      for(var [i,[x,z,y]] of [[-6.86,-1.96,3.38],[-5.27,1.47,3.55],[-8.6,5.01,3.56],
        [4.58,.51,3.62],[6.64,.51,3.62],[8.72,.51,3.62],[8.89,-4.08,3.78]].entries()){
        pendant(b,"opal-pendant-"+i,x,z,y,[.98,.857,.628]);
      }
      planter(b,"street-planter-west",-8.53,-10.30,3.55,2.37,.61);
      planter(b,"street-planter-east",8.87,-9.90,4.41,1.33,.63);
      planter(b,"east-terrace-garden",10.86,10.63,3.93,2.15,.79);
      planter(b,"cafe-terrace-garden",-6.72,10.86,6.92,2.18,.61);
      plinth(b,"perching-bollard",PERCH[0],PERCH[2],.525,.493,PERCH[1]);
      b.part("terrace-engraving",PERCH[0],1.176,PERCH[2]+.248,.345,.219,.023,BRONZE,METAL);
      for(var x of [-9.13,-4.62])plinth(b,"garden-seat-"+x,x,9.33,1.44,.531,FLOOR+.446);
      meetingTable(b);
      for(var [id,position] of Object.entries(CHAIRS))chair(b,id,position);
      coffeeBar(b);
      b.cylinder("cafe-working-table-leg",-6.87,FLOOR+.357,-1.945,.117,.715,.117,BRONZE,{material:21,parameter:.94});
      b.cylinder("cafe-working-table-foot",-6.87,FLOOR+.029,-1.945,.320,.049,.301,DARK,METAL);
      b.cylinder("cafe-working-table", -6.87,TABLE-.029,-1.945,.851,.058,.588,PEARL,TRAVERTINE);
      b.cylinder("cafe-saucer",SAUCER[0],TABLE+.012,SAUCER[2],.096,.022,.096,[.76,.72,.58],METAL);
      laptop(b);
      for(var x of [-8.36,-5.67]){
        b.cylinder("extra-table-post-"+x,x,FLOOR+.341,1.80,.076,.674,.076,BRONZE,METAL);
        b.cylinder("extra-table-top-"+x,x,TABLE-.024,1.80,.648,.048,.601,PEARL,TRAVERTINE);
        chair(b,"bistro-west-"+x,{x:x-.811,z:1.80,yaw:Math.PI/2,arms:false});
        chair(b,"bistro-east-"+x,{x:x+.811,z:1.80,yaw:-Math.PI/2,arms:false});
      }
      b.text("room-marker","MEETING",1.09,3.72,-3.472,PEARL,.19,{yaw:-Math.PI/2});
    },{kind:"office-pavilion",bounds:BOUNDS});
  }
  return Object.freeze({ID:ID,NAME:NAME,X:X,Z:Z,FLOOR:FLOOR,TABLE:TABLE,SEAT:SEAT,CHAIRS:CHAIRS,BUTTON:BUTTON,SEAT_CONSOLE:SEAT_CONSOLE,
    SEAT_RUN_SECONDS:SEAT_RUN_SECONDS,PERCH:PERCH,
    DISPLAY:DISPLAY,TRAY:TRAY,SAUCER:SAUCER,BOUNDS:BOUNDS,SPAWNS:SPAWNS,MEETING_WALK_START:MEETING_WALK_START,
    PASSAGES:PASSAGES,WALKS:WALKS,world:world,author:author});
});
