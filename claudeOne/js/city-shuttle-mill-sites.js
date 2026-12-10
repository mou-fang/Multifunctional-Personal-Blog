/* The ground floor of an existing parcel opens onto three real village streets. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-alley.js"):root.CityShuttleAlley);
  if(node)module.exports=api;
  if(root)root.CityShuttleMillSites=api;
})(typeof window!=="undefined"?window:globalThis,function(Alley){
  "use strict";
  var ID="weavers-mill",STREET=.3775,FLOOR=.502,UPPER=3.29,LOWER=6.04,CEILING=STREET+LOWER;
  var ENTRY=5.42,EXIT=9.19,CROSS=12.44,STAIR={x:1.77,bottom:20.08,top:12.15,steps:18};
  var MILL={x:2.13,z:4.91,axisX:2.96,axisY:1.579,axisZ:4.91},
    COUNTER={x:10.24,y:FLOOR+.889,z:6.87},CUSTOMER={x:10.24,z:5.987};
  var WORN=[.511,.45,.365],PAVING=[.467,.467,.410],GREEN=[.333,.459,.371],
    IVORY=[.684,.646,.526],OXIDE=[.498,.305,.238],DARK=[.271,.307,.274],BROWN=[.458,.337,.237];
  var TILE={material:24,wx:.316,wy:.252},BRICK={material:23,detail:1,wx:.35,wy:.235};
  var WASH={material:23,detail:2,wx:.238,wy:.225},TIN={material:22,wx:.158,wy:.177},METAL={material:21},
    WOOD={material:26},MESH={material:10,detail:4,wx:.107,wy:.146,solid:false};

  function turn(a,b,c){
    return Array.from({length:9},function(_,i){var t=i/8,s=1-t;
      return [s*s*a[0]+2*s*t*b[0]+t*t*c[0],s*s*a[1]+2*s*t*b[1]+t*t*c[1],s*s*a[2]+2*s*t*b[2]+t*t*c[2]];});
  }
  function create(lot,market,rear,side){
    var X=lot.left,Z=lot.north,W=lot.w,D=lot.d,lane=side.cross-X;
    var backStart=rear.cross-Z;
    lot.lowerHallHeight=LOWER;
    function wp(p){return [X+p[0],p[1],Z+p[2]];}
    var inAt=[ENTRY,FLOOR,1.56],outAt=[EXIT,FLOOR,D-1.58];
    var north=[[ENTRY,STREET,-3.25],[ENTRY,STREET,0],inAt];
    var corner=turn([ENTRY,FLOOR,CROSS-1.18],[ENTRY,FLOOR,CROSS],[ENTRY+1.16,FLOOR,CROSS]);
    var exit=turn([EXIT-1.09,FLOOR,CROSS],[EXIT,FLOOR,CROSS],[EXIT,FLOOR,CROSS+1.06]);
    var through=north.concat(corner,exit,[outAt,[EXIT,STREET,D+.035],[EXIT,STREET,backStart],
      [EXIT+2.85,STREET,backStart]]);
    var link=north.concat(corner,[[W-1.53,FLOOR,CROSS],[W+.021,STREET,CROSS],[lane,STREET,CROSS],
      [lane,STREET,CROSS-4.65]]);
    var customer=[[ENTRY-2.8,STREET,market.cross-Z],...north,
      ...turn([ENTRY,FLOOR,2.38],[ENTRY,FLOOR,3.50],[ENTRY+1.15,FLOOR,3.50]),
      ...turn([CUSTOMER.x-1.05,FLOOR,3.50],[CUSTOMER.x,FLOOR,3.50],[CUSTOMER.x,FLOOR,4.58]),
      [CUSTOMER.x,FLOOR,CUSTOMER.z]];
    var worker=[[STAIR.x+2.50,FLOOR,STAIR.bottom+.59],[STAIR.x,FLOOR,STAIR.bottom+.59],[STAIR.x,FLOOR,STAIR.bottom],
      [STAIR.x,UPPER,STAIR.top],[STAIR.x,UPPER,8.60],[STAIR.x,UPPER,6.71]];
    function walk(id,line,people,corridor,profiles,extra){return Object.assign({id:ID+"-"+id,points:line.map(wp),people:people,
      speed:1.10,spread:.43,corridor:corridor,laneOffset:Math.min(.50,corridor*.78),profiles:profiles},extra);}
    function fly(id,line,eye){return {id:ID+"-"+id,site:"metro/shijing-east",precise:true,
      points:line.map(function(p){return wp([p[0],p[1]+(eye||1.72),p[2]]);})};}
    var walks=[walk("through",through,3,.64,[3,19,20]),
      walk("side",link,1,.49,[2]),
      walk("sweet-bowl",customer,1,.52,[23],{phase:.37,visit:{mode:"buy",seconds:7.5},appearance:{jewelry:3}}),
      walk("loft-clerk",worker,1,.16,[21],{speed:.82,followTreads:true,visit:{mode:"inspect",seconds:3.8}})];
    function spawn(id,name,x,y,z,yaw,pitch){return {id:ID+"-"+id,name:"穿樓豆坊 · "+name,x:X+x,y:y,z:Z+z,yaw:yaw,pitch:pitch};}
    var spawns=[spawn("market","市集門口",ENTRY,2.12,-2.57,Math.PI,.034),
      spawn("junction","室內折巷",6.78,2.26,10.28,1.785,-.102),
      spawn("side","東側夾巷",lane,2.18,CROSS+.26,-1.54,.034),
      spawn("counter","豆花窗口",7.57,2.36,3.26,2.50,-.12),
      spawn("stairs","夾層木梯",4.72,2.32,17.42,-.482,.144)];
    function author(b){
      var key=ID+"-";
      function part(id,x,y,z,w,h,d,tint,options){b.part(key+id,X+x,y,Z+z,w,h,d,tint,options);}
      function box(id,x0,x1,y0,y1,z0,z1,tint,options){part(id,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,tint,options);}
      function beam(id,a,c,w,tint,options){b.beam(key+id,wp(a),wp(c),w,tint,options);}
      function cylinder(id,x,y,z,rx,h,rz,tint,options){b.cylinder(key+id,X+x,y,Z+z,rx,h,rz,tint,options);}
      function slab(id,x0,x1,z0,z1,y,tint){box(id,x0,x1,y-.216,y,z0,z1,tint,TILE);}
      function grade(id,axis,cross,width,start,end,low,high){Alley.approach(b,{id:key+id,axis:axis,
        cross:cross+(axis==="x"?Z:X),start:start+(axis==="x"?X:Z),end:end+(axis==="x"?X:Z),width:width,low:low,high:high});}
      function lamp(id,x,y,z,w,d,tint){
        part(id+"-case",x,y+.072,z,w+.083,.109,d+.064,GREEN,METAL);
        part(id+"-glass",x,y,z,w,.034,d,tint,{material:6,emission:2.31,parameter:6.9,solid:false});
      }
      function sign(id,x,y,z,w,h,yaw,index){Alley.chineseSign(b,key+id,X+x,y,Z+z,w,h,yaw,index,GREEN);}

      var northGap=[ENTRY-1.66,ENTRY+1.66],southGap=[EXIT-1.68,EXIT+1.68],sideGap=[CROSS-1.73,CROSS+1.73];
      var recess=lot.w*.320,recessW=lot.type==="b"?1.92:1.58,doorL=recess-recessW/2,doorR=recess+recessW/2;
      box("west-bearing-wall",.012,.27,STREET,CEILING,0,D,WORN,BRICK);
      box("north-left-masonry",.24,northGap[0],STREET,CEILING,.012,.27,WORN,BRICK);
      box("north-right-masonry",northGap[1],W-.24,STREET,CEILING,.012,.27,WORN,BRICK);
      box("north-lintel",northGap[0],northGap[1],3.28,CEILING,.012,.27,WORN,BRICK);
      box("east-near-masonry",W-.25,W-.01,STREET,CEILING,0,sideGap[0],WORN,BRICK);
      box("east-far-masonry",W-.25,W-.01,STREET,CEILING,sideGap[1],D,WORN,BRICK);
      box("east-lintel",W-.25,W-.01,3.14,CEILING,sideGap[0],sideGap[1],WORN,BRICK);
      box("south-west-pier",.24,doorL,STREET,CEILING,D-.244,D-.011,WORN,BRICK);
      box("south-central-pier",doorR,southGap[0],STREET,CEILING,D-.244,D-.011,WORN,BRICK);
      box("south-east-pier",southGap[1],W-.24,STREET,CEILING,D-.244,D-.011,WORN,BRICK);
      box("south-rear-door-head",doorL,doorR,3.49,CEILING,D-.244,D-.011,WORN,BRICK);
      box("south-transom",southGap[0],southGap[1],3.18,CEILING,D-.244,D-.011,WORN,BRICK);
      box("stock-divider",.27,6.84,FLOOR,CEILING-.012,D-.85,D-.71,WORN,BRICK);

      slab("main-floor",.02,W-1.52,1.55,D-1.56,FLOOR,PAVING);
      slab("bottom-stair-landing",.27,6.84,D-1.568,D-1.083,FLOOR,PAVING);
      slab("floor-east-near",W-1.53,W-.025,1.55,sideGap[0],FLOOR,PAVING);
      slab("floor-east-far",W-1.53,W-.025,sideGap[1],D-1.56,FLOOR,PAVING);
      slab("headstone-left",.02,northGap[0]-.02,.27,1.57,FLOOR,PAVING);
      slab("headstone-right",northGap[1]+.02,W-.027,.27,1.57,FLOOR,PAVING);
      grade("street-ramp","z",ENTRY,3.34,-.02,1.57,STREET,FLOOR);
      grade("rear-ramp","z",EXIT,3.38,D-1.57,D+.03,FLOOR,STREET);
      grade("side-ramp","x",CROSS,3.48,W-1.54,W+.015,FLOOR,STREET);
      for(var i=0;i<6;i++){
        var z=1.95+i*1.31;
        part("flush-drain-"+i,3.72,FLOOR+.003,z,.146,.009,1.21,DARK,{material:22,wy:.045,solid:false});
      }
      for(var [i,u] of [[ENTRY,1.73],[ENTRY,8.44],[7.15,CROSS],[EXIT,14.05],[EXIT,D-1.79]].entries()){
        part("traffic-inlay-"+i,u[0],FLOOR+.005,u[1],.194,.012,.456,[.629,.533,.349],{material:24,solid:false});
      }
      for(var side of [-1,1]){
        part("front-door-jamb-"+side,ENTRY+side*1.675,1.81,.097,.149,2.86,.337,GREEN,METAL);
        part("rear-door-jamb-"+side,EXIT+side*1.694,1.78,D-.134,.139,2.81,.221,GREEN,METAL);
        part("side-door-jamb-"+side,W-.108,1.78,CROSS+side*1.743,.224,2.81,.142,GREEN,METAL);
      }
      part("patched-corrugated-awning",ENTRY,3.448,-.44,4.34,.132,1.46,[.542,.419,.292],{material:22,wx:.147,wy:.187,pitch:.095});
      part("awning-zinc-repair",ENTRY-1.17,3.46,-.471,1.30,.095,1.13,[.458,.478,.423],{material:22,wx:.161,pitch:.094});
      beam("awning-gutter",[ENTRY-2.18,3.35,-1.14],[ENTRY+2.18,3.32,-1.14],.11,GREEN,METAL);
      beam("awning-downspout",[ENTRY-2.11,3.36,-.091],[ENTRY-2.11,.60,-.091],.078,DARK,METAL);
      sign("street-sign",ENTRY,3.71,-.11,3.02,.573,Math.PI,35);
      sign("side-opening-sign",W+.099,3.47,CROSS,2.21,.44,Math.PI/2,36);
      lamp("entry-tube",ENTRY,3.325,.425,1.05,.141,[.91,.84,.63]);

      var edge0=STAIR.bottom,edge1=STAIR.top;
      for(var i=0;i<STAIR.steps;i++){
        var f=(i+.5)/STAIR.steps,y=FLOOR+(UPPER-FLOOR)*f,z=edge0+(edge1-edge0)*f;
        part("step-"+i,STAIR.x,y-.104,z,1.99,.208,(edge0-edge1)/STAIR.steps+.013,i%6===2?[.450,.377,.275]:BROWN,WOOD);
        part("step-edge-"+i,STAIR.x,y+.003,z+.145,1.935,.018,.061,[.408,.38,.304],{material:21,solid:false});
      }
      for(var side of [-1,1]){
        var x=STAIR.x+side*1.014;
        beam("stair-stringer-"+side,[x,FLOOR-.14,edge0],[x,UPPER-.14,edge1],.154,GREEN,METAL);
        beam("stair-handrail-"+side,[x,FLOOR+.98,edge0],[x,UPPER+.98,edge1],.058,GREEN,METAL);
        for(var j=0;j<7;j++){
          var f=j/6,y=FLOOR+(UPPER-FLOOR)*f,z=edge0+(edge1-edge0)*f;
          part("stair-upright-"+side+"-"+j,x,y+.451,z,.053,1.00,.061,GREEN,METAL);
        }
      }
      box("loft-deck",.27,4.07,UPPER-.219,UPPER,5.81,edge1+.012,[.515,.389,.259],WOOD);
      part("loft-rail-mesh",4.017,UPPER+.47,8.955,.051,.875,6.21,GREEN,MESH);
      beam("loft-rail-grip",[4.017,UPPER+1.02,5.84],[4.017,UPPER+1.02,12.11],.083,GREEN,METAL);
      for(var [i,z] of [6.01,7.92,10.02,12.0].entries()){
        part("loft-rail-post-"+i,4.017,UPPER+.49,z,.084,1.05,.10,GREEN,METAL);
        beam("loft-support-"+i,[3.91,UPPER-.192,z],[.31,UPPER-.192,z],.147,GREEN,METAL);
      }
      for(var [i,z] of [6.18,8.21,10.24].entries()){
        part("sack-shelf-"+i,.670,UPPER+.661,z,.67,.143,1.68,BROWN,WOOD);
        for(var [j,u] of [[6.04,0],[6.50,.13],[6.92,.02]].entries()){
          part("bean-sack-"+i+"-"+j,.525,UPPER+.959+u[1],z+(u[0]-6.50)*1.06,.418,.48+u[1],.39,
            i===1?[.568,.473,.323]:[.619,.536,.378],{material:13,yaw:(i-j)*.075});
        }
      }
      part("loft-rack-guard",.303,UPPER+.912,8.31,.084,1.78,6.29,DARK,METAL);
      lamp("loft-tube",2.27,5.841,9.67,.091,1.11,[.854,.837,.685]);
      lamp("underside-tube",3.27,UPPER-.303,8.89,.121,1.18,[.947,.838,.602]);

      var m=MILL;
      box("mill-station-splashback",.251,.375,FLOOR,2.81,2.02,7.43,IVORY,WASH);
      part("mill-leg-base",m.x,FLOOR+.329,m.z,1.23,.658,1.23,GREEN,METAL);
      part("mill-spill-tray",m.x,FLOOR+.751,m.z,1.53,.128,1.54,[.586,.556,.451],METAL);
      cylinder("mill-fixed-lower-stone",m.x,FLOOR+.908,m.z,.654,.181,.656,[.523,.526,.481],{material:27,wx:.28,wy:.29});
      part("mill-crank-housing",m.x+.69,m.axisY,m.z,.291,.393,.39,[.434,.477,.389],METAL);
      cylinder("mill-drip-basin",m.x,FLOOR+.499,m.z+.88,.32,.24,.23,[.516,.526,.431],METAL);
      cylinder("mill-basin-rim",m.x,FLOOR+.621,m.z+.88,.34,.046,.25,[.635,.624,.511],METAL);
      for(var [i,z] of [2.88,6.59,7.31].entries()){
        cylinder("stoneware-jar-"+i,.84,FLOOR+.372,z,.311+i*.029,.734,.30,[.491,.363,.258],TILE);
        cylinder("stoneware-lid-"+i,.84,FLOOR+.757,z,.32+i*.029,.067,.31,[.571,.46,.301],TILE);
      }
      box("scullery-tile-band",.23,.31,.541,2.76,13.11,17.25,IVORY,WASH);
      var c=COUNTER;
      box("shop-base",7.89,12.79,FLOOR,c.y-.083,c.z-.385,c.z+.398,GREEN,WASH);
      box("shop-worktop",7.79,12.94,c.y-.083,c.y,c.z-.457,c.z+.487,[.644,.617,.516],TILE);
      box("retail-sugar-brass-rail",7.921,12.84,c.y+.014,c.y+.074,c.z+.392,c.z+.447,[.601,.505,.317],METAL);
      box("shop-kickplate",7.89,12.80,FLOOR+.019,FLOOR+.213,c.z-.427,c.z-.375,[.273,.345,.298],TIN);
      part("service-window-ledge",10.59,3.22,c.z,5.05,.117,.754,GREEN,METAL);
      for(var [i,x] of [8.03,12.68].entries())part("counter-hanging-frame-"+i,x,4.72,c.z,.069,2.99,.067,GREEN,METAL);
      sign("counter-sign",10.43,3.08,c.z-.303,3.58,.49,Math.PI,36);
      for(var i=0;i<3;i++){
        var x=8.57+i*.53;
        cylinder("syrup-pot-"+i,x,c.y+.196,c.z-.022,.164,.38,.171,i===0?OXIDE:i===1?WORN:GREEN,WASH);
        cylinder("syrup-lid-"+i,x,c.y+.405,c.z-.022,.177,.041,.181,IVORY,METAL);
        beam("syrup-spoon-"+i,[x+.073,c.y+.383,c.z-.009],[x+.166,c.y+.538,c.z+.115],.033,IVORY,METAL);
      }
      for(var i=0;i<5;i++)cylinder("nested-bowl-"+i,12.14,c.y+.032+i*.036,c.z-.016,.169,.054,.161,IVORY,{material:27});
      box("back-washing-bench",8.23,12.84,FLOOR+.331,FLOOR+.838,8.39,9.095,GREEN,WASH);
      box("back-wash-top",8.16,12.93,FLOOR+.829,FLOOR+.904,8.32,9.136,IVORY,TILE);
      cylinder("stockpot-base",11.87,FLOOR+1.166,8.734,.382,.528,.384,[.541,.563,.494],METAL);
      cylinder("stockpot-lid",11.87,FLOOR+1.458,8.734,.398,.058,.400,[.582,.591,.524],METAL);
      beam("stockpot-handle",[11.68,FLOOR+1.526,8.74],[12.058,FLOOR+1.526,8.74],.074,GREEN,METAL);
      lamp("counter-tube",10.36,3.02,c.z+.38,1.44,.14,[.95,.864,.647]);

      beam("ceiling-water-feed",[.52,5.81,.46],[.52,5.71,D-.4],.124,OXIDE,METAL);
      for(var [i,z] of [2.58,8.81,12.77,19.44].entries()){
        var h=i===1?6.08:5.70;
        beam("hanging-conduit-"+i,[.53,h,z],[W-.36,h+.11,z+.31],.095,i===1?OXIDE:DARK,METAL);
        part("pipe-wall-saddle-"+i,W-.282,h+.09,z+.305,.174,.24,.24,GREEN,METAL);
      }
      lamp("turn-lamp",6.48,4.85,CROSS+.76,1.14,.12,[.89,.851,.662]);
      lamp("back-lamp",EXIT,3.80,17.66,1.01,.136,[.85,.859,.726]);
      part("drain-cleanout",W-.41,.928,14.02,.274,.594,.686,OXIDE,METAL);
    }
    return {id:ID,x:X,z:Z,w:W,d:D,market:market,side:side,rear:rear,author:author,walks:walks,spawns:spawns,world:wp,
      passages:[fly("main-passage",through.slice(0,-1)),fly("side-passage",link.slice(0,-1)),
        fly("loft",worker.slice(2).map(function(p){return [p[0]+.16,p[1],p[2]];}),1.55)]};
  }
  return Object.freeze({create:create,ID:ID,STREET:STREET,FLOOR:FLOOR,UPPER:UPPER,MILL:MILL,COUNTER:COUNTER,CUSTOMER:CUSTOMER});
});
