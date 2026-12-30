/* Stone Channel quarter. House rows, landings and through routes share surveyed levels. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-alley.js"):root.CityShuttleAlley,
    node?require("./city-shuttle-amenities.js"):root.CityShuttleAmenities,
    node?require("./city-shuttle-fish-sign.js"):root.CityShuttleFishSign,
    node?require("./city-shuttle-barber-lot.js"):root.CityShuttleBarberLot);
  if(node)module.exports=api;
  if(root)root.CityShuttleStepsQuarter=api;
})(typeof window!=="undefined"?window:globalThis,function(Alley,Amenities,FishSign,BarberLot){
  "use strict";
  var ID="shiqu-quarter",NAME="石渠坊",FLOOR=.3775,DECK=6.18,MIDDLE_LANDING=3.28;
  var MARKET_Z=1695.55,REAR_Z=1721.92,BRIDGE_X=610.64;
  var MAX_RISER=.13;
  var WEST_STEPS=648.08,MIDDLE_STEPS=723.86,NORTH_TURN=597.62,SOUTH_TURN=623.66;
  var LIMESTONE=[.52,.51,.45],CONCRETE=[.42,.435,.396],DAMP=[.386,.407,.376];
  var STEEL=[.32,.38,.35],BROWN=[.37,.30,.238],PORCELAIN=[.68,.69,.59];
  var MASONRY={material:23,wx:.37,wy:.24,detail:1,glyph:":"};
  var METAL={material:21,glyph:"|"},SHEET={material:22,wx:.37,wy:.16,glyph:"/"};
  var DECKING={material:24,wx:.88,wy:.62,glyph:"."};
  var TERRACES=[
    {id:"shiqu-lower",name:NAME+" · 下巷",bounds:[582.80,649.65,1647.30,1744.30],elevation:0,gap:1.93,
      shops:[["KEY","BUN","NOOD","WOK"],["SOUP","FAN","SEW","RICE"]],rows:[
        [1651.16,1668.92,0,[584.67,613.00,"c9/25 j10/32 w8/27"],[615.62,647.62,"b10/45 v11/37 r8/24"]],
        [1671.12,1692.63,1,[584.23,614.82,"r9/26 j10/38 v8/43"],[617.81,647.50,"c8/33 b12/45 w8/35"]],
        [1699.24,1720.98,-1,[584.59,613.16,"w10/34 r8/25 j8/39"],[615.93,646.74,"j9/34 c11/36 v9/41"]],
        [1723.17,1741.96,0,[584.20,613.52,"b12/46 w9/31 r6/27"],[616.40,646.72,"w10/39 r8/29 b11/51"]]]},
    {id:"shiqu-middle",name:NAME+" · 半山巷",bounds:[654.95,724.70,1648.80,1743.62],elevation:1.92,gap:1.94,
      shops:[["TEA","HERB","SOAP","TOFU"],["MEND","FAN","WOK","EGG"]],rows:[
        [1652.55,1668.72,0,[656.70,688.80,"v11/35 w8/30 b11/48"],[691.59,723.16,"j8/32 c10/39 r8/26"]],
        [1671.15,1691.88,1,[656.88,690.48,"j10/39 c9/32 w9/37"],[693.23,723.25,"b10/50 r8/28 j9/42"]],
        [1698.86,1720.53,-1,[656.61,687.74,"r8/32 v10/37 b11/55"],[690.68,722.98,"w10/38 j8/40 c9/34"]],
        [1723.14,1741.43,0,[656.48,688.96,"j11/38 r7/30 c10/44"],[692.41,723.18,"b9/56 w8/42 v11/47"]]]},
    {id:"shiqu-upper",name:NAME+" · 上巷",bounds:[730.70,798.35,1650.50,1742.05],elevation:3.84,gap:1.92,
      shops:[["RICE","MEND","BARBER","TEA"],["NOOD","BUN","SOAP","SHOE"]],rows:[
        [1654.55,1670.10,0,[732.41,762.23,"r9/23 c9/33 v10/38"],[765.09,796.72,"j11/39 b10/46 w8/31"]],
        [1672.50,1691.72,1,[732.32,760.81,"w8/32 v10/45 j8/39"],[764.05,796.98,"b12/52 c11/37 r7/30"]],
        [1698.92,1719.81,-1,[732.46,761.70,"j10/39 b10/53 w7/31"],[764.35,796.63,"r9/28 w9/39 c10/41"]],
        [1722.61,1739.69,0,[732.38,762.66,"c9/44 r9/27 v9/47"],[765.49,796.64,"v9/39 j8/46 b11/53"]]]}
  ];
  var ROOMS=[
    ["shiqu-lower","0-1-1",1,"laundry",.55,1],
    ["shiqu-middle","2-0-1",-1,"repair",.56,-1],
    ["shiqu-upper","2-1-1",1,"water",.52,1]
  ];
  var MARKET_SHOPS={"shiqu-lower-parcel-1-1-2":"MEND","shiqu-lower-parcel-2-1-2":"BARBER"};
  var STAIRS=[
    {id:"stone-market-steps",from:WEST_STEPS,to:655.03,z:MARKET_Z,width:3.28,low:FLOOR,high:FLOOR+1.92},
    {id:"upper-market-steps",from:MIDDLE_STEPS,to:730.78,z:MARKET_Z,width:3.62,low:FLOOR+1.92,high:FLOOR+3.84},
    {id:"rear-steps",from:WEST_STEPS,to:655.03,z:REAR_Z,width:2.07,low:FLOOR,high:FLOOR+1.92},
    {id:"flower-west-steps",from:798.28,to:813.63,z:MARKET_Z,width:3.64,low:FLOOR+3.84,high:.41},
    {id:"bridge-north-lower",from:609.02,to:NORTH_TURN,z:1609.61,width:2.24,low:FLOOR,high:MIDDLE_LANDING,raised:true},
    {id:"bridge-north-upper",from:NORTH_TURN,to:609.02,z:1612.13,width:2.26,low:MIDDLE_LANDING,high:DECK,raised:true},
    {id:"bridge-south-upper",from:612.26,to:SOUTH_TURN,z:1645.66,width:2.28,low:DECK,high:MIDDLE_LANDING,raised:true},
    {id:"bridge-south-lower",from:SOUTH_TURN,to:612.26,z:1648.44,width:2.26,low:MIDDLE_LANDING,high:FLOOR,raised:true}
  ];
  var CROSSING=[
    [583.30,FLOOR,1607.875],[607.25,FLOOR,1607.875],[610.13,FLOOR,1609.61],[609.02,FLOOR,1609.61],
    [NORTH_TURN,MIDDLE_LANDING,1609.61],[NORTH_TURN-1.35,MIDDLE_LANDING,1609.61],
    [NORTH_TURN-1.35,MIDDLE_LANDING,1612.13],[NORTH_TURN,MIDDLE_LANDING,1612.13],
    [609.02,DECK,1612.13],[BRIDGE_X,DECK,1612.13],[BRIDGE_X,DECK,1645.66],[612.26,DECK,1645.66],
    [SOUTH_TURN,MIDDLE_LANDING,1645.66],[SOUTH_TURN+1.48,MIDDLE_LANDING,1645.66],
    [SOUTH_TURN+1.48,MIDDLE_LANDING,1648.44],[SOUTH_TURN,MIDDLE_LANDING,1648.44],
    [612.26,FLOOR,1648.44],[611.42,FLOOR,1648.44],[611.42,FLOOR,1650.15],[614.31,FLOOR,1650.15],[614.31,FLOOR,1669.99]
  ];
  var MARKET=[
    [584.3,FLOOR,MARKET_Z],[619,FLOOR,MARKET_Z],[WEST_STEPS,FLOOR,MARKET_Z],[655.03,FLOOR+1.92,MARKET_Z],
    [688.9,FLOOR+1.92,MARKET_Z],[MIDDLE_STEPS,FLOOR+1.92,MARKET_Z],[730.78,FLOOR+3.84,MARKET_Z],
    [767,FLOOR+3.84,MARKET_Z],[798.28,FLOOR+3.84,MARKET_Z],[813.63,.41,MARKET_Z],[815.43,.41,MARKET_Z],[815.43,.41,1704.35]
  ];
  var REAR=[[618.2,FLOOR,REAR_Z],[WEST_STEPS,FLOOR,REAR_Z],[655.03,FLOOR+1.92,REAR_Z],[688.2,FLOOR+1.92,REAR_Z]];

  function strip(b,id,left,right,north,south,y,thickness,tint,options){
    b.part(id,(left+right)/2,y-thickness/2,(north+south)/2,right-left,thickness,south-north,tint,options);
  }
  function walk(id,points,people,corridor,speed,phase){
    return {id:id,points:points,people:people,corridor:corridor,speed:speed,spread:Math.min(.48,corridor*.69),phase:phase};
  }
  function raised(points,elevation){return points.map(function(p){return [p[0],p[1]+elevation,p[2]];});}
  function frontage(plan,axis,id,edge,from,to,width,people){
    var h=FLOOR+plan.district.elevation;
    var points=[from,to].map(function(p){return axis==="x"?[p,h,edge]:[edge,h,p];});
    plan.roads.push({id:plan.district.id+"-"+id,axis:axis,kind:"frontage",cross:edge,start:from,end:to,width:width});
    var route=walk(plan.district.id+"-"+id,points,people,Math.min(.61,width/2-.51),1.04,.54);
    plan.walks.push(route);
    return route;
  }
  function create(styles){
    var walks=[],passages=[],vendors=[],lanes=[],spawns=[];
    var plans=TERRACES.map(function(district){
      var rows=Alley.parcels(district,styles),network=Alley.network(district,rows);
      var plan={district:district,rows:rows,network:network,roads:network.roads.slice(),walks:[]};
      var [west,east,north,south]=district.bounds,h=district.elevation,level=FLOOR+h;
      var spine=[],spines=new Set();
      rows.forEach(function(row,i){
        var spec=district.rows[i],x=(spec[3][1]+spec[4][0])/2,previous=rows[i-1],next=rows[i+1];
        var start=previous?(previous.south+row.north)*.5:district===TERRACES[0]?1650.15:north+1.28;
        var end=next?(row.south+next.north)*.5:south-1.04;
        spine.push([x,level,start],[x,level,end]);
        var spineLane=network.roads.find(function(r){return r.axis==="z"&&r.start===row.north&&Math.abs(r.cross-x)<.002;});
        if(spineLane)spines.add(spineLane.id);
      });
      for(var laneWalk of network.walks){
        if(!spines.has(laneWalk.id))plan.walks.push(Object.assign({},laneWalk,{points:raised(laneWalk.points,h)}));
      }
      var spineId=district.id+"-crooked-spine";
      plan.walks.push(walk(spineId,spine,7,.72,1.07,.45));
      for(var road of network.roads){
        road.elevation=h;
        if(spines.has(road.id))road.walkId=spineId;
      }
      frontage(plan,"z","west-frontage",west+.68,north+1.12,south-1.12,1.32,5);
      var eastWalk=frontage(plan,"z","east-frontage",east-.78,north+1.18,south-1.12,1.51,5);
      // The east pavements bend behind the bottom steps instead of crossing the risers.
      if(district===TERRACES[0])eastWalk.points=[eastWalk.points[0],
        [east-.78,level,1692.78],[647.34,level,1693.63],[647.34,level,south-1.12]];
      if(district===TERRACES[1])eastWalk.points=[eastWalk.points[0],
        [east-.78,level,1692.42],[723.12,level,1693.24],[723.12,level,1698.01],
        [east-.78,level,1698.52],eastWalk.points[1]];
      var northWalk=district===TERRACES[0]?1650.15:(north+rows[0].north)*.5;
      frontage(plan,"x","north-frontage",northWalk,west+1.18,east-1.18,1.68,5);
      frontage(plan,"x","south-frontage",(south+rows.at(-1).south)*.5,west+1.15,east-1.12,1.69,4);
      return plan;
    });
    var rooms=Amenities.attach(plans,ROOMS);
    plans.forEach(function(plan){
      for(var row of plan.rows)for(var lot of row.lots){
        lot.id=plan.district.id+"-"+lot.id;
        if(lot.sideRoom)lot.sideRoom.lot=lot.id;
        lot.sign=MARKET_SHOPS[lot.id]||lot.sign;
        var vendor=Alley.vendor(lot);
        if(vendor)vendors.push(Object.assign(vendor,{y:vendor.y+plan.district.elevation}));
      }
      walks.push(...plan.walks);lanes.push(...plan.roads);
    });
    for(var room of rooms){
      walks.push(Amenities.walk(room));spawns.push(Amenities.spawn(room));
      passages.push(Amenities.passage(room,"metro/"+ID));
    }
    var bridgeWalk=walk("shiqu-flower-bridge",CROSSING.slice(1,-1),7,.61,.96,.33);
    bridgeWalk.laneOffset=.54;
    for(var route of [walk("shiqu-stone-market",MARKET,14,.66,1.02,.51),
      walk("shiqu-rear-terrace",REAR,6,.46,1.03,.42),
      bridgeWalk]){
      route.followTreads=true;
      walks.push(route);
    }
    walks.push(walk("shiqu-west-entry",[[574.4,.36,1731.65],[582.8,FLOOR,1731.65],[583.48,FLOOR,1731.65],
        [583.48,FLOOR,1722.06],[591.72,FLOOR,1722.06]],4,.39,.99,.43));
    function pass(id,points){passages.push({id:id,site:"metro/"+ID,precise:true,points:raised(points,1.74)});}
    pass("shiqu-tier-through",MARKET.slice(0,-1));
    pass("shiqu-rear-stair",REAR);
    pass("shiqu-flower-bridge",CROSSING.slice(3,17));
    spawns.unshift(
      {id:"shiqu-roofs",name:NAME+" · 三级街坊屋顶",x:795,y:95,z:1740,yaw:-1.15,pitch:-.43},
      {id:"shiqu-stone-steps",name:NAME+" · 石阶市口",x:636.8,y:FLOOR+1.74,z:MARKET_Z,yaw:Math.PI/2,pitch:.096},
      {id:"shiqu-bridge",name:NAME+" · 花城过街天桥",x:BRIDGE_X,y:DECK+1.74,z:1614.88,yaw:Math.PI,pitch:-.025},
      {id:"shiqu-rear",name:NAME+" · 后巷石阶",x:641.75,y:FLOOR+1.74,z:REAR_Z,yaw:Math.PI/2,pitch:.085});
    spawns.push(...FishSign.SPAWNS);
    return Object.freeze({author:function(b,building,annexes=b){author(b,plans,building);if(annexes)FishSign.author(annexes);},district:{
      id:ID,name:NAME,regions:TERRACES.map(function(d){return d.bounds;})
    },rooms:rooms,walks:walks,passages:passages,spawns:spawns,vendors:vendors,lanes:lanes,barberMark:BarberLot.MARK});
  }

  function stair(b,s){
    var count=Math.ceil(Math.abs(s.high-s.low)/MAX_RISER),run=(s.to-s.from)/count,delta=(s.high-s.low)/count;
    for(var i=0;i<count;i++){
      var top=s.low+delta*(i+.5),x=s.from+run*(i+.5),thickness=s.raised?.216:top+.25;
      var stone=i%4===0?LIMESTONE:i%4===2?[.488,.477,.42]:[.465,.462,.419];
      b.part(s.id+"-step-"+i,x,top-thickness*.5,s.z,Math.abs(run)+.009,thickness,s.width,stone,DECKING);
      b.part(s.id+"-nosing-"+i,x-Math.sign(delta)*run*.44,top+.006,s.z,Math.max(.056,Math.abs(run)*.14),.014,s.width-.09,
        i===0||i===count-1?[.64,.61,.47]:[.378,.396,.365],{material:21,glyph:"-",solid:false});
    }
    for(var side of [-1,1]){
      var z=s.z+side*(s.width*.5-.055);
      if(s.raised)b.beam(s.id+"-stringer-"+side,[s.from,s.low-.206,z],[s.to,s.high-.206,z],.236,STEEL,METAL);
      b.beam(s.id+"-handrail-"+side,[s.from,s.low+.95,z],[s.to,s.high+.95,z],.066,STEEL,METAL);
      var n=Math.ceil(Math.abs(s.to-s.from)/1.48);
      for(var j=0;j<=n;j++){
        var t=(j+.12)/(n+.24),height=s.low+(s.high-s.low)*t;
        b.part(s.id+"-post-"+side+"-"+j,s.from+(s.to-s.from)*t,height+.428,z,.056,.935,.062,STEEL,METAL);
      }
    }
  }
  function marketAwning(b,id,left,right,z,soffit,width,paint){
    var x=(left+right)*.5,span=right-left;
    b.part(id+"-service-floor",x,soffit+.12,z,span,.24,width,CONCRETE,{material:27,glyph:"="});
    for(var side of [-1,1]){
      var edge=z+side*(width/2-.10);
      b.part(id+"-tile-spandrel-"+side,x,soffit+.722,edge,span,.985,.19,paint,MASONRY);
      b.part(id+"-steel-line-"+side,x,soffit+1.25,edge,span,.08,.16,STEEL,METAL);
      b.part(id+"-wired-glass-"+side,x,soffit+1.82,edge,span,1.08,.12,paint,
        {material:30,wx:1.19,wy:1.08,detail:.83,phase:.71,parameter:.155,trim:PORCELAIN});
      b.part(id+"-lintel-"+side,x,soffit+2.42,edge,span,.14,.20,CONCRETE,MASONRY);
    }
    for(var end of [left+.21,right-.21]){
      b.part(id+"-end-wall-"+end,end,soffit+1.29,z,.36,2.57,width,paint,MASONRY);
      for(var side of [-1,1]){
        var pz=z+side*(width*.5-.17);
        b.beam(id+"-angle-bracket-"+end+"-"+side,[end,soffit-.04,pz],[end+(end<x?.79:-.79),soffit+.46,z+side*.84],.097,STEEL,METAL);
      }
    }
    b.part(id+"-sheet-roof",x,soffit+2.53,z,span+.38,.156,width+.47,STEEL,Object.assign({pitch:.032},SHEET));
    for(var dx of [-span*.24,span*.20]){
      b.part(id+"-lamp-case-"+dx,x+dx,soffit-.075,z,.83,.154,.24,STEEL,METAL);
      b.part(id+"-lamp-"+dx,x+dx,soffit-.163,z,.64,.060,.13,[.92,.82,.61],
        {material:6,emission:2.04,parameter:6.4,solid:false,glyph:"-"});
    }
  }
  function bridgeGuard(b,id,x1,z1,x2,z2){
    var run=Math.hypot(x2-x1,z2-z1),n=Math.ceil(run/1.80);
    for(var i=0;i<=n;i++){
      var x=x1+(x2-x1)*i/n,z=z1+(z2-z1)*i/n;
      b.part(id+"-post-"+i,x,DECK+.64,z,.09,1.28,.09,STEEL,METAL);
      b.part(id+"-shoe-"+i,x,DECK+.055,z,.18,.11,.18,CONCRETE,METAL);
    }
    for(var y of [.39,.77,1.235])b.beam(id+"-rail-"+y,[x1,DECK+y,z1],[x2,DECK+y,z2],.06,STEEL,METAL);
  }
  function landingGuard(b,id,x,north,south){
    for(var [i,z] of [north,(north+south)*.5,south].entries())
      b.part(id+"-post-"+i,x,MIDDLE_LANDING+.48,z,.084,.96,.084,STEEL,METAL);
    for(var h of [.42,.944])
      b.beam(id+"-rail-"+h,[x,MIDDLE_LANDING+h,north],[x,MIDDLE_LANDING+h,south],.059,STEEL,METAL);
  }
  function authorBridge(b){
    var west=609.01,east=612.27,north=1609.03,south=1647.16;
    strip(b,"bridge-deck",west,east,north,south,DECK,.31,LIMESTONE,DECKING);
    strip(b,"north-stair-turn",NORTH_TURN-2.54,NORTH_TURN+.016,1608.47,1613.29,MIDDLE_LANDING,.32,DAMP,DECKING);
    strip(b,"south-stair-turn",SOUTH_TURN-.016,SOUTH_TURN+2.67,1644.49,1649.59,MIDDLE_LANDING,.32,DAMP,DECKING);
    landingGuard(b,"north-turn-guard",NORTH_TURN-2.48,1608.54,1613.20);
    landingGuard(b,"south-turn-guard",SOUTH_TURN+2.61,1644.59,1649.51);
    strip(b,"north-stair-entry",608.98,612.04,1607.13,1611.02,FLOOR,.52,CONCRETE,DECKING);
    strip(b,"south-stair-entry",611.95,615.74,1647.30,1650.08,FLOOR,.52,CONCRETE,DECKING);
    for(var z of [1612.38,1645.71])for(var x of [609.36,611.88]){
      b.part("bridge-pier-"+x+"-"+z,x,2.935,z,.45,5.87,.56,CONCRETE,MASONRY);
      b.part("bridge-pier-cap-"+x+"-"+z,x,5.63,z,.66,.43,.79,PORCELAIN,MASONRY);
    }
    for(var [x,z] of [[NORTH_TURN-2.20,1608.92],[NORTH_TURN-2.20,1612.88],[SOUTH_TURN+2.30,1644.95],[SOUTH_TURN+2.30,1649.28]])
      b.part("landing-pier-"+x+"-"+z,x,1.506,z,.285,3.015,.285,DAMP,MASONRY);
    bridgeGuard(b,"bridge-west-guard",west+.06,1613.37,west+.06,south-.09);
    bridgeGuard(b,"bridge-east-guard",east-.06,north+.09,east-.06,1644.48);
    bridgeGuard(b,"bridge-north-guard",west+.09,north+.06,east-.09,north+.06);
    bridgeGuard(b,"bridge-south-guard",west+.09,south-.06,east-.09,south-.06);
    for(var [i,z,length] of [[0,1620.35,10.7],[1,1634.63,15.36]]){
      b.part("bridge-roof-"+i,BRIDGE_X,9.43,z,3.69,.128,length,[.49,.454,.355],Object.assign({roll:.043},SHEET));
      for(var side of [-1,1])for(var end of [-1,1]){
        var x=BRIDGE_X+side*1.543,pz=z+end*(length*.5-.22);
        b.part("bridge-roof-post-"+i+"-"+side+"-"+end,x,7.74,pz,.084,3.19,.094,STEEL,METAL);
        b.beam("bridge-roof-corner-"+i+"-"+side+"-"+end,[x,8.73,pz],[x-side*.47,9.37,pz],.068,STEEL,METAL);
      }
      b.part("bridge-lamp-"+i,BRIDGE_X,9.235,z,1.12,.075,.188,[.85,.90,.71],
        {material:6,emission:1.96,parameter:7.4,solid:false,glyph:"-"});
      b.part("bridge-drain-"+i,west-.046,9.343,z,.123,.118,length+.02,STEEL,METAL);
    }
    for(var side of [-1,1]){
      var x=BRIDGE_X+side*1.53;
      b.part("bridge-fascia-"+side,x,5.92,1629.62,.18,.457,29.97,[.37,.485,.417],MASONRY);
      for(var z of [1618.17,1626.28,1635.37,1641.83])
        b.part("bridge-bolt-cover-"+side+"-"+z,x+side*.11,5.92,z,.061,.256,.165,STEEL,METAL);
    }
    b.part("bridge-sign-back",BRIDGE_X,9.03,1616.45,2.08,.42,.116,[.27,.423,.347],MASONRY);
    b.text("bridge-sign","SHI QU",BRIDGE_X,9.037,1616.376,PORCELAIN,.223,{yaw:Math.PI});
  }
  function retainingDetails(b,plan){
    var [left,right,north,south]=plan.district.bounds,y=FLOOR+plan.district.elevation;
    var rise=plan.district.elevation;
    if(rise){
      for(var z of [north+4.74,north+21.24,north+32.61,north+55.93,south-11.34]){
        b.part(plan.district.id+"-retaining-frame-"+z,left-.012,y*.43,z,.081,y*.88,1.62,DAMP,MASONRY);
        b.cylinder(plan.district.id+"-weep-hole-"+z,left-.063,.41,z,.058,.06,.058,[.186,.21,.182],
          {material:21,roll:Math.PI/2,glyph:"o",solid:false});
      }
    }
    var edge=plan.rows[1].lots[0].north;
    b.part(plan.district.id+"-level-post",left+1.22,y+1.06,edge-1.03,.096,2.12,.096,STEEL,METAL);
    b.part(plan.district.id+"-level-board",left+1.225,y+2.05,edge-1.03,.44,.263,.073,[.50,.531,.39],MASONRY);
    b.text(plan.district.id+"-level-letter",String(1+Math.round(rise/1.92)),left+1.225,y+2.053,edge-1.092,PORCELAIN,.105,{yaw:Math.PI});
  }
  function author(b,plans,building){
    b.site(ID,NAME,0,0,"花城横街南的三级商住街坊，有过街天桥、石阶门市、收檐夹巷和街坊房间。",function(){
      for(var plan of plans){
        var district=plan.district,bounds=district.bounds,[west,east,north,south]=bounds;
        var level=FLOOR+district.elevation;
        strip(b,district.id+"-plinth",west,east,north,south,level,level+.38,DAMP,DECKING);
        b.atElevation(district.elevation,function(){
          Alley.pavement(b,plan.roads);
          for(var row of plan.rows)for(var lot of row.lots)building(b,lot,true);
          for(var i of [0,2]){
            var alley=plan.network.roads.find(function(r){return r.id===district.id+"-side-alley-"+i+"-0";});
            Alley.overheadCable(b,alley,"clothes-drop-"+district.id+"-"+i,.47,5.61+i*.30,6.24+i*.17,.61);
          }
        });
        retainingDetails(b,plan);
      }
      BarberLot.art(b);
      for(var flight of STAIRS)stair(b,flight);
      authorBridge(b);
      strip(b,"west-entry",573.93,584.21,1730.53,1732.77,FLOOR,.51,CONCRETE,DECKING);
      strip(b,"east-entry",813.62,816.27,1693.62,1704.82,.41,.47,CONCRETE,DECKING);
      strip(b,"lower-stairside-pavement",646.87,648.05,1693.30,1743.20,.389,.12,CONCRETE,DECKING);
      marketAwning(b,"lower-covered-room",647.27,657.22,MARKET_Z,5.21,4.19,[.515,.584,.499]);
      marketAwning(b,"upper-covered-room",722.34,733.31,MARKET_Z+.12,7.10,4.58,[.548,.465,.379]);
      var supports=[
        [649.24,1693.64,FLOOR,5.21],[649.24,1697.48,FLOOR,5.21],
        [656.31,1693.64,FLOOR+1.92,5.21],[656.31,1697.48,FLOOR+1.92,5.21],
        [724.48,1693.56,FLOOR+1.92,7.10],[724.48,1697.84,FLOOR+1.92,7.10],
        [732.79,1693.56,FLOOR+3.84,7.10],[732.79,1697.84,FLOOR+3.84,7.10]
      ];
      for(var [i,support] of supports.entries()){
        var [x,z,h,y]=support;
        b.part("room-bearing-"+i,x,(h+y)/2,z,.205,y-h,.245,CONCRETE,MASONRY);
        b.part("gutter-pipe-"+i,x-.17,(h+y)/2,z,.072,y-h,.096,STEEL,METAL);
      }
    },{kind:"urban-village",bounds:[582.8,798.35,1647.30,1744.30],regions:TERRACES.map(function(d){return d.bounds;})});
  }
  return Object.freeze({create:create});
});
