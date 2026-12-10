/* Shallow Bay terrain. The physics samples the same triangles shown in both views. */
(function(root,factory) {
  var api=factory();
  if (typeof module==="object"&&module.exports) module.exports=api;
  if (root) root.CityShuttleCourse=api;
})(typeof window!=="undefined"?window:globalThis,function() {
  "use strict";

  var BOUNDS=[1344,1934,2473,2728], BALL_RADIUS=.021335, CUP_RADIUS=.054, CUP_DEPTH=.116;
  var HOLES=[
    {id:"sea-breeze",name:"海风",tee:[1451.2,2565.9],cup:[1566.4,2564.1],target:[1561.1,2563.7],
      teeGround:{x:1451.3,z:2565.2,rx:8.6,rz:5.8,angle:-.15,y:2.25,sx:.009,sz:-.004},
      green:{x:1562.8,z:2564.2,rx:16.6,rz:12.7,angle:-.14,y:3.44,sx:.008,sz:-.004},
      fairway:{x:1508,z:2564.5,rx:62,rz:22.2,angle:-.04}},
    {id:"reed-shadow",name:"芦影",tee:[1814.3,2668.3],cup:[1706.8,2657.3],target:[1712.2,2657.5],
      teeGround:{x:1814.1,z:2668.4,rx:8.3,rz:6.1,angle:.19,y:2.59,sx:-.007,sz:.005},
      green:{x:1711.1,z:2657.9,rx:15.9,rz:12.1,angle:.27,y:2.95,sx:-.008,sz:.006},
      fairway:{x:1758,z:2663.4,rx:62,rz:20.2,angle:.14}}
  ];
  var PRACTICE={id:"practice",name:"练习果岭",cup:[1490.5,2529.4],start:[1493.6,2529.2],
    green:{x:1493.0,z:2529.3,rx:12.6,rz:8.95,angle:-.36,y:2.72,sx:.012,sz:-.010}};
  var BUNKERS=[
    {id:"front-sand",x:1538.9,z:2546.9,rx:16.2,rz:6.7,angle:-.36,cut:1.08},
    {id:"sea-trap",x:1580.5,z:2577.8,rx:11.8,rz:6.35,angle:.48,cut:.96},
    {id:"reed-trap",x:1728.4,z:2677.4,rx:15.2,rz:7.55,angle:.18,cut:1.20},
    {id:"shoulder-trap",x:1693.2,z:2644.1,rx:12.4,rz:6.25,angle:-.51,cut:1.02}
  ];
  var POND={id:"irrigation-pond",x:1623.8,z:2609.2,rx:29,rz:18,angle:-.27,water:.71};
  var TURF={
    rough:{color:[.255,.390,.190],material:39,detail:0,wx:9,phase:.16,resistance:1.95,bounce:.29},
    fairway:{color:[.314,.483,.216],material:39,detail:1,wx:7.25,phase:-.39,resistance:1.38,bounce:.31},
    fringe:{color:[.301,.473,.211],material:39,detail:2,wx:3.13,phase:.67,resistance:1.13,bounce:.28},
    green:{color:[.386,.566,.261],material:39,detail:3,wx:3.46,phase:.57,resistance:.53,bounce:.26},
    tee:{color:[.362,.535,.240],material:39,detail:4,wx:2.32,phase:-.08,resistance:.89,bounce:.28},
    sand:{color:[.683,.620,.443],material:40,detail:0,wx:.56,phase:.29,resistance:4.5,bounce:.10},
    pond:{color:[.375,.397,.264],material:40,detail:1,wx:.79,phase:.33,resistance:8,bounce:.09}
  };
  var PUTTING_GREEN=HOLES.concat(PRACTICE);

  function mix(a,b,t) { return a+(b-a)*t; }
  function smooth(a,b,value) {
    var t=Math.min(1,Math.max(0,(value-a)/(b-a)));
    return t*t*(3-2*t);
  }
  function distance(area,x,z) {
    var dx=x-area.x, dz=z-area.z, c=Math.cos(area.angle), s=Math.sin(area.angle);
    return Math.hypot((dx*c+dz*s)/area.rx,(-dx*s+dz*c)/area.rz);
  }
  function knoll(x,z,cx,cz,rx,rz,height) {
    return height*Math.exp(-(((x-cx)/rx)**2+((z-cz)/rz)**2));
  }
  function grade(area,x,z) { return area.y+area.sx*(x-area.x)+area.sz*(z-area.z); }
  function survey(x,z) {
    var height=1.37+knoll(x,z,1419,2648,55,62,4.5)+knoll(x,z,1590,2532,77,31,4.1)
      +knoll(x,z,1820,2515,89,37,5.0)+knoll(x,z,1868,2691,58,45,4.42)
      +knoll(x,z,1682,2691,53,46,3.37);
    height+=.34*Math.sin(x*.039+z*.054)+.37*Math.sin(x*.016-z*.022);
    var edge=smooth(1344,1381,x)*(1-smooth(1909,1934,x))*smooth(2473,2502,z)*(1-smooth(2703,2728,z));
    height=mix(-.096,height,edge);
    height=mix(height,1.59,1-smooth(.59,1.53,Math.hypot((x-1433)/40,(z-2517)/24)));
    for (var hole of HOLES) height=mix(height,grade(hole.teeGround,x,z),1-smooth(.78,1.64,distance(hole.teeGround,x,z)));
    for (var hole of PUTTING_GREEN) height=mix(height,grade(hole.green,x,z),1-smooth(.83,1.49,distance(hole.green,x,z)));
    for (var bunker of BUNKERS) height-=bunker.cut*(1-smooth(.55,1.28,distance(bunker,x,z)));
    var pond=distance(POND,x,z);
    return mix(.15+1.57*smooth(.51,1.18,pond),height,smooth(.93,1.36,pond));
  }

  function axis(low,high,step,extras,coord) {
    var count=Math.ceil((high-low)/step), values=Array.from({length:count+1},function(_,i){return mix(low,high,i/count);});
    values=values.concat(extras);
    var windows=PUTTING_GREEN.map(function(hole){return [hole.cup[coord]-1.75,hole.cup[coord]+1.75];});
    values=values.filter(function(v){return !windows.some(function(a){return v>a[0]-.16&&v<a[1]+.16;});});
    return values.concat(windows.flat()).sort(function(a,b){return a-b;});
  }
  var XS=axis(BOUNDS[0],BOUNDS[1],12.4,[1451,1532,1542,1551,1578,1588,1605,1623,1642,1689,1718,1726,1735,1814],0);
  var ZS=axis(BOUNDS[2],BOUNDS[3],10.3,[2521,2527,2535,2544,2550,2556,2573,2580,2596,2609,2620,2644,2650,2667,2675,2683],1);
  var GRID=ZS.map(function(z) { return XS.map(function(x) { return [x,survey(x,z),z]; }); });

  function cell(axis,value) {
    var from=0,to=axis.length-1;
    while (to-from>1) {
      var mid=(from+to)>>1;
      if (value<axis[mid]) to=mid; else from=mid;
    }
    return from;
  }
  function heightAt(x,z) {
    if (x<BOUNDS[0]||x>BOUNDS[1]||z<BOUNDS[2]||z>BOUNDS[3]) return -.10;
    var i=cell(ZS,z),j=cell(XS,x);
    var a=GRID[i][j], b=GRID[i][j+1], c=GRID[i+1][j], d=GRID[i+1][j+1];
    var u=(x-a[0])/(b[0]-a[0]), v=(z-a[2])/(c[2]-a[2]);
    return u+v<=1 ? a[1]+(b[1]-a[1])*u+(c[1]-a[1])*v : d[1]+(c[1]-d[1])*(1-u)+(b[1]-d[1])*(1-v);
  }

  function oval(area,scale,count) {
    var c=Math.cos(area.angle),s=Math.sin(area.angle),ring=[];
    for (var i=0;i<count;i++) {
      var angle=i*Math.PI*2/count;
      var edge=1+.055*Math.cos(angle*3+.63)+.024*Math.sin(angle*5);
      var u=Math.cos(angle)*area.rx*scale*edge,v=Math.sin(angle)*area.rz*scale*edge;
      ring.push([area.x+u*c-v*s,0,area.z+u*s+v*c]);
    }
    return ring;
  }
  function bounds(poly) {
    return [Math.min(...poly.map(function(p){return p[0];})),Math.max(...poly.map(function(p){return p[0];})),
      Math.min(...poly.map(function(p){return p[2];})),Math.max(...poly.map(function(p){return p[2];}))];
  }
  function side(a,b,p) { return (b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0]); }
  var ZONES=[
    ...BUNKERS.map(function(bunker){return [bunker,1,18,TURF.sand];}),
    [POND,.99,24,TURF.pond],
    ...PUTTING_GREEN.map(function(hole){return [hole.green,1,26,TURF.green];}),
    ...HOLES.map(function(hole){return [hole.teeGround,1,16,TURF.tee];}),
    ...PUTTING_GREEN.map(function(hole){return [hole.green,1.13,26,TURF.fringe];}),
    ...HOLES.map(function(hole){return [hole.fairway,1,32,TURF.fairway];})
  ].map(function([area,scale,count,turf]){
    var ring=oval(area,scale,count);
    // All clipping edges face into a convex polygon. A tight curve may need its
    // convex envelope after sampling, which also makes stroke friction exact.
    var sorted=ring.slice().sort(function(a,b){return (a[0]-b[0])||(a[2]-b[2]);});
    function half(points){
      var out=[];
      for (var p of points) {
        while(out.length>1&&side(out.at(-2),out.at(-1),p)<=0) out.pop();
        out.push(p);
      }
      return out.slice(0,-1);
    }
    ring=half(sorted).concat(half(sorted.reverse()));
    return {ring:ring,bounds:bounds(ring),turf:turf};
  });
  function surfaceAt(x,z) {
    var turf=TURF.rough;
    for (var zone of ZONES) {
      var v=zone.bounds;
      if (x<v[0]||x>v[1]||z<v[2]||z>v[3]) continue;
      var p=[x,0,z];
      if(zone.ring.every(function(a,i){return side(a,zone.ring[(i+1)%zone.ring.length],p)>=-1e-7;})){
        turf=zone.turf;break;
      }
    }
    return {y:heightAt(x,z),turf:turf};
  }
  function clip(poly,a,b) {
    var inside=[],outside=[],prev=poly.at(-1),before=side(a,b,prev);
    for (var p of poly) {
      var after=side(a,b,p);
      if ((before>=0)!==(after>=0)) {
        var t=before/(before-after), on=p.map(function(v,i){return mix(prev[i],v,t);});
        inside.push(on);outside.push(on);
      }
      (after>=0?inside:outside).push(p);
      prev=p;before=after;
    }
    return [inside,outside];
  }
  function paint(b,id,triangle) {
    var number=0;
    var [l,r,n,s]=bounds(triangle),remaining=[triangle];
    var edge=Math.min((l+r)/2-BOUNDS[0],BOUNDS[1]-(l+r)/2,(n+s)/2-BOUNDS[2],BOUNDS[3]-(n+s)/2);
    var rough=TURF.rough.color.map(function(v,i){return mix([.19,.25,.22][i],v,smooth(3,29,edge));});
    function emit(poly,turf) {
      for (var i=1;i+1<poly.length;i++) face(b,id+"-"+number++,poly[0],poly[i],poly[i+1],turf===TURF.rough?rough:turf.color,turf);
    }
    for (var zone of ZONES) {
      var v=zone.bounds;
      if (r<=v[0]||l>=v[1]||s<=v[2]||n>=v[3]) continue;
      var loose=[];
      for (var poly of remaining) {
        var part=poly, outside=[];
        for (var j=0;j<zone.ring.length&&part.length>=3;j++) {
          var a=zone.ring[j],c=zone.ring[(j+1)%zone.ring.length];
          var split=clip(part,a,c);
          part=split[0];
          if(split[1].length>=3) outside.push(split[1]);
        }
        if(part.length>=3) { emit(part,zone.turf); loose.push(...outside); }
        else loose.push(poly);
      }
      remaining=loose;
      if(!remaining.length) break;
    }
    for (var poly of remaining) emit(poly,TURF.rough);
  }
  function face(b,id,a,c,d,tint,options) {
    var cross=side(a,c,d);
    if (Math.abs(cross)<.00102) return;
    b.triangle(id,cross<0?[a,c,d]:[a,d,c],tint,options);
  }
  function cup(b,hole) {
    var [x,z]=hole.cup,y=heightAt(x,z),rim=[],outer=[],base=[],n=16;
    for (var k=0;k<n;k++) {
      var angle=k*2*Math.PI/n,dx=Math.cos(angle),dz=Math.sin(angle),extent=1.75/Math.max(Math.abs(dx),Math.abs(dz));
      outer.push([x+dx*extent,heightAt(x+dx*extent,z+dz*extent),z+dz*extent]);
      var px=x+dx*CUP_RADIUS,pz=z+dz*CUP_RADIUS;
      rim.push([px,heightAt(px,pz),pz]);
      base.push([px,y-CUP_DEPTH,pz]);
    }
    var id=hole.id+"-cup",grass=TURF.green;
    for (var k=0;k<n;k++) {
      var j=(k+1)%n, soil=[.265,.223,.148], pottery=[.57,.59,.51];
      face(b,id+"-turf-a-"+k,outer[k],outer[j],rim[j],grass.color,grass);
      face(b,id+"-turf-b-"+k,outer[k],rim[j],rim[k],grass.color,grass);
      var a=rim[k],c=rim[j];
      var ringA=[a[0],a[1]-.052,a[2]],ringB=[c[0],c[1]-.052,c[2]];
      b.triangle(id+"-earth-a-"+k,[a,ringA,ringB],soil,{material:40,glyph:":"});
      b.triangle(id+"-earth-b-"+k,[a,ringB,c],soil,{material:40,glyph:":"});
      b.triangle(id+"-liner-a-"+k,[ringA,base[k],base[j]],pottery,{material:21,glyph:"("});
      b.triangle(id+"-liner-b-"+k,[ringA,base[j],ringB],pottery,{material:21,glyph:")"});
      face(b,id+"-bottom-"+k,[x,y-CUP_DEPTH,z],base[k],base[j],[.325,.342,.288],{material:21,glyph:"."});
    }
  }
  function author(b) {
    b.site("shallow-bay-links","浅湾短杆球场",0,0,"两处发球台沿海岸坡地通往实际果岭，夹着落差、沙坑与回收灌溉池。",function(){
      var cut=new Map(PUTTING_GREEN.map(function(hole){return [cell(ZS,hole.cup[1])+":"+cell(XS,hole.cup[0]),hole];}));
      for (var i=0;i+1<GRID.length;i++) for (var j=0;j+1<GRID[i].length;j++) {
        var id=i+":"+j,hole=cut.get(id);
        if (hole) { cup(b,hole); continue; }
        var a=GRID[i][j],c=GRID[i][j+1],d=GRID[i+1][j],e=GRID[i+1][j+1];
        paint(b,"land-"+i+"-"+j+"a",[a,c,d]);
        paint(b,"land-"+i+"-"+j+"b",[c,e,d]);
      }
      var ring=oval(POND,1.01,28).map(function(p){return [p[0],POND.water,p[2]];});
      for (var i=0;i<ring.length;i++) face(b,"water-"+i,[POND.x,POND.water,POND.z],ring[i],ring[(i+1)%ring.length],
        [.131,.320,.329],{material:3,solid:false});
    },{kind:"terrain",bounds:BOUNDS});
  }
  return Object.freeze({BOUNDS:BOUNDS,HOLES:HOLES,PRACTICE:PRACTICE,POND:POND,BUNKERS:BUNKERS,
    BALL_RADIUS:BALL_RADIUS,CUP_RADIUS:CUP_RADIUS,CUP_DEPTH:CUP_DEPTH,surfaceAt:surfaceAt,heightAt:heightAt,author:author});
});
