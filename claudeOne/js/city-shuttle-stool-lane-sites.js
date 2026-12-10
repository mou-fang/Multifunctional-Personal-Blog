/* The two sides of the mill alley share their surveyed parcel edges. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-amenities.js"):root.CityShuttleAmenities,
    node?require("./city-shuttle-lighting.js"):root.CityShuttleLighting);
  if(node)module.exports=api;
  if(root)root.CityShuttleStoolLaneSites=api;
})(typeof window!=="undefined"?window:globalThis,function(Amenities,Lighting){
  "use strict";
  var ID="stool-lane",FLOOR=.421,ALLEY=.3775;
  var BORROW={id:"stool-loan",name:"街坊借凳柜",width:4.74,depth:3.38,sign:50,color:[.55,.451,.337]};
  var REPAIR={id:"stool-repair",name:"窄巷修凳间",width:4.86,depth:3.86,sign:51,color:[.402,.505,.462]};
  var WOOD=[.501,.358,.226],OIL=[.391,.302,.211],PAINT=[.326,.414,.373],TIN=[.56,.565,.502];
  var INK=[.274,.332,.297],OCHRE=[.679,.532,.321],CHALK=[.76,.729,.623],TERRA=[.536,.375,.299];
  var TIMBER={material:26,wx:.189,wy:.357},METAL={material:21,wx:.121,wy:.142},SHEET={material:22,wx:.076,wy:.11};
  var PAPER={material:24,wx:.18,wy:.18,solid:false};

  function at(room,depth,y,offset){return [room.x-room.side*depth,y,room.z+offset];}
  function loanFixtures(part,pipe){
    part("patched-backboard",3.33,1.662,0,.092,1.49,4.38,OIL,TIMBER);
    for(var height of [.70,1.074,1.94]){
      part("loan-shelf-"+height,2.97,height,0,.746,.089,3.72,WOOD,TIMBER);
      part("worn-shelf-edge-"+height,2.583,height+.013,0,.038,.055,3.74,OCHRE,TIMBER);
    }
    for(var offset of [-1.88,-.96,.94,1.88]){
      part("cubby-post-"+offset,2.971,1.326,offset,.742,1.41,.075,INK,METAL);
    }
    for(var i of [-1,1]){
      var v=i*1.45;
      part("spare-seat-"+i,2.92,1.180,v,.415,.121,.49,i<0?PAINT:TERRA,TIMBER);
      for(var j of [-1,1]){
        pipe("spare-legs-"+i+"-"+j,[2.72,1.150,v+j*.16],[3.076,1.181,v+j*.108],.049,TIN);
      }
      part("loan-number-plate-"+i,2.571,1.654,v,.036,.158,.24,OCHRE,METAL);
      part("scuffed-tag-"+i,2.549,1.652,v,.016,.075,.143,CHALK,PAPER);
    }
    part("return-marker",2.636,1.192,-.621,.106,.255,.35,TERRA,SHEET);
    part("sign-in-shelf",1.14,1.271,1.87,1.21,.094,.42,WOOD,TIMBER);
    part("sign-in-ledger",1.12,1.337,1.86,.32,.034,.257,CHALK,PAPER);
    for(var line=0;line<4;line++){
      part("register-rule-"+line,1.016+line*.061,1.358,1.86,.009,.010,.178,OIL,PAPER);
    }
    pipe("clipboard-clip",[1.27,1.355,1.755],[1.27,1.355,1.963],.025,TIN);
    pipe("ledger-shelf-brace",[.67,.94,2.075],[.67,1.236,1.722],.068,INK);
    part("shelf-wall-hinge",1.12,1.17,2.159,.57,.091,.082,TIN,METAL);
    part("dusty-footmat",.47,FLOOR+.010,0,.78,.020,1.28,[.344,.303,.257],SHEET);
    part("keeper-bench-seat",1.82,.821,-1.67,.59,.081,.77,WOOD,TIMBER);
    for(var side of [-1,1])pipe("keeper-leg-"+side,[1.57,.455,-1.67+side*.26],[1.57,.786,-1.67+side*.26],.045,INK);
    part("keeper-wall-backrest",2.107,1.335,-1.67,.11,.374,.74,TERRA,TIMBER);
    pipe("keeper-brace",[2.065,.454,-1.67],[2.065,.783,-1.67],.057,INK);
  }

  function repairFixtures(part,pipe,disk,drain){
    part("painted-bench-wall",3.814,1.754,0,.076,1.38,4.41,PAINT,TIMBER);
    part("worktop",3.173,1.241,0,.994,.118,4.23,WOOD,TIMBER);
    part("worktop-edging",2.661,1.242,0,.057,.102,4.25,OIL,TIMBER);
    part("low-tool-shelf",3.222,.684,0,.854,.087,4.01,PAINT,TIMBER);
    for(var side of [-1,1]){
      var v=side*1.83;
      part("bench-bearing-"+side,3.06,.836,v,.758,.744,.091,INK,METAL);
      pipe("brace-angle-"+side,[2.765,FLOOR,v],[3.571,1.183,v],.059,INK);
    }
    part("jig-plate",3.016,1.322,-.17,.453,.047,.917,INK,METAL);
    part("jig-clearance-block",3.064,1.446,-.531,.31,.24,.05,TIN,METAL);
    part("vise-cast-body",3.06,1.443,-1.20,.394,.271,.304,PAINT,METAL);
    part("vise-fixed-jaw",3.177,1.589,-1.20,.117,.14,.309,TIN,METAL);
    part("vise-moving-jaw",2.953,1.589,-1.20,.095,.14,.308,TIN,METAL);
    pipe("vise-handle",[2.828,1.447,-1.43],[2.828,1.447,-1.019],.039,TIN);
    for(var i=0;i<3;i++){
      var v=.77+i*.17;
      part("parts-tray-"+i,3.14,1.336,v,.316,.074,.144,i===1?OCHRE:TIN,SHEET);
      disk("rubber-ring-"+i,3.036,1.414,v,.055,.041,INK,{material:13});
      pipe("rack-hook-"+i,[3.732,1.754,v],[3.693,2.003+i*.07,v],.039,TIN);
    }
    part("spare-folding-stock",3.442,.875,1.50,.274,.277,.471,TERRA,TIMBER);
    for(var i=0;i<3;i++){
      part("flat-spare-battens-"+i,3.371,.785+i*.048,-1.17,.472,.034,.601,TIN,METAL);
    }
    pipe("desk-lamp-arm",[3.741,2.451,.66],[3.212,2.404,.304],.061,INK);
    part("task-shade",3.21,2.376,.303,.207,.128,.37,PAINT,SHEET);
    part("task-light",3.21,2.300,.303,.130,.051,.295,[.90,.83,.62],
      {material:6,detail:Lighting.ALLEY_LENS,emission:7.2,parameter:4.65,solid:false});
    part("floor-test-stone",1.42,FLOOR+.014,-1.046,1.17,.028,1.16,[.542,.542,.481],{material:24,wx:.43,wy:.41});
    var tape=[.62,.481,.227];
    for(var mark of [-1,1])part("test-zone-mark-"+mark,1.42,FLOOR+.031,-1.046+mark*.51,1.10,.009,.052,tape,PAPER);
    drain("entry-grate",.166,.745,.205,.721);
  }

  function connect(layout){
    var district=layout.district.id,plans=[layout];
    var pair=Amenities.attach(plans,[
      [district,"3-0-0",1,BORROW,(1757.39-1744)/31.2,1],
      [district,"3-0-1",-1,REPAIR,(1758.38-1744)/31.2,-1]
    ]);
    var loan=pair[0],repair=pair[1];
    loan.lot="mill-"+loan.lot;
    repair.lot="mill-"+repair.lot;
    loan.author=function(b){Amenities.draw(b,loan,loanFixtures);};
    repair.author=function(b){Amenities.draw(b,repair,repairFixtures);};
    var rooms=Amenities.attach(plans,[
      [district,"2-0-1",1,"water",.55,-1],
      [district,"2-0-2",-1,"mail",.605,1]
    ]);
    for(var room of rooms)room.lot="mill-"+room.lot;
    var spawns=[
      Object.assign(Amenities.spawn(loan),{name:"榨坊 · 街坊借凳柜"}),
      {id:ID+"-alley",name:"榨坊 · 配脚套的夹巷",x:loan.lane,y:2.16,z:1760.42,yaw:0,pitch:-.12},
      {id:ID+"-bench",name:"榨坊 · 修凳工作台",x:repair.x+.90,y:2.16,z:repair.z-1.12,yaw:2.06,pitch:-.17},
      {id:ID+"-test",name:"榨坊 · 地砖试凳",x:repair.x-.70,y:1.97,z:repair.z+.21,yaw:1.03,pitch:-.257},
      ...rooms.map(function(room){return Object.assign(Amenities.spawn(room),{name:"榨坊北弄 · "+room.layout.name});})
    ];
    var passages=pair.concat(rooms).map(function(room){return Amenities.passage(room,"metro/shijing-wai");});
    var walks=rooms.map(Amenities.walk);
    walks.push({id:district+"-stool-neighbour",points:[1748.62,1754.60,1767.72,1772.16].map(function(z){
      return [loan.lane,ALLEY,z];
    }),people:1,profiles:[20],speed:1.08,spread:.31,corridor:.46,phase:.566,
      appearance:{bag:false,worn:true,top:[.449,.528,.509],cloth:[1,2]}});
    return {loan:loan,repair:repair,rooms:rooms,spawns:spawns,passages:passages,walks:walks};
  }
  return Object.freeze({ID:ID,FLOOR:FLOOR,ALLEY:ALLEY,at:at,connect:connect});
});
