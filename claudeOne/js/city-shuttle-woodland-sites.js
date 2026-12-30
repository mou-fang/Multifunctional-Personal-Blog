/* Surveyed woodland paths meet the existing west connector and the lakeside pavilion. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-streets.js"):root.CityShuttleStreets);
  if(node)module.exports=api;
  if(root)root.CityShuttleWoodlandSites=api;
})(typeof window!=="undefined"?window:globalThis,function(Streets){
  "use strict";
  var CROSS=Streets.WOODLAND_CROSSING,X=CROSS.x,Z=CROSS.z,ID="woodland-road",NAME="山海绿廊 · 湖畔林路";
  var ROAD=.271,VERGE=.424,TRAIL={material:7,wx:2.9,wy:2.4,glyph:"."};
  var PAVING={material:41,wx:.85,wy:.95},WOOD={material:26,wx:.32,wy:.67,glyph:"="};
  var CLAY=[.394,.353,.238],FERN=[.30,.392,.239],MOSS=[.358,.425,.274],STONE=[.531,.552,.491];
  var TIMBER=[.472,.353,.238],IRON=[.298,.381,.375],BRASS=[.559,.481,.326],LIME=[.751,.742,.632];
  var METAL={material:21,glyph:"|"};
  var HOLD=[0,.393,-16.90],CLEAR=[0,VERGE,17.14];
  var GROUND=[[-15.37,1.48,-45.73],[-11.87,1.19,-40.90],[-8.96,.97,-36.30],[-5.18,.718,-31.58],
    [-2.42,.553,-25.51],[-.38,.443,-20.43],HOLD,[0,ROAD,-13],[0,ROAD,13],CLEAR,
    [1.50,.46,20.85],[4.25,.56,23.93],[8.51,.74,26.91],[13.15,.98,30.08],[17.79,1.15,32.91],
    [22.65,1.21,35.45],[27.28,1.22,37.31]];
  var BRIDGE=[[-11.45,6.54,-18.8],[-11.45,6.270,-12.5],[-11.45,6.06,-6.25],[-11.45,5.995,0],
    [-11.45,6.06,6.25],[-11.45,6.270,12.5],[-11.45,6.54,18.8]];
  var CANOPY=[[-24.64,.44,-34.37],[-21.36,.59,-31.15],[-18.11,.94,-28.36],[-15.9,2.01,-26.3],
    [-14.02,3.18,-24.81],[-12.45,4.77,-22.45],[-11.73,5.90,-20.54],...BRIDGE,
    [-12.43,5.75,21.46],[-14.42,4.43,23.68],[-16.15,3.14,24.90],[-18.03,1.46,26.24],
    [-19.10,.65,28.04],[-20.77,.56,30.25],[-23.76,.52,32.16]];
  var RANGER_HOME=[14.17,VERGE,-23.53],RANGER_SWITCH=[4.995,VERGE,-17.59],BUTTON=[4.365,1.489,-17.735];
  var RANGER_PATH=[RANGER_HOME,[10.69,VERGE,-22.44],[8.24,VERGE,-19.08],RANGER_SWITCH];
  var LAKE_PATH=[[18.63,.520,-81.48],[16.76,.500,-77.20],[16.30,.414,-73.13],
    [16.26,VERGE,-67.49],[17.83,VERGE,-55.42],[19.76,VERGE,-43.3],[21.25,VERGE,-33.85],[23.05,VERGE,-17.62]];
  var BOUNDS=[X-51,X+43,Z-82.5,Z+64];
  function world(p){return [X+p[0],p[1],Z+p[2]];}
  function spawn(id,title,x,y,z,yaw,pitch){return {id:ID+"-"+id,name:NAME+" · "+title,x:X+x,y:y,z:Z+z,yaw:yaw,pitch:pitch};}
  var SPAWNS=[
    spawn("crossing","林间来客",10.15,4.55,-13.44,-2.40,-.23),
    spawn("track","林下兽径",2.61,2.53,-27.23,-.94,-.10),
    spawn("canopy","猕猴木索桥",-4.53,7.20,-8.73,-1.70,-.041),
    spawn("bus","绿廊公交站",9.04,2.47,20.08,-.51,-.10),
    spawn("garden","低墙果园",10.94,2.88,33.66,1.45,-.281)
  ];
  var WALKS=[
    {id:ID+"-lake-link",points:LAKE_PATH.map(world),people:5,speed:1.17,spread:.36,corridor:.59,profiles:[0,3,7,16,23]},
    {id:ID+"-north-verge",points:[[-24,VERGE,-15.54],[-17.4,VERGE,-15.58],[-6.7,VERGE,-15.58]].map(world),
      people:3,speed:.96,spread:.30,corridor:.54,profiles:[2,7,19]},
    {id:ID+"-north-stop",points:[[6.17,VERGE,-15.38],[17.21,VERGE,-15.37],[33.65,VERGE,-15.25]].map(world),
      people:4,speed:1.07,spread:.28,corridor:.56,profiles:[20,4,19,3]},
    {id:ID+"-south-stop",points:[[7.13,VERGE,15.86],[20.28,VERGE,15.57],[36.22,VERGE,15.40]].map(world),
      people:4,speed:1.21,spread:.28,corridor:.57,profiles:[16,18,4,10]}
  ];
  function fly(id,points){return {id:ID+"-"+id,site:"metro/"+ID,precise:true,points:points.map(world)};}
  var PASSAGES=[fly("crosswalk",[[.05,2.20,-20.3],[.05,2.10,-.02],[.05,2.20,18.7]]),
    fly("lake-side",[[25.0,2.3,-19.5],[21.2,2.3,-36.8],[18.1,2.3,-55.3],[16.46,2.31,-69.4],[18.63,2.38,-81.48]])];

  function ribbon(b,id,points,width,tint,style){
    var edges=points.map(function(p,i){
      var a=points[Math.max(0,i-1)],c=points[Math.min(points.length-1,i+1)];
      var dx=c[0]-a[0],dz=c[2]-a[2],w=width*.5/Math.hypot(dx,dz);
      return [[p[0]-dz*w,p[1],p[2]+dx*w],[p[0]+dz*w,p[1],p[2]-dx*w]];
    });
    for(var i=1;i<edges.length;i++){
      var a=edges[i-1],c=edges[i];
      b.triangle(id+"-left-"+i,[a[0],c[0],c[1]],tint,style);
      b.triangle(id+"-right-"+i,[a[0],c[1],a[1]],tint,style);
    }
    return edges;
  }
  function slab(b,id,x,z,w,d,floor,tint,style){b.part(id,x,floor-.104,z,w,.208,d,tint,style||PAVING);}
  function bank(b,id,x,z,w,d,height,color){
    var profile=[[-1,-.54],[-.53,-1],[.29,-.94],[.85,-.53],[1,.07],[.71,.84],[.14,1],[-.71,.82],[-.97,.21]];
    var outer=profile.map(function(p){return [x+w*p[0],.119,z+d*p[1]];});
    var rim=profile.map(function(p,i){return [x+w*p[0]*.55,height*(.79+i%4*.044),z+d*p[1]*.59];});
    var crest=[x+w*.081,height,z+d*.08];
    for(var i=0;i<rim.length;i++){
      var j=(i+1)%rim.length,shade=(.84+(i%3)*.063),edge=color.map(function(c){return c*shade;});
      b.triangle(id+"-crown-"+i,[crest,rim[j],rim[i]],color,TRAIL);
      b.triangle(id+"-bank-"+i,[rim[i],rim[j],outer[j]],edge,TRAIL);
      b.triangle(id+"-foot-"+i,[rim[i],outer[j],outer[i]],edge,TRAIL);
    }
  }
  function scrub(b,id,x,z,y,size,hue){
    var leafy=hue||FERN;
    b.tree(id,x,z,[[0,0,0,-.06,size*.65,.1,size*.075],[0,size*.32,0,.33*size,size*.94,.14,size*.045],
      [0,size*.32,0,-.28*size,size*.81,-.31*size,size*.044]],
      [[-.18*size,.83*size,-.14*size,.50*size,.38*size,.37*size],[.27*size,1.03*size,.20*size,.44*size,.41*size,.46*size]],leafy,y);
  }
  function woodland(b){
    ribbon(b,"north-game-trail",GROUND.slice(0,8),3.68,CLAY,TRAIL);
    var south=ribbon(b,"south-game-trail",GROUND.slice(8),3.76,CLAY,TRAIL);
    ribbon(b,"lake-pavilion-link",LAKE_PATH,3.45,STONE,PAVING);
    ribbon(b,"ranger-walk",RANGER_PATH,2.46,STONE,PAVING);
    slab(b,"north-waiting-flags",14.35,-23.95,19.54,13.72,VERGE,STONE);
    slab(b,"stop-tile-set",25.97,19.59,24.33,8.80,VERGE,STONE);
    slab(b,"north-watch-landing",-18.8,-18.34,14.15,3.85,VERGE,STONE);
    for(var [i,arg] of [[-17.2,-45.08,7.44,8.28,1.27,FERN],[-6.59,-43.31,6.05,6.81,1.56,MOSS],
      [-11.66,-28.55,5.32,5.32,1.44,FERN],[5.03,-33.23,5.31,5.81,1.12,MOSS],[-20.12,30.60,7.23,5.13,.61,FERN],
      [15.38,39.79,9.96,6.65,1.58,FERN],[26.26,42.2,8.84,5.75,1.69,MOSS],[33.69,31.3,3.41,4.72,.83,FERN]].entries())bank(b,"bank-"+i,...arg);
    for(var [i,arg] of [[-23.45,-42.11,.29,2.38],[-10.84,-45.0,.82,3.65],[-6.39,-43.8,1.42,2.89],
      [-9.91,-28.5,1.05,2.58],[-13.88,-22.85,.23,1.73],[-27.18,-31.94,.18,3.84],[5.8,-37.64,.33,2.83],
      [3.47,-32.17,.91,2.28],[28.99,42.19,1.23,2.82],[30.53,35.53,.26,2.65],[13.87,39.69,1.39,2.86],
      [18.81,42.36,1.14,2.31],[-22.85,33.81,.41,2.64],[-16.29,30.52,.45,1.80]].entries())scrub(b,"scrub-"+i,...arg,i%3?FERN:MOSS);
    for(var [i,arg] of [[-15.59,-43.04,1.02,.41],[-9.26,-39.10,.90,.30],[-6.64,-34.40,.88,.26],
      [-2.92,-29.68,.48,.35],[-1.78,-23.13,.46,.23],[9.96,25.64,.55,.31],[16.75,29.98,.78,.38]].entries()){
      var [x,z,y,r]=arg;
      b.ball("angular-stone-"+i,x,y,z,r,.21+r*.33,r*.83,[.38,.408,.348],{material:39,solid:false,roll:i*.21});
    }
    for(var [i,p] of [[-29.6,.15,-51.2,7.9],[-19.4,.85,-53.0,9.6],[-7.5,.20,-56.8,8.7],
      [6.00,.23,-48.31,8.0],[-27.5,.52,37.06,8.1],[26.69,.38,45.80,7.7],[-36.2,.09,31.9,9.11],
      [-45.8,.09,41.3,10.6],[-32.2,.09,49.1,7.8],[-20.4,.28,50.5,9.21],[-42.9,.09,58.9,11.02],[-7.8,.28,44.5,9.84]].entries()){
      var [x,y,z,h]=p;
      b.tree("camphor-"+i,x,z,[[0,0,0,.27,h*.69,.12,.43],[.15,h*.32,.05,-1.49,h*.77,.42,.21],
        [.22,h*.53,.09,1.82,h*.81,-.57,.17]],[[.21,h*.79,-.11,3.75,h*.23,3.32],[-1.82,h*.80,.13,2.58,h*.17,2.17],
        [1.82,h*.75,-.62,2.25,h*.18,2.36]],[.272,.413,.262],y);
    }
    return south;
  }
  function treeway(b){
    var bridgeStart=CANOPY.indexOf(BRIDGE[0]),bridgeEnd=CANOPY.indexOf(BRIDGE.at(-1));
    ribbon(b,"root-landing",[[-25.95,.43,-35.70],CANOPY[0]],1.39,CLAY,TRAIL);
    for(var part of [[0,bridgeStart+1],[bridgeEnd,CANOPY.length]]){
      var branch=CANOPY.slice(...part);
      ribbon(b,"climbing-surface-"+part[0],branch,1.11,TIMBER,WOOD);
      for(var j=1;j<branch.length;j++){
        var a=branch[j-1],c=branch[j];
        b.beam("limb-"+part[0]+"-"+j,[a[0],a[1]-.19,a[2]],[c[0],c[1]-.19,c[2]],.45,[.32,.275,.20],
          {material:21,parameter:.81,glyph:"/"});
      }
    }
    ribbon(b,"suspended-tread",BRIDGE,1.05,TIMBER,WOOD);
    for(var [i,z] of [-18.8,18.8].entries()){
      var x=BRIDGE[i][0],y=6.54;
      b.part("stone-footing-"+i,x,1.76,z,2.24,3.52,1.84,STONE,{material:39});
      for(var side of [-1,1]){
        b.beam("steel-portal-"+i+"-"+side,[x+side*.80,2.72,z],[x+side*.78,7.92,z],.22,IRON,METAL);
        b.beam("portal-tie-"+i+"-"+side,[x+side*.85,3.04,z-.55],[x+side*.78,5.49,z+.27],.128,IRON,METAL);
      }
      b.beam("saddle-crossbar-"+i,[x-.89,7.78,z],[x+.89,7.78,z],.137,BRASS,METAL);
      b.part("bridge-footplate-"+i,x,y-.382,z,1.39,.25,.92,IRON,METAL);
    }
    for(var j=1;j<BRIDGE.length;j++){
      var a=BRIDGE[j-1],c=BRIDGE[j];
      for(var side of [-1,1]){
        var base=a[0]+side*.585;
        b.beam("rope-upper-"+j+"-"+side,[base,a[1]+.72,a[2]],[base,c[1]+.72,c[2]],.049,[.411,.457,.382],METAL);
        b.beam("rope-lower-"+j+"-"+side,[base,a[1]-.16,a[2]],[base,c[1]-.16,c[2]],.038,IRON,METAL);
      }
      for(var k=0;k<13;k++){
        var u=(k+.5)/13,z=a[2]+(c[2]-a[2])*u,y=a[1]+(c[1]-a[1])*u;
        b.part("oak-slat-"+j+"-"+k,a[0],y-.058,z,1.163,.115,(c[2]-a[2])/13-.036,
          k%4===0?[.524,.422,.303]:TIMBER,Object.assign({pitch:-Math.atan2(c[1]-a[1],c[2]-a[2])},WOOD));
        if(k%3===1)for(var side of [-1,1])b.beam("hanger-"+j+"-"+k+"-"+side,[a[0]+side*.58,y-.19,z],
          [a[0]+side*.58,y+.72,z],.021,IRON,METAL);
      }
    }
  }
  var SIGNALS=[[-8.52,-14.4],[8.52,14.4]];
  function crosswalk(b){
    for(var i=0;i<13;i++)b.part("cross-stripe-"+i,0,ROAD+.008,(i-6)*1.908,6.98,.014,.94,LIME,
      {material:21,solid:false,glyph:"="});
    for(var [i,a] of SIGNALS.entries()){
      var [x,z]=a,s=Math.sign(z);
      b.part("yield-line-"+i,x,ROAD+.009,s*6.47,.279,.013,12.69,LIME,{material:21,solid:false,glyph:"|"});
      // Both posts stand on the .410 m pavement, below the .424 m stop.
      b.cylinder("traffic-post-base-"+i,x,.5265,z,.204,.235,.204,IRON,METAL);
      b.cylinder("traffic-post-"+i,x,1.78,z,.080,2.67,.080,IRON,METAL);
      b.part("traffic-light-case-"+i,x,3.10,z,.22,.644,.334,[.137,.176,.154],METAL);
      for(var l of [0,1]){
        var y=3.22-l*.24;
        b.beam("lamp-hood-"+i+"-"+l,[x,y+.072,z],[x+s*.315,y+.072,z],.147,[.152,.175,.144],METAL);
      }
    }
    b.cylinder("switch-post",BUTTON[0]-.10,1.00,BUTTON[2],.061,1.24,.061,IRON,METAL);
    b.part("switch-housing",BUTTON[0]-.086,BUTTON[1],BUTTON[2],.169,.211,.208,IRON,METAL);
    for(var side of [-1,1]){
      var z=side*16.80;
      for(var i=0;i<5;i++)for(var j of [-1,1])b.cylinder("tactile-"+side+"-"+i+"-"+j,(i-2)*.262,
        (side<0?HOLD[1]:CLEAR[1])+.010,z+j*.169,.045,.017,.045,BRASS,{material:21,solid:false});
    }
    for(var [i,x] of [-22.86,-14.76,-7.10,6.07,13.57,21.94].entries()){
      var z=-16.76-(i<3?.51:0);
      b.cylinder("verge-rail-stilt-"+i,x,VERGE+.54,z,.044,1.08,.044,IRON,METAL);
      b.cylinder("verge-rail-shoe-"+i,x,VERGE+.051,z,.105,.102,.105,BRASS,METAL);
    }
    for(var [i,a] of [[-22.86,-7.1,-17.27],[6.07,21.94,-16.76]].entries())for(var y of [1.03,1.47]){
      b.beam("verge-rail-"+i+"-"+y,[a[0],y,a[2]],[a[1],y,a[2]],.065,IRON,METAL);
    }
  }
  function shelter(b){
    var cx=15.08,cz=-26.9;
    slab(b,"ranger-cabin-base",cx,cz,5.93,4.79,VERGE,STONE);
    b.part("cabin-back",cx,1.86,cz-2.15,5.66,2.88,.24,[.51,.484,.389],WOOD);
    b.part("cabin-west",cx-2.69,1.86,cz,.20,2.88,4.44,[.449,.421,.341],WOOD);
    b.part("cabin-east",cx+2.69,1.86,cz,.20,2.88,4.44,[.418,.402,.330],WOOD);
    b.part("cabin-window-sill",cx+.06,.994,cz+2.16,5.16,1.14,.194,[.609,.602,.510],WOOD);
    b.part("cabin-window-head",cx-.02,2.974,cz+2.16,5.41,.65,.194,[.448,.423,.32],WOOD);
    b.part("cabin-counter-ledge",cx-.29,1.596,cz+2.22,5.07,.091,.481,BRASS,METAL);
    b.part("cabin-window-closed-leaf",cx+1.60,2.10,cz+2.07,1.61,1.273,.051,[.395,.514,.469],
      {material:35,detail:.22,glyph:"."});
    b.part("cabin-roof",cx,3.48,cz,6.62,.186,5.67,IRON,{material:22,pitch:.087,wx:.21,wy:1.62});
    b.beam("cabin-copper-eave",[cx-3.36,3.25,cz+2.82],[cx+3.37,3.25,cz+2.82],.11,BRASS,METAL);
    b.part("cabin-gold-crest",cx,3.01,cz+2.278,3.71,.38,.082,IRON,METAL);
    b.text("cabin-label","PARK DESK",cx,3.01,cz+2.329,LIME,.219);
    b.part("desk-notice",cx-2.33,2.209,cz+2.27,.49,.68,.061,[.63,.654,.557],PAVING);
    for(var i=0;i<5;i++)b.part("desk-notice-line-"+i,cx-2.33,2.41-i*.077,cz+2.309,.29+i%3*.026,.013,.016,
      [.313,.373,.309],{material:21,solid:false,glyph:"-"});

    var bx=28.4,bz=20.13;
    for(var x of [bx-5.24,bx+5.24])for(var z of [bz-.87,bz+1.09])
      b.beam("stop-frame-"+x+"-"+z,[x,VERGE,z],[x,3.026,z],.134,IRON,METAL);
    b.part("stop-roof",bx,3.108,bz,11.22,.16,3.84,IRON,{material:22,pitch:-.075,wx:.26});
    b.part("stop-amber-lip",bx,3.16,bz-1.94,11.28,.15,.11,BRASS,METAL);
    for(var i=0;i<3;i++)b.part("stop-glass-"+i,bx+(i-1)*3.38,1.76,bz+1.06,3.36,2.20,.067,
      [.50,.627,.552],{material:35,detail:.25,glyph:"."});
    b.part("stop-seat",bx,.871,bz+.344,4.18,.089,.418,TIMBER,WOOD);
    b.part("stop-seat-back",bx,1.17,bz+.529,4.18,.202,.116,TIMBER,WOOD);
    for(var x of [bx-1.78,bx+1.78])b.part("seat-leg-"+x,x,.638,bz+.32,.116,.441,.422,IRON,METAL);
    b.part("bus-label-board",bx-3.6,2.63,bz-1.069,3.06,.385,.09,IRON,METAL);
    b.text("bus-label","PARK LOOP",bx-3.6,2.63,bz-1.144,[.802,.776,.631],.201,{yaw:Math.PI});
    b.part("stop-timetable",bx-4.73,1.919,bz-1.073,.538,.874,.094,[.765,.747,.636],PAVING);
    for(var i=0;i<8;i++)b.part("timetable-row-"+i,bx-4.73,2.213-i*.072,bz-1.129,.30+i%4*.024,.017,.013,
      [i===0?.57:.255,.382,.314],{material:21,solid:false,glyph:"-"});
  }
  function orchard(b,edges){
    for(var [i,arg] of [[18.34,40.04,1.62],[20.21,40.24,1.59],[25.01,41.45,1.57],[31.37,39.75,1.59]].entries()){
      var [x,z,y]=arg;
      b.part("orchard-coping-"+i,x,y,z,2.92,.205,.52,[.576,.561,.467],PAVING);
      for(var j=0;j<6;j++)b.part("orchard-stone-"+i+"-"+j,x+(j-2.5)*.462,y-.53+(j%2)*.09,z,.46,.784,.44,
        j%3?[.455,.436,.355]:[.393,.413,.314],{material:39,glyph:":"});
    }
    // Leaf vertices share barycentric coordinates with the two faces of the path.
    var colors=[[.483,.352,.194],[.574,.426,.215],[.354,.340,.186],[.56,.518,.239]];
    for(var i=4;i<edges.length;i++){
      var a=edges[i-1],c=edges[i],faces=[[a[0],c[0],c[1]],[a[0],c[1],a[1]]];
      for(var [face,triangle] of faces.entries())for(var j=0;j<17;j++){
        var u=.08+(.3371*j+.11*i)%1*.53,v=.07+(.5772*j+.08*face)%1*(.80-u);
        var points=[[u-.018,v+.003],[u+.018,v-.016],[u+.010,v+.021]].map(function(p){
          return triangle[0].map(function(value,axis){
            return value*(1-p[0]-p[1])+triangle[1][axis]*p[0]+triangle[2][axis]*p[1]+(axis===1?.006:0);
          });
        });
        b.triangle("fallen-leaf-"+i+"-"+face+"-"+j,points,colors[(j+i)%colors.length],
          {material:21,solid:false,glyph:"'"});
      }
    }
  }
  function author(b){
    b.site(ID,NAME,X,Z,"湖畔花园、分层兽径、树间木索桥、林边值班亭和公园公交站围绕原有西城联络横街。",function(){
      var south=woodland(b);treeway(b);crosswalk(b);shelter(b);orchard(b,south);
    },{kind:"woodland-road",bounds:BOUNDS});
  }
  return Object.freeze({ID:ID,X:X,Z:Z,NAME:NAME,CROSS:CROSS,BOUNDS:BOUNDS,GROUND:GROUND,CANOPY:CANOPY,
    HOLD:HOLD,CLEAR:CLEAR,RANGER_PATH:RANGER_PATH,BUTTON:BUTTON,SIGNALS:SIGNALS,WALKS:WALKS,
    SPAWNS:SPAWNS,PASSAGES:PASSAGES,world:world,author:author});
});
