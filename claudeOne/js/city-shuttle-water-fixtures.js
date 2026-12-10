/* Permanent wall fittings and a shallow service ledge for the Wellback washroom. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleWaterFixtures=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var METAL={material:21,solid:false},ENAMEL={material:22,wx:.13,wy:.11,solid:false};
  var TILE={material:23,wx:.145,wy:.145,detail:3,solid:false},WOOD={material:26,wx:.21,wy:.40,solid:false};
  var IRON=[.23,.285,.258],BRASS=[.56,.403,.233],CREAM=[.77,.748,.624];
  var INK=[.16,.219,.202],RED=[.59,.248,.193],GREEN=[.29,.497,.382];

  function author(b,room){
    var prefix=room.lot+"-room-ledger-",d=room.layout.depth,edge=room.layout.width*.5;
    function at(u,y,v){return [room.x-room.side*u,y,room.z+v];}
    function part(id,u,y,v,depth,height,width,tint,options){
      b.part(prefix+id,...at(u,y,v),depth,height,width,tint,options||METAL);
    }
    function disk(id,u,y,v,radius,depth,tint,options){
      b.cylinder(prefix+id,...at(u,y,v),radius,depth,radius,tint,{...METAL,roll:Math.PI/2,...options});
    }
    function line(id,a,c,width,tint){
      b.beam(prefix+id,at(...a),at(...c),width,tint,METAL);
    }

    // A few salvage tiles bracket the original copper manifold.
    var tiles=[[.22,1.52],[.37,1.52],[.52,1.52],[.37,1.37],[.67,1.37],[.82,1.37],[.97,1.37]];
    tiles.forEach(function(tile,i){
      part("tile-"+i,d-.064,tile[1],tile[0],.018,.138,.138,
        [[.581,.609,.533],[.488,.522,.449],[.642,.625,.519]][i%3],TILE);
    });
    line("tile-hairline",[d-.076,1.57,.326],[d-.076,1.467,.39],.009,[.35,.37,.304]);
    part("mineral-edge",d-.072,1.343,1.42,.024,.044,.59,[.63,.58,.444],TILE);

    var meterV=.52,meterY=1.82;
    part("meter-plate",d-.067,meterY,meterV,.067,.429,.482,IRON,ENAMEL);
    for(var y of [-.174,.174]){
      for(var v of [-.196,.196]){
        disk("meter-bolt-"+y+"-"+v,d-.108,meterY+y,meterV+v,.019,.021,BRASS);
      }
    }
    disk("meter-case",d-.128,meterY,meterV,.166,.092,[.396,.347,.271]);
    disk("meter-bezel",d-.182,meterY,meterV,.155,.042,BRASS);
    disk("meter-face",d-.208,meterY,meterV,.131,.009,CREAM);
    for(var i=0;i<9;i++){
      var turn=(i-4)*Math.PI/6;
      var yy=Math.cos(turn),vv=Math.sin(turn);
      line("meter-index-"+i,[d-.216,meterY+yy*.101,meterV+vv*.101],
        [d-.216,meterY+yy*.119,meterV+vv*.119],.009,i>6?RED:INK);
    }
    part("meter-register",d-.217,meterY-.051,meterV,.013,.039,.116,INK);
    for(var i=0;i<4;i++)part("meter-wheel-"+i,d-.226,meterY-.051,meterV+(i-1.5)*.025,.009,.023,.016,CREAM);
    part("meter-paint-chip",d-.113,meterY-.172,meterV+.135,.017,.023,.091,[.57,.453,.311]);

    // Two painted legend swatches and their distinct marks belong to the wall backplate.
    var signV=1.13,signY=1.905;
    part("notice-back",d-.070,signY,signV,.070,.234,.391,[.594,.585,.496],ENAMEL);
    part("notice-paper",d-.111,signY,signV,.015,.187,.344,[.82,.746,.557],WOOD);
    part("notice-title-rule",d-.123,signY+.056,signV,.010,.018,.252,INK);
    part("notice-red",d-.124,signY-.025,signV-.074,.011,.064,.123,RED);
    part("notice-green",d-.124,signY-.025,signV+.074,.011,.064,.123,GREEN);
    line("notice-stop",[d-.133,signY-.025,signV-.102],[d-.133,signY-.025,signV-.047],.012,CREAM);
    line("notice-check-short",[d-.133,signY-.023,signV+.046],[d-.133,signY-.039,signV+.065],.010,CREAM);
    line("notice-check-long",[d-.133,signY-.039,signV+.065],[d-.133,signY-.014,signV+.109],.010,CREAM);
    for(var v of [-.169,.169])disk("notice-pin-"+v,d-.123,signY+.08,signV+v,.013,.012,BRASS);

    var shelfV=-edge+.26,shelfU=1.33,shelfY=1.04;
    part("shelf-board",shelfU,shelfY,shelfV,1.10,.092,.41,[.425,.319,.229],WOOD);
    part("shelf-worn-edge",shelfU,shelfY+.002,shelfV+.212,1.13,.043,.027,[.55,.425,.291],WOOD);
    for(var u of [shelfU-.37,shelfU+.37]){
      part("shelf-rest-"+u,u,shelfY-.126,shelfV-.165,.083,.20,.059,IRON);
      line("shelf-brace-"+u,[u,shelfY-.202,shelfV-.17],[u,shelfY-.038,shelfV+.132],.052,IRON);
    }
    part("rag",shelfU-.24,shelfY+.054,shelfV+.024,.338,.020,.264,[.46,.535,.481],{material:13,solid:false});
    part("rag-seam",shelfU-.23,shelfY+.07,shelfV+.147,.311,.011,.016,[.601,.635,.558],{material:13,solid:false});
    b.cylinder(prefix+"cup",...at(shelfU+.31,shelfY+.122,shelfV-.048),.082,.151,.082,
      [.37,.488,.447],{...ENAMEL,parameter:1.11});
    b.cylinder(prefix+"cup-interior",...at(shelfU+.31,shelfY+.194,shelfV-.048),.064,.009,.064,
      [.191,.259,.235],METAL);
  }

  return Object.freeze({author:author});
});
