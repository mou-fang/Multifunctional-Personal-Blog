/* Public stairs and a market delivery lift inside the two existing parcels. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-lighting.js"):root.CityShuttleLighting);
  if(node)module.exports=api;
  if(root)root.CityShuttleLitchiCourt=api;
})(typeof window!=="undefined"?window:globalThis,function(Lighting){
  "use strict";
  var ID="litchi-hoist",X=502.10,Z=2295.20,GROUND=.397,MID=4.056,DECK=7.715,CEILING=10.97;
  var NORTH="unit-0-3-6",SOUTH="unit-0-4-6";
  var STONE=[.53,.51,.417],OLD=[.467,.475,.433],DARK=[.322,.373,.327],IRON=[.275,.330,.308];
  var TILE=[.552,.596,.483],BRASS=[.581,.453,.257],WOOD=[.508,.358,.24],PALE=[.708,.676,.552];
  var STUCCO={material:23,wx:.468,wy:.304,detail:1},PAVING={material:24,wx:.412,wy:.294};
  var METAL={material:21,wx:.096,wy:.118},SHEET={material:22,wx:.293,wy:.431},TIMBER={material:26,wx:.167,wy:.294};
  var GLASS={material:16,solid:false},TRIM={material:21,solid:false};
  var N={west:-5.85,east:1.59,front:-2.70,back:-15.85,lowX:-3.72,highX:-.73,start:-5.10,end:-12.43};
  var S={east:3.84,front:2.70,back:19.18,lowX:-.94,highX:1.81,start:9.42,end:16.76,door:[6.89,9.31]};
  var FLIGHTS=[
    ["tea-lower",N.lowX,N.start,N.end,GROUND,MID],["tea-upper",N.highX,N.end,N.start,MID,DECK],
    ["south-lower",S.lowX,S.start,S.end,GROUND,MID],["south-upper",S.highX,S.end,S.start,MID,DECK]
  ];
  var BASKET={x:-2.05,z:-2.035,low:1.006,high:8.375,pulley:10.14};
  var CRANK=[-1.54,DECK+.89,-1.51],SHELF=[-.23,DECK+.773,5.96];
  var LOADER=[-1.77,GROUND,-3.044],OPERATOR=[-1.027,DECK,-1.51],TAKE=[-1.108,DECK,-2.102];

  function point(x,y,z){return [X+x,y,Z+z];}
  function box(b,id,ext,color,options){
    var [l,r,low,high,n,s]=ext;
    if(Math.min(r-l,high-low,s-n)<=.009)return;
    b.part(id,...point((l+r)*.5,(low+high)*.5,(n+s)*.5),r-l,high-low,s-n,color,options);
  }
  function carve(ext,hole){
    var [l,r,low,high,n,s]=ext;
    var a=Math.max(l,hole[0]),c=Math.min(r,hole[1]),y=Math.max(low,hole[2]),v=Math.min(high,hole[3]);
    var z=Math.max(n,hole[4]),w=Math.min(s,hole[5]);
    if(a>=c||y>=v||z>=w)return [ext];
    return [[l,a,low,high,n,s],[c,r,low,high,n,s],[a,c,low,y,n,s],[a,c,v,high,n,s],
      [a,c,y,v,n,z],[a,c,y,v,w,s]].filter(function(block){
      return block[1]-block[0]>.009&&block[3]-block[2]>.009&&block[5]-block[4]>.009;
    });
  }
  function masonry(b,id,ext,holes,color,finish){
    var remaining=holes.reduce(function(blocks,hole){return blocks.flatMap(function(block){return carve(block,hole);});},[ext]);
    remaining.forEach(function(block,i){box(b,remaining.length===1?id:id+"-section-"+i,block,color,finish);});
  }
  function beam(b,id,a,c,w,color,options){b.beam(id,point(...a),point(...c),w,color,options);}
  function lamp(b,id,x,y,z,tint,radius,power){
    b.part(id+"-shade",...point(x,y+.074,z),.34,.112,.67,IRON,TRIM);
    b.part(id+"-lens",...point(x,y+.008,z),.259,.033,.572,tint,
      {material:6,detail:Lighting.ALLEY_LENS,parameter:radius,emission:power,solid:false,glyph:"-"});
  }
  function guard(b,id,a,c,height){
    beam(b,id+"-cap",[a[0],a[1]+height,a[2]],[c[0],c[1]+height,c[2]],.058,IRON,METAL);
    var count=Math.ceil(Math.hypot(a[0]-c[0],a[2]-c[2])/.68);
    for(var i=0;i<=count;i++){
      var p=a.map(function(v,j){return v+(c[j]-v)*i/count;});
      beam(b,id+"-post-"+i,p,[p[0],p[1]+height,p[2]],i%2?.041:.057,IRON,METAL);
    }
  }
  function risers(low,high){return Math.ceil((high-low)/.176);}
  function treadHeight(x,z,above){
    for(var [,centre,start,end,low,high] of FLIGHTS){
      var progress=(z-Z-start)/(end-start);
      if(Math.abs(x-X-centre)>1.08||progress<=0||progress>1)continue;
      var count=risers(low,high),tread=low+(high-low)*Math.ceil(progress*count)/count;
      if(tread<=above&&above-tread<.69)return tread;
    }
  }
  function flight(b,id,x,a,c,low,high){
    var count=risers(low,high),run=(c-a)/count;
    // The concrete slab supports the walk; animated feet land on the individual noses.
    var slab=[point(x-1.075,low-.004,a),point(x+1.075,low-.004,a),
      point(x+1.075,high-.004,c),point(x-1.075,high-.004,c)];
    var triangles=c>a?[[0,3,2],[0,2,1]]:[[0,1,2],[0,2,3]];
    triangles.forEach(function(indices,i){
      b.triangle(id+"-bearing-slab-"+i,indices.map(function(index){return slab[index];}),STONE,PAVING);
    });
    var nose=Object.assign({solid:false},PAVING);
    for(var i=0;i<count;i++){
      var y=low+(high-low)*(i+1)/count,z=a+(i+.5)*run;
      box(b,id+"-tread-"+i,[x-1.08,x+1.08,y-.23,y,z-Math.abs(run)*.5-.009,z+Math.abs(run)*.5+.009],
        i%5===2?[.458,.453,.377]:STONE,nose);
      box(b,id+"-nose-"+i,[x-.95,x+.95,y-.018,y+.003,z-run*.41-.017,z-run*.41+.017],BRASS,TRIM);
    }
    for(var side of [-1,1]){
      var edge=x+side*1.045;
      beam(b,id+"-stringer-"+side,[edge,low-.205,a],[edge,high-.205,c],.173,DARK,METAL);
      guard(b,id+"-rail-"+side,[edge,low,a],[edge,high,c],.925);
    }
  }
  function stainedTransom(b,id,opening,tint){
    var [l,r,low,high,n,s]=opening;
    box(b,id+"-pane",[l,r,low,high,(n+s)*.5-.018,(n+s)*.5+.018],tint,GLASS);
    for(var i=0;i<=3;i++){
      var x=l+(r-l)*i/3;
      box(b,id+"-bar-"+i,[x-.028,x+.028,low,high,(n+s)*.5-.048,(n+s)*.5+.043],DARK,TRIM);
    }
    for(var y of [low,high])box(b,id+"-frame-"+y,[l,r,y-.035,y+.037,(n+s)*.5-.066,(n+s)*.5+.077],DARK,TRIM);
  }
  function groundRoom(b,id,west,east,front,back,sideDoor){
    box(b,id+"-old-floor",[west,east,GROUND-.072,GROUND,Math.min(front,back),Math.max(front,back)],TILE,PAVING);
    var n=Math.min(front,back),s=Math.max(front,back),finish={material:23,wx:.213,wy:.154};
    box(b,id+"-east-tile-skirt",[east-.112,east-.038,GROUND,GROUND+.476,n,s],TILE,finish);
    var width=[west+.038,west+.112],height=[GROUND,GROUND+.476];
    if(sideDoor){
      box(b,id+"-west-skirt-before-door",[...width,...height,n,sideDoor[0]],TILE,finish);
      box(b,id+"-west-skirt-after-door",[...width,...height,sideDoor[1],s],TILE,finish);
    }else box(b,id+"-west-tile-skirt",[...width,...height,n,s],TILE,finish);
  }
  function northStairs(b){
    groundRoom(b,"tea",N.west,N.east,N.front,N.back);
    var front=[N.front-.197,N.front+.048];
    var mainDoor=[-4.86,-2.58,GROUND,3.24,...front];
    var loadWindow=[-2.47,-1.52,.887,2.56,...front];
    var shaftWindow=[-5.31,-3.04,4.63,6.69,...front];
    var upperDoor=[-1.39,1.48,DECK,10.62,...front];
    masonry(b,"tea-front",[N.west,N.east,GROUND,CEILING,...front],
      [mainDoor,loadWindow,shaftWindow,upperDoor],OLD,STUCCO);
    stainedTransom(b,"tea-stair-glass",shaftWindow,[.509,.609,.467]);
    box(b,"tea-drip-ledge",[-5.38,-2.97,4.556,4.65,N.front-.079,N.front+.124],PALE,PAVING);
    box(b,"ground-lift-sill",[-2.548,-1.462,.901,.988,N.front-.257,-2.235],WOOD,TIMBER);
    for(var x of [-2.48,-1.49]){
      box(b,"loading-window-angle-"+x,[x-.055,x+.055,.94,2.608,N.front-.125,N.front+.106],IRON,METAL);
    }
    box(b,"tea-stair-board",[-4.73,-2.73,3.11,3.44,N.front+.049,N.front+.14],DARK,TRIM);
    b.text("tea-stair-number","30",...point(-3.72,3.28,N.front+.146),PALE,.211);
    flight(b,...FLIGHTS[0]);
    flight(b,...FLIGHTS[1]);
    box(b,"tea-half-landing",[-4.85,.37,MID-.365,MID,N.back+.37,N.end+.019],STONE,PAVING);
    box(b,"tea-high-landing",[-1.82,1.56,DECK-.377,DECK,N.start-.012,N.front+.059],STONE,PAVING);
    guard(b,"tea-high-outside",[-1.79,DECK,N.start],[-1.79,DECK,N.front-.195],.955);
    box(b,"tea-stair-skirt",[-5.82,-5.63,GROUND,4.028,N.end-.35,N.start+.23],TILE,STUCCO);
    beam(b,"tea-drain",[N.west+.165,.51,N.back+.34],[N.west+.165,9.69,N.back+.34],.127,DARK,METAL);
    lamp(b,"tea-mouth-lamp",-4.19,2.984,-3.08,[.99,.82,.49],6.2,5.7);
    lamp(b,"tea-turn-lamp",-2.33,6.849,-13.19,[.94,.81,.55],6.9,7.0);
    lamp(b,"tea-landing-lamp",.02,10.528,-3.63,[.95,.82,.56],7.0,6.2);
    box(b,"bundling-board",[-1.227,-.44,.401,.931,-3.64,-2.95],DARK,TIMBER);
    box(b,"bundling-board-top",[-1.27,-.37,.931,1.008,-3.68,-2.90],WOOD,TIMBER);
    for(var i=0;i<3;i++){
      box(b,"twine-drawer-"+i,[-1.169,-.511,.493+i*.122,.591+i*.122,-2.946,-2.897],WOOD,TIMBER);
      box(b,"twine-handle-"+i,[-.968,-.707,.536+i*.122,.558+i*.122,-2.895,-2.851],BRASS,TRIM);
    }
  }
  function southStairs(b,west){
    groundRoom(b,"south",west,S.east,S.front,S.back,S.door);
    var front=[S.front-.033,S.front+.204];
    masonry(b,"south-market-wall",[west,S.east,GROUND,CEILING,...front],
      [[-1.43,1.49,DECK,10.62,...front]],OLD,STUCCO);
    var side=[west-.028,west+.199];
    var doorway=[...side,GROUND,3.21,...S.door];
    var window=[...side,DECK+1.04,10.32,3.60,6.61];
    masonry(b,"south-lane-wall",[...side,GROUND,CEILING,S.front,S.back],
      [doorway,window],OLD,STUCCO);
    box(b,"south-stair-doorstep",[west-.067,west+.46,GROUND-.064,GROUND+.009,S.door[0],S.door[1]],STONE,PAVING);
    box(b,"south-entry-head",[west-.082,west+.177,3.125,3.31,S.door[0]-.079,S.door[1]+.079],DARK,METAL);
    for(var z of [S.door[0]-.026,S.door[1]+.029]){
      box(b,"south-door-channel-"+z,[west-.026,west+.205,GROUND,3.206,z-.049,z+.049],IRON,METAL);
    }
    box(b,"south-window-glass",[west+.049,west+.083,DECK+1.047,10.32,3.60,6.61],[.487,.617,.496],GLASS);
    for(var i=0;i<=5;i++){
      var z=3.58+i*.608;
      box(b,"south-window-mullion-"+i,[west+.012,west+.118,DECK+1.041,10.36,z-.034,z+.034],DARK,TRIM);
    }
    box(b,"south-window-sill",[west-.127,west+.304,DECK+1.006,DECK+1.073,3.49,6.71],STONE,PAVING);
    box(b,"south-window-bar",[west-.013,west+.135,9.652,9.714,3.59,6.64],DARK,METAL);
    flight(b,...FLIGHTS[2]);
    flight(b,...FLIGHTS[3]);
    box(b,"south-half-landing",[west+.21,S.east-.17,MID-.328,MID,S.end-.018,S.back-.30],STONE,PAVING);
    box(b,"south-tea-room-floor",[west+.151,S.east-.107,DECK-.356,DECK,S.front-.042,S.start+.028],STONE,PAVING);
    guard(b,"south-void-rail",[west+.208,DECK,S.start-.041],[.537,DECK,S.start-.041],.954);
    lamp(b,"south-entry-lamp",-1.41,3.052,7.24,[.98,.84,.51],6.1,5.76);
    lamp(b,"south-half-lamp",.54,6.98,17.94,[.97,.81,.55],6.5,7.28);
    lamp(b,"south-upper-lamp",.72,10.58,6.79,[.96,.82,.55],7.8,6.96);
    box(b,"scallion-table-top",[SHELF[0]-.72,SHELF[0]+.66,SHELF[1]-.098,SHELF[1],5.58,6.39],WOOD,TIMBER);
    for(var side of [-1,1]){
      box(b,"table-leg-"+side,[SHELF[0]+side*.57-.047,SHELF[0]+side*.57+.047,DECK,SHELF[1]-.097,5.69,6.28],DARK,TIMBER);
    }
    b.cylinder("tea-set-tray",...point(-.47,SHELF[1]+.026,6.11),.28,.052,.193,BRASS,METAL);
    for(var i=0;i<3;i++){
      b.cylinder("tea-cup-"+i,...point(-.63+i*.14,SHELF[1]+.09,6.125),.044,.083,.041,PALE,{material:28,parameter:.73});
    }
    b.cylinder("flower-pot",...point(-1.47,DECK+.166,4.43),.229,.33,.229,[.558,.364,.295],{material:28,parameter:1.22});
    for(var i=0;i<6;i++){
      b.ball("plant-leaf-"+i,...point(-1.48+Math.cos(i*2.399)*.204,DECK+.53+i%3*.099,4.43+Math.sin(i*2.399)*.206),
        .198,.088,.127,[.272,.432,.249],{material:4,pitch:i*.37,yaw:i*2.399,solid:false});
    }
  }
  function bridge(b){
    var shaft=[BASKET.x-.56,BASKET.x+.56,DECK-.60,DECK+.10,BASKET.z-.442,BASKET.z+.389];
    masonry(b,"market-overhead-deck",[-1.59,1.59,DECK-.428,DECK,-2.79,2.78],[shaft],STONE,PAVING);
    for(var side of [-1,1]){
      var x=side>0?1.51:-1.437;
      beam(b,"bridge-wall-plate-"+side,[x,DECK-.61,-2.60],[x,DECK-.61,2.61],.167,IRON,METAL);
      for(var z of [-2.66,2.65]){
        beam(b,"bridge-wall-knee-"+side+"-"+z,[x,6.61,z],[x,DECK-.40,z*.62],.112,DARK,METAL);
        beam(b,"roof-column-"+side+"-"+z,[x,DECK-.10,z],[x,10.48,z],.099,IRON,METAL);
      }
    }
    guard(b,"bridge-east-guard",[1.49,DECK,-2.56],[1.49,DECK,2.58],1.011);
    guard(b,"bridge-west-guard",[-1.49,DECK,-1.06],[-1.49,DECK,2.57],1.011);
    for(var i=0;i<4;i++){
      b.part("overlapping-roof-"+i,...point(0,10.465-i*.023,-2.04+i*1.395),3.48,.131,1.50,
        i===2?[.492,.466,.335]:DARK,Object.assign({},SHEET,{roll:.068}));
    }
    b.part("zinc-gutter",...point(-1.737,10.337,-.015),.183,.100,5.714,IRON,METAL);
    beam(b,"rain-leading-pipe",[-1.75,10.342,2.73],[-1.83,2.716,2.74],.089,DARK,METAL);
    lamp(b,"walkway-light",.43,10.282,.265,[.98,.82,.52],7.6,5.5);
    lamp(b,"underwalkway-light",.123,7.20,.49,[.97,.77,.43],11.5,13.9);
    for(var side of [-1,1]){
      var x=BASKET.x+side*.451;
      beam(b,"hoist-wood-guide-"+side,[x,1.021,-2.53],[x,9.858,-2.522],.068,DARK,METAL);
      for(var y of [1.19,4.12,7.98,9.565]){
        beam(b,"hoist-guide-tie-"+side+"-"+y,[x,y,-2.701],[x,y,-2.52],.094,IRON,METAL);
      }
    }
    beam(b,"north-gantry-horizontal",[-2.63,BASKET.pulley,-2.05],[-1.34,BASKET.pulley,-2.05],.168,IRON,METAL);
    beam(b,"north-gantry-diagonal",[BASKET.x,9.251,-2.71],[BASKET.x,BASKET.pulley,-1.956],.111,IRON,METAL);
    masonry(b,"hoist-upper-landing",[-2.658,-1.585,DECK-.236,DECK,-2.60,-1.41],[shaft],DARK,METAL);
    box(b,"crank-stand",[-1.64,-1.429,DECK,DECK+.96,-1.64,-1.397],DARK,METAL);
    b.cylinder("winch-housing",...point(CRANK[0]-.078,CRANK[1],CRANK[2]),.223,.108,.223,DARK,
      {material:21,roll:Math.PI*.5});
    for(var i=0;i<3;i++){
      b.part("yellow-tread-mark-"+i,...point(-1.335,DECK+.006,-2.35+i*.313),.136,.009,.193,BRASS,TRIM);
    }
  }

  function create(lots,lanes){
    var south=lots.find(function(lot){return lot.id===SOUTH;});
    var west=south.x-south.w*.5-X;
    var lane=lanes.find(function(lane){return lane.id==="litchi-lanes-side-alley-0-4-5";});
    var northWay=[[-3.72,.378,-.78],[-3.72,GROUND,-3.79],[-3.72,GROUND,N.start],
      [N.lowX,MID,N.end],[N.lowX,MID,-13.79],[N.highX,MID,-13.79],[N.highX,MID,N.end],[N.highX,DECK,N.start],
      [N.highX,DECK,-4.08],[.47,DECK,-3.73],[.57,DECK,-2.19]];
    var southWay=[[lane.cross-X,.378,10.49],[lane.cross-X,.378,7.94],[-.94,GROUND,7.94],
      [S.lowX,GROUND,S.start],[S.lowX,MID,S.end],[S.lowX,MID,17.996],[S.highX,MID,17.996],
      [S.highX,MID,S.end],[S.highX,DECK,S.start],[S.highX,DECK,4.57],
      [.40,DECK,3.78],[.41,DECK,2.41]];
    var complete=northWay.concat(southWay.slice().reverse());
    var access={
      id:"litchi-hoist-public-stairs",points:complete.map(function(p){return point(...p);}),
      people:1,speed:.94,phase:.28,spread:.16,corridor:.29,laneOffset:.12,followTreads:true,treadHeight:treadHeight,profiles:[7],
      appearance:{worn:true,bag:false,top:[.496,.565,.486],bottom:[.302,.365,.397],cloth:[2,1]}
    };
    function spawn(tag,name,x,y,z,yaw,pitch){
      return {id:ID+"-"+tag,name:"荔枝围 · "+name,x:X+x,y:y,z:Z+z,yaw:yaw,pitch:pitch};
    }
    return {
      author:function(b){northStairs(b);southStairs(b,west);bridge(b);},
      mass:function(b,lot,id,x,y,z,w,h,d,color,finish){
        var cut=lot.id===NORTH?[N.west,N.east,.35,CEILING,N.back,N.front+.21]:
          lot.id===SOUTH?[west-.25,S.east,.35,CEILING,S.front-.21,S.back]:null;
        if(!cut){b.part(id,x,y,z,w,h,d,color,finish);return;}
        var bounds=[x-X-w*.5,x-X+w*.5,y-h*.5,y+h*.5,z-Z-d*.5,z-Z+d*.5];
        if(id===lot.id+"-wall"){
          // Keep the whole tower above the stairwells as one continuous facade.
          box(b,id,[bounds[0],bounds[1],CEILING,...bounds.slice(3)],color,finish);
          bounds[3]=CEILING;
          id+="-base";
        }
        masonry(b,id,bounds,[cut],color,finish);
      },
      access:access,
      passage:{id:ID+"-stairs",site:"metro/litchi-lanes",precise:true,
        points:complete.map(function(p){return point(p[0],p[1]+1.72,p[2]);})},
      spawns:[
        spawn("market","市集绳轮吊篮",3.68,2.14,-.50,-1.37,.28),
        spawn("tea-stair","茶铺折梯",N.lowX,2.32,-3.93,0,.18),
        spawn("landing","绳轮连廊",.59,9.462,-.46,-.84,-.138),
        spawn("tea-table","楼上葱花茶桌",1.95,9.453,4.22,-2.27,-.207),
        spawn("side-door","侧弄石阶口",lane.cross-X,2.106,10.48,.51,.067)
      ]
    };
  }
  return Object.freeze({ID:ID,create:create,point:point,BASKET:BASKET,CRANK:CRANK,SHELF:SHELF,DECK:DECK,
    LOADER:LOADER,OPERATOR:OPERATOR,TAKE:TAKE});
});
