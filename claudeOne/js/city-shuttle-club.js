/* Shallow Bay's public shore path, golf pavilion and course service lanes. */
(function(root,factory) {
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-course.js"):root.CityShuttleCourse,
    node?require("./city-shuttle-moon-lot.js"):root.CityShuttleMoonLot);
  if (node) module.exports=api;
  if (root) root.CityShuttleClub=api;
})(typeof window!=="undefined"?window:globalThis,function(C,Moon) {
  "use strict";

  var FLOOR=2.64, STONE=[.690,.661,.566], EDGE=[.777,.751,.646], MORTAR=[.547,.519,.445];
  var OAK=[.553,.403,.255], BRONZE=[.413,.328,.211], METAL=[.254,.318,.302], GLASS=[.398,.554,.525];
  var TILE={material:41,wx:1.36,wy:.91}, LIMESTONE={material:41,wx:1.76,wy:.62};
  var JOINERY={material:21,glyph:"|"}, TIMBER={material:26,wx:.29,wy:.23,glyph:"-"};
  var ASPHALT={material:24,wx:2.6,wy:1.73};

  function mix(a,b,t) { return a+(b-a)*t; }
  function direction(a,b) {
    var dx=b[0]-a[0],dz=b[2]-a[2],d=Math.hypot(dx,dz);
    return [dx/d,dz/d];
  }
  function across(points,i) {
    var [dx,dz]=direction(points[Math.max(0,i-1)],points[Math.min(points.length-1,i+1)]);
    return [dz,-dx];
  }
  function path(id,width,plan,material,tint,grade) {
    var points=[];
    for (var i=1;i<plan.length;i++) {
      var a=plan[i-1],c=plan[i],dx=c[0]-a[0],dz=c[1]-a[1],d=Math.hypot(dx,dz),count=Math.ceil(d/5.5);
      for(var j=i===1?0:1;j<=count;j++) {
        var t=j/count,x=mix(a[0],c[0],t),z=mix(a[1],c[1],t),half=width*.57;
        var y=Math.max(C.heightAt(x,z),C.heightAt(x+dz/d*half,z-dx/d*half),C.heightAt(x-dz/d*half,z+dx/d*half))+.14;
        if (Number.isFinite(a[2])&&Number.isFinite(c[2])) y=Math.max(y,mix(a[2],c[2],t));
        else if(j===0&&Number.isFinite(a[2])) y=Math.max(y,a[2]);
        else if(j===count&&Number.isFinite(c[2])) y=Math.max(y,c[2]);
        points.push([x,y,z]);
      }
    }
    function limit(from,to) {
      var a=points[from],b=points[to],d=Math.hypot(b[0]-a[0],b[2]-a[2]);
      b[1]=Math.max(b[1],a[1]-d*grade);
    }
    for(var i=1;i<points.length;i++) limit(i-1,i);
    for(var i=points.length-2;i>=0;i--) limit(i+1,i);
    return {id:id,width:width,points:points,material:material,tint:tint};
  }
  var APPROACH=path("shallow-bay-approach",5.35,[[1591,2212.15,.41],[1591,2244,.37],
    [1593,2319,.32],[1591,2383,.42],[1584.4,2422,.42],[1584.4,2476,.43],
    [1574,2488,.65],[1538,2491,.78],[1494,2489,1.35],[1469,2490,2.13],
    [1460,2493.2,2.56],[1452,2495,FLOOR],[1443.8,2502,FLOOR],[1443.8,2537,FLOOR]],TILE,STONE,.080);
  var COAST=path("shallow-bay-boardwalk",4.9,[[1443.8,2537,FLOOR],[1415,2545,2.60],[1402,2556,2.55],
    [1382,2585],[1374,2629],[1383,2673],[1409,2701],[1455,2716],
    [1514,2717],[1572,2715],[1640,2715],[1698,2715],[1763,2717],[1831,2719],[1876,2708]],TIMBER,OAK,.12);
  var CART_PATHS=[
    path("sea-breeze-cart-lane",2.8,[[1448.5,2582.8],[1465,2585.7],[1485,2590.1],[1505,2591.2],
      [1525,2587.6],[1545,2587.8],[1559,2585.32],[1570.5,2584.8]],ASPHALT,[.438,.447,.394],.17),
    path("reed-shadow-cart-lane",2.8,[[1818.2,2692.3],[1798,2694.2],[1771,2691.5],[1747,2694.2],
      [1729,2696.1],[1712,2691.7],[1702.8,2678.5]],ASPHALT,[.438,.447,.394],.17)
  ];
  var CART_RETURNS=[
    [[1574,2590],[1568,2597],[1538,2601],[1496,2603],[1451,2597],[1444.6,2590]],
    [[1695,2683.1],[1695.5,2690],[1708,2701],[1737,2708],[1766,2706],[1797,2708],
      [1817.2,2704],[1822,2698]]
  ].map(function(points,i){
    var out=CART_PATHS[i],a=out.points.at(-1),c=out.points[0];
    return path(out.id+"-return",2.8,[[a[0],a[2],a[1]],...points,[c[0],c[2],c[1]]],ASPHALT,out.tint,.17);
  });
  var PLAY_STATIONS=[
    [C.HOLES[0],"shallow-bay-play", "浅湾球场 · 海风一号洞",1447.1,2561.2,1.05,"1 / 115 M"],
    [C.HOLES[1],"shallow-bay-second-tee", "浅湾球场 · 芦影二号洞",1819.9,2663.8,-2.3,"2 / 108 M"],
    [C.PRACTICE,"shallow-bay-putt", "浅湾会所 · 借杆练习",1496.7,2526.7,-2.4,"PUTTING"]
  ].map(function([hole,id,name,x,z,yaw,sign]){
    return Object.freeze({hole:hole.id,sign:sign,
      spawn:Object.freeze({id:id,name:name,x:x,y:C.heightAt(x,z),z:z,yaw:yaw,pitch:-.15})});
  });
  var TEE_WALKS=[
    path("shallow-bay-tee-walk",2.25,[[1443.8,2537,FLOOR],[1443.95,2542.8,2.65],[1444.15,2548,2.22],[1444.4,2560]],LIMESTONE,STONE,.095),
    path("shallow-bay-practice-walk",2.2,[[1443.95,2542.8,2.65],[1457,2542.8,2.42],[1471.8,2542.8,2.18],
      [1479,2535.5],[1484.8,2523.1],[1493,2523.4]],LIMESTONE,STONE,.090),
    path("shallow-bay-hole-link",2.05,[[1573.8,2581.5],[1593,2579.8],[1626,2575.8],[1658,2578.2],
      [1697,2590.1],[1733,2604.4],[1772,2622.6],[1803,2640.1],[1823.4,2655.3],[1821.4,2663]],LIMESTONE,STONE,.100)
  ];
  TEE_WALKS[2].shoulder=1.16;
  var WALKS=[
    {id:APPROACH.id,points:APPROACH.points,speed:1.20,people:19,corridor:1.19,spread:.73,profiles:[4,13,18,16,23,3]},
    {id:COAST.id,points:COAST.points,speed:1.12,people:24,corridor:1.05,spread:.63,profiles:[17,23,16,18,0,5]}
  ];
  var SOCIAL=[
    {id:"shallow-bay-host",x:1451.52,y:FLOOR,z:2510.45,yaw:-.77,profile:13,mode:"wait",
      appearance:{tailored:true,top:[.26,.36,.37],bottom:[.19,.22,.24]}},
    {id:"shallow-bay-coffee",x:1414.69,y:FLOOR,z:2532.6,yaw:0,profile:23,mode:"eat",
      appearance:{tailored:true,top:[.76,.60,.33],bottom:[.40,.42,.29],jewelry:true,watch:true}},
    {id:"shallow-bay-terrace-guest",x:1427.12,y:FLOOR,z:2534.0,yaw:Math.PI,profile:4,mode:"sit-phone",
      appearance:{tailored:true,top:[.73,.80,.76],bottom:[.29,.35,.40]}},
    {id:"shallow-bay-terrace-server",x:1426.7,y:FLOOR,z:2532.35,yaw:-.88,profile:11,mode:"vendor",
      appearance:{top:[.83,.79,.64],bottom:[.24,.33,.31]}}
  ];
  var AMBIENT=[
    {id:"shallow-bay-coast",kind:"water",x:1504,y:.18,z:2734,radius:135,gain:.35},
    {id:"shallow-bay-reeds",kind:"birds",x:C.POND.x,y:2.1,z:C.POND.z,radius:125,gain:.37}
  ];
  var PAVILION=Object.freeze({id:"shallow-bay-pavilion",name:"浅湾会所 · 石阶与露台",x:1443.2,y:FLOOR,z:2497.5,yaw:-3.02,pitch:.03});
  var SPAWNS=[
    {id:"shallow-bay-overview",name:"浅湾球场 · 海岸俯瞰",x:1634,y:207,z:2858,yaw:-.05,pitch:-.625},
    {...PAVILION,y:4.46},
    {id:"shallow-bay-tee",name:"浅湾球场 · 海风发球台",x:1447.65,y:4.04,z:2563.45,yaw:2.08,pitch:-.16},
    {id:"shallow-bay-green",name:"浅湾球场 · 海风果岭",x:1569.23,y:5.16,z:2567.4,yaw:-1.05,pitch:-.188},
    {id:"shallow-bay-practice",name:"浅湾会所 · 练习果岭",x:1497.45,y:4.59,z:2530.1,yaw:-1.01,pitch:-.29},
    {id:"shallow-bay-reeds",name:"浅湾球场 · 芦影果岭",x:1702.8,y:4.69,z:2653.08,yaw:2.21,pitch:-.22},
    {id:"shallow-bay-underpass",name:"浅湾步道 · 南环桥下",x:1584.4,y:2.17,z:2434.2,yaw:Math.PI,pitch:.03}
  ];
  var PASSAGES=[
    {id:"shallow-bay-ring-crossing",site:"metro/shallow-bay-paths",precise:true,points:[[1584.4,2.16,2430],[1584.4,2.16,2474.4]]},
    {id:"shallow-bay-breezeway",site:"metro/shallow-bay-clubhouse",precise:true,points:[[1443.8,4.39,2502],[1443.8,4.39,2536.45]]}
  ];
  var DISTRICTS=[
    {id:"shallow-bay-clubhouse",name:"浅湾会所",bounds:[1376,1510,2480,2562]},
    {id:"shallow-bay-links",name:"浅湾短杆球场",bounds:C.BOUNDS}
  ];

  function up(b,id,a,c,d,tint,options) {
    var y=(c[2]-a[2])*(d[0]-a[0])-(c[0]-a[0])*(d[2]-a[2]);
    b.triangle(id,y>0?[a,c,d]:[a,d,c],tint,options);
  }
  function quad(b,id,a,c,d,e,tint,options) {
    b.triangle(id+"-a",[a,c,d],tint,options);
    b.triangle(id+"-b",[a,d,e],tint,options);
  }
  function deck(b,route,boardwalk) {
    var points=route.points,rows=points.map(function(p,i){
      var [dx,dz]=across(points,i),w=route.width/2;
      return [[p[0]+dx*w,p[1],p[2]+dz*w],[p[0]-dx*w,p[1],p[2]-dz*w]];
    });
    for (var i=1;i<points.length;i++) {
      var a=rows[i-1],c=rows[i],id=route.id+"-"+i;
      up(b,id+"-top-0",a[0],c[0],a[1],route.tint,route.material);
      up(b,id+"-top-1",a[1],c[0],c[1],route.tint,route.material);
      for(var side=0;side<2;side++){
        var p=a[side],q=c[side],raise=boardwalk?.22:.14;
        if(route.shoulder){
          var d=across(points,i-1),e=across(points,i),width=side===0?route.shoulder:-route.shoulder;
          var u=[p[0]+d[0]*width,0,p[2]+d[1]*width],v=[q[0]+e[0]*width,0,q[2]+e[1]*width];
          u[1]=C.heightAt(u[0],u[2])+.014;v[1]=C.heightAt(v[0],v[2])+.014;
          var tint=[.462,.504,.327],finish={material:39,wx:2.3,detail:1};
          up(b,id+"-shoulder-"+side+"-a",p,q,u,tint,finish);
          up(b,id+"-shoulder-"+side+"-b",q,u,v,tint,finish);
          continue;
        }
        var low=p[1]-raise,last=q[1]-raise;
        if(!boardwalk){
          low=Math.min(low,C.heightAt(p[0],p[2])-.04);
          last=Math.min(last,C.heightAt(q[0],q[2])-.04);
        }
        quad(b,id+"-edge-"+side,p,[p[0],low,p[2]],[q[0],last,q[2]],q,
          boardwalk?BRONZE:MORTAR,boardwalk?TIMBER:LIMESTONE);
        var y=C.heightAt(q[0],q[2]);
        if(i%3===0&&last-y>.23) {
          b.cylinder(id+"-pier-"+side,q[0],(y+last)/2-.065,q[2],boardwalk?.128:.174,last-y+.13,boardwalk?.128:.174,
            boardwalk?METAL:MORTAR,JOINERY);
        }
        if(boardwalk&&points[i][2]>2582&&side===1&&(last-y>.32||points[i][2]>2697)) {
          b.cylinder(id+"-post",q[0],q[1]+.53,q[2],.040,1.06,.047,METAL,JOINERY);
          b.beam(id+"-rail",[p[0],p[1]+1.05,p[2]],[q[0],q[1]+1.05,q[2]],.076,OAK,TIMBER);
          b.beam(id+"-cable",[p[0],p[1]+.57,p[2]],[q[0],q[1]+.57,q[2]],.028,METAL,JOINERY);
        }
      }
    }
  }

  function roof(b,id,corners,thickness,tint) {
    var bottom=corners.map(function(p){return [p[0],p[1]-thickness,p[2]];});
    up(b,id+"-tile-a",corners[0],corners[1],corners[2],tint,{material:27,wx:2.16,glyph:"/"});
    up(b,id+"-tile-b",corners[0],corners[2],corners[3],tint,{material:27,wx:2.16,glyph:"/"});
    quad(b,id+"-soffit",bottom[3],bottom[2],bottom[1],bottom[0],OAK,TIMBER);
    for(var i=0;i<4;i++){
      var j=(i+1)%4;
      quad(b,id+"-fascia-"+i,corners[i],corners[j],bottom[j],bottom[i],BRONZE,{material:21,glyph:"-"});
      b.beam(id+"-lip-"+i,corners[i],corners[j],.123,EDGE,LIMESTONE);
    }
  }
  function glassWall(b,id,x0,z0,x1,z1,height,panes) {
    var dx=x1-x0,dz=z1-z0,d=Math.hypot(dx,dz),yaw=Math.atan2(-dz,dx);
    for(var i=0;i<=panes;i++){
      var t=i/panes,x=mix(x0,x1,t),z=mix(z0,z1,t);
      b.part(id+"-jamb-"+i,x,FLOOR+height/2,z,.101,height,.14,BRONZE,{...JOINERY,yaw:yaw});
      if(i===panes) continue;
      var u=(i+.5)/panes;
      b.part(id+"-panel-"+i,mix(x0,x1,u),FLOOR+height/2,mix(z0,z1,u),d/panes-.10,height-.11,.027,GLASS,
        {yaw:yaw,material:16,glyph:"["});
    }
    for(var h of [.09,height-.104])
      b.part(id+"-track-"+h,(x0+x1)/2,FLOOR+h,(z0+z1)/2,d,.086,.14,BRONZE,{...JOINERY,yaw:yaw});
  }
  function stoneWall(b,id,x0,x1,z,h) {
    b.part(id+"-load-wall",(x0+x1)/2,FLOOR+h/2,z,x1-x0,h,.50,STONE,LIMESTONE);
    for(var i=0;i<3;i++){
      var y=FLOOR+.19+i*.54;
      b.part(id+"-belt-"+i,(x0+x1)/2,y,z,(x1-x0)+.026,.068,.53,i===1?MORTAR:EDGE,LIMESTONE);
    }
  }
  function planter(b,id,x,y,z,w,d,trees) {
    b.part(id+"-stone",x,y+.25,z,w,.50,d,STONE,LIMESTONE);
    b.part(id+"-cap",x,y+.52,z,w+.13,.085,d+.105,EDGE,LIMESTONE);
    b.part(id+"-soil",x,y+.575,z,w-.28,.032,d-.24,[.267,.267,.221],{material:40});
    for(var i=0;i<trees;i++){
      var dx=(i+.5)/trees*w-w*.5;
      b.ball(id+"-clipped-hedge-"+i,x+dx,y+.89,z,.53,.47,d*.425,[.238,.412,.247],{material:4,solid:false});
    }
  }
  function furniture(b,id,x,z,facing) {
    var wood=OAK,y=FLOOR,seat=z-facing*.60;
    b.cylinder(id+"-table",x,y+.75,z,.48,.062,.40,EDGE,{material:41,wx:.78,wy:.61,glyph:"-"});
    b.cylinder(id+"-table-pedestal",x,y+.38,z,.072,.71,.072,BRONZE,JOINERY);
    b.cylinder(id+"-table-foot",x,y+.045,z,.23,.085,.23,BRONZE,JOINERY);
    b.part(id+"-chair-seat",x,y+.435,seat,.47,.094,.49,wood,TIMBER);
    b.part(id+"-chair-back",x,y+.74,seat-facing*.257,.489,.38,.092,[.728,.663,.534],TIMBER);
    for(var dx of [-.178,.178]) for(var dz of [-.172,.172]){
      b.beam(id+"-chair-leg-"+dx+"-"+dz,[x+dx,y+.040,seat+dz],[x+dx*.93,y+.414,seat+dz*.95],.049,BRONZE,JOINERY);
    }
    b.cylinder(id+"-cup",x-.26,y+.824,z-.07,.040,.088,.040,[.796,.770,.675],{material:21,glyph:"o"});
    b.cylinder(id+"-coffee",x-.26,y+.873,z-.07,.033,.008,.033,[.271,.174,.103],{material:26});
    b.part(id+"-menu",x+.15,y+.806,z+.04,.15,.023,.244,[.38,.34,.25],{material:26,yaw:.12});
  }
  function lounge(b,id,x,z) {
    var y=FLOOR,cushion=[.676,.647,.555],strap=[.348,.411,.353];
    for(var [tag,dz,facing] of [["in",1.63,-1],["out",-1.63,1]]){
      var label=id+"-"+tag,s=z+dz;
      b.part(label+"-plinth",x,y+.13,s,2.15,.21,.89,OAK,TIMBER);
      b.part(label+"-frame",x,y+.29,s,2.19,.21,.93,BRONZE,TIMBER);
      for(var i=0;i<3;i++){
        b.part(label+"-seat-"+i,x+(i-1)*.655,y+.426,s,.645,.16,.84,cushion,{material:13});
        b.part(label+"-cushion-"+i,x+(i-1)*.655,y+.651,s-facing*.369,.638,.42,.20,i===1?strap:cushion,
          {material:13,pitch:facing*.10});
      }
      for(var side of [-1,1]) b.part(label+"-arm-"+side,x+side*1.06,y+.67,s,.097,.102,.85,OAK,TIMBER);
    }
    b.part(id+"-table",x,y+.472,z,1.41,.094,.74,EDGE,LIMESTONE);
    for(var side of [-1,1]) b.part(id+"-trestle-"+side,x+side*.46,y+.217,z,.093,.438,.48,BRONZE,JOINERY);
    b.cylinder(id+"-vase",x-.24,y+.615,z+.084,.095,.19,.091,[.338,.446,.367],{material:21});
    b.part(id+"-magazine",x+.21,y+.532,z-.08,.298,.025,.23,[.614,.502,.322],{material:13,yaw:-.19});
  }
  function clubhouse(b) {
    b.part("grounded-footing",1433.5,1.567,2516.4,70.7,2.146,39.1,STONE,LIMESTONE);
    b.part("terrace-threshold",1426.9,2.57,2535.5,43.1,.14,10.4,EDGE,{...TILE,glyph:"."});
    b.part("entrance-porch",1446.15,2.57,2498.35,28,.14,8.3,EDGE,TILE);
    roof(b,"hovering-canopy",[[1396.5,8.63,2494.6],[1475.6,9.39,2496.9],[1467.7,10.72,2538.3],[1398.9,9.31,2540.2]],.57,[.366,.411,.374]);
    roof(b,"clerestory-cap",[[1406,9.43,2501],[1433.5,9.77,2500.2],[1438.7,10.32,2523.1],[1408.8,10.24,2522.8]],.23,[.393,.437,.398]);
    for(var [i,x,z,top] of [[0,1400.4,2501.2,8.16],[1,1402.3,2533.8,8.63],[2,1428.2,2532.4,9.03],
      [3,1438.6,2504.8,8.25],[4,1450,2500.4,8.58],[5,1453,2533.1,9.78],[6,1466.2,2512.5,9.44],[7,1459.4,2527.6,9.53]]){
      var tag="canopy-column-"+i,h=top-FLOOR;
      b.cylinder(tag+"-base",x,FLOOR+.17,z,.34,.34,.35,STONE,LIMESTONE);
      b.cylinder(tag,x,(top+FLOOR)/2,z,.162,h,.162,METAL,JOINERY);
      b.cylinder(tag+"-collar",x,top-.16,z,.25,.39,.25,BRONZE,JOINERY);
    }
    for(var i=0;i<13;i++){
      var x=1401.8+i*5.32,height=8.33+(x-1401)*.010;
      b.beam("soffit-rib-"+i,[x,height,2497.2],[x+.79,height+.86,2536.0],.14,OAK,TIMBER);
      if(i%3===1) b.part("soffit-strip-"+i,x+.3,height+.17,2513,.085,.083,8.4,[.902,.775,.525],
        {material:6,emission:1.94,parameter:9.2,glyph:"-",solid:false});
    }
    stoneWall(b,"west-end-wall",1399.1,1411.6,2501.7,5.55);
    glassWall(b,"lounge-north",1411.6,2501.7,1436.05,2501.7,5.43,8);
    glassWall(b,"lounge-east",1436.05,2501.7,1436.05,2513.55,5.47,4);
    glassWall(b,"lounge-east-return",1436.05,2517.2,1436.05,2528.30,5.47,4);
    glassWall(b,"lounge-south",1401.8,2528.3,1436.05,2528.3,5.51,11);
    glassWall(b,"lounge-west",1401.8,2501.73,1401.8,2528.3,5.33,8);
    stoneWall(b,"equipment-return",1451.2,1465.0,2505.65,3.73);
    stoneWall(b,"equipment-back",1452.6,1465.8,2521.2,4.15);
    glassWall(b,"equipment-storefront",1465.4,2505.9,1465.4,2521.0,4.2,5);
    b.part("reception-panel",1454.8,FLOOR+1.03,2510.9,4.12,1.19,.79,[.459,.360,.248],TIMBER);
    b.part("reception-top",1454.8,FLOOR+1.66,2510.9,4.32,.10,1.02,EDGE,LIMESTONE);
    b.part("reception-monitor",1455.45,FLOOR+1.91,2511.03,.501,.293,.072,[.200,.239,.228],{material:21,pitch:-.10});
    b.text("entrance-name","SHALLOW BAY",1450.3,6.14,2495.3,EDGE,.61,{yaw:Math.PI});
    b.text("equipment-title","CADDIE",1457.5,5.81,2505.34,EDGE,.33,{yaw:Math.PI});
    b.part("spike-brush",1457.63,FLOOR+.033,2518.62,1.1,.066,.58,[.225,.263,.227],{material:22,wx:.065,wy:.085});
    b.part("fireplace-wall",1411.25,FLOOR+2.36,2507.54,6.6,4.72,.68,[.467,.435,.366],LIMESTONE);
    b.part("fireplace-niche",1411.6,FLOOR+.63,2507.93,2.95,.82,.073,[.172,.195,.176],{material:23});
    lounge(b,"lounge-west-seats",1408.2,2518.3);
    lounge(b,"lounge-window-seats",1418.45,2523.2);
    lounge(b,"lounge-east-seats",1428.7,2515.1);
    planter(b,"indoor-planter",1422.61,FLOOR,2503.5,5.16,1.14,4);
    for(var x of [1406,1415,1424,1430]) planter(b,"south-planter-"+x,x,FLOOR,2538.7,5.65,1.4,5);
    furniture(b,"main-coffee",1414.69,2533.2,1);
    furniture(b,"terrace-phone",1427.12,2533.4,-1);
    furniture(b,"terrace-empty",1408.31,2534.1,1);
    b.part("entry-basin-recess",1473.4,1.52,2508.44,8.7,.6,15.8,MORTAR,LIMESTONE);
    b.part("entry-basin-water",1473.4,1.833,2508.44,7.9,.022,15.08,[.233,.432,.419],{material:3,solid:false});
    for(var side of [-1,1]){
      b.part("entry-basin-coping-x-"+side,1473.4+side*4.21,1.88,2508.44,.44,.23,15.9,EDGE,LIMESTONE);
      b.part("entry-basin-coping-z-"+side,1473.4,1.88,2508.44+side*7.71,8.72,.23,.45,EDGE,LIMESTONE);
    }
    for(var i=0;i<4;i++){
      b.part("stone-step-"+i,1443.9,FLOOR-.20*(i+1),2537.7+i*.42,4.7,.22,.46,STONE,TILE);
    }
  }

  function landscape(b) {
    var trees=[[1383,2517,4.8],[1402,2551,5.1],[1509,2499,4.9],[1543,2502,5.3],[1470,2531,4.1],
      [1398,2603,5.3],[1419,2655,6.1],[1437,2672,7.0],[1489,2704,5.2],
      [1603,2583,4.5],[1587,2631,4.3],[1606,2643,5.4],[1661,2606,5.2],[1666,2592,4.9],
      [1748,2597,6.4],[1742,2539,6.9],[1824,2513,4.6],[1874,2522,4.4],[1906,2565,5.7],
      [1874,2651,6.0],[1886,2682,6.4],[1862,2694,4.7]];
    trees.forEach(function([x,z,h],i){
      var id="wind-pine-"+i,y=C.heightAt(x,z),lean=[-.57,.39,.61,-.28][i%4];
      b.beam(id+"-trunk",[x,y-.08,z],[x+.61+lean,y+h*.77,z-.42],.30,[.372,.292,.192],{material:26});
      for(var branch=0;branch<4;branch++){
        var p=x+lean+(branch-1.4)*.96,by=y+h*(.57+branch*.135),q=z-.5+Math.sin(branch*2.23)*1.28;
        b.beam(id+"-bough-"+branch,[x+.26,y+h*(.37+branch*.11),z],[p,by,q],.13,[.351,.28,.198],{material:26});
        b.ball(id+"-canopy-"+branch,p,by+.35,q,1.7+h*.12,1.06+h*.05,1.29+h*.14,
          branch%2?[.228,.412,.248]:[.262,.464,.253],{material:4,solid:false});
      }
    });
    var reeds=[[1597.2,2616.6],[1602.2,2620.1],[1609.2,2624.1],[1614.8,2624.9],[1622.04,2623.7],[1630.15,2621.9],
      [1636.6,2619.6],[1646.2,2607.9],[1646.9,2602.62],[1642.9,2598.93],[1635,2596.61],[1614.16,2595.29]];
    reeds.forEach(function([x,z],i){
      var y=C.heightAt(x,z);
      for(var blade=0;blade<7;blade++){
        var d=.115*(blade-3),h=.49+.44*Math.sin(blade*1.52+i*.98)**2;
        b.triangle("reed-"+i+"-"+blade,[[x+d-.055,y-.015,z],[x+d+.046,y-.02,z+.13],
          [x+d*1.85+.06,y+h,z-.12+blade*.067]],blade%2?[.494,.491,.260]:[.346,.410,.228],{material:4,solid:false,glyph:";"});
      }
    });
    for(var [i,x,z] of [[0,1511.9,2579.8],[1,1550.5,2567.9],[2,1731.4,2651.7],[3,1778.9,2674.2],[4,1502.8,2531.3]]){
      var y=C.heightAt(x,z);
      b.cylinder("sprinkler-collar-"+i,x,y+.008,z,.141,.041,.142,[.332,.398,.234],{material:41,wx:.27,wy:.28,glyph:"o",solid:false});
      b.cylinder("sprinkler-core-"+i,x,y+.027,z,.063,.022,.061,METAL,{...JOINERY,solid:false});
    }
    C.HOLES.forEach(function(hole,i){
      var [x,z]=hole.tee,y=C.heightAt(x,z);
      b.cylinder(hole.id+"-tee-peg",x,y+.017,z,.005,.034,.005,BRONZE,{material:26,solid:false});
      for(var s of [-1,1]) b.ball(hole.id+"-tee-marker-"+s,x-.58,y+.106,z+s*2.09,.112,.112,.112,
        i?[.315,.544,.654]:[.668,.432,.137],{material:26,glyph:"o"});
      var hx=x-(i?-8.25:8.25),hz=z+3.17,hy=C.heightAt(hx,hz);
      b.cylinder(hole.id+"-tee-signpost",hx,hy+.64,hz,.056,1.32,.056,BRONZE,JOINERY);
      b.part(hole.id+"-tee-sign",hx,hy+1.22,hz,1.32,.39,.069,METAL,JOINERY);
      b.text(hole.id+"-tee-name",i?"2 / 108":"1 / 115",hx,hy+1.22,hz+.04,EDGE,.16);
    });
    C.BUNKERS.forEach(function(bunker,i){
      var x=bunker.x+bunker.rx*.49,z=bunker.z+bunker.rz*1.0,y=C.heightAt(x,z);
      b.beam("rake-shaft-"+i,[x-.88,y+.075,z+.28],[x+.39,y+.073,z-.11],.027,OAK,TIMBER);
      b.beam("rake-head-"+i,[x+.32,y+.067,z-.34],[x+.45,y+.070,z+.17],.047,METAL,JOINERY);
      for(var k=0;k<6;k++) b.part("rake-tooth-"+i+"-"+k,x+.35+k*.019,y+.038,z-.314+k*.083,.075,.042,.016,METAL,JOINERY);
    });
  }
  function rentalStations(b){
    for(var station of PLAY_STATIONS){
      var s=station.spawn,x=s.x,nearOldCamera=station.hole===C.HOLES[0].id;
      var front=nearOldCamera?1:-1,z=s.z-front*1.68,y=C.heightAt(x,z);
      b.site(s.id+"-rack",s.name,x,z,"球杆架、距离牌和归还记分卡的小台。",function(){
        b.part("stone-slab",0,y+.055,0,1.74,.13,.76,EDGE,LIMESTONE);
        b.part("oak-shelf",0,y+.71,0,1.61,.09,.50,OAK,TIMBER);
        for(var side of [-1,1]){
          b.part("rack-upright-"+side,side*.64,y+.63,0,.075,1.16,.085,BRONZE,JOINERY);
          b.part("rack-foot-"+side,side*.64,y+.17,0,.28,.075,.45,BRONZE,JOINERY);
        }
        b.part("distance-plate",0,y+1.16,0,1.51,.27,.07,METAL,JOINERY);
        b.text("distance",station.sign,0,y+1.16,front*.043,EDGE,.126,{yaw:front<0?Math.PI:0});
        b.part("score-pad",-.44,y+.768,-.09,.26,.022,.20,[.93,.89,.75],{material:26});
        for(var i=0;i<4;i++)b.part("score-rule-"+i,-.44,y+.781,-.153+i*.035,.20,.004,.007,METAL,JOINERY);
        for(var i=0;i<3;i++){
          var sx=.04+i*.16;
          b.beam("club-shaft-"+i,[sx,y+.22,.09],[sx+.07,y+.96,-.20],.015,EDGE,JOINERY);
          b.beam("club-grip-"+i,[sx+.061,y+.86,-.16],[sx+.073,y+.99,-.21],.037,METAL,JOINERY);
          b.part("club-head-"+i,sx-.025,y+.22,.09,.124,.045,.053,BRONZE,JOINERY);
        }
      },{kind:"clubhouse"});
    }
    var link=TEE_WALKS[2];
    for(var i of [6,16,27,39]){
      var p=link.points[i];
      if(!p)continue;
      var d=across(link.points,i),x=p[0]+d[0]*1.26,z=p[2]+d[1]*1.26,y=C.heightAt(x,z);
      b.site("shallow-bay-next-hole-"+i,"二号洞指路牌",x,z,"沿池塘北侧的步行线前往芦影发球台。",function(){
        b.cylinder("post",0,y+.51,0,.047,1.06,.047,BRONZE,JOINERY);
        b.part("plate",0,y+.96,0,.86,.29,.055,METAL,JOINERY);
        b.text("number","2 >",0,y+.97,-.034,EDGE,.16,{yaw:Math.PI});
      },{kind:"terrain-details"});
    }
  }
  function author(b) {
    C.author(b);
    b.site("shallow-bay-paths","浅湾滨海步道",0,0,"从花城东侧人行道穿过南环高架，经会所门廊接到滨海栈道和沿岸长椅。",function(){
      deck(b,APPROACH,false);
      deck(b,COAST,true);
      CART_PATHS.forEach(function(route){deck(b,route,false);});
      CART_RETURNS.forEach(function(route){deck(b,route,false);});
      TEE_WALKS.forEach(function(route){deck(b,route,false);});
      var lights=[13,39,55,APPROACH.points.length-19,APPROACH.points.length-7];
      lights.forEach(function(index,i){
        var p=APPROACH.points[index],side=across(APPROACH.points,index),x=p[0]+side[0]*2.41,z=p[2]+side[1]*2.41;
        b.part("path-bollard-"+i,x,p[1]+.63,z,.22,1.26,.22,METAL,JOINERY);
        b.part("path-bollard-lamp-"+i,x,p[1]+1.072,z,.236,.081,.237,[.840,.772,.561],{material:6,emission:.52,glyph:"-"});
      });
      [45,71,103,123].forEach(function(index,i){
        var p=COAST.points[index],side=across(COAST.points,index),x=p[0]-side[0]*1.72,z=p[2]-side[1]*1.72;
        var yaw=Math.atan2(-side[0],-side[1]),y=p[1],base={...TIMBER,yaw:yaw};
        b.part("sea-bench-"+i,x,y+.47,z,1.56,.085,.41,OAK,base);
        for(var dx of [-.56,.56]){
          var cx=x+Math.cos(yaw)*dx,cz=z-Math.sin(yaw)*dx;
          b.part("sea-bench-foot-"+i+"-"+dx,cx,y+.25,cz,.083,.462,.37,BRONZE,{...JOINERY,yaw:yaw});
        }
      });
    },{kind:"public-walk"});
    b.site("shallow-bay-clubhouse","浅湾会所",0,0,"抬起的不对称屋面覆住通透门廊，浅石材、可穿过的柱间和看球露台沿已接通的步道排布。",clubhouse,{kind:"clubhouse"});
    b.site("shallow-bay-landscape","浅湾球场设施",0,0,"临海松林与芦苇旁有灌溉喷头、沙坑耙、发球牌和球道服务设施。",landscape,{kind:"terrain-details"});
    b.site("shallow-moon-practice","浅湾软球试灯",0,0,"原练习果岭外的软球试灯、维护推车停靠处与展台",
      function(b){Moon.art(b,C.heightAt);},{kind:"practice-equipment"});
    rentalStations(b);
  }
  return Object.freeze({WALKS:WALKS,SOCIAL:SOCIAL,AMBIENT:AMBIENT,SPAWNS:SPAWNS,PASSAGES:PASSAGES,DISTRICTS:DISTRICTS,
    CART_PATHS:CART_PATHS,CART_RETURNS:CART_RETURNS,PLAY_STATIONS:PLAY_STATIONS,TEE_WALKS:TEE_WALKS,PAVILION:PAVILION,MOON_MARK:Moon.MARK,author:author});
});
