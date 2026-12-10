/* Two measured courtyards at the south edge of the Banyan market use the same rain. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-geometry.js"):root.CityShuttleGeometry);
  if(node)module.exports=api;
  if(root)root.CityShuttleRainSites=api;
})(typeof window!=="undefined"?window:globalThis,function(G){
  "use strict";
  var ID="banyan-rain-alley",NAME="榕樹里 · 接雨巷",X=-760,Z=1884.2;
  var RIM=.620,MAX_WATER=.590,OLD_DRAIN=[-6.39,.403,.77],NEW_DRAIN=[22.31,.423,.48];
  var STEPS={x:-6.43,z:1.918,floor:.651};
  var DUCK_SHELF=[-10.65,1.331,4.51],BIN=[-13.30,1.317,4.24];
  var BOUNDS=[X-31.48,X+28.78,Z-19.88,Z+9.38];
  var CONCRETE=[.473,.462,.412],OLD=[.356,.382,.352],LIGHT=[.652,.665,.612];
  var SOOT=[.208,.233,.202],RUST=[.471,.291,.197],MOSS=[.279,.350,.248],IRON=[.342,.382,.352],BRASS=[.638,.528,.316];
  var STONE={material:24,wx:.95,wy:1.22,glyph:"."},METAL={material:21,glyph:"|"},TILE={material:23,detail:2,wx:.22,wy:.14,glyph:":"};
  var SKIN={material:22,wx:.238,wy:.161,glyph:"/"},GLASS={material:35,detail:.21,glyph:"."};
  // Longitudinal survey rows pair chainage, invert height, and the centre of the trough.
  var LEGACY=[
    [-25.68,RIM,.03],[-23.02,.501,-.22],[-20.32,.466,-.39],[-17.31,.450,-.08],
    [-13.83,.430,.22],[-10.46,.407,.41],[-6.39,.391,.77],[-3.19,RIM,.35]
  ];
  var NEW=[
    [3.68,RIM,-.10],[6.12,.485,-.27],[9.19,.455,-.25],[12.47,.441,-.04],
    [15.93,.435,.20],[19.21,.430,.35],[22.31,.413,.48],[25.91,RIM,.47]
  ];
  var FRONT=[-27.08,RIM,.05],BACK=[-1.47,RIM,.35];
  var COVER=Object.freeze({west:-25.95,east:-2.89,north:-5.63,south:-2.53,roof:3.688});
  function world(p){return [p[0]+X,p[1],p[2]+Z];}
  function point(x,z,y){return [x,y??RIM,z];}
  function spawn(id,name,x,y,z,yaw,pitch){
    return {id:ID+"-"+id,name:NAME+" · "+name,x:X+x,y:y,z:Z+z,yaw:yaw,pitch:pitch};
  }
  function trip(id,points){
    return {id:ID+"-"+id,site:"metro/"+ID,precise:true,points:points.map(world)};
  }
  var SPAWNS=[
    spawn("lower","舊巷漂流鴨",-19.24,2.58,-1.84,1.84,-.252),
    spawn("new","新鋪茶街",9.34,2.56,-3.72,2.09,-.205),
    spawn("side","鐵簷下",-25.92,2.36,-4.28,Math.PI/2,-.03),
    spawn("grate","排水口",-7.08,2.12,-.93,Math.PI,-.30)
  ];
  var WEATHER_SPAWN=spawn("weather","鐵簷前看雨",-17,RIM,-7.90,2.70,-.12);
  // The middle approach passes between the iron post and the outdoor hail scale.
  var OPEN_BAYS=[-24,-22,-20,-17.6,-13,-11,-9.5,-7,-4.5];
  var PASSAGES=[
    trip("roofed-footway",[point(-27.9,-4.24,2.24),point(-2.81,-4.24,2.24),point(1.72,-4.24,2.24)]),
    trip("pair-of-yards",[point(-27.1,.03,2.21),point(-1.48,.35,2.21),point(27.01,.35,2.21)])
  ];
  var WALKS=[
    {id:ID+"-market-link",points:[point(-30,-18.4,.3775),point(-27.32,-16.08,.413),
      point(-26.85,-10.28,.597),point(-24.15,-8.24),point(17.52,-8.24),point(25.74,-8.16)].map(world),
      people:7,speed:1.10,spread:.44,corridor:.69,phase:.47,profiles:[7,16,3,21,18,10,0],
      rainGear:["none","umbrella","none","none","coat","umbrella","coat"]},
    {id:ID+"-new-frontage",points:[point(-.33,-8.16),point(1.12,-5.78),point(1.25,-3.39),
      point(7.72,-3.39),point(17.14,-3.39),point(25.68,-3.39)].map(world),
      people:3,speed:1.16,spread:.32,corridor:.54,phase:.57,profiles:[4,13,23]}
  ];
  function shelter(person){
    var x=person.pose.x-X,z=person.pose.z-Z;
    if(person.path.id===WALKS[0].id&&x>=-24.5&&x<=-4.2&&Math.abs(z+8.24)<.84){
      var bay=OPEN_BAYS.reduce(function(a,b){return Math.abs(b-x)<Math.abs(a-x)?b:a;});
      return [[bay,RIM,-8.24],[bay,RIM,-4.08]].map(world);
    }
    if(person.path.id===WALKS[1].id&&Math.abs(x-16.9)<1.04&&Math.abs(z+3.39)<.85){
      return [[16.9,RIM,-3.39],[16.9,.46,.45],[16.9,RIM,5.03]].map(world);
    }
    return null;
  }
  function shape(row,fresh){
    var x=row[0],y=row[1],z=row[2],low=fresh?.034:.051;
    return [[x,RIM,-2.55],[x,Math.min(RIM,y+.071),z-1.12],[x,Math.min(RIM,y+low*.42),z-.33],
      [x,y,z],[x,Math.min(RIM,y+low*.36),z+.38],[x,Math.min(RIM,y+.090),z+1.17],[x,RIM,2.65]];
  }
  function basin(rows,grate,fresh){
    var sections=rows.map(function(row){return shape(row,fresh);}),triangles=[];
    for(var i=0;i<sections.length-1;i++)for(var j=0;j<6;j++){
      var a=sections[i][j],b=sections[i+1][j],c=sections[i+1][j+1],d=sections[i][j+1];
      triangles.push([a,d,c],[a,c,b]);
    }
    return {sections:sections,triangles:triangles,grate:grate,min:Math.min(...rows.map(function(row){return row[1];}))};
  }
  var BASINS=[basin(LEGACY,OLD_DRAIN,false),basin(NEW,NEW_DRAIN,true)];
  function area2(a,b,c){return (b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);}
  function height(terrain,x,z){
    for(var tri of terrain.triangles){
      var [a,b,c]=tri,p=[x,0,z],base=area2(a,b,c);
      var u=area2(p,b,c)/base,v=area2(a,p,c)/base,w=1-u-v;
      if(Math.min(u,v,w)>=-.000001)return u*a[1]+v*b[1]+w*c[1];
    }
    return RIM;
  }
  function ramp(b,id,a,c,width,low,high,tint){
    var dx=c[0]-a[0],dz=c[1]-a[1],span=Math.hypot(dx,dz);
    var off=[dz/span*width/2,-dx/span*width/2];
    var p=[a[0]-off[0],low,a[1]-off[1]],q=[a[0]+off[0],low,a[1]+off[1]];
    var r=[c[0]+off[0],high,c[1]+off[1]],s=[c[0]-off[0],high,c[1]-off[1]];
    b.triangle(id+"-a",[p,q,r],tint,STONE);b.triangle(id+"-b",[p,r,s],tint,STONE);
  }
  function slab(b,id,x,z,w,d,y,tint,options){
    b.part(id,x,y-.148,z,w,.296,d,tint,options||STONE);
  }
  function inlay(b,id,x,z,s,terrain,tint){
    var points=[[-.72,-.44],[.04,-.60],[.69,-.28],[.56,.18],[.15,.58],[-.62,.39]]
      .map(function(p){return [x+p[0]*s,z+p[1]*s];})
      .map(function(p){return [p[0],height(terrain,...p)+.0042,p[1]];});
    for(var i=1;i<points.length-1;i++){
      b.triangle(id+"-"+i,[points[0],points[i+1],points[i]],tint,
        {material:24,wx:.46,wy:.79,solid:false});
    }
  }
  function drain(b,id,terrain,old){
    var [x,y,z]=terrain.grate,tint=old?RUST:[.563,.591,.556];
    b.part(id+"-cassette",x,y-.007,z,.681,.020,.559,SOOT,{material:21,glyph:"-",solid:false});
    for(var i=0;i<11;i++){
      var at=x+(i-5)*.053;
      b.part(id+"-bar-"+i,at,y+.013,z,.019,.023,.508,i<3&&old?RUST:tint,
        {material:21,glyph:"|",solid:false});
    }
    for(var [j,a,c] of [[0,[x-.33,y+.024,z-.28],[x+.33,y+.024,z-.28]],
      [1,[x-.33,y+.024,z+.28],[x+.33,y+.024,z+.28]],
      [2,[x-.33,y+.024,z-.28],[x-.33,y+.024,z+.28]],[3,[x+.33,y+.024,z-.28],[x+.33,y+.024,z+.28]]]){
      b.beam(id+"-frame-"+j,a,c,.041,tint,{material:21,glyph:"=",solid:false});
    }
    for(var dx of [-.278,.278])for(var dz of [-.227,.227]){
      b.cylinder(id+"-bolt-"+dx+"-"+dz,x+dx,y+.041,z+dz,.017,.016,.017,tint,
        {material:21,glyph:"+",solid:false});
    }
  }
  function galleryFloor(b){
    var west=-28.52,east=-.94,north=-5.755,south=-2.545;
    var start=-23.58,end=-13.23,back=-5.34,front=-5.12;
    function pave(id,x0,x1,z0,z1,y,tint){
      slab(b,id,(x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,y,tint||CONCRETE);
    }
    pave("old-covered-walk-west",west,start,north,south,RIM);
    pave("old-covered-walk-east",end,east,north,south,RIM);
    pave("old-covered-walk-rim",start,end,north,back,RIM);
    pave("old-covered-walk-inner",start,end,front,south,RIM);
    pave("old-covered-channel-bed",start,end,back,front,RIM-.033,SOOT);
    var mid=(front+back)/2;
    for(var z of [back+.013,front-.013])
      b.part("covered-grate-rib-"+z,(start+end)/2,RIM-.014,z,end-start,.028,.027,IRON,METAL);
    var panels=6,panel=(end-start)/panels;
    for(var i=0;i<panels;i++){
      var x=start+i*panel;
      b.part("covered-grate-join-"+i,x+.035,RIM-.014,mid,.067,.028,.194,i%3===1?RUST:IRON,METAL);
      for(var j=1;j<=11;j++)b.part("covered-grate-bar-"+i+"-"+j,x+j*panel/12,RIM-.013,mid,
        .031,.026,.194,(i+j)%7===0?RUST:IRON,METAL);
    }
  }
  function topography(b){
    for(var i=0;i<BASINS.length;i++){
      var zone=BASINS[i],tint=i===0?OLD:LIGHT;
      zone.triangles.forEach(function(triangle,j){
        var tone=1+(i===0?.045:.014)*Math.sin(j*3.516);
        b.triangle("slope-"+i+"-"+j,triangle,tint.map(function(c){return c*tone;}),STONE);
      });
      drain(b,"drain-"+i,zone,i===0);
    }
    for(var [i,[x,z,r]] of [[-24.01,.47,.65],[-20.72,-.98,.48],[-18.41,1.64,.72],[-15.80,-1.49,.45],
      [-12.90,.72,.55],[-9.74,-1.11,.77],[-6.98,-.20,.43]].entries()){
      inlay(b,"old-mortar-"+i,x,z,r,BASINS[0],i%3?[.438,.405,.357]:[.299,.313,.281]);
    }
    slab(b,"old-west-landing",-27.18,.08,3.00,5.23,RIM,CONCRETE);
    slab(b,"shared-dry-square",.246,.048,6.887,5.22,RIM,[.558,.578,.529]);
    slab(b,"new-east-landing",27.22,.05,2.625,5.21,RIM,LIGHT);
    galleryFloor(b);
    slab(b,"new-sidewalk",14.16,-4.10,30.48,3.11,RIM,LIGHT);
    slab(b,"southern-rim",.04,3.64,56.84,2.01,RIM,[.499,.503,.454]);
    slab(b,"old-workshop-floor",-17.76,6.36,21.81,4.13,RIM,OLD);
    slab(b,"tea-street-floor",15.10,6.55,25.76,4.09,RIM,LIGHT);
    slab(b,"north-plaza",.08,-7.67,56.87,4.01,RIM,[.551,.555,.514]);
    ramp(b,"market-ramp",[-27.32,-16.65],[-26.83,-9.60],3.26,.402,RIM,CONCRETE);
    ramp(b,"market-threshold",[-30.08,-18.44],[-27.32,-16.65],2.82,.3775,.402,CONCRETE);
    // Two stone footings keep the maintenance stance above the top of the basin.
    slab(b,"gully-step",STEPS.x,STEPS.z,1.20,.73,STEPS.floor,CONCRETE);
    slab(b,"gully-step-connection",STEPS.x,2.396,1.20,.33,STEPS.floor,CONCRETE);
    for(var i=0;i<7;i++){
      var x=-23.47+i*3.05;
      b.part("covered-joint-"+i,x,RIM+.006,-3.995,.039,.012,2.22,SOOT,
        {material:21,glyph:"|",solid:false});
    }
    for(var i=0;i<14;i++){
      var x=4.35+i*1.53;
      b.part("fresh-pavers-joint-"+i,x,RIM+.003,-4.16,.013,.006,2.90,[.347,.389,.354],
        {material:21,glyph:"|",solid:false});
    }
  }
  function awning(b){
    var x=(COVER.west+COVER.east)/2,z=(COVER.south+COVER.north)/2,length=COVER.east-COVER.west;
    for(var i=0;i<8;i++){
      var current=COVER.west+(i+.52)*length/8;
      b.part("iron-roof-panel-"+i,current,COVER.roof+(i%3-.8)*.016,z,length/8+.038,.113,3.25,
        i<3?[.436,.412,.337]:[.371,.410,.374],Object.assign({pitch:.094},SKIN));
      b.beam("rafters-"+i,[current,3.48,COVER.north+.15],[current,3.48,COVER.south-.03],
        .071,IRON,METAL);
    }
    for(var i=0;i<6;i++){
      var x=COVER.west+.30+i*4.47;
      for(var edge of [COVER.north+.147,COVER.south-.038]){
        b.part("gallery-foot-"+i+"-"+edge,x,RIM+.068,edge,.213,.14,.218,CONCRETE,STONE);
        b.part("gallery-upright-"+i+"-"+edge,x,2.045,edge,.082,2.85,.087,
          i%3===1?RUST:IRON,METAL);
      }
    }
    for(var edge of [COVER.north+.17,COVER.south-.024]){
      b.beam("gallery-stringer-"+edge,[COVER.west,3.383,edge],[COVER.east,3.383,edge],.119,IRON,METAL);
    }
    var gutter=COVER.south+.066;
    b.beam("roof-gutter",[COVER.west,3.576,gutter],[COVER.east,3.517,gutter],.129,RUST,METAL);
    b.beam("old-downpipe",[-23.09,3.57,gutter],[-23.09,.82,gutter],.094,RUST,METAL);
    b.beam("old-outlet-elbow",[-23.09,.82,gutter],[-23.06,.61,gutter+.30],.085,RUST,METAL);
    for(var [i,x] of [-22.02,-12.40,-4.02].entries()){
      b.part("strip-case-"+i,x,3.357,-4.11,1.16,.11,.153,IRON,METAL);
      b.part("covered-tube-"+i,x,3.288,-4.11,1.01,.053,.082,[.898,.815,.616],
        {material:6,emission:i===1?1.97:.80,parameter:4.4,solid:false,glyph:"-"});
    }
  }
  function workshop(b){
    b.part("shop-rear",-17.83,2.267,7.91,21.13,3.67,.31,[.51,.471,.375],TILE);
    b.part("upstairs-wall",-17.89,6.58,6.42,20.20,4.83,3.42,[.488,.461,.373],
      {material:30,wx:2.55,wy:2.47,detail:.78,phase:.64,parameter:.18,mask:147,trim:[.55,.54,.424]});
    b.part("upstairs-coping",-17.89,9.08,6.45,20.42,.215,3.63,IRON,SKIN);
    b.part("lean-to-roof",-17.79,4.159,6.13,22.19,.153,4.54,RUST,
      Object.assign({pitch:.086},SKIN));
    b.part("tiled-plinth",-17.83,1.02,7.716,20.95,.80,.12,[.48,.521,.447],TILE);
    for(var [i,x] of [-27.59,-21.56,-14.86,-7.79].entries()){
      b.part("brick-pier-"+i,x,2.261,4.086,.271,3.28,.392,[.448,.412,.331],TILE);
      b.part("lintel-socket-"+i,x,3.819,4.021,.486,.194,.494,IRON,METAL);
    }
    b.part("painted-board",-22.87,3.437,3.999,6.12,.706,.132,[.288,.275,.218],TILE);
    b.text("painted-label","REPAIR",-22.84,3.438,3.921,[.81,.731,.526],.341,{yaw:Math.PI});
    b.part("shutter-workbench",-22.20,1.629,5.70,3.836,1.752,.118,[.369,.404,.353],SKIN);
    b.part("paint-faded-rectangle",-22.64,2.174,5.631,1.604,.443,.014,[.466,.311,.234],
      {material:23,detail:1,solid:false});
    b.part("bench-case",-11.12,.958,4.736,2.46,.689,.87,[.427,.315,.229],{material:38});
    b.part("bench-metal",-11.20,1.268,4.66,2.641,.098,1.02,IRON,METAL);
    b.part("bench-rag",DUCK_SHELF[0],1.321,DUCK_SHELF[2],.57,.020,.40,[.474,.472,.384],
      {material:13,solid:false,glyph:"~"});
    for(var [i,x] of [-12.18,-11.98,-11.76].entries()){
      b.cylinder("grease-tin-"+i,x,1.455+i*.018,4.86,.070,.249+i*.033,.074,
        i%2?IRON:[.463,.297,.205],METAL);
      b.part("tin-label-"+i,x,1.394,4.783,.090,.086,.017,[.637,.582,.433],
        {material:21,solid:false,glyph:"="});
    }
    b.part("bin-floor",BIN[0],.676,BIN[2],.61,.112,.59,SOOT,METAL);
    for(var side of [-1,1]){
      b.part("bin-side-"+side,BIN[0]+side*.280,.990,BIN[2],.055,.654,.59,[.288,.326,.286],METAL);
      b.part("bin-end-"+side,BIN[0],.990,BIN[2]+side*.271,.51,.654,.055,[.288,.326,.286],METAL);
    }
    b.part("bin-lid-raised",BIN[0],1.550,BIN[2]+.400,.64,.047,.552,IRON,
      {material:21,pitch:-1.11,glyph:"/"});
    b.part("market-crutch",-19.94,1.143,6.88,.084,1.097,.103,RUST,{material:21,roll:.18});
    b.part("floor-tool-box",-21.00,.754,6.81,.494,.238,.327,[.499,.354,.215],METAL);
    for(var [i,x] of [-25.64,-25.16,-24.78,-15.51,-15.11,-8.21].entries()){
      b.part("old-crate-"+i,x,.815,7.50,.373,.371,.421,i%3===0?IRON:MOSS,SKIN);
    }
    // Splashes below the patched pipe and the old utility opening.
    for(var i=0;i<5;i++){
      var x=-26.58+i*3.16;
      b.part("mortar-stain-"+i,x,1.42+(i%2)*.49,7.734,.249,.54+i*.074,.014,
        i%2?MOSS:[.403,.359,.285],{material:23,detail:1,solid:false});
    }
  }
  function newFront(b){
    b.part("new-back-wall",15.11,2.53,7.94,25.68,3.80,.27,[.641,.648,.592],STONE);
    b.part("new-roof-spine",16.4,4.46,6.11,23.87,.379,4.57,IRON,
      {material:21,roll:.029,glyph:"="});
    b.part("new-rolled-eave",16.38,4.32,3.933,23.93,.168,.25,BRASS,METAL);
    for(var i=0;i<9;i++){
      var x=5.58+i*2.52;
      b.part("new-frame-"+i,x,2.449,4.183,.069,3.634,.143,BRASS,METAL);
      if(i!==4){
        var cx=x+1.26;
        b.part("new-sill-"+i,cx,.791,4.183,2.463,.343,.20,[.613,.634,.574],STONE);
        b.part("new-window-"+i,cx,2.553,4.183,2.447,3.055,.035,[.57,.681,.637],GLASS);
      }
    }
    b.part("tea-menu",16.32,3.61,4.126,5.97,.552,.082,[.365,.436,.381],STONE);
    b.text("tea-sign","TEA BAR",16.25,3.61,4.055,[.873,.784,.572],.288,{yaw:Math.PI});
    b.part("new-service-counter",18.47,1.178,6.268,6.38,1.116,1.29,[.551,.598,.552],STONE);
    b.part("new-counter-top",18.47,1.773,6.25,6.48,.099,1.387,[.68,.690,.646],STONE);
    for(var pos of [8.03,11.02,23.61]){
      b.cylinder("cup-table-"+pos,pos,1.324,6.41,.453,.069,.448,[.71,.697,.637],STONE);
      b.cylinder("cast-leg-"+pos,pos,.968,6.41,.094,.698,.094,BRASS,METAL);
    }
    for(var [i,x] of [7.32,21.14].entries()){
      b.part("new-terrace-planter-"+i,x,.877,8.64,4.47,.509,.79,[.621,.641,.577],STONE);
      b.part("new-planter-cap-"+i,x,1.132,8.64,4.55,.064,.84,BRASS,METAL);
      for(var j=0;j<4;j++){
        var at=x+(j-1.5)*.90;
        b.tree("tea-box-"+i+"-"+j,at,8.64,[[0,0,0,.028,.35,0,.041]],[[.025,.49,.02,.265,.267,.248]],
          [.284,.454,.289],1.154);
      }
    }
    for(var [i,x] of [8.23,14.42,20.88,25.41].entries()){
      b.part("new-sconce-"+i,x,3.62,4.047,.087,.237,.105,BRASS,METAL);
      b.part("new-sconce-lens-"+i,x,3.557,3.985,.054,.096,.035,[.931,.838,.657],
        {material:6,emission:1.84,parameter:3.8,solid:false,glyph:"."});
    }
  }
  function author(b){
    b.site(ID,NAME,X,Z,"菜市南口鐵簷和新鋪茶街承接同一場雨，深淺不同的坡面接到兩個排水口。",function(){
      topography(b);awning(b);workshop(b);newFront(b);
    },{kind:"market-rain-court",bounds:BOUNDS});
  }
  return Object.freeze({ID:ID,NAME:NAME,X:X,Z:Z,RIM:RIM,MAX_WATER:MAX_WATER,COVER:COVER,STEPS:STEPS,FRONT:FRONT,BACK:BACK,
    BASINS:BASINS,DUCK_SHELF:DUCK_SHELF,BIN:BIN,BOUNDS:BOUNDS,SPAWNS:SPAWNS,WEATHER_SPAWN:WEATHER_SPAWN,PASSAGES:PASSAGES,WALKS:WALKS,
    world:world,point:point,height:height,area2:area2,shelter:shelter,author:author});
});
