/* The Mist Bell is an original, suspended observatory converted into a duelling ring. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-geometry.js"):root.CityShuttleGeometry,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleDuelStage=api;
})(typeof window!=="undefined"?window:globalThis,function(G,Actors){
  "use strict";
  var NAME="雾钟悬台",ORIGIN=Object.freeze([-530,280,1351]);
  var GUIDE=Object.freeze({id:"duel-sky-guide",name:"岑璃",title:"雾钟引路人",x:-951.5,y:.3775,z:1668,yaw:-Math.PI/2,reach:3.2});
  var INK=[.12,.19,.21],SLATE=[.24,.32,.35],RIM=[.32,.40,.39],LIME=[.59,.61,.54];
  var BRONZE=[.59,.38,.22],AMBER=[.86,.62,.30],JADE=[.28,.62,.57],IVORY=[.79,.81,.65];
  var METAL={material:21},STONE={material:23,wx:1.22,wy:1.15,detail:2},LIGHT={material:6,emission:1.12,solid:false};
  var THIN={material:21,solid:false};
  var SUPPORTS=8;

  function polar(radius,height,angle){
    return [radius*Math.cos(angle),height,radius*Math.sin(angle)];
  }
  function ringPoints(radius,height,count){
    return Array.from({length:count},function(_,index){return polar(radius,height,index*2*Math.PI/count);});
  }
  function floor(b){
    b.cylinder("deck",0,-.60,0,22.52,1.2,22.52,SLATE,{material:23,wx:2.35,wy:1.7,detail:2});
    b.cylinder("deck-bronze-bind",0,-1.13,0,22.72,.14,22.72,BRONZE,METAL);
    b.cylinder("lower-drum",0,-1.88,0,20.65,1.4,20.65,INK,STONE);
    b.cylinder("counterweight-bell",0,-5.16,0,7.60,5.35,7.60,RIM,{material:21,parameter:.37});
    b.cylinder("counterweight-throat",0,-8.11,0,3.28,.74,3.28,BRONZE,METAL);
    b.cylinder("counterweight-socket",0,-9.33,0,1.74,2.03,1.74,INK,{material:21,parameter:.70});

    b.ring("bounds-inlay",ringPoints(15.1,.018,48),.055,BRONZE,THIN);
    b.ring("parapet-inlay",ringPoints(19.8,.018,32),.078,LIME,THIN);
    b.ring("centre-calibration",ringPoints(4.2,.014,20),.053,JADE,THIN);
    for(var i=0;i<12;i++){
      var angle=i*Math.PI/6;
      b.beam("quarter-joint-"+i,polar(4.2,.014,angle),polar(19.8,.014,angle),.022,RIM,THIN);
      b.beam("distance-inlay-"+i,polar(14.65,.026,angle),polar(15.53,.026,angle),i%3===0?.083:.043,AMBER,THIN);
    }
    var needle=polar(2.9,.022,-Math.PI/2);
    b.triangle("centre-needle",[[-.45,.022,1.4],needle,[.45,.022,1.4]],AMBER,THIN);
    b.triangle("centre-return-needle",[[.31,.022,-.88],[0,.022,2.12],[-.31,.022,-.88]],RIM,THIN);
  }
  function outerBays(b){
    for(var i=0;i<SUPPORTS;i++){
      var angle=(i+.5)*2*Math.PI/SUPPORTS,tag="bay-"+i+"-";
      var base=polar(22.00,0,angle),tall=i%2===0;
      var height=tall?6.4:4.3;
      b.cylinder(tag+"foot",base[0],.23,base[2],.92,.46,.92,LIME,STONE);
      b.cylinder(tag+"column",base[0],height/2+.42,base[2],.54,height,.54,SLATE,{material:23,wx:.47,wy:.77,detail:2,parameter:.80});
      b.cylinder(tag+"cap",base[0],height+.48,base[2],.68,.24,.68,BRONZE,METAL);
      b.ball(tag+"signal",base[0],height+.94,base[2],.30,.35,.30,tall?AMBER:JADE,LIGHT);

      b.beam(tag+"underbrace",polar(20.2,-1.90,angle),polar(6.62,-6.27,angle),.91,BRONZE,METAL);
      b.beam(tag+"underbrace-web-left",polar(17.8,-2.12,angle-.12),polar(6.48,-5.84,angle),.31,RIM,METAL);
      b.beam(tag+"underbrace-web-right",polar(17.8,-2.12,angle+.12),polar(6.48,-5.84,angle),.31,RIM,METAL);
      var finial=polar(19.3,-3.3,angle);
      b.cylinder(tag+"lower-cage",finial[0],-3.32,finial[2],.38,2.7,.38,INK,METAL);
      b.ball(tag+"lower-light",finial[0],finial[1]-1.6,finial[2],.33,.43,.33,tall?JADE:AMBER,LIGHT);

      var end=angle+Math.PI/4;
      b.beam(tag+"parapet",polar(22.00,.48,angle),polar(22.00,.48,end),.87,SLATE,STONE);
      b.beam(tag+"guard",polar(22.00,1.08,angle),polar(22.00,1.08,end),.13,BRONZE,METAL);
      for(var stay=1;stay<=3;stay++){
        var a=polar(22.00,0,angle),c=polar(22.00,0,end),fraction=stay/4;
        var x=a[0]+(c[0]-a[0])*fraction,z=a[2]+(c[2]-a[2])*fraction;
        b.cylinder(tag+"upright-"+stay,x,.81,z,.095,.52,.095,RIM,METAL);
      }
    }
  }
  function bellGate(b){
    var z=-20.7;
    for(var sign of [-1,1]){
      b.part("bell-gate-seat-"+sign,sign*2.56,.24,z,1.24,.48,1.72,LIME,STONE);
      b.part("bell-gate-timber-"+sign,sign*2.56,3.1,z,.74,5.48,1.05,SLATE,STONE);
      b.beam("bell-gate-knee-"+sign,[sign*2.58,4.07,z],[sign*1.18,5.62,z],.23,BRONZE,METAL);
      b.beam("bell-gate-cap-"+sign,[0,7.12,z],[sign*3.04,5.59,z],1.04,LIME,STONE);
      b.part("bell-gate-joint-"+sign,sign*2.55,5.48,z,1.12,.52,1.19,BRONZE,METAL);
    }
    b.part("bell-gate-lintel",0,5.52,z,5.64,.43,1.1,RIM,STONE);
    b.beam("bell-hanger",[0,6.55,z],[0,5.32,z],.20,BRONZE,METAL);
    b.cylinder("weather-bell",0,4.93,z,.53,.78,.45,BRONZE,{material:21,parameter:.57});
    b.ball("bell-clapper",0,4.46,z,.13,.18,.13,AMBER,METAL);
    b.text("gate-caption","MIST BELL",0,5.59,z+.59,IVORY,.30);
  }
  function author(b){
    b.site("mist-bell-arena",NAME,ORIGIN[0],ORIGIN[2],"暴风观测台的青石圆盘、黄铜晴雨钟和悬挂配重",function(){
      b.atElevation(ORIGIN[1],function(){floor(b);outerBays(b);bellGate(b);});
    },{kind:"arena",bounds:[ORIGIN[0]-23,ORIGIN[0]+23,ORIGIN[2]-23,ORIGIN[2]+23]});
  }

  var GUIDE_PROFILE=Object.assign({},Actors.PROFILES[2],{
    height:1.74,top:[.21,.33,.34],bottom:[.17,.22,.23],hair:[.19,.14,.11],worn:true,jacket:true
  });
  function drawGuide(b,time,distance){
    var pose={x:GUIDE.x,y:GUIDE.y,z:GUIDE.z,yaw:GUIDE.yaw};
    if(distance>72){Actors.drawPerson(b,GUIDE.id,pose,GUIDE_PROFILE,"wait",time,0,distance);return;}
    b.observeResident?.(GUIDE.id,pose,GUIDE_PROFILE,"wait",GUIDE.name);
    b.site("person-"+GUIDE.id,GUIDE.name,GUIDE.x,GUIDE.z,GUIDE.title,function(){
      var e=new Actors.Emitter(b,pose,"guide-");
      Actors.person(e,"",GUIDE_PROFILE,"wait",time,0,distance==null||distance<40);
      for(var sign of [-1,1]){
        e.ball("shoulder-stay-"+sign,[sign*.205,1.365,.013],[.107,.062,.124],SLATE,{material:21});
        e.part("shoulder-clasp-"+sign,[sign*.205,1.383,.104],[.116,.044,.034],BRONZE,{material:21,roll:-.14*sign});
        e.beam("harness-"+sign,[sign*.156,1.390,.126],[sign*.115,1.10,.131],.034,INK,{material:13});
      }
      e.part("folded-collar",[0,1.467,.063],[.231,.08,.18],JADE,{material:13});
      e.part("side-mantle",[-.191,1.105,-.069],[.148,.49,.115],[.28,.43,.42],{material:13,roll:-.17});
      e.part("watch-belt",[0,.893,.047],[.304,.052,.196],INK,{material:13});
      e.part("instrument-case",[.22,.852,.112],[.13,.198,.091],BRONZE,{material:21,roll:-.11});
      e.ball("instrument-glass",[.22,.865,.16],[.043,.056,.011],JADE,{material:6,emission:.42});
      e.beam("instrument-needle",[.221,.843,.169],[.206,.891,.169],.01,IVORY,{material:21});
      e.part("weather-hood-trim",[0,1.735,.018],[.206,.034,.202],INK,{material:13});
      e.part("bronze-weather-badge",[.089,1.735,.113],[.048,.058,.012],BRONZE,{material:21,roll:.28});
    });
  }
  return Object.freeze({NAME:NAME,ORIGIN:ORIGIN,GUIDE:GUIDE,author:author,drawGuide:drawGuide});
});
