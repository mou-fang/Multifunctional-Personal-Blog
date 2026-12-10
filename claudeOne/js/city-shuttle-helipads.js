/* Public rotorcraft aprons and the pedestrian approaches to them. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleHelipads=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var EAST=Object.freeze({id:"east-port-helipad",name:"东港 · 滨江直升机坪",code:"E03",x:2571,y:.36,z:611,
    yaw:Math.atan2(-4218,1194),entryZ:627,linkX:2518,linkY:.36});
  var WEST=Object.freeze({id:"west-bay-helipad",name:"西湾空港 · 直升机坪",code:"W04",x:-1647,y:.35,z:1805,
    yaw:Math.atan2(4218,-1194),entryZ:1822,linkX:-1708,linkY:.41});
  var PADS=Object.freeze([EAST,WEST]);
  var WIDTH=38, DEPTH=37;
  var SPAWN=Object.freeze({id:"east-port-helicopter-start",name:EAST.name+" · 驾驶入口",
    x:EAST.x-9.1,y:EAST.y,z:EAST.z-2.65,yaw:1.686,pitch:-.05});
  var ARRIVAL=Object.freeze({id:"west-bay-helicopter-walk",name:WEST.name+" · 接驳步道",
    x:WEST.linkX+.8,y:WEST.linkY,z:WEST.entryZ,yaw:1.48,pitch:-.04});
  var MARKS=Object.freeze(PADS.map(function(pad){return Object.freeze({id:pad.id,name:pad.name.split(" · ")[1],x:pad.x,z:pad.z});}));
  var ROUTES=Object.freeze(PADS.map(function(pad){
    return Object.freeze({id:pad.id+"-walk",type:"walk",width:4.2,speed:1.10,people:2,corridor:.57,appendRoster:true,points:Object.freeze([
      Object.freeze([pad.linkX,pad.linkY,pad.entryZ]),Object.freeze([pad.x-WIDTH/2-1,pad.y,pad.entryZ]),
      Object.freeze([pad.x-12,pad.y,pad.entryZ]),Object.freeze([pad.x-8,pad.y,pad.z+5])
    ])});
  }));
  var SLAB=[.26,.32,.34], BLACK=[.095,.143,.157], BLUE=[.17,.36,.42];
  var AMBER=[.88,.64,.25], IVORY=[.88,.91,.83], STEEL=[.50,.55,.56];
  var paint={material:0,solid:false}, steel={material:21}, glass={material:16,solid:false};

  function route(b,pad,index){
    var walk=ROUTES[index],x1=pad.linkX-pad.x,x2=-WIDTH/2+1,z=pad.entryZ-pad.z;
    var rampEnd=x1+Math.min(5,(x2-x1)*.23);
    var a=[x1,pad.linkY,z-2.10],c=[rampEnd,pad.y,z-2.10],d=[rampEnd,pad.y,z+2.10],e=[x1,pad.linkY,z+2.10];
    b.triangle("path-ramp-north",[a,c,d],STEEL,{material:2,wx:.55,wy:.69});
    b.triangle("path-ramp-south",[a,d,e],STEEL,{material:2,wx:.55,wy:.69});
    b.part("approach",(rampEnd+x2)/2,pad.y-.17,z,x2-rampEnd,.34,walk.width,STEEL,{material:2,wx:.61,wy:.73});
    for(var x=rampEnd+1,i=0;x<x2-.3;x+=2.10,i++){
      b.part("drain-slot-"+i,x,pad.y+.013,z+1.92,.77,.016,.17,BLACK,paint);
      b.part("path-guide-"+i,x,pad.y+.011,z-1.72,.92,.017,.060,IVORY,paint);
    }
    b.part("walkway-arrow",-14,pad.y+.015,z,3.51,.014,.13,IVORY,paint);
    for(var side of [-1,1])b.beam("arrow-tip-"+side,[-12.25,pad.y+.016,z],[-13.33,pad.y+.016,z+side*.47],.13,IVORY,paint);
  }

  function shelter(b,pad,index){
    var x=-28,z=pad.entryZ-pad.z-6.4;
    b.part("shelter-floor",x,pad.y-.13,z,8.8,.26,4.8,SLAB,{material:2});
    b.part("shelter-roof",x,3.18,z,9.3,.19,5.1,index===0?BLACK:BLUE,steel);
    b.part("shelter-gutter",x,3.12,z-2.42,9.36,.135,.19,STEEL,steel);
    for(var side of [-1,1]){
      b.part("shelter-upright-"+side,x+side*4.23,1.73,z-2.03,.18,2.76,.21,BLACK,steel);
      b.part("shelter-front-"+side,x+side*4.23,1.73,z+1.99,.18,2.76,.21,BLACK,steel);
      b.part("shelter-windscreen-"+side,x+side*4.20,1.83,z-.47,.044,1.83,2.91,BLUE,glass);
      b.part("shelter-foot-"+side,x+side*1.9,.64,z-1.38,.15,.54,.48,STEEL,steel);
    }
    var seat=index===0?SLAB:BLUE;
    b.part("shelter-bench",x,.92,z-1.40,5.73,.123,.52,seat,steel);
    b.part("shelter-seat-back",x,1.23,z-1.62,5.73,.31,.09,seat,steel);
    b.part("shelter-map-case",x+1.45,2.14,z-2,2.9,1.03,.13,BLACK,steel);
    b.text("shelter-map-title",pad.code+" / ROTOR",x+1.45,2.21,z-1.81,IVORY,.21,{yaw:0});
    b.part("shelter-diffuser",x,3.05,z,3.40,.051,.21,IVORY,{material:6,emission:1.25,solid:false});
    b.part("shelter-tool-locker",x-2.7,.98,z-1.40,1.9,1.22,.61,index===0?AMBER:STEEL,steel);
  }

  function author(b){
    PADS.forEach(function(pad,index){
      b.site(pad.id,pad.name,pad.x,pad.z,"可从公共步道进入的旋翼机坪，边灯与落地区共用场地坐标",function(b){
        var y=pad.y;
        b.part("hardstand",0,y-.27,0,WIDTH,.54,DEPTH,index===0?BLACK:SLAB,{material:11,detail:index===0?.48:.19});
        for(var side of [-1,1]){
          b.part("slab-seam-"+side,side*13.2,y+.007,0,.048,.013,DEPTH-.58,BLACK,paint);
          b.part("axis-H-"+side,side*2.52,y+.015,0,.87,.018,7.9,IVORY,paint);
          b.part("service-yellow-"+side,-WIDTH/2+1.1,y+.014,side*7.3,.095,.015,10.3,AMBER,paint);
        }
        b.part("axis-H-cross",0,y+.016,0,5.49,.017,1.10,IVORY,paint);
        for(var i=0;i<16;i++){
          var angle=i*Math.PI/8, x=Math.sin(angle)*10.90,z=Math.cos(angle)*10.90;
          b.part("landing-ring-"+i,x,y+.018,z,2.20,.021,.13,i%4===0?IVORY:AMBER,{...paint,yaw:angle});
        }
        for(var side of [-1,1])for(var corner of [-1,1]){
          var x=side*17,z=corner*16.9;
          b.cylinder("edge-base-"+side+"-"+corner,x,y+.082,z,.23,.16,.23,BLACK,steel);
          b.cylinder("edge-collar-"+side+"-"+corner,x,y+.194,z,.14,.077,.14,IVORY,steel);
          b.ball("edge-light-"+side+"-"+corner,x,y+.252,z,.127,.053,.127,[.28,.92,.67],{material:6,emission:1.46,solid:false});
        }
        b.part("windsock-foot",15.4,y+.14,-13.8,.85,.28,.81,BLACK,steel);
        b.cylinder("windsock-pole",15.4,2.17,-13.8,.064,3.67,.064,STEEL,steel);
        b.beam("windsock-sleeve",[15.4,4.02,-13.8],[17.81,3.63,-14.7],.34,AMBER,{material:40,solid:false});
        for(var band of [.46,1.24,2.08]){
          b.beam("windsock-band-"+band,[15.4+band,4.020-band*.16,-13.8-band*.374],
            [15.63+band,3.988-band*.16,-13.876-band*.374],.35,IVORY,paint);
        }
        route(b,pad,index);
        shelter(b,pad,index);
      },{kind:"airport"});
    });
  }

  return Object.freeze({PADS:PADS,EAST:EAST,WEST:WEST,MARKS:MARKS,ROUTES:ROUTES,SPAWN:SPAWN,ARRIVAL:ARRIVAL,author:author});
});
