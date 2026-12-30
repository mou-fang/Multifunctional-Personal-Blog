/* Authored parcel rows for the villages and the blocks between existing landmarks. */
(function(root,factory){var node=typeof module==="object"&&module.exports,api=factory(node?require("./city-shuttle-alley.js"):root.CityShuttleAlley,node?require("./city-shuttle-amenities.js"):root.CityShuttleAmenities,node?require("./city-shuttle-litchi.js"):root.CityShuttleLitchi,node?require("./city-shuttle-shijing.js"):root.CityShuttleShijing,node?require("./city-shuttle-market-villages.js"):root.CityShuttleMarketVillages,node?require("./city-shuttle-steps-quarter.js"):root.CityShuttleStepsQuarter,node?require("./city-shuttle-wellback.js"):root.CityShuttleWellback,node?require("./city-shuttle-eaves.js"):root.CityShuttleEaves,node?require("./city-shuttle-aquarium-sites.js"):root.CityShuttleAquariumSites,node?require("./city-shuttle-river-terrace.js"):root.CityShuttleRiverTerrace,node?require("./city-shuttle-block-buildings.js"):root.CityShuttleBlockBuildings,node?require("./city-shuttle-frontages.js"):root.CityShuttleFrontages,node?require("./city-shuttle-lighting.js"):root.CityShuttleLighting,node?require("./city-shuttle-paper-lot.js"):root.CityShuttlePaperLot,node?require("./city-shuttle-sign-mixup-lot.js"):root.CityShuttleSignMixupLot);if(node)module.exports=api;if(root)root.CityShuttleFabric=api;})(typeof window!=="undefined"?window:globalThis,function(Alley,Amenities,Litchi,Shijing,MarketVillages,StepsQuarter,Wellback,Eaves,AquariumSites,RiverTerrace,BlockBuildings,Frontages,Lighting,Paper,SignMixup){
  "use strict";
  // Each parcel specifies a facade, relative frontage width and actual height (for example j17/21).
  // A break between strips reserves a continuous north–south lane. The spaces between rows run east–west.
  var STYLES={
    j:{wall:[.34,.54,.48],trim:[.52,.73,.61],roof:[.27,.48,.46],form:"tin",pitch:2.9,floor:3.05},
    c:{wall:[.64,.48,.32],trim:[.80,.67,.45],roof:[.43,.33,.26],form:"tank",pitch:3.25,floor:3.18},
    r:{wall:[.64,.36,.30],trim:[.82,.56,.46],roof:[.49,.30,.27],form:"gable",pitch:3.05,floor:3.28},
    b:{wall:[.33,.47,.60],trim:[.48,.65,.78],roof:[.25,.43,.56],form:"stair",pitch:3.45,floor:3.22},
    w:{wall:[.68,.67,.57],trim:[.83,.80,.65],roof:[.46,.44,.39],form:"terrace",pitch:3.1,floor:2.98},
    v:{wall:[.47,.41,.56],trim:[.68,.53,.65],roof:[.37,.31,.46],form:"aerial",pitch:2.65,floor:3.05},
    g:{wall:[.31,.47,.51],trim:[.47,.67,.70],roof:[.34,.43,.47],form:"setback",pitch:4.4,floor:3.86},
    s:{wall:[.48,.57,.64],trim:[.64,.72,.76],roof:[.37,.47,.55],form:"pavilion",pitch:5.3,floor:4.15},
    a:{wall:[.62,.54,.42],trim:[.77,.69,.53],roof:[.54,.47,.37],form:"terrace",pitch:4.65,floor:3.65}
  };
  var MARKET_VILLAGES=MarketVillages.create(STYLES);
  var LITCHI_QUARTER={district:Litchi.DISTRICT,author:Litchi.author};
  var STEPS_QUARTER=StepsQuarter.create(STYLES);
  var WELLBACK=Wellback.create(STYLES);
  var EAVES=Eaves.create(STYLES);
  function perimeter(west,east,north,south){return [[west,north],[east,north],[east,south],[west,south]];}
  var MARKET={x:-865,z:1669,west:-71.5,east:71.5,north:-71,south:67};
  var MARKET_STALLS=[
    [-53,-1,"vegetables"],[-41,1,"fruit"],[-21,-1,"vegetables"],[-9.0,1,"fruit"],
    [9.8,-1,"fish"],[21,1,"fish"],[37,-1,"vegetables"],[51,1,"fruit"]
  ].flatMap(function(row,i){
    return [-1,1].flatMap(function(wing){
      return [8.1,16.2,24.1,43.8,52,61.2].map(function(offset,j){
        return {x:offset*wing,z:row[0],side:row[1],goods:i===3&&wing>0?"fish":row[2],operator:j%3!==((i+wing+3)%3)};
      });
    });
  });
  var MARKET_COUNTERS=Object.freeze(MARKET_STALLS.map(function(stall,index){
    return Object.freeze({...stall,index:index,x:MARKET.x+stall.x,z:MARKET.z+stall.z,marketX:MARKET.x,marketZ:MARKET.z});
  }));
  // These five measured rows occupy the former oversized market apron. The central
  // north–south street reaches the restaurant; two short rows open around the old banyan.
  var MARKET_QUARTER={id:"banyan-lanes",name:"榕樹里 · 菜市南坊",gap:3.1,detailed:true,
    shops:[["TEA","BUN","KEY","HERB","SEW","NOOD","SOAP","BARBER"],
      ["RICE","SHOE","FAN","TOFU","MEND","EGG","SOUP","MILK"]],rows:[
      [1746.8,1760,1,[-935.1,-870.8,"j16/22 c15/25 r14/19 w16/24"],
        [-859.5,-723,"c17/24 j14/19 b16/27 r15/21 w17/25 v13/22 c18/28 j14/20"]],
      [1766.3,1783.2,-1,[-935.1,-870.8,"r15/25 w16/28 j14/21 c17/30"],
        [-859.5,-842,"w17/19"],[-814.5,-791.5,"c11/23 j12/19"],[-788,-723,"j16/23 b17/30 c14/26 r15/21"]],
      [1786.5,1807,1,[-935.1,-870.8,"c17/28 b14/32 r16/23 j15/26"],
        [-859.5,-842,"r17/22"],[-814.5,-791.5,"w12/24 r11/21"],[-788,-723,"w17/24 c15/29 v14/20 j16/27"]],
      [1813.4,1832.4,-1,[-935.1,-870.8,"w16/24 j15/27 c17/31 v14/21"],
        [-859.5,-723,"j15/22 c17/29 w16/25 r14/20 b17/31 c15/26 j16/24 w15/28"]],
      [1835.7,1855.7,1,[-935.1,-870.8,"b15/29 r16/23 w15/26 c17/31"],
        [-859.5,-723,"r16/24 w15/28 c17/30 j14/22 v15/23 b17/32 c16/26 r15/21"]]
    ]};
  var VILLAGES=[
    {id:"rongqiao",name:"榕桥村",bounds:[-1426,-1075,2182,2412],gap:3.1,
      perimeters:[perimeter(-1423.85,-1076.35,2183.08,2410.15)],
      rows:[
        [2185,2204, 0,[-1421,-1253,"c18/22 j17/18 b15/24 w19/15 r19/20 v15/26 j16/17 r18/23"],[-1247,-1080,"b18/21 w16/14 v20/26 j18/19 c20/16 r17/23 w19/18 b15/25"]],
        [2207,2231, 0,[-1420,-1252.6,"b21/27 v17/21 w16/16 j16/29 r20/19 c23/26 j18/16 w16/22"],[-1246.9,-1079,"r20/19 c20/23 w17/18 b16/27 j21/17 v17/24 r16/22 c19/28"]],
        [2235,2261, 0,[-1422,-1253,"j21/16 c17/19 w19/24 v22/29 r15/16 b18/28 c18/23 j14/21"],[-1247,-1080,"w19/25 r18/18 c16/17 v21/28 j18/19 b18/24 w22/20 r15/15"]],
        [2264.5,2280, 0,[-1420,-1252.5,"w17/19 j20/25 v16/21 r17/26 b16/21 c22/24 w16/18 j19/27"],[-1247,-1142,"r17/21 j21/30 b17/24 w16/15 c19/22"],[-1138,-1079,"v18/24 j19/19 r15/15"]],
        [2283.4,2301.1,1,[-1421,-1253,"j17/24 r21/18 w19/22 v15/27 b19/16 c18/28 j19/20 w19/23"],[-1247,-1079,"c19/20 r16/26 j17/25 b19/22 w18/16 c21/19 v18/24 j15/21"]],
        [2307,2329,-1,[-1420,-1253,"r18/19 b19/27 j15/21 w19/24 c20/17 v15/24 w16/20 j17/25"],[-1246.8,-1081,"w20/21 j18/23 b19/26 v17/20 r18/29 c17/21 r16/16 w18/23"]],
        [2332.2,2354,0,[-1422,-1252.8,"c23/26 w16/20 r19/17 j17/22 b18/29 c16/18 v18/21 w19/16"],[-1247,-1080,"j20/25 v19/16 r17/20 c17/25 b19/22 w16/21 j20/18 r17/24"]],
        [2358,2380,0,[-1420,-1253,"j19/21 v20/24 b17/29 r16/20 c20/25 w17/15 j19/22 v17/27"],[-1247,-1078,"r16/16 c21/22 v17/26 j20/21 w18/19 b21/28 c17/21 j15/22"]],
        [2383.4,2408,0,[-1422,-1252.8,"w18/13 c18/22 j19/20 b17/25 r18/15 v17/24 w17/17 j19/27"],[-1247,-1080,"c17/22 r17/18 j21/20 v15/27 b20/24 w20/16 c19/18 j15/24"]]
      ],
      shops:[["TEA","RICE","TOFU","FIX","HERB","BUN","KEY","FAN"],["NOOD","BARBER","SOUP","SEW","MEND","FISH","TEA","SOAP"]],
      wires:[[-1412,2304,5.9,7.4],[-1386,2304,5.9,9.7],[-1356,2304,5.9,8.1],[-1319,2304,5.9,10.6],[-1285,2304,5.9,8.8],[-1229,2304,5.9,7.7],[-1194,2304,5.9,9.3],[-1160,2304,5.9,8.6],[-1109,2304,5.9,10.1]],
      // The first table sits beside 米行后巷, placing the scale by the
      // existing shopper while leaving both shoulders of the alley clear.
      stalls:[[-1405.18,2301.64,"vegetables",null,"rack"],[-1391,2306.48,"fruit"],[-1362,2301.64,"fruit"],[-1331,2306.48,"vegetables"],[-1292,2301.64,"vegetables"],[-1219,2306.48,"fruit"],[-1144,2301.64,"vegetables"]]},
    {id:"tangxi",name:"棠西里",bounds:[-1046,-554,2184,2413],gap:3.4,
      perimeters:[perimeter(-1044.67,-559.88,2185.06,2411.03)],
      rows:[
        [2187,2209,0,[-1040,-841,"j17/25 r22/20 w17/19 b22/32 c22/24 v17/21 r17/28 j19/23 w19/16"],[-834,-562,"c20/21 b18/28 w18/16 j22/26 r22/29 v16/24 w21/20 c22/25 j19/31 r22/23 b18/27"]],
        [2212.8,2236,0,[-1041,-841,"c22/26 j19/29 b20/35 w21/19 v17/27 r19/22 j18/24 b19/30 c19/23"],[-834,-562,"v18/29 r22/21 c23/25 j20/18 w22/23 b19/28 r19/27 j18/24 c20/21 b18/33 w19/22"]],
        [2240,2267,0,[-1043,-841,"b21/30 r19/23 v18/28 w22/17 c19/24 r20/18 j22/27 b17/29 c18/23"],[-834,-562,"w21/25 c22/18 b22/32 v16/26 j22/23 c21/27 r17/19 w19/24 b18/30 j18/20 v20/29"]],
        [2271,2292.6,1,[-1040,-841,"c19/20 w19/18 j23/26 r18/23 b20/28 v17/30 j17/22 c20/25 b17/29"],[-834,-562,"b21/30 j21/21 w19/18 r18/24 c20/21 v18/28 r21/20 w22/17 j19/26 b20/30 c16/22"]],
        [2299.4,2324,-1,[-1043,-841,"w22/18 v19/25 r18/23 c20/27 b22/32 w18/21 j20/26 r22/19 v16/22"],[-834,-562,"j19/24 c22/18 v17/25 b20/29 w21/21 r20/26 c21/25 j18/20 b19/27 w22/23 v18/28"]],
        [2328,2351.4,0,[-1041,-841,"v20/26 j22/23 c21/19 b20/33 r18/20 w19/24 b18/29 c18/22 r18/26"],[-834,-562,"w18/20 b21/28 j20/22 r20/27 c20/19 w19/24 v17/28 r22/19 j22/25 c20/28 b20/31"]],
        [2355.4,2377,0,[-1043,-841,"r19/23 w20/20 j22/25 b18/30 c22/25 w18/21 v18/28 j19/19 b18/27"],[-834,-562,"c20/25 v18/28 w22/20 r18/25 j19/22 w20/23 b20/32 c18/20 v18/29 j22/23 r21/21"]],
        [2381,2409,0,[-1040,-841,"c20/24 j20/21 r19/17 w17/22 b22/34 r21/26 v18/30 c20/21 j17/22"],[-834,-562,"b19/28 j20/24 c23/25 r19/22 v19/28 w18/17 c20/23 j19/27 b21/33 w22/20 r16/18"]]
      ],
      shops:[["KEY","CAFE","WOK","RICE","DYE","OIL"],["TEA","BUN","SHOE","BAG","MEND","MILK"]],
      wires:[[-1027,2296,6.8,8.3],[-977,2296,6.8,9.5],[-925,2296,6.8,10.2],[-869,2296,6.8,7.8],[-795,2296,6.8,8.7],[-717,2296,6.8,10.5],[-635,2296,6.8,9.6]],
      // Keep the old mechanic at the compressor end of the bench and
      // leave the full west shoulder of the passage by the fruit stall.
      stalls:[[-1027,2293.2,"fruit"],[-970,2298.8,"vegetables"],[-885.91,2293.2,"tools"],[-789,2298.8,"tools"],[-656.18,2293.2,"fruit"]]},
    {id:"ferry-village",name:"渡口村",bounds:[-867,-538,426,638],gap:3.3,
      perimeters:[perimeter(-865.72,-541.86,431.86,636.14)],
      rows:[
        [434,458,0,[-863,-707,"w21/24 c22/28 j18/21 b19/34 r20/25 w19/20 v17/27"],[-701,-545,"b22/32 v18/26 j19/25 w21/24 r20/29 c18/22 j19/20"]],
        [461.8,482.4,0,[-864,-707,"b21/33 j21/23 w18/22 r19/28 c20/25 v19/27 j17/20"],[-701,-545,"r19/25 c21/28 w18/24 b21/30 j19/23 v19/27 c20/22"]],
        [486.3,507.2,0,[-863,-707,"v19/27 r21/22 c21/28 j18/20 b18/32 w19/24 r19/25"],[-701,-544,"w22/19 b21/32 v18/29 j17/20 r19/24 c22/25 j19/21"]],
        [511,529.8,1,[-863,-707,"j20/24 c21/21 w19/18 r18/25 v17/27 b22/31 j18/25"],[-701,-545,"c18/25 j20/19 w21/23 v17/27 b20/30 r19/22 c19/23"]],
        [535.8,560,-1,[-864,-707,"r19/21 j18/22 c21/25 v18/28 w19/19 b22/29 r18/24"],[-701,-544,"b21/27 r18/22 c21/23 w18/24 j20/19 v18/29 w20/21"]],
        [564,583.5,0,[-863,-707,"b22/34 v17/28 c21/23 w19/18 j20/25 r19/20 v17/26"],[-701,-545,"j20/24 w20/22 b21/30 v16/26 c22/25 r18/22 j18/23"]],
        [587.3,610,0,[-864,-707,"j21/19 r19/23 w19/18 c21/28 b21/25 v17/29 r18/20"],[-701,-545,"w22/19 c20/25 j19/22 b19/31 r19/22 j18/25 v18/27"]],
        [614,634,0,[-862,-707,"c20/20 w19/16 r21/24 j19/18 v19/23 b19/27 w18/19"],[-701,-545,"r21/22 j19/19 w20/20 v18/24 c21/27 b19/29 w18/17"]]
      ],
      shops:[["FISH","NET","ICE","BOAT","TEA"],["BUN","SOUP","ROPE","RICE","FAN"]],
      wires:[[-849,532.8,6,8.0],[-814,532.8,6,9.6],[-766,532.8,6,8.4],[-678,532.8,6,9.2],[-627,532.8,6,8.2],[-569,532.8,6,9.5]],
      stalls:[[-851,530.39,"fish"],[-831,535.25,"fish"],[-803,530.39,"vegetables"],[-755,535.25,"fish",null,"rack"],[-649,530.39,"fish"],[-579,535.25,"fruit"]]},
    {id:"dock-village",name:"东港机修村",bounds:[1469,1723,-838,-639],gap:3.5,
      perimeters:[perimeter(1471.16,1720.10,-834.12,-642.81)],
      rows:[
        [-832,-809,0,[1473,1588,"b19/22 r19/17 j20/26 c21/21 v19/25"],[1595,1718,"w21/24 v20/26 r19/18 b22/29 c21/23"]],
        [-805,-783,0,[1473,1588,"w20/19 j19/23 c21/27 v18/20 b23/28"],[1595,1718,"c20/25 j21/23 w19/18 b21/27 r20/20"]],
        [-779,-752.4,1,[1473,1588,"r20/21 b20/25 w18/20 j21/24 c22/18"],[1595,1718,"j22/24 c20/28 v19/20 r18/24 b23/29"]],
        [-745.6,-724,-1,[1473,1588,"v19/23 c21/22 r19/18 b22/27 j19/22"],[1595,1718,"b22/25 w20/19 r19/22 j20/24 c21/20"]],
        [-719.6,-694,0,[1473,1588,"b21/29 w20/19 j22/24 c20/21 r17/20"],[1595,1718,"v19/26 j21/21 r21/23 b22/28 w19/16"]],
        [-690,-667,0,[1473,1588,"j22/25 c22/22 v18/24 r19/19 b20/28"],[1595,1718,"r20/20 b23/27 w19/18 c21/25 j18/22"]],
        [-663.2,-645,0,[1473,1588,"c23/23 b22/25 r19/20 w18/17 v17/24"],[1595,1718,"w19/20 v19/24 c22/23 j21/20 r22/25"]]
      ],
      shops:[["FIX","PART","WELD","TYRE"],["TOOLS","OIL","BOLT","TEA"]],
      wires:[[1485,-749,6.8,7.9],[1526,-749,6.8,8.7],[1562,-749,6.8,8.1],[1620,-749,6.8,9.6],[1667,-749,6.8,9.1],[1705,-749,6.8,8.0]],
      // Leave both south lane mouths and the north roller shutter clear.
      stalls:[[1489,-751.86,"tools"],[1516.04,-746.18,"tools"],[1548.71,-751.86,"tools"],[1623.36,-746.18,"tools"],[1661,-751.86,"fruit"]]},
    // The former loom workshops occupy the L between the school and 榕树巷.
    {id:"loom-court",name:"榕桥北坊 · 棉织巷",bounds:[-1436,-1074,1970,2156],gap:2.28,
      perimeters:[perimeter(-1436.79,-1345.26,2116.62,2157.15),
        [[-1128.77,1972.12],[-1073.25,1972.12],[-1073.25,2157.15],[-1222.75,2157.15],
          [-1222.75,2116.58],[-1128.77,2116.58]]],
      regions:[[-1128,-1074,1970,2116],[-1436,-1345,2116,2156],[-1223,-1074,2116,2156]],
      crossings:{1:[[-1127,-1075]],2:[[-1127,-1075]],3:[[-1127,-1075]],4:[[-1127,-1075]],
        5:[[-1127,-1075]],6:[[-1127,-1075]],7:[[-1127,-1075]],8:[[-1434,-1346],[-1221,-1075]]},
      rows:[
        [1974.0,1990.3,0,[-1127,-1103.60,"j12/23 c10/29"],[-1097.50,-1075,"r9/24 b11/34"]],
        [1993.3,2011.2,0,[-1127,-1103.60,"b11/36 r12/31"],[-1097.50,-1075,"c11/27 v10/34"]],
        [2014.0,2031.8,0,[-1127,-1103.60,"w10/29 v12/41"],[-1097.50,-1075,"j11/33 r9/27"]],
        [2034.5,2052.7,0,[-1127,-1103.60,"j10/32 c12/34"],[-1097.50,-1075,"b12/34 w9/29"]],
        [2055.6,2073.2,0,[-1127,-1103.60,"r12/35 b10/42"],[-1097.50,-1075,"v10/32 j11/29"]],
        [2076.4,2092.7,0,[-1127,-1103.60,"v10/37 w11/25"],[-1097.50,-1075,"c10/28 r10/31"]],
        [2095.5,2115.4,0,[-1127,-1103.60,"c11/32 j10/34"],[-1097.50,-1075,"w9/28 b12/37"]],
        [2118.4,2133.3,1,[-1435,-1347,"w11/18 j13/25 r12/21 c15/29 b10/33 v13/28"],
          [-1221,-1103.60,"j13/31 r12/22 w14/28 v10/36 c13/28 j10/34 b13/39 w10/26"],[-1097.50,-1075,"r11/26 c10/30"]],
        [2139.1,2155.3,-1,[-1435,-1347,"r12/25 v13/28 c10/33 w14/20 j10/26 b14/36"],
          [-1221,-1103.60,"c13/28 b10/39 r14/32 j11/27 v12/35 w11/28 c12/33 r12/25"],[-1097.50,-1075,"j11/28 b10/34"]]
      ],
      shops:[["SEW","DYE","KEY","BUN","TEA","FAN","SOAP","TOFU"],["NOOD","MEND","RICE","SHOE","HERB","WOK","BAG","SOUP"]],
      wires:[[-1421,2136.2,5.8,8.7],[-1392,2136.2,5.8,10.5],[-1358,2136.2,5.8,8.3],
        [-1201,2136.2,5.8,8.6],[-1173,2136.2,5.8,10.6],[-1147,2136.2,5.8,9.3],[-1118,2136.2,5.8,10.9]],
      stalls:[[-1413,2134.11,"tools"],[-1381.52,2138.29,"fruit"],[-1211,2134.11,"vegetables"],[-1171.90,2138.29,"tools"],[-1124,2134.11,"fruit"]]},
    // The north half opens directly into the market. The school street divides the two blocks.
    {id:"nancang",name:"南倉里",bounds:[-1048,-943,1561,2155],gap:2.68,
      regions:[[-1048,-943,1561,1941],[-1048,-943,1959,2155]],
      perimeters:[perimeter(-1046.25,-945.15,1563.15,1939.35),perimeter(-1046.25,-945.15,1961.95,2153.60)],
      crossings:{10:[]},
      rows:[
        [1565.3,1598.4,0,[-1043.4,-995.6,"w12/23 b13/32 c13/27"],[-987.4,-948.7,"r11/19 j12/28"]],
        [1602,1630.7,0,[-1042.7,-996.4,"c13/31 v11/39 b13/33"],[-986.7,-949.6,"w11/22 j13/28 r10/24"]],
        [1634.4,1664.8,1,[-1043.6,-995.6,"b13/38 c12/24 j14/31"],[-986.9,-948.4,"r10/25 w13/20"]],
        [1673.2,1701.7,-1,[-1042.9,-996.1,"v13/40 w11/22 c12/28"],[-987.6,-948.5,"j11/34 b12/38 c10/29"]],
        [1705.3,1734.4,0,[-1041.6,-996.5,"r12/28 j15/34"],[-986.8,-947.8,"c11/24 b12/42 r10/33"]],
        [1739.1,1776.3,0,[-1043.4,-995.4,"b13/38 w11/27 v13/43"],[-987.8,-948.3,"j11/28 c14/35"]],
        [1780.5,1812.7,1,[-1043.9,-995.2,"j14/29 v11/36 r11/31"],[-986.1,-947.8,"c13/27 w12/22"]],
        [1819.1,1851.9,-1,[-1042.8,-996.7,"c14/28 r12/25 w12/23"],[-987.2,-948.2,"b12/36 v11/41 j11/31"]],
        [1856.3,1892.7,0,[-1042.3,-995.5,"v12/37 j13/25 c12/31"],[-987.6,-948.6,"w11/24 r14/30"]],
        [1897.6,1936.5,0,[-1043.3,-995.8,"c13/25 b11/38 j12/32"],[-986.8,-949.5,"r11/26 j12/33"]],
        [1964.4,2000.1,0,[-1042.7,-996.0,"w12/21 r11/30 j12/26"],[-987.3,-949.2,"c12/32 b14/37"]],
        [2004.8,2039.1,1,[-1043.5,-996.6,"j12/30 b13/42 c13/26"],[-987.7,-948.5,"w13/23 r12/31"]],
        [2046.1,2078.9,-1,[-1042.3,-995.8,"c13/34 r14/25"],[-987.1,-947.9,"j11/27 b12/43 w11/28"]],
        [2083.3,2116.4,0,[-1042.7,-995.2,"b13/37 j12/27 r11/31"],[-986.6,-948.4,"c12/34 v14/38"]],
        [2120.8,2151.0,0,[-1043.4,-995.9,"r12/27 v11/41 w12/24"],[-987.2,-948.7,"b13/39 j12/28"]]
      ],
      shops:[["SEW","BUN","TEA","FISH","HERB"],["BARBER","SOAP","SHOE","NOOD","MEND"]],
      wires:[[-1027,1669,9.9,7.54],[-1005,1669,10.0,8.63],[-977,1669,9.6,8.37],
        [-1028,1815.9,7.2,7.79],[-974,1815.9,7.2,8.21],[-1022,2042.6,7.8,7.25],[-973,2042.6,7.8,8.16]],
      // Keep the two fruit stalls clear of the turns. The tailor row basket
      // fits on the lower rack beside the box, away from the next doorway.
      stalls:[[-1034.1,1665.52,"vegetables"],[-1007,1672.46,"fruit"],[-976,1665.53,"fish"],
        [-1018,1813.43,"tools"],[-971.22,1818.39,"fruit",null,"rack"],[-1025.55,2039.83,"fruit"],[-967,2045.39,"vegetables"]]}
  ];
  var BLOCKS=[
    {id:"oldtown-courts",name:"骑楼南院",gap:7.5,northSidewalk:2182.45,rows:[
      [2191,2221,0,[-512,-197,"a32/26 c28/29 s31/44 w25/24 g33/39 r28/23 a34/32 b26/41"]],
      [2230,2256,0,[-510,-198,"r30/26 g28/38 a35/31 c26/27 s32/49 w27/22 a32/33 j25/25"]],
      [2265,2300,0,[-516,-198,"g38/42 r30/29 w29/23 a31/34 b29/36 s39/54 c28/27"]],
      [2309,2340,0,[-515,-197,"a35/33 c30/27 g31/47 b27/36 w28/25 s32/53 r28/31 a30/36"]],
      [2349,2376,0,[-513,-198,"s34/50 a31/34 r27/28 g33/42 c29/26 w24/24 b27/38 a31/30"]],
      [2386,2415,0,[-514,-197,"c28/24 s34/49 a31/31 g31/40 r27/29 a33/36 b28/36 w26/25"]]
    ]},
    {id:"oldtown-east-courts",name:"东榆里",gap:8,northSidewalk:2182.45,rows:[
      [2193,2220,0,[-149,59,"g31/47 a29/32 w25/23 c27/26 s35/55 b27/39"],[70,324,"a36/31 g33/44 c28/29 w26/25 s35/51 b27/36 r25/28"]],
      [2229,2264,0,[-149,59,"a35/33 c26/27 s34/53 b30/43 w25/24 g31/46"],[70,324,"s36/47 a32/32 g32/42 r26/29 c27/30 g34/39 w26/25"]],
      [2273,2307,0,[-150,59,"c32/28 w28/25 g35/45 s34/52 a34/37"],[70,324,"w28/24 a33/31 r29/28 g35/47 a36/38 s34/54"]],
      [2317,2351,0,[-148,59,"g33/44 b28/36 c29/31 a36/37 w24/23 r26/29"],[70,324,"g35/44 a34/33 w25/24 s36/50 r26/28 c29/30 g32/43"]],
      [2359,2385,0,[-150,59,"s38/54 a33/36 c27/29 w29/26 b30/35"],[70,326,"a32/32 s35/49 c27/27 w25/22 g33/46 a34/34 b28/38"]],
      [2393,2418,0,[-149,59,"a34/38 g32/43 w27/24 r28/27 c29/30 b28/40"],[70,325,"r28/25 a31/31 s37/50 b30/39 w24/24 g35/46 c27/28"]]
    ]},
    {id:"west-river-blocks",name:"西岸临江街坊",gap:10,rows:[
      [466,502,0,[-1726,-1364,"a35/42 g42/76 s40/86 a37/40 c31/35 g38/65 r32/32 a35/47"],[-1287,-911,"b37/56 g40/72 s44/88 a34/47 w30/35 g36/65 a36/40 s41/79"]],
      [514,551,0,[-1727,-1320,"g41/64 a37/44 s44/82 w31/39 g40/78 s43/92 a35/46 c32/37 r34/36"],[-1304,-912,"a36/37 s45/87 g40/70 w34/36 g38/63 a35/42 b34/52 c34/37"]],
      // The south plinth stops behind the north sidewalk of the bridge approach.
      [565,594.8,0,[-1728,-1365,"s42/78 a34/46 w29/34 g36/61 a37/43 c35/37 s40/72 g39/67"],[-1348,-913,"g42/66 a37/40 w30/34 s46/83 a37/46 c30/36 s40/72 a36/48 g37/63"]]
    ]},
    // Keep the north entrance of the last western block east of the public stair.
    {id:"financial-south-blocks",name:"金融城南巷",gap:11,northEntries:{"parcel-5-1-0":.145},rows:[
      [-605,-565,0,[-1717,-1325,"s45/95 a38/53 g45/80 a36/47 s40/89 b34/58 g42/72 a35/46"],[-1307,-914,"g41/77 s49/96 a39/53 w31/38 g41/83 a37/54 s46/91 c34/39"]],
      [-549,-508,0,[-1475,-1284,"s39/88 g42/75 a40/52 g37/64"],[-1101,-914,"g39/69 s44/91 a38/51 g35/65"]],
      [-494,-452,0,[-1623,-1285,"g40/73 a41/47 s47/103 a37/48 b33/55 g42/74 s40/84"]],
      [-429,-393,0,[-1466,-1285,"a38/52 g42/76 s47/105 g39/68"],[-1190,-1062,"g42/70 a37/51 s42/87"]],
      [-367,-334,0,[-1463,-1285,"s40/93 g41/69 a36/43 a38/46"],[-1190,-1062,"a34/49 s44/82 g43/67"]],
      [-321,-280,0,[-1461,-1244,"g43/73 s47/93 a38/52 g38/71 b36/59"],[-1229,-921,"a40/55 s48/101 g42/77 a37/53 b38/60 g45/85"]]
    ]},
    {id:"east-river-blocks",name:"金融城东岸",gap:9,rows:[
      [-604,-567,0,[-867,-300,"g43/67 s44/90 a37/49 w32/38 s46/82 a41/54 g45/77 b37/57 a35/49 g42/67 s45/92 a35/42"]],
      [-554,-518,0,[-866,-301,"s46/89 a38/51 g44/81 b35/56 g42/67 w35/41 s44/91 a40/48 g39/70 a36/45 s44/94"]],
      [-506,-464,0,[-864,-362,"a37/43 g43/76 s43/93 g39/72 c30/39 s44/97 a39/55 g41/78 w31/41 s41/88"]],
      [-433,-395,0,[-865,-576,"s43/90 b38/56 g43/76 a38/45 w33/38 a38/53"]],
      [-380,-341,0,[-866,-576,"g41/74 a41/46 s47/85 a39/49 g41/70 b37/51"]],
      [-324,-287,0,[-865,-438,"a37/47 s47/102 g42/75 a39/54 s44/89 b35/54 g43/77 w34/43 a39/49"]],
      [-261,-225,0,[-866,-433,"g42/73 a39/43 b35/61 s46/95 g43/80 a38/49 s43/90 a37/48 g39/78"]],
      [-155,-118,0,[-863,-456,"b36/47 s44/89 a38/53 g43/79 a40/47 b38/55 g43/68 w33/39 a34/45"]],
      [235,275,0,[-862,-291,"g40/65 a38/52 s45/84 w34/40 g45/72 a39/50 s45/88 b36/52 g42/74 c32/36 a38/51 s45/86"]]
    ]},
    {id:"north-courts",name:"北城槐荫街坊",gap:10,rows:[
      [-1637,-1601,0,[924,1131,"g42/53 a34/36 w32/30 s39/67 a34/40"],[1147,1415,"a37/40 b34/48 s42/65 w34/30 g38/52 a36/43"]],
      [-1587,-1549,0,[923,1131,"s40/66 a38/38 g39/51 a33/44 c31/32"],[1147,1416,"g40/49 s42/63 a36/38 c32/33 a35/45 w32/30"]],
      [-1536,-1497,0,[924,1131,"a38/44 g42/55 a37/41 b32/46 w30/32"],[1147,1416,"w32/31 a38/40 b34/50 s41/62 g37/52 c31/32"]],
      [-1483,-1441,0,[923,1131,"c33/33 s42/65 a37/45 w31/31 g42/51"],[1147,1415,"a37/37 s42/62 c32/34 g41/53 w31/29 b34/49"]]
    ]},
    {id:"port-mixed",name:"东港后街",gap:9,rows:[
      [-2073,-2031,0,[2410,2631,"a35/34 b34/45 g40/58 c31/28 s38/60"]],
      [-2018,-1981,0,[2410,2632,"w34/28 a39/38 s41/62 c30/33 g39/52"]],
      [-1968,-1928,0,[2410,2632,"b36/46 a37/38 g39/49 w32/29 s39/65"]],
      [-1914,-1873,0,[2410,2631,"g37/52 c32/31 s42/59 a38/41 b33/47"]],
      [-1859,-1820,0,[2410,2632,"a39/40 g40/50 b34/47 c33/31 a39/41"]],
      [-1806,-1766,0,[2410,2631,"w34/29 s40/58 a38/39 b32/46 g38/54"]],
      [-1751,-1711,0,[2410,2631,"c33/32 a36/40 s42/66 w33/26 g38/53"]],
      [-1697,-1655,0,[2410,2632,"s41/63 c31/31 g40/53 a39/41 b33/45"]],
      [-1641,-1600,0,[2410,2631,"g40/55 a40/38 w33/30 s42/64 a36/43"]],
      [-1587,-1545,0,[2410,2632,"a37/39 s42/61 b34/46 a37/40 g38/55"]]
    ]},
    {id:"oldtown-midrise",name:"老城夹街",gap:9,rows:[
      [1464,1496,0,[-147,322,"a35/36 c31/31 g40/51 r29/30 a35/41 b35/45 s41/65 w31/29 g38/56 a38/40 c31/33"]],
      [1510,1541,0,[-147,324,"g41/54 w32/29 a38/41 s43/66 a36/37 c30/31 b35/44 g38/51 w31/28 a39/42 b33/45"]],
      [1565,1600,0,[-147,323,"w32/29 g40/51 a37/42 b34/45 c31/31 a37/37 s42/64 r29/28 a36/43 g40/55"]],
      [1614,1648,0,[-148,323,"r31/28 a37/40 s42/65 a34/36 w30/31 g39/50 c32/32 b34/46 g40/56 a38/41 c30/33"]],
      [1962,1997,0,[-147,324,"g40/57 a36/41 b33/44 w31/30 s42/65 a36/39 c32/33 g40/52 r30/29 a37/43 b33/44"]],
      [2010,2049,0,[-146,323,"a38/39 s43/64 w31/29 g40/56 b36/46 a35/41 c30/31 a36/42 g41/55 w31/28"]]
    ]}
  ];
  var STREET_SPAWNS=Object.freeze([
    {id:"rongqiao-roofs",name:"榕桥村 · 密集屋顶",x:-1389,y:73,z:2348,yaw:.77,pitch:-.34},
    {id:"rongqiao-market",name:"榕桥村 · 菜市窄巷",x:-1409,y:2.43,z:2303.95,yaw:1.53,pitch:.064},
    {id:"rongqiao-tea",name:"榕桥村 · 檐下茶档横弄",x:-1365.9,y:2.10,z:2303.55,yaw:-.24,pitch:.045},
    {id:"rongqiao-turn",name:"榕桥村 · 握手楼转角",x:-1140,y:2.45,z:2262.75,yaw:Math.PI,pitch:0},
    {id:"rongqiao-passage",name:"榕桥村 · 水喉巷与天桥",x:-1250,y:2.40,z:2228.2,yaw:Math.PI+.12,pitch:.075},
    {id:"ferry-village",name:"渡口村 · 滨江夹巷",x:-857,y:3.25,z:532.8,yaw:Math.PI/2,pitch:.045},
    {id:"ferry-gallery",name:"渡口村 · 渔具街架空廊",x:-704,y:2.30,z:483,yaw:Math.PI-.08,pitch:.09},
    {id:"dock-village",name:"东港机修村 · 后街",x:1480,y:3.3,z:-749,yaw:Math.PI/2,pitch:.06},
    {id:"tangxi-gallery",name:"棠西里 · 电器街楼梯",x:-837.5,y:2.39,z:2234,yaw:Math.PI+.065,pitch:.08},
    {id:"dock-gallery",name:"东港机修村 · 工棚天桥",x:1591.5,y:2.42,z:-781.8,yaw:Math.PI-.11,pitch:.075},
    {id:"loom-court-gate",name:"棉织巷 · 楼底连桥",x:-1100.55,y:2.34,z:2069.8,yaw:-.012,pitch:.085},
    {id:"loom-court-market",name:"棉织巷 · 修鞋档与小食街",x:-1214,y:2.21,z:2136.20,yaw:1.57,pitch:.026},
    {id:"loom-court-roofs",name:"棉织巷 · 屋顶密排",x:-1100.55,y:63,z:2148,yaw:-.13,pitch:-.43},
    {id:"dense-overlook",name:"老城南 · 跨街区远眺",x:-72,y:182,z:2504,yaw:-.40,pitch:-.205},
    {id:"rongqiao-north-verge",name:"榕桥村 · 北门环行步道",x:-1417.2,y:2.25,z:2183.08,yaw:1.64,pitch:.013},
    {id:"oldtown-south-verge",name:"骑楼南坊 · 门廊与背街",x:-508.1,y:2.45,z:2189.35,yaw:1.62,pitch:.025},
    {id:"oldtown-market-sun",name:"榕樹廣場 · 行人與日光",x:-850.4,y:3.20,z:1763.1,yaw:-.58,pitch:-.12},
    {id:"banyan-market-street",name:"榕樹里 · 菜市南街",x:-865.2,y:2.21,z:1740.8,yaw:Math.PI,pitch:.055},
    {id:"banyan-court",name:"榕樹里 · 老樹街坊",x:-818.8,y:2.21,z:1787.8,yaw:-1.18,pitch:.07},
    {id:"banyan-side-alley",name:"榕樹里 · 補貨背弄",x:-902.95,y:2.12,z:1784.85,yaw:0,pitch:.025},
    {id:"banyan-supply-corner",name:"榕樹里 · 待清運的後街",x:-937.95,y:2.05,z:1821.6,yaw:-2.852,pitch:-.10}
  ]);
  var GALLERIES=[
    {district:"rongqiao",id:"north-covered-gallery",walk:"rongqiao-terrace",x:-1250,z:2241.8,y:4.65,span:6,width:4.8,north:2219.7,south:2260.6,deck:[.37,.39,.37],roof:[.29,.34,.32]},
    {district:"tangxi",id:"electric-street-gallery",walk:"tangxi-terrace",x:-837.5,z:2248.8,y:4.75,span:7,width:5,north:2222.6,south:2266.15,deck:[.43,.42,.35],roof:[.39,.42,.32]},
    // Keep the old approach, but put the first stair beyond the side
    // entrance at z=469.01 and its meter instead of across the doorway.
    {district:"ferry-village",id:"ferry-gallery",walk:"ferry-village-terrace",x:-704,z:489.8,y:4.45,span:6,width:4.4,north:465.8,firstRiser:470.32,eastLanding:496.42,eastMaxRise:.105,south:506.65,deck:[.36,.43,.42],roof:[.26,.42,.43]},
    // Give the west door at -799.28 a level approach. Hold the east
    // landing high past the side entrance at -759.316 for head clearance.
    {district:"dock-village",id:"workshop-gallery",walk:"dock-village-terrace",x:1591.5,z:-773.85,y:5.12,span:7,width:4.5,
      north:-803.1,firstRiser:-797.57,eastLanding:-764.30,eastMaxRise:.105,south:-753.8,deck:[.49,.45,.37],roof:[.41,.38,.30]},
    {district:"loom-court",id:"loom-workers-gallery",walk:"loom-workers-terrace",x:-1100.55,z:2043.7,y:5.54,span:6.1,width:4.22,north:2024.1,south:2064.7,deck:[.42,.36,.29],roof:[.36,.41,.38]},
    {district:"nancang",id:"nancang-gallery",walk:"nancang-terrace",x:-991.60,z:1757.50,y:4.30,span:7.60,width:4.14,north:1740.10,south:1775.20,deck:[.44,.42,.34],roof:[.32,.39,.37]}
  ].map(function(site,i){
    var start=site.z+site.width*.5-.19,end=start+3.68;
    site.drying={id:site.id+"-drying-deck",x:site.x-.28,y:site.y+.112,start:start,end:end,lineZ:end-.68,
      cloth:[[.65,.58,.48],[.53,.63,.63],[.56,.60,.50],[.57,.48,.39],[.57,.54,.65],[.49,.61,.62]][i]};
    return site;
  });
  var APPROACHES=[
    {district:"rongqiao",id:"oldtown-rongqiao-entry",axis:"z",cross:-1250,start:2183.65,end:2187.85,low:.414,high:.379,width:4.12},
    {district:"tangxi",id:"oldtown-tangxi-entry",axis:"z",cross:-837.5,start:2183.65,end:2188.55,low:.414,high:.379,width:4.30},
    {district:"ferry-village",id:"river-walk-entry",axis:"z",cross:-704,start:636.90,end:646.85,low:.363,high:.371,width:4.36},
    {district:"dock-village",id:"dock-sidewalk-entry",axis:"x",cross:-749,start:1456.5,end:1472.8,low:.414,high:.379,width:4.70},
    {district:"loom-court",id:"south-street-entry",axis:"z",cross:-1100.55,start:2150.8,end:2157.05,low:.3775,high:.41,width:4.62},
    {district:"loom-court",id:"school-side-entry",axis:"z",cross:-1100.55,start:1956.7,end:1977.8,low:.405,high:.3775,width:4.42}
  ];
  var ALLEY_CABLES={
    rongqiao:[["2-7",.16,6.94,7.42,1.08],["2-6",.45,6.58,7.05,.57],["1-7",.54,7.61,7.36,.78],["3-7",.62,6.71,7.21,.95]],
    tangxi:[["2-8",.16,7.33,7.82,.90],["2-9",.42,6.89,6.48,.65],["1-8",.57,7.16,7.69,.87],["3-8",.52,6.84,7.23,1.03]],
    "ferry-village":[["2-6",.16,7.23,7.51,1.05],["2-5",.51,6.64,7.18,.82],["1-6",.51,7.64,7.89,.85],["3-6",.62,6.99,6.76,.74]],
    "dock-village":[["2-4",.07,7.54,7.71,1.02],["2-3",.54,6.85,7.31,.57],["1-4",.59,7.21,6.88,1.20],["3-4",.64,7.61,7.27,.98]],
    "loom-court":[["3-1",.27,7.75,8.16,.73],["3-0",.53,6.64,6.94,.70],["4-1",.46,7.36,7.84,1.16],["2-1",.54,6.81,7.33,.69]],
    nancang:[["5-2",.25,7.31,7.76,1.14],["5-3",.54,6.81,7.23,.60],["4-1",.60,7.49,8.01,1.04],["6-2",.47,7.13,6.88,.75]]
  };
  // Three old rectangular passes merge at the kitchen delivery bend. Ground
  // points are shared by the poured paving, street map and the same residents.
  var kettleCorner=[-439.50,.391,1402.20],groceryCorner=[-394.75,.378,1399.20];
  var ARCADE_LANES=Object.freeze([
    {id:"oldtown-noodle-lane",name:"骑楼 · 粉面后弄",people:6,width:4.10,widths:[4.10,3.65,3.55,3.50,3.20,3.70],
      fixtureAxis:"z",fixtures:[[-443.93,1359.80,1],[-430.94,1369.20,-1]],
      points:[[-440.25,.378,1334],[-441.45,.378,1349],[-435.40,.392,1363.40],
        [-438.15,.405,1375.50],[-441.00,.391,1390.30],kettleCorner]},
    {id:"arcade-kitchen-lane",name:"骑楼 · 粉档灶房后巷",people:3,width:4.20,widths:[4.00,4.10,4.20,3.60,3.40,3.95,3.85,3.20,3.55],
      fixtureAxis:"x",fixtures:[[-448.40,1396.60]],
      points:[[-518.20,.410,1408.40],[-504.60,.399,1405.40],[-489.00,.381,1401.50],
        [-471.80,.378,1403.00],[-455.10,.376,1401.60],kettleCorner,
        [-420.70,.385,1398.00],[-403.00,.376,1403.75],groceryCorner]},
    {id:"oldtown-east-grocery-lane",name:"骑楼 · 东坊小店弄",people:4,width:3.45,widths:[3.45,3.15,2.85,3.20],
      fixtureAxis:"z",fixtures:[[-397.72,1387.30]],
      points:[[-394.75,.378,1371.60],[-395.65,.386,1379.70],[-393.42,.378,1390.88],groceryCorner]}
  ].map(function(lane){return Object.freeze({...lane,kind:"crooked",points:Object.freeze(lane.points),widths:Object.freeze(lane.widths)});}));
  var INNER_STREETS=[
    {id:"rain-exchange-lane",name:"雨巷 · 交易所后街",axis:"z",cross:90.5,start:15.8,end:37.2,width:6,kind:"side",
      people:3,grade:[-.098,-.098],fixtures:[[88.07,26.6],[92.87,29.6]]},
    {id:"silver-mill-lane",name:"银坊 · 云桥工人巷",axis:"z",cross:-348.25,start:-419.3,end:-399.4,width:10.5,kind:"side",
      people:3,grade:[-.098,.252],fixtures:[[-352.92,-408.6],[-343.54,-406.8]]},
    {id:"flower-gateway-lane",name:"花城 · 滨江便民巷",axis:"x",cross:1408.5,start:663,end:732,width:11,kind:"side",
      people:6,fixtures:[[689,1403.57],[707,1413.43]]}
  ].concat([
    ["ribbon-court-lane","雨巷 · 丝带夹巷","z",46.75,49,75.0,3.5,3,[-.098,-.098]],
    ["tide-fin-west-lane","雨巷 · 潮翼西弄","z",55,-185,-145.32,4,4,[-.098,null]],
    ["tide-fin-east-lane","雨巷 · 潮翼东弄","z",75.75,-178.5,-145.70,5.5,4,[-.098,null]],
    ["lattice-pier-lane","金格塔 · 双墩步道","z",58.25,-486.9,-443.15,11.5,5,[-.098,-.098]],
    ["canopy-campus-lane","林荫书院 · 教学楼夹道","z",670.5,-288.0,-234.5,8,5,[-.098,-.098]],
    ["quartz-south-court","石英庭 · 西侧通道","z",220.5,-531.5,-505.2,12,4,[-.098,-.098]],
    ["quartz-east-court","石英庭 · 东侧通道","z",238.25,-531.5,-510.2,5.5,3,[-.098,-.098]],
    ["lightwell-west-lane","光井楼 · 西入口","z",205.5,-66.5,-54.6,3,2,[.245,-.098]],
    ["lightwell-east-lane","光井楼 · 东入口","z",238.5,-66.5,-54.6,3,2,[-.098,-.098]],
    ["flower-terrace-lane","花城 · 梯台画室后巷","x",1459,915,930,12,3],
    ["flower-hotel-lane","花城 · 酒店餐饮夹街","z",1245.5,1436.8,1521.8,3,7],
    ["flower-living-lane","花城 · 西坊住宅弄","x",1997,630.6,659.2,11,4],
    ["oldtown-guest-lane","骑楼 · 客栈后弄","z",-871.5,1359.5,1375.5,10,3],
    ["hospital-west-lane","北城 · 西病区步道","x",-1736.25,1015.5,1034.5,8.5,3],
    ["hospital-east-lane","北城 · 东病区连巷","z",1240.5,-1736,-1708,4,4],
    ["fire-station-lane","北城 · 消防办公楼夹道","x",-1865,1491,1537,7,5],
    ["media-editing-lane","北城 · 编辑楼与录音棚","z",63.75,-1925.5,-1906.8,5.5,3],
    ["culture-office-lane","文化轴 · 商务楼后街","x",-310.25,1084.5,1134.5,10.5,5],
    ["flower-axis-lane","花城 · 西轴转角住宅巷","x",1729.5,873.3,887.0,5,2],
    ["science-court-lane","科创街 · 围院与住区","z",-694.25,-1300,-1273.0,11.5,4],
    ["media-studio-lane","传媒街 · 摄影棚夹巷","z",128.25,-1170.1,-1136.5,2.5,4],
    ["canal-grocery-lane","镜河 · 杂货店与住屋","z",630.25,-1357.5,-1324.7,6.5,4],
    ["financial-dining-west-lane","金融城 · 西餐铺后街","z",-1597.25,-685.0,-646.6,8.5,5],
    ["financial-dining-east-lane","金融城 · 东餐铺后街","z",-1395.5,-685.0,-646.6,9,5],
    ["flower-office-north-lane","花城 · 北办公楼零售巷","z",1499.5,1325,1336.8,3,2],
    ["culture-reading-lane","滨水文化街 · 书房后巷","z",780.75,358.5,404.8,7.5,5],
    ["port-riverfront-lane","东港 · 河边住区夹巷","x",436,2167,2274,4,8]
  ].map(function(v){
    return {id:v[0],name:v[1],axis:v[2],cross:v[3],start:v[4],end:v[5],width:v[6],people:v[7],grade:v[8],kind:"side"};
  }),ARCADE_LANES);
  function innerWalk(street){
    if(street.points)return {id:street.id,points:street.points,speed:1.08,people:street.people,
      corridor:.76,spread:.47,phase:.41};
    var mid=street.axis==="z"?function(x,y){return [street.cross,y,x];}:function(x,y){return [x,y,street.cross];};
    return {id:street.id,points:[mid(street.start+.46,.3775),mid(street.end-.46,.3775)],speed:1.12,people:street.people,
      corridor:Math.min(1.3,street.width*.34),spread:.59,phase:.41};
  }
  function gallerySteps(site){
    var west=site.x-site.span/2+1,east=site.x+site.span/2-1,top=site.y+.11,z=site.z;
    return [[west,.3775,site.firstRiser??site.north],[west,top,z-site.width/2+.02],[west,top,z],
      [east,top,z],[east,top,z+site.width/2-.02],[east,.3775,site.south]];
  }
  function upperWalk(site){
    var points=gallerySteps(site);
    // Keep the steps and both landings. Cross the north half of the
    // loom gallery, clear of neighbours returning from the drying deck.
    if(site.id==="loom-workers-gallery")points[2][2]=points[3][2]=site.z-1.19;
    if(site.eastLanding)points.splice(5,0,[points[4][0],points[4][1],site.eastLanding]);
    if(site.firstRiser)points.unshift([points[0][0],.3775,site.north]);
    return {id:site.walk,points,speed:.87,people:1,spread:.12,corridor:.21,phase:.66};
  }
  function dryingWalk(site){
    var d=site.drying,z=site.z;
    return {id:d.id+"-walk",points:[[site.x-1.63,d.y,z+.35],[d.x-.28,d.y,z+.48],[d.x,d.y,z+.98],
      [d.x,d.y,d.lineZ-.42]],speed:.81,people:1,spread:.18,corridor:.35,phase:.24,
      profiles:[16],visit:{mode:"hang",seconds:6.4}};
  }
  function dryingSpawn(site){
    var d=site.drying,district=VILLAGES.find(function(village){return village.id===site.district;});
    return {id:d.id,name:district.name+" · 連廊曬台",x:d.x,y:d.y+1.40,z:site.z-.58,yaw:Math.PI,pitch:-.055};
  }
  function layout(district,rows){
    var network=Alley.network(district,rows),frontage=Alley.frontagePaths(district,rows,network);
    return {district:district,rows:rows,network:network,frontage:frontage};
  }
  // East Elm west strip: keep the two surveyed public courts and existing
  // five addresses. These four partition profiles describe actual shared
  // boundaries, not decorative offsets added to the original alley axes.
  var ELM_PROFILES=[
    [[0,0,8],[.09,0,8],[.48,6.20,6.20],[.80,3.90,7.05],[.95,0,8],[1,0,8]],
    [[0,0,8],[.12,0,8],[.51,-6.35,5.80],[.83,-4.65,6.85],[.95,0,8],[1,0,8]],
    [[0,0,8],[.11,0,8],[.45,6.40,6.35],[.78,3.65,7.45],[.95,0,8],[1,0,8]],
    [[0,0,8],[.14,0,8],[.54,-6.50,6.15],[.85,-4.05,7.20],[.95,0,8],[1,0,8]]
  ];
  // East band: a pier-market dogleg, a slant past the broth counter,
  // a flared blind corner, a long cut and a narrower service elbow.
  // Fractions are surveyed along the original plot depth. The identical
  // throat widths at either end keep the existing public court approaches.
  var ELM_EAST_PROFILES=[
    [[0,0,8],[.08,0,8],[.47,-5.80,5.15],[.78,-2.35,6.55],[.92,0,8],[1,0,8]],
    [[0,0,8],[.16,0,8],[.44,5.45,5.00],[.79,3.55,6.90],[.94,0,8],[1,0,8]],
    [[0,0,8],[.10,0,8],[.50,-5.35,6.35],[.81,-1.15,5.10],[.93,0,8],[1,0,8]],
    [[0,0,8],[.07,0,8],[.58,-6.45,5.50],[.87,-2.50,6.40],[.95,0,8],[1,0,8]],
    [[0,0,8],[.13,0,8],[.43,5.55,5.25],[.81,2.70,6.05],[.91,0,8],[1,0,8]]
  ];
  function eastElmPartition(plan){
    cutCourtStrip(plan,2,0,ELM_PROFILES,["寄信折巷","石井窄巷","擦窗横弄","榆叶后巷"]);
    // Side alley 4 is the 11 m cross-band spine, not the first internal
    // boundary of the eastern row. Do not replace it, nor reuse its actor.
    cutCourtStrip(plan,2,1,ELM_EAST_PROFILES,["海味斜巷","风碗里","檐雨弄","缆车背街","竹篮弯"]);
    return plan;
  }
  // Shared parcel survey: each entry is the local lane name, two
  // (fraction along the lot, transverse offset, clear width) stations and
  // short straight returns in metres. Court mouths stay on their old
  // property lines; the two side walls and the walker use one survey.
  function courtSurvey(plan,rowIndex,band,surveys){
    var row=plan.rows[rowIndex],depth=row.south-row.north,width=plan.district.gap;
    var profiles=surveys.map(function(s){
      var [,a,x,w,c,u,d,front,back]=s;
      return [[0,0,width],[front/depth,0,width],[a,x,w],[c,u,d],
        [1-back/depth,0,width],[1,0,width]];
    });
    cutCourtStrip(plan,rowIndex,band,profiles,surveys.map(s=>s[0]));
  }
  // South Arcade: keep both original court mouths. The indigo tailor's
  // double bend opens into a broad loading pocket; the lamp passage narrows
  // towards its southern end. Fractions are along this row's 35 m depth.
  function arcadePartition(plan){
    cutCourtStrip(plan,2,0,[
      [[0,0,7.5],[.09,0,7.5],[.46,5.2,4.70],[.81,2.4,6.40],[.91,0,7.5],[1,0,7.5]],
      [[0,0,7.5],[.12,0,7.5],[.53,-6.0,5.70],[.85,-1.3,4.80],[.94,0,7.5],[1,0,7.5]],
      [[0,0,7.5],[.08,0,7.5],[.22,-2.3,4.85],[.49,4.3,7.85],[.79,-1.8,5.35],[.92,0,7.5],[1,0,7.5]],
      [[0,0,7.5],[.10,0,7.5],[.45,5.8,4.80],[.83,1.1,5.85],[.95,0,7.5],[1,0,7.5]],
      [[0,0,7.5],[.13,0,7.5],[.54,-5.4,5.90],[.84,-2.2,4.65],[.93,0,7.5],[1,0,7.5]],
      [[0,0,7.5],[.06,0,7.5],[.47,5.9,4.90],[.80,2.6,5.70],[.90,0,7.5],[1,0,7.5]]
    ],["灰瓦斜街","三井弄","蓝布剪巷","回声里","灯绳巷","糖水弯"]);
    // The shallow first courtyard is pinched at the north, with a
    // wider dogleg for handcarts behind the bakery on the east.
    courtSurvey(plan,1,0,[
      ["檐瓷巷",.46,-4.85,4.90,.78,-2.4,6.20,2.40,1.95],
      ["旧票号里",.52,5.25,5.10,.80,1.75,5.85,2.45,2.27],
      ["药香弯",.45,4.95,5.80,.79,-.95,4.8,2.02,2.46],
      ["白墙背",.50,-5.3,5.35,.78,-1.85,6.9,2.58,1.80],
      ["鹭瓦坊",.54,4.7,4.75,.82,1.7,5.2,2.35,2.10],
      ["面包柜里",.48,-5.6,6.2,.81,-2.1,7.1,2.94,1.89],
      ["雨巷尾",.45,-4.6,4.75,.76,-1.2,5.65,1.97,2.65]
    ]);
    courtSurvey(plan,3,0,[
      ["花阶弄",.47,5.7,5.50,.80,2.2,6.90,3.12,2.15],
      ["纸伞巷",.52,-5.3,5.05,.77,-1.9,6.10,2.61,2.48],
      ["石榴路",.44,-5.65,5.10,.79,.9,4.95,2.72,2.02],
      ["旧校里",.53,5.2,5.35,.81,1.15,5.15,2.16,2.43],
      ["杏仁饼弄",.49,-5.45,5.85,.76,-2.5,6.45,3.29,2.31],
      ["橙皮坊",.54,5.6,5.75,.82,2.4,5.25,2.94,1.75],
      ["雨水背",.46,5.35,5.25,.77,-.85,5.45,2.37,2.63]
    ]);
    courtSurvey(plan,4,0,[
      ["天线里",.50,-5.35,5.40,.82,-1.6,5.15,2.22,2.18],
      ["红棉弯",.44,5.05,4.80,.78,2.1,5.25,2.01,2.32],
      ["坭炉巷",.55,-4.95,5.05,.79,-1.25,6.15,2.83,2.48],
      ["鸽哨巷",.49,-4.8,4.70,.80,.8,5.55,2.34,2.11],
      ["搪瓷弄",.46,5.35,5.65,.77,1.9,6.80,2.70,1.99],
      ["燕子窄巷",.52,4.7,4.55,.81,1.25,5.10,2.94,2.36],
      ["贡糖街",.45,-5.15,5.70,.79,-2.35,6.25,1.95,2.05]
    ]);
    return plan;
  }
  function cutCourtStrip(plan,rowIndex,band,profiles,names){
    var suffix="-"+band+"-"+band,district=plan.district;
    var row=plan.rows[rowIndex],north=plan.network.roads.find(function(r){return r.id===district.id+"-court-"+rowIndex+suffix;}),
      south=plan.network.roads.find(function(r){return r.id===district.id+"-court-"+(rowIndex+1)+suffix;});
    var lots=row.lots.filter(function(lot){return lot.id.startsWith("parcel-"+rowIndex+"-"+band+"-");});
    if(!north||!south||lots.length!==profiles.length+1||profiles.length!==names.length)
      throw new Error("Invalid court strip: "+district.id+"/"+rowIndex+"/"+band);
    var first=row.lots.indexOf(lots[0]);
    var rails=profiles.map(function(profile,index){
      var left=lots[index],right=lots[index+1],axis=(left.right+right.left)/2;
      var sections=profile.map(function(p){
        var x=axis+p[1],z=row.north+(row.south-row.north)*p[0];
        return {x:x,z:z,left:x-p[2]/2,right:x+p[2]/2};
      });
      // Court fittings belong on the pier, not suspended over the old
      // 7–8 m gap. Keep their IDs and reserve the entire new mouth.
      for(var [court,side,section] of [[north,1,sections[0]],[south,-1,sections[sections.length-1]]]){
        if(!court.serviceMouths)court.serviceMouths=[];
        court.serviceMouths.push({side:side,left:section.left,right:section.right});
      }
      var core=sections.map(function(p){return [p.x,.3775,p.z];});
      var id=district.id+"-side-alley-"+rowIndex+"-"+(first+index);
      if(axis<=Math.max(north.start,south.start)||axis>=Math.min(north.end,south.end))
        throw new Error("Court access outside strip: "+id);
      var road={id:id,name:district.name+" · "+names[index],
        kind:"side",width:Math.min.apply(Math,profile.map(function(p){return p[2];})),
        points:[[axis,.315,north.cross]].concat(core,[[axis,.315,south.cross]]),sections:sections};
      var roads=plan.network.roads,walk=plan.network.walks.find(function(w){return w.id===id;});
      var slot=roads.findIndex(function(r){return r.id===id;});
      if(slot<0||!walk||walk.points.length!==6||walk.people!==1)
        throw new Error("Court cut needs two resident turns: "+id);
      roads[slot]=road;
      // Preserve their existing curb-side turns and the same resident ID,
      // profile and phase. Through pedestrians and the atlas share the cut.
      walk.points=walk.points.slice(0,3).concat(core,walk.points.slice(-3));
      walk.miterOffset=true;
      return road;
    });
    function face(lot,side,rail){
      var oldX=side<0?lot.left:lot.right,offset=side*.06;
      var middle=rail?rail.sections.slice(1,-1).map(function(p){return [p[side<0?"right":"left"]+offset,p.z];}):[];
      return [[oldX+offset,lot.north-.06]].concat(middle,[[oldX+offset,lot.south+.06]]);
    }
    lots.forEach(function(lot,i){
      lot.elmGround=elmGround(lot,face(lot,-1,rails[i-1]),face(lot,1,rails[i]));
      // The two end doors open onto the original perimeter walk, not
      // the shared valley. Bridge its drainage strip at the doorway.
      for(var side of [-1,1]){
        if(side<0?i!==0:i!==lots.length-1)continue;
        var key=district.id+"-frontage-"+rowIndex+"-"+band+"-"+(side<0?"west":"east");
        var path=plan.frontage.roads.find(function(r){return r.id===key;});
        if(path){
          var door=side<0?lot.elmGround.west:lot.elmGround.east;
          door.apron=(path.cross-door.world(0,0)[0])*side-path.width*.5;
        }
      }
    });
  }
  var MARKET_VERANDAHS={
    "parcel-2-0-0":[.58,1.32,[.54,.62,.59]],
    "parcel-2-0-2":[.48,1.09,[.57,.53,.44]],
    "parcel-2-1-0":[.62,1.22,[.57,.45,.38]],
    "parcel-3-0-1":[.57,1.36,[.61,.61,.48]],
    "parcel-3-1-1":[.46,1.16,[.47,.56,.61]]
  };
  var LAYOUTS=VILLAGES.map(function(village){
    var rows=Alley.parcels(village,STYLES);
    if(village.id==="rongqiao")rows[4].lots.find(function(lot){return lot.id==="parcel-4-0-2";}).court=true;
    if(village.id==="nancang")rows.forEach(function(row){
      row.lots.forEach(function(lot){lot.verandah=MARKET_VERANDAHS[lot.id];});
    });
    return layout(village,rows);
  });
  var SIDE_ROOMS=Object.freeze(Amenities.attach(LAYOUTS));
  var loomPlan=LAYOUTS.find(function(plan){return plan.district.id==="loom-court";});
  var AQUARIUM=AquariumSites.create(loomPlan);
  var SERVICE_PASSAGES=[
    {id:"rongqiao-washroom",name:"榕桥村 · 街坊水房穿巷",district:"rongqiao",lot:"parcel-0-0-4",type:"water",north:2183.08,south:2205.5},
    {id:"loom-cycle-passage",name:"棉织巷 · 单车修理间",district:"loom-court",lot:"parcel-2-0-0",type:"cycle",north:2012.6,south:2033.15},
    {id:"ferry-meter-passage",name:"渡口村 · 配电门洞",district:"ferry-village",lot:"parcel-7-1-1",type:"power",north:612,south:636.14}
  ].map(function(room){
    var district=LAYOUTS.find(function(layout){return layout.district.id===room.district;});
    var lot=district.rows.flatMap(function(row){return row.lots;}).find(function(lot){return lot.id===room.lot;});
    lot.utility=room.type;
    return Object.assign(room,{x:Alley.entrance(lot)});
  });
  var ROOF_LINKS=[
    {district:"rongqiao",id:"rongqiao-roof-link",name:"榕桥村 · 水箱间的屋顶桥",west:"parcel-2-1-1",east:"parcel-2-1-2",z:2237.83,tint:[.32,.37,.34]},
    {district:"tangxi",id:"tangxi-roof-link",name:"棠西里 · 北排屋顶步梯",west:"parcel-7-0-7",east:"parcel-7-0-8",z:2383.14,tint:[.38,.42,.41]},
    {district:"ferry-village",id:"ferry-roof-link",name:"渡口村 · 同高屋顶连桥",west:"parcel-3-0-6",east:"parcel-3-1-0",z:513.62,tint:[.33,.43,.41]},
    {district:"dock-village",id:"dock-roof-link",name:"东港机修村 · 棚顶接驳桥",west:"parcel-3-0-0",east:"parcel-3-0-1",z:-738.83,tint:[.40,.37,.31]},
    {district:"loom-court",id:"loom-roof-link",name:"棉织巷 · 两栋握手楼之间",west:"parcel-3-0-1",east:"parcel-3-1-0",z:2038.9,tint:[.38,.40,.34]}
  ].map(function(link){
    var lots=LAYOUTS.find(function(layout){return layout.district.id===link.district;}).rows.flatMap(function(row){return row.lots;});
    var west=lots.find(function(lot){return lot.id===link.west;}),east=lots.find(function(lot){return lot.id===link.east;});
    var left=Alley.upperPlot(west),right=Alley.upperPlot(east);
    return Object.assign(link,{x0:left.x+left.w/2+.155,x1:right.x-right.w/2-.155,y0:west.h+.84,y1:east.h+.84});
  });
  function roofWalk(link){
    return {id:link.id+"-walk",points:[[link.x0-1.46,link.y0,link.z],[link.x0,link.y0,link.z],
      [link.x1,link.y1,link.z],[link.x1+1.46,link.y1,link.z]],speed:.82,people:1,spread:.16,corridor:.33,phase:.72};
  }
  var loomTightLane=loomPlan.network.roads
    .find(function(road){return road.id==="loom-court-side-alley-3-0";});
  var loomAlleyStart={id:"loom-court-tight-lane",name:"棉织巷 · 两米侧弄",x:loomTightLane.cross,y:2.10,z:2054.15,yaw:0,pitch:0};
  var alleyMouth=ARCADE_LANES[1].points[0],alleyIn=ARCADE_LANES[1].points[1];
  var ARCADE_START={id:"oldtown-crooked-arcade",name:"骑楼 · 粉面折巷",x:alleyMouth[0]+.18*(alleyIn[0]-alleyMouth[0]),
    y:alleyMouth[1]+1.64,z:alleyMouth[2]+.18*(alleyIn[2]-alleyMouth[2]),yaw:Math.atan2(alleyIn[0]-alleyMouth[0],alleyMouth[2]-alleyIn[2]),pitch:-.10};
  var SPAWNS=Object.freeze(STREET_SPAWNS.concat([loomAlleyStart,ARCADE_START,
    {id:"nancang-market-entry",name:"南倉里 · 菜市西口",x:-956.2,y:2.21,z:1669,yaw:Math.PI/2,pitch:-.02},
    {id:"nancang-market-floor",name:"老城街市 · 鮮貨攤檔",x:-891.5,y:2.16,z:1673.35,yaw:2.727,pitch:-.115},
    {id:"nancang-terraces",name:"南倉里 · 密排天台",x:-1052,y:52.6,z:1815.9,yaw:1.20,pitch:-.205},
    {id:"nancang-school-lane",name:"南倉里 · 小學橫街",x:-991.65,y:2.19,z:1961.95,yaw:Math.PI,pitch:.015},
    {id:"nancang-gallery",name:"南倉里 · 握手樓下",x:-991.65,y:2.27,z:1744.8,yaw:Math.PI,pitch:.025},
    {id:"nancang-window-lane",name:"南倉里 · 窗臺與巷線",x:-991.60,y:8.57,z:1741.55,yaw:Math.PI-.035,pitch:-.09}
  ],SERVICE_PASSAGES.map(function(room){
    return {id:room.id,name:room.name,x:room.x,y:2.12,z:room.north,yaw:Math.PI,pitch:.01};
  }),ROOF_LINKS.map(function(link){
    return {id:link.id,name:link.name,x:link.x0-.14,y:link.y0+2.18,z:link.z,yaw:Math.PI/2,pitch:-.13};
  }),SIDE_ROOMS.filter(function(room){return room.district==="nancang"||room.district==="loom-court";}).map(Amenities.spawn),GALLERIES.map(dryingSpawn)));
  var tea=LAYOUTS[0].rows[4].lots.find(function(lot){return lot.court;});
  var teaEntry=Alley.entrance(tea),teaSide=tea.right+VILLAGES[0].gap/2;
  var TEA_WALK=[[teaEntry,.3775,2303.8],[teaEntry,.425,tea.south-3.48],[teaSide,.425,tea.south-3.48],[teaSide,.3775,tea.south-6.35]];
  // Signed depth in metres of the undercroft on the east (+) or west (-)
  // house. Zero preserves a through street, service room or bridge approach.
  // The old market stays straight. Its southerly cuts start with a drying
  // court, reverse under the next set of eaves, then open at the washroom.
  var VILLAGE_COURTS={
    // The potters' loft sits over 4-0. Leave its two approach turns
    // and the whole inner lane to the herb quarter on their old lines.
    // Off the well market, the wider yards face the rope and pail shops.
    "shijing-wai-well":{
      0:["井栏里",[ 3.79,-3.71, 3.86,0,-3.98, 4.13,-3.84]],
      1:["麻绳弄",[-3.78, 3.84,-3.73,0, 4.39,-3.75, 3.89,-3.76],[4]],
      2:["井口市",[ 4.13,-4.24,    0, 4.42,-4.12, 4.15]],
      3:["陶瓮街",[-4.26, 4.15,    0,-4.11, 3.96,-4.07]],
      4:["陶楼巷",[    0,-3.76, 4.40,0,-3.79, 3.75, 4.13,-3.72],[2]],
      5:["箍桶埕",[-4.03, 3.82,-3.78,0, 4.51,-3.74, 3.87,-3.72],[0,4]],
      6:["辘轳里",[ 3.83,-3.75, 3.87,0, 4.55, 3.86,-3.94],[0,2,4]]
    },
    // Match the west herb yards to the dye quarter's narrow piers.
    // Keep the five through lanes to the flower gate, the water meters
    // and the stock loft over alley 2-1 on their surveyed axes.
    "shijing-wai-herbs":{
      0:["果筐里",[ 3.79,-3.87, 3.84,0,-3.89, 3.76,-3.78,-3.71]],
      1:["剥橘巷",[-3.80, 4.14,-3.75,0, 3.97,-3.74,-3.80, 3.86],[4]],
      2:["晒皮埕",[-4.10,    0,    0, 4.55,-3.88, 3.95],[3,5]],
      3:["铜秤里",[ 3.99,-4.19,    0,-4.12, 3.81,-3.97]],
      4:["茶砖弄",[-3.71, 3.79,-3.73,0,-3.84, 4.31, 3.74,-3.89],[1]]
    },
    // The four service rooms (loan desk, joiner, washroom, mail)
    // keep their original alleys on the west side of the oil market.
    // Three recesses east of the spine receive produce from the north.
    "shijing-wai-mill":{
      0:["麻袋巷",[-3.71, 3.70, 3.79,0,-3.82, 4.14,-3.75]],
      1:["筛麻埕",[ 3.84,-3.70,-3.73,0, 4.38,-3.76, 3.86],[4]],
      2:["炒香里",[    0,    0,    0, 4.57,-4.15]],
      3:["油饼巷",[    0,    0,    0,-3.95, 4.06]],
      4:["木榨里",[-3.80, 3.79, 3.68,0, 4.34, 3.73,-3.83],[4]],
      5:["装瓶弄",[ 3.82, 3.69,-3.77,0, 4.48,-3.79],[0,1,2,4,5]]
    },
    // Keep the roof crossing on both original houses, the delivery
    // route east of the market, and both service walls at the sewing loft.
    // In the long southern row the paths swing past drying racks.
    "shijing-wai-tiles":{
      0:["旧窑弄",[-3.94, 3.88,-3.81,0, 3.78,-3.84, 3.76]],
      1:["瓦桥巷",[    0,    0,    0, 3.88, 4.00,-3.76]],
      2:["青檐市",[-4.19, 4.27,    0,-4.17,    0]],
      3:["屋脊里",[ 4.42,-4.22,    0, 4.30,    0]],
      4:["卷瓦巷",[    0,-3.71, 4.46,0,-4.28, 3.86,-3.81],[2,4]],
      5:["蘸釉埕",[-3.83, 3.98,-3.92,0, 4.31,-4.16, 3.83]],
      6:["听瓦里",[ 3.82,-3.77, 3.80,0, 4.52, 4.16,-3.79],[0,2,4,5]]
    },
    // Leave the short loading row behind the garment stalls intact.
    // The two mill passages and the covered crossing south of the mill
    // also keep their 1.92 m wall-to-wall alignment.
    // Keep the narrow bobbin lane between the two closest side doors.
    "shijing-east":{
      0:["麻线里",[ 3.65,-3.87,-3.73,0, 4.87,    0, 3.88]],
      1:["花版巷",[ 3.82, 3.73,-3.78,0,-3.90,-4.02, 3.83]],
      2:["浸布埕",[-3.86, 3.72,-3.83,0,-3.71, 4.05,-4.12]],
      3:["靛青里",[ 3.79,-3.77,-3.68,0, 4.11,-3.76, 3.90]],
      4:["裁衣巷",[-3.85,-3.69, 3.75,0, 4.03, 4.15,-3.88]],
      6:["石磨里",[-3.89,    0,    0,0,-3.76, 3.89,-4.01]],
      7:["围裙巷",[ 3.81,    0,-3.71,0,-3.94, 4.14, 3.86]]
    },
    // On the long northern strips the pairs open first to the dry
    // racks, then to the deeper courts between the two markets. Leave
    // the delivery slots, the mending hall and the school spine intact.
    "shidong-north":{
       0:["晒布埕",[ 3.69, 3.86,-3.70,0,-3.76,-4.21, 3.90]],
       1:["染竹巷",[ 3.78,-3.69,-3.85,0, 3.76,-3.96, 3.68]],
       2:["梭子里",[-3.77, 3.88,-4.02,0,-3.90, 3.82, 3.91]],
       3:["小秤街",[-3.68, 3.76, 3.85,0, 3.74, 4.08,-3.69]],
       4:["艾草巷",[ 3.73,-3.72, 3.76,0,-3.97,-4.18, 3.92]],
       5:["青石市",[ 3.81,    0,-3.72,0, 4.03,-4.21,-3.71]],
       6:["豆花后巷",[-3.72, 3.84,    0,0, 3.94, 4.19,-3.69]],
       7:["灯影里",[-4.04,-4.14, 3.85,0,-3.91, 3.98,-3.80]],
       8:["风箱巷",[ 4.07,-3.79, 3.96,0,-4.04,-3.91, 4.09]],
       9:["油纸街",[ 3.74, 3.89,-4.12,0, 4.21,-4.08,-3.79]],
      10:["米糕市",[-3.70, 3.89, 3.71,0,-4.18, 3.96,    0]],
      11:["线轴弄",[ 3.84,-3.75,    0,0,    0, 4.03,-3.78]],
      12:["纽扣里",[-3.89, 3.66,-3.78,0, 3.73,-4.02, 3.86]],
      13:["书声巷",[ 3.95,-3.82, 3.78,0, 3.84,-3.72,-3.74]]
    },
    // The school ramp, the market spine and both houses bearing the tin
    // bridge keep their original frontage. Leave a straight goods lane
    // between the narrow jambs beside the repair counter.
    "shidong-south":{
      0:["学堂里",[ 3.81,-4.14, 3.70,0,-3.94, 3.77,-3.86]],
      1:["铁尺巷",[-3.86, 4.03,-3.75,0, 3.74, 4.14,-3.82]],
      2:["衣箱里",[ 3.72, 3.80,-3.78,0,-3.92, 4.22, 3.75]],
      3:["棚下巷",[    0,    0, 3.84,0,-3.79,    0, 3.93]],
      4:["豆香里",[-3.74, 3.89,-3.68,0, 3.93,-3.97, 3.66]],
      5:["竹扇坊",[ 3.91,-4.18, 3.66,0, 3.86,-3.76,-3.80]],
      6:["晾衫巷",[-3.74, 3.86,    0,0,-3.86, 3.75,-3.63]],
      7:["南围弄",[ 3.77,-3.91, 3.83,0, 3.73,-3.85,    0]]
    },
    // Keep the market's north apron, the full supply run at x=-902.95,
    // the restaurant street and the bicycle cut by the tree untouched.
    // Leave the shortest gaps between opposing side doors straight.
    "banyan-lanes":{
      1:["湯檔里",[0,0,3.48,0,0,3.08,0, 3.58,-3.82, 3.61]],
      2:["樹影巷",[ 3.62,0,-3.75,0,0, 3.16,0,-3.66, 3.82,-3.45]],
      3:["豆花里",[-3.83,0, 3.60,0,-3.51,0, 3.72,-3.62, 3.90,-3.56,0]],
      4:["茶籠巷",[ 3.88,0,-3.72,0,-3.63, 3.91,-3.68, 3.79,-3.84, 3.78,-3.69]]
    },
    // The school crossing connects the two halves of the neighbourhood.
    // Preserve the market rows, gallery axis and four side rooms.
    nancang:{
      0:["米篩里",[ 3.84,-3.98,0, 4.16]],
      1:["南倉北弄",[-3.65, 3.78,0,-3.82, 3.74]],
      4:["簷下巷",[-4.08,0, 3.73,-3.80]],
      5:["曬衣里",[ 3.86,0,0,0]],
      6:["剪花里",[0,0,0,-4.22]],
      7:["針線坊",[-3.91, 3.82,0, 3.78,-3.77]],
      8:["竹尺巷",[ 3.88,-4.18,0, 4.30]],
      9:["硯池里",[-4.12, 3.97,0,-4.22]],
      10:["粉筆巷",[ 4.10,-4.16,0, 4.28]],
      11:["書袋里",[-3.74, 3.91,0,-4.10]],
      12:["南榕坊",[ 4.24,0,0,0]],
      13:["瓦窯巷",[-4.02, 3.86,0, 4.21]],
      14:["南倉尾",[ 3.93,-3.88,0,-4.09]]
    },
    // Keep the full mill spine, fish cart, bike shop, side rooms and
    // covered market corners on their original property lines.
    "loom-court":{
      0:["梳棉里",[ 3.46,0,-3.39]],
      1:["花线弄",[    0,0, 3.27]],
      2:["校门里",[    0,0,-3.45]],
      3:["机杼巷",[    0,0, 3.60]],
      4:["浆洗坊",[-3.47,0,    0]],
      5:["竹梭里",[    0,0, 3.24]],
      6:["卷布巷",[ 3.42,0,-3.51]],
      7:["晒布坊",[    0,0,0,0,-3.52,0,0,0,0,0,0,0, 3.38,0,-3.48]],
      8:["印花里",[-3.41,0,0,3.32,-3.48,0,0, 3.56,-3.28,3.61,0,-3.41,3.36,0,-3.43]]
    },
    // The workshop bridge has the same seven-metre spine from the ramp
    // to the south exit. Both walls of each service room stay straight.
    // Keep a clear run between the close-set doors in the short last row.
    "dock-village":{
      0:["卸货里",[ 3.64,    0,    0,-4.20,0, 3.84, 4.03,-3.75,-4.18]],
      1:["卷索坊",[-3.73, 3.91, 4.88,-3.89,0, 3.71,-4.06,-3.79, 4.20]],
      2:["轮圈巷",[-3.70, 4.05, 3.92,-3.67,0, 4.81,    0,    0,-3.89]],
      3:["铁皮里",[ 3.89,-3.88,-3.94, 3.70,0,-3.86, 4.00,-3.78, 4.21]],
      4:["灯具栈",[    0,    0, 3.86, 3.74,0,-3.92, 3.87,-4.92, 3.96]],
      5:["铆钉里",[-3.77,-4.04, 3.66, 3.99,0, 4.11,-4.06,    0,    0]],
      6:["修篷巷",[ 3.80, 3.72,    0,-3.67,0, 3.65,-3.78,-3.66, 3.90]]
    },
    // The original workshop row and the 7 m gallery spine retain
    // their surveys. Water, repairs, laundry and mail need two straight
    // walls each. The east stair also keeps its side-door approach.
    tangxi:{
      0:["旧瓷坊",[ 3.70, 3.48,-3.64,-3.84, 3.52, 3.87,-3.69,-3.77,0, -3.92, 3.56, 4.04, 3.90,-3.58,-3.81, 4.12,-3.73,-3.88, 3.59]],
      1:["水房里",[-3.81,-3.75,    0,    0,-3.63, 3.57, 3.64,-3.72,0,  3.73,-3.82,-4.05, 3.88, 3.51,-3.64, 3.69, 3.82,-3.56, 3.70]],
      2:["收音巷",[ 3.86,-3.94, 3.75, 3.63,-3.49,-3.64, 3.91, 4.65,0,     0,-4.01, 3.46, 3.85,-4.09,-3.71, 3.86, 3.67,-3.72,-3.91]],
      3:["电器里",[-3.60, 3.93, 3.72,-3.87, 3.55, 3.73,-3.82,-3.66,0, -3.92,    0,    0,-3.78, 3.83, 4.14,-3.92,-4.08, 3.77, 3.68]],
      4:["茶炉巷",[ 3.80, 3.59,-3.77,-3.64,    0,    0,-3.69,-4.56,0,  3.88, 3.66,-3.82, 3.95,-3.89, 4.08, 3.69,-3.54,-3.73, 3.64]],
      6:["收信里",[-3.51, 3.81,-3.66, 3.80, 3.58,-3.77,-3.62, 3.56,0, -3.81, 4.11, 3.75,-4.77,    0,    0,-3.63, 3.71, 4.01,-3.86]],
      7:["晒台坊",[ 3.89,-3.51,-3.62, 3.48,-3.88,-3.76, 3.66, 3.59,0,  3.79, 4.15,-3.98,-3.77, 3.89,-3.63,-4.02, 3.84, 4.07,-3.94]]
    },
    rongqiao:{
      0:["井巷",[-3.21,3.17,3.38,0,0,-3.39,-3.07,0, 3.57,3.23,-3.07,3.33,3.16,0,-3.44]],
      1:["洗衣坊",[-3.20,-3.04,2.98,0,0,3.26,-2.93,0, 3.55,3.16,-3.44,-3.12,2.84,3.27,3.32]],
      2:["天桥里",[3.46,-3.21,-3.11,3.17,3.52,-3.09,0,0, 0,0,0,-3.13,2.95,3.48,-3.56]],
      4:["米行后巷",[3.32,0,0,-3.23,3.03,3.26,0,0, -3.09,3.37,3.47,-3.25,0,0,3.34]],
      5:["晾衣街",[-3.11,3.29,3.17,-2.96,-3.18,-3.22,3.08,0, 3.24,-3.13,-3.46,3.08,2.93,-3.15,-3.29]],
      6:["蓝布里",[3.34,-3.54,-3.07,3.01,-3.46,3.19,3.36,0, -3.26,3.11,3.22,3.51,-3.37,-2.94,3.36]],
      7:["水柜后街",[-3.45,0,0,3.36,3.17,-3.54,-2.97,0, 3.41,-3.25,-3.43,2.95,3.54,-3.37,3.05]],
      8:["瓦缸巷",[-3.29,3.39,-3.25,-3.15,3.64,3.35,-3.02,0, 3.24,3.16,-3.51,3.47,-3.08,-3.19,3.13]]
    },
    "ferry-village":{
      0:["码头北街",[3.12,-3.41,-3.23,3.48,3.63,-3.26,0, -3.42,3.28,3.09,3.29,-3.27,-3.45]],
      1:["盐仓坊",[-3.46,3.39,-3.22,-3.14,3.09,3.38,0, 3.29,-3.63,0,0,-3.13,3.28]],
      2:["渔具街",[3.37,-3.28,3.26,3.45,-3.27,0,0, -3.46,-3.57,3.35,-3.62,3.36,3.41]],
      3:["冰栈巷",[-3.41,0,0,0,-3.45,3.54,0, 3.58,0,3.47,3.27,-3.57,-3.51]],
      4:["鱼市里",[3.38,3.26,-3.51,-3.71,3.08,-3.23,0, 3.29,0,0,-3.61,-3.17,3.46]],
      5:["补网坊",[-3.40,3.61,0,-3.26,3.57,3.26,0, 0,-3.36,3.52,-3.16,3.57,3.31]],
      6:["船篷街",[3.60,-3.29,3.45,0,0,-3.32,0, -3.25,3.21,-3.67,3.38,3.48,-3.26]],
      7:["堤脚巷",[3.46,-3.39,3.16,3.47,-3.33,3.59,0, 0,0,-3.38,-3.64,3.49,-3.16]]
    }
  };
  // Two extra shoulders let the 2.28 m alleys turn without pushing an
  // existing sill or meter into the masonry. The first-floor cheeks stop
  // short of each side door; only the upper storey keeps the old width.
  function loomCourt(road,strip,i,west,east){
    var span=road.end-road.start,depth=strip[1][i],sign=Math.sign(depth);
    var shop=sign>0?west:east,bay=sign>0?east:west;
    var north=span*(west.type==="b"?.26:.35),south=span*(east.type==="w"?.68:.74);
    var first=sign>0?north:span-south,last=sign>0?south:span-north;
    var p=bay.street?(sign===bay.street?1.78:2.43):1.81;
    // Leave a pier at the key cutter's wide street-facing jamb.
    var gate=bay.street===1&&bay.type==="b"?1.29:1.45;
    var a=first-1.02,b=first+1.14,d=last-1.14,c=d-(span<15?2.57:2.75),e=last+1.18;
    if(a-p<.35||c-b<.92||[west,east].some(l=>l.sideRoom||l.court||l.utility||l.lowerHallHeight))
      throw new Error("Insufficient loom clearance: "+road.id);
    var half=road.width/2,advance=.81,outer=half+Math.abs(depth);
    var deep=(advance+outer)/2,throat=(c+d)/2,centre=(advance+half)/2;
    var profile=[[0,-1.45,gate],[p,-1.45,outer],[a,-half,outer],[b,advance,outer],
      [c,-1.89,outer],[d,-1.89,half],[e,-1.89,1.33]];
    // At a free market back door the resident turns just 45 cm
    // inside the alley. Leave the first step square to that doorway.
    var tight=first-p<2.5,lead=tight?(sign===shop.street?0:.08):-.13;
    var path=[[0,0],[p-.92,lead]];
    if(tight){
      // Face the short market bend squarely before turning in. A gradual
      // diagonal would clip the rear corner on the outside shoulder.
      var turn=(p+b)/2,mid=(gate+advance)/2;
      path.push([turn-.26,Math.max(.10,mid-1.02)],[turn+.26,mid+1.02]);
    }else path.push([p+.38,.12],[a-.16,.67],[b-.82,deep-.55]);
    // Swing wide of the meter, then run parallel to the service door
    // until the last pier clears. Keep both original market turns.
    var pivot=span<15?.27:.49;
    path.push([(b+c)/2,deep],[throat-pivot,centre+1.46],[throat+pivot,centre-1.46],
      [last+1.47,-.12],[span,0]);
    shop.enamelBench=true;
    pairedCourt(road,strip,i,west,east,profile,path);
  }
  // The longer school alleys open under two different houses. Keep a
  // short pier beside each old shop and cross the first yard towards the
  // window. Beyond the projecting room, the opposite wall recedes into
  // a covered waiting space facing the second house's original side door.
  function nancangCourt(road,strip,i,west,east){
    var span=road.end-road.start,depth=strip[1][i],sign=Math.sign(depth);
    var shop=sign>0?west:east,bay=sign>0?east:west;
    var north=span*(west.type==="b"?.26:.35),south=span*(east.type==="w"?.68:.74);
    var first=sign>0?north:span-south,last=sign>0?south:span-north;
    var p=bay.street===-sign?2.62:1.92,a=p+1.62,b=first+(shop.street?1.34:1.21);
    var d=last-1.31,c=d-3.54,e=span-(shop.street===sign?2.64:2.32);
    if(b-a<2||c-b<1.25||e-d<5.5||[west,east].some(l=>l.sideRoom||l.court||l.utility||l.lowerHallHeight))
      throw new Error("Insufficient warehouse clearance: "+road.id);
    var half=road.width/2,face=shop.street?.94:1.03,outer=half+Math.abs(depth);
    var porch=Math.min(3.35,shop.w*.26),shoulder=half+(bay.street?2.13:1.72);
    var profile=[[0,-half,half],[p,-half,shoulder],[a,-half,outer],[b,face,outer],
      [c,-half-porch,outer],[d,-half-porch,half],[e,-half,half]];
    var deep=(face+outer)/2,throat=(c+d)/2,centre=(face+half)/2;
    var path=[[0,0],[p-1.02,-.06],[p+.72,.12],[a+.48,1.18],[b-.78,deep-.64]];
    if(c-b>3.60)path.push([b+.72,deep-.50],[c-.94,deep+.54]);
    else path.push([(b+c)/2,deep]);
    path.push([throat-1.02,centre+1.19],[throat+1.02,centre-1.17],
      [d+1.55,-porch*.46],[e-3.46,-porch*.67],[e-1.25,-.05],[span,0]);
    if(shop.street)shop.enamelBench=true;
    pairedCourt(road,strip,i,west,east,profile,path);
  }
  // Staggered undercrofts flank the 2.02 m and 2.12 m side lanes.
  // Keep the existing side doors and their storm pipes on short returns
  // at the original wall line. Both end piers widen for a turn, but stay
  // clear of the market shutters and the drains at the street fronts.
  function shidongCourt(road,strip,i,west,east,longRow){
    var span=road.end-road.start,depth=strip[1][i],sign=Math.sign(depth);
    var shop=sign>0?west:east,bay=sign>0?east:west;
    var north=span*(west.type==="b"?.26:.35),south=span*(east.type==="w"?.68:.74);
    var first=sign>0?north:span-south,last=sign>0?south:span-north;
    var half=road.width/2,outer=half+Math.abs(depth),gate=1.66;
    var porch=half+Math.min(shop.w*.205,2.90),face=.87;
    var p=bay.street===-sign?2.58:1.79,a=first-1.12,b=first+.13,c=first+1.22;
    var f=last+1.19,g=span-(shop.street===sign?2.59:1.63);
    var e=last-1.22,d=e-(last-first<7.22?2.86:3.10);
    if(a-p<1||d-c<1.24||g-f<1.20||[west,east].some(l=>l.sideRoom||l.court||l.utility||l.lowerHallHeight))
      throw new Error("Insufficient Shidong clearance: "+road.id);
    // Longer north rows have space for drying cloth behind the outer
    // door and a wider pause at the opposite porch between market rows.
    if(longRow){
      var reach=span>23.3?.76:.42;
      d-=Math.min(reach,(d-c-1.24)*.65);
      g-=Math.min(reach,g-f-1.20);
      porch+=Math.min(.42,shop.w*.03);
    }
    var profile=[[0,-gate,gate],[p,-gate,outer-.73],[a,-half,outer-.73],[b,-half,outer],
      [c,face,outer],[d,-porch,outer],[e,-porch,half],[f,-porch,gate],[g,-gate,gate]];
    var deep=(face+outer)/2,turn=(d+e)/2,centre=(face+half)/2;
    var path=[[0,0],[.72,0],[a+.47,.67],[c-.96,deep-.63]];
    if(d-c>3)path.push([c+.57,deep-.21],[d-.81,deep+.14]);
    else path.push([(c+d)/2,deep]);
    path.push([turn-.70,centre+1.48],[turn+.70,centre-1.48]);
    if(longRow)path.push([last-.65,-1.78],[last+.54,-1.57]);
    else path.push([last+.48,-1.49]);
    path.push([g-.78,-.36],[g+.39,-.07],[span,0]);
    shop.enamelBench=true;
    pairedCourt(road,strip,i,west,east,profile,path);
  }
  // The weaving quarter has slimmer piers than the school markets.
  // Recess the cloth yard at the entry instead of deepening the window
  // bay. The opposite porch winds back out past the last side entrance.
  function weavingCourt(road,strip,i,west,east){
    var span=road.end-road.start,depth=strip[1][i],sign=Math.sign(depth);
    var shop=sign>0?west:east,yard=sign>0?east:west;
    var north=span*(west.type==="b"?.26:.35),south=span*(east.type==="w"?.68:.74);
    var first=sign>0?north:span-south,last=sign>0?south:span-north;
    var half=road.width/2,outer=half+Math.abs(depth),gate=1.52,face=.81;
    var porch=half+Math.min(2.74,shop.w*.18),apron=Math.min(.97,yard.w*.063);
    var p=yard.street===-sign?2.55:1.88,a=first-1.13,b=first-.09,c=first+1.17;
    var e=last-1.17,f=last+1.19,g=span-(shop.street===sign?2.64:1.76);
    var d=e-Math.min(span>22?3.63:3.02,e-c-1.12);
    if(a-p<.95||e-d<2.58||g-f<1.18||[west,east].some(l=>l.sideRoom||l.court||l.utility||l.lowerHallHeight))
      throw new Error("Insufficient weaving alley clearance: "+road.id);
    var profile=[[0,-gate,gate],[p,-gate,outer+apron],[a,-half,outer+apron],[b,-half,outer],
      [c,face,outer],[d,-porch,outer],[e,-porch,half],[f,-porch,gate],[g,-gate,gate]];
    var deep=(face+outer)/2,turn=(d+e)/2,centre=(face+half)/2;
    var path=[[0,0],[.73,0]];
    // A loading apron turns toward recessed stalls before returning
    // beside the recessed door, clear of a customer at the worktop.
    if(strip[2]?.includes(i))path.push([p+.72,.07],[p+2.52,1.42]);
    path.push([a+.46,.64],[c-.87,deep-.44]);
    if(d-c>3.15)path.push([c+.63,deep+.17],[d-.74,deep-.17]);
    else path.push([(c+d)/2,deep]);
    path.push([turn-.70,centre+1.47],[turn+.70,centre-1.47],
      [last+.12,-1.48],[g-.75,-.36],[g+.34,-.05],[span,0]);
    if(shop.street||shop.type==="w")shop.enamelBench=true;
    pairedCourt(road,strip,i,west,east,profile,path);
  }
  function pairedCourt(road,strip,i,west,east,profile,path){
    var span=road.end-road.start,sign=Math.sign(strip[1][i]);
    var bays=profile.map(function([t,left,right],j){
      var u=profile[j+1]?.[0]??span;
      return sign>0?{from:road.start+t,to:road.start+u,left:road.cross+left,right:road.cross+right}:
        {from:road.end-u,to:road.end-t,left:road.cross-right,right:road.cross-left};
    });
    if(sign<0){bays.reverse();path.reverse();}
    road.name=strip[0]+" · "+(i+1)+"弄";
    road.bays=bays;
    road.points=path.map(([t,x])=>[road.cross+x*sign,.3775,sign>0?road.start+t:road.end-t]);
    courtWall(west,1,bays);
    courtWall(east,-1,bays);
  }
  function courtWall(lot,side,bays){
    if(!lot.steps)lot.steps=[];
    var edge=side>0?"left":"right",wall=side>0?lot.right:lot.left;
    var prev;
    for(var bay of bays){
      var face=bay[edge];
      if(Math.abs(face-wall)<.001)continue;
      if(prev&&prev.face===face&&prev.to===bay.from)prev.to=bay.to;
      else{
        prev={side,wall,face,from:bay.from,to:bay.to};
        lot.steps.push(prev);
      }
    }
  }
  function courtOutline(lot){
    var corners=[];
    for(var side of [1,-1]){
      var steps=lot.steps.filter(s=>s.side===side),wall=side>0?lot.right:lot.left;
      if(side<0)steps.reverse();
      var from=side>0?lot.north:lot.south,end=side>0?lot.south:lot.north;
      for(var step of steps){
        var start=side>0?step.from:step.to,to=side>0?step.to:step.from;
        if(start!==from)corners.push([wall,from],[wall,start]);
        corners.push([step.face,start],[step.face,to]);
        from=to;
      }
      if(from!==end)corners.push([wall,from],[wall,end]);
    }
    return corners;
  }
  function villageCourt(road,strip,i,west,east){
    var span=road.end-road.start,half=road.width/2;
    var depth=strip[1][i],sign=Math.sign(depth),retreat=Math.abs(depth);
    // Work in the direction of travel from the covered yard to the
    // opposite doorway. Match the existing side-door, meter and downpipe
    // stations in Alley.recess. Neither house moves its threshold.
    var westDoor=west.type==="b"?.26:.35,eastDoor=east.type==="w"?.68:.74;
    var first=span*(sign>0?westDoor:1-eastDoor),last=span*(sign>0?eastDoor:1-westDoor);
    var ferry=road.id.startsWith("ferry-village-"),shop=sign>0?west:east;
    var tangxi=road.id.startsWith("tangxi-"),dock=road.id.startsWith("dock-village-"),market=road.id.startsWith("banyan-lanes-");
    // The longer radio and drying courts have room for a workbench and
    // a deeper return. Market addresses retain the short corner by the till.
    var advance=half+(dock?(span<20?.78:shop.street?.92:1.02):
      tangxi?(shop.street?.90:span>26?1.08:.95):ferry?.91:shop.street?.83:.76);
    var a=market?2.59:Math.min(first-1.95,shop.street?2.67:ferry?2.86:3.11);
    // Leave the downpipes and meters (.95 + .14 m) clear of both
    // reveals. The shallower plots need a tighter, three-metre return.
    var short=last-first<7.43;
    var b=first+(short?1.17:shop.street?1.34:1.21),d=last-(short?1.17:1.31);
    var c=d-(short?3.00:dock&&span>=25?3.48:tangxi&&span>26?3.60:ferry?3.18:3.08);
    if(market&&short){
      // The soup row has just 6.59 m between the two door centres. Keep
      // the utility fittings inside their jambs and the whole 3 m turn.
      b=first+1.15;d=last-1.15;c=d-3;
    }
    if(c-b<1.25||a<2.48||[east,west].some(l=>l.sideRoom||l.court||l.utility||l.lowerHallHeight))
      throw new Error("Insufficient shop clearance: "+road.id);
    // The deep part of the lane runs below the old upper floor. Swing
    // across the centre of the diagonal gap between the two masonry tips.
    var deep=(advance+retreat)/2,throat=(c+d)/2,centre=advance/2;
    var path=[[0,0],[a-1.26,0],[a+.52,.21],[a+1.52,1.10],
      [b-.66,deep-.52],[(b+c)/2,deep],[throat-.94,centre+1.12],
      [throat+.94,centre-1.12],[d+1.31,0],[span,0]];
    if(market){
      // Cut past the projecting window, then walk towards the opposite
      // gutter before meeting the straight delivery street.
      path[4]=[b-.75,deep-.62];
      path[7]=[throat+.94,.04];
      path[8]=[last+2.17,-.32];
    }else if(dock){
      // An angled approach skirts the workshop window and its projecting
      // frame. The trolley turns across the wide recess beyond the window.
      // Meet the opposite doorway past its meter, not at the drainpipe.
      path[2]=[a+.47,.26];
      path[3]=[a+1.41,1.15];
      path[4]=[b-.75,deep-.68];
      path[7]=[throat+.96,.25];
      path[8]=[last+(span<20?2.14:2.78),-.34];
      if(c-b>3.48)path.splice(5,1,[b+.74,deep-.20],[c-.75,deep+.23]);
    }else if(tangxi){
      // Skirt the front of the radio / parcel recess, then head across
      // the room front. Keep the first turn inside both old masonry tips.
      path[4]=[b-.77,deep-.63];
      // Continue across to the far half of the lane past the meter,
      // then merge back at the cross street. Do not cut directly across
      // an opening when a neighbour steps out of the last side door.
      path[7]=[throat+.94,.22];
      path[8]=[last+2.85,-.36];
      if(c-b>3.30)path.splice(5,1,[b+.76,deep-.15],[c-.78,deep+.10]);
    }
    road.name=strip[0]+" · "+(i+1)+"弄";
    if(ferry||shop.street)shop.enamelBench=true;
    return {sign,advance,retreat,a:a/span,b:b/span,c:c/span,d:d/span,
      motion:path.map(([t,x])=>[t/span,x])};
  }
  // Paired party walls: the low shop extends a room across the straight
  // alley and its taller neighbour yields a full-height loading court. A
  // single survey drives both plots, floor drains, routing and occupancy.
  // Door centres, four-way approaches and all existing court turns stay put.
  function pocketBlocks(plan){
    var courts=VILLAGE_COURTS[plan.district.id],village=!!courts,lip=village?0:.06;
    var district=plan.district,roads=plan.network.roads,walks=plan.network.walks;
    var shidong=district.id==="shidong-south"||district.id==="shidong-north";
    var weaving=district.id==="shijing-east"||district.id==="shijing-wai-well"||district.id==="shijing-wai-herbs"||
      district.id==="shijing-wai-mill"||district.id==="shijing-wai-tiles";
    function flank(lot,side,wall,face,from,to){
      if(!lot.steps)lot.steps=[];
      if(lot.steps.some(s=>s.side===side))throw new Error("Reused party wall: "+lot.id);
      lot.steps.push({side,wall,face,from,to});
    }
    function joinResident(road,walker){
      var x=road.cross,path=walker.points,first=path[0][0]===x?1:3,last=path[path.length-1][0]===x?1:3;
      if(first+last!==path.length)throw new Error("Unrecognised pedestrian turn: "+road.id);
      walker.points=path.slice(0,first).concat(road.points.slice(1,-1),path.slice(-last));
      walker.miterOffset=true;
    }
    function reserve(row,side,left,right){
      var face=side>0?row.north:row.south,x=(left+right)/2;
      var court=roads.find(r=>r.kind==="court"&&r.start<x&&r.end>x&&Math.abs(r.cross+r.width*.5*side-face)<.001);
      if(!court)return;
      if(district.id==="oldtown-courts")court.arcadeWallSide=side;
      if(!court.serviceMouths)court.serviceMouths=[];
      court.serviceMouths.push({side,left,right});
    }
    plan.rows.forEach(function(row,index){
      row.lots.slice(1).forEach(function(east,i){
        var west=row.lots[i],id=district.id+"-side-alley-"+index+"-"+i;
        var road=roads.find(r=>r.id===id);
        if(!road)return; // separate strips, not a shared inland boundary
        var southBank=district.id==="financial-south-blocks",river=district.id==="west-river-blocks";
        // South Arcade has four surveyed inner strips. Its two outer rows
        // instead have one original four-point walk per shop passage; they
        // can reuse the compact old-town shop cut without moving the mouths.
        var south=district.id==="oldtown-courts",elm=district.id==="oldtown-east-courts"||south;
        if(south&&(road.sections||index!==0&&index!==5))return;
        // At the appliance workshops keep the 7 m gallery spine and all
        // original water, mail, laundry and repair rooms on their own axes.
        var oldWorkshop=district.id==="tangxi"&&index===5;
        if(oldWorkshop?road.width>=5.5:village&&!courts[index]?.[1][i])return;
        // Keep the central north-south arcade, all nine Wind Bowl lanes
        // and their court entries. The adjoining strips bend separately.
        if(elm&&(index===2||road.width>9))return;
        // The silver passage is a flight and pedestrian corridor. Two
        // of its bends are shared with residential alleys: keep those
        // straight from wall to wall, including the original turn apron.
        if(river&&Math.abs(road.cross-[-1295.6,-1256,-1209][index])<road.width*.5+1.10)return;
        var arcade=southBank&&(index===0||index===1&&east.right<=-1284+.001);
        var walker=walks.find(w=>w.id===id);
        var span=row.south-row.north,x=road.cross,half=road.width/2;
        var left=west.right+lip,right=east.left-lip;
        var fits=village&&!oldWorkshop?Math.abs(road.width-district.gap)<.001:oldWorkshop?Math.abs(half-1.70)<.001&&span>=23&&
          ![west,east].some(l=>l.sideRoom||l.court||l.utility||l.lowerHallHeight):
          half>=(south?3.74:elm?3.99:4.4)&&half<=(southBank?7.51:5.1)&&span>=(river?29.79:elm?25:31);
        if(!walker||!fits)throw new Error("Unsupported court: "+id);
        if(district.id==="loom-court"||district.id==="nancang"||shidong||weaving){
          var buildCourt=weaving?weavingCourt:shidong?shidongCourt:district.id==="nancang"?nancangCourt:loomCourt;
          buildCourt(road,courts[index],i,west,east,district.id==="shidong-north");
          joinResident(road,walker);
          return;
        }
        var sign=east.h>west.h||east.h===west.h&&i%2===0?1:-1;
        var load=sign>0?east:west;
        var fold=(load.address+Math.abs(east.h-west.h))%5;
        var advance=half+.76+fold*.16;
        var retreat=Math.max(half+1.25+(4-fold)*.19,load.w*.14);
        // Normalised from the door at 32% depth. Keep the meter and
        // downpipe at either jamb outside both moving ends of the notch.
        var a=.105+.011*fold,b=.410+.004*fold,c=.490+.005*fold,d=.574+.004*fold;
        // On the financial quay a longer glass shop faces a deeper
        // square-cut court. Older neighbourhoods keep shallower shutters.
        var profile=village&&!oldWorkshop&&villageCourt(road,courts[index],i,west,east);
        if(profile){
          ({sign,advance,retreat,a,b,c,d}=profile);
        }else if(village){
          // These are short, 3.4 m passages. The deeper side yields a
          // loading apron; the opposite address retains a shuttered counter.
          // Neither notch covers the meter beside a recessed side door.
          a=.120+.003*fold;b=.406+.001*fold;c=.467+.0005*fold;d=.599-.0005*fold;
          advance=half+.72+.019*fold;retreat=2.61+.11*fold;
        }else if(southBank){
          // Leave room for the projecting canopy and two people abreast
          // below the bank displays. The wider recessed court is opposite.
          a=.097+.009*fold;b=.407+.003*fold;c=.525-.003*fold;d=.587-.0025*fold;
          advance+=.18+.085*(load.address%3);
          retreat=Math.max(load.w*(arcade ? .166 : .18),half+1.38+.20*(4-fold));
          if(!arcade){
            // The south courtyard opens at the wider end beside the mall.
            // Use the same door stations but a deeper mixed-use bay.
            a=.092+.008*fold;c=.504+.004*fold;d=.582+.002*fold;
            if(half>7){
              a=.09;b=.418;c=.521;d=.594;
              advance+=.2;retreat+=.25;
            }
          }
          west.bankWindows=east.bankWindows=true;
        }else if(elm){
          // A 15 mm socket to the nearest pair of Float32 steps at
          // x=-512..-197. Half shifts the centre and half widens the arm,
          // so its street end is bit-for-bit fixed after the GPU pack.
          if(south)west.arcadeSocket=east.arcadeSocket=Math.round(.015*16384)/16384;
          // Quieter shop bays behind the school. The workshop sits
          // toward the inner turn; pavement opens at the service door.
          a=.111+.007*fold;b=.403+.003*fold;c=.486+.002*fold;d=.596-.001*fold;
          advance+=.10;retreat=Math.max(load.w*.176,half+1.35+.13*(4-fold));
          if(span<30){
            // The outer rows abut a stair and a school wall. A shorter
            // counter leaves both doorways and the tight elbow open.
            b=.403+.002*fold;c=.464+.002*fold;d=.594-.001*fold;
            west.elmCounter=east.elmCounter=true;
          }
        }else if(river){
          // The waterfront's long tea rooms open to shallow loading
          // coves; short bridge-facing plots keep both end landings.
          a=.101+.007*fold;b=.403+.003*fold;c=.500+.004*fold;d=.579+.0015*fold;
          advance+=.08;retreat=Math.max(load.w*.17,half+1.19+.17*(4-fold));
          west.riverWindows=east.riverWindows=true;
        }else if(district.id==="east-river-blocks"){
          a=.082+.008*fold;b=.401+.004*fold;c=.495+.004*fold;
          advance+=.14;retreat=Math.max(retreat,6.30+.17*fold);
        }else if(district.id==="port-mixed"){
          // In the port, the workbench projects less but the roller
          // shutter is broad enough to take an entire trolley.
          a=.13+.007*fold;b=.389+.006*fold;c=.50+.005*fold;
          d=.583+.003*fold;retreat+=.31;
        }else if(district.id==="oldtown-midrise"){
          // Tight side balconies leave shorter shop bays on this ridge.
          a=.125+.008*fold;b=.413+.003*fold;c=.492+.004*fold;
          d=.576+.0035*fold;retreat=Math.max(load.w*.14,retreat-.17);
        }
        if(district===MARKET_QUARTER&&index===2&&i===5){
          // The narrow shop beside the soap stall has a 5.8 m opening
          // starting 45 mm beyond the old wall. Build out the end pier
          // past its jamb, keeping the original side door and meter clear.
          var edge=half+retreat;
          pairedCourt(road,courts[index],i,west,east,
            [[0,-half,half],[a*span,-half,half+1.14],[a*span+1.53,-half,edge],
             [b*span,advance-half,edge],[c*span,-half,edge],[d*span,-half,half],
             [span-3.78,-half,half-.26]],profile.motion.map(([t,x])=>[t*span,x]));
          joinResident(road,walker);
          return;
        }
        function z(t){return row.north+span*(sign>0?t:1-t);}
        var cuts=[z(0),z(a),z(b),z(c),z(d),z(1)].sort((u,v)=>u-v);
        var inner=left+(sign>0?advance:-retreat),outer=right+(sign>0?retreat:-advance);
        flank(west,1,left,inner,cuts[sign>0?2:1],cuts[sign>0?3:4]);
        flank(east,-1,right,outer,cuts[sign>0?1:2],cuts[sign>0?4:3]);
        // The repair stalls west of the gallery take parts back on a
        // low enamel shelf. Its depth must leave both passing shoulders.
        if(oldWorkshop&&i<8)(sign>0?west:east).enamelBench=true;
        road.bays=cuts.slice(1).map(function(to,k){
          var bay=k===2,pocket=k>0&&k<4;
          return {from:cuts[k],to,left:(sign>0?bay:pocket)?inner:left,right:(sign>0?pocket:bay)?outer:right};
        });
        var lead=.054+.004*fold,deep=(advance+retreat)/2;
        // Bisect the two facing masonry corners. Steering straight from
        // the deep bay to a door would scrape a shoulder on the return.
        var throat=(c+d)/2,offset=advance/2;
        var motion=[[0,0],[lead,0],[.371,2.24+fold*.095],[(b+c)/2,deep],
          [throat-.042,offset+1.45],[throat+.042,offset-1.45],[.94,0],[1,0]];
        // A short mall frontage has less run-up to the first corner.
        // Start the bend early enough for two shoulders, with the door
        // still facing its neighbour's actual walking path.
        if(southBank&&!arcade&&half<=7)motion[2]=[.359,2.55+fold*.05];
        if(elm){
          // Bend less sharply between the two facing tips; the narrower
          // shop aisle needs room for shoulders on the inside return.
          motion[2]=[.349,2.23+.067*fold];
          motion[4]=[throat-.04,offset+.91];
          motion[5]=[throat+.037,offset-.88];
          if(span<30){
            motion[1]=[.037,0];motion[2]=[.35,2.48+.03*fold];
            motion[4]=[throat-.045,offset+.98];motion[5]=[throat+.045,offset-.91];
          }
        }
        if(profile)motion=profile.motion;
        else if(village){
          // Cross to the loading apron before passing the first service
          // door. Leave both courtyard turns on the original alignment.
          offset+=.012;
          motion=[[0,0],[.075,0],[.165,.48],[.225,1.62],[.394,2.29+.02*fold],
            [.456,deep],[throat-.04,offset+1.05],[throat+.04,offset-1.05],[.647,0],[1,0]];
        }
        if(river)motion[2]=[.350,2.38+fold*.055];
        if(southBank&&half>7){
          // This is the public stair court. Bow to the east entrance
          // before circling the glass room. The east side door and its
          // opposite resident path remain within the original 8 m reach.
          motion.splice(2,0,[.224,-1.20],[.353,.10]);
        }
        if(sign<0)motion.reverse();
        road.points=motion.map(([t,dx])=>[x+dx*sign,.3775,z(t)]);
        joinResident(road,walker);
        if(district!==MARKET_QUARTER)for(var side of [-1,1])reserve(row,side,left,right);
      });
      for(var lot of row.lots){
        if(district===MARKET_QUARTER||district.id==="nancang"||shidong||weaving){
          // Bridge the 65 mm drop outside the old shutters. Keep street
          // services in the market base for its late StreetCare pass.
          if(district===MARKET_QUARTER||(shidong||weaving&&lot.steps)&&lot.street&&!lot.lowerHallHeight)lot.doorLandings=true;
          if(lot.steps){
            lot.steppedOutline=courtOutline(lot);
            if(district.id==="nancang")lot.reliefServices=true;
          }
          continue;
        }
        if(district.id==="loom-court"){
          // The bend and grocery approach use the western jamb. Tie
          // each pipe and collar to the clear east pier instead.
          if(lot.id==="parcel-2-1-1"||lot.id==="parcel-7-2-0")lot.eastRiser=true;
          lot.reliefServices=true;
          if(lot.steps)lot.steppedOutline=courtOutline(lot);
          continue;
        }
        if(!lot.steps){
          // This end house stands beside a protected straight leg;
          // bridge the short mud lip but keep its original rectangular wall.
          if(district.id==="west-river-blocks")lot.doorLandings=true;
          continue;
        }
        var w=lot.left-lip,e=lot.right+lip,n=lot.north-lip,s=lot.south+lip;
        var outline=[[w,n],[e,n]];
        for(var side of [1,-1]){
          var step=lot.steps.find(t=>t.side===side);
          if(step){
            var start=side>0?step.from:step.to,end=side>0?step.to:step.from;
            outline.push([step.wall,start],[step.face,start],[step.face,end],[step.wall,end]);
          }
          if(side>0)outline.push([e,s],[w,s]);
        }
        lot.steppedOutline=outline;
        if((district.id==="tangxi"&&index!==5)||district.id==="dock-village")lot.reliefServices=true;
        if(village)continue; // Village cross streets have no podium service boxes.
        // Keep the entire door landing out of the utility-box run as
        // well as each new alley mouth (including existing conflicts).
        for(var side of [-1,1]){
          var centre=Alley.podiumEntrance(lot,side>0);
          reserve(row,side,centre-2.26,centre+2.26);
        }
      }
    });
    return plan;
  }
  for(var plan of LAYOUTS)if(VILLAGE_COURTS[plan.district.id])pocketBlocks(plan);
  var SHIJING=Shijing.create(STYLES,Litchi.LANES.find(function(lane){return lane.id==="litchi-lanes-north-door";}),pocketBlocks);
  // In the deeper courts a side bay opens before the wall
  // changes direction. Measure the desk, queue and return from the
  // new outer wall. A single passer-by can step off a cross street while
  // keeping the full street and both front doors in service.
  function workshopBay(plan,row,index,trade,mode,hours,seconds,signboard){
    var roads=plan.network.roads,prefix=plan.district.id+"-";
    var lane=roads.find(r=>r.id===prefix+"side-alley-"+row+"-"+index);
    var sign=lane.bays[2].left>lane.cross?1:-1;
    var recess=lane.bays[sign>0?1:3],edge=sign>0?recess.right:recess.left;
    var wall=sign>0?recess.from:recess.to,entry=sign>0?lane.start:lane.end;
    var cross=roads.find(r=>r.id===prefix+"cross-street-"+(sign>0?row:row+1));
    var id=prefix+trade,depth=(edge-lane.cross)*sign;
    if(depth<6||recess.to-recess.from<3.53||cross.kind==="market")throw new Error("Invalid court approach for "+id);
    var at=(dx,t)=>[lane.cross+sign*dx,.3775,wall+sign*t];
    var approach=[[lane.cross+sign*.72,.3775,entry],at(.78,-.34),at(1.02,.94),at(2.15,1.68)];
    var slot={id:id+"/resident",mode,seconds,yaw:sign*Math.PI/2,pose:at(depth-1.08,1.68),
      inbound:approach,outbound:[at(2.55,2.09),at(1.12,1.41),approach[1],approach[0]]};
    var anchor={id,facilityId:"metro/"+plan.district.id+"/"+id,counter:true,capacity:1,group:id,groupCapacity:1,hours,
      gate:{route:cross.id,pose:[lane.cross,.3775,cross.cross],radius:1.12},
      slots:[slot]};
    return {id,trade,edge,sign,z:slot.pose[2],signboard,anchor};
  }
  var tangxiPlan=LAYOUTS.find(p=>p.district.id==="tangxi");
  var TANGXI_BAYS=[
    workshopBay(tangxiPlan,2,7,"radio","buy",[450,1170],12.5,6),
    workshopBay(tangxiPlan,4,7,"tea","buy",[360,1305],8.6,16),
    workshopBay(tangxiPlan,6,12,"parcels","phone",[390,1230],9.8,27)
  ];
  var dockPlan=LAYOUTS.find(p=>p.district.id==="dock-village");
  var DOCK_BAYS=[
    workshopBay(dockPlan,1,2,"reel","buy",[330,1125],10.8,42),
    workshopBay(dockPlan,2,5,"rim","buy",[420,1230],12.5,11),
    workshopBay(dockPlan,4,7,"lamp","buy",[660,1380],9.6,28)
  ];
  for(var bay of DOCK_BAYS){
    bay.anchor.dockJob=bay.trade;
    // Two hands and standing reach are needed at the bench. Residents
    // carrying their lunch tin continue along the original cross street.
    bay.anchor.gate.accepts=p=>!p.profile.child&&!p.profile.wardrobeGear?.carry;
  }
  var ACTIVITY_ANCHORS=Object.freeze(Frontages.YARD_ACTIVITY_SITES.concat(
    TANGXI_BAYS.map(q=>q.anchor),DOCK_BAYS.map(q=>q.anchor),SHIJING.herbs.counters,SHIJING.mill.oil,SHIJING.tiles.kilns,SHIJING.well.yards));
  function tangxiCounter(b,bay){
    var {id,trade,sign,edge,z,signboard}=bay;
    var enamel=[.35,.55,.54],wood=[.45,.31,.18],cream=[.86,.78,.57],dark=[.16,.20,.21];
    var metal={material:21},slats={material:22,wy:.058},timber={material:26,wx:.17,wy:.35};
    function part(key,offset,y,t,d,h,w,tint,finish){
      b.part(id+key,edge-sign*offset,y,z+t,d,h,w,tint,finish||metal);
    }
    // The anchor's facilityId names the solid itself. No synthetic lot,
    // sign-only address or duplicate resident is required.
    part("",.264,.77125,0,.53,.7875,1.96,trade==="parcels"?dark:wood,timber);
    part("-top",.302,1.205,0,.612,.08,2.04,cream);
    Alley.chineseSign(b,id+"-board",edge-sign*.075,2.79,z,1.96,.49,-sign*Math.PI/2,signboard,cream);
    if(trade==="radio"){
      part("-case",.282,1.488,-.38,.39,.486,.77,wood,timber);
      part("-speaker",.487,1.491,-.512,.04,.324,.394,dark,slats);
      part("-dial",.487,1.593,-.126,.04,.084,.254,cream,{material:6,emission:.83,solid:false});
      for(var t of [-.194,-.076])b.cylinder(id+"-knob"+t,edge-sign*.52,1.395,z+t,.041,.064,.041,dark,{material:21,roll:Math.PI/2});
      b.beam(id+"-aerial",[edge-sign*.16,1.713,z-.21],[edge-sign*.22,2.434,z+.47],.017,cream,metal);
      for(var i=0;i<2;i++)b.cylinder(id+"-reel"+i,edge-sign*.265,1.367,z+.297+i*.327,.116,.244,.116,
        i?enamel:[.71,.35,.15],slats);
    }else if(trade==="tea"){
      b.cylinder(id+"-urn",edge-sign*.291,1.59,z-.48,.22,.69,.22,enamel,metal);
      b.cylinder(id+"-lid",edge-sign*.291,1.963,z-.48,.232,.056,.232,cream,metal);
      part("-tap",.568,1.512,-.48,.158,.065,.069,dark);
      for(var i=0;i<3;i++){
        b.cylinder(id+"-cup"+i,edge-sign*.348,1.349,z+.145+i*.24,.088,.208,.088,cream,metal);
        b.cylinder(id+"-drink"+i,edge-sign*.348,1.453,z+.145+i*.24,.077,.009,.077,wood,{material:21,solid:false});
      }
    }else{
      for(var level of [1.27,1.84,2.405])part("-shelf"+level,.257,level,0,.51,.061,1.92,wood,timber);
      for(var i=0;i<4;i++)part("-divider"+i,.234,1.834,(i-1.5)*.62,.47,1.115,.062,dark);
      for(var [i,t,y] of [[0,-.62,1.45],[1,0,2.02],[2,.62,1.45]]){
        part("-box"+i,.259,y,t,.409,.30,.423,i===1?enamel:wood,timber);
        part("-slip"+i,.47,y,t,.02,.108,.19,cream);
      }
    }
  }
  var INFILL=BLOCKS.map(function(block){
    var rows=Alley.parcels(block,STYLES);
    if(block.id==="west-river-blocks")rows[2].lots.forEach(function(lot){lot.riverTerrace=Object.hasOwn(RiverTerrace.RIVER_FORMS,lot.id);});
    var plan=layout(block,rows);
    if(["north-courts","east-river-blocks","port-mixed","oldtown-midrise","financial-south-blocks","west-river-blocks"].includes(block.id))return pocketBlocks(plan);
    if(block.id==="oldtown-courts")return pocketBlocks(arcadePartition(plan));
    return block.id==="oldtown-east-courts"?pocketBlocks(eastElmPartition(plan)):plan;
  });
  // Offset along the actual east wall of parcel 1, clear of the numbered
  // service door. n points out of the wall; t increases down the alley.
  var ELM_MENU=(function(plan){
    var door=plan.rows[2].lots.find(l=>l.id==="parcel-2-1-1").elmGround.east;
    function at(n,t,y=.3775){var [x,z]=door.world(n,t-2.55);return [x,y,z];}
    var id="elm-wind-bowl",route=plan.district.id+"-side-alley-2-6";
    var [x,y,z]=at(1.10,-.56,2.46),zone={x,y,z};
    var facilityId="metro/"+plan.district.id+"/"+id+"-counter";
    return {id,at,yaw:door.yaw,zone,route,facilityId,
      mission:{targets:[{id,kind:"object",objectId:facilityId,label:"把汤牌扳向这头",speaker:"风碗里 · 一碗汤",
        zone,reach:2,requiresSight:true,entry:id}],nodes:{
          [id]:{text:"哪头看见碗，哪头来喝汤。",choices:[{id:"close",label:"松手"}]}
      }}};
  })(INFILL.find(p=>p.district.id==="oldtown-east-courts"));
  function groundOutlines(plans){return Object.freeze(plans.flatMap(function(plan){
    return plan.rows.flatMap(function(row){
      return row.lots.filter(function(lot){return lot.elmGround||lot.steppedOutline;}).map(function(lot){
        return Object.freeze({id:(plan.parcelPrefix||"metro/"+plan.district.id+"/")+lot.id,points:lot.steppedOutline||lot.elmGround.contour});
      });
    });
  }));}
  function marketQuarterLayout(){
    var plan=pocketBlocks(layout(MARKET_QUARTER,Alley.parcels(MARKET_QUARTER,STYLES)));
    // Route pipes down the clear piers beyond the turning aprons.
    // Avoid the upper window cages, air units and court light arms.
    for(var row of plan.rows)for(var lot of row.lots){
      if(lot.id==="parcel-1-2-1")lot.riserX=lot.right-.70;
      if(lot.id==="parcel-1-3-1")lot.riserX=lot.left+3.48;
      if(lot.id==="parcel-2-0-1")lot.riserX=lot.right-.47;
      if(lot.id==="parcel-2-0-3")lot.riserX=lot.right-.91;
      if(lot.id==="parcel-2-3-2")lot.riserX=lot.left+3.36;
      if(lot.id==="parcel-1-3-3"||lot.id==="parcel-3-1-6")lot.eastRiser=true;
    }
    // Move the box, arm and lamp as one to the next masonry pier,
    // preserving the existing cross-street drain and pedestrian turns.
    for(var [street,side,x] of [["1-1-2",1,-792.91],["3-2-1",-1,-812.58],
        ["3-3-1",-1,-783.88],["3-1-1",1,-855.90]]){
      var court=plan.network.roads.find(r=>r.id==="banyan-lanes-court-"+street);
      court.servicePier={side,x};
    }
    return plan;
  }
  var MARKET_QUARTER_LAYOUT=marketQuarterLayout();
  // This quarter owns its existing walks, bridge and school approaches.
  // Modify the shared rows in place without adding duplicate addresses.
  function shidongLayout(id){
    var plan=pocketBlocks(MARKET_VILLAGES.planFor(id));
    // Measured from the west pier, outside the old corner turns, door
    // reveals, condenser brackets and projecting window cages.
    // On the north market, move the stall drain off the counter approach.
    var risers=id==="shidong-north"?{"5-0-2":7.80}:{
      "0-1-1":6.55,"0-1-2":9.05,
      "1-0-2":6.60,"1-0-3":4.85,"1-1-1":8.45,"1-1-2":9.15,"1-1-3":3.90,
      "2-0-3":8.15,"2-1-1":10.85,"2-1-2":4.95,"2-1-3":5.00,
      "3-1-1":3.95,"3-1-2":9.25,"4-1-1":8.50,
      "5-0-1":9.45,"5-0-2":5.30,"5-0-3":9.35,"5-1-1":8.17,"5-1-2":8.65,"5-1-3":8.50,
      "6-0-1":7.95,"6-0-2":5.05,"6-1-1":9.92,"6-1-2":2.57,"6-1-3":9.72,
      "7-0-1":5.40,"7-0-2":4.70,"7-1-1":8.80,"7-1-2":8.80
    };
    for(var row of plan.rows)for(var lot of row.lots){
      var at=risers[lot.id.slice(7)];
      if(at)lot.riserX=lot.left+at;
      // The market's narrow back streets double as residential turns.
      // Mount the meter labels above head height on their original drops.
      if(lot.street&&!lot.lowerHallHeight)lot.meterLabelHeight=2.74;
    }
    return plan;
  }
  var SHIDONG_SOUTH=shidongLayout("shidong-south"),SHIDONG_NORTH=shidongLayout("shidong-north");
  var WEAVERS=pocketBlocks(MARKET_VILLAGES.planFor("shijing-east"));
  var GROUND_OUTLINES=groundOutlines(INFILL),VILLAGE_OUTLINES=groundOutlines(LAYOUTS.concat(MARKET_QUARTER_LAYOUT,SHIDONG_SOUTH,SHIDONG_NORTH,WEAVERS,SHIJING.well,SHIJING.herbs,SHIJING.mill,SHIJING.tiles));
  var PARCELS=LAYOUTS.concat(INFILL,[MARKET_QUARTER_LAYOUT]);
  var NANCANG_LAYOUT=LAYOUTS.find(function(plan){return plan.district.id==="nancang";});
  var EARLIER_PARCELS=PARCELS.filter(function(plan){return plan!==NANCANG_LAYOUT&&plan!==MARKET_QUARTER_LAYOUT;});
  var MARKET_CROSS_WALK=[[-1052.5,.41,1669],[-1046.25,.389,1669],[-944.9,.389,1669],[-865,.38,1669],[-779,.36,1669]];
  var MARKET_SQUARE_WALK=[[-865,.38,1590],[-865,.38,1669],[-865,.38,1738.9],[-865,.36,1763.1],[-837.5,.36,1763.1]];
  var QUARTER_WALKS=[
    {id:"banyan-market-street",points:[[-865,.3775,1738.9],[-865,.3775,1865.8],[-790,.3775,1865.8]],speed:1.08,people:16,spread:.55,corridor:1.18},
    {id:"banyan-tree-court",points:[[-837.5,.3775,1763.1],[-837.5,.3775,1785.6],[-818.1,.3775,1785.6],
      [-818.1,.3775,1810.2],[-837.5,.3775,1810.2],[-837.5,.3775,1785.6]],speed:1.02,people:10,spread:.43,corridor:.83}
  ];
  var NANCANG_WALKS=[
    {id:"nancang-market-through",points:MARKET_CROSS_WALK,speed:1.09,people:23,spread:.67,corridor:1.45},
    {id:"nancang-market-square",points:MARKET_SQUARE_WALK,speed:1.05,people:15,spread:.63,corridor:1.42},
    {id:"nancang-market-fresh",points:[[-929,.38,1673.5],[-897.8,.38,1673.5],[-897.8,.38,1726.6],[-920.1,.38,1726.6]],speed:.96,people:8,spread:.50,corridor:1.03},
    {id:"nancang-market-veg",points:[[-800,.38,1664.2],[-832,.38,1664.2],[-832,.38,1609],[-809.6,.38,1609]],speed:.95,people:8,spread:.51,corridor:1.03},
    {id:"nancang-spine",points:[[-991.65,.41,1558.35],[-991.65,.389,1563.15],[-991.65,.389,1939.35],[-991.65,.41,1944.2],
      [-991.65,.27,1946.1],[-991.65,.27,1953.9],[-991.65,.41,1955.8],[-991.65,.389,1961.95],[-991.65,.389,2153.6],[-991.65,.41,2158.35]],
      speed:1.10,people:29,spread:.69,corridor:1.27},
    {id:"nancang-tailor-row",points:[[-1044.9,.3775,1815.9],[-945.8,.3775,1815.9]],speed:1.11,people:9,spread:.54,corridor:1.09},
    {id:"nancang-south-row",points:[[-1044.9,.3775,2042.6],[-945.8,.3775,2042.6]],speed:1.04,people:8,spread:.48,corridor:.95}
  ];
  // Keep the existing path order because it also assigns resident profiles.
  var WALK_PATHS=Object.freeze([
    {id:"rongqiao-market",points:[[-1420,.36,2304],[-1083,.36,2304]],speed:1.16,people:27,spread:.65,corridor:1.5},
    {id:"rongqiao-cross",points:[[-1250,.41,2182.4],[-1250,.3775,2188],[-1250,.36,2407]],speed:1.09,people:15,spread:.52,corridor:1.15},
    {id:"rongqiao-tea-corner",points:TEA_WALK,speed:.99,people:1,spread:.41,corridor:.72,phase:.57},
    {id:"tangxi-workshops",points:[[-1035,.36,2296],[-568,.36,2296]],speed:1.2,people:29,spread:.72,corridor:1.55},
    {id:"tangxi-spine",points:[[-837.5,.41,2182.4],[-837.5,.3775,2188.65],[-837.5,.36,2410]],speed:1.15,people:10,spread:.53,corridor:1.15},
    {id:"ferry-village-market",points:[[-862,.36,532.8],[-548,.36,532.8]],speed:1.13,people:19,spread:.62,corridor:1.3},
    {id:"ferry-village-spine",points:[[-704,.36,431],[-704,.36,636],[-704,.37,649.5]],speed:1.14,people:11,spread:.52,corridor:1.15},
    {id:"dock-village-market",points:[[1456.1,.41,-749],[1473,.3775,-749],[1715,.36,-749]],speed:1.14,people:17,spread:.65,corridor:1.4},
    {id:"dock-village-spine",points:[[1591.5,.36,-834],[1591.5,.36,-642]],speed:1.13,people:9,spread:.52,corridor:1.15},
    {id:"loom-court-spine",points:[[-1100.55,.405,1957.2],[-1100.55,.3775,1977.8],[-1100.55,.3775,2150.8],[-1100.55,.407,2156.7]],speed:1.08,people:15,spread:.52,corridor:.82},
    {id:"loom-market-west",points:[[-1433,.3775,2136.2],[-1348,.3775,2136.2]],speed:1.08,people:9,spread:.43,corridor:1.05},
    {id:"loom-market-east",points:[[-1220,.3775,2136.2],[-1077,.3775,2136.2]],speed:1.07,people:16,spread:.47,corridor:1.04}
  ].concat(INNER_STREETS.map(innerWalk),GALLERIES.filter(function(site){return site.district!=="nancang";}).map(upperWalk),ROOF_LINKS.map(roofWalk),
    ...EARLIER_PARCELS.map(function(layout){return layout.network.walks;}),...EARLIER_PARCELS.map(function(layout){return layout.frontage.walks;}),
    SERVICE_PASSAGES.map(function(room){
      return {id:room.id+"-walk",points:[[room.x-3.45,.378,room.north],[room.x-.54,.378,room.north],
        [room.x,.378,room.north+.63],[room.x,.378,room.south-.63],[room.x+.54,.378,room.south],
        [room.x+3.45,.378,room.south]],speed:1.03,people:2,corridor:.53,spread:.40,phase:.57};
    }),NANCANG_WALKS,NANCANG_LAYOUT.network.walks,NANCANG_LAYOUT.frontage.walks,
    GALLERIES.filter(function(site){return site.district==="nancang";}).map(upperWalk),SIDE_ROOMS.map(Amenities.walk),GALLERIES.map(dryingWalk),
    MARKET_QUARTER_LAYOUT.network.walks,MARKET_QUARTER_LAYOUT.frontage.walks,QUARTER_WALKS));
  var LANES=Object.freeze(PARCELS.flatMap(function(layout){return layout.network.roads.concat(layout.frontage.roads);}).concat(INNER_STREETS));
  var VENDORS=Object.freeze(LAYOUTS.flatMap(function(layout){
    return layout.rows.flatMap(function(row){
      return row.lots.map(Alley.vendor).filter(Boolean).map(function(person){
        person.id=layout.district.id+"-"+person.id;return person;
      });
    });
  }).concat(MARKET_STALLS.flatMap(function(stall,i){
    if(!stall.operator)return [];
    return [{id:"oldtown-stall-"+i,x:MARKET.x+stall.x+.15,y:.382,z:MARKET.z+stall.z-stall.side*1.23,
      yaw:stall.side>0?0:Math.PI,profile:stall.goods==="fish"?21:i%4===0?11:16,mode:"vendor",hallPitch:MARKET_COUNTERS[i]}];
  })).concat(MARKET_QUARTER_LAYOUT.rows.flatMap(function(row){
    return row.lots.map(Alley.vendor).filter(Boolean).map(function(person){person.id="banyan-lanes-"+person.id;return person;});
  })));
  var PASSAGES=Object.freeze([
    {id:"banyan-supply-alley",site:"metro/banyan-lanes",precise:true,
      points:[[-902.95,2.12,1784.85],[-902.95,2.12,1763.1],[-865,2.12,1763.1]]},
    {id:"banyan-market-street",site:"metro/banyan-lanes",precise:true,
      points:[[-865,2.20,1738.9],[-865,2.20,1865.8],[-790,2.20,1865.8]]},
    {id:"banyan-market-court",site:"metro/banyan-lanes",precise:true,
      points:[[-918,2.20,1763.1],[-837.5,2.20,1763.1],[-837.5,2.20,1785.6],[-818.1,2.20,1785.6],[-818.1,2.20,1810.2]]},
    {id:"rongqiao-shortcut",site:"metro/rongqiao",precise:true,points:[[-1250,2.45,2262.75],[-1140,2.45,2262.75],[-1140,2.45,2281.7],[-1250,2.45,2281.7],[-1250,2.45,2304]]},
    {id:"rongqiao-tea-pass",site:"metro/rongqiao",precise:true,points:TEA_WALK.map(function(p){return [p[0],2.10,p[2]];})},
    {id:"loom-court-market-turn",site:"metro/loom-court",precise:true,points:[[-1136,2.23,2136.20],[-1100.55,2.23,2136.20],[-1100.55,2.23,2122.5]]},
    {id:"loom-court-tight-turn",site:"metro/loom-court",precise:true,points:[
      [loomAlleyStart.x,loomAlleyStart.y,loomAlleyStart.z],[loomAlleyStart.x,loomAlleyStart.y,2033.15],[-1125.8,loomAlleyStart.y,2033.15]]},
    {id:"nancang-market-to-square",site:"metro/oldtown-market-hall",precise:true,
      points:[[-990.5,2.20,1669],[-865,2.20,1669],[-865,2.20,1741.8]]},
    {id:"nancang-market-two-doors",site:"metro/oldtown-market-hall",precise:true,
      points:[[-953.4,2.20,1669],[-779,2.20,1669]]},
    {id:"nancang-school-crossing",site:"metro/nancang",precise:true,
      points:[[-991.65,2.20,1933],[-991.65,2.20,1972]]}
  ].concat(SERVICE_PASSAGES.map(function(room){
    return {id:room.id,site:"metro/"+room.district,precise:true,points:[[room.x,2.12,room.north],[room.x,2.12,room.south]]};
  }),GALLERIES.map(function(site){
    return {id:site.id+"-underpass",site:"metro/"+site.district,precise:true,points:[[site.x,2.42,site.north],[site.x,2.42,site.south]]};
  }),ROOF_LINKS.map(function(link){
    return {id:link.id+"-flight",site:"metro/"+link.district,precise:true,
      points:[[link.x0-.14,link.y0+2.18,link.z],[link.x1+.14,link.y1+2.18,link.z]]};
  }),SIDE_ROOMS.map(Amenities.passage),GALLERIES.map(function(site){
    var d=site.drying;
    return {id:d.id+"-flight",site:"metro/"+site.district,precise:true,
      points:[[d.x,d.y+1.40,site.z-.58],[d.x,d.y+1.40,d.lineZ-.63]]};
  })));

  function roof(b,id,x,z,w,d,top,style,village,eastAccess,customRoof,roofStock){
    var form=style.form,cap={material:village?22:5,glyph:"/",wx:village?.37:2.1,wy:village?.38:1.7,trim:style.trim};
    var surveyed=roofStock!==undefined;
    if(village){
      var concrete=surveyed?Alley.villageDeck(style.roof,roofStock):style.roof.map(function(v,i){return v*.46+[.43,.42,.37][i]*.54;});
      b.part(id+"-roof-slab",x,top+.24,z,w+.31,.48,d+.31,concrete,{material:27,wx:1.23,wy:1.58,glyph:"."});
      if(form!=="gable"){
        b.part(id+"-roof-parapet-north",x-w*.10,top+.78,z-d*.49,w*.79,.60,.15,concrete,{material:23,glyph:":"});
        b.part(id+"-roof-parapet-east",x+w*.49,top+.78,z+d*.13,.15,.60,d*.70,concrete,{material:23,glyph:":"});
      }
    }else b.part(id+"-parapet",x,top+.24,z,w+.36,.48,d+.36,style.roof,cap);
    if(customRoof)return;
    if(form==="gable"){
      if(surveyed){Alley.villageGable(b,id+"-roof-gable",x,z,w,d,top+.48,style.roof,roofStock);return;}
      var pitch=.26,height=top+1.05;
      b.part(id+"-north-tiles",x,height,z-d*.22,w*.88,.3,d*.46,style.roof,Object.assign({pitch:-pitch},cap));
      b.part(id+"-south-tiles",x,height,z+d*.22,w*.88,.3,d*.46,style.roof,Object.assign({pitch:pitch},cap));
    }else if(form==="tank"){
      b.part(id+"-tank-plinth",x-w*.22,top+.83,z+d*.23,w*.31,.72,d*.34,style.wall,cap);
      b.cylinder(id+"-water-tank",x-w*.24,top+2.03,z+d*.24,w*.085,2.5,d*.08,"silver",{material:5,glyph:":",wx:1.8});
      b.part(id+"-roof-shed",x+w*.18,top+1.23,z-d*.17,w*.28,2.1,d*.27,style.roof,cap);
    }else if(form==="terrace"){
      b.part(id+"-roof-porch",x-w*.16,top+1.26,z-d*.16,w*.53,2.04,d*.46,style.wall,cap);
      b.part(id+"-roof-railing",x+w*.12,top+.88,z+d*.42,w*.70,.82,.16,style.trim,{material:10,wx:1.2,wy:1.6});
      if(surveyed)Alley.villageSheet(b,id+"-porch-tin",[x-w*.16,top+2.37,z-d*.16],[w*.57,d*.52],.03,style.roof,roofStock);
    }else if(form==="tin"){
      var shedX=x+w*(eastAccess?-.15:.16);
      var siding=surveyed?Alley.villageDeck(style.roof,roofStock+1):style.roof;
      b.part(id+"-tin-shed",shedX,top+1.36,z-d*.13,w*.48,2.24,d*.56,siding,cap);
      if(surveyed)Alley.villageSheet(b,id+"-tin-overhang",[shedX,top+2.59,z-d*.13],
        [w*.57,d*.62],roofStock%2?.030:-.034,style.trim,roofStock);
      else b.part(id+"-tin-overhang",shedX,top+2.56,z-d*.12,w*.57,.28,d*.62,style.trim,Object.assign({pitch:.13},cap));
    }else if(form==="stair"||form==="aerial"){
      var side=form==="stair"?1:-1,step=top+(form==="stair"?1.63:1.05);
      b.part(id+"-roof-stairs",x+w*.24*side,step,z+d*.19,w*.29,(step-top)*2,d*.43,style.roof,cap);
      if(surveyed)Alley.villageSheet(b,id+"-stair-tin",[x+w*.24*side,step*2-top+.083,z+d*.19],
        [w*.33,d*.48],side*.024,style.roof,roofStock);
      b.beam(id+"-aerial-mast",[x-w*.17*side,top,z-d*.22],[x-w*.17*side,top+4.2,z-d*.22],.13,style.trim,{material:5,glyph:"|"});
      b.part(id+"-aerial-crossbar",x-w*.17*side,top+3.64,z-d*.22,3.1,.12,.17,style.trim,{material:5,glyph:"-"});
    }else{
      var tall=form==="setback"?6.4:4.1;
      b.part(id+"-roof-pavilion",x+w*.08,top+tall/2,z-d*.08,w*.72,tall,d*.66,style.wall,{material:1,wx:style.pitch,wy:style.floor,trim:style.trim,detail:2});
      b.part(id+"-roof-coping",x+w*.08,top+tall+.36,z-d*.08,w*.74,.72,d*.69,style.trim,cap);
      b.part(id+"-mechanical-box",x-w*.22,top+tall+1.38,z-d*.19,w*.17,1.4,d*.21,style.roof,{material:5,glyph:":"});
    }
  }
  function elmSideDoor(lot,side,face){
    // Refit the old numbered utility door to the real local tangent. The
    // recess has the same width and depth; its lamp, pipe and mail slot turn
    // with the wall, instead of being left in the old travel lane.
    var civic=lot.type==="s"||lot.type==="g",w=civic?2.06:1.57;
    var north=lot.north-.06+(civic?1.43:1.18),south=lot.south+.06-(civic?1.02:.93);
    var z=north+(south-north)*(side<0?.67:.32),index=face.findIndex(function(p){return p[1]>z;});
    var a=face[index-1],d=face[index],length=Math.hypot(d[0]-a[0],d[1]-a[1]);
    var u=[(d[0]-a[0])/length,(d[1]-a[1])/length],x=a[0]+u[0]*(z-a[1])/u[1];
    var yaw=Math.atan2(u[0],u[1]);
    function world(n,t){return [x+n*u[1]+t*u[0],z-n*u[0]+t*u[1]];}
    var cut=[world(0,-w/2),world(-side*.94,-w/2),world(-side*.94,w/2),world(0,w/2)];
    return {side:side,yaw:yaw,world:world,w:w,edge:face.slice(0,index).concat(cut,face.slice(index))};
  }
  function elmSideFixtures(b,lot,door){
    var side=door.side,w=door.w;
    var fitted={
      part:function(id,x,y,z,dx,dy,dz,tint,opts){
        var p=door.world(x,z);
        b.part(id,p[0],y,p[1],dx,dy,dz,tint,Object.assign({},opts,{yaw:(opts?.yaw||0)+door.yaw}));
      },
      beam:function(id,a,c,width,tint,opts){
        var p=door.world(a[0],a[2]),q=door.world(c[0],c[2]);
        b.beam(id,[p[0],a[1],p[1]],[q[0],c[1],q[1]],width,tint,opts);
      }
    };
    Alley.sideEntry(fitted,lot,side<0?[0,.94,-w/2,w/2]:[-.94,0,-w/2,w/2],side);
  }
  function elmFaceDoor(lot,side){
    var civic=lot.type==="s"||lot.type==="g",primary=side<0;
    var width=primary?(civic?4.46:lot.type==="a"?3.32:2.43):(civic?2.56:1.80);
    var z=primary?lot.north-.06:lot.south+.06;
    var depth=primary?(civic?1.43:1.18):(civic?1.02:.93);
    var x=Alley.podiumEntrance(lot,primary),inner=z-side*depth,a=x-width/2,d=x+width/2;
    return {side:side,z:z,inner:inner,edge:[[a,z],[a,inner],[d,inner],[d,z]]};
  }
  function elmCap(b,id,points,y,tint,material){
    // Ear clipping, rather than the generic loft's centre fan, keeps solid
    // roof triangles out of a concave wall/door recess.
    var work=points.slice(),cross=function(a,c,d){return (c[0]-a[0])*(d[1]-a[1])-(c[1]-a[1])*(d[0]-a[0]);};
    var normal=0,count=0;
    for(var i=0;i<work.length;i++)normal+=work[i][0]*work[(i+1)%work.length][1]-work[i][1]*work[(i+1)%work.length][0];
    var sign=Math.sign(normal),point=function(p){return [p[0],y,p[1]];};
    while(work.length>3){
      var clipped=false;
      for(var i=0;i<work.length;i++){
        var a=work[(i+work.length-1)%work.length],c=work[i],d=work[(i+1)%work.length],turn=sign*cross(a,c,d);
        if(Math.abs(turn)<.000001){work.splice(i,1);clipped=true;break;}
        if(turn<0||work.some(function(p){return p!==a&&p!==c&&p!==d&&
          sign*cross(a,c,p)>=-.000001&&sign*cross(c,d,p)>=-.000001&&sign*cross(d,a,p)>=-.000001;}))continue;
        b.triangle(id+"-"+count++,[point(a),point(c),point(d)],tint,material);
        work.splice(i,1);clipped=true;break;
      }
      if(!clipped)throw new Error("East Elm podium contour intersects: "+id);
    }
    if(Math.abs(cross(work[0],work[1],work[2]))>.000001)
      b.triangle(id+"-"+count,work.map(point),tint,material);
  }
  function elmMasonry(b,id,ring,base,cap,north,south,plinth,brick){
    // Solid WASM cores stay inside the shell (and behind the original display
    // recesses). Subdivide by actual slant; one large conservative box would
    // leave a hidden spawnable wedge next to these diagonal walls.
    var breaks=[north,south].concat(ring.map(function(p){return p[1];}).filter(function(z){return z>north&&z<south;}));
    breaks=Array.from(new Set(breaks)).sort(function(a,c){return a-c;});
    function span(z){
      var hits=[];
      for(var i=0;i<ring.length;i++){
        var a=ring[i],c=ring[(i+1)%ring.length];
        if((a[1]>z)!==(c[1]>z))hits.push(a[0]+(c[0]-a[0])*(z-a[1])/(c[1]-a[1]));
      }
      return hits.sort(function(a,c){return a-c;});
    }
    for(var i=1;i<breaks.length;i++){
      var lo=breaks[i-1],hi=breaks[i],size=hi-lo;
      if(size<.002)continue;
      var inner=Math.min(.003,size*.045),u=span(lo+inner),v=span(hi-inner);
      var change=Math.max(0,...u.map(function(x,j){return Math.abs(x-v[j]);}));
      // The two opposing collision skins (shell plus inscribed brick)
      // bound the largest opening across one step to under .36 m, less
      // than the .44 m diameter of the smallest legal standing probe.
      var steps=Math.max(1,Math.ceil(change/.33)),dz=size/steps,gap=Math.min(.003,dz*.08);
      for(var j=0;j<steps;j++){
        var z0=lo+dz*j+gap,z1=lo+dz*(j+1)-gap,first=span(z0),last=span(z1);
        for(var k=0;k<first.length;k+=2){
          var left=Math.max(first[k],last[k])+.017,right=Math.min(first[k+1],last[k+1])-.017;
          if(right-left>.035)b.part(id+"-elm-masonry-"+i+"-"+j+"-"+k,
            (left+right)/2,(base+cap)/2,(z0+z1)/2,right-left,cap-base-.017,z1-z0,plinth,brick);
        }
      }
    }
  }
  function elmGround(lot,westFace,eastFace){
    var west=elmSideDoor(lot,-1,westFace),east=elmSideDoor(lot,1,eastFace);
    var north=elmFaceDoor(lot,-1),south=elmFaceDoor(lot,1);
    var contour=north.edge.concat(east.edge,south.edge.slice().reverse(),west.edge.slice().reverse()).map(Object.freeze);
    // Before the four recessed doors are cut, keep the actual structural
    // vertices. Recesses must not turn a rectangular building into a pass.
    return {west:west,east:east,north:north,south:south,contour:Object.freeze(contour),
      envelope:Object.freeze(eastFace.concat(westFace.slice().reverse()))};
  }
  function elmBuilding(b,lot,base,podium,finish){
    var id=lot.id,{west,east,north,south,contour}=lot.elmGround;
    var cap=base+podium,plinth=finish.plinth.map(function(v,i){return v*.76+lot.style.roof[i]*.24;});
    var brick={material:23,wx:.73,wy:.4,detail:lot.type==="s"||lot.type==="g"?2:0,glyph:":"};
    // Each side gets one full-height wall pair, rather than abutting
    // upper and lower pairs. The shop windows on the two straight faces
    // still start above a .62 m belt. No geometry covers the glass.
    var eastStart=north.edge.length,westStart=eastStart+east.edge.length+south.edge.length;
    for(var i=0;i<contour.length;i++){
      var flank=(i>=eastStart&&i<eastStart+east.edge.length-1)||(i>=westStart&&i<contour.length-1);
      var a=contour[i],c=contour[(i+1)%contour.length],top=flank?cap:base+.62;
      var tag=id+"-elm-podium-0-"+i;
      var u=[a[0],base,a[1]],v=[c[0],base,c[1]],w=[c[0],top,c[1]],q=[a[0],top,a[1]];
      b.triangle(tag+"a",[u,v,w],plinth,brick);
      b.triangle(tag+"b",[u,w,q],plinth,brick);
    }
    elmCap(b,id+"-elm-podium-cap",contour,cap,finish.frame,{material:27,wx:.78,wy:.63});
    elmMasonry(b,id,contour,base,cap,north.inner,south.inner,plinth,brick);
    // The street-facing shops, display recesses and the original north and
    // south thresholds stay at their surveyed positions above the belt.
    Alley.frontages(b,lot,podium,finish,true);
    for(var door of [west,east]){
      elmSideFixtures(b,Object.assign({},lot,{recessedSideHoods:true}),door);
      if(door.apron>0){
        var step=door.world(door.side*door.apron*.5,0);
        b.part(id+"-side-step-"+door.side,step[0],.346,step[1],door.apron+.08,.066,door.w-.02,
          finish.walk,{material:24,wx:.57,wy:.38});
      }
      var p=door.world(-door.side*.47,0);
      b.part(id+"-side-lintel-"+door.side,p[0],base+(podium+2.82)/2,p[1],.94,podium-2.82,door.w,plinth,
        Object.assign({yaw:door.yaw},brick));
    }
    // All higher floors start inside the real polygon's narrowest envelope.
    // Preserve each address's height, wardrobe seeds and roof typology.
    var left=Math.max.apply(Math,west.edge.map(function(p){return p[0];}))+1.15;
    var right=Math.min.apply(Math,east.edge.map(function(p){return p[0];}))-1.15;
    BlockBuildings.draw(b,Object.assign({},lot,{x:(left+right)/2,w:right-left,d:lot.d-4.1}),base,podium,finish);
  }
  function building(b,lot,village,finish){
    var id=lot.id,x=lot.x,z=lot.z,w=lot.w,d=lot.d,h=lot.h,style=lot.style,base=.36,top=base+h;
    // Optional, offline-only authored inventory. This runs before dispatch,
    // including buildings whose lower floor has its own specialist author.
    if(b.indexBuilding)b.indexBuilding(lot,village,base);
    if(village){
      var plot=Alley.facade(b,lot);
      if(lot.verandah)marketVerandah(b,lot);
      if(lot.sideRoom){
        if(lot.sideRoom.author)lot.sideRoom.author(b);else Amenities.draw(b,lot.sideRoom);
      }
      roof(b,id,plot.x,plot.z,plot.w,plot.d,top,style,true,lot.roofEastAccess,lot.customRoof,lot.roofStock);
      return;
    }
    var podium=lot.type==="s"?4.65:3.55;
    if(lot.elmGround){elmBuilding(b,lot,base,podium,finish);return;}
    var upper=lot;
    if(lot.steps){
      // The upper storeys and roof stand on the narrowest solid section.
      // Existing doorway and display kits remain on the original parcel.
      var left=lot.left,right=lot.right;
      for(var step of lot.steps){
        if(step.side<0)left=Math.max(left,step.face);
        else right=Math.min(right,step.face);
      }
      x=(left+right)/2;w=right-left-.74;
      upper=Object.assign({},lot,{x:x,w:w,left:x-w/2,right:x+w/2});
    }
    if(lot.riverTerrace)RiverTerrace.office(b,lot,base,podium);
    else if(finish)BlockBuildings.draw(b,upper,base,podium,finish);
    else{
      roof(b,id,x,z,w,d,top,style,false);
      b.part(id+"-wall",x,base+podium+(h-podium)/2,z,w,h-podium,d,style.wall,Alley.windowOptions(lot));
      b.part(id+"-roof-equipment-screen",x-w*.23,top+1.08,z+d*.32,w*.32,1.12,.13,style.trim,{material:10,wx:1.28,wy:1.55,glyph:"|"});
    }
    b.part(id+"-street-cornice",x,base+podium,z,w+.42,.31,d+.42,finish?finish.frame:style.trim,{material:5,glyph:"-"});
    Alley.frontages(b,lot,podium,finish);
  }
  function marketVerandah(b,lot){
    var id=lot.id+"-verandah",side=lot.street,x=lot.x-lot.w*.025,face=lot.z+lot.d*.5*side;
    var span=lot.w*lot.verandah[0],depth=lot.verandah[1],tile=lot.verandah[2];
    var middle=face+side*depth*.47,edge=face+side*depth,steel=[.36,.39,.35];
    b.part(id+"-soffit",x,5.69,middle,span+.23,.25,depth+.19,tile,{material:27});
    b.part(id+"-skirt",x,6.08,edge,span,.56,.14,tile,{material:23,wx:.205,wy:.151,glyph:":"});
    var glass=Object.assign(Alley.windowOptions(lot),{wx:span/3,wy:2.21,detail:.82,phase:.76,parameter:.13});
    b.part(id+"-enclosure",x,7.37,middle,span,2.21,depth+.09,tile,glass);
    b.part(id+"-cornice",x,8.56,middle,span+.22,.18,depth+.16,tile,{material:27});
    b.part(id+"-rain-flashing",x,8.67,middle,span+.30,.076,depth+.21,steel,{pitch:side*.062,material:22,wy:.18});
    for(var end of [-1,1]){
      var bearing=x+end*(span/2-.18);
      b.beam(id+"-bracket-"+end,[bearing,4.98,face+.022*side],[bearing,5.57,edge-.11*side],.09,steel,{material:21});
      b.part(id+"-rail-upright-"+end,bearing,7.19,edge+.076*side,.054,1.26,.064,steel,{material:21});
    }
    b.part(id+"-rail",x,7.75,edge+side*.086,span-.26,.055,.051,steel,{material:21});
    b.part(id+"-towel",x+span*.22,7.32,edge+side*.14,.51,.64,.028,[.69,.53,.37],{material:13,glyph:"~",solid:false});
  }
  function clothesline(b,wire,i){
    var x=wire[0],z=wire[1],half=wire[2]/2,y=wire[3],id="laundry-"+i;
    b.beam(id+"-north",[x-.65,y,z-half],[x,y-.31,z],.09,"silver",{material:5,glyph:"/"});
    b.beam(id+"-south",[x,y-.31,z],[x+.65,y,z+half],.09,"silver",{material:5,glyph:"/"});
    b.part(id+"-sheet",x-.28,y-.82,z-half*.47,.13,1.13,1.17,i%2?"pink":"ivory",{material:5,glyph:"-"});
    b.part(id+"-shirt",x+.45,y-.63,z+half*.61,.12,.74,.82,i%2?"teal":"gold",{material:5,glyph:":"});
  }
  function marketStall(b,stall,index){
    var x=stall[0],z=stall[1],goods=stall[2],fittings=stall[3],id="stall-"+index;
    if(goods==="tools"){
      b.part(id+"-workbench",x,1.02,z,1.96,1.31,.92,"silver",{material:5,glyph:"-",trim:"blue"});
      b.cylinder(id+"-compressor",x+.52,1.89,z,.26,.88,.23,"teal",{material:5,glyph:":"});
      b.cylinder(id+"-tire",x-1.22,.69,z,.42,.65,.36,"ink",{material:5,glyph:"o"});
      return;
    }
    var wood=goods==="fish"?[.34,.39,.36]:[.43,.32,.22];
    var surface=fittings?{material:21,glyph:"-"}:{material:26,glyph:"-"};
    for(var leg of [[-.98,-.33],[-.98,.33],[.98,-.33],[.98,.33]]){
      b.part(id+"-leg-"+leg.join("-"),x+leg[0],.82,z+leg[1],.091,.90,.095,wood,{material:26,glyph:"|"});
    }
    b.part(id+"-worktop",x,1.29,z,2.28,.14,.91,fittings||wood,surface);
    b.part(id+"-lower-rack",x,.68,z,2.03,.075,.71,wood,surface);
    b.part(id+"-box-under-counter",x-.58,.84,z+.04,.73,.25,.53,[.36,.39,.31],{material:22,wy:.057,glyph:"="});
    b.part(id+"-scale-base",x+.94,1.375,z-.29,.29,.092,.24,[.49,.53,.49],{material:21,glyph:"="});
    b.part(id+"-scale-tray",x+.94,1.46,z-.29,.28,.039,.21,[.66,.69,.66],{material:21,glyph:"-"});
    var colors=goods==="fish"?[[.56,.64,.62],[.33,.47,.52],[.72,.72,.64]]:
      goods==="fruit"?[[.76,.46,.15],[.59,.24,.15],[.74,.57,.26]]:[[.32,.46,.21],[.44,.53,.26],[.24,.39,.27]];
    [-.69,0,.69].forEach(function(offset,i){
      var tray=fittings||[.60,.46,.29],cx=x+offset,cy=1.39;
      b.part(id+"-tray-"+i,cx,cy,z,.64,.087,.74,tray,surface);
      for(var side of [-1,1]){
        b.part(id+"-rim-x-"+i+"-"+side,cx+side*.303,cy+.083,z,.033,.15,.74,tray,{material:22,glyph:"-"});
        b.part(id+"-rim-z-"+i+"-"+side,cx,cy+.083,z+side*.354,.64,.15,.033,tray,{material:22,glyph:"-"});
      }
      for(var j=0;j<6;j++){
        var px=cx+(j%3-1)*.176,pz=z+(j<3?-.16:.15),tag=id+"-goods-"+i+"-"+j;
        var tint=colors[(i+j%2)%colors.length],py=cy+.113+(j%2)*.017;
        if(goods==="fish"){
          var heading=(j%2?1:-1),slip=.035*heading;
          b.ball(tag,px,py,pz,.063,.057,.161,tint,{material:21,yaw:slip,solid:false});
          b.triangle(tag+"-tail",[[px-.048,py,pz-.197],[px+.047,py,pz-.202],[px,py+.022,pz-.12]],tint,{material:21,solid:false});
          b.ball(tag+"-eye",px+.018,py+.043,pz+.119,.011,.010,.009,"ink",{solid:false});
        }else if(goods==="fruit"){
          var size=.064+((i+j)%3)*.007;
          b.ball(tag,px,py,pz,size,size*.95,size,tint,{material:4,phase:j,solid:false});
          b.ball(tag+"-stem",px+.012,py+size*.91,pz,.011,.017,.011,[.27,.24,.15],{solid:false});
        }else{
          b.ball(tag,px,py,pz,.104,.080,.102,tint,{material:4,phase:j,solid:false});
          b.ball(tag+"-top-leaf",px+.027,py+.055,pz-.014,.068,.030,.066,tint.map(function(v){return v*1.21;}),
            {material:4,phase:j,solid:false,yaw:j*.63});
        }
      }
    });
    // In a narrow mouth the floor basket would sit in the west
    // shoulder of the walk. It fits the clear half of the lower shelf.
    var inRack=stall[4]==="rack";
    b.part(id+"-basket",x+(inRack?.48:1.56),inRack?.9375:.60,z,.52,.44,.62,wood,{material:22,wy:.052,glyph:":"});
  }
  // One recipe per authored site. A replay verifies the full retained
  // sequence against the actual packet, including every shelf and lamp.
  function streetBatch(b,key,visit,detailFor){
    var run={alley:key,at:b.objects.length,kept:0,relief:0},out=Object.create(b);
    out.record=function(label,v){
      var detail=detailFor(label,v);
      if(visit){
        visit(run.kept,detail,v);
        if(detail)b.record(label,v);
      }else{
        // Validate every id and float, including rows which can be
        // re-authored at upload. Never detach an earlier object.
        b.record(label,v);
        if(detail)b.objects.pop();
      }
      if(detail)run.relief++;else run.kept++;
    };
    return {out:out,finish:function(){
      if(!visit&&run.relief)b.paintRuns.push(run);
      return run;
    }};
  }
  function oldtownMarket(builder,visit){
    // The same trays are filled in the same order for the full inventory
    // and the renderer. Physical cases, goods labels and lights stay put.
    var batch=(visit||builder.paintRuns)&&streetBatch(builder,"oldtown-market-hall",visit,function(label,v){
      return /^stall-\d+-goods-/.test(label)&&!v[17]&&v[v[16]===3?14:12]===0;
    });
    var b=batch?batch.out:builder;
    var m=MARKET,paint=[.53,.58,.49],base=[.32,.44,.38],steel=[.30,.35,.34],tile=[.54,.53,.45];
    var posts={material:21,glyph:"|"},screen={material:10,wx:.75,wy:.78,glyph:"+"};
    builder.site("oldtown-market-hall","老城街市 · 南倉里",m.x,m.z,
      "四面开门的有顶街市，鲜货、时菜和生果分摊陈列，十字通道接南倉里与榕树广场",function(){
      var middle=(m.north+m.south)/2,length=m.south-m.north;
      b.part("washable-floor",0,.278,middle,143.4,.208,length+.4,tile,{material:24,wx:1.12,wy:1.18});
      b.part("main-aisle-terrazzo",0,.381,0,143.0,.008,9.8,[.41,.44,.41],{material:24,wx:.83,wy:.87,solid:false});
      b.part("square-aisle-terrazzo",0,.386,middle,9.4,.008,length,[.43,.46,.42],{material:24,wx:.83,wy:.87,solid:false});
      for(var side of [-1,1]){
        b.part("west-apron-gutter-"+side,-76.6,.389,side*4.66,10.6,.014,.16,steel,{material:22,wy:.085,solid:false});
        b.part("hall-gutter-"+side,side*5.42,.386,middle,.18,.012,length-1.8,steel,{material:22,wx:.091,solid:false});
      }
      [m.north,m.south,m.west,m.east].forEach(function(at,face){
        var across=face<2,low=across?m.west:m.north,high=across?m.east:m.south,door=across?5.15:5.45;
        var outside=face%2?1:-1,id="face-"+face;
        function wall(tag,along,y,width,height,depth,tint,options,out){
          b.part(id+"-"+tag,across?along:at+(out||0),y,across?at+(out||0):along,
            across?width:depth,height,across?depth:width,tint,options);
        }
        [[low,-door],[door,high]].forEach(function(span,wing){
          var len=span[1]-span[0],x=(span[0]+span[1])/2,tag="wing-"+wing;
          wall(tag+"-glazed-brick",x,1.28,len,1.80,.66,base,{material:23,wx:.41,wy:.235});
          wall(tag+"-sloped-sill",x,2.21,len,.16,.78,[.61,.60,.51],{material:27});
          wall(tag+"-security-screen",x,3.12,len,1.72,.19,steel,screen);
          wall(tag+"-upper-band",x,4.36,len,.80,.50,paint,{material:23,wx:.41,wy:.235});
          wall(tag+"-vent-shadow",x,6.47,len,3.44,.34,[.30,.35,.31],{material:22,wy:.21});
          for(var bay=0;bay<=6;bay++){
            var p=span[0]+len*bay/6;
            wall(tag+"-pier-"+bay,p,4.43,.61,8.10,.78,paint,{material:27,glyph:"|"});
          }
        });
        wall("entry-head",0,6.46,door*2,3.52,.56,paint,{material:23,wx:.41,wy:.235});
        wall("drip-moulding",(low+high)/2,8.31,high-low,.21,.84,steel,{material:21});
        wall("sunshade",0,4.44,door*2+.94,.22,2.70,[.41,.45,.38],{material:22,wy:.28},outside*1.05);
        for(var end of [-1,1]){
          var jamb=end*(door-.05),start=at+outside*.39,tip=at+outside*2.09;
          b.beam(id+"-bracket-"+end,across?[jamb,3.47,start]:[start,3.47,jamb],
            across?[jamb,4.33,tip]:[tip,4.33,jamb],.105,steel,posts);
        }
        var yaw=[Math.PI,0,-Math.PI/2,Math.PI/2][face],signAt=at+outside*2.32;
        Alley.chineseSign(b,id+"-market-sign",across?0:signAt,4.85,across?signAt:0,5.8,1.08,yaw,23,steel,false);
      });
      var frames=[-64,-45,-26,-7,7,26,45,63],bays=[-72.65,-36,0,36,72.65];
      bays.slice(1).forEach(function(right,bay){
        var left=bays[bay],ridge=(left+right)/2,eave=8.61,rise=[2.39,3.42,2.76,2.08][bay];
        var half=(right-left)/2,roll=Math.atan2(rise,half),roof=[.33+bay*.023,.40+bay*.015,.39+bay*.016];
        for(var side of [-1,1]){
          var tag="roof-"+bay+"-"+side,edge=ridge+side*half,glass=bay===1||bay===2?1.25:.63;
          b.part(tag+"-steel",(edge+ridge+side*glass)/2,eave+rise*(half-glass)/(2*half),middle,
            (half-glass+.04)/Math.cos(roll),.15,length+2.6,roof,{roll:-side*roll,material:22,wx:.36,wy:.32,glyph:"/"});
          b.glass(tag+"-skylight",ridge+side*glass/2,eave+rise*(1-glass/(2*half)),middle,glass/Math.cos(roll),.11,length+.8,
            [.53,.63,.61],{roll:-side*roll,material:16});
          [m.north,m.south].forEach(function(z,i){
            b.triangle(tag+"-gable-"+i,[[edge,eave-.34,z],[ridge,eave-.34,z],[ridge,eave+rise,z]],paint,{material:22,wy:.20});
          });
        }
        b.part("ridge-"+bay,ridge,eave+rise+.095,middle,.26,.18,length+2.7,steel,{material:21,glyph:"-"});
        frames.forEach(function(z,i){
          var id="frame-"+bay+"-"+i;
          b.beam(id+"-tie",[left,eave-.43,z],[right,eave-.43,z],.25,steel,posts);
          b.beam(id+"-west-rafter",[left,eave-.18,z],[ridge,eave+rise-.19,z],.19,steel,posts);
          b.beam(id+"-east-rafter",[ridge,eave+rise-.19,z],[right,eave-.18,z],.19,steel,posts);
          b.beam(id+"-king-post",[ridge,eave-.43,z],[ridge,eave+rise-.19,z],.13,steel,posts);
          if(bay===1||bay===3){
            b.part(id+"-column",left,4.25,z,.42,7.74,.45,steel,posts);
            b.part(id+"-column-shoe",left,.62,z,.67,.476,.66,base,{material:23,glyph:"+"});
          }
        });
      });
      frames.forEach(function(z,i){
        var id="aisle-portal-"+i;
        b.part(id+"-head",0,7.91,z,11.86,.51,.43,steel,posts);
        for(var side of [-1,1]){
          b.part(id+"-post-"+side,side*5.74,4.15,z,.41,7.54,.45,steel,posts);
          b.part(id+"-base-"+side,side*5.74,.62,z,.62,.476,.64,base,{material:23});
          b.beam(id+"-brace-"+side,[side*5.70,6.91,z],[side*4.39,7.72,z],.13,steel,posts);
        }
      });
      for(var x of [-36,36]){
        b.part("valley-tray-"+x,x,8.47,middle,.83,.16,length+2.8,steel,{material:21});
        for(var z of [m.north-1.02,m.south+1.02]){
          b.cylinder("downpipe-"+x+"-"+z,x,4.52,z,.13,7.76,.13,steel,posts);
          b.part("catchpit-"+x+"-"+z,x,.39,z,.56,.021,.48,steel,{material:22,wx:.08,solid:false});
        }
      }
      MARKET_STALLS.forEach(function(stall,i){
        var x=stall.x,z=stall.z,side=stall.side,tag="pitch-"+i;
        var back=z-side*2.68,fish=stall.goods==="fish";
        marketStall(b,[x,z,stall.goods,fish?[.57,.66,.65]:null],i);
        b.part(tag+"-rack",x,1.07,back,2.38,1.36,.56,fish?steel:base,{material:22,wy:.14});
        b.part(tag+"-worktop",x,1.78,back,2.42,.12,.63,paint,{material:21});
        b.part(tag+"-stacked-crates",x-.75,2.03,back,.68,.38,.48,fish?[.46,.61,.60]:[.58,.40,.25],{material:22,wy:.065});
        var fascia=fish?[.30,.56,.57]:i%3===0?[.72,.30,.20]:[.72,.49,.24],lit=i%3!==2;
        b.part(tag+"-price-strip",x,2.71,z,2.12,.28,.055,fascia,{material:23,glyph:"="});
        b.part(tag+"-strip-light",x,2.54,z,.92,.063,.13,fish?[.84,.91,.91]:[.94,.86,.67],
          {material:6,emission:lit?2.36:1.39,parameter:lit?10:0,detail:i%11===0?0:Lighting.MARKET_LENS,solid:false,glyph:"-"});
        b.part(tag+"-strip-housing",x,2.62,z,1.10,.10,.19,steel,posts);
        for(var end of [-1,1]){
          var upright=x+end*1.09;
          b.part(tag+"-upright-"+end,upright,2.42,back,.058,1.50,.065,steel,posts);
          b.beam(tag+"-cantilever-"+end,[upright,3.13,back],[upright,2.86,z],.062,steel,posts);
          b.beam(tag+"-knee-"+end,[upright,2.62,back],[upright,3.02,back+side*1.18],.053,steel,posts);
        }
        b.part(tag+"-fitting-rail",x,2.87,z,2.21,.095,.089,steel,posts);
        b.part(tag+"-fitting-post",x,2.729,z,.09,.173,.074,steel,posts);
        if(fish){
          b.part(tag+"-sink-back",x+.67,1.86,back,.82,.13,.49,[.57,.63,.62],{material:21});
          b.beam(tag+"-tap-neck",[x+.88,1.91,back-side*.15],[x+.88,2.15,back-side*.15],.055,steel,posts);
          b.beam(tag+"-tap-spout",[x+.88,2.15,back-side*.15],[x+.88,2.13,back+side*.079],.044,steel,posts);
          b.beam(tag+"-sink-drain",[x+1.16,1.72,back],[x+1.16,.42,back],.065,[.55,.54,.44],posts);
        }else if(i%3!==1){
          var cloth=[.58,.35,.24],gutter=z-side*1.06;
          if(i%3===2)cloth=[.58,.60,.42];
          b.part(tag+"-canvas",x,3.005,gutter,2.22,.054,2.25,cloth,{pitch:side*.106,material:13,solid:false});
          b.part(tag+"-canvas-hem",x,2.865,z+side*.061,2.22,.16,.028,cloth,{material:13,solid:false});
        }
        for(var price of [-.71,.71]){
          var ticket=[.88,.82,.60];
          b.part(tag+"-paper-tag-"+price,x+price,1.585,z+side*.32,.118,.116,.015,ticket,{material:23,solid:false,glyph:":"});
        }
      });
      for(var side of [-1,1]){
        Alley.chineseSign(b,"seafood-"+side,side*30.8,3.65,7.7,4.05,.74,Math.PI,24,steel,true);
        Alley.chineseSign(b,"produce-"+side,side*30.8,3.65,-7.7,4.05,.74,0,25,steel,true);
        for(var dz of [-1,1]){
          for(var dx of [-1,1]){
            b.beam("sign-suspension-"+side+"-"+dz+"-"+dx,[side*30.8+dx*1.46,4,dz*7.7],
              [side*30.8+dx*1.46,8.39,dz*7],.039,steel,posts);
          }
        }
      }
      [[-66.2,-29.3],[67.3,31.6]].forEach(function(p,i){
        var id="delivery-trolley-"+i,x=p[0],z=p[1],frame=[.37,.47,.44];
        b.part(id+"-deck",x,.69,z,1.09,.10,1.53,frame,{material:21,glyph:"-"});
        for(var end of [-1,1]){
          for(var side of [-1,1]){
            b.cylinder(id+"-caster-"+end+"-"+side,x+side*.45,.535,z+end*.63,.159,.065,.159,"ink",
              {yaw:Math.PI/2,pitch:Math.PI/2,material:21,glyph:"o"});
          }
          b.beam(id+"-handle-post-"+end,[x+end*.44,.70,z-.61],[x+end*.44,1.62,z-.73],.059,frame,posts);
        }
        b.beam(id+"-handle",[x-.44,1.62,z-.73],[x+.44,1.62,z-.73],.062,frame,posts);
        b.part(id+"-crate",x,.91,z+.12,.88,.33,.96,[.48,.40,.26],{material:22,wy:.065});
        b.part(id+"-foam-box",x,1.10,z+.12,.82,.074,.92,[.72,.73,.62],{material:24,glyph:"-"});
      });
    },{kind:"market"});
    if(batch)return batch.finish();
  }
  function nancangCrossings(b){
    b.site("nancang-crossings","南倉里 · 路口",0,0,"街市西口接南倉里，小學橫街兩側有緩坡與行人過路線",function(){
      Alley.approach(b,{id:"market-west-apron",axis:"x",cross:1669,start:-946.8,end:-936.3,low:.389,high:.382,width:10.55});
      Alley.approach(b,{id:"yung-shu-pavement",axis:"x",cross:1669,start:-1051.5,end:-1046.2,low:.41,high:.389,width:4.7});
      var x=-991.65;
      Alley.approach(b,{id:"centre-street-entry",axis:"z",cross:x,start:1558.3,end:1563.3,low:.41,high:.389,width:4.36});
      Alley.approach(b,{id:"south-street-entry",axis:"z",cross:x,start:2153.45,end:2158.4,low:.389,high:.41,width:4.36});
      Alley.approach(b,{id:"crossing-north-sidewalk",axis:"z",cross:x,start:1938.7,end:1944.87,low:.389,high:.41,width:3.9});
      Alley.approach(b,{id:"crossing-north-ramp",axis:"z",cross:x,start:1944.85,end:1946.08,low:.41,high:.27,width:3.9});
      Alley.approach(b,{id:"crossing-south-ramp",axis:"z",cross:x,start:1953.92,end:1955.15,low:.27,high:.41,width:3.9});
      Alley.approach(b,{id:"crossing-south-sidewalk",axis:"z",cross:x,start:1955.13,end:1962.2,low:.41,high:.389,width:3.9});
      for(var i=0;i<9;i++){
        b.part("zebra-"+i,x,.286,1946.4+i*.90,3.74,.018,.43,[.78,.76,.65],{material:8,glyph:"-",solid:false});
      }
      for(var side of [-1,1]){
        b.part("tactile-"+side,x,.418,1950+side*5.81,3.68,.026,.42,[.64,.51,.31],
          {material:24,wx:.091,wy:.104,glyph:"+",solid:false});
      }
    },{kind:"crossing"});
  }
  function marketQuarterDetails(b){
    b.site("banyan-court-life","榕樹里 · 街邊生活",0,0,"舊牆塗鴉、修補告示、停放單車與待清運雜物沿真實牆面佈置，保留榕樹小院與補貨通道",function(){
      var steel=[.31,.35,.33],paper=[.64,.61,.48],rust=[.43,.28,.19],wood=[.43,.33,.24];
      b.part("notice-cabinet",-841.82,1.92,1796.8,2.04,1.12,.11,steel,{yaw:Math.PI/2,material:21});
      b.part("notice-cork",-841.75,1.92,1796.8,1.87,.96,.022,[.39,.31,.21],{yaw:Math.PI/2,material:26});
      [[-.54,.16,.38,.39],[.02,.09,.43,.50],[.57,-.08,.36,.48]].forEach(function(p,i){
        b.part("notice-paper-"+i,-841.727,1.92+p[1],1796.8+p[0],p[2],p[3],.014,paper,{yaw:Math.PI/2,material:24,solid:false});
        for(var row=0;row<3;row++)b.part("notice-writing-"+i+"-"+row,-841.714,2.01+p[1]-row*.07,1796.8+p[0],p[2]*.72,.012,.008,steel,{yaw:Math.PI/2,material:21,solid:false});
      });
      b.part("notice-rain-cap",-841.66,2.54,1796.8,2.21,.081,.46,steel,{yaw:Math.PI/2,pitch:.07,material:22,wy:.11});
      Alley.repairBike(b,"neighbour-bicycle",-790.25,1801.5);
      Alley.repairBike(b,"delivery-bicycle",-790.10,1804.1);
      b.part("delivery-basket",-790.10,1.22,1804.81,.43,.31,.42,wood,{material:22,wy:.073});
      b.part("basket-liner",-790.10,1.40,1804.81,.44,.045,.43,[.55,.53,.43],{material:13});
      b.part("repainted-wall-patch",-870.713,1.69,1793.2,.018,1.89,5.92,[.43,.45,.37],{material:23,wx:.43,wy:.34,solid:false});
      var strokes=[[[0,1.1],[.18,.27],[.76,.16]],[[.97,.22],[.91,.91],[1.18,1.25],[1.61,1.10],[1.63,.43],[1.30,.18],[.97,.22]],
        [[1.94,.24],[1.91,1.06],[2.29,1.22],[2.65,.98],[2.63,.43],[2.29,.18],[1.94,.24]],[[2.98,.14],[3.01,1.19],[3.58,1.18],[3.76,.84],[3.56,.60],[3.04,.61]]];
      strokes.forEach(function(line,i){for(var at=1;at<line.length;at++){
        var a=line[at-1],c=line[at];
        b.beam("wall-tag-outline-"+i+"-"+at,[-870.682,.79+a[1],1790.8+a[0]],[-870.682,.79+c[1],1790.8+c[0]],.145,[.24,.29,.26],{material:13,solid:false});
        b.beam("wall-tag-paint-"+i+"-"+at,[-870.602,.79+a[1],1790.8+a[0]],[-870.602,.79+c[1],1790.8+c[0]],.073,[.57,.55,.37],{material:13,solid:false});
      }});
      b.part("refuse-bin",-939.45,.97,1826.8,.92,1.19,2.05,steel,{material:21,wx:.23,wy:.17});
      b.part("refuse-bin-rust",-938.979,.70,1826.45,.025,.39,.67,rust,{material:23,solid:false});
      b.part("refuse-bin-lid",-939.45,1.62,1826.8,1.01,.12,2.13,[.24,.29,.27],{pitch:.035,material:22});
      for(var side of [-1,1])b.cylinder("bin-wheel-"+side,-939.45,.48,1826.8+side*.81,.16,.11,.16,[.17,.18,.16],{roll:Math.PI/2,material:13});
      [[-939.54,1828.84,.30],[-940.0,1827.62,.26]].forEach(function(p,i){
        b.ball("refuse-bag-"+i,p[0],.37+p[2]*.72,p[1],p[2],p[2]*.76,p[2]*.82,i%2?[.24,.27,.23]:[.34,.34,.29],{material:13});
        b.part("bag-knot-"+i,p[0],.39+p[2]*1.49,p[1],.10,.12,.08,steel,{material:13});
      });
      b.part("crate-seat",-939.9,.64,1823.1,.82,.54,1.13,wood,{material:26});
      b.part("folded-cardboard",-940.04,.379,1822.2,.81,.028,.74,[.49,.38,.24],{yaw:.16,material:24,solid:false});
      b.cylinder("rolled-sleeping-mat",-940.14,.55,1822.2,.17,.73,.17,[.37,.39,.32],{pitch:Math.PI/2,material:13});
      for(var end of [-1,1])b.part("mat-strap-"+end,-940.14,.55,1822.2+end*.22,.35,.35,.034,wood,{material:13});
      b.cylinder("enamel-mug",-939.21,.45,1822.47,.065,.14,.065,[.57,.60,.50],{material:27});
    },{kind:"street-furniture"});
  }
  function marketShelter(b,id,x,z,length,width,accent){
    var x0=x-length/2,x1=x+length/2,z0=z-width/2,z1=z+width/2,frame=[.29,.32,.28];
    for(var p of [[x0,z0],[x0,z1],[x1,z0],[x1,z1]]){
      b.beam(id+"-post-"+p.join("-"),[p[0],.36,p[1]],[p[0],3.86,p[1]],.085,frame,{material:21,glyph:"|"});
    }
    b.beam(id+"-ridge",[x0,4.37,z],[x1,4.37,z],.095,frame,{material:21,glyph:"-"});
    for(var side of [-1,1]){
      var end=z+side*width/2;
      var corners=[[x0,3.85,end],[x1,3.85,end],[x1,4.37,z],[x0,4.37,z]];
      b.triangle(id+"-sheet-a-"+side,[corners[0],corners[1],corners[2]],accent,{material:22,wx:.24,wy:.24,glyph:"/"});
      b.triangle(id+"-sheet-b-"+side,[corners[0],corners[2],corners[3]],accent,{material:22,wx:.24,wy:.24,glyph:"/"});
      b.beam(id+"-eave-"+side,corners[0],corners[1],.085,frame,{material:21,glyph:"-"});
    }
    b.part(id+"-cross-beam",x,3.91,z,.11,.091,width,frame,{material:21,glyph:"-"});
    b.part(id+"-lamp",x,3.82,z,.69,.092,.106,[.92,.83,.57],{material:6,emission:2.09,parameter:9,glyph:"-",solid:false});
  }
  function shortcutDetails(b){
    b.beam("shortcut-laundry",[-1142,7.72,2275],[-1138,7.5,2275.3],.12,"silver",{material:5,glyph:"-"});
    b.part("shortcut-laundry-blue",-1140.64,7.06,2275.16,1.02,1.07,.12,"blue",{material:5,glyph:"/"});
    b.part("shortcut-laundry-white",-1139.47,7.09,2275.25,.91,.92,.12,"ivory",{material:5,glyph:"-"});
    b.part("shortcut-east-air-unit",-1138.16,4.84,2274.1,.57,.82,1.38,"silver",{material:5,glyph:":"});
    b.part("shortcut-west-light-bracket",-1141.74,4.81,2279.6,.58,.26,.23,"red",{material:5,glyph:"-"});
    b.light("shortcut-west-light",-1141.46,4.62,2279.6,"warm",10);
    Alley.underpass(b,{id:"east-covered-gallery",x:-1140,z:2271.4,span:4,width:3.35,y:7.22});
    Alley.annex(b,"north-pump-room",-1141.13,2267.1,1,[.44,.39,.33]);
    Alley.annex(b,"south-meter-room",-1138.87,2276.1,-1,[.38,.42,.39]);
    Alley.servicePoint(b,"communal-standpipe",-1258.35,2231.14,1);
    Alley.servicePoint(b,"market-standpipe",-1372.5,2301.18,1);
    Alley.chineseSign(b,"lane-number-22",-1138.04,2.33,2276.8,.78,.40,Math.PI/2,13,[.54,.53,.45]);
    var black=[.29,.30,.27];
    [[-1252.82,4.28,2221],[-1252.82,4.28,2231],[-1252.82,3.88,2235.6],[-1247.18,3.99,2235.9],[-1247.18,4.40,2251]].forEach(function(p,i,a){
      if(i)b.beam("market-water-main-"+i,a[i-1],p,.19,black,{material:21,glyph:"-"});
    });
    // Extend only the west eave. Keep the posts attached and clear the turn from the cross street.
    marketShelter(b,"west-market-canopy",-1397.57,2304,6.94,4.82,[.34,.42,.31]);
    // Leave the full corner clear for residents turning west out of
    // 米行后巷. Move the whole canopy with its posts and hanging lamp.
    marketShelter(b,"centre-market-canopy",-1344.9,2304,9.3,4.74,[.47,.40,.27]);
    b.beam("market-sign-cross-member",[-1400.75,4.12,2301.68],[-1400.75,4.12,2306.32],.085,[.34,.37,.32],{material:21,glyph:"-"});
    b.beam("market-sign-ridge-hanger",[-1400.70,4.12,2304],[-1400.70,4.37,2304],.085,[.34,.37,.32],{material:21,glyph:"|"});
    Alley.chineseSign(b,"market-entrance-label",-1400.78,4.35,2304,3.38,.66,-Math.PI/2,15,[.41,.48,.39],true);
    for(var hang of [2302.82,2305.18]){
      b.beam("market-strip-mount-"+hang,[-1400.82,4.64,hang],[-1401.02,4.78,hang],.054,[.34,.37,.32],{material:21,glyph:"/"});
    }
    b.part("market-entrance-strip-lamp",-1401.02,4.78,2304,.125,.062,2.84,[.88,.82,.63],{material:6,emission:1.9,parameter:6,glyph:"-",solid:false});
  }
  function loomCourtDetails(b){
    var steel=[.34,.38,.35],shade=[.27,.38,.33],brick=[.42,.33,.27];
    marketShelter(b,"east-market-rain-shed",-1209.5,2136.20,9.2,4.68,shade);
    marketShelter(b,"cobbler-shed",-1171.37,2136.20,5.6,3.86,brick);
    b.beam("market-sign-crosspiece",[-1214.15,4.22,2134.12],[-1214.15,4.22,2138.28],.09,steel,{material:21,glyph:"-"});
    Alley.chineseSign(b,"market-lane-board",-1214.22,4.27,2136.20,2.78,.68,Math.PI/2,19,steel,true);
    Alley.servicePoint(b,"cobbler-standpipe",-1185.4,2133.57,1);
    Alley.servicePoint(b,"north-standpipe",-1103.28,2059.24,1);
    b.beam("laundry-gap-supply",[-1103.58,11.18,2058.28],[-1097.51,11.42,2058.28],.154,steel,{material:21,glyph:"/"});
    b.beam("grey-water-return",[-1103.58,10.84,2058.61],[-1097.51,11.09,2058.61],.172,brick,{material:21,glyph:"/"});
    for(var end of [-1,1]){
      var x=-1100.55+end*2.83;
      b.part("pipe-bracket-"+end,x,10.9,2058.45,.43,.18,.72,steel,{material:21,glyph:"="});
    }
    b.part("north-wall-lamp-hood",-1103.31,3.94,2061.44,.48,.13,.36,shade,{material:21,glyph:"-"});
    b.part("north-wall-lamp-tube",-1103.25,3.83,2061.44,.23,.088,.22,[.92,.78,.49],{material:6,emission:1.96,parameter:10,glyph:"-",solid:false});
  }
  function elmCounter(b){
    var s=ELM_MENU;
    function part(label,n,y,t,w,h,d,tint,opts){
      var [x,,z]=s.at(n,t);
      b.part(s.id+"-"+label,x,y,z,w,h,d,tint,{yaw:s.yaw,...opts});
    }
    part("cabinet",.31,.805,0,.58,.855,1.60,"teal",{material:21});
    part("counter",.37,1.245,0,.71,.09,1.76,"ivory",{material:23});
    part("window",.02,2.04,0,.08,1.53,1.78,"ink",{material:21});
    part("shutter",.11,2.64,0,.16,.54,1.78,"silver",{material:21});
    part("pot",.33,1.43,.43,.48,.28,.48,"ink",{shape:2,parameter:1});
    part("simmer",.33,1.57,.43,.43,.02,.43,"warm",{shape:2,parameter:1,solid:false});
    part("hinge",1.10,2.90,-.56,.04,.39,.04,"gold",{solid:false});
    for(var i=-2;i<=2;i++){
      var tint=i%2?"ivory":[.91,.19,.10];
      part("sun-"+i,.81,3.12,i*.41,1.65,.07,.41,tint,{solid:false});
      part("fold-"+i,1.61,3.015,i*.41,.05,.15,.41,tint,{solid:false});
    }
  }
  function elmCrossings(b,plan,finish){
    elmCounter(b);
    // Atlas links the court mouths across the 11 m spine. The two old
    // strips stopped short of each other in the simulation, leaving a
    // 48 cm drop at the mouth. Deck only these missing intersections;
    // do not add a parallel street or move an existing turn.
    for(var i=1;i<plan.rows.length;i++){
      var ends=plan.network.roads.filter(function(r){return r.id.startsWith(plan.district.id+"-court-"+i+"-");});
      var l=ends[0],r=ends[1],x=(l.end+r.start)/2;
      var id="elm-spine-square-"+i;
      b.part(id,x,.22,l.cross,r.start-l.end+.012,.26,l.width+.03,finish.walk,
        {material:24,wx:finish.joints[0],wy:finish.joints[1],detail:70+finish.age,phase:finish.upkeep,glyph:"."});
      for(var side of [-1,1])b.part(id+"-slot-"+side,x+side*4.78,.354,l.cross,.14,.008,l.width-.24,
        [.25,.27,.24],{material:21,wx:.12,wy:.12,solid:false,glyph:"-"});
    }
  }
  function elmPaving(b,lane,finish){
    var sections=lane.sections,stone={material:24,wx:finish.joints[0],wy:finish.joints[1],detail:70+finish.age,phase:finish.upkeep,glyph:"."};
    // Doors come out to cut + 6 cm. Tuck the paving 5 mm beneath them,
    // keeping both drains 19.5 cm inside the cut; a 15 mm slit traps a foot.
    // The real pavement grades back into both existing courts. The old
    // service-road plates remain intact beneath the short public landings.
    for(var i of [0,sections.length-1]){
      var s=sections[i],p=lane.points[i===0?0:lane.points.length-1],w=(s.right-s.left)/2-.055;
      var a=[p[0]-w,p[1],p[2]],c=[p[0]+w,p[1],p[2]],d=[s.left+.055,.3775,s.z],f=[s.right-.055,.3775,s.z];
      if(i!==0)[a,c,d,f]=[d,f,a,c];
      b.triangle(lane.id+"-entry-"+i+"-a",[a,d,f],finish.walk,stone);
      b.triangle(lane.id+"-entry-"+i+"-b",[a,f,c],finish.walk,stone);
    }
    for(var i=1;i<sections.length;i++){
      var u=sections[i-1],v=sections[i];
      var a=[u.left+.055,.3775,u.z],c=[u.right-.055,.3775,u.z];
      var d=[v.left+.055,.3775,v.z],f=[v.right-.055,.3775,v.z];
      b.triangle(lane.id+"-relaid-"+i+"-a",[a,d,f],finish.lane,stone);
      b.triangle(lane.id+"-relaid-"+i+"-b",[a,f,c],finish.lane,stone);
      for(var [side,p,q] of [[-1,a,d],[1,c,f]]){
        var inset=side*.14;
        b.beam(lane.id+"-gutter-"+side+"-"+i,[p[0]-inset,.381,p[2]],[q[0]-inset,.381,q[2]],.087,
          [.228,.241,.229],{material:21,solid:false,glyph:"-"});
      }
    }
    var u=sections[1],v=sections[2],x=u.left+.14+(v.left-u.left)*.54/(v.z-u.z),z=u.z+.54;
    b.part(lane.id+"-inspection-grate",x+.47,.386,z,.46,.015,.55,[.24,.29,.27],
      {material:21,wx:.075,wy:.075,glyph:"=",solid:false});
    var yaw=Math.atan2(v.left-u.left,v.z-u.z);
    b.part(lane.id+"-wall-junction-box",x,1.54,z,.16,.48,.37,[.31,.34,.31],{yaw:yaw,material:21,glyph:"-"});
  }
  function streetHouses(b,plan,detailed){
    var district=plan.district,finish=BlockBuildings.FINISHES[district.id];
    plan.rows.forEach(function(row){row.lots.forEach(function(lot){
      var shutterPaint=district.id==="dock-village"?Frontages.paintFor(lot.id):undefined;
      if(shutterPaint!=null)lot=Object.assign({},lot,{shutterPaint:shutterPaint});
      building(b,lot,detailed,finish);
    });});
  }
  function originalFacades(id){return id==="rongqiao"||id==="ferry-village";}
  function serviceRows(id){return id==="tangxi"||id==="dock-village"||id==="loom-court"||id==="nancang";}
  function streetDetail(label,v,services,fronts){
    return !v[17]&&v[16]!==3&&v[12]===0&&(v[10]===21||v[10]===22||v[10]===24||
      (services||fronts)&&(v[10]===10||v[10]===13||v[10]===23)||
      // Replay the transparent inserts with their own solid frame.
      // Keep other glass, including laundry and repair props, in place.
      fronts===2&&v[10]===16&&(label.endsWith("-meter-window")||label.endsWith("-rear-entry-glazing")));
  }
  // One v2 marker per main quarter site. Only replay lane finishes and
  // house details. Keep roof repair pairs, rooms and metering kits intact.
  function quarterRelief(b,quarter,visit){
    if(!visit&&!b.paintRuns)return quarter.author(b,building);
    var batch=streetBatch(b,quarter.district.id,visit,function(label,v){
      if(!streetDetail(label,v,false,2))return false;
      // Litchi's lane drains and suspended washing have no parcel IDs.
      // Keep its market stairs, hoist court and roof pairs in the base.
      if(quarter===LITCHI_QUARTER)return label.startsWith("litchi-lanes-")||label.startsWith("laundry-");
      if(quarter===STEPS_QUARTER&&label.startsWith("clothes-drop-"))return true;
      if(label.includes("-parcel-"))return !label.endsWith("-replacement-sheet")&&!label.includes("-room-");
      return (label.includes("-side-alley-")||label.includes("-cross-street-"))&&!label.includes("-service-");
    });
    // The original Builder owns the site, including its start, count and
    // streaming flush. Its child only intercepts individual draw records.
    batch.out.site=b.site.bind(b);
    // Shiqu's sign hooks and Dieyan's rooftop and supper sites stay outside this recipe.
    quarter.author(batch.out,building,visit?null:b);
    var run=batch.finish();
    run.v=2;
    return run;
  }
  // A paving run mixes real slabs, cabinets and light sources with
  // non-colliding grates and shallow surface courses. A single compact
  // marker describes a district; no list of per-instance data is sent.
  // The original draw order is the recipe on both sides of the Worker.
  function streetRelief(b,plan,visit,fronts){
    var district=plan.district,finish=BlockBuildings.FINISHES[district.id],out=b;
    var services=serviceRows(district.id);
    // The market gets a late StreetCare colour pass. Keep its complete
    // district in the base rather than re-authoring pre-paint colours.
    if(plan!==MARKET_QUARTER_LAYOUT&&(visit||b.paintRuns)){
      var batch=streetBatch(b,district.id,visit,function(label,v){
        return streetDetail(label,v,services,fronts);
      });
      out=batch.out;
    }
    Alley.pavement(out,plan.network.roads.filter(function(road){return !road.sections;}),finish);
    plan.network.roads.filter(function(road){return road.sections;}).forEach(function(road){elmPaving(out,road,finish);});
    if(plan.frontage)Alley.pavement(out,plan.frontage.roads,finish);
    if(plan.links)plan.links.forEach(function(ramp){Alley.approach(out,ramp);});
    if(district.id==="oldtown-east-courts")elmCrossings(out,plan,finish);
    // The wall cables, grilles and washing share the existing
    // replay with their own street. Solid sills and lights stay in the
    // physics packet, interleaved in the identical full drawing order.
    if(services)for(var row of plan.rows)for(var lot of row.lots)
      if(lot.reliefServices)Alley.wallServices(out,lot);
    // Extend the ordered run through the street houses. Keep walls,
    // fittings with collision, triangles and all light sources in place.
    if(fronts)streetHouses(out,plan,true);
    if(batch){
      var run=batch.finish();
      // v:2 replaces fronts:1 on the wire. One marker per street,
      // regardless of how many frontages or glass inserts it contains.
      if(fronts===2)run.v=2;
      else if(fronts)run.fronts=1;
      return run;
    }
  }
  function replayStreetRelief(b,key,visit,fronts,version){
    var quarter=[LITCHI_QUARTER,SHIJING,STEPS_QUARTER,WELLBACK,EAVES].find(q=>q.district.id===key);
    if(quarter){
      if(version!==2||fronts!==undefined)throw new Error("Invalid street relief version: "+key);
      return quarterRelief(b,quarter,visit);
    }
    // Unversioned captures keep the glass in the base. They can also
    // carry just pavement and services, with no house replay at all.
    var market=MARKET_VILLAGES.planFor(key);
    if(version!==undefined){
      if(version!==2||fronts!==undefined||!(market||originalFacades(key)||serviceRows(key)))
        throw new Error("Invalid street relief version: "+key);
      fronts=version;
    }else if(market?fronts!==1:fronts!==undefined&&(fronts!==1||!originalFacades(key)))
      throw new Error("Invalid street relief frontage: "+key);
    if(key==="oldtown-market-hall")return oldtownMarket(b,visit);
    var plan=market||PARCELS.find(p=>p.district.id===key),run;
    if(!plan||plan===MARKET_QUARTER_LAYOUT)throw new Error("Unknown street relief: "+key);
    b.site(key,plan.district.name,0,0,"",function(){run=streetRelief(b,plan,visit,fronts);});
    return run;
  }
  function authorDistrict(b,plan,village){
    var district=plan.district,rows=plan.rows,detailed=village||district.detailed;
    var bounds=district.bounds||district.rows.reduce(function(bounds,row){
      row.slice(3).forEach(function(strip){bounds[0]=Math.min(bounds[0],strip[0]-2);bounds[1]=Math.max(bounds[1],strip[1]+2);});
      bounds[2]=Math.min(bounds[2],row[0]-2);bounds[3]=Math.max(bounds[3],row[1]+2);
      return bounds;
    },[Infinity,-Infinity,Infinity,-Infinity]);
    b.site(district.id,district.name,0,0,district.detailed?"從老城菜市穿過湯檔、樹影和豆花里，沿茶籠巷到餐館。補貨背弄直通菜市，單車停在老樹院東側":village?"沿相连窄巷排列的城中村民居与街市":"地标之间的街墙、院落与街坊",function(){
      if(village){
        (district.regions||[bounds]).forEach(function(pad,i){
          var id=i?"foundation-"+i:"foundation";
          b.part(id,(pad[0]+pad[1])/2,.18,(pad[2]+pad[3])/2,pad[1]-pad[0],.36,pad[3]-pad[2],[.36,.36,.32],{material:24,wx:2.1,wy:1.7});
        });
        APPROACHES.filter(function(site){return site.district===district.id;}).forEach(function(site){Alley.approach(b,site);});
      }
      if(district.northSidewalk!=null){
        // Grade the planted margin up to a kerb below the connecting paths.
        var vergeNorth=district.northSidewalk+1.20,vergeSouth=rows[0].north;
        district.rows[0].slice(3).forEach(function(strip,i){
          b.part("planted-verge-"+i,(strip[0]+strip[1])/2,.063,(vergeNorth+vergeSouth)/2,
            strip[1]-strip[0],.488,vergeSouth-vergeNorth,[.25,.34,.26],{material:7});
        });
      }
      var fronts=originalFacades(district.id)||serviceRows(district.id)?2:undefined;
      streetRelief(b,plan,null,fronts);
      if(!fronts)streetHouses(b,plan,detailed);
      if(village){
        ROOF_LINKS.filter(function(link){return link.district===district.id;}).forEach(function(link){Alley.roofBridge(b,link);});
        GALLERIES.filter(function(site){return site.district===district.id;}).forEach(function(site){
          var p=gallerySteps(site);
          Alley.underpass(b,Object.assign({stairs:true},site));
          Alley.dryingTerrace(b,site);
          Alley.stairs(b,site.id+"-west-stair",p[0][0],p[0][2],p[1][2],p[0][1],p[1][1]);
          // At the ferry and dock, a side door opens under the east stair.
          // Keep both ends and carry the landing out before descending.
          if(site.eastLanding){
            var x=p[4][0],top=p[4][1],start=p[4][2],span=site.eastLanding-start;
            b.part(site.id+"-east-landing",x,top-.11,start+span/2,1.43,.22,span,site.deck,{material:24});
            for(var side of [-1,1]){
              var edge=x+side*.683,tag=site.id+"-east-landing-"+side;
              b.beam(tag+"-rail",[edge,top+.95,start],[edge,top+.95,site.eastLanding],.053,site.roof,{material:21});
              b.beam(tag+"-stringer",[edge,top-.14,start],[edge,top-.14,site.eastLanding],.14,site.roof,{material:21});
              for(var t of [0,.33,.66])b.part(tag+"-post-"+t,edge,top+.475,start+t*span,.045,.95,.045,site.roof,{material:21});
            }
          }
          Alley.stairs(b,site.id+"-east-stair",p[4][0],site.eastLanding??p[4][2],p[5][2],p[4][1],p[5][1],site.eastMaxRise);
        });
        ALLEY_CABLES[district.id].forEach(function(run,i){
          var laneId=district.id+"-side-alley-"+run[0];
          var lane=plan.network.roads.find(function(road){return road.id===laneId;});
          Alley.overheadCable(b,lane,"utility-crossing-"+i,run[1],run[2],run[3],run[4]);
        });
        district.wires.forEach(function(wire,i){clothesline(b,wire,i);});
        district.stalls.forEach(function(stall,i){marketStall(b,stall,i);});
        if(district.id==="tangxi")TANGXI_BAYS.forEach(q=>tangxiCounter(b,q));
        if(district.id==="dock-village")DOCK_BAYS.forEach(q=>Frontages.dockBench(b,Alley,q));
        if(district.id==="rongqiao")shortcutDetails(b);
        if(district.id==="loom-court")loomCourtDetails(b);
      }
    },{kind:village?"urban-village":detailed?"market-quarter":"infill",bounds:bounds,regions:district.regions});
  }
  function crookedPaving(b,lane){
    function edges(i){
      var p=lane.points[i],prev=lane.points[Math.max(0,i-1)],next=lane.points[Math.min(lane.points.length-1,i+1)];
      var dx=next[0]-prev[0],dz=next[2]-prev[2],scale=lane.widths[i]/(2*Math.hypot(dx,dz));
      return [[p[0]-dz*scale,p[1],p[2]+dx*scale],[p[0]+dz*scale,p[1],p[2]-dx*scale]];
    }
    var boundaries=lane.points.map(function(_,i){return edges(i);});
    for(var i=1;i<boundaries.length;i++){
      var a=boundaries[i-1],c=boundaries[i],shade=i%2?[.417,.385,.337]:[.393,.364,.325];
      var stone={material:24,wx:.64,wy:.43,detail:71,glyph:"."};
      b.triangle("cut-paving-"+i+"-a",[a[0],c[0],c[1]],shade,stone);
      b.triangle("cut-paving-"+i+"-b",[a[0],c[1],a[1]],shade,stone);
      for(var side of [0,1]){
        var gutter=function(s){return [s[0],s[1]+.010,s[2]];};
        b.beam("following-drain-"+i+"-"+side,gutter(a[side]),gutter(c[side]),.094,
          [.241,.236,.206],{material:21,solid:false,glyph:"-"});
      }
    }
    // A small shared landing seats the two differently oriented cuts.
    if(lane.id==="arcade-kitchen-lane"){
      for(var [i,p] of [kettleCorner,groceryCorner].entries()){
        b.cylinder("shared-landing-"+i,p[0],p[1]-.024,p[2],1.25,.045,1.25,[.414,.385,.348],
          {material:24,wx:.48,wy:.48,glyph:"."});
      }
    }
  }
  // Use the inside face of the upper storey, never a freestanding sign
  // floating over the stepped footprint. This is the same 37 cm reveal
  // used in building(). Each blade has one object record, not one per glyph.
  function authorElmSigns(b){
    var plan=INFILL.find(p=>p.district.id==="oldtown-east-courts");
    var art=typeof module==="object"&&module.exports?require("./city-shuttle-night-lot.js"):globalThis.CityShuttleNightLot;
    var records=[];
    var site=b.site("elm-blades","东榆里 · 旧招牌",0,0,"校门两侧，认灯牌回杂货窗",function(){
      for(var row of [1,3])for(var lot of plan.rows[row].lots)for(var step of lot.steps||[]){
        var side=step.side;
        if(side*(step.face-step.wall)>=0)continue;
        var wall=step.face-side*.37,z=(step.to+step.from)*.5;
        var key=lot.id+"-blade-"+side,begin=b.objects.length;
        var index=(row+lot.address*3+side+lot.h)%5;
        var width=1.10+.105*(lot.address%4),height=3.16+.17*index,arm=1.28+.18*(lot.h%4);
        var x=wall+side*arm,y=7.42+.35*(lot.address%5)-.12*index;
        var tint=[[.08,.73,.84],[.97,.68,.08],[.96,.13,.58],[.52,.87,.19],[1,.26,.12]][index];
        for(var i=0;i<2;i++)b.part(key+"-arm"+i,(x+wall)*.5,y+(i?1:-1)*height*.34,z,
          arm,.107,.13,"ink",{material:21});
        b.part(key+"-loop",x,y,z,width,height,.245,tint,{material:6,emission:1.42,solid:false});
        var tile=art&&art.elmBlades&&art.elmBlades[index];
        if(tile){
          var count=tile.title.length,cell=(height-.21)/count;
          for(var i=0;i<count;i++)b.part(key+"-char"+i,x,y+((count-1)/2-i)*cell,z,
            width-.15,cell-.019,.267,"white",{material:56,detail:tile.detail,parameter:i+1,phase:count,solid:false});
        }else{
          // A stale sign sheet may predate the five tiles. Display a
          // two-sided enamel shop name rather than sampling an empty tile.
          for(var face of [-1,1])b.part(key+"-enamel-"+face,x,y,z+face*.135,width-.14,.49,.026,tint,
            {yaw:face>0?0:Math.PI,material:20,detail:[8,44,36,1,5][index],emission:.28,solid:false});
        }
        records.push(Object.freeze({id:b.current.id+"/"+key,kind:"sign",mount:"projecting",x,y,z,groundY:.3775,
          wall:[wall,z],normal:[side,0],projection:arm+width*.5,render:"native-webgl2-instanced",
          instanceRefs:Object.freeze(b.objects.slice(begin).map(function(o){return o.id;}))}));
      }
    },{kind:"shop-signs",bounds:[-149,324,2229,2351]});
    site.streetObjects=Object.freeze(records);
    return site;
  }
  function author(b){
    LAYOUTS.forEach(function(plan){authorDistrict(b,plan,true);});
    INFILL.forEach(function(plan){authorDistrict(b,plan,false);});
    authorElmSigns(b);
    oldtownMarket(b);
    authorDistrict(b,MARKET_QUARTER_LAYOUT,false);
    marketQuarterDetails(b);
    nancangCrossings(b);
    quarterRelief(b,LITCHI_QUARTER);
    quarterRelief(b,SHIJING);
    Frontages.author(b,Alley);
    MARKET_VILLAGES.author(b,function(out,plan){streetRelief(out,plan,null,2);});
    quarterRelief(b,STEPS_QUARTER);
    quarterRelief(b,WELLBACK);
    quarterRelief(b,EAVES);
    INNER_STREETS.forEach(function(street){
      b.site(street.id,street.name,0,0,street.points?"顺楼脚、退让的墙角与骑楼柱脚重新切出的连通便民窄巷":"贴着现有两栋楼之间的便民通道，带铺地、排水、照明和小型街具",function(){
        if(street.points)crookedPaving(b,street);
        else{
          if(street.grade){
            Alley.approach(b,{id:"bed",axis:street.axis,cross:street.cross,start:street.start,end:street.end,low:.366,high:.366,width:street.width-.18});
            if(street.grade[0]!=null)Alley.approach(b,{id:"north-entry",axis:street.axis,cross:street.cross,start:street.start-4.9,end:street.start+.02,low:street.grade[0],high:.368,width:Math.min(3.95,street.width-.15)});
            if(street.grade[1]!=null)Alley.approach(b,{id:"south-entry",axis:street.axis,cross:street.cross,start:street.end-.02,end:street.end+4.7,low:.368,high:street.grade[1],width:Math.min(3.95,street.width-.15)});
          }
          Alley.pavement(b,[street]);
        }
        var fixtures=street.fixtures;
        if(!fixtures){
          var fixtureOffset=street.width/2-.28,mid=(street.start+street.end)/2;
          fixtures=[street.axis==="z"?[street.cross-fixtureOffset,mid]:[mid,street.cross-fixtureOffset]];
        }
        fixtures.forEach(function(p,i){
          var tag="fixture-"+i,shade=[.43,.45,.38],foot=i===0?[.39,.40,.36]:[.39,.32,.23];
          b.part(tag+"-base",p[0],.44,p[1],.34,.16,.35,foot,{material:21,glyph:"="});
          b.cylinder(tag+"-post",p[0],1.81,p[1],.057,2.65,.057,shade,{material:21,glyph:"|"});
          b.part(tag+"-lamp",p[0],3.175,p[1],.19,.085,.44,[.88,.79,.52],{material:6,emission:1.87,parameter:6,glyph:"-",solid:false});
          b.part(tag+"-lamp-hood",p[0],3.251,p[1],.29,.11,.56,shade,{material:21,glyph:"-"});
          if(!street.fixtureAxis&&street.width<5.5)return;
          var along=(street.fixtureAxis||street.axis)==="z",offset=1.4*(p[2]||1);
          var benchX=street.points?(along?offset:0):(along?0:1.4);
          var benchZ=street.points?(along?0:offset):(along?1.4:0);
          b.part(tag+"-bench-top",p[0]+benchX,.83,p[1]+benchZ,along?.38:1.49,.10,along?1.49:.38,foot,{material:22,glyph:"-"});
          for(var leg of [-1,1]){
            b.part(tag+"-bench-leg-"+leg,p[0]+(benchX+(along?0:leg*.55)),.58,p[1]+(benchZ+(along?leg*.55:0)),.104,.405,.102,shade,{material:21,glyph:"|"});
          }
        });
      },{kind:"inner-street"});
    });
    b.site("oldtown-paper-dragon-pocket","老城夹街 · 纸龙回收角",0,0,
      "在两个原有人行带之间的低风旗、拢纸板、洗纸盘和旧窗框。",function(b){Paper.staticArt(b);},{kind:"street-equipment"});
    b.site("oldtown-noodle-trial-kit","骑楼面馆 · 原招牌下的小试菜边台",0,0,
      "沿现有面馆玻璃面安装的两片字、翻面卡榫、汤锅、芝麻罐和空碗架。",function(b){SignMixup.staticArt(b);},{kind:"street-equipment"});
  }
  var DISTRICTS=Object.freeze(VILLAGES.map(function(d){return {id:d.id,name:d.name,bounds:d.bounds,regions:d.regions};}).concat(Litchi.DISTRICT,SHIJING.district,MARKET_VILLAGES.districts,STEPS_QUARTER.district,WELLBACK.district,EAVES.district));
  return Object.freeze({author:author,streetBatch:streetBatch,dockWork:Frontages.dockWork,herbWork:Shijing.herbWork,oilWork:Shijing.oilWork,tileWork:Shijing.tileWork,
    wellWork:Shijing.wellWork,drawWindlass:Shijing.drawWindlass,authorElmSigns:authorElmSigns,replayStreetRelief:replayStreetRelief,BARBER_MARK:STEPS_QUARTER.barberMark,PAPER_MARK:Paper.MARK,SIGN_MIXUP_MARK:SignMixup.MARK,SPAWNS:Object.freeze(EAVES.spawns.concat(WELLBACK.spawns,MARKET_VILLAGES.spawns,SHIJING.spawns,Litchi.SPAWNS,STEPS_QUARTER.spawns,SPAWNS,AQUARIUM.spawns,MARKET_VILLAGES.mill.spawns,BlockBuildings.SPAWNS,Frontages.SPAWNS)),DISTRICTS:DISTRICTS,
    ELM_MENU:ELM_MENU,GROUND_OUTLINES:GROUND_OUTLINES,VILLAGE_OUTLINES:VILLAGE_OUTLINES,FRONTAGE_ACTIVITIES:Frontages.YARD_ANCHORS,ACTIVITY_ANCHORS:ACTIVITY_ANCHORS,WALK_PATHS:Object.freeze(WALK_PATHS.concat(Litchi.WALK_PATHS,SHIJING.walks,MARKET_VILLAGES.walks)),STEPS_WALKS:STEPS_QUARTER.walks,WELLBACK_WALKS:WELLBACK.walks,EAVES_WALKS:EAVES.walks,
    SUPPER:EAVES.supper,FAN_REPAIR:EAVES.fanRepair,AQUARIUM:AQUARIUM,MILL:MARKET_VILLAGES.mill,MENDING_HALL:MARKET_VILLAGES.mendingHall,
    MARKET_COUNTERS:MARKET_COUNTERS,VENDORS:Object.freeze(VENDORS.concat(Litchi.VENDORS,SHIJING.vendors,MARKET_VILLAGES.vendors,STEPS_QUARTER.vendors,WELLBACK.vendors,EAVES.vendors)),
    PASSAGES:Object.freeze(PASSAGES.concat(Litchi.PASSAGES,SHIJING.passages,MARKET_VILLAGES.passages,STEPS_QUARTER.passages,WELLBACK.passages,EAVES.passages,AQUARIUM.passages,MARKET_VILLAGES.mill.passages)),LANES:Object.freeze(LANES.concat(Litchi.LANES,SHIJING.lanes,MARKET_VILLAGES.lanes,STEPS_QUARTER.lanes,WELLBACK.lanes,EAVES.lanes)),SIGNS:Alley.SIGNS,
    STOOL_LANE:SHIJING.stoolLane,LITCHI_COURT_WALK:Litchi.COURT_WALK,SIDE_ROOMS:Object.freeze(SIDE_ROOMS.concat(STEPS_QUARTER.rooms,WELLBACK.rooms,EAVES.rooms,SHIJING.stoolLane.rooms))});
});
