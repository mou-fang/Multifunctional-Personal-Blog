/* Narrow blocks between Stone Well and Flower West Road. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-alley.js"):root.CityShuttleAlley,
    node?require("./city-shuttle-amenities.js"):root.CityShuttleAmenities,
    node?require("./city-shuttle-eaves-roofs.js"):root.CityShuttleEavesRoofs,
    node?require("./city-shuttle-stair-supper-sites.js"):root.CityShuttleStairSupperSites,
    node?require("./city-shuttle-fan-repair.js"):root.CityShuttleFanRepair);
  if(node)module.exports=api;
  if(root)root.CityShuttleEaves=api;
})(typeof window!=="undefined"?window:globalThis,function(Alley,Amenities,Roofs,StairSupper,FanRepair){
  "use strict";
  var ID="dieyan-lanes",NAME="石井围 · 叠檐里",FLOOR=.3775,EYE=1.75;
  var CONCRETE=[.425,.419,.378],TILE=[.53,.478,.395],IRON=[.336,.379,.349],IVORY=[.90,.87,.75];
  var PAVING={material:24,wx:1.56,wy:.94,glyph:"."};
  var BRICK={material:23,detail:1,wx:.24,wy:.168,glyph:":"};
  var STEEL={material:21,glyph:"|"},TIN={material:22,wx:.19,wy:.18,glyph:"/"};
  var DISTRICT={id:ID,name:NAME,bounds:[656.3,811.6,1211.8,1615.45]};
  var ROWS=[
    {id:"north",bounds:[656.3,811.6,1211.8,1289.05],gap:1.91,rims:[1212.55,1289.04],
      shops:[["BUN","TEA","SEW","KEY","NOOD","MEND"],["SOAP","RICE","HERB","BARBER","FAN","TOFU"]],
      rows:[
        [1213.75,1226.40,0,[658.2,727.29,"j11/30 c16/44 r13/34 b17/49"],[730.61,808.73,"w13/40 c18/47 v12/37 j14/39 r12/26"]],
        [1228.46,1243.32,1,[658.3,725.88,"c17/36 j16/43 b15/52 w15/39"],[729.47,808.74,"w14/32 j16/45 c14/49 r13/32 b12/41"]],
        [1248.58,1260.72,-1,[658.15,726.43,"j14/36 j17/36 w13/28 c18/43"],[730.32,808.77,"b16/50 r14/35 c18/46 j16/40 w12/31"]],
        [1262.88,1275.48,0,[658.29,727.51,"w16/31 b17/55 j13/40 v15/44"],[731.16,808.59,"c15/38 w16/43 r15/31 j18/46 v13/35"]],
        [1277.57,1287.71,0,[658.3,726.38,"r12/32 j14/44 c18/40 b17/50"],[730.30,808.51,"w15/29 v15/40 j17/47 b16/53 c13/37"]]]},
    {id:"east",bounds:[729.55,811.6,1289.05,1407.4],gap:1.88,rims:[1289.04,1408.50],
      shops:[["NOOD","HERB","FAN","KEY"],["SEW","BUN","MEND","RICE"]],
      rows:[
        [1290.38,1308.34,0,[731.46,767.80,"c13/39 j12/48 w10/34"],[771.09,808.74,"v10/32 b14/55 c11/43"]],
        [1310.55,1330.10,0,[731.38,766.89,"r10/28 w13/37 j12/49"],[770.81,808.82,"j12/40 c11/50 v11/44"]],
        [1332.25,1350.49,1,[731.45,769.18,"w10/46 c14/39 b12/51"],[772.56,808.77,"r10/33 j11/42 c13/45"]],
        [1356.31,1370.32,-1,[731.3,767.71,"j13/36 r11/31 c12/44"],[771.59,808.68,"b13/51 v11/39 j11/47"]],
        [1372.45,1387.78,0,[731.41,766.13,"w10/33 v12/40 b10/48"],[769.57,808.68,"j13/55 b13/46 r12/29"]],
        [1389.88,1405.45,0,[731.5,767.62,"r11/31 j13/41 c10/35"],[771.32,808.60,"c11/48 w12/36 v12/42"]]]},
    {id:"gateway",bounds:[778.25,811.6,1410.2,1582.3],gap:1.95,rims:[1408.50,1582.29],
      shops:[["RICE","TOFU"],["BUN","TEA"]],
      rows:[
        [1412.23,1424.25,0,[792.70,808.72,"w7/30 c8/40"]],
        [1426.59,1440.59,0,[792.83,808.65,"r7/30 j8/36"]],
        [1443.12,1464.60,0,[779.05,808.77,"b10/46 w9/34 v9/42"]],
        [1466.88,1486.27,1,[779.11,808.73,"j9/43 c11/35 r9/26"]],
        [1491.14,1513.20,-1,[779.13,808.67,"w9/38 b10/51 j8/33"]],
        [1515.38,1535.89,0,[779.07,808.75,"c9/39 r10/29 v9/40"]],
        [1538.04,1558.50,0,[779.20,808.60,"v10/47 j9/35 b8/44"]],
        [1560.66,1580.79,0,[779.20,808.69,"c9/35 b10/48 w8/32"]]]},
    {id:"back",bounds:[656.3,722.2,1514.1,1582.3],gap:1.87,rims:[1514.64,1582.29],
      shops:[[],[]],rows:[
        [1516.01,1530.42,0,[658.75,720.16,"b10/52 c13/41 j11/43 w13/31 v10/36"]],
        [1532.63,1546.78,0,[658.66,720.30,"w10/31 v13/41 b10/47 r13/28 j10/39"]],
        [1549.08,1562.93,0,[658.64,720.17,"j11/42 r12/32 w10/39 b13/44 c11/47"]],
        [1565.11,1580.89,0,[658.73,720.21,"v10/43 c12/35 j11/42 w13/30 r10/26"]]]},
    {id:"south",bounds:[656.3,811.6,1582.3,1615.45],gap:1.90,rims:[1582.29,1614.43],
      shops:[["FAN","KEY","NOOD","TEA","RICE"],["BUN","SEW","SOAP","TOFU","MEND"]],
      rows:[
        [1583.71,1595.34,1,[658.55,731.04,"w14/33 c16/42 v15/46 j14/38 b12/44"],[735.24,808.65,"b15/48 r14/34 j12/36 c16/45 w12/28"]],
        [1600.70,1612.92,-1,[658.62,729.86,"b13/48 j15/36 c14/44 r11/30 w11/40"],[733.46,808.73,"w15/33 v14/43 c16/47 j12/40 b12/38"]]]}
  ];
  var WINGS=[
    {id:"tiles",bounds:[716.5,813.2,1070.5,1186.55],gap:1.79,rims:[1072.35,1185.43],
      shops:[["TEA","BUN","KEY","SOAP"],["NOOD","TOFU","SEW","MEND"]],rows:[
        [1073.75,1086.48,0,[718.01,760.67,"w9/28 c10/37 j9/34 b10/48"],[763.56,810.71,"j9/32 v12/41 r9/29 c11/36"]],
        [1088.49,1102.81,0,[718.28,759.68,"c10/38 j8/30 b10/47 r8/33"],[762.75,810.54,"v11/43 w9/29 w11/38 c11/45"]],
        [1104.63,1118.62,1,[717.99,761.72,"w9/32 j12/43 c8/37 b9/49"],[764.80,810.81,"r10/34 c11/43 w8/31 j11/39"]],
        [1123.26,1138.54,-1,[718.20,762.83,"r9/35 v10/46 w10/34 c10/40"],[766.03,810.73,"j10/30 b9/48 c11/43 r9/37"]],
        [1140.43,1154.27,0,[718.08,761.53,"v9/46 c11/38 c9/41 w9/29"],[764.59,810.65,"w8/32 b13/52 j10/47 r9/36"]],
        [1156.20,1168.07,0,[718.16,760.07,"j9/42 b10/50 v9/41 c9/37"],[763.32,810.79,"r10/30 w11/40 c11/43 j9/39"]],
        [1170.22,1184.27,0,[718.12,760.71,"b11/45 r9/29 j10/40 c8/39"],[763.64,810.75,"c10/40 w11/32 j9/44 b11/52"]]]},
    {id:"flower-back",bounds:[838.92,891.4,1136.78,1378.88],gap:1.83,rims:[1137.18,1378.07],
      shops:[["KEY","TEA","BUN"],["SEW","HERB","MEND"]],rows:[
        [1138.10,1154.22,0,[840.69,863.61,"c10/31 b11/46"],[866.60,889.53,"w9/26 r11/31"]],
        [1156.22,1174.18,0,[840.72,864.42,"b11/49 j10/39"],[867.68,889.53,"v10/42 c9/30"]],
        [1176.12,1192.62,1,[840.65,863.79,"j9/37 r12/30"],[867.06,889.70,"b10/47 w11/29"]],
        [1196.91,1213.66,-1,[840.60,862.72,"w11/29 v8/39"],[866.02,889.68,"c11/41 j10/36"]],
        [1215.60,1234.43,0,[840.78,863.54,"r11/33 c9/43"],[866.91,889.59,"j9/40 b11/49"]],
        [1236.49,1253.34,0,[840.74,864.62,"j12/36 w10/31"],[867.69,889.71,"c9/42 v11/47"]],
        [1255.26,1273.56,0,[840.71,864.37,"w10/31 b11/46"],[867.58,889.70,"r10/30 j10/36"]],
        [1275.57,1292.69,0,[840.64,862.89,"c10/38 v10/44"],[866.19,889.65,"j11/39 b10/51"]],
        [1294.73,1311.93,0,[840.76,863.86,"b10/46 j11/36"],[867.14,889.59,"w9/28 c11/40"]],
        [1313.99,1330.94,0,[840.66,864.43,"w10/32 r11/36"],[867.67,889.55,"j9/43 v11/46"]],
        [1332.99,1350.95,1,[840.62,864.07,"j11/40 w10/33"],[867.56,889.75,"b10/45 c10/38"]],
        [1355.85,1376.95,-1,[840.71,863.06,"c10/43 j10/37"],[866.37,889.70,"r11/31 v10/43"]]]}
  ];
  DISTRICT.bounds=[656.3,891.4,1070.5,1615.45];
  DISTRICT.regions=ROWS.concat(WINGS).map(function(section){return section.bounds;});

  function point(x,z){return [x,FLOOR,z];}
  function fromRoad(road,at){return road.axis==="x"?point(at,road.cross):point(road.cross,at);}
  function create(styles){
    var roads=[],walks=[],vendors=[],passages=[],spawns=[];
    function walk(id,points,people,corridor,roadCrossing){
      walks.push({id:ID+"-"+id,points:points,people:people,corridor:corridor,
        spread:corridor*.70,speed:1.10,phase:.54,roadCrossing:roadCrossing});
    }
    function crossing(id,axis,start,end,cross,width,people){
      var road={id:ID+"-"+id,axis:axis,start:start,end:end,cross:cross,width:width,kind:"connector"};
      roads.push(road);
      if(people)walk(id,[fromRoad(road,start+.28),fromRoad(road,end-.28)],people,Math.min(.66,width*.27));
      return road;
    }
    function passage(id,points){
      passages.push({id:ID+"-"+id,site:"metro/"+ID,precise:true,
        points:points.map(function(p){return [p[0],p[1]+EYE,p[2]];})});
    }
    function spawn(id,label,x,y,z,yaw,pitch){
      spawns.push({id:ID+"-"+id,name:NAME+" · "+label,x:x,y:y,z:z,yaw:yaw,pitch:pitch});
    }
    var plans=ROWS.concat(WINGS).map(function(section){
      var district=Object.assign({},section,{id:ID+"-"+section.id,name:NAME,crossings:{}});
      var rows=Alley.parcels(district,styles);
      if(section.id==="gateway"){
        // The northern grocery extends east of the two apartment wings.
        district.crossings[1]=[[791.6,811.2]];
        district.crossings[2]=[[777.7,811.2]];
      }
      var network=Alley.network(district,rows);
      roads.push(...network.roads);
      walks.push(...network.walks);
      return {district:district,rows:rows,network:network};
    });
    function lane(plan,id){return plan.network.roads.find(function(road){return road.id===plan.district.id+"-"+id;});}
    var [north,east,gateway,back,south,tiles,flower]=plans;
    var xEdge=810.54,xWell=656.98;
    crossing("flower-front","z",1211.85,1615.16,xEdge,1.84,29);
    crossing("north-mouth","x",xWell,xEdge,1212.55,1.33,9);
    crossing("north-east-seam","x",xWell,xEdge,1289.04,2.50,10);
    crossing("well-threshold","x",654.07,xEdge,1408.50,2.91);
    crossing("well-north-front","z",1212.3,1289.28,xWell,1.62,5);
    crossing("east-back-edge","z",1288.88,1408.74,730.13,1.65,9);
    crossing("grocery-edge","z",1408.41,1441.90,791.40,1.72,4);
    crossing("apartment-edge","z",1441.75,1582.64,777.70,1.80,10);
    crossing("back-north-edge","x",xWell,721.87,1514.64,1.57,5);
    crossing("weavers-edge","z",1514.35,1614.52,xWell,1.62,9);
    crossing("back-east-edge","z",1514.52,1582.51,721.46,1.64,4);
    crossing("south-seam","x",xWell,xEdge,1582.29,2.45,13);
    crossing("south-mouth","x",xWell,xEdge,1614.43,1.83,12);
    crossing("tiles-river-link","z",1048.30,1185.66,812.08,2.02,12);
    crossing("tiles-west-edge","z",1072.35,1185.43,717.02,1.53,8);
    crossing("tiles-north-mouth","x",717.02,812.08,1072.35,1.72,5);
    crossing("tiles-south-mouth","x",717.02,812.08,1185.43,1.88,7);
    crossing("flower-back-front","z",1137.12,1414.40,837.28,2.11,21);
    crossing("flower-back-north-mouth","x",837.28,890.14,1137.18,1.77,4);
    crossing("flower-back-eastwalk","z",1137.18,1378.07,890.39,1.66,13);
    crossing("flower-back-south-mouth","x",837.28,921.8,1378.07,1.81,6);

    function spine(plan){
      var points=[];
      var rows=plan.rows;
      rows.forEach(function(row,i){
        var split=plan.district.rows[i],x=(split[3][1]+split[4][0])*.5;
        var before=i?(rows[i-1].south+row.north)*.5:plan.district.rims[0];
        var after=i<rows.length-1?(row.south+rows[i+1].north)*.5:plan.district.rims[1];
        points.push(point(x,before),point(x,after));
      });
      return points;
    }
    var northSpine=spine(north),eastSpine=spine(east);
    var wellRoute=[point(654.35,1408.50),point(xEdge,1408.50)];
    walk("well-to-flower",wellRoute,14,.58);
    walk("roofward-dogleg",northSpine.concat(eastSpine),17,.58);
    walk("south-spine",spine(south),4,.67);
    var tilesSpine=spine(tiles),flowerSpine=spine(flower);
    walk("tiles-dogleg",tilesSpine,12,.68);
    walk("flower-back-dogleg",flowerSpine,16,.63);
    passage("tiles-dogleg",tilesSpine);
    passage("flower-back-dogleg",flowerSpine);

    var market=lane(east,"cross-street-3"),marketZ=market.cross;
    walk("tea-market",[point(730.30,marketZ),point(xEdge,marketZ)],13,.90);
    var northMarket=lane(north,"cross-street-2"),southMarket=lane(south,"cross-street-1");
    walk("north-market",[point(xWell,northMarket.cross),point(xEdge,northMarket.cross)],17,.92);
    walk("south-market",[point(xWell,southMarket.cross),point(xEdge,southMarket.cross)],17,.92);
    var gateMarket=lane(gateway,"cross-street-4");
    walk("gateway-market",[point(777.75,gateMarket.cross),point(xEdge,gateMarket.cross)],6,.76);

    var tilesMarket=lane(tiles,"cross-street-3"),flowerMarket=lane(flower,"cross-street-11");
    var flowerNorthMarket=lane(flower,"cross-street-3");
    var northCross=807.48,marketCross=flowerMarket.cross;
    var tilesLink=[point(northCross,1185.43),[northCross,.27,1200],point(northCross,1212.55),point(xEdge,1212.55)];
    var flowerLink=[point(xEdge,marketCross),[825,.27,marketCross],point(890.39,marketCross)];
    walk("tiles-crossing",tilesLink,3,.51,{axis:"x",x:northCross,z:1200,roadWidth:20,span:4.44,routePrefix:"city-link",
      starts:[1.35,.38,-1.15]});
    walk("flower-market-crossing",flowerLink,12,.70,{axis:"z",x:825,z:marketCross,roadWidth:20,span:4.88,routePrefix:"city-link",
      starts:[1.60,.40,-3.1,-6.8,-10.5,-14.2,-18,-21.7,-25.5,-29.2,-33,-36.7]});
    walk("tiles-market",[point(717.02,tilesMarket.cross),point(812.08,tilesMarket.cross)],13,.88);
    walk("flower-north-market",[point(837.28,flowerNorthMarket.cross),point(890.39,flowerNorthMarket.cross)],7,.73);
    var fold=lane(tiles,"side-alley-3-1"),service=lane(flower,"side-alley-10-0");
    var tilesEntry=[point(fold.cross,1135.65),point(fold.cross,tilesMarket.cross),point(fold.cross+8.0,tilesMarket.cross)];
    var backEntry=[point(service.cross,1350.1),point(service.cross,1331.96),point(service.cross+8.0,1331.96)];
    passage("tiles-crossing",tilesLink);
    passage("flower-market-crossing",flowerLink);
    passage("tiles-covered-lane",tilesEntry);
    passage("flower-back-covered-lane",backEntry);

    var rooms=Amenities.attach(plans,[[east.district.id,"4-0-1",1,"water",.50,1],
      [back.district.id,"2-0-2",1,"repair",.55,-1],
      [flower.district.id,"9-0-0",1,"repair",.55,1],
      [tiles.district.id,"4-0-2",1,"water",.47,-1]]);
    var fanRepair=FanRepair.connect(tiles);
    passages.push(fanRepair.passage);
    for(var room of rooms){
      walks.push(Amenities.walk(room));
      passages.push(Amenities.passage(room,"metro/"+ID));
    }
    east.rows[2].lots.at(-1).sign="TEA";
    east.rows[3].lots.at(-1).sign="BUN";
    for(var plan of plans)for(var row of plan.rows)for(var lot of row.lots){
      lot.id=plan.district.id+"-"+lot.id;
      lot.recessedSideHoods=true;
      if(lot.sideRoom)lot.sideRoom.lot=lot.id;
      var vendor=Alley.vendor(lot);
      if(vendor)vendors.push(vendor);
    }
    var covered=lane(east,"side-alley-3-0");
    var laneStart=point(covered.cross,1369.43);
    var turn=[laneStart,point(covered.cross,marketZ),point(covered.cross+13.30,marketZ)];
    passage("under-eaves",turn);
    passage("well-to-flower",wellRoute);
    passage("dogleg",northSpine.concat(eastSpine));
    var [roofWest,roofEast]=north.rows[2].lots;
    roofWest.roofEastAccess=true;
    roofEast.roofDrainSide=1;
    var bridge={id:"laundry-roof-bridge",x0:roofWest.right+.108,x1:roofEast.left-.108,
      y0:roofWest.h+.84,y1:roofEast.h+.84,z:roofWest.north+1.92,tint:IRON};
    var roofPath=[bridge.x0-1.75,bridge.x0,bridge.x1,bridge.x1+1.82].map(function(x){return [x,bridge.y0,bridge.z];});
    walk("roof-bridge",roofPath,2,.60);
    passage("roof-bridge",roofPath);
    var roofSites=Roofs.create(flower.rows,tiles.rows);
    for(var roofSite of roofSites){
      walks.push(roofSite.walk);
      passages.push(roofSite.passage);
    }
    var supper=StairSupper.create(flower.rows[10].lots[0],flower.rows[10].lots[1],marketCross);
    passages.push(...supper.passages);

    spawn("linked-roofs","瓦缝北坊与花背巷",887.8,62.0,1375.8,-.69,-.21);
    spawn("overview","叠檐楼群",798.0,65.0,1225.0,-2.48,-.205);
    spawn("tiles-covered-lane","瓦缝北坊夹巷",fold.cross,FLOOR+EYE,tilesEntry[0][2],0,.018);
    spawn("flower-back-market","花背巷横街",840.12,FLOOR+EYE,marketCross,Math.PI/2,.038);
    spawn("flower-back-covered-lane","花背巷架空房",service.cross,FLOOR+EYE,backEntry[0][2],0,.038);
    spawn("layered-skyline","握手楼和远城",858.0,113.2,1468.0,-.43,-.089);
    spawn("under-eaves","架空房底",laneStart[0],FLOOR+EYE,laneStart[2],0,.006);
    spawn("market","楼下茶市",806.5,FLOOR+EYE,marketZ,-Math.PI/2,.052);
    spawn("roof-bridge","楼顶晒衣桥",roofPath[0][0],bridge.y0+EYE,bridge.z,Math.PI/2,-.052);
    spawn("well-link","井背巷通花城",657.16,FLOOR+EYE,1408.50,Math.PI/2,.034);
    spawns.push(...rooms.map(Amenities.spawn));
    spawns.push(...roofSites.map(function(roofSite){return roofSite.spawn;}));
    spawns.push(...supper.spawns);
    spawns.push(...fanRepair.spawns);

    return Object.freeze({district:DISTRICT,spawns:spawns,walks:walks,lanes:roads,passages:passages,vendors:vendors,rooms:rooms,supper:supper,fanRepair:fanRepair,
      // The three roof sites and stair supper follow the main block. A
      // split street writes them to the original builder, never its replay.
      author:function(b,building,annexes=b){
        b.site(ID,NAME,0,0,"井背巷至花城西路两侧的握手楼，沿夹巷、横街、架空房、街坊房间与屋顶连桥通行。",function(){
          for(var plan of plans){
            var [west,right,near,far]=plan.district.bounds;
            // Existing residences are kept in the gaps between these irregular blocks.
            b.part(plan.district.id+"-floor",(west+right)/2,FLOOR-.237,(near+far)/2,right-west,.47,far-near,CONCRETE,PAVING);
            for(var row of plan.rows)for(var lot of row.lots){
              var fixed=lot===roofWest||lot===roofEast||lot.customRoof;
              building(b,fixed?lot:Object.assign({},lot,{roofStock:Alley.villageRoofStock(lot)}),true);
            }
          }
          var connectors=roads.filter(function(road){return road.kind==="connector";});
          Alley.pavement(b,roads.filter(function(road){return road.kind!=="connector";}));
          for(var road of connectors)Alley.approach(b,Object.assign({low:FLOOR,high:FLOOR},road));
          streetCrossing(b,"tiles-crossing","z",northCross,1185.43,1190,1210,1212.55,4.44);
          streetCrossing(b,"flower-market-crossing","x",marketCross,xEdge,815,835,839.51,4.88);
          Alley.roofBridge(b,bridge);
          coveredRoom(b,covered,1364.91,5.25,3.91);
          coveredRoom(b,lane(back,"side-alley-1-1"),1540.22,5.84,4.16);
          coveredRoom(b,fold,1129.31,5.82,3.72);
          coveredRoom(b,service,1344.67,6.35,4.10);
          for(var [i,alley] of [covered,lane(east,"side-alley-4-1"),lane(north,"side-alley-2-3"),
            lane(back,"side-alley-0-1"),lane(south,"side-alley-1-2"),fold,service,
            lane(tiles,"side-alley-2-2"),lane(flower,"side-alley-11-2")].entries()){
            Alley.overheadCable(b,alley,"hanging-cable-"+i,.37+i*.039,6.03+i*.29,6.70+i*.23,.73);
          }
          marketBoard(b,"tea-sign",793.8,marketZ,"TEA",market.width/2+.22);
          marketBoard(b,"street-sign",800.6,1408.50,"DIE YAN",4.03);
          marketBoard(b,"tiles-sign",727.3,tilesMarket.cross,"WA FENG",tilesMarket.width/2);
          marketBoard(b,"flower-back-sign",847.32,marketCross,"KEYS",flowerMarket.width/2);
          var washZ=bridge.z+2.63;
          var washX=bridge.x1+2.38;
          b.beam("roof-drying-line",[washX,bridge.y1+1.72,washZ],[washX+3.1,bridge.y1+1.64,washZ+.16],.034,IRON,
            {material:21,glyph:"-",solid:false});
          for(var [i,x] of [washX+.64,washX+1.54,washX+2.43].entries()){
            b.part("roof-washing-"+i,x,bridge.y1+1.28,washZ+.032+i*.046,.52,.68,.046,i===1?TILE:IVORY,
              {material:13,glyph:"~",solid:false});
          }
        },{kind:"urban-village",bounds:DISTRICT.bounds,regions:DISTRICT.regions});
        if(annexes){
          for(var roofSite of roofSites)roofSite.author(annexes);
          supper.author(annexes);
        }
      }});
  }
  function streetCrossing(b,id,axis,cross,start,roadNear,roadFar,end,width){
    Alley.approach(b,{id:id+"-near",axis:axis,cross:cross,start:start,end:roadNear+.04,width:width,low:FLOOR,high:.269});
    Alley.approach(b,{id:id+"-far",axis:axis,cross:cross,start:roadFar-.04,end:end,width:width,low:.269,high:FLOOR});
    var eastWest=axis==="x";
    for(var i=0;i<10;i++){
      var along=roadNear+(i+.5)*(roadFar-roadNear)/10;
      b.part(id+"-zebra-"+i,eastWest?along:cross,.282,eastWest?cross:along,
        eastWest?.91:width-.48,.014,eastWest?width-.48:.91,IVORY,{material:6,glyph:"-",emission:.10,solid:false});
    }
  }
  function coveredRoom(b,lane,z,length,bottom){
    var id=lane.id+"-cross-room",x=lane.cross,span=lane.width+.31;
    b.part(id+"-slab",x,bottom+.118,z,span,.236,length+.14,CONCRETE,{material:27,glyph:"="});
    b.part(id+"-windows",x,bottom+1.39,z,span,2.30,length,TILE,
      {material:30,glyph:"|",wx:.91,wy:2.30,detail:.77,phase:.71,parameter:.16,mask:38,trim:IVORY});
    b.part(id+"-tin-roof",x,bottom+2.66,z,span+.25,.28,length+.25,IRON,Object.assign({pitch:.045},TIN));
    for(var end of [-1,1]){
      var edge=z+end*length*.45;
      b.part(id+"-underside-"+end,x,bottom-.022,edge,span,.115,.231,TILE,BRICK);
      for(var side of [-1,1]){
        var wall=x+side*lane.width*.499;
        b.beam(id+"-support-"+end+"-"+side,[wall+side*.07,bottom-.51,edge],
          [wall-side*.40,bottom,edge],.105,IRON,STEEL);
      }
    }
    b.light(id+"-underlight",x,bottom-.112,z+.41,[.89,.82,.64],6.2,{glyph:"-"});
  }
  function marketBoard(b,id,x,z,word,bearing){
    // Room for pedestrian heads below, with separate lettering on the two faces.
    b.part(id+"-board",x,3.58,z,.116,.53,word.length*.32+.26,IRON,STEEL);
    for(var side of [-1,1]){
      b.text(id+"-letters-"+side,word,x+side*.169,3.58,z,IVORY,.29,{yaw:side*Math.PI/2});
      var end=z+side*(word.length*.16+.10);
      b.beam(id+"-suspension-"+side,[x,3.84,end],[x,4.92,end],.042,IRON,STEEL);
    }
    b.beam(id+"-crossrail",[x,4.92,z-bearing],[x,4.92,z+bearing],.102,IRON,STEEL);
  }
  return Object.freeze({create:create});
});
