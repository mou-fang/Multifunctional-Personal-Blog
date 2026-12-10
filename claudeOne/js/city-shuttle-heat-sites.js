/* A cooling station reuses the existing steel canopy in Loom Lane. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-alley"):root.CityShuttleAlley);
  if(node)module.exports=api;
  if(root)root.CityShuttleHeatSites=api;
})(typeof window!=="undefined"?window:globalThis,function(Alley){
  "use strict";
  var ID="loom-lane-cooling",NAME="棉织巷 · 檐下乘凉点",X=-1209.88,Y=.3775,Z=2136.2;
  var spawn={id:ID,name:NAME,x:-1192.7,y:Y,z:Z,yaw:-Math.PI/2,pitch:-.02};
  var fan={x:-1211.50,y:Y,z:2135.40,yaw:Math.PI/2};
  var host={x:X,y:Y,z:2136.90,yaw:Math.PI/2};
  var people=[
    {name:"吴师傅",role:"bottle",seat:true,pace:1.30,delay:.25,
      route:[[-1199.9,Y,2135.4],[-1204.5,Y,2135.4],[-1210.10,Y,2135.4]]},
    {name:"林小满",role:"fan",pace:1.09,delay:1.45,
      route:[[-1197.6,Y,2136.9],[-1206.1,Y,2136.9],[-1207.4,Y,2135.4],[-1208.5,Y,2135.4]]},
    {name:"陈叔",role:"ticket",pace:1.03,delay:2.65,
      route:[[-1195.2,Y,2135.4],[-1203.3,Y,2135.4],[-1207.1,Y,2135.4]]}
  ];
  var site=Object.freeze({id:ID,name:NAME,x:X,y:Y,z:Z,host:host,fan:fan,people:people});
  var metal=[.32,.37,.31],timber=[.55,.41,.28],enamel=[.42,.58,.53],warm=[.88,.76,.48];

  function counter(b){
    var x=-.62,z=1.59;
    b.part("tabletop",x,.378+.82,z,1.23,.052,.47,timber,{material:26,wx:.56,wy:.19});
    for(var side of [-1,1]){
      for(var end of [-1,1]){
        b.beam("counter-leg-"+side+"-"+end,[x+side*.53,.38,z+end*.18],
          [x+side*.49,1.17,z+end*.16],.038,metal,{material:21});
      }
      b.part("counter-brace-"+side,x+side*.49,.705,z,.032,.038,.36,metal,{material:21});
    }
    b.part("water-jug",x-.24,1.37,z,.35,.296,.30,enamel,{material:21});
    b.part("water-jug-lid",x-.24,1.53,z,.369,.045,.315,[.84,.82,.68],{material:27});
    b.part("water-tap",x-.24,1.26,z-.167,.064,.11,.084,[.22,.30,.27],{material:27});
    b.part("paper-tray",x+.21,1.218,z-.05,.301,.023,.249,[.53,.35,.23],{material:26});
    for(var i=0;i<5;i++)
      b.part("fan-ticket-"+i,x+.17+i*.014,1.243+i*.0015,z-.06,.159,.005,.072,warm,{material:23,yaw:-.23+i*.07,solid:false});
    b.cylinder("spare-cup",x+.43,1.272,z+.05,.059,.098,.059,[.82,.82,.73],{material:27});
  }
  function author(b){
    b.site(ID,NAME,X,Z,"棉织巷原有铁棚下的公共茶水、临时风扇轮候位和步行通道。",function(){
      counter(b);
      var index=Alley.SIGNS.findIndex(function(sign){return sign[0]==="吹風請取號";});
      var signX=-1205.45-X,signY=3.47;
      for(var side of [-1,1]){
        b.beam("sign-hanger-"+side,[signX,3.66,side*.64],[signX,4.17,side*.64],.023,metal,{material:21});
      }
      Alley.chineseSign(b,"take-a-ticket",signX,signY,0,1.72,.48,Math.PI/2,index,metal,true);
      for(var person of people){
        var end=person.route.at(-1),x=end[0]-X,z=end[2]-Z;
        b.part("queue-line-"+person.name,x,Y+.004,z,.033,.008,.49,warm,{material:23,solid:false});
      }
    });
  }
  return Object.freeze({SITE:site,SPAWN:Object.freeze(spawn),author:author});
});
