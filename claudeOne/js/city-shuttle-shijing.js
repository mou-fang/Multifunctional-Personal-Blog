/* 石井围 links the east edge of the old town to the older southern villages. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-alley.js"):root.CityShuttleAlley,
    node?require("./city-shuttle-stool-lane-sites.js"):root.CityShuttleStoolLaneSites,
    node?require("./city-shuttle-lighting.js"):root.CityShuttleLighting);
  if(node)module.exports=api;
  if(root)root.CityShuttleShijing=api;
})(typeof window!=="undefined"?window:globalThis,function(Alley,StoolSites,Lighting){
  "use strict";
  var ID="shijing-wai",NAME="石井围",FLOOR=.3775,ROAD_EDGE=366.1;
  var CONCRETE=[.40,.41,.37],IRON=[.33,.38,.36],CANVAS=[.64,.59,.44];

  // Each section has its own block edges, narrow and wide rows, and offset inner lane.
  // A token is the existing facade type, relative frontage, and height in metres.
  var SECTORS=[
    {id:"well",bounds:[363.85,521.8,1245.7,1449.6],gap:1.98,
      shops:[["BUN","TEA","NOOD","SEW"],["HERB","SOAP","KEY","BARBER"]],rows:[
        [1248,1274.4,0,[368.5,432.1,"c16/34 j11/45 w15/36 r13/29"],[436.6,516.8,"r14/29 w18/37 b22/48 v13/34"]],
        [1276.6,1301.4,0,[367.95,430.8,"v13/37 b18/52 c13/39 j12/43"],[434.8,518.4,"j16/37 c13/38 r15/27 w17/44 b12/49"]],
        [1303.7,1328.5,1,[368.6,425.2,"w20/37 j16/42 r14/29"],[429.9,517.1,"b23/50 r17/31 v16/42 c22/40"]],
        [1335.2,1360.1,-1,[368.35,425.8,"c18/37 b20/48 j16/37"],[430.0,519.1,"w21/39 v18/44 j16/35 r18/29"]],
        [1362.4,1386.9,0,[368.85,431.4,"j16/39 r12/34 v13/49 c16/41"],[435.7,518.3,"v15/46 c16/38 w16/34 b24/57 j12/48"]],
        [1389.2,1417.5,0,[368.3,434.4,"b19/56 c14/36 w15/39 r12/28"],[438.6,519.7,"j17/37 r14/32 c15/44 j14/40 v15/46"]],
        [1420.0,1447.3,0,[368.4,438.0,"r14/32 v17/42 w13/36 j16/46"],[442.8,518.8,"c17/35 b21/47 r15/32 w19/38"]]]},
    {id:"herbs",bounds:[363.85,519.4,1453.6,1610.5],gap:1.92,
      shops:[["HERB","SOUP","TOFU","MEND"],["TEA","RICE","MILK","FAN"]],rows:[
        [1456.0,1482.9,0,[369.1,438.0,"w17/34 r14/42 b16/51 j17/44"],[442.8,515.8,"v15/42 c18/49 j15/38 w14/34 r11/29"]],
        [1485.2,1514.0,0,[368.75,434.3,"c16/39 w15/36 j13/45 v17/48"],[438.6,517.1,"r15/31 b17/54 j13/38 c16/46 w13/37"]],
        [1516.4,1548.5,1,[368.3,429,"j21/42 b19/47 r13/32"],[433.4,517.2,"c20/41 j16/36 w16/40 v17/47"]],
        [1555.5,1580.2,-1,[368.55,429.4,"w16/39 c20/43 b17/46"],[433.85,516.3,"r18/30 j20/40 v14/45 c19/39"]],
        [1582.5,1608.0,0,[368.15,424.65,"r12/34 j14/43 c12/38 w14/48"],[429.35,515.8,"b18/52 w16/42 j17/46 v18/53 r13/35"]]]},
    {id:"mill",bounds:[363.85,494.0,1648.6,1848.4],gap:2.03,
      shops:[["WOK","KEY","SHOE","SEW"],["FAN","EGG","NOOD","RICE"]],rows:[
        [1651.0,1678.4,0,[369.15,421.7,"b15/52 w12/34 r11/31 j12/43"],[425.9,491.6,"j16/46 c15/42 v14/51 r14/31"]],
        [1680.7,1706.3,0,[368.4,421.0,"c13/36 v16/51 w13/41 r12/34"],[425.7,490.6,"j15/43 b17/58 c14/44 j13/39"]],
        [1708.6,1736.6,1,[368.8,421.9,"j16/40 c18/37 b18/49"],[426.3,492.0,"r17/31 w20/40 c21/42"]],
        [1744.0,1775.2,-1,[368.9,420.6,"r15/31 j20/43 v18/46"],[425.1,489.4,"w18/42 b24/56 c18/39"]],
        [1777.6,1806.8,0,[368.3,424.4,"w14/41 b16/56 j13/44 c13/40"],[428.6,490.95,"v17/54 r13/36 w14/48 j16/46"]],
        [1809.1,1845.8,0,[368.7,427.5,"j14/45 r12/32 c14/39 w15/43"],[431.7,491.6,"b23/58 v19/48 c16/39"]]]},
    {id:"tiles",bounds:[363.85,494.9,1852.3,2092.4],gap:1.94,
      shops:[["NOOD","TOFU","SOAP","SEW"],["BARBER","BUN","TEA","KEY"]],rows:[
        [1855.1,1883.8,0,[368.7,428.5,"v16/51 c14/40 r13/34 j15/45"],[432.8,492.3,"j16/48 w15/43 v14/45 r13/33"]],
        [1886.0,1915.6,0,[368.25,428.7,"r18/30 j19/44 j17/44"],[432.9,492.5,"w14/40 r12/37 j14/45 b17/54"]],
        [1917.75,1946.5,1,[368.9,430.5,"c20/38 b21/51 j16/44"],[434.8,492.5,"v19/47 w19/42 r16/30"]],
        [1953.5,1986.0,-1,[368.6,430.8,"b23/52 r18/32 c17/41"],[435.2,492.1,"j20/44 w16/37 b21/52"]],
        [1988.3,2015.5,0,[368.5,428.5,"j15/48 c13/40 v15/49 w14/42"],[432.95,491.45,"c15/39 r12/34 w13/46 v16/48"]],
        [2017.85,2051.3,0,[368.3,425.9,"w14/37 b16/56 j12/45 r13/35"],[430.1,493.0,"v16/52 j14/41 r14/35 c15/46"]],
        [2053.65,2089.75,0,[368.5,423.8,"j13/46 v15/53 w12/41 c13/38"],[428.15,492.3,"w15/46 b17/58 j14/48 r13/34"]]]}
  ];

  // Upper rooms straddle the same surveyed wall gap as the paved pedestrian route.
  var COVERED_ROOMS={
    well:[{id:"well-pottery-loft",lane:"4-0",z:1374.7,length:6.4,bottom:4.32,height:3.10,tint:[.57,.52,.44],mask:23}],
    herbs:[{id:"herb-stock-loft",lane:"2-1",z:1539.7,length:7.9,bottom:4.06,height:2.81,tint:[.41,.53,.45],mask:34}],
    mill:[{id:"mill-tiled-kitchen",lane:"3-0",z:1750.92,length:6.3,bottom:3.91,height:6.03,tint:[.59,.54,.43],mask:48},
      {id:"mill-caged-porch",lane:"3-0",z:1764.62,length:6.9,bottom:4.41,height:2.92,tint:[.44,.45,.42],mask:67}],
    tiles:[{id:"tile-sewing-loft",lane:"4-0",z:2004.55,length:8.1,bottom:4.39,height:3.25,tint:[.55,.41,.37],mask:91}]
  };

  // The tiled spans stop before the recessed side doors on these two alley runs.
  var SERVICE_LANES={
    herbs:{lane:"2-1",from:1546.8,name:"药材坊水表弄",walls:[
      {face:1,from:1541.82,to:1547.44,meters:1545.05,drain:1542.90,count:4,number:"31",tile:[.345,.459,.391]},
      {face:-1,from:1542.27,to:1547.24,meters:1546.42,drain:1543.35,count:2,number:"30",tile:[.523,.392,.259]}]},
    tiles:{lane:"4-0",from:2013.05,name:"瓦坊缝纫楼底巷",walls:[
      {face:1,from:2004.45,to:2014.53,meters:2010.48,drain:2007.71,count:3,number:"18",tile:[.441,.490,.439]},
      {face:-1,from:1999.68,to:2006.91,meters:2005.43,drain:2002.88,count:2,number:"17",tile:[.331,.408,.417]}]}
  };

  function point(x,z,y){return [x,y??FLOOR,z];}
  function over(points,lift){return points.map(function(p){return [p[0],p[1]+lift,p[2]];});}
  var CONNECTORS=[
    {id:"flower-passage",axis:"x",start:433.15,end:490.3,cross:1630,low:.36,high:.27,width:3.55},
    {id:"south-pavement",axis:"z",start:2089.9,end:2154.7,cross:366.1,low:.36,high:.36,width:3.75},
    {id:"mill-entry",axis:"z",start:1629.0,end:1652.5,cross:424,low:.36,high:.36,width:4.2},
    {id:"herb-entry",axis:"z",start:1607,end:1631,cross:427,low:.36,high:.36,width:4.15},
    {id:"flower-bend",axis:"x",start:424,end:433.2,cross:1630,low:.36,high:.36,width:3.55}
  ];
  function create(styles,litchiGate,cutCourts){
    var lanes=[],walks=[],spawns=[],passages=[],vendors=[],bridge,water,stoolLane,well,herbs,mill,tiles;
    function walk(id,points,people,corridor,phase){
      walks.push({id:ID+"-"+id,points:points,people:people,speed:1.09,spread:Math.min(.57,corridor*.72),corridor:corridor,phase:phase});
    }
    function passage(id,points){passages.push({id:ID+"-"+id,site:"metro/"+ID,precise:true,points:points});}
    function spawn(id,name,p,yaw,pitch){spawns.push({id:ID+"-"+id,name:NAME+" · "+name,x:p[0],y:p[1],z:p[2],yaw:yaw,pitch:pitch});}
    spawn("roofs","四坊屋顶",point(464,2136,83),-.12,-.29);
    walk("oldtown-sidewalk",[point(ROAD_EDGE,1246,.36),point(ROAD_EDGE,2149,.36)],31,.69,.55);
    walk("flower-crossover",[point(427,1606),point(427,1630,.36),point(452,1630,.33),point(490,1630,.27)],5,.91,.47);
    var plans=SECTORS.map(function(sector){
      var district=Object.assign({name:NAME},sector);
      district.id=ID+"-"+sector.id;
      var rows=Alley.parcels(district,styles),network=Alley.network(district,rows);
      network.roads.forEach(function(r){
        if(r.axis==="x"){
          r.start=ROAD_EDGE;r.end=sector.bounds[1]-.78;
        }
      });
      lanes.push(...network.roads);
      walks.push(...network.walks);
      var spine=[],east=sector.bounds[1]-1.12;
      rows.forEach(function(row,i){
        var spec=sector.rows[i],mid=(spec[3][1]+spec[4][0])/2;
        var previous=rows[i-1],next=rows[i+1],from=previous?(previous.south+row.north)/2:sector.bounds[2]+.90;
        var to=next?(row.south+next.north)/2:sector.bounds[3]-.85;
        if(spine.length&&Math.abs(spine.at(-1)[0]-mid)<.001)spine.pop();
        spine.push(point(mid,from),point(mid,to));
        if(previous?.street===1&&row.street===-1){
          walk(sector.id+"-market",[point(ROAD_EDGE+.22,from,.36),point(east,from)],11,1.12,.54);
        }
        row.lots.forEach(function(lot){
          var vendor=Alley.vendor(lot);
          if(vendor){
            vendor.id=district.id+"-"+vendor.id;
            vendors.push(vendor);
          }
        });
      });
      walk(sector.id+"-inner-lane",spine,Math.ceil((sector.bounds[3]-sector.bounds[2])/13),.89,.49);
      walk(sector.id+"-east-back",[point(east,sector.bounds[2]+2,.36),point(east,sector.bounds[3]-2,.36)],8,.67,.47);
      walk(sector.id+"-north-rim",[point(ROAD_EDGE+.25,(sector.bounds[2]+rows[0].north)*.5,.36),point(east,(sector.bounds[2]+rows[0].north)*.5,.36)],4,.60,.43);
      walk(sector.id+"-south-rim",[point(ROAD_EDGE+.25,(sector.bounds[3]+rows.at(-1).south)*.5,.36),point(east,(sector.bounds[3]+rows.at(-1).south)*.5,.36)],4,.60,.57);
      var rooms=COVERED_ROOMS[sector.id].map(function(room){
        var lane=network.roads.find(function(l){return l.id===district.id+"-side-alley-"+room.lane;});
        return Object.assign({x:lane.cross,width:lane.width},room);
      });
      var plan={sector:sector,district:district,rows:rows,lanes:network.roads,rooms:rooms};
      if((sector.id==="herbs"||sector.id==="well")&&cutCourts){
        // The four blocks share one scene owner. Keep each old building
        // and each original walk under its existing name on the map.
        plan.network=network;
        plan.parcelPrefix="metro/"+ID+"/"+sector.id+"-";
        if(sector.id==="well"){
          well=cutCourts(plan);
          well.yards=wellYards(plan);
        }else{
          herbs=cutCourts(plan);
          plan.counters=herbCounters(plan);
        }
      }
      var services=SERVICE_LANES[sector.id];
      if(services){
        var stretch=network.roads.find(function(r){return r.id===district.id+"-side-alley-"+services.lane;});
        plan.serviceLane={road:stretch,walls:services.walls};
        spawn(sector.id+"-service-lane",services.name,point(stretch.cross,services.from,2.13),0,-.075);
        passage(sector.id+"-service-lane",[point(stretch.cross,services.from,2.13),point(stretch.cross,stretch.start+1.10,2.13)]);
      }
      if(sector.id==="mill"){
        stoolLane=StoolSites.connect({district:district,rows:rows,network:network});
        // Attach the four occupied side rooms before cutting the courts.
        // Their doors and original lanes must stay on the surveyed walls.
        if(cutCourts){
          plan.network=network;
          plan.parcelPrefix="metro/"+ID+"/mill-";
          mill=cutCourts(plan);
          mill.oil=oilYards(plan);
        }
        spawns.push(...stoolLane.spawns);
        passages.push(...stoolLane.passages);
        var marketZ=(rows[2].south+rows[3].north)*.5;
        var lane=network.roads.find(function(r){return r.id===district.id+"-side-alley-3-0";});
        var bend=[point(lane.cross,marketZ),point(lane.cross-13,marketZ)];
        spawn("market","榨坊市集",point(406.3,marketZ,2.17),1.33,.028);
        spawn("side-lane","握手楼夹巷",point(lane.cross,marketZ+12,2.13),0,.06);
        var coveredWalk=[point(lane.cross,1772.4),...bend];
        spawn("covered-lane","榨坊楼底折巷",over(coveredWalk,1.76)[0],0,0);
        passage("covered-dogleg",over(coveredWalk,1.76));
        passage("alley-turn",over([point(lane.cross,marketZ+12),...bend],1.76));
        passage("mill-spine",over(spine.slice(2,-2),1.80));
        water={x:397.3,z:rows[3].north-.025};
        walk("mill-standpipe",[point(water.x-4.7,marketZ),point(water.x,marketZ),point(water.x,water.z-.98)],1,.35,.21);
        walks.at(-1).visit={mode:"wash",seconds:4.7,tap:[water.x+.07,1.10,water.z-.251,.852]};
      }
      if(sector.id==="tiles"){
        if(cutCourts){
          plan.network=network;
          plan.parcelPrefix="metro/"+ID+"/tiles-";
          tiles=cutCourts(plan);
          tiles.kilns=tileYards(plan);
        }
        var west=rows[1].lots[1],right=rows[1].lots[2];
        bridge={id:"tile-roof-bridge",x0:west.right+.14,x1:right.left-.14,y0:west.h+.84,y1:right.h+.84,
          z:west.north+4.65,tint:IRON};
        var link=[point(bridge.x0-1.25,bridge.z,bridge.y0),point(bridge.x0,bridge.z,bridge.y0),
          point(bridge.x1,bridge.z,bridge.y1),point(bridge.x1+1.30,bridge.z,bridge.y1)];
        walk("tile-roof-bridge",link,1,.31,.67);
        passage("tile-roof-bridge",over(link,1.49));
        spawn("rooftop-link","瓦屋连桥",over(link,1.61)[0],Math.PI/2,-.10);
        var south=spine.at(-1)[0],gateX=litchiGate.cross;
        walk("litchi-crossing",[point(south,2090.3),point(south,2123.4,.36),point(gateX,2123.4,.36),
          point(gateX,2155.6,.41),point(gateX,2159.5,.27),point(gateX,2180.5,.27),
          point(gateX,2183.2,.41),point(gateX,2185.4),point(gateX,2193.7)],6,.58,.52);
        plan.southApproach=[
          {id:"tile-lane-approach",axis:"z",start:2090.7,end:2125.3,cross:south,low:.36,high:.36,width:3.9},
          {id:"litchi-crossing-turn",axis:"x",start:south-.1,end:gateX+.12,cross:2123.4,low:.36,high:.36,width:3.8},
          {id:"litchi-north-sidewalk",axis:"z",start:2121.6,end:2156.15,cross:gateX,low:.36,high:.41,width:3.7},
          {id:"litchi-north-gutter",axis:"z",start:2159.35,end:2160.15,cross:gateX,low:.27,high:.27,width:3.78},
          {id:"litchi-south-gutter",axis:"z",start:2179.85,end:2180.65,cross:gateX,low:.27,high:.27,width:3.78},
          {id:"litchi-south-kerb",axis:"z",start:2182.7,end:litchiGate.start+.13,cross:gateX,low:.41,high:.3775,width:2.3}
        ];
      }
      return plan;
    });
    return Object.freeze({author:function(b,building){author(b,plans,bridge,water,litchiGate.cross,building);},
      district:{id:ID,name:NAME,regions:SECTORS.map(function(s){return s.bounds;})},
      lanes:lanes,walks:walks,vendors:vendors,passages:passages,spawns:spawns,stoolLane:stoolLane,well:well,herbs:herbs,mill:mill,tiles:tiles});
  }

  // Three worktops occupy only the deep, east-facing bays. A visitor
  // steps off the old cross street and follows the open edge of the yard.
  function herbCounters(plan){
    function counter(row,col,trade,hours,seconds){
      var prefix=plan.district.id+"-",id=prefix+trade;
      var lane=plan.lanes.find(q=>q.id===prefix+"side-alley-"+row+"-"+col);
      var cross=plan.lanes.find(q=>q.id===prefix+"cross-street-"+row);
      var bay=lane.bays[1],x=lane.cross,z=bay.from+2.10,edge=bay.right;
      if(bay.to-z<1.25||edge-x<5.35||cross.kind==="market")throw new Error("No worktop clearance: "+id);
      var path=[point(x+.62,lane.start),point(x+.66,bay.from-.32),point(x+.93,bay.from+.71),point(x+2.65,z)];
      var slot={id:id+"/guest",pose:point(edge-1.17,z),yaw:Math.PI/2,mode:"buy",seconds,covered:true,
        inbound:path,outbound:path.slice().reverse()};
      return {id,facilityId:"metro/"+ID+"/"+id,herbJob:trade,counter:true,hours,
        capacity:1,group:id,groupCapacity:1,slots:[slot],gate:{route:cross.id,pose:point(x,cross.cross),radius:1.10,
          accepts:p=>!p.profile.child&&!p.profile.wardrobeGear?.carry}};
    }
    return [counter(1,4,"orange",[385,1080],8.6),counter(2,3,"rind",[435,1035],10.4),counter(4,1,"tea",[635,1275],9.6)];
  }
  var ORANGE=[.95,.40,.08],RIND=[.67,.26,.09],BAMBOO=[.69,.48,.25],JADE=[.18,.43,.35],PAPER=[.91,.79,.55];
  function herbCounter(b,anchor){
    var {id,herbJob:job}=anchor,[x,,z]=anchor.slots[0].pose;
    var wood={material:26,wx:.18,wy:.23},steel={material:21},cloth={material:13},peel=job==="orange",tea=job==="tea";
    var strip=peel?JADE:tea?RIND:BAMBOO;
    // The plank runs from 45 cm in front of the worker to the masonry.
    b.part(id,x+.81,1.212,z,.74,.086,2.25,BAMBOO,wood);
    for(var end of [-1,1]){
      b.part(id+"-leg-"+end,x+.55,.774,z+end*.99,.106,.81,.10,strip,wood);
      b.beam(id+"-knee-"+end,[x+.51,1.19,z+end*.99],[x+1.19,.705,z+end*.99],.062,IRON,steel);
      b.part(id+"-upright-"+end,x+1.13,2.13,z+end*1.03,.11,1.82,.076,strip,wood);
    }
    b.part(id+"-shelf",x+.97,2.36,z,.42,.057,2.18,BAMBOO,wood);
    b.part(id+"-shade",x+.61,3.04,z,1.16,.12,2.46,strip,{material:22,wx:.16,wy:.11});
    b.part(id+"-glow",x+.48,2.968,z,.16,.047,1.32,[1,.74,.42],{material:6,emission:1.66,parameter:4,solid:false});
    for(var i=0;i<3;i++){
      var at=z+(i-1)*.58;
      b.cylinder(id+"-jar-"+i,x+.943,2.584,at,.16,.40,.16,i===1?PAPER:strip,steel);
      b.cylinder(id+"-lid-"+i,x+.943,2.80,at,.17,.043,.17,IRON,steel);
      b.part(id+"-ticket-"+i,x+.78,2.61,at,.015,.19,.096,i===1?RIND:PAPER,cloth);
    }
    if(tea){
      b.cylinder(id+"-stove",x+.84,1.356,z+.72,.218,.202,.218,IRON,steel);
      b.cylinder(id+"-pot",x+.84,1.611,z+.72,.186,.323,.186,JADE,steel);
      b.cylinder(id+"-pot-lid",x+.84,1.785,z+.72,.194,.034,.194,BAMBOO,wood);
      b.beam(id+"-spout",[x+.84,1.61,z+.64],[x+.81,1.73,z+.39],.066,JADE,steel);
      for(var i=0;i<4;i++)b.part(id+"-brick-"+i,x+.837,1.312+i*.114,z-.743,.38,.114,.51,i%2?PAPER:RIND,cloth);
    }else{
      for(var side of [-1,1]){
        var middle=z+side*.66;
        b.cylinder(id+"-basket-"+side,x+.802,1.30,middle,.298,.092,.298,BAMBOO,wood);
        b.cylinder(id+"-weave-"+side,x+.802,1.347,middle,.271,.012,.271,[.41,.29,.15],wood);
        for(var k=0;k<7;k++){
          var a=k*Math.PI/3,r=k?.167:0,dx=r*Math.cos(a),dz=r*Math.sin(a);
          b.ball(id+"-fruit-"+side+"-"+k,x+.802+dx,peel?1.42:1.37,middle+dz,.078,peel?.076:.021,.078,
            peel?ORANGE:k%2?RIND:BAMBOO,cloth);
        }
      }
      if(!peel){
        b.part(id+"-rack",x+.995,2.04,z,.39,.066,2.13,BAMBOO,wood);
        for(var k=0;k<5;k++)b.part(id+"-ribbon-"+k,x+.84,1.88,z+(k-2)*.36,.037,.35,.152,k%2?ORANGE:RIND,
          {material:13,pitch:k%2?.15:-.16});
      }
    }
  }

  // The worker's hands and the item share one pose. Keep the cup or
  // peel at rest on the worktop during the turn to face it and on exit.
  function herbWork(p,pose,mode,b,events,audio,distance,still){
    var trip=p.activityTrip;
    if(trip.phase!=="dwell"||mode!==trip.slot.mode||p.eventOwned||p.blocked)return false;
    var {anchor,slot,seconds}=trip,[x,,z]=slot.pose;
    var orange=anchor.herbJob==="orange",tea=anchor.herbJob==="tea";
    var title=orange?"剥橘巷":tea?"茶砖弄":"晒皮埕";
    var label=orange?"「果肉留给娃，皮送去晒皮埕。」":tea?"「那股柑香，是北边剥橘巷来的。」":"「白瓤朝上晒，别把皮压折了。」";
    var reach=Math.max(0,Math.min(1,(seconds-.45)/.65,(slot.seconds-seconds)/.65));
    var phase=still?.5:.5-.5*Math.cos(seconds*(tea?1.75:3.4));
    // The tabletop is fixed. Raise the rim to the current visitor's lip,
    // while the thin piece of rind starts flush with the same board.
    var lift=reach*phase,scale=p.profile.height/1.77;
    var h=tea?1.345+lift*(pose.y+1.576*scale-.09-1.345):(orange?1.333:1.283)+lift*.24;
    var forward=tea?.56+lift*(.078+.094*scale-.56):.56-lift*.13;
    var shift=orange?.08*phase:tea?.02:.15*(2*phase-1);
    pose.handTargets=[[-.26,1.39-pose.y,.47],[shift+.086,h-pose.y,forward]];
    pose.lookPitch=.21-(tea?.21:.13)*lift;
    if(distance>18)return true;
    b.site(anchor.id,title,x,z,"",function(){
      if(tea){
        b.cylinder("cup",forward,h,-shift,.078,.18,.078,PAPER,{material:21,solid:false});
        b.cylinder("tea",forward,h+.088,-shift,.066,.009,.066,RIND,{solid:false});
      }else{
        b.ball("peel",forward,h,-shift,.072,orange?.078:.028,.084,ORANGE,{material:13,solid:false});
        if(orange)b.part("strip",forward,h-.028-.031*lift,-shift+.088,.06,.094+.066*lift,.018,PAPER,{pitch:-.33,solid:false});
        else b.ball("pith",forward,h+.02,-shift,.061,.012,.077,PAPER,{material:13,solid:false});
      }
    });
    if(seconds>.65&&seconds<3.6){
      events.push({id:anchor.id,kind:"street-life",phase:"shop-chat",speaker:p.id,label,x,y:pose.y+1.4,z,range:5.5});
      audio.push({id:p.id,kind:"voice",x,y:pose.y+1.36,z,gain:.18,radius:7,pitch:p.profile.elder?.85:1});
    }
    if(seconds>1)audio.push({id:anchor.id+"-"+p.id,kind:tea?"neon-cup":"paper-rustle",x:x+.53,y:1.42,z,
      radius:7,gain:.17,oneShot:true,event:Math.floor(seconds/(tea?3.59:1.85)),pitch:tea?.78:1});
    return true;
  }

  // The sesame yards face the three cross streets, never the occupied
  // market. Leave the turning space clear between the workers and the jamb.
  function oilYards(plan){
    function yard(row,oilJob,name,hours,seconds){
      var prefix=plan.district.id+"-",id=prefix+oilJob;
      var lane=plan.lanes.find(q=>q.id===prefix+"side-alley-"+row+"-4");
      var cross=plan.lanes.find(q=>q.id===prefix+"cross-street-"+row);
      var bay=lane.bays[1],x=lane.cross,z=bay.from+2.64;
      if(bay.to-z<1.58||bay.right-x<5.90||cross.kind==="market")throw new Error("No oil yard: "+id);
      var path=[point(x+.58,lane.start),point(x+.68,bay.from-.21),point(x+1.08,bay.from+.76),
        point(x+2.54,z-.45),point(x+3.29,z)];
      var slot={id:id+"/hand",pose:point(bay.right-1.29,z),yaw:Math.PI/2,mode:"buy",seconds,covered:true,
        inbound:path,outbound:path.slice().reverse()};
      return {id,name,oilJob,counter:true,facilityId:"metro/"+ID+"/"+id,hours,group:id,groupCapacity:1,
        capacity:1,slots:[slot],gate:{route:cross.id,pose:point(x,cross.cross),radius:1.10,
          accepts:p=>!p.profile.child&&!p.profile.wardrobeGear?.carry}};
    }
    return [yard(1,"sieve","筛麻埕",[390,930],8.4),yard(4,"press","木榨里",[480,1110],10.8),
      yard(5,"bottle","装瓶弄",[585,1230],9.4)];
  }
  var WAX=[.93,.56,.12],SEED=[.18,.14,.12],BEAM=[.43,.25,.13],LACQUER=[.62,.15,.11];
  var GRAIN={material:26,wx:.14,wy:.31},METAL={material:21},TARP={material:13};
  function oilBench(b,anchor){
    var {id,oilJob:job}=anchor,[x,,z]=anchor.slots[0].pose;
    var color=job==="press"?LACQUER:job==="sieve"?BAMBOO:JADE;
    b.part(id,x+.864,1.05,z,.87,.10,2.68,BEAM,GRAIN);
    for(var side of [-1,1]){
      var at=z+side*1.16;
      b.part(id+"-foot-"+side,x+.56,.69,at,.12,.63,.14,BEAM,GRAIN);
      b.part(id+"-post-"+side,x+1.23,1.67,at,.14,2.59,.13,BEAM,GRAIN);
      b.beam(id+"-brace-"+side,[x+.56,.61,at],[x+1.21,1.02,at],.08,BAMBOO,GRAIN);
      b.beam(id+"-strut-"+side,[x+1.22,2.27,at],[x+.22,2.94,at],.075,IRON,METAL);
    }
    b.part(id+"-shed",x+.54,2.99,z,1.52,.13,2.89,color,{material:22,wx:.15,wy:.12});
    b.part(id+"-valance",x-.19,2.81,z,.046,.26,2.86,color,TARP);
    b.part(id+"-tube",x+.59,2.9,z,.094,.054,1.44,[1,.78,.48],{material:6,emission:1.78,parameter:3.7,solid:false});
    b.part(id+"-shelf",x+1.06,2.20,z,.48,.068,2.51,BEAM,GRAIN);
    // The offcuts still carry the red and green press marks.
    for(var i=0;i<4;i++){
      var at=z+(i-1.5)*.49;
      b.cylinder(id+"-tin-"+i,x+1.036,2.43,at,.183,.393,.183,i%2?color:IRON,METAL);
      b.cylinder(id+"-lid-"+i,x+1.036,2.642,at,.188,.037,.188,PAPER,METAL);
      b.part(id+"-seal-"+i,x+.852,2.47,at,.018,.17,.086,i%2?PAPER:color,TARP);
    }
    if(job==="sieve"){
      for(var side of [-1,1]){
        var at=z+side*.91;
        b.cylinder(id+"-bushel-"+side,x+.85,1.22,at,.33,.24,.33,BAMBOO,GRAIN);
        b.ball(id+"-seed-"+side,x+.85,1.323,at,.286,.048,.286,side>0?SEED:PAPER,TARP);
      }
      b.cylinder(id+"-basin",x+.75,1.163,z,.31,.126,.39,JADE,METAL);
      b.cylinder(id+"-screen",x+.75,1.229,z,.27,.011,.35,SEED,{material:22,wx:.032,wy:.032});
    }else if(job==="press"){
      // Twin posts carry the gearbox above the stack of press cakes.
      for(var side of [-1,1]){
        b.part(id+"-jaw-"+side,x+.89,1.531,z+side*.461,.30,.87,.136,BAMBOO,GRAIN);
        b.part(id+"-band-"+side,x+.89,1.28,z+side*.461,.33,.076,.16,IRON,METAL);
      }
      b.part(id+"-yoke",x+.89,1.975,z,.39,.145,1.228,BEAM,GRAIN);
      for(var i=0;i<5;i++)b.cylinder(id+"-cake-"+i,x+.897,1.134+i*.066,z,.307,.066,.312,i%2?BAMBOO:SEED,GRAIN);
      b.cylinder(id+"-plate",x+.897,1.476,z,.338,.097,.325,IRON,METAL);
      b.cylinder(id+"-shaft",x+.897,1.72,z,.092,.418,.092,BEAM,GRAIN);
      b.cylinder(id+"-drive",x+.883,1.705,z,.16,.269,.156,IRON,METAL);
      b.beam(id+"-hub",[x+.461,1.705,z],[x+.89,1.705,z],.094,IRON,METAL);
      b.cylinder(id+"-catch",x+.807,1.17,z+.893,.226,.14,.228,JADE,METAL);
      b.cylinder(id+"-oil",x+.807,1.24,z+.893,.197,.011,.204,WAX,METAL);
      b.beam(id+"-channel",[x+.867,1.319,z+.291],[x+.808,1.273,z+.764],.052,BAMBOO,GRAIN);
    }else{
      b.part(id+"-stand",x+1.051,1.23,z,.449,.26,1.24,BEAM,GRAIN);
      b.cylinder(id+"-vat",x+1.012,1.722,z,.268,.731,.542,JADE,METAL);
      b.cylinder(id+"-rim",x+1.012,2.086,z,.28,.067,.557,IRON,METAL);
      b.beam(id+"-tap",[x+.52,1.598,z],[x+.819,1.598,z],.048,IRON,METAL);
      b.cylinder(id+"-spout",x+.52,1.56,z,.03,.125,.03,IRON,METAL);
      for(var i=0;i<6;i++){
        var at=z+(i%3-1)*.207+(i<3?-.92:.92);
        b.cylinder(id+"-bottle-"+i,x+.796,1.25,at,.085,.30,.085,i<3?WAX:JADE,METAL);
        b.cylinder(id+"-neck-"+i,x+.796,1.446,at,.037,.094,.037,IRON,METAL);
        if(i<3)b.cylinder(id+"-cork-"+i,x+.796,1.504,at,.044,.024,.044,LACQUER,GRAIN);
      }
    }
  }
  // In the last row two trolleys arrive from the cross street and two
  // from the south rim. Each rests on both wheels and a folding prop.
  function oilTrolleys(b,plan){
    for(var col of [0,1,2,5]){
      var lane=plan.lanes.find(q=>q.id===plan.district.id+"-side-alley-5-"+col);
      var side=lane.bays[4].left>lane.cross?1:-1,bay=lane.bays.at(side>0?1:-2);
      var x=(side>0?bay.right:bay.left)-side*1.13,z=(bay.from+bay.to)/2;
      var id="oil-trolley-"+col,paint=side>0?JADE:LACQUER;
      b.part(id,x,.919,z,1.06,.108,1.82,paint,GRAIN);
      b.part(id+"-prop",x,.626,z+side*.758,.092,.50,.096,IRON,METAL);
      b.part(id+"-axle-box",x,.758,z-side*.346,.93,.256,.165,BEAM,GRAIN);
      b.beam(id+"-axle",[x-.66,.64,z-side*.346],[x+.66,.64,z-side*.346],.083,IRON,METAL);
      for(var end of [-1,1]){
        var cx=x+end*.59,cz=z-side*.346;
        b.cylinder(id+"-wheel-"+end,cx,.641,cz,.265,.109,.265,SEED,{material:13,roll:Math.PI/2});
        b.cylinder(id+"-hub-"+end,cx+end*.056,.641,cz,.162,.035,.162,BAMBOO,{material:21,roll:Math.PI/2});
        b.beam(id+"-shaft-"+end,[x+end*.43,.89,z+side*.46],[x+end*.38,1.27,z+side*1.64],.052,BEAM,GRAIN);
      }
      for(var i=0;i<3;i++){
        var at=z+(i-1)*.533;
        if(side>0){
          b.ball(id+"-sack-"+i,x,1.179,at,.468,.206,.274,i===1?PAPER:CANVAS,TARP);
          b.part(id+"-ties-"+i,x,1.378,at,.098,.033,.24,paint,TARP);
        }else{
          b.part(id+"-crate-"+i,x,1.12,at,.842,.295,.48,BEAM,GRAIN);
          for(var j=0;j<4;j++)b.cylinder(id+"-return-"+i+"-"+j,x+(j-1.5)*.19,1.381,at,.065,.23,.065,JADE,METAL);
        }
      }
    }
  }

  // Each visitor faces east. Use the same world offsets for the tool
  // and both wrist targets so the hand stays on the rim or crank.
  function oilWork(p,pose,mode,b,events,audio,distance,still,news){
    var trip=p.activityTrip;
    if(trip.phase!=="dwell"||mode!==trip.slot.mode||p.eventOwned||p.blocked)return false;
    var {anchor,slot,seconds}=trip,[x,,z]=slot.pose;
    var sieve=anchor.oilJob==="sieve",press=anchor.oilJob==="press";
    var stroke=still?0:Math.sin(seconds*(sieve?6.4:2.65));
    var progress=still?.5:seconds/slot.seconds;
    var lift=Math.max(0,Math.min(1,(progress-.73)*6));
    var turn=stroke*.89,dy=.231*Math.sin(turn),dz=.231*Math.cos(turn);
    var u=sieve?.514:press?.408:.52-Math.min(1,lift*2)*.202;
    var v=sieve?1.362+stroke*stroke*.029:press?1.705:1.233+Math.max(0,lift*2-1)*.282;
    var w=sieve?stroke*.094:0;
    if(press)pose.handTargets=[[-dz,v-dy-pose.y,u],[dz,v+dy-pose.y,u]];
    else{
      var grip=sieve?.236:.078;
      pose.handTargets=[[-grip-w,v-pose.y,u],[grip-w,v-pose.y,u]];
    }
    pose.lookPitch=press?.1:.26-lift*.14;
    if(distance>18)return true;
    var wood={material:26,solid:false},steel={material:21,solid:false};
    b.site(anchor.id,anchor.name,x,z,"",function(){
      if(sieve){
        b.cylinder("rim",u,v,w,.208,.068,.236,BAMBOO,wood);
        b.cylinder("sesame",u,v+.035,w,.192,.014,.219,PAPER,wood);
        for(var i=0;i<7;i++)b.ball("speck-"+i,u+Math.sin(i*4)*.097,v+.044,w+(i-3)*.045,.014,.007,.018,SEED,wood);
      }else if(press){
        b.beam("bar",[.466,v-dy,dz],[.466,v+dy,-dz],.049,BEAM,wood);
        for(var end of [-1,1])
          b.beam("grip-"+end,[.337,v+dy*end,-dz*end],[.479,v+dy*end,-dz*end],.051,LACQUER,wood);
      }else{
        b.cylinder("flask",u,v,0,.078,.236,.078,JADE,steel);
        b.cylinder("neck",u,v+.159,0,.039,.084,.039,IRON,steel);
        var height=.012+Math.min(1,progress/.73)*.197;
        b.cylinder("measure",u,v-.111+height/2,0,.079,height,.079,WAX,steel);
        if(progress>.08&&progress<.73)b.cylinder("stream",u,1.466,0,.013,.068,.013,WAX,steel);
      }
    });
    if(seconds>.64&&seconds<3.78){
      var label=sieve?"「扁的留给自家，圆的送木榨里。」":press?"「听这木头响，一会儿就能接头道油了。」":news||"「这只老醋瓶，装过三年的芝麻油啦。」";
      events.push({id:anchor.id,kind:"street-life",phase:"shop-chat",speaker:p.id,label,x,y:pose.y+1.4,z,range:5.5});
      audio.push({id:p.id,kind:"voice",x,y:pose.y+1.36,z,gain:.18,radius:7,pitch:p.profile.elder?.85:1});
    }
    if(sieve||press||progress>.08&&progress<.73)audio.push({id:anchor.id+"-"+p.id,
      kind:sieve?"feed-rattle":press?"apiary-crank":"apiary-pour",x:x+u,y:v,z:z+w,
      gain:.19,radius:7,oneShot:sieve,event:Math.floor(seconds/1.96),pitch:press?.72:1});
    return true;
  }

  // Roll the clay flat, dip the curved blank and listen
  // for the high ring of finished green tile. The three east walls have
  // enough depth for a bench and an occupied apron outside the lane.
  function tileYards(plan){
    function yard(row,col,tileJob,name,hours,seconds){
      var prefix=plan.district.id+"-",id=prefix+tileJob;
      var lane=plan.lanes.find(q=>q.id===prefix+"side-alley-"+row+"-"+col);
      var cross=plan.lanes.find(q=>q.id===prefix+"cross-street-"+row);
      var bay=lane.bays[1],x=lane.cross,z=bay.from+2.56;
      if(bay.to-z<1.58||bay.right-x<5.94||cross.kind==="market")throw new Error("No tile yard: "+id);
      var path=[point(x+.62,lane.start),point(x+.68,bay.from-.25),point(x+1.08,bay.from+.73),
        point(x+2.57,z-.41),point(x+3.28,z)];
      var slot={id:id+"/maker",pose:point(bay.right-1.32,z),yaw:Math.PI/2,mode:"buy",seconds,covered:true,
        inbound:path,outbound:path.slice().reverse()};
      return {id,name,tileJob,counter:true,facilityId:"metro/"+ID+"/"+id,hours,group:id,groupCapacity:1,
        capacity:1,slots:[slot],gate:{route:cross.id,pose:point(x,cross.cross),radius:1.10,
          accepts:p=>!p.profile.child&&!p.profile.wardrobeGear?.carry}};
    }
    return [yard(4,2,"form","卷瓦巷",[405,990],9.6),yard(5,4,"glaze","蘸釉埕",[500,1090],10.2),
      yard(6,5,"chime","听瓦里",[610,1215],8.4)];
  }
  var CLAY=[.68,.31,.17],GLAZE=[.10,.52,.48],SLATE=[.13,.24,.30];
  // The clay edges reach 69 mm below centre. The middle and the
  // two pitched leaves overlap slightly along the entire seam.
  function barrelTile(b,id,x,y,z,tint,solid){
    var finish={material:solid?23:21,wx:.27,wy:.15,solid};
    b.part(id,x,y,z,.348,.026,.116,tint,finish);
    for(var side of [-1,1])b.part(id+"-edge-"+side,x,y-.029,z+side*.096,.348,.026,.108,tint,
      {...finish,pitch:side*.57});
  }
  function tileBench(b,anchor){
    var {id,tileJob:job}=anchor,[x,,z]=anchor.slots[0].pose;
    var paint=job==="form"?CLAY:job==="glaze"?GLAZE:SLATE;
    b.part(id,x+.89,1.166,z,.83,.092,2.64,BEAM,GRAIN);
    for(var side of [-1,1]){
      var at=z+side*1.17;
      b.part(id+"-post-"+side,x+1.244,1.62,at,.125,2.51,.13,BEAM,GRAIN);
      b.part(id+"-foot-"+side,x+.56,.76,at,.105,.77,.118,BEAM,GRAIN);
      b.beam(id+"-brace-"+side,[x+.56,.61,at],[x+1.24,1.14,at],.076,BAMBOO,GRAIN);
      b.beam(id+"-tie-"+side,[x+1.241,2.36,at],[x+.087,2.79,at],.059,IRON,METAL);
    }
    b.part(id+"-hood",x+.595,2.842,z,1.44,.116,2.91,paint,{material:22,wx:.17,wy:.14});
    b.part(id+"-tube",x+.43,2.758,z,.099,.058,1.14,[1,.77,.46],{material:6,emission:1.83,parameter:3.3,solid:false});
    b.part(id+"-drying-rack",x+1.034,2.036,z,.55,.072,2.54,BAMBOO,GRAIN);
    for(var i=0;i<6;i++)barrelTile(b,id+"-sample-"+i,x+1.015,2.14,z+(i-2.5)*.35,
      i===2?PAPER:paint,true);
    if(job==="form"){
      b.part(id+"-forming-board",x+.836,1.241,z,.742,.058,.76,BAMBOO,GRAIN);
      for(var i=0;i<5;i++)b.part(id+"-clay-"+i,x+.844,1.254+.084*i,z+.793,.47,.084,.36,CLAY,
        {material:23,wx:.27,wy:.22,yaw:i*.046});
      b.cylinder(id+"-drum",x+.84,1.334,z-.775,.228,.244,.305,BEAM,GRAIN);
      b.cylinder(id+"-sand",x+.84,1.455,z-.775,.21,.011,.288,PAPER,TARP);
    }else if(job==="glaze"){
      // A shallow stoneware trough, open at the top for the visitor.
      b.part(id+"-trough",x+.765,1.231,z,.597,.038,.68,SLATE,METAL);
      for(var side of [-1,1]){
        b.part(id+"-lip-"+side,x+.765,1.314,z+side*.32,.597,.14,.04,SLATE,METAL);
        b.part(id+"-end-"+side,x+.765+side*.28,1.314,z,.037,.14,.608,SLATE,METAL);
        b.cylinder(id+"-jar-"+side,x+.89,1.393,z+side*.81,.214,.362,.214,side>0?PAPER:GLAZE,METAL);
        b.cylinder(id+"-stopper-"+side,x+.89,1.613,z+side*.81,.12,.081,.12,BEAM,GRAIN);
      }
      b.part(id+"-pool",x+.765,1.302,z,.524,.105,.604,GLAZE,METAL);
    }else{
      b.part(id+"-felt",x+.744,1.23,z,.53,.036,.89,SLATE,TARP);
      for(var side of [-1,1]){
        for(var i=0;i<3;i++)barrelTile(b,id+"-tested-"+side+"-"+i,x+.896,1.28+.030*i,z+side*.828,
          side>0?GLAZE:SLATE,true);
      }
    }
  }
  function tileWork(p,pose,mode,b,events,audio,distance,still){
    var trip=p.activityTrip;
    if(trip.phase!=="dwell"||mode!==trip.slot.mode||p.eventOwned||p.blocked)return false;
    var {anchor,slot,seconds}=trip,[x,,z]=slot.pose;
    var form=anchor.tileJob==="form",glaze=anchor.tileJob==="glaze";
    var period=form?1.6:glaze?3.4:1.4,phase=seconds/period;
    var lift=still?.65:.5+.5*Math.cos(phase*2*Math.PI);
    var u=form?.508+.127*lift:glaze?.694:.408;
    var y=form?1.381:glaze?1.319+.31*lift:1.557;
    // Convert each actual grip to the actor's frame during the last
    // turn to the table. Local right points north when facing east.
    function hand(a,h,c){
      var dx=x+a-pose.x,dz=z+c-pose.z,s=Math.sin(pose.yaw),k=Math.cos(pose.yaw);
      return [dx*k-dz*s,h-pose.y,dx*s+dz*k];
    }
    var tap=y+.067+lift*.185;
    pose.handTargets=form?[hand(u,y,.237),hand(u,y,-.237)]:glaze?
      [hand(u-.112,y-.044,.131),hand(u-.112,y-.044,-.131)]:[hand(u,y-.043,.132),hand(.338,tap,-.232)];
    pose.inspect=form?.30+.08*lift:glaze?.37-.17*lift:0;
    pose.lookPitch=form?.34:glaze?.33-lift*.17:.16;
    if(distance>18)return true;
    var wood={material:26,solid:false};
    b.site(anchor.id,anchor.name,x,z,"",function(){
      if(form){
        b.part("blank",.682,1.291,0,.402,.042,.32,CLAY,{material:23,solid:false});
        b.beam("roller",[u,y,-.183],[u,y,.183],.138,BAMBOO,wood);
        for(var side of [-1,1])b.beam("grip-"+side,[u,y,.17*side],[u,y,.304*side],.042,BEAM,wood);
      }else if(glaze){
        var coated=still||phase>.46;
        barrelTile(b,"blank",u,y,0,coated?GLAZE:CLAY,false);
        if(!still&&phase%1>.6&&phase%1<.88){
          var gap=y-.069-1.354;
          if(gap>0)for(var side of [-1,1])
            b.cylinder("drip-"+side,u+.03*side,1.354+gap*.5,.139*side,.008,gap,.008,GLAZE,{material:21,solid:false});
        }
      }else{
        barrelTile(b,"bell",u,y,0,GLAZE,false);
        b.beam("handle",[.311,tap,-.306],[.408,tap,-.04],.034,BEAM,wood);
        b.cylinder("knocker",.408,tap,-.04,.049,.108,.049,BAMBOO,wood);
      }
    });
    if(seconds>.65&&seconds<3.74){
      var label=form?"「留个弧，雨水就不往缝纫楼里跑了。」":glaze?"「老瓦晒浅了。新补的也蘸浅一点。」":"「听，叮的一声。这片留给连桥那头。」";
      events.push({id:anchor.id,kind:"street-life",phase:"shop-chat",speaker:p.id,label,x,y:pose.y+1.4,z,range:5.5});
      audio.push({id:p.id,kind:"voice",x,y:pose.y+1.36,z,gain:.18,radius:7,pitch:p.profile.elder?.85:1});
    }
    if(glaze?Math.abs(phase%1-.5)<.2:phase%1>=.5&&phase%1<.73)audio.push({id:anchor.id+"-"+p.id,
      kind:form?"trail-stamp":glaze?"apiary-pour":"neon-cup",x:x+u,y,z,gain:.18,radius:7,
      oneShot:!glaze,event:Math.floor(phase),pitch:form?.78:glaze?.94:1.25});
    return true;
  }

  // The rope maker supplies the old well, the cooper fixes its bucket
  // and a third neighbour tests the new hoop by raising it from the water.
  function wellYards(plan){
    function station(row,wellJob,name,hours,seconds){
      var prefix=plan.district.id+"-",id=prefix+wellJob;
      var lane=plan.lanes.find(l=>l.id===prefix+"side-alley-"+row+"-4");
      var street=plan.lanes.find(l=>l.id===prefix+"cross-street-"+row);
      var bay=lane.bays[1],x=lane.cross,z=bay.from+2.62;
      if(bay.to-z<1.6||bay.right-x<6.2||street.kind==="market")throw new Error("No well recess: "+id);
      var approach=[point(x+.55,lane.start),point(x+.61,bay.from-.25),point(x+1.08,bay.from+.75),
        point(x+2.75,z-.32),point(x+3.35,z)];
      var slot={id:id+"/worker",pose:point(bay.right-1.36,z),yaw:Math.PI/2,mode:"buy",seconds,
        covered:true,inbound:approach,outbound:approach.slice().reverse()};
      return {id,name,wellJob,hours,counter:true,facilityId:"metro/"+ID+"/"+id,group:id,groupCapacity:1,
        capacity:1,slots:[slot],gate:{route:street.id,pose:point(x,street.cross),radius:1.10,
          accepts:p=>!p.profile.child&&!p.profile.wardrobeGear?.carry}};
    }
    return [station(1,"cord","麻绳弄",[380,1100],9.6),station(5,"hoop","箍桶埕",[450,1080],9.6),
      station(6,"windlass","辘轳里",[345,1245],10.8)];
  }
  var HEMP=[.83,.61,.34],WET=[.13,.45,.47],AXIS=1.735,DRUM=.09;
  function wellYard(b,anchor){
    var {id,wellJob:job}=anchor,[x,,z]=anchor.slots[0].pose;
    var cord=job==="cord",draw=job==="windlass",paint=draw?JADE:cord?RIND:SLATE;
    for(var side of [-1,1]){
      var at=z+1.15*side;
      b.part(id+"-post-"+side,x+1.271,1.585,at,.124,2.42,.136,BEAM,GRAIN);
      b.beam(id+"-prop-"+side,[x+1.253,2.26,at],[x+.14,2.81,at],.075,BAMBOO,GRAIN);
    }
    b.part(id+"-canopy",x+.58,2.84,z,1.50,.118,2.75,paint,{material:22,wx:.19,wy:.15});
    b.part(id+"-lamp",x+.34,2.748,z,.124,.073,1.02,[1,.76,.43],{material:6,emission:1.5,parameter:3.8,solid:false});
    if(draw){
      // A real hollow ring with a wet bottom. The bucket passes between
      // the bearings. Its line is tangent to the wrapped wooden drum.
      b.cylinder(id,x+.87,.462,z-.06,.385,.174,.385,CONCRETE,{material:24});
      b.cylinder(id+"-water",x+.87,.665,z-.06,.317,.236,.317,WET,{material:21,solid:false});
      for(var i=0;i<12;i++){
        var angle=i*Math.PI/6;
        b.part(id+"-stone-"+i,x+.87+.343*Math.sin(angle),.82,z-.06+.343*Math.cos(angle),
          .205,.545,.086,i%3?CONCRETE:SLATE,{material:24,yaw:angle,wx:.29,wy:.26});
      }
      for(var side of [-1,1])b.part(id+"-bearing-"+side,x+.87+side*.329,1.458,z-.15,
        .107,.755,.122,BEAM,GRAIN);
      b.beam(id+"-axle",[x+.487,AXIS,z-.15],[x+1.275,AXIS,z-.15],.074,IRON,METAL);
      b.beam(id+"-drum",[x+.713,AXIS,z-.15],[x+1.027,AXIS,z-.15],DRUM*2,HEMP,GRAIN);
      b.beam(id+"-rest",[x+.54,1.558,z-.104],[x+.54,1.558,z+.27],.063,BEAM,GRAIN);
      b.beam(id+"-grip",[x+.47,1.558,z+.188],[x+.56,1.558,z+.188],.044,JADE,METAL);
      for(var side of [-1,1]){
        b.cylinder(id+"-jar-"+side,x+.88,.62,z+side*1.014,.238,.486,.23,side===1?GLAZE:CLAY,METAL);
        b.cylinder(id+"-neck-"+side,x+.88,.906,z+side*1.014,.14,.105,.14,SLATE,METAL);
      }
      return;
    }
    b.part(id,x+.902,1.127,z,.834,.096,2.48,BEAM,GRAIN);
    for(var side of [-1,1]){
      b.part(id+"-leg-"+side,x+.555,.76,z+side*1.09,.115,.77,.112,BEAM,GRAIN);
      var at=z+side*.735;
      if(cord){
        b.cylinder(id+"-spindle-"+side,x+.813,1.442,at,.058,.538,.058,BEAM,GRAIN);
        for(var j=0;j<6;j++)b.cylinder(id+"-coil-"+side+"-"+j,x+.813,1.214+.069*j,at,
          .196,.073,.196,side<0?LACQUER:j%2?BAMBOO:HEMP,TARP);
      }else{
        for(var i=0;i<4;i++)b.part(id+"-stave-"+side+"-"+i,x+.827,1.206+i*.062,at,
          .521,.062,.294,i%2?BAMBOO:BEAM,GRAIN);
      }
    }
    if(cord){
      b.part(id+"-peg",x+1.16,1.427,z,.099,.51,.104,BEAM,GRAIN);
      b.beam(id+"-pin",[x+.945,1.522,z],[x+1.13,1.522,z],.062,IRON,METAL);
    }else{
      b.cylinder(id+"-pail",x+.64,1.338,z,.179,.326,.179,BAMBOO,GRAIN);
      for(var i=0;i<2;i++)b.cylinder(id+"-hoop-"+i,x+.64,1.204+i*.29,z,.193,.045,.193,IRON,METAL);
      b.cylinder(id+"-inside",x+.64,1.517,z,.157,.009,.157,SEED,GRAIN);
    }
  }

  // Both the crank and the winding line run through one full turn per
  // lift. One circumference of the drum is the pail's vertical travel.
  function winch(seconds,still){
    var turn=still?.83:.5-.5*Math.cos(seconds*Math.PI*2/5.4),a=turn*Math.PI*2;
    return {y:AXIS+.145*Math.sin(a),z:-.15+.145*Math.cos(a),bottom:.572+DRUM*a};
  }
  function drawWindlass(b,camera,visits,still){
    var anchor=visits.index.anchors.get(ID+"-well-windlass");
    var slot=anchor.slots[0],[x,y,z]=slot.pose;
    if(Math.hypot(x-camera[0],y-camera[1],z-camera[2])>36)return;
    var worker=visits.active.get(visits.reserved.get(slot.id));
    var turning=worker&&visits.match(worker)?.slot===slot;
    var rig=turning?winch(worker.activityTrip.seconds,still):winch(0,false);
    var base=rig.bottom,top=base+.368,wood={material:26,solid:false},iron={material:21,solid:false};
    b.site(anchor.id,anchor.name,x,z,"",function(){
      b.beam("hub",[.429,AXIS,-.15],[.50,AXIS,-.15],.065,IRON,iron);
      b.beam("arm",[.43,AXIS,-.15],[.43,rig.y,rig.z],.048,IRON,iron);
      b.beam("handle",[.286,rig.y,rig.z],[.448,rig.y,rig.z],.048,BAMBOO,wood);
      b.beam("line",[.87,AXIS,-.06],[.87,top,-.06],.022,HEMP,wood);
      b.cylinder("pail",.87,base+.122,-.06,.135,.244,.135,BAMBOO,wood);
      b.cylinder("water",.87,base+.246,-.06,.119,.008,.119,WET,iron);
      for(var side of [-1,1]){
        b.cylinder("hoop-"+side,.87,base+.122+side*.092,-.06,.142,.025,.142,IRON,iron);
        b.beam("bail-"+side,[.87,base+.224,-.06+side*.132],[.87,top,-.06],.016,IRON,iron);
      }
    });
  }
  function wellWork(p,pose,mode,b,events,audio,distance,still){
    var trip=p.activityTrip;
    if(trip.phase!=="dwell"||mode!==trip.slot.mode||p.eventOwned||p.blocked)return false;
    var {anchor,slot,seconds}=trip,[x,,z]=slot.pose;
    var draw=anchor.wellJob==="windlass",cord=anchor.wellJob==="cord";
    var phase=seconds/(cord?2.4:1.6),pull=still?.55:.5-.5*Math.cos(phase*Math.PI*2);
    var rig=draw&&winch(seconds,still);
    // World-space tools stay attached while the visitor finishes turning.
    function wrist([u,h,v]){
      var dx=x+u-pose.x,dz=z+v-pose.z,s=Math.sin(pose.yaw),k=Math.cos(pose.yaw);
      return [dx*k-dz*s,h-pose.y,dx*s+dz*k];
    }
    var left=draw?[.505,1.558,.188]:cord?[.375+.075*pull,1.50+.105*pull,.257-.19*pull]:[.516,1.51,.132];
    var right=draw?[.367,rig.y,rig.z]:cord?[.45-.075*pull,1.607-.105*pull,-.257+.19*pull]:[.31,1.56+.105*pull,-.216];
    pose.handTargets=[wrist(left),wrist(right)];
    pose.lookPitch=draw?.29:.21;
    pose.inspect=cord?.13:draw?.04:.28;
    if(distance>18)return true;
    if(!draw)b.site(anchor.id,anchor.name,x,z,"",function(){
      var wood={material:26,solid:false};
      if(cord){
        var knot=[.591-.113*pull,1.518,0];
        b.beam("twist",knot,[.968,1.522,0],.033,HEMP,wood);
        for(var [i,grip] of [left,right].entries()){
          b.beam("strand-"+i,[.813,1.54,i?-.735:.735],grip,.015,i?LACQUER:HEMP,wood);
          b.beam("join-"+i,grip,knot,.016,i?LACQUER:HEMP,wood);
          b.ball("knot-"+i,...grip,.024,.026,.023,BAMBOO,wood);
        }
      }else{
        var h=1.5655+.224*pull,head=[.516,h,-.132];
        b.beam("shaft",right.map((n,i)=>n+.26*(n-head[i])),head,.036,BEAM,wood);
        b.cylinder("mallet",.516,h,-.132,.049,.098,.049,BAMBOO,wood);
      }
    });
    if(seconds>.65&&seconds<3.95){
      var label=cord?"「给南头老井搓根绳，红线那股留给我。」":draw?"「桶底一滴都没漏！回头给箍桶师傅带壶茶。」":"「辘轳里那只老桶，换个箍还能用。」";
      events.push({id:anchor.id,kind:"street-life",phase:"shop-chat",speaker:p.id,label,x,y:pose.y+1.4,z,range:5.5});
      audio.push({id:p.id,kind:"voice",x,y:pose.y+1.36,z,gain:.185,radius:7,pitch:p.profile.elder?.85:1});
    }
    var id=anchor.id+"-"+p.id;
    if(draw){
      var speed=Math.abs(Math.sin(seconds*Math.PI*2/5.4));
      audio.push({id,kind:"apiary-crank",x:x+.67,y:AXIS,z,gain:.15*speed,radius:7,pitch:.65+.42*speed});
      if(rig.bottom<.79)audio.push({id:id+"-dip",kind:"water",x:x+.87,y:.79,z:z-.06,gain:.19*speed,radius:6});
    }else if(cord?phase%1>.42&&phase%1<.7:phase%1<.18){
      audio.push({id,kind:cord?"paper-rustle":"trail-stamp",x:x+.52,y:1.52,z,gain:cord?.14:.22,radius:7,
        oneShot:true,event:Math.floor(phase),pitch:cord?.78:.92});
    }
    return true;
  }

  function coveredRoom(b,room){
    var {id,x,z,width,length,bottom,height,tint,mask}=room;
    var top=bottom+.25+height,weather={material:23,detail:1,wx:.39,wy:.27,glyph:":"};
    var sheet={material:22,wx:.32,wy:.26,glyph:"/"};
    var steel={material:21,glyph:"|"};
    b.part(id+"-soffit",x,bottom+.12,z,width+.28,.24,length+.39,tint,weather);
    b.part(id+"-enclosure",x,bottom+.24+height*.5,z,width+.16,height,length,tint,
      {material:30,wx:width*.49,wy:3.01,detail:.68,phase:.59,parameter:.16,mask:mask,trim:CANVAS});
    b.part(id+"-flashing",x,top+.058,z,width+.31,.116,length+.56,IRON,sheet);
    b.part(id+"-conduit",x-width*.30,bottom-.086,z,.062,.061,length+.53,IRON,steel);
    var near=z+length*.5;
    b.part(id+"-light-housing",x-width*.29,bottom-.141,z+.36,.18,.080,.83,IRON,steel);
    var mill=id.startsWith("mill-");
    b.part(id+"-tube",x-width*.29,bottom-.187,z+.36,.11,.032,.72,mill?[.99,.78,.45]:[.78,.76,.59],
      {material:6,detail:mill?Lighting.ALLEY_LENS:0,parameter:mill?7.6:6.2,emission:mill?12:1.93,glyph:"-",solid:false});
    for(var side of [-1,1]){
      var lip=z+side*length*.5,y=bottom+1.05;
      b.part(id+"-sill-"+side,x,y,lip+side*.065,width+.22,.15,.29,CANVAS,weather);
      b.part(id+"-awning-"+side,x,bottom+2.25,lip+side*.14,width+.13,.079,.56,tint,
        {material:22,wx:.24,wy:.19,pitch:-side*.13,glyph:"/"});
      var edge=x+side*width*.5;
      b.beam(id+"-bracket-"+side,[edge,bottom-.63,near-.13],[edge-side*.44,bottom+.03,near-.13],.12,IRON,steel);
      b.part(id+"-grille-"+side,x+side*width*.30,y+.48,near+.142,.05,1.03,.08,IRON,steel);
    }
    b.beam(id+"-clothesline",[x-width*.51,bottom-.04,near+.56],[x+width*.51,bottom-.22,near+.91],.027,IRON,
      {material:21,solid:false,glyph:"-"});
    b.part(id+"-cloth",x+width*.09,bottom-.38,near+.78,.48,.48,.038,CANVAS,{material:13,glyph:"~",solid:false});
    b.part(id+"-gutter",x+width*.21,FLOOR+.004,near+.70,.72,.012,.21,IRON,
      {material:21,wx:.084,wy:.13,glyph:"=",solid:false});
  }

  function millSconces(b,lane){
    var wall=lane.cross-lane.width*.5,y=3.37;
    for(var [index,z] of [1755.32,1770.51].entries()){
      var id="mill-sconce-"+index;
      b.part(id+"-backplate",wall+.042,y+.06,z,.105,.27,.39,IRON,{material:21,solid:false});
      b.part(id+"-hood",wall+.145,y+.133,z,.23,.072,.37,[.435,.370,.284],{material:21,solid:false});
      b.part(id+"-lens",wall+.158,y+.060,z,.136,.078,.245,[.99,.62,.28],
        {material:6,detail:Lighting.ALLEY_LENS,parameter:8.6,emission:17,glyph:"-",solid:false});
      for(var end of [-1,1])b.beam(id+"-guard-"+end,[wall+.23,y+.12,z+end*.130],[wall+.21,y-.019,z+end*.130],.027,IRON,
        {material:21,solid:false});
    }
  }

  function serviceWall(b,road,layout){
    var face=layout.face,wall=road.cross-face*road.width*.5,id=road.id+"-service-"+face;
    var steel={material:21,wx:.24,wy:.35},tile={material:23,detail:1,wx:.192,wy:.205};
    var oldIron=[.279,.314,.285],z=layout.drain;
    function part(name,at,y,width,height,depth,offset,tint,finish){
      b.part(id+"-"+name,wall+face*offset,y,at,depth,height,width,tint,finish);
    }
    function pipe(name,a,c,width,tint){
      b.beam(id+"-"+name,[wall+face*a[0],a[1],a[2]],[wall+face*c[0],c[1],c[2]],width,tint,steel);
    }
    var length=layout.to-layout.from,center=(layout.from+layout.to)*.5;
    part("tile-dado",center,FLOOR+.475,length,.95,.044,.020,layout.tile,tile);
    part("cement-foot",center,FLOOR+.094,length,.188,.065,.026,[.450,.450,.380],{material:27,wx:.65,wy:.41});
    part("glazed-cap",center,FLOOR+.948,length,.043,.061,.025,layout.tile.map(function(v){return v*.70;}),tile);
    part("replacement-tile",layout.from+length*.24,FLOOR+.522,.57,.38,.017,.050,[.566,.535,.425],tile);
    part("mortar-repair",layout.from+length*.76,FLOOR+.310,.714,.224,.016,.049,[.368,.355,.307],{material:27,wx:.36,wy:.28});

    pipe("cast-vertical",[.070,1.29,z],[.070,3.76,z],.085,oldIron);
    pipe("patched-bend",[.070,1.29,z],[.074,1.04,z+.17],.079,[.579,.546,.453]);
    pipe("galvanised-foot",[.074,1.04,z+.17],[.074,.546,z+.17],.081,[.505,.483,.409]);
    pipe("downturned-outlet",[.074,.546,z+.17],[.154,.449,z+.17],.072,oldIron);
    for(var [i,y] of [1.43,2.35,3.07].entries())part("riser-clamp-"+i,z,y,.124,.048,.116,.065,[.591,.566,.476],steel);

    // Surface grate and rear ledge are paired to the offset outlet at the wall.
    var drainX=wall+face*.162,drainZ=z+.17;
    b.part(id+"-cast-frame",drainX,FLOOR+.011,drainZ,.232,.024,.48,[.331,.334,.278],{material:21,solid:false});
    b.part(id+"-drain-slot",drainX,FLOOR+.024,drainZ,.175,.009,.419,[.075,.090,.070],{material:21,solid:false});
    for(var i=0;i<8;i++)b.part(id+"-grate-bar-"+i,drainX,FLOOR+.032,drainZ+(i-3.5)*.048,.183,.014,.023,oldIron,
      {material:21,solid:false});

    var meters=layout.meters,span=layout.count*.298;
    part("meter-board",meters,1.564,span+.21,.532,.054,.036,[.435,.385,.286],{material:26,wx:.21,wy:.44});
    part("galvanised-drip-hood",meters,1.866,span+.283,.081,.136,.062,[.470,.484,.443],steel);
    pipe("meter-manifold",[.086,1.281,meters-span*.55],[.086,1.281,meters+span*.55],.045,oldIron);
    for(var i=0;i<layout.count;i++){
      var at=meters+(i-(layout.count-1)*.5)*.298;
      part("meter-case-"+i,at,1.572,.231,.280,.089,.059,i===1?[.474,.430,.335]:oldIron,steel);
      part("meter-dial-"+i,at,1.602,.164,.090,.018,.114,[.661,.655,.528],{material:24,wx:.17,wy:.16});
      part("meter-digits-"+i,at,1.61,.102,.021,.008,.125,[.154,.180,.144],steel);
      part("meter-seal-"+i,at+.083,1.443,.028,.032,.027,.112,[.623,.320,.215],steel);
      pipe("meter-feed-"+i,[.083,1.282,at],[.083,1.451,at],.033,[.483,.436,.322]);
    }
    part("enamel-address",meters,2.13,.379,.228,.028,.034,[.689,.672,.504],tile);
    b.text(id+"-address-number",layout.number,wall+face*.055,2.134,meters,[.175,.287,.240],.092,{yaw:face*Math.PI/2});
  }

  function author(b,plans,bridge,water,litchiX,building){
    b.site(ID,NAME,0,0,"四坊夹巷从住家下穿过。药材坊从剥橘巷经晒皮埕到茶砖弄，市集向东接车衣街。",function(){
      plans.forEach(function(plan){
        var [x0,x1,z0,z1]=plan.sector.bounds,id=plan.sector.id;
        b.part(id+"-foundation",(x0+x1)*.5,.18,(z0+z1)*.5,x1-x0,.36,z1-z0,CONCRETE,{material:24,wx:1.49,wy:1.75});
        Alley.pavement(b,plan.lanes);
        (plan.southApproach||[]).forEach(function(link){Alley.approach(b,link);});
        plan.rows.forEach(function(row){row.lots.forEach(function(lot){
          var joinsBridge=plan.sector.id==="tiles"&&row===plan.rows[1]&&
            (lot===row.lots[1]||lot===row.lots[2]);
          var roofStock=joinsBridge?undefined:Alley.villageRoofStock(lot);
          building(b,Object.assign({},lot,{id:id+"-"+lot.id,roofStock:roofStock}),true);
        });});
        if(plan.yards)for(var anchor of plan.yards)wellYard(b,anchor);
        if(plan.counters)plan.counters.forEach(function(anchor){herbCounter(b,anchor);});
        if(plan.oil){
          for(var anchor of plan.oil)oilBench(b,anchor);
          oilTrolleys(b,plan);
        }
        if(plan.kilns)for(var anchor of plan.kilns)tileBench(b,anchor);
        plan.rooms.forEach(function(room){coveredRoom(b,room);});
        if(plan.serviceLane)for(var wall of plan.serviceLane.walls)serviceWall(b,plan.serviceLane.road,wall);
        if(id==="mill")millSconces(b,plan.lanes.find(function(lane){return lane.id===plan.district.id+"-side-alley-3-0";}));
        // Taller wires and lower drainboards share real walls while leaving the alley floor clear.
        [0,2,4].forEach(function(row,i){
          var lane=plan.lanes.find(function(l){return l.id===plan.district.id+"-side-alley-"+row+"-"+(i+1);});
          Alley.overheadCable(b,lane,id+"-wall-cable-"+i,.34+i*.12,7.15+i*.62,8.12+i*.62,.45);
        });
      });
      Alley.approach(b,{id:"oldtown-sidewalk",axis:"z",cross:ROAD_EDGE,start:1245.9,end:2092.2,low:.36,high:.36,width:4.48});
      CONNECTORS.forEach(function(c){Alley.approach(b,c);});
      for(var stripe=0;stripe<11;stripe++){
        b.part("litchi-crosswalk-"+stripe,litchiX,.276,2160.5+stripe*1.9,3.55,.012,.75,[.68,.66,.54],
          {material:6,emission:.06,glyph:"=",solid:false});
      }
      Alley.roofBridge(b,bridge);
      Alley.servicePoint(b,"mill-tap",water.x,water.z,-1);
      var x=414.0,z=1744;
      b.part("mill-awning-cover",x,4.18,z-1.83,7.75,.21,3.74,[.46,.38,.31],{material:22,pitch:-.10,glyph:"/"});
      for(var side of [-1,1])b.beam("mill-awning-hanger-"+side,[x+side*3.73,5.43,z-.045],[x+side*3.73,4.18,z-3.50],.088,IRON,{material:21});
      b.part("mill-lightbox",x,3.61,z-3.56,2.81,.63,.18,IRON,{material:21,glyph:"="});
      b.text("mill-lightbox-text","NOODLES",x,3.62,z-3.66,CANVAS,.28,{yaw:Math.PI});
      var laneX=(bridge.x0+bridge.x1)*.5;
      for(var side of [-1,1]){
        b.part("tile-laundry-stand-"+side,laneX+side*1.36,bridge.y0+.85,bridge.z+4.65,.09,1.79,.11,IRON,{material:21,glyph:"|"});
        b.beam("tile-laundry-rail-"+side,[laneX+side*1.36,bridge.y0+1.72,bridge.z+3.72],
          [laneX+side*1.36,bridge.y0+1.72,bridge.z+5.63],.052,IRON,{material:21});
      }
      for(var k=0;k<3;k++){
        var y=bridge.y0+1.75-k*.04,at=bridge.z+3.8+k*.83;
        b.beam("tile-clothesline-"+k,[laneX-1.35,y+.07,at],[laneX+1.35,y-.055,at+.18],.047,IRON,{material:21,solid:false});
        b.part("tile-laundry-"+k,laneX+.21-k*.52,y-.32,at+.07,.51+k*.062,.61,.052,k%2?CANVAS:[.56,.61,.58],{material:13,glyph:"~",solid:false});
      }
    },{kind:"urban-village",bounds:[363.85,521.8,1245.7,2092.4],regions:SECTORS.map(function(s){return s.bounds;})});
  }

  return Object.freeze({create:create,herbWork:herbWork,oilWork:oilWork,tileWork:tileWork,wellWork:wellWork,drawWindlass:drawWindlass});
});
