/* The southern wetland maintenance lane is always part of the city. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-streets.js"):root.CityShuttleStreets);
  if(node)module.exports=api;
  if(root)root.CityShuttleVisitorSites=api;
})(typeof window!=="undefined"?window:globalThis,function(Streets){
  "use strict";
  var PAVING={material:2,wx:2.92,wy:4.3},GRAVEL={material:7,wx:1.74,wy:2.20};
  var CONCRETE={material:24,wx:1.16,wy:.79},ZINC={material:21,wx:.38,wy:.18};
  var PAINT={material:22,wx:.36,wy:.28},BRICK={material:23,wx:.29,wy:.15};
  var TREAD={material:24,wx:.75,wy:.41,solid:false};
  var FRAME=[.24,.30,.26],MUD=[.319,.348,.272],PEBBLE=[.366,.373,.331];
  var ROAD=[.235,.263,.263],RUST=[.313,.242,.186],PALE=[.648,.662,.566];
  var MOUTH=Streets.WETLAND_SERVICE_MOUTH;
  function pt(x,y,z,yaw){
    return Object.freeze(yaw===undefined?{x:x,y:y,z:z}:{x:x,y:y,z:z,yaw:yaw});
  }
  var START=Object.freeze({...pt(2388,.412,2211.7,Math.PI/2),pitch:-.035,
    id:"wetland-east-pavement",name:"湿地社区路 · 东段人行道"});
  var SHIP=pt(2610,.18,2431,Math.PI);
  var VISITOR=pt(2603.8,.18,2412.7,Math.PI-.19),RAMP=pt(2610,.18,2406.4);
  var FIELD_WATCH=pt(2597.75,.181,2394.94,.25);
  var ROAD_ROWS=Object.freeze([
    pt(2324,.273,2203.8),pt(2450,.273,2203.8),pt(2530,.276,2203.8),pt(2539,.288,2204.32),
    pt(2547.4,.33,2206.24),pt(2554.1,.402,2209.87),pt(2560.16,.466,2215.62),pt(2564.74,.482,2222.84),
    pt(2568.24,.431,2231.52),pt(2571.04,.366,2243.38),pt(2573.55,.318,2255.8),pt(2576.8,.282,2271.4),
    pt(2580.7,.261,2294.2),pt(2585.84,.241,2317),pt(2592.48,.22,2336.15),pt(2599.80,.202,2351.31),
    pt(2604.72,.19,2363.25),pt(2607.10,.185,2374.57),pt(2608,.181,2384),pt(2608,.181,2393.1)
  ]);
  var CONVOY_PARKING=Object.freeze([
    pt(2605.42,.181,2390.64,-.21),pt(2610.42,.181,2388.32,.29),pt(2604.92,.181,2383.06,-.42),
    pt(2611.25,.181,2380.01,.23),pt(2604.18,.184,2374.10,-.25)
  ]);
  var MOUTH_WALK=Object.freeze([pt(2539.8,.410,2212.15),pt(2546,.412,2213.01),pt(2553,.406,2216.5)]);
  var WALK=Object.freeze([
    START,pt(2516,.412,2211.7),pt(2533,.412,2211.7),...MOUTH_WALK,pt(2558.1,.449,2222.0),
    ...ROAD_ROWS.slice(8).map(function(_,i){return pt(...point(section(i+8),-5.38,-.025));}),
    pt(2602.6,.18,2398),pt(2602.6,.18,2406),VISITOR,
    pt(2607.8,.18,2408.4),RAMP
  ]);
  var SITE=Object.freeze({
    start:START,path:ROAD_ROWS,walk:WALK,ship:SHIP,clearing:SHIP,visitor:VISITOR,ramp:RAMP,
    gate:FIELD_WATCH,convoyParking:CONVOY_PARKING,
    witnesses:Object.freeze([FIELD_WATCH,pt(2616.65,.18,2398.52,-.64)])
  });
  var SPAWNS=Object.freeze([START]);

  function section(i,rows=ROAD_ROWS){
    var row=rows[i],prev=rows[Math.max(0,i-1)],next=rows[Math.min(i+1,rows.length-1)];
    var x=next.x-prev.x,z=next.z-prev.z,run=Math.hypot(x,z);
    return {center:row,nx:z/run,nz:-x/run};
  }
  function point(s,offset,height){
    return [s.center.x+s.nx*offset,s.center.y+height,s.center.z+s.nz*offset];
  }
  function quad(b,id,a,c,d,e,tint,options){
    var corners=[a,e,d,c],surface=[];
    // The city street owns the level carriageway. Start the branch and its
    // shoulders at that edge, with a ramp that meets the sidewalk at grade.
    for(var i=0;i<corners.length;i++){
      var p=corners[i],q=corners[(i+1)%corners.length];
      if(p[2]>=MOUTH.carriagewayEdge)surface.push(p);
      if((p[2]>MOUTH.carriagewayEdge&&q[2]<MOUTH.carriagewayEdge)||
        (p[2]<MOUTH.carriagewayEdge&&q[2]>MOUTH.carriagewayEdge)){
        var t=(MOUTH.carriagewayEdge-p[2])/(q[2]-p[2]);
        surface.push([p[0]+(q[0]-p[0])*t,MOUTH.roadSurface,MOUTH.carriagewayEdge]);
      }
    }
    surface=surface.map(function(p){
      var grade=MOUTH.roadSurface+(p[2]-MOUTH.carriagewayEdge)*.04;
      return [p[0],Math.min(p[1],grade),p[2]];
    });
    for(var i=1;i<surface.length-1;i++)b.triangle(id+"-"+i,[surface[0],surface[i],surface[i+1]],tint,options);
  }
  function footway(b){
    var rows=MOUTH_WALK.map(function(_,i){return section(i,MOUTH_WALK);});
    for(var i=0;i<rows.length-1;i++){
      var a=rows[i],c=rows[i+1],width=i===0?1.02:.96,nextWidth=i===0?.96:.77;
      var west=point(a,-width,0),east=point(a,width,0),farWest=point(c,-nextWidth,0),farEast=point(c,nextWidth,0);
      b.triangle("footway-"+i+"-near",[west,farEast,east],PEBBLE,CONCRETE);
      b.triangle("footway-"+i+"-far",[west,farWest,farEast],PEBBLE,CONCRETE);
    }
  }
  function route(b){
    var rows=ROAD_ROWS.map(function(_,i){return section(i);});
    for(var i=2;i<rows.length-1;i++){
      var a=rows[i],c=rows[i+1],approach=i<10,lane=approach?4.25:4.05;
      var surface=i<15?PAVING:GRAVEL,base=i<15?ROAD:[.326,.332,.297];
      quad(b,"lane-"+i,point(a,-lane,-.012),point(a,lane,-.012),point(c,lane,-.012),point(c,-lane,-.012),base,surface);
      for(var side of [-1,1]){
        var inside=lane*side,outside=(side===-1?6.85:5.33)*side;
        var shoulderTint=side===-1?[.390,.393,.342]:[.287,.315,.252];
        var near=point(a,Math.min(inside,outside),-.025);
        var far=point(a,Math.max(inside,outside),-.025);
        var nextOuter=point(c,Math.max(inside,outside),-.025),nextInner=point(c,Math.min(inside,outside),-.025);
        quad(b,"shoulder-"+side+"-"+i,near,far,nextOuter,nextInner,shoulderTint,GRAVEL);
        if(i>8&&i<17){
          var line=side*(lane-.34);
          quad(b,"edge-line-"+side+"-"+i,point(a,line-.045,.004),point(a,line+.045,.004),
            point(c,line+.045,.004),point(c,line-.045,.004),[.518,.527,.458],TREAD);
        }
      }
    }
    for(var i of [8,10,12,14,16]){
      for(var side of [-1,1]){
        var [x,y,z]=point(rows[i],side*(side===-1?8.31:5.72),-.060);
        marker(b,i+"-"+side,x,y,z,(i%4===0?-1:1)*.1);
      }
    }
  }
  function marker(b,id,x,y,z,yaw){
    b.part("roadside-post-"+id,x,y+.37,z,.104,.77,.11,[.329,.346,.303],{...ZINC,yaw:yaw});
    b.part("post-cap-"+id,x,y+.754,z,.123,.052,.129,FRAME,{...ZINC,yaw:yaw});
    b.part("post-reflector-"+id,x,y+.548,z,.112,.137,.118,PALE,{...PAINT,solid:false,yaw:yaw});
    b.part("post-rust-"+id,x,y+.118,z,.105,.23,.112,RUST,{...PAINT,solid:false,yaw:yaw});
  }
  function turnout(b){
    b.part("drainage-turnout",2607.55,.131,2391.55,19.14,.10,24.24,PEBBLE,GRAVEL);
    b.part("meadow-pad",2610,.135,2428.1,56,.09,55.7,[.263,.333,.235],GRAVEL);
    var marks=[[2598.7,2383,.65],[2600.18,2396.02,.37],[2615.7,2391.32,.55],
      [2616.1,2379.0,.22],[2604.7,2398.67,1.06]];
    for(var [i,[x,z,scale]] of marks.entries()){
      b.part("compressed-aggregate-"+i,x,.182,z,scale*2.2,.005,scale*3.7,
        i%2?[.414,.397,.331]:[.347,.349,.302],{...GRAVEL,solid:false,yaw:.16*i});
    }
    b.part("service-margin",2597.15,.137,2390.43,2.26,.09,25.1,MUD,GRAVEL);
    b.part("drain-mouth",2618.35,.164,2397.95,.49,.040,5.46,[.137,.167,.149],ZINC);
    for(var j=0;j<13;j++)b.part("outwash-slot-"+j,2618.35,.193,2395.53+j*.406,.46,.019,.068,[.461,.47,.414],
      {...ZINC,solid:false});
    for(var z of [2410,2414,2418,2422,2426,2430,2434,2438,2442,2446,2450]){
      b.part("wire-line-post-"+z,2637.8,.62,z,.088,.99,.09,RUST,ZINC);
      if(z===2450)continue;
      b.beam("wire-high-"+z,[2637.8,.99,z],[2637.8,.99,z+4],.023,FRAME,{...ZINC,solid:false});
      b.beam("wire-low-"+z,[2637.8,.65,z],[2637.8,.65,z+4],.018,FRAME,{...ZINC,solid:false});
    }
  }
  function pump(b){
    var x=2587.4,z=2379.6;
    b.part("pump-foundation",x,.13,z,5.67,.18,4.16,PEBBLE,CONCRETE);
    b.part("pump-body",x,1.43,z,4.85,2.42,3.61,[.438,.457,.407],BRICK);
    b.part("pump-eave",x,2.78,z,5.47,.19,4.05,FRAME,{...ZINC,pitch:.038});
    b.part("pump-door",x+1.05,1.28,z-1.828,1.28,2.02,.077,[.36,.453,.403],PAINT);
    b.part("pump-door-seal",x+1.05,1.28,z-1.902,.033,1.95,.039,FRAME,ZINC);
    b.part("pump-handle",x+.878,1.308,z-1.958,.27,.07,.038,PALE,ZINC);
    b.part("plate-mount",x-1.14,2.04,z-1.839,1.23,.25,.048,FRAME,PAINT);
    b.text("pump-number","S-06",x-1.14,2.035,z-1.864,PALE,.113,{yaw:Math.PI});
    b.part("louvre-cover",x-1.13,1.483,z-1.845,1.51,.49,.069,FRAME,PAINT);
    for(var i=0;i<7;i++)b.part("louvre-blade-"+i,x-1.13,1.292+i*.061,z-1.895,1.44,.028,.093,[.52,.535,.473],
      {...ZINC,pitch:.29});
    for(var side of [-1,1]){
      b.beam("oversize-pipe-"+side,[x+side*2.66,.18,z+.551],[x+side*2.66,1.12,z+.551],.213,FRAME,ZINC);
      b.beam("pipe-elbow-"+side,[x+side*2.66,1.12,z+.551],[x+side*2.28,1.12,z+.551],.213,FRAME,ZINC);
    }
    var shade=[.631,.684,.577];
    b.part("hooded-lamp",x+1.05,2.422,z-1.985,.34,.132,.32,FRAME,ZINC);
    b.part("bulb",x+1.05,2.35,z-1.985,.17,.032,.18,shade,{material:6,solid:false,emission:.52,parameter:13});
    b.part("ground-drain",x,.227,z-1.981,4.92,.019,.21,FRAME,{...ZINC,solid:false});
    b.part("hop-board",x-2.19,.25,z-2.6,.96,.047,.53,[.339,.327,.272],CONCRETE);
  }
  function reeds(b,id,x,y,z,size){
    var fronds=[[-.31,.26,-.09],[.22,.38,-.25],[.14,.44,.16],[-.18,.49,.36],[.35,.31,.21]];
    for(var [j,[dx,h,dz]] of fronds.entries()){
      var shift=(j-2)*.073,px=x+shift*size,pz=z-dz*.2*size;
      var a=[px-.026*size,y,pz],c=[px+.026*size,y,pz],d=[px+dx*size,y+h*size,pz+dz*size];
      var color=j%2?[.34,.419,.23]:[.44,.485,.287];
      b.triangle("reed-"+id+"-"+j,[a,c,d],color,{material:4,solid:false});
    }
  }
  function landscape(b){
    for(var [i,[x,z,height]] of [[2555,2315,6.9],[2556,2330,7.8],[2562,2323,7.3],[2570,2346,9.2],
      [2579,2358,8.7],[2619,2328,6.2],[2627,2348,6.9],[2634,2356,8.6],[2644,2394,7.4],
      [2649,2422,7.5],[2643,2451,8.3],[2571,2417,7.9],[2579,2447,6.5],[2588,2457,9.2]].entries()){
      var lean=i%2===0?.8:-.74,stem=[[0,0,0,lean,height*.7,0,.31],[0,height*.31,0,-1.29,height*.78,.63,.137],[.42,height*.38,0,1.5,height*.72,-.87,.11]];
      var crown=[[lean,height,0,1.91,1.4,1.48],[-1.4,height*.81,.69,1.86,1.19,1.47],
        [1.31,height*.80,-.55,1.74,1.23,1.59],[.01,height*.71,.78,1.62,1.19,1.41]];
      b.tree("willow-"+i,x,z,stem,crown,i%3===0?[.216,.362,.237]:[.229,.385,.256],.11);
    }
    var beds=[[2552,2255,5.4,18],[2559,2283,6.8,17],[2568,2304,5.1,12],[2578,2331,9.1,12],
      [2626,2306,7.4,18],[2624,2339,5.8,10],[2632,2354,8.4,9],[2633,2383,6.7,12],[2637.5,2406,3.2,11],
      [2638.9,2440,4.9,17],[2580,2419,3.5,14],[2578,2439,4.6,13]];
    for(var [i,[x,z,w,d]] of beds.entries()){
      for(var j=0;j<11;j++){
        var f=(j*.65432+i*.2347)%1,dz=(j*.51726+i*.4752)%1;
        reeds(b,i+"-"+j,x+(f-.5)*w,.13,z+(dz-.5)*d,1.1+(f*2+j*.71)%1.15);
      }
    }
  }
  function lookout(b){
    var x=2384.7,z=2216.7;
    b.part("rest-stop-pad",x,.246,z,5.52,.331,2.9,[.442,.458,.406],CONCRETE);
    b.part("bench-slat",x,.86,z+.18,2.86,.105,.53,[.473,.373,.282],PAINT);
    for(var side of [-1,1]){
      b.part("bench-foot-"+side,x+side*1.05,.617,z+.18,.145,.47,.35,FRAME,ZINC);
      b.part("board-leg-"+side,x+side*1.34,1.447,z+.915,.137,2.12,.14,FRAME,ZINC);
    }
    b.part("board-shell",x,2.062,z+.915,2.85,.718,.16,[.374,.449,.374],PAINT);
    b.part("board-cheek",x,2.058,z+.822,2.71,.594,.031,[.675,.681,.59],PAINT);
    b.part("notice-headline",x+.31,2.244,z+.800,1.68,.089,.01,[.41,.477,.362],{...PAINT,solid:false});
    b.part("notice-column",x-.92,2.057,z+.796,.50,.39,.011,[.575,.593,.493],{...PAINT,solid:false});
    for(var i=0;i<4;i++)b.part("notice-rule-"+i,x+.26,2.102-i*.087,z+.796,1.39-i*.10,.018,.010,
      [.38,.395,.338],{...PAINT,solid:false});
    b.part("drip-cap",x,2.527,z+.677,3.19,.074,.821,FRAME,{...ZINC,pitch:.145});
  }
  function author(b){
    b.site("wetland-east-notice-board","湿地东口 · 公告板",0,0,"沿河口路的人行道和休息凳。",lookout,{kind:"street-furniture"});
    b.site("wetland-service-footway","湿地 · 防汛支路步道",0,0,"人行道沿支路边缘缓缓过渡到堤岸路肩。",footway,
      {kind:"walk",bounds:[2538,2556,2210,2218]});
    b.site("wetland-flood-service-road","湿地 · 防汛支路",0,0,"从社区路接往河口的县道和砾石路肩。",route,
      {kind:"maintenance-road",bounds:[2518,2623,2199,2396]});
    b.site("wetland-flood-turnout","湿地 · 防汛回车坪",0,0,"混合碎石、草甸和排水栅。",turnout,
      {kind:"maintenance-ground",bounds:[2582,2638,2379,2457]});
    b.site("wetland-flood-pump","湿地 · 鹭闸泵站",0,0,"退至路边的旧泵房，门旁有检修编号和防雨灯罩。",pump,
      {kind:"utility",bounds:[2583,2591,2376,2382]});
    b.site("wetland-reed-screen","湿地 · 柳堤与芦苇",0,0,"柳树和芦苇沿排水沟分布。",landscape,
      {kind:"meadow",bounds:[2546,2655,2237,2463]});
  }
  return Object.freeze({SITE:SITE,SPAWNS:SPAWNS,author:author});
});
