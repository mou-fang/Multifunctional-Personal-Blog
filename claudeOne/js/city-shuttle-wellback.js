/* The lanes behind Stone Well join the old courtyard to the eastern weaving quarter. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-alley.js"):root.CityShuttleAlley,
    node?require("./city-shuttle-amenities.js"):root.CityShuttleAmenities);
  if(node)module.exports=api;
  if(root)root.CityShuttleWellback=api;
})(typeof window!=="undefined"?window:globalThis,function(Alley,Amenities){
  "use strict";
  var ID="shijing-wellback",NAME="石井围 · 井背巷",FLOOR=.3775,EYE=1.75;
  var OLD_WELL=[520.68,1388.05],WEAVERS=[585.90,1426.1];
  var CONCRETE=[.45,.445,.397],TILE=[.49,.45,.38],IRON=[.32,.375,.346];
  var MASONRY={material:23,wx:.28,wy:.19,detail:1,glyph:":"};
  var METAL={material:21,glyph:"|"},TIN={material:22,wx:.23,wy:.17,glyph:"/"};
  var PAVING={material:24,wx:1.44,wy:1.13,glyph:"."};
  var NORTH=[597.2,655.0,1246.75,1384.56],SOUTH=[521.8,655.0,1384.56,1421.15];
  var CROSSINGS={};
  for(var index=1;index<=8;index++)CROSSINGS[index]=[index<7?[597.60,654.72]:[522.3,654.72]];
  var DISTRICT={id:ID,name:NAME,bounds:[521.8,655.0,1246.75,1421.15],regions:[NORTH,SOUTH],gap:1.82,
    crossings:CROSSINGS,shops:[["RICE","BUN","MEND","SOAP","SEW"],["TEA","KEY","NOOD","FAN","TOFU"]],
    rows:[
      [1247.98,1264.50,0,[598.74,622.28,"j7/32 b8/50 v7/39"],[625.04,653.43,"w7/34 c9/43 r7/29"]],
      [1266.42,1283.49,0,[598.65,620.00,"w7/36 r6/30 c8/45"],[622.93,653.42,"b9/53 j8/41 v9/38"]],
      [1285.43,1302.85,0,[598.70,622.63,"b8/49 v7/42 j9/36"],[625.64,653.40,"c8/42 r7/34 w9/45"]],
      [1304.76,1323.72,1,[598.62,620.66,"c8/41 w7/32 j8/44"],[623.60,653.42,"b10/54 v8/47 r8/33"]],
      [1328.65,1347.01,-1,[598.66,623.40,"j8/46 r7/35 b9/51"],[626.51,653.45,"c9/44 w8/38 v9/49"]],
      [1349.30,1368.37,0,[598.62,621.82,"w7/32 c8/41 v7/43"],[624.46,653.62,"j8/43 b10/57 c9/40"]],
      [1370.66,1385.48,0,[598.58,620.17,"j7/44 v8/40 r7/32"],[622.88,653.61,"v8/47 w8/35 b10/53"]],
      [1390.62,1403.20,-1,[523.84,551.62,"c8/35 v8/43 j8/39"],[553.70,584.66,"w9/33 b10/50 r9/32"],
        [587.69,621.01,"j10/46 w8/39 c10/41"],[623.67,653.38,"v10/50 j8/41 r9/29"]],
      [1405.11,1419.03,0,[523.95,550.13,"b8/51 r7/30 j8/39"],[552.30,584.26,"v10/47 w9/36 c10/42"],
        [587.54,620.86,"w9/35 b10/57 j10/43"],[623.78,653.43,"c9/41 r8/31 v10/51"]]
    ]};

  function point(x,z){return [x,FLOOR,z];}
  function create(styles){
    var rows=Alley.parcels(DISTRICT,styles);
    // Allow door meters and drainpipes at both walls of the covered passage.
    var west=rows[7].lots[1],east=rows[7].lots[2],inset=(2.10-DISTRICT.gap)/2;
    west.right-=inset;west.w-=inset;west.x-=inset/2;
    east.left+=inset;east.w-=inset;east.x+=inset/2;
    var network=Alley.network(DISTRICT,rows);
    var roads=network.roads,through=[],spineLanes=new Set(),vendors=[],walks=[],passages=[],spawns=[];
    var rooms=Amenities.attach([{district:DISTRICT,rows:rows,network:network}],[[ID,"4-1-0",-1,"water",.47,1]]);
    function road(id){return roads.find(function(lane){return lane.id===ID+"-"+id;});}
    function walk(id,points,people,corridor){
      return {id:ID+"-"+id,points:points,people:people,corridor:corridor,spread:corridor*.73,speed:1.08,phase:.53};
    }
    function frontage(id,axis,start,end,cross,width,people){
      var points=[start+.24,end-.24].map(function(at){return axis==="x"?point(at,cross):point(cross,at);});
      roads.push({id:ID+"-"+id,axis:axis,start:start,end:end,cross:cross,width:width,kind:"frontage"});
      walks.push(walk(id,points,people,Math.min(.47,width*.29)));
    }
    function pass(id,points){
      passages.push({id:ID+"-"+id,site:"metro/"+ID,precise:true,points:points.map(function(p){return [p[0],p[1]+EYE,p[2]];})});
    }
    function spawn(id,name,p,yaw,pitch){
      spawns.push({id:ID+"-"+id,name:NAME+" · "+name,x:p[0],y:p[1],z:p[2],yaw:yaw,pitch:pitch});
    }
    var market=road("cross-street-7"),marketZ=market.cross;
    market.kind="market";
    var wellLink=[point(OLD_WELL[0]-1.35,OLD_WELL[1]),point(521.8,marketZ),point(654.15,marketZ)];
    var halfMarket=road("cross-street-4");
    var shortMarket=[point(halfMarket.start+.8,halfMarket.cross),point(halfMarket.end-.55,halfMarket.cross)];
    rows.forEach(function(row,i){
      var spec=DISTRICT.rows[i],gap=i<7?3:4,cross=(spec[gap][1]+spec[gap+1][0])*.5;
      var start=i===0?NORTH[2]+.93:(rows[i-1].south+row.north)*.5;
      var end=i===rows.length-1?SOUTH[3]+.22:(row.south+rows[i+1].north)*.5;
      through.push(point(cross,start),point(cross,end));
      var lane=roads.find(function(l){return l.axis==="z"&&l.start===row.north&&Math.abs(l.cross-cross)<.001;});
      lane.walkId=ID+"-crooked-spine";
      spineLanes.add(lane.id);
      for(var lot of row.lots){
        lot.id=ID+"-"+lot.id;
        if(lot.sideRoom)lot.sideRoom.lot=lot.id;
        var vendor=Alley.vendor(lot);
        if(vendor)vendors.push(vendor);
      }
    });
    through.push(point(WEAVERS[0],WEAVERS[1]));

    var pinch=road("side-alley-7-1");
    var covered=[point(pinch.cross,1404.14),point(pinch.cross,marketZ),point(pinch.cross+16.2,marketZ)];
    var water=rooms[0];
    water.missingTapKey=0;
    frontage("north-frontage","x",597.62,654.46,1246.97,1.48,4);
    frontage("east-frontage","z",1246.97,1420.23,654.46,1.44,9);
    frontage("south-frontage","x",522.58,654.46,1420.23,1.54,7);
    frontage("lower-west-frontage","z",marketZ,1420.23,522.58,1.48,4);
    walks.push(...network.walks.filter(function(w){return !spineLanes.has(w.id)&&w.id!==market.id;}));
    walks.push(walk("crooked-spine",through,15,.57),
      walk("well-to-east",wellLink,15,.96),
      walk("upper-shops",shortMarket,8,.90),
      walk("west-service-walk",[point(597.62,1249.73),point(597.62,1386.18),point(597,marketZ)],8,.37),
      Amenities.walk(water));
    pass("well-link",wellLink);
    pass("through-to-weavers",through);
    pass("covered-dogleg",covered);
    passages.push(Amenities.passage(water));
    spawn("roofs","握手楼群", [719.6,107,1469.0],-.81,-.27);
    spawn("covered-lane","檐底折巷",[pinch.cross,FLOOR+EYE,covered[0][2]],0,0);
    spawn("market","井边横街",[557.80,FLOOR+EYE,marketZ],Math.PI/2,.036);
    spawn("weavers-link","东坊巷口",[WEAVERS[0],FLOOR+EYE,1419.94],Math.PI,.02);
    spawns.push(Amenities.spawn(water));

    return Object.freeze({district:DISTRICT,lanes:roads,walks:walks,vendors:vendors,passages:passages,spawns:spawns,rooms:rooms,
      author:function(b,building){
        b.site(ID,NAME,0,0,"石井围旧井坊与东坊接缝处的握手楼。居民穿过架空屋、井边横街和侧巷水房。",function(){
          for(var [i,[west,east,north,south]] of DISTRICT.regions.entries()){
            b.part("foundation-"+i,(west+east)*.5,.174,(north+south)*.5,east-west,.372,south-north,CONCRETE,PAVING);
          }
          Alley.pavement(b,roads);
          var links=[
            {id:"old-well-threshold",axis:"x",cross:marketZ,start:519.14,end:522.45,width:2.18,low:FLOOR,high:FLOOR},
            {id:"weavers-threshold",axis:"z",cross:WEAVERS[0],start:1419.03,end:1423.36,width:3.32,low:FLOOR,high:FLOOR},
            {id:"drain-service-walk",axis:"z",cross:597.62,start:1248.70,end:1386.94,width:1.45,low:FLOOR,high:FLOOR}
          ];
          links.forEach(function(link){Alley.approach(b,link);});
          rows.forEach(function(row){row.lots.forEach(function(lot){
            building(b,Object.assign({},lot,{roofStock:Alley.villageRoofStock(lot)}),true);
          });});
          alleyGallery(b,pinch,"hanging-kitchen",1396.1,4.50,3.93,[.49,.50,.41]);
          alleyGallery(b,pinch,"wash-balcony",1400.30,2.31,4.51,[.46,.43,.36]);
          var opposite=road("side-alley-5-3");
          alleyGallery(b,opposite,"tin-porch",1357.28,5.74,4.22,[.39,.48,.43]);
          for(var [i,key] of ["side-alley-1-0","side-alley-2-3","side-alley-6-0","side-alley-8-1"].entries()){
            Alley.overheadCable(b,road(key),"eaves-cable-"+i,.37+i*.055,6.7+i*.42,7.9+i*.23,.53);
          }
          Alley.servicePoint(b,"market-power",564.64,1390.52,-1);
          newspaperStand(b,525.20,1389.99);
          newspaperStand(b,612.66,1324.27);
        },{kind:"urban-village",bounds:DISTRICT.bounds,regions:DISTRICT.regions});
      }});
  }

  function alleyGallery(b,lane,id,z,length,bottom,tint){
    var x=lane.cross,width=lane.width,span=width+.32;
    b.part(id+"-slab",x,bottom+.12,z,span,.24,length+.09,CONCRETE,{material:27,glyph:"="});
    b.part(id+"-window-room",x,bottom+1.26,z,span+.03,2.04,length,tint,
      {material:30,wx:.69,wy:2.04,detail:.80,phase:.75,parameter:.139,mask:101,trim:[.66,.66,.54]});
    b.part(id+"-soffit-rib",x,bottom+.02,z-length*.23,span+.06,.137,.24,IRON,METAL);
    b.part(id+"-roof",x,bottom+2.38,z,span+.22,.184,length+.34,IRON,Object.assign({pitch:.036},TIN));
    for(var end of [-1,1]){
      var edge=z+end*length/2;
      b.part(id+"-tile-band-"+end,x,bottom+.38,edge,span,.28,.12,tint,MASONRY);
      b.part(id+"-canopy-"+end,x,bottom+1.98,edge+end*.10,span+.23,.074,.46,tint,
        Object.assign({pitch:end*.12},TIN));
      for(var side of [-1,1]){
        var wall=x+side*width*.5;
        b.beam(id+"-knee-"+end+"-"+side,[wall+side*.055,bottom-.48,edge],
          [wall-side*.38,bottom+.02,edge],.115,IRON,METAL);
      }
    }
    b.part(id+"-lamp",x,bottom-.067,z+.095,.58,.076,.16,[.93,.82,.59],
      {material:6,emission:2.34,parameter:6.4,glyph:"-",solid:false});
    for(var i=0;i<3;i++){
      var clothZ=z-length*.37+length*.13*i;
      b.beam(id+"-laundry-line-"+i,[x-width*.49,bottom-.57,clothZ],[x+width*.49,bottom-.44,clothZ+.17],.036,IRON,
        {material:21,glyph:"-",solid:false});
      var tint=i===1?[.63,.52,.38]:[.59,.61,.55];
      b.part(id+"-laundry-"+i,x+(i-1)*width*.24,bottom-.71,clothZ+.09,.36+i*.05,.35,.039,tint,
        {material:13,glyph:"~",solid:false});
    }
  }

  function newspaperStand(b,x,z){
    var id="market-papers-"+x;
    b.part(id+"-timber-frame",x,.80,z,1.38,.84,.44,[.43,.32,.246],{material:38,glyph:"|"});
    b.part(id+"-rack",x,1.23,z,1.48,.10,.52,TILE,MASONRY);
    b.part(id+"-paper-lean",x,1.43,z+.13,1.36,.081,.51,[.42,.37,.29],{pitch:-.13,material:38});
    for(var j=0;j<5;j++){
      var at=x+(.277*j-.55);
      b.part(id+"-folded-"+j,at,1.471,z+.14,.228,.056,.407,j%2?[.65,.62,.52]:[.61,.63,.55],
        {pitch:-.13,material:24,wx:.077,wy:.09,glyph:":",solid:false});
    }
  }
  return Object.freeze({create:create});
});
