/* Coordinates follow the existing flat lawn beside the park's ball courts. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-lighting.js"):root.CityShuttleLighting);
  if(node)module.exports=api;
  if(root)root.CityShuttleSnowSites=api;
})(typeof window!=="undefined"?window:globalThis,function(Lighting){
  "use strict";
  var ID="park-snow-play",NAME="山海绿廊 · 雪地球场";
  var participants=[
    {id:ID+"-lu",name:"陆汀",x:-2253,y:.5,z:-447,yaw:.37,profile:13},
    {id:ID+"-shen",name:"沈秋",x:-2247,y:.5,z:-449,yaw:-.54,profile:19},
    {id:ID+"-peng",name:"何苇",x:-2242,y:.5,z:-447,yaw:-1.19,profile:10}
  ];
  var SITE=Object.freeze({id:ID,name:NAME,x:-2251,y:.5,z:-447,radius:26,participants:participants});
  var SPAWN=Object.freeze({id:ID,name:NAME,x:-2251,y:.5,z:-440,yaw:Math.atan2(-2,7),pitch:-.073});
  var FRAME=[.194,.258,.237],WOOD=[.54,.39,.26],SAND=[.444,.446,.402];
  var STEEL={material:21},SLATS={material:26,wx:.49,wy:.20},FOUND={material:24,wx:1.22,wy:.89};

  function bench(b,id,x,z){
    for(var side of [-1,1]){
      var at=x+side*.81;
      b.beam(id+"-rear-leg-"+side,[at,.51,z-.237],[at,.958,z-.205],.104,FRAME,STEEL);
      b.beam(id+"-front-leg-"+side,[at,.511,z+.233],[at,.959,z+.193],.104,FRAME,STEEL);
      b.beam(id+"-seat-frame-"+side,[at,.94,z-.265],[at,.94,z+.252],.081,FRAME,STEEL);
      b.beam(id+"-upright-"+side,[at,.91,z-.208],[at,1.369,z-.321],.073,FRAME,STEEL);
      b.beam(id+"-arm-"+side,[at,1.118,z-.271],[at,1.118,z+.18],.044,FRAME,STEEL);
    }
    for(var i=0;i<5;i++)b.part(id+"-seat-"+i,x,.982,z-.219+i*.110,2.18,.062,.092,WOOD,SLATS);
    for(var i=0;i<3;i++)b.part(id+"-back-"+i,x,1.147+i*.097,z-.253-i*.024,2.18,.083,.041,WOOD,SLATS);
  }
  function lantern(b,id,x,z){
    b.cylinder(id+"-socket",x,.613,z,.158,.224,.158,FRAME,STEEL);
    b.cylinder(id+"-pole",x,2.17,z,.059,2.95,.059,FRAME,STEEL);
    b.beam(id+"-gooseneck",[x,3.55,z],[x,3.77,z+.34],.073,FRAME,STEEL);
    b.beam(id+"-bow",[x,3.77,z+.34],[x,3.70,z+.66],.067,FRAME,STEEL);
    b.cylinder(id+"-hat",x,3.65,z+.65,.247,.135,.233,FRAME,{...STEEL,parameter:.62});
    b.cylinder(id+"-glass",x,3.565,z+.65,.159,.058,.157,[.82,.753,.599],
      {material:6,detail:Lighting.TERRACE_LENS,emission:.77,solid:false});
    b.part(id+"-nearby-light",x,3.530,z+.65,.087,.025,.087,[.94,.826,.616],
      {material:6,detail:Lighting.TERRACE_LENS,emission:2.18,parameter:8,solid:false});
  }
  function author(b){
    b.site(ID,NAME,SITE.x,SITE.z,"球场北缘有窄石径、木椅和低眩光路灯，中段草地向行人开放。",function(){
      b.part("park-walk",1.17,.486,-10.63,29.4,.088,2.47,SAND,FOUND);
      for(var i=0;i<12;i++)b.part("walk-joint-"+i,-12.06+i*2.37,.532,-10.63,.025,.007,2.39,FRAME,{material:21,solid:false});
      bench(b,"west-seat",-9.31,-11.08);
      bench(b,"middle-seat",1.46,-11.17);
      bench(b,"east-seat",11.27,-11.06);
      lantern(b,"west-lantern",-6.71,-11.42);
      lantern(b,"east-lantern",8.59,-11.48);
      for(var side of [-1,1]){
        var x=side===-1?-13.46:14.72,z=-13.82+side*.63;
        b.tree("edge-tree-"+side,x,z,[[0,0,0,.17,3.26,.12,.28],
          [.11,1.54,.08,-.81,2.80,.23,.109],[.15,2.04,.14,1.21,3.22,-.47,.117],
          [.13,2.36,.13,.35,3.53,.84,.077]],
          [[.08,3.66,.09,1.31,1.09,1.19],[-.78,3.05,.22,.86,.71,.88],
          [1.13,3.50,-.43,.96,.82,.77],[.32,3.79,.83,.75,.74,.66]],
          side===-1?[.251,.414,.279]:[.322,.454,.291],SITE.y);
      }
      b.part("notice-post",3.98,1.322,-11.36,.103,1.64,.104,FRAME,STEEL);
      b.part("notice-frame",3.98,1.813,-11.30,1.46,.46,.081,FRAME,STEEL);
      b.part("notice-enamel",3.98,1.813,-11.251,1.37,.386,.036,[.326,.477,.414],STEEL);
      b.text("park-common","PARK GREEN",3.98,1.821,-11.221,[.854,.896,.793],.111);
    },{kind:"park"});
  }
  return Object.freeze({SITE:SITE,SPAWN:SPAWN,author:author});
});
