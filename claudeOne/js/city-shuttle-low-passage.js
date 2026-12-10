/* The low service canopy follows the south face of the Wellback upper market. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleLowPassage=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var ID="shijing-low-passage",FLOOR=.3775,CLEARANCE=1.38;
  var ENTRY=628.35,EXIT=632.85,Z=1328.06,BYPASS_Z=1326.185;
  var START=626.35,END=634.30,MIDDLE=(ENTRY+EXIT)*.5,LENGTH=EXIT-ENTRY;
  var SPAWN=Object.freeze({id:ID,name:"石井围 · 井背巷 · 檐下低梁",x:START,y:FLOOR,z:Z,yaw:Math.PI/2,pitch:-.10});
  var POINTS=Object.freeze([Object.freeze([START,FLOOR,Z]),Object.freeze([END,FLOOR,Z])]);
  var ROUTE=Object.freeze({entryX:ENTRY,exitX:EXIT,z:Z,floor:FLOOR,clearance:CLEARANCE,bypassZ:BYPASS_Z,points:POINTS});
  var MAP_ROUTE=Object.freeze({id:ID,type:"walk",width:1.12,points:POINTS});

  var OLD_STEEL=[.30,.37,.35],GREEN=[.35,.45,.397],RUST=[.42,.30,.237],PAINT=[.75,.57,.31];
  var TIN={material:22,wx:.14,wy:.17,glyph:"/"};
  var METAL={material:21,glyph:"|"},DETAIL={...METAL,solid:false};

  function author(b){
    b.site(ID,SPAWN.name,MIDDLE,Z,"井背巷上横街的旧铁皮检修檐，市集主路仍可直行",function(b){
      var bottom=FLOOR+CLEARANCE,front=-.58;
      // The soffit is one solid uninterrupted surface. Hardware sits at or above its lower face.
      b.part("steel-soffit",0,bottom+.079,0,LENGTH,.158,1.20,GREEN,TIN);
      b.part("edge-channel",0,bottom+.135,front,LENGTH,.27,.074,OLD_STEEL,METAL);
      b.part("flashing-along-wall",0,bottom+.244,.57,LENGTH,.239,.132,OLD_STEEL,DETAIL);
      for(var i=0;i<6;i++){
        var x=(i-2.5)*.726;
        var patch=i===1||i===4;
        b.part("roof-sheet-"+i,x,bottom+.185,0,.742,.058,1.163,
          patch?[.47,.48,.394]:GREEN,{...TIN,solid:false});
        b.part("roof-seam-"+i,x-.36,bottom+.22,0,.03,.056,1.17,
          patch?RUST:OLD_STEEL,DETAIL);
      }

      for(var offset of [-2.14,-.33,2.14]){
        var footing=FLOOR+.084;
        b.part("post-"+offset,offset,FLOOR+CLEARANCE*.5,front,.108,CLEARANCE,.108,OLD_STEEL,METAL);
        b.part("footing-"+offset,offset,footing,front,.216,.168,.185,[.39,.40,.35],{material:24,wx:.12,wy:.08});
        b.part("shoe-"+offset,offset,footing+.099,front,.178,.039,.154,RUST,DETAIL);
        for(var h of [.38,.54,.70]){
          b.part("stripe-"+offset+"-"+h,offset,FLOOR+h,front-.055,.105,.064,.007,PAINT,DETAIL);
        }
        b.beam("wall-hanger-"+offset,[offset,bottom+.19,.24],[offset,bottom+.52,.62],.066,OLD_STEEL,DETAIL);
        b.part("hanger-plate-"+offset,offset,bottom+.51,.565,.245,.177,.044,RUST,DETAIL);
        for(var dx of [-.084,.084]){
          b.ball("hanger-bolt-"+offset+"-"+dx,offset+dx,bottom+.52,.539,.019,.019,.013,OLD_STEEL,DETAIL);
        }
      }

      // Tinned control cable and drain check plates keep the route distinct from the market paving.
      b.beam("conduit",[-2.19,bottom+.24,.377],[2.19,bottom+.24,.377],.096,RUST,DETAIL);
      for(var x of [-1.59,-.73,.47,1.44]){
        b.part("conduit-clamp-"+x,x,bottom+.243,.378,.053,.113,.116,OLD_STEEL,DETAIL);
      }
      b.part("access-box",.54,bottom+.45,.479,.44,.271,.082,[.41,.428,.362],DETAIL);
      b.part("box-hinge",.74,bottom+.45,.425,.051,.18,.026,RUST,DETAIL);
      b.part("box-tag",.51,bottom+.47,.432,.168,.071,.012,[.69,.628,.512],DETAIL);
      for(var offset of [-1.89,.93,1.65]){
        b.part("drain-frame-"+offset,offset,FLOOR+.013,.391,.276,.022,.381,OLD_STEEL,DETAIL);
        b.part("drain-dark-"+offset,offset,FLOOR+.027,.391,.231,.011,.331,[.14,.20,.178],DETAIL);
        for(var bar=0;bar<5;bar++){
          b.part("drain-bar-"+offset+"-"+bar,offset+(bar-2)*.043,FLOOR+.036,.391,.016,.013,.344,[.37,.385,.32],DETAIL);
        }
      }

      for(var side of [-1,1]){
        var x=side*LENGTH*.5;
        b.part("clearance-board-"+side,x,bottom+.277,-.026,.051,.24,1.08,[.195,.274,.253],DETAIL);
        b.part("clearance-board-foot-"+side,x+side*.034,bottom+.165,-.026,.012,.018,1.043,PAINT,DETAIL);
        b.text("clearance-type-"+side,"LOW 1.38",x+side*.103,bottom+.277,-.026,[.91,.854,.70],.115,{yaw:side*Math.PI/2});
        b.part("lamp-hood-"+side,x-side*.17,bottom+.214,front-.065,.36,.089,.227,RUST,DETAIL);
        b.part("lamp-diffuser-"+side,x-side*.17,bottom+.172,front-.076,.244,.042,.141,[.97,.81,.56],
          {material:6,emission:1.3,parameter:3.4,solid:false});
      }
    },{kind:"low-service-canopy",bounds:[ENTRY,EXIT,Z-.60,Z+.60]});
  }

  return Object.freeze({author:author,SPAWN:SPAWN,ROUTE:ROUTE,MAP_ROUTE:MAP_ROUTE});
});
