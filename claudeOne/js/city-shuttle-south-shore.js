/* Survey sections of the south shore, measured from the developed ground to sea level. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleSouthShore=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var NORTH=1025,LAND=-.10,SEA=-1.0;
  // [inland x, inland z, shoreline x, shoreline z, highest ground, shore type]
  var SOUTH=[
    [-2880,2490,-3246,2652,15,"rock"],[-2750,2570,-3098,2829,11,"rock"],
    [-2580,2680,-2750,2917,5,"wall"],[-2380,2720,-2445,2863,1.5,"wall"],
    [-2160,2720,-2145,2852,1.3,"wall"],[-1935,2717,-1910,2770,1.6,"wall"],
    [-1750,2620,-1726,2755,5,"sand"],[-1530,2555,-1554,2895,12,"rock"],
    [-1280,2530,-1315,3111,22,"rock"],[-1040,2520,-1060,3205,27,"rock"],
    [-800,2536,-739,3041,15,"rock"],[-555,2518,-515,2786,6,"mud"],
    [-340,2518,-328,2710,3.8,"mud"],[-90,2518,-36,2792,6,"sand"],
    [150,2530,106,3018,12,"sand"],[350,2535,313,3194,20,"rock"],
    [570,2540,565,3321,25,"rock"],[745,2542,789,3148,16,"rock"],
    [925,2550,945,2896,8,"sand"],[1100,2560,1094,2726,3.5,"sand"],
    [1300,2640,1314,2737,1.4,"sand"],[1460,2715,1444,2766,.64,"sand"],
    [1720,2721,1732,2758,.62,"sand"],[1910,2690,1912,2740,1.0,"mud"],
    [2080,2560,2101,2661,2.4,"mud"],[2240,2560,2224,2865,5.8,"mud"],
    [2400,2550,2451,2993,10,"mud"],[2585,2535,2658,3010,13,"rock"],
    [2740,2490,2966,2801,13,"rock"]
  ];
  var SECTIONS=[
    [-2880,NORTH,-2907,NORTH,.2,"sand"],[-2880,1255,-3023,1229,4,"sand"],
    [-2880,1480,-3113,1485,8,"rock"],[-2880,1722,-3078,1728,10,"rock"],
    [-2880,1920,-3011,1917,7,"sand"],[-2880,2170,-3102,2176,12,"rock"],
    [-2880,2360,-3188,2394,14,"rock"]
  ].concat(SOUTH,[
    [2740,2260,3051,2348,12,"mud"],[2740,2050,2980,2077,8,"mud"],
    [2740,1820,2909,1795,6,"sand"],[2740,1580,2882,1569,4,"sand"],
    [2740,1340,2827,1320,2,"sand"],[2740,NORTH,2766,NORTH,.2,"sand"]
  ]);
  var PAINT=Object.freeze({
    grass:[[.215,.313,.213],[.228,.338,.228],[.245,.353,.23]],
    rock:[[.32,.354,.322],[.381,.389,.354],[.304,.328,.308]],
    sand:[[.54,.487,.37],[.597,.552,.418],[.493,.447,.352]],
    mud:[[.318,.356,.280],[.36,.391,.311],[.304,.328,.259]],
    wall:[[.395,.416,.405],[.427,.444,.418],[.358,.377,.361]]
  });
  var BEACH={material:7,wx:6.1,wy:4.6},STONE={material:24,wx:.83,wy:.74};
  var DECK={material:26,wx:.36,wy:.22},PAVERS={material:21,wx:.63,wy:.50};
  var TIMBER=[.466,.386,.287],SLATE=[.37,.426,.395],RAIL=[.206,.308,.284];
  var terrain=[],bands=[],islandMaps=[];
  function mix(a,b,t){return a+(b-a)*t;}
  function smooth(t){return t*t*(3-2*t);}
  function interpolate(a,b,c,d,t){
    var t2=t*t,t3=t2*t;
    return .5*(2*b+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);
  }
  function tri(bucket,a,b,c){
    var turn=(b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2]);
    bucket.push(turn<0?[a,c,b]:[a,b,c]);
  }
  function quad(bucket,a,b,c,d){
    tri(bucket,a,b,c);tri(bucket,a,c,d);
  }
  function profile(p,rough,style){
    var height=p[4],at=function(t,y){return [mix(p[0],p[2],t),y,mix(p[1],p[3],t)];};
    var wall=style==="wall",mud=style==="mud",rock=style==="rock";
    return [
      at(0,LAND),at(.28,height*.39+rough*.21),
      at(.54,height+rough*.64),at(.78,wall?.18:mud?-.11:height*(rock?.30:.18)+rough*.14),
      at(.92,wall?-.08:mud?-.49:rock?.31:-.36),at(1,SEA)
    ];
  }
  function sections(){
    var samples=[];
    for(var i=0;i<SECTIONS.length-1;i++){
      var a=SECTIONS[i],c=SECTIONS[i+1];
      var before=SECTIONS[Math.max(0,i-1)],after=SECTIONS[Math.min(SECTIONS.length-1,i+2)];
      var count=Math.max(2,Math.ceil(Math.hypot(c[2]-a[2],c[3]-a[3])/28));
      for(var j=i===0?0:1;j<=count;j++){
        var t=j/count,style=t<.52?a[5]:c[5],bend=style==="wall"?0:Math.sin(Math.PI*t)*Math.sin(i*1.28+t*7.16)*3.3;
        var p=[mix(a[0],c[0],t),mix(a[1],c[1],t),
          interpolate(before[2],a[2],c[2],after[2],t)+bend,
          interpolate(before[3],a[3],c[3],after[3],t)+bend*.65,
          mix(a[4],c[4],smooth(t))];
        // Clip the river mouth row to the embankment datum used by the rest of the city.
        p[3]=Math.max(NORTH,p[3]);
        var rough=style==="wall"?0:Math.sin(samples.length*.93)*Math.min(1.72,p[4]*.16);
        samples.push({style:style,points:profile(p,rough,style)});
      }
    }
    return samples;
  }
  var RIBS=sections();
  for(var b=0;b<SOUTH.length-1;b++){
    var [x,z]=SOUTH[b],[nx,nz]=SOUTH[b+1];
    quad(terrain,[x,LAND,NORTH],[nx,LAND,NORTH],[nx,LAND,nz],[x,LAND,z]);
  }
  for(var r=0;r<RIBS.length-1;r++){
    var left=RIBS[r],right=RIBS[r+1];
    for(var k=0;k<5;k++){
      var strip=[],style=k<=1?"grass":left.style;
      quad(strip,left.points[k],right.points[k],right.points[k+1],left.points[k+1]);
      bands.push({type:style,faces:strip});
      terrain.push(...strip);
    }
  }

  function polygon(points){return Object.freeze(points.map(function(p){return Object.freeze([p[0],p[2]]);}));}
  var WATERLINE=polygon(RIBS.map(function(rib){return rib.points[5];}));
  function makeIsland(name,x,z,rim,height,style){
    var ring=rim.map(function(p){return [x+p[0],SEA,z+p[1]];}),faces=[];
    var ridge=ring.map(function(p,i){return [mix(x,p[0],.48),height*(.38+.22*Math.sin(i*1.82+.6)),mix(z,p[2],.48)];});
    for(var i=0;i<ring.length;i++){
      var j=(i+1)%ring.length;
      quad(faces,ring[i],ring[j],ridge[j],ridge[i]);
      tri(faces,ridge[i],ridge[j],[x,height,z]);
    }
    islandMaps.push(Object.freeze({id:name,type:style,vertices:polygon(ring)}));
    bands.push({type:style,faces:faces});
    terrain.push(...faces);
  }
  makeIsland("west-sandbars",-1500,3346,[[-145,-18],[-88,-98],[3,-121],[86,-88],[152,-16],[91,55],[18,87],[-76,56]],10.5,"sand");
  makeIsland("tide-shelf",2118,2890,[[-113,-19],[-74,-73],[6,-80],[64,-55],[88,12],[35,60],[-24,62],[-78,42]],3.4,"mud");
  makeIsland("outer-reef",1132,3156,[[-60,-13],[-24,-57],[38,-49],[67,-18],[65,32],[12,55],[-44,33]],8.2,"rock");

  function surfaceHeight(face,x,z){
    var [a,b,c]=face;
    if(x<Math.min(a[0],b[0],c[0])-.001||x>Math.max(a[0],b[0],c[0])+.001||
      z<Math.min(a[2],b[2],c[2])-.001||z>Math.max(a[2],b[2],c[2])+.001)return -Infinity;
    var bx=b[0]-a[0],bz=b[2]-a[2],cx=c[0]-a[0],cz=c[2]-a[2],rx=x-a[0],rz=z-a[2];
    var det=bx*cz-bz*cx,u=(rx*cz-rz*cx)/det,v=(bx*rz-bz*rx)/det;
    if(!Number.isFinite(u+v)||u<-.00001||v<-.00001||u+v>1.00001)return -Infinity;
    return a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);
  }
  function heightAt(x,z){
    var height=-Infinity;
    for(var face of terrain)height=Math.max(height,surfaceHeight(face,x,z));
    return height;
  }
  function colors(type,index){return PAINT[type][index%PAINT[type].length];}
  function bandTint(type,index){
    var tones=PAINT[type];
    var amount=.27+.17*Math.sin(index*.067)+.12*Math.sin(index*.29);
    return tones[0].map(function(value,i){return mix(value,tones[1][i],amount);});
  }
  var MAP_SURFACES=Object.freeze([
    Object.freeze({id:"south-coast-waterline",type:"land",vertices:WATERLINE}),
    Object.freeze({id:"south-coast-high-ground",type:"green",
      vertices:polygon(RIBS.map(function(rib){return rib.points[1];}).concat(RIBS.slice().reverse().map(function(rib){return rib.points[3];})))}),
    ...islandMaps
  ]);

  var PATH_WIDTH=4.82,LOOKOUT_X=530,LOOKOUT_Z=2988,LOOKOUT_WIDTH=15.2,LOOKOUT_DEPTH=18.7;
  var LOOKOUT_Y=-Infinity;
  for(var ix=0;ix<=6;ix++)for(var iz=0;iz<=6;iz++){
    LOOKOUT_Y=Math.max(LOOKOUT_Y,heightAt(LOOKOUT_X+LOOKOUT_WIDTH*(ix/6-.5),LOOKOUT_Z+LOOKOUT_DEPTH*(iz/6-.5))+.13);
  }
  var APPROACH=[
    [361.8,2352],[361.8,2384],[363,2413],[366,2430],[382,2448],[393,2468],[414,2504],[439,2541],
    [451,2572],[453,2604],[464,2643],[485,2685],[517,2726],[540,2764],
    [558,2790],[575,2825],[575,2866],[562,2904],[548,2935],[536,2961],[530,2984]
  ];
  function across(points,i){
    var a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],dx=b[0]-a[0],dz=b[2]-a[2],d=Math.hypot(dx,dz);
    return [dz/d,-dx/d];
  }
  function routePoints(){
    var points=[];
    for(var i=1;i<APPROACH.length;i++){
      var from=APPROACH[i-1],to=APPROACH[i],dx=to[0]-from[0],dz=to[1]-from[1],d=Math.hypot(dx,dz);
      var count=Math.ceil(d/3.8),width=PATH_WIDTH*.58;
      for(var j=i===1?0:1;j<=count;j++){
        var s=j/count,x=mix(from[0],to[0],s),z=mix(from[1],to[1],s);
        var under=Math.max(heightAt(x,z),heightAt(x+width*dz/d,z-width*dx/d),heightAt(x-width*dz/d,z+width*dx/d));
        // The short approach keeps the height of the existing Old Town sidewalk.
        var y=Math.max(under+.13,z<2390?mix(.41,.25,smooth((z-2352)/38)):.25);
        if(z>=LOOKOUT_Z-LOOKOUT_DEPTH/2-.9)y=Math.max(y,LOOKOUT_Y);
        points.push([x,y,z]);
      }
    }
    function grade(a,c){
      var length=Math.hypot(c[0]-a[0],c[2]-a[2]);
      c[1]=Math.max(c[1],a[1]-length*.107);
    }
    for(var j=1;j<points.length;j++)grade(points[j-1],points[j]);
    for(var j=points.length-2;j>=0;j--)grade(points[j+1],points[j]);
    return Object.freeze(points.map(Object.freeze));
  }
  var POINTS=routePoints(),TOWER={x:541,z:2990};
  var TOWER_BASE=heightAt(TOWER.x,TOWER.z)+.29;
  var ROUTE=Object.freeze({id:"tide-cape-promenade",name:"望潮岬海堤步道",type:"walk",width:PATH_WIDTH,points:POINTS});
  var DISTRICT=Object.freeze({id:"tide-cape",name:"望潮岬",bounds:Object.freeze([162,930,2520,3340])});
  var MARK=Object.freeze({id:"tide-cape-beacon",name:"望潮岬灯台",x:TOWER.x,z:TOWER.z});
  var start=POINTS.find(function(p){return p[2]>2531;}),startIndex=POINTS.indexOf(start);
  var ahead=POINTS[startIndex+1],yaw=Math.atan2(ahead[0]-start[0],start[2]-ahead[2]);
  var SPAWN=Object.freeze({id:"tide-cape-walk",name:"望潮岬 · 海堤步道",x:start[0],y:start[1],z:start[2],yaw:yaw,pitch:-.03});

  function authorSea(b,shoreOnly){
    var minimum=-3530,maximum=3250,depth=9000;
    var outlines=[WATERLINE,...islandMaps.map(function(island){return island.vertices;})],edges=[],levels=new Set([NORTH]);
    for(var outline of outlines){
      for(var i=0;i<outline.length;i++){
        var a=outline[i],c=outline[(i+1)%outline.length];
        levels.add(a[1]);
        if(a[1]!==c[1])edges.push({a:a,c:c,min:Math.min(a[1],c[1]),max:Math.max(a[1],c[1])});
      }
    }
    var rows=Array.from(levels).sort(function(a,c){return a-c;}),end=rows.at(-1);
    function cross(edge,z){return mix(edge.a[0],edge.c[0],(z-edge.a[1])/(edge.c[1]-edge.a[1]));}
    var wet={material:3,solid:false},color=[.08,.27,.33];
    b.site("south-open-water","南岸外海水面",0,0,"海面由实际岸线围合，沙洲和岬角之间保留水道",function(b){
      function stretch(id,x0,x1,z0,z1){b.part(id,(x0+x1)/2,SEA-.10,(z0+z1)/2,x1-x0,.20,z1-z0,color,wet);}
      // The three horizon quads keep their site and bounds in a compact
      // scene. Recreate only the non-colliding coastal triangles at upload.
      if(!shoreOnly){
        stretch("outside-west",-9000,minimum,NORTH,depth);
        stretch("outside-east",maximum,9000,NORTH,depth);
        stretch("outside-south",minimum,maximum,end,depth);
        if(b.paintRuns){b.paintRuns.push({surface:"tideline",at:b.objects.length});return;}
      }
      // Slice the polygon at its vertices so that no sea triangle sits beneath dry land.
      for(var row=0;row<rows.length-1;row++){
        var u=rows[row],v=rows[row+1],mid=(u+v)/2;
        var land=edges.filter(function(edge){return mid>edge.min&&mid<edge.max;})
          .sort(function(a,c){return cross(a,mid)-cross(c,mid);});
        var start=[minimum,minimum],index=0;
        function waterTo(finish){
          var a=[start[0],SEA,u],c=[finish[0],SEA,u],d=[finish[1],SEA,v],e=[start[1],SEA,v],faces=[];
          if((finish[0]-start[0])*(v-u)>.001)tri(faces,a,c,d);
          if((finish[1]-start[1])*(v-u)>.001)tri(faces,a,d,e);
          faces.forEach(function(face,j){b.triangle("sea-"+row+"-"+index+"-"+j,face,color,wet);});
          index++;
        }
        for(var j=0;j<land.length;j+=2){
          waterTo([cross(land[j],u),cross(land[j],v)]);
          start=[cross(land[j+1],u),cross(land[j+1],v)];
        }
        waterTo([maximum,maximum]);
      }
    },{kind:"water"});
  }

  function authorTerrain(b){
    b.site("south-shore","南岸外海",0,0,"陆地铺面连续延伸到护岸、岩岬、沙湾和露出的泥滩",function(b){
      for(var i=0;i<(SOUTH.length-1)*2;i++)b.triangle("inland-"+i,terrain[i],[.193,.257,.222],BEACH);
      bands.forEach(function(strip,i){
        var tint=bandTint(strip.type,i);
        strip.faces.forEach(function(face,j){
          var options=strip.type==="wall"?STONE:BEACH;
          b.triangle("shore-"+i+"-"+j,face,tint,options);
        });
      });
    },{kind:"terrain"});
  }

  function offset(p,n,d){return [p[0]+d*n[0],p[1],p[2]+d*n[1]];}
  function handrail(b,id,a,c){
    b.beam(id,[a[0],a[1]+1,a[2]],[c[0],c[1]+1,c[2]],.081,RAIL,{material:21});
  }
  function authorWalk(b){
    b.site("tide-cape-walk","望潮岬海堤步道",0,0,"从骑楼老城东侧路穿过南环桥下，沿岬脊缓坡走到灯台",function(b){
      var half=PATH_WIDTH*.5,last;
      POINTS.forEach(function(p,i){
        var n=across(POINTS,i),edges=[offset(p,n,-half),offset(p,n,half)];
        if(last){
          var faces=[];
          quad(faces,last[0],last[1],edges[1],edges[0]);
          var wooden=p[2]>2764;
          faces.forEach(function(face,k){b.triangle("deck-"+i+"-"+k,face,wooden?TIMBER:SLATE,wooden?DECK:PAVERS);});
          if(wooden)edges.forEach(function(edge,k){handrail(b,"guard-"+i+"-"+k,last[k],edge);});
        }
        if(p[2]>2748&&i%2===0)edges.forEach(function(edge,k){
          b.cylinder("guard-post-"+i+"-"+k,edge[0],edge[1]+.49,edge[2],.064,.98,.064,RAIL);
          var floor=heightAt(edge[0],edge[2]),rise=edge[1]-floor;
          if(rise>.16)b.part("deck-stilt-"+i+"-"+k,edge[0],floor+rise*.5,edge[2],.32,rise,.31,TIMBER);
        });
        last=edges;
      });
      [POINTS[5],POINTS[34],POINTS[59]].forEach(function(p,i){
        var n=across(POINTS,POINTS.indexOf(p)),side=offset(p,n,3.05);
        b.part("wayfinding-post-"+i,side[0],side[1]+1.51,side[2],.11,3.0,.12,RAIL);
        b.part("wayfinding-panel-"+i,side[0],side[1]+2.56,side[2],2.38,.58,.10,RAIL);
        b.text("wayfinding-lettering-"+i,"BEACON",side[0],side[1]+2.57,side[2]-.063,"ivory",.282,{yaw:Math.PI});
      });
    },{kind:"walk"});
  }
  function towerLevel(y,r){
    return {y:y,points:Array.from({length:12},function(_,i){var a=i*Math.PI/6;return [r*Math.sin(a),r*Math.cos(a)];})};
  }
  function authorTower(b){
    var y=LOOKOUT_Y,platformX=LOOKOUT_X,platformZ=LOOKOUT_Z;
    b.site("tide-cape-beacon",MARK.name,TOWER.x,TOWER.z,"岬顶的旧航标灯台、木栈观景台和面向湾口的座椅",function(b){
      var px=platformX-TOWER.x,pz=platformZ-TOWER.z;
      b.part("lookout-deck",px,y-.17,pz,LOOKOUT_WIDTH,.34,LOOKOUT_DEPTH,TIMBER,DECK);
      [-5.7,5.7].forEach(function(s){
        for(var z of [-5.2,3.8,7.6]){
          var h=heightAt(platformX+s,platformZ+z),len=y-h;
          if(len>.14)b.cylinder("lookout-pile-"+s+"-"+z,px+s,h+len*.5,pz+z,.24,len,.24,TIMBER);
        }
        handrail(b,"lookout-side-"+s,[px+Math.sign(s)*7.45,y,pz-9],[px+Math.sign(s)*7.45,y,pz+9.12]);
      });
      handrail(b,"lookout-end",[px-7.45,y,pz+9.12],[px+7.45,y,pz+9.12]);
      [-7.45,-2.5,2.5,7.45].forEach(function(x,i){b.cylinder("lookout-corner-"+i,px+x,y+.49,pz+9.12,.075,.98,.075,RAIL);});
      b.part("sea-seat",px-3.22,y+.48,pz+6.05,2.72,.13,.58,TIMBER,DECK);
      b.part("sea-seat-back",px-3.22,y+.82,pz+5.81,2.72,.56,.087,TIMBER,DECK);
      b.part("sea-seat-trestle",px-3.22,y+.23,pz+6.05,2.24,.46,.32,RAIL);
      b.part("lookout-plate",px+3.5,y+.99,pz+7.59,2.5,.66,.10,RAIL,{pitch:-.27,material:21});
      b.text("lookout-name","TIDE CAPE",px+3.5,y+1.06,pz+7.50,"ivory",.234,{yaw:Math.PI});
      for(var side of [-1,1])b.cylinder("lookout-plate-foot-"+side,px+3.5+side*.96,y+.55,pz+7.59,.05,.99,.05,RAIL);
      var base=TOWER_BASE;
      b.loft("stone-base",[towerLevel(base-.68,5.52),towerLevel(base+.38,5.40),towerLevel(base+.72,4.55)],SLATE,STONE);
      b.loft("beacon-shaft",[towerLevel(base+.72,3.90),towerLevel(base+4.3,3.77),towerLevel(base+19.7,2.92),towerLevel(base+25.3,2.64)],[.73,.716,.63],STONE);
      b.loft("gallery-cornice",[towerLevel(base+25.05,2.72),towerLevel(base+25.61,3.45),towerLevel(base+26.14,3.45)],SLATE,STONE);
      b.cylinder("lantern-sill",0,base+26.44,0,2.50,.60,2.50,RAIL);
      b.cylinder("lantern-glass",0,base+27.96,0,2.32,2.59,2.32,"glass",{material:16,solid:false});
      for(var i=0;i<12;i++){
        var a=i*Math.PI/6,x=2.30*Math.sin(a),z=2.30*Math.cos(a);
        b.beam("lantern-post-"+i,[x,base+26.65,z],[x,base+29.33,z],.14,RAIL);
      }
      b.loft("lantern-roof",[towerLevel(base+29.28,2.86),towerLevel(base+30.23,1.45),towerLevel(base+31.34,.22)],RAIL,STONE);
      b.cylinder("beacon-finial",0,base+31.76,0,.09,.95,.09,"silver");
      b.light("lantern-light",0,base+28.03,0,"warm",69);
      b.part("maintenance-door",0,base+2.09,-3.83,1.52,2.48,.13,RAIL,STONE);
      b.beam("door-handle",[.49,base+1.78,-3.93],[.49,base+2.01,-3.93],.053,"warm");
      for(var level=0;level<3;level++)b.part("shaft-slot-"+level,0,base+6.62+6.3*level,-(3.68-.32*level),.63,1.42,.14,"glass",{material:16});
    },{kind:"coast-landmark"});
  }
  function authorCoastalGrowth(b){
    b.site("south-shore-rocks","岬角岩坡与海草带",0,0,"成片的潮湿岩层和沙湾芦丛沿新岸线分布",function(b){
      RIBS.forEach(function(rib,i){
        if(rib.style==="wall")return;
        var [x,y,z]=rib.points[4];
        if(rib.style==="rock"&&i%2===0){
          for(var j=0;j<3;j++){
            var xx=x+Math.sin(i*2.4+j*6.1)*10,zz=z+Math.cos(i*1.7+j*3.7)*8;
            var h=heightAt(xx,zz);
            if(h<SEA+.12)continue;
            var width=1.4+2.3*Math.abs(Math.sin(i+j*.92));
            b.part("basalt-"+i+"-"+j,xx,h+.32,zz,width*2,1.52+width*.83,width*1.36,colors("rock",i+j),
              {material:24,shape:2,parameter:.53,roll:.23*Math.sin(j+i),pitch:.28*Math.sin(i*.42),yaw:i*.57});
          }
        }
        if((rib.style==="sand"||rib.style==="mud")&&i%3===0){
          for(var j=0;j<5;j++){
            var rx=x+Math.sin(i*1.20+j*2.2)*7.2,rz=z+Math.cos(i*.68+j*.72)*6.2,ry=heightAt(rx,rz);
            if(ry<SEA+.23)continue;
            var stem=.54+.49*Math.abs(Math.cos(i*.9+j));
            b.beam("grass-"+i+"-"+j,[rx,ry,rz],[rx+.16,ry+stem,rz+.06],.13,
              j%2?[.344,.407,.233]:[.433,.473,.264],{material:21,solid:false});
          }
        }
      });
      var leaves=[[.196,.317,.233],[.244,.365,.246],[.282,.397,.269]],bark=[.28,.267,.222];
      [49,57,73,82,104,122,132,151,162,179].forEach(function(index,cluster){
        var p=POINTS[index],n=across(POINTS,index),side=cluster%3===0?-1:1;
        for(var j=0;j<6;j++){
          var pos=offset(p,n,side*(7.1+j*3.92));
          var x=pos[0]+Math.sin(j*1.7+cluster)*4.46,z=pos[2]+Math.cos(j*1.31-cluster)*7.60;
          var base=heightAt(x,z),height=2.13+1.85*Math.abs(Math.sin(cluster*.94+j*.88));
          var lean=(j*.22+.24)*side,name="windbreak-"+cluster+"-"+j;
          b.beam(name+"-stem",[x,base,z],[x+lean,base+height*.79,z+.38],.13+j*.017,bark,{material:13});
          for(var l=0;l<3;l++){
            var scale=.73+.23*Math.sin(j+l+cluster),shift=lean*(.45+l*.28);
            b.ball(name+"-crown-"+l,x+shift,base+height*(.62+l*.13),z+(l-1)*.56,scale*1.75,scale*.93,scale*1.37,
              leaves[(cluster+l)%3],{material:4,detail:6});
          }
        }
      });
    },{kind:"coast"});
  }
  function author(b){authorSea(b);authorTerrain(b);authorWalk(b);authorTower(b);authorCoastalGrowth(b);}

  function draw(b,time,camera){
    if(Math.hypot(camera[0]-TOWER.x,camera[1]-TOWER_BASE,camera[2]-TOWER.z)>1850)return;
    b.site("tide-cape-lens","望潮岬 · 旋转航标灯",TOWER.x,TOWER.z,"位于玻璃灯室内的旋转透镜",function(b){
      var yaw=time*Math.PI/8,s=Math.sin(yaw),c=Math.cos(yaw),y=TOWER_BASE+28.02;
      b.part("lens-holder",0,y,0,1.17,.85,.73,RAIL,{yaw:yaw,material:21,solid:false});
      b.part("fresnel-face",s*.397,y,c*.397,.86,.73,.10,"warm",{yaw:yaw,material:6,emission:1.36,solid:false});
      b.light("turning-beam",s*.60,y,c*.60,"warm",115,{yaw:yaw});
    });
  }

  var WALKS=Object.freeze([{id:ROUTE.id,points:POINTS,speed:1.18,people:15,corridor:1.09,spread:.78,profiles:[3,8,15,19,5],appendRoster:true}]);
  var SOCIAL=Object.freeze([
    {id:"tide-cape-seated",x:526.78,y:LOOKOUT_Y,z:2994.02,yaw:0,profile:18,mode:"sit-phone"},
    {id:"tide-cape-observer",x:533.36,y:LOOKOUT_Y,z:2994.02,yaw:0,profile:6,mode:"wait"}
  ]);
  var AMBIENT=Object.freeze([
    {id:"tide-cape-surf",kind:"water",x:549,y:.1,z:3230,radius:345,gain:.34},
    {id:"tide-cape-seabirds",kind:"birds",x:590,y:19,z:3015,radius:160,gain:.32}
  ]);
  return Object.freeze({author:author,tideline:function(b){authorSea(b,true);},draw:draw,heightAt:heightAt,SEA:SEA,WATERLINE:WATERLINE,MAP_SURFACES:MAP_SURFACES,
    ROUTE:ROUTE,MARK:MARK,SPAWN:SPAWN,DISTRICT:DISTRICT,WALKS:WALKS,SOCIAL:SOCIAL,AMBIENT:AMBIENT});
});
