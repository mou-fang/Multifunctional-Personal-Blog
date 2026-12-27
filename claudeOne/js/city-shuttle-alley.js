/* Parcels, street surfaces and building services share the same measured clearances. */
(function(root,factory){var api=factory();if(typeof module==="object"&&module.exports)module.exports=api;if(root)root.CityShuttleAlley=api;})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var FLOOR=.36,FRONTAGE_FLOOR=.389;
  var SIGNS=Object.freeze([
    ["榕橋士多","RONG KIU STORE","#3a6652","#f2e5bb"],
    ["陳記茶檔","CHAN KEE TEA","#6c3931","#ffe4b9"],
    ["合興粉麵","HOP HING NOODLES","#ad8e53","#382619"],
    ["永安配匙","WING ON KEYS","#355364","#eadca7"],
    ["新記車衣","SUN KEE TAILOR","#6f4241","#efddd0"],
    ["生記魚蛋","SANG KEE FISH BALLS","#486656","#e9ebd2"],
    ["棠西電器","TONG SAI ELECTRIC","#3a5161","#eee4c4"],
    ["昌盛五金","CHEONG SHING TOOLS","#a78f55","#312d26"],
    ["渡口冰室","FERRY CAFE","#41675f","#f3ead4"],
    ["順風漁具","SHUN FUNG TACKLE","#3b5055","#ebe5d8"],
    ["東港焊接","DOCKSIDE WELDING","#764e35","#e6d8ae"],
    ["永發輪胎","WING FAT TYRES","#495357","#e8d7ad"],
    ["公共水喉","STANDPIPE","#45574b","#ece5d0"],
    ["雨巷里巷","YUE HONG LANE","#3c5361","#f1e9d5"],
    ["榕橋理髮","RONG KIU BARBER","#735944","#f2e4cb"],
    ["榕橋菜市","RONG KIU MARKET","#416459","#f1e4bb"],
    ["奶茶・多士","MILK TEA / TOAST","#ded3b0","#4b3830"],
    ["公用電錶","METER ROOM","#74623f","#efe0a8"],
    ["新記修鞋","SUN KEE SHOE REPAIR","#674234","#ecdbab"],
    ["棉織巷","MIN CHIK LANE","#42585b","#f2e7ca"],
    ["街坊水房","COMMUNAL WASHROOM","#386458","#f1e7c7"],
    ["單車修理","BICYCLE REPAIR","#805033","#f4e7bf"],
    ["配電通道","ELECTRIC SERVICE","#675938","#f2eacb"],
    ["老城街市","OLD TOWN MARKET","#426059","#f0e5c3"],
    ["海產・冰鮮","FISH / SEAFOOD","#516967","#e9f1e4"],
    ["時菜・生果","VEGETABLES / FRUIT","#646a47","#f5e4ba"],
    ["公用洗衣間","COMMUNAL LAUNDRY","#506776","#e8e8d5"],
    ["街坊收件處","PARCEL ROOM","#77613d","#f0e2bd"],
    ["街坊修理間","NEIGHBOURHOOD REPAIRS","#775243","#f1e6ca"],
    ["街口煎餅","JIANBING  ·  ¥6","#923e32","#f4e1b7"],
    ["金棠會客","GOLDEN COURT","#243d38","#edcf91"],
    ["合記玻璃試水","HOP KEE GLASS","#784f38","#f4e0ac"],
    ["棉織金魚檔","LOOM LANE AQUARIUM","#355751","#f2e4b1"],
    ["老城渡口","OLD TOWN FERRY","#4f593e","#efdeae"],
    ["金融區渡口","FINANCIAL QUAY","#335954","#e9dec0"],
    ["穿樓豆坊","WEAVERS SOY MILL","#525a40","#f2e4bd"],
    ["石磨豆花","STONE GROUND TOFU","#3e6250","#f1e5c4"],
    ["銀灣疊台","SILVER TERRACES","#3f5951","#f3e5cf"],
    ["銀灣咖啡","SILVER BAY CAFE","#405e51","#eddeaf"],
    ["寫字樓門廳","OFFICE LOBBY","#354d50","#e1e0ce"],
    ["臨江服務處","RIVERFRONT SERVICES","#48645b","#f0e7c7"],
    ["街坊告示","COMMUNITY NOTICE","#546453","#efe7c7"],
    ["東港工料","DOCK SUPPLIES","#574437","#e8d9af"],
    ["街坊雜貨","CORNER GROCER","#744338","#f0e3ba"],
    ["街坊書報","NEWS / BOOKS","#4a6656","#eee4c5"],
    ["一樓接待・二樓洽談","1F RECEPTION   /   2F MEETING","#45564f","#eee8cf"],
    ["沿江步道・渡口","RIVER WALK   /   FERRY","#526858","#efecd5"],
    ["街坊服務・九至五","COMMUNITY DESK   /   09:00-17:00","#526254","#f1e6c6"],
    ["彩燈工棚","LANTERN WORKSHOP   /   23","#70483a","#f5e0b1"],
    ["花城藝術角","HUACHENG ART CORNER   /   23","#375e55","#e8edd9"],
    ["街坊借凳櫃","COMMUNAL STOOLS","#714d37","#f4dfb7"],
    ["窄巷修凳間","STOOL REPAIR","#415951","#f0e4c2"],
    ["瓦縫試風間","WA FENG FAN REPAIR","#466257","#f1deb2"],
    ["濱廊內街","EAST QUAY COURT","#354642","#f1dfb5"],
    ["吹風請取號","TAKE A TICKET FOR THE FAN","#395b57","#f5e6b7"],
    ["候潮欄台","RIVER LOOKOUT","#263d41","#eee0b6"],
    ["天降冰塊","按顆收費   ·   HAIL BY THE PIECE","#315862","#f1e4ac"]
  ]);
  var TRADE={
    TEA:1,RICE:2,TOFU:0,FIX:6,HERB:0,BUN:1,KEY:3,FAN:6,NOOD:2,EGG:0,SOUP:2,SEW:4,MEND:3,FISH:5,SOAP:0,
    CAFE:8,WOK:2,DYE:4,OIL:7,SHOE:18,BAG:4,MILK:0,NET:9,ICE:8,BOAT:9,ROPE:9,PART:7,WELD:10,TYRE:11,TOOLS:7,BOLT:7,BARBER:14
  };
  var SOOT=[.24,.27,.25],PIPE=[.31,.34,.31],MORTAR=[.48,.48,.42],DAMP=[.32,.36,.34],CONCRETE=[.51,.51,.45];
  var FOLDING={material:22,glyph:"=",wx:.18,wy:.145};
  var STEEL={material:21,glyph:"-",wx:.28,wy:.20};
  var COAT={material:23,glyph:":",wx:.44,wy:.24},WOOD={material:26,glyph:"-"};
  // Clear width and height as fractions of a bay, recess in metres, and sash layout.
  var WINDOW_PROFILES={
    j:[.61,.58,.31,0],c:[.49,.66,.32,1],r:[.42,.65,.35,1],
    b:[.72,.54,.25,2],w:[.54,.60,.37,0],v:[.47,.51,.30,3],
    g:[.82,.65,.24,2],s:[.77,.68,.23,2],a:[.54,.61,.34,1]
  };
  function windowOptions(lot){
    var profile=WINDOW_PROFILES[lot.type],address=lot.address;
    return {material:30,wx:lot.style.pitch,wy:lot.style.floor,detail:profile[0],phase:profile[1],parameter:profile[2],
      mask:address*4+profile[3],trim:lot.style.trim};
  }
  function windowBay(options,span,height,column,row,face){
    var pitch=span/Math.max(1,Math.floor(span/options.wx+.5)),level=height/Math.max(1,Math.floor(height/options.wy+.5));
    var key=(column*5+row*3+Math.floor(options.mask/4)+face*7)%19;
    var center=(column+.5+(key===1?.075:key===12?-.075:0))*pitch;
    var width=pitch*options.detail*(key===1||key===12?.75:1);
    var openingHeight=level*options.phase*(key===7?.81:1);
    var bottom=(row+.55)*level-openingHeight/2;
    return {center:center,width:width,bottom:bottom,height:openingHeight};
  }

  function parcels(district,styles){
    return district.rows.map(function(row,rowIndex){
      var north=row[0],south=row[1],street=row[2],lots=[];
      row.slice(3).forEach(function(strip,stripIndex){
        var sizes=strip[2].split(" ").map(function(spec){
          var measures=spec.slice(1).split("/").map(Number);
          return {style:styles[spec[0]],type:spec[0],width:measures[0],height:measures[1]};
        });
        var scale=(strip[1]-strip[0]-district.gap*(sizes.length-1))/sizes.reduce(function(sum,p){return sum+p.width;},0);
        var edge=strip[0];
        sizes.forEach(function(p,i){
          var w=p.width*scale,signs=street&&district.shops[street>0?0:1];
          var sign=signs&&((i+stripIndex)%2===0)?signs[Math.floor(i/2)+stripIndex*3]:null;
          var id="parcel-"+rowIndex+"-"+stripIndex+"-"+i;
          lots.push({id:id,address:rowIndex*7+stripIndex*17+i+1,left:edge,right:edge+w,north:north,south:south,
            northEntry:district.northEntries&&district.northEntries[id],
            x:edge+w/2,z:(north+south)/2,w:w,d:south-north,h:p.height,type:p.type,style:p.style,street:street,sign:sign});
          edge+=w+district.gap;
        });
      });
      return {id:rowIndex,north:north,south:south,street:street,lots:lots};
    });
  }
  function approach(b,site){
    var depth=site.end-site.start,slope=Math.atan2(site.high-site.low,depth),y=(site.low+site.high)/2-.255*Math.cos(slope);
    var across=site.axis==="x",middle=(site.start+site.end)/2;
    b.part(site.id,across?middle:site.cross,y,across?site.cross:middle,site.width,.51,Math.hypot(depth,site.high-site.low),DAMP,
      {yaw:across?Math.PI/2:0,pitch:-slope,material:24,wx:1.05,wy:1.24,glyph:"."});
  }
  function network(district,rows){
    var bounds=district.bounds,roads=[],walks=[];
    function street(id,axis,start,end,cross,width,kind){
      var record={id:district.id+"-"+id,axis:axis,start:start,end:end,cross:cross,width:width,kind:kind};
      roads.push(record);
      return record;
    }
    function walking(road,count,phase,points){
      var z=road.axis==="z",point=function(m){return z?[road.cross,FLOOR,m]:[m,FLOOR,road.cross];};
      walks.push({id:road.id,points:points||[point(road.start+.45),point(road.end-.45)],speed:z?1.07:1.14,people:count,
        spread:.49,corridor:Math.min(1.10,road.width/2-.55),phase:phase});
    }
    function walkInCourt(court){
      for(var side of [-1,1]){
        var cross=court.cross+side*(court.width/2-1.30);
        walking({id:court.id+(side<0?"-north":"-south"),axis:"x",start:court.start,end:court.end,cross:cross,width:2.23},
          Math.ceil((court.end-court.start)/31),side<0?.36:.61);
      }
    }
    var crossings=rows.map(function(row,i){
      if(!i)return [];
      var last=rows[i-1],width=row.north-last.south,center=(last.south+row.north)/2;
      if(bounds){
        var market=last.street===1&&row.street===-1;
        var spans=district.crossings?.[i]||[[bounds[0]+.8,bounds[1]-.8]];
        return spans.map(function(span,j){
          var id="cross-street-"+i+(j?"-"+j:"");
          var across=street(id,"x",span[0],span[1],center,width,market?"market":"cross");
          if(!market)walking(across,Math.ceil((across.end-across.start)/34),.53);
          return across;
        });
      }
      if(width<6||width>16.01)return [];
      var courts=[];
      district.rows[i-1].slice(3).forEach(function(before,northIndex){
        district.rows[i].slice(3).forEach(function(after,southIndex){
          var start=Math.max(before[0],after[0])+.12,end=Math.min(before[1],after[1])-.12;
          if(end-start<4)return;
          var court=street("court-"+i+"-"+northIndex+"-"+southIndex,"x",start,end,center,width,"court");
          courts.push(court);walkInCourt(court);
        });
      });
      return courts;
    });
    function join(road,across,end,preferred){
      var x=road.cross,edge=end<0?road.start:road.end;
      var hub=(across||[]).find(function(link){return x-link.start>1.3&&link.end-x>1.3;});
      if(!hub)return [[x,FLOOR,edge-end*.45]];
      var cross=hub.cross-(hub.kind==="court"?end*(hub.width/2-1.30):0);
      var branch=x+(preferred<0&&x-hub.start>5.5?-4.4:hub.end-x>5.5?4.4:-Math.min(4.4,x-hub.start-.45));
      var bend=Math.min(.70,Math.abs(cross-edge)*.57,Math.abs(branch-x)*.68);
      var corner=[[branch,FLOOR,cross],[x+Math.sign(branch-x)*bend,FLOOR,cross],[x,FLOOR,cross-end*bend]];
      return end<0?corner:corner.reverse();
    }
    rows.forEach(function(row,i){
      row.lots.slice(1).forEach(function(east,index){
        var west=row.lots[index],width=east.left-west.right;
        if(!bounds&&width>15.04)return;
        var alley=street("side-alley-"+i+"-"+index,"z",row.north,row.south,(west.right+east.left)/2,width,"side");
        // A whole north–south spine already has its own through route.
        if(!bounds||width<5.5){
          var phase=Math.max(.22,Math.min(.77,.5+(east.h-west.h)*.019));
          var direction=index%2===0?-1:1;
          walking(alley,1,phase,join(alley,crossings[i],-1,direction).concat(join(alley,crossings[i+1],1,-direction)));
        }
      });
    });
    return {roads:roads,walks:walks};
  }
  function frontagePaths(district,rows,network){
    var roads=[],walks=[];
    function add(id,axis,from,to,cross,wallSide){
      if(to-from<2.8)return;
      var road={id:district.id+"-frontage-"+id,axis:axis,start:from,end:to,cross:cross,width:2.34,kind:"frontage",wallSide:wallSide};
      roads.push(road);
      return road;
    }
    function point(road,along){return road.axis==="x"?[along,FRONTAGE_FLOOR,road.cross]:[road.cross,FRONTAGE_FLOOR,along];}
    function walk(road){
      walks.push({id:road.id,points:[point(road,road.start+.45),point(road,road.end-.45)],speed:1.12,
        people:Math.max(1,Math.ceil((road.end-road.start)/28)),spread:.43,corridor:.71,phase:.47});
    }
    if(district.perimeters){
      district.perimeters.forEach(function(corners,index){
        var length=0;
        var points=corners.concat([corners[0]]);
        for(var i=1;i<points.length;i++){
          var a=points[i-1],c=points[i],along=a[1]===c[1]?0:1;
          length+=Math.abs(c[along]-a[along]);
          var direction=Math.sign(c[along]-a[along]);
          add("loop-"+index+"-"+i,along?"z":"x",Math.min(a[along],c[along])-.82,
            Math.max(a[along],c[along])+.82,a[1-along],along?-direction:direction);
        }
        walks.push({id:district.id+"-perimeter-"+index,points:points.map(function(p){return [p[0],FRONTAGE_FLOOR,p[1]];}),
          closed:true,speed:1.16,people:Math.ceil(length/16),spread:.48,corridor:.74,phase:.37});
      });
      return {roads:roads,walks:walks};
    }
    // Build the pavements along faces with no court or close parallel alley.
    // A detached strip can share part of its frontage with a neighbouring row.
    function remainder(from,to,links){
      var spans=[];
      links.sort(function(a,c){return a.start-c.start;}).forEach(function(link){
        if(link.end<=from||link.start>=to)return;
        if(link.start>from)spans.push([from,Math.min(link.start,to)]);
        from=Math.max(from,link.end);
      });
      if(from<to)spans.push([from,to]);
      return spans;
    }
    rows.forEach(function(row,i){
      var strips=district.rows[i].slice(3);
      strips.forEach(function(strip,j){
        for(var side of [-1,1]){
          var face=side<0?row.north:row.south;
          var links=network.roads.filter(function(road){
            return road.axis==="x"&&Math.abs((road.cross-face)*side-road.width/2)<.05;
          });
          remainder(strip[0],strip[1],links).forEach(function(span,k){
            var id=i+"-"+j+"-"+(side<0?"north":"south")+"-"+k;
            var road=add(id,"x",span[0]-.56,span[1]+.56,face+side*1.65,-side);
            if(road)walk(road);
          });
          var adjacent=strips[j+side],edge=side<0?strip[0]:strip[1];
          if(adjacent&&Math.abs(adjacent[side<0?1:0]-edge)<=15.04)continue;
          var end=add(i+"-"+j+"-"+(side<0?"west":"east"),"z",row.north-.58,row.south+.58,edge+side*1.65,-side);
          if(end)walk(end);
        }
      });
    });
    if(district.northSidewalk!=null){
      rows[0].lots.forEach(function(lot,i){
        var link=add("door-link-"+i,"z",district.northSidewalk,lot.north+.08,podiumEntrance(lot,true),0);
        link.rest=i%3===0;
        walk(link);
      });
    }
    return {roads:roads,walks:walks};
  }
  function pavingPattern(finish,wx,wy){
    return finish?{material:24,wx:finish.joints[0],wy:finish.joints[1],detail:70+finish.age,phase:finish.upkeep,glyph:"."}
      :{material:24,wx:wx,wy:wy,glyph:"."};
  }
  function courtPavement(b,road,finish){
    var length=road.end-road.start,mid=(road.start+road.end)/2;
    onRoad(b,road,"service-lane",mid,0,.283,length,.064,road.width+.23,finish?finish.lane:[.36,.36,.33],
      pavingPattern(finish,2.85,1.64));
    for(var side of [-1,1]){
      var offset=side*(road.width/2-1.30),curb=offset-side*1.09;
      onRoad(b,road,"walk-"+side,mid,offset,.332,length,.036,2.23,finish?finish.walk:[.45,.46,.42],
        pavingPattern(finish,1.82,1.08));
      onRoad(b,road,"kerb-"+side,mid,curb,.334,length,.034,.15,CONCRETE,COAT);
      var repeats=Math.max(1,Math.floor(length/32));
      for(var i=0;i<repeats;i++){
        var at=road.start+(i+.5+(side>0?.16:-.13))*length/repeats;
        onRoad(b,road,"silt-trap-"+side+"-"+i,at,curb+side*.13,.354,.62,.012,.25,SOOT,
          {material:21,wx:.093,wy:.07,glyph:"=",solid:false});
        if(i%2===0){
          // Move a conflicting wall set together onto the nearer masonry
          // return. The storm inlet above stays at its surveyed drain.
          for(var mouth of road.serviceMouths||[]){
            if(mouth.side===side&&at>mouth.left-.25&&at<mouth.right+.25)
              at=at<(mouth.left+mouth.right)/2?mouth.left-.54:mouth.right+.54;
          }
          var pier=road.servicePier?.side===side&&i===0;
          if(pier)at=road.servicePier.x;
          var wall=side*(road.width/2-.18);
          // The west quay elbow follows this facade at 1.99 m. Mount the
          // existing meter flush to the plinth below the flight corridor.
          var low=road.id==="west-river-blocks-court-2-1-1"&&side<0&&i===2;
          // The original end-row piers stand 25 mm behind each meter
          // and 95 mm behind the bracket. Seat the back inside masonry,
          // keeping the street face and the lamp's actual position fixed.
          var socket=road.arcadeWallSide===side;
          // Market shops have no projecting plinth. Seat the hardware
          // 15 mm inside the straight masonry instead.
          var boxBack=pier?.050:socket?.032:0,armBack=pier?.085:socket?.053:0;
          onRoad(b,road,"service-box-"+side+"-"+i,at,low?wall+side*.04:wall+side*boxBack,low?.86:1.53,.32,.43,.19+2*boxBack,PIPE,STEEL);
          onRoad(b,road,"wall-light-arm-"+side+"-"+i,at,wall-side*(.23-armBack),3.11,.074,.068,.51+2*armBack,PIPE,STEEL);
          onRoad(b,road,"wall-light-"+side+"-"+i,at,wall-side*.46,3.10,.32,.062,.19,[.88,.80,.63],
            {material:6,emission:1.83,parameter:4.6,glyph:"-",solid:false});
        }
      }
    }
  }
  function onRoad(b,road,suffix,along,offset,y,length,height,width,tint,options){
    var side=road.cross+offset,id=road.id+"-"+suffix;
    if(road.axis==="z")b.part(id,side,y,along,width,height,length,tint,options);
    else b.part(id,along,y,side,length,height,width,tint,options);
  }
  function pocketPaving(b,road,finish){
    var id=road.id,drain={material:21,glyph:"-",solid:false};
    var tile=pavingPattern(finish,2.35,1.55),last=road.bays.length-1;
    road.bays.forEach(function(bay,i){
      // 6 mm lap across internal slab seams; the landing reaches the
      // nearest perimeter walk even at a free end without a service court.
      var from=bay.from-(i===0?.60:.006),to=bay.to+(i===last?.60:.006);
      b.part(id+"-walkable-slab"+(i?"-"+i:""),(bay.left+bay.right)/2,.365,(from+to)/2,
        bay.right-bay.left+.012,.025,to-from,finish?finish.lane:DAMP,tile);
      for(var side of [-1,1]){
        var edge=side<0?"left":"right",inset=bay[edge]-side*.19;
        // Both down-street runs meet the inset transverse grate, rather
        // than ending 19 cm short of it on the side of an opening.
        var start=bay.from+(i?.19*Math.sign((bay[edge]-road.bays[i-1][edge])*side):0);
        var end=bay.to+(i<last?.19*Math.sign((road.bays[i+1][edge]-bay[edge])*side):0);
        b.part(id+"-gutter-"+side+"-"+i,inset,.379,(start+end)/2,
          .16,.012,end-start,SOOT,drain);
        if(i&&road.bays[i-1][edge]!==bay[edge]){
          var before=road.bays[i-1][edge]-side*.19;
          var retreat=(inset-before)*side>0;
          b.part(id+"-gutter-return-"+i,(before+inset)/2,.379,bay.from+(retreat?.19:-.19),
            Math.abs(inset-before)+.16,.012,.16,SOOT,drain);
        }
      }
    });
    var gate=road.bays[0],window=road.bays[last/2];
    b.part(id+"-inspection-grate",gate.right-.31,.387,gate.from+(last>=6?(gate.to-gate.from)*.60:2.25),.38,.016,.64,
      [.24,.29,.28],{material:21,wx:.075,wy:.075,glyph:"=",solid:false});
    // Cabinets go on the opposite masonry, never across a shutter or
    // the glazing of the projecting workshop.
    var service=window.left>road.cross?window.right-.076:window.left+.076;
    b.part(id+"-wall-junction-box",service,1.54,(window.from+window.to)/2,.16,.48,.37,PIPE,STEEL);
  }
  function pavement(b,roads,finish){
    roads.forEach(function(road){
      if(road.bays){pocketPaving(b,road,finish);return;}
      if(road.kind==="court"){courtPavement(b,road,finish);return;}
      if(road.kind==="frontage"){
        var span=road.end-road.start,centre=(road.start+road.end)/2;
        onRoad(b,road,"walkable-slab",centre,0,FRONTAGE_FLOOR-.29,span,.580,road.width,finish?finish.walk:[.44,.43,.39],pavingPattern(finish,1.38,.91));
        if(!road.wallSide){
          onRoad(b,road,"tactile-band",road.start+.57,0,FRONTAGE_FLOOR+.011,.38,.016,road.width-.14,[.55,.44,.27],
            {material:24,wx:.105,wy:.112,glyph:"+",solid:false});
          if(road.rest){
            onRoad(b,road,"rest-pad",centre,1.97,FRONTAGE_FLOOR-.21,2.82,.42,1.84,[.42,.43,.38],COAT);
            onRoad(b,road,"bench-seat",centre-.26,2.02,.85,1.61,.087,.42,[.49,.36,.23],WOOD);
            onRoad(b,road,"bench-back",centre-.26,2.19,1.08,1.63,.21,.09,[.46,.33,.21],WOOD);
            for(var end of [-1,1])onRoad(b,road,"bench-foot-"+end,centre-.26+end*.62,2.04,.59,.09,.42,.32,PIPE,STEEL);
            onRoad(b,road,"bin-case",centre+.99,2.08,.76,.43,.72,.44,[.34,.43,.38],STEEL);
            onRoad(b,road,"bin-lid",centre+.99,2.08,1.145,.47,.061,.48,[.44,.49,.41],FOLDING);
          }
          return;
        }
        onRoad(b,road,"edge-drain",centre,road.wallSide*.98,FRONTAGE_FLOOR+.004,span-.05,.008,.27,SOOT,
          {material:21,wx:.12,wy:.11,glyph:"-",solid:false});
        var grates=Math.ceil(span/19);
        for(var i=0;i<grates;i++){
          var grate=road.start+span*(i+.48)/grates;
          onRoad(b,road,"catch-basin-"+i,grate,road.wallSide*.96,FRONTAGE_FLOOR+.009,.56,.016,.32,[.26,.30,.28],
            {material:22,wx:.087,wy:.085,glyph:"=",solid:false});
        }
        return;
      }
      var length=road.end-road.start,mid=(road.end+road.start)/2;
      var width=road.width-.10,edge=road.width/2-.20;
      onRoad(b,road,"walkable-slab",mid,0,.365,length,.025,width,finish?finish.lane:DAMP,pavingPattern(finish,2.35,1.55));
      for(var side of [-1,1]){
        onRoad(b,road,"gutter-"+side,mid,side*edge,.379,length-.10,.012,.16,SOOT,{material:21,glyph:"-",solid:false});
      }
      if(road.kind==="side"){
        var at=road.start+Math.min(2.4,length*.23);
        onRoad(b,road,"inspection-grate",at,edge-.13,.387,.64,.016,.38,[.24,.29,.28],{material:21,wx:.075,wy:.075,glyph:"=",solid:false});
        var cabinet=road.width<2?.08:.16;
        onRoad(b,road,"wall-junction-box",road.junctionAt??mid,-road.width/2+cabinet*.41,1.54,.37,.48,cabinet,PIPE,STEEL);
      }else{
        var count=Math.ceil(length/22);
        for(var i=0;i<count;i++){
          var at=road.start+(i+.5)*length/count;
          onRoad(b,road,"storm-grate-"+i,at,-edge+.02,.387,.64,.016,.31,SOOT,{material:21,wx:.095,wy:.105,glyph:"=",solid:false});
        }
      }
    });
  }
  function chineseSign(b,id,x,y,z,w,h,yaw,index,tint,twoSided){
    b.part(id+"-box",x,y,z,w+.08,h+.08,.15,tint,{yaw:yaw,material:21,glyph:"-"});
    var dx=Math.sin(yaw)*.087,dz=Math.cos(yaw)*.087;
    b.part(id,x+dx,y,z+dz,w,h,.028,tint,{yaw:yaw,material:20,detail:index,glyph:"=",emission:.20,solid:false});
    if(twoSided)b.part(id+"-reverse",x-dx,y,z-dz,w,h,.028,tint,{yaw:yaw+Math.PI,material:20,detail:index,glyph:"=",emission:.20,solid:false});
  }
  function condenser(b,id,x,y,z,facing,small,sideWall){
    var width=small?.64:.89,depth=small?.32:.40;
    function part(tag,a,h,c,w,r,d,color,options){
      b.part(id+"-"+tag,sideWall?c:a,h,sideWall?a:c,sideWall?d:w,r,sideWall?w:d,color,options);
    }
    function disk(tag,a,c,rx,h,rz,color,options){
      b.cylinder(id+"-"+tag,sideWall?c:a,y,sideWall?a:c,rx,h,rz,color,
        Object.assign(sideWall?{roll:Math.PI/2}:{pitch:Math.PI/2},options));
    }
    function point(a,h,c){return sideWall?[c,h,a]:[a,h,c];}
    part("cabinet",x,y,z,width,.57,depth,[.61,.64,.60],{material:21,glyph:"="});
    disk("fan",x-width*.18,z+facing*(depth*.5+.013),.194,.045,.19,SOOT,{material:21,wx:.065,glyph:"@"});
    part("intake",x+width*.28,y,z+facing*(depth*.5+.013),width*.23,.36,.036,PIPE,{material:22,wy:.072,glyph:":"});
    if(!small){
      var center=x-width*.18,face=z+facing*(depth*.5+.046);
      disk("hub",center,face,.062,.027,.062,PIPE,{material:21,glyph:"o",solid:false});
      for(var row of [-1,0,1]){
        part("fan-bar-"+row,center,y+row*.091,face,.33-Math.abs(row)*.038,.016,.016,[.56,.58,.54],STEEL);
      }
    }
    for(var side of [-1,1]){
      var foot=x+side*width*.30;
      b.beam(id+"-bracket-"+side,point(foot,y-.31,z+facing*depth*.34),point(foot,y-.54,z-facing*depth*.52),.044,PIPE,STEEL);
    }
  }
  var ROOF_STOCK=[
    [.36,.43,.43],[.47,.43,.35],[.38,.45,.35],[.49,.36,.30],[.43,.48,.47],[.35,.42,.50]
  ];
  var ROOF_MORTAR=[[.43,.42,.37],[.48,.45,.39],[.35,.39,.40],[.42,.47,.43]];
  function villageRoofStock(lot){
    return Math.floor(lot.x*1.73+lot.z*.326);
  }
  function roofTone(tint,key,stock,blend){
    var paint=stock[((key%stock.length)+stock.length)%stock.length];
    return tint.map(function(value,index){return value*(1-blend)+paint[index]*blend;});
  }
  function villageDeck(tint,key){
    return roofTone(tint,key,ROOF_MORTAR,.76);
  }
  function villageSheet(b,id,centre,span,pitch,tint,key){
    var [x,y,z]=centre,[w,d]=span;
    var finish={material:22,detail:44,wx:.39+(key+1200)%4*.048,wy:.42,pitch:pitch,glyph:"/"};
    b.part(id,x,y,z,w,.16,d,roofTone(tint,key,ROOF_STOCK,.68),finish);
    var direction=key%2?1:-1;
    var shift=d*(.05+Math.abs(key%5)*.045)*direction;
    var patchWide=w*(.25+Math.abs(key%4)*.066),patchDeep=d*(.34+Math.abs(key%3)*.096);
    var lift=.097,sin=Math.sin(pitch),cos=Math.cos(pitch);
    b.part(id+"-replacement-sheet",x+direction*w*.19,y-shift*sin+lift*cos,z+shift*cos+lift*sin,
      patchWide,.045,patchDeep,roofTone(tint,key+3,ROOF_STOCK,.87),Object.assign({solid:false},finish));
  }
  function villageGable(b,id,x,z,w,d,deck,tint,key){
    var run=d*.365,eave=deck+.37,rise=Math.min(2.25,run*.31),pitch=Math.atan2(rise,run);
    for(var side of [-1,1]){
      villageSheet(b,id+"-slope-"+side,[x,eave+rise*.5,z+side*run*.5],
        [w*.82,Math.hypot(run,rise)+.07],side*pitch,tint,key+(side===1?2:0));
      var wall=x+side*w*.386;
      b.part(id+"-end-post-"+side,wall,(deck+eave)*.5,z,.17,eave-deck,d*.704,
        roofTone(tint,key,ROOF_STOCK,.68),FOLDING);
      b.triangle(id+"-end-gable-"+side,[[wall,eave,z-run+.075],[wall,eave+rise,z],[wall,eave,z+run-.075]],
        roofTone(tint,key+2,ROOF_STOCK,.56),{material:22,wx:.35,wy:.36,glyph:"/"});
    }
    b.beam(id+"-ridge",[x-w*.413,eave+rise+.055,z],[x+w*.413,eave+rise+.055,z],.15,
      roofTone(tint,key+4,ROOF_STOCK,.76),FOLDING);
  }
  function roofUse(b,lot,top){
    var id=lot.id,x=lot.x,z=lot.z,w=lot.w,d=lot.d,t=lot.type;
    var weather=t==="w"?[.49,.48,.42]:[.37,.39,.35],turn=lot.roofDrainSide??(lot.street||Math.sign(Math.sin(lot.x*.019))||1);
    b.part(id+"-roof-waterproofing",x-w*.15,top+.495,z+turn*d*.21,w*.49,.06,d*.42,weather,{material:27,wx:1.3,wy:1.8,glyph:"."});
    b.part(id+"-roof-screen",x-w*.29,top+.894,z+turn*d*.38,w*.35,.83,.14,CONCRETE,COAT);
    b.part(id+"-scupper",x-w*.385,top+.496,z+turn*d*.44,.34,.068,.61,SOOT,STEEL);
    if(t==="c"||t==="b"||t==="v"){
      var tx=x+w*.24,tz=z-d*.26;
      b.part(id+"-tank-platform",tx,top+1.275,tz,1.87,.13,1.96,SOOT,STEEL);
      for(var side of [-1,1]){
        b.part(id+"-tank-support-"+side,tx+side*.70,top+.835,tz,.17,.71,1.72,CONCRETE,COAT);
      }
      b.cylinder(id+"-water-storage",tx,top+1.93,tz,.77,1.46,.79,t==="v"?[.40,.48,.49]:[.56,.58,.55],{material:21,glyph:"O",wy:.38});
      b.cylinder(id+"-tank-lid",tx,top+2.68,tz,.80,.08,.81,PIPE,STEEL);
      b.cylinder(id+"-tank-seam",tx,top+2.24,tz,.785,.071,.806,PIPE,STEEL);
      b.beam(id+"-roof-feed",[tx-.62,top+1.55,tz],[tx-.62,top+.52,tz+1.04],.09,PIPE,STEEL);
    }else{
      var dx=x+w*.23,dz=z+d*.31;
      b.part(id+"-extract-duct",dx,top+.941,dz,1.65,.93,1.22,PIPE,STEEL);
      b.part(id+"-duct-cap",dx,top+1.466,dz,1.84,.13,1.40,CONCRETE,FOLDING);
      b.beam(id+"-roof-rack",[dx-1.75,top+1.45,dz-1.2],[dx+.31,top+1.45,dz-1.2],.057,PIPE,STEEL);
    }
  }
  function subtract(plan,opening,byRow){
    // A front and rear recess can project to within a few millimetres
    // of one another across x. Split each end along z before the jambs,
    // rather than synthesising a fragile sliver between opposite doors.
    if(byRow){
      function transpose(p){return [p[2],p[3],p[0],p[1]];}
      return subtract(transpose(plan),transpose(opening)).map(transpose);
    }
    var left=Math.max(plan[0],opening[0]),right=Math.min(plan[1],opening[1]);
    var north=Math.max(plan[2],opening[2]),south=Math.min(plan[3],opening[3]);
    if(left>=right||north>=south)return [plan];
    return [[plan[0],left,plan[2],plan[3]],[right,plan[1],plan[2],plan[3]],
      [left,right,plan[2],north],[left,right,south,plan[3]]].filter(function(p){return p[1]-p[0]>.012&&p[3]-p[2]>.012;});
  }
  function sideEntry(b,lot,opening,side){
    var z=(opening[2]+opening[3])/2,wall=side>0?opening[1]:opening[0],depth=opening[1]-opening[0],inner=wall-side*depth;
    var id=lot.id+"-side-"+side,face=inner+side*.085,door=[.37,.40,.34];
    var age=lot.type==="r"||lot.type==="c";
    if(age)door=[.43,.34,.28];
    b.part(id+"-threshold",wall-side*depth/2,FLOOR+.018,z,depth,.036,opening[3]-opening[2],CONCRETE,{material:24,wx:.27,wy:.32,glyph:"."});
    b.part(id+"-door",face,1.69,z,.092,2.53,.91,door,FOLDING);
    b.part(id+"-glass-insert",face+side*.054,2.17,z,.030,.72,.55,[.14,.24,.22],{material:21,glyph:"["});
    b.part(id+"-handle",face+side*.078,1.43,z-.29,.069,.25,.042,[.64,.55,.36],STEEL);
    var recessed=lot.recessedSideHoods;
    var hoodOffset=recessed?-.107:.11;
    var hoodWidth=recessed?.34:.54;
    b.part(id+"-hood",wall+side*hoodOffset,3.02,z,hoodWidth,.13,opening[3]-opening[2]+.37,PIPE,FOLDING);
    b.part(id+"-porch-lamp",wall-side*.055,2.82,z,.095,.094,.41,[.88,.78,.52],{material:6,emission:1.85,parameter:3.7,glyph:"-",solid:false});
    var zPipe=z+(side>0?.95:-.93);
    var pipeX=wall+side*(recessed?.027:.067);
    b.beam(id+"-storm-pipe",[pipeX,.49,zPipe],[pipeX,4.89,zPipe],.10,PIPE,STEEL);
    var metal=lot.type==="b"||lot.type==="s"?[.44,.52,.50]:[.50,.46,.37];
    var meterX=wall+side*(recessed?-.020:.064);
    b.part(id+"-meter",meterX,1.43,zPipe,.13,.36,.28,metal,STEEL);
    b.part(id+"-meter-window",meterX+side*.075,1.49,zPipe,.026,.103,.186,[.21,.30,.27],{material:16,glyph:"[",solid:false});
    b.part(id+"-louver",face+side*.057,1.08,z,.035,.25,.60,PIPE,{material:22,wy:.049,glyph:"="});
    b.part(id+"-mail-slot",face+side*.079,1.56,z+.18,.035,.045,.24,[.62,.52,.33],STEEL);
  }
  function podiumEntrance(lot,primary){
    var offset=(lot.address%4-1.5)*.036+(primary?-.15:.20);
    if(primary&&lot.northEntry!=null)offset=lot.northEntry;
    return lot.x+lot.w*offset;
  }
  function displayPier(b,id,left,right,outer,inner,height,finish,plinth,street,number){
    var span=right-left,side=Math.sign(outer-inner),depth=Math.abs(outer-inner),middle=(outer+inner)/2;
    var width=Math.min(span*.64,6.6),x=(left+right)/2,low=FLOOR+.67,high=FLOOR+Math.min(2.67,height-.78);
    var back=outer-side*Math.min(.83,depth*.72),ledges=[low+.18,low+.87];
    var modern=street.window<=3,warm=street.window>=4;
    function masonry(suffix,x,lo,hi,z,w,d){b.part(id+suffix,x,(lo+hi)/2,z,w,hi-lo,d,plinth,finish);}
    var shoulder=(span-width)/2;
    masonry("-west",left+shoulder/2,FLOOR,FLOOR+height,middle,shoulder,depth);
    masonry("-east",right-shoulder/2,FLOOR,FLOOR+height,middle,shoulder,depth);
    masonry("-knee-wall",x,FLOOR,low,middle,width,depth);
    masonry("-head",x,high,FLOOR+height,middle,width,depth);
    masonry("-display-back",x,low,high,(back+inner)/2,width,Math.abs(back-inner));
    var material=modern?STEEL:WOOD,sill=modern?street.frame:[.45,.366,.256],outerGlass=outer-side*.048;
    b.part(id+"-display-backboard",x,(low+high)/2,back+side*.025,width-.20,high-low-.09,.050,
      modern?[.57,.57,.48]:[.39,.35,.263],{material:26,wx:.35,wy:.36});
    b.part(id+"-display-glass",x,(low+high)/2,outerGlass,width-.086,high-low-.051,.045,
      modern?[.46,.58,.56]:[.463,.491,.416],{material:16,glyph:"["});
    b.part(id+"-display-sill",x,low+.023,outer+side*.012,width+.13,.102,.25,sill,material);
    var frames=width>4.1?3:2;
    for(var i=0;i<=frames;i++){
      b.part(id+"-mullion-"+i,x+(i/frames-.5)*width,(low+high)/2,outerGlass+side*.038,.074,high-low,.078,sill,material);
    }
    var sign=street.window===5&&number%2===0?44:38+street.window;
    chineseSign(b,id+"-sign",x,high+.28,outer+side*.060,width*.92,.38,side>0?0:Math.PI,sign,sill);
    b.part(id+"-strip",x,high-.112,outer-side*.19,width*.87,.067,.082,warm?[.93,.79,.55]:[.84,.89,.80],
      {material:6,glyph:"-",emission:.87,solid:false});
    if(warm){
      for(var [row,y] of ledges.entries()){
        b.part(id+"-shelf-"+row,x,y,outer-side*.37,width*.91,.066,.44,sill,material);
        for(var j=0;j<5;j++){
          var productX=x+width*((j+.7)/6-.45)+(row-.5)*.13,productZ=outer-side*(.29+(j%2)*.13);
          var product=street.window===4?[.42+.034*j,.445,.413]:
            [[.63,.503,.32],[.64,.42,.289],[.43,.49,.34],[.55,.339,.27],[.69,.59,.40]][(j+(row?2:0))%5];
          var h=.16+.054*((j+number+row)%4);
          if(sign===44){
            b.part(id+"-book-"+row+"-"+j,productX,y+.035+h/2,productZ,.19,h,.061,product,
              {material:23,wx:.024,wy:.030,roll:(j-2)*.11});
          }else{
            b.part(id+"-package-"+row+"-"+j,productX,y+.035+h/2,productZ,.23+.07*(j%2),h,.19,product,{material:street.window===4?21:26});
          }
        }
      }
    }else{
      var boardX=x+width*.09;
      chineseSign(b,id+"-directory",boardX,low+.936,back+side*.093,width*.51,.79,side>0?0:Math.PI,
        44+street.window,[.49,.552,.506]);
      var plantX=x-width*.32,plantZ=outer-side*.34;
      b.cylinder(id+"-planter",plantX,low+.211,plantZ,.158,.42,.149,[.47,.513,.486],STEEL);
      for(var i of [-1,0,1]){
        b.ball(id+"-foliage-"+i,plantX+i*.095,low+.53+Math.abs(i)*.081,plantZ,.12,.23,.10,
          [.29,.426,.279],{material:4,solid:false});
      }
    }
  }
  function podiumDoor(b,lot,height,primary,outer,inner,plinth,finish){
    var side=primary?-1:1,tag=lot.id+"-frontage-"+side,style=lot.style;
    var civic=lot.type==="s"||lot.type==="g",center=podiumEntrance(lot,primary);
    var width=primary?(civic?4.46:lot.type==="a"?3.32:2.43):(civic?2.56:1.80);
    var doorHeight=civic&&primary?3.01:2.53,run=Math.abs(outer-inner),middle=(outer+inner)/2;
    var head=height-doorHeight;
    b.part(tag+"-head",center,FLOOR+doorHeight+head/2,middle,width,head,run,plinth,finish);
    b.part(tag+"-threshold",center,FLOOR+.019,middle,width,.038,run,[.45,.44,.39],{material:24,wx:.36,wy:.36,glyph:"."});
    var glass=inner+side*.084;
    b.part(tag+"-glazed-doors",center,FLOOR+(doorHeight+.036)/2,glass,width-.074,doorHeight-.037,.057,
      civic?[.28,.43,.44]:[.23,.34,.31],{material:16,glyph:"["});
    b.part(tag+"-door-mullion",center,FLOOR+(doorHeight+.036)/2,glass+side*.038,.075,doorHeight-.027,.085,style.trim,STEEL);
    b.part(tag+"-door-sill",center,FLOOR+.242,glass+side*.04,width-.069,.407,.075,style.trim,STEEL);
    var canopy=primary&&lot.type==="a"?.92:.62;
    b.part(tag+"-weather-hood",center,FLOOR+doorHeight+.18,outer+side*canopy*.23,width+.38,.13,canopy,style.trim,
      {material:civic?21:22,wx:.163,wy:.18,pitch:side*(civic?.035:.11),glyph:"-"});
    b.part(tag+"-soffit-light",center,FLOOR+doorHeight-.095,outer-side*.26,primary?.66:.37,.055,.12,[.93,.86,.65],
      {material:6,emission:1.81,parameter:3.85,glyph:"-",solid:false});
  }
  function riverCounter(b,lot,room,step,span,z){
    var side=step.side,face=step.face;
    // Across the quay, roll the shutter halfway up over a lit serving window.
    // Faces are inset behind the tray ledge and the shutter's bottom rail.
    var pick=(lot.address*5+lot.h+side)%7;
    var trades=[38,24,16,5,8,9,2];
    var cloth=[[.12,.48,.45],[.19,.42,.64],[.87,.37,.18],[.71,.23,.20]][pick%4];
    b.part(room+"-pane",face+side*.022,FLOOR+1.46,z,.055,1.42,span-.31,[.20,.36,.38],
      {material:16,emission:.16,glyph:"["});
    b.part(room+"-tray",face+side*.135,FLOOR+.89,z,.32,.083,span-.64,lot.style.trim,STEEL);
    b.part(room+"-shutter",face+side*.035,FLOOR+2.343,z,.084,.575,span-.31,lot.style.trim,
      {material:22,wx:.105,wy:.14,glyph:"="});
    chineseSign(b,room+"-serving",face+side*.133,FLOOR+2.35,z,span*.74,.405,
      side*Math.PI/2,trades[pick],[.96,.83,.53]);
    // Five alternating strips share the pitched frame. The two steel stays
    // begin inside the facade and pin the outer edge of the shade cloth.
    var lip=1.67+(lot.address%4)*.09,drop=.25+.027*pick;
    var rise=FLOOR+3.285,depth=lip+.038,band=(span+.14)/5;
    for(var i=0;i<5;i++)b.part(room+"-shade-"+i,face+side*(lip-.038)*.5,rise-drop*.5,z+(i-2)*band,
      Math.hypot(depth,drop),.079,band,i%2?[.94,.855,.65]:cloth,
      {roll:-side*Math.atan2(drop,depth),material:13,glyph:"-"});
    for(var end of [-1,1]){
      var line=z+end*(span*.5-.07);
      b.beam(room+"-tie-"+end,[face-side*.021,FLOOR+3.49,line],[face+side*(lip-.066),rise-drop+.014,line],.041,PIPE,STEEL);
    }
  }
  function frontages(b,lot,height,streetFinish,facesOnly){
    var id=lot.id,style=lot.style,west=lot.left-.06,east=lot.right+.06,north=lot.north-.06,south=lot.south+.06;
    var civic=lot.type==="s"||lot.type==="g",depth=civic?1.43:1.18,backDepth=civic?1.02:.93;
    var finish={material:23,wx:.73,wy:.40,detail:civic?2:lot.type==="r"?1:0,glyph:":"};
    var plinth=style.roof;
    if(streetFinish){
      plinth=streetFinish.plinth.map(function(value,i){return value*.76+style.roof[i]*.24;});
      finish.parameter=70+streetFinish.age*(1-streetFinish.upkeep*.61);
      if(streetFinish.upkeep>.85)Object.assign(finish,{wx:1.12,wy:.61,detail:2});
    }
    var coreNorth=north+depth,coreSouth=south-backDepth;
    if(!facesOnly){
      var full=[[west,east,coreNorth,coreSouth]],cutDepth=.94,cutWidth=civic?2.06:1.57;
      for(var step of lot.steps||[]){
        var bay=[Math.min(step.wall,step.face),Math.max(step.wall,step.face),step.from,step.to];
        if(step.side*(step.face-step.wall)<0)full=full.flatMap(p=>subtract(p,bay));
        else{
          full.push(bay);
          var zMid=(step.from+step.to)/2,span=step.to-step.from;
          var room=id+"-workshop-"+step.side;
          b.part(room+"-coping",(step.wall+step.face)/2,FLOOR+height+.032,zMid,
            bay[1]-bay[0]+.18,.10,span+.18,style.trim,STEEL);
          if(streetFinish.window===1){
            b.part(room+"-display",step.face+step.side*.036,FLOOR+1.51,zMid,
              .072,2.08,span-.39,[.19,.31,.36],{material:16,trim:streetFinish.frame,glyph:"["});
            var lip=lot.bankWindows?1.68+.075*(lot.address%4):.96;
            b.part(room+"-marquee",step.face+step.side*(lip*.5-.06),FLOOR+2.95,zMid,
              lip,.13,span+.07,streetFinish.frame,STEEL);
            if(lot.bankWindows){
              b.part(room+"-canvas",step.face+step.side*(lip*.5-.06),FLOOR+3.034,zMid,
                lip,.05,span+.085,lot.h>70?[.16,.51,.50]:[.93,.53,.20],{material:22,wx:.16,wy:.21});
              b.part(room+"-endcap",step.face+step.side*(lip-.098),FLOOR+2.81,zMid,
                .076,.17,span+.07,lot.h>70?[.06,.41,.47]:[.81,.28,.10],STEEL);
            }
            var directory=[44,16,40,38,47,27,49];
            var tenant=directory[(lot.address*3+lot.h+step.side)%directory.length];
            chineseSign(b,room+"-glass-label",step.face+step.side*.085,1.85,zMid,span*.61,.47,
              step.side*Math.PI/2,tenant,[.81,.72,.57]);
          }else if(lot.riverWindows)riverCounter(b,lot,room,step,span,zMid);
          else if(lot.elmCounter){
            // A short serving hatch at the turn, not the quay's long tray.
            // The glass is set behind both the sill and the half-down blind.
            var chin=1.84+.075*((lot.h+lot.address)%5);
            var glass=lot.address%2?[.14,.32,.34]:[.32,.29,.20];
            b.part(room+"-hatch",step.face+step.side*.018,FLOOR+1.46,zMid,
              .048,1.45,span-.275,glass,{material:16,emission:.13,trim:streetFinish.frame,glyph:"["});
            b.part(room+"-ledge",step.face+step.side*.079,FLOOR+.83,zMid,
              .18,.088,span-.35,streetFinish.frame,STEEL);
            b.part(room+"-shutter",step.face+step.side*.032,FLOOR+(chin+2.61)/2,zMid,
              .074,2.61-chin,span-.245,style.trim,{material:22,wx:.095,wy:.13,glyph:"="});
          } else b.part(room+"-shutter",step.face+step.side*.027,FLOOR+1.28,zMid,
            .054,2.54,span-.46,style.trim,{material:22,wx:.11,wy:.16,glyph:"="});
          if(streetFinish.window===4){
            var trade=[10,9,7,42,11][(lot.address+lot.h)%5];
            var width=1.57+.13*(lot.address%4);
            b.part(room+"-shed",step.face+step.side*width*.5,FLOOR+3.14,zMid,
              width,.125,span+.22,streetFinish.frame,{material:22,wx:.17,wy:.17,roll:step.side*-.09,glyph:"-"});
            chineseSign(b,room+"-cargo",step.face+step.side*(width-.069),FLOOR+2.90,zMid,span*.78,.42,
              step.side*Math.PI/2,trade,[.71,.54,.30]);
          }
          if(streetFinish.window===5){
            // The two faces read in opposite directions along the actual
            // footpath. Keep both below the coping, above the crowd.
            var arm=1.19+(lot.address%4)*.13;
            var hook=step.to-.29;
            var trade=[3,6,16,18,27,32,43,29,51][(lot.address+lot.h)%9];
            // Socket the visible bracket into the return. Never lengthen
            // the street-facing end or move either face of the signboard.
            var bite=lot.arcadeSocket||0;
            b.part(room+"-iron-arm",step.face+step.side*(arm-bite)*.5,FLOOR+3.32,hook,
              arm+bite,.083,.08,PIPE,STEEL);
            chineseSign(b,room+"-projecting",step.face+step.side*arm*.54,FLOOR+2.98,hook,
              arm-.20,.54,0,trade,[.96,.64,.40],true);
          }
          b.part(room+"-striplight",step.face+step.side*.058,FLOOR+2.86,zMid,
            .12,.09,span*.64,[.95,.78,.47],{material:6,emission:1.47,parameter:3.5,glyph:"-",solid:false});
        }
      }
      for(var side of [-1,1]){
        var z=coreNorth+(coreSouth-coreNorth)*(side<0?.67:.32),wall=side<0?west:east;
        var opening=[side<0?wall:wall-cutDepth,side<0?wall+cutDepth:wall,z-cutWidth/2,z+cutWidth/2];
        if(b.indexDoor)b.indexDoor(lot,opening);
        full=full.flatMap(function(plan){return subtract(plan,opening);});
        sideEntry(b,lot,opening,side);
        if(lot.doorLandings||lot.steps&&!lot.steps.some(step=>step.side===side))
          b.part(id+"-side-"+side+"-landing",wall+side*.26,.355,z,.56,.07,cutWidth,CONCRETE,COAT);
        b.part(id+"-side-lintel-"+side,wall-side*cutDepth/2,FLOOR+(height+2.82)/2,z,cutDepth,height-2.82,cutWidth,plinth,finish);
      }
      full.forEach(function(p,i){
        b.part(id+"-podium-core-"+i,(p[0]+p[1])/2,FLOOR+height/2,(p[2]+p[3])/2,p[1]-p[0],height,p[3]-p[2],plinth,finish);
      });
    }
    for(var side of [-1,1]){
      var primary=side<0,tag=id+"-frontage-"+side,outer=primary?north:south,inner=primary?coreNorth:coreSouth;
      var run=Math.abs(outer-inner),middle=(outer+inner)/2;
      var width=primary?(civic?4.46:lot.type==="a"?3.32:2.43):(civic?2.56:1.80);
      var center=podiumEntrance(lot,primary),left=center-width/2,right=center+width/2;
      if(!facesOnly&&b.indexDoor)b.indexDoor(lot,[left,right,Math.min(outer,inner),Math.max(outer,inner)]);
      for(var sidewall of [[west,left,"west"],[right,east,"east"]]){
        var pier=tag+"-pier-"+sidewall[2];
        var showDisplay=streetFinish&&sidewall[1]-sidewall[0]>7.9&&lot.address%3===(primary?0:1)&&
          sidewall[2]===(lot.address%2?"west":"east");
        if(showDisplay)displayPier(b,pier,sidewall[0],sidewall[1],outer,inner,height,finish,plinth,streetFinish,lot.address);
        else b.part(pier,(sidewall[0]+sidewall[1])/2,FLOOR+height/2,middle,sidewall[1]-sidewall[0],height,run,plinth,finish);
      }
      podiumDoor(b,lot,height,primary,outer,inner,plinth,finish);
      if(lot.doorLandings||lot.steps)b.part(tag+"-landing",center,.355,outer+side*.26,width,.07,.56,CONCRETE,COAT);
    }
  }
  function recess(b,lot,side,bay,depth){
    var id=lot.id,x=lot.x,z=lot.z,w=lot.w,d=lot.d,style=lot.style;
    var front=z+side*d/2,ground=lot.court?5.08:3.5,threshold=lot.street?.065:.035;
    var back=front-side*depth,bayX=entrance(lot);
    var left=bayX-bay*.5,right=bayX+bay*.5;
    var frontOpening=[left,right,Math.min(front,back),Math.max(front,back)];
    var rear=rearEntryPlan(lot,side);
    var sideDepth=.70,sideDoorWidth=lot.type==="w"?1.43:1.26;
    var westZ=lot.north+d*(lot.type==="w"?.68:.74),eastZ=lot.north+d*(lot.type==="b"?.26:.35);
    var west=[lot.left,lot.left+sideDepth,westZ-sideDoorWidth/2,westZ+sideDoorWidth/2];
    var east=lot.court?[right-.035,lot.right,front-4.84,front-2.08]:
      [lot.right-sideDepth,lot.right,eastZ-sideDoorWidth/2,eastZ+sideDoorWidth/2];
    var room=lot.sideRoom;
    if(room){
      if(room.side<0)west=room.cut;else east=room.cut;
    }
    if(b.indexDoor){
      for(var aperture of [frontOpening,west,east])b.indexDoor(lot,aperture);
      if(!lot.utility)b.indexDoor(lot,rear.cut);
    }
    var volume=[[lot.left,lot.right,lot.north,lot.south]];
    for(var step of lot.steps||[]){
      var bayBox=[Math.min(step.wall,step.face),Math.max(step.wall,step.face),step.from,step.to];
      if(step.side*(step.face-step.wall)<0){
        volume=volume.flatMap(function(plan){return subtract(plan,bayBox);});
      }else{
        volume.push(bayBox);
        var stem=id+"-winding-"+step.side,mid=(step.from+step.to)/2,span=step.to-step.from;
        b.part(stem+"-cap",(step.wall+step.face)/2,FLOOR+ground+.03,mid,
          bayBox[1]-bayBox[0]+.135,.085,span+.15,style.trim,STEEL);
        b.part(stem+"-case",step.face+step.side*.018,FLOOR+1.485,mid,
          .048,1.61,span-.21,[.21,.34,.31],{material:16,emission:.14,trim:style.trim,glyph:"["});
        var draw=lot.enamelBench?.10*((lot.address+lot.h+step.side)%5):0;
        b.part(stem+"-blind",step.face+step.side*.032,FLOOR+2.39-draw*.5,mid,
          .076,.61+draw,span-.19,style.trim,{material:22,wx:.17,wy:.13,glyph:"="});
        if(lot.enamelBench){
          var enamel=draw>.2?[.16,.45,.43]:[.81,.77,.56];
          b.part(stem+"-enamel-ledge",step.face+step.side*.056,FLOOR+.815,mid,
            .14,.074,span-.282,enamel,STEEL);
        }
      }
    }
    for(var cut of [frontOpening,west,east])volume=volume.flatMap(function(plan){
      return subtract(plan,cut,lot.steps&&cut===frontOpening);
    });
    if(!lot.utility)volume=volume.flatMap(function(plan){return subtract(plan,rear.cut,lot.steps);});
    var type=lot.type==="r"?1:lot.type==="c"||lot.type==="j"?2:0;
    var finish=Object.assign({detail:type},COAT);
    volume.forEach(function(p,i){
      b.part(id+"-ground-wall-"+i,(p[0]+p[1])/2,FLOOR+ground/2,(p[2]+p[3])/2,p[1]-p[0],ground,p[3]-p[2],style.wall,finish);
    });
    for(var i of [0,1])b.part(id+"-entry-jamb-"+i,i?right+.02:left-.02,1.81,front-side*.10,.14,2.9,.27,MORTAR,COAT);
    if(!room||room.side>0)sideEntry(b,lot,west,-1);
    if(lot.court){
      b.part(id+"-covered-side-floor",(east[0]+east[1])/2,FLOOR+threshold/2,(east[2]+east[3])/2,east[1]-east[0],threshold,east[3]-east[2],DAMP,
        {material:24,wx:.65,wy:.80,glyph:"."});
      b.part(id+"-side-lintel",east[1]+.01,3.72,(east[2]+east[3])/2,.42,.36,east[3]-east[2]+.44,MORTAR,COAT);
    }else if(!room||room.side<0)sideEntry(b,lot,east,1);
    if(room){
      var p=room.cut,ceiling=FLOOR+ground;
      b.part(id+"-side-room-lintel",(p[0]+p[1])/2,(room.head+ceiling)/2,(p[2]+p[3])/2,
        p[1]-p[0],ceiling-room.head,p[3]-p[2],style.wall,finish);
    }
    if(!lot.utility)rearEntry(b,lot,rear);
    b.part(id+"-recess-floor",bayX,FLOOR+threshold/2,front-side*depth*.5,bay,threshold,depth,[.48,.47,.41],{material:24,wx:.28,wy:.28,glyph:"."});
    if(lot.doorLandings)b.part(id+"-shop-landing",bayX,.355,front+side*.26,bay,.07,.56,
      CONCRETE,{material:24,wx:.28,wy:.28,glyph:"."});
    b.part(id+"-lintel",bayX,lot.court?4.69:3.32,front-side*.025,bay+.28,lot.court?.42:.27,.25,MORTAR,COAT);
    return {x:bayX,front:front,back:back,side:side,depth:depth,width:bay,ground:ground};
  }
  function rearEntryPlan(lot,frontSide){
    var side=-frontSide,wall=lot.z+side*lot.d/2,inner=wall-side*(lot.type==="w"?1.02:.83);
    var x=lot.x-lot.w*(lot.type==="r"?.12:.18),width=lot.type==="b"?1.92:1.58;
    return {x:x,wall:wall,inner:inner,width:width,side:side,
      cut:[x-width/2,x+width/2,Math.min(wall,inner),Math.max(wall,inner)]};
  }
  function rearEntry(b,lot,plan){
    var {x,wall,inner,width,side}=plan;
    var id=lot.id+"-rear-entry",depth=Math.abs(wall-inner),door=inner+side*.085;
    var frame=lot.type==="w"||lot.type==="r"?[.51,.38,.27]:[.31,.41,.38];
    b.part(id+"-threshold",x,FLOOR+.019,(wall+inner)/2,width,.038,depth,[.46,.45,.40],
      {material:24,wx:.33,wy:.36,glyph:"."});
    b.part(id+"-door",x,1.61,door,1.02,2.42,.093,frame,FOLDING);
    b.part(id+"-transom",x,2.99,door,1.07,.26,.094,[.26,.30,.27],{material:22,wy:.056,glyph:"="});
    b.part(id+"-pull",x+.36,1.50,door+side*.075,.048,.242,.064,[.64,.56,.38],STEEL);
    b.part(id+"-glazing",x,2.14,door+side*.053,.66,.49,.027,[.19,.29,.24],{material:16,glyph:"[",solid:false});
    b.part(id+"-letterbox",x-width*.38,1.38,inner+side*.18,.24,.25,.26,frame,STEEL);
    b.part(id+"-slot",x-width*.38,1.44,inner+side*.319,.18,.031,.035,SOOT,STEEL);
    b.part(id+"-lintel",x,3.35,(wall+inner)/2,width,.28,depth,MORTAR,COAT);
    b.part(id+"-lamp",x,3.12,wall-side*.22,.43,.059,.09,[.91,.84,.62],
      {material:6,emission:1.80,parameter:3.9,glyph:"-",solid:false});
    b.part(id+"-weather-cap",x,3.27,wall+side*.045,width+.17,.084,.45,frame,FOLDING);
  }
  function entrance(lot){return lot.x+(lot.type==="b"?.19:lot.type==="r"?-.20:.04)*lot.w;}
  function entry(b,lot,a){
    var id=lot.id,x=a.x,side=a.side,back=a.back+side*.054;
    b.part(id+"-steel-door",x-.27,1.68,back,.92,2.52,.095,[.29,.37,.34],FOLDING);
    b.part(id+"-door-glass",x-.27,2.23,back+.06*side,.53,.87,.025,[.18,.24,.22],{material:21,glyph:"["});
    b.part(id+"-door-pull",x-.56,1.42,back+.083*side,.046,.24,.055,[.65,.58,.36],STEEL);
    b.part(id+"-meters",x+a.width*.40,1.55,a.front-side*.34,.22,.60,.29,PIPE,STEEL);
    b.part(id+"-service-lamp",x,3.18,a.front-side*.53,.54,.10,.105,[.86,.77,.53],{material:6,emission:.54,glyph:"-",solid:false});
  }
  function shopEquipment(b,id,a,trade){
    var x=a.x,w=a.width,s=a.side,back=a.back+s*.26;
    var aged=[.45,.47,.43],wood=[.49,.35,.23],blue=[.25,.38,.37];
    if([1,2,5,8].includes(trade)){
      b.part(id+"-stove",x+w*.22,.91,back,w*.46,1.05,.50,aged,STEEL);
      for(var i=0;i<2;i++){
        var potX=x+w*(.10+i*.24);
        b.cylinder(id+"-stockpot-"+i,potX,1.57,back,.19,.28,.20,aged,STEEL);
        b.cylinder(id+"-lid-"+i,potX,1.73,back,.201,.042,.21,aged,Object.assign({detail:s<0?63:64},STEEL));
        b.ball(id+"-lid-knob-"+i,potX,1.78,back,.031,.036,.030,PIPE,{solid:false});
      }
      b.part(id+"-backsplash",x,1.92,a.back+s*.021,w*.78,.88,.07,[.64,.64,.54],{material:23,detail:2,wx:.18,wy:.17,glyph:":"});
      b.part(id+"-extraction-hood",x+w*.22,2.72,back,w*.51,.29,.77,aged,{material:22,wy:.092,glyph:"-"});
      return;
    }
    if(trade===14){
      b.part(id+"-mirror",x,1.93,a.back+s*.048,1.18,1.28,.07,[.41,.54,.53],{material:1,wx:6,wy:5,glyph:"["});
      b.cylinder(id+"-chair-stand",x-.19,.79,back+s*.47,.25,.78,.24,aged,STEEL);
      b.part(id+"-chair-seat",x-.19,1.22,back+s*.47,.62,.17,.62,[.47,.25,.19],COAT);
      b.part(id+"-chair-back",x-.19,1.56,back+s*.22,.56,.62,.14,[.47,.25,.19],Object.assign({pitch:.15*s},COAT));
      return;
    }
    if(trade===4){
      b.part(id+"-sewing-table",x+w*.12,1.14,back,w*.55,.075,.51,wood,STEEL);
      b.part(id+"-sewing-machine",x+w*.14,1.31,back,.37,.29,.18,PIPE,STEEL);
      b.cylinder(id+"-machine-flywheel",x+w*.14+.185,1.42,back,.11,.05,.115,aged,{shape:2,roll:Math.PI/2,material:21,glyph:"o"});
      b.part(id+"-fabric-roll",x-w*.13,1.28,back,.75,.22,.19,[.46,.34,.41],COAT);
      b.part(id+"-fabric-swatch",x-w*.26,2.08,a.back+s*.11,.51,1.03,.07,[.46,.46,.34],COAT);
      return;
    }
    if(trade===18){
      b.part(id+"-repair-bench",x,1.01,back,w*.77,.095,.61,wood,WOOD);
      for(var side of [-1,1])b.part(id+"-repair-bench-leg-"+side,x+side*w*.31,.70,back,.10,.58,.53,wood,WOOD);
      b.part(id+"-shoe-last-heel",x-.39,1.14,back,.12,.18,.20,aged,STEEL);
      b.ball(id+"-shoe-last-toe",x-.34,1.165,back+s*.126,.071,.073,.146,aged,STEEL);
      b.beam(id+"-cobblers-hammer",[x+.04,1.093,back],[x+.30,1.093,back+s*.07],.041,wood,WOOD);
      b.part(id+"-hammer-head",x+.29,1.13,back+s*.07,.082,.081,.153,PIPE,STEEL);
      b.part(id+"-leather-offcuts",x+.53,1.093,back,.39,.069,.29,[.40,.25,.17],WOOD);
      b.part(id+"-shoe-shelf",x,1.86,a.back+s*.19,w*.78,.058,.32,wood,WOOD);
      for(var i=0;i<4;i++){
        var shoe=x+(i-1.5)*.28;
        b.ball(id+"-repair-shoe-"+i,shoe,1.95,a.back+s*.23,.066,.060,.132,i%2?PIPE:wood,STEEL);
        b.part(id+"-repair-sole-"+i,shoe,1.897,a.back+s*.25,.123,.028,.248,SOOT,STEEL);
      }
      return;
    }
    var tools=[3,6,7,9,10,11].includes(trade);
    for(var shelf of [1.06,1.65,2.18]){
      b.part(id+"-shelf-"+shelf,x,shelf,back,w*.77,.06,.48,tools?PIPE:wood,STEEL);
      for(var j=0;j<5;j++){
        var px=x-w*.31+j*w*.155,packageColor=j%2===0?blue:[.62,.50,.31];
        if(tools)b.part(id+"-bin-"+shelf+"-"+j,px,shelf+.138,back,.26,.21,.31,packageColor,{material:22,wy:.055,glyph:"="});
        else b.cylinder(id+"-jar-"+shelf+"-"+j,px,shelf+.144,back+(j%2)*.065,.11+j*.01,.236,.11+j*.01,packageColor,{material:21,glyph:":"});
      }
    }
  }
  function shop(b,lot,a){
    var id=lot.id,x=a.x,side=a.side,style=lot.style,face=a.front;
    var trade=TRADE[lot.sign],open=lot.sign&&(lot.type!=="v"||trade===14);
    if(open){
      var depth=a.depth;
      b.part(id+"-open-stall-counter",x+a.width*.23,1.14,face-side*.59,a.width*.39,1.02,.59,style.roof,COAT);
      b.part(id+"-steel-countertop",x+a.width*.23,1.67,face-side*.59,a.width*.43,.067,.69,[.62,.61,.55],STEEL);
      shopEquipment(b,id,a,trade);
      b.part(id+"-open-shutter",x,3.04,face-side*.10,a.width,.33,.19,PIPE,FOLDING);
      b.part(id+"-fluorescent",x,3.38,face-side*depth*.55,.98,.085,.07,[.92,.84,.64],{material:6,emission:1.92,parameter:6.8,glyph:"-",solid:false});
    }else{
      var shutter=lot.shutterPaint==null?FOLDING:Object.assign({},FOLDING,{detail:44,parameter:lot.shutterPaint,phase:side});
      b.part(id+"-rolling-shutter",x,1.86,face-side*.28,a.width-.08,2.88,.12,style.roof,shutter);
    }
    var awning=[.22,.34,.29];
    if(trade===2||trade===4)awning=[.45,.32,.25];else if(trade===8||trade===5)awning=[.28,.40,.43];
    var coverWidth=Math.min(lot.w-.75,a.width+1.64);
    b.part(id+"-corrugated-awning",x,3.91,face+side*.50,coverWidth,.145,1.41,awning,{material:22,pitch:.175*side,wx:.20,wy:.19,glyph:"/"});
    b.part(id+"-awning-edge",x,3.75,face+side*1.17,coverWidth,.19,.072,style.trim,COAT);
    for(var dx of [-1,1]){
      b.beam(id+"-awning-tie-"+dx,[x+dx*coverWidth*.43,4.28,face-side*.025],[x+dx*coverWidth*.43,3.79,face+side*1.10],.048,PIPE,STEEL);
    }
    if(trade!==undefined){
      chineseSign(b,id+"-fascia",x,4.46,face+side*.24,Math.min(a.width+1.11,4.65),.75,side>0?0:Math.PI,trade,style.trim);
      var signX=x+a.width*.61;
      b.beam(id+"-blade-arm",[signX,4.97,face],[signX,4.97,face+side*.87],.055,PIPE,STEEL);
      chineseSign(b,id+"-blade",signX,4.60,face+side*.70,1.24,.71,Math.PI/2,trade,style.trim,true);
    }
  }
  function vendor(lot){
    var trade=TRADE[lot.sign];
    if(trade===undefined||(lot.type==="v"&&trade!==14))return null;
    var width=Math.min(5.8,lot.w*.62),bayX=entrance(lot);
    var front=lot.z+lot.street*lot.d/2;
    return {id:lot.id+"-vendor",x:bayX-width*.18,y:FLOOR+.065,z:front-lot.street*1.20,
      yaw:lot.street>0?0:Math.PI,profile:trade===14?7:trade===6||trade===10?20:trade%2?21:11,mode:"vendor"};
  }
  function teaPassage(b,lot,a){
    var x=a.x,z=a.front,id=lot.id,wood=[.49,.36,.24],enamel=[.55,.58,.48],steel=[.37,.40,.36];
    b.part(id+"-tea-counter",x-2.34,1.02,z-2.18,1.18,1.21,1.86,wood,WOOD);
    b.part(id+"-worktop",x-2.34,1.648,z-2.18,1.23,.08,1.93,enamel,STEEL);
    b.part(id+"-stacked-steamers",x-2.38,1.91,z-2.55,.63,.45,.59,wood,{shape:2,material:22,wy:.087,glyph:"o"});
    for(var i=0;i<3;i++){
      b.cylinder(id+"-thermos-"+i,x-2.44+(i%2)*.28,1.84,z-1.54-i*.21,.089,.29,.089,i%2?[.49,.32,.29]:enamel,STEEL);
    }
    b.part(id+"-tea-shelf",x-2.29,2.27,z-5.96,2.12,.10,.47,wood,WOOD);
    b.part(id+"-shelf-return",x-3.31,2.12,z-5.96,.091,.26,.46,steel,STEEL);
    b.part(id+"-shelf-brace",x-1.30,2.12,z-5.96,.091,.26,.46,steel,STEEL);
    b.part(id+"-tea-tray",x-2.29,1.18,z-5.68,2.10,.13,.87,steel,STEEL);
    b.cylinder(id+"-kettle",x-2.63,1.42,z-5.60,.27,.35,.26,enamel,STEEL);
    b.beam(id+"-kettle-spout",[x-2.41,1.43,z-5.62],[x-2.20,1.60,z-5.60],.080,steel,STEEL);
    chineseSign(b,id+"-wall-menu",x+2.46,2.36,z-5.96,1.26,.64,0,16,wood);
    b.part(id+"-upright-larder",x+2.46,1.22,z-5.73,1.15,1.58,.74,steel,{material:22,wy:.12,glyph:":"});
    b.part(id+"-larder-handle",x+2.77,1.35,z-5.34,.06,.27,.06,enamel,STEEL);
    b.part(id+"-wash-wall-tiles",x-1.89,1.33,z-6.427,3.19,1.72,.101,[.62,.62,.53],{material:23,detail:2,wx:.14,wy:.13,glyph:":"});
    b.part(id+"-air-return",x+1.83,3.40,z-6.414,.90,.48,.101,[.39,.42,.38],{material:22,wy:.054,glyph:"="});
    b.part(id+"-vent-trunk",x+1.83,4.34,z-6.36,.74,1.19,.69,steel,STEEL);
    b.cylinder(id+"-washing-basin",x-2.24,1.17,z-5.79,.29,.19,.25,enamel,{material:21,glyph:"o"});
    b.beam(id+"-tap",[x-2.20,1.27,z-6.09],[x-2.20,1.54,z-5.80],.039,enamel,STEEL);
    for(var cup of [-1,0,1]){
      b.cylinder(id+"-cup-"+cup,x-2.34+cup*.24,2.36,z-5.89,.073,.08,.072,enamel,STEEL);
      b.cylinder(id+"-cup-rim-"+cup,x-2.34+cup*.24,2.41,z-5.89,.075,.017,.074,[.44,.54,.49],STEEL);
    }
    b.beam(id+"-sink-waste",[x-1.91,1.04,z-5.85],[x-1.91,.48,z-6.18],.068,steel,STEEL);
    b.part(id+"-wall-socket",x-1.65,1.78,z-6.34,.14,.12,.04,[.57,.55,.47],COAT);
    for(var side of [-1,1]){
      b.beam(id+"-ceiling-pipe-"+side,[x+side*2.97,4.81,z-.09],[x+side*2.97,4.71,z-6.37],.11,steel,STEEL);
      b.part(id+"-strip-lamp-"+side,x+side*1.91,4.60,z-2.38,.12,.08,1.03,
        side>0?[.88,.84,.65]:[.94,.77,.48],{material:6,emission:2.14,parameter:8,glyph:"-",solid:false});
    }
    b.beam(id+"-cross-pipe",[x-2.97,4.57,z-2.96],[lot.right+.018,4.57,z-2.96],.135,steel,STEEL);
    b.beam(id+"-cross-pipe-hanger",[x-.33,4.57,z-2.96],[x-.33,5.45,z-2.96],.052,steel,STEEL);
    chineseSign(b,id+"-tea-sign",x-1.32,3.51,z-.22,2.84,.67,0,1,wood);
    b.beam(id+"-work-lamp-arm",[x-3.60,2.73,z-3.01],[x-2.31,2.64,z-3.01],.051,steel,STEEL);
    b.part(id+"-work-lamp-cover",x-2.25,2.66,z-3.01,.38,.085,.30,steel,STEEL);
    b.part(id+"-work-light",x-2.25,2.603,z-3.01,.26,.045,.19,[.91,.72,.44],
      {material:6,emission:1.96,parameter:5.4,glyph:"-",solid:false});
  }
  var SETBACKS={
    b:[3.22,.76,.78,.097,-.075], v:[3.05,.84,.71,-.046,.107], w:[2.98,.79,.93,-.075,.019],
    c:[2.45,.87,.82,.042,-.061]
  };
  function upperPlot(lot){
    var form=SETBACKS[lot.type];
    if(!form||lot.h<17)return {x:lot.x,z:lot.z,w:lot.w,d:lot.d,rise:0};
    return {x:lot.x+lot.w*form[3],z:lot.z+lot.d*form[4],w:lot.w*form[1],d:lot.d*form[2],rise:form[0]};
  }
  function facadeSide(lot){return lot.street||(lot.type==="b"||lot.type==="w"||lot.type==="r"?1:-1);}
  function wallServices(b,lot,entry,windows,upper){
    if(!entry){
      // Rebuild only the wall fixtures when replaying the Tangxi slabs.
      // This pass never creates a second door, floor or solid wall.
      entry={side:facadeSide(lot),ground:3.5};
      windows=windowOptions(lot);
      upper=lot.h-entry.ground-upperPlot(lot).rise;
    }
    var id=lot.id,rear=lot.z-entry.side*lot.d/2,external=rear-entry.side*.054;
    var conduit=lot.x+lot.w*.28,y=FLOOR+entry.ground-.25;
    var equipment={material:21,glyph:"|",solid:false};
    b.beam(id+"-rear-cable",[conduit,.73,external],[conduit,y,external],.061,PIPE,equipment);
    b.beam(id+"-cable-run",[lot.left+.28,y,external],[conduit,y,external],.049,PIPE,equipment);
    b.part(id+"-rear-termination",conduit,1.56,external,.27,.40,.14,[.32,.34,.29],equipment);
    if(lot.street&&lot.type!=="j")chineseSign(b,id+"-meter-label",conduit,lot.meterLabelHeight??1.96,external,.53,.26,entry.side>0?Math.PI:0,17,PIPE);
    for(var side of [-1,1]){
      var columns=Math.max(1,Math.floor(lot.d/windows.wx+.5));
      var slot=windowBay(windows,lot.d,upper,Math.min(columns-1,side<0?1:2),upper>14?1:0,side>0?1:2);
      var z=lot.north+slot.center,sillY=FLOOR+entry.ground+slot.bottom-.035;
      var x=lot.x+side*(lot.w/2+.067);
      b.part(id+"-side-window-sill-"+side,x,sillY,z,.23,.13,slot.width+.22,MORTAR,{material:23,glyph:"-",solid:false});
      if(lot.type==="r"||lot.type==="w"){
        b.part(id+"-side-drying-rail-"+side,x+side*.073,sillY+.81,z,.13,.082,windows.wx*.56,PIPE,equipment);
      }
      var levels=Math.max(1,Math.floor(upper/windows.wy+.5));
      var row=Math.min(levels-1,2+(lot.address+(side>0?1:0))%2);
      var col=Math.min(columns-1,Math.floor(columns*(side<0?.57:.43)));
      var upperSlot=windowBay(windows,lot.d,upper,col,row,side>0?1:2);
      var floor=FLOOR+entry.ground+upperSlot.bottom,wall=lot.x+side*lot.w/2;
      sideWindowKit(b,lot,side,wall,lot.north+upperSlot.center,floor,upperSlot);
    }
  }
  function sideWindowKit(b,lot,side,wall,z,y,slot){
    var id=lot.id+"-side-kit-"+side,steel=lot.style.trim.map(function(v){return v*.61;});
    var key=(lot.address+(side<0?0:3))%7;
    if(lot.type==="c"||lot.type==="j"&&key<5||lot.type==="b"&&key>3){
      var acZ=z+slot.width*.22,acX=wall+side*.151,acY=y-.403;
      condenser(b,id+"-air",acZ,acY,acX,side,true,true);
      var pipeZ=acZ-.39,pipeX=wall+side*.074,copper=[.43,.39,.30];
      b.beam(id+"-coolant",[acX,acY+.107,acZ-.286],[pipeX,acY+.08,pipeZ],.045,copper,STEEL);
      b.beam(id+"-condensate",[pipeX,acY+.08,pipeZ],[pipeX,acY-1.52,pipeZ],.039,PIPE,STEEL);
      b.part(id+"-pipe-saddle",pipeX,acY-.84,pipeZ,.126,.078,.123,steel,STEEL);
      return;
    }
    var depth=lot.type==="r"?.24:.39,edge=wall+side*depth,h=slot.height+.17,w=slot.width+.22;
    var lattice={material:10,wx:.142,wy:.166,detail:4,glyph:"|",solid:false};
    b.part(id+"-sill",wall+side*depth*.47,y-.084,z,depth+.078,.149,w+.11,MORTAR,COAT);
    b.part(id+"-grille",edge,y+h/2,z,.042,h,w,steel,lattice);
    b.part(id+"-head",wall+side*depth*.47,y+h+.016,z,depth+.095,.09,w+.16,steel,FOLDING);
    for(var end of [-1,1]){
      var jamb=z+end*(w*.5-.022);
      b.part(id+"-return-"+end,wall+side*depth*.51,y+h/2,jamb,depth*.96,h,.033,steel,lattice);
      b.part(id+"-stile-"+end,edge,y+h/2,jamb,.059,h+.075,.047,steel,STEEL);
      if(end===-1)b.beam(id+"-bearing",[wall+side*.012,y-.423,jamb],[edge-side*.034,y-.148,jamb],.056,steel,STEEL);
    }
    if(key%3!==0){
      var cloth=[.49,.60,.59];
      if(key===2||key===5)cloth=[.62,.50,.43];
      if(lot.type==="w")cloth=[.65,.63,.54];
      var railY=y+h*.56;
      b.part(id+"-drying-rail",edge+side*.052,railY,z,.093,.055,w*.91,steel,STEEL);
      b.part(id+"-cloth",edge+side*.097,railY-.297,z+(key-2)*w*.061,.040,.62,w*.30,cloth,
        {material:13,glyph:"~",solid:false});
    }
  }
  function repairBike(b,id,x,z){
    var rubber=[.19,.20,.18],rim=[.54,.56,.49],frame=[.37,.43,.33],radius=.304,axle=.72;
    for(var side of [-1,1]){
      var wheelZ=z+side*.524,points=[];
      for(var i=0;i<16;i++){
        var angle=i*Math.PI/8;
        points.push([x,axle+radius*Math.sin(angle),wheelZ+radius*Math.cos(angle)]);
      }
      b.ring(id+"-tread-"+side,points,.042,rubber,{material:13,glyph:"o"});
      for(var i=0;i<points.length;i+=2){
        var p=points[i],seat=[x,axle+(p[1]-axle)*.94,wheelZ+(p[2]-wheelZ)*.94];
        b.beam(id+"-spoke-"+side+"-"+i,[x,axle,wheelZ],seat,.009,rim,STEEL);
      }
      b.cylinder(id+"-hub-"+side,x,axle,wheelZ,.068,.068,.068,rim,{roll:Math.PI/2,material:21,glyph:"o"});
    }
    var rear=[x,axle,z-.524],pedal=[x,.706,z-.13],seat=[x,1.131,z-.256],head=[x,1.149,z+.338],stem=[x,1.291,z+.375],front=[x,axle,z+.524];
    [[rear,seat],[rear,pedal],[pedal,seat],[pedal,head],[seat,head],[head,stem],[head,front]].forEach(function(tube,i){
      b.beam(id+"-tube-"+i,tube[0],tube[1],i===3?.044:.031,frame,STEEL);
    });
    b.part(id+"-saddle",x,1.168,z-.257,.133,.043,.246,rubber,{material:13,glyph:"="});
    b.beam(id+"-bar",[x-.193,1.291,z+.382],[x+.193,1.291,z+.382],.025,rim,STEEL);
    for(var side of [-1,1])b.part(id+"-grip-"+side,x+side*.178,1.293,z+.382,.122,.035,.046,rubber,{material:13,glyph:"-"});
    b.cylinder(id+"-chainwheel",x-.047,.707,z-.132,.081,.019,.081,[.44,.45,.42],{roll:Math.PI/2,material:21,glyph:"o"});
    b.beam(id+"-crank",[x-.064,.706,z-.13],[x-.064,.638,z-.022],.026,rim,STEEL);
    b.part(id+"-pedal",x-.101,.638,z-.022,.106,.037,.080,rubber,FOLDING);
  }
  function utilityPassage(b,lot,a){
    var id=lot.id+"-utility",x=a.x,z=lot.z,wall=a.width/2,edge=x+wall;
    var sign=lot.utility==="water"?20:lot.utility==="cycle"?21:22;
    for(var side of [-1,1]){
      var face=z+side*lot.d/2;
      chineseSign(b,id+"-sign-"+side,x,3.56,face+side*.04,a.width+.16,.39,side>0?0:Math.PI,sign,PIPE);
      b.part(id+"-light-housing-"+side,x,3.70,z+side*lot.d*.25,.67,.15,.27,PIPE,STEEL);
      b.part(id+"-tube-"+side,x,3.61,z+side*lot.d*.25,.59,.055,.13,[.88,.86,.68],
        {material:6,emission:1.93,parameter:7.3,glyph:"-",solid:false});
      b.part(id+"-wall-plinth-"+side,x+side*(wall-.029),.82,z,.059,.89,lot.d-.40,[.45,.47,.42],
        {material:23,detail:2,wx:.18,wy:.18,glyph:":"});
    }
    var cabinet=[.37,.42,.37],copper=[.52,.37,.25];
    var duct=[edge-.076,3.16,z-lot.d*.44],outlet=[edge-.076,3.16,z+lot.d*.44];
    b.beam(id+"-service-line",duct,outlet,.081,PIPE,STEEL);
    for(var i of [-1,0,1]){
      var clip=z+i*lot.d*.32;
      b.part(id+"-pipe-clip-"+i,edge-.074,3.15,clip,.133,.14,.069,[.54,.54,.47],STEEL);
    }
    if(lot.utility==="water"){
      b.part(id+"-sink-base",edge-.19,.68,z,.35,.62,1.97,cabinet,COAT);
      b.part(id+"-sink-bottom",edge-.24,1.02,z,.44,.09,2.12,[.56,.55,.49],COAT);
      b.part(id+"-basin-rim",edge-.449,1.12,z,.081,.16,2.12,[.58,.58,.51],COAT);
      for(var i of [-1,0,1]){
        var tapZ=z+i*.58;
        b.beam(id+"-tap-"+i,[edge-.026,1.39,tapZ],[edge-.28,1.39,tapZ],.044,copper,STEEL);
        b.cylinder(id+"-tap-outlet-"+i,edge-.268,1.344,tapZ,.027,.098,.023,copper,STEEL);
        b.cylinder(id+"-tap-handle-"+i,edge-.12,1.432,tapZ,.057,.029,.043,[.47,.58,.48],STEEL);
      }
      b.part(id+"-sink-drain",edge-.38,1.072,z,.11,.013,.42,SOOT,{material:22,wy:.067,glyph:"=",solid:false});
      b.part(id+"-floor-gully",edge-.42,.402,z+.63,.42,.015,.65,SOOT,{material:22,wy:.082,glyph:"=",solid:false});
    }else if(lot.utility==="cycle"){
      b.part(id+"-repair-shelf",edge-.17,.85,z,.34,.102,2.07,[.47,.34,.21],WOOD);
      b.part(id+"-pegboard",edge-.028,1.81,z,.056,1.15,1.98,[.34,.31,.25],{material:22,wy:.062,glyph:":"});
      for(var i of [-1,0,1]){
        var hook=z+i*.42;
        b.beam(id+"-spanner-"+i,[edge-.085,1.71,hook-.079],[edge-.085,2.01,hook+.064],.034,[.57,.59,.54],STEEL);
      }
      b.part(id+"-toolbox",edge-.19,.981,z-.65,.26,.18,.43,[.49,.28,.19],FOLDING);
      repairBike(b,id+"-bicycle",edge-.236,z+2.68);
    }else{
      for(var i of [-1,0,1]){
        var panel=z+i*.61;
        b.part(id+"-switchgear-"+i,edge-.12,1.65,panel,.24,.85,.56,cabinet,STEEL);
        b.part(id+"-switchgear-label-"+i,edge-.244,1.91,panel,.015,.069,.32,[.72,.63,.34],FOLDING);
        b.part(id+"-switchgear-slot-"+i,edge-.242,1.52,panel,.022,.13,.31,[.21,.29,.25],{material:22,wy:.038,glyph:"="});
        b.beam(id+"-riser-"+i,[edge-.082,2.07,panel],[edge-.082,3.16,panel],.057,copper,STEEL);
      }
      b.part(id+"-insulating-mat",edge-.50,.406,z,.93,.018,2.31,SOOT,{material:22,wy:.11,glyph:"=",solid:false});
    }
  }
  function windowCages(b,lot,entry,windows,upper,age){
    var face=entry.front,side=entry.side;
    var columns=Math.max(1,Math.floor(lot.w/windows.wx+.5)),floors=Math.max(1,Math.floor(upper/windows.wy+.5));
    var column=Math.min(columns-1,Math.floor(columns*(lot.type==="b"?.31:.40)));
    var levels=lot.type==="w"||lot.type==="b"?[0,1,2]:lot.type==="j"||lot.type==="v"?[0,2]:[1];
    var depth=lot.type==="r"||lot.type==="c"?.38:.57;
    var steel=lot.type==="b"?[.30,.39,.39]:lot.type==="w"?[.49,.47,.40]:PIPE;
    var mesh={material:10,wx:.145,wy:.164,detail:4,glyph:"|"};
    levels.forEach(function(row,i){
      if(row>=floors)return;
      var slot=windowBay(windows,lot.w,upper,column,row,side>0?3:4);
      var x=lot.left+slot.center,w=slot.width+.24,y=FLOOR+entry.ground+slot.bottom-.115;
      var front=face+side*depth,height=slot.height+.23,tag=lot.id+"-cage-"+i;
      b.part(tag+"-slab",x,y-.025,face+side*depth/2,w+.09,.15,depth+.11,CONCRETE,COAT);
      b.part(tag+"-screen",x,y+height/2,front,w,height,.035,steel,mesh);
      b.part(tag+"-head",x,y+height+.01,front,w+.10,.062,.085,steel,STEEL);
      b.part(tag+"-mid-rail",x,y+height*.45,front,w,.047,.066,steel,STEEL);
      for(var end of [-1,1]){
        var jamb=x+end*(w/2-.023);
        b.part(tag+"-return-"+end,jamb,y+height/2,face+side*depth*.53,.041,height,depth*.94,steel,mesh);
        b.part(tag+"-post-"+end,jamb,y+height/2,front,.047,height+.064,.064,steel,STEEL);
        if(i===0)b.beam(tag+"-bearing-"+end,[jamb,y-.48,face+side*.055],[jamb,y-.078,front-side*.044],.054,steel,STEEL);
      }
      if(i===1&&age>.40){
        var clothX=x+(age-.5)*w*.39;
        b.part(tag+"-hanging-cloth",clothX,y+height*.45-.248,front+side*.039,.41+age*.22,.50,.027,
          age>.68?[.60,.56,.48]:[.44,.51,.50],{material:13,glyph:"~",solid:false});
      }
    });
  }
  function facade(b,lot){
    var id=lot.id,style=lot.style,x=lot.x,z=lot.z,w=lot.w,d=lot.d,h=lot.h;
    var side=facadeSide(lot);
    var bay=lot.utility?3.26:lot.court?7.22:lot.street?Math.min(5.8,w*.62):Math.min(2.24,w*.25);
    var a=lot.lowerHallHeight?{side:side,front:z+side*d/2,ground:lot.lowerHallHeight}:
      recess(b,lot,side,bay,lot.utility?d:lot.court?6.48:lot.street?2.28:.88);
    var top=FLOOR+h,plot=upperPlot(lot),upper=h-a.ground-plot.rise;
    var age=.5+.5*Math.sin(x*.072+z*.031),finish=style.wall.map(function(v,i){return v*(.91+age*.13)+[.055,.044,.026][i]*age;});
    var fenestration=windowOptions(lot);
    b.part(id+"-wall",x,FLOOR+a.ground+upper/2,z,w,upper,d,finish,fenestration);
    if(plot.rise){
      var terrace=top-plot.rise;
      b.part(id+"-terrace-slab",x,terrace+.07,z,w+.12,.14,d+.12,MORTAR,{material:27,wx:1.47,wy:1.51,glyph:"."});
      b.part(id+"-upper-floor",plot.x,terrace+plot.rise/2,plot.z,plot.w,plot.rise,plot.d,finish,fenestration);
      b.part(id+"-terrace-rail",x-w*.46,terrace+.55,z+d*.14,.105,.90,d*.61,PIPE,{material:10,wx:1.19,wy:1.24,glyph:"|"});
    }
    b.part(id+"-belt-course",x,FLOOR+a.ground+.16,z,w+.09,.16,d+.09,MORTAR,COAT);
    var face=a.front,riserX=lot.riserX??x+(lot.eastRiser?.38:-.38)*w,riserZ=face+side*.092;
    b.beam(id+"-roof-downpipe",[riserX,top+.34,riserZ],[riserX,1.11,riserZ],.115,PIPE,STEEL);
    b.beam(id+"-offset-drain",[riserX,1.11,riserZ],[riserX+.18,.45,riserZ+side*.10],.116,PIPE,STEEL);
    b.part(id+"-pipe-collar",riserX,2.78,riserZ,.16,.12,.15,[.50,.49,.42],STEEL);
    if(!lot.reliefServices)wallServices(b,lot,a,fenestration,upper);
    var acX=x+w*.31;
    condenser(b,id+"-air",acX,5.51,face+side*.17,side,!lot.street);
    if(h>21&&lot.type!=="r")condenser(b,id+"-upper-air",acX+side*.61,8.89,face+side*.20,side,true);
    windowCages(b,lot,a,fenestration,upper,age);
    if(!lot.lowerHallHeight){
      if(lot.utility)utilityPassage(b,lot,a);else if(lot.court)teaPassage(b,lot,a);else if(lot.street)shop(b,lot,a);else entry(b,lot,a);
    }else rearEntry(b,lot,rearEntryPlan(lot,side));
    if(!lot.customRoof)roofUse(b,Object.assign({},lot,plot),top);
    return plot;
  }
  function underpass(b,site){
    var x=site.x,z=site.z,span=site.span,w=site.width,y=site.y,id=site.id;
    var deck=site.deck||[.37,.39,.37],rail=site.roof||[.29,.34,.32];
    b.part(id+"-landing",x,y,z,span+.22,.22,w,deck,COAT);
    b.part(id+"-canopy",x,y+2.51,z,span+.26,.16,w+.17,rail,FOLDING);
    for(var side of [-1,1]){
      var opening=site.stairs?1.92:0,center=x-side*opening/2,railWidth=span+.20-opening;
      var low=center-railWidth/2,high=center+railWidth/2;
      var spans=side>0&&site.drying?[[low,site.drying.x-1.02],[site.drying.x+1.02,high]]:[[low,high]];
      spans.forEach(function(p,i){
        var mid=(p[0]+p[1])/2,width=p[1]-p[0],tag=side+(i?"-"+i:"");
        b.part(id+"-lower-rail-"+tag,mid,y+.41,z+side*w*.46,width,.53,.11,deck,COAT);
        b.part(id+"-windows-"+tag,mid,y+1.40,z+side*w*.46,width,1.54,.105,rail,{material:10,wx:1.13,wy:1.95,glyph:"|"});
      });
      for(var bearing of [-1,1]){
        var edge=x+bearing*(span*.5-.09);
        b.beam(id+"-load-bracket-"+side+"-"+bearing,[edge,y-.66,z+side*w*.40],[edge-bearing*.69,y-.13,z+side*w*.40],.115,rail,STEEL);
      }
    }
    b.part(id+"-tube",x,y-.14,z,.84,.08,.09,[.78,.82,.67],{material:6,emission:2.02,parameter:10,glyph:"-",solid:false});
  }
  function dryingTerrace(b,site){
    var d=site.drying,x=d.x,y=d.y,start=d.start,end=d.end,lineZ=d.lineZ,id=d.id;
    var w=2.62,depth=end-start,mid=(start+end)/2,frame=site.roof;
    var grate={material:10,wx:.108,wy:.152,detail:4,glyph:"|",solid:false};
    b.part(id+"-floor",x,y-.111,mid,w,.222,depth,site.deck,{material:24,wx:.53,wy:.61,glyph:"."});
    b.part(id+"-threshold",x,y+.005,start+.18,1.98,.012,.12,[.52,.50,.39],
      {material:21,wx:.08,wy:.09,glyph:"-",solid:false});
    for(var side of [-1,1]){
      var edge=x+side*(w*.5-.052);
      b.part(id+"-side-base-"+side,edge,y+.085,mid,.098,.16,depth,frame,STEEL);
      b.part(id+"-side-mesh-"+side,edge,y+.51,mid,.033,.83,depth-.098,frame,grate);
      b.beam(id+"-side-rail-"+side,[edge,y+1.03,start+.06],[edge,y+1.03,end-.047],.061,frame,STEEL);
      for(var fraction of [.025,.33,.66,.982]){
        b.part(id+"-guard-post-"+side+"-"+fraction,edge,y+.515,start+depth*fraction,.066,1.07,.067,frame,STEEL);
      }
      b.beam(id+"-long-stringer-"+side,[edge,y-.223,start-.24],[edge,y-.223,end-.035],.137,frame,STEEL);
      b.part(id+"-door-stile-"+side,x+side*1.049,y+1.13,start+.05,.061,2.24,.084,frame,STEEL);
    }
    b.part(id+"-end-mesh",x,y+.51,end-.045,w-.105,.83,.034,frame,grate);
    b.beam(id+"-end-rail",[x-w*.485,y+1.03,end-.045],[x+w*.485,y+1.03,end-.045],.062,frame,STEEL);
    var wall=site.x-site.span/2;
    for(var at of [start+.69,end-.63]){
      b.part(id+"-anchor-plate-"+at,wall+.044,y-.47,at,.128,.82,.38,frame,STEEL);
      b.beam(id+"-brace-"+at,[wall+.07,y-.96,at],[x+w*.482,y-.236,at],.126,frame,STEEL);
      b.beam(id+"-girder-"+at,[wall+.052,y-.211,at],[x+w*.482,y-.211,at],.132,frame,STEEL);
    }
    b.part(id+"-floor-drain",x+w*.39,y+.005,end-.43,.23,.013,.37,[.27,.33,.30],
      {material:22,wx:.058,wy:.071,glyph:"=",solid:false});
    for(var side of [-1,1]){
      var stand=x+side*w*.445;
      b.cylinder(id+"-line-post-"+side,stand,y+.87,lineZ,.045,1.74,.046,frame,STEEL);
      b.part(id+"-line-foot-"+side,stand,y+.05,lineZ,.143,.09,.166,frame,STEEL);
    }
    var rise=1.70,lineOptions={material:21,glyph:"-",solid:false};
    function lineY(along){return y+1.62+.08*Math.abs(along)/(w*.445);}
    b.beam(id+"-wire-west",[x-w*.445,y+rise,lineZ],[x,y+1.62,lineZ],.025,PIPE,lineOptions);
    b.beam(id+"-wire-east",[x,y+1.62,lineZ],[x+w*.445,y+rise,lineZ],.025,PIPE,lineOptions);
    [[-.94,-.31,.72,0],[.52,.99,.58,1]].forEach(function(cloth,i){
      var palette=i===0?d.cloth:[.59,.59,.48],p0=cloth[0],p1=cloth[1],h=cloth[2];
      var label=id+"-wash-"+i,options={material:13,solid:false,glyph:"~"};
      for(var segment=0;segment<4;segment++){
        var a=segment/4,c=(segment+1)/4;
        var pa=x+p0+(p1-p0)*a,pc=x+p0+(p1-p0)*c;
        var za=lineZ+Math.sin(a*Math.PI*4)*.057,zc=lineZ+Math.sin(c*Math.PI*4)*.057;
        var yA=lineY(pa-x),yB=lineY(pc-x);
        var A=[pa,yA,lineZ-.011],B=[pc,yB,lineZ-.011],
          C=[pc-.037,yB-h+.07*Math.sin(c*3.2),zc+.041],D=[pa-.037,yA-h+.07*Math.sin(a*3.2),za+.041];
        b.triangle(label+"-"+segment+"a",[A,B,C],palette,options);
        b.triangle(label+"-"+segment+"b",[A,C,D],palette,options);
      }
      var centre=(p0+p1)/2;
      b.part(label+"-peg",x+centre,lineY(centre)+.02,lineZ,.041,.083,.040,[.57,.48,.34],{material:26,solid:false});
    });
    var basketX=x+w*.36,basketZ=end-.40;
    b.part(id+"-basket-base",basketX,y+.055,basketZ,.39,.11,.39,[.49,.37,.27],WOOD);
    for(var side of [-1,1]){
      b.part(id+"-basket-long-"+side,basketX+side*.185,y+.196,basketZ,.044,.29,.42,[.53,.40,.29],
        {material:10,wx:.073,wy:.087,detail:4,glyph:"|"});
      b.part(id+"-basket-end-"+side,basketX,y+.196,basketZ+side*.187,.39,.29,.044,[.53,.40,.29],
        {material:10,wx:.073,wy:.087,detail:4,glyph:"|"});
    }
    b.part(id+"-basket-linen",basketX,y+.229,basketZ,.31,.112,.28,d.cloth,{material:13,glyph:"~"});
  }
  function overheadCable(b,road,id,fraction,low,high,skew){
    var x=road.cross,z=road.start+(road.end-road.start)*fraction,half=road.width/2,fixtures=[.43,.43,.36];
    for(var side of [-1,1]){
      var anchor=x+side*(half-.078),at=z+side*skew*.5,y=side<0?low:high;
      b.part(id+"-plate-"+side,anchor,y,at,.176,.327,.348,fixtures,STEEL);
      for(var tier=0;tier<2;tier++){
        var height=y-tier*.13;
        b.cylinder(id+"-ceramic-"+side+"-"+tier,anchor-side*.123,height,at,.068,.102,.066,
          [.57,.56,.45],{material:21,roll:Math.PI/2,glyph:"o"});
      }
      b.beam(id+"-drop-"+side,[anchor,y+.03,at-.125],[anchor,y-1.38,at-.125],.054,PIPE,STEEL);
      b.part(id+"-drop-clip-"+side,anchor,y-.75,at-.123,.115,.077,.119,fixtures,STEEL);
    }
    for(var tier=0;tier<2;tier++){
      function point(t){return [x+(t-.5)*(road.width-.396),low+(high-low)*t-tier*.13-(.19+road.width*.067)*4*t*(1-t),z+(t-.5)*skew];}
      for(var i=0;i<6;i++){
        b.beam(id+"-strand-"+tier+"-"+i,point(i/6),point((i+1)/6),tier?.026:.041,SOOT,
          {material:21,glyph:"-",solid:false});
      }
    }
  }
  function stairs(b,id,x,z0,z1,y0,y1,maxRise=.127){
    var length=Math.abs(z1-z0),rise=y1-y0,count=Math.ceil(Math.abs(rise)/maxRise),width=1.43;
    var rail=[.36,.39,.34];
    for(var i=0;i<count;i++){
      var f=(i+.5)/count,z=z0+(z1-z0)*f,y=y0+rise*f;
      b.part(id+"-tread-"+i,x,y-.070,z,width,.14,length/count+.035,[.50,.51,.47],{material:21,glyph:"-",wx:.09});
    }
    for(var side of [-1,1]){
      var edge=x+side*(width/2-.032);
      b.beam(id+"-stringer-"+side,[edge,y0-.14,z0],[edge,y1-.14,z1],.14,PIPE,STEEL);
      b.beam(id+"-handrail-"+side,[edge,y0+.95,z0],[edge,y1+.95,z1],.053,rail,STEEL);
      for(var step of [0,.19,.37,.58,.79,1]){
        var y=y0+rise*step,z=z0+(z1-z0)*step;
        b.beam(id+"-rail-post-"+side+"-"+step,[edge,y-.07,z],[edge,y+.95,z],.043,rail,STEEL);
      }
    }
  }
  function roofBridge(b,link){
    var x0=link.x0,x1=link.x1,y0=link.y0,y1=link.y1,z=link.z,id=link.id;
    var span=x1-x0,rise=y1-y0,tint=link.tint,walkWidth=2.28;
    var count=Math.max(1,Math.ceil(Math.abs(rise)/.128));
    for(var step=0;step<count;step++){
      var t=(step+.5)/count,y=y0+rise*t;
      b.part(id+"-tread-"+step,x0+span*t,y-.08,z,span/count+.062,.16,walkWidth,[.44,.45,.39],
        {material:21,wx:.18,wy:.16,glyph:"="});
    }
    for(var side of [-1,1]){
      var edge=z+side*(walkWidth*.5-.055);
      b.beam(id+"-stringer-"+side,[x0-.24,y0-.22,edge],[x1+.24,y1-.22,edge],.143,tint,STEEL);
      b.beam(id+"-top-rail-"+side,[x0-.27,y0+1.03,edge],[x1+.27,y1+1.03,edge],.056,tint,STEEL);
      b.beam(id+"-lower-rail-"+side,[x0-.21,y0+.49,edge],[x1+.21,y1+.49,edge],.048,tint,STEEL);
      var posts=Math.ceil(span/1.34);
      for(var i=0;i<=posts;i++){
        var t=i/posts,x=x0+span*t,y=y0+rise*t;
        b.part(id+"-rail-stile-"+side+"-"+i,x,y+.50,edge,.058,1.063,.060,tint,STEEL);
      }
      for(var end of [-1,1]){
        var wall=end<0?x0:x1,y=end<0?y0:y1;
        b.beam(id+"-wall-bearing-"+side+"-"+end,[wall+end*.14,y-1.02,edge],
          [wall-end*.64,y-.24,edge],.108,tint,STEEL);
        b.part(id+"-bearing-plate-"+side+"-"+end,wall+end*.143,y-.28,edge,.15,.45,.33,tint,STEEL);
      }
    }
    b.part(id+"-west-threshold",x0-.14,y0-.042,z,.36,.084,walkWidth+.11,CONCRETE,COAT);
    b.part(id+"-east-threshold",x1+.14,y1-.042,z,.36,.084,walkWidth+.11,CONCRETE,COAT);
  }
  function servicePoint(b,id,x,z,facing){
    var panel=[.43,.44,.39];
    b.part(id+"-wall-box",x,1.45,z,.50,.62,.19,panel,STEEL);
    b.beam(id+"-supply",[x-.19,.40,z+facing*.02],[x-.19,3.88,z+facing*.02],.095,PIPE,STEEL);
    b.beam(id+"-faucet",[x-.19,1.13,z+facing*.02],[x+.07,1.13,z+facing*.25],.066,[.62,.50,.28],STEEL);
    b.part(id+"-basin-rim",x+.02,.79,z+facing*.26,.77,.12,.49,CONCRETE,COAT);
    b.part(id+"-basin-trap",x+.02,.55,z+facing*.24,.10,.40,.12,PIPE,STEEL);
    chineseSign(b,id+"-water-label",x,2.43,z+facing*.11,.83,.38,facing>0?0:Math.PI,12,panel);
  }
  function annex(b,id,x,z,side,tint){
    var wall=x-side*.92;
    b.part(id+"-lower-annex",x-side*.46,1.53,z,.93,2.35,2.86,tint,{material:23,detail:1,wx:.24,wy:.12,glyph:":"});
    b.part(id+"-roof",x-side*.44,2.74,z,1.07,.17,3.06,PIPE,{material:22,wx:.15,glyph:"/"});
    b.part(id+"-service-shutter",x+side*.018,1.48,z,.068,1.82,1.11,[.38,.41,.36],FOLDING);
    b.part(id+"-vent-lintel",x+side*.035,2.54,z,.096,.21,1.28,SOOT,{material:22,wy:.048,glyph:"="});
    b.part(id+"-door-latch",x+side*.071,1.21,z+.39,.068,.24,.072,[.62,.55,.39],STEEL);
    b.beam(id+"-supply-line",[wall,3.35,z-1.47],[x+side*.067,3.15,z-1.48],.058,PIPE,STEEL);
    b.beam(id+"-wall-feed",[x+side*.067,.51,z-1.48],[x+side*.067,3.15,z-1.48],.075,PIPE,STEEL);
    b.part(id+"-gully",x+side*.16,.39,z-1.45,.32,.016,.65,SOOT,{material:21,wx:.075,wy:.07,glyph:"=",solid:false});
  }
  return Object.freeze({parcels:parcels,network:network,frontagePaths:frontagePaths,pavement:pavement,facade:facade,wallServices:wallServices,frontages:frontages,podiumEntrance:podiumEntrance,sideEntry:sideEntry,windowOptions:windowOptions,upperPlot:upperPlot,rearEntryPlan:rearEntryPlan,
    villageRoofStock:villageRoofStock,villageDeck:villageDeck,villageSheet:villageSheet,villageGable:villageGable,
    vendor:vendor,approach:approach,entrance:entrance,SIGNS:SIGNS,
    underpass:underpass,dryingTerrace:dryingTerrace,overheadCable:overheadCable,stairs:stairs,roofBridge:roofBridge,
    servicePoint:servicePoint,chineseSign:chineseSign,annex:annex,repairBike:repairBike});
});
