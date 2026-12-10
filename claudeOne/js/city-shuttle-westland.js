/* 青岬山谷. Coordinates and elevations are in city metres. */
(function(root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.CityShuttleWestland = api;
})(typeof window !== "undefined" ? window : globalThis, function() {
  "use strict";

  var BOUNDS = [-3568, -2552, -1888, -738];
  var POOLS = Object.freeze({
    elephant: {x:-2918, z:-1060, rx:25, rz:19, level:7.65, depth:1.7},
    crocodile: {x:-2746, z:-1134, rx:34, rz:23, level:7.30, depth:2.1},
    capybara: {x:-2782, z:-1024, rx:14, rz:11.7, level:8.13, depth:1.91, bank:.99}
  });
  var CREEK = [
    [-3250,-1832,92], [-3272,-1720,76], [-3226,-1564,54], [-3170,-1452,35],
    [-3143,-1340,23], [-3134,-1217,15], [-3155,-1084,9], [-3175,-967,4.3], [-3139,-853,.5], [-3128,-758,-.95]
  ];
  var ROCK = [.35,.34,.30], FOREST = [.21,.35,.23], MEADOW = [.32,.44,.26], RIVERBED = [.33,.32,.25];
  var FOOTHILL=Object.freeze({north:-1076,south:-950,shelves:Object.freeze([
    Object.freeze({id:"lower",west:-2650,east:-2629,y:1.58,x:-2638.2}),
    Object.freeze({id:"middle",west:-2670,east:-2650,y:3.85,x:-2658.2}),
    Object.freeze({id:"upper",west:-2690,east:-2670,y:6.42,x:-2678.5})
  ])});

  function smooth(a, b, value) {
    var t = Math.min(1, Math.max(0, (value - a) / (b - a)));
    return t*t*(3-2*t);
  }
  function mix(a, b, t) { return a + (b-a)*t; }
  function colorBetween(a, b, t) { return a.map(function(value, i) { return mix(value, b[i], t); }); }
  function lobe(x,z,cx,cz,rx,rz,h,lean) {
    var u = (x-cx+(z-cz)*lean)/rx, v = (z-cz)/rz;
    return h*Math.exp(-(u*u+v*v));
  }
  function streamAt(z) {
    for (var i=1; i<CREEK.length; i++) {
      var a=CREEK[i-1], b=CREEK[i];
      if (z<a[1] || z>b[1]) continue;
      var t=(z-a[1])/(b[1]-a[1]);
      return {x:mix(a[0],b[0],t),level:mix(a[2],b[2],t)};
    }
    return null;
  }
  function poolDistance(pool,x,z) {
    var u=(x-pool.x)/pool.rx, v=(z-pool.z)/pool.rz, angle=Math.atan2(v,u);
    var shoreline=1+.08*Math.cos(angle*3+.9)+.04*Math.sin(angle*5-.4);
    return Math.hypot(u,v)/shoreline;
  }
  function surveyedHeight(x,z) {
    var north = lobe(x,z,-3354,-1682,142,232,211,.17);
    var west = lobe(x,z,-3377,-1337,129,262,143,-.23);
    var east = lobe(x,z,-3052,-1537,152,200,137,.32);
    var south = lobe(x,z,-3296,-1025,147,158,62,.24);
    var ledges = (Math.sin(x*.041+z*.019)*3.7+Math.sin(x*.017-z*.042)*3.2);
    var h = Math.max(north,west,east,south)*.79+(north+west+east+south)*.21;
    h += ledges*smooth(10,55,h)+Math.sin(x*.024+z*.019)*1.4;
    var valley = Math.hypot((x+2876)/248,(z+1050)/249);
    var valleyFloor=9.45+(-2860-x)*.003+(z+1020)*.002+Math.sin(x*.051+z*.024)*.42;
    h = mix(valleyFloor,h,smooth(.67,1.12,valley));

    var shore = smooth(-3568,-3439,x)*smooth(-1888,-1768,z)*(1-smooth(-889,-738,z));
    var apron = 1-smooth(-2690,-2595,x);
    h = mix(-2.75,h,shore*apron);
    // The east bank joins the existing ground at -0.10 without covering its road deck.
    h = mix(h,-.12,smooth(-2680,-2584,x));
    var river=streamAt(z);
    if (river) {
      var creekDistance=Math.abs(x-river.x);
      var bed=river.level-1.55+Math.min(1.7,creekDistance*.038);
      var bank=river.level+.45+Math.max(0,creekDistance-14)*.47;
      var cut=mix(bed,bank,smooth(9,31,creekDistance));
      h = mix(cut,h,smooth(27,112,creekDistance));
    }
    for (var pool of Object.values(POOLS)) {
      var shoreDistance=poolDistance(pool,x,z);
      var bottom=pool.level-pool.depth+pool.depth*.55*shoreDistance*shoreDistance;
      var bank=pool.bank||1.35;
      if (shoreDistance<bank) h=mix(bottom,h,smooth(.62,bank,shoreDistance));
    }
    h+=lobe(x,z,-2702,-1134,16,35,1.20,0);
    return h;
  }
  function axis(intervals) {
    var values = [intervals[0][0]];
    for (var interval of intervals) {
      var count=Math.ceil((interval[1]-interval[0])/interval[2]);
      for (var i=1; i<=count; i++) values.push(mix(interval[0],interval[1],i/count));
    }
    return values;
  }
  var EAST = axis([[-3076,-2696,10],[-2696,-2552,18]]);
  var Z = axis([[-1888,-1256,27],[-1256,-889,10],[-889,-738,18]]);
  function crossSection(z) {
    var water=streamAt(Math.min(CREEK.at(-1)[1],Math.max(CREEK[0][1],z)));
    var xs=[], west=water.x-42, east=water.x+42;
    for (var i=0; i<15; i++) xs.push(mix(BOUNDS[0],west,i/15));
    for (var offset of [-42,-31,-23,-16,-11,-7,0,7,11,16,23,31,42]) xs.push(water.x+offset);
    for (var i=1; i<5; i++) xs.push(mix(east,EAST[0],i/5));
    return xs.concat(EAST);
  }
  var grid = Z.map(function(z) {
    return crossSection(z).map(function(x) { return [x,surveyedHeight(x,z),z]; });
  });

  function cell(values,v) {
    var lo=0, hi=values.length-1;
    while (hi-lo>1) {
      var mid=(lo+hi)>>1;
      if (v<values[mid]) hi=mid; else lo=mid;
    }
    return lo;
  }
  function valleyHeight(x,z) {
    var j=cell(Z,z), top=grid[j], bottom=grid[j+1], v=(z-Z[j])/(Z[j+1]-Z[j]);
    var lo=0, hi=top.length-1;
    while (hi-lo>1) {
      var mid=(lo+hi)>>1;
      if (x<mix(top[mid][0],bottom[mid][0],v)) hi=mid; else lo=mid;
    }
    return cellHeight(top[lo],top[hi],bottom[lo],bottom[hi],v,x);
  }
  function cellHeight(a,b,c,d,v,x) {
    if (x<=mix(b[0],c[0],v)) {
      var u=(x-mix(a[0],c[0],v))/(b[0]-a[0]);
      return a[1]+(b[1]-a[1])*u+(c[1]-a[1])*v;
    }
    var u=(mix(b[0],d[0],v)-x)/(d[0]-c[0]);
    return d[1]+(c[1]-d[1])*u+(b[1]-d[1])*(1-v);
  }
  // Add ditch and shoreline detail within these cells. The outer edges keep the elevations of
  // the surrounding mesh, so the new bank is continuous with the rest of the valley.
  var BANK={left:cell(grid[0].map(function(p){return p[0];}),-2805),
    right:cell(grid[0].map(function(p){return p[0];}),-2759)+1,front:cell(Z,-1042),back:cell(Z,-1006)+1};
  function halfSteps(values) {
    return values.flatMap(function(v,i){return i+1<values.length?[v,(v+values[i+1])*.5]:[v];});
  }
  var BANK_X=halfSteps(grid[0].slice(BANK.left,BANK.right+1).map(function(p){return p[0];}));
  var BANK_Z=halfSteps(Z.slice(BANK.front,BANK.back+1));
  var bankGrid=BANK_Z.map(function(z,j){return BANK_X.map(function(x,i){
    var edge=i===0||j===0||i===BANK_X.length-1||j===BANK_Z.length-1;
    return [x,edge?valleyHeight(x,z):surveyedHeight(x,z),z];
  });});
  // Cut only the east-bank cells around the new streets; keep the original mesh at every outer edge.
  var CUT={left:cell(grid[0].map(function(p){return p[0];}),-2696),
    right:cell(grid[0].map(function(p){return p[0];}),-2624),front:cell(Z,-1098),back:cell(Z,-930)+1};
  var CUT_X=axis([[-2696,-2670,2.6],[-2670,-2650,2],[-2650,-2624,2.6]]);
  var CUT_Z=halfSteps(Z.slice(CUT.front,CUT.back+1));
  var cutGrid=CUT_Z.map(function(z,j){return CUT_X.map(function(x,i){
    var natural=valleyHeight(x,z),edge=i===0||j===0||i===CUT_X.length-1||j===CUT_Z.length-1;
    if(edge)return [x,natural,z];
    var shelf=FOOTHILL.shelves.find(function(row){return x>=row.west&&x<=row.east;});
    var setback=smooth(-2695,-2689,x)*(1-smooth(-2629,-2624,x));
    var ends=smooth(CUT_Z[0],-1086,z)*(1-smooth(-942,CUT_Z.at(-1),z));
    var y=shelf?mix(natural,Math.min(natural,shelf.y-.52),setback*ends):natural;
    return [x,y,z];
  });});
  function heightAt(x,z) {
    if (x>BOUNDS[1]) return -.10;
    if (x<BOUNDS[0] || z<BOUNDS[2] || z>BOUNDS[3]) return x>=-2650?-.10:-2.75;
    if(x>=CUT_X[0]&&x<=CUT_X.at(-1)&&z>=CUT_Z[0]&&z<=CUT_Z.at(-1)){
      var i=cell(CUT_X,x),j=cell(CUT_Z,z),v=(z-CUT_Z[j])/(CUT_Z[j+1]-CUT_Z[j]);
      return cellHeight(cutGrid[j][i],cutGrid[j][i+1],cutGrid[j+1][i],cutGrid[j+1][i+1],v,x);
    }
    if(x>=BANK_X[0]&&x<=BANK_X.at(-1)&&z>=BANK_Z[0]&&z<=BANK_Z.at(-1)){
      var i=cell(BANK_X,x),j=cell(BANK_Z,z),v=(z-BANK_Z[j])/(BANK_Z[j+1]-BANK_Z[j]);
      return cellHeight(bankGrid[j][i],bankGrid[j][i+1],bankGrid[j+1][i],bankGrid[j+1][i+1],v,x);
    }
    return valleyHeight(x,z);
  }
  function groundTint(triangle) {
    var a=triangle[0], b=triangle[1], c=triangle[2];
    var ux=b[0]-a[0], uy=b[1]-a[1], uz=b[2]-a[2], vx=c[0]-a[0], vy=c[1]-a[1], vz=c[2]-a[2];
    var ny=uz*vx-ux*vz;
    var slope=ny/Math.hypot(uy*vz-uz*vy,ny,ux*vy-uy*vx);
    var x=(a[0]+b[0]+c[0])/3, z=(a[2]+b[2]+c[2])/3, y=(a[1]+b[1]+c[1])/3;
    var grain=(Math.sin(x*.013+z*.018)+Math.cos(x*.024-z*.014))*.16+.46;
    var green=colorBetween(FOREST,MEADOW,grain);
    var stone=smooth(.17,.68,1-slope)*.80;
    var creek=streamAt(z);
    var wet=1-smooth(-.5,2.1,y);
    if (creek) wet=Math.max(wet,(1-smooth(8,27,Math.abs(x-creek.x)))*(1-smooth(.4,3,y-creek.level)));
    var capy=POOLS.capybara,mud=(1-smooth(.78,1.11,poolDistance(capy,x,z)))*
      (1-smooth(capy.level+.12,capy.level+1.2,y));
    return colorBetween(colorBetween(colorBetween(green,ROCK,stone),RIVERBED,wet*.78),[.392,.355,.238],mud*.86);
  }
  function authorTerrain(b) {
    b.site("qing-cape-terrain","青岬山谷 · 双峰与溪床",0,0,"连接旧城区西岸的连续坡地，溪沟切过岩脊，园地和动物的脚下共用同一片地表",function(b) {
      function groundCell(id,a,n,s,d){
        var west=[a,s,n],east=[n,s,d];
        b.triangle(id+"a",west,groundTint(west),{material:7});
        b.triangle(id+"b",east,groundTint(east),{material:7});
      }
      for (var j=0; j<Z.length-1; j++) {
        for (var i=0; i<grid[j].length-1; i++) {
          if(i>=BANK.left&&i<BANK.right&&j>=BANK.front&&j<BANK.back)continue;
          if(i>=CUT.left&&i<CUT.right&&j>=CUT.front&&j<CUT.back)continue;
          var a=grid[j][i], n=grid[j][i+1], s=grid[j+1][i], d=grid[j+1][i+1];
          if (Math.max(a[1],n[1],s[1],d[1]) < -2.45) continue;
          groundCell("ground-"+j+"-"+i,a,n,s,d);
        }
      }
      for(var j=0;j<BANK_Z.length-1;j++)for(var i=0;i<BANK_X.length-1;i++){
        groundCell("capybara-bank-"+j+"-"+i,bankGrid[j][i],bankGrid[j][i+1],bankGrid[j+1][i],bankGrid[j+1][i+1]);
      }
      for(var j=0;j<CUT_Z.length-1;j++)for(var i=0;i<CUT_X.length-1;i++){
        groundCell("foothill-cut-"+j+"-"+i,cutGrid[j][i],cutGrid[j][i+1],cutGrid[j+1][i],cutGrid[j+1][i+1]);
      }
      var head=CREEK[0][1], mouth=CREEK.at(-1)[1];
      var reaches=[head].concat(Z.filter(function(z) { return z>head&&z<mouth; }),mouth);
      for (var i=1; i<reaches.length; i++) {
        var az=reaches[i-1], cz=reaches[i], a=streamAt(az), c=streamAt(cz), offset=24, id="creek-"+i;
        var a0=[a.x-offset,a.level,az], a1=[a.x+offset,a.level,az];
        var c0=[c.x-offset,c.level,cz], c1=[c.x+offset,c.level,cz];
        var water={material:3,glyph:"~",solid:false};
        b.triangle(id+"a",[a0,c0,a1],[.105,.27,.28],water);
        b.triangle(id+"b",[a1,c0,c1],[.105,.27,.28],water);
      }
      for (var name of Object.keys(POOLS)) {
        var pool=POOLS[name];
        var waterTint=name==="elephant"?[.16,.29,.27]:name==="capybara"?[.15,.275,.229]:[.10,.24,.21];
        b.cylinder(name+"-water",pool.x,pool.level-.045,pool.z,pool.rx*1.27,.09,pool.rz*1.27,
          waterTint,{material:3,detail:name==="capybara"?2:0,solid:false});
      }
    },{kind:"terrain",bounds:BOUNDS});
  }

  function distanceToLine(x,z,points) {
    var best=Infinity;
    for (var i=1; i<points.length; i++) {
      var a=points[i-1], b=points[i], dx=b[0]-a[0], dz=b[2]-a[2];
      var t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz)));
      best=Math.min(best,Math.hypot(x-a[0]-dx*t,z-a[2]-dz*t));
    }
    return best;
  }
  function tree(b,id,x,z,size,pine) {
    var y=heightAt(x,z)-.08, h=size, w=h*(pine?.24:.34);
    var bark=[.29,.22,.15], green=pine?[.14,.27,.20]:[.23,.37,.23];
    var branches=[[0,0,0,.28,h*.72,-.16,h*.084],[.15,h*.42,-.05,-w*.67,h*.79,-w*.21,h*.043]];
    if (!pine) branches.push([.19,h*.48,-.08,w*.57,h*.83,w*.32,h*.049]);
    var crowns=pine?[[0,h*.52,0,w*1.21,h*.17,w],[-w*.19,h*.68,-w*.11,w,h*.18,w*.83],
      [.25,h*.82,w*.14,w*.71,h*.17,w*.65],[0,h*.94,0,w*.44,h*.14,w*.42]]:
      [[-.51,h*.82,0,w,h*.30,w*.89],[w*.64,h*.73,w*.38,w*.72,h*.24,w*.64],[-w*.56,h*.69,-w*.33,w*.67,h*.24,w*.61]];
    b.tree(id,x,z,branches,crowns,green,y,pine?7:6);
    b.cylinder(id+"-root-flare",x,y+.10,z,h*.065,.42,h*.059,bark,{parameter:.52,material:21,glyph:"|"});
  }
  var GROVES = [
    [-3340,-1746,98,120,24,true], [-3396,-1550,73,141,19,true], [-3324,-1420,91,112,24,true],
    [-3094,-1652,117,133,26,true], [-3017,-1478,118,91,23,false], [-3240,-1288,99,83,22,false],
    [-3315,-1136,113,117,23,false], [-3234,-1002,87,83,20,false], [-3045,-1169,70,46,18,false],
    [-2966,-1285,94,79,21,false], [-2790,-1228,88,40,18,false], [-3049,-939,80,37,13,false],
    [-2740,-966,27,58,11,false], [-3068,-817,58,29,10,false]
  ];
  function authorForest(b, paths, occupied) {
    b.site("qing-cape-groves","青岬山谷 · 岩地与林缘",0,0,"山脊松林、溪边落叶树和受遮蔽的低矮灌木为野生动物留下连续通路",function(b) {
      var grown=[];
      function canGrow(x,z,y) {
        var river=streamAt(z);
        return y>=1.8&&(!river||Math.abs(river.x-x)>=17)&&!occupied(x,z)&&
          !paths.some(function(path) { return distanceToLine(x,z,path.points)<path.width*.5+4.1; });
      }
      GROVES.forEach(function(grove,group) {
        for (var i=0; i<grove[4]; i++) {
          var r=Math.sqrt((i+.4)/grove[4]), theta=i*2.399963+group*.71;
          var x=grove[0]+r*grove[2]*Math.cos(theta), z=grove[1]+r*grove[3]*Math.sin(theta);
          var y=heightAt(x,z);
          if (!canGrow(x,z,y)) continue;
          var height=(grove[5]?12.8:9.2)+4.5*Math.sin(i*4.7+group*3.2)**2;
          tree(b,"grove-"+group+"-"+i,x,z,height,grove[5]);
          grown.push([x,z]);
        }
        for (var i=0; i<grove[4]*2; i++) {
          var r=Math.sqrt((i+.38)/(grove[4]*2)), theta=i*2.399963+group*.68+1.9;
          var x=grove[0]+r*grove[2]*1.28*Math.cos(theta), z=grove[1]+r*grove[3]*1.2*Math.sin(theta);
          var y=heightAt(x,z), age=.36+.64*Math.sin(i*3.37+group)**2;
          if (!canGrow(x,z,y)||grown.some(function(p) { return (p[0]-x)**2+(p[1]-z)**2<34; })) continue;
          var h=5.7+age*6.9, id="young-"+group+"-"+i, pine=grove[5];
          var canopy=colorBetween(pine?[.13,.25,.18]:[.20,.34,.22],[.34,.43,.26],age*.49);
          var leaves={material:4,detail:pine?7:6,yaw:theta%(Math.PI*2),solid:false};
          b.cylinder(id+"-trunk",x,y+h*.29,z,h*.033,h*.62,h*.030,[.29,.23,.16],{parameter:.63,material:21,glyph:"|"});
          b.ball(id+"-canopy",x+.21,y+h*.73,z,h*(pine?.18:.28),h*.28,h*(pine?.17:.25),canopy,leaves);
          b.ball(id+"-bough",x+h*.17,y+h*.60,z-h*.089,h*.19,h*(pine?.12:.19),h*.18,canopy,leaves);
          grown.push([x,z]);
        }
      });
      [[-3378,-1670,9.5,2.4,4.6],[-3331,-1558,6,3.2,3],[-3183,-1599,5.2,2.2,3.9],
        [-3050,-1452,4.3,2.3,3.2],[-3215,-1322,6.7,3.6,4.8],[-3097,-1277,3.7,1.3,2.4],
        [-3217,-1144,7.2,3.6,5.4],[-3245,-1073,4.2,2.8,4.6],[-3144,-963,3.1,1.6,2.7],
        [-3041,-971,4.3,1.6,3.7],[-3063,-912,4.9,1.6,2.5],[-2973,-1292,4.4,2.2,3.0]].forEach(function(r,i) {
        var y=heightAt(r[0],r[1]);
        b.ball("rock-"+i,r[0],y+r[3]*.23,r[1],r[2],r[3],r[4],ROCK,{material:7,yaw:i*.63,pitch:.18,glyph:"^"});
        b.ball("stone-chip-"+i,r[0]+r[2]*.78,y+.35,r[1]-r[4]*.32,r[2]*.31,r[3]*.41,r[4]*.48,[.43,.40,.34],{material:7});
      });
    },{kind:"wilderness"});
  }

  return Object.freeze({BOUNDS:BOUNDS,POOLS:POOLS,FOOTHILL:FOOTHILL,heightAt:heightAt,streamAt:streamAt,poolDistance:poolDistance,
    distanceToLine:distanceToLine,authorTerrain:authorTerrain,authorForest:authorForest,tree:tree});
});
