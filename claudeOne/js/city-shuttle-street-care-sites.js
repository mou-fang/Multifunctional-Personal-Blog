/* Surveyed service paths and finishes for the market, workshops and garden terrace. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleStreetCareSites=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var FLAG=70;
  var CONDITIONS={
    market:{age:.91,upkeep:.30,start:10.8,paving:[.40,.38,.327],wall:[.49,.455,.369],joints:[1.4,1.63]},
    workshop:{age:.78,upkeep:.77,paving:[.456,.437,.381],wall:[.512,.428,.318],joints:[3.6,5.4]},
    garden:{age:.17,upkeep:.95,start:6.8,paving:[.648,.641,.555],wall:[.675,.664,.598],joints:[.93,1.84]}
  };
  var MARKET=[
    [-936.9,.36,1814.35],[-936.92,.36,1817.4],[-937.20,.36,1822.9],[-937.42,.36,1826.31],
    [-937.42,.36,1828.46],[-937.42,.36,1830.78],[-937.42,.36,1833.28],
    [-938.27,.36,1834.63],[-939.22,.36,1835.29],[-940.07,.36,1835.52]
  ];
  var BAGS=[
    {id:"tied-paper",stop:MARKET[4],x:-938.01,z:1828.54,radius:.235,tint:[.307,.324,.269]},
    {id:"vegetable-sack",stop:MARKET[5],x:-938.11,z:1830.76,radius:.261,tint:[.357,.328,.253]}
  ];
  var PAPER=[
    {x:-938.63,z:1828.88,w:.283,l:.178,turn:.31},
    {x:-938.48,z:1829.06,w:.221,l:.169,turn:.62},
    {x:-938.74,z:1830.56,w:.24,l:.23,turn:.23},
    {x:-939.27,z:1831.15,w:.33,l:.18,turn:-.65},
    {x:-939.12,z:1825.11,w:.18,l:.23,turn:.43},
    {x:-941.3,z:1826.33,w:.32,l:.19,turn:-.38}
  ];
  var GARDEN=[
    [1040.72,.36,1667.82],[1039.65,.36,1665.79],[1037.05,.36,1664.75],[1032.6,.36,1664.52],
    [1026.6,.36,1664.28],[1023.23,.36,1664.05],[1018.84,.36,1663.96],[1015.8,.36,1663.41],
    [1013.46,.36,1661.63],[1012.62,.36,1658.67],[1012.62,.36,1654.25],[1014.53,.36,1651.76],
    [1017.3,.36,1650.45],[1023.6,.36,1649.74],[1029.5,.36,1649.50],[1034.2,.36,1649.79],
    [1037.51,.36,1651.51],[1038.38,.36,1654.15],[1038.38,.36,1658.39],
    [1038.81,.36,1662.36],[1040.18,.36,1665.46],[1040.72,.36,1667.82]
  ];
  var CARD={stand:[1024.2,.55,1663.11],origin:GARDEN[5],first:GARDEN[7],last:GARDEN[10]},
    LEAVES=[GARDEN[3],GARDEN[11],GARDEN[16]];
  var WALKS=[
    {id:"banyan-backstreet",points:[[-941.9,.36,1815.2],[-941.23,.36,1820.57],[-941.45,.36,1828.28],[-940.2,.36,1833.18],[-937.1,.36,1833.93],[-933.45,.36,1834.18]],
      speed:1.02,people:5,spread:.48,corridor:.94},
    {id:"terrace-outdoor",points:[[1000,.365,1667.3],[1008,.365,1667.3],[1012.6,.36,1666.34],[1020,.36,1665.57],
      [1027.7,.36,1666.48],[1036.16,.36,1666.61]],speed:.98,people:6,spread:.62,corridor:1.07},
    {id:"terrace-outdoor-west",points:[[1003.7,.36,1668.15],[1008.58,.36,1667.51],[1010.45,.36,1663.43],
      [1010.19,.36,1657.4],[1009.67,.36,1653.3],[1006.62,.36,1651.96]],speed:.94,people:4,spread:.42,corridor:.70},
    {id:"port-maintenance-shift",points:[[1986.0,.36,-1277.1],[1986.0,.36,-1254.9],[1985.9,.36,-1238.8],
      [1986.4,.36,-1224.6],[1986.4,.36,-1212.35]],speed:1.18,people:5,spread:.58,corridor:1.1,profiles:[6,10,6,12,7]}
  ];
  var SPAWNS=[
    {id:"banyan-sanitation",name:"榕樹里 · 背街清運",x:-941.82,y:2.16,z:1833.16,yaw:.72,pitch:-.102},
    {id:"terrace-cleaner",name:"滨江花园 · 保洁与桌牌",x:1017.68,y:2.62,z:1668.05,yaw:.62,pitch:-.188},
    {id:"port-shift-paving",name:"东港修造街 · 轮班补修道",x:1981.58,y:2.22,z:-1218.6,yaw:.08,pitch:-.10},
    {id:"terrace-west-card",name:"滨江花园 · 西廊看桌牌",x:1016.58,y:2.03,z:1653.60,yaw:-1.806,pitch:-.225}
  ];
  var STEEL=[.384,.385,.337],RUST=[.421,.259,.142],CREAM=[.745,.692,.525],OAK=[.484,.334,.208];
  function patch(b,id,points,y,tint,options){
    var a=points[0];
    for(var i=2;i<points.length;i++){
      var p=points[i-1],q=points[i],area=(q[0]-a[0])*(p[1]-a[1])-(p[0]-a[0])*(q[1]-a[1]);
      var v=area>0?[a,q,p]:[a,p,q];
      b.triangle(id+"-"+i,v.map(function(pt){return [pt[0],y,pt[1]];}),tint,options);
    }
  }
  function paintMix(a,b,amount){return a.map(function(value,i){return value+(b[i]-value)*amount;});}
  function setPaving(record,style){
    // Detail and phase are free on rectangular slabs. Keep their collision material and height.
    record[7]=style.paving[0]; record[8]=style.paving[1]; record[9]=style.paving[2];
    record[13]=style.joints[0]; record[14]=style.joints[1];
    record[18]=FLAG+style.age; record[22]=style.upkeep;
  }
  var blocks={"metro/banyan-lanes":"market","metro/banyan-court-life":"market",
      "metro/block-port-repair-yard":"workshop","metro/block-port-shift-market":"workshop","metro/block-flower-axis-park":"garden"};
  function finishSurfaces(b){
    for(var site of b.sites){
      var key=blocks[site.id];if(!key)continue;
      var style=CONDITIONS[key];
      for(var i=site.start;i<site.start+site.count;i++){
        var o=b.objects[i],v=o.values;
        if(v[16]===3)continue;
        if(v[16]===0&&(v[10]===2||v[10]===24)&&v[1]+v[4]<.55&&v[3]>.55&&v[5]>.55&&v[17]===1){
          setPaving(v,style);
        }else if((v[10]===23||v[10]===30)&&v[1]-v[4]<5.50&&v[4]>.25){
          var tint=paintMix(v.slice(7,10),style.wall,.21+style.age*.19);
          v[7]=tint[0];v[8]=tint[1];v[9]=tint[2];
          if(v[10]===23&&v[16]===0)v[23]=FLAG+style.age*(.65+(.35*(1-style.upkeep)));
        }
      }
      site.surfaceCondition=key;
    }
  }
  function market(b){
    var style=CONDITIONS.market;
    b.part("back-lane-surface",-939.90,.1865,1825.75,8.8,.373,24.75,style.paving,
      {material:24,wx:style.joints[0],wy:style.joints[1],detail:FLAG+style.age,phase:style.upkeep});
    // Pieces of differently aged infill are flush with the path.
    for(var [i,x,z,w,d,angle] of [[0,-939.28,1817.6,2.81,3.6,.11],[1,-936.34,1821.4,1.65,2.03,-.28],
      [2,-937.28,1827.8,2.98,3.17,-.17],[3,-941.22,1831.6,1.34,2.12,.24],[4,-937.6,1834.0,2.88,2.41,.17]]){
      var s=Math.sin(angle),c=Math.cos(angle);
      var points=[[-w*.47,-d*.42],[w*.17,-d*.48],[w*.49,-d*.11],[w*.41,d*.46],[-w*.42,d*.37]]
        .map(function([dx,dz]){return [x+dx*c+dz*s,z-dx*s+dz*c];});
      var lip=.395+i*.0011;
      patch(b,"tarmac-infill-"+i,points,lip,i%2?[.49,.469,.396]:[.311,.329,.304],{material:24,wx:.88,wy:.41,solid:false});
      var edge=points[2],last=points[3],mid=[(edge[0]+last[0])/2+.22,(edge[1]+last[1])/2];
      for(var [j,a,q] of [[0,edge,mid],[1,mid,last]])
        b.beam("infill-seam-"+i+"-"+j,[a[0],lip+.004,a[1]],[q[0],lip+.004,q[1]],.018,[.23,.235,.206],
          {material:21,glyph:"-",solid:false});
    }
    var gridX=-938.27,gridZ=1824.65;
    b.part("drain-pan",gridX,.392,gridZ,.64,.018,.91,[.208,.232,.209],{material:21,solid:false});
    for(var i=0;i<9;i++) b.part("drain-slot-"+i,gridX,.405,gridZ+(i-4)*.086,.542,.016,.039,i<2?RUST:STEEL,
      {material:21,glyph:"-",solid:false});
    PAPER.forEach(function(p,i){
      b.part("loose-paper-"+i,p.x,.406,p.z,p.w,.014,p.l,[.598,.558,.436],
        {yaw:p.turn,material:24,glyph:",",solid:false});
    });
    var shedX=-942.15,shedZ=1835.78;
    b.part("store-footing",shedX,.177,shedZ,3.44,.398,2.96,style.paving,{material:24});
    b.part("store-rear",shedX-1.58,1.79,shedZ,.21,2.81,2.95,[.439,.453,.38],{material:23,detail:1,parameter:FLAG+style.age,wx:.51,wy:.29});
    for(var side of [-1,1]){
      b.part("store-jamb-"+side,shedX-.15,1.79,shedZ+side*1.42,3.08,2.81,.19,[.439,.453,.38],{material:23,detail:1,wx:.51,wy:.29});
      b.part("store-post-"+side,shedX+1.56,1.78,shedZ+side*1.35,.124,2.82,.132,STEEL,{material:21});
    }
    b.part("store-roof",shedX,3.30,shedZ,3.83,.17,3.23,[.395,.356,.286],{material:22,roll:.10,wx:.46});
    b.part("collection-sign-back",shedX+1.82,2.69,shedZ,1.63,.38,.10,[.263,.332,.285],{yaw:Math.PI/2,material:23});
    b.text("collection-sign","RECLAIM",shedX+1.882,2.695,shedZ,CREAM,.174,{yaw:Math.PI/2});
    b.light("store-lamp",shedX+.99,2.75,shedZ-.75,[.87,.76,.55],6.8,{emission:1.2});
    for(var [i,x,z] of [[0,-942.78,1836.91],[1,-943.15,1836.86]])b.part("footing-bumper-"+i,x,.505,z,.27,.21,.28,RUST,{material:21});
  }
  function garden(b){
    var x=GARDEN[0][0],z=GARDEN[0][2];
    b.part("menu-holder",CARD.stand[0],.447,CARD.stand[2],.52,.134,.255,OAK,{material:26});
    b.part("menu-holder-slot",CARD.stand[0],.518,CARD.stand[2],.40,.013,.066,STEEL,{material:21,solid:false});
    b.part("dock-base",x,.381,z+.27,1.66,.039,1.68,[.547,.551,.49],{material:41,wx:.87,wy:.78,solid:false});
    b.part("charging-back",x,.655,z+.72,1.36,.536,.20,[.41,.463,.427],{material:21});
    b.part("charger-cap",x,.951,z+.75,1.48,.063,.31,[.61,.58,.457],{material:21});
    b.part("dock-indicator",x,.801,z+.604,.23,.066,.02,[.39,.71,.52],{material:6,emission:.67,solid:false,glyph:"-"});
    b.text("dock-number","07",x,.713,z+.581,CREAM,.096,{yaw:Math.PI});
    for(var side of [-1,1])b.part("guide-plate-"+side,x+side*.71,.408,z+.26,.095,.066,.56,[.58,.52,.38],{material:21});
    for(var [i,xx,zz,w,d] of [[0,1011.18,1657,.19,15.25],[1,1036.52,1664.94,7.8,.148],[2,1021.50,1667.26,10.4,.15]]){
      b.part("bronze-border-"+i,xx,.375,zz,w,.014,d,[.49,.452,.328],{material:21,solid:false,glyph:"-"});
    }
    for(var [i,x0,z0] of [[0,1010.27,1666.1],[1,1032.68,1668.44],[2,1042.94,1663.0]]) {
      b.part("court-light-plinth-"+i,x0,.444,z0,.323,.16,.34,[.55,.542,.45],{material:41});
      b.part("court-light-body-"+i,x0,.782,z0,.142,.632,.155,[.32,.371,.335],{material:21});
      b.part("court-light-lens-"+i,x0,1.078,z0,.173,.097,.183,[.83,.758,.545],{material:6,emission:.91});
      b.part("court-light-cap-"+i,x0,1.14,z0,.21,.042,.22,STEEL,{material:21});
    }
    // Recessed flush drain and polished service slabs around the café table row.
    b.part("terrace-drain-line",1024.36,.367,1663.48,17.07,.011,.224,[.379,.386,.32],{material:21,solid:false});
    for(var j=0;j<31;j++){
      b.part("terrace-drain-pin-"+j,1016.46+j*.52,.381,1663.48,.040,.012,.151,[.291,.31,.27],
        {material:21,solid:false,glyph:":"});
    }
  }
  function port(b){
    var xy=[[1977.8,-1280],[1981.9,-1280],[1981.9,-1208],[1977.8,-1208]];
    patch(b,"leveled-concrete",xy,.374,[.486,.458,.387],{material:24,wx:3.05,wy:4.8,solid:false});
    for(var [i,a,z] of [[0,1990.85,-1277.9],[1,1989.92,-1255.2],[2,1991.24,-1220.2]]){
      b.part("work-barrier-post-"+i,a,.735,z,.151,.75,.17,[.64,.471,.212],{material:21});
      b.part("work-barrier-foot-"+i,a,.401,z,.341,.098,.33,STEEL,{material:24});
      b.part("work-barrier-band-"+i,a,.868,z-.008,.162,.131,.188,[.214,.237,.197],{material:21});
    }
    for(var side of [-1,1])b.part("work-buffer-"+side,1986+side*3.68,.368,-1250,.114,.016,77.4,
      [.69,.604,.375],{material:6,emission:.04,glyph:"-",solid:false});
    for(var j=0;j<5;j++){
      var z=-1271.8+j*12.6;
      patch(b,"sealed-slab-"+j,[[1981.1,z],[1984.4,z+.10],[1984.55,z+.96],[1981.00,z+1.17]],.375,
        j%2?[.521,.496,.414]:[.379,.377,.327],{material:24,wx:1.2,wy:1.4,solid:false});
    }
    b.part("bench-stone",1979.45,.465,-1236.32,1.02,.229,2.46,[.45,.43,.356],{material:41});
    b.part("bench-cushion",1979.45,.654,-1236.32,1.05,.161,2.50,OAK,{material:26,glyph:"="});
    b.part("tool-locker",1978.73,1.111,-1241.93,1.182,1.489,2.24,[.386,.435,.395],{material:21});
    b.part("tool-locker-lintel",1978.73,1.872,-1241.93,1.29,.095,2.363,[.492,.512,.434],{material:21});
    b.text("locker-code","D-09",1979.357,1.55,-1241.91,[.78,.68,.45],.185,{yaw:Math.PI/2});
  }
  function author(b){
    b.site("banyan-service-lane","榕樹里 · 清運巷",0,0,"市場背街留出推車道、補丁路面、舊排水和收集棚",market,{kind:"service-lane",surfaceCondition:"market"});
    b.site("cafe-service-terrace","滨江花园 · 咖啡露台保洁廊",0,0,"平整石板、铜边排水、近地灯和咖啡露台的清洁机充电位",garden,{kind:"service-lane",surfaceCondition:"garden"});
    b.site("port-maintained-walk","东港修造街 · 轮班补修道",0,0,"原有机修匝道一侧保留补缝、轮班等候座和翻新的隔离线",port,{kind:"service-lane",surfaceCondition:"workshop"});
    finishSurfaces(b);
  }
  return Object.freeze({author:author,revisits:function(id){return !!blocks[id];},CONDITIONS:CONDITIONS,MARKET:MARKET,BAGS:BAGS,PAPER:PAPER,GARDEN:GARDEN,
    CARD:CARD,LEAVES:LEAVES,WALKS:WALKS,SPAWNS:SPAWNS});
});
