/* the weaving lanes east of Stone Well and the market blocks beside Qilou Middle Street */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-alley.js"):root.CityShuttleAlley,
    node?require("./city-shuttle-mill-sites.js"):root.CityShuttleMillSites,
    node?require("./city-shuttle-passage-sites.js"):root.CityShuttlePassageSites);
  if(node)module.exports=api;
  if(root)root.CityShuttleMarketVillages=api;
})(typeof window!=="undefined"?window:globalThis,function(Alley,MillSites,PassageSites){
  "use strict";
  var FLOOR=.3775,CROSSING=-609.6;
  var CONCRETE=[.45,.43,.37],STEEL=[.33,.38,.36],TILE=[.51,.45,.36];
  var WEAVERS={id:"shijing-east",name:"石井围东坊",bounds:[523.1,655.9,1421.15,1609.4],gap:1.92,
    shops:[["SEW","NOOD","RICE","KEY","TEA"],["BUN","FAN","SOAP","BARBER","MEND"]],rows:[
      [1422.7,1441.10,0,[527.1,583.6,"w14/36 c15/46 r11/33 j13/41"],[588.2,653.3,"b16/59 j12/43 w14/37 v16/52"]],
      [1443.5,1463.20,0,[527.8,586.4,"j13/40 j16/40 r10/29 c14/51"],[590.8,653.8,"c16/43 b18/65 j12/40 r11/34"]],
      [1465.4,1487.70,0,[527.0,584.1,"r13/31 v15/48 j12/37 w14/46"],[588.6,653.1,"w14/47 j15/42 b17/57 c15/44"]],
      [1490.0,1509.60,0,[528.1,580.8,"c14/46 w14/38 r11/30 j11/43"],[585.2,652.5,"b18/62 v15/47 w12/42 j15/39"]],
      [1511.7,1531.25,0,[527.0,582.5,"j14/38 c13/49 v12/58 b13/60"],[587.1,653.1,"r16/37 w17/43 j14/38 b13/57"]],
      [1533.5,1548.75,1,[527.6,585.7,"w14/43 j13/51 r12/35 c14/49"],[590.2,653.9,"v16/52 b18/61 j14/41 w13/48"]],
      [1555.25,1577.35,-1,[527.0,586.4,"c16/48 j13/40 b14/64 w12/43"],[590.9,653.4,"w12/40 r13/32 v15/48 c16/55"]],
      [1581.0,1606.35,0,[527.4,581.0,"r13/36 b15/57 w12/45 c12/46"],[585.6,652.8,"j13/43 c16/51 b17/63 w14/39"]]
    ]};
  var MARKET_NORTH={id:"shidong-north",name:"市东围北段",bounds:[-668.4,-547.0,1568.0,1941.35],gap:2.02,
    shops:[["BUN","MEND","RICE","HERB","SEW"],["TOFU","TEA","FAN","WOK","SOAP"]],rows:[
      [1570.40,1592.25,0,[-666.5,-615.8,"c12/32 w10/35 b14/47 j11/39"],[-611.3,-549.7,"v13/42 r12/28 c17/46 j14/38"]],
      [1594.42,1617.48,0,[-666.2,-612.1,"r10/28 b14/57 j12/41 w14/47"],[-607.6,-549.8,"w13/45 c14/47 j13/36 b12/54"]],
      [1619.70,1643.18,0,[-665.7,-609.9,"v14/51 j12/36 c13/44 r12/30"],[-605.3,-549.4,"b15/59 j12/45 w10/37 r13/32"]],
      [1645.50,1667.71,0,[-666.6,-612.8,"c14/43 w12/40 v11/48 j11/42"],[-608.4,-549.5,"j14/43 r13/33 c14/48 b13/57"]],
      [1670.01,1693.26,0,[-665.9,-616.9,"j12/39 b12/49 v10/50 w10/38"],[-612.5,-549.9,"w13/43 b18/56 j15/46 c14/48"]],
      [1695.47,1718.40,1,[-666.1,-616.6,"w11/42 j13/54 r12/32 b11/59"],[-611.9,-549.5,"v14/50 c13/38 w15/48 b16/61"]],
      [1726.40,1748.91,-1,[-666.2,-613.2,"j13/46 c10/41 b15/57 r11/37"],[-608.3,-549.6,"w14/39 b16/64 c13/43 v11/51"]],
      [1751.11,1775.30,0,[-665.6,-609.1,"r12/32 j16/51 w13/41 c12/46"],[-604.4,-549.7,"b14/54 v12/50 j14/43 w11/37"]],
      [1777.55,1800.46,0,[-666.2,-610.6,"w14/41 c13/53 r11/35 b14/64"],[-606.1,-549.4,"j13/42 v12/46 w13/40 c14/48"]],
      [1802.71,1826.04,0,[-666.4,-612.7,"c13/48 w10/43 j13/46 v13/51"],[-608.1,-549.8,"w12/39 b15/57 c16/48 r13/34"]],
      [1828.28,1851.30,1,[-665.9,-614.3,"j11/44 v13/48 c14/42 j10/39"],[-609.7,-549.5,"c15/54 w15/46 b13/59 r13/32"]],
      [1858.30,1882.14,-1,[-666.2,-614.4,"w14/42 b14/61 c11/49 r9/31"],[-609.8,-549.7,"j14/45 w13/39 v15/46 b14/51"]],
      [1884.42,1908.65,0,[-665.9,-613.2,"r15/36 w11/44 c12/52 j11/43"],[-608.6,-549.9,"v13/58 j15/45 b13/52 w13/46"]],
      [1910.96,1938.68,0,[-666.1,-612.0,"b13/57 j12/44 c13/40 w12/45"],[-607.2,-549.8,"r14/29 w12/41 b15/63 j12/42"]]
    ]};
  var MARKET_SOUTH={id:"shidong-south",name:"市东围南段",bounds:[-678.0,-547.0,1961.5,2151.7],gap:2.12,
    shops:[["BARBER","SOAP","TEA","FIX","NOOD"],["WOK","TOFU","FAN","MEND","EGG"]],rows:[
      [1963.85,1986.55,0,[-675.2,-612.12,"w17/47 c15/42 b14/61 j11/44"],[-607.08,-550.0,"v12/51 r12/31 w13/41 c15/49"]],
      [1988.82,2009.81,0,[-675.4,-613.6,"r12/32 j13/50 c16/44 w14/39"],[-609.1,-549.5,"b14/64 w13/42 c14/47 j14/51"]],
      [2012.15,2033.14,0,[-674.9,-615.3,"b15/57 c13/46 w14/40 j12/48"],[-611.0,-549.3,"r13/29 j17/45 v14/55 b11/57"]],
      [2035.48,2056.0,1,[-675.3,-614.7,"j15/42 j14/42 w12/49 v13/52"],[-610.3,-550.0,"v16/57 b12/59 r14/36 c13/43"]],
      [2063.2,2084.76,-1,[-675.4,-611.9,"c17/48 w13/41 b14/59 j13/37"],[-607.5,-549.8,"w16/44 r13/33 b13/61 j12/43"]],
      [2087.04,2108.92,0,[-675.7,-609.8,"v16/53 w14/46 c16/45 r14/32"],[-605.4,-549.5,"c13/48 v12/55 j13/40 w12/44"]],
      [2111.24,2129.54,0,[-674.9,-611.4,"r14/35 b16/61 j15/42 w12/43"],[-606.9,-549.7,"w12/42 c15/51 b13/58 v11/48"]],
      [2131.93,2149.33,0,[-675.2,-615.1,"w13/45 j14/43 v13/54 c13/47"],[-610.6,-550.0,"r16/31 j13/42 c13/53 w13/47"]]
    ]};

  function point(x,z,y){return [x,y??FLOOR,z];}
  function flight(points){return points.map(function(p){return [p[0],p[1]+1.70,p[2]];});}
  function link(id,axis,cross,start,end,width,low,high){
    return {id:id,axis:axis,cross:cross,start:start,end:end,width:width,low:low??FLOOR,high:high??FLOOR};
  }
  function create(styles){
    var walks=[],vendors=[],lanes=[],spawns=[],passages=[],plans=[],mill,mendingHall;
    function walk(id,points,people,corridor){
      walks.push({id:id,points:points,speed:1.12,people:people,spread:Math.min(.53,corridor*.72),corridor:corridor,phase:.53});
    }
    function pass(plan,id,points){
      passages.push({id:id,site:"metro/"+plan.id,precise:true,points:flight(points)});
    }
    function spawn(id,name,p,yaw,pitch){
      spawns.push({id:id,name:name,x:p[0],y:p[1],z:p[2],yaw:yaw,pitch:pitch});
    }
    spawn("shijing-east-roofs","石井围 · 东西坊屋顶",point(635,1678,101),-.37,-.27);
    [WEAVERS,MARKET_NORTH,MARKET_SOUTH].forEach(function(district){
      var rows=Alley.parcels(district,styles),net=Alley.network(district,rows);
      var links=[],spine=[],markets=[],marketRows=[],[left,right,front,back]=district.bounds;
      var plan={id:district.id,district:district,rows:rows,network:net,links:links};
      plans.push(plan);lanes.push(...net.roads);walks.push(...net.walks);
      var road=function(id){return net.roads.find(function(r){return r.id===district.id+"-"+id;});};
      if(district===WEAVERS){
        mill=plan.mill=MillSites.create(rows[6].lots[2],road("cross-street-6"),road("cross-street-7"),road("side-alley-6-2"));
      }else if(district===MARKET_NORTH){
        var lot=rows[11].lots.find(function(parcel){return parcel.id==="parcel-11-1-0";});
        mendingHall=plan.mendingHall=PassageSites.create(lot,{northZ:road("cross-street-11").cross,southZ:road("cross-street-12").cross});
        lot.lowerHallHeight=mendingHall.lowerHallHeight;
        spawns.push({...mendingHall.spawn,y:mendingHall.spawn.y+1.30});
        var upper=mendingHall.upperRoute;
        walks.push({id:upper.id,points:upper.points,people:1,profiles:[6],speed:.92,phase:.37,spread:.14,corridor:.30,
          appendRoster:true,followTreads:true});
      }
      rows.forEach(function(row,i){
        var spec=district.rows[i],mid=(spec[3][1]+spec[4][0])/2;
        var last=rows[i-1],next=rows[i+1];
        var start=last?(last.south+row.north)/2:front+.86;
        var end=next?(row.south+next.north)/2:back-.86;
        spine.push(point(mid,start),point(mid,end));
        if(last?.street===1&&row.street===-1){
          markets.push(start);marketRows.push(i);
          walk(district.id+"-market-"+i,[point(left+.88,start),point(right-.88,start)],13,1.13);
        }
        row.lots.forEach(function(lot){
          if(lot.lowerHallHeight)return;
          var vendor=Alley.vendor(lot);
          if(!vendor)return;
          vendor.id=district.id+"-"+vendor.id;
          vendors.push(vendor);
        });
      });
      walk(district.id+"-crooked-spine",spine,Math.ceil((back-front)/14),.91);
      var frontWalk=(front+rows[0].north)/2,backWalk=(back+rows.at(-1).south)/2;
      var edges=[
        {id:"north-frontage",axis:"x",start:left+.47,end:right-.47,cross:frontWalk,width:1.65},
        {id:"south-frontage",axis:"x",start:left+.47,end:right-.47,cross:backWalk,width:1.65},
        {id:"west-frontage",axis:"z",start:front+.72,end:back-.60,cross:left+(district===WEAVERS?1.68:1.00),width:1.70},
        {id:"east-frontage",axis:"z",start:front+.72,end:back-.60,cross:right-1.02,width:1.70}
      ];
      edges.forEach(function(edge){
        var z=edge.axis==="z";
        var points=[edge.start,edge.end].map(function(at){return z?point(edge.cross,at):point(at,edge.cross);});
        lanes.push(Object.assign({kind:"frontage"},edge,{id:district.id+"-"+edge.id}));
        walk(district.id+"-"+edge.id,points,Math.ceil((edge.end-edge.start)/22),.51);
      });
      var outerX=district===WEAVERS?524.78:-542.05;
      var outerFloor=district===WEAVERS?FLOOR:.41;
      if(district!==WEAVERS)walk(district.id+"-outer-pavement",[point(outerX,front+1,outerFloor),point(outerX,back-1,outerFloor)],
        Math.ceil((back-front)/18),.66);
      markets.forEach(function(z,i){
        if(district===WEAVERS){
          links.push(link("herb-market-connection","x",z,518.0,527.5,3.9,.36,FLOOR));
          walk("shijing-east-herb-market",[point(496,z),point(518,z,.36),point(537,z),point(558,z)],6,1.05);
        }else{
          links.push(link("middle-street-entry-"+i,"x",z,-548.8,-541.6,3.57,FLOOR,.41));
          walk(district.id+"-entry-"+i,[point(-566,z),point(outerX,z,.41),point(outerX,z+8.7,.41)],4,.78);
        }
      });
      if(district===WEAVERS){
        var z=markets[0],south=rows.length-1;
        var lane=net.roads.find(function(l){return l.id===district.id+"-side-alley-"+south+"-1";});
        var bend=(rows[south-1].south+rows[south].north)*.5;
        var nextX=spine.at(-1)[0];
        plan.cover={x:lane.cross,z:1592.65,width:lane.width,length:8.0};
        links.push(link("flower-sidewalk","z",nextX,back-.6,1614.1,3.6,FLOOR,.41));
        links.push(link("well-back-passage","x",1448.35,520.62,525.83,2.58,.36,FLOOR));
        var dogleg=[point(lane.cross,1603.40),point(lane.cross,bend),point(nextX,bend)];
        spawn("shijing-east-covered","石井围东坊 · 楼底折巷",flight(dogleg)[0],0,0);
        spawn("shijing-east-weavers","石井围东坊 · 车衣市集",point(551.35,z,2.1575),Math.PI/2,.045);
        pass(plan,"shijing-east-covered-dogleg",dogleg);
        pass(plan,"shijing-east-herb-passage",[point(494,z),point(619,z)]);
        pass(plan,"shijing-east-crooked-spine",spine.slice(marketRows[0]*2-2));
        plan.water={x:541.2,z:rows[marketRows[0]].north-.026};
        walk("shijing-east-water",[point(530,z),point(plan.water.x,z),point(plan.water.x,plan.water.z-.99)],1,.42);
        walks.at(-1).visit={mode:"wash",seconds:4.3,tap:[plan.water.x+.07,1.1,plan.water.z-.251,.852]};
      }else if(district===MARKET_NORTH){
        var z=markets[0];
        var westMarket=markets[1];
        links.push(link("market-side-entrance","x",westMarket,-720.2,-666.3,3.9,.36,FLOOR));
        walk("shidong-market-link",[point(-719.2,westMarket,.36),point(-667.8,westMarket),point(-638.3,westMarket),point(-614.6,westMarket)],6,.98);
        spawn("shidong-market","市东围 · 青石市口",point(-655.9,z,2.1575),Math.PI/2,.028);
        pass(plan,"shidong-market-passage",[point(-719.2,westMarket,.36),point(-656.4,westMarket),point(-558.0,westMarket)]);
        pass(plan,"shidong-crooked-spine",spine);
        links.push(link("school-crossing-north","z",CROSSING,back-.22,1943.25,3.9,FLOOR,.41));
      }else{
        var pair=rows[3].lots,west=pair[0],east=pair[1],y=west.h+.84,z=west.north+4.35;
        west.roofEastAccess=true;
        plan.bridge={id:"tin-roof-bridge",x0:west.right+.12,x1:east.left-.12,y0:y,y1:y,z:z,tint:STEEL};
        var crossing=[point(west.right-2.0,z,y),point(east.left+1.65,z,y)];
        walk("shidong-roof-link",crossing,1,.38);
        pass(plan,"shidong-tin-roof-link",crossing);
        spawn("shidong-roof-link","市东围 · 铁皮棚连桥",flight(crossing)[0],Math.PI/2,-.10);
        links.push(link("school-crossing-south","z",CROSSING,1956.75,front+.27,3.9,.41,FLOOR));
        var signal=[point(CROSSING,1936.65),point(CROSSING,1943.25,.41),point(CROSSING,1945.15,.27),
          point(CROSSING,1954.85,.27),point(CROSSING,1956.75,.41),point(CROSSING,1968.28)];
        walk("shidong-school-crossing",signal,5,.69);
        pass(plan,"shidong-school-crossing",signal);
      }
    });
    return {author:function(b,drawStreet){plans.forEach(function(plan){author(b,plan,drawStreet);});},
      planFor:function(id){return plans.find(function(plan){return plan.id===id;});},
      districts:plans.map(function(plan){return {id:plan.id,name:plan.district.name,bounds:plan.district.bounds};}),
      lanes:lanes,walks:walks,vendors:vendors,passages:passages,spawns:spawns,mill:mill,mendingHall:mendingHall};
  }
  function overheadRoom(b,room){
    var {x,z,width,length}=room,id="folded-alley-workroom",span=width+.37;
    b.part(id+"-deck",x,4.75,z,span,.24,length+.28,CONCRETE,{material:27});
    b.part(id+"-upper-room",x,6.46,z,span,3.19,length,TILE,
      {material:30,wx:1.16,wy:3.19,detail:.56,phase:.62,parameter:.24,mask:31,trim:[.68,.63,.52]});
    b.part(id+"-sheet-eaves",x,8.19,z,span+.24,.16,length+.65,STEEL,{material:22,pitch:.055,glyph:"/"});
    for(var side of [-1,1]){
      var face=z+side*length/2;
      b.part(id+"-canopy-"+side,x,7.06,face+side*.29,span+.09,.075,.61,TILE,
        {material:22,pitch:-side*.12,wx:.21,glyph:"/"});
      b.beam(id+"-bracket-"+side,[x+side*(span*.5-.15),4.13,face],[x+side*.30,4.65,face],.11,STEEL,{material:21});
    }
    b.part(id+"-tube-lamp",x+.35,4.57,z,.091,.054,.91,[.79,.78,.66],
      {material:6,glyph:"-",emission:1.85,parameter:6.8,solid:false});
    b.beam(id+"-clothesline",[x-span*.5,4.46,z+length*.5+.5],[x+span*.5,4.4,z+length*.5+.81],.028,STEEL,
      {material:21,glyph:"-",solid:false});
    b.part(id+"-hanging-apron",x-.16,4.15,z+length*.5+.62,.57,.51,.035,[.56,.61,.50],
      {material:13,glyph:"~",solid:false});
  }
  // Two runs of dye yards lead from the soaking courts to the cutters.
  // Only the deep side of a recess takes a projecting rack. Both arms
  // key into the wall, clear of the service-box bay and the through route.
  function dyeYards(b,plan){
    var indigo=[.12,.29,.44],madder=[.56,.21,.16],linen=[.81,.72,.55],jade=[.21,.48,.44];
    for(var [row,west,east] of [[2,linen,jade],[3,indigo,indigo],[4,jade,madder]]){
      for(var [col,tint] of [[1,west],[5,east]]){
        var id=plan.id+"-side-alley-"+row+"-"+col;
        var lane=plan.network.roads.find(r=>r.id===id),bays=lane.bays;
        var side=bays[4].left>lane.cross?1:-1,edge=side>0?bays[1].right:bays[7].left;
        var z=side>0?(bays[1].from+bays[2].to)/2:(bays[6].from+bays[7].to)/2;
        var x=edge-side*.69,y=3.57,key="dye-rack-"+row+"-"+col;
        for(var end of [-1,1]){
          var hook=z+end*1.06;
          b.part(key+"-arm-"+end,edge-side*.366,y,hook,.84,.072,.072,STEEL,{material:21});
          b.beam(key+"-brace-"+end,[edge+side*.031,y-.47,hook],[x+side*.14,y,hook],.053,STEEL,{material:21});
        }
        b.part(key+"-rod",x,y,z,.057,.061,2.37,STEEL,{material:21});
        for(var k of [-1,1]){
          var drop=k>0?.86:1.12,at=z+k*.49;
          b.part(key+"-bolt-"+k,x,y-drop/2,at,.068,drop,.87,tint,{material:13,glyph:"~"});
          b.part(key+"-selvedge-"+k,x-side*.036,y-drop+.079,at,.012,.054,.87,
            tint===linen?indigo:linen,{material:13,solid:false});
        }
      }
    }
  }
  function author(b,plan,drawStreet){
    var district=plan.district,[left,right,front,back]=district.bounds;
    var description=district===MARKET_NORTH?"从晒布埕穿过青石市，绕到风箱巷的深檐下。米糕市南面是缝补楼，沿书声巷去小学横街":
      district===MARKET_SOUTH?"过小学横街进学堂里，从铁皮棚连桥下的直巷进市集。沿豆香里与竹扇坊的檐下双院走到南围弄":"从浸布埕绕过靛青里的挑窗，沿裁衣巷到车衣市集。穿楼豆坊后门朝向围裙巷和架空房";
    b.site(plan.id,district.name,0,0,description,function(){
      b.part("foundation",(left+right)/2,.18,(front+back)/2,right-left,.36,back-front,CONCRETE,{material:24,wx:1.35,wy:1.62});
      // Stop the shared street run before the mill, mending hall and bridges.
      drawStreet(b,plan);
      if(plan.mill){plan.mill.author(b);dyeYards(b,plan);}
      if(plan.mendingHall)plan.mendingHall.author(b);
      for(var i=0;i<plan.rows.length;i+=2){
        var lane=plan.network.roads.find(function(l){return l.id===plan.id+"-side-alley-"+i+"-1";});
        Alley.overheadCable(b,lane,"service-wire-"+i,.43+(i%3)*.085,7.1+i*.18,8.06+i*.14,.59);
      }
      if(plan.cover)overheadRoom(b,plan.cover);
      if(plan.water)Alley.servicePoint(b,"weaving-lane-tap",plan.water.x,plan.water.z,-1);
      if(plan.bridge){
        Alley.roofBridge(b,plan.bridge);
        for(var i=0;i<8;i++)b.part("school-zebra-"+i,CROSSING,.276,1945.65+i*1.24,3.66,.012,.52,
          [.70,.69,.58],{material:6,emission:.04,glyph:"=",solid:false});
      }
    },{kind:"urban-village",bounds:district.bounds});
  }
  return Object.freeze({create:create});
});
