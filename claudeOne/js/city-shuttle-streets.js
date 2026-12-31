/* Authored road hierarchy shared by physical geometry and the city's traffic. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-geometry.js"):root.CityShuttleGeometry,
    node?require("./city-shuttle-lighting.js"):root.CityShuttleLighting,
    // The page loads the guideway module after this file, unlike the Worker.
    function(){return node?require("./city-shuttle-rail-loops.js"):root.CityShuttleRailLoops;},
    function(){return node?require("./city-shuttle-rail-world.js"):root.CityShuttleRailWorld;},
    function(){return node?require("./city-shuttle-south-shore.js"):root.CityShuttleSouthShore;},
    function(){return node?require("./city-shuttle-neighborhoods.js"):root.CityShuttleNeighborhoods;},
    function(id){
      if(id==="qing-cape-groves")return (node?require("./city-shuttle-zoo.js"):root.CityShuttleZoo).authorGroves;
      if(id==="icey-market-arcade")return (node?require("./city-shuttle-icey-exhibit.js"):root.CityShuttleIceyExhibit).authorArcade;
      if(id==="icey-arts-plaza")return (node?require("./city-shuttle-icey-exhibit.js"):root.CityShuttleIceyExhibit).authorGalleries;
      if(id==="icey-cut-lanes")return (node?require("./city-shuttle-icey-resident-sites.js"):root.CityShuttleIceyResidentSites).authorBlock;
      if(id==="icey-service-lanes")return (node?require("./city-shuttle-icey-service-lanes.js"):root.CityShuttleIceyServiceLanes).authorBlock;
    },
    function(){return node?require("./city-shuttle-fabric.js"):root.CityShuttleFabric;});
  if(node)module.exports=api;if(root)root.CityShuttleStreets=api;
})(typeof window!=="undefined"?window:globalThis,function(G,Lighting,railLoops,railWorld,southShore,neighborhoods,siteAuthor,fabric){
  "use strict";
  function quadratic(a,b,c,count){var out=[];for(var i=1;i<=count;i++){var t=i/count,s=1-t;out.push(a.map(function(v,j){return s*s*v+2*s*t*b[j]+t*t*c[j];}));}return out;}
  function gradeCorners(points,radius){var out=[points[0]];for(var i=1;i<points.length-1;i++){var p=points[i-1],q=points[i],r=points[i+1],a=p.map(function(v,j){return v-q[j];}),c=r.map(function(v,j){return v-q[j];}),la=Math.hypot.apply(Math,a),lc=Math.hypot.apply(Math,c),cut=Math.min(radius,la*.25,lc*.25),start=q.map(function(v,j){return v+a[j]/la*cut;}),end=q.map(function(v,j){return v+c[j]/lc*cut;});out.push(start);out=out.concat(quadratic(start,q,end,8));}out.push(points[points.length-1]);return out;}
  // Cubic, arc-tangent viaduct survey. Each run ends on a real interchange.
  // The tangent vectors at its ends meet the retained, level ramps exactly;
  // interior tangents bisect neighbouring guide chords rather than a grid.
  function contour(out,start,finish,knots){
    var controls=[out[out.length-1]].concat(knots);
    var dirs=controls.map(function(p,i){
      if(i===0)return start;
      if(i===controls.length-1)return finish;
      var v=controls[i+1].map(function(n,j){return n-controls[i-1][j];});
      var len=Math.hypot.apply(Math,v);
      return v.map(function(n){return n/len;});
    });
    for(var i=1;i<controls.length;i++){
      var a=controls[i-1],b=controls[i],u=dirs[i-1],v=dirs[i];
      var length=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
      // Constrain the actual turn within each cubic. Endpoint headings
      // alone miss the sharp parts of an S bend (the net sweep can be 0).
      var point=function(t){
        var s=1-t;
        return a.map(function(x,k){
          return x+(b[k]-x)*t*t*(3-2*t)+length*t*s*(s*u[k]-t*v[k]);
        });
      };
      var subdivide=function(l,p,r,q){
        var t=(l+r)*.5,m=point(t),dx=q[0]-p[0],dz=q[2]-p[2];
        var error=Math.hypot(m[0]-(p[0]+q[0])*.5,m[2]-(p[2]+q[2])*.5);
        if(Math.hypot(dx,dz)>70||error>.63||Math.abs(m[1]-(p[1]+q[1])*.5)>.085||
            error>.014*Math.hypot(dx,dz)){
          subdivide(l,p,t,m);out.push(m);subdivide(t,m,r,q);
        }
      };
      var mid=point(.5);
      subdivide(0,a,.5,mid);out.push(mid);subdivide(.5,mid,1,b);
      out.push(b);
    }
  }
  // Dock survey. Keep long tangents through the active freight ramp,
  // side streets, fire bay and the village's original mouths.
  // Between these, the roads wrap different sheds and turning yards.
  function dockRoad(west){
    var x=west?1740:2380,south=[0,0,1],r=[[1740,.08,-2010]];
    if(!west){
      // A full-size coach can turn from the station boulevard onto the
      // dock frontage without cutting through a rectangular intersection.
      r.push([2330,.08,-2010]);
      for(var k=1;k<=20;k++){
        var angle=k*Math.PI/40;
        r.push([2330+50*Math.sin(angle),.08,-1960-50*Math.cos(angle)]);
      }
    }
    function sweep(start,knots){
      r.push([x,.08,start]);
      contour(r,south,south,knots.map(function(k){return [k[0],.08,k[1]];}));
    }
    if(west){
      sweep(-1972,[[1750.5,-1914],[1729,-1817],[1740,-1753]]);
      sweep(-1707,[[1730,-1646],[1751.5,-1567],[1731,-1484],[1740,-1423]]);
      sweep(-1357,[[1752,-1299],[1740,-1223]]);
      sweep(-1157,[[1729,-1099],[1751,-1014],[1732,-940],[1740,-894]]);
      sweep(-621,[[1751.5,-561],[1730,-491],[1740,-446]]);
      sweep(-374,[[1729,-318],[1749.5,-232],[1728.5,-107],[1752,-14],
        [1730.5,76],[1750,164],[1740,221]]);
      sweep(287,[[1751,352],[1728,460],[1740,534]]);
      r.push([1740,.08,552]);
    }else{
      sweep(-1940,[[2368,-1879],[2385,-1808],[2366,-1714],[2383,-1643],[2367,-1569],
        [2387,-1485],[2380,-1430]]);
      sweep(-1376,[[2365,-1301],[2380,-1223]]);
      sweep(-1157,[[2365,-1089],[2389,-965],[2380,-903]]);
      sweep(-817,[[2366,-752],[2387,-650],[2368,-571],[2389,-484],[2367,-364],
        [2386,-269],[2364,-161],[2389,-48],[2366,64],[2390,144],[2380,221]]);
      sweep(287,[[2369,339],[2390,425],[2380,482]]);
      r.push([2380,.08,500]);
    }
    return r;
  }
  // Keep 40 m of tangent at both freight junctions for the existing
  // coach turn. The long sweep runs up to the workers' shortcut. The
  // shallower bow returns to the logistics road past the quay houses.
  const QUAY_CUTS=[{x:1936,z:203},{x:2134,z:254}];
  function quayStreet(){
    var east=[1,0,0],p=[[1740,.08,254],[1780,.08,254]];
    for(var gate of QUAY_CUTS){
      contour(p,east,east,[[gate.x-8,.08,gate.z]]);
      p.push([gate.x+8,.08,gate.z]);
    }
    contour(p,east,east,[[2242,.08,230],[2340,.08,254]]);
    p.push([2380,.08,254]);
    return p;
  }
  function dockSpan(start,end,gate){
    var points=ROADS.find(function(r){return r.id===(gate?"port-gate":"port-west");}).points;
    var lo=Math.min(start,end),hi=Math.max(start,end),part=points.filter(function(p,i){
      // The yard loop also owns the original eastbound station tangency.
      return i&&(p[2]>lo||gate&&lo===-2010&&p[2]===lo)&&p[2]<hi;
    });
    return end<start?part.reverse():part;
  }
  // The bank between the old factories and the river rises along the
  // green corridor, then settles before the apartment alleys. Fixed
  // tangents retain the underground road, expressway ramp and signals.
  function westCrescent(){
    var south=[0,0,1],r=[[-1750,.08,-2040],[-1750,.08,-1710]];
    contour(r,south,south,[[-1763,.08,-1655],[-1741,.08,-1545],[-1764,.08,-1473],[-1750,.08,-1421]]);
    r.push([-1750,.08,-1339]);
    contour(r,south,south,[[-1772,.08,-1265],[-1749,.08,-1140],[-1774,.08,-990],
      [-1746,.08,-855],[-1750,.08,-743]]);
    r.push([-1750,.08,-595]);
    contour(r,south,south,[[-1769,.08,-517],[-1743,.36,-382],[-1772,1.64,-228],
      [-1738,3.18,-61],[-1752,3.64,87],[-1782,1.76,213],[-1750,.43,374],[-1763,.08,482],[-1750,.08,577]]);
    r.push([-1750,.08,615]);
    // The park rises from a flat tangent. Hermite overshoot below that
    // datum left a short, slightly tilted joint 9 cm above the substrate.
    for(var point of r)point[1]=Math.max(.08,point[1]);
    return r;
  }
  // The terminal forecourt, west ramp, two station mouths, north tunnel
  // and the canal bus route retain their original straight approaches.
  // Sweep round the rail grounds and bring the boulevard to the stadium.
  const STADIUM_GATE=Object.freeze({x:-664,z:-1941,half:26,rise:.33});
  function stadiumBoulevard(){
    var gate=STADIUM_GATE;
    var east=[1,0,0],road=[[-2475,.08,-2010],[-2178,.08,-2010]];
    contour(road,east,east,[[-2052,.08,-2042],[-1944,.08,-2034],[-1855,.08,-2010]]);
    road.push([-1610,.08,-2010]);
    contour(road,east,east,[[-1500,.08,-1979],[-1320,.08,-1896],[-1170,.08,-1920],
      [-955,.08,-2024],[-827,.08,-1998],[gate.x-gate.half,.08,gate.z]]);
    road.push([gate.x+gate.half,.08,gate.z]);
    contour(road,east,east,[[-522,.08,-1976],[-378,.08,-2030],[-267,.08,-2010]]);
    road.push([220,.08,-2010]);
    return road;
  }
  // The western street follows the corner of the editing campus, the
  // residential apron and the open-air weather studio. Set the two
  // bends south of the canal on an earth bank with walks on both sides.
  const PRESS_WALK=Object.freeze({x:-169,z:-1540,half:24,rise:.33});
  function mediaWay(){
    var south=[0,0,1],r=[[-215,.08,-2170],[-215,.08,-1978]],desk=PRESS_WALK;
    contour(r,south,south,[[-195,.08,-1875],[-217,.08,-1752],[desk.x,.08,desk.z-desk.half]]);
    r.push([desk.x,.08,desk.z+desk.half]);
    contour(r,south,south,[[-192,.08,-1472],[-215,.08,-1423]]);
    r.push([-215,.08,-1308]);
    contour(r,south,south,[[-232,.08,-1248],[-206,.08,-1195],[-215,.08,-1151]]);
    r.push([-215,.08,-1016]);
    contour(r,south,south,[[-229,.52,-955],[-178,2.24,-858],[-172,1.77,-814],
      [-207,.43,-723],[-215,.08,-669]]);
    r.push([-215,.08,-586]);
    return r;
  }
  // West of the campus the avenue bends round the hospital forecourt
  // and the Zun offices. Keep both signals, the canal bridge and the
  // market cut level. The two grassy rises occupy the open shoulders.
  function cultureWest(){
    var south=[0,0,1],r=[[900,.08,-2010],[900,.08,-1920]];
    contour(r,south,south,[[890,.08,-1775],[860,.08,-1619],[900,.08,-1428]]);
    r.push([900,.08,-1352]);
    contour(r,south,south,[[916,.08,-1247],[900,.08,-1152]]);
    r.push([900,.08,-1081]);
    contour(r,south,south,[[872,.08,-943],[903,.08,-770],[876,.08,-608],[900,.08,-454]]);
    r.push([900,.08,-366]);
    contour(r,south,south,[[936,.08,-202],[872,.08,30],[935,.08,303],[900,.08,512]]);
    r.push([900,.08,590]);
    for(var p of r){
      var z=p[2];
      if(z>-1040&&z< -786)p[1]+=2.42*Math.sin(Math.PI*(z+1040)/254)**2;
      if(z>-91&&z<193)p[1]+=2.89*Math.sin(Math.PI*(z+91)/284)**2;
    }
    return r;
  }
  // The school gate faces the work café. Beyond it the avenue
  // swings back to the repair market's west threshold, then passes
  // between the museum and the builders' yard on its way to the opera.
  // Keep the old market path level and tangent through the whole cut.
  function cultureAvenue(){
    var south=[0,0,1],r=[[1440,.08,-1450],[1440,.08,-1348]];
    contour(r,south,south,[[1407,.08,-1231],[1446,.08,-1101],
      [1406,.08,-938],[1440,.08,-765]]);
    r.push([1440,.08,-733]);
    contour(r,south,south,[[1405,.08,-614],[1440,.08,-451]]);
    r.push([1440,.08,-370]);
    contour(r,south,south,[[1427,.08,-248],[1444,.08,-97],[1460,.08,29],
      [1431,.08,200],[1448,.08,359],[1414,.08,470],[1440,.08,607]]);
    r.push([1440,.08,640]);
    // Lift the two open bends independently of their horizontal survey.
    // The market apron between them and both signal approaches stay flat.
    for(var p of r){
      var z=p[2];
      if(z>-1070&&z< -794)p[1]+=2.35*Math.sin(Math.PI*(z+1070)/276)**2;
      if(z>-704&&z< -545)p[1]+=1.12*Math.sin(Math.PI*(z+704)/159)**2;
    }
    return r;
  }
  // Cross the four existing streets on level tangents. The stadium and
  // the oval offices leave a narrow S bend, the coach needs the whole
  // straight at LUJIAZUI / 8, and the last bend skirts the Pearl ticket hall.
  function financeAvenue(){
    var south=[0,0,1],r=[[-890,.08,-1900],[-890,.08,-1878]];
    contour(r,south,south,[[-912,.08,-1787],[-889,.08,-1647],[-910,.08,-1516],[-890,.08,-1413]]);
    r.push([-890,.08,-1338]);
    contour(r,south,south,[[-861,.08,-1242],[-876,.08,-1146],[-890,.08,-1079]]);
    r.push([-890,.08,-1024]);
    contour(r,south,south,[[-905,.08,-940],[-890,.08,-850]]);
    r.push([-890,.08,-602]);
    contour(r,south,south,[[-885,.08,-534],[-911,.08,-417],[-886,.08,-285],[-911,.08,-173],
      [-855,.08,60],[-909,.08,322],[-884,.08,518],[-890,.08,604]]);
    r.push([-890,.08,625]);
    for(var p of r){
      var z=p[2];
      if(z>-86&&z<204)p[1]+=2.3*Math.sin(Math.PI*(z+86)/290)**2;
    }
    return r;
  }
  // The booksellers' court and the old media road leave two different
  // sight lines. Between them keep the entire signal table, repair arcade
  // and both stair landings on the original straight. The lower bend rises
  // only after the last of those doors and settles before the clinic turn.
  function scienceEast(){
    var south=[0,0,1],r=[[-270,.08,-1390],[-270,.08,-1300]];
    contour(r,south,south,[[-284,.08,-1243],[-250,.08,-1150],[-270,.08,-1090]]);
    r.push([-270,.08,-974]);
    contour(r,south,south,[[-287,.08,-916],[-242,.08,-792],[-270,.08,-670]]);
    r.push([-270,.08,-630]);
    for(var p of r){
      var z=p[2];
      if(z>-910&&z< -706)p[1]+=1.88*Math.sin(Math.PI*(z+910)/204)**2;
    }
    return r;
  }
  // Bend away from the clinic window, back for each gap between the
  // river houses. Leave a full coach turn off both north-south streets.
  function scienceSouth(){
    var east=[1,0,0],r=[[-810,.08,-630],[-698,.08,-630]];
    contour(r,east,east,[[-642,.08,-619.4],[-581.6,.08,-630.5],[-517,.08,-619.5],
      [-441,.08,-630.5],[-391,.08,-619.5],[-320,.08,-630]]);
    r.push([-215,.08,-630]);
    return r;
  }
  function bankAvenue(){
    var east=[1,0,0],r=[[-1800,.08,-1380],[-1716,.08,-1380]];
    contour(r,east,east,[[-1648,.08,-1397],[-1542,.08,-1363],[-1395,.08,-1408],
      [-1229,.08,-1358],[-1091,.08,-1398],[-990,.08,-1372],[-928,.08,-1380]]);
    r.push([-810,.08,-1380]);
    return r;
  }
  // Follow the south face of the hotel court, come back to the metro
  // stairs, then rise to the overlook below the tower's sky window.
  // Keep the two coach turns and the signal table on level tangents.
  function bankSouth(){
    var east=[1,0,0],r=[[-1800,.08,-710],[-1702,.08,-710]];
    contour(r,east,east,[[-1610,.08,-740],[-1504,.08,-753],[-1410,.08,-723],[-1344,.08,-730],
      [-1256,.08,-711],[-1104,.08,-793],[-1025,.08,-759],[-940,.08,-710]]);
    r.push([-810,.08,-710]);
    for(var p of r)if(p[0]>-1228&&p[0]<-964)p[1]+=1.36*Math.sin(Math.PI*(p[0]+1228)/264)**2;
    return r;
  }
  // Level through the woodland crossing, both financial avenues and the
  // shared run to Science South. Each sweep has a horizontal tangent at
  // the building it faces. Use fewer, longer chords along the low shops.
  function westConnector(){
    var r=[[-2450,.08,-630],[-2082,.08,-630],[-2074,.08,-630]];
    function sweep(x,z,n){
      var a=r.at(-1);
      for(var i=1;i<=n;i++){
        var t=i/n;
        r.push([a[0]+(x-a[0])*t,.08,a[2]+(z-a[2])*t*t*(3-2*t)]);
      }
    }
    // The ridge leans towards the gallery, then descends on the far
    // side of the park. Level off before the first turn into West Avenue.
    sweep(-1983,-678,9);sweep(-1854,-599,11);sweep(-1783,-630,6);
    for(var p of r)if(p[0]>-2074&&p[0]<-1783)p[1]+=2.12*Math.sin(Math.PI*(p[0]+2074)/291)**2;
    r.push([-1716,.08,-630]);
    // Four awnings opposite the mouths of the south alleys. Open up
    // space by each counter, pull back at each of the through passages.
    sweep(-1666,-622.9,3);sweep(-1597,-629.4,4);sweep(-1547,-623.3,3);sweep(-1494,-629.6,3);
    sweep(-1444,-623.7,3);sweep(-1396,-629.7,3);sweep(-1336,-622.7,3);sweep(-1286,-629.3,3);
    r.push([-1264,.08,-629.3]);
    sweep(-1219,-636.7,4);sweep(-1174,-624.2,5);sweep(-1071,-657,8);sweep(-963,-626,7);
    sweep(-925,-630,3);
    r.push([-720,.08,-630]);
    return r;
  }
  function marketLink(){
    var east=[1,0,0],r=[[-1750,.08,610],[-1722,.08,610]];
    contour(r,east,east,[[-1658,.08,625.8],[-1584,.08,611],[-1510,.08,627.6],[-1440,.08,610]]);
    r.push([-1400,.08,610]);
    return r;
  }
  function bankSpan(id,start,end){
    var road=ROADS.find(function(r){return r.id===id;}),axis=road.frontStreet.axis;
    var part=road.points.filter(function(p){return p[axis]>Math.min(start,end)&&p[axis]<Math.max(start,end);});
    return end<start?part.reverse():part;
  }
  function ringRoad(){
    var east=[1,0,0],south=[0,0,1],west=[-1,0,0],north=[0,0,-1];
    // The fixed span over the FM 03 listening post is station zero. Keep its
    // 91 m pier spacing and the footpath from the eastern station untouched.
    var r=[[1291,24,-2400],[1660,24,-2400],[1700,24,-2400]];
    contour(r,east,east,[[1985,28,-2525],[2180,27,-2498],[2430,24,-2400]]);
    // The 36 m ring and 26 m connector overlap well before their
    // centrelines meet. Reach the common 24 m datum at the last clear
    // section (x=2365.29), not at x=2430. Otherwise the inside edge of
    // the descending ring forms a 21 cm step across the inbound lanes.
    for(var i=r.length-2;r[i][0]>2360;i--)r[i][1]=24;
    r.push([2540,24,-2400]);
    contour(r,east,south,[[2700,24,-2240]]);
    // Freight cranes, the cargo ramp and the glass-floor rail crossing.
    contour(r,south,south,[[2691,23,-1975],[2698,24,-1680],[2700,24,-1610]]);
    r.push([2700,24,-1560],[2700,24,-1480]);
    contour(r,south,south,[[2664,27,-1230],[2787,31,-930],[2739,33,-618],
      [2635,34,-390],[2750,31,-60],[2775,30,145],[2644,30,490],
      [2675,36,720],[2800,40,930],[2760,37,1107],[2618,28,1510],
      [2662,26,1750],[2772,30,2070],[2780,29,2210]]);
    contour(r,south,west,[[2540,25,2450]]);
    // Follow the marsh north of the golf course. The level turnout carries
    // both directions of the cross-city coach, not a straight-line shortcut.
    contour(r,west,west,[[2250,26,2589],[1885,24,2447],[1670,24,2450]]);
    r.push([1520,24,2450],[1390,24,2450]);
    contour(r,west,west,[[1060,26,2512],[770,30,2600],[450,31,2498],
      [140,34,2460],[-175,39,2528],[-474,43,2645],[-698,42,2640],
      [-1020,38,2522],[-1260,32,2452],[-1550,28,2462],[-1820,24,2386],
      [-2140,24,2450]]);
    // Keep a clear airfield aperture between the runway and hangars.
    r.push([-2440,24,2450]);
    contour(r,west,north,[[-2610,24,2280]]);
    contour(r,north,north,[[-2690,21,1970],[-2508,27,1540],[-2518,29,1296],
      [-2669,34,908],[-2630,35,670],[-2559,28,338],[-2636,28,-64],
      [-2564,30,-395],[-2604,37,-772],[-2564,44,-1060],[-2636,47,-1380],
      [-2570,36,-1690],[-2641,28,-2020],[-2600,24,-2240]]);
    contour(r,north,east,[[-2440,24,-2400]]);
    r.push([-2390,24,-2400],[-1940,24,-2400],[-1820,24,-2400]);
    // North cape, the canal mouth and the station district return.
    contour(r,east,east,[[-1570,25,-2491],[-1310,28,-2536],[-920,29,-2400],
      [-700,28,-2346],[-410,27,-2390],[-141,32,-2510],[135,41,-2547],
      [462,42,-2439],[721,32,-2347],[1150,24,-2400]]);
    r.push(r[0]);
    return r;
  }
  function northLink(){
    // The west fork, crossing onto the finance ramp and both ears of the
    // east fork stay level. The relief road dips behind the railway halls.
    var r=[[-2390,24,-2400],[-1800,24,-2320],[-1690,24,-2305]];
    contour(r,[.99083,0,.13511],[.98995,0,-.14142],[
      [-1450,25,-2270],[-1170,28,-2356],[-960,28,-2334],[-706,30,-2265],
      [-465,33,-2298],[-218,32,-2336],[95,29,-2265],[411,33,-2348],
      [650,30,-2298],[926,28,-2260],[1305,25,-2325],[1532,24,-2313],
      [1734,24,-2273],[1950,24,-2320],[2238,24,-2357]]);
    r.push([2540,24,-2400]);
    return r;
  }
  var ring=ringRoad();
  // A lay-by between two lamp posts on the protected level span. The
  // playable vehicle, door spawn, merge markings and barrier gap all use
  // this single survey, not independent world-space guesses.
  function capeBay(anchor,width){
    var x=anchor[0],y=anchor[1]+.19,z=anchor[2]-width*.5;
    var car={id:"cape-red-car",label:"北岬红色轿车",type:"car",paint:"red",
      x:x+53,y:y,z:z-4.2,yaw:Math.atan2(45,7.2)};
    var s=Math.sin(car.yaw),c=Math.cos(car.yaw);
    return {x:x,y:y,z:z,from:36,to:108,car:car,start:{
      id:"road-cape-start",name:"北环 · 临海试车湾",
      x:car.x+c*2.36+s*.35,y:y,z:car.z-s*2.36+c*.35,yaw:Math.PI-.54,pitch:-.29
    }};
  }
  var ringWidth=36;
  var ringBay=capeBay(ring[0],ringWidth);
  var WOODLAND_CROSSING=Object.freeze({x:-2243.8,z:-630,span:7.6,roadWidth:26,stop:8.15,routePrefix:"woodland-bus-"});
  var GOOSE_CROSSING=Object.freeze({x:825,z:1754.2,axis:"z",span:5.6,roadWidth:20,stop:7.35});
  var GOOSE_CUT=[GOOSE_CROSSING.x,GOOSE_CROSSING.z,GOOSE_CROSSING.span];
  // Keep both junctions and the existing animal crossing on the west connector.
  // The surveyed return now follows the open north verge of the playground,
  // south of the woodland visitor paths, instead of cutting a square off it.
  var woodNorthWest=[-2410,.08,-630],woodNorthEast=[-2105,.08,-630];
  var woodSouthWest=[-2444,.170,-545],woodSouthEast=[-2080,.160,-526];
  var woodEast=gradeCorners([woodNorthEast,[-2097,.103,-599],[-2084,.155,-566],woodSouthEast],12);
  var woodReturn=gradeCorners([woodSouthEast,[-2175,.164,-549],[-2245,.180,-532],
    [-2315,.230,-543],[-2385,.206,-526],woodSouthWest],12);
  var woodWest=gradeCorners([woodSouthWest,[-2433,.149,-581],[-2418,.100,-610],woodNorthWest],12);
  var WOODLAND_ROUTE=Object.freeze([woodNorthWest].concat(woodEast,woodReturn.slice(1),woodWest.slice(1,-1)));
  // Named bays are both the shore survey and the pedestrian destinations.
  var RIVER_COVES=[
    ["buns","灰瓦蒸笼",-1253,1068.4,"red"],
    ["ticket","渡口售票窗",-994,1068.3,"teal"],
    ["fish","清晨冰鲜档",-736,1067.9,"blue"],
    ["chess","檐下棋摊",-413,1069,"green"],
    ["coffee","骑楼小咖啡",-154,1067.7,"brick"],
    ["fruit","橙灯果铺",69,1069,"gold"]
  ].map(function(c){
    return Object.freeze({key:c[0],name:c[1],x:c[2],bank:c[3],tint:c[4],
      id:"river-cove-"+c[0],z:(c[3]+1108)*.5});
  });
  // River Lane descends beside the bridge rather than joining its deck
  // five metres above the old western dead end. Each measured inlet has a
  // horizontal tangent at the tip; the eastern 170 m is the aurora lay-by.
  function riverLane(){
    var points=[[-1400,.08,1176],[-1387,.08,1176]];
    points.push(...quadratic(points[1],[-1369,.08,1176],[-1369,.08,1158],9));
    points.push([-1369,.08,1106]);
    points.push(...quadratic(points[points.length-1],[-1369,.08,1086],[-1349,.08,1086],10));
    var tips=RIVER_COVES.map(function(c){return [c.x,c.bank];});
    var bank=[[-1349,1086],tips[0],[-1123,1088],tips[1],[-892,1084],
      tips[2],[-568,1090],[-544,1090],[-530,1090],[-516,1090],
      tips[3],[-279,1087],tips[4],[-21,1084],tips[5],[179,1090],[336,1090],[350,1090]];
    for(var i=1;i<bank.length;i++){
      var a=bank[i-1],c=bank[i],n=a[1]===c[1]?1:Math.ceil((c[0]-a[0])/12);
      for(var j=1;j<=n;j++){
        var t=j/n;
        points.push([a[0]+(c[0]-a[0])*t,.08,a[1]+(c[1]-a[1])*t*t*(3-2*t)]);
      }
    }
    return points;
  }
  // Smooth frontage spurs around the station halls, stops and stairs.
  // The drop-off tangent at each bay and the avenue intersection are level
  // tangencies. Do not run asphalt under a building to retain an old pin.
  function stationApproach(id,name,description,width,guide,host,front){
    var points=[[guide[0][0],.08,guide[0][1]]];
    for(var i=1;i<guide.length;i++){
      var a=guide[i-1],b=guide[i],n=a[0]===b[0]?1:Math.ceil((b[1]-a[1])/4.75);
      for(var k=1;k<=n;k++){
        var t=k/n;
        points.push([a[0]+(b[0]-a[0])*t*t*(3-2*t),.08,a[1]+(b[1]-a[1])*t]);
      }
    }
    return {id,name,type:"street",width,lanes:2,points,description,smoothLane:true,
      station:{host,front}};
  }
  var westAccess=stationApproach("rail-access-west","西湾站接驳路","从车站西侧门绕开主厅，再接北城大道",14,
    [[-1681,-2130],[-1681,-2105],[-1660,-2031],[-1660,-2029],[-1660,-2010]],
    "civic-north-west");
  var westTerminal=stationApproach("rail-terminal-west","西城终点站接驳路","绕过出站旅客的等候湾，接通车辆段前广场",14,
    [[-2230,-2105],[-2220.7,-2074],[-2220.7,-2058],[-2230,-2031],[-2230,-2029],[-2230,-2010]],
    "civic-north-west",{side:-1,x:-2242.7});
  var eastAccess=stationApproach("rail-access-east","东港站接驳路","从北环电台门口绕向站前步行带，再汇入北城大道",18,
    [[1710,-2165],[1710,-2147],[1710,-2146],[1699.6,-2094],[1699.6,-2078],[1710,-2031],[1710,-2029],[1710,-2010]],
    "civic-north",{side:1,x:1723.15});
  var eastTerminal=stationApproach("rail-terminal-east","东港终点站接驳路","从公交雨棚西侧沿站前弧线驶向东港物流大道",14,
    [[2275.5,-2160],[2275.5,-2138],[2265.8,-2097],[2300,-2032],[2300,-2030],[2300,-2010]],
    "port-gate");
  // Straight tangencies reserve the entire body of a parked car. The
  // adjacent bends taper the curb into the bay, never into a travel lane.
  var STATION_CARS=[];
  function stationBay(road,side,from,to,paint){
    var tangent=road.points.find(function(q){return q[2]===from;});
    var bay=road.station.stop={side:side,x:tangent[0],z:(from+to)*.5,from:from,to:to,depth:4,cars:[]};
    for(var i=0;i<2;i++){
      var car=Object.freeze({id:road.id+"-stop-"+i,label:road.name+(i?" · 送站车":" · 接客车"),
        x:bay.x+side*(road.width*.5+bay.depth*.5),y:.272,z:bay.z+(i?3.7:-3.7),
        yaw:-side*.26,type:"car",paint:paint[i],taxi:i===0});
      STATION_CARS.push(car);bay.cars.push(car);
    }
  }
  stationBay(westAccess,-1,-2130,-2105,["gold","teal"]);
  stationBay(westTerminal,-1,-2074,-2058,["white","red"]);
  stationBay(eastAccess,1,-2094,-2078,["blue","silver"]);
  stationBay(eastTerminal,-1,-2160,-2138,["red","white"]);
  Object.freeze(STATION_CARS);
  // Market Lane used to disappear under the flats at the east of the
  // brick yard and end in dirt at both ends. Follow the open strip between
  // the airport court and school first, then the three uneven shop rows.
  function marketLane(){
    var east=[1,0,0],south=[0,0,1],p=[[-1450,.08,1200],[-1450,.08,1214.78],[-1450,.08,1220]];
    contour(p,south,south,[[-1466,.08,1279],[-1451,.08,1348],[-1465,.08,1411]]);
    p.push(...quadratic(p.at(-1),[-1465,.08,1445],[-1431,.08,1445],14));
    contour(p,east,east,[[-1364,.08,1434.15],[-1292,.08,1443.42],[-1229,.08,1433.78],
      [-1179,.08,1443.83],[-1124,.08,1434.2],[-1073,.08,1444]]);
    p.push([-1068.8,.08,1444],[-1060,.08,1444],[-1051.2,.08,1444],[-1046,.08,1444]);
    contour(p,east,east,[[-955,.08,1428],[-878,.08,1453.4],[-811,.08,1438.2],
      [-706,.08,1453.65],[-627,.08,1433.4],[-551,.08,1450]]);
    p.push([-543.8,.08,1450],[-530,.08,1450]);
    return p;
  }
  // Book Lane bends away from the clinic apron and hooks back along
  // the two market entrances. Crossings stay perpendicular for a full
  // vehicle length, even where the houses on either side are staggered.
  function bookLane(){
    var south=[0,0,1],p=[[-170,.08,1200],[-170,.08,1214.78],[-170,.08,1220]];
    contour(p,south,south,[[-154.3,.08,1272],[-170.2,.08,1335],[-152.5,.08,1406],
      [-163,.08,1464],[-158.5,.08,1503],[-170,.08,1534]]);
    p.push([-170,.08,1543.2],[-170,.08,1552],[-170,.08,1560.8],[-170,.08,1574]);
    contour(p,south,south,[[-158.4,.08,1624],[-169.3,.08,1676],[-154.8,.08,1738],
      [-169.8,.08,1795],[-153.6,.08,1852],[-168.25,.08,1900],[-162,.08,1932]]);
    p.push([-162,.08,1941.2],[-162,.08,1950],[-162,.08,1958.8],[-162,.08,1969]);
    contour(p,south,south,[[-158.7,.08,1997],[-162.3,.08,2033],[-147.5,.08,2102],[-160.5,.08,2148]]);
    p.push([-160.5,.08,2155.7],[-160.5,.08,2170]);
    return p;
  }
  // Old Banyan Lane winds through the open brick yards in the north.
  // The much tighter southern bends follow the two existing village
  // fronts. Keep a straight landing at the occupied Nancang market gate.
  function banyanLane(){
    var south=[0,0,1],p=[[-1060,.08,1200],[-1060,.08,1214.78],[-1060,.08,1220]];
    contour(p,south,south,[[-1087,.08,1278],[-1048,.08,1347],[-1070,.08,1398],[-1060,.08,1429]]);
    p.push([-1060,.08,1435.2],[-1060,.08,1444],[-1060,.08,1452.8],[-1060,.08,1460]);
    contour(p,south,south,[[-1071,.08,1488],[-1060,.08,1534]]);
    p.push([-1060,.08,1543.2],[-1060,.08,1552],[-1060,.08,1560.8],[-1060,.08,1572]);
    contour(p,south,south,[[-1078,.08,1613],[-1060,.08,1658]]);
    p.push([-1060,.08,1679]);
    contour(p,south,south,[[-1081,.08,1728],[-1058.2,.08,1797],[-1075.8,.08,1870],[-1060,.08,1933]]);
    p.push([-1060,.08,1941.2],[-1060,.08,1950],[-1060,.08,1958.8],[-1060,.08,1965]);
    contour(p,south,south,[[-1064.7,.08,1997],[-1055.75,.08,2031],[-1064.1,.08,2075],
      [-1055.85,.08,2110],[-1060,.08,2144]]);
    p.push([-1060,.08,2155.7],[-1060,.08,2170]);
    return p;
  }
  // Follow the school boundary up from the western end of South Street,
  // turn around the old houses, and pass through the *open* ground bay
  // beneath the Kowloon station instead of the stairs and photo dais.
  function centreLane(){
    var north=[0,0,-1],east=[1,0,0];
    var p=[[-1450,.08,2170],[-1450,.08,2155.7],[-1450,.08,2145]];
    contour(p,north,north,[[-1467,.08,2094],[-1458.8,.08,2039],[-1464,.08,1968]]);
    p.push([-1464,.08,1958.8],[-1464,.08,1950],[-1464,.08,1941.2],[-1464,.08,1933]);
    contour(p,north,north,[[-1459,.08,1888],[-1469,.08,1812],[-1458.7,.08,1743],
      [-1469.5,.08,1671],[-1465,.08,1577]]);
    var courtStart=p.length-1;
    p.push(...quadratic(p.at(-1),[-1465,.08,1552],[-1440,.08,1552],13));
    contour(p,east,east,[[-1373,.08,1543.4],[-1312,.08,1556.5],[-1250,.08,1543.8],
      [-1190,.08,1556.4],[-1130,.08,1547.1],[-1078,.08,1552]]);
    p.push([-1068.8,.08,1552],[-1060,.08,1552],[-1051.2,.08,1552],[-1041,.08,1552]);
    p.push([-1000,.08,1552],[-983,.08,1552],[-946,.08,1552]);
    contour(p,east,east,[[-881,.08,1546.5],[-825,.08,1558.8],[-756,.08,1546.4],[-684,.08,1562]]);
    p.push([-662,.08,1562]);
    contour(p,east,east,[[-637,.08,1560.2],[-599,.08,1560.4],[-574,.08,1560.1],[-552,.08,1552]]);
    p.push([-543.8,.08,1552],[-530,.08,1552],[-516.2,.08,1552],[-508,.08,1552]);
    contour(p,east,east,[[-497,.08,1555.4],[-466,.08,1559],[-395,.08,1545.7],[-349,.08,1567.4],
      [-277,.08,1546.8],[-220,.08,1558.1],[-192,.08,1552]]);
    p.push([-178.8,.08,1552],[-170,.08,1552],[-161.2,.08,1552],[-153,.08,1552]);
    contour(p,east,east,[[-103,.08,1555.5],[-63,.08,1549.8],[-9,.08,1556.1],[36,.08,1550.3],
      [99,.08,1555.45],[146,.08,1549.7],[185,.08,1555.6],[244,.08,1550.5],
      [288,.08,1556.2],[328,.08,1552]]);
    p.push([336.2,.08,1552],[350,.08,1552]);
    return {points:p,courtStart:courtStart};
  }
  // Thread the schoolyard, both market zebra crossings and the stage
  // door. The two village exits meet their marked crossing levels.
  function schoolLane(){
    var east=[1,0,0];
    var p=[[-1464,.08,1950],[-1455.2,.08,1950],[-1445,.08,1950],[-1441,.08,1950],[-1434,.08,1950]];
    contour(p,east,east,[[-1388,.08,1933],[-1326,.08,1947.4],[-1265,.08,1930.7],
      [-1216,.08,1947],[-1164,.08,1939],[-1119,.08,1950]]);
    p.push([-1091,.08,1950],[-1068.8,.08,1950],[-1060,.08,1950],[-1051.2,.08,1950],
      [-993.6,.08,1950],[-989.7,.08,1950],[-938,.08,1950]);
    contour(p,east,east,[[-891,.08,1931.4],[-827,.08,1958.9],[-770,.08,1931.8],
      [-705,.08,1949],[-679,.08,1950]]);
    p.push([-613.7,.08,1950],[-611.7,.08,1950],[-607.5,.08,1950],[-605.5,.08,1950],[-543.8,.08,1950],[-530,.08,1950],
      [-516.2,.08,1950],[-484,.08,1950]);
    contour(p,east,east,[[-448,.08,1931.75],[-390,.08,1953.57],[-331,.08,1932.15],
      [-257,.08,1959.78],[-218,.08,1936.53],[-191,.08,1950]]);
    p.push([-170.8,.08,1950],[-162,.08,1950],[-153.2,.08,1950],[-143,.08,1950]);
    contour(p,east,east,[[-106,.08,1938.5],[-58,.08,1952.5],[6,.08,1937.62],
      [48,.08,1952.55],[105,.08,1938.51],[171,.08,1951.87],[231,.08,1937.83],
      [293,.08,1951.27],[328,.08,1950]]);
    p.push([336.2,.08,1950],[350,.08,1950]);
    return p;
  }
  // East Bank follows the two landings of the parking apron. Leave a
  // full bend radius at the river boulevard, a straight coach-length
  // approach past the flood-service merge, and the original corner hubs.
  function eastBankLane(){
    var south=[0,0,1],p=[[2560,.08,1890],[2560,.08,1930]];
    contour(p,south,south,[[2546.2,.08,1977],[2559.1,.08,2035],
      [2546.1,.08,2096],[2560,.08,2147]]);
    p.push([2560,.08,2200]);
    return p;
  }
  var ROADS=Object.freeze([
    {id:"ring-express",name:"都市环城高速",type:"express",width:ringWidth,lanes:6,closed:true,smoothLane:true,points:ring,bay:ringBay,description:"北岬沿海、东港外绕、南岸观潮、西山抬升的连续六车道环线"},
    {id:"north-link",name:"北城高速联络线",type:"express",width:26,lanes:4,smoothLane:true,points:northLink(),description:"空港、北城与东港之间的高架联络线"},
    {id:"south-ramp-east",name:"花城东匝道",type:"ramp",width:12,lanes:2,points:[[1520,24,2450],[1460,24,2400],[1390,20,2340],[1300,14,2290],[1200,7,2280],[1145,.08,2220]],description:"双向接驳匝道，把高速长途公交接到花城商业街"},
    {id:"north-ramp-west",name:"金融区西匝道",type:"ramp",width:12,lanes:2,points:[[-1940,24,-2400],[-1880,24,-2360],[-1792,24,-2317],[-1800,24,-2240],[-1800,24,-2190],[-1805,20,-2110],[-1810,14,-2030],[-1810,7,-1940],[-1810,.08,-1845],[-1810,.08,-1735],[-1750,.08,-1735]],description:"从高速联络线跨过轨道后缓慢下降，沿绿顶隧道西侧进入金融大道"},
    {id:"port-ramp",name:"东港货运匝道",type:"ramp",width:12,lanes:2,points:[[2700,24,-1560],[2654,24,-1527],[2600,18.5,-1500],[2530,12,-1465],[2470,6.1,-1432],[2410,.08,-1408],[2380,.08,-1400]],description:"货运车辆独立进出港区的高架连接，末段平接主干道"},
    {id:"flower-east",name:"花城东路",type:"arterial",width:30,lanes:4,sidewalkGaps:[[1145,1180,20,1,0]],points:[[1145,.08,1120],[1145,.08,2220]],description:"塔东商业街与公交站组成连续活力街道"},
    {id:"flower-west",name:"花城西路",type:"street",width:20,lanes:2,points:[[825,.08,1110],[825,.08,2300]],
      sidewalkGaps:[[825,1630,26.1],[825,1353.4,4.88],GOOSE_CUT],pedestrianCuts:[[825,1353.4,4.88],GOOSE_CUT],
      description:"塔西住宅、咖啡馆与骑行街相连"},
    {id:"flower-cross",name:"花城生活横街",type:"arterial",width:26,lanes:4,points:[[500,.08,1630],[1610,.08,1630]],
      sidewalkGaps:[[825,1630,20.1],[1570,1630,20]],description:"步行轴、东西商业街与社区公交的主要交叉街"},
    {id:"flower-south",name:"南岸社区路",type:"street",width:20,lanes:2,points:[[500,.08,2110],[1740,.08,2110]],description:"住宅社区、菜市场与东岸社区相接的南岸横街"},
    {id:"cultural-west",name:"文化轴西大道",type:"arterial",width:28,lanes:4,points:cultureWest(),smoothLane:true,
      frontStreet:{axis:2,walkRise:.33,berm:"slopes",mouths:[[-2010,30],[-1390,22,0,4],[-1120,20,-1,4],[-410,28],[555,22,1,4]]},
      description:"沿医院西门弯向蓝晒工棚，经运河桥和盖印廊，翻过草坡到码头市集与花城桥头"},
    {id:"cultural-east",name:"文化轴东大道",type:"arterial",width:28,lanes:4,points:cultureAvenue(),smoothLane:true,
      frontStreet:{axis:2,walkRise:.33,berm:"slopes",mouths:[[-1390,22],[-410,28]]},description:"校园与咖啡雨廊隔街相望，两道缓坡间接修理村西口，穿过金融文化横街到图书馆和剧院"},
    {id:"cultural-cross",sidewalkGaps:[[1740,-410,28]],name:"金融文化横街",type:"arterial",width:28,lanes:4,points:[[470,.08,-410],[1760,.08,-410]],description:"连接旧城滨水、办公裙房与文化轴的横向街道"},
    {id:"cultural-bridge",gradeSkin:true,name:"花城跨江大桥",type:"bridge",width:31,lanes:4,points:[[1000,.08,555],[1000,24,725],[1000,24,1000],[1000,.08,1140],[1145,.08,1180]],description:"文化轴跨越主江，桥下保持完整航道与飞行空间"},
    {id:"cultural-bridge-approach",name:"花城桥北接线",sidewalkGaps:[[900,555,36]],type:"street",width:22,lanes:2,points:[[900,.08,555],[1000,.08,555]],description:"文化轴西大道与花城跨江桥的地面接线"},
    {id:"financial-west",name:"金融区西大道",type:"arterial",width:28,lanes:4,points:westCrescent(),smoothLane:true,
      frontStreet:{bank:true,axis:2,berm:[-595,577],mouths:[[-2010,30],[-1735,12,-1],[-1380,22],[-710,22],[-630,26],[610,22,1]]},description:"金融街区西缘的公交与机动车主干道"},
    {id:"financial-east",name:"金融区东大道",type:"arterial",width:26,lanes:4,points:financeAvenue(),smoothLane:true,lampSetouts:{1092:{at:1072,base:.41}},
      frontStreet:{axis:2,walkRise:.33,berm:"slopes",mouths:[[-1380,22],[-1050,18,1],[-710,22],[-630,26]]},
      description:"沿体育场西看台绕到双折办公楼与早餐铺，过陆家嘴公交亭，翻缓坡抵达明珠票厅和滨江步道"},
    {id:"financial-north",name:"陆家嘴北街",type:"street",width:22,lanes:2,points:bankAvenue(),smoothLane:true,
      frontStreet:{axis:0,mouths:[[-1750,28],[-890,26],[-810,22,-1]]},description:"三件套北侧的总部入口与店面街"},
    {id:"financial-south",name:"陆家嘴南街",type:"street",width:22,lanes:2,smoothLane:true,points:bankSouth(),
      frontStreet:{axis:0,walkRise:.33,berm:"slopes",mouths:[[-1750,28],[-890,26],[-810,22]]},
      description:"沿金融城餐巷绕金茂落客庭，从地铁檐下拐向环球金融中心的望楼坡"},
    {id:"west-connector",name:"西城联络横街",type:"arterial",width:26,lanes:4,smoothLane:true,points:westConnector(),
      // Meet the triangular paving underneath these two sockets. The
      // centre-line grade is up to 3.3 mm higher across a twisted miter.
      lampSetouts:{484:{at:484,base:1.938},636:{at:636,base:1.403}},
      frontStreet:{axis:0,walkRise:.33,berm:"slopes",mouths:[[-2425,8.4,1],[-2416,23,-1],[WOODLAND_CROSSING.x,WOODLAND_CROSSING.span],[-2101,22,-1],[-1750,28],[-890,28.8],[-810,22,1]]},
      pedestrianCuts:[[WOODLAND_CROSSING.x,WOODLAND_CROSSING.z,WOODLAND_CROSSING.span]],
      description:"从山海绿廊爬上翻页坡，穿过金融城南巷与书铺之间，沿铜廊背街接到科创路口"},
    {id:"woodland-east-link",name:"湖畔公交 · 东侧接线",type:"street",width:19,lanes:2,points:woodEast,description:"沿东侧开阔林缘斜转到公交回程道，接回西城联络横街"},
    {id:"woodland-return",name:"山海绿廊 · 公园服务道",type:"street",width:18,lanes:2,points:woodReturn,description:"顺林地南缘折转，避开原访客步道与球场使用面"},
    {id:"woodland-west-link",name:"湖畔公交 · 西侧接线",type:"street",width:19,lanes:2,points:woodWest,description:"公交沿西侧缓坡折上西城联络横街，保留原路口与候车点"},
    {id:"old-west-extension",name:"旧城北延路",type:"street",width:19,lanes:2,points:mediaWay(),smoothLane:true,
      frontStreet:{axis:2,walkRise:PRESS_WALK.rise,berm:[-1016,-669],mouths:[[-2010,30],[-1390,22,1],[-1340,18,-1],[-1120,20,1],[-1050,18,-1],[-630,18,-1]]},description:"接续旧工坊原有窄巷，经科创区和媒体区抵达车站"},
    {id:"rain-west-detour",name:"折环总部西侧街",type:"street",width:18,lanes:2,points:[[-215,.04,-140],[-236,.04,-125],[-241,.04,-95],[-241,.04,-60],[-236,.04,-27],[-215,.04,-12]],description:"绕开折环总部基座，衔接旧城区南北生活街的实际支路"},
    {id:"rain-river-approach",name:"雨巷滨江街",type:"street",width:18,lanes:2,points:[[0,.08,410],[0,.08,610]],description:"将雨巷大道的街巷、滨江小市和北岸步道接在一起"},
    {id:"civic-north-west",sidewalkGaps:[[-1750,-2010,28]],lampSetouts:{712:{at:697,base:.41}},name:"北城大道 · 西岸",type:"arterial",width:30,lanes:4,points:stadiumBoulevard(),smoothLane:true,
      frontStreet:{axis:0,walkRise:STADIUM_GATE.rise,mouths:[[-1750,28],[-215,19]]},description:"西城终点站、金融区、体育场和媒体区的北部街道"},
    {id:"civic-north-bridge",gradeSkin:true,name:"北城大道 · 运河桥",type:"bridge",width:30,lanes:4,points:[[220,.08,-2010],[248,.08,-2010],[295,8.2,-2010],[474,8.2,-2010],[530,.08,-2010],[560,.08,-2010]],description:"北城公交沿带桥台和防护栏的桥面跨越运河"},
    {id:"civic-north",name:"北城公共服务大道",type:"arterial",width:30,lanes:4,sidewalkGaps:[[900,-2010,28,-1],[1740,-2010,28,-1,0]],points:[[560,.08,-2010],[1740,.08,-2010]],description:"连接东岸桥头、学校、医院和公共交通枢纽"},
    {id:"civic-south",sidewalkGaps:[[900,-1390,36],[1740,-1390,28]],name:"北城南横街",type:"street",width:22,lanes:2,points:[[547,.08,-1390],[1770,.08,-1390]],description:"中国尊、社区服务与文化区相连的横街"},
    {id:"civic-south-bridge",gradeSkin:true,name:"媒体区 · 运河桥",type:"bridge",width:22,lanes:2,points:[[216,.08,-1390],[244,.08,-1390],[292,7.6,-1390],[471,7.6,-1390],[518,.08,-1390],[547,.08,-1390]],description:"媒体区生活街以连续桥面接到中国尊和北城南横街"},
    {id:"civic-south-west",name:"媒体区生活横街",type:"street",width:22,lanes:2,points:[[-215,.08,-1390],[216,.08,-1390]],description:"媒体区住宅、公共广场与运河西岸桥头的连接横街"},
    {id:"port-gate",name:"东港物流大道",type:"arterial",width:32,lanes:4,sidewalkGaps:[[1740,-2010,28,-1,0]],points:dockRoad(false),smoothLane:true,
      dockOpenings:[[-1400,12,1,"ramp"],[-1190,22,-1],[-860,23],[254,22,-1]],description:"物流仓储、制造车间与码头之间的重型车辆通道"},
    {id:"port-cross",sidewalkGaps:[[1740,-860,28],[2380,-860,32]],lampSetouts:{104:{at:86,base:.41}},name:"港区生活横街",type:"street",width:23,lanes:2,points:[[1630,.08,-860],[2600,.08,-860]],description:"物流办公、餐饮、维修与货物中转的交叉街"},
    {id:"port-west",name:"东港西侧路",type:"arterial",width:28,lanes:4,sidewalkGaps:[[1740,-2010,30,-1,0],[1740,-2010,32,1,0]],points:dockRoad(true),smoothLane:true,
      dockOpenings:[[-2010,30,-1],[-2010,32,1],[-1730,8.4,-1,"drive"],[-1390,22],
        [-1190,22,1],[-860,23],[-410,28],[254,22,1]],pedestrianCuts:[[1740,-1730,8.4]],driveways:[{x:1740,z:-1730,side:-1,width:8.4}],description:"连接仓储、修造区、文化横街及滨江住区"},
    {id:"port-repair",sidewalkGaps:[[1740,-1190,28],[2380,-1190,32]],name:"东港修造街",type:"street",width:22,lanes:2,points:[[1740,.08,-1190],[2380,.08,-1190]],pedestrianCuts:[[1965,-1190,8.4]],driveways:[{x:1965,z:-1190,side:-1,width:8.4}],description:"修造厂房和物流班车连接港区的两条干道"},
    {id:"port-waterfront",name:"东港滨江社区路",type:"street",width:22,lanes:2,points:quayStreet(),smoothLane:true,
      frontStreet:{axis:0,quay:true,mouths:[[1740,28],[2380,32]]},description:"轮班车沿船坞住区转入物流大道，厂院两条近路通往鱼市和江岸"},
    {id:"oldtown-north",name:"骑楼北街",type:"street",width:22,lanes:2,sidewalkGaps:[[-1450,1200,10,-1],[-1060,1200,10,-1],[-170,1200,10,-1]],points:[[-1450,.08,1200],[560,.08,1200]],description:"两岸桥头、传统街市与骑楼店面的主要街道"},
    {id:"oldtown-south",name:"骑楼南街",type:"street",width:21,lanes:2,sidewalkGaps:[[-1450,2170,10,1],[-1060,2170,10,1],[-160.5,2170,10,1]],points:[[-1450,.08,2170],[470,.08,2170]],
      pedestrianCuts:[[430.71,2170,4.2]],driveways:[{x:430.71,z:2170,side:1,width:4.2},{x:430.71,z:2170,side:-1,width:4.2}],
      description:"老城住宅、学校与社区公园之间的南侧街道"},
    {id:"oldtown-west-local",name:"榕树巷",type:"street",width:10,lanes:2,smoothLane:true,aprons:[[-1060,1444,8.8],[-1060,1552,8.8],[-1060,1950,8.8]],points:banyanLane(),description:"住宅院落与旧厂房之间的社区巷道"},
    {id:"oldtown-east-local",name:"书铺巷",type:"street",width:10,lanes:2,smoothLane:true,aprons:[[-170,1552,8.8],[-162,1950,8.8]],points:bookLane(),description:"骑楼院落、书店与社区诊所之间的慢速生活巷"},
    {id:"oldtown-market-local",name:"菜市横巷",type:"street",width:10,lanes:2,smoothLane:true,aprons:[[-1060,1444,8.8]],points:marketLane(),description:"从骑楼北街西口绕过砖院，穿榕树巷通往菜市和骑楼中街"},
    {id:"oldtown-centre-local",name:"老城中横巷",type:"street",width:10,lanes:2,smoothLane:true,aprons:[[-1464,1950,8.8],[-1060,1552,8.8],[-530,1552,13.8],[-170,1552,8.8]],...centreLane(),description:"中部住宅、茶馆与市场之间的连续社区街道"},
    {id:"oldtown-south-local",name:"小学横街",type:"street",width:10,lanes:2,smoothLane:true,
      aprons:[[-1060,1950,8.8],[-530,1950,13.8],[-162,1950,8.8]],points:schoolLane(),
      pedestrianCuts:[[-1443,1950,3.9],[-991.65,1950,4.05],[-609.6,1950,4.2]],
      driveways:[{x:-609.6,z:1950,side:-1,width:4.2},{x:-609.6,z:1950,side:1,width:4.2}],
      description:"小学校园、诊所、街角公园与沿街店铺所在的横街"},
    {id:"oldtown-spine",name:"骑楼中街",type:"street",width:20,lanes:2,points:[[-530,.08,1090],[-530,.08,2250]],sidewalkGaps:[[-530,1090,14.10],[-530,1450,10,-1]],description:"菜市、餐馆、老城广场和住宅院落之间的主街"},
    {id:"oldtown-east",name:"老城东侧路",type:"street",width:20,lanes:2,points:[[350,.08,1090],[350,.08,2360]],sidewalkGaps:[[350,1090,14.10],[350,1552,10,-1],[350,1950,10,-1]],description:"沿河住宅、社区服务与南岸商业之间的道路"},
    {id:"oldtown-bridge",gradeSkin:true,name:"西湾跨江桥",type:"bridge",width:24,lanes:2,points:[[-1400,.08,610],[-1400,.08,638],[-1400,20,770],[-1400,20,975],[-1400,.08,1140],[-1400,.08,1200]],description:"西城与南岸骑楼城区之间的开放桥梁，平顺桥头接通骑楼北街"},
    {id:"airport-link",name:"西湾空港大道",type:"arterial",width:34,lanes:4,points:[[-2450,.08,1200],[-1650,.08,1200],[-1580,.08,1650],[-1560,.08,2240]],description:"航站楼、接驳公交、出租车与高速道路相接的空港大道"},
    {id:"airport-service",name:"空港接驳环路",type:"street",width:10,lanes:2,closed:true,points:[[-2085,.08,1419],[-1715,.08,1419],[-1715,.08,2210],[-2085,.08,2210],[-2085,.08,1419]],description:"航站楼、停车落客与接驳公交之间的慢速服务环路"},
    {id:"raffles-gate",name:"朝天门滨江路",type:"arterial",width:28,lanes:4,sidewalkGaps:[[2560,1890,26.88,-1,1],[1740,1180,20,-1,0],[1740,1890,28,1,0],[1740,1890,28,1,1],[1740,1890,19,-1,1]],points:[[1740,.08,1070],[1740,.08,1890],[2600,.08,1890]],description:"来福士的公交落客、江边商业与东岸社区街道"},
    {id:"wetland-road",name:"湿地社区路",type:"street",width:19,lanes:2,sidewalkGaps:[[2560,2200,26.88,1]],points:[[1730,.08,2200],[2560,.08,2200]],
      pedestrianCuts:[[2095,2200,8.9]],driveways:[{x:2095,z:2200,side:-1,width:8.9},{x:2095,z:2200,side:1,width:8.9}],
      description:"住宅与湿地公园入口之间的慢速社区道路，南北两侧有不设台阶的斑马线坡口"},
    {id:"wetland-east-link",name:"东岸社区东路",type:"street",width:19,lanes:2,smoothLane:true,points:eastBankLane(),description:"滨江路与湿地入口之间的住宅社区连接"},
    {id:"wetland-west-link",name:"东岸社区西路",type:"street",width:19,lanes:2,sidewalkGaps:[[1740,1890,28,1,0]],points:[[1740,.08,1890],[1740,.08,2200]],description:"朝天门落客区和湿地公园之间的生活街"},
    {id:"tower-walk",name:"花城步行轴",type:"walk",width:14,lanes:0,points:[[1000,.25,1400],[1000,.25,2030]],description:"围绕地标的步行、休憩、餐饮和广场活动轴线"},
    {id:"north-riverwalk",name:"北岸滨江西步道",type:"walk",width:12,lanes:0,points:[[-2250,.25,652],[267,.25,652]],description:"公园和旧城经运河口步桥接往文化轴"},
    {id:"north-riverwalk-east",name:"北岸滨江东步道",type:"walk",width:12,lanes:0,points:[[496,.25,652],[2650,.25,652]],description:"运河口步桥、剧院广场与东港滨水相连"},
    {id:"south-riverwalk",name:"南岸滨江绿道",type:"walk",width:12,lanes:0,points:[[-2300,.25,1050],[500,.25,1050],[1600,.25,1050],[2550,.25,1050]],description:"连接老城、广州塔片区、来福士与公共码头的步行骑行绿道"},
    // The regular 332 m light would stand inside the returning coach's
    // swept roof. Anchor it just beyond the signal on the east sidewalk.
    {id:"science-west",sidewalkGaps:[[-810,-1380,22,-1],[-810,-1340,18,1],[-810,-710,22,-1],[-810,-630,26]],name:"科创街西路",type:"street",width:22,lanes:2,lampSetouts:{332:{at:350,base:.41}},points:[[-810,.08,-1380],[-810,.08,-630]],description:"金融区、鸟巢南侧社区与旧城之间的实际连接"},
    {id:"science-east",name:"科创街东路",type:"street",width:18,lanes:2,points:scienceEast(),smoothLane:true,
      frontStreet:{axis:2,walkRise:.33,berm:"slopes",mouths:[[-1340,18,0,4],[-1050,18],[-630,34]]},
      description:"绕书院东门，经修伞巷两处出口，越过草坡抵达双院住区"},
    {id:"science-cross",sidewalkGaps:[[-890,-1050,26]],name:"科创生活横街",type:"street",width:18,lanes:2,points:[[-890,.08,-1050],[-215,.08,-1050]],description:"商店、书院和城市院落组成紧凑街道"},
    {id:"science-north",sidewalkGaps:[[-810,-1340,22],[-270,-1340,26]],name:"体育场南街",type:"street",width:18,lanes:2,points:[[-810,.08,-1340],[-215,.08,-1340]],description:"体育场活动区与日常住区的街边联系"},
    {id:"canal-city-cross",gradeSkin:true,name:"运河社区桥",type:"bridge",width:20,lanes:2,points:[[-215,.08,-1120],[248,.08,-1120],[298,11,-1120],[446,11,-1120],[506,.08,-1120],[900,.08,-1120]],description:"两岸生活街跨过真实运河，桥下保留船行与飞行空间"},
    {id:"canal-east-local",name:"运河东岸生活路",type:"street",width:18,lanes:2,points:[[810,.08,-1390],[810,.08,-410]],description:"北城、科技办公和旧港区之间的生活街"},
    {id:"west-bridge-approach",smoothLane:true,
      frontStreet:{river:true,axis:0,mouths:[[-1750,28,1],[-1400,24,-1]]},name:"西湾桥北接线",type:"street",width:22,lanes:2,points:marketLink(),description:"金融大道与跨江桥相接，长途公交实际通行"},
    {id:"oldtown-flower-link",name:"南岸社区连接",type:"street",width:20,lanes:2,points:[[550,.08,1200],[825,.08,1200]],
      sidewalkGaps:[[807.48,1200,4.44]],pedestrianCuts:[[807.48,1200,4.44]],description:"骑楼北街接通广州塔西街，补齐两片城区之间的道路"},
    {id:"oldtown-riverlane",name:"滨江生活街",type:"street",width:14,lanes:2,smoothLane:true,points:riverLane(),description:"从西湾桥脚顺江湾穿行，到骑楼中街与观景临停位"},
    {id:"flower-east-local",name:"花城东侧邻里路",type:"street",width:20,lanes:2,sidewalkGaps:[[1570,1180,20,null,0]],points:[[1570,.08,1180],[1570,.08,2200],[1740,.08,2200]],description:"新商住街区、南岸社区路和东岸湿地相连"},
    westAccess,
    westTerminal,
    eastAccess,
    {id:"science-south",name:"科创南侧街",type:"street",width:18,lanes:2,points:scienceSouth(),smoothLane:true,
      frontStreet:{axis:0,walkRise:.33,mouths:[[-270,34,1],[-215,19]]},
      description:"由西城联络路收窄，经居民门廊与社区诊所，接回旧城北延路"},
    {id:"flower-local-north",name:"东岸邻里北街",type:"street",width:20,lanes:2,sidewalkGaps:[[1740,1180,28],[1145,1180,30],[1570,1180,20,-1]],points:[[1145,.08,1180],[1740,.08,1180]],description:"广州塔东路、邻里商业与朝天门水岸相接"},
    eastTerminal,
  ]);
  ROADS.forEach(function(r){if(["ramp","bridge"].includes(r.type))r.points=gradeCorners(r.points,r.type==="bridge"?38:28);if(r.type==="ramp")r.smoothLane=true;});
  // Cut only the near sidewalk. Cutting the opposite one as well would
  // introduce four unnecessary gaps in the through promenade.
  for(var spur of ROADS.filter(function(r){return r.station;})){
    var avenue=ROADS.find(function(r){return r.id===spur.station.host;});
    if(!avenue.stationMouths)avenue.stationMouths=[];
    avenue.stationMouths.push({x:spur.points.at(-1)[0],z:spur.points.at(-1)[2],half:spur.width*.5});
    if(avenue.frontStreet)avenue.frontStreet.mouths.push([spur.points.at(-1)[0],spur.width,1]);
  }
  var JUNCTIONS=Object.freeze([
    {id:"flower-east-cross",x:1145,z:1630,phase:0,width:30},
    {id:"flower-west-cross",x:825,z:1630,phase:8,width:22},
    {id:"flower-pedestrian-cross",x:1000,z:1630,phase:15,width:26},
    {id:"flower-east-south",x:1145,z:2110,phase:16,width:30},
    {id:"financial-west-north",x:-1750,z:-1380,phase:10,width:28},
    {id:"financial-east-south",x:-890,z:-710,phase:23,width:26},
    {id:"cultural-west-cross",x:900,z:-410,phase:4,width:28},
    {id:"cultural-east-cross",x:1440,z:-410,phase:12,width:28},
    {id:"civic-services",x:900,z:-2010,phase:19,width:30},
    {id:"oldtown-market",x:-530,z:1200,phase:27,width:22},
    {id:"oldtown-south",x:-530,z:2170,phase:6,width:22},
    {id:"oldtown-centre",x:-530,z:1552,phase:42,width:20},
    {id:"port-cross",x:2380,z:-860,phase:11,width:32},
    {id:"science-west-cross",x:-810,z:-1050,phase:5,width:22},
    {id:"science-east-cross",x:-270,z:-1050,phase:18,width:22},
    {id:"flower-local-cross",x:1570,z:1630,phase:27,width:26}
  ]);
  // Both sides of a bend meet at a common cross-section. Moving a vehicle
  // along each chord's private normal teleports it by up to several metres
  // at the seam, even when the centreline is continuous.
  function joinFrame(a,c){
    if(!a)return c.normal;
    if(!c)return a.normal;
    var u=a.normal,v=c.normal,scale=1+u.x*v.x+u.z*v.z;
    if(scale<.1)throw new Error("Unrounded hairpin in viaduct");
    return {x:(u.x+v.x)/scale,z:(u.z+v.z)/scale,pitch:(u.pitch+v.pitch)*.5};
  }
  function segments(road){
    var result=[],total=0;
    for(var i=0;i<road.points.length-1;i++){
      var a=road.points[i],b=road.points[i+1],delta=b.map(function(v,j){return v-a[j];}),length=Math.hypot.apply(Math,delta);
      var seg={a:a,b:b,delta:delta,length:length,start:total};
      if(road.smoothLane){
        var span=Math.hypot(delta[0],delta[2]);
        seg.normal={x:delta[2]/span,z:-delta[0]/span,pitch:-Math.asin(delta[1]/length)};
      }
      result.push(seg);total+=length;
    }
    if(road.smoothLane){
      var first=joinFrame(road.closed?result[result.length-1]:null,result[0]);
      result.forEach(function(seg,i){
        seg.incoming=i?result[i-1].outgoing:first;
        seg.outgoing=i===result.length-1&&road.closed?first:joinFrame(seg,result[i+1]);
      });
    }
    return {segments:result,length:total};
  }
  // Static authored paths are shared across nearby curb cuts and map queries.
  // Dynamic routes carry their own _path and need no global lifetime.
  var authoredPaths=new Map(ROADS.map(function(road){return [road,segments(road)];}));
  function sample(road,distance,offset){
    var path=road._path||authoredPaths.get(road)||segments(road),parts=path.segments;
    distance=((distance%path.length)+path.length)%path.length;
    var low=0,high=parts.length-1;
    while(low<high){
      var mid=(low+high)>>>1;
      if(distance<parts[mid].start+parts[mid].length)high=mid;else low=mid+1;
    }
    var seg=parts[low],along=distance-seg.start,t=along/seg.length,side=offset||0;
    var nx,nz,yaw,pitch;
    if(seg.normal){
      var a=seg.incoming,c=seg.outgoing,n=seg.normal;
      nx=a.x+(c.x-a.x)*t;nz=a.z+(c.z-a.z)*t;
      // Blend the heading at the join, not over the whole of a long straight.
      var edge=t<.5?a:c,f=Math.max(0,1-Math.min(along,seg.length-along)/Math.min(9,seg.length*.5));
      yaw=Math.atan2(-(n.z+(edge.z-n.z)*f),n.x+(edge.x-n.x)*f);
      pitch=n.pitch+(edge.pitch-n.pitch)*f;
    }else{
      yaw=Math.atan2(seg.delta[0],seg.delta[2]);pitch=-Math.asin(seg.delta[1]/seg.length);
      nx=Math.cos(yaw);nz=-Math.sin(yaw);
    }
    return {x:seg.a[0]+seg.delta[0]*t+nx*side,y:seg.a[1]+seg.delta[1]*t,z:seg.a[2]+seg.delta[2]*t+nz*side,yaw:yaw,pitch:pitch};
  }
  // Cut both sidewalks at the actual road width, not the signal-table
  // width. Four of these junctions used to carry a stone slab across the
  // coach lane; the other two trapped the edge of its approach ramp.
  var arcadeCuts=new Map();
  function arcadeJunction(x,z,across,along){
    var avenue=ROADS.find(function(r){return r.id===along;});
    var street=ROADS.find(function(r){return r.id===across;});
    function cut(road,width,vertical){
      if(!arcadeCuts.has(road))arcadeCuts.set(road,[]);
      arcadeCuts.get(road).push({x:x,z:z,width:width,open:true,vertical:vertical});
    }
    cut(avenue,street.width,true);
    cut(street,avenue.width,false);
  }
  for(var axis of [[-530,"oldtown-spine"],[350,"oldtown-east"]]){
    arcadeJunction(axis[0],1200,"oldtown-north",axis[1]);
    arcadeJunction(axis[0],2170,"oldtown-south",axis[1]);
  }
  // The old north extension's two raised footways used to run
  // straight across all four lanes of the civic carriageway.
  arcadeJunction(-215,-2010,"civic-north-west","old-west-extension");
  // Recess the cross streets' raised ends at their T junctions.
  arcadeJunction(-215,-1390,"civic-south-west","old-west-extension");
  arcadeJunction(-215,-1340,"science-north","old-west-extension");
  arcadeJunction(-215,-1050,"science-cross","old-west-extension");
  arcadeJunction(-215,-630,"science-south","old-west-extension");
  arcadeJunction(-530,1552,"oldtown-centre-local","oldtown-spine");
  arcadeJunction(1440,-1390,"civic-south","cultural-east");
  arcadeJunction(900,-410,"cultural-cross","cultural-west");
  arcadeJunction(1440,-410,"cultural-cross","cultural-east");
  arcadeJunction(-530,1950,"oldtown-south-local","oldtown-spine");
  function curbPieces(b,id,a,c,road,side,corner){var dx=c[0]-a[0],dz=c[2]-a[2],length=Math.hypot(dx,dz),cuts=[];
    if(road.points.length>2)cuts.push([0,Math.min(1,12/length)],[Math.max(0,1-12/length),1]);
    if(corner)cuts.push(corner.end?[1-corner.curb/length,1]:[0,corner.curb/length]);
    (road.pedestrianCuts||[]).forEach(function(cut){
      var centre=((cut[0]-a[0])*dx+(cut[1]-a[2])*dz)/(length*length),half=cut[2]/(2*length);
      if(centre>=0&&centre<=1)cuts.push([Math.max(0,centre-half),Math.min(1,centre+half)]);
    });
    JUNCTIONS.forEach(function(j){var t=((j.x-a[0])*dx+(j.z-a[2])*dz)/(length*length),x=a[0]+dx*t,z=a[2]+dz*t;if(t>=0&&t<=1&&Math.hypot(x-j.x,z-j.z)<road.width/2+1){var half=(j.width/2+4)/length;cuts.push([Math.max(0,t-half),Math.min(1,t+half)]);}});
    // Every physical street crossing needs a curb opening, including unsignalled
    // side streets. A signal list is not a complete map of road connections.
    ROADS.forEach(function(other){if(other===road||other.type==="walk")return;authoredPaths.get(other).segments.forEach(function(s){var ex=s.delta[0],ez=s.delta[2],cross=dx*ez-dz*ex;if(Math.abs(cross)<.001)return;var ax=s.a[0]-a[0],az=s.a[2]-a[2],t=(ax*ez-az*ex)/cross,u=(ax*dz-az*dx)/cross;if(t<-.01||t>1.01||u<-.01||u>1.01)return;var y=a[1]+(c[1]-a[1])*t,oy=s.a[1]+s.delta[1]*u;if(Math.abs(y-oy)>.55)return;var half=(other.width/2+6)/(length*Math.max(.25,Math.abs(cross)/(length*Math.hypot(ex,ez))));cuts.push([Math.max(0,t-half),Math.min(1,t+half)]);});});
    cuts.sort(function(a,c){return a[0]-c[0];});cuts.push([1,1]);var cursor=0,index=0,yaw=Math.atan2(dx,dz),offset=road.width/2*side;
    cuts.forEach(function(cut){
      if(cut[0]-cursor>.0001){
        var p=a.map(function(v,i){return v+(c[i]-v)*cursor;});
        var q=a.map(function(v,i){return v+(c[i]-v)*cut[0];});
        // Keep the two bakery-side drain kerbs solid. With the old court
        // out of the roadway their crown must stand 16cm above asphalt
        // and 2cm above the walk, not 20cm above the crossing approach.
        var bakery=road.id==="flower-cross"&&Math.abs(p[0]-1587)<.001&&q[0]===1610;
        var lift=bakery ? .21 : .25;
        b.beam(id+"-"+index++,[p[0]+Math.cos(yaw)*offset,p[1]+lift,p[2]-Math.sin(yaw)*offset],
          [q[0]+Math.cos(yaw)*offset,q[1]+lift,q[2]-Math.sin(yaw)*offset],.28,"ivory");
      }
      cursor=Math.max(cursor,cut[1]);
    });
  }
  function raisedGaps(road,path){var gaps=[];
    if(road.type==="ramp")gaps.push([0,75],[path.length-90,path.length]);
    if(road.id==="north-ramp-west")gaps.push([93,219]);
    if(road.type==="bridge")gaps.push([0,30],[path.length-35,path.length]);
    if(road.id==="north-link")gaps.push([0,350],[460,790],[path.length-350,path.length]);
    if(road.id==="ring-express")[[1520,2450],[-1940,-2400],[2700,-1560],[-2390,-2400,55,260],[2540,-2400,272,55]].forEach(function(p){var best=Infinity,distance=0;path.segments.forEach(function(seg){var dx=seg.b[0]-seg.a[0],dz=seg.b[2]-seg.a[2],t=Math.max(0,Math.min(1,((p[0]-seg.a[0])*dx+(p[1]-seg.a[2])*dz)/(dx*dx+dz*dz))),delta=Math.hypot(seg.a[0]+dx*t-p[0],seg.a[2]+dz*t-p[1]);if(delta<best){best=delta;distance=seg.start+t*seg.length;}});gaps.push([distance-(p[2]||88),distance+(p[3]||88)]);});
    ROADS.forEach(function(other){if(other===road||other.type==="walk")return;var op=segments(other);path.segments.forEach(function(a){op.segments.forEach(function(c){var dx=a.delta[0],dz=a.delta[2],ex=c.delta[0],ez=c.delta[2],cross=dx*ez-dz*ex;if(Math.abs(cross)<.001)return;var ax=c.a[0]-a.a[0],az=c.a[2]-a.a[2],t=(ax*ez-az*ex)/cross,u=(ax*dz-az*dx)/cross;if(t<0||t>1||u<0||u>1||Math.abs(a.a[1]+t*a.delta[1]-c.a[1]-u*c.delta[1])>.55)return;var d=a.start+t*a.length,half=(other.width/2+7)/Math.max(.25,Math.abs(cross)/(Math.hypot(dx,dz)*Math.hypot(ex,ez)));gaps.push([d-half,d+half]);});});});return gaps;
  }
  function section(p,normal,offset,height){
    return [p[0]+normal.x*offset,p[1]+height,p[2]+normal.z*offset];
  }
  function topSkin(b,i,seg,width,sliced){
    // One continuous wearing course, with shared vertices at the miters.
    // A tilted slab end just .5 mm higher than its neighbour can intercept
    // a vertical tyre probe and hide the asphalt underneath at the seam.
    var w=width*.5,options={material:11,wx:3.1,wy:3.5};
    // With two bends in a sloping four-lane segment the miter is a
    // twisted quadrilateral. Share the centre ridge so neither pair
    // of lanes dissolves into a single long diagonal through the hill.
    if(sliced){
      for(var side of [-1,1]){
        var l=side<0?-w:0,r=side<0?0:w,base="wearing-course-"+i+"-"+side;
        var p=section(seg.a,seg.incoming,l,.19),q=section(seg.b,seg.outgoing,l,.19);
        var f=section(seg.b,seg.outgoing,r,.19),g=section(seg.a,seg.incoming,r,.19);
        b.triangle(base+"a",[p,q,f],"asphalt",options);
        b.triangle(base+"b",[p,f,g],"asphalt",options);
      }
      return;
    }
    var a=section(seg.a,seg.incoming,-w,.19),c=section(seg.b,seg.outgoing,-w,.19);
    var d=section(seg.b,seg.outgoing,w,.19),e=section(seg.a,seg.incoming,w,.19);
    b.triangle("wearing-course-"+i+"a",[a,c,d],"asphalt",options);
    b.triangle("wearing-course-"+i+"b",[a,d,e],"asphalt",options);
  }
  function raisedEdge(b,id,seg,road,side,height,width,tint,gaps){var cuts=gaps.map(function(g){return [Math.max(0,(g[0]-seg.start)/seg.length),Math.min(1,(g[1]-seg.start)/seg.length)];}).filter(function(g){return g[1]>g[0];}).sort(function(a,c){return a[0]-c[0];});cuts.push([1,1]);var cursor=0,index=0,yaw=Math.atan2(seg.delta[0],seg.delta[2]),offset=side*road.width/2;
    function at(t){
      var nx=seg.normal?seg.incoming.x+(seg.outgoing.x-seg.incoming.x)*t:Math.cos(yaw);
      var nz=seg.normal?seg.incoming.z+(seg.outgoing.z-seg.incoming.z)*t:-Math.sin(yaw);
      return [seg.a[0]+seg.delta[0]*t+nx*offset,seg.a[1]+seg.delta[1]*t+height,seg.a[2]+seg.delta[2]*t+nz*offset];
    }
    cuts.forEach(function(cut){
      if(cut[0]-cursor>.0001){
        var a=at(cursor),c=at(cut[0]),name=id+"-"+index++;
        if(road.type==="express"&&height<1){
          var span=Math.hypot(c[0]-a[0],c[1]-a[1],c[2]-a[2]);
          b.part(name,(a[0]+c[0])*.5,(a[1]+c[1])*.5-height+.64,(a[2]+c[2])*.5,
            width,.99,span+.065,side?"stone":tint,
            {yaw:Math.atan2(c[0]-a[0],c[2]-a[2]),pitch:-Math.asin((c[1]-a[1])/span)});
        }else b.beam(name,a,c,width,tint);
      }
      cursor=Math.max(cursor,cut[1]);
    });
  }
  // Preserve the wetland observation deck and its service spur, as well
  // as the whole runway aperture. A pier may slide along the same deck,
  // but must not migrate sideways off its crosshead.
  function reserveGround(p){
    return p.x>2545&&p.x<2657&&p.z>2355&&p.z<2460||
      p.x>2255&&p.x<2405&&p.z>2493&&p.z<2555||
      p.x> -2352&&p.x< -2261&&p.z>2320&&p.z<2480;
  }
  function viaductPier(b,road,survey,d){
    var express=road.type==="express",offset=road.width*.07+1.1;
    // At the civic crossing the western ramp bears on the south verge,
    // past both lanes and the tree walk. Keep the lamp and deck in place.
    var bearing=road.id==="north-ramp-west"&&d===483?d+20:d;
    var p=sample(survey,bearing,offset);
    if(express){
      // No columns in the two navigation channels. A pair of arched ribs
      // connects the actual shore bearings in each case.
      if((p.z>730&&p.z<1020)||(p.z< -2200&&p.x>280&&p.x<480))return null;
      if(reserveGround(p)){
        for(var shift=8;shift<=48&&reserveGround(p);shift+=8){
          p=sample(survey,d-shift,offset);
          if(reserveGround(p))p=sample(survey,d+shift,offset);
        }
        if(reserveGround(p))throw Error("Unresolved pier foundation: "+road.id+" "+d);
      }
    }
    var k=Math.round(d),bottom=express?-2.5:0;
    b.cylinder("viaduct-pier-"+k,p.x,(p.y-2+bottom)/2,p.z,1.25,p.y-2-bottom,1.25,"stone");
    b.part("pier-cap-"+k,p.x,p.y-2.2,p.z,road.width*.81,1.3,3.3,"silver",{yaw:p.yaw});
    b.part("pier-footing-"+k,p.x,.28,p.z,4.6,.56,5.2,"stone",{yaw:p.yaw});
    return d;
  }
  function navigationArc(b,road,survey,from,to){
    var mid=sample(survey,(from+to)/2),east=mid.x>2000,west=mid.x< -2000;
    var paint=east?[.82,.21,.085]:west?[.076,.38,.39]:[.45,.54,.59];
    var beacon=east?"gold":west?"teal":"ivory",rise=(to-from)*.13;
    var tag="channel-"+from+"-",ribs=[null,null],count=24;
    for(var i=0;i<=count;i++){
      var t=i/count,d=from+(to-from)*t,h=4*rise*t*(1-t);
      for(var j=0;j<2;j++){
        var side=j?1:-1,p=sample(survey,d,side*(road.width/2+1.2));
        var top=[p.x,p.y+h-.6,p.z],name=tag+j+"-"+i;
        if(i)b.beam(name+"-rib",ribs[j],top,1.18,paint,{material:21});
        if(i>0&&i<count){
          b.beam(name+"-hanger",[p.x,p.y-.64,p.z],top,.19,"silver");
          b.ball(name+"-beacon",p.x,p.y+h-.6,p.z,.65,.65,.65,beacon,{material:6,emission:1.38,solid:false});
        }
        // Extend the cross-tie out from the deck so the suspension rods
        // are mechanically connected, without entering a traffic lane.
        var foot=sample(survey,d,side*(road.width/2-1.6));
        b.beam(name+"-tie",[foot.x,p.y-.64,foot.z],[p.x,p.y-.64,p.z],.67,paint);
        ribs[j]=top;
      }
      if(i>1&&i<count-1&&i%3===0)b.beam(tag+"cross-"+i,ribs[0],ribs[1],.76,paint);
    }
  }
  function authorCapeBay(b,bay){
    var x=bay.x,y=bay.y,z=bay.z;
    var eyes={material:6,emission:.58,solid:false},paint={solid:false};
    // Cast the flared apron up against the deck, over cantilevered ribs.
    var rim=[[x+bay.from,z],[x+48,z-10.8],[x+71,z-10.8],[x+bay.to,z]];
    function corner(i,h){return [rim[i][0],y+h,rim[i][1]];}
    b.triangle("bay-paving-west",[corner(0,0),corner(2,0),corner(1,0)],"asphalt",{material:11});
    b.triangle("bay-paving-east",[corner(0,0),corner(3,0),corner(2,0)],"asphalt",{material:11});
    b.triangle("bay-base-west",[corner(0,-.58),corner(1,-.58),corner(2,-.58)],"stone");
    b.triangle("bay-base-east",[corner(0,-.58),corner(2,-.58),corner(3,-.58)],"stone");
    for(var i=0;i<3;i++){
      var a=rim[i],q=rim[i+1],yaw=Math.atan2(q[0]-a[0],q[1]-a[1]);
      b.part("bay-edge-"+i,(q[0]+a[0])/2,y+.18,(q[1]+a[1])/2,.27,1.52,
        Math.hypot(q[0]-a[0],q[1]-a[1])+.14,"stone",{yaw:yaw});
      b.beam("bay-rail-"+i,corner(i,1.02),corner(i+1,1.02),.19,"silver");
      for(var k=0;k<4;k++)b.ball("bay-marker-"+i+"-"+k,
        a[0]+(q[0]-a[0])*k/4,y+1.13,a[1]+(q[1]-a[1])*k/4,.14,.09,.14,"warm",eyes);
    }
    [44,50,57,64,71,78,85,92,99].forEach(function(d){
      var end=z-Math.min(10.7,(d-bay.from)*.9,(bay.to-d)*10.8/37);
      b.beam("bay-brace-"+d,[x+d,y-2,z+1.8],[x+d,y-.74,end+.43],.65,"teal");
    });
    // A bus-stop-style shade and a sea-facing timber bench behind the car.
    [-1,1].forEach(function(sign){
      b.cylinder("bay-canopy-post-"+sign,x+63+2.35*sign,y+1.54,z-7.3,.11,3.08,.11,"teal");
      b.part("bay-stool-"+sign,x+63+1.52*sign,y+.23,z-8.3,.2,.46,.63,"silver");
    });
    b.part("bay-visor",x+63,y+3.1,z-8.53,5.6,.18,3.33,"teal");
    b.part("bay-light",x+63,y+2.955,z-8.9,4.25,.09,.19,"white",eyes);
    b.part("bay-seat",x+63,y+.49,z-8.3,4.05,.13,.62,"warm");
    b.part("bay-backrest",x+63,y+.78,z-7.97,4.05,.42,.095,"warm");
    // Reflective parking sign facing approaching traffic, with a raised P.
    b.cylinder("bay-sign-post",x+47,y+1.52,z-8,.078,3.04,.078,"silver");
    b.part("bay-sign",x+47,y+3.1,z-8,.14,1.68,1.42,"blue");
    [[0,-.30,1.14,.14],[.27,.30,.61,.14],[.55,0,.14,.65],[.02,0,.14,.65]].forEach(function(s,i){
      b.part("bay-sign-P-"+i,x+46.9,y+3.1+s[0],z-8+s[1],.055,s[2],s[3],"white",eyes);
    });
    var car=bay.car;
    function mark(dx,dz){return [car.x+dx*Math.cos(car.yaw)+dz*Math.sin(car.yaw),y+.026,
      car.z-dx*Math.sin(car.yaw)+dz*Math.cos(car.yaw)];}
    [-1,1].forEach(function(side){
      b.beam("bay-outline-"+side,mark(side*1.58,-3),mark(side*1.58,3),.09,"ivory",paint);
      for(var k=8;k<=26;k+=6)b.beam("bay-arrow-"+side+"-"+k,mark(side*1.04,k-1.5),mark(0,k),.17,"warm",eyes);
    });
    b.beam("bay-outline-tail",mark(-1.58,-3),mark(1.58,-3),.09,"ivory",paint);
    for(var k=42;k<=101;k+=6)b.part("bay-dash-"+k,x+k,y+.024,z-.02,2.85,.036,.19,"ivory",paint);
  }
  // Paint has no collision, light source or skyline contribution. A run
  // stores its original insertion point, not a second copy of the road.
  // Audit and WebGL both execute this exact lane-spacing/crossing routine.
  function paintRoad(b,road){
    var path=authoredPaths.get(road),survey={_path:path};
    var gaps=road.type==="express"?raisedGaps(road,path):[];
    for(var lane=1;lane<road.lanes;lane++){
      var offset=(lane/road.lanes-.5)*road.width;
      var spacing=road.type==="express"?19:14;
      for(var distance=4;distance<path.length-4;distance+=spacing){
        // The median already separates traffic. Only paint its merge openings.
        if(road.type==="express"&&offset===0&&!gaps.some(function(g){return distance>=g[0]&&distance<=g[1];}))continue;
        var a=sample(survey,distance,offset),c=sample(survey,Math.min(distance+spacing*3/7,path.length-.1),offset);
        // One set of markings in the 90 m shared by both routes.
        if(road.id==="science-south"&&a.x< -720)continue;
        if(road.id==="science-east"&&c.z> -644)continue;
        if(road.id==="west-connector"&&a.x<WOODLAND_CROSSING.x+4.6&&c.x>WOODLAND_CROSSING.x-4.6)continue;
        if(road.id==="flower-west"&&a.z<GOOSE_CROSSING.z+8&&c.z>GOOSE_CROSSING.z-8)continue;
        b.beam("lane-line-"+lane+"-"+Math.round(distance),[a.x,a.y+.25,a.z],[c.x,c.y+.25,c.z],.14,lane===road.lanes/2?"gold":"ivory",{material:6,emission:.06,solid:false});
      }
    }
  }
  // Permanent wire codes for words in grouped road IDs. Never reuse a
  // letter. Reordering the road table cannot retarget a replay. New words
  // keep the complete original ID, as do old packets and single-road runs.
  var PAINT_WORDS=Object.freeze({
    a:"access",b:"airport",c:"approach",d:"bridge",e:"canal",f:"centre",g:"city",h:"civic",
    i:"connector",j:"cross",k:"cultural",l:"detour",m:"east",n:"express",o:"extension",
    p:"financial",q:"flower",r:"gate",s:"link",t:"local",u:"market",v:"north",w:"old",
    x:"oldtown",y:"port",z:"raffles",A:"rail",B:"rain",C:"ramp",D:"repair",E:"return",
    F:"ring",G:"river",H:"riverlane",I:"road",J:"science",K:"service",L:"south",
    M:"spine",N:"terminal",O:"waterfront",P:"west",Q:"wetland",R:"woodland"
  });
  var paintLetters=new Map(Object.entries(PAINT_WORDS).map(([letter,word])=>[word,letter]));
  function packRoadId(id){
    if(typeof id!=="string")return id;
    // A literal leading tilde must not select another road's code.
    if(id.startsWith("~"))return "~"+id;
    var letters=id.split("-").map(word=>paintLetters.get(word));
    return letters.every(Boolean)?"~"+letters.join(""):id;
  }
  function paintRoadId(id){
    if(typeof id!=="string"||!id.startsWith("~"))return id;
    if(id.startsWith("~~"))return id.slice(1);
    var words=id.slice(1).split("").map(letter=>PAINT_WORDS[letter]);
    if(!words.length||!words.every(Boolean))throw new Error("Invalid road paint code: "+id);
    return words.join("-");
  }
  // Only the first offset needs translation when the scene prepends downtown.
  function packPaintRuns(runs){
    function single(run){return run.road!=null&&run.at!=null&&Object.keys(run).length===2;}
    var packed=[];
    for(var i=0;i<runs.length;){
      var first=runs[i++],end=i;
      if(single(first))while(end<runs.length&&single(runs[end]))end++;
      if(end===i){packed.push(first);continue;}
      var roads=[packRoadId(first.road)];
      for(;i<end;i++)roads.push(runs[i].at-runs[i-1].at,packRoadId(runs[i].road));
      packed.push({roads:roads,at:first.at});
    }
    return packed;
  }
  // Whole blocks use the same ordered v2 street runs as shop fronts.
  // Test emission at packet precision, including the triangle layout.
  function blockRelief(b,key,draw,visit,reserve){
    if(!visit&&!b.paintRuns)return draw(b);
    var batch=fabric().streetBatch(b,key,visit,function(label,v){
      return !v[17]&&Math.fround(v[v[16]===3?14:12])<1.8&&!(reserve&&reserve(label));
    });
    // A run outside an existing site may cover adjacent, separately
    // authored sites. Let the real builder own every origin, count and
    // streaming flush. Only the draw callback uses the record filter.
    if(!b.current)batch.out.site=function(id,name,x,z,description,author,metadata){
      return b.site(id,name,x,z,description,function(){author(batch.out);},metadata);
    };
    draw(batch.out);
    var run=batch.finish();
    run.v=2;
    return run;
  }
  function paintLayers(packed,runs){
    var b=new G.Builder("metro"),spans=[],previous=0,paintAt=0;
    function solidUntil(end){
      if(end>previous)spans.push({paint:false,start:previous,end:end});
      previous=end;
    }
    function paintUntilNow(run){
      var end=b.objects.length*G.STRIDE;
      if(end>paintAt)spans.push({paint:true,start:paintAt,end:end,run:run});
      paintAt=end;
    }
    function drawRoad(id){
      var road=ROADS.find(function(r){return r.id===id;});
      if(!road||road.type==="walk"||!(road.lanes>1))throw new Error("Invalid road paint run: "+id);
      b.site("road-"+road.id,road.name,0,0,road.description,function(builder){paintRoad(builder,road);});
    }
    for(var run of runs){
      var at=run.at*G.STRIDE;
      if(!Number.isInteger(run.at)||at<previous||at>packed.length)
        throw new Error("Invalid road paint / guideway offset: "+run.at);
      solidUntil(at);
      if(run.roads!==undefined){
        var roads=run.roads;
        if(Object.keys(run).length!==2||!Array.isArray(roads)||roads.length<3||roads.length%2!==1)
          throw new Error("Invalid road paint group");
        for(var j=0;j<roads.length;j+=2){
          if(j){
            var step=roads[j-1];
            if(!Number.isSafeInteger(step)||step<=0||at+step*G.STRIDE>packed.length)
              throw new Error("Invalid road paint step: "+step);
            at+=step*G.STRIDE;
            solidUntil(at);
          }
          drawRoad(paintRoadId(roads[j]));
          paintUntilNow(run);
        }
        continue;
      }
      if(run.alley!=null||run.stops!=null){
        var stops=run.stops!=null,key=stops?"rail stops "+run.stops:run.alley;
        var block=typeof run.alley==="string"&&run.alley.startsWith("block-");
        var author=siteAuthor(run.alley);
        if(run.road!=null||run.surface!=null||run.rail!=null||
           (block||author)&&(run.v!==2||run.fronts!==undefined)||
           stops&&(run.alley!=null||run.v!==undefined||run.fronts!==undefined)||
           !Number.isInteger(run.kept)||run.kept<=0||!Number.isInteger(run.relief)||run.relief<=0||
           at+run.kept*G.STRIDE>packed.length)throw new Error("Invalid street relief run: "+key);
        var visit=function(kept,detail,v){
          var start=at+kept*G.STRIDE;
          if(detail){
            if(start>previous){paintUntilNow(run);solidUntil(start);}
          }else{
            // Reject shifted or stale recipes before a single GPU upload.
            // Actual slabs, bright lamps and collision use the base packet.
            for(var k=0;k<G.STRIDE;k++)if(Math.fround(v[k])!==packed[start+k])
              throw new Error("Street relief mismatch: "+key+" at "+kept+"/"+k);
          }
        };
        var rebuilt=stops?railWorld().replayStops(b,run.stops,visit):
          author?author(b,visit):
          block?neighborhoods().authorBlock(b,key,visit):
          fabric().replayStreetRelief(b,run.alley,visit,run.fronts,run.v);
        if(rebuilt.kept!==run.kept||rebuilt.relief!==run.relief||stops&&rebuilt.stops!==run.stops)
          throw new Error("Street relief count mismatch: "+key);
        paintUntilNow(run);solidUntil(at+run.kept*G.STRIDE);
        continue;
      }
      if(run.surface!=null){
        var draw=run.surface==="tideline"?southShore()?.tideline:
          run.surface==="vault"?railWorld()?.vaultInterior:
          typeof run.surface==="string"&&run.surface.startsWith("cave-")&&railWorld()?.replayLandscape?
            builder=>railWorld().replayLandscape(builder,run.surface,packed.subarray(at-G.STRIDE,at)):null;
        if(run.road!=null||run.rail!=null||!draw)throw new Error("Invalid surface run: "+run.surface);
        var first=b.objects.length;
        draw(b);
        // A future physical/illuminating addition must stay in the base
        // packet, where the Worker, map, light list and skyline read it.
        if(b.objects.length===first)throw new Error("Empty surface run: "+run.surface);
        for(var n=first;n<b.objects.length;n++){
          var v=b.objects[n].values;
          if(v[17]||Math.fround(v[v[16]===3?14:12])>=1.8)throw new Error("Not visual only: "+b.objects[n].id);
        }
      }else if(run.rail!=null){
        var loops=railLoops();
        if(run.road!=null||!loops||!loops.LINES.some(function(l){return l.id===run.rail;}))
          throw new Error("Invalid guideway run: "+run.rail);
        loops.infrastructure(b,run.rail);
      }else drawRoad(run.road);
      paintUntilNow(run);
    }
    solidUntil(packed.length);
    return {packed:b.finish().packed,spans:spans};
  }
  // Diagnostics may request the contiguous original for hashing. Production
  // uses the spans directly, never allocating a second copy of the city.
  function expandPaint(packed,runs){
    if(!runs||!runs.length)return packed;
    var layers=paintLayers(packed,runs),full=new Float32Array(packed.length+layers.packed.length),offset=0;
    for(var span of layers.spans){
      full.set((span.paint?layers.packed:packed).subarray(span.start,span.end),offset);
      offset+=span.end-span.start;
    }
    return full;
  }
  function riverSidewalk(b,seg,index,side,width){
    var x=(seg.a[0]+seg.b[0])/2;
    // Leave open aprons at the bridge foot and both through streets.
    if(x< -1387||x>=336||side<0&&x> -544&&x< -516)return;
    var half=side*width*.5,outer=half+side*4;
    function edge(p,n){
      var q=section(p,n,outer,.35);
      // The shop walk remains on the original southern frontage. The
      // quay widens only on the inside of a cove, up to that same line.
      if(side<0&&p[0]>=-1349&&p[0]<=179)q[2]=1101;
      return q;
    }
    var a=section(seg.a,seg.incoming,half,.35),c=section(seg.b,seg.outgoing,half,.35);
    var d=edge(seg.b,seg.outgoing),f=edge(seg.a,seg.incoming);
    // The side street's 3.9 m slab reaches only 13.95 m from its axis.
    // Land both ends inside it: the miter initially opened a 5–40 cm drop
    // into the river mud on the way from the fish shop to the chess table.
    if(side<0){
      if(seg.b[0]===-544)c[0]=d[0]=-530-13.8;
      if(seg.a[0]===-516)a[0]=f[0]=-530+13.8;
    }
    var id="river-walk-"+index+"-"+side,stone={material:24,wx:1.74,wy:.98};
    b.triangle(id+"-a",[a,c,d],"stone",stone);
    b.triangle(id+"-b",[a,d,f],"stone",stone);
    // The first miter starts a metre short of the bridge. Land both
    // sides on its wearing course without lifting the through lane.
    if(index===1){
      var sill=[-1388.04,.26,a[2]+side*.025],heel=[-1388.04,.26,f[2]-side*.025];
      var first=[a[0]+.04,.426,sill[2]],last=[f[0]+.04,.426,heel[2]];
      b.triangle(id+"-sill",[sill,first,last],"stone",stone);
      b.triangle(id+"-heel",[sill,last,heel],"stone",stone);
    }
    // Meet the bakery's .36 m slab all along its side. A fan follows
    // the outside of the ten curved bays at the bridge. A straight
    // join used to leave bare soil at the bend and a step across the
    // walk in front of the first arch.
    if(side<0&&seg.a[0]>=-1371&&seg.a[0]<-1337){
      var turn=[-1352.3,.354,1103.1];
      if(seg.a[2]>1106){
        var l=[turn[0],turn[1],Math.min(1171.52,f[2])];
        var r=seg.b[2]===1106?turn:[turn[0],turn[1],d[2]];
        b.triangle(id+"-inset",[f,d,r],"stone",stone);
        b.triangle(id+"-return",[f,r,l],"stone",stone);
      }else{
        b.triangle(id+"-corner",[f,d,turn],"stone",stone);
        if(seg.a[0]===-1349){
          var toe=[d[0],turn[1],turn[2]];
          b.triangle(id+"-apron",[turn,d,toe],"stone",stone);
          b.triangle(id+"-heel",[d,[d[0]+3,turn[1],d[2]],toe],"stone",stone);
        }
      }
    }
    a[1]-=.08;c[1]-=.08;
    b.beam("curb-"+index+"-"+side,a,c,.16,"ivory",{material:23});
  }
  // Clip the six yard surfaces to precisely the same miter vertices as
  // the street, not an axis-aligned bounding rectangle of each bend.
  function yardRim(id,side,west,east){
    var road=ROADS.find(function(r){return r.id===id;}),points=[];
    for(var seg of authoredPaths.get(road).segments.slice(road.courtStart||0)){
      var a=section(seg.a,seg.incoming,side*road.width*.5,0);
      var c=section(seg.b,seg.outgoing,side*road.width*.5,0);
      var l=Math.max(a[0],west),r=Math.min(c[0],east);
      if(l>=r)continue;
      var slope=(c[2]-a[2])/(c[0]-a[0]);
      if(!points.length)points.push([l,a[2]+(l-a[0])*slope]);
      points.push([r,a[2]+(r-a[0])*slope]);
    }
    if(points[0][0]!==west||points.at(-1)[0]!==east)throw new Error("Missing courtyard rim: "+id);
    return points;
  }
  // Clip only fixed, straight approaches. Elsewhere road and walk share
  // the same miter vertices; a rectangular verge would split at each bend.
  function dockWalk(b,road,seg,i,side){
    var a=seg.a,c=seg.b,start=seg.incoming,end=seg.outgoing,h=road.width*.5;
    var tag="dock-walk-"+i+"-"+side;
    function tile(key,u,v,from,to,rise=.35,finish=.35){
      var near=section(u,from,h*side,rise),far=section(v,to,h*side,finish);
      var left=section(u,from,(h+4)*side,rise),right=section(v,to,(h+4)*side,finish);
      var stone={material:24,wx:1.42,wy:1.1};
      if(u[2]===v[2]&&rise===finish){
        // A 553 m long, 4 m thin triangle loses sub-centimetre barycentrics
        // at the station mouth in the native Float32 floor query.
        b.part(key+"-stone",(u[0]+v[0])*.5,u[1]+rise-.14,(near[2]+left[2])*.5,
          v[0]-u[0],.28,4,"stone",stone);
      }else{
        b.triangle(key+"-a",[near,far,right],"stone",stone);
        b.triangle(key+"-b",[near,right,left],"stone",stone);
      }
      b.beam(key+"-kerb",section(u,from,side*(h+.08),rise-.08),section(v,to,side*(h+.08),finish-.08),
        .16,"ivory",{material:23});
    }
    if(!seg.delta[2]){
      // Keep the original 41 cm platform-side pavement and the opening
      // opposite the eastern terminal; meet the 43 cm dock walk gradually.
      var east={x:0,z:-1},corner=[2320,.08,-2010],p=a;
      if(side>0){
        var mouth=road.stationMouths[0];
        tile(tag+"-station",a,[mouth.x-mouth.half,.08,-2010],start,east,.33,.33);
        p=[mouth.x+mouth.half,.08,-2010];
      }else p=[a[0]+14,.08,-2010];
      tile(tag+"-avenue",p,corner,east,east,.33,.33);
      tile(tag+"-bend",corner,c,east,end,.33,.35);
      return;
    }
    if(!seg.delta[0]){
      var straight={x:1,z:0};
      for(var opening of road.dockOpenings){
        if(opening[2]&&opening[2]!==side)continue;
        var centre=opening[0],half=opening[1]*.5;
        if(centre<a[2]||centre>c[2])continue;
        if(opening[3]==="ramp"){
          // Project the full ramp width, not a 12 m axis-aligned notch.
          straight={x:1,z:-8/30};half*=Math.hypot(straight.x,straight.z);
        }
        var before=[a[0],a[1],centre-half],after=[a[0],a[1],centre+half];
        if(before[2]>a[2])tile(tag+"-lead",a,before,start,straight);
        if(after[2]<c[2])tile(tag+"-trail",after,c,straight,end);
        if(opening[3]==="drive"){
          b.part("driveway-ramp-"+i+"-"+side+"-0",a[0]+side*(h+2),a[1]+.15,centre,
            4,.22,opening[1],"stone",{material:24,wx:.43,wy:.37,roll:side*Math.atan(.14/4)});
        }
        return;
      }
    }
    tile(tag,a,c,start,end);
  }
  // The three apartment footways beside the bridge sit at .389 m.
  // Join their west flank to the bank without laying a rectangular
  // podium across its bends. Tuck the stone below the doors (.36 m)
  // and below the existing sloped grass, then feather it into the park.
  function courtApron(b,key,u,v){
    var start=Math.max(457,u[2]),end=Math.min(595.22,v[2]);
    if(end<=start)return;
    function edge(z){
      var along=(z-u[2])/(v[2]-u[2]);
      var y=-.10+Math.min(1,(z-457)/6)*.456;
      return [[u[0]+along*(v[0]-u[0])-.12,y,z],[-1725.65,y,z]];
    }
    function strip(label,a,c){
      if(c<=a)return;
      var p=edge(a),q=edge(c),opts={material:24,wx:1.6,wy:1.8};
      b.triangle(key+"-court-"+label+"-a",[p[0],q[0],q[1]],"stone",opts);
      b.triangle(key+"-court-"+label+"-b",[p[0],q[1],p[1]],"stone",opts);
    }
    strip("fall",start,Math.min(end,463));
    strip("land",Math.max(start,463),end);
  }

  // Leave a continuous approach to the market's original north edge
  // (z=270), including the separate river path at x=2134. On the factory
  // side the footway falls to grade, with two level paths across the lawn.
  function quayWalk(b,key,u,v,side,stone){
    if(side<0){
      var landing=function(p){
        // Beyond the ends of the residential block, meet the low ground.
        return p[0]<1790.5||p[0]>2319.5?[p[0],-.10,p[2]+3.6]:[p[0],.356,270.12];
      };
      b.triangle(key+"-court-a",[u,landing(v),v],"stone",stone);
      b.triangle(key+"-court-b",[u,landing(u),landing(v)],"stone",stone);
    }else{
      var heel=function(p){return [p[0],-.10,p[2]-3.6];};
      var soil={material:7,wx:2.2,wy:3.4};
      b.triangle(key+"-slope-a",[u,v,heel(v)],"leaf",soil);
      b.triangle(key+"-slope-b",[u,heel(v),heel(u)],"leaf",soil);
    }
  }
  function quayPaths(b){
    for(var gate of QUAY_CUTS){
      var from=89.4,to=gate.z-14.8;
      b.part("factory-path-"+gate.x,gate.x,.18,(from+to)*.5,6,.356,to-from,"stone",
        {material:24,wx:1.7,wy:.88});
    }
    // Gabled rain passage between the west homes and the market. Keep
    // the six metre line between columns clear all the way to the street.
    var x=QUAY_CUTS[0].x,z=244;
    for(var side of [-1,1]){
      b.part("market-roof-"+side,x+side*2,4.76,z,4.14,.18,44,"teal",{material:21,roll:-side*.21});
      b.part("market-gutter-"+side,x+side*4,4.27,z,.18,.23,44,"silver",{material:21});
    }
    for(var station of [-18,-6,6,18]){
      for(var side of [-1,1]){
        b.cylinder("market-post-"+station+"-"+side,x+side*3.46,2.38,z+station,.14,4.16,.14,"brick",{material:21});
      }
      b.part("market-tie-"+station,x,4.27,z+station,7.4,.27,.22,"gold",{material:21});
      b.part("market-light-"+station,x,4.08,z+station,2.4,.12,.17,"warm",
        {solid:false,material:6,emission:2.2,parameter:7});
    }
  }
  // Leave a level outer promenade at the two paired entrances. Only the
  // inner 2.4 m falls to the carriageway, with a 2.6 m flare on each side.
  function galleryKerb(b,key,stone,a,c,from,to,edge,side){
    function at(out,d,rise=.33){
      var p=section(a,from,edge+out*side,rise),q=section(c,to,edge+out*side,rise);
      return p.map((v,i)=>v+(q[i]-v)*d/Math.abs(c[2]-a[2]));
    }
    var end=Math.abs(c[2]-a[2]),mouth=at(0,0,.19),low=at(0,2.6,.19);
    var high=at(0,5.6),last=at(0,end),inside=at(2.4,0),pivot=at(2.4,2.6),far=at(2.4,end);
    var outside=at(4,0),outer=at(4,end);
    [[mouth,low,inside],[inside,low,pivot],[pivot,low,high],[pivot,high,last],
      [pivot,last,far],[inside,far,outer],[inside,outer,outside]].forEach(function(face,i){
      b.triangle(key+"-ramp-"+i,face,"stone",stone);
    });
    b.beam(key+"-lip",at(.08,5.6,.25),at(.08,end,.25),.16,"ivory",{material:23});
  }
  // Continue the low edge through every miter, including both ends of the
  // bus straight. A square 14 cm lip catches a heel inside the traffic lane.
  // The office walk has a continuous shallow crossfall. At the east-side
  // shops and bus stop, keep a level landing behind a narrower 1.4 m ramp.
  function financeKerb(b,key,stone,a,c,from,to,edge,side){
    function profile(p,n){
      var outer=section(p,n,edge+side*4,.33);
      var narrow=side>0||p[2]>=-850&&p[2]<=-602;
      return [section(p,n,edge,.19),narrow?section(p,n,edge+side*1.4,.33):outer,outer];
    }
    var [low,inner,outside]=profile(a,from),[toe,far,end]=profile(c,to),faces=[];
    if(a[2]===-699||a[2]===-721){
      // The table reaches 5.5 m beyond the street mouth, then drops over 5 m.
      var sign=Math.sign(c[2]-a[2]),top=[low[0],a[1]+.33,a[2]+5.5*sign];
      var corner=outside;
      low=[low[0],low[1],a[2]+10.5*sign];
      inner=[inner[0],inner[1],low[2]];outside=[outside[0],outside[1],low[2]];
      faces.push([section(a,from,edge,.33),corner,top],[corner,outside,top],
        [top,outside,inner],[top,inner,low]);
    }
    faces.push([low,inner,far],[low,far,toe]);
    if(inner!==outside)faces.push([inner,outside,end]);
    if(far!==end)faces.push([inner,end,far]);
    faces.forEach(function(face,i){
      b.triangle(key+"-flare-"+i,face,"stone",stone);
    });
  }
  // Share the threshold survey with the walking map. These are short
  // approaches off the pavement, never part of the motor network.
  var southEntries=[
    ["dim-sum","点心巷",-1597.25,-686.6,.356,2.75,-1],
    ["books","书铺巷",-1494.5,-686.6,.356,2.54,-1],
    ["gallery","画廊巷",-1395.5,-686.6,.356,2.88,-1],
    ["metro","南街站梯",-1276,-688.2,.495,4.8,-1],
    ["bronze-court","铜廊会客厅",-1172,-697.41,.412,13.39,-1],
    ["cycles","单车架",-1023,-690.4,.454,15,-1],
    ["lockers","信柜",-970,-686.45,.36,4.55,-1],
    ["jin-mao","金茂折扇廊",-1500,-783.78,.696,16,1],
    ["skywalk","环球西侧望楼坡",-1113,-862.74,.356,4.7,1]
  ];
  var SOUTH_WALKS=Object.freeze(southEntries.map(function([id,name,center,z,y,half]){
    var x=id==="bronze-court"?-1173.1:center;
    // The paving under the parcel locker continues beyond its back.
    if(id==="lockers")z=-688.24;
    var road=ROADS.find(r=>r.id==="financial-south");
    var seg=authoredPaths.get(road).segments.find(s=>s.a[0]<=x&&s.b[0]>x);
    var k=(x-seg.a[0])/seg.delta[0];
    var points=[[x,seg.a[1]+k*seg.delta[1],seg.a[2]+k*seg.delta[2]],[x,y,z]];
    if(id==="bronze-court")points.push([x,.416,-683.62]);
    if(id==="jin-mao")points.push([x,.70,-818.5],[x,.36,-821.5],[x,.36,-826]);
    if(["dim-sum","books","gallery","metro","bronze-court"].includes(id)){
      var connector=ROADS.find(r=>r.id==="west-connector");
      var span=authoredPaths.get(connector).segments.find(s=>s.a[0]<=x&&s.b[0]>x);
      // Retain the old northern arrival. The narrower south doorway
      // centres 29 cm east of that first point.
      if(id==="bronze-court")points.push([-1172.81,.416,-670.92],[x,.416,-646.25]);
      if(id==="metro")points.push([x,.495,-659.5]);
      var t=(x-span.a[0])/span.delta[0];
      points.push([x,span.a[1]+span.delta[1]*t,span.a[2]+span.delta[2]*t]);
    }
    return {id:"south-"+id,name:name,type:"walk",width:id==="bronze-court"?3.3:Math.min(2*half,5),points:points};
  }).concat(pageWalk()));

  // Share the gallery approach with the walkers and the foot planner.
  function pageWalk(){
    var road=ROADS.find(r=>r.id==="west-connector"),p=authoredPaths.get(road).segments.find(s=>s.a[0]===-1983);
    return {id:"west-page-hall",name:"翻页坡 · 老厂画廊",type:"walk",width:5,
      points:[p.a,section(p.a,p.incoming,15.86,.33),[-1983,1.35,-714],[-1983,1.35,-745],
        [-1993,1.35,-756],[-2008,.36,-779.14],[-2008,.36,-818.9]]};
  }

  // Keep the old passages, station stairs, cycle stand and lockers. Join
  // each to the outside of the actual miter, not a straight offset from z.
  function southCourt(b,road,path){
    var tile={material:24,wx:1.38,wy:.87};
    // Lap the 4 m pavement by 15 mm. The 2 mm cap keeps the green
    // shoulder from surfacing along the edge after Float32 conversion.
    var reach=road.width*.5+3.985,rise=road.frontStreet.walkRise+.002;
    // Cut long aprons at each miter. A single chord across the thirty
    // metre cycle stand would fall behind the steep side of the berm.
    function walk(id,x,z,y,half,side){
      var lo=x-half,hi=x+half;
      for(var [i,seg] of path.segments.entries()){
        var a=section(seg.a,seg.incoming,side*reach,rise),c=section(seg.b,seg.outgoing,side*reach,rise);
        if(a[0]>=hi||c[0]<=lo)continue;
        var cut=x=>a.map((v,j)=>v+(c[j]-v)*(x-a[0])/(c[0]-a[0]));
        var p=cut(Math.max(lo,a[0])),q=cut(Math.min(hi,c[0])),key=id+"-"+i;
        var u=[p[0],y,z],v=[q[0],y,z];
        b.triangle(key+"-a",[p,q,v],"stone",tile);
        b.triangle(key+"-b",[p,v,u],"stone",tile);
        // Return to the old grass level on both flanks of each path.
        for(var dir of [-1,1]){
          if(dir<0?a[0]>lo:c[0]<hi)continue;
          var from=dir<0?p:q,to=dir<0?u:v,run=dir*Math.max(3,5*(from[1]+.1));
          var heel=[from[0]+run,-.1,from[2]+side*2],toe=[to[0]+dir*3,-.1,z];
          b.triangle(key+"-slope-"+dir,[from,to,toe],"leaf",{material:7});
          b.triangle(key+"-fill-"+dir,[from,toe,heel],"green",{material:7});
        }
      }
    }
    for(var [id,,x,z,y,half,side] of southEntries)walk(id,x,z,y,half,side);

    // Bridge the rear lip of the taxi drop-off. The old plaza is 34 cm
    // lower, right on the limit of a step before float conversion.
    var lowL=[-1559.5,.356,-821.5],lowR=[-1440.5,.356,-821.5];
    var topL=[lowL[0],.696,-818.3],topR=[lowR[0],.696,-818.3];
    b.triangle("hotel-return-west",[lowL,topL,topR],"stone",tile);
    b.triangle("hotel-return-east",[lowL,topR,lowR],"stone",tile);

    // The Bronze Court promenade used to land on the old straight curb.
    // Bring the entire frontage up to the new street, including the cafe
    // walk at its west end. Leave a broad central sightline to the doors.
    for(var [i,[x,z,d]] of [[-1180.56,-711.7,1],[-1164.17,-720.28,-1]].entries()){
      var id="bronze-bird-"+i,base=[.16,.4,.37],gold=[.97,.71,.36],metal={material:21};
      b.cylinder(id+"-bowl",x,.71,z,3.27,.72,5.48,base,metal);
      b.cylinder(id+"-pool",x,1.08,z,2.93,.05,5.03,[.14,.41,.47],{material:3,solid:false,detail:2});
      var root=[x,1.03,z],breast=[x+d*.81,3.84,z-.8],neck=[x+d*1.01,4.21,z-1.76];
      b.beam(id+"-stem",root,breast,.24,gold,metal);
      b.beam(id+"-neck",breast,neck,.51,base,metal);
      b.ball(id+"-face",neck[0],neck[1],neck[2],.54,.52,.65,gold,metal);
      b.beam(id+"-beak",neck,[neck[0]+d*.44,4.08,z-2.8],.31,base,{...metal,parameter:.12});
      for(var s of [-1,1]){
        var keel=[x,3.33,z+1],tail=[x+1.22*s,3.57,z+3.63],hinge=[x+1.85*s,4.28,z+.24];
        var wing=[x+3.73*s,5.01+(s===d?2.12:.18),z+1.44],key=id+"-"+s;
        b.triangle(key+"-fold",[breast,keel,hinge],base,metal);
        b.triangle(key+"-tail",[keel,tail,hinge],gold,metal);
        b.triangle(key+"-flight",[breast,wing,hinge],gold,metal);
        b.triangle(key+"-feather",[tail,hinge,wing],[.82,.86,.68],metal);
        b.beam(key+"-edge",breast,wing,.113,[1,.72,.36],{material:6,emission:1.7,solid:false});
      }
    }
    for(var [id,x,z,w,y] of [["cycles",-1023,-690.4,15,.454],["lockers",-970,-686.45,4.55,.36]]){
      var a=[x-w,y,z],c=[x+w,y,z],u=[x-w-3,-.1,z+3.5],v=[x+w+3,-.1,z+3.5];
      b.triangle(id+"-return-a",[a,c,v],"stone",tile);
      b.triangle(id+"-return-b",[a,v,u],"stone",tile);
      b.triangle(id+"-return-west",[a,u,[u[0],-.1,z]],"green",{material:7});
      b.triangle(id+"-return-east",[c,v,[v[0],-.1,z]],"green",{material:7});
    }

    // The old M sign now hangs on a pair of cantilevers, clear of the
    // pedestrian turn. Four supports bear on the existing stair landing.
    for(var dir of [-1,1]){
      var beamX=-1276+dir*2.52,postX=-1276+dir*6.28;
      b.beam("metro-arm-"+dir,[beamX,4,-694],[beamX,4,-689.62],.18,"gold");
      for(var z of [-686,-662])b.cylinder("metro-post-"+dir+"-"+z,postX,2.13,z,.21,3.34,.21,"teal",{material:21});
    }

    // A single open fan grows out from beneath the existing hotel canopy.
    // Pleated copper panels rest on two branching posts outside the clear aisle.
    var brass=[.86,.568,.19],copper=[.297,.537,.462],metal={material:21},
      lantern={material:6,solid:false,emission:2.3,parameter:6};
    var hub=[-1500,6.07,-792],last;
    for(var i=-8;i<=8;i++){
      var a=i*.122,r=i%2?23.6:24,key="fan-"+i;
      var tip=[hub[0]+Math.sin(a)*r,i%2?5.26:6.67,hub[2]+Math.cos(a)*r];
      b.beam(key+"-rib",hub,tip,.22,brass,metal);
      if(last){
        b.triangle(key+"-fold",[hub,last,tip],i%2?copper:[.127,.363,.317],metal);
        b.beam(key+"-binding",tip,last,.26,brass,metal);
        if(i%2){
          b.beam(key+"-pendant",tip,[tip[0],4.66,tip[2]],.08,brass,metal);
          b.ball(key+"-lantern",tip[0],4.51,tip[2],.14,.29,.14,"warm",lantern);
        }
      }
      if(Math.abs(i)===4||Math.abs(i)===6){
        var node=[-1500+Math.sign(i)*10,3.69,-778];
        var fork=hub.map((v,j)=>v+(tip[j]-v)*.72);
        b.beam(key+"-brace",node,fork,.22,brass,metal);
        if(Math.abs(i)===4){
          b.cylinder(key+"-post",node[0],2.05,node[2],.27,3.42,.27,"roof",metal);
          b.cylinder(key+"-foot",node[0],.82,node[2],.47,.66,.47,"ivory",tile);
        }
      }
      last=tip;
    }
    b.beam("fan-pin",hub,[hub[0],7.2,hub[2]],.66,brass,metal);

    // Plum seats stay clear of the three alleys and shop sight lines.
    for(var [i,[x,z,h,lean]] of [[-1632,-699,7.5,-1],[-1617,-707,6,1],[-1560,-710,9,1.4],
      [-1541,-699,8,-1],[-1512,-719,7.9,1],[-1472,-701,6,-1.2],[-1457,-708,8.7,-.9],
      [-1412,-696,7,1],[-1364,-702,7.4,-1]].entries()){
      var key="plum-"+i;
      b.cylinder(key+"-island",x,.16,z,3.43,.58,2.36,"roof",{material:27});
      b.cylinder(key+"-seat",x,.50,z,3.55,.18,2.49,"warm",{material:26});
      b.cylinder(key+"-soil",x,.626,z,2.85,.12,1.95,"leaf",{material:7});
      b.tree(key,x,z,[[0,0,0,lean,h*.68,.52,.42],[lean*.63,h*.43,.33,lean+1.54,h*.7,.82,.21],
        [lean*.69,h*.49,.36,lean-1.81,h*.77,-.38,.18]],
        [[lean,h*.84,.48,2.93,2.03,2.75],[lean+1.61,h*.71,.82,2.17,1.58,2.23],
          [lean-1.76,h*.79,-.38,2.55,1.60,2.19]],i%3?[.762,.408,.432]:[.913,.696,.587],.68);
    }
  }
  // The two woodland bus turns approach the wide street obliquely.
  // Clip their pavement to the actual through lane, including the last
  // fragments of the western arc which used to cross the median.
  function woodlandMouth(b,key,seg,yaw,side){
    var limit=WOODLAND_CROSSING.z+WOODLAND_CROSSING.roadWidth*.5;
    function at(p,offset){
      return [p[0]+side*offset*Math.cos(yaw),p[1]+.33,p[2]-side*offset*Math.sin(yaw)];
    }
    var poly=[at(seg.a,9.55),at(seg.b,9.55),at(seg.b,13.45),at(seg.a,13.45)],walk=[];
    for(var i=0;i<4;i++){
      var a=poly[i],c=poly[(i+1)%4];
      if(a[2]>=limit)walk.push(a);
      if((a[2]<limit)!==(c[2]<limit)){
        var t=(limit-a[2])/(c[2]-a[2]);
        walk.push([a[0]+t*(c[0]-a[0]),a[1]+t*(c[1]-a[1]),limit]);
      }
    }
    for(var i=2;i<walk.length;i++)b.triangle(key+"-return-"+i,
      [walk[0],walk[i-1],walk[i]],"stone",{material:2,wx:2.7,wy:3});
  }
  function pageCourt(b,road,path){
    var stone={material:24,wx:1.63,wy:.87},cross=WOODLAND_CROSSING;
    for(var side of [-1,1]){
      // Meet the painted crossing at asphalt level, preserving the
      // animal trail and the ranger's two waiting positions.
      b.part("woodland-drop-"+side,cross.x,.27,cross.z+side*15,cross.span,.14,4.02,
        "stone",{...stone,pitch:-side*Math.atan(.14/4)});
    }

    // The two halves of the approach land on the *outside* pavement
    // joints. A straight apron would cut across the crown of the bend.
    var ix=path.segments.findIndex(s=>s.a[0]===-1983),x=-1983;
    var lips=path.segments.slice(ix-1,ix+2).map(s=>section(s.a,s.incoming,road.width*.5+3.98,.332));
    function panel(id,a,c,d,e,tint,style,reverse){
      if(reverse)[c,e]=[e,c];
      b.triangle(id+"-a",[a,c,d],tint,style);
      b.triangle(id+"-b",[a,d,e],tint,style);
    }
    var grass={material:7},oak={material:26,wx:1.6,wy:.41},metal={material:21};
    var blue=[.102,.268,.307],copper=[.718,.389,.169],paper=[.939,.822,.608],ink=[.149,.229,.265];
    var soft={material:6,emission:2.2,parameter:9,solid:false};
    b.part("folio-deck",x,.715,-735,34,1.27,42,"ivory",stone);
    for(var side of [-1,1]){
      var toe=lips[1+side],mouth=[x+side*17,1.35,-714.03];
      var far=[x+side*17,1.35,-755.98],low=[x+side*27,.09,-756],high=[low[0],.09,-714];
      panel("folio-porch-"+side,lips[1],toe,mouth,[x,1.35,-714.03],"ivory",stone,side<0);
      panel("folio-lawn-"+side,toe,[toe[0]+side*10,.09,toe[2]-3],high,mouth,"leaf",grass,side<0);
      panel("folio-flank-"+side,mouth,high,low,far,"leaf",grass,side<0);
    }
    var west=[-1999.97,1.35,-755.98],east=[-1986.03,1.35,-755.98];
    var left=[-2015,.36,-779.14],right=[-2001,.36,-779.14];
    panel("folio-return",west,east,right,left,"warm",oak);
    panel("folio-west",west,left,[-2024,.09,-779],[-2010,.09,-756],"green",grass);
    panel("folio-east",east,[-1966,.09,-770],[-1991,.09,-779],right,"leaf",grass);
    panel("folio-back",east,[-1966,1.35,-756],[-1966,.09,-770],[-1972,.09,-770],"leaf",grass);

    // A copper-bound book blown open on the hill. Both covers rest on
    // branching bronze uprights. One leaf curls back across the spine;
    // a forked red ribbon hangs above the public passage.
    function leaf(name,folds,tint){
      var last;
      for(var [i,[dx,y,over]] of folds.entries()){
        var a=[x+dx,y,-716+over],c=[x+dx,y,-752-over],key=name+"-"+i;
        if(last){
          panel(key,last[0],a,c,last[1],i%2?tint:paper,{material:27,wx:1.86,wy:.82});
          b.beam(key+"-front",last[0],a,.31,copper,metal);
          b.beam(key+"-back",last[1],c,.31,copper,metal);
        }
        last=[a,c];
      }
    }
    leaf("folio-cover",[[-22,9.1,3],[-16,9.55,1.4],[-10,8.9,.4],[-5,7.48,0],[0,5.8,0],
      [5,7.48,0],[10,8.9,.4],[16,9.55,1.4],[22,9.1,3]],[.80,.688,.446]);
    leaf("folio-turn",[[0,5.8,0],[6.7,12.5,-1],[8.1,17.9,-2],[7,23,-4],[3.2,27.3,-4.5],
      [-3.6,29.6,-4],[-10,29.25,-3]],[.871,.798,.633]);
    b.beam("folio-spine",[x,5.82,-715.4],[x,5.82,-752.6],.68,blue,metal);
    for(var side of [-1,1]){
      b.beam("folio-binding-"+side,[x+22*side,9.08,-713],[x+22*side,9.08,-755],.66,blue,metal);
      for(var z of [-721,-747]){
        var post=x+side*10,key="folio-pin-"+side+"-"+z,hub=[post,5.76,z];
        b.cylinder(key,post,5.1,z,.41,7.5,.41,blue,metal);
        b.cylinder(key+"-step",post,1.65,z,1.28,.6,1.28,copper,metal);
        b.beam(key+"-outer",hub,[x+side*16,9.5,z],.35,blue,metal);
        b.beam(key+"-inner",hub,[x+side*5,7.45,z],.32,blue,metal);
        b.beam(key+"-cord",[x+side*5,7.45,z],[x+side*5,5.62,z],.079,copper,metal);
        b.ball(key+"-bulb",x+side*5,5.51,z,.34,.59,.34,"warm",soft);
      }
    }
    var lip=[x,4.49,-712.45],red=[.777,.136,.101];
    for(var s of [-1,1])panel("folio-bookmark-"+s,[x,5.84,-716],[x+s*1.12,6.22,-716],
      [x+s*1.36,3.52,-712.45],lip,red,{material:26,solid:false},s>0);
    // Ink lines on the turning leaf run with its actual fold.
    for(var [i,l] of [20,15,22,9].entries()){
      var t=.22+i*.18,h=17.9+5.1*t,dx=8.1-1.1*t+.05;
      b.beam("folio-ink-"+i,[x+dx,h,-746],[x+dx,h,-746+l],.33,ink,metal);
    }

    // Dense cypress silhouettes frame the view up the old gallery walk.
    for(var [i,[X,Z,h]] of [[-2025,-720,16],[-2031,-728,12],[-2019,-744,19],[-2028,-752,14],
      [-1947,-717,13],[-1941,-728,19],[-1952,-740,15],[-1961,-764,10]].entries()){
      b.tree("folio-fir-"+i,X,Z,[[0,0,0,.4,h*.72,.2,.71]],
        [[.4,h*.59,0,2.55,h*.48,2.8],[.7,h*.86,.1,1.4,h*.32,1.65]],i%2?blue:"leaf",.09,2);
    }

    // A second, lower focal point in the widening by Bronze Court.
    // Keep the established doors, alley throats and through walk clear.
    for(var [i,[X,Z,h,yaw]] of [[-1119,-615,7.3,.32],[-1091,-623,12,-.23],[-1065,-617,9.6,.14],
      [-1040,-619,10.6,.66],[-1019,-614,7.7,-.4]].entries()){
      var key="court-maple-"+i;
      b.cylinder(key+"-bed",X,.638,Z,5.32,.49,2.16,ink,{...stone,yaw});
      b.cylinder(key+"-bench",X,.88,Z,5.49,.13,2.34,"warm",{...oak,yaw});
      b.cylinder(key+"-soil",X,.966,Z,4.70,.09,1.68,"leaf",{...grass,yaw});
      b.tree(key,X,Z,[[0,0,0,-1,h*.62,0,.48],[-.51,h*.36,0,2.48,h*.66,.4,.24],
        [-.87,h*.55,.1,-3.21,h*.65,-1,.18]],[[-1,h*.89,0,4.63,h*.30,4.34],
        [2.48,h*.7,.4,2.95,1.98,3.74],[-3.21,h*.65,-1,3.41,2.21,3.37]],
        i%2?[.773,.303,.168]:[.835,.535,.18],1,3);
    }
  }
  function bankWalk(b,road,seg,i,side){
    if(road.id==="science-south"&&!i){
      // The first 90 m share the 26 m connector. Do not put the narrower
      // street's raised walks across its through lanes. Taper each existing
      // four-metre pavement down to the first surveyed miter.
      var end=seg.b,n=seg.outgoing,slab={material:24,wx:1.7,wy:.88};
      var a=[-720.04,.41,-630-13*side],c=section(end,n,9*side,.33);
      var u=[-720.04,.41,-630-17*side],v=section(end,n,13*side,.33);
      b.triangle("clinic-entry-"+side+"-a",[a,c,v],"stone",slab);
      b.triangle("clinic-entry-"+side+"-b",[a,v,u],"stone",slab);
      // There is a triangular gap between the rectangular two-lane deck
      // and the four-lane approach. Carry the outer tyre to the merge.
      var toe=[a[0],.27,a[2]],tip=[c[0],.27,c[2]];
      b.triangle("clinic-entry-"+side+"-merge",[toe,tip,[a[0],.27,tip[2]]],
        "asphalt",{material:11,wx:3.1,wy:3.5});
      b.beam("clinic-entry-"+side+"-lip",[a[0],.33,a[2]-.08*side],
        [c[0],.33,c[2]-.08*side],.16,"ivory",{material:23});
      return;
    }
    var street=road.frontStreet,axis=street.axis,across=2-axis,rise=street.walkRise??.35;
    var flat=axis?{x:1,z:0}:{x:0,z:-1},edge=side*road.width*.5,out=edge+4*side;
    var key="bank-walk-"+i+"-"+side+"-",pieces=0,stone={material:24,wx:1.7,wy:.88};
    function tile(a,c,from,to){
      if(c[axis]-a[axis]<.001)return;
      var label=key+pieces++,p=section(a,from,edge,rise),q=section(c,to,edge,rise);
      var u=section(a,from,out,rise),v=section(c,to,out,rise);
      if(road.id==="west-connector"){
        // The old alleys and shop windows stay put. Vary the outer
        // paving line only, lapping their stone by at least 10 cm.
        for(var foot of [u,v]){
          var x=foot[0];
          if(side<0&&x>=-1718&&x<=-913)foot[2]=Math.max(foot[2],-607.68);
          if(side>0&&x>=-1697&&x<=-1264)foot[2]=Math.min(foot[2],-644.14);
          if(side>0&&x>=-1190&&x<=-1158)foot[2]=Math.min(foot[2],-646.25);
        }
      }
      var stops=road.id==="cultural-east"?CULTURE_STOPS:road.id==="cultural-west"?PRINT_STOPS:null;
      if(stops){
        if(stops.some(s=>s.z===a[2]))return galleryKerb(b,label,stone,a,c,from,to,edge,side);
        if(stops.some(s=>s.z===c[2]))return galleryKerb(b,label,stone,c,a,to,from,edge,side);
      }
      if(road.id==="financial-east"){
        if(c[2]===-721)financeKerb(b,label,stone,c,a,to,from,edge,side);
        else financeKerb(b,label,stone,a,c,from,to,edge,side);
      }else if(a[across]===c[across]&&from.x===flat.x&&to.x===flat.x&&from.z===flat.z&&to.z===flat.z){
        // The old cut-and-cover tunnel is a single long, level slab.
        // Avoid a thin strip triangle at its north entrance.
        var length=c[axis]-a[axis];
        b.part(label+"-slab",(p[0]+v[0])*.5,p[1]-.14,(p[2]+v[2])*.5,axis?4:length,.28,axis?length:4,"stone",stone);
      }else{
        b.triangle(label+"-a",[p,q,v],"stone",stone);
        b.triangle(label+"-b",[p,v,u],"stone",stone);
      }
      if(road.id!=="financial-east")b.beam(label+"-lip",section(a,from,edge+side*.08,rise-.08),section(c,to,edge+side*.08,rise-.08),
        .16,"ivory",{material:23});
      if(street.quay)quayWalk(b,label,u,v,side,stone);
      if(street.bank&&side===1)courtApron(b,label,u,v);
      if(street.river&&side===1){
        // Seven original alleys, thresholds and the long resident path
        // still terminate along the same facade, not on the new curb.
        var back=[u[0],.386,594.78],far=[v[0],.386,594.78];
        var inner=[u[0],.386,u[2]+.14],outer=[v[0],.386,v[2]+.14];
        b.triangle(label+"-link-a",[back,inner,outer],"stone",stone);
        b.triangle(label+"-link-b",[back,outer,far],"stone",stone);
      }
      if(street.berm==="slopes" ? a[1]>.08||c[1]>.08 :
        street.berm&&a[2]>=street.berm[0]&&c[2]<=street.berm[1]){
        // The green shoulder is a walkable fill down to the old ground,
        // not an open side to the suspended road deck.
        // A 1:6 fall also clears the swept heel at the two seams.
        // Steeper grades can pass every floor ray but catch a walker.
        var heel=function(t,n){
          return section(t,n,out+side*(t[1]+.45)*6,-.10-t[1]);
        };
        var left=heel(a,from),right=heel(c,to),soil={material:7,wx:2.2,wy:3.4};
        b.triangle(label+"-berm-a",[u,v,right],"leaf",soil);
        b.triangle(label+"-berm-b",[u,right,left],"green",soil);
      }
    }
    var p=seg.a,n=seg.incoming;
    if(!seg.delta[across])for(var cut of street.mouths){
      if(cut[2]&&side!==cut[2])continue;
      var start=cut[0]-cut[1]*.5,end=cut[0]+cut[1]*.5;
      if(end<=p[axis]||start>=seg.b[axis])continue;
      // Unsignalised side streets have no raised crossing table.
      // The last four metres of the through pavement meet the asphalt
      // at grade, within the opening left in the cross-street pavement.
      var ramp=cut[3]||0,t=p.slice();t[axis]=start-ramp;
      tile(p,t,n,flat);
      if(ramp)for(var sign of [-1,1]){
        var centre=sign<0?start-ramp/2:end+ramp/2;
        b.part(key+"drop-"+sign,p[0]+edge+2*side,.27,centre,4,.14,ramp+.04,"stone",
          {material:24,wx:1.7,wy:.88,pitch:-sign*Math.atan(.14/ramp)});
      }
      t[axis]=end+ramp;p=t;n=flat;
    }
    tile(p,seg.b,n,seg.outgoing);
  }
  function eastBankWalk(b,road,seg,i,side){
    // Open both through lanes of the boulevard and the inner side of
    // the southern bend. Keep the outer walk around its original tip.
    var start=seg.a.slice(),end=seg.b.slice();
    if(!i)start[2]+=14-.02;
    if(side<0&&i===road.points.length-2)end[2]-=9.5-.02;
    var h=side*road.width*.5,outer=h+side*4,edge=h+side*.08;
    var a=section(start,seg.incoming,h,.35),c=section(end,seg.outgoing,h,.35);
    var u=section(start,seg.incoming,outer,.35),v=section(end,seg.outgoing,outer,.35);
    var tag="east-bank-"+i+"-"+side,tile={material:24,wx:1.45,wy:.92};
    b.triangle(tag+"-a",[a,c,v],"stone",tile);
    b.triangle(tag+"-b",[a,v,u],"stone",tile);
    b.beam(tag+"-kerb",section(start,seg.incoming,edge,.27),section(end,seg.outgoing,edge,.27),
      .16,"ivory",{material:23});
  }
  function oldtownWalk(b,road,seg,i,side){
    // The first and last chords are on the host avenue. Court crossings
    // have reserved short tangencies on each side of the intersecting road.
    var x=(seg.a[0]+seg.b[0])*.5,z=(seg.a[2]+seg.b[2])*.5;
    var key="court-walk-"+i+"-"+side,h=side*road.width*.5;
    if(i===0||i===road.points.length-2||road.aprons.some(function(q){return Math.hypot(x-q[0],z-q[1])<q[2];})){
      // A lowered apron closes the 5 cm drainage slots in older sidewalks
      // and the larger crescent outside the rounded end of North Street.
      // Sit just below the wearing course so through traffic stays on it.
      var yaw=Math.atan2(seg.delta[0],seg.delta[2]),offset=h+side*1.625;
      b.part(key+"-sill",x+Math.cos(yaw)*offset,seg.a[1]+.118,z-Math.sin(yaw)*offset,
        3.31,.14,seg.length+.04,"asphalt",{material:11,yaw:yaw});
      return;
    }
    var a=section(seg.a,seg.incoming,h,.35),c=section(seg.b,seg.outgoing,h,.35);
    var u=section(seg.a,seg.incoming,h+side*3.25,.35),v=section(seg.b,seg.outgoing,h+side*3.25,.35);
    if(road.id==="oldtown-centre-local"){
      // Stop inside the existing west-facing shop pavement. Residents
      // use these older 0.389 m promenades along both sides of the channel.
      for(var q of [u,v])if(q[0]>-150&&q[0]<326){
        q[2]=side>0?1543.64:1562.35;
      }
      if(side<0){
        // Meet the original levels of Nancang and Shidong. Do not pave
        // over the inhabited perimeter of the second market village.
        for(var q of [u,v]){
          if(q[0]>=-1000&&q[0]<=-983)q[2]=1560.95;
          if(q[0]>-685&&q[0]<-547){q[2]=Math.min(q[2],1568.18);q[1]=.36;}
        }
        if(x>=-1000&&x<=-983)for(var q of [a,c,u,v])q[1]=.41;
      }
    }
    var ramp=false;
    if(road.id==="oldtown-south-local"){
      // Retain the two different village crossings. The west one has
      // a tactile landing, the east one is a tilted stone driveway.
      if((x>=-1119&&x<=-938)||(x>=-679&&x<=-543.8)){
        for(var q of [a,c,u,v])q[1]=.41;
      }
      for(var q of [u,v]){
        if(q[0]>-150&&q[0]<326&&side<0)q[2]=1959.34;
        if((q[0]>-1052&&q[0]<-938.1)||(q[0]>=-613.7&&q[0]<=-605.5))q[2]=1950-side*8.95;
      }
      ramp=road.pedestrianCuts.some(function(q){return Math.abs(q[0]-x)<.001;});
      // The village link actually ends at 6.75 m, not the outside
      // edge of the pavement. Join at that height; a longer driveway
      // previously left an 8 cm ledge across the occupied crossing.
      if(x>-614&&x<-605){
        var driveway=road.driveways.find(function(d){return d.side===side;});
        if(x<driveway.x+.01)c[1]=.27;
        if(x>driveway.x-.01)a[1]=.27;
        u[2]=v[2]=driveway.z-side*6.75;
        if(ramp)b.part(key+"-landing",driveway.x,.27,driveway.z-side*7.85,
          driveway.width+4.02,.28,2.21,"stone",{material:24,wx:.43,wy:.37});
        ramp=true;
      }
    }
    var tiles={material:a[1]===.41?2:24,wx:1.42,wy:.94};
    b.triangle(key+"-a",[a,c,v],"stone",tiles);
    b.triangle(key+"-b",[a,v,u],"stone",tiles);
    if(ramp)return;
    a[1]-=.08;c[1]-=.08;
    b.beam("court-rim-"+i+"-"+side,a,c,.16,"ivory",{material:23});
  }
  function arcadeEntries(b,road,path,side,key,courts,half=1.2){
    // Follow the actual miter at both corners, leaving the through walk level.
    var landing=road.id==="financial-east"&&side<0 ? .27+.14*2.9/4 : .40;
    function shoulder(z){
      for(var seg of path.segments){
        var a=section(seg.a,seg.incoming,side*(road.width*.5+2.9),.32);
        var c=section(seg.b,seg.outgoing,side*(road.width*.5+2.9),.32);
        if(a[2]<=z&&c[2]>=z)return [a[0]+(c[0]-a[0])*(z-a[2])/(c[2]-a[2]),landing,z];
      }
      throw new Error(road.id+" lost court "+z);
    }
    courts.forEach(function(q,i){
      var north=q[0]-half,south=q[0]+half,a=shoulder(north),c=shoulder(south);
      // Some passages terminate on another raised pavement rather than a court.
      var y=q[2]??.338,u=[q[1],y,north],v=[q[1],y,south],tile={material:24,wx:1.23,wy:.8};
      b.triangle(key+"-"+i+"-a",[a,c,v],"stone",tile);
      b.triangle(key+"-"+i+"-b",[a,v,u],"stone",tile);
    });
  }
  function clinicCrossing(b){
    // Both pavements descend over the last four metres, meeting on a
    // common low corner. Extending the high cross street across the ramp
    // would put a 14 cm step back at the end of the crossing.
    var grade=Math.atan(.14/4),slab={material:24,wx:1.7,wy:.88};
    for(var side of [-1,1]){
      var x=-270+side*11;
      b.part("clinic-corner-"+side,x,.19,-641,4.04,.16,4.04,"stone",slab);
      b.part("clinic-drop-z-"+side,x,.27,-645,4,.14,4.04,"stone",{...slab,pitch:grade});
      b.part("clinic-drop-x-"+side,-270+side*15,.27,-641,4.04,.14,4,"stone",{...slab,roll:side*grade});
    }
    for(var i=-8;i<=8;i++)b.part("clinic-zebra-"+i,-270+i,.281,-641,.46,.012,3.38,
      "ivory",{material:6,emission:.05,solid:false});
  }
  function clinicEntries(b,road,path){
    // Tie the curving kerb to the actual flat heads of the old alleys,
    // including the first three alleys on the wider approach.
    var offset=road.width*.5+2.7;
    for(var side of [-1,1]){
      var rear=side<0?-605.5:-641.2;
      function link(x){
        if(x<=-720)return [x,.408,-614.3];
        for(var seg of path.segments){
          var p=section(seg.a,seg.incoming,offset*side,.32),q=section(seg.b,seg.outgoing,offset*side,.32);
          if(p[0]<=x&&q[0]>=x)return [x,.40,p[2]+(q[2]-p[2])*(x-p[0])/(q[0]-p[0])];
        }
        throw new Error("Lost science alley "+x);
      }
      for(var x of side<0?[-820.7,-769,-724.1,-684,-630.4,-581.6,-528.9,-484,-441,-391.2,-338.5]:
          [-684,-630.4,-548,-517,-479,-391.2,-338.5]){
        var a=link(x-1.72),c=link(x+1.72),y=side<0?.38:.35;
        var u=[a[0],y,rear],v=[c[0],y,rear],key="clinic-path-"+side+"-"+x,tile={material:24,wx:1.34,wy:.9};
        b.triangle(key+"-a",[a,c,v],"stone",tile);
        b.triangle(key+"-b",[a,v,u],"stone",tile);
      }
    }
  }
  // The same turn and storefront coordinates drive the roof, counter,
  // resident visits and return to the boulevard. Positive z faces south.
  const PRINT_STOPS=Object.freeze([
    {id:"canal-blueprint",x:879,z:-1247,front:-1251.6,print:true},
    {id:"canal-postmark",x:841,z:-608,front:-612.6}
  ]);
  function printEntries(b,road,path){
    // Continue to the old pavement on the canal street, beyond each
    // workshop. A visitor at either desk leaves the full crossing clear.
    arcadeEntries(b,road,path,-1,"canal-walk",[
      [-1872,872],[-1775,868,.356],[-1247,822,.40],[-608,822,.40],[407,875],[493,875]
    ],2);
    arcadeEntries(b,road,path,1,"campus-walk",[
      [-1810,916.5],[-1696,916.5],[-1247,958.5],[-1080,958.5],[-770,1040],[-608,934.5],
      [-202,1014.5],[220,1096.5],[413,1133.5]
    ],2);
    for(var side of [-1,1]){
      b.part("quay-link-"+side,900+16*side,.25,618,4,.28,56.2,"stone",{material:24,wx:1.45,wy:.87});
    }
    for(var {id,x,z,front,print} of PRINT_STOPS){
      var metal={material:21},paper={material:5,glyph:"="},wood={material:26},tint=print?"blue":"brick";
      b.part(id+"-deck",x,.15,front+.83,10,.50,6.4,"stone",{material:24});
      b.part(id+"-back",x,1.85,front-1.2,8.8,3,.24,tint,wood);
      b.part(id+"-roof",x,3.53,front+1.05,10.46,.19,5.88,"roof",{material:21,pitch:-.072});
      b.part(id+"-fascia",x,3.53,front+3.94,10.45,.48,.15,tint,metal);
      b.text(id+"-sign",print?"BLUE PRINT":"RIVER POST",x,3.53,front+4.08,"warm",.25);
      for(var side of [-1,1]){
        b.cylinder(id+"-post-"+side,x+4.3*side,2,front+2.23,.12,3.31,.12,"brick",metal);
        b.beam(id+"-brace-"+side,[x+4.3*side,2.62,front+2.23],[x+4.3*side,3.56,front+3.72],.1,"gold");
      }
      b.part(id+"-counter",x,.86,front,5.3,1.02,1.34,"teal",wood);
      b.part(id+"-bench",x,1.41,front,5.65,.12,1.52,"ivory",wood);
      b.part(id+"-light",x,3.37,front+1.3,3.4,.08,.13,"warm",{material:6,solid:false,emission:2.2,parameter:6});
      if(print){
        // Wet prints hang by a single brass clip. An empty roller
        // feeds a new sheet on the table while a resident waits.
        for(const sign of [-1,1])b.part(id+"-wire-cleat-"+sign,x+4.3*sign,2.83,front-.98,.092,.12,.30,"silver",metal);
        b.beam(id+"-wire",[x-4.3,2.83,front-.87],[x+4.3,2.83,front-.87],.04,"silver");
        for(var i=-2;i<=2;i++){
          var px=x+i*1.54;
          b.part(id+"-sheet-"+i,px,2.25,front-.86,1.13,1.11,.02,"ivory",paper);
          b.part(id+"-skyline-"+i,px,2.2,front-.83,.88,.86,.03,"blue",{material:5,glyph:i%2?"/":"#"});
          b.part(id+"-clip-"+i,px,2.81,front-.84,.12,.23,.09,"gold",metal);
        }
        b.beam(id+"-roll",[x-1,1.62,front-.28],[x+1,1.62,front-.28],.30,"ivory",paper);
      }else{
        // Letter slots, an ink pad and the date press share one rail.
        for(var i=-2;i<=2;i++){
          b.part(id+"-box-"+i,x+i*1.38,2.21,front-.91,1.29,1.03,.38,i%2?"teal":"red",metal);
          b.part(id+"-slot-"+i,x+i*1.38,2.4,front-.70,.89,.09,.06,"ink");
        }
        b.part(id+"-pad",x+.86,1.525,front+.16,.45,.11,.34,"red");
        b.part(id+"-press",x,1.92,front-.42,.19,.90,.18,"silver",metal);
        b.part(id+"-head",x,2.3,front-.06,.27,.14,.87,"red",metal);
      }
    }
  }
  const CULTURE_STOPS=Object.freeze([
    {id:"work-cafe",x:1524,z:-1101,front:-1115,paint:"teal",bays:5},
    {id:"daily-mart",x:1509,z:-248,front:-254,paint:"brick",bays:4}
  ]);
  function cultureGallery(b,stop){
    var {id,x,z,front,paint,bays}=stop,start=1469,run=x-start;
    var metal={material:21},light={solid:false,material:6,emission:2,parameter:5.2};
    // A covered turn into each existing awning. Keep posts clear of the
    // four-metre aisle and out of the turn under the last cantilever.
    b.part(id+"-roof",start+run/2,3.87,z,run+5,.18,5.44,paint,metal);
    b.part(id+"-return",x,3.87,(z+front-2.72)/2,5,.18,z-front-2.72,paint,metal);
    for(var side of [-1,1]){
      b.part(id+"-eave-"+side,start+run/2,3.72,z+side*2.62,run+5,.27,.16,"gold",metal);
      for(var i=0;i<=bays;i++){
        var at=start+(run-3.45)*i/bays;
        b.cylinder(id+"-post-"+side+"-"+i,at,2.07,z+side*2.47,.11,3.42,.11,"silver",metal);
      }
    }
    for(var i=0;i<bays;i++){
      b.part(id+"-light-"+i,start+run*(i+.5)/bays,3.72,z,.14,.08,2.32,"warm",light);
    }
    b.part(id+"-counter",x,.83,front+.52,2.4,.94,.72,"stone",{material:23});
    b.part(id+"-ledge",x,1.36,front+.53,2.64,.12,.93,"warm",{material:26});
    if(id==="work-cafe"){
      b.cylinder("coffee-flask",x-.84,1.68,front+.49,.15,.52,.15,"silver",metal);
      b.cylinder("coffee-lid",x-.84,1.96,front+.49,.16,.05,.16,"ink",metal);
    }else{
      for(var i=0;i<3;i++)b.part("paper-bag-"+i,x+.16+i*.31,1.62,front+.4,.26,.4,.23,"warm");
    }
  }
  const SCORE_PRESS=Object.freeze({id:"score-press",x:-835,z:-1242,front:-1246});
  // The coin and abacus stand on a .36 m podium. The street behind the
  // kerb is .43 m high, with bare ground at -.10 in between. Continue the
  // *outer* miter all the way along this frontage, lapping both surfaces.
  function exchangeCourt(b,road,path){
    var tile={material:24,wx:1.35,wy:.84},lo=-1719.92,hi=-1460.08;
    var north=-1422.63,level=.355,offset=road.width*.5+3.81;
    for(var [i,s] of path.segments.entries()){
      var a=section(s.a,s.incoming,offset,.32),c=section(s.b,s.outgoing,offset,.32);
      if(c[0]<=lo||a[0]>=hi)continue;
      var cut=x=>[x,.40,a[2]+(c[2]-a[2])*((x-a[0])/(c[0]-a[0]))];
      var p=cut(Math.max(lo,a[0])),q=cut(Math.min(hi,c[0])),k="mint-walk-"+i;
      var u=[p[0],level,north],v=[q[0],level,north];
      b.triangle(k+"-a",[u,p,q],"stone",tile);
      b.triangle(k+"-b",[u,q,v],"stone",tile);
      // Step off either end into the side lawns without a cliff edge.
      if(p[0]===lo||q[0]===hi){
        var left=p[0]===lo,r=left?p:q,t=left?u:v,d=left?-3:3;
        var edge=[r[0]+d,-.10,r[2]-2],heel=[r[0]+d,-.10,north+.24];
        b.triangle(k+"-end",[t,heel,edge],"green",{material:7});
        b.triangle(k+"-bank",[t,edge,r],"leaf",{material:7});
      }
    }
    // Bronze-rimmed basins repeat the roof profiles at hand height.
    // Leave the two sight lines from the outside walk to the doors free.
    var brass=[.86,.58,.21],jade=[.105,.316,.28],foam=[.58,.94,.95];
    var metal={material:21},stream={solid:false,material:53,detail:1};
    for(var [id,x,z,rx,rz] of [["fountain",-1564,-1403,11,7],["reed",-1495,-1411,9.2,4.5]]){
      b.cylinder(id+"-seat",x,.55,z,rx,.53,rz,"ivory",{material:27});
      b.cylinder(id+"-lip",x,.835,z,rx-.36,.12,rz-.36,brass,metal);
      b.cylinder(id+"-pool",x,.91,z,rx-.55,.05,rz-.55,[.08,.58,.65],stream);
      if(id==="fountain"){
        // Two spillways on the central spindle. Their falling curtains
        // narrow on the way down, with a bright line at the water surface.
        b.cylinder("spindle",x,3.32,z,.73,4.88,.73,jade,{material:21,parameter:.63});
        for(var [r,h,low,n] of [[3.9,3.12,.94,16],[1.89,5.92,3.19,9]]){
          b.cylinder("dish-"+n,x,h-.28,z,r/2.13,.56,r/2.13,brass,{material:21,parameter:2.13});
          b.cylinder("mirror-"+n,x,h+.04,z,r,.12,r,foam,stream);
          for(var j=0;j<n;j++){
            var a=j*2*Math.PI/n+.24,ux=Math.cos(a),uz=Math.sin(a),key="jet-"+n+"-"+j;
            var p=[x+ux*(r-.04),h+.06,z+uz*(r-.04)],end=r+.92;
            for(var m=1;m<=3;m++){
              var t=m/3,d=r+(end-r)*t,q=[x+ux*d,h+.06-(h+.06-low)*t*t,z+uz*d];
              b.beam(key+"-"+m,p,q,.19-.024*m,foam,stream);p=q;
            }
            b.ball(key+"-break",...p,.44,.115,.37,foam,{material:6,emission:.61,solid:false});
          }
        }
      }else{
        for(var j=-3;j<=3;j++){
          var a=[x+j*1.9,.84,z+.65*Math.sin(j)],h=3.4+1.5*Math.cos(j*.86);
          var end=[a[0]+.23*j,h,a[2]-.8];
          b.beam("reed-"+j,a,end,.16,brass,metal);
          b.ball("seed-"+j,...end,.28,.72,.28,[1,.82,.56],{material:6,emission:1.38,solid:false});
        }
      }
    }
    // Ginkgos frame the shop signs; low seat walls face the water.
    for(var [i,[x,z,h,lean]] of [[-1705,-1412,8,-1],[-1684,-1415,6,1],[-1652,-1418,9,-1],
      [-1634,-1414,6.7,-.7],[-1595,-1408,7,1.4],[-1583,-1396,9,.7],[-1549,-1388,6.5,-1],
      [-1519,-1392,7,.7],[-1506,-1397,8.2,1.2],[-1475,-1413,6.4,-1]].entries()){
      var key="ginkgo-"+i;
      b.cylinder(key+"-seat",x,.57,z,2,.47,2,jade,{material:21});
      b.cylinder(key+"-rim",x,.83,z,2.08,.14,2.08,"warm",{material:26});
      b.cylinder(key+"-bed",x,.905,z,1.46,.05,1.46,"leaf",{material:7});
      b.tree(key,x,z,[[0,0,0,lean,.78*h,.36,.4],[lean*.56,h*.43,.2,lean+1.65,h*.76,.32,.2],
        [lean*.72,h*.57,.26,lean-1.43,.8*h,-.63,.17]],
        [[lean,h*.88,0,2.3,2.11,2.1],[lean-1.41,h*.76,-.63,2.04,1.34,1.86],
          [lean+1.65,h*.76,.32,1.87,1.5,1.8]],i%3?[.82,.568,.097]:[.53,.597,.144],.92);
    }
  }

  function financeEntries(b,road,path){
    // The evening sports paper opens onto a public shortcut. Shelves and
    // the folding counter are inset, leaving the whole through path free.
    var {x,z,front}=SCORE_PRESS;
    arcadeEntries(b,road,path,1,"score-passage",[[z,-824.6]],2);
    var tile={material:24,wx:1.3,wy:.64},metal={material:21},paper={material:5,glyph:"="};
    b.part("press-floor",x,.176,front+.7,7,.36,5.1,"stone",tile);
    b.part("press-back",x,1.75,front-1.35,5.8,2.8,.22,"teal",metal);
    b.part("score-press-counter",x,.895,front+.22,5.7,1.08,.83,"teal",metal);
    b.part("press-shelf",x,1.47,front+.23,6,.11,1.1,"gold",metal);
    b.part("press-roof",x,3.34,front+.72,6.44,.18,4.8,"teal",metal);
    for(var side of [-1,1]){
      b.part("press-return-"+side,x+side*2.82,1.80,front-.37,.15,2.92,2.33,"silver",metal);
      b.beam("press-brace-"+side,[x+side*2.82,2.31,front+.51],[x+side*2.82,3.28,front+2.75],.09,"gold");
      b.part("press-score-"+side,x+side*1.43,2.1,front-.43,1.65,.96,.13,side<0?"blue":"ivory",metal);
      b.text("score-"+side,side<0?"2":"1",x+side*1.43,2.08,front-.32,side<0?"white":"blue",.74);
      for(var i=0;i<3;i++)b.part("paper-"+side+"-"+i,x+side*(1.12+.03*i),1.57+.081*i,front+.35,
        .5,.08,.67,i%2?"ivory":"silver",paper);
    }
    b.text("press-masthead","EXTRA / 08",x,3.05,front+3.05,"warm",.38);
    b.beam("press-tube",[x-2.25,3.18,front+1.42],[x+2.25,3.18,front+1.42],.08,
      "warm",{solid:false,material:6,emission:2.2,parameter:5});

    // Join the actual edges of the office forecourts, stadium and ticket plaza.
    arcadeEntries(b,road,path,-1,"office-path",[
      [-1787,-934.3],[-1516,-934.3],[-1199,-917.8],[-1085,-917.8],
      [-418,-961.7],[-183,-933.3],[322,-933.3]
    ],2);
    arcadeEntries(b,road,path,1,"gate-path",[
      [-1787,-869.2],[-1647,-869.2],[-1516,-869.2],[322,-870.2],[418,-870.2]
    ],2);
    for(var side of [-1,1]){
      b.part("river-path-"+side,-890+side*15.6,.25,635.5,4,.28,21.24,"stone",
        {material:24,wx:1.45,wy:.87});
    }
  }
  function cultureEntries(b,road,path){
    // Step onto the existing plinths. The market at z=-749 keeps its
    // own sloping apron, so it does not need an overlapping footpath.
    arcadeEntries(b,road,path,-1,"culture-west",[
      [-1443,1417.3],[-1231,1381.5],[-1101,1381.5],[-248,1405.5],
      [169,1403.5],[288,1403.5],[551,1386.5]
    ],2);
    arcadeEntries(b,road,path,1,"culture-east",[
      [-1231,1469.5],[-493,1469.5],[-97,1469.5]
    ].concat(CULTURE_STOPS.map(s=>[s.z,1469.5])),2);
    for(var stop of CULTURE_STOPS)cultureGallery(b,stop);
    for(var side of [-1,1]){
      b.part("riverside-path-"+side,1440+16*side,.25,643,4,.28,6.18,"stone",
        {material:24,wx:1.45,wy:.87});
    }
  }
  function bookCourtEntries(b,road,path){
    arcadeEntries(b,road,path,1,"book-passage",[[1462.35,-147.05],[1497.3,-146.49],[1508.7,-146.49],[1542.65,-147.05],
      [1563.35,-147.05],[1601.3,-146.49],[1612.7,-146.49],[1649.65,-148.05],
      [1960.35,-147.05],[1998.3,-145.49],[2008.7,-145.49],[2050.65,-146.05]]);
  }
  function banyanCourtEntries(b,road,path){
    // The first and fifth loom alleys already join the outer curve.
    // The southern cut crosses the original cobbler's market instead.
    arcadeEntries(b,road,path,-1,"loom-link",
      [2012.6,2033.15,2054.15,2094.1,2116.9,2136.2].map(function(z){return [z,-1072.55];}));
    arcadeEntries(b,road,path,1,"nancang-link",
      [1600.2,1632.55,1703.5,1736.75,1778.4,1815.9,1854.1,1895.15,2002.45,2042.6,2081.1,2118.6]
        .map(function(z){return [z,-1047.43];}));
  }
  function stationStop(b,road){
    var stop=road.station.stop,x=stop.x+stop.side*(road.width*.5+stop.depth+2.53),z=stop.z;
    var paint={material:6,emission:.08,solid:false};
    stop.cars.forEach(function(car,index){
      var c=Math.cos(car.yaw),s=Math.sin(car.yaw);
      function at(side,along){return [car.x+c*side+s*along,.289,car.z-s*side+c*along];}
      // Open corner marks instead of a closed space: the front points
      // towards the road, leaving the curb-side door accessible.
      for(var a of [-1,1])for(var d of [-1,1]){
        var id="stand-"+index+"-"+a+"-"+d;
        b.beam(id+"-line",at(a*1.23,d*2.63),at(a*1.23,d*1.70),.062,"ivory",paint);
        b.beam(id+"-cap",at(a*1.23,d*2.63),at(a*.74,d*2.63),.062,"ivory",paint);
      }
    });
    // Register the built shelter as one street fixture. The corner paint
    // above belongs to the parking bays; the cars are live actors.
    var side=stop.side,accent=stop.cars[0].paint,first=b.objects.length;
    for(var s of [-1,1]){
      b.cylinder("stop-post-"+s,x+side*.62,1.84,z+s*2.18,.068,2.82,.068,"silver");
      b.part("stop-leg-"+s,x,.64,z+s*1.21,.32,.42,.13,"silver");
    }
    b.part("stop-shelter",x,3.27,z,2.25,.16,4.86,accent,{material:21});
    b.part("stop-glass",x+side*.62,1.91,z,.042,2.24,4.24,"glass",{material:16});
    b.part("stop-wood",x,.87,z,.56,.105,3.26,"warm",{material:26,wx:.25,wy:.13});
    b.part("stop-back",x+side*.27,1.15,z,.074,.48,3.26,"warm",{material:26,wx:.25,wy:.13});
    b.part("stop-light",x-side*.58,3.16,z,.13,.035,3.62,"white",{material:6,emission:2,parameter:4.1,solid:false});
    b.part("stop-sign",x-side*1.06,2.88,z+1.6,.11,.83,.76,"blue");
    b.part("stop-P",x-side*1.119,2.88,z+1.6,.37,.57,.045,"white",{material:8,glyph:"P",yaw:-side*Math.PI/2,solid:false});
    b.current.streetObjects=Object.freeze([Object.freeze({
      id:b.current.id+"/station-shelter",kind:"street-prop",fixture:"station-shelter",x:x,z:z,
      groundY:.43,y:1.84,render:"native-webgl2-instanced",
      instanceRefs:Object.freeze(b.objects.slice(first).map(function(part){return part.id;}))
    })]);
  }
  function stationWalk(b,road,seg,i,side){
    var front=road.station.front,id="sidewalk-"+i+"-"+side;
    // Last span lies across the through street, including its near ramp.
    if(i===road.points.length-2)return;
    if(road===eastAccess&&i===0&&side===-1){
      // Keep the original wheelchair landing and its 5 cm lip at FM 03.
      b.part(id,1699,.27,(seg.a[2]+seg.b[2])*.5,3.9,.28,seg.length,
        "stone",{material:2,wx:2.7,wy:3});
      b.beam("station-rim-"+i+"-"+side,[1701,.34,seg.a[2]],[1701,.34,seg.b[2]],.16,"ivory",{material:23});
      return;
    }
    var half=road.width*.5,stone={material:24,wx:1.72,wy:.95};
    function cross(p,n){
      var stop=road.station.stop;
      var bay=side===stop.side&&p[2]>=stop.from&&p[2]<=stop.to;
      var span=half+(bay?stop.depth:0);
      var curb=section(p,n,side*span,.35),walk=section(p,n,side*(span+4.05),.35);
      if(front?.side===side)walk[0]=front.x;
      // The bus stand and central hall have their own masonry plinths.
      // The tangent apron meets both faces without covering the stairs.
      if(side===1&&road===eastTerminal)walk[0]=Math.max(walk[0],2286.8);
      if(side===1&&road===westAccess&&p[2]<=-2105)walk[0]=-1669.77;
      return {curb,walk,bay,inner:section(p,n,side*half,.192),outer:section(p,n,side*span,.192)};
    }
    var a=cross(seg.a,seg.incoming),d=cross(seg.b,seg.outgoing);
    var surface={material:11,wx:3.1,wy:3.5};
    if(a.bay)b.triangle(id+"-bay-a",[a.inner,d.inner,a.outer],"asphalt",surface);
    if(d.bay)b.triangle(id+"-bay-b",[a.outer,d.inner,d.outer],"asphalt",surface);
    b.triangle(id+"-a",[a.curb,d.curb,d.walk],"stone",stone);
    b.triangle(id+"-b",[a.curb,d.walk,a.walk],"stone",stone);
    a.curb[1]-=.08;d.curb[1]-=.08;
    b.beam("station-rim-"+i+"-"+side,a.curb,d.curb,.16,"ivory",{material:23});
  }
  // At the west foot of Flower East the final bridge tangent meets
  // the walk obliquely. Preserve both triangular stone ends; a square
  // opening of the nominal bridge width misses one side of the deck.
  function towerMouth(b,road){
    var bridge=ROADS.find(function(r){return r.id==="cultural-bridge";});
    var span=authoredPaths.get(bridge).segments.at(-1),p=span.b,dx=span.delta[0],dz=span.delta[2];
    var half=bridge.width*.5*Math.hypot(dx,dz)/dx;
    var inner=p[0]-road.width*.5-.05,outer=inner-3.9;
    function at(x,side){return [x,p[1]+.329,p[2]+(x-p[0])*dz/dx+side*(half-.004)];}
    var a=at(outer,-1),c=at(inner,-1),d=at(inner,1),e=at(outer,1);
    var stone={material:2,wx:2.7,wy:3};
    function tip(id,u,v){
      var end=[v[0],u[1],u[2]],bottom=[u[0],p[1]+.05,u[2]],foot=[v[0],p[1]+.05,v[2]];
      b.triangle(id,[u,v,end],"stone",stone);
      b.triangle(id+"-face-a",[u,bottom,v],"stone",stone);
      b.triangle(id+"-face-b",[bottom,foot,v],"stone",stone);
      b.triangle(id+"-side",[end,v,foot],"stone",stone);
      b.triangle(id+"-side-base",[end,foot,[end[0],foot[1],end[2]]],"stone",stone);
    }
    tip("tower-walk-north",a,c);
    tip("tower-walk-south",d,e);
    return {x:p[0],z:(a[2]+d[2])*.5,width:d[2]-a[2]-.016,open:true};
  }
  // The inside of the airport turn used two untrimmed 3.9 m walks.
  // Both crossed the opposite carriageway. Intersect their offset lines:
  // setback from the vertex at radius r is r * tan(turn / 2).
  function airportCorner(b,road){
    var spans=segments({points:road.points.slice(0,3),smoothLane:true}).segments;
    var p=spans[0].b,u=spans[0].normal,v=spans[1].normal,m=spans[0].outgoing;
    var tangent=(u.x*v.z-u.z*v.x)/(1+u.x*v.x+u.z*v.z),half=road.width*.5;
    var outer=section(p,m,-half-3.95,.329),inner=section(p,m,-half-.05,.329);
    // Two top faces meet on the bisector. The longer slabs overlap the
    // stone by 35 mm and sit 1 mm higher to leave no open Float32 seam.
    var stone={material:2,wx:2.7,wy:3};
    b.triangle("corner-walk-west",[outer,inner,section(outer,u,3.9,0)],"stone",stone);
    b.triangle("corner-walk-east",[outer,section(outer,v,3.9,0),inner],"stone",stone);
    var curb=half*tangent-.035,walk=(half+3.95)*tangent-.035;
    return [{end:true,curb:curb,walk:walk},{end:false,curb:curb,walk:walk}];
  }
  // The Stadium South corner is still a complete, flat 41cm walk.
  // A monolithic box inflates all three axes at once for vehicle
  // clearance. Finish just the last drain-width square as two 45°
  // paving triangles, with a solid bed and both exposed faces closed.
  // Their actual edges are tested by the existing native terrain path.
  function scienceArris(b,key,left,end){
    var w=.05,step=left+w,z=Math.fround(end-w/2),depth=2*(end-z);
    var edge=step-.0005,right=left+3.9,centre=Math.fround((edge+right)/2);
    var stone={material:2,wx:2.7,wy:3};
    // Only the inner seam laps (0.5mm), not the road-facing edge.
    b.part(key+"-rim",centre,.27,z,2*(right-centre),.28,depth,"stone",stone);
    b.part(key+"-bed",left+w/2,.20,z,w,.14,depth,"stone",stone);
    // At this coordinate the nearest f32 is 12 microns into the
    // gutter. Start on the first representable point *inside* the kerb.
    left=Math.fround(left+0.00003);
    var a=[left,.41,end-w],c=[step,.41,end],d=[left,.41,end];
    var footA=[left,.27,end-w],footC=[step,.27,end],footD=[left,.27,end];
    b.triangle(key+"-top-a",[a,d,c],"stone",stone);
    b.triangle(key+"-top-b",[a,c,[step,.41,end-w]],"stone",stone);
    b.triangle(key+"-west-a",[a,footA,footD],"stone",stone);
    b.triangle(key+"-west-b",[a,footD,d],"stone",stone);
    b.triangle(key+"-south-a",[d,footD,footC],"stone",stone);
    b.triangle(key+"-south-b",[d,footC,c],"stone",stone);
  }
  function authorRoad(b,road){b.site("road-"+road.id,road.name,0,0,road.description,function(b){
    var path=authoredPaths.get(road),survey={_path:path},isRaised=["express","ramp","bridge"].includes(road.type),walk=road.type==="walk",gaps=isRaised?raisedGaps(road,path):[];
    // Share the angle-bisecting cross-section at a bend as well as a
    // grade change. Keep survey, lane paint and traffic on authoredPaths.
    var airport=road.id==="airport-link"?airportCorner(b,road):null;
    var gradePath=road.gradeSkin?segments({points:road.points,smoothLane:true}):null;
    var outerGaps=road.bay?[[road.bay.from,road.bay.to]]:[];
    if(road.bay)authorCapeBay(b,road.bay);
    var crossings=arcadeCuts.get(road)||[];
    for(var crossing of crossings)if(crossing.vertical){
      for(var dx of [-1,1])for(var dz of [-1,1]){
        b.part("arcade-sill-"+crossing.z+"-"+dx+"-"+dz,
          crossing.x+dx*(road.width*.5+1.98),.19,crossing.z+dz*(crossing.width*.5+1.98),
          4.04,.156,4.04,"asphalt",{material:11});
      }
    }
    if(road.station)stationStop(b,road);
    if(road.frontStreet?.quay)quayPaths(b);
    if(road.id==="financial-north")exchangeCourt(b,road,path);
    if(road.id==="financial-south")southCourt(b,road,path);
    if(road.id==="west-connector")pageCourt(b,road,path);
    if(road.id==="financial-east")financeEntries(b,road,path);
    if(road.id==="cultural-east")cultureEntries(b,road,path);
    if(road.id==="cultural-west")printEntries(b,road,path);
    if(road.id==="science-east"){
      clinicCrossing(b);
      arcadeEntries(b,road,path,-1,"academy",[
        [-1243,-302],[-1150,-302],[-1100,-302],[-947,-317.5],[-700,-317.5]
      ],1.8);
      arcadeEntries(b,road,path,1,"studio",[[-1098,-226,.40],[-658,-226,.40]],1.8);
    }
    if(road.id==="science-south")clinicEntries(b,road,path);
    if(road.id==="oldtown-east-local")bookCourtEntries(b,road,path);
    function squareCorners(key,x,z){
      for(var u of [-1,1])for(var v of [-1,1]){
        b.part(key+"-"+u+"-"+v,x+u*6.925,.34,z+v*6.925,3.85,.14,3.85,"stone",
          {material:24,wx:.94,wy:1.42});
      }
    }
    if(road.id==="oldtown-centre-local"){
      squareCorners("banyan-corner",-1060,1552);
      squareCorners("book-corner",-170,1552);
      b.part("shop-landing",88,.27,1543.34,475,.28,.68,"stone",{material:2,wx:2.7,wy:3});
    }
    if(road.id==="oldtown-south-local"){
      squareCorners("banyan-corner",-1060,1950);
      squareCorners("book-corner",-162,1950);
      b.part("west-turning-strip",-1469.43,.19,1950,.88,.16,10,"asphalt",{material:11});
    }
    if(road.id==="oldtown-west-local"){
      banyanCourtEntries(b,road,path);
      squareCorners("market-corner",-1060,1444);
      b.part("nancang-gate-landing",-1051.64,.34,1669,1.02,.14,4.7,"stone",{material:24});
    }
    var amber=/^(oldtown|old-west|port)-/.test(road.id);
    var lampTint=amber?[.99,.65,.31]:isRaised||road.id.startsWith("financial-")?[.72,.83,.96]:[.92,.84,.69];
    road.points.forEach(function(p,i){if(i===road.points.length-1&&road.closed)return;
      // Round end caps join the two full-width decks at their actual elevation.
      // Rectangles with tiny longitudinal overlap leave wedges at bends.
      var before=road.points[Math.max(0,i-1)],after=road.points[Math.min(road.points.length-1,i+1)];
      if(isRaised&&(Math.abs(before[1]-p[1])>.001||Math.abs(after[1]-p[1])>.001))return;
      if(road.frontStreet?.berm&&(before[1]!==p[1]||after[1]!==p[1]))return;
      b.cylinder("deck-join-"+i,p[0],p[1],p[2],road.width/2,walk?.24:.38,road.width/2,walk?"stone":"asphalt",{material:walk?2:11});
    });
    path.segments.forEach(function(seg,i){var a=seg.a,c=seg.b,centre=a.map(function(v,j){return (v+c[j])/2;}),yaw=Math.atan2(seg.delta[0],seg.delta[2]),pitch=-Math.asin(seg.delta[1]/seg.length);
      // At a sloped bend, a round horizontal end cap would create a step.
      // Lap each full-width slab far enough to cover the outer miter instead.
      var deckLength=seg.length;
      if(seg.normal){
        var lap=function(n){return Math.abs(n.x*seg.delta[0]+n.z*seg.delta[2])/seg.length*road.width*.5;};
        var front=lap(seg.incoming),back=lap(seg.outgoing);
        // A coach centred at the stop still needs all four wheels on a
        // real deck. The old semicircular cap missed its outer rear tyres.
        if(road.station&&i===0)front+=6;
        deckLength+=front+back;
        centre=centre.map(function(v,k){return v+(back-front)*.5*seg.delta[k]/seg.length;});
      }
      var surfaceFrame=gradePath?gradePath.segments[i]:seg;
      var skin=gradePath||seg.normal&&(Math.abs(pitch)+Math.abs(seg.incoming.pitch)+Math.abs(seg.outgoing.pitch)>.000001) ? .09 : 0;
      // At the inner elbow a tilted rectangular slab projects across
      // the next face. Recess its top flush with the box girder (-.15)
      // while keeping the underside at -.19 and the driving face at +.19.
      if(gradePath&&(Math.hypot(surfaceFrame.incoming.x,surfaceFrame.incoming.z)>1.000001||
                     Math.hypot(surfaceFrame.outgoing.x,surfaceFrame.outgoing.z)>1.000001))skin=.34;
      if(skin)topSkin(b,i,surfaceFrame,road.width,road.frontStreet?.berm);
      b.part("surface-"+i,centre[0],centre[1]-skin*.5,centre[2],road.width,walk?.24:.38-skin,deckLength+.4,walk?"stone":"asphalt",{material:walk?2:11,wx:3.1,wy:3.5,yaw:yaw,pitch:pitch});
      if(isRaised){b.part("box-girder-"+i,centre[0],centre[1]-1.10,centre[2],road.width-1.2,1.9,deckLength+.6,"stone",{yaw:yaw,pitch:pitch});
        if(road.type==="express")raisedEdge(b,"central-barrier-"+i,seg,road,0,.64,.52,"ivory",gaps);}
      [-1,1].forEach(function(side){var dx=Math.cos(yaw)*road.width/2*side,dz=-Math.sin(yaw)*road.width/2*side;
        if(road.frontStreet){bankWalk(b,road,seg,i,side);return;}
        if(road.dockOpenings){dockWalk(b,road,seg,i,side);return;}
        if(road.station){stationWalk(b,road,seg,i,side);return;}
        if(road.id==="wetland-east-link"){eastBankWalk(b,road,seg,i,side);return;}
        if(road.aprons){oldtownWalk(b,road,seg,i,side);return;}
        if(road.id==="oldtown-riverlane"){riverSidewalk(b,seg,i,side,road.width);return;}
        // The ramps all join from inside the ring. Keep the sea-facing
        // parapet intact through those openings.
        var corner=airport&&side===-1?airport[i]:null;
        var edgeGaps=road.id==="ring-express"&&side===1?outerGaps:gaps;
        if(isRaised)raisedEdge(b,"curb-"+i+"-"+side,seg,road,side,.25,.28,"silver",edgeGaps);else if(!walk)curbPieces(b,"curb-"+i+"-"+side,a,c,road,side,corner);else b.beam("curb-"+i+"-"+side,[a[0]+dx,a[1]+.25,a[2]+dz],[c[0]+dx,c[1]+.25,c[2]+dz],.16,"ivory",{solid:false});
        if(isRaised)raisedEdge(b,"guardrail-"+i+"-"+side,seg,road,side,1.25,.23,"silver",edgeGaps);
        else if(!walk){
          var driveways=(road.driveways||[]).filter(function(d){return d.side===side;});
          // A cut can be confined to one side and one span. The east
          // station exit meets the port T-junction just 30 m downstream;
          // removing both shoulders would cut the opposite through walk.
          var sidewalkGaps=(road.sidewalkGaps||[]).filter(function(g){
            return (g[3]==null||g[3]===side)&&(g[4]==null||g[4]===i);
          }).map(function(g){return {x:g[0],z:g[1],width:g[2],open:true};});
          if(road.id==="flower-east"&&i===0&&side===-1)sidewalkGaps.push(towerMouth(b,road));
          if(road.stationMouths&&side===1&&seg.delta[2]===0){
            for(var mouth of road.stationMouths)sidewalkGaps.push({x:mouth.x,z:a[2],width:mouth.half*2,open:true});
          }
          var cuts=driveways.concat(sidewalkGaps,crossings).map(function(d){
            var along=((d.x-a[0])*seg.delta[0]+(d.z-a[2])*seg.delta[2])/seg.length;
            return {start:Math.max(0,along-d.width/2),end:Math.min(seg.length,along+d.width/2),along:along,width:d.width,open:d.open};
          }).filter(function(d){return d.end>d.start;}).sort(function(p,q){return p.start-q.start;});
          var edge=0;
          function pavement(from,to,tag){
            if(corner){
              if(corner.end)to=Math.min(to,seg.length-corner.walk);
              else from=Math.max(from,corner.walk);
            }
            if(road.id==="science-west"&&side===1&&i===0&&a[2]+to===-1349){
              scienceArris(b,"sidewalk-0-1-turn",a[0]+road.width/2+.05,a[2]+to);
              to-=.05;
            }
            if(to-from<.001)return;
            if((road.id==="woodland-west-link"||road.id==="woodland-east-link")&&Math.min(a[2],c[2])<-608){
              woodlandMouth(b,"sidewalk-"+i+"-"+side,seg,yaw,side);
              return;
            }
            var t=(from+to)/2/seg.length;
            b.part("sidewalk-"+i+"-"+side+tag,a[0]+seg.delta[0]*t+dx+Math.cos(yaw)*2*side,a[1]+seg.delta[1]*t+.19,
              a[2]+seg.delta[2]*t+dz-Math.sin(yaw)*2*side,3.9,.28,to-from,"stone",{material:2,wx:2.7,wy:3,yaw:yaw,pitch:pitch});
          }
          cuts.forEach(function(c,index){
            pavement(edge,c.start,"-before-drive-"+index);edge=Math.max(edge,c.end);
            if(c.open)return;
            var t=c.along/seg.length;
            b.part("driveway-ramp-"+i+"-"+side+"-"+index,a[0]+seg.delta[0]*t+dx+Math.cos(yaw)*2*side,
              a[1]+seg.delta[1]*t+.15,a[2]+seg.delta[2]*t+dz-Math.sin(yaw)*2*side,3.9,.22,c.width,
              "stone",{material:24,wx:.43,wy:.37,yaw:yaw,roll:side*Math.atan(.14/3.9)});
          });
          pavement(edge,seg.length,cuts.length?"-after-drive":"");
        }
      });
    });
    // At the two west-bank curb cuts the 3.9 m walk ends 5 cm shy
    // of the asphalt. Tuck a drain under both edges, below the paint.
    if(road.id==="oldtown-north"){
      for(var [tag,left,right] of [["bridge",-1388,-1382],["grocer",-1071,-1049]])
        b.part("gutter-"+tag,(left+right)/2,.198,1188.975,right-left+.06,.14,.113,"asphalt",{material:11});
    }
    if(!walk&&road.lanes>1){
      if(b.paintRuns)b.paintRuns.push({road:road.id,at:b.objects.length});
      else paintRoad(b,road);
    }
    var lastBearing=null;
    for(var d=28;d<path.length-24;d+=isRaised?91:76){var p=sample(survey,d,road.width/2+1.1);
      for(var cross of crossings)if(cross.vertical&&Math.abs(p.z-cross.z)<cross.width*.5+1.5){
        // Stay on the same approach, clear of the signal and tactile ramp.
        p=sample(survey,d+cross.z-p.z+(p.z<cross.z?-1:1)*(cross.width*.5+8),road.width*.5+1.1);
      }
      if(road.stationMouths)for(var entry of road.stationMouths){
        if(Math.abs(p.z-entry.z)<road.width*.5+2&&Math.abs(p.x-entry.x)<entry.half+1)
          p=sample(survey,d+entry.half+6,road.width/2+1.1);
      }
      if(!isRaised||!gaps.some(function(g){return d>=g[0]&&d<=g[1];})){
      // The new arc length changes where a fixed lighting interval falls.
      // Move a pole out of a side street, not just off the through lanes.
      if(road.dockOpenings)for(var cut of road.dockOpenings){
        if(cut[2]===-1)continue;
        var clear=cut[1]*.5+8;
        if(Math.abs(p.z-cut[0])<clear)
          p=sample(survey,d+cut[0]-p.z+(p.z<cut[0]?-clear:clear),road.width*.5+1.1);
      }
      if(road.frontStreet)for(var mouth of road.frontStreet.mouths){
        if(mouth[2]===-1)continue;
        var at=road.frontStreet.axis?p.z:p.x,half=mouth[1]*.5+7;
        if(Math.abs(at-mouth[0])<half)
          p=sample(survey,d+mouth[0]-at+(at<mouth[0]?-half:half),road.width*.5+1.1);
      }
      if(road.id==="science-south"&&d<112){
        // The first two lampposts sit on the existing wide pavement
        // and the taper, outside the turning coach's swept roof.
        p=sample(survey,d,d===28?14.1:11.6);
      }
      var setout=road.lampSetouts&&road.lampSetouts[d];
      if(setout)p=sample(survey,setout.at,road.width/2+1.1);
      var lift=setout?setout.base-p.y:(road.frontStreet ? road.frontStreet.walkRise??.35 : 0);
      // Here the posts stand 1.1 m into the 1.4 m sloping strip.
      if(road.id==="financial-east")lift=.19+.14*1.1/1.4;
      if(road.dockOpenings)lift=road.id==="port-gate"&&d<580?.33:.35;
      b.cylinder("lamp-post-"+Math.round(d),p.x,p.y+4.8+lift*.5,p.z,.17,9.6-lift,.17,"silver");
      b.part("lamp-head-"+Math.round(d),p.x-1.3*Math.cos(p.yaw),p.y+9.6,p.z+1.3*Math.sin(p.yaw),.73,.125,.28,lampTint,
        {yaw:p.yaw,material:6,detail:Lighting.ROAD_LENS,emission:isRaised?49:amber?37:43,parameter:isRaised?46:36,solid:false,glyph:"*"});
      b.beam("lamp-arm-"+Math.round(d),[p.x,p.y+9.6,p.z],[p.x-1.3*Math.cos(p.yaw),p.y+9.6,p.z+1.3*Math.sin(p.yaw)],.16,"silver");
      }
      if(isRaised&&p.y>4){
        var bearing=viaductPier(b,road,survey,d);
        if(bearing!==null){
          if(lastBearing!==null&&bearing-lastBearing>150)navigationArc(b,road,survey,lastBearing,bearing);
          lastBearing=bearing;
        }
      }
    }
    // Expressways carry continuous concrete parapets, with a steel cap
    // and paired retroreflectors. Ramps retain the open metal post design.
    var express=road.type==="express";
    if(isRaised)for(var d=9;d<path.length-5;d+=express?36:12){
      if(gaps.some(function(g){return d>=g[0]&&d<=g[1];}))continue;
      [-1,1].forEach(function(side){
        if(side===1&&outerGaps.some(function(g){return d>=g[0]&&d<=g[1];}))return;
        var p=sample(survey,d,side*(road.width/2-.18));
        if(express)b.part("reflector-"+side+"-"+d,p.x,p.y+.91,p.z,.095,.15,.44,side>0?"gold":"ivory",
          {yaw:p.yaw,pitch:p.pitch,solid:false,material:6,emission:1.12});
        else b.cylinder("guard-post-"+side+"-"+d,p.x,p.y+.73,p.z,.055,1.12,.055,"silver");
      });
      if((d-9)%(express?108:36)===0){
        var p=sample(survey,d);
        b.part("deck-expansion-joint-"+d,p.x,p.y+.205,p.z,road.width-.7,.025,.16,"ink",{yaw:p.yaw,pitch:p.pitch,solid:false});
      }
    }
    if(isRaised){[path.length*.23,path.length*.61].forEach(function(d,i){var p=sample(survey,d);b.beam("gantry-"+i,[p.x-Math.cos(p.yaw)*road.width*.45,p.y+6.7,p.z+Math.sin(p.yaw)*road.width*.45],[p.x+Math.cos(p.yaw)*road.width*.45,p.y+6.7,p.z-Math.sin(p.yaw)*road.width*.45],.35,"silver");
      b.part("direction-sign-"+i,p.x,p.y+6.7,p.z,8.5,2.1,.25,"teal",{yaw:p.yaw,material:6,emission:.2,solid:false});});}
  },{kind:"road",roadId:road.id});}
  function authorJunction(b,j){b.site("junction-"+j.id,"路口 · "+j.id,j.x,j.z,"带斑马线、信号灯、停止线与路边控制箱的真实路口",function(b){
    var edge=j.width/2+1.7;
    b.part("raised-crossing-table",0,.34,0,j.width+7,.14,j.width+7,"asphalt",{material:11});
    // The rotated slab's high face falls 2.94 mm short of the table
    // when nominal lengths just touch. Lap both ends under the landing
    // and driving deck, leaving the centreline, grade and width unchanged.
    // Only the measured open driving arms need the lap. Do not grow a
    // ramp under a transverse walkway, a missing arm or a culture plaza.
    var exposed=j.id.startsWith("oldtown-")?"xz":({
      "flower-east-cross":"z","flower-west-cross":"xz","flower-pedestrian-cross":"x",
      "flower-east-south":"z","financial-west-north":"xz","financial-east-south":"xz",
      "civic-services":"x","cultural-west-cross":"xz","cultural-east-cross":"xz","port-cross":"xz","science-west-cross":"z",
      "science-east-cross":"xz","flower-local-cross":"xz"
    })[j.id]||"";
    [-1,1].forEach(function(s){
      b.part("east-west-approach-"+s,s*(j.width/2+6),.27,0,exposed.includes("x")?5.08:5,.14,j.width,"asphalt",{material:11,roll:-s*.028});
      b.part("north-south-approach-"+s,0,.27,s*(j.width/2+6),j.width,.14,exposed.includes("z")||j.id==="civic-services"&&s>0?5.08:5,"asphalt",{material:11,pitch:s*.028});
    });
    [-1,1].forEach(function(sign){for(var i=-4;i<=4;i++){
      b.part("east-west-crossing-"+sign+"-"+i,i*2.25,.43,sign*edge,1.0,.04,5.0,"ivory",{material:6,emission:.05,solid:false});
      b.part("north-south-crossing-"+sign+"-"+i,sign*edge,.43,i*2.25,5.0,.04,1.0,"ivory",{material:6,emission:.05,solid:false});
    }});
    [[-edge,-edge],[edge,-edge],[edge,edge],[-edge,edge]].forEach(function(p,i){b.cylinder("signal-pole-"+i,p[0],2.5,p[1],.14,5,.14,"silver");b.part("signal-housing-"+i,p[0],4.5,p[1],.52,1.7,.32,"ink",{yaw:i*Math.PI/2});});
    // Beside the post, not across the continuous outer through walk.
    var cabinet=j.id==="port-cross"||j.id==="financial-west-north"||j.id==="cultural-east-cross"||j.id==="cultural-west-cross"?-edge+1:-edge-1.4;
    // Turn the service box along the post at the narrower 26 m avenue.
    // Keep the continuous outer pavement and the inside tyre line clear.
    if(j.id==="financial-east-south")b.part("signal-control-box",-edge,.7,-edge+1,.7,1.4,1.1,"stone");
    else b.part("signal-control-box",cabinet,.7,-edge,1.1,1.4,.7,"stone");
  },{kind:"junction",junctionId:j.id});}
  var QUAY_FLOOR=.43;
  var QUAY_IRON={material:21,glyph:"-"},QUAY_WOOD={material:26,wx:.18,wy:.25};
  function shoreFurniture(b,key,x,z,design,tint){
    var y=QUAY_FLOOR;
    if(design===1||design===4){
      // The plinth is also the middle support for the seat.
      b.part(key,x,y+.18,z,1.32,.36,.38,"stone",{material:23});
      b.part(key+"-slats",x,y+.42,z,2.1,.12,.58,"brick",QUAY_WOOD);
      b.part(key+"-back",x,y+.68,z+.25,2.08,.39,.085,"warm",QUAY_WOOD);
    }else if(design===3){
      b.part(key,x,y+.78,z,.84,1.56,.61,tint,{material:22});
      b.part(key+"-glass",x,y+1.02,z+.32,.72,.79,.05,"glass",{material:16,solid:false});
      for(var k=0;k<3;k++)b.part(key+"-rack-"+k,x,y+.74+k*.24,z+.36,.64,.055,.064,
        ["warm","white","teal"][k],{material:6,emission:.6,solid:false});
      b.part(key+"-bin",x+.79,y+.405,z,.48,.81,.47,"silver",QUAY_IRON);
    }else{
      b.cylinder(key,x,y+.22,z,.86,.44,.86,"stone",{material:23});
      b.cylinder(key+"-soil",x,y+.45,z,.76,.06,.76,"roof",{material:7});
      b.cylinder(key+"-trunk",x,y+1.91,z,.137,3.05,.137,"brick",QUAY_WOOD);
      b.ball(key+"-shade",x,y+3.92,z,2.02,1.48,1.87,design?"green":"teal",
        {material:4,detail:6,solid:false});
      b.ball(key+"-shoot",x+.78,y+4.62,z-.25,1.45,1.31,1.59,"green",
        {material:4,detail:6,solid:false});
    }
  }
  function coveCounter(b,c){
    var y=QUAY_FLOOR,ink=c.tint;
    if(c.key==="chess"){
      b.cylinder("counter",0,y+.32,0,.24,.64,.24,"stone",{material:23});
      b.part("chessboard",0,y+.70,0,1.24,.12,1.06,"warm",QUAY_WOOD);
      for(var i=-3;i<=3;i++){
        b.part("rank-"+i,0,y+.764,i*.132,1,.008,.012,"roof",{material:21,solid:false});
        b.part("file-"+i,i*.157,y+.764,0,.012,.008,.84,"roof",{material:21,solid:false});
      }
      for(var [i,k] of [[-3,0],[-1,2],[1,-1],[1,2],[3,1],[2,-2]])
        b.cylinder("stone-"+i+"-"+k,i*.157,y+.79,k*.132,.053,.045,.053,k>0?"red":"roof");
      for(var d of [-1,1])b.part("stool-"+d,d*1.22,y+.205,0,.54,.41,.61,"brick",QUAY_WOOD);
      b.cylinder("parasol",0,y+1.45,-.85,.055,2.9,.055,"silver",QUAY_IRON);
      b.cylinder("parasol-cap",0,y+2.78,-.40,2.15,.17,1.98,ink,{material:22});
      return;
    }
    b.part("counter",0,y+.465,0,2.48,.93,1.02,ink,{material:22,wx:.15,wy:.3});
    b.part("board",0,y+.97,0,2.62,.09,1.13,"ivory",QUAY_WOOD);
    for(var d of [-1,1])b.part("post-"+d,d*1.22,y+1.34,-.25,.095,2.68,.095,"silver",QUAY_IRON);
    for(var i=0;i<9;i++){
      b.part("awning-"+i,(i-4)*.34,y+2.63,.21,.341,.084,2.2,i%2?"ivory":ink,{material:22,pitch:.132});
      b.part("skirt-"+i,(i-4)*.34,y+2.40,1.296,.341,.18,.07,i%2?"ivory":ink,{material:22});
    }
    b.part("warm-strip",0,y+2.42,.07,1.35,.055,.088,"warm",{material:6,emission:2.15,parameter:4.6,solid:false});
    if(c.key==="ticket"){
      b.part("side-glass",.57,y+1.73,-.04,1.11,1.42,.063,"glass",{material:16,solid:false});
      for(var i=0;i<12;i++){
        var a=i*Math.PI/6,k=a+Math.PI/6;
        b.beam("lifering-"+i,[.57+.34*Math.cos(a),y+1.75+.34*Math.sin(a),.12],
          [.57+.34*Math.cos(k),y+1.75+.34*Math.sin(k),.12],.095,i%3?"red":"white",QUAY_IRON);
      }
      b.part("stamp",-.69,y+1.16,.24,.27,.28,.24,"roof",QUAY_IRON);
    }else if(c.key==="buns"){
      for(var i=0;i<3;i++)for(var j=0;j<=i;j++){
        b.cylinder("steamer-"+i+"-"+j,(i-1)*.72,y+1.11+j*.19,0,.32,.18,.32,"warm",QUAY_WOOD);
      }
    }else if(c.key==="coffee"){
      b.part("machine",.49,y+1.34,-.02,.93,.65,.52,"silver",QUAY_IRON);
      for(var i=0;i<4;i++)b.cylinder("cup-"+i,-.93+.21*i,y+1.115,.2,.08,.19,.08,"ivory");
      b.part("drip",.47,y+1.43,.31,.58,.14,.16,"roof",QUAY_IRON);
    }else{
      for(var i=-1;i<=1;i++){
        b.part("tray-"+i,i*.8,y+1.09,0,.76,.15,.84,c.key==="fish"?"silver":"brick",QUAY_WOOD);
        for(var j=-1;j<=1;j++)b.ball("produce-"+i+"-"+j,i*.8,y+1.245,j*.24,
          c.key==="fish"?.30:.135,.12,.11,c.key==="fish"?"glass":["red","warm","green"][i+1],
          {material:22,solid:false});
      }
    }
  }
  function coveCrossing(b,c){
    // The greenway finishes at 1056, while the curved north curb is at
    // bank - 11. Bridge this varying strip with the real 6 cm rise, not
    // a paint-only crossing over the low river mud.
    var start=1055.92,end=c.bank-10.76,rise=QUAY_FLOOR-.37;
    var angle=Math.atan2(rise,end-start),halfDepth=.23;
    b.part("greenway-ramp",0,(.37+QUAY_FLOOR)*.5-halfDepth*Math.cos(angle),
      (start+end)*.5-c.z+halfDepth*Math.sin(angle),4.2,halfDepth*2,Math.hypot(end-start,rise),
      "stone",{material:24,wx:1.74,wy:.98,pitch:-angle});
    for(var i=-6;i<=6;i++){
      b.part("zebra-"+i,0,.281,c.bank-c.z+i,3.8,.012,.46,
        "ivory",{material:6,solid:false,emission:.04});
    }
  }
  // These are the two wide crescents between the new gate walk and the
  // original road reserve. Keep the four-metre pavement itself clear.
  var DOCK_YARDS=Object.freeze([
    {id:"dock-patch-yard",title:"夜班补胎棚",x:2391.4,z:-1301,from:-1376,to:-1223},
    {id:"dock-ice-yard",title:"渔市碎冰档",x:2391.4,z:-1089,from:-1157,to:-1000,ice:true}
  ].map(Object.freeze));
  function dockApron(b,road,yard){
    var limit=2399.95,lip=2398.48,first=Infinity,last=-Infinity;
    var enter=Infinity,leave=-Infinity;
    var tile={material:24,wx:1.55,wy:.83};
    for(var [i,seg] of authoredPaths.get(road).segments.entries()){
      if(seg.a[2]<yard.from||seg.a[2]>=yard.to)continue;
      var a=section(seg.a,seg.incoming,20,.35),c=section(seg.b,seg.outgoing,20,.35);
      if(Math.min(a[0],c[0])>=limit)continue;
      // A tapered end still needs a step where the old outer shoulder
      // meets the new walk. Stop only once the entire step is under it.
      function edgeZ(u,v){
        return u[2]-yard.z+(u[0]<=limit?0:(v[2]-u[2])*(limit-u[0])/(v[0]-u[0]));
      }
      enter=Math.min(enter,edgeZ(a,c));leave=Math.max(leave,edgeZ(c,a));
      if(Math.min(a[0],c[0])>=lip)continue;
      var at=lip-yard.x;
      function meet(u,v){
        if(u[0]<=lip)return [u[0]-yard.x,.43,u[2]-yard.z];
        return [at,.43,u[2]+(v[2]-u[2])*(lip-u[0])/(v[0]-u[0])-yard.z];
      }
      var left=meet(a,c),right=meet(c,a),u=[at,.43,left[2]],v=[at,.43,right[2]];
      first=Math.min(first,left[2]);last=Math.max(last,right[2]);
      if(left[0]<at)b.triangle("pad-"+i+"-a",[left,u,right],"stone",tile);
      if(right[0]<at)b.triangle("pad-"+i+"-b",[u,v,right],"stone",tile);
    }
    // The raw service yard is 53 cm below the footway; keep the back
    // delivery edge usable in both directions, not a one-way drop.
    var centre=(lip+limit)*.5-yard.x,run=limit-lip,roll=-Math.atan(.27/run),half=.092;
    // A constant step at a grazing-angle junction catches a walking
    // player. Join both tips flush, bevel the back edge down to .16 m.
    b.part("rear-step",centre+half*Math.sin(roll),.295-half*Math.cos(roll),(first+last)*.5,
      Math.hypot(run,.27),half*2,last-first,"brick",{...tile,roll:roll});
    b.part("rear-fill",centre,.027,(first+last)*.5,run,.254,last-first,"brick",tile);
    b.part("rear-lead",centre,.165,(enter+first)*.5,run,.53,first-enter+.10,"brick",tile);
    b.part("rear-trail",centre,.165,(leave+last)*.5,run,.53,leave-last+.10,"brick",tile);
    b.part("rear-nosing",lip-.045-yard.x,.295,(first+last)*.5,.09,.27,last-first,"gold",{material:23});
  }
  function dockShop(b,yard){
    var groups=[],ice=yard.ice,H=.43,accent=ice?[.02,.56,.61]:[.86,.245,.075];
    var dark=[.065,.095,.115],metal={material:21},wood={material:26},rubber={material:5};
    function reg(id,kind,x,h,z,fn){
      var start=b.objects.length;fn();
      groups.push(Object.freeze({id:b.current.id+"/"+id,fixture:kind,kind:"street-prop",
        x:yard.x+x,y:H+h,z:yard.z+z,groundY:H,render:"native-webgl2-instanced",
        instanceRefs:Object.freeze(b.objects.slice(start).map(function(o){return o.id;}))}));
    }
    function box(id,x,h,z,w,r,d,tint,m=metal){b.part(id,x,H+h,z,w,r,d,tint,m);}
    function tube(id,x,h,z,r,d,tint,m=metal){b.cylinder(id,x,H+h,z,r,d,r,tint,m);}
    reg("stall",ice?"ice-chest":"repair-bench",0,.72,0,function(){
      box("counter",0,.58,0,1.06,1.16,3.25,accent);
      box("worktop",-.03,1.196,0,1.27,.08,3.48,"silver");
      if(ice){
        for(var i=-1;i<=1;i++){
          box("tray-"+i,0,1.302,i,.84,.142,.91,dark);
          for(var n=0;n<4;n++)b.ball("ice-"+i+"-"+n,(n%2-.5)*.35,H+1.39,i+(Math.floor(n/2)-.5)*.38,
            .21,.126,.233,n%2?"white":"glass",{material:16,solid:false});
        }
      }else{
        box("tools",.35,1.68,0,.17,.92,2.7,dark);
        for(var i=-2;i<=2;i++){
          box("wrench-"+i,.247,1.85,i*.425,.078,.34+.05*i,.074,"silver");
          box("grip-"+i,.247,1.67,i*.425,.079,.18,.10,"red");
        }
      }
    });
    reg("canopy","striped-work-shelter",.25,2.82,0,function(){
      // Posts terminate inside the pitched cover, not its level AABB.
      var rake=.07,roofAt=function(x){return 3.18+(x-.04)*Math.tan(rake);};
      for(var s of [-1,1])for(var x of [-1.15,1.55]){
        var high=roofAt(x);
        tube("upright-"+s+"-"+x,x,high*.5,s*2.64,.073,high,dark);
      }
      for(var i=-4;i<=4;i++){
        var tint=i%2?"ivory":accent,z=i*.71;
        box("cover-"+i,.04,3.18,z,4.26,.115,.71,tint,{material:13,roll:rake});
        box("valance-"+i,-2.08,2.93,z,.085,.25,.71,tint,{material:13});
      }
      box("letterboard",-2.139,3.175,0,.14,.59,2.64,dark);
      b.text("letters",ice?"ICE 04":"PATCH 06",-2.234,H+3.17,0,"warm",.245,{yaw:-Math.PI/2});
      box("task-light",.12,roofAt(.12)-.075,0,.14,.085,2.64,ice?"white":"warm",
        {material:6,emission:2.4,parameter:7,solid:false});
    });
    for(var s of [-1,1]){
      let z=s*12;
      reg("rack"+s,ice?"insulated-crates":"tyre-stand",0,.83,z,function(){
        box("rack-bed"+s,0,.14,z,.97,.28,2.73,"silver");
        box("rack-back"+s,.38,.88,z,.18,1.47,2.66,dark);
        for(var j=-1;j<=1;j++){
          var key="stock"+s+"-"+j;
          if(ice){
            box(key,-.045,.83,z+j*.86,.69,1.08,.8,j%2?"white":"blue");
            box(key+"-rim",-.045,1.395,z+j*.86,.73,.08,.845,"teal");
            box(key+"-grip",-.405,1.18,z+j*.86,.055,.104,.34,dark);
          }else{
            b.cylinder(key,-.036,H+.692,z+j*.87,.412,.48,.412,dark,{...rubber,roll:Math.PI/2});
            b.cylinder(key+"-hub",-.29,H+.692,z+j*.87,.224,.074,.224,j?"stone":"gold",
              {material:21,roll:Math.PI/2});
          }
        }
      });
      reg("break"+s,"yard-seat",3.35,.48,s*6,function(){
        for(var i of [-1,1])box("seat-leg"+s+"-"+i,3.35,.204,s*6+i*.87,.59,.408,.164,dark);
        box("seat"+s,3.35,.462,s*6,.78,.108,2.27,"warm",wood);
        box("rest"+s,3.68,.728,s*6,.099,.58,2.27,accent,wood);
      });
      reg("load"+s,ice?"ice-bin":"air-service",0,.86,z*2,function(){
        if(ice){
          box("bin"+s,0,.65,z*2,1,1.3,1.74,"blue");
          box("bin-lid"+s,0,1.36,z*2,1.16,.12,1.86,"white");
          box("label"+s,-.509,.75,z*2,.046,.44,1.23,"ivory");
        }else{
          tube("tank"+s,0,.82,z*2,.49,1.64,accent);
          tube("tank-top"+s,0,1.68,z*2,.42,.10,dark);
          tube("valve"+s,0,1.83,z*2,.079,.21,"silver");
          box("gauge"+s,-.075,1.996,z*2,.21,.21,.28,"ivory");
        }
      });
      var end=s*38;
      reg("end"+s,"dock-rain-garden",4.7,.64,end,function(){
        box("bed"+s,4.7,.342,end,1.18,.684,2.42,"brick",wood);
        box("soil"+s,4.7,.7,end,1.09,.055,2.32,dark);
        for(var i=-1;i<=1;i++)b.ball("bush"+s+"-"+i,4.7,H+1.01,end+i*.714,.53,.482,.58,i?"leaf":"green",
          {material:4,detail:6,solid:false});
      });
    }
    b.current.streetObjects=Object.freeze(groups);
  }
  function dockYards(b){
    var gate=ROADS.find(function(r){return r.id==="port-gate";});
    for(var yard of DOCK_YARDS)b.site(yard.id,"东港 · "+yard.title,yard.x,yard.z,
      "旧路肩上的工人歇脚点，前街进铺，后沿两级装货踏步",function(b){
        dockApron(b,gate,yard);dockShop(b,yard);
      },{kind:"dock-yard"});
  }
  // Every stop is measured from a solid slate apron. The seven alley
  // mouths, old doorstep walk, curb route and council footpath through
  // the middle of the west block remain continuous.
  function bridgeCourts(b){
    function court(id,title,x,z,h,west,build){
      b.site(id,title,x,z,"顺着旧巷口走到临江小摊和草坡边的街坊座位",function(b){
        var groups=[],accent=west?[.69,.29,.19]:id==="bay-tea"?[.79,.21,.10]:[.06,.48,.52];
        var steel={material:21},wood={material:26},glow={material:6,emission:.45,solid:false};
        function fixture(key,kind,X,Z,shape){
          var first=b.objects.length;
          function box(label,u,y,v,w,height,depth,tint,opts){
            b.part(key+"-"+label,X-x+(west?-v:u),h+y,Z-z+(west?u:v),
              west?depth:w,height,west?w:depth,tint,opts||steel);
          }
          function pole(label,u,y,v,r,height,tint){
            b.cylinder(key+"-"+label,X-x+(west?-v:u),h+y,Z-z+(west?u:v),r,height,r,tint,steel);
          }
          if(shape==="tree"){
            box("basin",0,.27,0,1.74,.54,1.18,"brick",wood);
            box("soil",0,.55,0,1.61,.045,1.06,"roof");
            pole("trunk",0,1.52,0,.108,2.05,"brick");
            b.ball(key+"-crown",X-x,h+2.96,Z-z,1.46,1.01,1.34,"green",{detail:6,material:4,solid:false});
            b.ball(key+"-shoot",X-x+.41,h+3.36,Z-z-.18,1.13,1.19,1.16,"leaf",{detail:6,material:4,solid:false});
          }else if(shape==="bench"){
            for(var s of [-1,1]){
              box("leg"+s,.85*s,.20,0,.134,.40,.55,"ink");
              box("back"+s,.85*s,.66,-.24,.09,.62,.065,"roof");
            }
            for(var i=-1;i<=1;i++)box("slat"+i,0,.443,.198*i,2.12,.092,.18,"gold",wood);
            box("rail",0,.83,-.20,2.12,.23,.09,"warm",wood);
          }else if(shape==="shelf"){
            box("case",0,.84,0,1.47,1.68,.65,"roof");
            box("cap",0,1.72,0,1.58,.13,.81,accent);
            for(var row=0;row<2;row++){
              var y=.56+row*.48;
              box("board"+row,0,y,.392,1.34,.06,.20,"ivory",wood);
              for(var i=0;i<7;i++){
                var tall=.235+.058*((i+row)%3);
                box("spine"+row+"-"+i,(i-3)*.175,y+.03+tall*.5,.39,.153,tall,.168,
                  ["red","teal","gold","ivory"][(i+row)%4],wood);
              }
            }
            box("return",0,.28,.33,.93,.074,.04,"ink");
            box("backlight",0,1.55,.336,1.21,.105,.055,"warm",glow);
          }else if(shape==="urn"){
            box("cabinet",0,.55,0,1.09,1.1,.71,accent);
            box("tray",0,1.14,.04,1.24,.08,.87,"ivory");
            pole("flask",0,1.55,-.10,.286,.74,"silver");
            pole("lid",0,1.937,-.10,.32,.064,"roof");
            box("tap",0,1.368,.237,.10,.12,.186,"ink");
            pole("cup",0,1.237,.324,.074,.116,"white");
          }else if(shape==="counter"){
            box("tile",0,.523,0,3.26,1.046,1.02,accent);
            box("worktop",0,1.10,.05,3.49,.12,1.28,"ivory");
            for(var s of [-1,1]){
              pole("support"+s,1.47*s,1.81,-.394,.063,1.74,"ink");
              box("brace"+s,1.47*s,2.64,.79,.102,.115,2.48,"silver");
            }
            // 1.76 m past the front counter face; the valance hangs
            // from the same striped sheets, not a second floating sign.
            for(var j=-4;j<=4;j++){
              var color=j%2?"white":accent;
              box("stripe"+j,j*.43,2.75,.82,.43,.117,2.90,color);
              box("hem"+j,j*.43,2.574,2.221,.43,.252,.095,color);
            }
            box("light",0,2.636,-.29,2.54,.136,.15,"warm",glow);
            if(kind==="tea-window"){
              pole("kettle",-.84,1.402,.14,.307,.484,"ink");
              pole("lid",-.84,1.663,.14,.335,.062,"gold");
              for(var i=0;i<4;i++)pole("flask"+i,.12+i*.27,1.33,.23,.098,.34,i%2?"teal":"warm");
            }else{
              box("coldplate",.47,1.246,.06,1.93,.174,.92,"roof");
              for(var i=0;i<3;i++){
                box("tub"+i,i*.61-.16,1.417,.05,.53,.17,.77,["warm","white","pink"][i]);
              }
              box("screen",.47,1.58,.468,1.9,.524,.04,"glass",{material:10});
              pole("cone-stack",-1,1.46,.16,.187,.60,"gold");
            }
          }
          groups.push(Object.freeze({id:b.current.id+"/"+key,fixture:kind,kind:"street-prop",
            x:X,y:h+.46,z:Z,groundY:h,render:"native-webgl2-instanced",
            instanceRefs:Object.freeze(b.objects.slice(first).map(function(o){return o.id;}))}));
        }
        build(fixture);
        b.current.streetObjects=Object.freeze(groups);
      },{kind:"bank-court"});
    }
    court("west-book-step","绿堤 · 邻里换书角",-1736,493,.356,true,function(add){
      add("shade","camphor-bed",-1736.8,468,"tree");
      add("seat","reading-bench",-1737.1,479,"bench");
      add("books","book-return",-1737.2,490,"shelf");
      add("rest","reading-bench",-1736.7,501.7,"bench");
      add("water","water-urn",-1735.1,514.2,"urn");
      add("second","reading-bench",-1732.9,525.3,"bench");
      add("end","camphor-bed",-1731.3,536,"tree");
    });
    court("bay-tea","西湾第一弯 · 炉边凉茶",-1663,604.7,.386,false,function(add){
      add("tree","camphor-bed",-1675,603.3,"tree");
      add("tea","tea-window",-1663,604.7,"counter");
      add("rest","tea-bench",-1651.6,604.7,"bench");
      add("water","water-urn",-1641.6,603.5,"urn");
      add("end","camphor-bed",-1631.5,602.1,"tree");
    });
    court("bay-ice","西湾第二弯 · 雪糕车窗",-1514.65,606,.386,false,function(add){
      add("shade","camphor-bed",-1538,602.44,"tree");
      add("rest","ice-bench",-1526,604.6,"bench");
      add("ice","sorbet-window",-1514.65,606,"counter");
      add("water","water-urn",-1508.6,605,"urn");
      add("seat","ice-bench",-1499.65,605,"bench");
      add("tree","camphor-bed",-1486.5,602.5,"tree");
    });
  }
  function riverArcades(b){
    var bank=ROADS.find(function(r){return r.id==="oldtown-riverlane";}).points;
    b.site("river-cove-crossing","骑楼中街 · 集市横道",-530,1099.05,
      "串起六处江湾小铺的沿街横道",function(b){
        // Close the narrow channel below each curb cut, beneath the paint.
        for(var side of [-1,1])b.part("gutter-"+side,side*10.075,.20,0,.152,.14,4.04,
          "asphalt",{material:11});
        for(var i=-9;i<=9;i++)b.part("zebra-"+i,i,.281,0,.45,.012,3.44,
          "ivory",{material:6,solid:false,emission:.04});
      },{kind:"crossing"});
    // Place a varying sequence of seating, shade and supplies only where
    // the actual apron widens. The two original shop walks stay at z=1100.
    RIVER_COVES.forEach(function(c,index){
      b.site(c.id,"滨江生活街 · "+c.name,c.x,c.z,"江湾小铺、榕树座椅与骑楼之间的街坊停留点",function(b){
        coveCrossing(b,c);
        coveCounter(b,c);
        for(var side of [-1,1])for(var k=1;k<=15;k++){
          var x=c.x+side*k*8,seg=bank.findIndex(function(p){return p[0]>=x;});
          if(seg<1)break;
          var a=bank[seg-1],d=bank[seg];
          var z=a[2]+(d[2]-a[2])*(x-a[0])/(d[0]-a[0]);
          if(z>1082.5)break;
          shoreFurniture(b,"arcade-"+side+"-"+k,x-c.x,(z+1108)*.5-c.z,(index+k+side+6)%6,c.tint);
        }
      },{kind:"river-market"});
    });
  }
  function author(b){
    ROADS.forEach(function(r){authorRoad(b,r);});
    JUNCTIONS.forEach(function(j){authorJunction(b,j);});
    riverArcades(b);
    dockYards(b);
    bridgeCourts(b);
  }
  // A requested crossing keeps the real traffic path and brakes upstream. Vehicles
  // already too close to stop finish passing before the crossing opens.
  function YieldCrossing(config){
    this.config=config;this.marks=new WeakMap();this.waiting=false;this.age=0;this.pass=new Set();this.stopped=0;
  }
  YieldCrossing.prototype.signedAhead=function(vehicle){
    var route=vehicle.route,at=this.config;
    if(at.routePrefix&&!route.id?.startsWith(at.routePrefix))return Infinity;
    if(!this.marks.has(route)){
      var along=at.axis==="z"?2:0,across=2-along,centre=along===0?at.x:at.z,line=along===0?at.z:at.x;
      var span=route._path.segments.find(function(s){
        return Math.abs(s.a[across]-line)<.025&&Math.abs(s.b[across]-line)<.025&&
          Math.min(s.a[along],s.b[along])<centre&&Math.max(s.a[along],s.b[along])>centre;
      });
      this.marks.set(route,span?span.start+Math.abs(centre-span.a[along]):Infinity);
    }
    var mark=this.marks.get(route),length=route._path.length;
    return Number.isFinite(mark)?((mark-vehicle.distance+length*1.5)%length)-length*.5:Infinity;
  };
  YieldCrossing.prototype.canWalk=function(vehicles,seconds){
    return vehicles.every(function(vehicle){
      var ahead=this.signedAhead(vehicle),clearance=this.config.span*.5+vehicle.length*.5+1.15;
      return !Number.isFinite(ahead)||ahead< -clearance||ahead>clearance+Math.max(vehicle.maxSpeed??0,vehicle.speed)*seconds;
    },this);
  };
  YieldCrossing.prototype.pedestrianCap=function(vehicle,target){
    var ahead=this.signedAhead(vehicle);
    if(ahead<0||ahead>90)return target;
    var front=ahead-(this.config.span+vehicle.length)*.5-1.35;
    return Math.min(target,Math.sqrt(5*Math.max(0,front)));
  };
  YieldCrossing.prototype.request=function(vehicles){
    var at=this.config;
    this.waiting=true;this.age=0;this.pass.clear();
    for(var v of vehicles){
      var ahead=this.signedAhead(v),front=ahead-v.length*.5-at.stop;
      if(ahead>-(at.span*.5+v.length*.5+2.2)&&front<v.speed*v.speed/5.2+.58)this.pass.add(v);
    }
  };
  YieldCrossing.prototype.cap=function(vehicle,target){
    if(!this.waiting||this.pass.has(vehicle))return target;
    var ahead=this.signedAhead(vehicle),front=ahead-vehicle.length*.5-this.config.stop;
    if(ahead<0||front>104)return target;
    return Math.min(target,Math.sqrt(5*Math.max(0,front-.62)));
  };
  YieldCrossing.prototype.cleared=function(vehicles){
    var at=this.config;
    this.stopped=0;var occupied=false;
    for(var v of vehicles){
      var ahead=this.signedAhead(v),front=ahead-v.length*.5;
      if(Math.abs(ahead)<at.span*.5+v.length*.5+1.16||(this.pass.has(v)&&ahead>=0&&ahead<95))occupied=true;
      if(front>=at.span*.5&&front<at.stop+22&&v.speed<.34)this.stopped++;
    }
    return !occupied&&this.age>2.2;
  };
  YieldCrossing.prototype.release=function(){this.waiting=false;this.age=0;this.pass.clear();this.stopped=0;};
  return Object.freeze({SOUTH_WALKS:SOUTH_WALKS,PRINT_STOPS:PRINT_STOPS,SCORE_PRESS:SCORE_PRESS,CULTURE_STOPS:CULTURE_STOPS,PRESS_WALK:PRESS_WALK,STADIUM_GATE:STADIUM_GATE,DOCK_YARDS:DOCK_YARDS,STATION_CARS:STATION_CARS,RIVER_COVES:Object.freeze(RIVER_COVES),ROADS:ROADS,JUNCTIONS:JUNCTIONS,WOODLAND_CROSSING:WOODLAND_CROSSING,WOODLAND_ROUTE:WOODLAND_ROUTE,GOOSE_CROSSING:GOOSE_CROSSING,
    author:author,blockRelief:blockRelief,yardRim:yardRim,dockSpan:dockSpan,bankSpan:bankSpan,packPaintRuns:packPaintRuns,paintRoadId:paintRoadId,paintLayers:paintLayers,expandPaint:expandPaint,segments:segments,sample:sample,YieldCrossing:YieldCrossing});
});
