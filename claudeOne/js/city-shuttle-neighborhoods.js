/* Individually composed blocks. Helpers describe components, never choose or clone a building. */
(function(root,factory){var node=typeof module==="object"&&module.exports,api=factory(node?require("./city-shuttle-geometry.js"):root.CityShuttleGeometry,
  node?require("./city-shuttle-airport.js"):root.CityShuttleAirport,
  node?require("./city-shuttle-streets.js"):root.CityShuttleStreets,
  node?require("./city-shuttle-longlight-mart-lot.js"):root.CityShuttleLonglightMartLot,
  node?require("./city-shuttle-vending-lot.js"):root.CityShuttleVendingLot);if(node)module.exports=api;if(root)root.CityShuttleNeighborhoods=api;})(typeof window!=="undefined"?window:globalThis,function(G,Airport,Streets,MART,Vending){
  "use strict";
  function site(b,id,name,x,z,description,draw,kind,source){return b.site("block-"+id,name,x,z,description,draw,{kind:kind||"neighborhood",source:source});}
  // Register just the deterministic sites with no later material edits.
  // Replay invokes one draw function, never the surrounding district.
  var blocks=new Map();
  function reliefSite(id,name,x,z,description,draw,kind){
    var key="block-"+id;
    function build(b,visit){
      var run;
      site(b,id,name,x,z,description,function(builder){
        run=Streets.blockRelief(builder,key,draw,visit);
      },kind);
      return run;
    }
    blocks.set(key,build);
    return build;
  }
  function authorBlock(b,key,visit){
    if(!blocks.has(key))throw new Error("Unknown street relief: "+key);
    return blocks.get(key)(b,visit);
  }
  function paving(b,id,x,z,w,d,tint){b.part(id,x,.18,z,w,.36,d,tint||"stone",{material:2,wx:2.8,wy:3.1});}
  // The through road crosses this 191 m forecourt at an angle. Keep the
  // original plaza level all the way to each kerb; release only the strip
  // between them. Two small wedges close the ends at the hotel and shops.
  function airportCommunity(b){
    var road=Streets.ROADS.find(r=>r.id==="airport-link"),a=road.points[1],c=road.points[2];
    var slope=(c[0]-a[0])/(c[2]-a[2]),gap=(road.width/2+.010)*Math.hypot(1,slope);
    var north=-95.5,south=95.5,id="airport-community";
    function axis(z){return a[0]-b.current.x+(b.current.z+z-a[2])*slope;}
    function side(label,x,u,z,w,edge){
      // The long axis-aligned block overlaps its sliver by 8 mm; even
      // at the tip the union stays on its own side of the traffic line.
      var stop=x+Math.sign(u-x)*.008;
      paving(b,label,(edge+stop)/2,0,Math.abs(stop-edge),191);
      var points=[[x,z],[x,w],[u,w]],tile={material:2,wx:2.8,wy:3.1};
      var face=y=>points.map(p=>[p[0],y,p[1]]);
      b.loft(label+"-rim",[{y:0,points},{y:.36,points}],"stone",Object.assign({caps:false},tile));
      b.triangle(label+"-top",face(.36),"stone",tile);
      b.triangle(label+"-base",face(0).reverse(),"stone",tile);
    }
    side(id,axis(north)-gap,axis(south)-gap,north,south,-281.5);
    side(id+"-east",axis(south)+gap,axis(north)+gap,south,north,281.5);
  }
  // The six original yard slabs met under a 10 m through street, nine
  // centimetres above its actual wearing course. Retain every frontage
  // and door pad, trimming only the carriageway strips between the curbs.
  function arcadeYard(b,id,width,depth,offset){
    var z=b.current.z,north=z+(offset||0)-depth*.5,south=north+depth;
    // A one millimetre overlap keeps a vertical Float32 ray on the top,
    // rather than exactly on the outside wall of a neighbouring solid.
    function band(label,a,c){paving(b,label,0,(a+c)*.5-z,width+.002,c-a);}
    function rim(road,side,suffix){
      var x=b.current.x,edge=Streets.yardRim(road,side,x-width*.5,x+width*.5);
      var flat=side>0?Math.min(...edge.map(q=>q[1]))-.035:Math.max(...edge.map(q=>q[1]))+.035;
      var tile={material:2,wx:2.8,wy:3.1};
      // The station stair has a real landing on the north side. Keep
      // its material on top when the lane and station surfaces meet.
      var y=id==="market-square"&&road==="oldtown-centre-local"&&side>0?.3598:.36;
      for(var i=1;i<edge.length;i++){
        var a=edge[i-1],c=edge[i],u=[a[0]-x,y,a[1]-z],v=[c[0]-x,y,c[1]-z];
        var label=id+"-edge-"+suffix+"-"+i;
        b.triangle(label+"a",[u,v,[v[0],y,flat-z]],"stone",tile);
        b.triangle(label+"b",[u,[v[0],y,flat-z],[u[0],y,flat-z]],"stone",tile);
      }
      return flat;
    }
    var school="oldtown-south-local";
    if(id==="north-courtyard"){
      band(id,north,rim(school,1,"stage"));
    }else if(north<1552){
      var back=rim("oldtown-centre-local",-1,"south"),front=rim("oldtown-centre-local",1,"north");
      band(id,back,rim(school,1,"school"));
      band(id+"-frontage",north,front);
    }else{
      band(id,rim(school,-1,"school"),south);
      // These two building faces had opened directly onto the former
      // straighter pavement. Keep that raised threshold at the wall.
      if(id==="school-ground")b.part("school-drop-off",-10,.27,1957-z,205,.28,3.85,
        "stone",{material:2,wx:2.7,wy:3});
      if(id==="housing-court")b.part("east-home-landing",94,.27,1958-z,69,.28,1.9,
        "stone",{material:2,wx:2.7,wy:3});
      // The last few metres of the southern yards continue past their
      // northern neighbours on straight approaches to the crossings.
      var overhang=id==="clinic-block"?7:id==="housing-court"?4:0;
      if(overhang)b.part(id+"-northern-lip",(width-overhang)*.5,.1799,(north+1945)*.5-z,
        overhang+.002,.3598,1945-north,"stone",{material:2,wx:2.8,wy:3.1});
    }
  }
  function volume(b,id,x,z,w,d,base,height,tint,options){b.glass(id,x,base+height/2,z,w,height,d,tint,Object.assign({wx:3.7,wy:3.3,trim:"ivory",emission:.12},options));}
  function cornice(b,id,x,z,w,d,y,tint){b.part(id,x,y,z,w,.55,d,tint||"ivory");}
  function plant(b,id,x,z,h,rx,rz,lean,tint,base){b.tree(id,x,z,[[0,0,0,lean,h*.68,.2,.30],[lean,h*.48,.2,-rx*.4,h*.85,rz*.2,.16],[lean,h*.53,.2,rx*.38,h*.88,-rz*.25,.15]],[[lean,h,0,rx,h*.23,rz],[-rx*.4,h*.9,rz*.2,rx*.7,h*.19,rz*.68],[rx*.38,h*.94,-rz*.25,rx*.62,h*.21,rz*.7]],tint||"leaf",base||.36);}
  function bench(b,id,x,z,yaw,tint,base){base=base==null?.36:base;b.part(id+"-seat",x,base+.47,z,2.1,.16,.65,tint||"warm",{yaw:yaw});b.part(id+"-back",x-Math.sin(yaw)*.29,base+.79,z-Math.cos(yaw)*.29,2.1,.65,.13,tint||"warm",{yaw:yaw});[-.78,.78].forEach(function(v,i){b.part(id+"-leg-"+i,x+Math.cos(yaw)*v,base+.22,z-Math.sin(yaw)*v,.12,.44,.5,"silver",{yaw:yaw});});}
  function bin(b,id,x,z){b.part(id+"-body",x,.91,z,.64,1.05,.55,"teal");b.part(id+"-lid",x,1.45,z,.73,.14,.64,"silver");b.part(id+"-opening",x,1.15,z+.283,.4,.20,.04,"ink",{solid:false});}
  function ac(b,id,x,y,z,yaw){b.part(id+"-box",x,y,z,1.0,.7,.47,"silver",{yaw:yaw});b.cylinder(id+"-fan",x+Math.sin(yaw)*.255,y,z+Math.cos(yaw)*.255,.24,.06,.24,"ink",{pitch:Math.PI/2,yaw:yaw,material:5,glyph:"@",solid:false});}
  function balconies(b,id,x,z,width,floors,ys,face){ys.forEach(function(y,i){floors.forEach(function(dx,j){var px=x+dx,pz=z+face*2.1;b.part(id+"-slab-"+i+"-"+j,px,y,pz,width,.22,4.2,"ivory");b.part(id+"-rail-"+i+"-"+j,px,y+.61,pz+face*2.05,width,1.05,.13,"teal",{material:10,wx:1.2,wy:1.4,solid:true});b.part(id+"-divider-"+i+"-"+j,px-width/2,y+.63,pz,.16,1.05,3.8,"stone");});});}
  function storefront(b,id,x,z,w,word,tint,fascia){
    b.part(id+"-front",x,2.55,z,w,4.2,.24,"warm",{material:10,wx:w/3,wy:3.9,trim:"glass",emission:.19});
    b.part(id+"-awning",x,4.65,z+.9,w+1,.28,2.2,tint||"teal");
    b.text(id+"-sign",word,x,fascia?.y??5.65,z+(fascia?.depth??.2),"warm",Math.min(1.2,w/(word.length+1)));
  }
  function roofPlant(b,id,x,z,y,w,d){b.part(id+"-bed",x,y-.06,z,w,1.52,d,"stone");b.part(id+"-soil",x,y+.73,z,w-.6,.12,d-.6,"leaf",{material:7});}
  function residentialFace(trim,number,pitch,floor){
    return {material:30,trim:trim,wx:pitch,wy:floor,detail:.72,phase:.62,parameter:.39,mask:number,emission:.04};
  }
  function roofService(b,id,x,z,y,shape){
    b.part(id+"-equipment-plinth",x,y-.38,z,shape[0]+9,1.26,shape[1]+1.6,"roof");
    b.part(id+"-lift",x,y+2,z,shape[0],4,shape[1],"stone");
    b.cylinder(id+"-tank",x+shape[0]/2+2.2,y+2.7,z,1.8,5.4,1.8,"silver");
    b.part(id+"-cooler-foot",x-shape[0]/2-1.4,y+.42,z,1.4,.48,.9,"silver");
    ac(b,id+"-cooler",x-shape[0]/2-1.4,y+1,z,0);
  }
  function busStop(b,id,x,z,yaw,name,pad=true){var sin=Math.sin(yaw),cos=Math.cos(yaw);if(pad)paving(b,id+"-pad",x,z,5.8,13);b.part(id+"-roof",x,3.35,z,2.8,.22,9.5,"silver",{yaw:yaw});[-3.8,3.8].forEach(function(t,i){b.cylinder(id+"-post-"+i,x+sin*t,1.84,z+cos*t,.10,3.0,.10,"silver");});b.part(id+"-glass",x-cos*1.15,1.85,z+sin*1.15,.14,2.8,8.8,"blue",{material:16,yaw:yaw,solid:false});bench(b,id+"-bench",x-cos*.55,z+sin*.55,yaw+Math.PI/2,"silver");b.part(id+"-timetable",x-cos*1.37,1.9,z+sin*1.37,.18,2.8,1.2,"white",{yaw:yaw,material:5,glyph:"="});b.text(id+"-name",name,x,3.72,z,"warm",.48);}
  function shell(b,id,x,z,w,d,h,door){paving(b,id+"-floor",x,z,w,d,"ivory");b.part(id+"-roof",x,h+.36,z,w,.6,d,"silver");b.part(id+"-rear",x,h/2+.36,z-d/2,w,h,.55,"stone");b.part(id+"-west",x-w/2,h/2+.36,z,.55,h,d,"stone");b.part(id+"-east",x+w/2,h/2+.36,z,.55,h,d,"stone");[-1,1].forEach(function(s){b.part(id+"-front-"+s,x+s*(w+door)/4,h/2+.36,z+d/2,(w-door)/2,h,.5,"glass",{material:10,wx:3.2,wy:3.1});});b.part(id+"-lintel",x,h-.54,z+d/2,door,1.8,.5,"stone");}
  function pitchedRoof(b,id,x,z,w,d,eave,ridge,tint){var a=[x-w/2,eave,z-d/2],c=[x+w/2,eave,z-d/2],e=[x,eave+ridge,z-d/2],f=[x-w/2,eave,z+d/2],g=[x+w/2,eave,z+d/2],h=[x,eave+ridge,z+d/2];b.part(id+"-eaves",x,eave-.35,z,w,.7,d,tint);b.triangle(id+"-west-a",[a,e,h],tint);b.triangle(id+"-west-b",[a,h,f],tint);b.triangle(id+"-east-a",[e,c,g],tint);b.triangle(id+"-east-b",[e,g,h],tint);b.triangle(id+"-gable-n",[a,c,e],"ivory");b.triangle(id+"-gable-s",[f,h,g],"ivory");}
  function flower(b){
    site(b,"flower-west-terraces","花城西街 · 退台住居",893,1487,"贴近西街的三栋错层住居，以阳台、屋顶庭院和临街茶馆围合步行轴",function(b){
      paving(b,"court",0,0,115,208);volume(b,"north-long-wing",-3,-53,72,38,.36,42,"ivory");volume(b,"north-setback",-3,-62,58,22,42.36,15,"stone");
      volume(b,"south-stepped-wing",4,41,86,42,.36,34,"silver");volume(b,"south-recessed-storeys",-15,48,42,28,34.36,18,"teal");volume(b,"garden-studio",38,-2,24,40,.36,18,"brick");
      balconies(b,"north-home",-3,-34,6.3,[-24,-8,9,25],[7,13.6,20.2,26.8,33.4,40],1);balconies(b,"south-home",4,62,7.1,[-30,-10,12,30],[7,13.7,20.4,27.1],1);
      storefront(b,"tea",-17,-32,31,"TEA HOUSE","teal");storefront(b,"grocer",34,63,34,"FRESH","gold");cornice(b,"north-coping",-3,-62,60,24,57.8);roofPlant(b,"north-roof-garden",-5,-65,57.9,47,14);roofService(b,"south-roof",-21,48,52.4,[8,6]);
      plant(b,"court-elm",8,-8,8.7,4.3,4.7,.7);plant(b,"corner-camphor",-46,91,10.1,5,4.1,-.5,"green");bench(b,"court-seat",17,4,Math.PI);bin(b,"court-bin",27,5);b.light("entry-lamp",-48,5,-5,"warm",28);
    });
    site(b,"flower-east-arcade","花城东街 · 商住骑廊",1071,1501,"六层短街墙和通透底层骑廊，东西门连通居民庭院，楼上有阳台和晾晒架",function(b){
      paving(b,"arcade-court",0,0,93,195);volume(b,"east-street-wall",30,0,30,153,5.36,26,"ivory");volume(b,"north-turning-wing",-3,-68,40,27,.36,24,"brick");
      b.part("covered-arcade",30,5.2,0,39,.45,159,"silver");[-65,-43,-21,1,23,45,67].forEach(function(z,i){b.cylinder("arcade-pillar-"+i,49,2.8,z,.42,5,.42,"ivory");});
      balconies(b,"south-balconies",30,76.5,5.4,[-9,9],[9,15.6,22.2,28.8],1);b.part("courtyard-shade",-13,4.7,28,35,.3,25,"gold",{pitch:.04});
      storefront(b,"bakery",-2,-54,28,"BAKERY","gold");storefront(b,"books",31,73,27,"BOOKS","teal");roofService(b,"service",30,-50,31.6,[9,7]);ac(b,"north-ac",-5,19,-53,0);
      b.part("drying-rack",31,34.1,36,14,.14,.14,"silver");b.part("white-linen",27,32.8,36,3.1,2.4,.06,"white",{solid:false});b.part("blue-linen",33,33.3,36,2.5,1.5,.06,"blue",{solid:false});
      [[-27,17],[2,17],[-27,39],[2,39]].forEach(function(p,i){b.cylinder("shade-support-"+i,p[0],2.47,p[1],.14,4.22,.14,"silver");});plant(b,"courtyard-plane",-10,-3,9.3,4.6,4.1,-.3);bench(b,"garden-seat",-10,8,0);bin(b,"south-bin",-19,81);
    });
    site(b,"flower-west-gateway","花城西路 · 双翼公寓",719,1494,"两翼公寓在不同楼层退台，高处设设备层和种植露台。原雨棚下有真实开门的便利店，一层保留冷柜和收银台的通路。",function(b){
      var west=residentialFace([.64,.67,.64],28,3.73,3.30),east=residentialFace([.75,.74,.65],50,3.48,3.35);
      paving(b,"base",0,0,154,202);
      volume(b,"west-apartment",-38,-31,43,95,.36,38,"stone",west);
      volume(b,"west-recessed-storeys",-40,-43,34,70,38.36,35,[.47,.55,.54],west);
      cornice(b,"west-terrace-edge",-38,15.93,43.2,1.15,38.66,[.61,.65,.59]);
      balconies(b,"west-balconies",-38,16.5,6.6,[-12,12],[10,20,30],1);
      balconies(b,"west-upper-balconies",-40,-8,5.9,[-9,9],[45,55,65,71],1);
      roofPlant(b,"west-terrace-beds",-40,10.15,38.36,22,5.1);
      plant(b,"west-terrace-olive",-45,10.15,3.4,1.9,1.68,.30,"green",39.15);
      plant(b,"west-terrace-elm",-36,10.38,2.9,1.6,1.48,-.20,"leaf",39.15);

      volume(b,"east-apartment",30,38,49,92,.36,50.4,"ivory",east);
      volume(b,"east-north-wing",33.1,22.5,36.8,61,50.76,39.6,[.61,.67,.63],east);
      volume(b,"east-south-wing",26.3,63.4,31,38.2,50.76,20.1,[.71,.67,.56],east);
      b.loft("east-angled-crown",[{y:90.36,points:[[17.2,-1.6],[49.8,-1.6],[49.8,44],[17.2,44]]},
        {y:96.46,points:[[20.6,3.7],[46.4,3.7],[43.7,39.2],[20.6,39.2]]}],[.46,.53,.54],{material:1,wx:3.8,wy:4.2});
      b.part("east-crown-vent",33.7,97.09,21.4,12.8,1.26,19.0,[.43,.49,.48],{material:22,wx:.33,wy:.31});
      b.part("east-crown-cap",33.7,97.95,21.4,13.1,.52,19.5,[.67,.70,.67],{material:27});
      b.beam("east-crown-aerial",[32,98.21,15.5],[32,102.81,15.5],.14,"silver",{material:21,glyph:"|"});
      balconies(b,"east-balconies",30,84,7.4,[-14,14],[11,24,37,48],1);
      balconies(b,"east-step-balconies",26.3,82.5,6.2,[-9,9],[57,65.5],1);
      roofPlant(b,"east-south-terrace",26.3,73.0,70.86,20.8,9.4);
      for(var x of [19.4,26.2,32.9])plant(b,"east-terrace-tree-"+x,x,73,3.35,1.8,1.65,.20,"green",71.64);
      // The facade's stair bands sit in front of the wall piers.
      for(var z of [-4,10.5,25.0,39.5]){
        b.part("east-stair-fin-"+z,51.62,70.55,z,.50,39.5,.41,[.69,.71,.64],{material:27});
      }
      MART.author(b,719,1494);b.part("arrival-canopy",21,5.3,-20,47,.45,22,"gold");
      roofService(b,"west-services",-40,-52,73.9,[8,10]);plant(b,"street-tree",69,-60,11.1,5.1,4.4,.6,"green");plant(b,"entry-tree",-5,19,8.2,4.4,3.9,-.2);bin(b,"arrival-bin",39,-16);
    });
    site(b,"flower-south-market","南岸邻里菜市场",910,1980,"开放门洞连通的菜市场、分散摊位、沿街药房和屋顶花园，靠近公交与住宅",function(b){
      shell(b,"market-hall",-24,0,78,99,8.4,13);b.part("market-roof-slope",-24,10,0,84,.6,104,"roof",{pitch:-.04});
      [[-49,-30,"green"],[-22,-27,"warm"],[1,-24,"red"],[-46,8,"gold"],[-15,12,"leaf"],[7,17,"pink"]].forEach(function(v,i){b.part("stall-counter-"+i,v[0],1.35,v[1],11,2,5,"ivory");b.part("stall-produce-"+i,v[0],2.44,v[1],9,.22,3.5,v[2],{material:4,solid:false});b.part("stall-canopy-"+i,v[0],4.8,v[1],12,.22,6.4,v[2]);});
      volume(b,"pharmacy-house",41,7,29,72,.36,21,"ivory");storefront(b,"pharmacy",41,43,27,"PHARMACY","teal");pitchedRoof(b,"pharmacy-roof",41,7,33,76,21.7,4,"roof");
      paving(b,"market-arrival",-21,66,82,32);b.text("market-title","NEIGHBOUR MARKET",-24,8.1,50,"warm",2.5);b.light("hall-light-west",-48,6,-8,"warm",26);b.light("hall-light-east",3,6,2,"warm",26);
      plant(b,"market-fig",-59,80,8.8,4.8,4.3,.3);bench(b,"market-seat",-10,76,0);bin(b,"sorting-bin",14,71);
    },"market");
    site(b,"flower-east-housing","花城东路 · 空中花园住区",1258,1859,"三个不同轮廓的住宅、屋顶共享花园和穿行的架空院落构成完整东侧街墙",function(b){
      paving(b,"court",0,0,176,362);volume(b,"north-slim-house",-36,-118,48,87,.36,112,"silver");volume(b,"centre-L-west",-35,-2,50,100,6.6,68,"ivory");volume(b,"centre-L-east",23,29,66,38,6.6,68,"ivory");volume(b,"south-round-house",31,128,65,62,.36,82,"teal");
      [-54,-6].forEach(function(x,i){[-42,12,43].forEach(function(z,j){b.cylinder("raised-court-pillar-"+i+"-"+j,x,3.35,z,.65,6,.65,"stone");});});[10,48].forEach(function(z,i){b.cylinder("east-court-pillar-"+i,50,3.35,z,.65,6,.65,"stone");});b.part("court-covered-floor",-13,6.35,0,100,.5,100,"silver");b.part("east-covered-floor",23,6.35,29,66,.5,38,"silver");
      balconies(b,"north-terraces",-36,-74.5,6.8,[-14,14],[12,24,36,48,60,72,84,96,108],1);balconies(b,"south-terraces",31,159,7.4,[-20,0,20],[9,19,29,39,49,59,69,79],1);
      cornice(b,"north-roof",-36,-118,50,90,113);roofService(b,"north-services",-39,-137,113.3,[9,11]);roofPlant(b,"L-garden",-18,25,74.65,67,22);b.part("garden-pergola",17,79.8,27,19,.35,18,"gold");[[9,20],[25,20],[9,34],[25,34]].forEach(function(p,i){b.cylinder("pergola-leg-"+i,p[0],77.12,p[1],.12,4.98,.12,"silver");});
      storefront(b,"east-cafe",-27,52,40,"GARDEN CAFE","gold");paving(b,"entry",-76,36,20,70);plant(b,"courtyard-oak",15,-70,12,5.8,5.3,.6,"green");plant(b,"south-camphor",-49,158,10.4,5,4.5,-.7);bench(b,"under-house-seat",-5,18,1.2);bin(b,"under-house-bin",-13,13);
    });
    site(b,"flower-east-hotel","花城东街 · 退台酒店",1280,1480,"低层餐饮面向东街，高层酒店向广州塔逐段退开并以弧冠收束",function(b){
      paving(b,"arrival",0,0,179,231);volume(b,"street-restaurants",-53,32,34,142,.36,14,"brick");volume(b,"hotel-low",13,-22,92,121,.36,73,"silver");volume(b,"hotel-mid",23,-31,68,100,73.36,36,"blue");volume(b,"hotel-high",32,-41,44,70,109.36,29,"glass");
      b.cylinder("oval-crown",32,143,-41,23,9,36,"gold",{parameter:.88});cornice(b,"hotel-low-terrace",13,-22,95,124,74);cornice(b,"hotel-mid-terrace",23,-31,71,103,110);roofPlant(b,"hotel-low-planter",-23,23,74.4,13,68);roofPlant(b,"hotel-mid-planter",1,-14,110.4,10,58);
      storefront(b,"restaurant",-53,103,32,"RIVER DINING","gold");b.part("hotel-dropoff-canopy",8,6.4,59,74,.6,31,"gold");b.text("hotel-name","FLOWER HOTEL",9,11,62,"warm",2.8);plant(b,"dropoff-tree",63,89,9.8,4.6,4.9,-.4);bin(b,"hotel-bin",-5,94);
    });
    site(b,"flower-west-living","南岸西街 · 城市院落",702,1892,"三栋不同高度的院落住居、幼儿园和花园串接西街与社区路",function(b){
      paving(b,"courtyard",0,0,182,343);volume(b,"north-angled-house",-12,-121,119,43,.36,58,"ivory",{yaw:.03});volume(b,"west-long-house",-62,9,31,181,.36,41,"stone");volume(b,"south-terrace-house",-5,133,125,45,.36,68,"silver");volume(b,"nursery",46,-24,39,78,.36,12,"gold");
      balconies(b,"north-south-face",-12,-99.5,7,[-41,-20,2,23,44],[8,18,28,38,48,56],1);balconies(b,"south-front",-5,155.5,7.3,[-42,-21,0,21,42],[8,19,30,41,52,63],1);cornice(b,"south-green-roof",-5,133,128,48,69);roofPlant(b,"south-roof-bed",-18,133,69.3,72,29);roofService(b,"north-roof",-47,-121,58.7,[9,7]);
      plant(b,"central-elm",-3,22,12.2,6.4,5.7,.7);plant(b,"nursery-tree",42,73,8.1,4.2,4.7,-.3,"green");b.part("sandpit",43,28/100,57,22,.3,16,"warm",{material:7});b.part("nursery-slide",50,1.8,54,1.8,.25,5,"red",{pitch:.55});bench(b,"parent-seat",29,45,0);bin(b,"courtyard-bin",10,54);b.text("nursery-title","KIDS",46,9,15,"white",1.3);
    });
    site(b,"flower-south-crescent","南岸社区 · 弧形住宅",1377,2290,"椭圆住宅与低层阶梯住居之间保留口袋公园，轮廓衔接高速而不挡住匝道",function(b){
      paving(b,"community-court",106,8,147,187);paving(b,"terrace-court",-330,-7,166,136);b.cylinder("elliptic-apartment",106,47.86,16,39,95,61,"ivory",{material:1,wx:4.1,wy:3.5,parameter:.92});b.cylinder("elliptic-coping",106,95.7,16,37,1.3,58,"silver");
      volume(b,"terrace-base",-330,-12,120,84,.36,24,"brick");volume(b,"terrace-second",-342,-30,96,48,24.36,18,"ivory");volume(b,"terrace-top",-359,-34,61,36,42.36,18,"silver");
      balconies(b,"brick-apartment-front",-330,30,7.3,[-42,-21,0,21,42],[7,14,21],1);roofPlant(b,"stepped-garden",-294,-8,24.4,19,31);roofService(b,"terrace-services",-369,-36,60.4,[9,6]);
      plant(b,"garden-tree",-285,53,10.6,5.3,5.1,.2);plant(b,"garden-flowering-tree",151,-56,7.5,4.1,3.9,-.5,"pink");bench(b,"garden-seat",140,60,0);storefront(b,"laundry",-334,31,31,"LAUNDRY","teal");
    });
    site(b,"flower-north-river-homes","塔西滨江住居",645,1320,"滨江住居的两翼围出通风天井，错层露台和临水餐馆沿步道相连。",function(b){
      var rise=residentialFace([.62,.69,.66],38,3.5,3.26);
      var brick=residentialFace([.74,.69,.59],59,3.28,3.26);
      paving(b,"river-court",0,26,237,212);
      volume(b,"river-west-home",-75,-13,47,134,.36,57,"stone");
      volume(b,"river-east-home",46,27,65,112,.36,22.5,[.53,.60,.58],rise);
      volume(b,"river-east-short-wing",27.8,35.2,28,94.4,22.86,36,[.67,.60,.51],brick);
      volume(b,"river-east-long-wing",62,14.6,32,87.2,22.86,42.1,[.52,.61,.58],rise);
      volume(b,"river-east-stair-core",50.8,65.5,49,34,22.86,27.5,[.51,.58,.54],rise);
      volume(b,"river-east-short-crown",27.9,39,23,65.6,58.86,11.9,[.67,.66,.56],brick);
      volume(b,"river-east-long-crown",57.8,10,30.4,67.4,64.96,17.4,[.60,.68,.63],rise);
      for(var z of [-17.6,1.4,21.8,41.25]){
        b.part("east-sunshade-fin-"+z,78.16,43.9,z,.42,42.02,.51,[.67,.71,.61],{material:27});
      }
      for(var y of [35.85,48.96,62.12]){
        b.part("river-east-belt-"+y,62,y,14.6,32.75,.31,87.9,[.68,.70,.61],{material:27});
      }
      balconies(b,"east-home",46,83,7.2,[-22,0,22],[9,22],1);
      balconies(b,"river-east-short-balconies",27.8,82.4,6.1,[-7.8,7.8],[33.4,46.5,56.7],1);
      balconies(b,"river-east-core-balconies",54.9,82.5,6.2,[0,11.5],[34.1,47.2],1);
      balconies(b,"west-home",-75,54,6.5,[-13,13],[8,18,28,38,48],1);
      roofService(b,"river-east-roof-services",58,13,82.9,[9.6,13.1]);
      roofPlant(b,"lightwell-terrace-beds",67.3,70.9,50.36,7.7,15.6);
      plant(b,"lightwell-terrace-tree",67.5,70.8,3.3,1.86,1.77,.28,"green",51.16);
      b.part("lightwell-terrace-rail",73.2,50.96,67.2,.13,1.19,29.6,"teal",{material:10,wx:1.46,wy:1.40});
      paving(b,"villa-forecourt",9,-153,115,56);volume(b,"river-north-villa",9,-156,84,31,.36,19,"ivory");
      volume(b,"villa-upper-wing",29,-162,39,20,19.36,9,"roof");
      storefront(b,"fish-restaurant",9,-140,38,"RIVER TABLE","gold");roofService(b,"west-service",-75,-45,57.7,[8,9]);roofPlant(b,"villa-garden",-9,-158,19.9,42,16);plant(b,"river-willow",-9,79,10.3,6.4,4.8,1.1);bench(b,"river-court-seat",-7,95,0);
      walkway(b,"west-road-approach",[[81,.25,62],[109,.25,62],[164,.25,62]],8,"ivory");
    });
    site(b,"flower-street-life","花城街边设施",0,0,"等车亭、步行轴咖啡桌、垃圾分类、井盖与无障碍入口对应实际人物活动的位置",function(b){
      busStop(b,"flower-stop",1128,1742,0,"TOWER / 12");paving(b,"bus-wait-paving",1124,1742,8,22);bin(b,"bus-bin",1123.8,1748);
      [[977,1468,0],[1023,1543,1.4],[978,1789,Math.PI],[1022,1988,-1.4]].forEach(function(v,i){paving(b,"rest-pad-"+i,v[0],v[1],11,13);bench(b,"axis-seat-"+i,v[0],v[1],v[2]);plant(b,"axis-tree-"+i,v[0]+3.5,v[1]-3,8.8+i*.6,4+i*.23,3.8+i*.19,i%2?.5:-.4);});
      [[1024,1673],[978,1855],[1128,1550],[837,1935]].forEach(function(v,i){bin(b,"street-bin-"+i,v[0],v[1]);});
      [[1148,1804],[824,1880],[1208,1628]].forEach(function(v,i){b.cylinder("manhole-"+i,v[0],.29,v[1],.58,.04,.58,"silver",{material:5,glyph:"+",solid:false});});
      b.part("vending-machine",1025,1.6,1676,1.3,2.5,.9,"red");b.part("vending-glass",1025,1.7,1676.46,1,1.7,.06,"blue",{material:10,wx:.24,wy:.32,solid:false});b.part("drinking-water",1025,.98,1680,.6,1.2,.5,"silver");
      Vending.staticArt(b);
    },"street-furniture");
  }
  function riverTerraceTower(b){
    var stone=[.706,.697,.642],cap=[.786,.782,.733],teal=[.435,.520,.509],dark=[.313,.394,.395];
    var masonry={material:27,wx:1.3,wy:1.1},metal={material:21,wx:.62,wy:.43};
    var deckY=64.36;
    b.part("river-tower-transfer",132,deckY+.15,147,62.6,.30,92.7,cap,masonry);
    volume(b,"river-tower-west-setback",115,131,22.4,41,deckY+.30,11.5,stone,residentialFace(cap,164,3.78,3.3));
    volume(b,"river-tower-east-setback",144,156,24.8,55,deckY+.30,18.5,teal,residentialFace(stone,206,3.56,3.15));
    var westTop=deckY+11.8,eastTop=deckY+18.8;
    b.part("river-tower-west-coping",115,westTop+.23,131,23.2,.46,41.8,cap,masonry);
    b.part("river-tower-west-plant-room",113,westTop+2.29,121,13.5,4.12,16.7,teal,metal);
    b.part("river-tower-west-screen",113,westTop+2.39,129.61,14.3,3.77,.36,dark,{material:22,wx:.38,wy:.43});
    b.part("river-tower-west-screen-cap",113,westTop+4.56,121,14.75,.42,17.8,cap,metal);
    b.part("river-tower-east-terrace",144,eastTop+.17,156,25.5,.34,55.7,stone,masonry);
    var head=eastTop+.34;
    for(var x of [132.31,155.69])for(var z of [159.32,177.18]){
      b.part("river-tower-pergola-column-"+x+"-"+z,x,head+2.27,z,.86,4.54,.98,cap,metal);
    }
    b.part("river-tower-pergola-roof",144,head+4.83,168.25,25.55,.58,20.4,cap,masonry);
    b.part("river-tower-pergola-soffit",144,head+4.49,168.25,23.44,.12,18.2,dark,metal);
    for(var x of [132.04,155.96]){
      b.part("river-tower-skydeck-side-"+x,x,head+.71,174,.32,1.42,16.5,teal,masonry);
    }
    b.part("river-tower-skydeck-base",144,head+.39,183.5,24.25,.78,.42,stone,masonry);
    b.glass("river-tower-skydeck-rail",144,head+1.09,183.5,23.75,.71,.13,teal,{material:16,solid:true});
    b.part("river-tower-skydeck-handrail",144,head+1.47,183.5,24.3,.11,.25,dark,metal);
    b.part("river-tower-south-parapet",132,deckY+.97,193.1,62.15,1.34,.42,stone,masonry);
    b.part("river-tower-east-parapet",163.06,deckY+.97,147,.42,1.34,91.8,stone,masonry);
    b.part("river-tower-west-parapet",100.94,deckY+.97,147,.42,1.34,91.8,stone,masonry);
    roofPlant(b,"river-tower-raised-planter",115.5,181,deckY+.40,19.5,8.9);
    plant(b,"river-tower-terrace-laurel",115.2,181.1,4.9,3.2,2.9,-.4,[.325,.472,.343],deckY+1.19);
    for(var y of [36.8,49.7,62.6]){
      b.part("river-tower-south-loggia-floor-"+y,148.8,y,194.46,25.5,.64,3.18,stone,masonry);
      b.part("river-tower-south-loggia-liner-"+y,148.8,y+.51,195.89,25.33,.57,.28,teal,metal);
      b.glass("river-tower-south-loggia-glass-"+y,148.8,y+.98,195.94,25.07,.52,.12,teal,{material:16,solid:true});
      b.part("river-tower-south-loggia-end-"+y,161.23,y+.77,194.47,.38,1.08,3.12,cap,masonry);
    }
  }
  // Financial North, seen from the bank street bend and from the west train.
  // Keep the existing podium and tower floors. Both crowns have open backs.
  function mintExchange(b){
    var brass=[.81,.50,.21],gold=[.99,.73,.33],jade=[.105,.435,.365],patina=[.15,.34,.32],
      dark=[.115,.165,.187],red=[.706,.185,.092],marble=[.82,.78,.637];
    var metal={material:21,wx:.65,wy:.39},groove={material:22,wx:.38,wy:.32},stone={material:27},
      inlay={material:6,emission:1.06,solid:false};

    // Leave the diagonal L2 flyover clear of both rooftop frames.
    // A cast coin, with a continuous square reveal through its full depth.
    // Turn it slightly towards the east approach. The two bronze shoes sit
    // on the existing level 168 roof inside the corner radii of the tower.
    var turn=.245,cs=Math.cos(turn),sn=Math.sin(turn),coinZ=27;
    function coin(u,y,v){return [-80+cs*u+sn*v,205+y,coinZ-sn*u+cs*v];}
    function panel(id,a,c,d,e,tint){
      b.triangle(id+"-a",[a,c,d],tint,{...metal,emission:.48});
      b.triangle(id+"-b",[a,d,e],tint,{...metal,emission:.48});
    }
    var faces=[-4.3,4.3],rim=[],hole=[],gilt={...metal,emission:1.25};
    for(var side of faces){
      var edge=[],opening=[];
      for(var i=0;i<20;i++){
        var angle=Math.PI*(i+.5)/10,u=Math.cos(angle),v=Math.sin(angle),k=11.8/Math.max(Math.abs(u),Math.abs(v));
        edge.push(coin(32*u,32*v,side));
        opening.push(coin(k*u,k*v,side));
      }
      rim.push(edge);hole.push(opening);
      b.ring("coin-roll-"+side,edge,2.45,gold,gilt);
      b.ring("coin-cash-rim-"+side,[coin(-11.8,-11.8,side),coin(11.8,-11.8,side),
        coin(11.8,11.8,side),coin(-11.8,11.8,side)],1.47,[.99,.815,.444],inlay);
      // Raised seals at the cardinal points, with short inlaid strokes.
      for(var i=0;i<4;i++){
        var a=i*Math.PI/2,du=Math.cos(a),dv=Math.sin(a),key="coin-seal-"+side+"-"+i;
        for(var j=-1;j<=1;j++){
          var r=21.5+j*3.65,w=j===0?7.3:i===1||i===3?4.72:3.6;
          b.beam(key+"-"+j,coin(du*r+dv*w,dv*r-du*w,side),coin(du*r-dv*w,dv*r+du*w,side),
            j===0?2.71:2.03,j===0?gold:brass,gilt);
        }
      }
    }
    for(var i=0;i<rim[0].length;i++){
      var n=(i+1)%rim[0].length;
      panel("coin-front-"+i,rim[1][i],rim[1][n],hole[1][n],hole[1][i],jade);
      panel("coin-back-"+i,rim[0][n],rim[0][i],hole[0][i],hole[0][n],patina);
      if(i%5===2){
        var end=(i+5)%rim[0].length;
        panel("coin-cut-"+i,hole[0][i],hole[1][i],hole[1][end],hole[0][end],brass);
      }
      panel("coin-edge-"+i,rim[0][n],rim[1][n],rim[1][i],rim[0][i],i%5?brass:dark);
    }
    b.part("mint-sill",-80,169,coinZ,47,2,30,dark,{yaw:turn,material:22,wy:.41});
    b.part("mint-cradle",-80,171.7,coinZ,39,3.4,14,brass,{yaw:turn,material:21});
    for(var sign of [-1,1]){
      b.part("mint-shoe-"+sign,...coin(sign*15,-30.4,0),9,8.8,11,patina,{yaw:turn,material:21});
      for(var face of [-1,1])b.beam("mint-strut-"+sign+"-"+face,coin(sign*19,-35,face*12),
        coin(sign*24,-19,face*3),2.42,gold,metal);
    }
    // Interpolate the actual 16 corners. The south face leans north by 21 m.
    var foot=G.roundedRectangle(39,57,12),head=G.roundedRectangle(32,46,10);
    function mullion(i,y){
      var t=(y-.36)/167.64;
      return [foot[i][0]-73+t*(head[i][0]-foot[i][0]-7),y,foot[i][1]+33+t*(head[i][1]-foot[i][1]-10)];
    }
    for(var y of [8.6,125.2,167.6]){
      b.ring("mint-band-"+y,foot.map((_,i)=>mullion(i,y)),y>160?2.26:1.09,y>160?brass:patina,metal);
    }
    for(var i=0;i<16;i++){
      b.beam("mint-rib-"+i,mullion(i,8.6),mullion(i,167.6),i%4===0||i%4===3?1.9:.78,i%4===0||i%4===3?brass:marble,metal);
      if(i%4===0||i%4===3){
        var low=mullion(i,125.2),high=mullion(i,167.6),axis=i%8===3||i%8===4?2:0;
        low[axis]+=Math.sign(foot[i][axis/2])*.9;high[axis]+=Math.sign(foot[i][axis/2])*.9;
        b.beam("mint-light-"+i,low,high,.61,[.74,.974,.83],inlay);
      }
    }
    // West face stays on x = -112 at every level.
    b.part("mint-rain-head",-115.26,5.91,32,6.8,.45,47,patina,metal);
    b.part("mint-rain-lip",-118.58,5.96,32,.24,.66,47.4,brass,metal);
    for(var z of [10,18,26,38,46,54]){
      b.beam("mint-tie-"+z,[-112,8.62,z],[-118.42,5.97,z],.135,brass,metal);
      b.part("mint-soffit-"+z,-115.3,5.63,z,6.3,.15,.19,marble,inlay);
    }

    // A nine-rod suanpan tipped back on its easel. Count two heaven and
    // five earth beads per rod; slide only the active beads to the beam.
    var tilt=-.163,c=Math.cos(tilt),s=Math.sin(tilt),rackZ=86;
    function rack(u,h,v){return [61+u,161+c*h-s*v,rackZ+s*h+c*v];}
    function bar(id,u,h,v,w,r,d,tint,finish){
      b.part("abacus-"+id,...rack(u,h,v),w,r,d,tint,{pitch:tilt,...finish});
    }
    b.part("abacus-foot",61,155.31,95,52,1.9,56,patina,groove);
    for(var sign of [-1,1]){
      b.part("abacus-shoe-"+sign,61+21*sign,158.2,rackZ,8,4,13,brass,metal);
      b.beam("abacus-brace-"+sign,[61+sign*22,155,68],rack(sign*31.7,33,-2),2.41,patina,metal);
      b.beam("abacus-knee-"+sign,[61+sign*22,155,70],rack(sign*31.7,0,-2),1.86,brass,metal);
      bar("stile-"+sign,sign*31.7,22.5,0,3.38,47.8,6.9,dark,metal);
      for(var h of [0,27,45])bar("joint-"+sign+"-"+h,sign*31.7,h,0,3.88,3.55,7.43,brass,metal);
    }
    for(var h of [0,27,45]){
      bar("rail-"+h,0,h,0,68.5,h===27?1.78:2.66,6.11,h===27?red:dark,metal);
      for(var sign of [-1,1])bar("strip-"+sign+"-"+h,0,h,sign*3.07,60,.43,.18,gold,inlay);
    }
    [3,1,4,1,5,9,2,6,5].forEach(function(value,i){
      var u=(i-4)*6.56,count=value%5;
      bar("rod-"+i,u,22.5,0,.78,43,.78,marble,metal);
      for(var row=0;row<7;row++){
        var upper=row>4,active=upper?row===5&&value>=5:row<count;
        var h=upper?(active?29.62:38.38+3.5*(row-5)):(active?24.4-3.5*row:3.08+3.5*(4-row));
        var tone=active?gold:upper?red:jade;
        b.ball("abacus-bead-"+i+"-"+row,...rack(u,h,0),3.05,1.59,3.05,tone,
          {pitch:tilt,material:21,wx:1.4,emission:active?1.42:.67});
        if(active)b.cylinder("abacus-belt-"+i+"-"+row,...rack(u,h,0),3.12,.31,3.12,marble,{pitch:tilt,...inlay});
      }
    });
    // A second, smaller register on the south façade. The folds step out
    // below the planted roof and turn back along the two side elevations.
    for(var i=0;i<9;i++){
      var x=61+(i-4)*6.56,y=116.45-(i%3===1?21:9+i*5);
      b.part("sum-blade-"+i,x,135.68,124.35,.93,37.36,1.39,brass,metal);
      b.beam("sum-rake-"+i,[x,128.6+4*(i%3),124.38],[x,117.39,147],1.28,brass,metal);
      b.part("sum-shade-"+i,x,(y+117.38)/2,147,1.56,117.38-y,2.51,brass,groove);
      b.part("sum-foot-"+i,x,(y+13)/2,147,.93,y-13,1.54,i%3===1?brass:patina,metal);
      b.part("sum-nut-"+i,x,y,147,1.85,2.34,2.24,red,metal);
    }
    for(var sign of [-1,1]){
      var x=49+sign*40;
      for(var z of [42,65,93,128,146]){
        b.part("sum-corner-"+sign+"-"+z,x,63.32,z,1.54,106.76,1.21,patina,metal);
      }
      for(var y of [35.6,78,111.5]){
        b.part("sum-hood-"+sign+"-"+y,x,y,94,3.6,.72,106,brass,metal);
        b.part("sum-grille-"+sign+"-"+y,x,y-1.88,94,.66,3.04,105,dark,groove);
      }
      for(var z of [42,82,124])b.part("sum-crown-corner-"+sign+"-"+z,61+27.5*sign,135.8,z,1.28,37.2,1.1,patina,metal);
    }
    b.part("sum-sill",61,154.15,83,57,1.11,84,brass,metal);
    b.part("sum-north-belt",49,113.8,41.42,80,5.0,1.21,dark,groove);
    b.part("sum-north-soffit",49,111.36,40.78,80,.4,.29,gold,inlay);
    for(var x of [13,30,48,65,85]){
      b.part("sum-north-pier-"+x,x,61,41.62,1.41,100.6,1.3,brass,metal);
      b.beam("sum-north-tie-"+x,[x,10.95,41.36],[x,6.44,33.5],.23,brass,metal);
    }
    b.part("sum-north-rain-head",49,6.35,37.32,80.5,.47,8.5,patina,metal);
    b.part("sum-north-lip",49,6.35,33.16,80.8,.72,.4,brass,metal);
    // The long bed is part of the original setback. Leave the outside
    // of the deck free and raise the tree roots to the existing soil top.
    for(var z of [91,112,132])plant(b,"sum-maple-"+z,16,z,z===112?8.2:6.2,3.7,4.62,
      z===132?-.51:.43,z===112?[.83,.31,.085]:[.287,.479,.303],118.19);
    b.part("sum-balustrade",7.76,117.87,96,.24,1.19,97,patina,{material:16});
    b.part("sum-handrail",7.76,118.52,96,.31,.13,97,brass,metal);

    // Seven pages fold out of the north wall. Carry their seams up the
    // glass and onto the two different pitches of the original gold roof.
    var folds=[[-62,6.2,-64],[-43,12.6,-65],[-21,6.2,-61],[-2,15,-64],
      [21,6.2,-59],[44,12.6,-63],[63,6.2,-61],[84,9.5,-65]];
    folds.forEach(function(p,i){
      var [x,y,z]=p,anchor=[x,7.1,-74],t=(x+65)/154;
      var front=[x,61.36,-73],rear=[x,61.36,-119];
      b.beam("ledger-riser-"+i,anchor,front,.97,patina,metal);
      b.beam("ledger-rake-"+i,front,[-48+111*t,78,-86],1.06,marble,metal);
      b.beam("ledger-back-"+i,rear,[-52+124*t,78,-114],.97,patina,metal);
      b.beam("ledger-stay-"+i,[x,y+6,-74],p,.24,brass,metal);
      b.part("ledger-base-"+i,x,3.71,-73.97,.755,6.6,.189,patina,{...metal,solid:false});
      if(i===0)return;
      var q=folds[i-1],left=[q[0],7.1,-74];
      b.triangle("folio-front-"+i,[p,q,anchor],i%2?marble:brass,metal);
      b.triangle("folio-back-"+i,[q,left,anchor],i%2?brass:marble,metal);
      b.beam("folio-hem-"+i,q,p,.58,dark,metal);
      b.beam("folio-fold-"+i,q,anchor,.32,patina,metal);
      b.beam("folio-seam-"+i,anchor,p,.36,gold,inlay);
    });
    for(var y of [24.4,54.8]){
      b.part("ledger-tray-"+y,12,y,-73.38,155.6,.53,2.16,patina,metal);
      b.part("ledger-cap-"+y,12,y,-72.26,155.6,.31,.31,brass,metal);
      b.part("ledger-lintel-"+y,12,y-1.31,-74.05,155,2.16,.33,dark,groove);
    }

    // Along the two shopfronts the casts shrink to hand span. Their new
    // relief sits on the actual glass, with no low columns on the paving.
    b.part("bank-coping",-1,12.61,166.3,226,.52,3.4,marble,stone);
    b.part("bank-transom",-1,7.19,167.54,225,.64,1.23,patina,metal);
    b.part("bank-ribbon",-1,7.48,168.17,225,.13,.17,gold,inlay);
    var heights=[.63,1.25,2.4,3.6,4.15,3.8,2.36,1.22,.61,.51,1.06,1.95,2.58,2.77,2.41,1.72,.89,
      .66,.64,1.85,2.69,3.4,3.97,3.84,3.03,1.94,1.14,.66];
    heights.forEach(function(h,i){
      var x=-109+i*8;
      b.part("bank-sun-fin-"+i,x,9.93,167+h*.5,.41,4.91,h+.08,i<16?brass:jade,metal);
      if(i===0)return;
      var p=heights[i-1];
      b.beam("bank-fold-"+i,[x-8,12.28,167+p],[x,12.28,167+h],.45,brass,metal);
      b.beam("bank-trace-"+i,[x-8,7.65,167+p],[x,7.65,167+h],.21,i<16?gold:[.48,.95,.85],inlay);
    });
    for(var front of [[-27,77,brass],[59,47,red]]){
      var [x,w,tint]=front;
      var relief={...metal,solid:false};
      b.part("till-plaque-"+x,x,5.84,168.46,x<0?8.3:17.7,2.11,2.98,dark,groove);
      b.part("till-sill-"+x,x,1.32,168.15,w-.8,.19,.16,dark,relief);
      b.part("till-frieze-"+x,x,3.76,168.14,w-.8,.25,.15,tint,relief);
      b.part("till-glass-"+x,x,2.53,168.136,w-.92,2.28,.027,jade,{material:16,solid:false});
      for(var j=-5;j<=5;j++){
        var u=x+j*w/12;
        b.part("till-frame-"+x+"-"+j,u,2.45,168.17,.194,4.06,.19,j%2?tint:dark,relief);
      }
      b.part("till-beam-"+x,x,4.65,170.01,w+1.25,.39,.2,tint,metal);
      b.part("till-shade-"+x,x,4.462,168.91,w,.12,1.82,dark,groove);
      b.part("till-line-"+x,x,4.39,169.65,w-.5,.055,.085,marble,inlay);
      for(var side of [-1,1]){
        for(var j=0;j<3;j++){
          var u=x+side*(w/2-1.1-j*.55),id=x+"-"+side+"-"+j;
          b.part("till-flute-"+id,u,2.46,168.14,.26,4.09,.135,j===1?dark:tint,{...metal,solid:false});
          b.cylinder("till-sleeve-"+id,u,1.02,168.17,.138,.34,.138,gold,{...metal,solid:false});
        }
        for(var j=1;j<=3;j++){
          var u=x+side*j*(w/7),id=x+"-"+side+"-"+j;
          b.beam("till-rod-"+id,[u,7.19,167.99],[u,4.73,170.01],.078,brass,metal);
          b.ball("till-bead-"+id,u,4.94,169.81,.19,.124,.19,tint,metal);
        }
      }
    }
    for(var x of [-89,23,96]){
      var w=x<0?32:17;
      b.part("exchange-tiles-"+x,x,3.64,167.02,w,6.5,.103,patina,{...groove,solid:false});
      b.part("exchange-lip-"+x,x,1.13,167.083,w,.28,.108,brass,{...metal,solid:false});
      for(var j=-2;j<=2;j++){
        var u=x+j*w*.18,id=x+"-"+j;
        b.part("exchange-axis-"+id,u,4.08,167.09,.096,5.46,.069,brass,{...metal,solid:false});
        for(var y of [1.83,2.46+(j+2)%3,5.78])
          b.ball("exchange-bead-"+id+"-"+y,u,y,167.105,w*.069,.302,.07,y===1.83?jade:gold,{...metal,solid:false});
      }
    }
    roofPlant(b,"exchange-garden",-54,152,13.05,97,14);
    for(var x of [-94,-69,-24])plant(b,"exchange-laurel-"+x,x,152,x===-69?7:5.3,4.1,4.22,.39,
      x===-94?[.486,.581,.237]:[.267,.476,.298],13.84);
  }
  var exchangeBlock=reliefSite("financial-northwest","金融北街 · 切角总部",-1590,-1607,"西塔方孔圆钱迎着街弯，东塔九档算盘枕着退台花园，北楼的折页铜檐沿街绕回银行与餐厅",function(b){
      paving(b,"headquarters-court",0,0,260,369);b.loft("chamfered-west-office",[{y:.36,points:G.roundedRectangle(39,57,12).map(function(p){return [p[0]-73,p[1]+33];})},{y:168,points:G.roundedRectangle(32,46,10).map(function(p){return [p[0]-80,p[1]+23];})}],"blue",{material:1,wx:3.9,wy:4.0,trim:"silver"});
      volume(b,"east-low-office",49,94,80,105,.36,116,"silver");volume(b,"east-setback-office",61,83,55,82,116.36,38,"glass");volume(b,"north-company",12,-96,155,44,.36,61,"ivory");
      b.loft("north-angled-roof",[{y:61.36,points:[[-65,-119],[89,-119],[89,-73],[-65,-73]]},{y:78,points:[[-52,-114],[72,-114],[63,-86],[-48,-86]]}],"gold");
      volume(b,"retail-link",-1,149,225,36,.36,12,"stone");
      var fascia={y:5.84,depth:2.03};
      storefront(b,"north-bank",-27,168,77,"BANK","teal",fascia);
      storefront(b,"office-lunch",59,168,47,"CITY KITCHEN","gold",fascia);
      cornice(b,"east-terrace",49,94,83,108,117);roofPlant(b,"east-garden",15,112,117.4,15,57);roofService(b,"north-services",-16,-96,78.6,[9,8]);plant(b,"entry-plane",-5,21,13.8,6.7,6.0,.8);bench(b,"entry-seat",9,37,0);bin(b,"entry-bin",20,37);
      mintExchange(b);
    });
  function financial(b){
    exchangeBlock(b);
    site(b,"financial-northeast","陆家嘴北街 · 弧冠商务楼",-1138,-1652,"圆角双塔、退台商业与一座细长办公室共同衬托上海中心，形成由北向南升高的天际线",function(b){
      paving(b,"office-court",0,0,408,357);b.cylinder("east-oval-office",132,72,7,38,144,57,"teal",{material:1,wx:4.2,wy:4.0,parameter:.86});b.cylinder("east-oval-crown",132,145,7,33,2,49,"ivory");
      volume(b,"west-folded-office",-126,-2,73,132,.36,137,"silver",{yaw:-.08});volume(b,"west-top-wing",-115,-14,47,107,137.36,41,"blue",{yaw:-.08});volume(b,"north-midrise",2,-110,111,61,.36,83,"ivory");volume(b,"north-setback",17,-120,77,39,83.36,27,"stone");
      volume(b,"south-retail-step",-12,124,290,54,.36,16,"ivory");volume(b,"south-upper-step",-18,121,246,43,16.36,12,"glass");roofPlant(b,"south-garden",-4,120,28.8,125,27);storefront(b,"retail-entry",-12,152,71,"RIVERSIDE MALL","gold");
      roofService(b,"north-services",20,-120,111,[11,9]);plant(b,"lunch-tree",-13,19,11.4,5.9,5.2,-.6);plant(b,"entry-oak",50,69,10.1,5.1,4.4,.5,"green");bench(b,"lunch-seat",-14,37,0);b.light("retail-wash",-60,5,153,"warm",33);
    });
    site(b,"financial-trio-infill-west","三件套西侧 · 地标尺度过渡",-1639,-1122,"弧形银行与带翼酒店在超高层脚下形成街墙，低矮街角广场留出三座地标的视线",function(b){
      paving(b,"block-court",0,0,172,417);b.cylinder("bank-ellipse",-12,44,-94,53,87,75,"silver",{material:1,wx:5.2,wy:4.2});volume(b,"bank-roof-wing",-12,-94,51,97,87.6,16,"gold");
      b.cylinder("bank-ground-plinth",-12,.43,-94,53,.14,75,"stone");b.part("bank-roof-transfer",-12,87.55,-94,51,.1,97,"silver");
      volume(b,"hotel-east-wing",37,125,54,101,.36,123,"ivory");volume(b,"hotel-west-wing",-33,106,53,72,.36,92,"glass");b.part("hotel-roof-link",1,91,106,44,2.8,22,"silver");
      volume(b,"coffee-pavilion",-33,34,49,27,.36,8,"brick");storefront(b,"coffee",-33,48,45,"COFFEE","gold");roofService(b,"hotel-services",35,139,124,[8,10]);roofPlant(b,"bank-roof",-8,-109,104.2,40,58);plant(b,"street-ash",-55,9,10.9,5.4,5.1,.6);bench(b,"coffee-seat",-31,57,0);
    });
    site(b,"financial-trio-infill-east","环球金融中心东侧 · 双折办公楼",-963,-1203,"两段不同转角的办公翼绕开地标广场，沿东大道布置早餐店与入口雨棚",function(b){
      paving(b,"court",0,0,91,302);volume(b,"north-office",-5,-74,55,126,.36,129,"blue",{yaw:.04});volume(b,"south-office",1,63,61,85,.36,74,"silver",{yaw:-.05});
      volume(b,"south-top-step",-11,59,37,72,74.36,24,"glass");cornice(b,"north-roof",-5,-74,58,129,130);b.part("entry-canopy",30,6.1,4,19,.4,47,"gold");storefront(b,"breakfast",1,106,54,"BREAKFAST","teal");roofService(b,"north-mechanical",-6,-96,130.3,[9,8]);roofPlant(b,"south-terrace",18,72,99.3,12,40);plant(b,"entry-birch",26,29,8.1,3.8,4.1,.3);
    });
    site(b,"financial-southwest","陆家嘴南街 · 城市酒店与住宅",-1575,-376,"三栋不同高度的城市酒店和住宅围住小公园，路边有落客雨棚、便利店与理发店",function(b){
      paving(b,"urban-block",0,0,263,420);volume(b,"west-residential",-78,-21,44,197,.36,88,"ivory");volume(b,"north-residential",20,-157,139,38,.36,69,"stone");volume(b,"east-hotel-base",72,51,63,125,.36,132,"glass");volume(b,"east-hotel-top",65,34,47,91,132.36,38,"silver");
      balconies(b,"home-galleries",-78,77.5,6.1,[-12,12],[9,20,31,42,53,64,75,86],1);balconies(b,"north-home-front",20,-138,6.5,[-47,-24,0,23,47],[8,19,30,41,52,63],1);
      volume(b,"south-retail",4,155,149,32,.36,8,"brick");storefront(b,"barber",-26,172,35,"BARBER","teal");storefront(b,"mart",35,172,41,"DAILY","gold");b.part("hotel-awning",56,6,-24,84,.6,23,"gold");roofService(b,"hotel-services",64,36,171,[10,8]);
      b.part("garden-lawn",-6,.42,20,73,.12,119,"green",{material:7});plant(b,"garden-elm",-10,-17,12.2,6.1,5.6,-.7);plant(b,"garden-camphor",10,62,10.9,5.6,6.0,.5);bench(b,"park-seat",-21,45,0);bin(b,"park-bin",-32,45);
    });
    site(b,"financial-southeast","陆家嘴南街 · 步行商业城",-1144,-360,"退台商场、波浪塔冠办公室与社区公寓之间的公共街可以飞穿；裙房连通而不封闭庭院",function(b){
      paving(b,"shopping-court",0,0,365,413);volume(b,"west-retail",-94,-64,80,175,.36,21,"stone");volume(b,"south-retail",-3,133,261,44,.36,17,"ivory");volume(b,"east-office",114,-80,49,114,.36,185,"blue");
      b.loft("office-wave-crown",[{y:185.36,points:G.roundedRectangle(24.5,57,6).map(function(p){return [p[0]+114,p[1]-80];})},{y:207,points:G.roundedRectangle(19,43,5).map(function(p){return [p[0]+118,p[1]-88];})}],"silver",{material:1,wx:3.4,wy:4.1});
      volume(b,"north-apartment",-30,-161,127,37,.36,75,"ivory");balconies(b,"north-balconies",-30,-142.5,6.6,[-40,-20,0,20,40],[9,20,31,42,53,64,73],1);roofPlant(b,"retail-green-roof",-94,-68,22.1,57,131);roofService(b,"apartment-services",-32,-167,76.2,[8,7]);
      storefront(b,"cinema",-21,156,83,"CINEMA","violet");storefront(b,"south-dining",78,156,49,"NOODLES","gold");
      // The plaza stair meets the plaza before reaching the south frontage walk.
      for(var i=0;i<7;i++){
        var top=.36+(i+1)*.16,edge=34.45-i*.41,back=20;
        b.part("public-stair-"+i,-91,(top+.36)/2,(edge+back)/2,49-i*.16,top-.36,edge-back,i%2?"silver":"stone");
      }
      plant(b,"plaza-tree",12,9,12.4,6.3,5.7,.4);bench(b,"plaza-seat",12,28,0);
    });
    site(b,"financial-west-residential","西城过渡 · 密度较低的住区",-1965,-1604,"三栋不同年代的住宅与口袋绿地在金融大道和公园之间过渡，高层体量向公园一侧下降",function(b){
      paving(b,"housing-ground",0,0,255,610);volume(b,"north-slab",33,-210,67,147,.36,91,"stone");volume(b,"middle-L-main",-45,0,69,163,.36,62,"ivory");volume(b,"middle-L-foot",19,68,74,35,.36,62,"ivory");volume(b,"south-house",34,214,101,59,.36,46,"brick");
      balconies(b,"north-balconies",33,-136.5,6.8,[-21,0,21],[9,22,35,48,61,74,87],1);balconies(b,"south-balconies",34,243.5,6.6,[-34,-11,11,34],[8,18,28,38],1);pitchedRoof(b,"south-roof",34,214,106,63,47.2,5.3,"roof");roofService(b,"north-services",33,-238,92.1,[9,8]);roofPlant(b,"L-roof-bed",15,68,63,53,24);
      plant(b,"community-plane",36,-57,11.8,6.3,5.4,.7);plant(b,"community-ginkgo",-24,174,12.4,5.2,5.8,-.4,"gold");bench(b,"community-seat",49,-36,0);storefront(b,"community-cafe",22,86,42,"NEIGHBOURS","gold");
    });
    site(b,"financial-west-warehouses","西城厂房改造街区",-1988,-1010,"锯齿采光厂房改作书店、工作室和展厅，旧砖墙与新玻璃办公翼形成清晰的街道层次",function(b){
      paving(b,"creative-ground",0,0,268,462);volume(b,"north-warehouse",-19,-110,155,109,.36,19,"brick",{wx:8,wy:5.4});volume(b,"east-studio",75,44,49,125,.36,64,"glass");volume(b,"south-gallery",-20,163,167,48,.36,13,"ivory",{wx:8,wy:5.4});
      [-165,-127,-89,-51].forEach(function(z,i){b.part("sawtooth-roof-"+i,-19,22,z,162,.45,32,"roof",{pitch:.18});b.part("sawtooth-glazing-"+i,-19,21,z+15,153,3,.35,"warm",{material:10,wx:8,wy:2.4});});
      shell(b,"open-reading-hall",-40,35,97,79,8.2,11);[-71,-47,-23].forEach(function(x,i){b.part("reading-shelf-"+i,x,2.1,24,1.2,3.5,20,"warm",{material:5,glyph:"|"});});b.text("studio-title","ART / BOOKS",-40,7.2,76,"warm",2.6);storefront(b,"gallery",-20,188,62,"CITY GALLERY","teal");
      plant(b,"yard-plane",-73,102,12.9,6.6,5.9,-.6);bench(b,"creative-seat",-41,103,0);b.light("reading-light",-40,6,39,"warm",32);roofService(b,"studio-roof",75,42,65,[9,8]);
    });
    site(b,"financial-river-homes","西岸滨江 · 住宅与公共泳池",-1460,278,"逐段错开的滨江住宅、公共泳池和社区图书馆，向东方明珠与沿河步道留出观景空隙",function(b){
      paving(b,"riverside-community",0,0,452,507);volume(b,"northwest-home",-132,-116,52,148,.36,117,"ivory");volume(b,"northwest-upper",-139,-136,36,101,117.36,21,"silver");volume(b,"northeast-home",110,-135,65,120,.36,96,"stone");volume(b,"southwest-home",-130,89,71,103,.36,72,"silver");volume(b,"southeast-home",132,147,62,92,.36,64,"ivory");
      riverTerraceTower(b);
      balconies(b,"northwest-front",-132,-42,7.2,[-16,16],[10,24,38,52,66,80,94,108],1);balconies(b,"northeast-front",110,-75,7.4,[-21,0,21],[8,20,32,44,56,68,80,92],1);balconies(b,"southwest-front",-130,140.5,7.3,[-24,0,24],[8,20,32,44,56,68],1);
      volume(b,"library-wing",20,-37,119,43,.36,13,"brick");b.part("library-broad-roof",20,14.4,-37,128,.6,54,"gold");storefront(b,"library-entry",20,-14,48,"LIBRARY","gold");b.part("outdoor-swim-pool",22,.55,95,58,.15,27,"water",{material:3,solid:false});paving(b,"pool-deck",22,96,78,45,"ivory");b.part("swim-water-surface",22,.57,95,58,.17,27,"water",{material:3,solid:false});
      roofService(b,"northwest-roof",-140,-136,139,[8,10]);plant(b,"river-plane",-10,193,14.1,7,6.8,.8);plant(b,"pool-palm",62,76,10.8,4.7,4.9,-.4);bench(b,"library-seat",18,5,0);bin(b,"pool-bin",58,118);
    });
    site(b,"financial-river-infill","东方明珠西侧 · 连续街墙",-1094,120,"两座弧形办公楼与一栋阶梯公寓把塔群和沿江商业连接起来，屋顶设备与露台明确可见",function(b){
      paving(b,"block-court",0,0,322,651);b.cylinder("north-round-office",-62,63,-210,46,125,62,"blue",{parameter:.91,material:1,wx:4.2,wy:4.1});b.cylinder("south-elliptic-office",46,76,46,42,152,84,"silver",{material:1,wx:3.8,wy:4.0});
      volume(b,"south-apartment-low",-74,235,88,84,.36,45,"ivory");volume(b,"south-apartment-mid",-93,221,49,58,45.36,24,"stone");volume(b,"south-apartment-top",-100,214,33,43,69.36,19,"silver");balconies(b,"terrace-home",-74,277,6.9,[-28,-9,9,28],[8,18,28,38],1);
      volume(b,"north-podium",1,-105,223,49,.36,11,"stone");storefront(b,"office-dining",1,-79,89,"RIVER FOOD HALL","gold");roofPlant(b,"terrace-bed",-40,228,45.9,17,48);roofService(b,"top-services",-100,214,89,[7,8]);plant(b,"lunch-tree",-37,2,11.9,5.6,6.1,-.6);bench(b,"lunch-seat",-31,21,0);
    });
    site(b,"financial-street-life","金融区公共交通与街具",0,0,"公交候车亭、快递柜、共享单车停车架、地下入口与路面井盖对应通勤活动",function(b){
      // Let the through walk support the roof. The old boarding slabs
      // protruded 1.5 m onto the outermost traffic lane.
      busStop(b,"financial-stop",-875,-825,0,"LUJIAZUI / 8",false);
      paving(b,"financial-wait",-872.3,-826,6.6,20);bin(b,"stop-bin",-870,-818);
      b.part("parcel-lockers",-970,.99,-687,7.2,1.9,.8,"gold",{material:5,glyph:"=",wx:.8,wy:.5});b.part("metro-entry-sign",-1276,4.2,-694,6,1.3,.3,"red",{material:8,glyph:"M",emission:.2});b.part("metro-entry-stairs",-1276,.25,-674,14,.5,29,"ink",{material:2,wx:1.8,wy:.8});b.part("metro-entry-canopy",-1276,4,-674,18,.4,32,"silver");
      [-1035,-1027,-1019,-1011].forEach(function(x,i){b.beam("cycle-rack-"+i,[x,.45,-692],[x,1.1,-692],.12,"silver");});
      var south=Streets.ROADS.find(r=>r.id==="financial-south"),path=Streets.segments(south);
      [-1189,-1512,-963].forEach(function(x,i){
        var seg=path.segments.find(s=>s.a[0]<=x&&s.b[0]>x);
        var p=Streets.sample(south,seg.start+seg.length*(x-seg.a[0])/seg.delta[0],-9.86);
        b.cylinder("street-drain-"+i,p.x,p.y+.204,p.z,.55,.032,.55,"silver",
          {material:5,glyph:"+",yaw:p.yaw,pitch:p.pitch,solid:false});
      });
    },"street-furniture");
  }
  function arcade(b,id,x,z,width,height,pillarX){b.part(id+"-ceiling",x,height,z,width,.4,6.3,"ivory");pillarX.forEach(function(px,i){b.cylinder(id+"-column-"+i,x+px,height/2+.36,z+2.8,.26,height-.36,.26,"ivory");});}
  function oldtown(b){
    site(b,"oldtown-north-corner","骑楼北街 · 钟楼书铺",-628,1293,"西式钟楼、转角书铺与退台旧公寓沿骑楼北街组成第一处老城街角",function(b){
      paving(b,"courtyard",0,0,157,129);volume(b,"bookstore-body",28,-19,62,42,4.5,15,"ivory",{wx:3.9,wy:3.7});volume(b,"west-residence",-45,10,49,91,.36,24,"brick");volume(b,"clock-tower",25,-38,19,19,19.5,19,"stone");
      arcade(b,"bookstore-arcade",28,4,68,4.5,[-28,-9,11,30]);storefront(b,"books",25,1,42,"OLD BOOKS","teal");pitchedRoof(b,"west-roof",-45,10,54,95,25,5.7,"roof");b.cylinder("clock-face",25,31.8,-28.4,2.6,.20,2.6,"ivory",{pitch:Math.PI/2,material:5,glyph:"+",solid:false});b.cylinder("clock-crown",25,41,-38,12,5,12,"roof",{parameter:.12});
      b.part("bookstore-support-floor",28,4.34,-19,62,.32,42,"stone");b.part("bookstore-rear-ground-wall",28,2.43,-40,62,4.14,.5,"brick");[-2,58].forEach(function(x,i){[-34,-15,0].forEach(function(z,j){b.cylinder("bookstore-ground-pier-"+i+"-"+j,x,2.43,z,.25,4.14,.25,"ivory");});});
      balconies(b,"west-balcony",-45,55.5,7,[-14,14],[8,15,22],1);b.part("bookstore-upper-balcony",29,12,6,56,.2,3.7,"stone");b.part("bookstore-upper-rail",29,12.6,7.8,56,1,.12,"silver",{material:5,glyph:"|"});ac(b,"bookshop-ac",44,17,3,0);plant(b,"corner-banyan",-5,45,9.9,6.4,5.3,1.1);bench(b,"old-town-seat",13,44,0);
    });
    site(b,"oldtown-market-arcade","骑楼中街 · 鲜货与面馆",-469,1439,"侧向骑廊让行人沿店面通行，面馆、五金铺和菜档各有不同的屋檐、窗台与晾衣细节",function(b){
      paving(b,"street-edge",0,0,75,210);volume(b,"north-noodle-house",3,-70,43,54,.36,14,"ivory");volume(b,"south-hardware-house",7,50,51,85,.36,19,"brick");volume(b,"back-live-wing",29,-13,24,40,.36,23,"stone");
      b.part("west-arcade-ceiling",-28,4.3,-8,13,.4,197,"ivory");[-96,-70,-39,-7,22,56,82].forEach(function(z,i){b.cylinder("west-arcade-column-"+i,-34,2.3,z,.25,3.9,.25,"ivory");});
      b.part("noodle-west-front",-19,2.4,-68,.24,4,42,"warm",{material:10,wx:4.4,wy:3.8});b.part("hardware-west-front",-19,2.4,49,.24,4,66,"warm",{material:10,wx:4.8,wy:3.9});b.part("west-shop-sign",-20,5.4,-62,.25,1.5,35,"gold",{material:5,glyph:"=",emission:.16});
      b.part("market-stall-counter",-30,1.18,8,3.3,1.64,9,"ivory");b.part("vegetables",-30,2.12,8,2.8,.24,8,"green",{material:4,solid:false});b.part("market-fabric-awning",-30,3.7,8,5.8,.15,11,"red");
      pitchedRoof(b,"noodle-roof",3,-70,48,60,14.8,4.8,"roof");pitchedRoof(b,"hardware-roof",7,50,55,91,19.8,5.4,"roof");balconies(b,"hardware-balconies",7,92.5,6.5,[-15,15],[8,15],1);ac(b,"noodle-ac",-18,9,-52,-Math.PI/2);ac(b,"hardware-ac",-19,13,78,-Math.PI/2);b.part("kitchen-chimney",17,17.4,-64,1.4,6,1.4,"brick");
      b.part("drying-line",26,26.3,-13,17,.12,.12,"silver");b.part("drying-shirt",22,25.5,-13,1.7,1.2,.06,"white",{solid:false});bin(b,"market-bin",-29,107);b.light("market-lamp",-31,3.6,28,"warm",21);
    },"market");
    site(b,"oldtown-west-north","骑楼西街 · 红砖院子",-1286,1324,"砖厂宿舍、坡顶小楼与沿北街的修车铺围合大树院子",function(b){
      paving(b,"brick-court",0,0,303,206);volume(b,"north-brick-row",-10,-57,227,33,.36,17,"brick");volume(b,"west-residence",-112,11,29,102,.36,23,"ivory");volume(b,"east-workshop",92,24,64,87,.36,11,"stone");
      pitchedRoof(b,"brick-row-roof",-10,-57,234,39,17.8,4.9,"roof");pitchedRoof(b,"west-home-roof",-112,11,33,108,23.7,4.2,"brick");b.part("workshop-shutter",92,4.6,68,47,7.5,.16,"silver",{material:5,glyph:"=",solid:false});b.text("repair-sign","CYCLE REPAIR",93,9.3,68,"warm",1.6);storefront(b,"north-grocer",-61,-39,38,"GROCER","gold");
      balconies(b,"brick-row-home",-10,-40.5,6.6,[-79,-52,-25,2,29,56,83],[7,13.7],1);roofService(b,"workshop-services",95,35,12,[6,8]);plant(b,"yard-banyan",-31,27,12.8,8.9,7.5,1.4);bench(b,"neighbour-seat",-26,46,0);bin(b,"recycling-bin",57,59);
    });
    site(b,"oldtown-central-north","骑楼北街 · 花窗茶楼",-802,1318,"花窗茶楼、转角客栈与两层老住宅在公交步行道旁形成细密街墙",function(b){
      paving(b,"tea-court",0,0,301,199);volume(b,"tea-main",26,-46,101,52,.36,19,"ivory");volume(b,"tea-rear-wing",64,7,39,61,.36,19,"ivory");volume(b,"west-guesthouse",-98,2,47,103,.36,31,"brick");volume(b,"south-home",-21,64,87,37,.36,14,"stone");
      arcade(b,"tea-front",26,-13,108,4.4,[-48,-25,0,25,48]);storefront(b,"teahouse",23,-17,69,"YUM CHA","gold");pitchedRoof(b,"tea-roof",26,-46,108,58,20.1,6.1,"roof");pitchedRoof(b,"guesthouse-roof",-98,2,53,110,32.1,6.4,"roof");
      balconies(b,"guesthouse-balconies",-98,53.5,6.1,[-13,13],[8,16,24],1);b.part("tea-window-screen",26,13,-18,68,6,.2,"gold",{material:5,glyph:"+",wx:1.8,wy:1.8});ac(b,"guest-ac",-81,26,54,0);plant(b,"tea-court-tree",-32,22,9.4,5.6,5.1,-.7);bench(b,"tea-seat",-30,37,0);
    });
    site(b,"oldtown-east-north","老城北街 · 曲尺住宅",-337,1322,"曲尺公寓、坡顶小学旧楼与一排沿街杂货共同形成混合社区",function(b){
      paving(b,"community-ground",0,0,317,206);
      // Retain the housing wing and its east wall, but actually set back the
      // west front into the parcel for the slanted approach to the noodle lane.
      // Heights, courtyard boundary and the upper service line are unchanged.
      var clippedHome=[[-99,-53.5],[-61,-53.5],[-61,71.5],[-99,71.5],[-99,62],
        [-93.65,50],[-93.55,37],[-99,25]];
      b.loft("west-home",[{y:.36,points:clippedHome},{y:35.36,points:clippedHome}],"ivory",
        {material:1,wx:3.7,wy:3.3,trim:"ivory",emission:.12});
      volume(b,"north-home",-26,-64,186,35,.36,35,"stone");volume(b,"east-old-school",111,-6,54,96,.36,23,"brick");volume(b,"south-shops",16,69,141,31,.36,8,"ivory");
      balconies(b,"north-balcony",-26,-46.5,7,[-61,-30,1,32,63],[8,17,26,33],1);pitchedRoof(b,"old-school-roof",111,-6,60,101,24,7,"roof");storefront(b,"fruit-shop",-20,86,48,"FRUIT","gold");storefront(b,"tailor",53,86,33,"TAILOR","teal");roofService(b,"north-home-roof",17,-64,36.2,[7,6]);
      plant(b,"courtyard-camphor",14,-4,13.1,6.6,6.2,.8);b.part("play-court",26,.43,20,49,.12,44,"green",{material:7});bench(b,"residents-seat",-40,45,0);bin(b,"court-bin",-54,43);
    });
    site(b,"oldtown-river-east","东侧骑楼 · 花窗客栈",96,1324,"弧形转角的客栈、面向河岸的旧住宅与沿街餐馆，为滨江绿道提供日常活动",function(b){
      paving(b,"river-block",0,0,360,205);b.cylinder("corner-inn",111,20,-31,34,39,50,"ivory",{material:1,wx:4.2,wy:3.7});volume(b,"inn-side-wing",48,-49,77,45,.36,27,"stone");volume(b,"west-home",-115,-17,53,121,.36,21,"brick");volume(b,"south-restaurant",-11,62,112,39,.36,11,"ivory");
      pitchedRoof(b,"west-old-roof",-115,-17,58,127,22,5.7,"roof");pitchedRoof(b,"restaurant-roof",-11,62,119,43,12.1,4.4,"roof");balconies(b,"old-house-balconies",-115,43.5,6.6,[-15,15],[7,14],1);storefront(b,"restaurant",-12,83,76,"DIM SUM","gold");b.part("inn-entry-arch",109,5.3,23,16,3,1,"gold");
      plant(b,"river-court-willow",-27,-2,11.5,7.1,5.6,1.1);bench(b,"inn-court-seat",-28,22,0);roofPlant(b,"inn-roof-bed",48,-49,28.1,54,27);ac(b,"restaurant-ac",37,7.9,83,0);
    });
    site(b,"oldtown-west-middle","老城西街 · 里巷住居",-1290,1741,"两条高低不同的里巷住宅、坡屋顶与拱廊围住带晾晒、花盆和石凳的生活院落",function(b){
      arcadeYard(b,"laneway-ground",320,409);volume(b,"north-long-home",-4,-155,223,41,.36,29,"ivory");volume(b,"west-home",-126,-14,34,177,.36,20,"brick");volume(b,"east-home",110,10,45,155,.36,33,"stone");volume(b,"south-home",8,150,209,47,.36,25,"ivory");
      pitchedRoof(b,"north-home-roof",-4,-155,229,47,30.1,5.8,"roof");pitchedRoof(b,"south-home-roof",8,150,216,53,26,4.9,"roof");balconies(b,"north-home-gallery",-4,-134.5,6.7,[-80,-54,-28,-2,24,50,76],[8,17,26],1);balconies(b,"south-home-gallery",8,173.5,6.7,[-70,-42,-14,14,42,70],[7,15,23],1);
      shell(b,"neighbourhood-hall",-15,19,98,62,7.3,10);b.text("community-title","COMMUNITY",-15,6.5,51,"warm",2);plant(b,"old-camphor",-46,94,13.5,8.1,6.8,1.4);bench(b,"community-seat",-25,110,0);roofService(b,"east-services",112,5,34,[7,10]);b.part("hall-noticeboard",37,1.7,57,4.5,2.5,.18,"teal",{material:5,glyph:"=",solid:false});
    });
    site(b,"oldtown-market-middle","老城菜市 · 榕树广场",-814,1744,"有顶菜市、低层转角餐馆与错台旧公寓围合榕树广场，沿中街保留连续骑楼通道",function(b){
      arcadeYard(b,"market-square",335,408);volume(b,"east-terraced-home",119,-13,45,186,.36,38,"ivory");volume(b,"east-terraced-upper",112,-46,31,103,38.36,14,"stone");volume(b,"south-restaurant",-51,148,148,44,.36,14,"brick");
      pitchedRoof(b,"south-eating-roof",-51,148,154,50,14.9,5,"roof");storefront(b,"restaurant",-51,172,82,"NIGHT KITCHEN","gold");balconies(b,"east-home-gallery",119,80,6.6,[-13,13],[8,18,28,37],1);roofPlant(b,"terraced-home-garden",126,29,39,13,58);
      plant(b,"square-banyan",-13,58,14.8,10.1,8.6,1.5);bench(b,"square-seat-east",-1.7,62,Math.PI/2);bench(b,"square-seat-south",-15,64.3,0);bin(b,"market-bin",23,48);
    },"market");
    site(b,"oldtown-east-middle","旧城东街 · 红砖混合住区",-338,1744,"T形公寓、底层幼儿活动空间和两栋坡顶老楼形成院落，屋顶晾衣与空调表现日常生活",function(b){
      arcadeYard(b,"housing-court",324,410);volume(b,"T-main",-19,-75,192,43,.36,43,"stone");volume(b,"T-stem",-8,12,42,132,.36,43,"ivory");volume(b,"west-old-house",-128,97,38,132,.36,18,"brick");volume(b,"east-old-house",120,89,49,157,.36,25,"ivory");
      balconies(b,"T-front-balconies",-19,-53.5,7.5,[-69,-41,-13,15,43,71],[8,19,30,41],1);pitchedRoof(b,"west-old-roof",-128,97,43,137,19,5.3,"roof");pitchedRoof(b,"east-old-roof",120,89,55,164,26.1,5.9,"roof");volume(b,"kids-club",28,158,103,31,.36,7,"gold");storefront(b,"kids-club-front",28,175,64,"KIDS CLUB","teal");
      roofService(b,"T-services",-33,-75,44.1,[8,7]);b.part("roof-drying-bar",19,46.1,-75,24,.13,.13,"silver");b.part("hanging-quilt",17,44.9,-75,3.4,2.1,.08,"pink",{solid:false});plant(b,"community-plane",-71,29,10.8,6.3,5.7,-.8);bench(b,"kids-parent-seat",27,129,0);
    });
    site(b,"oldtown-southwest","骑楼南街 · 小学与住宅",-1289,2034,"小学教学楼、开放操场与旧住宅并置，校园大门面向南街而不占用道路",function(b){
      arcadeYard(b,"school-ground",318,189);volume(b,"teaching-north",-10,-59,203,35,.36,21,"ivory");volume(b,"teaching-east",99,-7,32,89,.36,21,"stone");b.part("school-awning",-7,5.2,-38,180,.4,5.2,"gold");
      b.part("play-court",-34,.45,16,132,.15,62,"teal",{material:7});b.part("court-central-line",-34,.55,16,.14,.03,59,"ivory",{solid:false});b.cylinder("flag-pole",72,6,59,.09,11,.09,"silver");b.part("school-flag",73.9,10.5,59,3.8,1.9,.08,"red",{solid:false});
      volume(b,"west-old-residence",-126,-1,30,110,.36,29,"brick");pitchedRoof(b,"west-house-roof",-126,-1,35,116,30,5,"roof");b.part("school-gate-west",-30,2.8,76,2,5,2,"stone");b.part("school-gate-east",24,2.8,76,2,5,2,"stone");b.text("school-title","RIVERSIDE SCHOOL",-3,5.5,77,"warm",1.7);plant(b,"school-elm",82,49,9.2,4.8,4.4,.3);bin(b,"school-bin",34,66);
    },"school");
    site(b,"oldtown-south-centre","骑楼南街 · 双院住居",-812,2037,"两座错台住居和中部开放小巷衔接菜市场与南街，前院有修补铺与共享花坛",function(b){
      arcadeYard(b,"housing-court",339,192);volume(b,"west-long-home",-83,-4,71,137,.36,38,"ivory");volume(b,"east-long-home",94,-7,68,142,.36,49,"stone");volume(b,"west-upper-wing",-94,-16,45,86,38.36,14,"brick");volume(b,"east-upper-wing",102,-36,41,78,49.36,17,"silver");
      balconies(b,"west-front",-83,64.5,7.3,[-23,0,23],[8,18,28,37],1);balconies(b,"east-front",94,64,7.1,[-22,0,22],[8,19,30,41],1);storefront(b,"repair",-83,65,51,"REPAIR","gold");storefront(b,"flowers",94,65,46,"FLOWERS","teal");roofPlant(b,"west-terrace",-57,18,39,12,50);roofService(b,"east-top-roof",101,-36,67.1,[7,8]);
      plant(b,"central-magnolia",-1,-27,11.4,5.9,5.5,-.4);bench(b,"yard-seat",-1,24,0);bin(b,"yard-bin",14,28);b.part("shared-flowerbed",-4,58/100,49,47,.5,14,"stone");b.part("flowers",-4,.9,49,44,.22,11,"pink",{material:4,solid:false});
    });
    site(b,"oldtown-southeast","老城南侧 · 斜角公寓与诊所",-327,2038,"折角公寓、老居民楼和底层社区诊所组合，街角雨棚与候诊庭院有清楚的入口",function(b){
      arcadeYard(b,"clinic-block",316,196);volume(b,"north-apartment",-38,-54,169,39,.36,61,"ivory",{yaw:.025});volume(b,"west-apartment",-106,19,39,85,.36,45,"stone");volume(b,"east-old-home",106,-4,47,126,.36,32,"brick");shell(b,"clinic",4,42,100,50,7.6,8);
      b.part("clinic-canopy",4,5.2,73,111,.4,18,"gold");b.text("clinic-title","CLINIC",4,6.4,76,"warm",2);balconies(b,"north-front",-38,-34.5,7.4,[-54,-27,0,27,54],[9,21,33,45,57],1);pitchedRoof(b,"old-home-roof",106,-4,52,132,33,5.4,"roof");roofService(b,"north-roof",-23,-54,62.1,[8,9]);b.light("clinic-light",4,5,39,"warm",26);plant(b,"clinic-oak",-65,48,10.1,5.2,4.8,.6);bench(b,"waiting-seat",-38,73,0);
    },"health");
    site(b,"oldtown-east-south","老城东街 · 院落公寓与小剧场",100,1900,"开放院落、转角小剧场和高低错开的住居连接老城与南岸生活街",function(b){
      arcadeYard(b,"north-courtyard",359,271,-95);paving(b,"south-courtyard",0,134,359,144);volume(b,"north-home",-39,-161,157,47,.36,44,"ivory");volume(b,"east-home",125,-49,39,120,.36,55,"stone");volume(b,"south-home",5,184,206,39,.36,34,"brick");
      balconies(b,"north-home-balconies",-39,-137.5,6.9,[-50,-25,0,25,50],[8,18,28,38],1);balconies(b,"south-home-balconies",5,203.5,6.8,[-71,-43,-15,13,41,69],[7,16,25,33],1);volume(b,"little-theatre",-76,-33,107,116,.36,23,"ivory",{wx:9,wy:6});b.loft("theatre-fold-roof",[{y:23.36,points:[[-130,-91],[-22,-91],[-22,25],[-130,25]]},{y:37,points:[[-113,-76],[-40,-76],[-33,8],[-122,8]]}],"gold");
      storefront(b,"theatre-entry",-76,26,64,"THEATRE","violet");roofService(b,"east-services",126,-26,56.1,[7,10]);plant(b,"court-elm",24,-23,13.1,7.2,6.4,-.9);bench(b,"theatre-seat",-49,35,0);bin(b,"theatre-bin",-34,32);
    });
  }
  // Walking poses use the player camera (-Z). The two clerks and display
  // faces use local +Z, like the character and lettering builders.
  const WAIT_HALL=(()=>{
    const point=(x,z,yaw=0,y=.36)=>Object.freeze({x,y,z,yaw});
    const outside=point(1122,-1950,Math.PI),entry=point(1122,-1945.5,Math.PI),exit=point(1130,-1945.5);
    const ticket=point(1120,-1941,-Math.PI/2),a=point(1116.85,-1935.5,-Math.PI/2);
    const b=point(1128.5,-1933.7,Math.PI),read=point(1122,-1931.8,Math.PI);
    const kiosk=point(1118.96,ticket.z,Math.PI/2,1.48),board=point(read.x,-1928.8,Math.PI,2.34);
    // Camera sweeps stop short of a solid end face. Target the free air
    // immediately in front of the slot and sign for interaction checks.
    const kioskReach=point(kiosk.x+.45,kiosk.z,kiosk.yaw,kiosk.y);
    const boardReach=point(board.x,board.z-.45,board.yaw,board.y);
    return Object.freeze({
      bounds:Object.freeze({left:1110,right:1134,north:entry.z,south:-1928.5}),
      outside,entry,exit,ticket,a,b,read,
      kiosk,board,kioskReach,boardReach,
      runner:point(1416.22,-1963.72,Math.PI),athlete:point(1416.22,-1962.46,Math.PI,.41),
      post:point(1424.8,-1964.26),postReach:point(1424.8,-1964.88,0,1.64),
      clerkA:point(1114.45,a.z,Math.PI/2),clerkB:point(b.x,-1931.3,Math.PI),
      route:Object.freeze([outside,entry,ticket,a,b,point(1123.7,-1934.2),read,
        point(1123.7,-1934.2),point(exit.x,-1937),exit,point(exit.x,outside.z)])
    });
  })();
  function waitingHall(b){
    const {bounds:r,entry,exit,kiosk,board,clerkA,clerkB}=WAIT_HALL;
    const ox=b.current.x,oz=b.current.z;
    const part=(id,x,y,z,w,h,d,t,opt)=>b.part("wait-"+id,x-ox,y,z-oz,w,h,d,t,opt);
    const text=(id,s,x,y,z,t,size,yaw)=>b.text("wait-"+id,s,x-ox,y,z-oz,t,size,{yaw});
    const enamel={material:21},paint={material:23,solid:false},lit={material:6,emission:.52,solid:false};
    const milk=[.80,.85,.76],ink=[.074,.157,.194],mint=[.26,.76,.66],orange=[.99,.53,.24];
    // The same roof, footprint and 4.4 m window courses. Only the front
    // 17 m of the central bay loses its solid first storey. The court is
    // the load-bearing floor through both doorways, even under the mats.
    const face={wx:5.6,wy:4.4};
    volume(b,"north-outpatient",-18,-101,339,53,4.76,19.6,"ivory",face);
    const wing=(id,l,h,n)=>volume(b,"outpatient-"+id,(l+h)/2-ox,(n-1892.5)/2-oz,
      h-l,-1892.5-n,.36,4.4,"ivory",face);
    wing("west",952.5,r.left,r.north);
    wing("east",r.right,1291.5,r.north);
    wing("rear",r.left,r.right,r.south);
    part("tiles",1122,.364,-1937,23.98,.008,16.95,milk,{material:24,wx:.75,wy:.75,solid:false});
    part("lining",1122,2.56,-1928.55,24,4.4,.10,milk,enamel);
    for(const x of [r.left,r.right])part("side-"+x,x,2.56,-1937,.12,4.4,17,milk,enamel);
    part("ceiling",1122,4.71,-1937,24,.10,17,"ivory",enamel);
    part("beam",1122,4.08,-1945.32,24,1.36,.36,ink,enamel);
    for(const [lo,hi] of [[r.left,entry.x-2],[entry.x+2,exit.x-1.6],[exit.x+1.6,r.right]]){
      part("pane-"+lo,(lo+hi)/2,2.14,-1945.35,hi-lo,2.52,.12,"blue",{material:16});
      part("plinth-"+lo,(lo+hi)/2,.62,-1945.35,hi-lo,.52,.30,"teal",enamel);
      part("frit-"+lo,(lo+hi)/2,1.61,-1945.35,hi-lo,.12,.14,mint,paint);
    }
    for(const [door,half,label,accent] of [[entry,2,"HALL",mint],[exit,1.6,"OUT",orange]]){
      const x=door.x;
      for(const s of [-1,1])part(label+"-jamb-"+s,x+s*(half+.07),1.88,-1945.30,.14,3.04,.40,ink,enamel);
      part(label+"-glow",x,3.43,-1945.31,half*2,.07,.43,accent,lit);
      part(label+"-mat",x,.376,-1944.62,half*2-.12,.016,1.46,ink,{material:13,solid:false});
      text(label,label,x,4.06,-1945.56,accent,.46,Math.PI);
    }
    text("leave","OUT",exit.x,4,-1945.06,orange,.39,0);
    for(const x of [1117,1127]){
      part("diffuser-"+x,x,4.58,-1937,.66,.16,12.6,milk,lit);
      b.light("wait-lamp-"+x,x-ox,4.41,-1937-oz,x<1122?mint:"warm",10,{emission:.78});
    }
    // The short ends close off the staff pockets. The paper tray is to
    // one side so the actor and the hand-over area stay in the sightline.
    function windowBay(id,clerk,depth,extra,accent){
      const {x,z,yaw}=clerk,c=Math.cos(yaw),s=Math.sin(yaw),span=6.2+extra,m=-extra/2;
      const put=(name,u,y,v,w,h,d,t,opt=enamel)=>part(id+"-"+name,x+c*u+s*v,y,z-s*u+c*v,w,h,d,t,{...opt,yaw});
      for(const end of [-1,1])put("return-"+end,m+end*(span/2-.09),2.56,1.05-depth/2,.18,4.4,depth,"teal");
      put("front",m,.81,1.05,span,.90,.80,ink);
      put("top",m,1.32,1.05,span,.12,.94,accent,{material:26,wx:.32,wy:.28});
      put("header",m,3.79,1.05,span,1.94,.78,ink);
      put("light",m,2.86,1.06,span-.30,.09,.82,accent,lit);
      text("letter-"+id,id,x+s*1.51,3.63,z+c*1.51,accent,.72,yaw);
      put("tray",-.87,1.42,1.09,.61,.08,.42,"silver");
      put("duplicate",-.84,1.47,1.08,.47,.022,.35,accent,paint);
      put("paper",-.91,1.49,1.12,.4,.018,.31,milk,paint);
      put("screen",1.07,1.61,.84,.76,.46,.12,"roof");
      put("bar",1.07,1.59,.91,.59,.06,.02,accent,lit);
    }
    windowBay("A",clerkA,5.5,0,mint);
    windowBay("B",clerkB,3.85,2.4,orange);
    part("path-a",1118.87,.374,-1935.5,4.98,.012,.17,"teal",paint);
    part("path-start",1121.43,.374,-1939.55,.17,.012,8.27,"teal",paint);
    part("path-b",1125,.374,-1934.65,7.2,.012,.17,orange,paint);
    part("path-end",1128.5,.374,-1933.77,.17,.012,1.6,orange,paint);
    // The live number is drawn against this panel, on the hall side.
    part("board",board.x,board.y,board.z+.11,4.78,1.68,.18,ink,enamel);
    part("board-lip",board.x,board.y-.84,board.z,4.95,.10,.39,"teal");
    const k=kiosk.x,t=kiosk.z;
    part("dispenser",k-.44,1.15,t,.76,1.58,.96,ink,enamel);
    part("reader",k-.49,2.1,t,.66,.37,1.11,mint,enamel);
    part("button",k-.13,2.1,t,.09,.19,.63,"warm",lit);
    part("slot",k-.04,kiosk.y,t,.06,.19,.52,"silver",enamel);
    part("mouth",k-.016,kiosk.y,t,.03,.086,.43,ink,paint);
    part("tag",k-.60,2.57,t,.24,.73,.82,ink,enamel);
    text("take","#",k-.43,2.57,t,mint,.37,kiosk.yaw);
    // Parked stretcher next to the ticket cabinet. Both pairs of casters
    // sit on the original pavement, below a folding cross-frame.
    const sx=1117.86,sz=-1942.96,cloth={material:13};
    part("cot",sx,1.08,sz,.89,.18,2.23,"teal",enamel);
    part("pad",sx,1.23,sz,.81,.12,2.13,milk,cloth);
    part("roll",sx,1.37,sz-.77,.64,.16,.39,mint,cloth);
    part("blanket",sx,1.33,sz+.59,.82,.08,.84,"blue",cloth);
    for(const sign of [-1,1]){
      part("cot-rim-"+sign,sx+sign*.42,1.23,sz,.066,.29,1.95,"silver",enamel);
      part("scissor-"+sign,sx+sign*.12,.774,sz,.10,.08,1.51,"silver",{...enamel,pitch:sign*.35});
      for(const side of [-1,1])b.cylinder("wait-wheel-"+sign+"-"+side,sx+side*.31-ox,.47,
        sz+sign*.70-oz,.093,.09,.093,ink,{roll:Math.PI/2});
      part("axle-"+sign,sx,.51,sz+sign*.70,.70,.08,.08,"silver");
    }
    // Alternating molded seats face the dispenser, clear of the east exit.
    const row=1125.86;
    part("rail",row,.73,-1941.6,.14,.15,3.56,"silver");
    for(const sign of [-1,1])part("bench-leg-"+sign,row,.55,-1941.6+sign*1.4,.58,.38,.16,ink);
    for(let i=0;i<4;i++){
      const z=-1942.95+i*.90,tint=i===2?orange:"teal";
      part("chair-"+i,row,.85,z,.62,.12,.78,tint,enamel);
      part("back-"+i,row+.30,1.15,z,.12,.65,.78,tint,{...enamel,roll:-.14});
    }
  }
  // The two existing yards stand 46 cm above the grass. The handover
  // path also meets the back of the public avenue pavement at its bend.
  const RELAY=Object.freeze([[1476.4,-1948],[1463,-1948],[1451,-1953],[1438,-1963],
    [1428,-1968],[1413,-1968],[1392,-1956],[1377,-1950],[1363.6,-1950]].map(Object.freeze));
  function relayGarden(b){
    site(b,"civic-relay","北城 · 接力赛终点",1420,-1968,
      "北城大道南侧的接力赛交班点，西边通向医院雨棚，东边去消防站。最后一组人的号码布还没找齐。",function(b){
        // A low grass-side apron takes the 46 cm edge in two steps.
        function strip(id,ax,az,bx,bz){
          const x=(ax+bx)*.5-1420,z=(az+bz)*.5+1968,yaw=Math.atan2(bx-ax,bz-az);
          const length=Math.hypot(bx-ax,bz-az);
          b.part(id+"-step",x,.015,z,6.12,.23,length+1.65,"stone",{material:2,yaw});
          b.part(id,x,.244,z,4.56,.228,length+1.16,"ivory",{material:2,yaw,wx:1.52,wy:2.4});
          for(const side of [-1,1]){
            b.part(id+"-edge-"+side,x+side*1.66*Math.cos(yaw),.364,z-side*1.66*Math.sin(yaw),
              .082,.009,length+.12,side<0?"teal":"gold",{material:24,yaw,solid:false});
          }
        }
        for(let i=1;i<RELAY.length;i++)strip("bend-"+i,...RELAY[i-1],...RELAY[i]);
        strip("avenue",1420,-1968,1420,-1992.4);
        b.part("stand",0,.13,4.95,15,.46,5.8,"brick",{material:2,wx:2.5,wy:2.9});
        b.part("stand-step",0,.015,7.99,16.6,.23,1.55,"stone",{material:2});
        for(const side of [-1,1]){
          const x=side*6.6;
          b.part("finish-post-"+side,4.8,2.14,side*2.64,.14,3.56,.14,"silver",{material:21});
          b.part("roof-arm-"+side,x,1.86,6.92,.17,3,.17,"teal",{material:21});
          b.beam("cantilever-"+side,[x,2.53,6.92],[x,3.29,4.17],.105,"teal");
          b.light("stand-lamp-"+side,x,3.12,4.53,"warm",11,{emission:.67});
          bench(b,"spectator-"+side,side*3.78,5.62,Math.PI,"gold");
          plant(b,"plane-"+side,side*12,6.74,6.1,3.3,3.6,side*.48,"leaf",-.1);
        }
        b.part("shade",0,3.36,5.5,14.75,.13,4.3,"teal",{material:21});
        b.part("finish",4.8,3.59,0,.11,.61,5.48,"teal",{material:24});
        b.text("finish-west","4 X 100",4.731,3.58,0,"ivory",.32,{yaw:-Math.PI/2});
        b.text("finish-east","4 X 100",4.869,3.58,0,"ivory",.32,{yaw:Math.PI/2});
        b.part("tape",4.8,.374,0,.24,.008,4.46,"white",{solid:false,material:24});
        for(const x of [-38,36]){
          plant(b,"grove-"+x,x,3.3,7.6,4.8,4.3,x*.02,"gold",-.1);
          plant(b,"lime-"+x,x,20.5,5.4,3.8,2.6,-x*.01,"leaf",-.1);
        }
      },"park");
  }
  // The concourse spans the old grass step from the pavement to the
  // broadcast plaza. Keep a clear six-metre aisle between the two sets.
  const WEATHER_STUDIO=(()=>{
    const road=Streets.PRESS_WALK,x=road.x+24.5,z=road.z;
    const points=[[-6,-7.4],[-6,6.5],[0,6.5],[6,6.5],[6,-7.4]];
    const places=points.map(([u,v],i)=>Object.freeze({
      x:x+u,y:.36,z:z+v,yaw:v>0?Math.PI:0,
      reach:Object.freeze({x:x+u,y:i===0?1.91:i===4?1.78:1.97,z:z+v-Math.sign(v)*.98}),
      stand:Object.freeze({x:x+u,y:.36,z:z+v-Math.sign(v)*2.13})
    }));
    return Object.freeze({x,z,places:Object.freeze(places)});
  })();
  function weatherStudio(b){
    const {x,z,places}=WEATHER_STUDIO;
    site(b,"weather-studio","媒体区 · 露天气象台",x,z,
      "旧城北延路转到电视台西边，三张转景台朝向檐下的导播位。中间通道直达广场。",function(b){
      paving(b,"studio-paving",0,0,22.04,22.4);
      for(const s of [-1,1]){
        b.part("side-step-"+s,0,.014,s*11.72,22, .228,1.06,"stone",{material:24});
        b.part("chalk-"+s,0,.364,s*2.91,21.88,.007,.092,"gold",{material:24,solid:false});
        b.part("fly-post-"+s,s*9,2.54,-9.68,.26,4.36,.26,"teal");
        b.beam("cantilever-"+s,[s*9,2.81,-9.68],[s*9,4.64,-4.88],.18,"teal");
        b.part("eaves-"+s,s*4.76,4.78,-7.52,9.62,.21,6.34,"roof",{material:22});
        b.part("hood-light-"+s,s*4.8,4.60,-4.64,9.48,.088,.19,"warm",{material:6,emission:1.1,solid:false});
      }
      b.part("ticker",0,4.04,-4.49,8.11,.95,.19,"ink");
      b.text("channel","LOCAL WX 6",0,4.03,-4.32,"white",.40);
      b.part("slate",0,2.41,-9.57,10.1,3.24,.26,"ink",{material:21});
      b.part("slate-rule",0,1.04,-9.395,9.87,.11,.11,"gold");
      for(const [i,p] of places.entries()){
        const u=p.x-x,v=p.z-z;
        if(i===0||i===4){
          b.part("desk-"+i,u,.856,v,3.2,.95,1.04,i?"teal":"brick");
          b.part("desk-surface-"+i,u,1.377,v,3.35,.1,1.17,"ivory");
          b.text("control-"+i,i?"REC":"WX",u,1.02,v+.59,"white",.23);
        }else{
          const tint=["","gold","blue","silver"][i];
          b.cylinder("reel-base-"+i,u,.49,v,1.2,.26,1.2,"roof");
          b.cylinder("reel-axis-"+i,u,.894,v,.32,.56,.32,"silver");
          b.cylinder("reel-"+i,u,1.236,v,.93,.127,.93,tint);
          b.part("lens-"+i,u,1.95,v+.21,1.78,1.39,.24,"ink");
          b.text("reel-number-"+i,"0"+i,u,1.4,v-.53,tint,.17,{yaw:Math.PI});
        }
      }
      for(const s of [-1,1])bench(b,"waiting-"+s,s*3.08,9.92,Math.PI,"teal");
      b.light("studio-fill",0,3.38,-5.3,"warm",12);
    },"urban-block");
  }
  // The northern stadium apron ends at z=-1911.5. A raised forecourt
  // meets the actual sidewalk, leaving the through path under the eaves.
  function supportersGate(b){
    const gate=Streets.STADIUM_GATE,road=Streets.ROADS.find(r=>r.id==="civic-north-west");
    const z=gate.z+road.width*.5+4;
    const end=-1911.5;
    site(b,"stadium-north-gate","体育场 · 北门热身廊",gate.x,z,
      "一边举臂热身，一边给交错钢梁取景。中间的白线通向体育场外圈，檐下保留两侧通道。",function(b){
        b.part("fan-apron",0,.135,(end-z)/2,34,.49,end-z+.16,"ivory",{material:2,wx:1.6,wy:2.45});
        b.part("spine",0,.391,5.5,.17,.012,10,"white",{material:24,solid:false});
        for(const s of [-1,1]){
          const team=s<0?"teal":"brick",x=s*9.6;
          b.part("low-step-"+s,s*17.4,.015,5.25,1.04,.23,10.5,"stone");
          for(const side of [-1,1]){
            const i="truss-"+s+"-"+side,k=5+side*2.26;
            b.part(i+"-base",x,.61,k,.72,.46,.72,"stone",{material:2});
            b.beam(i+"-outer",[x,.74,k],[x+s*2.8,4.74,k],.22,team);
            b.beam(i+"-inner",[x,.74,k],[x-s*4.2,5.63,k],.18,"ivory");
            b.beam(i+"-span",[x+s*2.8,4.74,k],[0,6.36,k],.24,"silver");
          }
          const angle=-s*Math.atan2(1.62,12.4);
          b.part("awning-"+s,s*6.2,5.65,5,12.56,.136,6.9,team,{roll:angle,material:21});
          b.part("fan-light-"+s,s*6.2,5.44,1.58,12.48,.11,.105,"warm",{roll:angle,material:6,emission:.74,solid:false});
          b.light("fan-pool-"+s,s*6.2,4.76,5,"warm",13,{emission:.65});
          bench(b,"fan-bench-"+s,s*13.3,5.5,-s*Math.PI/2,team,.38);
          plant(b,"plane-"+s,s*21,6.5,6.5,3.9,4.1,s*.51,"leaf",-.10);
          // Painted warm-up and photography marks face the original ring.
          b.part("team-line-"+s,s*4,.366,14,.16,.009,6.4,team,{solid:false,material:24});
          for(const j of [-1,1])b.part("sole-"+s+"-"+j,s*4+j*.15,.37,17,.12,.009,.29,team,{solid:false,material:24});
        }
        b.part("home-panel",0,5.33,1.95,5.62,1.22,.185,"ink",{material:21});
        b.text("north","N  04",0,5.38,1.80,"warm",.49,{yaw:Math.PI});
      },"park");
  }
  // A swallow kite stretched above the gap between two wings. Its tether
  // runs down to a roof reel, so the two silhouettes read together from
  // the avenue. The tail tips leave the apartment gardens open to the sun.
  function swallowKite(b){
    const ink=[.082,.15,.23],blue=[.17,.47,.64],coral=[.85,.25,.14],gold=[.96,.69,.23],paper=[.98,.86,.57];
    const brass={material:21,wx:.22,wy:.34},thread={material:6,solid:false,emission:.58};
    const reel={material:21,pitch:Math.PI/2,wx:.46,wy:.68};
    b.cylinder("reel-drum",-245,93,-9,7.5,10,7.5,ink,reel);
    for(let i=-3;i<=3;i++)b.cylinder("reel-coil-"+i,-245,93,-9+i*1.23,8,1.15,8,i%3?gold:coral,reel);
    for(const s of [-1,1]){
      const z=-9+s*5.36;
      b.cylinder("reel-side-"+s,-245,93,z,10.4,.94,10.4,coral,reel);
      b.cylinder("reel-disc-"+s,-245,93,z+s*.5,9.05,.24,9.05,ink,reel);
      b.cylinder("reel-hub-"+s,-245,93,z+s*.99,2.14,1.20,2.14,gold,reel);
      for(let j=0;j<8;j++){
        const a=j*Math.PI/4;
        b.beam("reel-spoke-"+s+"-"+j,[-245,93,z+s*.62],[-245+9.3*Math.cos(a),93+9.3*Math.sin(a),z+s*.62],.59,paper,brass);
      }
      for(const t of [-1,1])b.beam("reel-brace-"+s+"-"+t,[-245+t*8,79.66,z+s*1.6],[-245,93,z+s*1.6],1.1,ink,brass);
    }
    b.cylinder("reel-handle",-251,98,.07,1.34,6.8,1.34,gold,reel);
    function point(x,y,h){return [x-7,100+y,-12+h-.33*y];}
    const hub=point(0,0,6),neck=point(0,9,2),waist=point(0,-12,2),fork=point(0,-16,0);
    function silk(id,a,c,d,tint){b.triangle("kite-"+id,[a,c,d],tint,{material:28,solid:false,emission:.16});}
    for(const s of [-1,1]){
      const wing=point(8*s,7,0),shoulder=point(22*s,15,-2),tip=point(45*s,16,-11);
      const sweep=point(29*s,0,-4),elbow=point(12*s,-5,0),hip=point(5*s,-11,.4),tail=point(18*s,-29,-3);
      const head=point(6*s,14,.5),crown=point(0,18,1),rib=point(21*s,6,4);
      silk("cap-"+s,crown,head,neck,ink);
      silk("cheek-"+s,head,wing,neck,coral);
      silk("bib-"+s,neck,wing,hub,gold);
      silk("chest-"+s,hub,wing,elbow,coral);
      silk("breast-"+s,hub,elbow,hip,paper);
      silk("body-"+s,hub,hip,waist,blue);
      silk("tail-"+s,hip,waist,fork,ink);
      silk("streamer-"+s,fork,hip,tail,coral);
      const outline=[wing,shoulder,tip,sweep,elbow,wing];
      for(let i=0;i<5;i++){
        const a=outline[i],c=outline[i+1],p=[a[0]*.5+c[0]*.5,a[1]*.5+c[1]*.5,a[2]*.5+c[2]*.5];
        silk("fan-"+s+"-"+i,a,p,rib,[blue,ink,blue,paper,gold][i]);
        silk("tip-"+s+"-"+i,p,c,rib,[paper,gold,ink,coral,ink][i]);
        b.beam("kite-edge-"+s+"-"+i,a,c,.29,gold,thread);
        b.beam("kite-stay-"+s+"-"+i,rib,a,.23,ink,brass);
      }
      b.beam("long-tail-"+s,tail,fork,.46,ink,brass);
      b.beam("tail-trim-"+s,hip,tail,.28,paper,thread);
      b.ball("kite-eye-"+s,-7+s*2.86,113.64,-15.33,1.78,1.77,1.54,paper);
      b.ball("kite-pupil-"+s,-7+s*2.74,113.68,-14.29,1.13,1.14,1.13,ink);
      b.ball("kite-glint-"+s,-7+s*2.43,114.03,-13.31,.37,.37,.37,"warm",thread);
    }
    b.beam("kite-spine",neck,fork,.41,ink,brass);
    const knot=point(0,-2,16);
    b.beam("bridle-above",neck,knot,.22,gold,thread);
    b.beam("bridle-below",waist,knot,.22,paper,thread);
    let a=[-245,101,-9];
    for(let i=1;i<=14;i++){
      const t=i/14,c=[-245+238*t,101-3*t-49*t*(1-t),-9+(knot[2]+9)*t];
      b.beam("string-"+i,a,c,.24,gold,thread);
      a=c;
    }
  }
  // The terracotta inlay, public foot graph and the eastbound residents
  // follow the same bend. The four extensions to the road are map-only.
  const SPRING_LANE=[[-260,89],[-260,26],[-206,26],[-173,24],[-150,26],[-117,32],[-78,32],[-7,26],
    [69,32],[123,29],[169,24],[204,22],[225,22],[263,22]];
  const SPRING_WALKS=[
    ["court","春燕里 · 过花庭",5.4,[[-260,127],...SPRING_LANE]],
    ["wind","春燕里 · 穿堂风巷",6,[[-7,127],[-7,97],[-7,26],[-7,-15],[-7,-56]]],
    ["market","春燕里 · 站前折廊",4.4,[[126,127],[126,97],[126,89],[163,89],[181,80],[181,46],[169,24]]],
    ["jade","春燕里 · 青瓷台",5,[[280,127],[280,97],[280,72],[250,72],[225,56],[225,22]]],
    ["east","春燕里 · 南横径",4.2,[[-260,97],[-7,97],[126,97],[280,97]]]
  ].map(function([id,name,width,points]){
    return {id:"spring-"+id,name:name,width:width,type:"walk",points:points.map(([x,z])=>
      [1174+x,z===127?.41:z>104?.37:.36,z-2155])};
  });

  function kiteWindows(b,light){
    const brass={material:21},oak={material:26,wx:.81,wy:.27},fabric={material:28,solid:false};
    const blue=[.075,.217,.314],paper=[.942,.8,.51],coral=[.91,.214,.096],grass=[.21,.61,.52];
    // The shop at the western jamb displays unfolded kites and rolls of
    // silk. Across the passage the customer can see the ends of the spools.
    for(const [side,x,w] of [[-1,-281,18],[1,-237,14]]){
      const id=side<0?"paper":"spool";
      b.part(id+"-back",x,2.84,87.11,w,4.94,.28,blue,oak);
      b.part(id+"-counter",x,.84,87.46,w,.96,.86,grass,oak);
      b.part(id+"-sill",x,1.32,87.56,w+.18,.1,1.18,paper,brass);
      b.part(id+"-top",x,5.26,87.83,w+.55,.29,2.33,blue,brass);
      b.part(id+"-light",x,5.086,88.78,w-.31,.092,.132,"warm",light);
      for(const s of [-1,1])b.part(id+"-wrap-"+s,x+s*(w/2-.11),2.76,87.49,.3,4.82,.97,paper,oak);
      for(let j=-2;j<=2;j++){
        const X=x+j*(w-.7)/5,k=id+"-"+j;
        const color=[coral,grass,paper,grass,coral][j+2];
        if(side<0){
          const y=3.42+.26*Math.cos(j*1.94),hub=[X,y,87.92];
          const corners=[[X,y+.96,87.58],[X+1.22,y,87.61],[X,y-1.1,87.53],[X-1.22,y,87.61]];
          for(let h=0;h<4;h++){
            b.triangle(k+"-face-"+h,[hub,corners[h],corners[(h+1)%4]],h%2?color:h?paper:[.89,.54,.23],fabric);
            b.beam(k+"-rib-"+h,hub,corners[h],.041,"ivory",brass);
          }
          b.beam(k+"-string",corners[2],[X+.23,1.45,87.7],.046,color,brass);
          b.beam(k+"-hook",corners[0],[X,5.21,87.58],.04,paper,brass);
          b.cylinder(k+"-silk",X,1.63,87.84,.221,2.68,.221,color,{...fabric,roll:Math.PI*.5});
        }else{
          const y=2.09+.21*(j+2);
          b.part(k+"-upright",X,(y+1.31)/2,87.51,.18,y-1.31,.32,paper,oak);
          for(const [z,r,d,tint] of [[87.78,.62,.56,color],[88.1,.69,.08,paper],[88.19,.49,.106,color],[88.29,.15,.17,"ink"]])
            b.cylinder(k+"-reel-"+z,X,y,z,r,d,r,tint,{...brass,pitch:Math.PI/2});
          b.beam(k+"-warp",[X,y+.54,87.66],[X+.79,5.15,87.66],.067,color,fabric);
        }
      }
      for(let i=0;i<8;i++){
        const X=x+(i-3.5)*w/8;
        b.part(id+"-awning-"+i,X,5.53,88.32,w/8,.12,2.75,i%2?paper:side<0?coral:grass,{...fabric,pitch:.19});
        b.part(id+"-drop-"+i,X,5.09,89.64,w/8,.41,.091,i%2?paper:side<0?coral:grass,fabric);
      }
    }
    // An overhead knot, attached to the two ends of the old string course.
    for(const s of [-1,1]){
      const eye=[-260+s*1.53,6.13,87.5],top=[-260+s*9,7.29,87.37];
      b.beam("gate-cord-"+s,top,eye,.086,paper,brass);
      b.beam("gate-tail-"+s,eye,[-260,5.29,87.54],.116,coral,brass);
      b.beam("gate-tie-"+s,eye,[-260,6.94,87.54],.116,coral,brass);
    }
    b.beam("gate-core",[-260,5.29,87.54],[-260,6.94,87.54],.082,paper,brass);
    b.ball("gate-knot",-260,6.12,87.51,.66,.66,.31,"warm",light);
    b.beam("gate-strand",[-260,5.32,87.54],[-260,4.51,87.54],.081,paper,brass);
    b.cylinder("gate-tassel",-260,4.27,87.54,.223,.73,.223,coral,{...fabric,parameter:.5});
  }

  function springCourt(b){
    const jade=[.21,.49,.46],indigo=[.12,.25,.32],pearl=[.78,.76,.64],blush=[.89,.55,.48],rust=[.61,.27,.16];
    const copper=[.81,.49,.23],brick={material:23,wx:.29,wy:.12},stone={material:41,wx:1.19,wy:.63};
    // Keep the four covered passages on the alley circuit. The small
    // terrace strips share dusk timing without allocating point lights.
    const lighting=typeof module==="object"&&module.exports?require("./city-shuttle-lighting.js"):
      (typeof window!=="undefined"?window:globalThis).CityShuttleLighting;
    const porch={detail:lighting.ALLEY_LENS,emission:9.4};
    const bronze={material:21,wx:.32,wy:.38},lamp={material:6,detail:lighting.TERRACE_LENS,emission:.64,solid:false};
    const rail={material:10,wx:1.16,wy:1.26},glass={material:1,wx:2.61,wy:3.88,trim:pearl,emission:.18};
    function bay(id,x,z,w,angle,tint){
      const s=Math.sin(angle),c=Math.cos(angle);
      b.glass(id+"-pane",x+.11*s,2.73,z+.11*c,w,4.68,.31,tint,{...glass,yaw:angle});
      b.part(id+"-lintel",x+.81*s,5.24,z+.81*c,w+.52,.29,1.82,copper,{...bronze,yaw:angle});
      b.part(id+"-downlight",x+1.44*s,5.055,z+1.44*c,w-.32,.095,.128,"warm",{...lamp,yaw:angle});
      for(const end of [-1,1])b.part(id+"-jamb-"+end,x+end*w*.5*c+.1*s,2.74,z-end*w*.5*s+.1*c,
        .27,4.76,.61,indigo,{...stone,yaw:angle});
    }
    paving(b,"north-housing-court",0,0,775,209);
    walkway(b,"residence-street-approach",[[-260,.25,90],[-260,.25,126]],10,"ivory");
    plant(b,"west-yard-tree",-152,17,11.8,5.4,5.9,-.6);
    plant(b,"east-yard-tree",160,-22,10.3,5.1,4.4,.7);
    bench(b,"station-seat",-151,35,0);
    // The existing court stops 21.5 m before the north pavement. Keep
    // the old west link and bridge the three other arrivals at its level.
    for(const x of [-7,126,280])walkway(b,"pavement-link-"+x,[[x,.25,103],[x,.25,126.8]],8,pearl);
    // A narrow ceramic inlay follows the turn through the red cloister.
    // Alternate tile heights by 4 mm at the mitres to avoid coplanar joins.
    const lane=SPRING_LANE;
    for(let i=1;i<lane.length;i++){
      const [x,z]=lane[i-1],[u,v]=lane[i];
      b.part("spring-walk-"+i,(x+u)/2,.25+.004*(i%2),(z+v)/2,5.42,.24,Math.hypot(u-x,v-z)+.81,
        [.61,.57,.48],{material:24,wx:1.23,wy:1.24,yaw:Math.atan2(u-x,v-z)});
    }
    // The fruit trees flank the old seat. From the high line, the eastern
    // basin reflects between two stands of reeds under the original tree.
    b.cylinder("orchard-edge",-183,.64,-4,28,.56,17.4,rust,brick);
    b.cylinder("orchard-lawn",-183,.94,-4,27,.1,16.5,"green",{material:7});
    for(const [x,z,h,c] of [[-201,-6,13.7,blush],[-182,3,11.3,"leaf"],[-170,-10,8.6,blush]])
      plant(b,"plum-"+x,x,z,h,h*.52,h*.46,-.5,c,.99);
    for(const [x,z,h,c] of [[-168,49,9.8,"leaf"],[-145,54,12.5,blush],[-129,44,8.3,blush],[-97,57,14.2,"green"]])
      plant(b,"pear-"+x,x,z,h,h*.57,h*.49,.91,c);
    b.cylinder("pond-lip",117,.72,-14,34,.72,19.2,pearl,stone);
    b.cylinder("pond-water",117,1.09,-14,32.7,.07,18.1,"water",{material:3,solid:false});
    for(const [x,z] of [[94,-21],[140,-8]]){
      for(let j=0;j<11;j++){
        const k="reed-"+x+"-"+j,xx=x+j*.43,zz=z+1.32*Math.sin(4*j),h=2.39+.62*Math.cos(j*2.3);
        b.beam(k,[xx,1.08,zz],[xx+.69,h,zz+.2],.095,"green",{solid:false});
        b.ball(k+"-head",xx+.69,h,zz+.2,.11,.34,.11,copper,{solid:false,roll:-.39});
      }
    }
    bench(b,"pond-seat",122,8,Math.PI,indigo);
    plant(b,"pond-willow",89,2,10.5,6.38,6.64,2.6,"leaf");
    // Walk straight in from the old approach and turn east under the
    // narrow gallery. Both arms of the brick court stay inside the old lot.
    sciencePrism(b,"west-long-residence",[[-292,-37],[-228,-37],[-228,12],[-246,12],[-246,17],
      [-270,17],[-270,87],[-292,87]],.36,7.36,rust,brick);
    sciencePrism(b,"west-gate-wing",[[-250,35],[-228,35],[-228,87],[-246,87],[-246,76],[-250,76]],.36,7.36,rust,brick);
    const redFace=residentialFace(pearl,41,3.5,3.24);
    volume(b,"reel-house",-260,-10,64,54,7.36,51.84,pearl,redFace);
    volume(b,"reel-loft",-260,-11,56,44,59.2,20.16,rust,redFace);
    b.part("reel-coping",-260,79.53,-11,56.87,.34,45,pearl,stone);
    roofService(b,"west-roof",-260,-19,80.1,[8,10]);
    volume(b,"red-loggia",-281,52,22,70,7.36,35.64,rust,redFace);
    volume(b,"red-porch",-239,61,22,52,7.36,25.92,pearl,redFace);
    volume(b,"red-span",-260,81,20,12,7.36,9.72,indigo,glass);
    b.part("red-string-course",-260,7.35,81,65,.41,12.95,pearl,stone);
    b.part("red-span-cap",-260,17.29,81,21,.44,12.78,copper,bronze);
    b.part("side-gallery",-239,7.42,26,22,.47,18.34,pearl,stone);
    for(const x of [-249,-229])b.part("gallery-rail-"+x,x,8.29,26,.23,1.36,18.18,indigo,rail);
    for(const y of [9,18.72,28.44,38.16])for(const z of [26,43,60,78]){
      if(z===78&&y===9)continue;
      const id="red-pocket-"+z+"-"+y;
      b.part(id,-268.38,y,z,3.35,.28,9.28,pearl,stone);
      b.part(id+"-rail",-266.8,y+.83,z,.21,1.42,9.2,indigo,rail);
    }
    balconies(b,"west-front",-260,87,6.8,[-21,21],[9,18.72,28.44],1);
    for(const x of [-289,-277,-263,-243,-231])b.part("red-fin-"+x,x,33.24,-37.37,
      1.28,51.9,1.34,rust,brick);
    for(const y of [17.08,36.52,55.96])b.part("reel-lip-"+y,-260,y,-37.52,65,.38,2.51,pearl,stone);
    bay("red-desk",-259.8,17,16,0,indigo);
    bay("red-loom",-270,49,27,Math.PI/2,jade);
    bay("red-lockers",-250,54,19,-Math.PI/2,indigo);
    b.light("gallery-wash",-238,6.99,26,"warm",16,porch);
    b.light("red-gate",-260,6.98,82,"warm",13,porch);
    pitchedRoof(b,"brick-ridge",-281,52,24,72,43.7,4.65,indigo);
    roofPlant(b,"red-balcony",-239,56,34.04,14,23);
    plant(b,"red-peach",-239,62,6.3,3.67,3.23,.51,blush,34.83);
    swallowKite(b);kiteWindows(b,lamp);

    // Two staggered notches under the same apartment block. The train
    // looks through the upper opening, pedestrians through the lower one.
    sciencePrism(b,"centre-wide-residence",[[-82.5,-47],[-18,-47],[-18,-26],[-34,-26],
      [-34,1],[-23,1],[-23,15],[-82.5,15]],.36,8.24,indigo,stone);
    sciencePrism(b,"east-court",[[4,-47],[68.5,-47],[68.5,15],[8,15],[8,-9],[22,-9],
      [22,-34],[4,-34]],.36,8.24,pearl,stone);
    const blueFace=residentialFace(jade,62,3.95,3.32);
    volume(b,"west-apartments",-52.75,-16,59.5,62,8.24,43.16,pearl,blueFace);
    volume(b,"east-apartments",38.25,-16,60.5,62,8.24,33.2,indigo,blueFace);
    volume(b,"sky-lounge",-7.5,-40.5,31,13,8.24,3.32,jade,glass);
    volume(b,"sky-garden",-7.5,8,31,14,34.8,6.64,pearl,glass);
    for(const [x,w,y] of [[-52.75,59.5,51.4],[38.25,60.5,41.44]]){
      b.part("garden-rim-"+x,x,y+.16,-16,w+1.28,.32,63.19,pearl,stone);
      const side=Math.sign(x);
      volume(b,"garden-flat-"+x,x+4*side,-26,42,36,y+.32,9.96,jade,blueFace);
      roofPlant(b,"green-roof-"+x,x+4*side,-23,y+10.97,33,23);
      plant(b,"roof-apricot-"+x,x-4*side,-16,6.32,3.86,4.04,side,blush,y+11.76);
      for(const dx of [-22,-8,8,22]){
        b.part("tile-screen-"+x+"-"+dx,x+dx,(y+8)/2,15.56,1.6,y-7.84,1.46,jade,{material:37});
      }
      b.part("balcony-cap-"+x,x,y+.95,14.78,w,1.28,.23,indigo,rail);
      for(let level=8.24;level<=y+.01;level+=9.96){
        const k="garden-sill-"+x+"-"+level.toFixed(2);
        b.part(k,x,level,16.19,w+.32,.27,2.73,copper,bronze);
        b.part(k+"-glass",x,level+.825,17.38,w,1.39,.18,indigo,{material:16});
      }
      for(const v of [-22,0,22]){
        const id="garden-windbreak-"+x+"-"+v;
        b.part(id,x+v,y*.5+4.06,-47.26,2.22,y-8.07,1.05,pearl,stone);
        b.part(id+"-trim",x+v,y*.5+4.06,-47.87,.43,y-8.07,.29,copper,bronze);
      }
    }
    for(const [z,y] of [[-40.5,8.24],[8,34.8]]){
      b.part("sky-box-"+z,-7.5,y-.25,z,31.1,.52,14.3,copper,bronze);
      for(const s of [-1,1])b.part("sky-edge-"+z+"-"+s,-7.5,y-.57,z+s*6.79,30.85,.17,.28,"warm",lamp);
    }
    for(const [x,z,s] of [[-16,-39,1],[2,-39,-1],[13,-14,-1]]){
      b.cylinder("wind-post-"+x,x,4.3,z,.51,7.88,.51,copper,bronze);
      b.beam("wind-brace-"+x,[x,5,z],[x+s*4,8.24,z],.54,indigo,bronze);
    }
    bay("west-reading-room",-34,-12,20,Math.PI/2,jade);
    bay("east-vestibule",22,-21,17,-Math.PI/2,indigo);
    bay("west-vestibule",-58,15,34,0,jade);
    bay("east-post",39,15,42,0,indigo);
    for(const [x,z,c] of [[-25,-14,blush],[15,-26,"gold"]]){
      b.cylinder("court-rim-"+x,x,.66,z,4.1,.6,4.81,pearl,stone);
      b.cylinder("court-soil-"+x,x,.99,z,3.57,.08,4.29,"leaf",{material:7});
      plant(b,"orchard-"+x,x,z,5.16,3.71,3.59,.34,c,1.03);
      bench(b,"court-rest-"+x,x-Math.sign(x)*4.74,z,-Math.sign(x)*Math.PI/2,copper);
    }
    b.light("passage-north",-7.5,7.50,-40.5,"warm",16,porch);

    // An open-sided hall leads into the rounded stair bay. The low roof
    // advances south in three garden steps, well away from the north rail.
    sciencePrism(b,"east-residence",[[229,-51.5],[305,-51.5],[305,67.5],[258,67.5],[258,47],
      [229,47],[229,35],[266,35],[266,8],[243,8],[243,-14],[229,-14]],.36,8.36,jade,stone);
    const cloudFace=residentialFace(pearl,77,3.84,3.39);
    volume(b,"jade-flats",280,8,50,119,8.36,33.9,pearl,cloudFace);
    volume(b,"jade-return",242,-27,26,49,8.36,33.9,jade,cloudFace);
    volume(b,"terrace-homes",279,-.5,48,98,42.26,27.12,pearl,cloudFace);
    volume(b,"high-garden",278,-6,46,80,69.38,27.98,jade,cloudFace);
    volume(b,"east-upper-residence",278,-8,39,59,97.36,22,"blue",cloudFace);
    for(const [y,edge,w,h] of [[42.26,67.5,50,48.5],[69.38,48.5,48,34],[97.36,34,46,21.5]]){
      const x=255+w/2,z=(edge+h)/2;
      b.part("terrace-eave-"+y,x,y,edge,w+1.32,.43,1.83,pearl,stone);
      b.part("terrace-glass-"+y,x,y+1.02,edge+.56,w,1.64,.21,jade,{material:16});
      b.part("terrace-light-"+y,x,y-.26,edge+.84,w,.14,.16,"warm",lamp);
      roofPlant(b,"terrace-herbs-"+y,x,z,y+.69,w-8,edge-h-5);
      for(const i of [-1,1])plant(b,"terrace-pine-"+y+"-"+i,x+i*10,z,5.5,3.61,3.33,-i*.81,i<0?blush:"leaf",y+1.48);
    }
    balconies(b,"jade-entry",280,67.5,8.1,[-14,14],[11.75,21.92,32.09],1);
    b.cylinder("jade-stair",255,38.87,0,15.81,61.02,13.17,indigo,{...glass,wx:3.11,wy:3.39});
    for(let i=0;i<=9;i++){
      const a=Math.PI*.5+Math.PI*i/9;
      b.cylinder("jade-louvre-"+i,255+15.79*Math.cos(a),38.87,13.14*Math.sin(a),.44,61.17,.44,copper,bronze);
    }
    for(let i=0;i<=6;i++)b.cylinder("jade-course-"+i,255,8.36+10.17*i,0,16.85,.56,14.33,pearl,stone);
    b.cylinder("jade-skylight",248,70.62,0,5.88,2.44,6.28,jade,glass);
    b.cylinder("jade-top",248,72.04,0,6.66,.44,7.21,copper,bronze);
    b.part("jade-coping",278,119.57,-8,40.41,.42,60.42,pearl,stone);
    for(let j=0;j<6;j++){
      const x=262.5+6.2*j,h=3.2+Math.sin(j*.66)*7;
      b.part("jade-crown-"+j,x,119.74+h*.5,-9,5.84,h,45.2,indigo,{material:22,wy:.31});
      b.part("jade-crown-cap-"+j,x,119.91+h,-9,6.36,.52,46.72,jade,bronze);
      b.part("jade-crown-light-"+j,x,119.6+h,14.36,5.87,.23,.34,"warm",lamp);
    }
    for(const z of [14,30]){
      b.cylinder("jade-column-"+z,255,4.36,z,.65,8,.65,pearl,stone);
      b.beam("jade-strut-"+z,[255,4.44,z],[261,8.36,z],.51,copper,bronze);
    }
    bench(b,"jade-bench",236,31,Math.PI,pearl);
    bay("jade-window",266,21.5,21,-Math.PI/2,indigo);
    bay("jade-entry",280,67.5,34,0,jade);
    bay("jade-side",243,-3,17,-Math.PI/2,jade);
    b.light("jade-porch",259.44,8.12,21,[.69,.89,.89],17,porch);
    sciencePrism(b,"community-retail",[[75.5,51.5],[176.5,51.5],[176.5,68],[161,68],[161,82.5],
      [91,82.5],[91,73],[75.5,73]],.36,8.94,rust,brick);
    b.part("station-architrave",126,3.86,82.68,69.8,7,.54,indigo,stone);
    b.part("station-signboard",126,5.87,83,17,2.07,.25,indigo,bronze);
    storefront(b,"station-mart",126,83,67,"STATION MART","gold",{y:5.87});
    b.part("station-parapet",126,9.15,67,102,.42,32.2,pearl,stone);
    bay("post-bay",169,68,10.42,0,jade);
    bay("parcel-bay",83,73,10.36,0,indigo);
    for(let i=0;i<6;i++){
      const x=84.75+i*16.5;
      b.part("market-clerestory-"+i,x,11.03,67,15.8,3.35,27.9,indigo,glass);
      b.loft("market-gable-"+i,[{y:12.68,points:scienceRect(x-7.9,53.05,x+7.9,80.95)},
        {y:14.31,points:scienceRect(x+7.49,53.05,x+7.9,80.95)}],pearl,stone);
      b.part("market-fold-"+i,x,13.66,67,16.61,.38,30,i%2?jade:pearl,{material:22,roll:.105});
    }
  }
  function schoolCourt(b){
    const celadon=[.28,.56,.53],navy=[.095,.205,.28],chalk=[.82,.78,.65],copper=[.80,.45,.19],clay=[.61,.29,.20];
    const stone={material:41,wx:1.34,wy:.64},brick={material:23,wx:.32,wy:.14},metal={material:21,wx:.30,wy:.36};
    const panes={material:1,trim:chalk,wx:3.19,wy:3.7,emission:.17};
    const lighting=typeof module==="object"&&module.exports?require("./city-shuttle-lighting.js"):
      (typeof window!=="undefined"?window:globalThis).CityShuttleLighting;
    const glow={material:6,detail:lighting.TERRACE_LENS,solid:false,emission:.64};
    const sconce={detail:lighting.ALLEY_LENS,emission:8.7};
    paving(b,"campus-ground",0,0,425,322);
    // Carry the three passages over the old unpaved step. Each landing
    // ends just inside the footway, before the kerb on the curved avenues.
    walkway(b,"school-north-link",[[-35,.25,-159],[-35,.25,-186]],12,chalk);
    walkway(b,"school-west-link",[[-211,.25,10],[-249.7,.25,10]],8,chalk);
    walkway(b,"school-east-link",[[211,.25,10],[233.6,.25,10]],8,chalk);
    b.part("meridian-walk",-35,.366,-102,10,.012,122,celadon,{material:24,wx:1.1,wy:1.9});
    b.part("meridian-thread",-35,.378,-102,.21,.016,122,copper,{...metal,solid:false});
    for(const [x,w] of [[-145,134],[163,98]])b.part("equinox-walk-"+x,x,.368,10,w,.016,8,
      chalk,{material:24,wx:1.4,wy:2.1});
    b.part("running-court",18,.44,10,192,.14,103,"red",{material:7});
    b.part("field",18,.54,10,143,.08,69,"green",{material:7});
    b.part("field-midline",18,.6,10,.15,.04,69,"white",{solid:false});
    for(const s of [-1,1]){
      b.part("goal-top-"+s,18+s*70,2.7,10,.15,.16,7.3,"white");
      b.part("goal-post-a-"+s,18+s*70,1.6,6.4,.15,2.2,.15,"white");
      b.part("goal-post-b-"+s,18+s*70,1.6,13.6,.15,2.2,.15,"white");
    }
    b.cylinder("flagpole",128,7.7,112,.10,14.6,.10,"silver");
    b.part("flag",130.4,13.2,112,4.8,2.2,.08,"red",{solid:false});
    plant(b,"school-tree-a",165,119,10.9,5.2,4.8,.3);
    plant(b,"school-tree-b",-186,-126,9.7,4.6,4.4,-.5);
    bench(b,"school-seat",100,119,0);

    // Both halves of the clock school have recessed classroom courts.
    // The gap in between is open all the way from the street to the field.
    sciencePrism(b,"north-teaching",[[-167,-115],[-126,-115],[-126,-104],[-94,-104],[-94,-115],
      [-44,-115],[-44,-71],[-87,-71],[-87,-82],[-119,-82],[-119,-71],[-167,-71]],.36,6.9,clay,brick);
    sciencePrism(b,"teaching-east",[[-26,-115],[11,-115],[11,-101],[44,-101],[44,-115],[101,-115],
      [101,-71],[71,-71],[71,-84],[43,-84],[43,-71],[-26,-71]],.36,6.9,navy,stone);
    function bay(id,x,z,w,yaw,tint){
      const u=Math.sin(yaw),v=Math.cos(yaw);
      b.glass(id+"-pane",x+.12*u,3,z+.12*v,w,5.16,.30,tint,{...panes,yaw,wy:5.16,wx:2.41});
      b.part(id+"-shade",x+1.19*u,5.81,z+1.19*v,w+.42,.32,2.55,copper,{...metal,yaw});
      b.part(id+"-strip",x+2.24*u,5.59,z+2.24*v,w-.35,.14,.17,"warm",{...glow,yaw});
    }
    for(const [x,z,w] of [[-110,-104,29],[-103,-82,30],[27.5,-101,31],[57,-84,26]]){
      bay("classroom-"+x,x,z,w,z< -93?Math.PI:0,celadon);
    }
    for(const [x,w,h,tint] of [[-136,62,22,celadon],[-74.5,61,29.1,chalk],[-5,42,26.2,celadon],[58.5,85,18.1,chalk]]){
      const id="school-wing-"+x;
      volume(b,id,x,-93,w,44,6.9,h-6.9,tint,panes);
      b.part(id+"-eave",x,h+.22,-93,w+1.2,.44,46,navy,metal);
      for(const s of [-1,1]){
        const z=-93+s*22.3;
        b.part(id+"-sill-"+s,x,6.94,z,w,.46,2.26,chalk,stone);
        b.part(id+"-rail-"+s,x,8.04,z+s*1.03,w,1.74,.17,celadon,{material:16});
        for(let k=0;k<5;k++){
          const dx=(k-2)*w/5;
          b.part(id+"-sunblade-"+s+"-"+k,x+dx,(h+7)/2,z+s*.52,.42,h-7,2.34,
            k===2?copper:chalk,{...metal,yaw:s*.36});
        }
      }
      // A swept pair of reading-room roofs opens like a book. The two
      // slopes share a spine, with glazing below their high outer edges.
      const rise=3.8+w*.026;
      for(const side of [-1,1]){
        const run=w*.5,u=x+side*w*.25;
        b.part(id+"-skylight-"+side,u,h+1.33,-93,run-.43,1.78,35,navy,{...panes,wy:1.78});
        b.part(id+"-leaf-"+side,u,h+2+rise*.5,-93,Math.hypot(run,rise)+.48,.51,38,
          side<0?celadon:chalk,{material:22,roll:side*Math.atan2(rise,run)});
        b.part(id+"-clerestory-"+side,x+side*(run-.72),h+2.08+rise/2,-93,1.08,rise+.21,35,navy,{...panes,wy:rise});
      }
    }
    b.part("clock-bridge",-35,12.6,-93,18,10.4,42,navy,panes);
    b.part("school-fascia",-35,17,-70.08,54,6.25,1.9,navy,stone);
    b.text("school-name","NORTH CITY SCHOOL",-35,17,-69,"warm",3);
    b.part("bell-tower",-35,27.4,-93,18,19.2,23,clay,brick);
    b.part("bell-coping",-35,37.4,-93,19.3,.82,24.3,chalk,stone);
    b.loft("bell-cap",[{y:37.81,points:scienceRect(-45,-105,-25,-81)},
      {y:43.2,points:scienceRect(-38,-98,-32,-88)}],navy,metal);
    b.cylinder("bell-pinnacle",-35,45.5,-93,.17,4.8,.17,copper,metal);
    b.ball("bell-pole-star",-35,47.92,-93,.67,.67,.67,"warm",glow);
    for(const s of [-1,1]){
      const z=-93+s*11.58;
      b.cylinder("clock-ring-"+s,-35,28,z,6.6,.44,6.6,copper,{...metal,pitch:Math.PI/2});
      b.cylinder("clock-face-"+s,-35,28,z+s*.26,6.14,.11,6.14,chalk,{...glow,pitch:Math.PI/2});
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        b.part("hour-"+s+"-"+i,-35-Math.sin(a)*5.32,28+Math.cos(a)*5.32,z+s*.37,.42,i%3?.74:1.21,.18,navy,{roll:a});
      }
      b.beam("clock-hour-"+s,[-35,28,z+s*.51],[-35-2.63*s,29.6,z+s*.51],.63,navy);
      b.beam("clock-minute-"+s,[-35,28,z+s*.61],[-35+4.15*s,30.51,z+s*.61],.46,navy);
      b.ball("clock-spindle-"+s,-35,28,z+s*.81,.54,.54,.44,clay);
      bay("gate-"+s,-35+s*9,-93,33,-s*Math.PI/2,navy);
      b.light("bell-wash-"+s,-35,7.15,-93+s*11,"warm",17,sconce);
    }

    // A cross-campus reading room. Two deep book bays flank the clear
    // centre aisle. Its seven ceiling lights trace the Dipper to the field.
    sciencePrism(b,"east-library",[[124.5,-56],[177.5,-56],[177.5,-38],[165,-38],[165,-15],[177.5,-15],
      [177.5,2],[165,2],[165,-3],[137,-3],[137,2],[124.5,2]],.36,8.24,clay,brick);
    sciencePrism(b,"library-south",[[124.5,18],[137,18],[137,24],[165,24],[165,18],[177.5,18],
      [177.5,64],[124.5,64],[124.5,50],[138,50],[138,32],[124.5,32]],.36,8.24,navy,stone);
    bay("reading-east",165,-26.5,20,Math.PI/2,navy);
    bay("reading-west",138,41,16,-Math.PI/2,celadon);
    bay("reading-lounge",151,24,24,Math.PI,celadon);
    b.part("catalogue-back",151,2.24,-2.8,25,3.75,.51,navy,metal);
    for(let shelf=0;shelf<4;shelf++){
      const y=.56+shelf*.83;
      b.part("shelf-"+shelf,151,y,-2.48,25,.12,.82,copper,metal);
      if(shelf<3)for(let j=0;j<11;j++){
        const colors=[celadon,chalk,clay,copper],h=.61-.045*((shelf+j)%4);
        b.part("spines-"+shelf+"-"+j,140+2.2*j,y+.06+h/2,-2.36,2.12,h,.38,
          colors[(shelf*2+j)%4],{material:22,wx:.11,wy:.32});
      }
    }
    for(const x of [139,163]){
      b.part("shelf-end-"+x,x+Math.sign(x-151)*.34,2.22,-2.36,.16,3.72,.92,copper,metal);
      bench(b,"study-seat-"+x,x,21,Math.PI,clay);
    }
    for(const s of [-1,1]){
      b.part("book-lintel-"+s,151,6.18,10+s*9,54,.48,2.1,copper,metal);
      b.part("entry-lens-"+s,151,5.86,10+s*9,52,.16,.26,"warm",glow);
      b.light("reading-light-"+s,151,5.56,10+s*9,"warm",15,sconce);
    }
    const stars=[[130,12],[137,9],[143,9.7],[148,12.3],[158,13],[161,6.7],[151,5.3]];
    stars.forEach(function([x,z],i){
      b.ball("dipper-star-"+i,x,7.75,z,.73,.46,.73,i===3?"warm":chalk,glow);
      const [u,v]=stars[i===6?3:i+1];
      b.beam("dipper-line-"+i,[x,7.87,z],[u,7.87,v],.14,celadon,glow);
    });
    b.part("library-soffit",151,8.44,4,55,.4,122,navy,metal);
    volume(b,"north-stacks",151,-34,52,44,8.64,14.2,celadon,panes);
    volume(b,"south-stacks",151,48,51,32,8.64,7.6,clay,panes);
    b.part("sky-gallery",151,13.64,10,53,10,44,navy,{...panes,wx:4.29,wy:5});
    for(const s of [-1,1]){
      for(let j=0;j<9;j++){
        b.part("star-fin-"+s+"-"+j,151+26.72*s,13.64,-10+j*5,.32,10,1.97,
          j===4?copper:chalk,{...metal,yaw:1.16*s});
      }
      b.part("star-sign-"+s,151+27.92*s,11.37,10,.52,4.07,27,navy,metal);
      b.text("library-name-"+s,"SKY / LIBRARY",151+28.32*s,11.37,10,chalk,1.72,{yaw:s*Math.PI/2});
      b.part("library-ledge-"+s,151,13.09+s*4.53,-34,54,.41,45,chalk,stone);
    }
    b.part("stacks-coping",151,23.04,-34,53,.40,45,copper,metal);
    for(let i=0;i<5;i++){
      const z=-50+8*i;
      b.part("sawlight-"+i,151,24.14,z,45,1.8,7.21,navy,{...panes,wy:1.8});
      b.part("north-light-"+i,151,25.87,z-3.53,45,1.66,.15,celadon,{...panes,wy:1.66});
      for(const x of [128.5,173.5])b.triangle("cheek-"+i+"-"+x,
        [[x,25.04,z-3.53],[x,26.69,z-3.53],[x,25.04,z+3.52]],chalk,metal);
      b.part("light-scoop-"+i,151,26.02,z,46,.44,8.17,celadon,{pitch:.23,material:22});
    }
    roofPlant(b,"stacks-garden",151,52,16.63,41,17);
    plant(b,"rooftop-ginkgo",155,53,7.9,5.7,4.8,.45,"gold",17.42);
    plant(b,"rooftop-pine",139,52,5.2,4.3,4.2,-.77,"leaf",17.42);

    // The meridian, inclined equator and graduated brass band are drawn
    // in three independent planes, so the instrument reads from either avenue.
    b.cylinder("planetarium-drum",151,20.27,10,21.5,3.26,21.5,celadon,{...panes,wy:3.24});
    b.cylinder("planetarium-cornice",151,22.28,10,22,.76,22,copper,metal);
    b.ball("observatory",151,22.59,10,19.4,8.4,19.4,navy,metal);
    b.cylinder("planetarium-rim",151,23.21,10,19.8,.33,19.8,"warm",glow);
    const centre=[151,48,10],up=[0,1,0],rim=[.8,0,.6],chord=[-.6,0,.8];
    function arc(a,u,v,r){
      return centre.map((p,i)=>p+r*(Math.cos(a)*u[i]+Math.sin(a)*v[i]));
    }
    const tilt=[.72,.43589,.54],pole=[-.348712,.9,-.261534];
    function orbit(id,r,u,v,w,tint){
      const points=Array.from({length:36},(_,i)=>arc(i*Math.PI/18,u,v,r));
      b.ring(id,points,w,tint,metal);
    }
    orbit("meridian",21.63,chord,up,1.22,copper);
    orbit("equator",20.26,chord,tilt,.97,chalk);
    orbit("polar-circle",17.16,rim,up,.71,celadon);
    for(let k=0;k<24;k++){
      const a=k*Math.PI/12;
      b.beam("season-"+k,arc(a,chord,tilt,20.16),arc(a,chord,tilt,k%3?21.29:22.71),.42,
        k%3?copper:"warm",k%3?metal:glow);
    }
    b.beam("polar-axis",arc(0,pole,rim,-23),arc(0,pole,rim,26),1.38,navy,metal);
    b.ball("north-star",...arc(0,pole,rim,26),1.48,1.48,1.48,"warm",glow);
    b.ball("orrery-sun",...centre,6.28,6.28,6.28,[.97,.56,.18],{...glow,solid:true});
    b.ball("orrery-moon",...arc(.28,chord,tilt,20.26),2.74,2.74,2.74,chalk,stone);
    b.ball("orrery-planet",...arc(3.88,chord,tilt,20.26),3.12,3.12,3.12,celadon,metal);
    for(const s of [-1,1]){
      b.beam("instrument-foot-"+s,[151-9*s,22.62,10+12*s],arc(-Math.PI/2+s*.62,chord,up,21.63),1.84,copper,metal);
    }

    // The west lab keeps the service roof and splits at the same axis.
    sciencePrism(b,"west-lab",[[-192,-58],[-150,-58],[-150,-37],[-162,-37],
      [-162,-16],[-150,-16],[-150,3],[-192,3]],.36,6.68,navy,stone);
    sciencePrism(b,"lab-south",[[-192,17],[-150,17],[-150,58],[-192,58],
      [-192,48],[-181,48],[-181,29],[-192,29]],.36,6.68,clay,brick);
    bay("lab-court",-162,-26.5,19,Math.PI/2,celadon);
    bay("lab-door",-181,38.5,17,-Math.PI/2,navy);
    bay("lab-north",-171,3,36,0,navy);
    bay("lab-south-door",-171,17,36,Math.PI,celadon);
    b.part("lab-connector",-171,6.91,0,43,.46,117,chalk,stone);
    volume(b,"lab-upper",-171,-18,42,80,7.14,16.22,celadon,panes);
    volume(b,"lab-workshop",-171,40,42,36,7.14,8.2,navy,panes);
    roofService(b,"lab-roof",-171,0,24.1,[7,8]);
    b.light("lab-wash",-171,6.43,10,"warm",15,sconce);
    b.part("lab-fascia",-171,15.14,-18,43,.42,81,copper,metal);
    for(const s of [-1,1]){
      for(let i=0;i<8;i++)b.part("lab-blade-"+s+"-"+i,-171+s*21.42,15.18,-52+i*10,
        2.46,16.26,.34,chalk,{...metal,yaw:s*.57});
      b.part("lab-vault-"+s,-171+s*8,26.05,-31,17.15,.46,44,celadon,{roll:-s*.32,material:22});
    }
    b.part("lab-roof-light",-171,25.3,-31,8,3.88,43,navy,panes);
    b.part("lab-valance",-171,15.6,40,43,.52,37,chalk,stone);
    roofPlant(b,"lab-garden",-171,40,16.31,37,24);
    plant(b,"lab-tree",-173,42,6.28,5.42,4.67,.42,"leaf",17.1);

    sciencePrism(b,"south-sports-hall",[[-165.5,89],[-115,89],[-115,101],[-74,101],
      [-74,89],[-14.5,89],[-14.5,131],[-61,131],[-61,120],[-94,120],[-94,131],[-165.5,131]],.36,7,clay,brick);
    bay("gym-field",-94.5,101,38,Math.PI,navy);
    bay("gym-south",-77.5,120,30,0,celadon);
    volume(b,"gym-glass",-90,110,151,42,7,9.4,navy,{wx:8,wy:4.7});
    b.loft("sports-hall-arched-roof",[{y:16.4,points:[[-167,89],[-14,89],[-14,132],[-167,132]]},
      {y:25,points:[[-142,94],[-39,94],[-39,125],[-142,125]]}],"gold",{material:22});
    for(const s of [-1,1]){
      b.part("court-brow-"+s,-90,7.18,110+s*21,152,.48,4,chalk,stone);
      for(let i=0;i<11;i++){
        const x=-139+i*9.8;
        b.beam("court-rib-"+s+"-"+i,[x,16.4,s<0?89:132],[x,25.14,s<0?94:125],.54,chalk,metal);
        b.beam("court-strut-"+s+"-"+i,[x-4.58,7.38,110+s*21.83],[x,16.4,110+s*21.41],.52,celadon,metal);
      }
    }
    for(let i=0;i<11;i++)b.beam("gym-crest-"+i,[-139+i*9.8,25.14,94],[-139+i*9.8,25.14,125],.54,chalk,metal);
  }
  function civic(b){
    relayGarden(b);supportersGate(b);weatherStudio(b);
    site(b,"civic-hospital","北城综合医院",1140,-1818,"北门雨棚下的双门候诊厅，担架旁取号，薄荷绿 A 窗和橘色 B 窗分朝两向，南侧保留病房与院内花园",function(b){
      paving(b,"hospital-court",0,0,449,349);waitingHall(b);volume(b,"west-ward",-136,8,54,139,.36,91,"silver");volume(b,"east-ward",131,24,57,164,.36,112,"blue");volume(b,"south-treatment",-11,110,219,48,.36,41,"ivory");
      volume(b,"east-ward-setback",125,10,43,116,112.36,19,"silver");b.part("arrival-canopy",-13,6.4,-141,258,.6,31,"gold");b.part("emergency-canopy",167,5.6,88,53,.5,21,"red");b.text("hospital-title","CITY HOSPITAL",-18,15,-129,"white",4);b.text("emergency-title","ER",165,7.4,101,"white",2);
      b.part("red-cross-horizontal",134,122,105,14,3,.35,"red",{material:6,emission:.3,solid:false});b.part("red-cross-vertical",134,122,105,3,14,.35,"red",{material:6,emission:.3,solid:false});roofService(b,"ward-roof",126,19,132.2,[10,8]);roofPlant(b,"treatment-roof",-12,114,42.1,184,27);
      b.part("healing-garden",-6,.43,14,161,.12,107,"green",{material:7});plant(b,"garden-ginkgo",-47,24,11.2,5.3,5.7,-.7,"gold");plant(b,"garden-plane",43,-4,12.9,6.6,5.9,.6);bench(b,"family-seat",-15,42,0);bin(b,"hospital-bin",21,-153);b.light("emergency-light",165,4.4,99,"warm",37);
    },"health");
    site(b,"civic-school","北城中学与操场",1170,-1190,
      "从北街的双面钟下穿过教学楼，沿球场东西轴经实验廊和星图书廊抵达两条文化大道。图书室顶的浑仪将日月托在操场上空。",schoolCourt,"school");
    site(b,"civic-fire-police","消防站与社区警务",1590,-1708,"车库卷帘、训练塔、消防院与警务大厅分别设计，街道入口面向港区联络路",function(b){
      paving(b,"emergency-yard",0,0,229,496);
      volume(b,"fire-workshop-wing",-14,-121,164,65,.36,14,"brick",{wx:5.5,wy:3.3});
      b.part("garage-floor",-14,.30,-72,164,.12,32,"stone",{material:24,wx:2.8,wy:3});
      b.part("garage-roof",-14,9.25,-72,165,.56,34,"silver",{material:22,wy:.24});
      for(var side of [-1,1])b.part("garage-side-"+side,-14+side*81.75,4.64,-72,.50,8.56,32,"brick",{material:23,wx:.24,wy:.12});
      b.part("garage-lintel",-14,7.54,-55.75,164,2.95,.55,"ivory");
      [-86,-70,-54,-38,-22,-6,10,26,42,58].forEach(function(x,i){
        var start=x-4.7,end=x+4.7,left=i?x-11.3:-96,right=i===9?68:x+11.3;
        if(i===0)b.part("garage-west-end",(left+start)/2,3.14,-55.75,start-left,5.56,.55,"brick",{material:23});
        if(i<9)b.part("garage-pier-"+i,(end+right)/2,3.14,-55.75,right-end,5.56,.55,"brick",{material:23});
        else b.part("garage-east-end",(end+right)/2,3.14,-55.75,right-end,5.56,.55,"brick",{material:23});
        if(i!==5)b.part("garage-door-"+i,x,3.16,-55.67,9.4,5.6,.16,"red",{material:22,wy:.18});
        b.part("bay-label-"+i,x,6.55,-55.34,.74,.66,.035,"white",{material:8,glyph:String(i%10),solid:false});
        b.part("bay-lamp-"+i,x,5.87,-56.02,1.04,.074,.31,"warm",{material:6,emission:1.7,parameter:8,solid:false});
      });
      b.part("active-bay-wheel-stop",-6,.44,-84.6,2.3,.16,.25,"gold",{material:21});
      b.part("active-bay-gear-rack",-12.1,1.46,-73.8,.51,2.05,4.1,"silver",{material:21});
      [0,1,2].forEach(function(i){b.cylinder("bay-cylinder-"+i,-12.1,1.37,-75+i*1.05,.16,1.36,.16,"gold",{material:21});});
      volume(b,"fire-admin",-76,-190,38,59,.36,31,"ivory");volume(b,"training-tower",69,-144,24,31,.36,46,"stone");
      b.text("fire-name","FIRE / 119",-12,10.25,-55,"white",2.1);b.part("garage-apron",-14,.23,-23,176,.1,57,"asphalt",{material:11});
      volume(b,"police-headquarters",16,108,131,118,.36,26,"silver");volume(b,"police-top-wing",41,88,71,77,26.36,14,"blue");shell(b,"police-service-hall",-52,180,76,46,7.3,9);b.text("police-name","POLICE / 110",-45,6.2,204,"warm",1.8);roofService(b,"police-roof",41,88,41.1,[8,7]);plant(b,"yard-tree",-74,36,11.1,5.2,5.6,-.5);bin(b,"yard-bin",-86,64);
    },"emergency");
    site(b,"civic-media-homes","媒体区 · 立体住居",-331,-1667,"一栋曲尺住宅和两座高度不同的公寓沿媒体区生活街布置，沿街餐馆衔接央视总部",function(b){
      paving(b,"media-community",0,0,195,551);volume(b,"north-home",0,-196,153,53,.36,73,"ivory");volume(b,"middle-west-home",-53,-26,45,156,.36,58,"stone");volume(b,"middle-home-foot",2,40,71,35,.36,58,"stone");volume(b,"south-house",9,189,127,53,.36,42,"brick");
      balconies(b,"north-balconies",0,-169.5,7.1,[-49,-24,1,26,51],[9,22,35,48,61,71],1);balconies(b,"south-balconies",9,215.5,6.6,[-41,-20,1,22,43],[8,18,28,38],1);roofPlant(b,"L-roof-garden",-3,40,59.1,56,23);roofService(b,"north-services",-13,-196,74.1,[9,7]);storefront(b,"media-dining",9,217,70,"MEDIA DINING","gold");plant(b,"yard-tree",34,-51,12.3,5.9,5.6,-.6);bench(b,"yard-seat",32,-25,0);
    });
    site(b,"civic-media-north","央视北侧 · 媒体园区",-13,-1849,"两座斜顶工作楼、演播室和公共中庭把高层总部与街道连接起来",function(b){
      paving(b,"media-campus",0,0,325,248);volume(b,"west-editing",-98,-7,50,130,.36,86,"silver");volume(b,"east-editing",103,3,47,151,.36,68,"blue");volume(b,"north-studio",-7,-83,162,43,.36,26,"ivory");
      b.loft("west-sloping-roof",[{y:86.4,points:[[-124,-73],[-72,-73],[-72,60],[-124,60]]},{y:101,points:[[-119,-55],[-79,-55],[-84,43],[-116,43]]}],"gold");volume(b,"east-top-step",107,-12,34,93,68.36,17,"glass");b.part("public-court-lawn",-1,.42,22,110,.12,94,"green",{material:7});storefront(b,"studio-entry",-8,-60,74,"MEDIA STUDIO","teal");
      plant(b,"editing-tree",-27,21,13.8,6.4,6.2,.4);plant(b,"east-tree",36,42,11.3,5.2,5.8,-.5);bench(b,"editing-seat",-18,47,0);roofService(b,"studio-roof",-31,-83,27.1,[9,8]);b.part("communications-mast",104,96,-21,.6,22,.6,"silver");b.ball("satellite-dish",104,100,-21,4.3,2,4.3,"ivory",{pitch:.55});
    });
    site(b,"civic-zun-neighbours","中国尊街区 · 组团总部",716,-1855,"两座较低办公楼与街角商业退台衬托尊形主塔，天际线有明确的主次关系",function(b){
      paving(b,"zun-north-court",0,0,314,235);volume(b,"east-headquarters",108,-1,51,126,.36,193,"silver");volume(b,"east-headquarters-upper",102,-10,38,91,193.36,31,"glass");volume(b,"west-company",-71,-35,75,73,.36,118,"blue");volume(b,"north-podium",-15,-85,186,29,.36,11,"ivory");
      b.cylinder("west-round-crown",-71,123,-35,36,9,36,"gold",{parameter:.76});storefront(b,"north-bank",-18,-70,90,"CITY BANK","teal");roofService(b,"east-services",101,-10,225.1,[8,8]);roofPlant(b,"podium-garden",-11,-85,12.1,145,18);plant(b,"north-oak",29,-20,10.6,5.1,5.6,.4);bench(b,"entry-seat",31,0,0);
    });
    site(b,"civic-north-housing","北城大道 · 春燕里",1174,-2155,
      "西楼的线车牵着一只沙燕，双尾对准楼间风巷。穿过红砖门廊，沿花庭走到车站商店和东楼叠起的青瓷阳台。",springCourt);
    site(b,"civic-canal-community","运河西岸 · 口袋住宅",208,-1810,"紧凑的三栋住宅面向运河步道，斜屋顶、小露台和河畔长椅形成连续生活界面",function(b){
      paving(b,"canal-edge",0,0,160,326);volume(b,"north-house",-14,-112,100,41,.36,39,"ivory");volume(b,"middle-house",-31,-6,68,73,.36,56,"stone");volume(b,"south-house",-5,108,104,39,.36,32,"brick");
      balconies(b,"north-front",-14,-91.5,6.5,[-31,-10,11,32],[8,18,28,38],1);balconies(b,"south-front",-5,127.5,6.2,[-32,-10,12,34],[7,15,23,31],1);pitchedRoof(b,"south-roof",-5,108,111,44,33.1,5.1,"roof");roofService(b,"middle-roof",-31,-6,57.1,[7,8]);paving(b,"river-path",69,0,12,310);bench(b,"river-seat",69,27,Math.PI/2);plant(b,"river-willow",55,-68,11.2,5.7,5.3,1.1);
    });
    site(b,"civic-birdnest","北京国家体育场 · 鸟巢",-664,-1650,"椭圆看台、开放球场与交织钢梁形成鸟巢轮廓，外围公共环廊与城市公园相连",function(b){
      // Only the 59.5 m × 2.5 m corner protruded into the last lane
      // before Science West. Keep the ring, paths and entire east apron.
      paving(b,"stadium-plinth",0,-1.25,411,520.5,"ivory");
      paving(b,"stadium-plinth-return",29.75,260.25,351.5,2.5,"ivory");var count=48;
      for(var ring=0;ring<8;ring++){var innerX=63+ring*9,innerZ=105+ring*11,outerX=innerX+9,outerZ=innerZ+11,y=2+ring*4.8;for(var i=0;i<count;i++){var a=i*2*Math.PI/count,c=(i+1)*2*Math.PI/count;b.triangle("stand-"+ring+"-"+i+"a",[[Math.cos(a)*innerX,y,Math.sin(a)*innerZ],[Math.cos(c)*innerX,y,Math.sin(c)*innerZ],[Math.cos(c)*outerX,y+4,Math.sin(c)*outerZ]],"red",{material:5,glyph:"="});b.triangle("stand-"+ring+"-"+i+"b",[[Math.cos(a)*innerX,y,Math.sin(a)*innerZ],[Math.cos(c)*outerX,y+4,Math.sin(c)*outerZ],[Math.cos(a)*outerX,y+4,Math.sin(a)*outerZ]],"red",{material:5,glyph:"="});}}
      for(var i=0;i<24;i++){var a=i*2*Math.PI/24,h=48+Math.cos(a*2)*10,foot=[Math.cos(a)*154,.36,Math.sin(a)*215],top=[Math.cos(a+.085)*149,h,Math.sin(a+.085)*208],other=[Math.cos(a+.48)*150,40+Math.cos((a+.48)*2)*10,Math.sin(a+.48)*211];b.beam("main-column-"+i,foot,top,2.5,"silver");b.beam("woven-diagonal-"+i,foot,other,2.1,"silver");b.beam("top-weave-"+i,top,[Math.cos(a+.70)*142,44+Math.cos((a+.7)*2)*10,Math.sin(a+.70)*202],2.4,"ivory");b.beam("upper-inward-strut-"+i,top,[Math.cos(a+.10)*91,39,Math.sin(a+.1)*141],1.6,"silver");}
      [17,31,43].forEach(function(y,index){b.ring("outer-ring-"+index,G.polygon(153-index*2,214-index*3,48).map(function(p){return [p[0],y+Math.cos(Math.atan2(p[1],p[0])*2)*5,p[1]];}),1.8,"silver");});
      for(var i=0;i<48;i++){var a=i*2*Math.PI/48,c=a+.29,d=a-.34,outer=[Math.cos(a)*149,45+Math.cos(a*2)*7,Math.sin(a)*208],inner=[Math.cos(c)*93,37+Math.cos(c*2)*2,Math.sin(c)*142];b.beam("facade-crossing-up-"+i,[Math.cos(a)*154,3.5,Math.sin(a)*215],[Math.cos(c)*150,44+Math.cos(c*2)*7,Math.sin(c)*209],1.0,"ivory");b.beam("facade-crossing-down-"+i,[Math.cos(a)*153,33+Math.cos(a*2)*5,Math.sin(a)*212],[Math.cos(d)*154,9.5,Math.sin(d)*214],1.1,"silver");b.beam("roof-woven-in-"+i,outer,inner,1.0,"ivory");b.beam("roof-woven-out-"+i,outer,[Math.cos(d)*94,38+Math.cos(d*2)*2,Math.sin(d)*143],.9,"silver");}
      b.ring("roof-inner-rim",G.polygon(93,142,48).map(function(p){return [p[0],37+Math.cos(Math.atan2(p[1],p[0])*2)*2,p[1]];}),1.2,"ivory");
      b.cylinder("running-track",0,.45,0,63,.06,105,"red",{material:7});b.part("pitch",0,.55,0,68,.08,105,"green",{material:7});b.part("centre-line",0,.615,0,68,.03,.15,"white",{solid:false});b.ring("centre-circle",G.polygon(9.15,9.15,36).map(function(p){return [p[0],.615,p[1]];}),.10,"ivory",{solid:false});
      [-1,1].forEach(function(s){b.part("goal-bar-"+s,0,3.03,s*52.5,7.32,.12,.12,"white");[-1,1].forEach(function(t){b.part("goal-post-"+s+"-"+t,t*3.60,1.81,s*52.5,.12,2.44,.12,"white");});for(var j=0;j<10;j++)b.beam("goal-net-"+s+"-"+j,[-3.6+j*.8,3,s*52.5],[-3.6+j*.8,.62,s*54],.018,"silver",{solid:false});});
      b.text("stadium-title","BIRD'S NEST",0,8,229,"warm",4);b.light("stadium-wash-a",-131,8,145,"warm",70);b.light("stadium-wash-b",131,8,145,"warm",70);plant(b,"stadium-tree-a",-173,192,10.4,5.1,5.7,.7);plant(b,"stadium-tree-b",173,-171,11.6,5.8,5.2,-.6);
    },"landmark","https://www.herzogdemeuron.com/projects/226-national-stadium/");
  }
  function culture(b){
    site(b,"culture-south-business","文化横街 · 层叠商务街",1212,-205,"两座不同截面的办公楼和退台商业围绕文化轴布置，空中花园、临街商店和步行院落相接",function(b){
      paving(b,"business-court",0,0,397,344);volume(b,"west-office",-111,-25,59,150,.36,161,"silver");volume(b,"west-top-step",-117,-39,40,111,161.36,28,"glass");b.cylinder("east-tri-lobe-office",121,90,-23,46,179,61,"blue",{material:1,wx:4.0,wy:4.2,parameter:.83});
      volume(b,"north-retail",-2,-131,243,41,.36,15,"ivory");volume(b,"south-retail",-3,114,231,55,.36,21,"stone");volume(b,"south-retail-top",-28,107,167,36,21.36,9,"glass");storefront(b,"restaurants",-1,143,107,"FOOD / DESIGN","gold");roofPlant(b,"retail-roof-bed",-13,105,31.1,135,24);roofService(b,"west-office-roof",-117,-39,190.1,[8,10]);
      plant(b,"court-plane",-11,1,13.4,6.8,6.1,-.5);bench(b,"business-seat",-15,22,0);bin(b,"business-bin",6,20);
    });
    site(b,"culture-north-corners","平安商圈 · 错角双塔",1107,-589,"切角金融楼和偏转玻璃楼衬托平安主塔，街边两层餐饮与通透入口形成紧凑街区",function(b){
      paving(b,"office-court",0,0,347,274);b.loft("chamfered-financial",[{y:.36,points:G.roundedRectangle(37,57,12).map(function(p){return [p[0]-99,p[1]-26];})},{y:213,points:G.roundedRectangle(28,41,10).map(function(p){return [p[0]-106,p[1]-35];})}],"silver",{material:1,wx:4.1,wy:4.4,trim:"ivory"});
      volume(b,"east-offset-office",104,-21,63,130,.36,153,"glass",{yaw:.08});volume(b,"east-offset-top",109,-33,43,102,153.36,31,"blue",{yaw:.08});volume(b,"south-dining",-3,87,206,43,.36,10,"brick");storefront(b,"business-dining",-3,110,91,"BUSINESS TABLE","gold");roofPlant(b,"restaurant-roof",-4,87,11.1,164,27);plant(b,"bank-square-oak",-3,17,10.3,5.1,4.8,.5);bench(b,"bank-seat",-1,35,0);
    });
    site(b,"culture-east-living","文化轴东侧 · 街墙住区",1567,-330,"两座住宅和社区商业在文化大道东侧组成生活街墙，阳台、晒台与低层花园使办公区有居民生活",function(b){
      // Culture Street crosses the court at local z=-80. Stop both
      // plinths at its kerbs to keep the 28 m carriageway on asphalt.
      paving(b,"east-court-north",0,-181.5,197,175);
      paving(b,"east-court",0,101.5,197,335);
      volume(b,"north-home",-3,-174,119,54,.36,82,"ivory");volume(b,"middle-long-home",42,40,45,171,.36,71,"stone");volume(b,"south-home",-13,192,123,45,.36,56,"silver");
      balconies(b,"north-front",-3,-147,7,[-39,-13,13,39],[9,21,33,45,57,69,80],1);balconies(b,"south-front",-13,214.5,7,[-40,-13,14,41],[8,20,32,44,55],1);volume(b,"community-shop",-44,19,39,111,.36,9,"brick");storefront(b,"home-shop",-44,76,35,"DAILY MART","gold");roofPlant(b,"north-green-roof",-3,-174,83.1,83,33);roofService(b,"middle-roof",42,-20,72.1,[8,11]);plant(b,"yard-camphor",-1,91,12.5,5.9,6.3,-.7);bench(b,"yard-seat",-1,112,0);
    });
    site(b,"culture-east-business","东大道 · 三棱商务楼",1569,-1132,"三棱塔冠和水平退台的办公室沿东大道布置，底层咖啡、前庭与绿化衔接港区",function(b){
      paving(b,"business-ground",0,0,201,429);b.loft("triangular-office",[{y:.36,points:[[-69,-129],[70,-108],[11,-18]]},{y:154,points:[[-53,-123],[51,-111],[8,-40]]},{y:173,points:[[-41,-116],[32,-111],[7,-57]]}],"blue",{material:1,wx:4.1,wy:4.2,trim:"silver"});volume(b,"south-stepped-office",-2,89,121,108,.36,76,"stone");volume(b,"south-upper",11,73,82,73,76.36,31,"glass");
      volume(b,"coffee-base",-15,-4,139,39,.36,8,"ivory");storefront(b,"coffee-front",-15,17,68,"WORK CAFE","gold");roofPlant(b,"office-terrace",-38,115,77.1,16,41);roofService(b,"south-services",11,73,108.1,[9,8]);plant(b,"entry-tree",56,32,10.7,5.2,4.7,.4);bench(b,"work-seat",38,32,Math.PI/2);
    });
    site(b,"culture-library-museum","文化轴 · 图书馆与城市博物馆",1250,147,"悬挑图书馆、折面博物馆和开放的下层公共街在大剧院北侧形成文化组团",function(b){
      paving(b,"cultural-square",0,0,309,314);volume(b,"library-west-leg",-88,-58,33,117,.36,16,"stone");volume(b,"library-east-leg",66,-58,31,117,.36,16,"stone");volume(b,"library-upper-hall",-11,-58,194,127,16.36,24,"ivory",{wx:7.5,wy:5});b.part("library-canopy",-11,14.6,19,206,.6,34,"gold");
      b.loft("museum-large",[{y:.36,points:[[-120,57],[-62,25],[34,35],[42,135],[-69,144]]},{y:28,points:[[-104,66],[-48,43],[22,46],[26,123],[-54,128]]},{y:42,points:[[-81,72],[-34,57],[3,61],[2,111],[-48,111]]}],"silver",{material:5,glyph:"/"});
      volume(b,"museum-cafe",91,94,52,79,.36,11,"glass",{wx:6,wy:5});storefront(b,"cafe",91,134,43,"MUSEUM CAFE","gold");b.text("library-title","CITY LIBRARY",-10,30,8,"warm",3.3);plant(b,"library-tree",-98,7,11.3,5.6,4.9,-.5);bench(b,"library-seat",-85,29,0);b.light("under-library-light",-13,10,-25,"warm",42);
    },"culture");
    site(b,"culture-axis-gardens","文化轴绿带与河岸",0,0,"广场树阵、草地、花坛、可通行的运河步桥和河岸座椅把文化建筑连成公共空间",function(b){
      [[1001,-222,9.8,4.3,4.8],[1044,-128,10.7,5,4.7],[1005,1,11.1,4.8,5.2],[1047,154,11.7,5.6,5.0],[1002,294,12.4,5.5,5.8],[1048,424,10.6,5.1,4.9]].forEach(function(v,i){plant(b,"axis-tree-"+i,v[0],v[1],v[2],v[3],v[4],i%2?.5:-.4);bench(b,"axis-seat-"+i,v[0]+5,v[1]+8,0);});
      var crossing=[[267,.25,652],[299,3.05,652],[465,3.05,652],[496,.25,652]];
      walkway(b,"canal-footbridge",crossing,12,"ivory");
      [300,464].forEach(function(x,i){
        b.part("bridge-abutment-"+i,x,1,652,5,3.88,13,"stone");
        b.part("bridge-cap-"+i,x,2.78,652,6,.4,13,"silver");
      });
      [-1,1].forEach(function(side){
        var rail=crossing.map(function(p){return [p[0],p[1]+1.2,p[2]+5.9*side];});
        rail.slice(1).forEach(function(p,i){b.beam("bridge-rail-"+side+"-"+i,rail[i],p,.14,"silver");});
      });
      b.part("river-rest-platform",1290,.22,648,112,.44,25,"ivory",{material:2});bench(b,"river-seat",1270,649,0);bench(b,"river-seat-east",1309,649,0);bin(b,"river-bin",1318,649);plant(b,"river-plane",1260,638,12.4,5.6,5.4,.7);
    },"park");
  }
  function walkway(b,id,points,width,tint){for(var i=0;i<points.length-1;i++){var a=points[i],c=points[i+1],dx=c[0]-a[0],dy=c[1]-a[1],dz=c[2]-a[2],length=Math.hypot(dx,dy,dz);b.part(id+"-"+i,(a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2,width,.24,length+.25,tint||"stone",{material:2,wx:2.4,wy:2.7,yaw:Math.atan2(dx,dz),pitch:-Math.asin(dy/length)});}}
  // Shape the low shore between the original lake path and the water.
  // These shelves are walked on. Each ring follows the irregular contour
  // below it; all exposed surfaces face up even on the steeper rock edges.
  function irisShore(b){
    var pine=[.1,.31,.24],tea=[.31,.49,.24],sedge=[.6,.64,.26],stone=[.39,.4,.33];
    var amber=[.86,.45,.16],bark=[.29,.22,.15],larch=[.17,.37,.29];
    var grass={material:7},granite={material:41,wx:.77,wy:.47};
    var leaves={material:4,solid:false,detail:6};
    function ridge(id,x,z,rx,rz,turn,y,top){
      var c=Math.cos(turn),s=Math.sin(turn);
      var rim=G.polygon(rx,rz,12,turn,a=>1+.123*Math.sin(3*a)+.076*Math.cos(5*a+.62));
      var ring=(scale,h,shift)=>rim.map(([u,v])=>[x+u*scale+shift*c,h,z+v*scale-shift*s]);
      var toe=ring(1,.067,0),ledge=ring(.74,.42,rx*.08),crest=ring(.42,y,rx*.12);
      for(var i=0;i<rim.length;i++){
        var j=(i+1)%rim.length;
        b.triangle(id+"-toe-"+i,[toe[i],ledge[i],toe[j]],stone,granite);
        b.triangle(id+"-rock-"+i,[ledge[i],ledge[j],toe[j]],stone,granite);
        b.triangle(id+"-slope-"+i,[ledge[i],crest[i],ledge[j]],top,grass);
        b.triangle(id+"-grass-"+i,[crest[i],crest[j],ledge[j]],top,grass);
        b.triangle(id+"-top-"+i,[crest[i],[x+rx*.12*c,y,z-rx*.12*s],crest[j]],top,grass);
      }
    }
    ridge("reed-point",81,63,21,9.8,1.03,1.21,tea);
    ridge("heron-spit",86,-61,22,11.38,-.97,1.94,larch);
    ridge("north-hummock",-39,-124,32.4,10,.14,2.28,tea);
    ridge("maple-point",-97,-94,19,9,.72,1.46,larch);
    ridge("juniper-bank",-90,53,17,8,-.57,1.16,tea);
    ridge("reed-bed",28,106,10.28,17.26,.39,1.12,tea);
    // Tall, narrow metasequoias follow the outside of the shore. The
    // lower branches begin above eye level. Keep the footpaths open.
    for(var [i,[x,z,h,w,tone,y]] of [
      [82,61,15.3,3.48,larch,1.21],[79.5,66,10.45,3.12,tea,1.21],
      [85.3,-61,16.36,4.09,amber,1.94],[89.79,-57.31,12.3,3.49,larch,1.94],
      [-41,-124,18.7,4.3,pine,2.28],[-31,-125,14.63,4.2,tea,2.28],
      [-100,-92,14.4,4.32,amber,1.46],[-95,-95,12.75,3.26,tea,1.46],
      [-89,54,9.86,3.66,larch,1.16],[29,106,10.52,3.57,amber,1.12],
      [-133,-142,19.7,5.51,pine],[-146,-150,15.61,4.4,larch],[-125,-163,23.6,5.6,tea],
      [-89,-168,18.9,5.22,amber],[-77,-183,21.4,4.68,pine],[-21,-177,16.47,5.4,larch],
      [-8,-171,18.14,4.65,pine],[44,-153,15.73,4.82,amber],[55,-165,21.46,5.3,larch],
      [121,-133,22.14,5.73,pine],[131,-104,13.38,4.52,tea],[136,-84,20.14,5.43,amber],
      [163,-18,21.52,6.1,pine],[171,-6,16.43,4.57,tea],[178,9,18.33,5.34,larch],
      [141,55,16.73,5.46,amber],[134,74,19.14,6.23,pine],[146,79,15.37,4.46,larch],
      [125,136,20.4,5.44,larch],[112,147,14.1,3.95,amber],[132,152,17.8,5,pine],
      [-187,96,15.45,4.04,pine],[-195,85,21.4,6.09,tea],[-195,-3,16.23,4.84,larch],
      [-179,-19,22.23,5.12,pine],[-171,-66,19.6,5.36,larch],[-185,-52,15.71,3.58,amber]
    ].entries()){
      var id="redwood-"+i,base=y||.09;
      b.cylinder(id+"-trunk",x,base+.28*h-.075,z,.37,.56*h+.25,.37,bark,{material:26,parameter:.47});
      for(var j=0;j<4;j++){
        var rx=w*(1-j*.173),tint=tone.map(q=>q*(.75+j*.13));
        b.cylinder(id+"-fan-"+j,x+j*.13,base+h*(.422+j*.15),z,rx,.304*h,rx*.9,tint,
          {...leaves,parameter:.087,yaw:.96*i+j*.45});
      }
    }
    // Wet stones and stands of rushes break the old elliptical edge.
    // The inner cove stays open in front of the pavilion and the pier.
    for(var [i,[x,z,dir]] of [[91,40,1.1],[72,74,.81],[85,-87,1.04],[91,-39,-1.28],
      [-9,-137,.26],[-69,-118,.53],[-95,-82,.79],[-98,48,-.44],
      [21,98,.27],[45,89,.62],[66,79,.71],[-86,-63,.94]].entries()){
      var id="rushes-"+i,c=Math.cos(dir),s=Math.sin(dir);
      for(var j=-2;j<=2;j++){
        var a=2.68*j,u=x+a*c,v=z-a*s,r=1.24+.33*Math.cos(j*3.45+i);
        b.ball(id+"-rock-"+j,u,.069,v,r,.27+r*.15,.79*r,j%2?siltTone(i):stone,{...granite,yaw:dir});
        for(var k=0;k<3;k++){
          var h=1.03+.65*Math.sin(j*1.19+i+k*.76),p=u+1.51*s+.43*k*c,q=v+1.51*c-.43*k*s;
          b.triangle(id+"-reed-"+j+"-"+k,[[p-.17,.07,q-.12],[p+.21,.07,q+.12],
            [p+.24*k,h+.56,q+.33*k]],k===1?sedge:tea,{material:0,solid:false});
        }
      }
    }
    function siltTone(i){return i%2?[.51,.46,.34]:[.54,.53,.49];}
  }

  function irisLanding(b){
    var wood={material:26,wx:.29,wy:1.17},bronze={material:21},lit={material:6,solid:false,emission:1.14};
    var pine=[.11,.31,.3],teak=[.52,.29,.14],red=[.77,.24,.13],canvas=[.94,.81,.58],amber=[1,.66,.22];
    // A turning pier and a low blind face the gap between the two islands.
    // The first plank is below the pavilion slab; the last runs into the fan.
    var points=[[64,114],[62,105],[54,101],[46,99],[42,92],[41,83]];
    for(var i=1;i<points.length;i++){
      var [x,z]=points[i],[u,v]=points[i-1],id="pier-"+i;
      b.part(id,(x+u)/2,.301,(z+v)/2,3.52,.25,Math.hypot(x-u,z-v)+.15,teak,{...wood,yaw:Math.atan2(x-u,z-v)});
      if(i<points.length-1)b.cylinder(id+"-turn",x,.295,z,1.79,.25,1.79,teak,wood);
      if(i===2||i===4){
        for(var d of [-1,1]){
          var a=x+2.11*d,c=z-1.17*d;
          b.cylinder(id+"-bollard-"+d,a,.79,c,.22,1.49,.22,pine,bronze);
          b.cylinder(id+"-lamp-"+d,a,1.54,c,.26,.28,.26,amber,lit);
        }
      }
    }
    b.cylinder("blind-deck",41,.236,77,9.62,.35,7.38,teak,wood);
    var last;
    for(var i=0;i<17;i++){
      var t=(i-8)*.176,x=41+9.25*Math.sin(t),z=77-7*Math.cos(t);
      b.cylinder("blind-pile-"+i,x,.62,z,.135,1.23,.135,pine,bronze);
      var here=[x,1.21,z];
      if(i)b.beam("blind-rail-"+i,last,here,.13,canvas,wood);
      last=here;
    }
    for(var x of [36,46])bench(b,"reed-seat-"+x,x,75.28,Math.PI,canvas,.399);

    // A narrow lake skiff moored to the east lip. The pitched gunwales,
    // split hull and sail share the mast step, not an invisible floating base.
    var hull=[[50.51,.66,66.83],[53.9,.87,64.4],[57.43,.64,66.85],[58,.64,80],
      [55,1.27,85.4],[51.57,.65,80]];
    var keel=hull.map(([x,y,z])=>[54.34+.59*(x-54.34),.108,74+.77*(z-74)]);
    var inset=hull.map(([x,y,z])=>[54.33+.86*(x-54.33),.456,74+.94*(z-74)]);
    for(var i=0;i<hull.length;i++){
      var j=(i+1)%hull.length,id="skiff-"+i;
      b.triangle(id+"-port",[keel[i],hull[i],hull[j]],pine,bronze);
      b.triangle(id+"-bow",[keel[i],hull[j],keel[j]],pine,bronze);
      b.triangle(id+"-trim",[hull[i],hull[j],inset[j]],red,wood);
      b.triangle(id+"-coaming",[hull[i],inset[j],inset[i]],red,wood);
      b.triangle(id+"-floor",[inset[i],inset[j],[54.33,.456,74]],teak,wood);
    }
    b.ring("skiff-gunwale",hull,.16,canvas,wood);
    // The low shelf can be regained directly from the shallows. Split
    // the boarding step so a passenger can cross the raised gunwale
    // and get back up from either side without having to vault it.
    b.part("skiff-landing",49.37,.28,78.29,5.24,.266,3.77,teak,wood);
    b.part("skiff-heel",49.14,.48,78.29,3.18,.173,3.23,canvas,wood);
    b.part("skiff-plank",51.61,.663,78.29,3.92,.218,2.84,teak,wood);
    b.beam("mooring",[49.72,1.18,74.66],hull[5],.088,canvas,{material:26,solid:false});
    b.cylinder("skiff-mast",54,.5+7.16,74,.13,14.54,.13,teak,wood);
    var peak=[54,14.52,74],tack=[54,3.49,74],clew=[54,3.38,82.73],stay=[54,3.52,65.85];
    var fill=[52.61,7.32,76.54],jib=[54.91,6.43,71.64];
    for(var [i,[tip,fold,tone]] of [[clew,fill,canvas],[stay,jib,red]].entries()){
      b.triangle("sail-head-"+i,[peak,tack,fold],tone,{material:13,wx:.53,wy:.39});
      b.triangle("sail-leech-"+i,[peak,fold,tip],tone,{material:13,wx:.53,wy:.39});
      b.triangle("sail-foot-"+i,[tack,tip,fold],tone,{material:13,wx:.53,wy:.39});
      b.beam("sail-boom-"+i,tack,tip,.14,teak,wood);
    }
    b.beam("sail-string",peak,hull[4],.06,canvas,wood);
    b.beam("sail-stay",peak,hull[1],.06,canvas,wood);
    b.cylinder("mast-light",54,14.94,74,.23,.41,.23,amber,lit);
  }

  function lakeReeds(b){
    var willow=[.32,.55,.27],sun=[.63,.74,.27],lichen=[.21,.38,.29],silt=[.37,.38,.29];
    var iris=[.56,.46,.87],chalk=[.98,.88,.67],pink=[.97,.43,.48];
    var soil={material:7},wood={material:26},leaf={material:4,detail:6,solid:false};
    var soft={material:0,solid:false},copper={material:21,solid:false};
    // Two uneven, low banks sit below the old swift flight path. Give
    // each a shallow stone lip and leave the middle reach open to view.
    function bank(id,x,z,rx,rz){
      b.cylinder(id+"-toe",x,.17,z,rx,.38,rz,silt,{material:41,parameter:.94});
      b.cylinder(id+"-bed",x,.439,z,rx*.89,.21,rz*.86,lichen,soil);
      b.cylinder(id+"-moss",x,.575,z,rx*.72,.10,rz*.7,willow,soil);
    }
    bank("willow-key",-64,-32,18.9,10.9);
    bank("willow-spur",-51,-26,12.6,8.1);
    bank("peach-key",36,9,17.41,12.65);
    bank("peach-spit",51,4,9.65,6.17);
    plant(b,"peach-left",30,12,8.7,5.67,4.96,-1.4,pink,.58);
    plant(b,"peach-right",42,5,11.69,6.85,5.36,1.35,[.99,.71,.53],.58);
    plant(b,"peach-sapling",50,3,5.88,3.66,3.51,1,[.79,.31,.31],.58);
    plant(b,"willow-low",-51,-26,7.68,4.8,3.97,1,willow,.58);
    b.beam("willow-trunk",[-64,.49,-32],[-66,6.1,-31],1.56,[.32,.24,.18],wood);
    b.beam("willow-bole",[-66,6.1,-31],[-64,10.6,-31],1.17,[.32,.24,.18],wood);
    for(var i=0;i<8;i++){
      var a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a),x=-65+c*6.6,z=-31+s*5.37;
      var h=10.41+1.29*Math.sin(2.41*i),id="bough-"+i;
      b.beam(id+"-limb",[-65.55,7.11,-31],[x,h-.15,z],.61,[.34,.26,.19],wood);
      b.ball(id+"-crown",x,h,z,5.33,3.28,4.71,i%2?willow:lichen,leaf);
      b.ball(id+"-sun",x+.37,h+2.14,z,4.26,2.34,3.88,i%2?sun:willow,leaf);
      for(var j=-1;j<=1;j++){
        var top=[x+2.58*c-j*1.43*s,h-.83,z+2.37*s+j*1.43*c];
        var bend=[top[0]+1.42*c,h-3.61,top[2]+1.33*s],r=.84+.38*j;
        var tip=[bend[0]+.48*c,1.45+Math.abs(Math.cos(2.46*i+j))*2.6,bend[2]+.4*s];
        var tint=j===0?sun:willow;
        b.beam(id+"-spray-"+j,top,bend,r,tint,leaf);
        b.beam(id+"-strand-"+j,bend,tip,r*.74,tint,{...leaf,parameter:.21});
      }
    }
    // The stem, flower and pad share a common centre. Cluster them
    // in shallows; the oval gaps keep the reflections readable.
    for(var [i,[x,z,r]] of [[-86,-21,5],[-54,-5,3.5],[-33,-28,4],[21,22,4.7],
      [58,16,3.4],[39,-11,3.2],[56,67,4.8],[-104,-63,3.76]].entries()){
      for(var j=0;j<6;j++){
        var id="lily-"+i+"-"+j,a=2.4*j+i,d=Math.sqrt(j/5)*r,u=x+Math.cos(a)*d,v=z+d*.8*Math.sin(a);
        b.cylinder(id+"-pad",u,.244,v,.84,.074,.62,j%2?willow:lichen,{...soft,yaw:a});
        if(j%3!==0)continue;
        b.cylinder(id+"-stalk",u,.42,v,.047,.35,.047,willow,soft);
        for(var k=0;k<5;k++){
          var t=k*Math.PI*.4;
          b.ball(id+"-petal-"+k,u+.27*Math.sin(t),.72,v+.27*Math.cos(t),.21,.36,.17,i%2?chalk:pink,
            {...soft,yaw:t,pitch:.79});
        }
        b.ball(id+"-heart",u,.68,v,.19,.18,.19,[1,.64,.18],soft);
      }
    }
    // The old west bed keeps its stone boundary. It follows the length
    // of the footpath, with a continuous run of irises along the rail.
    for(var [i,[x,z,r,h,color]] of [[-157,16,4.6,4.12,iris],[-167,22,5.8,3.76,willow],[-162,32,5.4,5.12,pink],
      [-155,43,4.62,3.75,willow],[-167,48,5.73,5.7,iris],[-164,58,5.95,3.43,pink]].entries()){
      var id="iris-bed-"+i;
      b.ball(id+"-leaves",x,1.08,z,r,1.31,r*1.3,lichen,leaf);
      for(var j=-2;j<=2;j++){
        var u=x+.28*r*j,v=z+Math.sin(j*2.3)*r*.77,y=h+.67*Math.cos(j+i);
        b.beam(id+"-blade-"+j,[u,.68,v],[u+.45,y,v+.22],.23,willow,copper);
        b.ball(id+"-flag-"+j,u+.43,y+.13,v+.24,.65,.84,.55,color,soft);
        b.ball(id+"-eye-"+j,u+.86,y+.38,v+.28,.41,.26,.31,chalk,soft);
      }
    }
  }

  // Close the missing western arc of the lake walk. The two ends meet
  // the original boardwalk at the zoo trail and the hill foot, respectively.
  var LAKE_ARC=[[-144,.369,90],[-143,.37,77],[-139,.45,63],[-132,1.25,49],
    [-124,2.96,35],[-117,5.08,20],[-113,6.86,4],[-112,7.26,-10],
    [-115,6.56,-24],[-121,4.83,-39],[-130,2.8,-53],[-140,1.15,-67],
    [-148,.47,-81],[-151,.369,-92]];
  function lakeArc(b){
    var plank={material:26,wx:.28,wy:1.3},metal={material:21},rock={material:41,wx:1.24,wy:.54};
    var teak=[.59,.37,.19],spruce=[.11,.29,.27],warm=[1,.73,.34],pale=[.78,.74,.58];
    var glow={material:6,emission:1.12,solid:false};
    function lift([x,y,z],h){return [x,y+h,z];}
    var strip=LAKE_ARC.map(function(p,i,list){
      var a=list[Math.max(0,i-1)],c=list[Math.min(i+1,list.length-1)],dx=c[0]-a[0],dz=c[2]-a[2];
      var width=(i===6||i===7?4.76:2.92)/Math.hypot(dx,dz);
      return [-1,1].map(d=>[p[0]-d*width*dz,p[1],p[2]+d*width*dx]);
    });
    for(var i=0;i<strip.length;i++){
      var q=strip[i],id="iris-bridge-"+i;
      if(i){
        var prev=strip[i-1];
        b.triangle(id+"-deck",[prev[0],prev[1],q[0]],teak,plank);
        b.triangle(id+"-deck-b",[prev[1],q[1],q[0]],teak,plank);
      }
      if(i>=2&&i<=11){
        b.beam(id+"-tie",lift(q[0],-.34),lift(q[1],-.34),.5,spruce,metal);
      }
      for(var j=0;j<2;j++){
        var end=q[j],tag=id+"-"+j,span=i>2&&i<=11;
        if(i>=3&&i<=10){
          var x=end[0],z=end[2],h=end[1]-.24;
          b.cylinder(tag+"-foot",x,.2,z,.62,.47,.62,pale,rock);
          b.cylinder(tag+"-post",x,h*.5+.035,z,.29,h,.29,spruce,metal);
          b.beam(tag+"-cap",lift(end,-.38),lift(end,1.26),.21,spruce,metal);
          b.cylinder(tag+"-wick",x,end[1]+1.35,z,.152,.3,.152,warm,glow);
        }
        if(span){
          for(var rise of [.56,1.06])
            b.beam(tag+"-rail-"+rise,lift(prev[j],rise),lift(end,rise),.125,teak,plank);
        }
        if(i>1&&i<=12){
          b.beam(tag+"-rim",lift(prev[j],-.13),lift(end,-.13),.29,spruce,metal);
          b.beam(tag+"-gold",lift(prev[j],-.35),lift(end,-.35),.096,warm,glow);
        }
        if(i===2||i===11)b.beam(tag+"-end",lift(end,-.35),lift(end,1.18),.22,spruce,metal);
      }
    }
    // Timber arch ribs follow the same horizontal turn as the deck.
    // A diagonal strut at each span carries the observation bay above.
    for(var side=0;side<2;side++){
      var foot;
      for(var k=3;k<=10;k++){
        var a=strip[k][side],id="iris-rib-"+side+"-"+k;
        var low=lift(a,-.43-.0019*(k-6.5)**4-.85*Math.abs(k-6.5)/3.5);
        low[1]=Math.max(.25,low[1]);
        if(foot)b.beam(id+"-arch",foot,low,.33,teak,plank);
        if(k>3&&k<10)b.beam(id+"-fan",foot,lift(a,-.29),.19,pale,metal);
        foot=low;
      }
    }
  }

  function lakePavilion(b){
    var jade=[.075,.34,.31],gold=[.93,.6,.21],bone=[.84,.74,.53],oxide=[.55,.19,.12];
    var tile={material:22,wx:.37,wy:.33},pine={material:26},metal={material:21};
    var glass={material:6,emission:.95,solid:false};
    b.part("birdwatch-pavilion-floor",69,.32,126,30,.4,25,"ivory",{material:41,wx:1.72,wy:1.12});
    // Each original column stays on its footing. Forked brackets meet
    // the two long roof beams well above the seating and woodland route.
    for(var [i,[x,z]] of [[56,116],[82,117],[56,136],[82,136]].entries()){
      var id="pavilion-column-"+i;
      b.cylinder(id,x,2.94,z,.16,5.28,.16,oxide,pine);
      b.cylinder(id+"-neck",x,4.54,z,.27,.39,.27,gold,metal);
      b.part(id+"-block",x,5.1,z,1.64,.55,1.28,oxide,pine);
      for(var d of [-1,1])b.beam(id+"-fork-"+d,[x,4.12,z],[x+2.84*d,5.48,z],.29,oxide,pine);
      b.part(id+"-beam",x,5.56,z,6.52,.42,.76,bone,pine);
      b.cylinder(id+"-light",x+(x<69?-2.21:2.21),4.57,z,.45,1.69,.45,[1,.51,.25],glass);
    }
    for(var x of [56,82])b.part("pavilion-rafter-"+x,x,5.77,126,.84,.48,25,oxide,pine);
    // Double eaves: eight swept corners on a sixteen-sided oval.
    // Concentric rings share vertices so there is no daylight at a join.
    function ring(rx,rz,h,rise){
      return Array.from({length:16},(_,j)=>{
        var t=j*Math.PI/8,c=Math.cos(t),s=Math.sin(t),round=v=>Math.sign(v)*Math.abs(v)**.58;
        return [69+rx*round(c),h+(j%2 ? .25 : j%4 ? 1 : .02)*rise,126+rz*round(s)];
      });
    }
    function roof(id,edge,waist,ridge){
      b.ring(id+"-line",edge,.24,gold,metal);
      b.ring(id+"-fold",waist,.22,bone,pine);
      b.ring(id+"-ridge",ridge,.33,gold,metal);
      for(var i=0;i<16;i++){
        var j=(i+1)%16;
        b.triangle(id+"-leaf-"+i,[edge[i],waist[i],waist[j]],jade,tile);
        b.triangle(id+"-tip-"+i,[edge[i],waist[j],edge[j]],jade,tile);
        b.triangle(id+"-rise-"+i,[waist[i],ridge[i],ridge[j]],jade,tile);
        b.triangle(id+"-rise-b-"+i,[waist[i],ridge[j],waist[j]],jade,tile);
        if(i%2===0){
          b.beam(id+"-rib-"+i,edge[i],waist[i],.22,gold,metal);
          b.beam(id+"-rib-b-"+i,waist[i],ridge[i],.22,gold,metal);
        }
      }
    }
    var rim=ring(20.4,16.66,5.83,2.76),tie=ring(15.4,12.04,6.06,.61);
    b.part("pavilion-roof",69,5.92,126,30.2,.36,23.84,bone,pine);
    roof("pavilion",rim,tie,ring(7.5,5.7,9.84,0));
    b.part("pavilion-lantern",69,10.42,126,14.12,2.68,10.98,[1,.68,.28],glass);
    for(var x of [62,69,76])for(var z of [120.52,131.48]){
      var rise=x===69?0:.55;
      b.part("pavilion-louver-"+x+"-"+z,x,10.51+rise/2,z,.52,2.63+rise,.64,oxide,pine);
    }
    roof("crown",ring(10.44,8.41,11.02,1.78),ring(7.21,5.59,11.72,.4),ring(2.52,1.44,14,0));
    b.cylinder("pavilion-finial",69,15.46,126,2.84,3,1.81,jade,{material:21,parameter:.14});
    b.ball("pavilion-pearl",69,17.36,126,.66,.66,.66,gold,glass);
    bench(b,"pavilion-seat",67.6,133,0,"warm",.52);
  }

  // A glass leaf with a high western lobe and a lower eastern lobe.
  // Every rib starts on the same surveyed line as its paving and glazing.
  function palmHouse(b){
    var stone={material:41,wx:1.6,wy:.82},brass={material:21},pane={material:16},
      mint=[.19,.45,.4],ivory=[.92,.85,.65],jade=[.096,.34,.28],glass=[.46,.83,.76],
      amber=[1,.7,.27],light={material:6,solid:false,emission:1.62};
    var sections=[
      [69,-150,-123,10],[75,-159,-115,16],[84,-166,-107,23],[95,-171,-101,29],
      [105,-173,-99,27],[114,-174.5,-97.5,23],[124,-173,-97.5,19],
      [134,-169,-99,20],[144,-165,-103,23],[154,-160,-108,20],
      [163,-156,-115,15],[169,-151,-123,10]
    ];
    function quad(id,p,q,r,s,tint,opt){
      b.triangle(id+"-a",[p,q,r],tint,opt);
      b.triangle(id+"-b",[p,r,s],tint,opt);
    }
    function wall(id,p,q,door){
      var a=[p[0],.36,p[2]],c=[q[0],.36,q[2]];
      quad(id+"-skirt",[a[0],-.12,a[2]],[c[0],-.12,c[2]],c,a,mint,stone);
      if(!door){
        quad(id,a,c,q,p,glass,pane);
        b.beam(id+"-curb",a,c,.78,mint,stone);
        b.beam(id+"-hand",[a[0],1.35,a[2]],[c[0],1.35,c[2]],.17,ivory,brass);
      }else{
        var head=[p[0],4,p[2]],end=[q[0],4,q[2]];
        quad(id,head,end,q,p,glass,pane);
        b.beam(id+"-strip",head,end,.21,amber,light);
      }
    }
    var prev;
    for(var [i,[x,north,south,high]] of sections.entries()){
      var id="glasshouse-"+i,rib=[],crown=.4+.11*i/11;
      for(var [j,u] of [0,.06,.19,crown,.71,.91,1].entries()){
        var t=u<=crown?u/crown:(1-u)/(1-crown);
        var p=[x,4.84+(high-4.84)*Math.sin(t*Math.PI/2)**.68,north+u*(south-north)];
        rib.push(p);
        if(j)b.beam(id+"-arch-"+j,rib[j-1],p,.45,ivory,brass);
        if(prev){
          if(j)quad(id+"-pane-"+j,prev[j-1],prev[j],p,rib[j-1],j===3?[.31,.69,.67]:glass,pane);
          b.beam(id+"-rail-"+j,prev[j],p,j===3?.61:.21,j===3?jade:mint,brass);
        }
        if(!i||i===sections.length-1){
          b.beam(id+"-fan-"+j,[x,j===3?4:.3,p[2]],p,.26,mint,brass);
          if(j)wall(id+"-end-"+j,rib[j-1],p,j===3||j===4);
        }
      }
      for(var k of [0,6]){
        var top=rib[k];
        b.beam(id+"-post-"+k,[x,.19,top[2]],top,.45,jade,brass);
        if(prev)wall(id+"-wall-"+k,prev[k],top,i===6&&k===6);
      }
      if(prev){
        var [oldX,n,s]=sections[i-1];
        quad(id+"-floor",[oldX,.36,n],[oldX,.36,s],[x,.36,south],[x,.36,north],ivory,stone);
        if(i>1&&i<11){
          var tip=rib[3],weight=[x,high*.64,tip[2]];
          b.beam(id+"-cord",tip,weight,.085,mint,brass);
          b.ball(id+"-lamp",x,weight[1],weight[2],.52,1.17,.52,amber,light);
        }
      }
      prev=rib;
    }
    // The original ten-metre door stays at x=119. The glass stops at
    // each jamb. The front canopy opens towards the old boardwalk.
    var root=[119,6.65,-102],last;
    for(var i=0;i<=8;i++){
      var a=(i-4)*.31,t=[119+11*Math.sin(a),4.52+Math.abs(i-4)*.39,-97.51+9*Math.cos(a)];
      b.beam("orchid-rib-"+i,root,t,.19,ivory,brass);
      if(i)b.triangle("orchid-wing-"+i,[root,last,t],i%2?mint:jade,brass);
      last=t;
    }
    for(var x of [114,124])b.beam("porch-tie-"+x,[x,4.72,-97.5],root,.32,ivory,brass);
    plant(b,"greenhouse-tree",132,-144,6.5,3.3,3.4,-.2,"green",.36);
    for(var [i,[x,z,h,w,t]] of [
      [94,-150,14.2,7.7,1.6],[85,-122,8.83,5.4,.36],[105,-114,10.13,6.35,.28],
      [109,-155,8.5,4.63,2.79],[143,-151,10.29,5.91,1.43],[151,-124,7.85,4.79,.78]
    ].entries()){
      var id="rain-palm-"+i,neck=[x+1.13*Math.sin(t),h,z+.84*Math.cos(t)];
      b.cylinder(id+"-bed",x,.65,z,w*.55,.64,w*.44,jade,stone);
      b.cylinder(id+"-soil",x,.96,z,w*.49,.09,w*.39,[.28,.19,.12],{material:7});
      b.beam(id+"-trunk",[x,.87,z],neck,.55,[.44,.29,.17],{material:26});
      for(var j=0;j<8;j++){
        var a=t+j*2.4,r=w*(1-j*.055),up=1+j*.47;
        var frond=(scale,y,side)=>[neck[0]+r*(scale*Math.sin(a)+side*Math.cos(a)),h+y,
          neck[2]+r*(scale*Math.cos(a)-side*Math.sin(a))];
        var bend=frond(.54,up,0),end=frond(1,up-r*.39,0),key=id+"-frond-"+j;
        for(var d of [-1,1]){
          var wing=frond(.52,up-.48,.155*d);
          quad(key+"-"+d,bend,neck,wing,end,d===-1?[.18,.54,.21]:[.55,.7,.18],{material:4,solid:false});
        }
      }
      // Underplant the high crowns with fans of shorter, waxy leaves.
      for(var j=0;j<9;j++){
        var a=t+j*2.4,u=.34*w*Math.sin(a),v=.27*w*Math.cos(a);
        var pivot=[x+u,.98,z+v],tip=[x+1.73*u,2.58+.8*Math.cos(j*2.47),z+1.84*v];
        for(var d of [-1,1]){
          var edge=[x+1.51*u+.19*d*v,1.77,z+1.59*v-.19*d*u];
          b.triangle(id+"-fern-"+j+"-"+d,[pivot,edge,tip],d<0?jade:[.39,.63,.22],{material:4,solid:false});
        }
        if(j%3===1)b.ball(id+"-flower-"+j,x+u,1.63,z+v,.27,.68,.27,[.98,.32,.15],{material:13,solid:false});
      }
      for(var d of [-1,1])b.ball(id+"-fruit-"+d,neck[0]+d*.41,h-.34,neck[2],.39,.59,.41,amber,{material:7,solid:false});
    }
    bench(b,"palm-bench",103,-124,Math.PI/2,"warm",.36);
    bench(b,"pool-bench",134,-121,-Math.PI/2,"warm",.36);
    b.cylinder("rain-basin",120,.45,-156,8.74,.41,6.31,mint,stone);
    b.cylinder("rain-glint",120,.66,-156,8.25,.035,5.88,[.13,.51,.51],{material:3,solid:false,detail:2});
  }

  // The night-blooming flower is tall enough to read from the river.
  // Each petal is cupped and creased, with a separate ridge at its lip.
  function moonLotus(b){
    var lacquer={material:21};
    var base=[-107,.21,8],heart=[-102,11.76,4],green=[.18,.45,.32];
    b.beam("lotus-stalk",base,heart,2.46,green,{material:21,parameter:.71});
    b.ball("lotus-heart",heart[0],heart[1]+1,heart[2],5,3,5,[.96,.51,.12],lacquer);
    for(var [tier,[count,reach,raise,tint,edge]] of [
      [11,31.5,4.66,[.79,.26,.37],[.94,.44,.49]],
      [8,21.76,13.02,[.98,.58,.48],[1,.78,.66]],
      [6,12.46,19.72,[.97,.81,.63],[1,.93,.78]]
    ].entries()){
      var silk={material:13,wx:.82,wy:1.67,emission:.94+tier*.45};
      for(var j=0;j<count;j++){
        var id="moon-"+tier+"-"+j,a=Math.PI*2*j/count+tier*1.27,s=Math.sin(a),c=Math.cos(a);
        var r=reach*(1+.062*Math.sin(a*3)),h=raise+1.27*Math.cos(a*2.2),w=r*Math.sin(Math.PI/count)*.99;
        var petal=(t,y,d)=>[heart[0]+c*t*r-s*d*w,heart[1]+y,heart[2]+s*t*r+c*d*w];
        var root=petal(.012,0,0),heel=petal(.31,.02*h-1.93,0),fold=petal(.72,.52*h,0),tip=petal(1,h,0);
        for(var d of [-1,1]){
          var side=petal(.32,.07*h-.32,.54*d),wing=petal(.66,.69*h+1.1,d);
          var pts=[[root,heel,side],[heel,side,fold],[side,wing,fold],[wing,fold,tip]];
          for(var k=0;k<4;k++)b.triangle(id+"-"+d+"-"+k,pts[k],k<2?tint:edge,silk);
          b.beam(id+"-lip-"+d,wing,tip,.196,edge,{material:6,solid:false,emission:.92});
        }
      }
    }
    for(var j=0;j<17;j++){
      var a=j*Math.PI*2/17,k="pollen-"+j;
      var bud=[heart[0]+5.58*Math.sin(a),18.26+1.74*Math.sin(a*3),heart[2]+5.58*Math.cos(a)];
      b.beam(k+"-stem",heart,bud,.26,[.88,.5,.07],lacquer);
      b.ball(k+"-light",...bud,.59,.94,.59,[1,.71,.19],{material:6,emission:1.75,solid:false});
    }
    // Raised leaves shelter the smaller flower heads. The gap in the
    // northern bank keeps the full outline visible from the conservatory.
    for(var [i,[x,z,r,h,az]] of [[-149,-12,13,3.62,1.93],[-128,42,17.1,5,.34],[-96,55,9.78,2.41,-.97],
      [-78,-29,14.1,3.56,-.62],[-61,5,9.77,1.57,1.75],[13,41,15.27,3.88,.58],
      [38,-3,12.54,2.63,2.13],[33,-37,8.98,1.73,-1.52],[-8,64,8.9,1.47,-.68]].entries()){
      var key="pad-"+i,join=[x,h,z];
      b.beam(key+"-stem",[x-r*.21,.1,z+r*.14],join,.49,green,lacquer);
      var prev;
      for(var j=0;j<=14;j++){
        var a=az+j*.411,rad=r*(1+.094*Math.cos(a*4));
        var lip=[x+rad*Math.cos(a),h+r*(.19+.123*Math.sin(a)+.053*Math.cos(3*a)),z+.8*rad*Math.sin(a)];
        if(j)b.triangle(key+"-fan-"+j,[join,lip,prev],j%2?[.32,.61,.26]:[.17,.48,.27],{material:7});
        if(!(j%2))b.beam(key+"-vein-"+j,join,lip,.102,[.73,.76,.31],{material:21,solid:false});
        prev=lip;
      }
      if(i===3||i===5||i===6){
        b.beam(key+"-neck",join,[x,h+6.72,z],.28,green,lacquer);
        for(var j=0;j<7;j++){
          var a=j*.8976;
          b.ball(key+"-bud-"+j,x+.97*Math.sin(a),h+7.28,z+.97*Math.cos(a),.72,2.87,.58,
            j%2?[.96,.55,.46]:[.99,.78,.62],{material:13,pitch:.35,yaw:a});
        }
      }
    }
  }

  // All heights in this survey are top surfaces. Use the same bends for
  // the deck, the walking map and the visitors, including the old east arc.
  var marshPaths=[
    ["rim","湿地木栈环线",5.5,[[-180,-148],[-67,-131],[67,-98],[193,-41],[155,134],[11,183],[-145,152],
      [-197,102],[-224,30],[-227,-42],[-210,-117]],true],
    ["porch","叶脉温室正门",6,[[119,-74.47619],[119,-97.5],[119,-134]]],
    ["wing","棕榈穿堂",4.6,[[67,-98],[56,-117],[58,-136],[69,-136],[119,-134],[169,-136],[188,-108],[193,-41]]],
    ["quay","观江平台滨水径",6,[[11,183],[30,206],[55,219],[61,240],[44,274],[48,290],[48,321],[32,343],[32,355]]],
    ["oxbow","月池曲桥",5.1,[[-67,-131],[-72,-102],[-60,-81],[-31,-60],[-13,-32],[-16,-6],
      [-41,17],[-60,38],[-66,68],[-56,95],[-33,116],[-27,144],[11,183]]]
  ].map(function([id,name,width,pairs,closed]){
    return {id:"west-marsh-"+id,name:name,width:width,type:"walk",closed:!!closed,
      points:pairs.map(([x,z])=>[x-2270,.37,z+297])};
  });

  function marshDeck(b){
    var teak={material:26,wx:.24,wy:1.73},bronze={material:21},gold=[.77,.5,.21];
    for(var route of marshPaths){
      var points=route.points.map(([x,y,z])=>[x+2270,y-.12,z-297]);
      if(route.closed)points.push(points[0]);
      for(var i=1;i<points.length;i++){
        if(route.id==="west-marsh-wing"&&i>=4&&i<=5)continue;
        if(route.id==="west-marsh-porch"&&i===2)continue;
        var a=points[i-1],c=points[i],dx=c[0]-a[0],dz=c[2]-a[2],len=Math.hypot(dx,dz);
        var key=route.id+"-"+i,x=(a[0]+c[0])/2,z=(a[2]+c[2])/2;
        var yaw=Math.atan2(dx,dz),w=route.width,opts={...teak,yaw:yaw};
        // Step shoulders return to the -10 cm riverbank outside the lawn.
        if(Math.max(a[2],c[2])>194||Math.min(a[2],c[2])< -155){
          b.part(key+"-step",x,.004,z,w+2.8,.25,len+1.25,[.38,.43,.36],{material:41,yaw:yaw});
          b.cylinder(key+"-heel",c[0],.002,c[2],w/2+1.43,.25,w/2+1.43,"stone",{material:41});
        }
        b.part(key,x,.25,z,w,.24,len+.25,[.67,.43,.25],opts);
        b.cylinder(key+"-heel-deck",c[0],.246,c[2],w*.51,.24,w*.51,[.65,.39,.21],teak);
        if(route.id!=="west-marsh-oxbow"&&route.id!=="west-marsh-quay")continue;
        if(route.id==="west-marsh-quay"&&i>=5)continue;
        var slots=Math.round(len/5),pieces=slots;
        // Stop the handrail before the shallow fork with the old loop.
        if(route.id==="west-marsh-oxbow"&&i===points.length-1)pieces-=3;
        for(var s of [-1,1]){
          var first=route.id==="west-marsh-quay"&&i===1&&s===1?1:0,last;
          for(var j=first;j<pieces;j++){
            var k=(j+.5)/slots,u=a[0]+dx*k+dz/len*s*(w/2-.12),v=a[2]+dz*k-dx/len*s*(w/2-.12);
            var post=key+"-post-"+s+"-"+j,p=[u,1.26,v];
            b.cylinder(post,u,.62,v,.104,1.5,.104,[.16,.31,.29],bronze);
            if(j>first)b.beam(post+"-rail",last,p,.095,gold,bronze);
            if(j===first||j===pieces-1)b.cylinder(post+"-cap",u,1.42,v,.144,.19,.144,[.98,.69,.35],{material:6,emission:1.28,solid:false});
            last=p;
          }
        }
      }
    }
    // Step up from the river terrace on either of the long sides.
    b.part("river-plinth",49,.023,297,120,.25,30,"stone",{material:41});
    b.part("wetland-base",119,.008,-153,107,.239,50,"leaf",{material:7});
    // A low sill around the exposed corners of the original path.
    b.part("riverwalk-foot",32,.015,351,16,.24,13,"stone",{material:41});
    b.cylinder("riverwalk-turn",32,.245,343,4.07,.24,4.07,"stone",{material:41});
    b.cylinder("palm-east-sill",169,.243,-136,3.33,.24,3.33,"stone",{material:41});
  }

  // A wind-up brass snail carries its spiral above the old cafe. The
  // plinth bears on the roof deck, clear of both the gym and public aisle.
  function clockworkCafe(b){
    var mint=[.22,.64,.58],ink=[.055,.17,.2],jade=[.08,.35,.36],oat=[.98,.84,.57],
      apricot=[.92,.39,.12],gold=[.93,.6,.23],wine=[.6,.15,.1];
    var metal={material:21,emission:.51},shell={material:21,pitch:Math.PI/2,emission:.38},wood={material:26},
      enamel={material:21,emission:1.57},
      lamp={material:6,solid:false,emission:1.38};
    for(var z of [106,116,126]){
      b.part("runner-"+z,-80,9.24,z,75,4.36,1.43,jade,metal);
      b.part("saddle-"+z,-80,11.41,z,76.4,.51,1.92,gold,metal);
    }
    b.ball("foot",-79,14.61,116,44.71,5.63,13.53,mint,metal);
    b.ball("toe",-46,15.33,118,13.05,6.44,12.98,jade,metal);
    b.ball("chin",-43.1,20.1,118,9.74,9.08,10.65,mint,metal);
    b.ball("nose",-36.9,20.45,118,5.74,4.45,10.34,mint,metal);
    for(var d of [-1,1]){
      var key="snail-"+d,face=116+d*11.3;
      b.ball(key+"-dimple",-39.17,20.72,118+10.19*d,2.23,1.57,.55,apricot,metal);
      b.beam(key+"-feel",[-44.7,21,118+4*d],[-39,31,118+8*d],2.96,jade,metal);
      b.beam(key+"-stem",[-39,31,118+8*d],[-34,39+2*d,118+d*12],1.59,gold,metal);
      b.ball(key+"-elbow",-39,31,118+d*8,1.75,1.75,1.75,apricot,metal);
      b.ball(key+"-eye",-34,39+2*d,118+d*12,4.36,4.51,4.42,oat,enamel);
      b.ball(key+"-pupil",-31.1,39+2*d,118+d*14,2.46,3.06,2.21,ink,metal);
      b.ball(key+"-glint",-30.32,40.1+2*d,118+d*15.89,.66,.66,.63,[1,.98,.81],lamp);
      // The two continuous coils wind in opposite directions on the
      // outside faces of the enamel case. Broad radial fins separate them.
      b.cylinder(key+"-rim",-81,35,face,22.39,1.74,22.39,gold,shell);
      b.cylinder(key+"-face",-81,35,face+d*.86,21.55,.96,21.55,ink,shell);
      b.cylinder(key+"-hub",-81,35,face+d*1.54,3.38,1.41,3.38,apricot,shell);
      var last;
      for(var i=0;i<=62;i++){
        var a=-.69+i*.232,r=2.8+17.55*i/62;
        var tip=[-81+r*Math.cos(a),35+r*Math.sin(a),face+d*1.52];
        if(i)b.beam(key+"-whorl-"+i,last,tip,2.08,i<23?oat:i<47?gold:apricot,enamel);
        if(i%5===1)b.ball(key+"-stud-"+i,tip[0],tip[1],face+d*2.57,.45,.45,.32,oat,lamp);
        last=tip;
      }
      for(var i=0;i<20;i++){
        var a=i*Math.PI*.1;
        b.beam(key+"-index-"+i,[-81+20.55*Math.cos(a),35+20.55*Math.sin(a),face+d*1.32],
          [-81+21.64*Math.cos(a),35+21.64*Math.sin(a),face+d*1.32],.41,oat,lamp);
      }
    }
    b.cylinder("snail-case",-81,35,116,21.84,22.2,21.84,wine,shell);
    for(var i=0;i<28;i++){
      var a=i*Math.PI/14,x=-81+21.79*Math.cos(a),y=35+21.79*Math.sin(a);
      b.beam("case-rib-"+i,[x,y,104.7],[x,y,127.3],.81,apricot,metal);
    }
    // Two open bows, with the sky visible through the brass.
    b.cylinder("key-mount",-81,57,116,3.71,3.62,3.71,jade,metal);
    b.cylinder("key-neck",-81,61,116,1.42,7.66,1.42,gold,enamel);
    for(var s of [-1,1]){
      var loop=G.polygon(6.86,4.99,18).map(([u,v])=>[-81+s*(6.26+u),65.21+v,116+s*(6.26+u)*.29]);
      b.ring("winding-key-"+s,loop,1.46,gold,enamel);
    }
    // Window boxes and scallops frame the twelve-metre opening. Stand
    // behind the original access line at z=156 on the cafe terrace.
    for(var s of [-1,1]){
      var start=-78+s*28;
      for(var i=0;i<10;i++){
        var x=start+(i-4.5)*3.59,id="awning-"+s+"-"+i,tint=i%2?oat:apricot;
        b.part(id,x,4.95,151.69,3.59,.21,3.89,tint,{material:13,pitch:.21});
        b.cylinder(id+"-hem",x,4.55,153.51,1.79,.17,.67,tint,{material:13,pitch:Math.PI/2,emission:.75});
      }
      for(var i=0;i<=4;i++){
        var x=start+(i-2)*8.78,id="counter-"+s+"-"+i;
        b.part(id+"-mullion",x,2.97,150.43,.31,5.43,.34,jade,metal);
        if(i===4)continue;
        b.part(id+"-box",x+4.39,.91,150.82,7.34,1.13,1.2,ink,wood);
        for(var j=0;j<4;j++){
          var v=x+1.72+j*1.76;
          b.ball(id+"-leaf-"+j,v,1.47,151,1.03,.53,.49,j%2?jade:[.37,.52,.19],{material:4,solid:false});
          b.ball(id+"-bud-"+j,v+.24,1.91,151,.32,.32,.34,j%2?oat:apricot,{material:7,solid:false});
        }
      }
    }
  }

  // Match the two old paths exactly at their junctions. A long, planted
  // saddle hides the marsh from the playground until the final turn.
  var SNAIL_TRAIL=(function(){
    var guide=[[-78,.37,181],[-90,.39,211],[-88,.67,238],[-70,2.3,263],
      [-52,5.26,286],[-46,6.91,308],[-53,7.79,323],[-75,8.18,339],
      [-103,7.16,352],[-133,4.23,362],[-158,1.82,377],[-166,.56,401],
      [-156,.38,428],[-140,.35,451],[-131,.35,471],[-132,.37,495]];
    var points=[];
    for(var i=0;i<guide.length-1;i++){
      var a=guide[Math.max(0,i-1)],p=guide[i],q=guide[i+1],c=guide[Math.min(i+2,guide.length-1)];
      for(var u of [0,1/3,2/3]){
        var v=1-u;
        var [x,y,z]=p.map((n,j)=>n*v*v*(1+2*u)+q[j]*u*u*(1+2*v)
          +.5*u*v*(v*(q[j]-a[j])-u*(c[j]-n)));
        points.push([x-2318,y,z-346]);
      }
    }
    points.push([-2450,.37,149]);
    return {id:"west-marsh-snail",name:"蜗牛岭",type:"walk",width:6.4,points:points};
  })();
  function snailHill(b){
    var stone={material:41,wx:1.06,wy:1.71},grass={material:7},brass={material:21};
    var cream=[.85,.68,.47],moss=[.19,.4,.25],lime=[.52,.64,.23],coral=[.96,.42,.21];
    var light={material:6,solid:false,emission:1.36};
    var prev;
    function quad(key,p,q,s,t,tint,finish){
      b.triangle(key+"-l",[p,q,s],tint,finish);
      b.triangle(key+"-r",[s,t,p],tint,finish);
    }
    var knots=SNAIL_TRAIL.points;
    for(var [i,p] of knots.entries()){
      var [x,y,z]=p,a=knots[Math.max(i-1,0)],c=knots[Math.min(i+1,knots.length-1)];
      var dx=c[0]-a[0],dz=c[2]-a[2],len=Math.hypot(dx,dz),nx=dz/len,nz=-dx/len;
      var w=3.2+2.67*Math.exp(-(((i-21)/3.1)**2)),id="knoll-"+i;
      var pt=(d,h)=>[x+2318+nx*d,h,z+346+nz*d];
      var edges=[-1,1].map(function(d){
        var crest=w+.94,span=2.74+y*(d<0?1.42:2.28);
        return [pt(d*w,y),pt(d*crest,y-.018),pt(d*(crest+.59*span),y*.57),pt(d*(crest+span),-.125)];
      });
      if(prev){
        quad(id,prev[0][0],edges[0][0],edges[1][0],prev[1][0],cream,stone);
        for(var j of [0,1]){
          var side=edges[j],old=prev[j];
          for(var k=0;k<3;k++){
            var strip=[old[k],side[k],side[k+1],old[k+1]];
            if(!j)strip.reverse();
            quad(id+"-bank-"+j+"-"+k,...strip,k===0?moss:k===1?lime:[.25,.49,.27],grass);
          }
        }
      }
      if(i>1&&i<knots.length-2){
        var d=i%2===0?1:-1,h=i%3===0?1.63:.68;
        b.beam(id+"-peg",pt(d*(w+.49),y-.18),pt(d*(w+.49),y+h),.19,moss,brass);
        b.ball(id+"-cap",...pt(d*(w+.49),y+h),.22,.26,.22,[1,.72,.3],light);
        if(i%3===1){
          var root=pt(-d*(w+.53),y-.18),sway=.82*Math.sin(i),t=5.87+1.36*Math.cos(i*2);
          b.tree(id+"-plum",root[0]-.045*nz,root[2]+.045*nx,[[0,0,0,sway,t*.54,.27,.37],
            [sway,t*.49,.27,-1.13,t,-1.13,.21],[sway,t*.49,.27,1.94,t*.87,.79,.17]],
            [[-1.1,t,-1.13,2.14,1.87,2.24],[1.87,t*.87,.78,2.46,1.56,2.52],[.37,t+1,0,2.53,1.56,1.82]],
            i%4===1?coral:i%4===0?[.86,.56,.38]:[.92,.73,.61],root[1]);
        }
      }
      if(i===knots.length-1){
        // The old deck tapers at the fork. Return the last grass edges
        // over a final metre into the lawn, below the visible 22 cm soil level.
        for(var j=0;j<2;j++){
          var down=([u,h,v])=>[u-nz,.12,v+nx];
          for(var k=0;k<2;k++){
            var l=edges[j][k],r=edges[j][k+1],strip=[l,r,down(r),down(l)];
            if(j)strip.reverse();
            quad("knoll-end-"+j+"-"+k,...strip,k?lime:moss,grass);
          }
        }
      }
      prev=edges;
    }
  }

  // The community landing, canal walk and both doors use the same
  // top-of-deck elevations. Only the map runs out to the road centre.
  var REED_WALKS=[
    ["flight","芦苇湾 · 望鹭桥",[
      [-185.95,-104.54],[-122,-59],[-91,-62],[-62,-76],[-39,-82],[-14,-78,.95],
      [10,-69,2.29],[35,-56,2.88],[65,-46,2.14],[96,-40,.83],[132,-35],
      [160,-26],[180,-14],[189,1],[194,27],[192,57],[185,87],[179,99],
      [175,104],[169.5,104],[147,104]]],
    ["return","芦苇湾 · 金穗南岸",[
      [147,104],[147,119.5],[147,126],[130,132],[91,140],[49,145],[9,142],
      [-22,134],[-57,125],[-96,110],[-135,91],[-165,66],[-183,36],
      [-193,2],[-195,-37],[-200,-63],[-197,-87],[-185.95,-104.54]]],
    ["gate","湿地社区路 · 观鸟径",[[-39,-186.58,.411],[-39,-163],[-31,-135],[-30,-113],[-39,-82]]]
  ].map(function([id,name,points]){
    return {id:"reed-"+id,name:name,width:5.2,type:"walk",smoothLane:true,
      points:points.map(([x,z,y])=>[2224+x,y||.37,2400+z])};
  });
  function reedDeck(b){
    var wood={material:26,wx:.29,wy:2.9},metal={material:21},bronze=[.54,.32,.14];
    for(var path of REED_WALKS){
      var segs=Streets.segments(path).segments;
      for(var [i,s] of segs.entries()){
        // The building itself carries the east-west and north-south passage.
        if((path.id==="reed-flight"&&i===segs.length-1)||(path.id==="reed-return"&&i===0))continue;
        var key=path.id+"-"+i;
        function edge(p,n,d){return [p[0]-2224+n.x*d,p[1],p[2]-2400+n.z*d];}
        var l=edge(s.a,s.incoming,-2.6),r=edge(s.a,s.incoming,2.6);
        var a=edge(s.b,s.outgoing,-2.6),c=edge(s.b,s.outgoing,2.6);
        var tint=i%3?[.59,.40,.245]:[.63,.454,.289];
        b.triangle(key+"-deck",[l,a,c],tint,wood);
        b.triangle(key+"-deck-b",[l,c,r],tint,wood);
        var high=Math.max(s.a[1],s.b[1])>.5;
        for(var [side,u,v] of [[0,l,a],[1,r,c]]){
          var id=key+"-rim-"+side,base=t=>[t[0],t[1]-.24,t[2]];
          b.triangle(id,[u,v,base(v)],"roof",wood);
          b.triangle(id+"-b",[u,base(v),base(u)],"roof",wood);
          // Leave room for the canal junction and the approach from the bus street.
          var flights=path.id==="reed-flight";
          if(!high&&(!flights||i<10||i>15))continue;
          // Each inner vertex is shared by two spans, with just one post.
          // Start beyond the community fork so the first post leaves its mouth open.
          var start=i===4?4.6/s.length:0;
          var count=Math.ceil(s.length*(1-start)/5.6),last=null;
          for(var j=0;j<=count;j++){
            var t=start+(1-start)*j/count,x=u[0]+(v[0]-u[0])*t,z=u[2]+(v[2]-u[2])*t,y=u[1]+(v[1]-u[1])*t;
            var k=id+"-"+j,top=[x,y+1.04,z];
            if(i>4&&j===0){last=top;continue;}
            b.cylinder(k,x,top[1]/2,z,.12,top[1],.12,"teal",metal);
            if(last)b.beam(k+"-rail",last,top,.114,bronze,metal);
            if(high&&last)b.beam(k+"-lower",[last[0],last[1]-.56,last[2]],[x,y+.48,z],.064,"teal",metal);
            if(j===0||j===count)b.cylinder(k+"-pearl",x,y+1.075,z,.142,.12,.142,[1,.64,.23],
              {material:6,solid:false,emission:1.35});
            last=top;
          }
        }
      }
    }
    // Level pads inside the two acute Y junctions, away from the road.
    for(var [id,x,z] of [["canal",-185.95,-104.54],["north",-39,-82],["egress",147,126]])
      b.cylinder(id+"-landing",x,.243,z,3.03,.24,3.03,[.46,.31,.20],wood);
  }

  function reedHide(b){
    var wood={material:26,wx:.32,wy:1.64},bronze={material:21},tile={material:27,wx:.6,wy:1.24};
    var teak=[.44,.239,.119],copper=[.78,.45,.20],green=[.085,.30,.31],chalk=[.89,.829,.638];
    var light={material:6,emission:1.65,solid:false};
    b.part("bird-hide-floor",147,.215,104,45.03,.31,31.03,[.66,.465,.299],wood);
    // Slit windows on the water side. The former solid rear panel faced the birds.
    for(var [i,[x,z,w,d]] of [[124.5,104,.37,30.9],[147,88.5,45,.37],
      [169.5,94.35,.37,11.7],[169.5,113.65,.37,11.7],[134.25,119.5,19.5,.37],[159.75,119.5,19.5,.37]].entries()){
      var name="screen-"+i,across=w>d;
      b.part(name,x,.887,z,w,1.06,d,teak,wood);
      b.part(name+"-ledge",x,1.445,z,across?w:.8,.1,across?.8:d,copper,bronze);
      b.part(name+"-lintel",x,4.02,z,w,.64,d,green,wood);
      var n=Math.round((w+d)/5);
      for(var j=0;j<=n;j++){
        var t=j/n-.5,X=x+(across?t*w:0),Z=z+(across?0:t*d);
        b.part(name+"-post-"+j,X,2.52,Z,.36,4.32,.36,teak,wood);
      }
    }
    for(var [i,x] of [131,138,155,162].entries()){
      bench(b,"hide-seat-"+i,x,112,Math.PI,teak,.37);
      b.part("hide-shelf-"+i,x,1.225,89.17,3,.14,.72,teak,wood);
      for(var h of [-1,1])b.part("shelf-"+i+"-"+h,x+h, .80,89.19,.18,.86,.28,"teal",bronze);
    }
    // Two folded fans rise outwards from the rain gutter. Each bay has
    // its own curvature, a timber truss below and a copper edge above.
    for(var side of [-1,1]){
      var last=null;
      for(var i=0;i<=12;i++){
        var t=i/12,k="plume-"+side+"-"+i,z=85+38*t,flare=Math.sin(t*Math.PI);
        var rib=[[0,5.29,z],[6,5.82,z-.91],[15,7.7+flare*1.85,z-2.49],
          [24,9.4+flare*3.32,z-4.8],[26+6*flare,9.7+flare*5.6+(i%2)*.9,z-5.62]]
          .map(([x,y,p])=>[147+side*x,y,p]);
        for(var j=1;j<rib.length;j++){
          var a=rib[j-1],c=rib[j],id=k+"-"+j;
          b.beam(id+"-rib",a,c,i%3?.136:.32,i%3?copper:teak,bronze);
          if(!last)continue;
          var u=last[j-1],v=last[j],color=j===1?green:j===4?chalk:i%3?[.29,.59,.55]:[.21,.48,.48];
          var quad=side>0?[u,a,c,v]:[v,c,a,u];
          b.triangle(id+"-a",quad.slice(0,3),color,tile);
          b.triangle(id+"-b",[quad[0],quad[2],quad[3]],color,tile);
          if(j===4)b.beam(k+"-tip",v,c,.19,copper,bronze);
        }
        if(i%3===0){
          var p=[147+side*11,4.71,[90,96,109,114,118][i/3]],knee=[p[0],3.4,p[2]];
          b.cylinder(k+"-pole",p[0],2.56,p[2],.24,4.44,.24,green,bronze);
          b.beam(k+"-outer",knee,rib[3],.32,teak,wood);
          b.beam(k+"-inner",p,rib[0],.23,copper,bronze);
          b.beam(k+"-brace",p,rib[2],.31,teak,wood);
          b.ball(k+"-lamp",p[0],4.66,p[2],.425,.36,.425,"warm",light);
        }
        last=rib;
      }
    }
    b.beam("rain-channel",[147,5.22,84.8],[147,5.22,123.24],.52,green,bronze);
    b.part("hide-board",147,4.68,119.57,14,1.51,.44,green,wood);
    b.text("hide-title","WETLAND",147,4.62,119.86,"warm",1.04);
  }

  function porcelainCrane(b){
    var porcelain={material:27,wx:1.41,wy:1.9},brass={material:21},pearl=[.95,.923,.83];
    var ink=[.09,.145,.19],glaze=[.57,.79,.775],gold=[.875,.492,.134],vermillion=[.89,.128,.066];
    // A raised foot, scalloped flight feathers and a long S neck read
    // in profile from the high deck. The bird stands on the central bar.
    var cx=-29,cz=15,yaw=-.37;
    function pt(x,y,z){return [cx+x*Math.cos(yaw)+z*Math.sin(yaw),y,cz-x*Math.sin(yaw)+z*Math.cos(yaw)];}
    function oval(id,x,y,z,rx,ry,rz,tint,mat,roll){
      b.ball("crane-"+id,...pt(x,y,z),rx,ry,rz,tint,{...mat,yaw:yaw,roll:roll||0});
    }
    b.cylinder("crane-islet",cx,.32,cz,15,.63,7.5,[.42,.38,.26],{material:7,yaw:yaw});
    b.cylinder("crane-ring",cx,.682,cz,5,.17,4.6,ink,brass);
    for(var [i,leg] of [[[0,.75,-1],[-1,9.7,-1],[1,19.7,-1]],[[9,7.8,2],[2,11.8,1.7],[3.2,19.9,1.5]]].entries()){
      var name="crane-leg-"+i;
      for(var j=1;j<leg.length;j++)b.beam(name+"-"+j,pt(...leg[j-1]),pt(...leg[j]),j===2?1.33:1.02,ink,brass);
      oval("knee-"+i,...leg[1],.87,1.13,.88,gold,brass);
      for(var toe of [-1,0,1]){
        var [x,y,z]=leg[0];
        b.beam(name+"-claw-"+toe,pt(x,y,z),pt(x+3.4-Math.abs(toe)*.52,y+(i?-1.93:.28),z+toe*1.67),.36,gold,brass);
      }
    }
    oval("breast",0,21.8,0,12.48,6.07,6.14,pearl,porcelain,.148);
    oval("mantle",-5,23.74,0,11.47,3.58,5.89,glaze,porcelain,.026);
    for(var d of [-1,1]){
      for(var i=0;i<6;i++){
        var q=i/5;
        oval("quill-"+d+"-"+i,-13+q*6,24.4-5.2*q,(3.1+q)*d,8.1-1.1*q,1.26,1.41,ink,porcelain,.31*q);
        oval("fan-"+d+"-"+i,-6+q*9,25.1-5*q,(4.43+Math.sin(q*2.34)*1.17)*d,6.6,1.59,1.19,
          i%2?pearl:[.807,.862,.793],porcelain,.13+.37*q);
      }
    }
    var joints=[[7.7,23,3.71],[10.7,25.7,2.98],[11.65,28.08,2.48],[10.9,30.27,2.24],
      [8.84,32.09,2.06],[6.76,33.96,1.93],[5.71,36.14,1.87],[5.79,38.83,1.84],[7,41.14,1.77],
      [9.13,42.84,1.77],[11.48,43.58,1.83],[13.52,43.68,2.0]];
    for(var [i,[x,y,r]] of joints.entries()){
      var tint=i<7?pearl:ink;
      oval("collar-"+i,x,y,0,r,r,r,tint,porcelain);
      if(i)b.beam("throat-"+i,pt(joints[i-1][0],joints[i-1][1],0),pt(x,y,0),2*r,tint,porcelain);
    }
    oval("head",14.98,43.48,0,3.76,2.6,2.47,pearl,porcelain,-.135);
    oval("crown",14.36,45.52,0,2.61,.91,1.88,vermillion,{...porcelain,emission:.55});
    for(var d of [-1,1]){
      oval("cheek-"+d,15.8,43.35,1.91*d,2.45,1.13,.62,ink,porcelain,-.15);
      oval("iris-"+d,16.15,43.64,2.42*d,.51,.53,.21,gold,{material:6,emission:1.28});
      oval("eye-"+d,16.27,43.63,2.61*d,.28,.31,.12,ink,porcelain);
    }
    var beak=[pt(17,44.35,0),pt(17,43,1.26),pt(17,41.84,0),pt(17,43,-1.26)],tip=pt(27.8,39.64,0);
    for(var [i,p] of beak.entries())b.triangle("bill-"+i,[p,tip,beak[(i+1)%4]],i%2?gold:[.91,.62,.25],brass);

    // Discontinuous reed islands, keeping clear sightlines from the hide.
    var banks=[[-93,-14,1.1],[-56,-5,.69],[2,54,1.13],[39,69,.64],[99,63,.74],[115,26,.97],
      [-96,62,.77],[-113,35,.58],[52,-9,.55],[83,-12,.88],[-71,86,.46],[6,8,.39]];
    for(var [i,[x,z,size]] of banks.entries()){
      var k="bar-"+i,turn=i*2.4;
      b.ball(k,x,.143,z,13*size,.51*size,5.21*size,[.37,.42,.196],{material:7,yaw:turn});
      for(var j=0;j<10;j++){
        var t=6.1*Math.sin(7.27*j+i)*size,l=1.69*Math.cos(1.68*j)*size;
        var X=x+t*Math.cos(turn)+l*Math.sin(turn),Z=z-t*Math.sin(turn)+l*Math.cos(turn);
        var h=(1.7+1.5*Math.cos(i+j)*Math.cos(i+j))*size+.88,stalk=k+"-stalk-"+j;
        var lean=.38+.32*Math.sin(i+j),p=[X+lean,h,Z+.26],style={material:26,solid:false};
        b.beam(stalk,[X,.18,Z],p,.086,"leaf",style);
        b.ball(stalk+"-ear",...p,.195,.76*size,.19,j%2?[.86,.65,.282]:[.65,.37,.096],{...style,roll:-lean*.44});
        b.triangle(stalk+"-blade",[[X-.08,.26,Z],[X+lean,h*.72,Z+.17],[X-.89,h*.85,Z-.54]],
          j%3?[.53,.61,.232]:[.34,.48,.217],style);
      }
    }
  }

  function parks(b){
    site(b,"flower-axis-park","花城步行轴 · 邻里花园",1000,1770,"两侧绿地、曲折小路、咖啡座与喷泉把步行轴变成有人停留的连续公共空间",function(b){
      b.part("west-lawn",-26,.18,9,35,.28,233,"green",{material:7});b.part("east-lawn",27,.18,20,38,.28,235,"leaf",{material:7});walkway(b,"west-garden-link",[[-37,.25,-67],[-20,.25,-30],[-23,.25,61],[-39,.25,97]],3.8);walkway(b,"east-garden-link",[[39,.25,-64],[21,.25,-34],[25,.25,49],[40,.25,98]],3.8);
      [[-35,-76,9.8,4.6,4.4],[-19,-38,10.7,4.8,5.1],[-33,28,11.2,5.3,4.7],[-19,67,9.2,4.5,4.8],[35,-77,10.4,4.9,5.2],[24,-10,11.6,5.7,5.1],[37,49,10.1,4.7,4.9],[22,99,9.6,4.5,4.1]].forEach(function(v,i){plant(b,"garden-tree-"+i,v[0],v[1],v[2],v[3],v[4],i%2?.5:-.3,"leaf",.32);});
      [[-40,-45,0],[20,21,Math.PI/2],[-21,78,0],[38,72,0]].forEach(function(v,i){paving(b,"seat-pad-"+i,v[0],v[1],7,7);bench(b,"garden-seat-"+i,v[0],v[1],v[2]);});
      paving(b,"cafe-terrace",22,-113,39,25);b.cylinder("cafe-table-a",23,1.08,-114,.67,.12,.67,"ivory");b.cylinder("cafe-table-b",32,1.08,-112,.63,.12,.63,"ivory");b.cylinder("table-leg-a",23,.75,-114,.08,.6,.08,"silver");b.cylinder("table-leg-b",32,.75,-112,.08,.6,.08,"silver");bench(b,"cafe-bench",23,-115.15,0);bench(b,"cafe-bench-east",32,-113.15,0);
      b.part("office-laptop-base",23,1.156,-114.46,.366,.026,.272,[.46,.50,.51],{material:21});
      b.part("office-laptop-keyboard",23,1.172,-114.47,.322,.009,.174,[.15,.18,.19],{material:21,wx:.027,wy:.026});
      b.part("office-laptop-trackpad",23,1.178,-114.55,.09,.008,.051,[.42,.45,.46],{material:21});
      b.part("office-laptop-lid",23,1.304,-114.306,.366,.247,.018,[.44,.47,.48],{pitch:.16,material:21});
      b.part("office-laptop-display",23,1.304,-114.319,.332,.216,.009,[.12,.21,.25],{pitch:.16,material:6,emission:.22,solid:false});
      [[-.06,.06,.166],[.01,.025,.227],[-.04,-.01,.183],[.026,-.045,.215]].forEach(function(line,i){
        b.part("office-laptop-document-"+i,23+line[0],1.304+line[1],-114.339-line[1]*.16,line[2],.009,.006,[.59,.68,.65],{material:6,emission:.15,solid:false});
      });
      b.cylinder("office-coffee-cup",23.35,1.221,-113.95,.055,.148,.055,[.74,.73,.64],{material:27});
      b.cylinder("office-coffee",23.35,1.298,-113.95,.043,.008,.043,[.20,.12,.065],{material:26,solid:false});
      b.beam("office-cup-handle-a",[23.40,1.25,-113.95],[23.44,1.25,-113.95],.018,[.74,.73,.64],{material:27});
      b.beam("office-cup-handle-b",[23.44,1.25,-113.95],[23.44,1.20,-113.95],.018,[.74,.73,.64],{material:27});
      b.beam("office-cup-handle-c",[23.44,1.20,-113.95],[23.40,1.20,-113.95],.018,[.74,.73,.64],{material:27});
      b.cylinder("umbrella-mast",27,2.2,-113,.06,3.6,.06,"silver");b.cylinder("umbrella-canopy",27,3.5,-113,3.7,.6,3.7,"gold",{parameter:.05});b.cylinder("fountain-basin",-24,.52,-85,8,.6,8,"silver");b.cylinder("fountain-water",-24,.83,-85,7.4,.06,7.4,"water",{material:3,solid:false});bin(b,"cafe-bin",41,-116);
    },"park");
    site(b,"west-hill-park","山海绿廊 · 山坡公园",-2414,-1350,"山坡、观景平台、坡道和高低错落的林冠形成城市西侧的自然背景，步道与社区相接",function(b){
      var contours=[
        [.08,134,305,0,0],[9,131,294,1,-2],[25,123,270,0,-6],[49,109,236,-5,-14],[76,91,194,-11,-24],
        [100,74,155,-20,-37],[124,55,119,-25,-48],[143,38,85,-30,-57],[156,24,60,-33,-64],[164,12,35,-34,-72],[167,4,13,-36,-74]
      ];
      var hill=contours.map(function(c,i){
        var points=G.polygon(c[1],c[2],40,0,function(a){return 1+.068*Math.sin(a*3+.27*i)+.039*Math.cos(a*5+.4);});
        return {y:c[0],points:points.map(function(p){return [p[0]+c[3],p[1]+c[4]];})};
      });
      b.loft("north-hill",hill,"leaf",{material:7});
      var groves=[[1,6],[1,9],[1,13],[1,25],[1,30],[2,3],[2,8],[2,10],[2,16],[2,25],[2,28],[2,33],[3,5],
        [3,9],[3,13],[3,19],[3,31],[3,36],[4,1],[4,7],[4,11],[4,17],[4,21],[4,32],[5,8],[5,14],[5,24],[5,35],[6,7],[6,20],[6,33],[7,4],[7,13],[7,24]];
      groves.forEach(function(tree,i){
        var contour=hill[tree[0]],p=contour.points[tree[1]],height=8.4+(tree[1]%5)*1.32;
        plant(b,"slope-grove-"+i,p[0],p[1],height,height*.44,height*.41,i%2?.71:-.65,i%3?"leaf":"green",contour.y);
      });
      walkway(b,"hill-east-trail",[[151,.25,-308],[153,.25,-94],[151,.25,181],[83,.25,326]],5.6);walkway(b,"raised-observation-walk",[[141,.25,-302],[142,12,-207],[138,24,-136],[130,40,-59],[125,51,7]],5.2,"warm");
      b.part("observation-deck",125,51,7,21,.5,19,"warm",{material:2,wx:1.6,wy:1.8});b.beam("deck-east-rail",[135,52.2,-2],[135,52.2,16],.16,"silver");b.beam("deck-south-rail",[115,52.2,16],[135,52.2,16],.16,"silver");
      [[-75,-301,15,7.6,6.4],[-38,-342,17.1,7.4,8.2],[16,-329,14.6,6.4,7.1],[61,-297,16.8,7.1,6.7],[115,-284,14.2,6.3,5.8],[165,-229,13.4,5.6,6.2],[175,-98,16.2,6.7,7.3],[174,45,15.1,6.7,6.4],[168,210,13.9,6.1,6.3],[96,319,14.7,6.2,7.0],[18,357,16.1,7.3,7.0],[-63,323,14.4,6.1,6.9],[-119,261,13.1,5.9,5.8],[-145,117,16.9,7.5,7.1],[-153,-75,15.8,6.5,7.3],[-134,-226,14.8,6.6,6.2]].forEach(function(v,i){plant(b,"forest-tree-"+i,v[0],v[1],v[2],v[3],v[4],i%2?.7:-.8,i%3?"leaf":"green",.09);});
      paving(b,"east-trail-seat-pad",157,43,12,9);bench(b,"trail-seat",157,43,Math.PI/2);paving(b,"trail-bin-pad",145,45,4,4);bin(b,"trail-bin",145,45);b.text("park-sign","HILL / RIVER",151,3.2,-302,"warm",1.1);
    },"park");
    site(b,"west-lake-park","山海绿廊 · 湖畔花园",-2298,-849,"从青岬林道走过弯起的鸢尾桥，绕湖一周，回到重檐观鸟亭。沿木栈台跨过跳板，登上红帆船。",function(b){
      b.cylinder("lake",-18,.15,-16,126,.16,131,[.096,.334,.36],{material:3,detail:2,solid:false});walkway(b,"boardwalk",[[-151,.25,-92],[-95,.25,-141],[19,.25,-151],[107,.25,-94],[124,.25,33],[68,.25,127],[-44,.25,149],[-144,.25,90]],5.8,"warm");
      lakePavilion(b);lakeArc(b);lakeReeds(b);irisShore(b);irisLanding(b);
      [[-175,-158,13.5,6.4,6.7],[-55,-188,15.2,7.2,6.4],[82,-171,14.1,6.6,6.2],[160,-84,13.7,5.9,6.5],[173,50,15.6,6.9,7.2],[104,167,13.9,6.1,6.7],[-17,184,15.1,7,6.8],[-155,151,14.6,6.7,6.2],[-190,27,16.4,7.8,7.1],[-189,-84,14.5,6.6,6.8]].forEach(function(v,i){plant(b,"lake-tree-"+i,v[0],v[1],v[2],v[3],v[4],i%2?.9:-.7,"leaf",.09);});
      b.part("flowerbed-west",-163,.31,38,27,.45,57,"stone");b.part("flowers-west",-163,.6,38,24,.24,53,[.24,.38,.23],{material:7,solid:false});paving(b,"trail-pad",164,107,14,11);bench(b,"lake-seat",164,107,Math.PI/2);bin(b,"lake-bin",154,112);
    },"park");
    site(b,"west-playground","山海绿廊 · 亲子运动公园",-2318,-346,"秋千和球场外，一只发条蜗牛伏在咖啡馆上。出南门沿花坡翻过蜗牛岭，走进湿地植物园。",function(b){
      b.part("park-lawns",0,.16,0,403,.24,480,"green",{material:7});paving(b,"playground-pad",-84,-58,102,96);paving(b,"basketball-pad",79,-112,125,86);paving(b,"swing-pad",-13.5,32,25,28);paving(b,"parent-seat-pad",-46,-26,8,7);paving(b,"swing-parent-pad",7,44,8,7);paving(b,"tai-chi-pad",44,-10,28,22);paving(b,"cafe-terrace",-78,115,119,93);
      walkway(b,"south-walk",[[-142,.25,181],[158,.25,181]],8);walkway(b,"garden-link",[[7,.25,181],[7,.25,52],[7,.25,-26],[24,.25,-73],[24,.25,-159]],5.5);walkway(b,"play-link",[[-85,.25,-27],[-46,.25,-26],[7,.25,-26]],4);walkway(b,"cafe-link",[[-78,.25,181],[-78,.25,157]],6);
      b.part("basketball-court",79,.43,-112,115,.14,76,"teal",{material:7});b.part("court-centre-line",79,.53,-112,.15,.04,72,"ivory",{solid:false});[-1,1].forEach(function(s){b.part("basket-post-"+s,79+s*52,2.4,-112,.15,4,.15,"silver");b.part("backboard-"+s,79+s*50,3.8,-112,.12,1.25,2.15,"ivory");b.cylinder("basket-rim-"+s,79+s*49,3.5,-112,.40,.10,.40,"red",{solid:false});});
      b.part("sand-area",-84,.4,-58,72,.12,57,"warm",{material:7});b.part("play-tower-floor",-85,2.3,-54,8,.3,7,"red");[[-88,-56],[-82,-56],[-88,-51],[-82,-51]].forEach(function(v,i){b.cylinder("play-tower-post-"+i,v[0],1.5,v[1],.14,2.4,.14,"silver");});b.part("slide",-85,1.5,-46,2,.22,9,"gold",{pitch:.35});b.beam("climbing-a",[-101,.5,-66],[-101,3.3,-66],.14,"silver");b.beam("climbing-b",[-96,.5,-66],[-96,3.3,-66],.14,"silver");[.9,1.5,2.1,2.7,3.3].forEach(function(y,i){b.beam("climb-rung-"+i,[-101,y,-66],[-96,y,-66],.10,"teal");});
      b.part("swing-safety-surface",-13.5,.386,32,9.7,.05,8.15,[.29,.40,.36],{material:24,wx:.65,wy:.65,glyph:"."});
      for(var side of [-1,1]){
        var foot=-13.5+side*3.28,join=-13.5+side*2.18;
        for(var back of [-1,1]){
          b.beam("swing-leg-"+side+"-"+back,[foot,.41,32+back*1.47],[join,3.8,32],.119,[.42,.53,.47],{material:21,glyph:"/"});
          b.cylinder("swing-footing-"+side+"-"+back,foot,.445,32+back*1.47,.169,.10,.166,[.34,.38,.35],{material:21,glyph:":"});
        }
        b.part("swing-pivot-"+side,-13.5+side*.27,3.77,32,.10,.129,.14,[.33,.37,.34],{material:21,glyph:"="});
      }
      b.beam("swing-top",[-15.78,3.8,32],[-11.22,3.8,32],.144,[.44,.54,.48],{material:21,glyph:"-"});
      clockworkCafe(b);snailHill(b);
      shell(b,"park-cafe",-78,115,96,70,6.8,12);b.part("cafe-roof",-78,8,115,103,.6,78,"gold",{pitch:.06});b.text("cafe-title","PARK CAFE",-78,5.8,151,"warm",2);b.light("cafe-light",-74,4.8,134,"warm",29);bench(b,"parent-bench",-46,-26,0);bench(b,"swing-parent-seat",7,44,Math.PI/2);bin(b,"playground-bin",-45,26);
      [[-159,-155,13.3,6.3,6.5],[168,-28,12.7,5.9,6.8],[160,126,11.8,6,5.6],[60,193,14.2,7,6.3],[-161,159,12.9,6.1,5.8],[-176,23,13.1,6.8,6.2],[36,-214,11.9,5.4,5.9],[-52,57,9.7,4.6,5.1],[34,68,10.2,5.2,4.8],[63,24,11.1,5.8,5.3],[-117,29,12.4,5.5,6.2],[104,83,11.5,5.3,5.9],[-20,-145,10.6,5.4,5.1],[106,145,10.2,4.9,5.2]].forEach(function(v,i){plant(b,"play-tree-"+i,v[0],v[1],v[2],v[3],v[4],i%2?.7:-.5,"leaf",.28);});
    },"park");
    site(b,"west-river-garden","西岸滨江 · 湿地植物园",-2270,297,"走过叶脉拱顶下的棕榈，沿月池曲桥穿行，出观江台便是北岸跑步道。",function(b){
      b.part("wetland-soil",-5,.13,21,531,.18,365,"green",{material:7});
      b.cylinder("wetland-water",-55,.18,9,142,.15,95,[.093,.375,.36],{material:3,detail:2,solid:false});
      palmHouse(b);marshDeck(b);moonLotus(b);
      [[-221,-181,15.8,7,7.4],[-179,-91,11.9,6,5.8],[-218.2,71,15.2,7.1,6.6],[-92,184,13.7,6.4,6.1],[93,203,14.4,6.8,6.5],[225,113,15.1,6.6,6.9],[238,-14,14.2,6.5,6.1]].forEach(function(v,i){plant(b,"wetland-tree-"+i,v[0],v[1],v[2],v[3],v[4],i%2?.8:-.7,"leaf",i===0?-.11:.21);});
      paving(b,"view-platform",49,297,117,27);bench(b,"view-seat",30,296,0);bench(b,"view-seat-east",64,296,0);bin(b,"view-bin",87,293);
    },"park");
    site(b,"southeast-wetland","东南湿地 · 望鹭桥与双翼观鸟屋",2224,2400,"从社区路走上望鹭桥，越过芦苇湾，从东门穿进观鸟屋，再从原南门绕回水渠",function(b){
      b.cylinder("pond",7,.16,17,169,.12,107,"water",{material:3,solid:false});
      reedDeck(b);reedHide(b);porcelainCrane(b);
      [[-174,-151,10.2,5,4.4],[-71,-146,11.3,5.4,5.1],[74,-146,12.1,5.9,5.5],[211,-95,10.7,4.8,5.2],[214,138,11.8,5.6,5.1],[-154,145,10.6,5.3,4.9],[-211,16,12.2,6.1,5.9]].forEach(function(v,i){plant(b,"wetland-tree-"+i,v[0],v[1],v[2],v[3],v[4],i%2?.6:-.4,"leaf",.095);});
      b.part("bin-pad",-184,.236,-98.2,2.8,.30,2.8,"stone",{material:41});
      bin(b,"entry-bin",-184,-98.2);
    },"park");
  }
  // The cartographer and the real paving use the same physical apron.
  var PORT_QUAY=Object.freeze({id:"port-crane-quay",x:2771,z:-1490,width:161,depth:1320,water:false,green:false});
  var TIDE_PATH={
    id:"east-tide-yard",name:"东港 · 潮汐表小径",type:"walk",width:6.4,
    points:[[2398.52,.43,254],[2411,.42,254],[2427,.397,248],[2448,.378,235],
      [2460,.378,232],[2481,.378,236],[2496,.37,247],[2507,.371,252],
      [2514,.372,253],[2532,.36,225],[2526,.36,151],[2521,.36,89],[2520,.36,43],
      [2558,.36,33],[2594,.36,33]]
  };
  function tidePath(b){
    // The road and the old yard have vertical verges of 53 and 46 cm.
    // Tie the winding causeway into both, with low shoulders on the sides.
    var points=TIDE_PATH.points.slice(0,9),last;
    var stone={material:41,wx:1.24,wy:.93},salt=[.69,.66,.54],grass={material:7};
    for(var [i,[x,y,z]] of points.entries()){
      var p=points[Math.max(i-1,0)],q=points[Math.min(i+1,points.length-1)];
      var nx=q[2]-p[2],nz=p[0]-q[0],len=Math.hypot(nx,nz);
      var key="salt-"+i,section=[-7.5,-3.2,3.2,7.5].map(function(w){
        return [x-2599+w*nx/len,Math.abs(w)>4?-.121:y,z-102+w*nz/len];
      });
      if(i)for(var j=0;j<3;j++){
        var tone=j===1?salt:[.27,.41,.29],mat=j===1?stone:grass;
        b.triangle(key+"-walk-"+j,[last[j],section[j],section[j+1]],tone,mat);
        b.triangle(key+"-walk-b-"+j,[last[j],section[j+1],last[j+1]],tone,mat);
      }
      if(i>0&&i<7){
        var d=i%2?1:-1,u=x-2599+d*3.97*nx/len,v=z-102+d*3.97*nz/len;
        b.cylinder(key+"-peg",u,.77,v,.14,1.78,.14,"teal",{material:21});
        b.cylinder(key+"-light",u,1.76,v,.23,.33,.23,[.72,.97,.91],{material:6,solid:false,emission:1.79});
      }
      last=section;
    }
    // Keep the old square yard at its original height, with a shallow
    // rolled edge on all four sides so it is possible to re-enter on foot.
    b.part("yard-step",0,.002,0,181,.229,492,[.19,.33,.34],stone);
    for(var [i,[x,z,h,lean]] of [[-181,133,11.27,1.13],[-163,160,9.8,-1.1],
      [-142,115,15.1,1.46],[-115,151,13.03,.72],[-123,111,8.12,-1.67]].entries()){
      plant(b,"port-pine-"+i,x,z,h,4.42,3.81,lean,i%2?"leaf":[.17,.37,.26],-.116);
    }
  }

  // The two old vessels are still the base of the skyline. The tide
  // clock faces the yard; the brass tap is visible above the dock road.
  function bubbleWorks(b){
    var bronze=[.89,.48,.16],gold=[.95,.7,.28],enamel=[.14,.42,.45],teal=[.055,.21,.25],
      scarlet=[.87,.18,.084],cream=[.99,.82,.56],ice=[.43,.96,.93];
    var metal={material:21},copper={material:21,emission:.62},lit={material:6,solid:false,emission:1.36};
    var glass={material:16,solid:false},dial={material:21,pitch:Math.PI/2};
    function pipe(id,points,diameter,tint){
      for(var j=1;j<points.length;j++){
        b.beam(id+"-run-"+j,points[j-1],points[j],diameter,tint,copper);
        if(j<points.length-1)b.ball(id+"-bend-"+j,...points[j],diameter*.51,diameter*.51,diameter*.51,tint,copper);
      }
    }
    // Face-mounted clock and a wave of riveted ribs above the north tank.
    for(var s of [-1,1]){
      b.beam("clock-leg-"+s,[s*10,23,-104],[s*7,41,-98],1.42,teal,metal);
      b.beam("clock-brace-"+s,[s*18,23,-123],[s*9,42,-98],1.14,bronze,metal);
    }
    b.cylinder("clock-case",0,43,-99,16.3,5.62,16.3,teal,dial);
    b.cylinder("clock-rim",0,43,-96.54,15.72,1.82,15.72,gold,dial);
    b.cylinder("clock-glaze",0,43,-95.64,14.62,.42,14.62,cream,{...dial,emission:.83});
    for(var i=0;i<31;i++){
      var a=(i-15)*Math.PI/19,r=i%5?11.98:10.16;
      var tick=d=>[d*Math.sin(a),43+d*Math.cos(a),-95.36];
      b.beam("tide-tick-"+i,tick(r),tick(13.23),i%5?.22:.53,i>24?scarlet:teal,metal);
    }
    b.beam("clock-hand",[-2.25,40,-94.84],[6.48,51.64,-94.84],.97,scarlet,{...metal,parameter:.18});
    b.cylinder("clock-button",0,43,-95.04,1.65,1.59,1.65,teal,dial);
    for(var i=0;i<32;i++){
      var a=i*Math.PI/16,x=53.91*Math.sin(a),z=-137+53.91*Math.cos(a),h=13+8*Math.sin(3*a+.28);
      b.beam("tide-rib-"+i,[x,1.38,z],[x,h,z],1.22,enamel,metal);
      b.ball("tide-lamp-"+i,x,h,z,.74,.74,.74,ice,lit);
    }
    for(var [x,z,y,r] of [[0,-137,24,54.23],[-14,36,18.64,47.19],[-14,36,3.21,47.19]]){
      // Circumscribe, rather than inscribe, the iron hoops.
      var pts=G.polygon(r,r,32).map(([u,v])=>[x+u,y,z+v]);
      b.ring("hoop-"+y,pts,.87,bronze,metal);
    }

    // A continuous glazed breaker wraps the south drum. Chord middles
    // clear the cylindrical shell; the seam closes back on the first tile.
    var band={material:21,emission:.41,solid:false},edge;
    for(var i=0;i<=40;i++){
      var a=(i%40)*Math.PI/20,s=Math.sin(a),c=Math.cos(a);
      var h=10.72+2.23*Math.sin(5*a)+.76*Math.sin(10*a-.42);
      var line=[3.2,h-1.19,h].map(y=>[-14+47.23*s,y,36+47.23*c]);
      if(i)for(var j=0;j<2;j++){
        var id="surf-"+i+"-"+j;
        b.triangle(id+"-foam",[edge[j],edge[j+1],line[j]],j?cream:teal,band);
        b.triangle(id+"-tide",[line[j],edge[j+1],line[j+1]],j?ice:enamel,band);
      }
      edge=line;
    }

    // A hollow wheel, an articulated spout and a cascade of blown glass.
    // The water and glints have no collision. The castings do.
    b.cylinder("splash-basin",-14,19.55,36,44.71,.28,44.71,[.12,.48,.53],{material:3,detail:2,solid:false});
    b.cylinder("tap-foot",15,20.23,36,10.4,2.82,10.4,teal,metal);
    pipe("tap-column",[[15,19.39,36],[15,57,36],[15,64,36],[9,67,36],[-19,67,36],[-26,64,36],[-26,56.4,36]],10.34,bronze);
    for(var y of [25,51,57,70])b.cylinder("tap-ring-"+y,15,y,36,y===70?9.14:6.42,2.61,y===70?9.14:6.42,gold,copper);
    b.cylinder("tap-hub",15,68,36,8.57,15,8.57,enamel,copper);
    b.cylinder("tap-stem",15,78,36,2.57,11.34,2.57,gold,copper);
    var wheel=G.polygon(18.1,18.1,30).map(([x,z])=>[15+x,84+z*.32,36+z]);
    var red={material:21,emission:1.66};
    b.ring("tap-wheel",wheel,2.24,scarlet,red);
    for(var j=0;j<6;j++)b.beam("wheel-spoke-"+j,[15,84,36],wheel[j*5],1.62,scarlet,red);
    b.ball("wheel-boss",15,84,36,3.94,2.15,3.94,scarlet,red);
    b.cylinder("tap-cuff",-26,56.5,36,6.21,3.32,6.21,gold,copper);
    b.cylinder("tap-rim",-26,54.82,36,6.44,.64,6.44,teal,metal);
    b.cylinder("jet",-26,37,36,4.78,35.8,4.78,ice,glass);
    for(var i=0;i<11;i++){
      var a=i*2*Math.PI/11,dx=Math.cos(a),dz=Math.sin(a);
      var top=[-26+4*dx,54.71,36+4*dz],mist=[-26+6*dx,19.51,36+6*dz];
      b.beam("spout-thread-"+i,top,mist,i%3?.49:.83,i%2?[.12,.59,.71]:ice,
        {material:21,solid:false,emission:1.24});
      b.ball("spout-foam-"+i,...mist,3.46,1.63+.66*Math.sin(3*a),3.16,ice,glass);
    }
    for(var [i,[x,y,z,r]] of [[-41,24,27,2.6],[-36,26,46,1.67],[-40,30,50,4.61],[-47,41,40,2.27],
      [-49,47,54,6.57],[-31,48,23,3.85],[-2,32,39,5.27],[-6,45,48,2.68],[-45,57,47,1.84],
      [-55,72,48,9.75],[-46,80,31,2.46]].entries()){
      b.ball("bubble-"+i,x,y,z,r,r,r,i%2?ice:[.86,.52,.84],glass);
      for(var s of [-1,1]){
        var patch=[x+.57*r*s,y+.54*r,z+.59*r*s];
        b.ball("bubble-shine-"+i+"-"+s,...patch,.113*r,.178*r,.123*r,[.9,.99,.86],lit);
      }
    }

    // Deep fins and a folded canopy on the existing control-room volume.
    for(var i=0;i<12;i++){
      var x=-34.61+i*9.02;
      b.part("shade-fin-"+i,x,9.05,200.17,.44,16.62,2.39,enamel,{...metal,yaw:i<6?.29:-.29});
    }
    for(var d of [-1,1]){
      var x=15+50.61*d;
      for(var z of [143.7,155,166.3,177.6,188.9,198.36])
        b.part("shade-return-"+d+"-"+z,x,8.9,z,1.76,16.57,.51,enamel,metal);
    }
    b.part("tide-sign-rail",15,12,201.49,57,3.9,.68,teal,metal);
    var edge;
    for(var j=0;j<=14;j++){
      var x=-36+j*7.28,id="shade-"+j;
      var line=[[x,6.81,199.13],[x,j%2?5.95:7.45,205.7]];
      b.beam(id+"-rib",...line,.23,gold,metal);
      if(j){
        b.triangle(id+"-fold",[edge[0],edge[1],line[0]],teal,metal);
        b.triangle(id+"-wing",[line[0],edge[1],line[1]],enamel,metal);
        b.beam(id+"-light",edge[1],line[1],.13,cream,lit);
      }
      edge=line;
    }
  }

  function harbor(b){
    site(b,"port-north-logistics","东港仓储与分拣中心",2051,-1695,"两座不同断面的物流仓库、办公楼、装卸雨棚和货柜组成港区北部的作业院落",function(b){
      paving(b,"logistics-yard",0,0,539,542,"asphalt");volume(b,"west-sorting-hall",-120,-43,168,339,.36,21,"ivory",{wx:14,wy:6});volume(b,"east-warehouse",116,31,162,307,.36,27,"silver",{wx:13,wy:6});volume(b,"north-office",20,-225,245,39,.36,41,"glass");
      b.part("west-sawtooth-roof-a",-120,23,-145,175,.5,125,"roof",{pitch:.045});b.part("west-sawtooth-roof-b",-120,25,-35,175,.5,108,"roof",{pitch:.065});b.part("west-sawtooth-roof-c",-120,27,71,175,.5,109,"roof",{pitch:.08});pitchedRoof(b,"east-gabled-roof",116,31,169,312,28,8.6,"roof");
      [-142,-79,-16,47,110].forEach(function(z,i){b.part("west-loading-door-"+i,-34,6.4,z,.15,10,25,"teal",{material:5,glyph:"=",solid:false});b.part("loading-platform-"+i,-22,1.4,z,23,2.1,31,"stone");});b.part("loading-canopy",-25,8.2,-14,31,.45,309,"gold");
      [[-202,190,18,2,"red"],[-150,191,22,1,"teal"],[-92,204,15,3,"silver"],[7,204,29,2,"blue"],[70,220,19,1,"gold"]].forEach(function(v,i){b.part("outgoing-container-"+i,v[0],v[3]*1.3+.36,v[1],v[2],v[3]*2.6,11,v[4],{material:5,glyph:"|"});});roofService(b,"office-services",20,-225,42.1,[12,8]);b.text("logistics-title","EAST PORT LOGISTICS",18,14,-204,"warm",4);bin(b,"yard-bin",-235,215);
    },"industry");
    site(b,"port-south-industry","东港制造与维修街区",2025,-344,"锯齿厂房、维修库、工人餐厅与低层宿舍在生活横街南侧形成完整工业街区",function(b){
      paving(b,"industrial-yard",0,0,491,867,"asphalt");volume(b,"north-manufacturing",-100,-254,164,276,.36,28,"ivory",{wx:12,wy:6});volume(b,"east-repair-hall",108,-108,165,300,.36,18,"silver",{wx:12,wy:6});volume(b,"south-worker-home",-88,295,163,91,.36,38,"stone");volume(b,"south-canteen",119,327,131,78,.36,10,"brick");
      [-354,-279,-204,-129].forEach(function(z,i){b.part("factory-tooth-roof-"+i,-100,31.2,z,171,.6,70,"roof",{pitch:.12});b.part("factory-skylight-"+i,-100,30.8,z+32,165,5,.25,"glass",{material:10,wx:10,wy:4.2});});pitchedRoof(b,"repair-hall-roof",108,-108,170,306,19.1,7,"roof");
      balconies(b,"worker-home-gallery",-88,340.5,7.3,[-55,-28,-1,26,53],[8,18,28,37],1);storefront(b,"canteen",119,367,85,"WORKERS TABLE","gold");roofService(b,"worker-home-roof",-111,295,39.1,[8,9]);plant(b,"canteen-shade",7,312,11.6,6.1,5.3,.6);bench(b,"canteen-seat",5,336,0);
      b.part("repair-inspection-bay",92,.42,110,129,.2,130,"stone",{material:2});b.part("factory-stack",-121,37.5,-73,9,75,9,"brick");b.cylinder("stack-mouth",-121,76,-73,5.2,2,5.2,"ink");b.text("repair-title","PORT REPAIR",108,12,43,"warm",3);bin(b,"workshop-bin",183,74);
    },"industry");
    site(b,"port-crane-yard","东港集装箱码头",2826,-1490,"岸吊、门式起重机、不同装载高度的货柜和伸向海湾的泊位体现实际港口层次",function(b){
      paving(b,"quay",PORT_QUAY.x-2826,PORT_QUAY.z+1490,PORT_QUAY.width,PORT_QUAY.depth,"asphalt");b.part("quay-wall",19,-1.4,0,10,3.4,1340,"stone");
      [-390,-30,338].forEach(function(z,i){b.beam("crane-west-leg-"+i,[-120,.36,z-42],[-68,67,z-18],2.2,"gold");b.beam("crane-east-leg-"+i,[-22,.36,z+43],[-68,67,z+18],2.2,"gold");b.beam("crane-crosshead-"+i,[-68,66,z-65],[-68,66,z+65],3,"gold");b.beam("crane-mast-"+i,[-68,66,z],[-75,102,z],2.1,"gold");b.beam("crane-seaward-boom-"+i,[-68,71,z],[83,71,z],2.4,"gold");b.beam("crane-landward-boom-"+i,[-68,71,z],[-132,71,z],2.4,"gold");b.beam("crane-seaward-cable-"+i,[-75,102,z],[82,72,z],.28,"silver");b.beam("crane-land-cable-"+i,[-75,102,z],[-132,72,z],.28,"silver");b.part("crane-cabin-"+i,-54,67,z+8,9,7,8,"glass",{material:1,wx:3,wy:3});});
      [[-160,-535,37,3,"blue"],[-161,-452,48,2,"red"],[-161,-277,39,4,"silver"],[-159,-166,51,2,"teal"],[-161,130,45,3,"gold"],[-161,244,34,1,"brick"],[-163,491,52,3,"blue"],[-164,587,41,2,"red"]].forEach(function(v,i){b.part("container-stack-"+i,v[0],v[3]*1.3+.36,v[1],v[2],v[3]*2.6,41,v[4],{material:5,glyph:"|"});});
      b.part("dock-service-office",-100,8.4,584,58,16,61,"ivory",{material:1,wx:5,wy:4});b.text("port-title","EAST PORT",-101,13,616,"warm",3.1);b.light("quay-light",-24,14,154,"warm",70);
    },"port");
    site(b,"port-utilities","港区供水与能源设施",2599,102,"北罐顶上竖着一只金边潮汐表。南罐的水龙头高过控制楼，吹出一串玻璃泡。",function(b){
      tidePath(b);bubbleWorks(b);
      paving(b,"utility-yard",0,0,177,488,"asphalt");b.cylinder("water-tank-north",0,12.9,-137,54,25.2,54,"silver");b.cylinder("water-tank-south",-14,9.9,36,47,19.2,47,"ivory");b.cylinder("tank-dome",0,26,-137,54,7,54,"silver",{parameter:.45});volume(b,"control-house",15,170,101,59,.36,17,"stone");
      // Lift the old cross-yard pipe above the public walk. The
      // trestles share the pipe centreline and avoid the two crossings.
      b.beam("tank-connecting-pipe",[39,9.15,-121],[41,9.15,161],1.1,"teal");
      b.beam("north-pipe-branch",[3,9.15,-104],[39.12,9.15,-104],1.1,"teal");
      b.beam("south-pipe-branch",[0,9.15,59],[40.28,9.15,59],1,"teal");
      for(var z of [-72,-14,36,94,136]){
        var x=39+(z+121)/141;
        b.part("saddle-"+z,x,8.53,z,4.76,.52,1.17,"gold",{material:21});
        for(var d of [-1,1])b.beam("stand-"+z+"-"+d,[x+d*2.33,.28,z],[x+d*.72,8.55,z],.3,"teal",{material:21});
      }
      [-65,-8,49].forEach(function(x,i){b.part("transformer-"+i,x,2.8,-43,15,4.8,22,"silver",{material:5,glyph:"|"});b.cylinder("insulator-"+i,x,6.1,-43,1,2.1,1,"ivory",{material:5,glyph:"="});});b.text("utility-title","WATER / POWER",15,12,201.9,"warm",2.1);roofService(b,"control-roof",16,173,18.1,[9,8]);
    },"infrastructure");
    site(b,"port-construction","东港更新 · 建筑工地",1569,303,"尚未完成的楼层、塔吊、脚手架和材料堆表现城市持续建设，围挡留出街道通行",function(b){
      paving(b,"building-yard",0,0,201,327,"asphalt");[-56,-24,8,40,72].forEach(function(x,i){[-93,-41,11,63].forEach(function(z,j){b.part("concrete-column-"+i+"-"+j,x,28,z,1.8,55,1.8,"stone");});});[6,14,22,30,38,46,54].forEach(function(y,i){b.part("floor-slab-"+i,9,y,-17,140,.7,164,"silver");});
      b.part("unfinished-core",16,39,-63,29,78,27,"stone");b.beam("tower-crane-mast",[-74,.36,-108],[-74,94,-108],2.1,"gold");b.beam("tower-crane-jib",[-137,93,-108],[43,93,-108],1.6,"gold");b.beam("tower-crane-stay-a",[-74,105,-108],[-136,94,-108],.25,"silver");b.beam("tower-crane-stay-b",[-74,105,-108],[42,94,-108],.25,"silver");b.part("crane-cabin",-66,91,-108,7,6,6,"glass",{material:1});
      b.part("materials-bricks",-45,1.1,115,43,1.6,19,"brick",{material:5,glyph:"="});b.part("materials-steel",35,1.2,109,55,1.7,15,"silver",{material:5,glyph:"|"});b.part("north-hoarding",0,1.65,-159,194,2.6,.24,"teal",{material:5,glyph:"|"});b.part("west-hoarding",-95,1.65,0,.24,2.6,317,"teal",{material:5,glyph:"|"});b.text("site-title","CITY IN PROGRESS",2,2.3,157,"warm",2.1);
    },"construction");
  }
  function airport(b){
    site(b,"airport-terminal","西湾空港 · 航站楼",Airport.TERMINAL_X,Airport.TERMINAL_Z,"流线屋顶、开放候机厅、登机廊与落客雨棚连接跑道、空港大道和公共交通",function(b){
      paving(b,"terminal-ground",0,0,318,787,"ivory");paving(b,"terminal-main-floor",-8,0,188,416,"ivory");b.part("east-glass-facade",86,8.4,0,.15,15.8,404,"blue",{material:16,solid:false});
      var gates=[-173,-84,7,97,181],glassStart=-202;
      gates.concat([206]).forEach(function(z,i){
        var end=z-4;
        b.part("west-glass-facade-"+i,-102,8.4,(glassStart+end)/2,.15,15.8,end-glassStart,"blue",{material:16,solid:false});
        glassStart=z+4;
      });
      [-1,1].forEach(function(end){[-1,1].forEach(function(side){b.part("end-glass-"+end+"-"+side,-8+side*52.75,8.4,end*208,82.5,15.8,.15,"blue",{material:16,solid:false});});b.part("end-lintel-"+end,-8,16.6,end*208,188,.6,.5,"silver");});
      [-194,-110,-30,51,131,198].forEach(function(z,i){[-99,82].forEach(function(x,j){
        var top=j===0?20.87:23.15;
        b.cylinder("hall-column-"+i+"-"+j,x,(top+.36)/2,z,.42,top-.36,.42,"ivory");
      });});
      var roof=[[-116,17],[-94,22],[-59,27],[-7,30],[43,28],[83,23],[110,17]];for(var i=0;i<roof.length-1;i++){var a=roof[i],c=roof[i+1];b.triangle("wing-roof-"+i+"a",[[a[0],a[1],-220],[c[0],c[1],-220],[c[0],c[1],220]],"silver");b.triangle("wing-roof-"+i+"b",[[a[0],a[1],-220],[c[0],c[1],220],[a[0],a[1],220]],"silver");}
      [-194,-110,-30,51,131,198].forEach(function(z,row){for(var i=0;i<roof.length-1;i++){var a=roof[i],c=roof[i+1];b.beam("roof-rib-"+row+"-"+i,[a[0],a[1]-.12,z],[c[0],c[1]-.12,z],.30,"ivory");}});
      b.part("arrival-canopy",131,7.3,0,54,.45,440,"gold",{roll:.045});
      [-202,-121,-35,56,145,204].forEach(function(z,i){
        b.part("arrival-post-"+i,153,4.22,z,.48,7.72,.48,"ivory");
        b.beam("arrival-crossbeam-"+i,[104,5.85,z],[153,8.06,z],.29,"silver");
        b.part("arrival-inner-post-"+i,104,3.11,z,.42,5.5,.42,"silver");
      });
      gates.forEach(function(z,i){
        // Rise before crossing the service road, then step down inside the hall.
        var airportGate=Airport.GATE,scenic=i===airportGate.index;
        var nose=scenic?[airportGate.fixedEnd-Airport.TERMINAL_X,airportGate.deck-.22]:[-268,2.05];
        var sections=[[nose[0],nose[1],-225,4.72],[-225,4.72,-102,4.72]];
        sections.forEach(function(s,j){
          var x=(s[0]+s[2])/2,y=(s[1]+s[3])/2,span=Math.hypot(s[2]-s[0],s[3]-s[1])+.12,roll=Math.atan2(s[3]-s[1],s[2]-s[0]);
          var id="gate-"+i+"-"+j;
          b.part(id+"-floor",x,y,z,span,.44,7,"silver",{material:2,roll:roll});
          b.part(id+"-roof",x,y+3.43,z,span,.38,7.6,"silver",{roll:roll});
          [-1,1].forEach(function(side){
            b.part(id+"-glass-"+side,x,y+1.7,z+side*3.44,span,2.97,.12,"blue",{material:16,roll:roll});
            for(var frame=s[0]+6;frame<s[2]-3;frame+=16){
              var deck=s[1]+(s[3]-s[1])*(frame-s[0])/(s[2]-s[0]);
              b.part(id+"-frame-"+side+"-"+frame,frame,deck+1.73,z+side*3.44,.29,3.14,.24,"ivory");
            }
          });
        });
        [[-238,3.8],[-173,4.55],[-110,4.55]].forEach(function(p,j){b.part("gate-pier-"+i+"-"+j,p[0],p[1]/2,z,1.8,p[1],2.8,"stone");});
        b.part("gate-landing-"+i,-99,4.72,z,6,.44,7,"ivory",{material:2});
        for(var step=1;step<=23;step++){
          var height=(4.94-.36)*(1-step/24);
          b.part("gate-stair-"+i+"-"+step,-96+(step-.5)*.62,.36+height/2,z,.64,height,6.7,"silver",{material:2});
        }
        if(scenic)Airport.gateLayout(b,z);
      });
      volume(b,"north-service-wing",-19,-294,220,71,.36,12,"ivory");volume(b,"south-service-wing",-25,300,209,65,.36,11,"stone");b.text("terminal-title","WEST BAY AIRPORT",-8,11,209,"warm",3.4);b.text("arrival-title","ARRIVALS",-28,6.5,333,"warm",2.4);
      [-110,-40,31,102,172].forEach(function(z,i){bench(b,"terminal-seat-"+i,44,z,Math.PI/2,"silver");});b.part("check-in-counter",-19,1.6,-167,81,2.4,3.4,"ivory");b.part("departure-board",-15,9.1,-168,43,4,.2,"ink",{material:5,glyph:"=",emission:.1});b.light("terminal-light-a",-13,12,-61,"warm",68);b.light("terminal-light-b",-13,12,113,"warm",68);
      [-110,-40,31,102,172].forEach(function(z,group){[-70,-55].forEach(function(x,row){for(var seat=0;seat<10;seat++){var pz=z+(seat-4.5)*1.08,id="waiting-"+group+"-"+row+"-"+seat;b.part(id+"-seat",x,.91,pz,.68,.16,.92,"blue");b.part(id+"-back",x-.31,1.24,pz,.12,.68,.92,"blue");b.part(id+"-foot",x,.56,pz,.35,.40,.13,"silver");b.part(id+"-arm",x,1.08,pz+.44,.64,.08,.06,"silver");}});b.text("gate-name-"+group,"GATE A"+(group+1),-69,4.3,z-8,"warm",.75);});
      [-51,-33,-15,3].forEach(function(x,i){b.part("counter-screen-"+i,x,3.2,-167,1.2,.82,.10,"blue",{material:6,emission:.4});b.text("check-in-number-"+i,"0"+(i+1),x,5.1,-168,"warm",.67);[-1,1].forEach(function(s){b.cylinder("queue-post-"+i+"-"+s,x+s*3,1.14,-157,.07,1.56,.07,"silver");});b.beam("queue-belt-"+i,[x-3,1.65,-157],[x+3,1.65,-157],.035,"teal",{solid:false});});
      shell(b,"hall-coffee-kiosk",-57,195,38,20,4.1,5);b.text("coffee-kiosk-name","COFFEE",-57,3.5,205.2,"warm",.72);b.part("information-desk",-19,1.23,32,11,1.74,4.2,"stone");b.text("information-name","INFORMATION",-19,4.7,30,"warm",.56);b.part("info-screen",-20,2.48,32,1.6,.97,.11,"blue",{material:6,emission:.45});
      [[44,-37],[-70,34],[-55,104]].forEach(function(v,i){b.part("luggage-"+i,v[0]+.9,.81,v[1],.42,.83,.57,["red","gold","teal"][i]);b.part("luggage-handle-"+i,v[0]+.9,1.38,v[1],.29,.30,.06,"silver");});
    },"airport");
    site(b,"airport-runway","西湾空港 · 跑道与滑行道",-2305,1910,"带中线、阈值、编号、边灯的长跑道和相连滑行道让机场成为可辨识的城市交通设施",function(b){
      b.part("runway",0,.12,0,67,.24,1110,"asphalt",{material:11});b.part("taxiway",116,.11,0,24,.24,1080,"asphalt",{material:11});walkway(b,"taxi-link-north",[[0,.12,-391],[116,.12,-391],[176,.12,-311]],17,"asphalt");walkway(b,"taxi-link-south",[[0,.12,393],[116,.12,393],[176,.12,314]],17,"asphalt");
      [-391,393].forEach(function(z,i){b.part("taxi-turn-apron-"+i,57,.117,z,153,.234,74,"asphalt",{material:11});});
      for(var z=-503;z<=503;z+=64){b.part("runway-centreline-"+z,0,.26,z,1.4,.05,30,"white",{material:6,emission:.12,solid:false});[-1,1].forEach(function(s){b.light("runway-edge-"+z+"-"+s,s*34,.45,z,"white",9,{emission:1.4});});}
      [-1,1].forEach(function(s){[-22,-14,-6,6,14,22].forEach(function(x,i){b.part("threshold-"+s+"-"+i,x,.26,s*491,3,.04,37,"white",{solid:false});});});b.text("runway-number","09",0,1,-460,"white",8.3);b.part("apron",198,.08,0,129,.16,650,"asphalt",{material:11});
      b.cylinder("control-tower-shaft",241,22,-466,7,44,7,"ivory",{parameter:.74});b.cylinder("control-room",241,47,-466,14,8,14,"blue",{material:1,wx:5.3,wy:3.6,parameter:1.25});b.cylinder("control-roof",241,52,-466,18,2,18,"silver");b.light("control-beacon",241,53.1,-466,"red",16,{emission:1.4});
    },"airport");
    site(b,"airport-hangars","西湾空港 · 机库与地面服务",-2193,2595,"两座不同屋顶的机库、地勤维修与燃料服务区靠近跑道，库内保留开放通路",function(b){
      paving(b,"hangar-yard",0,0,651,194,"asphalt");shell(b,"west-hangar",-204,-20,125,111,18,31);pitchedRoof(b,"west-hangar-roof",-204,-20,133,119,18.7,8.1,"roof");shell(b,"east-hangar",22,-20,138,117,21,38);b.part("east-hangar-slope-roof",22,23,-20,146,.55,124,"silver",{roll:-.03});
      volume(b,"ground-services",235,-14,134,93,.36,13,"ivory");b.cylinder("fuel-tank",285,5,66,21,9.4,21,"silver");b.part("fuel-pipe",254,1,63,50,1.2,1.2,"teal");b.text("hangar-title","AIR SERVICE",16,14,40,"warm",3.4);b.light("hangar-light",13,13,-25,"warm",45);
    },"airport");
    site(b,"airport-living","空港大道 · 通勤社区",-1758,1317,"旅客酒店、空港宿舍和便利商店在机场北入口形成有人使用的街区",function(b){
      airportCommunity(b);volume(b,"west-traveller-hotel",-180,0,81,131,.36,73,"silver");volume(b,"hotel-upper",-188,-14,59,87,73.36,22,"glass");volume(b,"centre-dormitory",-4,-7,121,89,.36,45,"ivory");volume(b,"east-transit-house",204,9,71,119,.36,61,"stone");
      balconies(b,"dormitory-front",-4,37.5,7,[-39,-13,13,39],[8,18,28,38],1);storefront(b,"hotel-food",-180,67,49,"AIRPORT HOTEL","gold");storefront(b,"dormitory-mart",-4,39,52,"MART","teal");roofService(b,"hotel-service",-188,-14,96.1,[9,8]);roofPlant(b,"dormitory-green-roof",-4,-7,46.1,87,59);plant(b,"airport-court-plane",90,41,12.3,6,5.6,.7);bench(b,"hotel-seat",-99,29,0);
    });
  }
  function infill(b){
    site(b,"north-green-tunnel","北城绿顶隧道",-1750,-1900,"金融区入口道路穿过绿顶盖挖空间，开放的两端、衬砌、灯带和检修步道可以实际飞穿",function(b){
      b.part("tunnel-west-wall",-17.7,5.4,0,1.4,10.6,184,"stone",{material:5,glyph:"|"});b.part("tunnel-east-wall",17.7,5.4,0,1.4,10.6,184,"stone",{material:5,glyph:"|"});b.part("tunnel-roof",0,11.1,0,37,1,188,"silver");b.part("green-roof",0,11.68,0,37,.15,188,"leaf",{material:7});
      b.part("maintenance-west",-15.9,.33,0,1.2,.12,179,"ivory",{material:2,wx:2.5,wy:2.2});b.part("maintenance-east",15.9,.33,0,1.2,.12,179,"ivory",{material:2,wx:2.5,wy:2.2});[-1,1].forEach(function(s){b.beam("roof-pipe-"+s,[s*13,9.7,-90],[s*13,9.7,90],.22,"teal");[-70,-34,4,41,77].forEach(function(z,i){b.light("tunnel-lamp-"+s+"-"+i,s*14.8,6.7,z,"warm",27);});});
      b.text("tunnel-title","NORTH GREEN TUNNEL",0,9.2,94,"warm",2);b.part("entrance-west-wing",-26,3.1,93,15,5.6,10,"ivory");b.part("entrance-east-wing",26,3.1,93,15,5.6,10,"ivory");
    },"tunnel");
    site(b,"axis-west-street","花城步行轴西侧 · 日常商住街",888,1795,"贴近步行轴的曲尺住居、斜角办公翼与楼下小店把原本空白的街区补成连续生活界面",function(b){
      paving(b,"mixed-court",0,0,95,251);volume(b,"west-long-home",-19,19,29,164,.36,47,"ivory");volume(b,"north-turning-home",17,-88,56,40,.36,47,"stone");volume(b,"south-home",8,100,65,39,.36,35,"brick");
      b.loft("north-angled-crown",[{y:47.36,points:[[-11,-109],[46,-109],[46,-67],[-11,-67]]},{y:60,points:[[-5,-101],[39,-101],[39,-79],[-5,-79]]}],"silver");balconies(b,"south-balconies",8,119.5,6.8,[-21,0,21],[8,18,28,34],1);storefront(b,"south-bakery",8,121,37,"BREAD","gold");b.part("east-side-shop-front",38,2.7,11,.22,4.7,75,"warm",{material:10,wx:7.4,wy:4.2});b.part("east-shop-awning",41,5.4,11,6,.3,84,"teal");
      roofPlant(b,"home-roof-garden",-18,31,48.1,18,87);roofService(b,"south-roof",9,97,36.1,[7,6]);plant(b,"street-court-tree",17,43,10.6,4.8,5.3,.4);bench(b,"resident-seat",21,63,0);bin(b,"shop-bin",42,62);
    });
    site(b,"axis-east-street","花城步行轴东侧 · 小型商务与住居",1073,1808,"圆角办公楼、L形公寓和下层餐饮围出开放庭院，缩小步行轴与两侧街墙之间的距离",function(b){
      paving(b,"urban-court",0,0,104,303);volume(b,"north-office",-4,-91,44,75,.36,64,"silver");b.cylinder("north-office-elliptic-crown",-4,70,-91,21,11,35,"gold",{parameter:.7});volume(b,"east-residential",32,51,30,157,.36,43,"ivory");volume(b,"south-turning-wing",-7,115,64,28,.36,43,"stone");
      balconies(b,"south-home-balconies",-7,129,6.4,[-21,0,21],[8,18,28,38],1);b.part("west-cafe-glass",-33,2.8,-8,.18,4.8,47,"warm",{material:10,wx:6.5,wy:4.2});b.part("west-cafe-awning",-36,5.6,-8,6,.35,57,"gold");volume(b,"cafe-body",-17,-8,33,49,.36,8,"brick");
      roofService(b,"office-service",-5,-110,76.1,[8,7]);roofPlant(b,"home-garden",30,63,44.1,20,86);plant(b,"courtyard-magnolia",-8,55,9.8,4.4,5.1,-.3);bench(b,"cafe-seat",-39,35,Math.PI/2);bin(b,"cafe-bin",-40,50);
    });
    site(b,"raffles-east-neighbours","朝天门东侧 · 滨江生活组团",2415,1412,"弧形酒店、退台住宅与河岸餐馆围绕来福士形成有居民、有店面、有屋顶庭院的滨江街区",function(b){
      paving(b,"waterfront-block",0,0,319,773);b.cylinder("north-oval-hotel",53,-.5+70,-254,49,139,84,"silver",{material:1,wx:4.7,wy:4.3,parameter:.86});volume(b,"west-home",-89,-17,47,184,.36,97,"ivory");volume(b,"south-long-home",-14,261,207,65,.36,75,"stone");volume(b,"south-stepped-top",-39,256,133,46,75.36,21,"glass");
      volume(b,"east-small-home",116,57,47,139,.36,62,"brick");balconies(b,"south-front",-14,293.5,7.2,[-71,-43,-15,13,41,69],[9,22,35,48,61,73],1);balconies(b,"west-home-front",-89,75,7,[-15,15],[10,24,38,52,66,80,94],1);volume(b,"river-cafe",-87,-260,65,111,.36,12,"ivory");storefront(b,"river-food",-87,-202,61,"RIVER CAFE","gold");
      roofPlant(b,"south-roof-garden",60,271,76.1,26,39);roofService(b,"south-roof-services",-49,256,97.1,[9,8]);plant(b,"river-community-tree",1,51,13.3,6.4,6.7,.7);plant(b,"hotel-lunch-tree",-28,-150,12,5.7,5.9,-.6);bench(b,"community-seat",3,76,0);bin(b,"community-bin",18,76);
    });
    site(b,"raffles-south-community","朝天门南侧 · 社区与商业",2040,2044,"四栋不同高度的住宅、生活商场与开放广场围住东岸社区路，湿地公园就在街道另一侧",function(b){
      paving(b,"community-ground",0,0,542,241);volume(b,"west-home",-201,-7,52,171,.36,69,"ivory");volume(b,"east-home",202,10,60,153,.36,91,"silver");volume(b,"north-home",-52,-72,140,40,.36,55,"stone");volume(b,"south-home",33,75,153,39,.36,42,"brick");
      volume(b,"east-upper-home",214,-5,39,101,91.36,19,"glass");balconies(b,"north-front",-52,-52,7,[-46,-23,0,23,46],[8,20,32,44,54],1);balconies(b,"south-front",33,94.5,6.8,[-50,-25,0,25,50],[8,18,28,38],1);volume(b,"community-retail",36,-19,83,84,.36,11,"ivory");storefront(b,"community-food",36,24,65,"DAILY FOOD","gold");
      roofPlant(b,"home-green-roof",-53,-72,56.1,106,26);roofService(b,"east-services",214,-5,111.1,[8,10]);plant(b,"community-camphor",-78,28,12.1,6,5.8,.5);bench(b,"community-seat",-77,47,0);bin(b,"community-bin",-63,47);
    });
    site(b,"raffles-parking","东岸社区 · 停车与充电",2450,2044,"开放停车楼、地面停车位、充电桩和社区便利店组成路旁的日常交通设施",function(b){
      paving(b,"parking-ground",0,0,166,244,"asphalt");[0,1,2].forEach(function(level){b.part("parking-floor-"+level,-13,level*4+.36,0,131,.45,170,"stone");[-57,-13,31].forEach(function(x,i){[-65,0,65].forEach(function(z,j){b.part("parking-column-"+level+"-"+i+"-"+j,x,level*4+2.3,z,1.1,3.8,1.1,"silver");});});b.part("parking-edge-"+level,-13,level*4+1.1,85,132,1,.25,"teal");});
      b.part("parking-side-ramp",66,4.35,0,11,.45,113,"asphalt",{material:11,pitch:-.071});b.part("charging-stall",-55,1.18,112,1.1,1.6,.6,"teal");b.part("charging-display",-55,1.46,112.32,.78,.55,.05,"blue",{material:6,emission:.2});b.text("parking-title","P / EV",-18,10.7,85,"white",2.8);bin(b,"parking-bin",37,107);
    },"parking");
  }
  function foldedMarketRoof(b){
    var sheet={material:22,wx:.52,wy:.40},metal={material:21,wx:.42,wy:.36};
    b.part("mart-roof-deck",-3,24.49,168,63.7,.30,47.6,[.48,.48,.43],{material:27});
    for(var [i,z] of [152,165.2,178.4].entries()){
      var id="mart-monitor-"+i,low=z-5.4,high=z+4.7,y0=24.65,y1=28.72;
      var rise=y1-y0,run=high-low,axis=Math.atan2(rise,run);
      b.part(id+"-fold",-3,(y0+y1)*.5,(low+high)*.5,57,.26,Math.hypot(run,rise)+.18,[.385,.469,.463],
        Object.assign({pitch:-axis},sheet));
      b.part(id+"-clerestory",-3,(y0+y1)*.5,high,56.3,rise,.22,[.42,.62,.61],{material:16});
      for(var x of [-31.3,25.3]){
        b.triangle(id+"-flashing-"+x,[[x,y0,low],[x,y1,high],[x,y0,high]],[.52,.51,.44],sheet);
      }
      for(var x of [-30,-21,-12,-3,6,15,24]){
        b.part(id+"-glazing-mullion-"+x,x,(y0+y1)*.5,high+.16,.186,rise,.30,[.47,.46,.37],metal);
      }
      b.beam(id+"-gutter",[-31.8,y1-.055,high+.22],[25.8,y1-.055,high+.22],.32,[.37,.44,.41],metal);
    }
  }
  function flowerWestHousing(b){
    var dark=[.39,.44,.44],stone=[.656,.614,.516],ceramic=[.569,.601,.557],liner=[.593,.568,.476];
    var floor={material:27,wx:1.19,wy:2.10},frame={material:23,wx:.48,wy:.27,detail:2};
    volume(b,"south-house",3,68,58,81,.36,45,stone,residentialFace(liner,37,3.61,3.12));
    b.part("south-transfer-deck",3,45.42,68,58.5,.58,81.65,liner,floor);
    volume(b,"south-west-wing",-11,69,24,67,45.70,30.66,ceramic,residentialFace(liner,69,3.31,3.12));
    volume(b,"south-east-wing",15,60,23.5,68,45.70,38.01,dark,residentialFace("silver",105,3.52,3.16));
    b.part("south-west-terrace",-11,76.47,69,24.50,.22,67.45,liner,floor);
    b.part("south-east-terrace",15,83.82,60,23.93,.22,68.4,ceramic,floor);
    volume(b,"south-west-lift",-13.5,58,12.2,27.8,76.56,9.32,stone,residentialFace(liner,166,3.21,3.40));
    b.part("south-west-coping",-13.5,86.12,58,12.9,.53,28.2,dark,floor);
    b.part("south-east-plant-room",16,86.43,51,15.4,5.27,25.7,dark,
      {material:22,wx:.62,wy:.52});
    b.part("south-east-plant-flashing",16,89.13,51,16.05,.35,26.2,"silver",
      {material:21,wx:.48,wy:.45});
    balconies(b,"south-front",3,108.5,7,[-18,0,18],[10,24,38],1);
    balconies(b,"south-west-balconies",-11,102.5,6.5,[-6.4,6.4],[52.36,63.44,73.08],1);
    balconies(b,"south-east-balconies",15,94,6.8,[-6,6],[54.51,69.28,80.51],1);
    b.part("south-front-raised-parapet",2.5,46.05,108.54,56,1.04,.20,ceramic,frame);
    b.part("south-west-terrace-parapet",-11,77.01,102.29,23.40,1.02,.20,liner,frame);
    b.part("south-east-terrace-parapet",15,84.35,93.79,22.8,1.02,.20,liner,frame);
    roofPlant(b,"south-green",-12,79,76.63,15.8,10.3);
    roofPlant(b,"south-low-green",16,105.6,45.77,17,3.38);
    roofPlant(b,"south-east-green",15.5,82,83.98,15.7,11.5);
    plant(b,"south-roof-myrtle",-13.7,79.5,4.2,2.3,2.1,.14,[.34,.49,.32],77.48);
  }
  function riverHotelCrown(b){
    var panels={material:1,wx:5.3,wy:3.25,trim:[.59,.63,.588],phase:.73,emission:.075};
    var steel=[.385,.434,.392],stone=[.59,.55,.446],bronze={material:21,wx:.58,wy:.44};
    var bottom=[[195,-21],[201,-27],[310,-27],[319,-18],[319,22],[313,27],[202,27],[195,19]];
    var shoulder=[[201,-18],[207,-24],[303,-24],[311,-17],[311,18],[306,23],[206,25],[201,17]];
    var roof=[[214,-14],[220,-19],[291,-20],[299,-15],[295,12],[290,16],[220,22],[212,16]];
    b.loft("hotel-cut-crown",[{y:75.36,points:bottom},{y:81.6,points:shoulder},{y:87,points:roof}],
      [.331,.448,.440],panels);
    b.ring("hotel-crown-base",bottom.map(function(p){return [p[0],75.65,p[1]];}),.64,stone,bronze);
    b.ring("hotel-crown-coping",roof.map(function(p){return [p[0],87.12,p[1]];}),.74,steel,bronze);
    b.part("hotel-recessed-service-crown",256,88.57,-3.9,47,3.14,21.1,steel,{material:22,wx:.64,wy:.51});
    b.part("hotel-service-top",256,90.29,-3.9,47.6,.37,21.65,stone,bronze);
    b.part("hotel-air-intake",251,88.84,6.78,31.12,1.76,.32,[.283,.34,.325],{material:22,wx:.28,wy:.34});
  }
  // From the ferry the street reads from left to right as a recessed
  // hotel terrace, a faceted cafe, a produce court and the old tea inn.
  // The four rear shopfronts keep their addresses on the north road.
  function eastQuay(b){
    var pale=[.83,.76,.6],jade=[.105,.366,.303],wine=[.538,.16,.139],bronze=[.8,.478,.224];
    var brick={material:23,wx:.48,wy:.26},slate={material:24,wx:1.15,wy:.72},tin={material:21};
    paving(b,"frontage",0,0,680,74);
    function house(id,ring,x,w,d,h,tint,stone,finish){
      sciencePrism(b,id,ring,.36,7.12,stone,brick);
      b.part(id+"-soffit",x,7.33,0,w+.53,.42,d+.56,pale,slate);
      volume(b,id+"-rooms",x,0,w,d,7.54,h-7.54,tint,finish);
    }
    house("west-guesthouse",[[-329.5,-28.5],[-305,-28.5],[-305,-12],[-252,-12],[-252,-28.5],
      [-214.5,-28.5],[-214.5,28.5],[-329.5,28.5]],-272,115,57,31.36,"ivory",wine);
    house("middle-home",[[-187.5,-8],[-154,-8],[-154,-27],[-83,-27],[-83,-11],
      [-50.5,-11],[-50.5,27],[-187.5,27]],-119,137,54,61.36,"brick",pale);
    house("east-home",[[-13,-27.5],[21,-27.5],[38,-9],[94,-9],[112,-27.5],[141,-27.5],
      [141,27.5],[-13,27.5]],64,154,55,47.36,"stone",jade);
    house("east-hotel",[[195,-14],[221,-14],[235,-27],[273,-27],[282,-9],[319,-9],[319,27],
      [195,27]],257,124,54,75.36,[.402,.503,.467],[.31,.274,.262],
      {wx:5.1,wy:3.54,trim:[.573,.580,.49],phase:2.26});
    volume(b,"west-top",-284,-7,73,40,31.36,15,"roof");
    volume(b,"east-top",81,-3,91,39,47.36,17,"silver");
    riverHotelCrown(b);
    balconies(b,"home-front",-119,27,7.4,[-48,-24,0,24,48],[9,21,33,45,57],1);
    balconies(b,"east-front",64,27.5,7.4,[-57,-28,1,30,59],[8,20,32,44],1);
    roofService(b,"east-service",83,-3,64.4,[9,8]);
    for(var [id,x,z,w,label,tint] of [["tea",-272,30,85,"TEA HOUSE","teal"],
      ["fresh",-119,29,86,"FRESH FOOD","gold"],["east-cafe",64,29,98,"RIVER CAFE","gold"],
      ["hotel",257,29,80,"GUEST HOUSE","teal"]]){
      var gap=z-(id==="tea"?28.5:id==="east-cafe"?27.5:27);
      b.part(id+"-stall",x,3.73,z-gap*.5,w+.28,6.78,gap+.02,jade,slate);
      storefront(b,id,x,z,w,label,tint);
    }
    // The shop walk ended fourteen metres before North Street. Match the
    // courtyard tiles and the original raised sidewalk, not the soil below.
    var tile={material:24,wx:1.14,wy:.78};
    var back=[-340,-210,-56,142,340];
    for(var i=0;i<back.length-1;i++){
      var a=[back[i],.354,36.92],c=[back[i+1],.354,36.92];
      var u=[a[0],.403,51.25],v=[c[0],.403,51.25];
      b.triangle("porch-link-"+i,[a,u,c],"stone",tile);
      b.triangle("porch-link-"+i+"-b",[c,u,v],"stone",tile);
    }
    // Pair the shade trees around the four shop signs, always leaving
    // both the diagonal from each lane and the shop axis free.
    var blossom=[.87,.51,.49],leaves=[.23,.48,.31],honey=[.85,.65,.32];
    for(var [i,[x,z,l,h,paint]] of [[-306,43,17,7.2,blossom],[-240,46,14,6.3,blossom],
      [-162,45,23,8,leaves],[-76,45,21,9.3,leaves],[18,42,12,6.7,honey],
      [117,44,19,8.2,honey],[218,45,17,7.7,leaves],[298,43,18,6,leaves]].entries()){
      var id="porch-garden-"+i;
      b.part(id+"-plinth",x,.57,z,l,.54,2.96,jade,slate);
      b.part(id+"-bed",x,.88,z,l-.62,.14,2.34,"leaf",{material:7});
      for(var d of [-1,1]){
        var yaw=d>0?0:Math.PI;
        plant(b,id+"-tree-"+d,x+d*l*.33,z,h+d*.62,3.41,3.09,d*.65,paint,.91);
        b.part(id+"-seat-"+d,x,.843,z+1.54*d,l*.45,.135,.68,"warm",{material:26,yaw});
      }
    }
    // Tea court: cedar screens disappear into the reveal; the roof
    // scrolls back on itself in dark jade and exposed brass.
    var milk={material:6,emission:.91,solid:false};
    for(var i=0;i<9;i++){
      var x=-302+i*5.86;
      b.part("tea-leaf-"+i,x,3.66,-12.12,5.67,6.18,.28,i===4?jade:honey,{material:10,wx:1.27,wy:1.76});
      b.part("tea-slat-"+i,x-2.87,3.67,-12.31,.28,6.65,.48,wine,tin);
      b.part("tea-lintel-"+i,x,6.49,-12.42,5.55,.23,.38,pale,milk);
    }
    for(var sign of [-1,1]){
      var x=-278.5+sign*22;
      b.cylinder("tea-post-"+sign,x,3.88,-24,.38,7.1,.38,wine,tin);
      b.cylinder("tea-base-"+sign,x,.82,-24,.87,1.02,.87,pale,slate);
      b.beam("tea-brace-"+sign,[x,5.27,-24],[x-sign*3,7.21,-24],.44,bronze,tin);
      bench(b,"tea-seat-"+sign,x-sign*3.3,-16.5,0,"warm");
    }
    for(var i=-5;i<=5;i++){
      var x=-278.5+i*4.72;
      b.beam("tea-hanger-"+i,[x,7.23,-19.76],[x,5.54,-19.76],.091,bronze,tin);
      b.ball("tea-shade-"+i,x,5.12,-19.76,.42,.68,.42,i%2?blossom:pale,milk);
    }
    // Curving eaves rise over the original inn penthouse. The ridge is
    // fixed to its deck at y=46.36, with short rafters under both ends.
    function teaEdge(j,rear){
      var t=j/8;
      return [-284+39*t,46.74+(rear?7.4:0)+4.32*t**4,rear?-6:-31.5-1.52*t*t];
    }
    for(var i=-8;i<8;i++){
      var l=teaEdge(i,false),r=teaEdge(i+1,false),a=teaEdge(i,true),c=teaEdge(i+1,true);
      b.triangle("tea-roof-"+i,[l,r,a],jade,slate);
      b.triangle("tea-peak-"+i,[a,r,c],[.118,.31,.29],slate);
      b.triangle("tea-rear-"+i,[a,c,[l[0],l[1],16.6]],[.09,.253,.253],slate);
      b.triangle("tea-tail-"+i,[[l[0],l[1],16.6],c,[r[0],r[1],16.6]],jade,slate);
      b.beam("tea-gold-"+i,l,r,.45,bronze,tin);
      b.beam("tea-ridge-"+i,a,c,.88,bronze,tin);
      b.beam("tea-blade-"+i,a,l,.27,pale,tin);
      if(i%4===-1||i%4===1)b.beam("tea-foot-"+i,[a[0],46.18,-7],a,.72,wine,tin);
    }
    // Two fruit stalls, one inside each return of the red-brick house.
    for(var [x,z,dir] of [[-171,-8,-1],[-66,-11,1]]){
      var id="fruit-"+x+"-";
      b.part(id+"screen",x,3.55,z-.2,27.5,6.32,.52,jade,{material:10,wx:3.48,wy:2.71});
      b.part(id+"counter",x,.855,z-1.5,16,1.02,1.76,"warm",{material:26});
      for(var i=0;i<5;i++){
        var left=x+(i-2)*3.01;
        b.part(id+"bin-"+i,left,1.46,z-1.5,2.92,.32,1.71,bronze,slate);
        for(var j=-1;j<=1;j++)b.ball(id+"fruit-"+i+"-"+j,left+j*.78,1.84,z-1.45+.21*j,
          .39,.336,.424,[wine,honey,leaves,blossom,bronze][i],{material:4,detail:3,solid:false});
      }
      for(var i=-5;i<=5;i++){
        b.part(id+"awning-"+i,x+i*2.52,5.27,z-2.64,2.55,.18,5.64,i%2?pale:wine,{pitch:-.183,material:26});
        b.part(id+"tab-"+i,x+i*2.52,4.5,z-5.38,2.53,.63,.16,i%2?pale:wine,{material:26});
      }
      b.part(id+"pier",x+dir*12.4,3.75,z-4.85,.87,6.9,.87,jade,tin);
    }
    // A turquoise wave rises from the cafe wall over an outdoor reading room.
    var enamel=[.073,.415,.494];
    b.part("bay-glass",66,3.68,-9.24,55,6.66,.52,enamel,{material:10,wx:4,wy:3.1});
    for(var i=0;i<6;i++){
      var x=43+i*9.1;
      b.beam("bay-rod-"+i,[x,7.22,-20],[x,5.42,-20],.09,bronze,tin);
      b.cylinder("bay-shade-"+i,x,5.24,-20,.96,.45,.96,pale,{...milk,parameter:.47});
      if(i===2||i===3)continue;
      b.cylinder("bay-stand-"+i,x,.92,-20,.19,1.14,.19,bronze,tin);
      b.cylinder("bay-table-"+i,x,1.54,-20,1.42,.17,1.42,pale,slate);
      for(var dz of [-2.29,2.29])b.cylinder("bay-seat-"+i+"-"+dz,x,.711,-20+dz,.58,.75,.58,wine,brick);
    }
    var loop=(i,t)=>[2+6*i,11.04+4.87*Math.sin(i*.378)+i*.26+5.1*t,-32-t*2];
    for(var i=0;i<21;i++){
      var a=loop(i,0),v=loop(i,1),c=loop(i+1,0),d=loop(i+1,1);
      b.triangle("surf-"+i,[a,c,v],i%2?enamel:jade,tin);
      b.triangle("crest-"+i,[c,d,v],i%2?jade:enamel,tin);
      b.beam("spume-"+i,v,d,.31,pale,milk);
      b.beam("wave-rib-"+i,a,v,.29,bronze,tin);
      if(i%3===0)b.beam("wave-tie-"+i,[a[0],a[1]+1.65,-27.3],a,.5,bronze,tin);
    }
    // The hotel's original cut crown remains the tallest point. A row
    // of amber glass lanterns steps down to the two covered entrances.
    for(var [x,z,w] of [[208,-14,23],[301,-9,32]]){
      var id="lantern-lobby-"+x;
      b.part(id+"-facade",x,3.68,z-.19,w,6.62,.49,wine,{material:10,wx:2.31,wy:3.8});
      for(var j of [-1,1]){
        var u=x+j*w*.39;
        b.part(id+"-column-"+j,u,3.72,-23,1.35,6.89,1.12,jade,tin);
        b.part(id+"-light-"+j,u,4.08,-23.64,.62,4.71,.19,honey,milk);
      }
      for(var j=-2;j<=2;j++){
        var y=4.56+.26*Math.abs(j),u=x+j*2.22;
        b.beam(id+"-cord-"+j,[u,7.3,-22],[u,y,-22],.088,bronze,tin);
        b.cylinder(id+"-lantern-"+j,u,y,-22,.595,1.76,.595,honey,milk);
        b.cylinder(id+"-cap-"+j,u,y+.9,-22,.644,.15,.644,bronze,tin);
      }
    }
  }

  // A fish lantern balanced on its submerged tail. Each hoop turns
  // with the spine; joining the facets this way keeps the belly round
  // in the view from the door as well as from a passing car.
  function gardenCarp(b,metal,brass,glow){
    var vermilion=[.87,.21,.08],cinnabar=[.68,.09,.08],ink=[.07,.18,.19],honey=[1,.68,.22];
    var p=(x,y,z)=>[114+x,y,42.6+z];
    var silk={material:6,solid:false,emission:.76};
    // A climber can stand in the shallow pool. Keep the supporting
    // post, both tail folds and the lower three courses physical.
    var frame={material:21},skin={material:6,emission:.76},rail={material:6,emission:.96};
    var spine=[[-6.86,8.96,.74,.8],[-5.32,8.46,1.89,1.39],[-3.16,7.68,2.38,1.83],
      [-.89,6.48,2.23,1.62],[1.29,4.6,1.72,1.24],[2.44,2.89,.85,.8],[3.34,1.81,.52,.47]];
    var hoops=spine.map(function([x,y,h,w],i){
      var prev=spine[Math.max(0,i-1)],next=spine[Math.min(spine.length-1,i+1)];
      var a=Math.atan2(next[1]-prev[1],next[0]-prev[0]);
      return Array.from({length:8},(_,j)=>{
        var t=j*Math.PI/4,r=h*Math.cos(t);
        return p(x-Math.sin(a)*r,y+Math.cos(a)*r,w*Math.sin(t));
      });
    });
    for(var [i,row] of hoops.entries()){
      b.ring("carp-rib-"+i,row,i ? .092 : .19,brass,i>=4?rail:glow);
      if(i===0)continue;
      for(var j=0;j<8;j++){
        var k=(j+1)%8,v=hoops[i-1],id="carp-"+i+"-"+j;
        var belly=j===3||j===4,spot=(i===3&&j!==1&&j!==6)||(i===5&&!belly);
        var tint=belly?[.96,.66,.37]:spot?[.98,.82,.55]:j===0||j===7?cinnabar:vermilion;
        var finish=i>=4?(spot||belly?skin:frame):(spot||belly?silk:metal);
        b.triangle(id+"-a",[v[j],row[j],row[k]],tint,finish);
        b.triangle(id+"-b",[v[j],row[k],v[k]],tint,finish);
      }
    }
    b.ball("carp-mouth",...p(-6.76,8.93,0),.23,.79,.78,honey,glow);
    b.triangle("carp-dorsal",[hoops[1][0],p(.46,11.73,0),hoops[4][0]],vermilion,metal);
    b.beam("carp-crest",hoops[1][0],p(.46,11.73,0),.1,brass,glow);
    for(var d of [-1,1]){
      var id="carp-fin-"+d,tip=p(2.54,7.09,2.91*d),elbow=p(.36,5.79,2.53*d);
      var a=hoops[2][d>0?2:6],c=hoops[3][d>0?3:5];
      b.triangle(id+"-red",[a,tip,elbow],vermilion,metal);
      b.triangle(id+"-gold",[a,elbow,c],brass,glow);
      b.beam(id+"-rib",a,tip,.14,brass,glow);
      b.ball(id+"-eye",...p(-5.04,8.84,1.4*d),.55,.54,.29,honey,glow);
      b.ball(id+"-pupil",...p(-5.21,8.89,1.62*d),.23,.26,.12,ink,metal);
      var whisker=[hoops[0][d>0?2:6],p(-7.84,8.47,d*1.38),p(-8.72,7.38,d*1.74),
        p(-8.5,6.38,d*1.78),p(-7.74,6.1,d*1.73),p(-7.35,6.69,d*1.73)];
      for(var j=1;j<whisker.length;j++)b.beam(id+"-whisker-"+j,whisker[j-1],whisker[j],.093,brass,glow);
    }
    // Broad folded fins enter the basin. A real post carries the hoops.
    b.cylinder("carp-post",117.32,1.36,42.6,.32,1.18,.32,ink,frame);
    // A vertical tail turns across the water in plan. Keep the web
    // plumb so the low fork cannot turn into a one-way climbing ramp.
    var fan=(x,y)=>p(x,y,(x-3.34)*.163);
    var root=fan(3.34,1.81),notch=fan(7.22,2.11);
    var end=hoops[hoops.length-1];
    for(var j=0;j<end.length;j++)
      b.triangle("carp-tail-cap-"+j,[root,end[j],end[(j+1)%end.length]],cinnabar,frame);
    for(var [i,tip] of [fan(9.44,4.74),fan(9.33,.97)].entries()){
      var bend=fan(6.6,i===0?3.85:.97);
      b.triangle("carp-tail-"+i,[root,bend,notch],cinnabar,frame);
      b.triangle("carp-fork-"+i,[notch,bend,tip],vermilion,skin);
      b.beam("carp-tail-spar-"+i,root,bend,.11,brass,rail);
      b.beam("carp-fin-spar-"+i,bend,tip,.11,brass,rail);
    }
  }

  // The bakery, the grocer and the noodle shop share a much lower
  // strip of soil behind the river houses. Follow the bridge curve
  // into it, then grade each block to the old North Street sidewalk.
  function westGardenWalk(b){
    var tile={material:24,wx:1.34,wy:.72},sand=[.73,.66,.51],jade=[.12,.34,.33];
    var sides=[-296.35,-184,-71,54,176,296.5];
    var foot=x=>[x,.354,36.39],lip=x=>[x,.404,50.25];
    for(var i=1;i<sides.length;i++){
      var x=sides[i-1],u=sides[i],id="garden-walk-"+i;
      b.triangle(id+"-n",[foot(x),lip(x),foot(u)],sand,tile);
      b.triangle(id+"-s",[foot(u),lip(x),lip(u)],sand,tile);
    }
    // Each vertex lands *inside* the outer 4 m sidewalk, before the
    // river turn becomes tangent to North Street. Stay off its curb.
    var bend=[[-304.88,.369,36.39],[-305.62,.38,37.98],[-308.42,.388,42.37],
      [-312.12,.394,46.08],[-316.65,.399,48.87],[-321.53,.404,50.25],lip(sides[0])];
    for(var i=1;i<bend.length;i++)
      b.triangle("garden-fan-"+i,[foot(sides[0]),bend[i-1],bend[i]],sand,tile);

    var copper={material:21,wx:.35,wy:.73},brass=[.86,.59,.24],ink=[.09,.16,.2],pearl=[.98,.93,.79];
    var metal={material:21,solid:false},glow={material:6,solid:false,emission:.96};
    // Step down to either side from the lip without a jump. Drop the
    // entire installation together so both sculptures still enter the water.
    b.atElevation(-.19,function(){
      // Keep two long clear walks beside the garden and a free diagonal
      // on either side of each shop. The broad lip forms a seat.
      function pond(id,x,z,rx,rz){
        b.cylinder(id+"-base",x,.57,z,rx,.63,rz,jade,{material:41,parameter:.985});
        b.cylinder(id+"-lip",x,.9,z,rx+.13,.15,rz+.11,brass,copper);
        b.cylinder(id+"-edge",x,.976,z,rx-.09,.09,rz-.08,ink,copper);
        b.cylinder(id+"-water",x,1.023,z,rx-.44,.05,rz-.42,[.11,.49,.45],{material:3,detail:2,solid:false});
      }
      pond("heron",-130,43.4,21.6,3.43);
      pond("carp",114,42.6,17.5,3.61);
      // Reed screens and flowering pads mark the shallows, leaving the
      // mirror clear below each beak and the open mouth of the lantern.
      for(var [i,[x,z,h]] of [[-146,43.1,2.41],[-139.2,42.25,1.78],[-114,44,1.95],
        [101.8,42.17,1.29],[125.7,43.31,2.86]].entries()){
        var id="reed-"+i;
        for(var j=-1;j<=1;j++){
          var root=[x+j*.27,.99,z],tip=[x+j*.69,1.03+h*(1-.26*Math.abs(j)),z+.23*j];
          b.beam(id+"-stalk-"+j,root,tip,.063,jade,metal);
          b.ball(id+"-seed-"+j,tip[0],tip[1],tip[2],.097,.31,.097,brass,metal);
        }
        b.cylinder(id+"-leaf",x+1.11,1.053,z-.22,.83,.054,.55,[.33,.52,.22],metal);
        b.ball(id+"-bud",x+1.24,1.19,z-.3,.24,.16,.19,[.94,.55,.43],metal);
      }
      // The white bird is folded around a keel. The separated wing tips,
      // black trailing edges and reverse curve of the neck read in silhouette.
      var p=(x,y,z)=>[x-131,y,43.4+z];
      var throat=p(2.45,4.14,0),keel=p(-.42,2.95,0),tail=p(-4.58,5.04,0),back=p(.18,5.72,0);
      for(var d of [-1,1]){
        var id="egret-"+d,shoulder=p(-.36,4.67,d*1.27),tip=p(-3.65,6.3,d*2.06);
        b.beam(id+"-shin",p(d*.64,.94,d*.36),p(d*.5-.38,2.02,d*.36),.116,ink,copper);
        b.beam(id+"-leg",p(d*.5-.38,2.02,d*.36),p(d*.26,3.92,d*.36),.168,brass,copper);
        for(var [i,v] of [[keel,tail,shoulder],[keel,shoulder,throat],[shoulder,back,throat],
          [tail,back,shoulder],[tip,shoulder,back],[tip,tail,shoulder]].entries())
          b.triangle(id+"-panel-"+i,v,i===5?ink:i===0?[.56,.66,.64]:pearl,copper);
        b.beam(id+"-quill",tail,tip,.087,brass,glow);
      }
      var neck=[p(1.71,4.36,0),p(2.61,4.94,0),p(2.34,5.71,0),p(1.31,6.66,0),
        p(1.16,7.47,0),p(1.75,8.03,0),p(2.88,8.04,0)];
      for(var i=1;i<neck.length;i++){
        var width=.93-.093*i;
        b.beam("egret-neck-"+i,neck[i-1],neck[i],width,pearl,metal);
        b.ball("egret-joint-"+i,...neck[i],width*.51,width*.51,width*.51,pearl,metal);
      }
      b.ball("egret-head",...p(2.86,8.08,0),.91,.51,.54,pearl,metal);
      b.ball("egret-cap",...p(2.79,8.39,0),.65,.26,.46,[.82,.21,.1],metal);
      for(var d of [-1,1]){
        b.ball("egret-eye-"+d,...p(3.21,8.14,d*.48),.115,.13,.088,ink,metal);
        b.triangle("egret-bill-"+d,[p(3.21,8.17,0),p(3.35,7.88,d*.27),p(6.24,7.1,0)],brass,metal);
      }
      b.triangle("egret-chin",[p(3.35,7.88,-.27),p(3.35,7.88,.27),p(6.24,7.1,0)],ink,metal);
      gardenCarp(b,metal,brass,glow);
    });

    // Fruit trees at the kitchen, paired street seats facing the clock
    // and an offset grove below the sail house. Leave the central sightlines.
    for(var [i,[x,z,h,leaves]] of [[-269,41,6.73,[.34,.48,.2]],[-211.5,45,5.75,[.48,.56,.22]],
      [-43,43,8.9,[.64,.31,.19]],[24,43,7.75,[.88,.51,.17]],[205.5,45.2,6.7,jade],
      [259.7,41.5,7.61,[.2,.5,.4]],[269.25,44.5,5.34,jade]].entries()){
      var id="garden-tree-"+i;
      b.cylinder(id+"-pot",x,.48,z,2.32,.43,2.32,jade,{material:41,parameter:1.05});
      b.cylinder(id+"-collar",x,.69,z,2.5,.14,2.5,sand,copper);
      b.cylinder(id+"-earth",x,.77,z,1.88,.13,1.88,[.26,.21,.14],{material:7});
      plant(b,id,x,z,h,4.12,3.26,i%2 ? .46 : -.64,leaves,.79);
      if(i<2)for(var j=0;j<7;j++){
        var t=j*2.4;
        b.ball(id+"-orange-"+j,x+(i ? .46 : -.64)+2.51*Math.cos(t),h+.20+.15*Math.sin(t*2),z+2.05*Math.sin(t),.26,.27,.26,[.99,.53,.13],metal);
      }
      if(i===2||i===3){
        for(var d of [-1,1])bench(b,id+"-bench-"+d,x+4.3*d,z,Math.PI,"warm",.335);
      }
    }
  }

  function westBankArcade(b){
    var stone=[.79,.73,.57],pearl=[.81,.83,.72],jade=[.21,.48,.43],pine=[.12,.32,.29];
    var clay=[.61,.28,.19],copper=[.68,.43,.19],brass=[.88,.65,.29],rose=[.91,.38,.42];
    var limestone={material:41,wx:1.45,wy:.72},brick={material:23,wx:.51,wy:.26,detail:1};
    var bronze={material:21,wx:.37,wy:.68},tiles={material:23,wx:.29,wy:.28,detail:3};
    var lantern={material:6,emission:1.21,solid:false},rail={material:10,wx:.74,wy:.94};
    // Face the water to the north. Keep the complete shop walk, the bridge approach and
    // all four cross-passages clear: every ground-level bay is carved into an old wall.
    paving(b,"frontage",0,0,593,73);
    function window(id,x,z,bottom,w,h,paint){
      b.glass(id+"-glass",x,bottom+h/2,z,w,h,.22,paint,{material:1,wx:2.65,wy:h,trim:stone,emission:.13});
      b.part(id+"-sill",x,bottom-.09,z,w+.43,.2,.55,stone,limestone);
      b.part(id+"-shade",x,bottom+h+.13,z-.63,w+.6,.25,1.65,paint,bronze);
    }
    function garden(id,x,y,z,w,tint){
      b.part(id+"-curb",x,y+.35,z,w,.70,2.08,stone,limestone);
      b.part(id+"-moss",x,y+.71,z,w-.29,.12,1.83,pine,{material:7});
      for(var i=-1;i<=1;i++){
        var u=x+i*w*.30;
        b.ball(id+"-bush-"+i,u,y+.91,z,w*.21,i===0?.84:.59,1.15,jade,{material:4,detail:6,solid:false});
        b.ball(id+"-bloom-"+i,u+.31,y+1.24,z-.52,w*.15,i===0?.62:.39,.80,tint,{material:4,detail:6,solid:false});
      }
    }
    function mast(id,x,y,z,h,r,tint){
      b.cylinder(id+"-foot",x,y+.27,z,r*1.47,.54,r*1.47,stone,limestone);
      b.cylinder(id+"-shaft",x,y+h/2,z,r,h,r,tint,limestone);
      b.cylinder(id+"-cap",x,y+h-.23,z,r*1.36,.46,r*1.36,stone,limestone);
    }
    // The kitchen's old gable and twin chimneys are visible even from the west bridge.
    // A recessed baking hall turns the corner beneath five masonry arches.
    sciencePrism(b,"west-pitched-home",[[-287.5,-13],[-271,-13],[-271,-19],[-220,-19],
      [-220,-27],[-190.5,-27],[-190.5,27],[-287.5,27]],.36,8.56,clay,brick);
    b.part("kiln-transfer",-239,8.78,0,98.3,.52,55.35,stone,limestone);
    volume(b,"kiln-rooms",-239,0,97,54,9.04,30.32,[.68,.34,.23],residentialFace(stone,41,3.92,3.37));
    pitchedRoof(b,"western-gable",-239,0,103,60,39.7,7,"roof");
    b.part("kiln-ridge",-239,46.78,0,1.15,.48,60.64,copper,bronze);
    for(var side of [-1,1]){
      var g=side*30.05;
      b.beam("kiln-gable-lip-west-"+side,[-290.5,39.69,g],[-239,46.72,g],.61,stone,limestone);
      b.beam("kiln-gable-lip-east-"+side,[-239,46.72,g],[-187.5,39.69,g],.61,stone,limestone);
      b.cylinder("kiln-porthole-"+side,-239,42.53,g,2.46,.22,2.46,copper,{pitch:Math.PI/2,material:21});
      b.cylinder("kiln-rose-"+side,-239,42.53,g+side*.15,1.94,.13,1.94,"warm",{pitch:Math.PI/2,material:6,emission:.34});
      for(var dx of [-34,-17,0,17,34]){
        b.part("kiln-pier-"+side+"-"+dx,-239+dx,24.13,side*27.22,.89,30.25,.68,clay,brick);
      }
      for(var y of [16.05,29.54,38.58])b.part("kiln-course-"+side+"-"+y,-239,y,side*27.45,97.75,.52,1,stone,limestone);
    }
    for(var x=-285;x<=-220;x+=13){
      mast("kiln-post-"+x,x,.36,-25.71,4.01,.73,stone);
      if(x===-220)break;
      var arch=[x,4.17,-25.71];
      for(var j=1;j<=6;j++){
        var a=Math.PI*j/6,end=[x+6.5*(1-Math.cos(a)),4.17+3.34*Math.sin(a),-25.71];
        b.beam("kiln-arch-"+x+"-"+j,arch,end,1.43,stone,limestone);
        arch=end;
      }
      b.part("kiln-keystone-"+x,x+6.5,7.78,-25.71,1.61,1.65,1.53,clay,brick);
      b.beam("kiln-chain-"+x,[x+6.5,8.56,-22.17],[x+6.5,5.2,-22.17],.08,pine,bronze);
      b.ball("kiln-globe-"+x,x+6.5,4.85,-22.17,.36,.50,.36,"warm",lantern);
    }
    window("kiln-corner",-279,-13,.98,12,3.07,pine);
    window("kiln-bakehouse",-245.5,-19,.93,46.6,3.51,jade);
    window("kiln-front",-205,-27,1.03,23,3.17,pine);
    bench(b,"kiln-seat",-278,-15.8,Math.PI,"warm");
    garden("kiln-herbs",-268,.36,-20.64,4.6,brass);
    b.light("kiln-glow",-252.5,4.49,-22.17,"warm",11);
    // Water runs from the bakery's west transfer beam down two folded
    // copper valleys. The chains end in glazed bowls on the new paving.
    // The return path stays open on the street side of each seat.
    var spout=-298.76,wall=-287.91;
    for(var [tag,z,w,h,tone] of [["tea",-10.6,6.5,5.32,jade],["ochre",11.8,8.4,6.37,clay]]){
      var id="eave-"+tag+"-",drain=[spout,h,z],head=[wall,8.7,z];
      b.beam(id+"valley",head,drain,.28,copper,bronze);
      for(var side of [-1,1]){
        var inner=[wall,8.95,z+w*side],outer=[spout+.72,h+1.67,z+w*.92*side];
        var leaf=id+side;
        b.triangle(leaf+"-fold",[inner,head,drain],pine,tiles);
        b.triangle(leaf+"-blade",[inner,drain,outer],tone,tiles);
        b.beam(leaf+"-bar",outer,inner,.21,brass,bronze);
        b.beam(leaf+"-lip",outer,drain,.16,brass,bronze);
        b.beam(leaf+"-stay",outer,[-287.38,13.5,z+w*side],.12,copper,bronze);
        for(var n=1;n<=3;n++){
          var t=n/4;
          b.beam(leaf+"-batten-"+n,head.map((p,i)=>p+t*(inner[i]-p)),drain.map((p,i)=>p+t*(outer[i]-p)),
            .081,pearl,bronze);
        }
      }
      b.cylinder(id+"plinth",spout,.62,z,1.12,.55,1.12,stone,limestone);
      b.cylinder(id+"bowl",spout,.98,z,.58,.41,.58,tone,{...bronze,parameter:1.6});
      b.cylinder(id+"water",spout,1.18,z,.84,.04,.84,jade,{solid:false,material:53,detail:1});
      b.beam(id+"chain",drain,[spout,1.17,z],.061,copper,bronze);
      for(var j=0;j<7;j++){
        var y=1.57+(h-1.94)*j/6;
        b.cylinder(id+"cup-"+j,spout,y,z,.13,.34,.13,j%2?brass:tone,{...bronze,parameter:2});
        b.cylinder(id+"ring-"+j,spout,y+.17,z,.28,.05,.28,"warm",lantern);
      }
      for(var end of [-1,1]){
        var key=id+"seat-"+end,mid=z+end*2.85;
        b.part(key+"-base",spout,.565,mid,.72,.42,2.65,pine,tiles);
        for(var k=-1;k<=1;k++)b.part(key+"-slat-"+k,spout+k*.27,.825,mid,.24,.125,2.89,
          k===0?brass:copper,{material:26});
      }
    }
    var bed=-298.8;
    b.part("rain-bed",bed,.631,0,1.94,.59,6.2,pine,tiles);
    b.part("rain-soil",bed,.91,0,1.63,.16,5.88,clay,{material:7});
    plant(b,"rain-maple",bed,0,8.6,3.57,3.01,.54,[.83,.21,.094],.96);
    b.part("kiln-shop-wall",-239,3.4,27.46,64,6.09,1.02,pine,tiles);
    storefront(b,"west-food",-239,28,63,"RIVER KITCHEN","gold");

    // The second house is split around a flowering courtyard. Its top passage carries
    // the existing parapet, stairhead and rain shelter; the trees are open to the sky.
    sciencePrism(b,"west-courtyard-home",[[-177.5,-28],[-146,-28],[-146,-2],[-121,-2],
      [-121,-28],[-78.5,-28],[-78.5,28],[-143,28],[-143,20],[-164,20],[-164,28],[-177.5,28]],.36,7.16,stone,limestone);
    var apricot=[.84,.60,.40],west=residentialFace([.51,.35,.26],93,3.49,3.20);
    volume(b,"blossom-west",-161.75,0,31.5,56,7.16,44.92,apricot,west);
    volume(b,"blossom-east",-99.75,0,42.5,56,7.16,44.92,stone,west);
    volume(b,"blossom-return",-133.5,13,25,30,7.16,44.92,[.77,.47,.32],west);
    b.part("blossom-west-deck",-157.875,52.22,0,39.75,.28,56.4,pearl,limestone);
    b.part("blossom-east-deck",-100.425,52.22,0,44.35,.28,56.4,pearl,limestone);
    b.part("blossom-rear-deck",-130.3,52.22,11.7,15.4,.28,33,pearl,limestone);
    b.part("blossom-crossing",-130.3,52.22,-25.3,15.4,.28,5.8,pearl,limestone);
    b.part("blossom-lobby",-153.5,3.01,20.03,18.8,5.23,.21,jade,{material:1,wx:2.64,wy:5.2,trim:pine});
    window("blossom-west-shops",-162,-28,.84,27,3.98,copper);
    window("blossom-east-shops",-100,-28,.84,37,3.98,pine);
    window("blossom-garden-door",-133,-2,.51,19,4.53,jade);
    for(var y of [7.11,21.34,41.22]){
      b.part("blossom-walk-"+y,-133.5,y,-5.2,25,.37,6.68,pearl,limestone);
      b.part("blossom-rail-"+y,-133.5,y+.79,-8.48,25,1.27,.25,pine,rail);
      garden("blossom-bank-"+y,-127.2,y+.18,-7.22,10.6,rose);
    }
    for(var x of [-175,-146.76,-120.19,-81.5]){
      b.part("blossom-rib-"+x,x,26.11,-28.3,1.17,51.48,.84,pearl,limestone);
    }
    b.part("blossom-overdoor",-133.5,50.55,-26.4,25,3.1,3.31,jade,tiles);
    b.part("blossom-court-seat",-136,.67,-16.75,8,.62,6.8,stone,limestone);
    b.part("blossom-court-soil",-136,1,-16.75,6.89,.11,5.64,pine,{material:7});
    plant(b,"blossom-flame",-136,-16.75,14.1,6.24,5.94,1.42,rose,1.04);
    plant(b,"blossom-fern",-124.57,-13.61,6.34,3.32,3.81,-.8,jade);
    bench(b,"blossom-rest",-125.1,-19.2,Math.PI,"warm");
    b.light("blossom-lamp",-133.5,6.69,-5.62,"warm",13);
    balconies(b,"court-front",-128,28,7.4,[-34,-11,12,35],[8,19,30,41,50],1);

    // The market tower has a pair of differently recessed corners under a rounded
    // watch room. The lantern sits beside the lift, clear of the original wash line.
    sciencePrism(b,"centre-home",[[-64,-11.5],[-34,-11.5],[-34,-27.5],[7,-27.5],
      [7,-17.5],[46,-17.5],[46,29.5],[-64,29.5]],.36,9.86,[.36,.54,.53],tiles);
    var tide=[.32,.56,.57],sea=[.12,.39,.46],mastFace=residentialFace(pearl,34,4.11,3.41);
    b.part("watch-podium",-9,10,1,111.18,.62,58.1,pearl,limestone);
    volume(b,"watch-west-return",-49,.55,30,40.3,10.31,56.64,tide,mastFace);
    volume(b,"watch-east-return",26.5,-.275,39,41.95,10.31,56.64,pearl,residentialFace(jade,56,3.62,3.46));
    volume(b,"watch-terrace-wall",-9,25.1,110,8.8,10.31,56.64,tide,mastFace);
    volume(b,"watch-fluted-bay",-13.5,-3.4,41,48.2,10.31,56.64,stone,residentialFace(jade,110,3.55,3.44));
    b.part("watch-top",-9,67.15,1,110.7,.42,57.6,stone,limestone);
    for(var pair of [[-49,-19.6,30,-27.1],[26.5,-21.25,39,-27.25]]){
      var [x,z,w,edge]=pair;
      for(var y of [17.1,30.8,44.5,58.2]){
        var label="watch-terrace-"+x+"-"+y;
        b.part(label,x,y,(z+edge)/2,w,.55,z-edge+.18,pearl,limestone);
        b.part(label+"-handrail",x,y+1.06,edge,w,1.72,.22,sea,rail);
        b.part(label+"-toe",x,y+.36,edge,w,.56,.58,jade,tiles);
      }
    }
    for(var x of [-62.3,-35.5,8.5,44.3]){
      mast("watch-quay-post-"+x,x,.36,-25.21,9.33,.78,jade);
      b.part("watch-tenon-"+x,x,38.49,-26,.91,56.96,.94,stone,limestone);
    }
    for(var x of [-30,-25,-20,-15,-10,-5,0,5]){
      var high=72-Math.abs(x+15)*.29;
      b.part("watch-fin-"+x,x,(high+10)/2,-27.88,1.45,high-10,1.65,pearl,limestone);
      b.part("watch-inlay-"+x,x,(high+12)/2,-28.74,.28,high-12,.11,brass,bronze);
    }
    b.cylinder("watch-porthole",-13.5,5.53,-27.85,3.58,.77,3.58,brass,{material:21,pitch:Math.PI/2});
    b.cylinder("watch-iris",-13.5,5.53,-28.34,3.14,.32,3.14,sea,{material:16,pitch:Math.PI/2});
    for(var i=0;i<4;i++){
      var a=i*Math.PI/4;
      b.part("watch-spoke-"+i,-13.5,5.53,-28.54,.18,6.49,.14,brass,{material:21,roll:a});
    }
    b.ball("watch-hub",-13.5,5.53,-28.73,.48,.48,.26,"warm",lantern);
    window("watch-west-shop",-49,-11.5,1,24,4.75,copper);
    window("watch-east-shop",26,-17.5,.89,32,4.96,jade);
    window("watch-left-door",-24.7,-27.5,.52,10,5.12,pine);
    window("watch-right-door",-2.3,-27.5,.52,10,5.12,pine);
    garden("watch-quay-lilies",-50,.36,-13.65,11.5,brass);
    bench(b,"watch-wait",14,-20.25,Math.PI,copper);
    b.light("watch-porch",20,9.45,-21.92,"warm",12);
    b.part("watch-front-wall",-9,3.88,29.67,76,7.08,.48,pine,tiles);
    b.part("watch-front-cap",-9,7.61,30.54,78,.46,2.15,stone,limestone);
    storefront(b,"centre-mart",-9,30,74,"DAILY MART","teal");
    for(var y of [10,20.6,34.3,48,61.7]){
      b.part("watch-balcony-"+y,-18,y,30.93,44,.48,3.11,pearl,limestone);
      b.part("watch-balustrade-"+y,-18,y+.9,32.37,43.9,1.41,.22,jade,rail);
    }
    volume(b,"centre-setback",-16,-3,68,41,67.36,17,[.536,.557,.505],residentialFace([.636,.592,.511],176,3.53,3.17));
    b.part("watch-crown",-16,84.25,-3,69,.38,42,pearl,limestone);
    roofService(b,"centre-roof",-16,-3,84.4,[9,8]);
    b.cylinder("watch-drum",-37,89.92,-10,10.9,11.04,10.9,pearl,{material:41,parameter:.77});
    b.cylinder("watch-rim",-37,95.82,-10,10.41,.82,10.41,copper,bronze);
    b.cylinder("watch-waist",-37,96.91,-10,8.35,1.52,8.35,pine,tiles);
    b.cylinder("watch-optic",-37,101.42,-10,6.7,7.66,6.7,[.99,.76,.45],lantern);
    for(var k=0;k<10;k++){
      var angle=Math.PI*k/5;
      b.cylinder("watch-mullion-"+k,-37+7.42*Math.cos(angle),101.35,-10+7.42*Math.sin(angle),.47,7.74,.47,pine,bronze);
    }
    b.cylinder("watch-cap",-37,105.46,-10,10.1,.73,10.1,brass,bronze);
    b.cylinder("watch-canopy",-37,109.69,-10,9.94,7.84,9.94,jade,{material:21,parameter:.15});
    b.cylinder("watch-spire",-37,117.3,-10,.52,7.48,.52,brass,{material:21,parameter:.39});
    b.ball("watch-finial",-37,121,-10,1.21,1.21,1.21,brass,bronze);

    // A round opening frames the tree below the old roof cistern. The low portion
    // of the circle ends at the paving, keeping the centre of the gate step-free.
    var oxblood=[.55,.19,.12],tea=[.66,.50,.31],mint=[.49,.70,.57];
    sciencePrism(b,"east-courtyard-home",[[62.5,-27],[125,-27],[125,-1],[152,-1],
      [152,-27],[169.5,-27],[169.5,27],[62.5,27]],.36,6.36,oxblood,brick);
    volume(b,"moon-west",93.75,0,62.5,54,6.36,39.58,tea,residentialFace(oxblood,33,4.07,3.34));
    volume(b,"moon-east",160.75,0,17.5,54,6.36,39.58,oxblood,residentialFace(copper,67,3.57,3.31));
    volume(b,"moon-inset",138.5,13,27,28,6.36,39.58,stone,residentialFace(tea,80,3.24,3.29));
    b.part("moon-deck-west",93.65,46.15,0,62.7,.42,54.55,stone,limestone);
    b.part("moon-deck-east",160.85,46.15,0,17.7,.42,54.55,stone,limestone);
    b.part("moon-deck-back",138.5,46.15,13,27,.42,28.55,stone,limestone);
    b.part("moon-deck-span",138.5,46.15,-24.45,27,.42,5.65,stone,limestone);
    for(var y of [15.96,32.62,45.16]){
      b.part("moon-gallery-"+y,138.5,y,-24.52,27,.74,5.5,tea,brick);
      b.part("moon-lattice-"+y,138.5,y+.91,-27.16,27,1.22,.19,oxblood,rail);
      b.part("moon-trim-"+y,138.5,y-.49,-27,27,.28,.84,brass,bronze);
    }
    window("moon-bakery",93.5,-27,.86,52,3.58,tea);
    window("moon-veranda",138.5,-1,.71,21,4.21,pine);
    window("moon-end",160.75,-27,1.05,12,3.55,pine);
    for(var x of [66,78,95,112,121]){
      b.part("moon-screen-"+x,x,25.97,-27.57,2.73,40.05,1.33,oxblood,{material:22,wx:.39,wy:.35});
      b.part("moon-gilt-"+x,x,25.97,-28.27,.37,40.05,.15,copper,bronze);
    }
    for(var y of [6.36,15.96,32.62,45.16])b.part("moon-belt-"+y,93.75,y,-27.97,63,.43,2.52,stone,limestone);
    var moonAngle=Math.acos(4.58/6.18);
    function gate(t){return [138.5+6.18*Math.sin(t),4.94-6.18*Math.cos(t),-24.52];}
    for(var i=0;i<18;i++){
      var step=(2*Math.PI-2*moonAngle)/18;
      b.beam("moon-edge-"+i,gate(moonAngle+i*step),gate(moonAngle+(i+1)*step),.98,brass,bronze);
    }
    for(var x of [127.5,149.5])mast("moon-shaft-"+x,x,.36,-24.52,15.26,.69,oxblood);
    b.part("moon-lintel",138.5,12.15,-24.52,27,1.24,2.11,oxblood,brick);
    b.part("moon-inlay",138.5,12.71,-24.52,27,.33,2.79,brass,bronze);
    for(var x of [129.41,147.59]){
      b.beam("moon-lantern-chain-"+x,[x,11.58,-24.52],[x,6.27,-24.52],.11,copper,bronze);
      b.ball("moon-lantern-"+x,x,5.38,-24.52,.61,1.01,.61,[.99,.43,.23],lantern);
    }
    garden("moon-lily",132,.36,-6.2,10.6,brass);
    plant(b,"moon-loquat",143,-10.9,10.6,5.83,4.2,-1.23,[.41,.55,.18]);
    b.light("moon-garden-light",138.5,4.69,-1.95,"warm",12);
    bench(b,"moon-garden-bench",145.5,-6.44,Math.PI,copper);
    balconies(b,"east-front",116,27,7,[-35,-12,11,34],[7,18,29,40],1);
    for(var x of [74,82,90]){
      b.part("moon-roof-screen-"+x,x,48.22,-16,1.12,3.78,19.33,tea,brick);
      b.part("moon-roof-shade-"+x,x,50.31,-16,7.87,.52,20.21,clay,{material:22,wx:.38,wy:.31,pitch:.126});
    }

    // Three planted ledges climb up from the waterside. The original garden needs
    // its own projecting wing and 15 m of clear width beside the upper flats.
    sciencePrism(b,"east-step-home",[[182,-5],[205,-5],[205,-18],[229,-18],[229,-27.5],[268,-27.5],
      [268,-14],[286,-14],[286,27.5],[182,27.5]],.36,8.16,sea,tiles);
    var wave=residentialFace(mint,79,3.9,3.3);
    b.part("sail-podium",234,8.29,0,105,.48,55.86,pearl,limestone);
    volume(b,"sail-base",234,2.5,104,50,8.53,14.83,tide,wave);
    volume(b,"sail-middle",236.5,6.5,99,42,23.36,17.3,pearl,wave);
    volume(b,"sail-garden-wing",208,4.25,20,46.5,40.66,18.7,jade,residentialFace(pearl,154,3.42,3.52));
    volume(b,"sail-upper",252,10.5,68,34,40.66,18.7,mint,wave);
    volume(b,"east-setback",246,10,56,30,59.36,14,"ivory",residentialFace(jade,182,3.41,3.52));
    b.part("sail-flight",246,73.53,10,57,.34,30.8,pearl,limestone);
    for(var pair of [[234,23.36,-22.72,104],[252,40.66,-14.73,68],[208,59.36,-19.24,20],[252,59.36,-6.73,68]]){
      var [x,y,z,w]=pair,tag="sail-ledge-"+y+"-"+x;
      b.part(tag,x,y,z,w+.48,.54,2.42,pearl,limestone);
      b.glass(tag+"-glass",x,y+.95,z-.79,w,1.4,.14,sea,{material:16});
      b.part(tag+"-teak",x,y+1.71,z-.79,w+.25,.18,.24,copper,bronze);
    }
    b.part("sail-bay-floor",208,40.49,-16.84,20,.34,4.98,pearl,limestone);
    for(var x of [199,217])mast("sail-bay-post-"+x,x,23.36,-17.35,16.97,.56,pearl);
    for(var x of [186.2,203.2,222.6,273.4,283.1]){
      mast("sail-pilotis-"+x,x,.36,-24.42,7.72,.51,pearl);
      b.part("sail-mullion-"+x,x,16,-22.97,.61,14.98,1.02,pearl,limestone);
    }
    window("sail-wing",193.5,-5,.82,19.3,4.26,sea);
    window("sail-porch",217,-18,1.18,21.43,3.84,copper);
    window("sail-blue",248.5,-27.5,1.12,36,4.63,jade);
    window("sail-corner",277,-14,1.07,15,4.64,sea);
    plant(b,"sail-magnolia",191,-16.5,5.41,3.28,3.66,.79,[.41,.59,.35]);
    bench(b,"sail-seat",192.6,-11.85,Math.PI,stone);
    b.light("sail-lamp",203.23,7.81,-13.15,"warm",13);
    b.part("sail-restaurant-wall",234,3.9,28.19,73,7.1,1.5,copper,tiles);
    storefront(b,"east-noodles",234,29,71,"NOODLES","gold");
    roofPlant(b,"east-garden",209,0,59.4,15,33);
    for(var z of [-10.4,1,11.5])plant(b,"sail-olive-"+z,209,z,6.34,4.25,3.65,.66,jade,60.19);
    garden("sail-coral",251.1,23.36,-19,23,rose);
    garden("sail-hydrangea",265.3,40.66,-10.98,22,[.41,.59,.91]);
    garden("sail-herbs",202.7,23.36,-20.6,11.32,brass);
    for(var x of [203,234,248,262]){
      b.part("sail-balcony-"+x,x,43.6,28.82,11.64,.52,2.92,pearl,limestone);
      b.part("sail-rail-"+x,x,44.4,30.15,11.52,1.23,.22,jade,rail);
    }

    // Paired triangular membranes share a high spar. Their actual ridge folds
    // follow the rise of the two masts instead of closing the skyline with a box.
    var a=[219,78.1,-4],u=[222,85.4,24],v=[251,78.6,24],c=[256,96.2,-3],d=[273,80.3,23],e=[273,78.1,-4];
    var cloth={material:13,wx:.46,wy:.21,solid:false};
    for(var [i,p] of [a,u,v,c,d,e].entries()){
      b.beam("sail-spar-"+i,[p[0],73.67,p[2]],p,.51,copper,bronze);
    }
    b.triangle("sail-swallow",[a,u,c],pearl,cloth);
    b.triangle("sail-peak",[u,v,c],mint,cloth);
    b.triangle("sail-leeward",[c,v,d],pearl,cloth);
    b.triangle("sail-jib",[c,d,e],stone,cloth);
    b.ring("sail-bolt-rope",[a,u,v,d,e,c],.34,pearl,bronze);
    b.beam("sail-ridge",u,c,.45,pearl,bronze);
    b.beam("sail-tack",v,c,.45,pearl,bronze);
    b.beam("sail-sheet",c,d,.38,pearl,bronze);
    oldRiverRoofs(b);
    westGardenWalk(b);
  }
  function oldRiverRoofs(b){
    var brick=[.533,.386,.312],mortar=[.554,.493,.417],stain=[.349,.400,.372];
    var tin=[.417,.470,.431],rust=[.478,.349,.272],rim=[.401,.355,.312];
    var wall={material:23,wx:.32,wy:.24,detail:1},deck={material:27,wx:1.18,wy:1.10};
    var sheet={material:22,wx:.46,wy:.34},metal={material:21,wx:.51,wy:.34};
    for(var [x,z,height] of [[-259,-12,8.4],[-223,13,10.2]]){
      b.part("western-flue-stack-"+x,x,39.17+height/2,z,2.8,height,2.0,brick,wall);
      b.part("western-flue-coping-"+x,x,39.24+height,z,3.08,.42,2.25,mortar,deck);
      b.cylinder("western-flue-terminal-"+x,x,39.83+height,z,.84,.92,.71,rim,wall);
    }

    var westTop=52.36;
    b.part("west-roof-river-parapet",-128,westTop+.59,-27.79,98.95,1.18,.42,mortar,wall);
    b.part("west-roof-retaining-shoulder",-177.29,westTop+.53,-1,.42,1.06,53.4,tin,wall);
    b.part("west-roof-stairhead",-116,westTop+1.77,-6,12.6,3.54,9.7,mortar,wall);
    b.part("west-roof-stairhead-cap",-116,westTop+3.73,-6.1,13.42,.38,10.35,rim,deck);
    b.part("west-roof-stairhead-louver",-118,westTop+2.59,-10.91,5.21,.72,.19,rust,sheet);
    b.part("west-roof-tin-shelter",-148,westTop+3.34,-13.3,18.9,.33,16.8,tin,Object.assign({pitch:.076},sheet));
    b.part("west-roof-rust-patch",-154.82,westTop+3.54,-13.3,4.6,.081,16.4,rust,Object.assign({pitch:.076},sheet));
    b.part("west-roof-shelter-back",-148,westTop+1.36,-5.48,18.15,2.72,.32,mortar,wall);
    for(var x of [-156.82,-147.9,-139.32]){
      b.part("west-roof-shelter-post-"+x,x,westTop+1.878,-20.94,.40,3.756,.45,stain,metal);
    }
    b.part("west-roof-shelter-gutter",-148,westTop+3.87,-21.59,19.14,.43,.46,stain,metal);
    b.part("west-roof-shelter-downpipe",-157.48,westTop+1.93,-21.62,.29,3.86,.30,stain,metal);
    balconies(b,"west-river-rooms",-128,-28,9.8,[-26,16],[24.8,37.3,48.2],-1);

    var centreTop=67.36;
    b.part("centre-roof-river-parapet",-9,centreTop+.49,-27.33,109.7,.98,.38,mortar,wall);
    b.part("centre-roof-river-coping",-9,centreTop+1.02,-27.32,109.8,.15,.56,stain,deck);
    b.part("centre-roof-drying-bench",31,centreTop+.25,-22.7,12.2,.50,3.82,mortar,deck);
    for(var x of [25.82,37.35]){
      b.part("centre-roof-drying-upright-"+x,x,centreTop+1.73,-23.59,.22,2.46,.22,stain,metal);
      b.beam("centre-roof-drying-brace-"+x,[x,centreTop+2.58,-23.59],[x,centreTop+.51,-21.70],.18,stain,metal);
    }
    b.beam("centre-roof-drying-rail",[25.6,centreTop+2.94,-23.59],[37.57,centreTop+2.94,-23.59],.21,stain,metal);
    for(var [x,w,h,tint] of [[27.15,1.32,1.42,[.746,.710,.617]],[29.2,2.13,1.81,[.469,.569,.522]],
      [31.98,1.64,1.50,[.653,.498,.410]],[34.26,2.30,1.64,[.670,.668,.574]]]){
      b.part("centre-roof-drying-cloth-"+x,x,centreTop+2.92-h/2,-23.56,w,h,.045,tint,{material:13,solid:false});
    }

    var eastTop=46.36;
    b.part("east-roof-oxide-parapet",116,eastTop+.67,-26.75,106.7,1.34,.48,stain,wall);
    b.part("east-roof-service-plinth",107,eastTop+.28,-13,29,.56,15.8,mortar,deck);
    b.part("east-roof-water-stairhead",100,eastTop+2.13,-12.4,10.2,3.70,11.7,brick,wall);
    b.part("east-roof-water-shed-cap",100,eastTop+4.13,-12.45,11.35,.34,13.2,rust,Object.assign({pitch:-.078},sheet));
    b.part("east-roof-stand",116,eastTop+1.49,-9.5,7.7,1.86,7.9,mortar,wall);
    b.part("east-roof-stand-saddle",116,eastTop+2.53,-9.5,8.57,.43,8.83,rim,deck);
    b.cylinder("east-roof-water-tank",116,eastTop+4.86,-9.5,3.1,4.23,3.18,stain,metal);
    b.cylinder("east-roof-water-ring",116,eastTop+6.82,-9.5,3.24,.40,3.30,rust,metal);
    b.cylinder("east-roof-water-lid",116,eastTop+7.05,-9.5,3.35,.38,3.40,tin,metal);
    b.cylinder("east-roof-vent-neck",115.6,eastTop+7.51,-9.65,.67,.59,.67,mortar,metal);
    b.beam("east-roof-tank-outlet",[116,eastTop+2.72,-12.45],[116,eastTop+.59,-14.3],.24,rust,metal);
  }
  var SCIENCE_GROUND=.36;
  var SCIENCE_STONE={material:27,wx:1.28,wy:.73}, SCIENCE_GLASS={material:1,wx:3.9,wy:3.42,trim:[.55,.66,.64],emission:.10};
  var SCIENCE_TIN={material:22,wx:.48,wy:.35,glyph:"="};
  function scienceRect(x0,z0,x1,z1){return [[x0,z0],[x1,z0],[x1,z1],[x0,z1]];}
  function scienceChamfer(x0,z0,x1,z1,a,c){return [[x0+a,z0],[x1-c,z0],[x1,z0+c],[x1,z1],[x0,z1],[x0,z0+a]];}
  function scienceArc(x0,z0,x1,z1,r){
    var ring=[[x0,z0],[x1-r,z0]];
    for(var j=1;j<=8;j++){
      var a=-Math.PI/2+j*Math.PI/16;
      ring.push([x1-r+Math.cos(a)*r,z0+r+Math.sin(a)*r]);
    }
    return ring.concat([[x1,z1],[x0,z1]]);
  }
  function scienceCross(a,c,d){return (c[0]-a[0])*(d[1]-a[1])-(c[1]-a[1])*(d[0]-a[0]);}
  function sciencePrism(b,id,ring,low,high,tint,finish){
    var point=function(p,y){return [p[0],y,p[1]];};
    // These are the load-bearing render and sweep faces, not a box hidden under cutouts.
    // The first face keeps the original lot ID and gives census readers a stable boundary reference.
    ring.forEach(function(p,i){
      var q=ring[(i+1)%ring.length],a=point(p,low),c=point(q,low),d=point(q,high),e=point(p,high);
      b.triangle(i===0?id:id+"-exterior-"+i+"a",[a,d,c],tint,finish);
      b.triangle(id+"-exterior-"+i+"b",[a,e,d],tint,finish);
    });
    // The stock loft uses a centroid fan, which would incorrectly cap these L/U notches.
    var cap=ring.slice(),ear=0;
    while(cap.length>=3){
      var index=cap.findIndex(function(c,i){
        var a=cap[(i+cap.length-1)%cap.length],d=cap[(i+1)%cap.length];
        return scienceCross(a,c,d)>.001&&!cap.some(function(p){
          return p!==a&&p!==c&&p!==d&&scienceCross(a,c,p)>-.001&&scienceCross(c,d,p)>-.001&&scienceCross(d,a,p)>-.001;
        });
      });
      if(index<0)throw new Error("Untriangulable science block: "+id);
      var a=cap[(index+cap.length-1)%cap.length],c=cap[index],d=cap[(index+1)%cap.length];
      b.triangle(id+"-deck-"+ear++,[point(a,high),point(d,high),point(c,high)],tint,SCIENCE_STONE);
      cap.splice(index,1);
    }
    // A small inward margin avoids coincident render surfaces. Closed exterior mesh stops sweeps;
    // fitted solid interior strips also stop occupancy/spawn probes without obstructing the recesses.
    var xs=Array.from(new Set(ring.map(function(p){return p[0];}))).sort(function(a,c){return a-c;});
    function intersections(x){
      var hits=[];
      ring.forEach(function(p,i){
        var q=ring[(i+1)%ring.length];
        if((p[0]>x)!==(q[0]>x))hits.push(p[1]+(q[1]-p[1])*(x-p[0])/(q[0]-p[0]));
      });
      return hits.sort(function(a,c){return a-c;});
    }
    for(var i=0;i+1<xs.length;i++){
      var from=xs[i],to=xs[i+1],width=to-from;
      if(width<.0001)continue;
      var inset=Math.min(.004,width*.024),a=intersections(from+inset),c=intersections(to-inset);
      // With one core per roof vertex interval, a single 45° edge leaves a deep
      // triangular void beside an otherwise solid wall. Choose the strip count
      // by the largest depth change incl. the edge of a steep arc, not its X length.
      var change=Math.max(0,...a.map(function(z,i){return Math.abs(z-c[i]);})),
        slices=Math.max(1,Math.ceil(change/.15)),span=width/slices,gap=Math.min(.0035,span*.08);
      for(var k=0;k<slices;k++){
        var left=from+span*k+gap,right=from+span*(k+1)-gap,lo=intersections(left),hi=intersections(right);
        for(var j=0;j<lo.length;j+=2){
          var front=Math.max(lo[j],hi[j])+.018,back=Math.min(lo[j+1],hi[j+1])-.018;
          if(back-front>.035)b.part(id+"-core-"+i+"-"+j+(k?"-"+k:""),(left+right)/2,(low+high)/2,(front+back)/2,
            right-left,high-low-.036,back-front,tint,SCIENCE_STONE);
        }
      }
    }
  }
  function scienceNorthLots(b){
    var f=SCIENCE_GROUND,book=[.71,.665,.55],terra=[.58,.30,.22],copper=[.63,.42,.27],jade=[.29,.50,.47];
    sciencePrism(b,"south-bookstore",[[-189.5,72],[-50.5,72],[-50.5,100.5],[-72,100.5],[-72,114],[-189.5,114]],
      f,6.46,book,SCIENCE_STONE);
    sciencePrism(b,"book-upper",[[-182,73.8],[-53.4,73.8],[-53.4,98.9],[-77,98.9],[-77,108.1],[-182,108.1]],
      6.46,12.36,[.56,.46,.34],SCIENCE_GLASS);
    b.part("book-shed-infill",-153,13.58,87,20.4,2.44,10.1,terra,SCIENCE_TIN);
    b.part("book-shed-roof",-153,15,87,22.1,.26,11.45,copper,Object.assign({pitch:.070},SCIENCE_TIN));
    b.part("book-notch-coping",-60.5,6.59,100.17,19.6,.26,.52,book,SCIENCE_STONE);
    b.part("book-corner-inset-glass",-72.062,3.04,105.9,.18,3.84,8.8,[.53,.69,.62],{material:1,wx:2.2,wy:3.84,trim:copper,emission:.23});
    b.part("book-notch-inset-glass",-61.2,3.04,100.552,15.8,3.84,.16,[.63,.63,.44],{material:1,wx:3.9,wy:3.84,trim:copper,emission:.24});
    b.part("book-corner-lintel",-70.94,5.23,106.9,2.26,.34,12.25,terra,SCIENCE_TIN);

    sciencePrism(b,"south-makers",[[14.5,74],[48,74],[48,88.4],[78,88.4],[78,74],[167.5,74],[167.5,114],[14.5,114]],
      f,5.76,[.42,.58,.52],SCIENCE_STONE);
    sciencePrism(b,"makers-west-workrooms",scienceRect(18.5,91.1,88.2,109),5.76,13.56,[.53,.60,.48],SCIENCE_GLASS);
    sciencePrism(b,"makers-east-workrooms",scienceChamfer(91.3,76.2,163.4,110,3.6,4.4),5.76,19.06,jade,SCIENCE_GLASS);
    sciencePrism(b,"makers-lamp-studio",scienceRect(107,80.6,149,99.3),19.06,22.66,[.42,.52,.48],SCIENCE_TIN);
    b.part("makers-terrace-screen",47.7,14.38,107.58,56.2,1.39,.12,[.46,.63,.55],{material:10,wx:.18,wy:.154,glyph:"|"});
    b.part("makers-yard-clerestory",63,3.06,88.32,19.8,2.56,.20,[.46,.65,.59],{material:1,wx:4.95,wy:2.56,trim:jade,emission:.26});
    b.part("makers-yard-overhang",63,4.75,87.64,21.4,.31,1.54,jade,SCIENCE_TIN);
    b.part("makers-yard-sill",63,1.61,88.11,20.8,.34,.57,[.64,.65,.55],SCIENCE_STONE);
    // Fill the original walking-level break between the sidewalk edge and the storefront apron,
    // not the traffic lanes. Existing shopfront, court approach and road positions stay fixed.
    for(var [name,x,width] of [["books",-120,13.5],["court",-7,15.6],["makers",91,14.3]]){
      walkway(b,name+"-curb-link",[[x,.24,124.8],[x,.262,132.26]],width,[.49,.53,.48]);
    }
  }
  // The model tunnel straddles the two existing roof decks. Its open throat
  // frames the old workshop from the street, with the lane clear underneath.
  function sciencePaperCourt(b){
    var jade=[.108,.44,.417],deep=[.073,.233,.255],aqua=[.36,.785,.698],paper=[.957,.893,.713],
      lacquer=[.885,.203,.087],gold=[.91,.606,.238],night=[.104,.149,.187],linen=[.77,.78,.659];
    var metal={material:21,wx:.62,wy:.34},paint={...metal,emission:.32},
      lamp={material:6,emission:1.19,solid:false},crease={...metal,emission:1.04};
    function quad(id,a,c,d,e,tint,face){
      b.triangle(id+"-a",[a,c,d],tint,face);
      b.triangle(id+"-b",[a,d,e],tint,face);
    }
    // Front bell, smaller inlet and individually twisted louvres. The
    // measured rim points are shared by the flanges, stays and hangers.
    var mouth=[],inlet=[],lip=[];
    for(var i=0;i<24;i++){
      var a=i*Math.PI/12;
      mouth.push([-18+26*Math.cos(a),35+26*Math.sin(a),96]);
      inlet.push([-18+21*Math.cos(a),35+21*Math.sin(a),78]);
      lip.push([-18+24.75*Math.cos(a),35+24.75*Math.sin(a),96]);
    }
    b.ring("tunnel-flange",mouth,2.48,deep,metal);
    b.ring("tunnel-intake",inlet,1.54,gold,paint);
    b.ring("tunnel-lens",lip,.53,[.61,.997,.843],lamp);
    for(var i=0;i<24;i++){
      var j=(i+1)%24,k=(i+2)%24;
      var tint=[jade,[.204,.585,.53],deep,paper,jade,gold][i%6];
      quad("tunnel-vane-"+i,mouth[i],mouth[j],inlet[k],inlet[j],tint,paint);
      if(i%2===0)b.beam("tunnel-frame-"+i,mouth[i],inlet[j],.78,linen,metal);
      if(i%3===0)b.beam("tunnel-clasp-"+i,lip[i],mouth[i],.98,gold,crease);
    }
    // West: both shoes on the reading room. East: the rear stays on
    // the lower maker podium behind the raised southern workrooms.
    for(var [id,x,z,floor,rim,seat,stay] of [
      ["reading-back",-61,79,12.36,inlet,15,10],["reading-front",-61,95,12.36,mouth,15,10],
      ["maker-back",25,79,5.76,inlet,21,2],["maker-front",25,97,13.56,mouth,21,2]
    ]){
      b.part(id+"-base",x,floor+.6,z,10,1.2,5,deep,SCIENCE_TIN);
      b.part(id+"-shoe",x,floor+2,z,6.83,1.6,4.5,gold,metal);
      var foot=[x,floor+2.2,z],knee=rim[x<0?13:23];
      b.beam(id+"-low",foot,rim[seat],2.06,deep,metal);
      b.beam(id+"-high",foot,knee,1.72,jade,paint);
      b.beam(id+"-stay",foot,rim[stay],.38,gold,crease);
      b.ball(id+"-cap",...knee,1.46,1.46,1.46,lacquer,paint);
    }

    // A single folded glider, banked diagonally through the opening.
    // Four folds meet at the nose. The two return flaps fold towards the
    // keel, leaving the trailing edge open when seen from the courtyard.
    var nose=[1,41,118],keel=[-29,24,73];
    for(var [side,tip,root,flap,pick,pin,tint] of [
      ["west",[-40,37.8,85],[-30.4,31,74],[-35.5,33,80],11,8,paper],
      ["east",[-12,30,64],[-27.7,30.2,72],[-17,26.8,67],22,5,[.966,.765,.456]]
    ]){
      b.triangle("glider-wing-"+side,[nose,tip,root],tint,{emission:1.47});
      b.triangle("glider-return-"+side,[nose,flap,tip],side==="west"?linen:gold,{emission:1.22});
      b.triangle("glider-keel-"+side,[nose,keel,root],side==="west"?lacquer:[.74,.125,.053],crease);
      b.beam("glider-crease-"+side,nose,root,.52,night,metal);
      b.beam("glider-edge-"+side,nose,tip,.52,paper,lamp);
      b.beam("glider-stripe-"+side,tip,root,.9,lacquer,crease);
      b.beam("glider-tailwire-"+side,inlet[pick],tip,.142,night,metal);
      b.beam("glider-sling-"+side,mouth[pin],nose.map((n,i)=>n*.48+root[i]*.52),.16,gold,metal);
    }
    b.beam("glider-spine",nose,keel,.53,gold,lamp);

    // A book roof with two different page profiles, a rounded binding
    // and a ribbon dropping over the fore edge onto the old shop eave.
    var centre=-114;
    b.part("folio-plinth",centre,13.05,89,13,1.38,26,deep,SCIENCE_TIN);
    b.beam("folio-binding",[centre,15.5,75],[centre,15.5,103.3],4.4,lacquer,paint);
    for(var side of [-1,1]){
      var leaf=side===1?[[0,16.9],[8,22.8],[19,26],[30,26.6],[38,24.7]]:
        [[0,16.9],[8,21.2],[16,23.6],[26,23.5],[34,21.7]];
      var page=(i,z,lift=0)=>[centre+side*leaf[i][0],leaf[i][1]+lift,z];
      for(var i=0;i<4;i++){
        var key="folio-"+side+"-"+i;
        quad(key+"-leaf",page(i,76),page(i,102.5),page(i+1,102.5),page(i+1,76),paper,{emission:.83});
        quad(key+"-cloth",page(i,76,-3.15),page(i,102.5,-3.15),page(i+1,102.5,-3.15),page(i+1,76,-3.15),deep,paint);
        for(var z of [76,102.5]){
          quad(key+"-edge-"+z,page(i,z),page(i+1,z),page(i+1,z,-3.15),page(i,z,-3.15),linen,paint);
          b.beam(key+"-cover-"+z,page(i,z,-3.15),page(i+1,z,-3.15),1.18,jade,paint);
        }
        b.beam(key+"-gilding",page(i,102.5),page(i+1,102.5),.42,paper,lamp);
        b.beam(key+"-picking",page(i,102.5,-1.5),page(i+1,102.5,-1.5),.22,gold,crease);
        for(var z of [80,83,86,93,96,99]){
          if((i===3&&z>93)||(i===0&&z===80))continue;
          b.beam(key+"-print-"+z,page(i,z,.041),page(i+1,z,.041),z===80?.85:.4,z===80?lacquer:jade,paint);
        }
      }
      quad("folio-end-"+side,page(4,76),page(4,102.5),page(4,102.5,-3.15),page(4,76,-3.15),gold,paint);
      for(var z of [79,98]){
        var foot=[centre+side*20,12.36,z];
        b.beam("folio-knee-"+side+"-"+z,foot,page(3,z,-3.15),1.2,jade,metal);
        b.beam("folio-leg-"+side+"-"+z,foot,page(1,z,-3.15),1.1,deep,metal);
      }
    }
    b.part("folio-marker",centre,17.69,89.35,2.9,.19,28.35,lacquer,crease);
    b.part("folio-bend",centre,15.59,107.3,2.9,.23,9.44,lacquer,{...crease,pitch:Math.atan2(4.2,8.2)});
    b.part("folio-ribbon",centre,10.62,111.4,2.9,5.76,.24,lacquer,crease);
    for(var side of [-1,1])b.triangle("folio-tail-"+side,[[centre,7.74,111.4],
      [centre+side*1.45,7.74,111.4],[centre+side*1.45,6.52,111.4]],lacquer,crease);

    // The original storefronts remain closed. Fit the transoms back to
    // their recessed walls, framing the two retained shop signs and awnings.
    for(var [id,x,w,tint] of [["reader",-120,90,deep],["printer",91,105,jade]]){
      b.part(id+"-transom",x,5.54,114.52,w+1,1.9,1.16,tint,SCIENCE_TIN);
      b.part(id+"-eave",x,4.63,117.02,w+1.1,.32,.19,tint,metal);
      for(var side of [-1,1]){
        b.part(id+"-rake-"+side,x+side*(w*.25+5),4.43,116.76,w*.5-12,.16,.14,paper,lamp);
        b.part(id+"-sill-"+side,x+side*(w*.25+2),.57,115.06,w*.5-4,.42,.68,tint,SCIENCE_STONE);
        for(var i=0;i<4;i++){
          var u=x+side*(4+(w*.5-4)*i/3),key=id+"-frame-"+side+"-"+i;
          b.part(key,u,2.5,115.02,.45,4.05,.64,tint,metal);
          b.beam(key+"-arm",[u,3.65,115.24],[u,4.54,116.98],.15,gold,metal);
        }
      }
    }
    // Oversized bound volumes and a smaller row behind two panes.
    var cloth=[lacquer,linen,jade,gold,paper,[.32,.52,.53],aqua,[.62,.281,.22]];
    for(var side of [-1,1]){
      var x=-120+side*17,key="folio-case-"+side;
      b.part(key+"-back",x,2.38,115.20,7.3,3.56,.2,night,SCIENCE_TIN);
      for(var y of [.78,2.47,4.08]){
        b.part(key+"-shelf-"+y,x,y,115.68,7.26,.17,1.1,gold,metal);
        if(y>1)b.part(key+"-rail-"+y,x,y-.094,116.12,6.92,.05,.12,paper,lamp);
      }
      for(var edge of [-1,1])b.part(key+"-jamb-"+edge,x+edge*3.56,2.41,115.7,.17,3.55,1.17,deep,metal);
      for(var row of [0,1])for(var i=0;i<10;i++){
        var j=(3*i+row+(side+1)*2)%8,h=1.38-j*.061-row*.07,x0=x-3.01+i*.658;
        b.part(key+"-book-"+row+"-"+i,x0,.865+row*1.69+h*.5,115.68,.61,h,.61,cloth[j],{material:29,emission:.55});
        if(i%3===row)b.part(key+"-band-"+row+"-"+i,x0,.87+row*1.69+h*.7,115.993,.616,.082,.035,gold,paint);
      }
      b.part(key+"-glass",x,2.41,116.26,6.96,3.36,.047,"glass",{material:16});
    }

    // Asymmetric planted reading islands. Keep the street's long walking
    // line at z=118.5, the alley at x=-7 and the rear turn at z=67 open.
    for(var [id,x,z,r,tint] of [["redbud",-40,100,4.15,[.763,.288,.29]],["willow",6,91,3.6,[.39,.595,.292]]]){
      b.cylinder(id+"-rim",x,.7,z,r,.68,10.68,linen,SCIENCE_STONE);
      b.cylinder(id+"-copper",x,1.06,z,r+.12,.16,10.8,gold,metal);
      b.cylinder(id+"-bed",x,1.15,z,r-.44,.21,9.93,"leaf",{material:7});
      var s=x>0?-1:1;
      plant(b,id+"-crown",x,z-3,10.7,r+.53,5.11,s*.71,tint,1.25);
      plant(b,id+"-sapling",x+s*.7,z+4.3,6.26,3.18,2.79,-s*.78,"leaf",1.25);
      bench(b,id+"-seat",x+s*(r+.55),z+3,s*Math.PI/2,gold);
      var u=x+s*(r+.76);
      b.cylinder(id+"-post",u,2.94,z-1,.127,5.16,.127,deep,metal);
      b.part(id+"-bracket",u+s*.74,5.5,z-1,1.76,.21,.21,deep,metal);
      b.part(id+"-lens",u+s*1.46,5.1,z-1,.64,.73,.64,paper,lamp);
      b.light(id+"-pool",u+s*1.46,4.77,z-1,"warm",17);
    }
    b.part("tunnel-walk",-7,.355,76,14,.022,98,[.588,.556,.438],{material:41,wx:1.33,wy:.68,solid:false});
    for(var side of [-1,1]){
      b.part("tunnel-border-"+side,-7+side*6.5,.366,76,.64,.016,98,jade,{...metal,solid:false});
      for(var z of [39,55,71,87,103]){
        b.part("tunnel-guide-"+side+"-"+z,-7+side*6.5,.375,z,.21,.016,4.17,aqua,lamp);
      }
    }

    // The maker's corner shows how the tunnel is built. A shallow open
    // truss projects from the wall, with the same twisting paper louvers.
    for(var i=0;i<7;i++){
      var x=15+i*3.71,key="pleat-"+i,high=i%2===0?5.65:8.42;
      b.beam(key+"-tie",[x,5.6,113.75],[x,high,118.05],.24,deep,metal);
      b.beam(key+"-knee",[x,3.5,113.79],[x,high,118.05],.17,gold,metal);
      if(i<6)quad(key+"-fold",[x,5.6,113.75],[x+3.71,5.6,113.75],[x+3.71,14.07-high,118.05],
        [x,high,118.05],i%2===0?jade:linen,paint);
    }
    b.part("maker-corner-glass",26.5,2.61,114.06,22.4,3.8,.31,[.241,.50,.505],
      {material:1,wx:2.78,wy:3.71,trim:gold,emission:.19});
    b.part("maker-corner-lintel",26.5,4.61,114.96,22.8,.31,2.22,deep,metal);
    b.part("maker-corner-strip",26.5,4.38,115.85,22.44,.17,.24,aqua,lamp);
    b.part("maker-corner-base",26.5,.77,114.32,22.8,.82,.8,deep,SCIENCE_STONE);

    // Continue the creases up the existing skew crown. Its lower front
    // edge is straight and its upper edge retreats by 15 m in the west,
    // 40 m in the east. Tie the folded screen to both edges.
    for(var i=0;i<=6;i++){
      var t=i/6,foot=[161+54*t,93.36,75],head=[168+39*t,120,60-25*t];
      b.beam("crease-brow-"+i,foot,head,1.14,i%2===0?jade:gold,paint);
      if(i===6)break;
      var x=foot[0],end=[x+9,93.36,75],heel=[x+4.5,20+Math.abs(i-2)*7,75.46];
      var point=[x+4.5,78-i*5,86+Math.sin(t*Math.PI)*6.2];
      b.triangle("crease-left-"+i,[heel,foot,point],i%2===0?jade:gold,paint);
      b.triangle("crease-right-"+i,[heel,point,end],i%2===0?deep:linen,paint);
      b.triangle("crease-cap-"+i,[foot,end,point],deep,metal);
      b.beam("crease-spine-"+i,heel,point,.62,i%2===0?aqua:paper,lamp);
    }
    for(var i=0;i<9;i++){
      var z=-95+i*19,anchor=[161.47,92.8,z],joint=[153.2,29+Math.abs(4-i)*10,z];
      b.beam("pleat-stile-"+i,[161.5,6.88,z],anchor,.91,deep,metal);
      b.beam("pleat-edge-"+i,anchor,joint,1.12,i%2===0?jade:gold,i%2===0?crease:lamp);
      b.beam("pleat-kick-"+i,joint,[161.5,joint[1]-9,z+8],1.14,jade,metal);
      b.triangle("pleat-sail-"+i,[anchor,joint,[161.5,joint[1]-9,z+8]],i%3===0?paper:aqua,paint);
    }
    b.part("fold-office-porch",191,6.17,80,43.23,.68,10.75,deep,metal);
    b.part("fold-office-lip",191,6.14,85.39,43.32,.34,.22,aqua,lamp);
    for(var x of [171,180,201,211])b.beam("fold-porch-hanger-"+x,[x,13.1,75.13],[x,6.38,85.29],.31,gold,metal);

    // Two recessed glass fronts terminate the street and garden axes.
    for(var [key,x,z,w,trim] of [["lobby",191,75.5,40,jade],["bindery",-7,21.5,23.5,lacquer]]){
      b.part(key+"-reveal",x,3.18,z+.03,w,5.64,.18,deep,metal);
      b.part(key+"-windows",x,3.09,z+.16,w-.6,5.27,.21,[.332,.606,.606],
        {material:1,wx:(w-.6)/8,wy:5.15,emission:.23,trim:linen});
      b.part(key+"-kicker",x,.62,z+.18,w,.52,.35,trim,SCIENCE_STONE);
      for(var side of [-1,1]){
        b.part(key+"-post-"+side,x+side*3,3.15,z+.23,.36,5.57,.67,trim,metal);
        b.part(key+"-door-"+side,x+side*1.39,2.54,z+.3,2.74,4.32,.23,night,SCIENCE_TIN);
        b.part(key+"-pull-"+side,x+side*.31,1.67,z+.53,.084,1.08,.25,gold,metal);
      }
      b.part(key+"-head",x,5.01,z+.42,6.3,.56,.84,trim,metal);
      b.part(key+"-light",x,4.73,z+.68,5.57,.14,.21,paper,lamp);
    }
    b.part("bindery-rainhead",-7,6.15,24.24,26,.44,5.69,deep,metal);
    b.part("bindery-apron",-7,6.08,27.11,26.3,.48,.14,lacquer,crease);
    b.part("bindery-nameplate",-7,8.28,21.71,26.1,4.34,.54,deep,SCIENCE_TIN);
    b.text("bindery-name","FOLD LAB",-7,8.28,22.08,paper,2.08);
    for(var x of [-18,4])b.beam("bindery-brace-"+x,[x,10.2,21.91],[x,6.31,26.92],.27,gold,metal);
  }
  function scienceSouthLots(b){
    var f=SCIENCE_GROUND,clay=[.59,.49,.38],stone=[.66,.68,.60],glass=[.42,.59,.61],blue=[.28,.45,.54];
    sciencePrism(b,"north-wall",scienceChamfer(-186.5,-181.5,180.5,-134.5,12.8,17.2),f,8.66,clay,SCIENCE_STONE);
    sciencePrism(b,"north-wall-shoulder",scienceChamfer(-182,-175,175.8,-134.5,9,13.2),8.66,24.36,stone,SCIENCE_GLASS);
    sciencePrism(b,"north-wall-west-residences",scienceChamfer(-176.4,-172.2,-11.5,-139.5,6,4),24.36,43.46,[.61,.59,.52],SCIENCE_GLASS);
    sciencePrism(b,"north-wall-east-residences",scienceChamfer(6.2,-171.7,162,-137.3,7,8),24.36,52.26,glass,SCIENCE_GLASS);
    b.part("north-wall-west-lift",-123,45.06,-155.5,29.1,3.20,14,clay,SCIENCE_TIN);
    b.part("north-wall-east-shade",116,54.12,-155.8,29.2,.39,17.9,blue,SCIENCE_TIN);
    for(var x of [105.3,126.7])b.part("north-wall-shade-post-"+x,x,53.1,-151,.22,1.68,.22,blue,SCIENCE_TIN);
    balconies(b,"north-upper-west",-3,-139.5,8.5,[-145,-96,-47],[28,38],1);
    balconies(b,"north-upper-east",-3,-137.3,8.5,[51,100,149],[28,38],1);
    sciencePrism(b,"east-tower",scienceArc(128.5,-31.5,189.5,91.5,18),f,11.16,[.48,.63,.58],SCIENCE_GLASS);
    sciencePrism(b,"east-tower-arc-storeys",scienceArc(132.7,-26,187,88.1,14),11.16,68.36,glass,SCIENCE_GLASS);
    sciencePrism(b,"east-tower-mid",scienceArc(139,-22.4,185.9,77.6,13),68.36,119.36,[.43,.52,.57],SCIENCE_GLASS);
    sciencePrism(b,"east-setback",scienceArc(147.6,-10,184,68.2,10),119.36,148.36,blue,SCIENCE_GLASS);
    b.part("east-tower-bronze-head",165.8,148.59,31,27,.46,43,[.64,.55,.38],SCIENCE_TIN);
  }
  // The two tea rooms pour a pot from one roof to the next. The pot,
  // its handle, lid and spout are all in the same tilted frame.
  function cloudKettle(b){
    var jade=[.1,.46,.42],bone=[.94,.88,.69],ink=[.13,.22,.39],gold=[.91,.58,.2];
    var glaze={material:21,solid:false},brass={material:6,emission:.76,solid:false},water={material:53,detail:4,solid:false};
    var at=(x,y,z)=>[23+.928*x-.372*y,40+.372*x+.928*y,-19+z];
    var bands=[[-9,5.55],[-7.42,6],[-4.53,10.23],[.49,11.67],[5.32,9.92],[7.16,6.36],[7.66,7.01],[8.68,6.81],[9.76,1.6]];
    var prev;
    for(var [i,[y,r]] of bands.entries()){
      var row=Array.from({length:14},(_,j)=>at(r*Math.cos(Math.PI*j/7),y,r*Math.sin(Math.PI*j/7)));
      if(i)for(var j=0;j<14;j++){
        var k=(j+1)%14,id="porcelain-"+i+"-"+j;
        var color=i===4||i===2?bone:i===1||i===6?ink:jade;
        b.triangle(id+"-a",[prev[j],row[j],row[k]],color,glaze);
        b.triangle(id+"-b",[prev[j],row[k],prev[k]],i===4&&j%2?ink:color,glaze);
      }
      if(i===2||i===4||i===7)b.ring("porcelain-bead-"+i,row,.255,gold,brass);
      if(i===0)for(var j=0;j<14;j++)
        b.triangle("porcelain-foot-"+j,[at(0,y,0),row[j],row[(j+1)%14]],ink,glaze);
      prev=row;
    }
    b.ball("porcelain-knob",...at(0,10.43,0),2.04,1.76,2.04,gold,glaze);
    function pipe(id,points,radii,paint){
      for(var i=1;i<points.length;i++){
        var a=at(...points[i-1]),c=at(...points[i]),r=radii[i-1];
        b.beam(id+"-"+i,a,c,r*2,paint,glaze);
        if(i<points.length-1)b.ball(id+"-join-"+i,...c,r,r,r,paint,glaze);
      }
    }
    pipe("kettle-handle",[[6.87,5.06,0],[13.65,7.34,0],[18.25,5.26,0],
      [18.63,.1,0],[15.24,-3.59,0],[7.51,-4.39,0]],[1.2,1.12,1.03,1.1,1.2],ink);
    pipe("kettle-spout",[[-7.8,-2.4,0],[-14,-1.25,0],[-18.22,4.15,0],
      [-24.15,6.55,0],[-29.34,5.15,0]],[3.42,2.93,2.21,1.79],jade);
    var spout=at(-29.34,5.15,0);
    b.beam("kettle-lip",at(-28.91,5.27,0),spout,3.97,gold,brass);
    b.beam("kettle-stand",at(0,-16.27,0),at(0,-8.44,0),8.74,ink,{material:21});
    for(var d of [-1,1])
      b.beam("kettle-yoke-"+d,[16,26.61,-19+d*6.4],at(-5.5,-4,d*6.4),1.2,gold,{material:21});
    // A deep cup on the other roof. Three jets drop inside its lip.
    b.cylinder("cup-foot",-12.6,20.11,-19,5,1.14,5,ink,{material:21});
    b.cylinder("cup",-12.6,23.17,-19,4.98,5.17,4.98,bone,{parameter:1.82,material:21});
    b.cylinder("cup-rim",-12.6,25.74,-19,9.29,.41,9.29,gold,brass);
    b.cylinder("cup-pool",-12.6,25.97,-19,8.72,.17,8.72,[.23,.63,.67],water);
    for(var j=-1;j<=1;j++){
      var rim=[spout[0],spout[1],spout[2]+j*.94],knee=[-8.46,31.95,-19+j*1.23];
      b.beam("pour-"+j,rim,knee,.79,bone,water);
      b.beam("rain-"+j,knee,[-9.12,25.88,-19+j*1.75],.54,[.4,.82,.91],water);
    }
    // These are solid-colour foam shapes on a rooftop sculpture.
    // Atmosphere pass 17 can disappear entirely at street height.
    var foam={material:0,solid:false,emission:.77},cream=[.97,.92,.81];
    for(var [i,[x,y,z,r]] of [[-16,28,-19,4.7],[-11.5,27.4,-14.7,3.87],[-19,26,-14,2.92],
      [-8.2,26.43,-19.85,2.8],[-18,26.6,-23.2,3.39],[-11,27,-24,2.62]].entries())
      b.ball("milk-cloud-"+i,x,y,z,r,r*.84,r,i%2?cream:[.76,.87,.88],foam);
    // Curl the vapour into the negative space away from the three jets.
    for(var [i,[x,y,z,span]] of [[-17,29,-19,1],[-12,28.8,-15.1,.62]].entries()){
      var start=[x,y,z];
      for(var j=1;j<=20;j++){
        var t=j*.05,a=t*6.5,point=[x+span*(1.9*Math.sin(a)-t*3.1),y+span*t*10,z+span*Math.sin(1.5*a)];
        b.beam("steam-"+i+"-"+j,start,point,.19+(1-t)*span*.57,cream,brass);
        start=point;
      }
    }
  }

  function cloudTeahouse(b){
    var pine=[.11,.39,.35],sky=[.25,.42,.59],umber=[.52,.22,.15],ivory=[.89,.79,.63],honey=[.92,.57,.19];
    var wood={material:26},jade={material:21},brick={material:23,wx:.42,wy:.22},tile={material:22,wx:.34,wy:.27};
    b.part("stone-lane",-.03,.178,.01,104.37,.356,84.28,[.54,.54,.47],{material:24,wx:.91,wy:1.44});
    sciencePrism(b,"cup-room",[[-43,-29],[-36,-34],[-12,-34],[-12,-24],[-3,-24],[-3,-8],
      [-29,-8],[-29,-15],[-43,-15]],.356,7.86,umber,brick);
    volume(b,"cup-storey",-22,-19.5,40,24,7.86,11.74,ivory,residentialFace(pine,41,3.53,3.19));
    b.part("cup-deck",-22,19.72,-19.5,41,.49,25,pine,tile);
    sciencePrism(b,"kettle-room",[[12,-34],[31,-34],[31,-27],[44,-27],[44,-6],[27,-6],[21,-13],
      [8,-13],[8,-26]],.356,8.64,pine,brick);
    volume(b,"kettle-storey",26,-19.5,36,24,8.64,17.76,sky,residentialFace(ivory,23,3.68,3.41));
    b.part("kettle-deck",26,26.61,-19.5,37,.52,25,ivory,brick);
    cloudKettle(b);
    sciencePrism(b,"chestnut",[[-44,6],[-24,6],[-16,14],[-16,33],[-30,33],[-30,26],[-44,26]],.356,6.4,sky,brick);
    volume(b,"chestnut-loft",-30,16.6,28,21.2,6.4,6.43,ivory);
    pitchedRoof(b,"chestnut-roof",-30,17,30,23,13.37,6.34,pine);
    sciencePrism(b,"rain-room",[[1,10],[17,6],[39,6],[44,14],[44,32],[31,32],[31,23],[13,23],[13,32],[1,32]],.356,6.83,umber,brick);
    volume(b,"rain-sleep",22.5,14.7,43,16.6,6.83,8.18,ivory,residentialFace(umber,33,3.11,3.26));
    b.part("rain-deck",22.5,15.18,14.7,44,.47,17.71,pine,tile);
    storefront(b,"chestnut-window",-23,33.1,11.86,"NUTS","gold");
    storefront(b,"rain-window",22,23.1,15.48,"TEA","teal");
    for(var [i,[x,z,w]] of [[-16,-8,20],[35,-6,14],[-23,-34,19],[21,-34,16],[-34,6,15],[28,6,15]].entries()){
      var id="tea-hatch-"+i,d=i<2?1:-1;
      b.glass(id,x,2.7,z+.06*d,w,3.93,.18,pine,{trim:ivory,wx:2.17,wy:3.83});
      b.part(id+"-canopy",x,5.24,z+1.2*d,w+1.27,.33,2.96,i%2?pine:umber,tile);
      for(var j of [-1,1]){
        var side=id+"-"+j,u=x+j*(w/2-.73);
        b.beam(side+"-brace",[u,3.75,z],[u,5.22,z+2.17*d],.22,honey,wood);
        b.cylinder(side+"-shade",u,4.37,z+2.17*d,.41,1.59,.41,honey,{material:6,emission:1.02,solid:false});
      }
    }
    for(var [i,[x,z]] of [[-36,-10],[-38,32],[6,-33],[17,-8],[39,-33],[36,37]].entries()){
      b.cylinder("tea-pot-"+i,x,.51,z,1.55,.5,1.55,umber,brick);
      plant(b,"tea-olive-"+i,x,z,4.67,2.6,2.33,.24,i%2?[.63,.52,.31]:pine,.72);
    }
  }

  function dyeFrames(b){
    var gold=[.93,.63,.26],jade=[.12,.38,.34],wood=[.4,.21,.16],iron={material:21};
    // Three bolts hang between two rooftop rollers. Their edges billow
    // out of phase, but every point of each end meets its roller.
    for(var [name,x,z,base,top] of [["loom",-4.5,-10,27.43,35.3],["hall",-1.5,15,20.95,25.6]]){
      for(var d of [-1,1]){
        var u=x+d*15.72,id="frame-"+name+d;
        b.part(id+"-shoe",u,base+.37,z,2.13,.88,3.27,jade,iron);
        b.beam(id+"-leg",[u,base,z],[u,top+.64,z],.75,wood,{material:26});
        b.beam(id+"-brace",[u,base+1.76,z],[u-3*d,top,z],.38,gold,iron);
        b.cylinder(id+"-spool",u,top,z,.94,.84,.94,gold,{material:21,pitch:Math.PI/2,yaw:Math.PI/2});
      }
      b.beam("roller-"+name,[x-16.58,top,z],[x+16.58,top,z],.78,jade,iron);
    }
    var edge={material:6,emission:.86,solid:false},silk={material:13,wx:.45,wy:.19,solid:false};
    for(var [i,color] of [[.97,.4,.23],[.94,.75,.39],[.12,.66,.68]].entries()){
      var last;
      for(var k=0;k<=12;k++){
        var t=k/12,dip=Math.sin(Math.PI*t),sway=Math.sin(t*6.28);
        var x=-14.5+10*i+3*t+dip*sway*3.1,z=-10+25*t;
        var y=35.3-9.7*t-dip*(13.73-i*1.72-6.45*Math.pow(t,1.7));
        var row=[-1,0,1].map(function(d){
          return [x+d*(3.8-.66*dip),y+dip*(d*.98*Math.cos(7*t+i)+d*d*.88),z+.73*d*dip*sway];
        });
        if(k){
          var id="bolt-"+i+"-"+k;
          for(var j=0;j<2;j++){
            b.triangle(id+"-"+j+"a",[last[j],last[j+1],row[j]],color,silk);
            b.triangle(id+"-"+j+"b",[row[j],last[j+1],row[j+1]],color,silk);
          }
          for(var j of [0,2])b.beam(id+"-selvedge-"+j,last[j],row[j],.116,gold,edge);
        }
        last=row;
      }
    }
    // Street-scale samples hang from rails inside the recessed loading
    // bays. Short plumb drops keep the public path visible underneath.
    for(var [name,x,z,y] of [["river",-7,-26.16,8.13],["lane",67.5,-13.7,6.42],["market",-5,30.45,7.33]]){
      var h=name==="lane"?7.73:name==="river"?10.28:14.31;
      b.beam(name+"-pole",[x-h,y,z],[x+h,y,z],.22,wood,iron);
      for(var i=-2;i<=2;i++){
        var u=x+i*h*.315,m=Math.abs(i),length=y-3.81+.38*m,id=name+"-sample-"+i;
        b.part(id,u,y-length*.5,z,1.75,length,.126,[jade,[.27,.41,.64],gold,[.92,.34,.21],wood][i+2],silk);
        b.part(id+"-border",u,y-length+.14,z,1.76,.16,.15,gold,edge);
      }
    }
    for(var [i,[x,z,h,color]] of [[-87,32,5.67,jade],[-49.6,-31.4,5.16,[.86,.51,.36]],
      [-23,38,6.42,[.44,.58,.32]],[10,38,7.6,jade],[77,32,6.76,[.83,.34,.22]],
      [93,25,8.9,[.32,.51,.24]]].entries()){
      var id="dye-garden-"+i;
      b.cylinder(id+"-root",x,.546,z,1.91,.51,1.91,wood,{material:23});
      plant(b,id,x,z,h,3.54,3.08,.39,color,.75);
    }
    // Tie-dyed panels are clamped to the *outside* of the recessed
    // windows. The iron brackets extend back into the lintels.
    var cream=[.99,.8,.51],blue=[.16,.38,.61],paste=[.84,.87,.78],red=[.85,.22,.14];
    for(var [name,x,z,sign,palette] of [["wash",-70.5,-9,1,[blue,jade,blue]],["hem",-1,7,-1,[red,gold,jade]],
      ["wharf",-6,-31,-1,[blue,jade,red]]]){
      var u=z+1.41*sign,h=name==="wharf"?15.8:6.21;
      for(var d of [-1,1])
        b.beam(name+"-hook-"+d,[x+d*16.37,h-.27,z-(name==="hem"?1.87:.16)*sign],[x+d*16.37,h,u],.18,wood,iron);
      b.beam(name+"-bar",[x-16.91,h,u],[x+16.91,h,u],.19,wood,iron);
      for(var j=-3;j<=3;j++){
        var id=name+"-cloth-"+j,v=x+j*3.98,l=name==="wharf"?5.05+.91*Math.cos(j):1.09+.22*Math.cos(j*2);
        var color=palette[(j+3)%3];
        b.part(id,v,h-l*.5,u,3.04,l,.091,color,silk);
        b.part(id+"-band",v,h-l+.25,u,3.06,.086,.12,paste,silk);
        b.part(id+"-print",v,h-l*.42,u,.34,.34,.13,cream,{roll:.786,material:13,solid:false});
      }
    }
    // Recessed lamps light the way under the rollers without projecting
    // into the shoulders of the inclined path.
    for(var [i,[x,z,d]] of [[-95,-9,1],[-47,-9,1],[-27,-7,1],[19,-7,1],[41,-10,1],[90,-10,1],
      [-94,8,-1],[-58,8,-1],[12,7,-1],[42,7,-1],[62,7,-1]].entries()){
      var id="loom-lamp-"+i,u=z+.91*d;
      b.part(id+"-arm",x,4.83,z+.5*d,.17,.18,1.31,wood,iron);
      b.cylinder(id+"-paper",x,4.01,u,.42,1.34,.42,cream,edge);
      for(var h of [3.31,4.71])b.cylinder(id+"-cap-"+h,x,h,u,.47,.19,.47,jade,iron);
      b.beam(id+"-fringe",[x,3.26,u],[x,2.84,u],.1,red,silk);
    }
    // A wheel on the gable above the south shoulder, with eight
    // wooden spokes, visible from the lane both ways.
    var hub=[-23,5.32,7.15],rim=[];
    for(var i=0;i<16;i++){
      var a=Math.PI*i/8;
      rim.push([hub[0]+2.71*Math.cos(a),hub[1]+2.71*Math.sin(a),hub[2]]);
    }
    b.cylinder("loom-axle",-23,5.32,7.88,.74,1.88,.74,wood,{pitch:Math.PI/2,material:26});
    b.ring("loom-wheel",rim,.26,gold,iron);
    for(var i=0;i<16;i+=2)b.beam("loom-spoke-"+i,hub,rim[i],.145,paste,iron);
  }

  // Two bent alleys weave between the dye houses. The through path
  // climbs the old bleaching yard and comes down beside the lamp cabin.
  function dyeWharf(b){
    var bone=[.83,.76,.59],pine=[.13,.33,.31],indigo=[.17,.31,.53],rust=[.59,.23,.14],gold=[.88,.58,.23];
    var brick={material:23,wx:.4,wy:.21},clay={material:22,wx:.43,wy:.29},wood={material:26,wx:.24,wy:1.7};
    var iron={material:21},stone={material:41,wx:1.22,wy:.56},glow={material:6,emission:1.03,solid:false};
    // Tuck the longitudinal joints under the old pedestrian surfaces.
    // The utility bay has its own raised pad and a southern approach.
    b.part("yard",.29,.178,.01,215.74,.356,84.3,[.55,.54,.48],{material:24,wx:1.6,wy:1.02});
    var way=[[-107.54,0,.368],[-86,-1,.53],[-68,-.4,.78],[-45,1.4,1.17],
      [-22,.1,.88],[-2,.2,.6],[18,-1,.42],[43,-2,.77],[62,-.65,.86],[85,1,.57],[108.11,1,.394]];
    var row;
    for(var [i,[x,z,y]] of way.entries()){
      var next=[[x,.354,z-5.3],[x,y,z-2.3],[x,y,z+2.3],[x,.354,z+5.3]];
      if(i)for(var j=0;j<3;j++){
        var id="warp-"+i+"-"+j,tone=j===1?[.68,.59,.41]:[.31,.4,.39];
        b.triangle(id+"a",[row[j],row[j+1],next[j]],tone,stone);
        b.triangle(id+"b",[next[j],row[j+1],next[j+1]],tone,stone);
      }
      row=next;
    }
    function ground(id,ring,h,color){sciencePrism(b,id,ring,.356,h,color,brick);}
    function screen(id,x,z,w,h,color){
      b.glass(id+"-panel",x,1.03+h/2,z,w,h,.22,color,{wx:1.84,wy:h,emission:.21,trim:gold});
      b.part(id+"-sill",x,.95,z,w+.42,.24,.59,bone,stone);
      b.part(id+"-blind",x,1.24+h,z,w+.78,.26,1.75,color,clay);
      for(var side of [-1,1])b.part(id+"-jamb-"+side,x+side*w*.5,1.02+h*.5,z,.29,h+.6,.52,rust,wood);
    }
    function bay(id,x,z,w,d,low,high,color,trim){
      volume(b,id,x,z,w,d,low,high-low,color,residentialFace(trim,47,3.61,3.22));
      b.part(id+"-cornice",x,high+.17,z,w+.65,.38,d+.73,trim,stone);
    }
    // The long western mill faces the water with two loading notches
    // beneath the colour drums and a row of unequal clay ridges.
    ground("wash-house",[[-97,-33],[-88,-33],[-88,-26],[-72,-26],[-72,-33],[-56,-33],
      [-56,-24],[-44,-24],[-44,-9],[-97,-9]],7.55,rust);
    bay("wash-rooms",-70.5,-21,53,24,7.55,17.4,bone,indigo);
    for(var [i,x] of [-88,-70.5,-53].entries()){
      pitchedRoof(b,"wash-ridge-"+i,x,-21,17.47,25.8,18.23,i===1?6.47:4.31,i===1?rust:pine);
      screen("wash-desk-"+i,x,-8.94,12.4,3.2,i===1?indigo:pine);
    }
    screen("wash-recess",-80,-26.04,13.1,3.85,pine);
    for(var i=0;i<4;i++){
      var x=-85.55+i*3.68,id="dye-wheel-"+i;
      b.part(id+"-shoe",x,.63,-30,2.41,.62,1.68,bone,stone);
      b.cylinder(id+"-dye",x,2.07,-30,1.28,1.63,1.28,[indigo,pine,rust,gold][i],{pitch:Math.PI/2,material:21});
      b.cylinder(id+"-pin",x,2.07,-30,.28,2.01,.28,gold,{pitch:Math.PI/2,material:21});
    }

    // The narrow brick stack and the loom's headstock share a masonry
    // return. A recessed window makes a small sheltered court on the quay.
    ground("loom",[[-29,-32],[-17,-32],[-17,-23],[3,-23],[3,-32],[14,-32],[22,-24],[22,-7],[-29,-7]],9.12,pine);
    bay("loom-hall",-3.5,-15.5,51,17,9.12,27.18,indigo,bone);
    bay("loom-loft",-6,-24.5,40,14.8,27.52,33.62,bone,pine);
    b.part("loom-fly",-6,27.19,-28,40.6,.82,8.97,bone,stone);
    for(var x of [-24,12]){
      b.part("loom-cheek-"+x,x,18.25,-27.33,7.15,18.28,7.43,rust,brick);
      b.part("loom-inlay-"+x,x,18.2,-31.13,2.04,14.41,.34,gold,iron);
    }
    screen("indigo-court",-7,-23.05,16.4,4.24,indigo);
    screen("loom-west",-18,-6.96,15,3.64,pine);
    screen("loom-east",7,-6.96,18,3.64,rust);
    b.cylinder("loom-stack",7.6,38.13,-23,2.26,8.39,2.26,rust,{material:23,parameter:.72});
    b.cylinder("loom-rim",7.6,42.37,-23,1.86,.68,1.86,gold,iron);

    // Sawtooth roof with a blue clerestory at the high edge.
    ground("drying-house",[[38,-28],[49,-34],[88,-34],[94,-26],[94,-10],[75,-10],
      [75,-18],[60,-18],[60,-10],[38,-10]],6.85,bone);
    bay("drying-floor",66,-21.5,56,23,6.85,14.14,[.35,.47,.5],pine);
    for(var i=0;i<4;i++){
      var x=37.86+14*i,id="saw-"+i,h=18.75+.68*Math.sin(i*2.08);
      var a=[x,14.47,-33],u=[x+3,h,-33],v=[x+14,14.47,-33];
      var c=[x,14.47,-10],d=[x+3,h,-10],e=[x+14,14.47,-10];
      b.triangle(id+"-gable",[a,u,v],rust,brick);
      b.triangle(id+"-back",[c,e,d],bone,brick);
      b.triangle(id+"-glass",[a,c,u],indigo,iron);
      b.triangle(id+"-glass-b",[c,d,u],indigo,iron);
      b.triangle(id+"-tin",[u,d,v],pine,clay);
      b.triangle(id+"-tin-b",[d,e,v],pine,clay);
      b.beam(id+"-cap",u,d,.35,gold,iron);
    }
    screen("dryer",67.5,-17.96,12,3.24,indigo);
    for(var [i,x] of [54,67,80].entries())screen("collector-"+i,x,-34.04,9.96,3.27,pine);

    // South side. The print shop turns its corner into the alley,
    // while the cloth hall opens a pair of half-courts to North Street.
    ground("printer",[[-96,8],[-55,8],[-55,21],[-48,21],[-48,34],[-76,34],[-76,26],[-96,26]],6.73,indigo);
    bay("print-wall",-75.5,17,41,18,6.73,24.6,[.46,.54,.58],bone);
    bay("print-cabinet",-63,30,30,8,6.73,15.75,rust,bone);
    storefront(b,"print",-62,34.09,21.4,"WOODCUT","gold");
    screen("cut",-78,7.96,26,3,pine);
    ground("cloth-hall",[[-33,10],[-18,7],[14,7],[23,16],[23,33],[9,33],[9,24],
      [-19,24],[-19,33],[-33,33]],8.45,rust);
    bay("cloth-storeys",-5,16.92,50,14.11,8.45,20.66,bone,rust);
    for(var [i,x] of [-26,16].entries()){
      bay("cloth-balcony-"+i,x,28.5,14,9,8.45,14.67,pine,bone);
      pitchedRoof(b,"cloth-tile-"+i,x,28.5,15.26,11,15.65,3.9,pine);
    }
    storefront(b,"silk",-5,24.06,23,"SILK","teal");
    screen("hem",-1,6.96,23,3.8,indigo);
    // A much lower, clipped final wing leaves the lamp station visible.
    ground("thread-shed",[[39,7],[64,7],[64,13],[85,13],[85,24],[52,24],[39,17]],5.92,pine);
    b.part("shed-west",51.4,6.01,12,25.61,.37,10.91,rust,clay);
    b.part("shed-east",68.54,6.02,18.5,34.23,.43,11.86,rust,clay);
    b.triangle("shed-fan",[[38.6,6.17,17],[51.7,6.17,17],[51.7,6.17,24.54]],rust,clay);
    screen("skein",70,24.05,22,2.97,pine);
    dyeFrames(b);
  }

  var scienceBlock=reliefSite("fabric-science-north","科创北街 · 折角书院街坊",-538,-1195,"翻开的书屋顶与创客馆架起折纸风洞，纸飞机斜穿两条内巷上方，东侧斜冠楼临街展开",function(b){
      paving(b,"block",0,0,474,252);volume(b,"west-court-wing",-188,-4,52,194,.36,71,"brick");volume(b,"east-court-wing",188,-15,53,181,.36,93,"ivory");volume(b,"north-homes",-28,-101,245,39,.36,52,"stone");volume(b,"north-setback",-66,-107,151,25,52.36,21,"silver");
      scienceNorthLots(b);volume(b,"centre-workshop",6,-5,87,53,.36,36,"brick");
      b.loft("east-cut-crown",[{y:93.36,points:[[161,-105],[215,-105],[215,75],[161,75]]},{y:120,points:[[168,-83],[207,-96],[207,35],[168,60]]}],"blue",{material:1,wx:4.4,wy:4.5});
      balconies(b,"north-living",-28,-81.5,7.8,[-100,-60,-20,20,60,100],[8,19,30,41,50],1);storefront(b,"books",-120,115,90,"CITY BOOKS","gold");storefront(b,"makers",91,115,105,"MAKER STREET","teal");pitchedRoof(b,"workshop-roof",6,-5,91,58,36.7,9,"roof");
      roofService(b,"west-services",-188,-38,71.4,[10,8]);roofPlant(b,"north-garden",44,-105,52.4,56,23);plant(b,"court-tree",-60,14,13,6.1,5.3,.4);bench(b,"court-seat",-57,34,0);bin(b,"recycling",-44,35);b.light("laneway-light",128,5,42,"warm",34);
      sciencePaperCourt(b);
    },"urban-block");
  var westBlock=reliefSite("fabric-river-west","西湾滨江 · 拱廊住宅街",-1056,1135,"从西湾桥沿水走过红砖拱廊、花院、铜灯楼、水塔月门和白帆露台，从白鹭与鲤灯之间穿过四条横巷，回到骑楼北街的三家老店。",westBankArcade,"urban-block");
  var eastBlock=reliefSite("fabric-river-east","老城东岸 · 滨江混合街",-72,1134,"从茶院穿过果栈和折角咖啡廊，沿水走到临江客栈。四条穿巷通往骑楼北街。",eastQuay,"urban-block");
  function fabric(b){
    // Authored street walls close the large voids between the original sites.
    // Each plot has its own footprint, setbacks, roof and public connection.
    scienceBlock(b);
    site(b,"fabric-science-south","科创南街 · 双院住居",-548,-832,"街墙公寓、坡顶托育、不同高度塔楼与两个开放院落组成紧凑居住街区",function(b){
      // Recess only the corner behind the four-to-two-lane taper. The
      // old apron covered the outer 2.5 m of asphalt by nine centimetres.
      paving(b,"block",0,-1.5,463,380);
      paving(b,"clinic-apron",38,189.99,387,3.02);
      scienceSouthLots(b);volume(b,"west-wall",-183,-31,45,168,.36,57,"stone");
      volume(b,"south-wall",-35,149,288,48,.36,64,"brick");volume(b,"south-setback",-67,143,169,29,64.36,17,"ivory");volume(b,"centre-homes",-41,24,147,44,.36,34,"teal");volume(b,"nursery-house",58,-58,63,78,.36,14,"gold");
      balconies(b,"north-porches",-3,-134.5,8.5,[-145,-96,-47,2,51,100,149],[8,18],1);balconies(b,"south-porches",-35,173,7.6,[-103,-61,-19,23,65,107],[9,21,33,45,57],1);pitchedRoof(b,"nursery-gable",58,-58,69,85,14.8,5.2,"roof");
      storefront(b,"corner-grocery",-108,-133,60,"GROCER","teal");storefront(b,"south-clinic",31,174,66,"COMMUNITY CLINIC","gold");roofPlant(b,"centre-green",-40,24,34.4,116,30);roofService(b,"east-service",166,24,148.36,[9,11]);plant(b,"north-court-tree",-61,-81,12,5.6,5.2,-.5);plant(b,"south-court-tree",49,89,11,5,4.8,.6);bench(b,"residents",32,111,0);bin(b,"south-bin",52,112);
    },"urban-block");
    site(b,"fabric-media-south","媒体街 · 连续生活街坊",20,-1197,"高低错落的沿街建筑、低层餐饮和穿行院落把央视南侧接到运河桥",function(b){
      paving(b,"block",0,0,414,164);volume(b,"west-house",-155,-4,49,130,.36,65,"ivory");volume(b,"west-step",-157,-12,35,80,65.36,16,"stone");volume(b,"north-newsrooms",-37,-53,158,32,.36,39,"blue");volume(b,"east-home",144,-3,69,119,.36,88,"silver");volume(b,"south-cafe",-57,46,112,37,.36,11,"brick");volume(b,"south-photo-studio",66,48,82,34,.36,23,"ivory");
      balconies(b,"east-terraces",144,56.5,7.4,[-23,0,23],[10,24,38,52,66,80],1);storefront(b,"cafe",-57,65,72,"PRESS CAFE","gold");storefront(b,"studio",66,66,48,"PHOTO","teal");cornice(b,"newsroom-coping",-37,-53,163,37,39.7);roofService(b,"east-roof",144,-23,88.4,[8,9]);plant(b,"court-plane",-8,-10,10.6,5.1,4.6,.3);bench(b,"meeting-seat",-5,11,Math.PI);bin(b,"court-bin",9,13);
    },"urban-block");
    site(b,"fabric-canal-tech","运河东岸 · 科技生活街",645,-931,"三角办公塔、叠院公寓、沿河排屋与街角食堂围住开放街巷",function(b){
      paving(b,"block",0,0,274,319);volume(b,"west-river-homes",-108,-18,33,235,.36,37,"brick");volume(b,"east-street-wall",124,-39,32,210,.36,54,"ivory");volume(b,"north-home",-9,-132,131,34,.36,74,"silver");volume(b,"north-top",-24,-134,83,28,74.36,19,"blue");volume(b,"south-food-hall",18,128,186,37,.36,14,"gold");
      b.loft("triangular-workplace",[{y:.36,points:[[-52,-48],[60,-28],[34,50],[-22,59]]},{y:116,points:[[-37,-39],[49,-25],[27,40],[-16,47]]},{y:139,points:[[-20,-32],[31,-22],[19,24],[-9,30]]}],"teal",{material:1,wx:5,wy:4.4,trim:"silver"});
      balconies(b,"north-apartments",-9,-115,6.9,[-43,-14,15,44],[9,22,35,48,61,72],1);storefront(b,"canteen",18,148,110,"CANAL FOOD HALL","gold");cornice(b,"street-coping",124,-39,35,214,54.8);roofService(b,"north-services",-24,-134,93.4,[8,7]);plant(b,"south-court-tree",-40,84,11.7,5.5,5.2,.6);bench(b,"canal-seat",-101,115,Math.PI/2);bin(b,"lunch-bin",-26,88);
    },"urban-block");
    site(b,"fabric-canal-north","尊塔南侧 · 弧冠商务与住居",693,-1258,"低矮裙房和双斜冠公寓衔接尊塔与运河社区桥，保留朝北的观景空隙",function(b){
      paving(b,"block",0,0,228,225);volume(b,"east-offices",72,-3,39,172,.36,104,"silver");volume(b,"west-home",-83,-36,34,119,.36,57,"ivory");volume(b,"north-grocery",-14,-86,91,31,.36,10,"brick");volume(b,"south-shops",25,82,148,34,.36,15,"stone");
      b.loft("office-sloping-crown",[{y:104.36,points:[[52.5,-89],[91.5,-89],[91.5,83],[52.5,83]]},{y:123,points:[[59,-74],[86,-77],[83,60],[62,67]]}],"gold");balconies(b,"west-home-balconies",-83,23.5,6.4,[-9,9],[8,20,32,44,55],1);
      storefront(b,"south-shops",25,100,98,"NEIGHBOURHOOD","teal");roofService(b,"west-roof",-83,-47,57.4,[7,8]);plant(b,"court-tree",-21,26,10.4,4.9,4.5,-.3);bench(b,"court-seat",-17,48,0);
    },"urban-block");
    site(b,"fabric-financial-south","陆家嘴南街 · 连续裙房",-1480,-664,"朝向塔群的连续低层餐饮街墙在主路之外，以错台屋顶留下地标视线",function(b){
      // Keep the four doors. Stop the plinth beneath the new apron,
      // clear of the entire outside lane of the west connector.
      paving(b,"frontage",0,-1.5,432,43);volume(b,"west-restaurant",-168,0,93,34,.36,18,"brick");volume(b,"book-corner",-67,0,92,34,.36,24,"ivory");volume(b,"gallery",36,0,88,34,.36,15,"teal");volume(b,"east-dining",136,0,94,34,.36,28,"stone");
      pitchedRoof(b,"west-pitched-roof",-168,0,97,38,18.7,5,"roof");volume(b,"book-top",-75,-4,57,24,24.36,11,"silver");cornice(b,"dining-coping",136,0,98,38,28.7);storefront(b,"restaurant",-168,18,65,"DIM SUM","gold");storefront(b,"books",-67,18,62,"BOOKS","teal");storefront(b,"gallery",36,18,61,"GALLERY","violet");storefront(b,"dining",136,18,67,"RIVER DINING","gold");
    },"urban-block");
    westBlock(b);
    site(b,"dye-wharf","骑楼中街 · 晒绸埠",-652,1143,"穿过洗染房、花版铺和锯齿顶，三幅染绸从织楼越过隆起的石巷，落在绸庄顶上。东南出口接雷雨灯站。",dyeWharf,"urban-block");
    site(b,"rain-tower","骑楼中街 · 云上茶楼",-464,1143,"一把青瓷壶把雨水斟进对面茶碗，泡出一屋顶的云。下穿旧骑楼，在栗子窗和茶铺之间回到北街。",cloudTeahouse,"urban-block");
    eastBlock(b);
    site(b,"fabric-oldtown-midwest","榕树巷东侧 · 短街屋",-1224,1490,"北街与菜市之间的一排高低街屋缩短空白院落，背后仍留居民通路",function(b){
      paving(b,"lane",0,0,278,79);volume(b,"west-house",-104,0,56,59,.36,26,"brick");volume(b,"middle-house",-26,-4,69,52,.36,38,"ivory");volume(b,"east-house",66,-1,89,55,.36,43,"stone");pitchedRoof(b,"west-gable",-104,0,61,64,26.8,5,"roof");volume(b,"east-step",80,-8,52,39,43.36,12,"silver");
      storefront(b,"repair",-104,31,45,"REPAIR","teal");storefront(b,"bakery",-26,24,48,"BAKERY","gold");storefront(b,"clinic",66,29,60,"CLINIC","teal");balconies(b,"middle-balconies",-26,22,6.6,[-21,0,21],[9,18,27,36],1);roofService(b,"east-roof",80,-8,55.4,[7,6]);
    },"urban-block");
    site(b,"fabric-oldtown-midcentre","骑楼街 · 花窗后街",-799,1500,"转角住宅、花窗茶楼和老书铺组成紧凑后街，保留市场入口",function(b){
      paving(b,"lane",0,0,358,78);volume(b,"west-rooms",-138,0,63,56,.36,31,"ivory");volume(b,"tea-house",-50,-1,74,58,.36,27,"brick");volume(b,"central-home",53,0,94,55,.36,47,"stone");volume(b,"east-books",147,0,49,57,.36,22,"teal");
      pitchedRoof(b,"tea-gable",-50,-1,80,63,27.8,6,"roof");volume(b,"home-setback",59,-6,61,36,47.36,13,"silver");storefront(b,"tea",-50,30,52,"TEA / CHESS","gold");storefront(b,"books",147,30,39,"OLD BOOKS","teal");balconies(b,"home-front",53,27.5,6.5,[-28,-9,10,29],[8,19,30,41],1);roofService(b,"home-roof",59,-6,60.4,[8,7]);
    },"urban-block");
    site(b,"fabric-oldtown-eastlane","骑楼东街 · 生活后巷",-294,1492,"市场后巷的三段错台住宅和底层食肆围住小广场，与东侧路相通",function(b){
      paving(b,"block",-10,0,257,84);volume(b,"west-home",-99,-4,61,57,.36,49,"brick");volume(b,"centre-home",-5,-4,74,61,.36,35,"ivory");volume(b,"east-home",78,0,59,58,.36,58,"silver");volume(b,"east-step",83,-8,36,40,58.36,12,"glass");pitchedRoof(b,"centre-pitch",-5,-4,80,67,35.8,5,"roof");
      storefront(b,"west-food",-99,26,43,"NOODLES","gold");storefront(b,"centre-food",-5,28,51,"RICE / TEA","teal");storefront(b,"east-food",78,30,43,"FRUIT","gold");balconies(b,"west-home-front",-99,24.5,6.2,[-20,0,20],[8,20,32,44],1);roofService(b,"east-roof",83,-8,70.4,[7,7]);
    },"urban-block");
    site(b,"fabric-flower-west","花城西侧 · 连续窄街住居",545,1845,"错高双翼的住居、带折线气窗的街市和南岸横街相连，保留穿向握手楼的巷口",function(b){
      paving(b,"block",0,0,88,410);volume(b,"north-house",0,-157,57,80,.36,59,"ivory");volume(b,"middle-house",-8,-49,55,72,.36,43,"brick");
      volume(b,"south-grocery",-3,168,63,47,.36,24,[.561,.542,.491],{wx:5.8,wy:4.7});
      flowerWestHousing(b);foldedMarketRoof(b);pitchedRoof(b,"middle-roof",-8,-49,62,78,43.8,8,"roof");
      balconies(b,"north-front",0,-117,6.6,[-18,0,18],[9,21,33,45,57],1);storefront(b,"grocery",-3,193,46,"MART","teal");roofService(b,"north-services",0,-175,59.4,[8,7]);
    },"urban-block");
    site(b,"fabric-flower-east-north","花城东侧 · 层叠商务社区",1474,1443,"沿邻里路的错角办公楼、弧形住宅和连续餐饮裙房衬托广州塔",function(b){
      paving(b,"block",0,-23,133,382);volume(b,"north-office",-15,-157,78,94,.36,129,"blue");volume(b,"office-setback",-9,-166,54,69,129.36,24,"glass");volume(b,"street-retail",39,-33,24,163,.36,16,"brick");b.cylinder("middle-round-home",-14,48,25,39,95,54,"ivory",{material:1,parameter:.92,wx:3.7,wy:3.6});volume(b,"south-home",-6,110,87,50,.36,73,"stone");
      balconies(b,"south-balconies",-6,135,7.1,[-28,0,28],[9,21,33,45,57,69],1);storefront(b,"south-cafe",-6,136,62,"NEIGHBOUR CAFE","gold");cornice(b,"office-coping",-9,-166,58,73,153.7);roofService(b,"south-services",-9,103,73.4,[8,9]);plant(b,"street-tree",49,111,11,5,4.6,.5);bench(b,"lunch-seat",32,154,Math.PI/2);
    },"urban-block");
    site(b,"fabric-flower-east-south","花城东侧 · 双庭院社区",1471,1871,"L形社区街墙、低层生活商场与两座不同塔冠的住宅沿邻里路布置",function(b){
      paving(b,"block",0,0,137,431);volume(b,"north-home",-3,-149,83,97,.36,87,"silver");volume(b,"north-step",-11,-160,59,61,87.36,18,"teal");volume(b,"middle-west-home",-36,-11,35,127,.36,58,"ivory");volume(b,"middle-home-foot",0,42,103,30,.36,58,"ivory");volume(b,"south-home",-3,146,89,85,.36,110,"stone");
      b.loft("south-crown",[{y:110.36,points:[[-47.5,103.5],[41.5,103.5],[41.5,188.5],[-47.5,188.5]]},{y:125,points:[[-34,113],[35,108],[23,172],[-37,179]]}],"blue",{material:1,wx:4.3,wy:4.1});volume(b,"community-retail",32,-52,35,70,.36,12,"brick");balconies(b,"north-front",-3,-100.5,7,[-26,0,26],[10,23,36,49,62,75,84],1);balconies(b,"south-front",-3,188.5,7.1,[-28,0,28],[10,25,40,55,70,85,100],1);
      storefront(b,"north-mart",-3,-99,57,"MART / DAILY","teal");storefront(b,"south-food",-3,191,64,"FAMILY TABLE","gold");roofService(b,"north-roof",-11,-160,105.4,[8,8]);roofPlant(b,"L-garden",0,42,58.4,71,19);plant(b,"court-tree",15,85,10.2,4.6,4.8,-.5);bench(b,"court-seat",14,101,0);
    },"urban-block");
    site(b,"fabric-flower-east-outer","东岸邻里路 · 长街公寓",1654,1702,"北端退台酒店、转角街屋、两栋公寓和沿街食肆构成连续街墙",function(b){
      // The eastern arm used to disappear underneath the apartment forecourt.
      // Keep the outer edges at .36; stop the carriageway cut at its real end.
      function forecourt(id,x0,z0,x1,z1){
        paving(b,id,(x0+x1)*.5-1654,(z0+z1)*.5-1702,x1-x0,z1-z0);
      }
      forecourt("block",1589,1213.5,1719,1617);
      forecourt("block-by-bakery",1610.2,1617,1719,1643);
      forecourt("block-south",1589,1643,1719,2190.5);
      // The last 1.5m is an apron, not extra asphalt. Return it to the
      // old slab at 6% so the pedestrian capsule cannot catch a cut edge.
      var toe={material:2,wx:2.8,wy:3.1};
      b.triangle("block-return-a",[[-45.3,.27,-85],[-45.3,.27,-59],[-43.8,.36,-59]],"stone",toe);
      b.triangle("block-return-b",[[-45.3,.27,-85],[-43.8,.36,-59],[-43.8,.36,-85]],"stone",toe);
      volume(b,"north-hotel",4,-399,83,119,.36,94,"silver");volume(b,"hotel-upper",13,-413,57,83,94.36,22,"glass");volume(b,"north-home",-9,-236,71,101,.36,54,"ivory");volume(b,"middle-home",5,-81,78,102,.36,71,"brick");volume(b,"south-home",-6,130,83,117,.36,82,"stone");volume(b,"south-step",-13,123,53,83,82.36,16,"blue");volume(b,"southern-shops",0,310,86,109,.36,32,"teal");volume(b,"south-terminal",5,455,97,63,.36,19,"ivory");
      balconies(b,"north-porches",-9,-185.5,7.2,[-22,0,22],[8,20,32,44,52],1);balconies(b,"middle-porches",5,-30,7.3,[-26,0,26],[9,22,35,48,61,69],1);balconies(b,"south-porches",-6,188.5,7.3,[-28,0,28],[9,23,37,51,65,79],1);pitchedRoof(b,"shop-roof",0,310,92,115,32.8,7,"roof");storefront(b,"hotel-food",4,-338,57,"RIVER HOTEL","gold");storefront(b,"middle-food",5,-28,53,"BAKERY","teal");storefront(b,"south-shop",5,487,71,"WETLAND MART","gold");roofService(b,"south-roof",-13,123,98.4,[8,9]);
      plant(b,"street-plane",-36,29,11.6,5.2,4.7,.4);plant(b,"south-tree",29,221,10.5,4.8,5,-.4);bench(b,"street-seat",-31,48,Math.PI/2);bin(b,"street-bin",-32,53);
    },"urban-block");
    site(b,"fabric-raffles-street","朝天门南侧 · 连续江岸街墙",2070,1810,"地标后方的四段阶梯住宅、坡顶会馆与长街店面把地标群接到生活街",function(b){
      paving(b,"block",0,0,451,125);volume(b,"west-home",-173,-7,81,93,.36,54,"ivory");volume(b,"middle-home",-65,-9,91,97,.36,72,"brick");volume(b,"east-home",53,2,87,89,.36,91,"silver");volume(b,"east-step",66,-4,54,65,91.36,19,"blue");volume(b,"east-community-hall",165,0,94,91,.36,23,"stone");
      pitchedRoof(b,"community-gable",165,0,101,98,23.8,9,"roof");balconies(b,"west-front",-173,39.5,7.3,[-25,0,25],[9,21,33,45,52],1);balconies(b,"middle-front",-65,39.5,7.2,[-29,0,29],[10,24,38,52,66],1);storefront(b,"west-food",-173,42,55,"RIVER DINING","gold");storefront(b,"east-shop",53,49,59,"FAMILY MART","teal");roofService(b,"east-roof",66,-4,110.4,[8,8]);
    },"urban-block");
    site(b,"fabric-north-station-shops","北城站 · 牛角包街廊",10,-2150,"金色牛角包下的双窗面包房，隔街是书店、球场和自行车铺",function(b){
      // The street reaches the space between bakery and bookshop. Leave
      // its nineteen metre carriageway clear through the station apron.
      paving(b,"concourse",97,0,625,103);
      paving(b,"bakery-walk",-322,0,175,103);
      paving(b,"turn-head",-225,-35.75,19,31.5);
      shell(b,"west-bakery",-331,8,101,53,6.3,9);shell(b,"east-cycle-service",275,8,122,55,6.1,12);volume(b,"middle-bookshop",-161,10,89,58,.36,8,"brick");volume(b,"parcel-service",77,11,114,56,.36,7,"ivory");
      stationBakery(b);
      storefront(b,"books",-161,40,65,"BOOKS / CAFE","teal");storefront(b,"parcel",77,40,83,"PARCEL / DAILY","gold");b.part("court-floor",-35,.24,-1,115,.16,68,"teal",{material:2});b.beam("court-net",[-90,2.1,0],[19,2.1,0],.05,"silver",{solid:false});[-83,-38,13,56,135,190].forEach(function(x,i){bench(b,"waiting-"+i,x,39,0);});plant(b,"west-court-tree",-249,25,7,3.5,3.1,.3);bin(b,"station-bin",156,37);
    },"urban-block");
  }
  function stationBakery(b){
    const X=-331,oak={material:26,wx:.44,wy:1.8},iron={material:21},pastry={material:27,wx:.7,wy:.62};
    const cream=[.96,.813,.524],crust=[.83,.352,.08],red=[.69,.159,.074],ink=[.09,.19,.20];
    const honey={material:6,emission:1.44,solid:false};
    // The uninterrupted shopfront used to seal the nine-metre opening.
    // Two serving windows now stop outside the original jambs.
    for(const s of [-1,1]){
      const key="bread-"+s,x=X+s*24;
      b.part(key+"-case",x,1.02,35.21,37,1.32,1.55,ink,oak);
      b.part(key+"-shelf",x,1.69,35.44,37.25,.13,1.96,cream,oak);
      b.part(key+"-light",x,4.42,35.06,37,.13,.36,"warm",honey);
      for(let j=-4;j<=4;j++){
        const u=x+4*j,id=key+"-"+j;
        b.part(id+"-awning",u,4.99,36.23,4,.16,3.91,j%2?red:cream,{material:28,pitch:.22});
        b.part(id+"-hem",u,4.36,38.1,4,.32,.12,j%2?red:cream,{material:28});
        b.part(id+"-tray",u,1.81,35.29,3.54,.12,1.29,"silver",iron);
        for(let n=-1;n<=1;n++){
          b.ball(id+"-loaf-"+n,u+n*1.08,2.13,35.37,.47,.32,.58,n?crust:cream,pastry);
          b.beam(id+"-score-"+n,[u+n*1.08-.21,2.413,35.2],[u+n*1.08+.21,2.413,35.55],.085,"warm",oak);
        }
      }
      for(const d of [-1,1])b.part(key+"-jamb-"+d,x+18.38*d,2.86,34.93,.36,4.99,.66,red,iron);
      b.part(key+"-base",X+s*15,7.03,30,7,.44,8,ink,iron);
      for(const d of [-1,1])b.beam(key+"-brace-"+d,[X+s*15,7.2,30+d*3],[X+s*15,11,30],.47,"gold",iron);
      b.part(key+"-counter",X+s*13,.98,21,15,1.24,2.1,red,oak);
      b.part(key+"-top",X+s*13,1.62,21,15.26,.17,2.38,cream,oak);
    }
    b.part("bakery-board",X,5.89,34.87,13.7,1.74,.62,ink,iron);
    b.text("bakery-sign","BAKERY",X,5.91,35.26,"warm",1.18);
    // Wrapped layers follow the tangent of a rising crescent.
    for(let j=-6;j<=6;j++){
      const a=j*.21,t=Math.abs(j)/6,r=5.45-3.91*t*t;
      const x=X+16*Math.sin(a),y=7.37+13*Math.cos(a),k="croissant-"+j;
      const roll=-Math.atan2(13*Math.sin(a),16*Math.cos(a));
      b.ball(k,x,y,30,2.64,r,r*.93,j%2?[.94,.518,.14]:crust,{...pastry,roll});
      b.ball(k+"-fold",x,y+.15,30+r*.77,.57,r*.57,r*.19,cream,{...pastry,roll});
    }
    // An open oven faces the doorway across the counter aisle.
    b.part("oven",X,2.9,-16.82,17,5.16,3.08,red,{material:23,wx:.35,wy:.18});
    b.part("oven-mouth",X,2.43,-15.21,12,3.47,.24,ink,iron);
    for(let j=-2;j<=2;j++)b.part("oven-bar-"+j,X,2.45+j*.53,-15.06,10.9,.15,.16,"warm",honey);
    b.light("oven-wash",X,3.6,-14.6,"warm",11,{emission:5.2});
  }
  // Survey in the local coordinates of the original Zun quay. The long
  // walk stays on its old line, even at the willow by the southern bend.
  const QUAY_WALKS=[
    ["bank","运河东岸 · 柳荫步道",7,[[-37,-126],[-37,-107],[-37,-34],[-37,43],[-37,69],[5,97],[25,97],[49,97],[110,97]]],
    ["rise","北城桥头 · 入院坡道",6,[[43,-123.05,.413],[43,-117],[35,-113],[8,-111],[-17,-113],[-37,-107]]],
    ["moon","河畔书房 · 月门穿堂",5.4,[[-37,43],[-12.5,43],[6,43],[25,43],[25,64],[25,97]]]
  ].map(function([id,name,width,line]){
    return {id:"quay-"+id,name:name,type:"walk",width:width,
      points:line.map(([x,z,y])=>[527+x,y||.37,z-1868])};
  });
  function quayLanding(b){
    const stone={material:41,wx:1.42,wy:.76},teak={material:26,wx:.44,wy:1.22};
    const local=route=>route.points.map(([x,y,z])=>[x-527,y-.12,z+1868]);
    const bend=local(QUAY_WALKS[1]);
    // The old paving ended six metres short of the boulevard pavement.
    // Feather the sides down to the surrounding -0.10 m ground.
    const top=[[40,.412,-123.05],[46,.412,-123.05],[46,.369,-116.9],[40,.369,-116.9]];
    b.triangle("bank-entry-a",[top[0],top[3],top[2]],"ivory",stone);
    b.triangle("bank-entry-b",[top[0],top[2],top[1]],"ivory",stone);
    for(const d of [-1,1]){
      const x=43+d*3,a=[x,.412,-123.05],c=[x,.369,-116.9];
      const e=[x+3*d,-.11,-116.9],f=[x+3*d,-.11,-123.05];
      b.triangle("bank-verge-a-"+d,d>0?[a,c,e]:[c,a,e],"leaf",{material:7});
      b.triangle("bank-verge-b-"+d,d>0?[a,e,f]:[e,a,f],"leaf",{material:7});
    }
    walkway(b,"entry-walk",bend.slice(1),6,"ivory");
    walkway(b,"west-porch",[[-37,.25,43],[-12.41,.25,43]],6.4,"warm");
    walkway(b,"south-porch",[[25,.25,63.9],[25,.25,97]],7.8,"warm");
    for(const [k,x,z] of [["north",2,77],["south",46,82]]){
      b.cylinder(k+"-pool",x,.65,z,11.2,.58,5.1,"roof",stone);
      b.cylinder(k+"-mirror",x,.954,z,10.63,.061,4.65,"water",{material:3,solid:false});
      for(const sign of [-1,1]){
        b.ball(k+"-rock-"+sign,x+sign*7.29,1.14,z-.17,1.74,1.21,.83,"stone",{material:7,roll:sign*.29});
        for(let i=0;i<4;i++){
          const u=x+sign*(4+i*.52),h=1.64+i*.35;
          b.beam(k+"-reed-"+sign+"-"+i,[u,.94,z+.46],[u+.35,h,z+.18],.096,"leaf",teak);
        }
      }
    }
  }

  function moonLibrary(b){
    const cedar=[.382,.162,.091],brass=[.78,.464,.148],sage=[.12,.325,.299],milk=[.904,.843,.681];
    const wall={material:41,wx:2.3,wy:1.03},wood={material:26,wx:.19,wy:1.32},metal={material:21};
    const glow={material:6,solid:false,emission:1.26},tile={material:22,wx:.38,wy:.52};
    b.part("reading-pavilion-floor",25,.1825,43,75,.365,42,milk,wall);
    // Project both cheeks of a limestone moon gate onto the original west
    // building line. The cut runs down to the paving, without a box behind it.
    const X=-12.5,cy=4.94,r=6.49,y0=.365,y1=11.43;
    for(const d of [-1,1]){
      const key="moon-"+d;
      let last;
      for(let i=0;i<=16;i++){
        const start=Math.asin((y0-cy)/r),angle=start+(Math.PI*.5-start)*i/16;
        const y=cy+r*Math.sin(angle),z=43+d*r*Math.cos(angle),edge=[X,y,43+21*d],lip=[X,y,z];
        if(last){
          const id=key+"-"+i;
          b.triangle(id+"-wall",[last.edge,edge,lip],milk,wall);
          b.triangle(id+"-b",[last.edge,lip,last.lip],milk,wall);
          b.beam(id+"-rim",last.lip,lip,.58,cedar,wood);
          b.beam(id+"-brass",[X-.285,last.lip[1],last.lip[2]],[X-.285,y,z],.097,brass,metal);
        }
        last={edge,lip};
      }
      for(let i=0;i<6;i++){
        const z=43+d*(10+i*1.59),h=6.13+.92*Math.cos(i*.86);
        b.part(key+"-slat-"+i,X-.132,h/2+.365,z,.3,h,.37,sage,wood);
        b.part(key+"-tip-"+i,X-.132,h+.39,z,.31,.26,.391,brass,metal);
      }
    }
    // A sheltered recess four metres deep keeps the old twelve-metre
    // southern entrance. The side wings are open underneath the eaves.
    for(const side of [-1,1]){
      const key="south-"+side,x=25+24.75*side;
      b.part(key+"-wing",x,4.64,64,25.5,8.55,.5,sage,{material:10,wx:2.55,wy:3.5,trim:cedar});
      b.part(key+"-return",25+12*side,4.64,62,.48,8.55,4.1,cedar,wood);
      b.part(key+"-door",25+9*side,4.64,60,6,8.55,.48,milk,wall);
      for(let j=-4;j<=4;j++){
        const u=x+j*2.65;
        b.part(key+"-fin-"+j,u,4.87,64.47,.18,9,.83,cedar,wood);
      }
      b.part(key+"-sill",x,1.37,64.58,25.32,.25,1.2,brass,metal);
    }
    b.part("reading-pavilion-lintel",25,7.73,60,12,2.39,.5,cedar,wood);
    b.part("name-board",25,7.45,64.83,22.8,2.01,.56,"roof",wood);
    b.text("quay-library-sign","QUAY READING ROOM",25,7.3,65.18,"warm",1.16);
    b.part("north-wall",25,4.64,22,75,8.55,.56,milk,wall);
    b.part("east-wall",62.5,4.64,43,.56,8.55,42,milk,wall);
    b.part("reading-pavilion-roof",31,9.11,43,63.58,.55,42.86,cedar,wood);
    b.part("reading-ceiling",31,8.81,43,62.86,.13,41.36,milk,wall);
    // Recess the ceiling twelve metres behind the high moon opening.
    for(const d of [-1,1])b.beam("board-brace-"+d,[25+d*9,8.91,62.7],[25+d*9,8.03,64.83],.23,brass,metal);
    const xs=[-19,-15,-12.5,-5,7,25,43,55,62.5,65,69];
    const profile=[[-28,1.3],[-24,.46],[-21,.26],[-16,.68],[-11,1.65],[-6,3.07],[0,5.82],
      [6,3.07],[11,1.65],[16,.68],[21,.26],[24,.46],[28,1.3]];
    let last;
    for(const [i,x] of xs.entries()){
      const u=(x-25)/44,base=9.28+(u<0?3.69:2.32)*u*u;
      const row=profile.map(([z,h])=>[x,base+h,43+z]);
      for(let j=1;j<row.length;j++){
        const id="swallow-roof-"+i+"-"+j,p=row[j-1],q=row[j];
        if(last){
          const a=last[j-1],c=last[j];
          b.triangle(id,[a,c,q],j%2?sage:[.095,.242,.242],tile);
          b.triangle(id+"-b",[a,q,p],j%2?sage:[.095,.242,.242],tile);
          if(j===1||j===7||j===12){
            const t=+(j===12);
            b.beam(id+"-lip",last[j-1+t],row[j-1+t],.32,brass,metal);
          }
          if(j===2||j===11){
            const v=j===2?2:10,m=last[v],n=row[v],lo=(x,z)=>[x,8.94,z];
            if(x>-12.5&&x<=62.5){
              b.triangle(id+"-band",[lo(m[0],m[2]),m,n],cedar,wood);
              b.triangle(id+"-band-b",[lo(m[0],m[2]),n,lo(n[0],n[2])],cedar,wood);
            }
          }
        }
        if(i===0||i===xs.length-1||i===2||i===8)b.beam(id+"-rib",p,q,.36,brass,metal);
        if((i===2||i===8)&&j>2&&j<=10){
          const h=i===2?y1:8.88;
          b.triangle(id+"-gable",[[x,h,p[2]],p,q],milk,wall);
          b.triangle(id+"-gable-b",[[x,h,p[2]],q,[x,h,q[2]]],milk,wall);
        }
      }
      last=row;
    }
    // Tie the two western posts to the lifted roof outside the ceiling.
    b.part("moon-tie",-10,8.95,43,.62,.51,38.5,cedar,wood);
    for(const z of [25,61])b.beam("moon-rafter-"+z,[-10,9.1,z],[-12.5,12.3,z],.4,cedar,wood);
    for(const x of [-10,8,42,60]){
      for(const z of [25,61]){
        const k="lantern-"+x+"-"+z;
        b.cylinder(k+"-post",x,4.59,z,.33,8.47,.33,cedar,wood);
        b.beam(k+"-arm",[x,6.33,z],[x,8.8,z+(z<43?5:-5)],.36,sage,wood);
        const v=z+(z<43?3.5:-3.5);
        b.beam(k+"-chain",[x,8.85,v],[x,6.75,v],.065,brass,metal);
        b.ball(k,x,6.39,v,.7,.94,.7,[1,.682,.288],glow);
        b.cylinder(k+"-base",x,5.51,v,.39,.12,.39,brass,metal);
      }
    }
    b.light("moon-wash",1,6.31,43,"warm",19,{emission:7.1});
    b.light("desk-wash",40,6.72,39,"warm",20,{emission:6.8});
    // The cords and silk ribs enclose the light source, including from
    // the far end of the reading hall where a bare lamp reads as a cube.
    for(const [k,x,y,z] of [["moon",1,6.31,43],["desk",40,6.72,39]]){
      const key="silk-"+k;
      b.beam(key+"-cord",[x,8.79,z],[x,y+.84,z],.071,brass,metal);
      b.ball(key,x,y,z,.86,.96,.86,[1,.69,.316],glow);
      for(const sign of [-1,1])b.cylinder(key+"-band-"+sign,x,y+sign*.82,z,.5,.18,.5,cedar,metal);
      b.beam(key+"-tail",[x,y-.87,z],[x,y-1.32,z],.12,"red",wood);
    }
    // A school of inlaid fish crosses the lime plaster above the reed screen.
    for(const [i,[z,y,h,dir]] of [[28,9.1,1.45,1],[34,10.7,.8,1],[24.9,7.77,.66,1],
      [55.8,8.41,1.16,-1],[60.2,10.44,.77,-1]].entries()){
      const k="inlay-"+i;
      b.ball(k,X-.04,y,z,.16,.54*h,1.49*h,i%2?sage:brass,{...metal,solid:false});
      b.triangle(k+"-tail",[[X-.12,y,z-dir*h],[X-.12,y+h*.71,z-dir*2.16*h],
        [X-.12,y-h*.69,z-dir*2.16*h]],cedar,{...wood,solid:false});
      b.ball(k+"-eye",X-.187,y+.096*h,z+.82*dir*h,.072,.097*h,.097*h,"warm",glow);
    }
    quayShelves(b,wood,metal,glow);
  }

  function quayShelves(b,wood,metal,glow){
    const colors=["red","teal","ivory","blue","gold","leaf"],walnut=[.283,.142,.081];
    for(const [j,x] of [0,16,32,48].entries()){
      const id="stacks-"+j;
      b.part(id+"-back",x,2.42,22.51,14.6,4.11,.36,walnut,wood);
      for(const dx of [-7.19,0,7.19])b.part(id+"-end-"+dx,x+dx,2.42,23,.21,4.11,1.23,"gold",wood);
      for(let i=0;i<=4;i++){
        const row=id+"-"+i,y=.48+.982*i;
        b.part(row,x,y,23,14.56,.122,1.25,walnut,wood);
        if(i===4)continue;
        for(let g=0;g<8;g++){
          const h=.48+.31*Math.abs(Math.cos(i+g*7.8+j*2));
          b.part(row+"-binding-"+g,x+(g-3.5)*1.78,y+.06+h/2,23.07,1.55,h,.63,
            colors[(3*j+2*i+g)%6],{material:5,glyph:"|",wx:.19,wy:.81,solid:false});
        }
      }
    }
    for(const [i,[x,z]] of [[0,33],[3,53],[40,35],[48,53]].entries()){
      const id="study-"+i;
      b.part(id,x,1.14,z,9.6,.15,1.66,walnut,wood);
      for(const d of [-1,1]){
        b.part(id+"-foot-"+d,x+4.15*d,.725,z,.25,.72,1.42,"teal",metal);
        bench(b,id+"-seat-"+d,x+2.42*d,z+1.72,Math.PI,"warm",.365);
        b.part(id+"-atlas-"+d,x+2.42*d,1.267,z+.12,.86,.10,.56,"ivory",wood);
        b.part(id+"-ribbon-"+d,x+2.48*d,1.323,z+.20,.055,.014,.63,"red",wood);
      }
      b.cylinder(id+"-stem",x,1.61,z,.053,.81,.053,"gold",metal);
      b.ball(id+"-shade",x,2,z,.54,.26,.31,"teal",metal);
      b.cylinder(id+"-bulb",x,1.86,z,.48,.066,.29,"warm",glow);
    }
  }

  function connectedDistricts(b){
    site(b,"culture-quay-market","北岸文化街 · 码头市集",730,461,"靠近花城大桥和运河口的滨水街坊，临水市集和街角住宅与北岸步道相接",function(b){
      paving(b,"quayside-block",0,6,292,226,"stone");
      volume(b,"west-loft-homes",-106,-45,61,92,.36,48,"brick");
      volume(b,"west-upper-terrace",-111,-53,43,63,48.36,12,"ivory");
      volume(b,"east-corner-residence",92,-52,75,93,.36,72,"glass");
      b.loft("east-cutback-top",[
        {y:72.36,points:[[61,-93],[123,-93],[123,-11],[61,-11]]},
        {y:85,points:[[69,-83],[117,-83],[112,-28],[75,-19]]}
      ],"silver");
      volume(b,"north-reading-wing",-5,-82,104,44,.36,17,"ivory");
      shell(b,"waterside-market",0,39,117,62,11.4,19);
      pitchedRoof(b,"market-roof",0,39,125,70,12.4,7.8,"teal");
      storefront(b,"west-cafe",-106,2,53,"QUAY CAFE","gold");
      b.text("market-title","QUAY MARKET",0,8.8,70,"warm",2.0);
      balconies(b,"west-terraces",-106,1,6.8,[-19,0,19],[9,20,31,42],1);
      balconies(b,"east-terraces",92,-5.5,7.2,[-24,0,24],[10,23,36,49,62],1);
      roofService(b,"east-roof",86,-45,85.05,[8,10]);
      walkway(b,"market-to-quay",[[0,.25,71],[0,.25,135],[0,.25,191]],10,"ivory");
      walkway(b,"east-street-link",[[73,.25,93],[112,.25,93],[154,.25,93]],8,"ivory");
      walkway(b,"quay-boardwalk",[[-154,.25,156],[-72,.25,156],[65,.25,156],[130,.25,156]],8,"silver");
      plant(b,"west-plaza-tree",-70,107,12,5.1,4.5,.5);plant(b,"east-plaza-tree",54,123,11.1,5.3,4.9,-.6);
      bench(b,"view-seat-west",-33,163,Math.PI);bench(b,"view-seat-east",39,162,Math.PI);bin(b,"quay-bin",50,166);
    },"culture");
    site(b,"west-terminal-frontage","西城终点站 · 工坊前街",-2230,-1942,"车站接驳路南口的修造工坊、通勤住居和街角餐馆，朝北城大道留出连续前庭",function(b){
      paving(b,"station-frontage",0,0,434,103);
      volume(b,"west-workshop",-145,-10,99,61,.36,15,"brick");
      pitchedRoof(b,"workshop-roof",-145,-10,103,65,15.76,7,"roof");
      volume(b,"tool-library",-50,4,62,42,.36,11,"ivory");
      volume(b,"east-homes",115,-8,97,67,.36,45,"silver");
      volume(b,"east-home-setback",128,-17,65,43,45.36,12,"blue");
      balconies(b,"station-balconies",115,25.5,7.1,[-31,0,31],[8,18,28,38],1);
      storefront(b,"repair-shop",-145,21,71,"RAIL WORKSHOP","teal");
      storefront(b,"reading-room",-50,26,51,"TOOL LIBRARY","gold");
      roofService(b,"homes-plant",128,-17,57.5,[8,8]);
      walkway(b,"station-crossing-path",[[0,.25,-50],[0,.25,49],[53,.25,49],[107,.25,49]],7,"ivory");
      plant(b,"yard-elm",29,21,10.9,4.7,5,.4);bench(b,"yard-seat",47,23,0);
      b.part("cycle-shelter",16,3.1,1,13,.25,8,"gold");
      [-5,5].forEach(function(x,i){b.part("shelter-pier-"+i,16+x,1.65,1,.22,2.7,.25,"silver");});
    });
    site(b,"zun-canal-quay","中国尊西侧 · 河畔书房",527,-1868,"从运河桥头沿柳荫入月门，穿过灯下阅览桌和四排书架，从旧南门走回尊塔广场",function(b){
      paving(b,"west-bank-court",20,-8,122,218);
      volume(b,"north-quay-homes",18,-59,48,77,.36,48,"ivory");
      volume(b,"home-setback",21,-65,30,52,48.36,13,"teal");
      quayLanding(b);moonLibrary(b);
      balconies(b,"quay-front",18,-20.5,6.3,[-14,14],[10,20,30,40],1);
      roofService(b,"north-roof",21,-65,61.45,[7,8]);
      walkway(b,"bank-walk",[[-37,.25,-126],[-37,.25,-34],[-37,.25,69],[5,.25,97],[49,.25,97],[110,.25,97]],7,"silver");
      plant(b,"north-willow",-22,-46,10.8,5,5.6,.8);
      plant(b,"south-willow",-12,79,9.2,5,4.8,.3);bench(b,"quay-seat",-23,71,Math.PI/2);
    });
    site(b,"port-repair-yard","东港修造街 · 两座车间",2070,-1348,"修造街北侧的锯齿车间、装配雨棚和轮班入口，场地连通物流干道",function(b){
      paving(b,"repair-court",0,8,530,245,"stone");
      shell(b,"western-machine-hall",-178,0,101,133,21,24);
      pitchedRoof(b,"machine-gable",-178,0,109,141,21.95,12,"roof");
      volume(b,"east-assembly",92,-34,176,115,.36,24,"brick",{wx:8,wy:5});
      b.part("assembly-monitor",91,26,-37,148,4.2,21,"glass",{material:1,wx:5,wy:4});
      volume(b,"dispatch-office",203,71,52,69,.36,38,"silver");
      storefront(b,"dispatch-entry",203,106,42,"DISPATCH","gold");
      b.part("loading-canopy",92,8,41,139,.55,37,"gold");
      [-58,0,57].forEach(function(x,i){b.part("loading-column-"+i,92+x,4.1,57,.5,7.8,.5,"silver");});
      b.part("shift-gate",-84,3.9,119,22,.6,5,"blue");
      [-93,-75].forEach(function(x,i){b.part("gatepost-"+i,x,2.02,119,.8,3.88,.8,"ivory");});
      walkway(b,"shift-route",[[-84,.25,145],[-84,.25,67],[-121,.25,67]],8,"ivory");
      b.text("workshop-title","EAST DOCK WORKS",-178,14,67,"warm",2.2);
    });
    site(b,"port-shift-market","东港修造街 · 轮班市集",2042,-1013,"市集、工人宿舍和便民服务围绕公交与两条装卸街，有开放庭院和完整的临街门面",function(b){
      paving(b,"shift-square",0,0,506,285);
      volume(b,"west-shift-housing",-175,12,87,187,.36,49,"ivory");
      volume(b,"west-wing",-110,54,43,103,.36,29,"brick");
      volume(b,"east-hostel",152,-34,91,158,.36,68,"silver");
      volume(b,"east-hostel-setback",161,-53,67,108,68.36,15,"teal");
      shell(b,"shift-market",3,82,130,74,10,17);pitchedRoof(b,"market-roof",3,82,138,82,10.96,6,"gold");
      balconies(b,"hostel-front",152,45,7,[-29,0,29],[9,21,33,45,57,66],1);
      b.text("market-title","SHIFT MARKET",3,7.6,119,"warm",1.8);
      storefront(b,"corner-dining",-175,106,69,"DOCK KITCHEN","teal");
      roofService(b,"hostel-roof",161,-53,83.5,[8,9]);roofPlant(b,"west-roof-garden",-175,-18,49.5,41,99);
      walkway(b,"north-alley",[[15,.25,-163],[15,.25,-56],[35,.25,15]],9);
      walkway(b,"south-market-entry",[[3,.25,118],[3,.25,138]],7);
      plant(b,"market-shade",38,20,11.4,5.7,4.9,-.5);bench(b,"market-seat",49,20,0);
    });
    site(b,"port-riverfront","东港滨江 · 街市与船坞住居",2055,433,"沿江市场、维修铺和三段高低街屋由滨江社区路接入主港区，南门直通岸边",function(b){
      paving(b,"riverfront-block",0,-2,529,322);
      volume(b,"west-homes",-183,-60,83,155,.36,59,"stone");
      volume(b,"west-homes-step",-194,-82,50,96,59.36,12,"glass");
      volume(b,"east-home",163,-60,104,122,.36,73,"silver");
      volume(b,"east-low-wing",175,34,118,58,.36,18,"brick");
      shell(b,"fish-market",-23,-92,137,81,11,18);
      pitchedRoof(b,"fish-market-roof",-23,-92,149,89,11.95,7,"teal");
      volume(b,"boat-service",-76,69,109,71,.36,13,"ivory");
      storefront(b,"boat-tools",-76,106,67,"BOAT SUPPLY","gold");
      b.text("market-title","RIVERSIDE MARKET",-23,8.3,-51,"warm",2.4);
      balconies(b,"river-home-front",163,1,7.2,[-34,0,34],[9,22,35,48,61,71],1);
      roofService(b,"west-roof",-194,-82,71.42,[9,8]);roofPlant(b,"workshop-roof-garden",-76,62,13.51,63,42);
      walkway(b,"river-link",[[79,.25,-164],[79,.25,43],[62,.25,116],[62,.25,219]],10,"ivory");
      plant(b,"riverside-plane",9,86,13,6.3,5.6,.7);bench(b,"water-seat",23,105,0);bin(b,"water-bin",33,102);
    });
    site(b,"rain-riverfront","雨巷滨江 · 河灯街坊",0,524,"旧城主街尽头的码头餐饮、独立社区商铺与通水绿廊组成紧凑入口街景",function(b){
      paving(b,"west-court",-123,0,182,152);paving(b,"east-court",124,7,181,173);
      volume(b,"west-guesthouse",-92,-35,92,65,.36,43,"brick");
      volume(b,"guesthouse-top",-109,-46,55,44,43.36,12,"ivory");
      volume(b,"west-dining",-140,51,86,31,.36,10,"ivory");
      pitchedRoof(b,"dining-roof",-140,51,91,36,10.75,5,"roof");
      volume(b,"east-homes",112,-25,113,86,.36,53,"teal");
      volume(b,"east-home-terrace",135,-33,61,58,53.36,16,"silver");
      storefront(b,"west-cafe",-140,67,58,"RIVER TEA","gold");
      storefront(b,"east-market",112,20,80,"LANE MARKET","teal");
      balconies(b,"west-front",-92,-2.5,6.5,[-28,0,28],[9,19,29,39],1);
      roofService(b,"east-roof",137,-40,69.5,[8,8]);
      walkway(b,"south-approach",[[0,.25,85],[0,.25,127]],12,"silver");
      walkway(b,"east-quay-link",[[32,.25,9],[32,.25,115],[156,.25,115],[156,.25,128]],7,"ivory");
      plant(b,"street-camphor",34,54,10.7,5.3,5.1,.4);bench(b,"east-forecourt-seat",60,41,0);
    });
  }
  function author(b){flower(b);financial(b);oldtown(b);civic(b);culture(b);parks(b);harbor(b);airport(b);infill(b);fabric(b);connectedDistricts(b);}
  return Object.freeze({MARSH_WALKS:marshPaths.concat(SNAIL_TRAIL),TIDE_PATH:TIDE_PATH,REED_WALKS:REED_WALKS,SPRING_WALKS:SPRING_WALKS,QUAY_WALKS:QUAY_WALKS,author:author,authorBlock:authorBlock,WEATHER_STUDIO:WEATHER_STUDIO,RELAY:RELAY,WAIT_HALL:WAIT_HALL,PORT_QUAY:PORT_QUAY,MART_START:MART.SPAWN,MART_MARK:MART.MARK,MART_WALK:MART.STREET,VENDING_MARK:Vending.MARK});
});
