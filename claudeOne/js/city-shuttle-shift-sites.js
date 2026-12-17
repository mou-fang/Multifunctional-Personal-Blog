/* Shared floor and links to the existing riverfront streets. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleShiftSites=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var SITE=Object.freeze({id:"silver-shift-lane",name:"银湾交班巷",x:-1322,y:.40,z:492});
  var BOUNDS=Object.freeze([SITE.x-37,SITE.x+29,SITE.z-17,SITE.z+20]);
  var STONE={material:41,wx:1.12,wy:.58},PATCH={material:24,wx:.81,wy:.63};
  var METAL={material:22,wx:.105,wy:.064,solid:false};
  var PAVERS=[.52,.546,.544],SETTS=[.388,.401,.394],CONCRETE=[.473,.489,.474];

  function world(x,z,y=SITE.y){return [SITE.x+x,y,SITE.z+z];}
  function spawn(suffix,name,x,z,aimX,aimZ){
    return Object.freeze({id:SITE.id+"-"+suffix,name:SITE.name+" · "+name,
      x:SITE.x+x,y:SITE.y,z:SITE.z+z,yaw:Math.atan2(aimX-x,z-aimZ),pitch:-.067});
  }
  var SPAWNS=Object.freeze([
    spawn("back-window","旧巷便饭窗",-16.7,-1.5,-13.6,3.4),
    spawn("street-entry","石廊门厅",16.4,-.7,14.5,-6.15)
  ]);
  function passage(suffix,points){
    return {id:SITE.id+"-"+suffix,site:"metro/"+SITE.id,precise:true,
      points:points.map(function(p){return world(p[0],p[1],(p[2]??SITE.y)+1.64);})};
  }
  var PASSAGES=Object.freeze([
    passage("crossing",[[-39,0,.36],[-33,0],[-16,0],[9.2,0],[26.4,0]]),
    passage("homes",[[9.2,0],[9.2,17.3],[9.2,27,.36],[9.2,39,.36]]),
    passage("river",[[26.4,0],[26.4,18],[66,18,.36],[66,60,.35],[113,60,.35],[113,159,.37],[115,160,.37]])
  ]);
  function floor(b,id,a,c,z0,z1,top,tint,material){
    b.part(id,(a+c)*.5,top-.065,(z0+z1)*.5,c-a,.13,z1-z0,tint,material);
  }
  function drains(b){
    b.part("stone-trench",-5.2,.403,2.95,48.5,.008,.14,[.247,.279,.280],
      {material:24,solid:false});
    for(var i=0;i<13;i++){
      var x=-26.8+i*3.61;
      b.part("trench-grate-"+i,x,.409,2.95,.67,.014,.23,[.26,.295,.296],METAL);
      for(var t=-2;t<=2;t++)b.part("trench-slot-"+i+"-"+t,x+t*.105,.417,2.95,.029,.003,.17,[.126,.172,.177],
        {material:21,solid:false});
    }
    b.part("service-inlet",11.35,.405,14.2,.45,.012,.59,[.29,.32,.31],METAL);
    b.part("relief-run",11.35,.405,15.45,.13,.011,2.1,[.28,.30,.28],METAL);
  }
  function patchwork(b){
    var strips=[
      [-25.5,8.6,2.5,1.3,.006],[-19.25,6.25,3.6,.48,-.033],[-15.9,15.1,2.6,.82,.024],
      [-3.9,8.4,3.5,.65,.052],[-.43,4.65,1.2,1.18,-.061],[4.8,14.3,2.3,.61,.028],
      [15.4,15.8,2.36,1.25,-.016],[21.2,4.6,3.6,.47,-.030],[24.05,8.9,1.61,.82,.038]
    ];
    for(var i=0;i<strips.length;i++){
      var p=strips[i];
      b.part("old-slab-repair-"+i,p[0],.405,p[1],p[2],.009,p[3],
        i%3===1?[.385,.397,.384]:[.511,.510,.475],{...PATCH,solid:false,yaw:p[4]});
    }
    for(var i=0;i<13;i++){
      var x=i*3.90-25.8;
      b.part("paving-joint-"+i,x,.405,-2.17,.024,.011,1.61,[.32,.359,.36],
        {material:41,solid:false});
    }
  }
  function wayfinding(b){
    var powder=[.354,.408,.414],steel={material:21};
    // Inside shoulder of the L, on the rear slab. The plate is readable
    // from the approach but no longer projects over either flight leg.
    var x=28.04,z=16.75;
    b.part("river-direction-post",x+.51,SITE.y+.59,z-.03,.070,1.18,.073,powder,steel);
    b.part("river-direction-plate",x,1.58,z,1.12,.27,.046,[.215,.287,.303],steel);
    b.text("river-direction","RIVER WALK",x+.01,1.59,z-.031,[.84,.866,.841],.082,{yaw:Math.PI});
    b.part("service-address-plate",10.95,1.32,18.70,.88,.30,.059,[.273,.334,.324],steel);
    b.part("service-address-stem",11.36,.86,18.70,.07,.92,.051,powder,steel);
    b.text("service-address","LANE 06",10.95,1.33,18.661,[.88,.86,.753],.090,{yaw:Math.PI});
  }
  function author(b){
    b.site(SITE.id,SITE.name,SITE.x,SITE.z,"石廊临街门厅和旧巷便饭铺共享同一条步行街，巷口接居民侧弄，东端折向滨江步道。",function(){
      floor(b,"stone-doorfront",-30.6,28.8,-17,-3,.40,PAVERS,STONE);
      floor(b,"connecting-pavers",-34.6,28.8,-3,3,.40,SETTS,STONE);
      floor(b,"rear-concrete",-30.6,28.8,3,18.7,.40,CONCRETE,PATCH);
      floor(b,"north-mouth",7.10,11.32,18.7,21.86,.40,CONCRETE,PATCH);
      floor(b,"west-landing",-39.5,-34.6,-2.3,2.3,.38,CONCRETE,PATCH);
      floor(b,"river-link-threshold",28.8,35.65,16.3,19.64,.38,SETTS,STONE);
      floor(b,"river-link-west",35.65,44.86,16.3,19.64,.38,SETTS,STONE);
      drains(b);patchwork(b);wayfinding(b);
    });
  }
  return Object.freeze({SITE:SITE,BOUNDS:BOUNDS,SPAWNS:SPAWNS,PASSAGES:PASSAGES,world:world,author:author});
});
