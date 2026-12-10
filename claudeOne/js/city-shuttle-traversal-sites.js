/* Public routes alongside a riverside service divider and a raised market landing. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleTraversalSites=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  function point(x,y,z){return Object.freeze([x,y,z]);}
  function route(id,name,kind,start,lip,points,bypass,width){
    return Object.freeze({
      id:id,kind:kind,lip:lip,top:lip[1],points:Object.freeze(points),bypass:Object.freeze(bypass),width:width,
      spawn:Object.freeze({id:id,name:name,x:start[0],y:start[1],z:start[2],yaw:Math.PI/2,pitch:-.14})
    });
  }

  var QUAY_X=-1177.40,QUAY_Z=640.60,QUAY_FLOOR=.37,QUAY_TOP=1.07,QUAY_DEPTH=.26,QUAY_SPAN=2.34;
  var barrierStart=point(-1179.48,QUAY_FLOOR,QUAY_Z),barrierEnd=point(-1174.67,QUAY_FLOOR,QUAY_Z);
  var QUAY=route("silver-service-barrier","银湾叠台 · 江岸检修墩",1,barrierStart,
    point(QUAY_X-QUAY_DEPTH*.5,QUAY_TOP,QUAY_Z),[barrierStart,barrierEnd],[
      barrierStart,point(barrierStart[0],QUAY_FLOOR,638.60),point(barrierEnd[0],QUAY_FLOOR,638.60),barrierEnd
    ],1.02);

  var MARKET_X=630.95,MARKET_Z=1697.65,MARKET_FLOOR=.3775,RISER=.11,MARKET_TOP=MARKET_FLOOR+6*RISER;
  var DECK=3.65,SPAN=1.44,TREAD=.235,STEPS=5,STAIR_END=DECK+TREAD*STEPS;
  var landingStart=point(629,MARKET_FLOOR,MARKET_Z),landingEnd=point(MARKET_X+STAIR_END+.64,MARKET_FLOOR,MARKET_Z);
  var MARKET=route("shiqu-loading-ledge","石渠坊 · 后巷收货台",2,landingStart,
    point(MARKET_X,MARKET_TOP,MARKET_Z),[
      landingStart,point(MARKET_X+.06,MARKET_TOP,MARKET_Z),point(MARKET_X+DECK-.05,MARKET_TOP,MARKET_Z),landingEnd
    ],[
      landingStart,point(landingStart[0],MARKET_FLOOR,1696.40),point(landingEnd[0],MARKET_FLOOR,1696.40),landingEnd
    ],.92);

  var ROUTES=Object.freeze([QUAY,MARKET]);
  var SPAWNS=Object.freeze(ROUTES.map(function(item){return item.spawn;}));
  var MAP_ROUTES=Object.freeze(ROUTES.flatMap(function(item){
    return [
      Object.freeze({id:item.id,type:"walk",width:item.width,points:item.points}),
      Object.freeze({id:item.id+"-bypass",type:"walk",width:item.width,points:item.bypass})
    ];
  }));

  var LIMESTONE=[.61,.606,.537],MORTAR=[.488,.472,.393],SILT=[.308,.364,.333];
  var BRASS=[.652,.472,.248],OXIDE=[.41,.338,.242],CEMENT=[.48,.46,.398],OLD_GREEN=[.287,.41,.345];
  var STONE={material:41,wx:.58,wy:.48},PAVING={material:24,wx:.57,wy:.46},BRICK={material:23,wx:.29,wy:.11,detail:1};
  var METAL={material:21,solid:false},PAINT={material:23,wx:.13,wy:.16,solid:false};

  function quay(b){
    var ground=QUAY_FLOOR,top=QUAY_TOP,span=QUAY_SPAN,cap=.10,base=.12;
    b.part("chamfered-plinth",0,ground+base*.5-.012,0,QUAY_DEPTH,base+.024,span,LIMESTONE,STONE);
    b.part("drilled-divider",0,(ground+base+top-cap)*.5,0,QUAY_DEPTH-.018,top-cap-ground-base,span-.077,
      [.438,.493,.443],{material:41,wx:.37,wy:.33});
    b.part("bronze-bearing-cap",0,top-cap*.5,0,QUAY_DEPTH,cap,span,BRASS,{material:21});
    for(var side of [-1,1]){
      var face=side*(QUAY_DEPTH*.5-.009);
      for(var i=0;i<5;i++){
        var z=(i-2)*.449;
        b.part("recess-"+side+"-"+i,face+side*.003,ground+.368,z,.009,.332,.365,SILT,METAL);
        for(var j=0;j<4;j++)b.part("louver-"+side+"-"+i+"-"+j,face+side*.012,ground+.272+j*.063,z,
          .014,.019,.344,[.579,.581,.495],{...METAL,roll:side*.17});
      }
      b.part("corner-plate-"+side,face+side*.011,ground+.43,span*.467,.018,.391,.154,OXIDE,METAL);
      for(var h of [.29,.555]){
        b.ball("fastener-"+side+"-"+h,face+side*.025,ground+h,span*.467,.012,.018,.018,BRASS,METAL);
      }
      for(var z of [-.77,.75])b.part("pavement-joint-"+side+"-"+z,side*.272,ground+.005,z,
        .287,.009,.022,[.37,.412,.367],{...PAVING,solid:false});
    }
    for(var capEnd of [-1,1]){
      b.part("cap-lug-"+capEnd,0,top-.053,capEnd*(span*.5+.005),.206,.072,.014,[.46,.359,.232],METAL);
    }
    b.part("service-inscription",-(QUAY_DEPTH*.5+.005),ground+.525,0,.010,.144,.909,[.204,.302,.278],METAL);
    b.text("service-letters","QUAY SERVICE",-(QUAY_DEPTH*.5+.023),ground+.522,0,[.867,.823,.66],.078,{yaw:-Math.PI/2});
    b.part("brown-water-stain",0,ground+.004,span*.5+.222,.597,.008,.402,[.44,.458,.394],
      {...PAVING,solid:false});
  }

  function landing(b){
    var floor=MARKET_FLOOR,top=MARKET_TOP,cap=.074,edge=SPAN*.5;
    b.part("terrace-plinth",DECK*.5,(floor-.033+top-cap)*.5,0,DECK,top-cap-floor+.033,SPAN,CEMENT,BRICK);
    b.part("worn-stone-deck",DECK*.5,top-cap*.5,0,DECK,cap,SPAN,[.565,.553,.481],PAVING);
    for(var i=0;i<8;i++){
      var x=.28+i*.445;
      b.part("slab-joint-"+i,x,top+.003,0,.023,.006,SPAN-.086,[.413,.426,.369],{...PAVING,solid:false});
    }
    for(var course=0;course<4;course++){
      var h=floor+.079+course*.14,brickWidth=.31+course*.022;
      for(var i=0,z=-edge+.044+(course%2)*.055;z<edge-.055;z+=brickWidth,i++){
        var depth=Math.min(brickWidth-.019,edge-.014-z);
        b.part("limewashed-header-"+course+"-"+i,-.009,h,z+depth*.5,.016,.120,depth,
          i%3?[.513,.493,.42]:[.433,.443,.38],PAINT);
      }
    }
    b.part("repaired-grip-edge",-.012,top-.043,0,.021,.074,SPAN-.088,BRASS,METAL);
    for(var z of [-.51,0,.51]){
      b.ball("edge-stud-"+z,-.027,top-.043,z,.012,.017,.017,OXIDE,METAL);
    }
    for(var i=0;i<STEPS;i++){
      var h=floor+(STEPS-i)*RISER,x=DECK+(i+.5)*TREAD;
      b.part("stair-tread-"+i,x,(h+floor-.035)*.5,0,TREAD+.010,h-floor+.035,SPAN,
        i%2?LIMESTONE:MORTAR,PAVING);
      b.part("tread-edge-"+i,x-(TREAD*.5-.026),h+.006,0,.031,.012,SPAN-.09,
        [.62,.558,.388],METAL);
    }
    b.part("hand-cart-stop",1.72,top-.226,-edge-.006,.363,.212,.014,OLD_GREEN,METAL);
    b.part("hand-cart-plate",1.72,top-.226,-edge-.026,.294,.144,.015,[.636,.631,.498],METAL);
    b.text("hand-cart-letters","18",1.72,top-.225,-edge-.039,[.286,.356,.293],.074,{yaw:Math.PI});
    for(var i=0;i<6;i++){
      var x=.54+i*.565;
      b.part("weeping-slot-"+i,x,floor+.125,-edge-.006,.124,.089,.011,[.21,.272,.235],METAL);
      b.part("drip-runoff-"+i,x,floor+.004,-edge-.142,.104,.008,.263,[.378,.409,.354],{...PAVING,solid:false});
    }
    var crate={material:26,wx:.15,wy:.11};
    b.part("receiving-crate",2.77,top+.167,edge-.133,.552,.334,.246,[.440,.331,.216],crate);
    for(var i=0;i<3;i++){
      var x=2.77+(i-1)*.161;
      b.part("crate-batten-"+i,x,top+.181,edge-.260,.036,.27,.015,[.27,.281,.209],METAL);
    }
    b.part("crate-label",2.813,top+.235,edge-.271,.185,.070,.008,[.726,.659,.487],METAL);
    b.part("chalk-marked-repair",1.10,top+.007,.294,.473,.012,.388,[.47,.467,.414],{...PAVING,solid:false});
  }

  function author(b){
    b.site(QUAY.id,QUAY.spawn.name,QUAY_X,QUAY_Z,"公共江岸的矮检修墩，翻过铜边可直达另一侧，原步道可以从旁绕行",function(b){
      quay(b);
    },{kind:"pedestrian-vault"});
    b.site(MARKET.id,MARKET.spawn.name,MARKET_X,MARKET_Z,"石渠坊临横街的收货台，西端可攀上，东端的短石梯保留普通步行通道",function(b){
      landing(b);
    },{kind:"pedestrian-climb"});
  }

  return Object.freeze({author:author,SPAWNS:SPAWNS,MAP_ROUTES:MAP_ROUTES,ROUTES:ROUTES});
});
