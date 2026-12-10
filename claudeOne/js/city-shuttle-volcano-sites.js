/* 乌砾山: a surveyed coastal crater, its breached rim, and the lower observatory. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleVolcanoSites=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var VENT=Object.freeze({x:-2180,y:145,z:-3170});
  var DECK=18.6,MIN_X=-2550,MAX_X=-1810,MIN_Z=-3570,MAX_Z=-2575;
  var DISTRICT=Object.freeze({id:"volcano-north-cape",name:"北湾 · 乌砾山",bounds:[MIN_X,MAX_X,MIN_Z,-2490]});
  var LOOKOUT=Object.freeze({x:-1970,y:DECK,z:-2812});
  var CONSOLE=Object.freeze({x:-1964.7,y:DECK,z:-2809});
  var SAMPLER=Object.freeze({x:-1974.4,y:DECK,z:-2809});
  var SHELTER=Object.freeze({x:-1969,y:DECK,z:-2802});
  var RANGER=Object.freeze({x:-1977.8,y:DECK,z:-2810,yaw:.2});
  var SPECTATORS=Object.freeze([-1971,-1969,-1967].map(function(x){
    return Object.freeze({rail:{x:x,y:DECK,z:-2815,yaw:-.50},shelter:{x:x,y:DECK,z:-2802,yaw:0}});
  }));
  var TRAIL=[
    [-1970,.19,-2421],[-1970,.19,-2506],[-1968,.32,-2547],[-1970,.44,-2574],
    [-1974,.78,-2608],[-1985,1.65,-2642],[-1981,3.15,-2678],[-1970,5.20,-2709],
    [-1963,8,-2732],[-1960,10.4,-2750],[-1964,13.2,-2770],[-1969.6,17.35,-2791],
    [-1970,DECK,-2798],[-1970,DECK,-2802]
  ];
  var CHANNEL=[
    [-2180,145,-3170,6],[-2167,144,-3148,9],[-2138,141,-3116,13],[-2113,124,-3080,12],
    [-2080,87,-3028,17],[-2077,61,-2982,22],[-2100,43,-2941,20],[-2104,26,-2900,25],
    [-2130,12,-2864,29],[-2172,3.5,-2840,39]
  ];
  var PROFILE=[[0,145],[.11,148],[.195,210],[.265,198],[.39,156],[.54,100],[.73,55],[.90,18],[1.01,4],[1.075,-.9]];
  var LAND={material:7,wx:5.9,wy:4.2}, ROCK={material:7,wx:1.7,wy:1.4};
  var WALK={material:24,wx:.78,wy:.66}, CONCRETE={material:24,wx:1.1,wy:.77};
  var STEEL={material:21,wx:.36,wy:.34}, PLATE={material:23,wx:.50,wy:.16};
  var TIMBER={material:26,wx:.29,wy:.21}, ROOF={material:27,wx:.64,wy:1.2};
  var BROWN=[.33,.30,.265], TUFF=[.37,.276,.207], LICHEN=[.38,.383,.29];
  var BASALT=[.24,.24,.243], DAMP=[.18,.205,.184], GRASS=[.275,.385,.234];
  var GRAVEL=[.385,.36,.308], SLAB=[.481,.495,.458], SILVER=[.46,.515,.517];
  var MOSS=[.19,.29,.26], GREEN=[.13,.235,.204], YELLOW=[.74,.57,.28];
  var DARK=[.17,.214,.207], IVORY=[.793,.79,.704], RED=[.54,.252,.178];

  function mix(a,b,t){return a+(b-a)*t;}
  function clamp(t){return Math.min(1,Math.max(0,t));}
  function smooth(a,b,t){var v=clamp((t-a)/(b-a));return v*v*(3-2*v);}
  function palette(a,b,t){return a.map(function(value,i){return mix(value,b[i],t);});}
  function nearest(points,x,z){
    var best={distance:Infinity,y:0,width:0};
    for(var i=1;i<points.length;i++){
      var a=points[i-1],b=points[i],dx=b[0]-a[0],dz=b[2]-a[2];
      var t=clamp(((x-a[0])*dx+(z-a[2])*dz)/(dx*dx+dz*dz));
      var distance=Math.hypot(x-mix(a[0],b[0],t),z-mix(a[2],b[2],t));
      if(distance<best.distance)best={distance:distance,y:mix(a[1],b[1],t),width:mix(a[3]||0,b[3]||0,t)};
    }
    return best;
  }

  function radius(x,z){
    var u=(x-VENT.x+.13*(z-VENT.z))/327,v=(z-VENT.z)/348;
    var angle=Math.atan2(v,u);
    return Math.hypot(u,v)/(1+.114*Math.sin(angle*3+.61)+.065*Math.cos(angle*5-.4));
  }
  function profileAt(r){
    for(var i=1;i<PROFILE.length;i++){
      var a=PROFILE[i-1],b=PROFILE[i];
      if(r<=b[0])return mix(a[1],b[1],(r-a[0])/(b[0]-a[0]));
    }
    return -1.6;
  }
  function surveyedHeight(x,z){
    var angle=Math.atan2(z-VENT.z,x-VENT.x),r=radius(x,z);
    var ridge=Math.sin(angle*10+r*6)*.5+Math.sin(angle*19-r*9)*.28+Math.cos(angle*27+r*16)*.22;
    var cone=profileAt(r)+ridge*mix(7.6,15,smooth(.13,.55,r))*smooth(.05,.30,r)*(1-smooth(.63,1.06,r));
    var hill=18.35*Math.exp(-((x+1975)**2/(94**2)+(z+2809)**2/(72**2)))-1.7;
    var neck=(1.4+1.7*Math.sin(z*.029)**2)*Math.exp(-((x+1989)**2/(61**2)))-1.12;
    var y=Math.max(-1.75,cone,hill,neck);
    // Blend a broad eroded gully into the cone. The channel bed itself keeps a continuous fall.
    var channel=nearest(CHANNEL,x,z);
    var inside=channel.width*.5+6;
    if(channel.distance<inside+34){
      var flank=channel.y+(Math.max(0,channel.distance-inside)*.29);
      y=mix(Math.min(y,flank),y,smooth(inside,inside+34,channel.distance));
      if(channel.distance<inside)y=mix(channel.y,y,smooth(inside*.65,inside,channel.distance));
    }
    var path=nearest(TRAIL,x,z);
    if(path.distance<23)y=mix(path.y-.20,y,smooth(4.9,23,path.distance));
    var beach=smooth(MIN_X,MIN_X+39,x)*(1-smooth(MAX_X-43,MAX_X,x))*smooth(MIN_Z,MIN_Z+36,z);
    var shore=mix(-1.30,-.10,Math.exp(-((x+1970)**2/(46**2))));
    return mix(-1.55,mix(y,shore,smooth(MAX_Z-13,MAX_Z,z)),beach);
  }

  function axis(stations){
    var positions=[stations[0][0]];
    for(var i=1;i<stations.length;i++){
      var [from]=stations[i-1],[to,interval]=stations[i],steps=Math.ceil((to-from)/interval);
      for(var j=1;j<=steps;j++)positions.push(mix(from,to,j/steps));
    }
    return positions;
  }
  var X=axis([[MIN_X,0],[-2260,16],[-2038,5.7],[-1990,8],[-1947,5.5],[MAX_X,17]]);
  var Z=axis([[MIN_Z,0],[-3245,15],[-2820,6.8],[-2690,9],[-2575,13]]);
  var GRID=Z.map(function(z){return X.map(function(x){return [x,surveyedHeight(x,z),z];});});
  function cell(axis,value){
    var low=0,high=axis.length-1;
    while(high-low>1){var mid=(high+low)>>1;if(value<axis[mid])high=mid;else low=mid;}
    return low;
  }
  function heightAt(x,z){
    if(x<MIN_X||x>MAX_X||z<MIN_Z||z>MAX_Z)return z>MAX_Z?-.10:-1.3;
    var i=cell(X,x),j=cell(Z,z),u=(x-X[i])/(X[i+1]-X[i]),v=(z-Z[j])/(Z[j+1]-Z[j]);
    var a=GRID[j][i][1],b=GRID[j][i+1][1],c=GRID[j+1][i+1][1],d=GRID[j+1][i][1];
    return u>=v?a+(b-a)*u+(c-b)*v:a+(c-d)*u+(d-a)*v;
  }
  function contour(elevation){
    var west=[],east=[];
    for(var row of GRID){
      var start=row.findIndex(function(p){return p[1]>elevation;});
      if(start===-1)continue;
      var end=row.findLastIndex(function(p){return p[1]>elevation;});
      for(var [side,inner,outer] of [[west,start,start-1],[east,end,end+1]]){
        var a=row[inner],b=row[outer]||a;
        side.push([a===b?a[0]:mix(a[0],b[0],(elevation-a[1])/(b[1]-a[1])),a[2]]);
      }
    }
    return west.concat(east.reverse());
  }
  var MAP_SURFACES=Object.freeze([{id:"volcano-north-shore",type:"rock",vertices:contour(-1)},
    ...[16,48,86,135].map(function(height,level){
      return {id:"volcano-height-"+height,type:"rock",level:level,vertices:contour(height)};
    })]);
  var FUMAROLES=Object.freeze([[-2127,-3105],[-2102,-3070],[-2112,-3140]].map(function([x,z]){
    return Object.freeze({x:x,y:heightAt(x,z)+.45,z:z});
  }));

  var START=Object.freeze({id:"volcano-north-trail",name:"乌砾山 · 岬口步道",x:-1970,y:5.2,z:-2709,yaw:.27,pitch:.13});
  var SPAWNS=Object.freeze([START,
    Object.freeze({id:"volcano-north-lookout",name:"乌砾山 · 地震台观景坡",x:-1970,y:DECK,z:-2810.8,yaw:-.53,pitch:.22})
  ]);
  var PASSAGES=Object.freeze([{id:"volcano-north-hike",name:"乌砾山岬口步道",kind:"walk",points:TRAIL}]);
  var SITE=Object.freeze({id:DISTRICT.id,name:DISTRICT.name,x:VENT.x,y:VENT.y,z:VENT.z,
    vent:VENT,lookout:LOOKOUT,console:CONSOLE,sampler:SAMPLER,shelter:SHELTER,ranger:RANGER,spectators:SPECTATORS,
    start:START,trail:TRAIL,heightAt:heightAt,fumaroles:FUMAROLES,flow:Object.freeze(CHANNEL.map(function(p){
      return Object.freeze({x:p[0],y:p[1],z:p[2],width:p[3]});
    }))});

  function face(b,id,a,c,d,tint,options){
    var turn=(c[2]-a[2])*(d[0]-a[0])-(c[0]-a[0])*(d[2]-a[2]);
    b.triangle(id,turn<0?[a,d,c]:[a,c,d],tint,options);
  }
  function quad(b,id,a,c,d,e,tint,options){
    face(b,id+"-a",a,c,d,tint,options);face(b,id+"-b",a,d,e,tint,options);
  }
  function stoneColor(x,y,z){
    var r=radius(x,z),veins=.5+.5*Math.sin(y*.52+x*.070+Math.cos(z*.064)*1.80);
    var rough=.5+.5*Math.sin(x*.51+z*.46)*Math.cos(z*.79-x*.29);
    var fold=.5+.5*Math.sin(Math.atan2(z-VENT.z,x-VENT.x)*16+r*12);
    var basalt=palette(BASALT,TUFF,veins*.43+fold*.27);
    var lower=palette(palette(LICHEN,GRASS,fold*.82),DAMP,rough*.54);
    var distance=nearest(CHANNEL,x,z).distance;
    var color=palette(lower,basalt,Math.max(smooth(121,169,y),y>10?1-smooth(8,42,distance):0));
    if(y<1.3)color=palette(GRAVEL,color,smooth(-.9,1.3,y));
    return color.map(function(v){return v*(.88+rough*.22);});
  }
  function drawCone(b){
    GRID.slice(0,-1).forEach(function(row,j){
      for(var i=0;i<row.length-1;i++){
        var a=row[i],c=row[i+1],d=GRID[j+1][i+1],e=GRID[j+1][i];
        var y=(a[1]+c[1]+d[1]+e[1])*.25,x=(a[0]+c[0])*.5,z=(a[2]+d[2])*.5;
        if(Math.max(a[1],c[1],d[1],e[1])< -1.18)continue;
        var tint=stoneColor(x,y,z);
        quad(b,"ground-"+j+"-"+i,a,c,d,e,tint,y<82?LAND:ROCK);
      }
    });
  }
  function block(b,id,x,y,z,s,lean,tint){
    var a=[x-s*.68,y-s*.25,z-s*.47],c=[x+s*.55,y-s*.24,z-s*.53],
      d=[x+s*.68,y-s*.18,z+s*.56],e=[x-s*.59,y-s*.22,z+s*.36],
      crown=[x+s*lean,y+s*.53,z+s*.10];
    var bases=[a,c,d,e];
    for(var k=0;k<4;k++){
      b.triangle(id+"-fracture-"+k,[bases[k],crown,bases[(k+1)%4]],palette(tint,BASALT,k*.15),ROCK);
    }
  }
  function drawScree(b){
    for(var i=0;i<246;i++){
      var t=i*2.39996323,outer=.34+(i%49)/74;
      var x=VENT.x+Math.cos(t)*325*outer,z=VENT.z+Math.sin(t)*345*outer;
      var y=heightAt(x,z),s=.45+((i*31)%43)*.095;
      if(y<.4||nearest(CHANNEL,x,z).distance<24||nearest(TRAIL,x,z).distance<9||
        Math.hypot(x-LOOKOUT.x,z-LOOKOUT.z)<24)continue;
      block(b,"scree-"+i,x,y,z,s,Math.sin(t)*.25,palette(DAMP,TUFF,.21+(i%13)*.041));
      if(y>5&&y<58&&i%3===1){
        var stem=1.5+(i%9)*.19;
        b.tree("coastal-pine-"+i,x,z,[[0,0,0,.27,stem,.11,.16],[.15,stem*.5,.06,.66,stem*.78,-.14,.09]],
          [[.30,stem,.12,stem*.56,stem*.49,stem*.45],[.70,stem*.74,-.17,stem*.51,stem*.32,stem*.39]],
          i%2===0?[.235,.34,.21]:[.19,.286,.20],y);
      }
    }
  }

  function section(points,i,radius){
    var from=points[Math.max(0,i-1)],to=points[Math.min(points.length-1,i+1)],p=points[i];
    var dx=to[0]-from[0],dz=to[2]-from[2],length=Math.hypot(dx,dz),u=-dz/length*radius,v=dx/length*radius;
    return [[p[0]-u,p[1],p[2]-v],[p[0]+u,p[1],p[2]+v]];
  }
  function stationMarker(b,id,x,y,z,title,english){
    b.part(id+"-leg-left",x-.78,y+.94,z,.14,1.88,.13,GREEN,STEEL);
    b.part(id+"-leg-right",x+.78,y+.94,z,.14,1.88,.13,GREEN,STEEL);
    b.part(id+"-board",x,y+1.68,z,2.05,.56,.10,GREEN,STEEL);
    b.part(id+"-lower-line",x,y+1.46,z+.055,1.91,.02,.012,YELLOW,PLATE);
    b.text(id+"-name",title,x,y+1.77,z+.081,IVORY,.143,{});
    b.text(id+"-number",english,x,y+1.59,z+.086,IVORY,.076,{});
  }
  function leanRail(b,id,a,c){
    var length=Math.hypot(c[0]-a[0],c[2]-a[2]),count=Math.ceil(length/2.65);
    for(var i=0;i<count;i++){
      var f=i/count,x=mix(a[0],c[0],f),y=mix(a[1],c[1],f),z=mix(a[2],c[2],f);
      b.part(id+"-foot-"+i,x,y+.038,z,.23,.076,.23,DARK,STEEL);
      b.part(id+"-pole-"+i,x,y+.46,z,.073,.92,.073,GREEN,STEEL);
    }
    for(var [suffix,h,w] of [["hand",.98,.079],["mid",.57,.037],["toe",.21,.041]]){
      b.beam(id+"-rail-"+suffix,[a[0],a[1]+h,a[2]],[c[0],c[1]+h,c[2]],w,GREEN,STEEL);
    }
  }
  function drawTrail(b){
    var sides=TRAIL.map(function(p,i){return section(TRAIL,i,2.05);});
    for(var i=0;i<sides.length-1;i++){
      var [a,c]=sides[i],[e,d]=sides[i+1],id="ascent-"+i;
      quad(b,id,a,c,d,e,GRAVEL,WALK);
      for(var [suffix,edge,far] of [["west",a,e],["east",c,d]]){
        var x0=edge[0],x1=far[0],z0=edge[2],z1=far[2];
        var low0=Math.min(edge[1]-.07,heightAt(x0,z0)-.14),low1=Math.min(far[1]-.07,heightAt(x1,z1)-.14);
        quad(b,id+"-edge-"+suffix,edge,far,[x1,low1,z1],[x0,low0,z0],BROWN,CONCRETE);
        if(i>=7&&i<=11)leanRail(b,id+"-"+suffix,edge,far);
      }
      if(i>0&&i<13){
        var marker=TRAIL[i],x=(a[0]+marker[0])*.5,z=(a[2]+marker[2])*.5;
        b.part(id+"-trail-stud",x,marker[1]+.024,z,.18,.035,.26,YELLOW,{...PLATE,solid:false});
      }
    }
    stationMarker(b,"city-direction",-1967.5,.21,-2488,"乌砾山步道","BASALT CAPE");
    stationMarker(b,"trail-marker",-1966.1,4.4,-2704.5,"气象观测平台","VIEWING TERRACE 100 M");
    for(var j=3;j<12;j++){
      var side=sides[j][0],terrain=heightAt(side[0],side[2]);
      if(side[1]-terrain>.48)b.part("retaining-pier-"+j,side[0],(side[1]+terrain)*.5,side[2],.72,side[1]-terrain,.74,BROWN,CONCRETE);
    }
  }

  function drawConsole(b){
    var {x,y,z}=CONSOLE;
    b.part("rack-foot",x,y+.071,z,1.34,.142,.65,BASALT,CONCRETE);
    b.part("rack-body",x,y+.55,z,1.04,.88,.49,GREEN,STEEL);
    b.part("rack-counter",x,y+1.02,z,1.22,.095,.60,SILVER,PLATE);
    b.part("rack-screen-housing",x,y+1.21,z-.14,1.04,.51,.26,DARK,{...STEEL,pitch:-.23});
    b.part("rack-screen",x,y+1.22,z+.02,.88,.37,.031,[.095,.237,.242],{...PLATE,pitch:-.23});
    b.text("rack-screen-title","SEISMIC 02",x,y+1.346,z+.065,IVORY,.039,{});
    b.part("rack-label",x,y+.845,z+.257,.85,.14,.016,DARK,PLATE);
    b.text("rack-label-title","地震台",x,y+.851,z+.287,IVORY,.074,{});
    b.cylinder("rack-selector",x+.37,y+1.088,z+.15,.045,.055,.045,YELLOW,STEEL);
    b.cylinder("rack-stop",x-.31,y+1.086,z+.17,.038,.056,.038,RED,STEEL);
  }
  function drawSampler(b){
    var {x,y,z}=SAMPLER;
    for(var side of [-1,1]){
      b.part("sample-support-"+side,x+side*.40,y+.46,z,.087,.92,.13,DARK,STEEL);
      b.part("sample-foot-"+side,x+side*.40,y+.05,z,.19,.10,.53,GREEN,STEEL);
      b.part("sample-side-"+side,x+side*.535,y+1.07,z,.052,.16,.61,SILVER,STEEL);
      b.part("sample-end-"+side,x,y+1.07,z+side*.303,1.08,.16,.051,SILVER,STEEL);
    }
    b.part("sample-tray",x,y+.99,z,1.12,.12,.67,GREEN,PLATE);
    b.part("sample-bed",x-.22,y+1.055,z,.50,.018,.42,[.573,.574,.538],PLATE);
    b.part("sample-scale",x+.33,y+1.06,z+.04,.28,.027,.37,IVORY,PLATE);
    for(var i=0;i<8;i++)b.part("sample-tick-"+i,x+.344,y+1.076,z+.179-i*.038,i%2===0?.14:.10,.004,.008,DARK,PLATE);
    b.part("sample-label",x,y+.877,z+.318,.68,.10,.030,GREEN,PLATE);
    b.text("sample-label-text","降灰采集",x,y+.88,z+.347,IVORY,.056,{});
  }
  function drawSensorMast(b,x,z){
    b.part("mast-plinth",x,DECK+.12,z,1.22,.24,1.22,BASALT,CONCRETE);
    b.cylinder("mast-spine",x,DECK+2.48,z,.069,4.90,.069,DARK,STEEL);
    b.part("mast-battery",x,DECK+.93,z+.23,.44,.55,.36,IVORY,STEEL);
    b.part("mast-solar",x-.24,DECK+2.75,z,1.03,.07,.66,[.18,.254,.316],{...STEEL,pitch:.52,roll:-.12});
    b.cylinder("mast-bearing",x,DECK+4.96,z,.044,.17,.044,SILVER,STEEL);
    for(var i=0;i<3;i++){
      var angle=i*2.0944,cx=x+Math.cos(angle)*.34,cz=z+Math.sin(angle)*.34;
      b.beam("mast-anemometer-arm-"+i,[x,DECK+5.09,z],[cx,DECK+5.09,cz],.028,SILVER,STEEL);
      b.ball("mast-anemometer-cup-"+i,cx,DECK+5.09,cz,.084,.047,.081,DARK,{...STEEL,solid:false});
    }
    b.light("mast-obstacle-lamp",x,DECK+4.80,z,[.74,.38,.27],9,{emission:.15});
  }
  function drawStation(b){
    var west=-1981,east=-1958,north=-2818,south=-2798;
    b.part("platform-body",(west+east)*.5,DECK-.24,(north+south)*.5,east-west,.48,south-north,SLAB,CONCRETE);
    for(var x of [-1979,-1973,-1967,-1960]){
      var ground=heightAt(x,-2816);
      b.part("deck-pier-"+x,x,(DECK+ground)*.5-.30,-2816,1.18,DECK-ground,1.4,BASALT,CONCRETE);
    }
    for(var [id,a,c] of [["north",[west,DECK,north],[east,DECK,north]],
      ["west",[west,DECK,north],[west,DECK,south]],["east",[east,DECK,north],[east,DECK,south]],
      ["south-west",[west,DECK,south],[-1972.2,DECK,south]],
      ["south-east",[-1967.8,DECK,south],[east,DECK,south]]]){
      leanRail(b,"deck-"+id,a,c);
    }
    var cx=-1969,front=-2804.5,back=-2799.2;
    for(var x of [cx-3.23,cx+3.23])for(var z of [front,back])b.part("shelter-post-"+x+"-"+z,x,DECK+1.30,z,.14,2.6,.14,GREEN,STEEL);
    b.part("shelter-fascia",cx,DECK+2.42,front,6.76,.39,.16,GREEN,STEEL);
    b.part("shelter-eave",cx,DECK+2.61,(front+back)*.5,7.45,.20,6.10,[.24,.32,.31],{...ROOF,pitch:-.041});
    b.text("shelter-fascia-title","地质观测站",cx,DECK+2.44,front+.11,IVORY,.143,{});
    b.part("shelter-light-housing",cx,DECK+2.46,-2802,1.18,.082,.12,IVORY,STEEL);
    b.part("shelter-light-strip",cx,DECK+2.413,-2802,1.04,.025,.086,[.77,.68,.43],{material:6,emission:.35,solid:false});
    for(var x of [-1978.4,-1961.1]){
      b.part("view-seat-"+x,x,DECK+.46,-2803.0,2.2,.105,.43,[.447,.36,.269],TIMBER);
      for(var dx of [-.84,.84])b.part("view-seat-leg-"+x+"-"+dx,x+dx,DECK+.22,-2803,.13,.44,.45,GREEN,STEEL);
    }
    b.part("case-cabinet",-1978.1,DECK+.57,-2800.4,1.45,1.14,.49,GREEN,STEEL);
    b.part("case-glass",-1978.1,DECK+.80,-2800.67,1.16,.48,.033,[.40,.48,.43],PLATE);
    b.part("case-label",-1978.1,DECK+.40,-2800.67,1.14,.17,.032,DARK,PLATE);
    b.text("case-title","备用防尘面罩",-1978.1,DECK+.42,-2800.72,IVORY,.069,{yaw:Math.PI});
    stationMarker(b,"watch-distance",-1960.1,DECK,-2813.1,"保持栏后观测","RIM CLOSED");
    drawSensorMast(b,-1960.3,-2800.7);
    drawConsole(b);drawSampler(b);
  }

  function author(b){
    b.site("volcano-crater","北湾乌砾山",0,0,"向南侧破开的火山口、冲沟和露出褐色凝灰岩的黑砾坡",function(b){
      drawCone(b);drawScree(b);
    },{kind:"terrain",bounds:DISTRICT.bounds});
    b.site("volcano-walk","乌砾山岬口步道",0,0,"从北湾旧防波堤接到东侧观景平台，主动避开火山冲沟",drawTrail,{kind:"walk"});
    b.site("volcano-observatory","乌砾山地质观测站",0,0,"观景栏、地震读数台、降灰采集皿、风速杆和遮灰檐",drawStation,{kind:"outdoor",elevation:DECK});
  }

  return Object.freeze({author:author,SITE:SITE,SPAWNS:SPAWNS,PASSAGES:PASSAGES,DISTRICT:DISTRICT,MAP_SURFACES:MAP_SURFACES,heightAt:heightAt});
});
