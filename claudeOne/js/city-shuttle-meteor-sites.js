/* Surveyed landing sites with removable architecture and a shared collision frame. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-alley.js"):root.CityShuttleAlley);
  if(node)module.exports=api;
  if(root)root.CityShuttleMeteorSites=api;
})(typeof window!=="undefined"?window:globalThis,function(Alley){
  "use strict";
  var PI=Math.PI;
  var CONCRETE=[.422,.432,.396],BRICK=[.472,.343,.277],STEEL=[.278,.345,.327],
    PALE=[.62,.625,.566],TEAL=[.330,.472,.447],SEAM=[.224,.272,.257],
    ROAD=[.127,.143,.150],ROAD_BASE=[.224,.228,.213],BARK=[.344,.264,.187],WOOD=[.612,.434,.268],
    CHAR=[.104,.124,.114],GLAZING=[.244,.394,.425],LINE=[.678,.562,.332];
  var STONE={material:24,wx:1.35,wy:.97},METAL={material:21,wx:.38,wy:.27},
    RIBBED={material:22,wx:.23,wy:.18},TILES={material:23,wx:.49,wy:.17},
    WILD_GROUND={material:7,wx:2.3,wy:2.4};
  function pose(x,y,z,yaw){return {x:x,y:y,z:z,yaw:yaw};}
  function stop(id,z,yaw){return {id:id,pose:pose(-520,.271,z,yaw),halfWidth:1.72,halfLength:3.2};}
  function barrier(x,y,z,yaw,width){return {...pose(x,y,z,yaw),width:width};}
  function site(id,name,kind,center,radius,spawn,guard,work,cordon,hazards,handoff,entry){
    return Object.freeze({id:id,name:name,kind:kind,x:center[0],y:center[1],z:center[2],radius:radius,
      spawn:Object.freeze({...spawn,id:id,name:name,pitch:.20}),guard:guard,work:work,cordon:cordon,hazards:hazards||[],
      handoff:handoff,entry:Object.freeze(entry)});
  }
  var WORKSHOP=site("meteor-port-workshop","东港修造街 · 焊接工棚","building",[2000.55,.410,-1170.7],5.3,
    pose(1994.9,.41,-1176.3,2.35),
    {...pose(1997.6,.41,-1175,-.83),path:[[1991.5,.41,-1176.4],[1995.35,.41,-1176.0],[1997.6,.41,-1175]]},
    pose(2000.5,.41,-1173.25,PI),
    [barrier(1996.2,.41,-1172.9,0,2.3),barrier(2004.95,.41,-1173.20,0,2.1)],null,
    pose(1998.85,.41,-1172.4,1.12),{yaw:149*PI/180,altitude:790,descent:1.55});
  var SCIENCE=site("meteor-science-road","科创生活横街 · 车道落点","road",[-520,.271,-1048.15],5.1,
    pose(-531.4,.41,-1062,2.47),
    {...pose(-523.7,.47,-1059,-1.83),path:[[-531.0,.41,-1062],[-526.8,.41,-1061.20],[-523.7,.47,-1059]]},
    pose(-520,.271,-1052.4,PI),
    [barrier(-527.4,.271,-1053,PI/2,3.3),barrier(-527.4,.271,-1047,PI/2,3.3),
      barrier(-512.2,.271,-1053,PI/2,3.3),barrier(-512.2,.271,-1047,PI/2,3.3)],
    [stop("meteor-science-westbound",-1053,-PI/2),stop("meteor-science-eastbound",-1047,PI/2)],
    pose(-522.55,.271,-1051.15,1.22),{yaw:122*PI/180,altitude:1360,descent:1.50});
  var WOODLAND=site("meteor-camphor-clearing","山海绿廊 · 樟林便道","wild",[-2277.5,.09,-590.1],4.7,
    pose(-2264.2,.09,-590.6,-PI/2),
    {...pose(-2270,.09,-592.55,1.82),path:[[-2263.75,.09,-592.1],[-2267.7,.09,-592.33],[-2270,.09,-592.55]]},
    pose(-2274,.09,-590.28,-PI/2),
    [barrier(-2270.3,.09,-588.65,PI/2,2.2),barrier(-2274.2,.09,-594.6,0,2.0)],null,
    pose(-2273.11,.09,-588.97,-1.8),{yaw:-80*PI/180,altitude:790,descent:1.55});
  var SITES=Object.freeze([WORKSHOP,SCIENCE,WOODLAND]),SPAWNS=Object.freeze(SITES.map(function(entry){return entry.spawn;}));

  function threshold(b){
    b.part("shop-apron",0,.142,-2.29,15.40,.536,7.52,CONCRETE,STONE);
    b.part("yard-pad",0,.141,6.12,15.32,.538,9.45,CONCRETE,STONE);
    b.beam("apron-drain-west",[-6.7,.409,-5.3],[-1.35,.409,-5.3],.09,SEAM,{...METAL,solid:false});
    b.beam("apron-drain-east",[1.42,.409,-5.3],[6.8,.409,-5.3],.09,SEAM,{...METAL,solid:false});
    for(var i=0;i<7;i++){
      var x=-5.89+i*1.87;
      b.part("apron-joint-"+i,x,.412,-2.76,.014,.009,4.80,SEAM,{...STONE,solid:false});
    }
  }
  function workshop(b){
    threshold(b);
    var roof=[.206,.252,.249],white=[.703,.699,.629];
    b.part("old-brick-office-west",-5.38,2.0,6.12,3.45,3.18,9.35,BRICK,TILES);
    b.part("brick-core-east",5.71,2.40,6.12,2.43,3.98,9.35,BRICK,TILES);
    b.part("rear-wall",.16,2.30,10.55,13.5,3.76,.38,BRICK,TILES);
    b.part("office-paint-dip",-5.38,1.04,1.394,3.43,1.23,.038,TEAL,{...RIBBED,solid:false});
    b.part("east-paint-dip",5.71,1.04,1.394,2.40,1.23,.038,TEAL,{...RIBBED,solid:false});
    b.part("inspection-frame",-5.58,2.41,1.386,1.77,.91,.083,SEAM,METAL);
    b.part("high-window-frame",5.72,2.69,1.386,1.44,1.33,.086,SEAM,METAL);
    for(var side of [-1,1]){
      b.part("bay-upright-"+side,side*3.43,1.78,1.54,.38,2.77,.44,CONCRETE,STONE);
      b.part("bay-track-"+side,side*3.17,1.71,1.414,.133,2.63,.105,STEEL,METAL);
      var edge=side*7.13;
      b.beam("roof-gutter-"+side,[edge,4.32,1.16],[edge,4.22,10.95],.113,STEEL,METAL);
      b.beam("rain-drop-"+side,[edge,4.31,1.28],[edge,.53,1.29],.101,TEAL,METAL);
      b.part("forklift-post-"+side,side*3.80,.80,1.02,.19,.78,.21,STEEL,METAL);
      b.part("forklift-post-band-"+side,side*3.80,.99,1.02,.205,.052,.225,[.79,.622,.365],{...METAL,solid:false});
      var cut=side*2.78,corners=[[cut,4.84,1.0],[edge,4.31,1.0],[edge,4.23,11.12],[cut,4.77,11.12]];
      b.triangle("roof-a-"+side,[corners[0],corners[1],corners[2]],roof,RIBBED);
      b.triangle("roof-b-"+side,[corners[0],corners[2],corners[3]],roof,RIBBED);
      b.triangle("gable-end-"+side,[[cut,4.74,1.28],[edge,4.26,1.28],[cut,4.26,1.28]],BRICK,TILES);
    }
    b.part("bay-address-back",3.79,2.91,1.256,.334,.273,.053,TEAL,{...METAL,solid:false});
    b.text("bay-address","03",3.79,2.93,1.216,white,.08,{yaw:PI});
    b.part("workshop-tool-cart",5.03,.67,.12,.65,.50,.49,STEEL,METAL);
    b.part("cart-shelf",5.03,.948,.11,.72,.053,.57,TEAL,RIBBED);
    b.beam("cart-push-handle",[5.31,.92,-.06],[5.48,1.14,.32],.033,PALE,METAL);
    b.part("truck-stop-wear",4.13,.416,-.69,2.09,.014,.075,[.547,.428,.21],{...STONE,solid:false});
    for(var i=0;i<3;i++){
      var x=4.2-i*.17;
      b.part("stack-timber-"+i,x,.45+i*.122,2.40,.24,.115,1.48,BARK,{material:26,wx:.26,wy:.29});
    }
  }

  function workshopCanopy(b,severity,fire){
    var damage=Math.max(0,(severity-.32)/.68),roof=[.206,.252,.249],stain=fire?[.121,.114,.100]:[.170,.210,.203];
    var spans=[1,2.57,4.69,7.90,11.12],support=[.314,.369,.347];
    for(var side of [-1,1]){
      var x=side*2.78;
      function lip(z){return [x,4.84-(z-1)*.007,z];}
      function ridge(z){return [0,5.18-(z-1)*.007,z];}
      for(var i=1;i<spans.length;i++){
        var start=spans[i-1],end=spans[i],a=lip(start),c=lip(end),head=ridge(start),tail=ridge(end);
        var torn=damage>.12+(i-1)*.23+(side===1?.09:0);
        if(torn){
          head=[side*(.38+.47*damage+i*.17),4.67-damage*(.37+.13*i),start+(side+1)*.27];
          tail=[side*(1.56-.36*damage),4.87+damage*.62,end+.16];
          var buckle=[side*(1.89+damage*.19),4.54-damage*.34,start+(end-start)*.28];
          b.triangle("roof-rolled-back-"+side+"-"+i,[head,buckle,tail],stain,{...RIBBED,solid:false});
          b.triangle("roof-perforated-edge-"+side+"-"+i,[a,buckle,head],roof,{...RIBBED,solid:false});
          b.triangle("roof-peel-"+side+"-"+i,[a,c,tail],roof,{...RIBBED,solid:false});
          b.beam("peel-shear-"+side+"-"+i,buckle,tail,.041,PALE,{...METAL,solid:false});
          var truss=[side*(.29+damage*.47),3.29+damage*.44,end+.62];
          b.beam("bowed-rafter-"+side+"-"+i,a,truss,.108,support,{...METAL,solid:false});
          b.beam("dangling-roof-tie-"+side+"-"+i,truss,tail,.049,SEAM,{...METAL,solid:false});
        }else{
          b.triangle("roof-center-a-"+side+"-"+i,[head,a,c],roof,RIBBED);
          b.triangle("roof-center-b-"+side+"-"+i,[head,c,tail],roof,RIBBED);
          if(side<0)b.beam("center-ridge-"+i,head,tail,.159,TEAL,METAL);
        }
      }
      var inner=damage>.40?[side*(1.38+damage*.27),4.56-damage*.18,1.12-damage*.39]:[0,5.05,1.28];
      var joint=[side*2.78,4.26,1.28];
      b.triangle("gable-center-"+side,[inner,[side*2.78,4.74,1.28],joint],damage>.28?stain:BRICK,TILES);
      b.triangle("gable-lower-"+side,[inner,joint,[damage>.62?side*1.05:0,4.26,1.28]],BRICK,TILES);
      if(damage>.40){
        var footing=[side*3.59,3.20,1.33],mid=[side*1.47,3.18-damage*.45,1.21-damage*.35];
        var tip=[side*.64,2.58-damage*.51,.97-damage*.44];
        b.part("transom-end-"+side,side*2.34,3.72,1.40,2.11,1.05,.38,BRICK,TILES);
        b.beam("buckled-lintel-out-"+side,footing,mid,.184,TEAL,METAL);
        b.beam("buckled-lintel-in-"+side,mid,tip,.155,stain,METAL);
        b.triangle("rough-transom-edge-"+side,[[side*1.30,4.26,1.21],mid,tip],BRICK,{...TILES,solid:false});
      }
    }
    if(damage<=.40){
      b.part("bay-transom",.04,3.72,1.40,6.72,1.05,.38,BRICK,TILES);
      b.beam("lintel",[-3.59,3.20,1.33],[3.65,3.20,1.33],.184,TEAL,METAL);
    }
    if(damage>.54){
      for(var i=0;i<5;i++){
        var side=i%2?-1:1,z=2.15+i*.96,x=side*(3.22+(i%3)*.35);
        var color=i%2===0?roof:stain;
        b.part("collapsed-corrugated-sheet-"+i,x,.52+(i%3)*.16,z,1.31+i*.13,.065,1.09+damage*.66,color,
          {...RIBBED,solid:false,pitch:(side*.19-.085)*i,roll:side*(.23+.47*damage),yaw:i*.36});
        b.beam("collapsed-sheet-crease-"+i,[x-.37,.73,z-.52],[x+.26,.46,z+.79],.051,PALE,
          {...METAL,solid:false});
      }
    }
  }

  function fence(b){
    for(var k=0;k<3;k++){
      var x=5.12+k*1.36,z=1.76+k*.064;
      b.beam("old-fence-post-"+k,[x,.10,z],[x+.065,.84,z+.03],.103,BARK,{material:26});
      if(k)b.beam("old-fence-rail-"+k,[x-1.36,.675,z-.07],[x,.677,z],.084,WOOD,{material:26});
    }
  }
  function woods(b){
    var points=[[-2.1,-1.95],[.37,-1.48],[4.44,-.24],[8.3,-.28],[11.3,-1.12],[15.1,-1.22]];
    for(var i=1;i<points.length;i++){
      var [x,z]=points[i-1],[a,c]=points[i],width=.86+i*.016;
      b.triangle("forest-track-a-"+i,[[x,.106,z-width],[a,.106,c+width],[a,.106,c-width]],CONCRETE,{...WILD_GROUND,solid:false});
      b.triangle("forest-track-b-"+i,[[x,.106,z-width],[x,.105,z+width],[a,.106,c+width]],CONCRETE,{...WILD_GROUND,solid:false});
    }
    b.beam("walkway-marker",[10.94,.09,1.97],[11,1.25,2.01],.118,BARK,{material:26});
    b.part("walkway-plate",11,1.10,1.93,.39,.27,.067,TEAL,METAL);
    b.text("walkway-number","7",11,1.095,1.872,PALE,.075,{yaw:PI});
  }

  function author(b){
    b.site(WORKSHOP.id,WORKSHOP.name,WORKSHOP.x,WORKSHOP.z,"旧砖工棚以铺面接回修造街，独立卷闸可替换为坠落后的破口。",function(){workshop(b);});
    b.site(WOODLAND.id,WOODLAND.name,WOODLAND.x,WOODLAND.z,"硬土便道穿过矮木桩和樟树之间，连接绿廊东边的木桥小路。",function(){woods(b);});
  }

  function tree(b){
    b.tree("standing-camphor",-3.45,-1.19,[[0,0,0,-.13,3.76,.06,.26],[-.12,2.19,.05,.65,4.00,-.49,.126],
      [-.13,2.41,.1,-1.13,4.61,.16,.114],[-.09,2.82,.08,.63,4.88,.77,.105]],
    [[-.21,4.39,.06,1.68,1.20,1.49],[-1.14,4.63,.27,1.26,1.16,1.35],[.62,4.68,.73,1.32,1.15,1.36]],
    [.304,.456,.269],WOODLAND.y);
  }
  function outerCamphor(b,index,x,z){
    var height=3.05+index*.89,spread=1.0+index*.24;
    b.tree("outer-camphor-"+index,x,z,[[0,0,0,.12,height,.15,.21+index*.06],[-.03,height*.48,.07,-.62,height*.85,.63,.09],
      [.06,height*.63,.11,.89,height*1.03,-.21,.10]],[[.16,height,.12,spread,1.01,spread*1.08],
      [-.74,height*.94,.43,spread*.74,.75,spread],[.68,height*1.12,-.24,spread*.76,.81,spread*.73]],
    [.24+index*.026,.386+index*.028,.22],WOODLAND.y);
  }
  function pane(b,id,x,y,w,h,broken,fire){
    var z=1.334;
    if(!broken){
      b.glass(id+"-glass",x,y,z,w,h,.044,GLAZING,{solid:false});
      for(var i=1;i<4;i++)b.part(id+"-mullion-"+i,x+w*(i/4-.5),y,1.292,.028,h,.026,PALE,{...METAL,solid:false});
      return;
    }
    b.part(id+"-exposed-interior",x,y,z-.002,w,h,.048,fire?[.07,.071,.07]:[.103,.154,.161],
      {...METAL,solid:false});
    for(var i=0;i<3;i++){
      var bottom=x+w*(i/3-.5),upper=bottom+w*.30;
      b.triangle(id+"-pane-remnant-"+i,[[bottom,y-h*.49,z-.038],[upper,y-h*.49,z-.038],
        [bottom+w*.13,y+h*(i===1?-.26:.138),z-.048]],GLAZING,{...METAL,material:1,solid:false,emission:.17});
      if(i%2===0)b.triangle(id+"-upper-glass-"+i,[[bottom,y+h*.49,z-.04],[bottom+w*.10,y+h*.11,z-.05],
        [upper,y+h*.49,z-.04]],GLAZING,{...METAL,material:1,solid:false,emission:.12});
    }
    for(var side of [-1,1])
      b.beam(id+"-bent-bar-"+side,[x+side*w*.28,y-h*.48,1.283],[x+side*w*.19,y+(side>0?.08:.24),1.039],
        .031,PALE,{...METAL,solid:false});
    for(var i=0;i<9;i++){
      var hx=x+(i%5-2)*w*.15+.16*Math.sin(i*11),hz=1.16-i*.105,a=.086+i%3*.032,h=.414+i%3*.009;
      b.triangle(id+"-glass-shard-"+i,[[hx-a,h,hz],[hx+.035,h+.019,hz-.056],[hx+a,h+.015,hz+.108]],
        i%3===0?PALE:GLAZING,{...METAL,solid:false});
    }
  }
  function workshopFittings(b,severity,fire){
    pane(b,"inspection",-5.58,2.41,1.60,.73,severity>.47,fire);
    pane(b,"office-east",5.72,2.69,1.25,1.14,severity>.70,fire);
    var shift=severity>.39?severity:0,index=Alley?.SIGNS.findIndex(function(entry){return entry[0]==="東港焊接";});
    if(index>=0){
      if(!shift)Alley.chineseSign(b,"workshop-plate",-1.90,3.98,1.123,2.92,.46,PI,index,STEEL,false);
      else {
        var roll=-shift*.38,x=-1.88-shift*.07,y=3.95-shift*.37,z=1.06-shift*.20,angle=PI+shift*.27;
        b.part("plate-loose-box",x,y,z,3,.54,.15,STEEL,{yaw:angle,roll:roll,...METAL,solid:false});
        b.part("plate-loose-name",x+Math.sin(angle)*.09,y,z+Math.cos(angle)*.09,2.92,.46,.028,STEEL,
          {yaw:angle,roll:roll,material:20,detail:index,emission:.12,solid:false});
        b.beam("plate-twisted-fixing",[-3.22,4.19,1.22],[-3.17,4.06,1.04],.040,PALE,{...METAL,solid:false});
      }
    }
    var sag=shift*.70;
    for(var i=1;i<=6;i++){
      var a=(i-1)/6,bend=i/6;
      function cable(t){return [-2.90+6.11*t,3.38-.30*t-sag*Math.sin(PI*t),1.11-shift*.23*Math.sin(PI*t)];}
      b.beam("exposed-header-cable-"+i,cable(a),cable(bend),.028,SEAM,{...METAL,solid:false});
    }
    if(shift){
      var loose=[.78,2.89-sag*.72,.82];
      b.beam("lamp-drop-wire",[.40,3.26,1.10],loose,.019,SEAM,{...METAL,solid:false});
      b.part("lamp-hanging-back",loose[0],loose[1],loose[2],.455,.083,.11,STEEL,
        {...METAL,yaw:.30,roll:-.61,pitch:-.25,solid:false});
    }else b.part("bay-lamp",.38,3.21,1.041,.45,.075,.098,[.80,.723,.488],{material:6,emission:.55,solid:false});
  }
  function recoveryPost(b,id,x,z,tilt){
    var y=SCIENCE.y,head=[x+tilt*.36,y+1.12-.98*tilt,z+tilt*.91];
    b.cylinder(id+"-shoe",x,y+.046,z,.124,.090,.118,STEEL,{...METAL,solid:false});
    b.beam(id+"-post",[x,y+.078,z],head,.055,STEEL,{...METAL,solid:false});
    b.part(id+"-sign",head[0],head[1],head[2],.32,.44,.056,PALE,
      {...METAL,yaw:-.14+tilt*.46,roll:-tilt*.48,pitch:tilt*1.36,solid:false});
    b.part(id+"-reflector",head[0],head[1],head[2]+.035,.26,.086,.028,LINE,
      {material:6,emission:.11,solid:false,yaw:-.14+tilt*.46,roll:-tilt*.48,pitch:tilt*1.36});
  }
  function drawIntact(b,entry){
    if(entry.kind==="building")b.site(entry.id+"-intact-panel",entry.name,entry.x,entry.z,"坠落前完整的卷闸。",function(){
      workshopCanopy(b,0,false);
      workshopFittings(b,0,false);
      b.part("closed-bay",.014,1.755,1.498,6.23,2.67,.182,[.444,.511,.468],RIBBED);
      for(var i=0;i<3;i++)b.part("roller-seam-"+i,-.79+i*.81,1.755,1.396,.029,2.64,.025,STEEL,{...METAL,solid:false});
      b.part("rubber-bumper",.014,.464,1.394,6.27,.113,.089,SEAM,METAL);
      b.part("lift-handle",.203,.848,1.359,.302,.114,.067,PALE,{...METAL,solid:false});
    });
    if(entry.kind==="road")b.site(entry.id+"-intact-posts",entry.name,entry.x,entry.z,"路边的反光导向牌。",function(){
      recoveryPost(b,"verge-east",6.57,5.35,0);
      recoveryPost(b,"verge-west",-6.43,5.18,0);
    });
    if(entry.kind==="wild")b.site(entry.id+"-intact-tree",entry.name,entry.x,entry.z,"落点旁的樟树。",function(){
      tree(b);outerCamphor(b,0,-4.88,3.18);outerCamphor(b,1,.20,5.28);fence(b);
    });
  }

  function twistedShutter(b,severity,fire){
    workshopCanopy(b,severity,fire);
    workshopFittings(b,severity,fire);
    var rows=[.42,.75,1.17,1.64,2.11,2.56,3.06];
    [-1,1].forEach(function(side){
      for(var i=1;i<rows.length;i++){
        var y0=rows[i-1],y1=rows[i];
        var rupture=severity*.48*(.63+.37*Math.sin(i*3.4+side));
        var x0=side*(2.43-.15*((i+2*side+7)%3)+rupture),x1=side*(2.40-.14*((i+2*side+8)%3)+rupture);
        var outer0=[side*3.11,y0,1.47],outer1=[side*3.10,y1,1.47];
        var inner0=[x0,y0+.031,1.01+i%3*.125-severity*.45],inner1=[x1,y1-.032,1.07+(i+1)%3*.123-severity*.29];
        b.triangle("torn-flap-a-"+side+"-"+i,[outer0,outer1,inner1],[.37,.468,.448],RIBBED);
        b.triangle("torn-flap-b-"+side+"-"+i,[outer0,inner1,inner0],[.43,.483,.452],RIBBED);
        b.beam("bare-shear-edge-"+side+"-"+i,inner0,inner1,.033,PALE,{...METAL,solid:false});
      }
      b.beam("loose-shutter-track-"+side,[side*3.17,2.95,1.41],[side*(2.14+severity*.53),1.93-severity*.30,.48],.088,TEAL,METAL);
      b.beam("header-flashing-"+side,[side*3.21,3.31,1.27],[side*1.33,3.16-severity*.43,.91-severity*.31],
        .092,fire?CHAR:STEEL,{...METAL,solid:false});
    });
    for(var i=0;i<5;i++){
      var x=-1.99+i*.83;
      b.part("shutter-fold-"+i,x,3.001-(i%2)*(.068+severity*.37),1.06-severity*.33,.96,.33,.077,STEEL,
        {...RIBBED,pitch:-.34+(i%3)*.26+severity*.58,roll:.16*((i%3)-1)});
      var panelX=(i<2?-1:1)*(2.68+i%3*.53),panelZ=.54-i*.283;
      b.part("fallen-panel-"+i,panelX,.49+(i%2)*.102,panelZ,.81+severity*.57,.089,.46+severity*.34,TEAL,
        {...RIBBED,pitch:i*.265,yaw:-.4*i,solid:false});
      b.beam("fallen-panel-fold-"+i,[panelX-.36,.519,panelZ+.18],[panelX+.38,.55+severity*.17,panelZ+.08],
        .057,PALE,{...METAL,solid:false});
      b.part("wall-rubble-"+i,-3.14+i*1.41,.51,1.00-i*.21,.25,.17,.40,i%2?BRICK:CONCRETE,
        {...STONE,yaw:i*.62,pitch:i*.167,solid:false});
    }
    for(var side of [-1,1]){
      var crack=[.94,1.62,2.22,3.18,3.96].map(function(y,i){
        return [side*(3.58+severity*.41+i*.083+.13*(i%2)),y,1.185-.015*(i%2)];
      });
      for(var i=1;i<crack.length;i++){
        var a=crack[i-1],c=crack[i],tip=[c[0]+side*severity*.23,c[1]+.16,c[2]-.017];
        b.triangle("transom-crack-"+side+"-"+i,[a,c,[c[0]+side*(.032+severity*.062),c[1]-.106,c[2]-.006]],
          CHAR,{...TILES,solid:false});
        if(severity>.49)b.beam("masonry-branch-"+side+"-"+i,c,tip,.026,CHAR,{...TILES,solid:false});
      }
      if(fire){
        b.triangle("smoke-stain-bottom-"+side,[[side*2.56,2.79,1.096],[side*3.36,4.1,1.10],[side*3.78,2.92,1.099]],
          [.172,.151,.127],{...TILES,solid:false});
        b.triangle("smoke-stain-top-"+side,[[side*3.36,4.1,1.10],[side*2.82,3.62,1.10],[side*3.02,4.47,1.098]],
          [.247,.205,.163],{...TILES,solid:false});
      }
      for(var i=0;i<4+Math.floor(severity*7);i++){
        var wallX=side*(2.83+.20*i+.14*Math.cos(i*7)),z=-.26-i*.15+Math.sin(i*13)*.28;
        var size=.18+.033*(i%3)+severity*.09;
        b.part("brick-shatter-"+side+"-"+i,wallX,.427+size*.24,z,size*1.61,size*.58,size,
          i%3===0?CONCRETE:fire&&i%2===0?[.269,.184,.139]:BRICK,
          {...TILES,solid:false,yaw:i*.79,pitch:.15*Math.sin(i*2.17),roll:.21*Math.cos(i*4)});
      }
    }
  }
  function tornRoad(b,severity,fire){
    var radii=[4.64,4.12,4.46,4.91,4.27,4.66,4.05,4.51,4.39,4.78,4.67,4.14];
    var edges=radii.map(function(r,i){
      var heading=i*PI*2/radii.length,extent=r*(.82+severity*.43);
      return [Math.cos(heading)*extent,.289+severity*.004,Math.sin(heading)*extent*.84];
    });
    for(var i=0;i<edges.length;i++){
      var a=edges[i],c=edges[(i+1)%edges.length];
      b.triangle("blackened-road-"+i,[[0,.301,0],c,a],fire?(i%3===0?ROAD:CHAR):i%3===0?ROAD_BASE:ROAD,{...STONE,solid:false});
      var p=[a[0]*.67,.301,a[2]*.62],corner=[a[0]*.89,.292,a[2]*.91];
      var crest=[.74*a[0]+.13*c[0],.369+severity*(.17+.15*(i%3)),.74*a[2]+.13*c[2]];
      b.triangle("asphalt-tear-top-"+i,[p,c,crest],i%3===0?ROAD:ROAD_BASE,{...STONE,solid:false});
      b.triangle("asphalt-open-edge-"+i,[p,crest,corner],CHAR,{...STONE,solid:false});
      if(i%2===1||severity>.65){
        var joints=[p,corner,[a[0]*1.12+.27,.290,a[2]*1.16-.17],
          [a[0]*(1.26+severity*.21)-.16,.287,a[2]*(1.19+severity*.19)+.26]];
        for(var j=1;j<joints.length;j++){
          var start=joints[j-1],end=joints[j],width=(.12-j*.025)*(.8+severity*.73);
          var dx=end[0]-start[0],dz=end[2]-start[2],length=Math.hypot(dx,dz);
          if(length>.032)b.triangle("jagged-crack-"+i+"-"+j,[start,end,[end[0]-dz*width/length,.289,end[2]+dx*width/length]],
            CHAR,{...STONE,solid:false});
          if(severity>.52&&j===2)b.beam("road-crack-side-fork-"+i,start,
            [end[0]-.34,.296,end[2]+.62],.036,CHAR,{...STONE,solid:false});
        }
      }
    }
    // The lane dash spans x=-2 through x=4 relative to this site.
    for(var i=0;i<8;i++){
      var x=-1.98+i*.745,z=-1.85+(i<3?-.08:.15)*i*.46;
      var level=.435+(i%3)*(.037+severity*.065),slope=(i%3-1)*(.13+severity*.12);
      b.part("lifted-center-line-slab-"+i,x,level-.052,z,.79,.126+severity*.09,.54,ROAD,
        {...STONE,yaw:-.16+i*.057,roll:slope,solid:false});
      b.part("fractured-center-line-"+i,x-.055,level+.039+severity*.033,z+.048,.53-i%3*.034,.026,.108,LINE,
        {...STONE,yaw:-.17+i*.059,roll:slope,solid:false});
    }
    for(var i=0;i<15+Math.floor(severity*19);i++){
      var t=i*2.399963,extent=(2.81+i%9*.35)*(.89+severity*.39),x=Math.cos(t)*extent,z=Math.sin(t)*extent*.83;
      var size=.14+i%4*.043+severity*.155,h=.073+(i%3)*.026+severity*.062;
      b.part("dislodged-gravel-"+i,x,.269+h*.51,z,size,h,size*(.7+i%3*.18),
        i%3===0?ROAD_BASE:i%5===0?CONCRETE:ROAD,{...STONE,yaw:t+.34,pitch:.13*Math.cos(t),roll:.18*Math.sin(t),solid:false});
    }
    recoveryPost(b,"verge-east",6.57,5.35,severity>.63?.88:severity*.42);
    recoveryPost(b,"verge-west",-6.43,5.18,severity>.81?.74:0);
  }
  function uprootedCamphor(b,index,x,z,severity,age,fire){
    var settle=1-Math.min(1,Math.max(0,(age??1)-.12*index)/(.74+index*.17)),lift=settle*(.83+index*.33);
    var bearing=Math.atan2(z,x)+.11*index,dx=Math.cos(bearing),dz=Math.sin(bearing);
    var height=2.86+index*.81+severity*.56,top=[x+dx*height,.38+lift*.72,z+dz*height];
    var root=[x,.68+lift*.22,z],rootWidth=.48+index*.22+severity*.14;
    b.beam("fallen-outer-trunk-"+index,root,top,.29+index*.09,fire?[.249,.195,.146]:BARK,{material:26,solid:false});
    for(var i=0;i<11;i++){
      var angle=i*PI*2/11,rootX=x+Math.cos(angle)*rootWidth*(.81+.17*Math.sin(i*3.41));
      var rootZ=z+Math.sin(angle)*rootWidth*.86,rootY=.22+(i%4)*.088;
      var end=[rootX+Math.cos(angle)*.39,Math.max(.114,rootY-.10),rootZ+Math.sin(angle)*.29];
      b.beam("upturned-root-"+index+"-"+i,root,[rootX,rootY,rootZ],.079+i%3*.031,
        i%3===0?WOOD:BARK,{material:26,solid:false});
      b.beam("hair-root-"+index+"-"+i,[rootX,rootY,rootZ],end,.033,WOOD,{material:26,solid:false});
      var next=angle+.57;
      b.triangle("fractured-sod-"+index+"-"+i,[[x,.516+lift*.04,z],end,
        [x+Math.cos(next)*rootWidth*1.21,.164+i%3*.03,z+Math.sin(next)*rootWidth*1.15]],
        i%3===0?[.292,.258,.173]:[.211,.181,.131],{...WILD_GROUND,solid:false});
    }
    for(var i=0;i<5;i++){
      var f=.38+i*.14,side=i%2?-1:1,branchRoot=[x+dx*height*f,.48+lift*.42,z+dz*height*f];
      var width=(.54+severity*.22+i*.054)*side;
      var branchTip=[branchRoot[0]+dx*.36-dz*width,.24+lift*.35,branchRoot[2]+dz*.36+dx*width];
      b.beam("outer-strip-branch-"+index+"-"+i,branchRoot,branchTip,.088,fire?CHAR:BARK,{material:26,solid:false});
      b.ball("flattened-crown-"+index+"-"+i,branchTip[0]+dx*.19,branchTip[1],branchTip[2]+dz*.19,
        .68+i%3*.08,.24+i%3*.045,.54+i%2*.19,fire?[.26,.28,.16]:[.26,.373,.212],
        {material:4,detail:6,solid:false,yaw:bearing+.32*i});
    }
  }
  function snappedTree(b,age,severity,fire){
    var settle=Math.min(1,Math.max(0,age??1)/.62),rise=(1-settle)*1.21;
    var base=[-3.45,.09,-1.19],breakPoint=[-3.47,.92,-1.11],top=[-6.89,.43+rise,-2.21];
    b.beam("torn-trunk",base,breakPoint,.405,BARK,{material:26});
    b.cylinder("split-wood-core",-3.465,.907,-1.116,.154,.074,.162,WOOD,{material:26,roll:.23});
    b.beam("fallen-camphor",[-3.62,.60+rise*.46,-1.27],top,.341,BARK,{material:26});
    for(var i=0;i<6;i++){
      var x=-4.18-i*.38,z=-1.40-i*.124,y=.41+rise*.70;
      b.beam("branch-"+i,[x,y,z],[x-.28,.20+rise*.64,z+(i%2?-1.04:.76)],.079,BARK,{material:26});
      b.ball("shredded-leaf-"+i,x-.22,.235+rise*.61,z+(i%2?-1.03:.89),.67,.235,.47,
        [.33,.39,.212],{material:7,solid:false,yaw:i*.57});
    }
    for(var i=0;i<11;i++){
      var t=i*PI*2/11,r=2.64+(i%4)*.47,x=Math.cos(t)*r,z=Math.sin(t)*r*.74;
      b.part("bright-root-chip-"+i,x,.14+(i%2)*.028,z,.31+(i%3)*.075,.086,.086,i%3?WOOD:BARK,
        {material:26,wx:.34,wy:.32,solid:false,yaw:t+.16,pitch:i%3*.18});
    }
    b.beam("torn-trail-marker",[-2.14,.12,2.97],[-3.65,.42,2.19],.092,WOOD,{material:26});
    b.part("turned-over-track",.69,.137,-.68,2.16,.11,1.27,[.319,.246,.169],{...WILD_GROUND,solid:false,yaw:.46});
    if(severity>.44)uprootedCamphor(b,0,-4.88,3.18,severity,age,fire);
    else outerCamphor(b,0,-4.88,3.18);
    if(severity>.73)uprootedCamphor(b,1,.20,5.28,severity,age,fire);
    else outerCamphor(b,1,.20,5.28);
    if(severity>.59){
      for(var i=0;i<3;i++){
        var start=[5.12+i*1.36,.11,1.76+i*.064],end=[start[0]+.59,.18+rise*.13,start[2]+.89];
        b.beam("fence-torn-post-"+i,start,end,.106,BARK,{material:26,solid:false});
        b.beam("fence-split-rail-"+i,[start[0]-.42,.18,start[2]+.24],[end[0]+.57,.134,end[2]+.22],.072,
          WOOD,{material:26,solid:false});
      }
    }else fence(b);
    for(var i=0;i<8+Math.floor(12*severity);i++){
      var t=i*2.399963+.13,extent=(2.8+i%6*.48)*(.87+severity*.44),x=Math.cos(t)*extent,z=Math.sin(t)*extent*.80;
      var width=.10+i%5*.025+severity*.125;
      b.triangle("scoured-earth-"+i,[[x-width,.113,z],[x+.057,.105,z+width*.79],[x+width*.72,.134+i%3*.026,z-width*.72]],
        fire?(i%3===0?BARK:CHAR):i%3===0?[.356,.278,.177]:[.247,.223,.157],{...WILD_GROUND,solid:false});
    }
  }
  function drawDamage(b,entry,age,damage){
    var size=damage?.sizeMeters;
    var severity=Math.max(0,Math.min(1,damage?.severity??(Number.isFinite(size)?(size-5.31)/12.39:.33)));
    var fire=damage?.fire===true;
    b.site(entry.id+"-damaged",entry.name,entry.x,entry.z,"坠落后的临时破坏。",function(){
      if(entry.kind==="building")twistedShutter(b,severity,fire);
      else if(entry.kind==="road")tornRoad(b,severity,fire);
      else snappedTree(b,age,severity,fire);
    });
  }
  return Object.freeze({SITES:SITES,SPAWNS:SPAWNS,author:author,drawIntact:drawIntact,drawDamage:drawDamage});
});
