/* Static public, habitat and service areas in the same terrain mesh. */
(function(root,factory) {
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-westland.js"):root.CityShuttleWestland,
    node?require("./city-shuttle-capybara-sites.js"):root.CityShuttleCapybaraSites,
    node?require("./city-shuttle-mountain-village.js"):root.CityShuttleMountainVillage,
    node?require("./city-shuttle-foothill.js"):root.CityShuttleFoothill,
    node?require("./city-shuttle-streets.js"):root.CityShuttleStreets);
  if (node) module.exports=api;
  if (root) root.CityShuttleZoo=api;
})(typeof window!=="undefined"?window:globalThis,function(W,Capybaras,Mountain,Foothill,Streets) {
  "use strict";

  var ZOO_DISTRICT={id:"qing-cape-zoo",name:"青岬野生动物园",bounds:[-3054,-2667,-1197,-849]};
  var DISTRICTS=[
    ZOO_DISTRICT,
    {id:"qing-cape-valley",name:"青岬山谷",bounds:W.BOUNDS}
  ];
  var ELEPHANT_GATE={x:-2860,z:-1023,width:10.4};
  var ELEPHANT_FENCE=[[-3015,-1107],[-2977,-1123],[-2895,-1114],[-2860,-1090],[-2860,-1028.2]];
  var ELEPHANT_SOUTH=[[-2860,-1017.8],[-2860,-990],[-2891,-964],[-2990,-962],[-3029,-994],[-3029,-1053],[-3015,-1107]];
  var SERVICE_FENCE=[[-2860,-1053],[-2840,-1053],[-2840,-998],[-2852,-998]];
  var CROC_FENCE=[[-2798,-1159],[-2764,-1184],[-2719,-1184],[-2694,-1163],[-2693,-1120],
    [-2712,-1104],[-2774,-1104],[-2800,-1123],[-2798,-1159]];
  var STONE=[.51,.49,.41], WOOD=[.46,.34,.23], STEEL=[.29,.34,.31], GLASS=[.41,.52,.47];

  function mix(a,b,t) { return a+(b-a)*t; }
  function floor(x,z) { return W.heightAt(x,z); }
  function path(id,name,plan,width,look,material) {
    var points=[];
    for (var i=1; i<plan.length; i++) {
      var a=plan[i-1], c=plan[i], dx=c[0]-a[0], dz=c[1]-a[1], length=Math.hypot(dx,dz);
      var count=Math.ceil(length/4.4), forced=Number.isFinite(a[2])&&Number.isFinite(c[2]);
      for (var j=i===1?0:1; j<=count; j++) {
        var t=j/count, x=mix(a[0],c[0],t), z=mix(a[1],c[1],t);
        var y=Math.max(.34,floor(x,z),floor(x-dz/length*width*.47,z+dx/length*width*.47),
          floor(x+dz/length*width*.47,z-dx/length*width*.47))+.25;
        if (forced) y=mix(a[2],c[2],t);
        else if (j===0&&Number.isFinite(a[2])) y=a[2];
        else if (j===count&&Number.isFinite(c[2])) y=c[2];
        points.push([x,y,z]);
      }
    }
    var grade=material===26?.28:.18;
    function supportSlope(i,j) {
      var a=points[i], c=points[j], run=Math.hypot(a[0]-c[0],a[2]-c[2]);
      c[1]=Math.max(c[1],a[1]-grade*run);
    }
    for (var i=1; i<points.length; i++) supportSlope(i-1,i);
    for (var i=points.length-2; i>=0; i--) supportSlope(i+1,i);
    return {id:id,name:name,points:points,width:width,look:look,material:material||24};
  }
  var APPROACH=path("westland-entry","湖畔至青岬入口",[[-2445,-648],[-2501,-661],[-2557,-690],[-2602,-726],
    [-2634,-756],[-2660,-788],[-2681,-821],[-2710,-862,1.72]],5.6,false);
  var PROMENADE=path("zoo-promenade","动物园主步道",[[-2710,-862,1.72],[-2749,-882],[-2783,-908],[-2813,-942],
    [-2826,-981],[-2828,-1005,10.5],[-2828,-1016,11.75],[-2828,-1037,11.75],[-2828,-1056,10.2],[-2820,-1081]],5.2,true);
  var CROC_WALK=path("zoo-croc-deck","浅水观察道",[[-2820,-1081,9.48],[-2794,-1093,10.04],[-2773,-1099,10.55],
    [-2730,-1099,10.55],[-2706,-1100,10.34],[-2691,-1114]],5.4,true);
  var RIDGE=path("westland-ridge-trail","沿溪上山",[[-2820,-1081,9.48],[-2821,-1128],[-2852,-1165],[-2909,-1199],
    [-2972,-1248],[-3048,-1257],[-3103,-1256,25.25],[-3165,-1256,26.55],[-3201,-1284],
    [-3236,-1329],[-3252,-1347],[-3260,-1356]],3.9,true,26);
  var SERVICE=path("zoo-service","饲养后勤通路",[[-2828,-981],[-2845,-973],[-2854,-982],[-2850,-997],[-2847,-1015]],3.6,false);
  var LAKE_LINK=path("westland-lake-link","青岬入口至湖畔栈桥",[[-2445,-648,.59],[-2442.6,-673,.49],[-2433,-702.9,.41],
    [-2430.8,-733,.382],[-2442,-759,.369]],4.75,false,26);
  var PUBLIC=[APPROACH,PROMENADE,CROC_WALK,RIDGE,LAKE_LINK];
  var WALKS=PUBLIC.map(function(p,i) {
    return {id:p.id,points:p.points,speed:[1.19,1.08,.86,1.04,1.10][i],people:[14,16,9,11,8][i],
      spread:p.width>5?.7:.49,corridor:p.width>5?1.32:.91};
  });
  var village=Mountain.create(RIDGE.points.find(function(p){return p[2]===-1248.5;}));
  var foothill=Foothill.create(APPROACH.points.find(function(p){return p[0]===-2634&&p[2]===-756;}));
  var [zooWest,zooEast,zooNorth,zooSouth]=ZOO_DISTRICT.bounds;
  var [cutWest,,cutNorth,cutSouth]=foothill.district.bounds;
  ZOO_DISTRICT.regions=[ [zooWest,cutWest,zooNorth,zooSouth],
    [cutWest,zooEast,zooNorth,cutNorth],[cutWest,zooEast,cutSouth,zooSouth] ];
  DISTRICTS.splice(1,0,village.district,foothill.district);
  WALKS.push(...village.walks,...foothill.walks);
  var WILD_CLEARANCE=[{width:13,points:[[-3076,0,-1327],[-3025,0,-1323],[-3018,0,-1358],[-3059,0,-1372],[-3076,0,-1327]]}];

  var MERGE_INDEX=PROMENADE.points.findIndex(function(p){return p[0]===-2729.5;});
  var MERGE=PROMENADE.points[MERGE_INDEX];
  var DEER_GATE={x:-2730,z:-889.2,width:4.72};
  var DEER_SPUR=path("deer-slope-service","鹿坡后勤门",[[-2731.2,-907.2],[-2730.15,-898],[-2730,-889.2],
    [-2730.05,-879.5],[MERGE[0],MERGE[2],MERGE[1]]],4.46,false);
  var DEER_VERGE=path("deer-rail-verge","鹿坡栏外步道",[[-2741,-885.9],[-2736,-884.4],[-2733.35,-882.8],
    [-2733.15,-878.8],[-2731.50,-875.65]],2.3,false);
  DEER_GATE.y=DEER_SPUR.points.find(function(p){return p[2]===DEER_GATE.z;})[1];
  var APRON=APPROACH.points.find(function(p){return Math.abs(p[2]+827.83)<.01;});
  var apronYaw=Math.atan2(29,41),apronCos=Math.cos(apronYaw),apronSin=Math.sin(apronYaw),WALK_LEVEL=.608;
  function apron(u,v,y) {
    return [APRON[0]+u*apronCos+v*apronSin,y??WALK_LEVEL,APRON[2]-u*apronSin+v*apronCos];
  }
  var ENTRY=apron(0,-7.55),exitStart=APPROACH.points.findIndex(function(p){return p[2]<ENTRY[2];});
  // Reuse the actual public path nodes between the spur and the apron.
  var OUTBOUND=DEER_SPUR.points.concat(PROMENADE.points.slice(1,MERGE_INDEX).reverse(),APPROACH.points.slice(exitStart).reverse(),[ENTRY]);
  var STAMP=apron(7.45,.30),HOLD=apron(7.03,-6.04),GUIDE_STOP=apron(4.38,-6.51);
  var LOOP=[[.89,-6.17],[2.72,-4.77],[4.75,-4.45],[6.42,-3.7],[7.33,-2.13]].map(function(p){return apron(...p);})
    .concat([STAMP],[[7.51,2.20],[7.81,3.86],[8.86,4.98],[10.57,4.96],[11.69,3.64],[12.02,1.78],[12.02,-.78],
      [11.1,-3.43],[9.54,-5.25]].map(function(p){return apron(...p);}),[HOLD,GUIDE_STOP,apron(2.1,-7.01),ENTRY]);
  var BIKE_STOP=apron(14.05,6.0),BIKE=[[8.8,30],[8.8,20],[8.8,12],[9.42,9.15],[11.05,7.35],[12.65,6.26]]
    .map(function(p){return apron(...p);}).concat([BIKE_STOP],[[15.00,7.10],[15.04,9.15],[13.73,10.92],[11.6,11.89],
      [9.81,13.21],[8.85,16.2],[8.8,20],[8.8,30]].map(function(p){return apron(...p);}));
  var DEER_SITE={gate:DEER_GATE,outbound:OUTBOUND,loop:LOOP,stamp:STAMP,stampHead:apron(7.46,1.395,WALK_LEVEL+1.19),
    hold:HOLD,guideStop:GUIDE_STOP,bike:BIKE,bikeStop:BIKE_STOP,threshold:ZOO_DISTRICT.bounds[3],apron:apron,yaw:apronYaw,level:WALK_LEVEL};
  WALKS.push({id:"qing-apron-visitors",points:[[14.97,-7.97],[14.72,-4.72],[14.69,-1.45],[14.49,1.9]].map(function(p){return apron(...p);}),
    speed:.92,people:3,spread:.19,corridor:.63});
  WALKS.push({id:"qing-deer-rail",points:DEER_VERGE.points,speed:.91,people:2,spread:.24,corridor:.67});

  function facing(points,i) {
    var p=points[Math.max(0,i-1)], c=points[Math.min(points.length-1,i+1)];
    var dx=c[0]-p[0], dz=c[2]-p[2], length=Math.hypot(dx,dz);
    return [-dz/length,dx/length];
  }
  function face(b,id,a,c,d,tint,options) {
    var normalY=(c[2]-a[2])*(d[0]-a[0])-(c[0]-a[0])*(d[2]-a[2]);
    b.triangle(id,normalY>0?[a,c,d]:[a,d,c],tint,options);
  }
  function deck(b,route) {
    var points=route.points, strips=points.map(function(p,i) {
      var side=facing(points,i), width=route.width*.5;
      return [[p[0]+side[0]*width,p[1],p[2]+side[1]*width],[p[0]-side[0]*width,p[1],p[2]-side[1]*width]];
    });
    var tint=route.material===26?[.49,.38,.26]:[.48,.47,.39], id=route.id;
    for (var i=1; i<strips.length; i++) {
      var a=strips[i-1], c=strips[i], segment=id+"-"+i;
      face(b,segment+"a",a[0],c[0],a[1],tint,{material:route.material,wx:.89,wy:1.1});
      face(b,segment+"b",a[1],c[0],c[1],tint,{material:route.material,wx:.89,wy:1.1});
      var centre=points[i], y=floor(centre[0],centre[2]);
      var raised=centre[1]-y>.75;
      var rail=route===CROC_WALK?i>=3:route===PROMENADE&&centre[2]<-1005&&centre[2]>-1047||route.look&&raised;
      if (i%3===0&&raised) {
        for (var side=0; side<c.length; side++) {
          var foot=c[side];
          var base=floor(foot[0],foot[2])-.24, top=foot[1]-.03;
          if (top-base>.25) b.cylinder(segment+"-pile-"+side,foot[0],(base+top)/2,foot[2],.17,top-base,.17,STEEL,{material:21});
        }
        b.beam(segment+"-crosspiece",[c[0][0],c[0][1]-.19,c[0][2]],[c[1][0],c[1][1]-.19,c[1][2]],.20,WOOD,{material:26});
      }
      if (rail) for (var k=0; k<2; k++) {
        var first=a[k], last=c[k], post=segment+"-"+k;
        b.beam(post+"-edge",[first[0],first[1]-.10,first[2]],[last[0],last[1]-.10,last[2]],.17,WOOD,{material:26});
        b.beam(post+"-rail",[first[0],first[1]+1.10,first[2]],[last[0],last[1]+1.10,last[2]],.084,STEEL,{material:21,glyph:"-"});
        b.cylinder(post+"-post",last[0],last[1]+.56,last[2],.050,1.12,.050,STEEL,{material:21,glyph:"|"});
      }
    }
  }
  function fence(b,id,points,height,glass) {
    for (var i=1; i<points.length; i++) {
      var a=points[i-1], c=points[i], dx=c[0]-a[0], dz=c[1]-a[1], length=Math.hypot(dx,dz);
      var count=Math.ceil(length/(glass?3.6:5.3));
      for (var j=0; j<count; j++) {
        var t0=j/count,t1=(j+1)/count;
        var x=mix(a[0],c[0],t0), z=mix(a[1],c[1],t0), ex=mix(a[0],c[0],t1), ez=mix(a[1],c[1],t1);
        var y=floor(x,z), ey=floor(ex,ez), label=id+"-"+i+"-"+j;
        b.cylinder(label+"-post",x,y+height*.44,z,.116,height*1.13,.116,STEEL,{material:21,glyph:"|"});
        b.cylinder(label+"-foot",x,y+.12,z,.24,.39,.24,STONE,{material:23});
        if (glass) {
          var size=length/count, base=(y+ey)/2, yaw=Math.atan2(dx,dz);
          b.part(label+"-glass",(x+ex)/2,base+height*.54,(z+ez)/2,.078,height*.87,size-.035,GLASS,
            {yaw:yaw,pitch:-Math.atan2(ey-y,size),material:16,glyph:"|"});
          b.beam(label+"-top",[x,y+height,z],[ex,ey+height,ez],.085,STEEL,{material:21,glyph:"-"});
        } else {
          for (var rail of [.27,.58,.91]) b.beam(label+"-rail-"+rail,[x,y+height*rail,z],[ex,ey+height*rail,ez],.114,STEEL,{material:21,glyph:"-"});
        }
      }
    }
    var end=points[points.length-1];
    b.cylinder(id+"-end",end[0],floor(end[0],end[1])+height*.44,end[1],.116,height*1.13,.116,STEEL,{material:21,glyph:"|"});
  }
  function shelter(b,id,x,z,w,d,purpose) {
    var y=floor(x,z)+.36, columnHeight=purpose==="elephant"?5.5:3.05;
    b.part(id+"-foundation",x,y-.24,z,w,.48,d,STONE,{material:24,wx:1.8,wy:2.1});
    for (var side of [-1,1]) {
      for (var end of [-1,1]) {
        var px=x+w*.43*side, pz=z+d*.38*end;
        b.cylinder(id+"-column-"+side+"-"+end,px,y+columnHeight*.49,pz,.18,columnHeight,.18,WOOD,{material:26});
        b.beam(id+"-brace-"+side+"-"+end,[px,y+columnHeight*.70,pz],[px-side*w*.13,y+columnHeight,pz],.16,WOOD,{material:26});
      }
      b.part(id+"-roof-"+side,x+side*w*.252,y+columnHeight+.40,z,w*.57,.20,d+1.7,[.29,.36,.30],
        {roll:side*-.16,material:22,wx:.24,wy:.26,glyph:"/"});
      b.beam(id+"-gutter-"+side,[x+side*w*.53,y+columnHeight+.02,z-d*.54],[x+side*w*.53,y+columnHeight+.02,z+d*.54],.13,STEEL,{material:21});
    }
    b.beam(id+"-ridge",[x,y+columnHeight+.86,z-d*.55],[x,y+columnHeight+.86,z+d*.55],.23,[.29,.34,.28],{material:22});
    if (purpose==="elephant") {
      b.part(id+"-feed-bed",x,y+.36,z-d*.28,w*.42,.54,1.9,WOOD,{material:26});
      for (var k=0; k<5; k++) b.ball(id+"-browse-"+k,x+(k-2)*.89,y+.70,z-d*.28,.62,.22,.65,[.43,.46,.22],{material:4,solid:false});
    }
  }
  function reed(b,id,x,z,count) {
    var y=floor(x,z);
    for (var i=0; i<count; i++) {
      var angle=i*2.399+.68, cx=Math.cos(angle)*.24, cz=Math.sin(angle)*.24, h=.42+.81*Math.sin(i*1.63+2)**2;
      b.triangle(id+"-blade-"+i,[[x+cx-.067,y-.06,z+cz],[x+cx+.067,y-.06,z+cz],[x+cx*2.4,y+h,z+cz*2.4]],
        i%2?[.38,.43,.23]:[.49,.50,.25],{material:4,solid:false,glyph:";"});
    }
  }
  function entrance(b) {
    shelter(b,"entrance-canopy",-2711,-865,12,5,"visitors");
    var y=floor(-2711,-865);
    var directoryY=floor(-2717.6,-861.25);
    b.part("entrance-directory",-2717.6,directoryY+1.31,-861.25,.22,1.85,2.28,[.29,.42,.34],{material:21});
    b.part("entrance-fascia",-2711,y+3.99,-861.57,10.5,.97,.16,[.21,.31,.25],{material:26,glyph:"-"});
    b.text("entrance-title","QING CAPE ZOO",-2711,y+4.01,-861.40,"ivory",.57);
    var x=-2704,z=-872,base=floor(x,z);
    b.part("ticket-sill",x,base+.18,z,6.1,.42,4.4,STONE,{material:24});
    b.part("ticket-rear-wall",x,base+1.74,z-2,5.9,3.05,.17,WOOD,{material:26});
    for (var side of [-1,1]) {
      b.part("ticket-side-"+side,x+side*2.80,base+1.72,z,.22,3.1,4.1,WOOD,{material:26});
      b.part("ticket-front-jamb-"+side,x+side*2.23,base+1.83,z+2.03,1.14,3.04,.16,WOOD,{material:26});
    }
    b.part("ticket-counter",x,base+1.13,z+2.12,3.42,.15,.54,STONE,{material:26});
    b.part("ticket-pane",x,base+1.97,z+1.98,3.40,1.57,.053,GLASS,{material:16,glyph:"["});
    b.part("ticket-roof",x,base+3.46,z,6.80,.24,5.35,[.33,.40,.32],{material:22,pitch:.08,glyph:"/"});
    b.part("ticket-sign-board",x,base+3.14,z+2.59,3.83,.54,.15,[.21,.29,.23],{material:26});
    b.text("ticket-title","INFORMATION",x,base+3.14,z+2.74,"ivory",.25);
    for (var p of [[-2722,-867],[-2695,-874]]) W.tree(b,"entrance-tree-"+p[0],p[0],p[1],8.0,false);
  }
  function deerHabitat(b) {
    var gate=DEER_GATE,west=gate.x-gate.width*.5,east=gate.x+gate.width*.5;
    fence(b,"slope-fence",[[west,gate.z],[-2748.2,gate.z],[-2748.2,-916.8],[-2731,-919.2],
      [-2704.3,-916.2],[-2704.3,gate.z],[east,gate.z]],2.20,false);
    deck(b,DEER_SPUR);
    deck(b,DEER_VERGE);
    for (var side of [-1,1]) {
      var x=gate.x+side*(gate.width*.5+.07);
      b.part("gate-brick-foot-"+side,x,gate.y-.25,gate.z,.53,1.08,1.02,STONE,{material:41,wx:.46,wy:.22});
      b.part("gate-post-"+side,x,gate.y+1.37,gate.z,.23,2.82,.29,STEEL,{material:21,glyph:"|"});
      b.part("gate-wheel-track-"+side,x+side*1.13,gate.y+.056,gate.z,.09,.12,2.28,STEEL,{yaw:Math.PI/2,material:21,solid:false});
    }
    b.beam("gate-header",[west-.24,gate.y+2.85,gate.z],[east+.24,gate.y+2.85,gate.z],.143,STEEL,{material:21});
    b.part("slope-name-board",gate.x,gate.y+2.96,gate.z+.10,2.32,.39,.12,[.39,.35,.24],{material:26});
    b.text("slope-name","DEER HILL",gate.x,gate.y+2.96,gate.z+.18,"ivory",.214);
    shelter(b,"browse-shelter",-2739.4,-908.1,7.8,6.4,"deer");
    var troughX=-2719,troughZ=-908,base=floor(troughX,troughZ);
    b.part("water-trough",troughX,base+.42,troughZ,2.21,.85,.94,[.41,.39,.33],{material:26});
    b.part("water-basin",troughX,base+.857,troughZ,1.99,.022,.73,[.40,.50,.45],{material:3,solid:false});
    for (var p of [[-2744,-901,6.8],[-2708,-912,8.05],[-2711,-894.35,5.9]]) W.tree(b,"browse-tree-"+p[0],...p,false);
    for (var j=0; j<18; j++) {
      var zig=Math.cos(j*1.28)*1.53, xx=-2723+zig*1.3,zz=-914+j*1.08;
      reed(b,"slope-grass-"+j,xx,zz,5);
    }
  }
  function deerApron(b) {
    var deckTint=[.47,.42,.34],lip=[.32,.37,.34],cream=[.76,.71,.56],ink=[.15,.22,.19],teal=[.25,.40,.35];
    function part(id,u,v,h,w,t,d,tint,opt) {
      var p=apron(u,v,WALK_LEVEL+h);
      b.part(id,...p,w,t,d,tint,Object.assign({yaw:apronYaw,material:26},opt));
    }
    function beam(id,u,v,h,uu,vv,hh,width,tint,opt) {
      b.beam(id,apron(u,v,WALK_LEVEL+h),apron(uu,vv,WALK_LEVEL+hh),width,tint,opt);
    }
    part("stamp-deck",6.75,2.02,-.134,19.20,.268,23.94,deckTint,{wx:.52,wy:1.61});
    part("patrol-lane",8.805,22.71,-.144,4.23,.288,18.03,deckTint,{wx:.61,wy:1.48});
    part("patrol-base",8.95,29.73,-.170,9.14,.34,9.56,deckTint,{wx:.62});
    for (var u of [3.1,7.4,12.0,15.6]) for(var v of [-9.12,-1.1,7.67,13.3]) {
      var p=apron(u,v),y=floor(p[0],p[2])-.26,h=WALK_LEVEL-y;
      if (h>.21) b.cylinder("deck-pile-"+u+"-"+v,p[0],y+h*.5,p[2],.162,h,.162,lip,{material:21});
    }
    for (var j=0;j<=10;j++) {
      var v=-9.45+j*2.25;
      part("east-upright-"+j,16.08,v,.58,.108,1.18,.108,lip,{material:21});
    }
    for (var h of [.19,.56,1.09]) beam("east-rail-"+h,16.08,-9.45,h,16.08,13.52,h,.083,lip,{material:21});
    for (var u of [2.86,7.5,11.9,16.05]) part("return-upright-"+u,u,-9.43,.55,.112,1.11,.112,lip,{material:21});
    for (var h of [.17,.66,1.05]) beam("return-rail-"+h,2.86,-9.43,h,16.1,-9.43,h,.084,lip,{material:21});
    for (var u of [6.67,10.95]) for(var v of [14.04,19.2,24.2,28.2]) part("patrol-lane-post-"+u+"-"+v,u,v,.51,.092,1.01,.09,lip,{material:21});
    for (var u of [6.67,10.95]) beam("patrol-lane-rail-"+u,u,14.02,.95,u,29.12,.95,.067,lip,{material:21});
    for (var v of [14.2,19.6,24.7,29.9,33.47]) for(var u of [7.0,10.69]) {
      var p=apron(u,v),ground=floor(p[0],p[2])-.20,high=WALK_LEVEL-ground;
      if (high>.20) b.cylinder("patrol-pile-"+u+"-"+v,p[0],ground+high*.5,p[2],.150,high,.150,lip,{material:21});
    }

    // The press has its supports on the island next to the queue.
    part("stamp-stone-sill",9.69,1.41,.083,1.07,.165,1.63,cream,{material:41});
    part("stamp-press-base",9.68,1.41,.65,.91,1.09,1.34,teal,{material:21});
    part("stamp-shelf",8.99,1.40,1.075,1.68,.115,.97,cream,{material:41});
    part("stamp-chute",8.92,1.79,1.07,1.42,.105,.215,lip,{material:21});
    part("stamp-housing",9.67,1.42,1.41,.86,.67,.83,ink,{material:21});
    for(var v of [-.48,3.00]) part("kiosk-column-"+v,9.68,v,1.82,.177,3.64,.18,teal);
    part("kiosk-roof",8.88,1.26,3.58,4.62,.205,4.83,[.45,.38,.28],{material:22,roll:-.085,glyph:"/"});
    part("kiosk-fascia",8.86,-1.23,3.316,3.68,.51,.165,teal);
    var title=apron(8.85,-1.325,WALK_LEVEL+3.32);
    b.text("kiosk-title","TRAIL STAMP",...title,"ivory",.226,{yaw:apronYaw+Math.PI});
    for(var i=0;i<3;i++) part("lane-marker-"+i,7.43,-.80-i*1.33,.006,.75,.011,.16,cream,{material:21,solid:false,glyph:"-"});

    part("patrol-kiosk-rear",8.9,33.92,1.40,6.74,2.8,.22,teal);
    for(var side of [-1,1]){
      part("patrol-porch-post-"+side,8.90+side*3.14,29.08,1.54,.182,3.05,.188,lip);
      part("patrol-side-"+side,8.9+side*3.20,32.62,1.43,.162,2.85,2.64,ink);
      part("patrol-window-"+side,8.9+side*1.91,33.75,1.76,1.59,1.10,.13,[.53,.61,.58],{material:16,glyph:"["});
    }
    part("patrol-roof",8.9,31.49,3.17,7.23,.21,6.15,[.29,.39,.38],{material:22,pitch:.055,glyph:"/"});
    part("patrol-fascia",8.9,28.36,2.83,5.29,.46,.114,ink);
    var post=apron(8.9,28.288,WALK_LEVEL+2.842);
    b.text("patrol-title","PARK POLICE",...post,"ivory",.212,{yaw:apronYaw+Math.PI});
    part("patrol-beacon",8.9,29.17,3.40,.48,.181,.31,[.30,.54,.69],{material:6,emission:.54,glyph:"*"});
    for(var i=0;i<2;i++){
      var v=9.26+i*2.15;
      part("wait-seat-"+i,4.14,v,.53,2.04,.112,.494,cream);
      part("wait-seat-back-"+i,4.14,v+.18,.85,2.09,.50,.075,teal);
      for(var side of [-1,1]) part("wait-seat-leg-"+i+"-"+side,4.14+side*.76,v,.268,.09,.51,.23,lip,{material:21});
    }
  }
  function authorGroves(b,visit) {
    return Streets.blockRelief(b,"qing-cape-groves",function(out){
      W.authorForest(out,PUBLIC.concat(WILD_CLEARANCE,[{points:foothill.access,width:4.68}]),function(x,z) {
        return (x>=-3043&&x<=-2687&&z>=-1200&&z<=-843)||village.occupied(x,z)||foothill.occupied(x,z);
      });
    },visit);
  }
  function author(b) {
    W.authorTerrain(b);
    authorGroves(b);
    village.author(b);
    foothill.author(b);
    b.site("qing-cape-trails","青岬步道与渡溪桥",0,0,"从既有湖畔公园边缘走过环城高架，沿观景步道跨溪上山",function(b) {
      for (var route of PUBLIC) deck(b,route);
      deck(b,SERVICE);
      entrance(b);
      shelter(b,"highland-rest",-3253,-1359,6.5,6,"visitors");
    },{kind:"trail"});
    b.site("qing-cape-elephants","青岬野生动物园 · 象谷",0,0,"具有浅水泥浴、遮阴棚、取食台和独立饲养员通道的起伏象谷",function(b) {
      fence(b,"elephant-north",ELEPHANT_FENCE,3.45,false);
      fence(b,"elephant-south",ELEPHANT_SOUTH,3.45,false);
      fence(b,"service-barrier",SERVICE_FENCE,2.74,false);
      shelter(b,"browse-shade",-2987,-1015,18,13,"elephant");
      shelter(b,"keeper-station",-2854,-987,7.9,7.8,"service");
      var gateY=floor(ELEPHANT_GATE.x,ELEPHANT_GATE.z);
      b.beam("gate-overhead",[-2860,gateY+4.65,-1030.2],[-2860,gateY+4.65,-1015.8],.19,STEEL,{material:21});
      b.part("keeper-feed-crate",-2845.1,floor(-2845.1,-999.4)+.44,-999.4,1.58,.94,1.03,WOOD,{material:26});
      b.part("keeper-feed-crate-lid",-2845.1,floor(-2845.1,-999.4)+.95,-999.4,1.64,.12,1.09,[.59,.48,.30],{material:26});
      [[-2955,-1080,10.8],[-2994,-1048,13.8],[-2982,-1088,12.2],[-2947,-986,11.0],[-3013,-1027,11.1],[-2900,-1090,9.4]].forEach(function(p,i) { W.tree(b,"elephant-shade-"+i,p[0],p[1],p[2],false); });
      var pool=W.POOLS.elephant;
      for (var i=0; i<12; i++) {
        var angle=i*.41, x=pool.x+Math.cos(angle)*pool.rx*1.08, z=pool.z+Math.sin(angle)*pool.rz*1.14;
        reed(b,"bath-sedge-"+i,x,z,5);
      }
    },{kind:"habitat"});
    b.site("qing-cape-crocodiles","青岬野生动物园 · 鳄池",0,0,"带浅滩、晒背沙洲、芦苇带和高位安全玻璃的半水栖园地",function(b) {
      fence(b,"croc-shore",CROC_FENCE.slice(0,6),2.62,false);
      fence(b,"croc-viewing-glass",CROC_FENCE.slice(5,7),2.45,true);
      fence(b,"croc-west",CROC_FENCE.slice(6),2.62,false);
      shelter(b,"croc-shade",-2718,-1167,9.4,7.2,"crocodile");
      [[-2784,-1157,8.3],[-2729,-1171,7.6],[-2709,-1124,7.1],[-2761,-1171,9.1]].forEach(function(p,i){W.tree(b,"croc-tree-"+i,p[0],p[1],p[2],false);});
      var pool=W.POOLS.crocodile;
      for (var i=0; i<26; i++) {
        var angle=.21*i+1.42, x=pool.x+Math.cos(angle)*pool.rx*(.88+i%4*.066), z=pool.z+Math.sin(angle)*pool.rz*(.92+i%3*.075);
        if (i<9&&i%3===2) continue;
        reed(b,"croc-reeds-"+i,x,z,7);
      }
      var y=floor(-2772,-1109);
      b.beam("bank-fallen-trunk",[-2780,y-.21,-1112],[-2771,y+.14,-1114],.48,WOOD,{material:26,glyph:"-"});
    },{kind:"habitat"});
    b.site("qing-cape-deer-slope","青岬野生动物园 · 鹿坡",0,0,"山坡围场有水槽、树荫、栏外步道和接到主步道的后勤坡道",function(b){deerHabitat(b);},{kind:"habitat"});
    b.site("qing-cape-lake-stamp","湖畔公园 · 步道盖章亭",0,0,"园门外的木平台有盖章机、休息凳和从便民警务点过来的骑行支道",function(b){deerApron(b);},{kind:"park"});
    Capybaras.author(b,deck);
  }

  function camera(id,name,x,z,y,yaw,pitch) { return {id:id,name:name,x:x,z:z,y:y,yaw:yaw,pitch:pitch}; }
  function deckHeight(route,x,z) {
    return route.points.reduce(function(best,p) {
      return Math.hypot(p[0]-x,p[2]-z)<Math.hypot(best[0]-x,best[2]-z)?p:best;
    })[1];
  }
  var SPAWNS=[
    camera("qing-cape-aerial","青岬山谷 · 双峰与溪谷",-2949,-1171,132,-.64,-.24),
    camera("qing-cape-bridge","青岬山谷 · 溪桥",-3123,-1256,deckHeight(RIDGE,-3123,-1256)+2.25,-1.31,-.115),
    camera("qing-cape-deer","青岬山谷 · 林缘鹿群",-3075,-1297,floor(-3075,-1297)+4.1,.21,.13),
    camera("qing-cape-zoo-gate","青岬动物园 · 湖畔入口",-2698,-848,deckHeight(APPROACH,-2698,-848)+2.25,-.72,.015),
    camera("qing-cape-elephants","青岬动物园 · 象谷观台",-2828,-1023,14.8,-1.65,-.16),
    camera("qing-cape-elephant-close","青岬动物园 · 泥浴近景",-2926,-1047,10.65,-1.36,-.13),
    camera("qing-cape-crocodiles","青岬动物园 · 鳄池浅滩",-2738,-1098,13.50,.14,-.28)
  ];
  var AMBIENT=[
    {id:"qing-cape-stream",kind:"water",x:-3134,y:18,z:-1256,radius:90,gain:.47},
    {id:"qing-cape-forest",kind:"birds",x:-3110,y:46,z:-1390,radius:270,gain:.43},
    {id:"qing-cape-pond",kind:"birds",x:-2741,y:13,z:-1135,radius:85,gain:.34}
  ];
  for (var [id,name,p,yaw,pitch] of [
    ["qing-deer-slope","青岬动物园 · 鹿坡门",[-2730.7,DEER_GATE.y+1.9,-883.75],-.018,-.105],
    ["qing-deer-exit","青岬动物园 · 出园雨棚",[-2703.35,3.55,-850.8],-.57,-.12],
    ["qing-deer-stamp","湖畔公园 · 鹿群盖章亭",apron(13.0,-4.85,WALK_LEVEL+1.97),-3.06,-.10],
    ["qing-deer-police","湖畔公园 · 巡逻车道",apron(5.25,15.1,WALK_LEVEL+3.7),2.08,-.22]
  ]) SPAWNS.push(camera(id,name,p[0],p[2],p[1],yaw,pitch));
  SPAWNS.push(...Capybaras.SPAWNS,...village.spawns,...foothill.spawns);
  return Object.freeze({DISTRICTS:DISTRICTS,SPAWNS:SPAWNS,WALKS:WALKS,AMBIENT:AMBIENT,author:author,authorGroves:authorGroves,
    PASSAGES:Capybaras.PASSAGES.concat(village.passages,foothill.passages),
    ELEPHANT_GATE:ELEPHANT_GATE,PATHS:PUBLIC,SERVICE:SERVICE,DEER_SITE:DEER_SITE});
});
