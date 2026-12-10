/* Three existing tenement roofs, each built around a different daily use. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-alley.js"):root.CityShuttleAlley);
  if(node)module.exports=api;
  if(root)root.CityShuttleEavesRoofs=api;
})(typeof window!=="undefined"?window:globalThis,function(Alley){
  "use strict";
  var CEMENT=[.444,.422,.361],CLAY=[.54,.355,.254],RUST=[.44,.311,.248],STEEL=[.397,.442,.408];
  var MORTAR={material:24,wx:.56,wy:.38},BRICK={material:23,detail:1,wx:.23,wy:.096};
  var SHEET={material:22,wx:.154,wy:.16},METAL={material:21},WOOD={material:26};
  var DARK=[.216,.257,.228],RUBBER=[.238,.242,.212],IVORY=[.662,.637,.528];
  var TAP=Object.freeze([.44,1.27,-2.75,.803]);

  function access(b,x,z,wall,roof,roll){
    var width=3.07,deep=3.48,front=x+width/2,eave=2.93;
    b.part("access-back",x-width/2+.073,1.405,z,.145,2.81,deep,wall,BRICK);
    for(var side of [-1,1]){
      var end=z+side*(deep/2-.077);
      b.part("access-wall-"+side,x,1.405,end,width,2.81,.153,wall,BRICK);
      b.part("access-lower-patch-"+side,x,.398,end+side*.079,width-.14,.72,.020,CEMENT,MORTAR);
      b.part("door-reveal-"+side,front-.063,1.39,z+side*1.456,.128,2.78,.563,wall,MORTAR);
      b.part("jamb-"+side,front-.005,1.371,z+side*1.187,.145,2.742,.080,STEEL,METAL);
    }
    b.part("door-head",front-.043,2.733,z,.21,.176,2.39,STEEL,METAL);
    b.part("open-door",front-.726,1.260,z-1.343,1.45,2.48,.064,roof,Object.assign({yaw:.025},SHEET));
    b.beam("door-handle",[front-.168,1.06,z-1.294],[front-.168,1.29,z-1.294],.035,IVORY,METAL);
    b.part("threshold",front-.061,.019,z,.41,.038,2.21,CEMENT,MORTAR);
    b.part("flashing",x,eave-.034,z,width+.37,.081,deep+.34,DARK,{material:21,roll:roll});
    b.part("shed-roof",x,eave+.039,z,width+.52,.092,deep+.53,roof,Object.assign({roll:roll},SHEET));
    b.part("match-roof-patch",x-.53,eave+.113,z+.71,1.21,.026,1.36,[.52,.53,.425],
      Object.assign({roll:roll,yaw:.018},SHEET));
    b.part("jamb-lamp",front+.057,2.41,z+1.077,.19,.197,.25,STEEL,METAL);
    b.part("lamp-glass",front+.163,2.415,z+1.077,.031,.12,.173,[.78,.72,.55],{material:6,emission:.40,solid:false});
  }
  function roofPatch(b,id,x,z,w,d,tint,yaw){
    b.part(id,x,.011,z,w,.021,d,tint,{material:27,wx:.78,wy:1.49,yaw:yaw,solid:false});
  }
  function washStand(b){
    var x=TAP[0],z=TAP[2],rim=IVORY,dark=[.333,.375,.335];
    b.part("basin-legs-left",x-.494,.38,z,.117,.761,.49,CEMENT,MORTAR);
    b.part("basin-legs-right",x+.494,.38,z,.117,.761,.49,CEMENT,MORTAR);
    b.part("basin-bowl",x,.756,z,1.14,.094,.537,[.52,.53,.482],{material:41,wx:.27,wy:.21});
    b.part("bowl-water",x,TAP[3],z,.94,.013,.376,dark,{material:3,solid:false});
    for(var side of [-1,1]){
      b.part("rim-long-"+side,x,.862,z+side*.252,1.14,.136,.082,rim,METAL);
      b.part("rim-end-"+side,x+side*.531,.862,z,.077,.136,.454,rim,METAL);
    }
    b.cylinder("floor-trap",x+.342,.033,z-.137,.12,.066,.12,DARK,METAL);
    b.beam("basin-pipe",[x+.342,.077,z-.137],[x+.342,.72,z-.137],.092,STEEL,METAL);
    b.beam("copper-riser",[x,.06,z-.265],[x,1.36,z-.265],.064,[.53,.377,.234],METAL);
    b.beam("copper-elbow",[x,1.36,z-.265],[x,1.36,z],.046,[.57,.409,.283],METAL);
    b.cylinder("spout",x,1.317,z,.041,.094,.042,IVORY,METAL);
    b.part("turn-handle",x+.027,1.416,z-.196,.193,.033,.041,[.530,.269,.204],METAL);
    b.part("soap-slab",x-.371,.946,z-.242,.103,.032,.066,[.62,.64,.492],{material:13});
    b.part("basin-towel",x+.502,.685,z+.321,.285,.34,.025,[.603,.401,.304],{material:13,solid:false});
  }
  function tank(b,id,x,z,radius,height,tint){
    for(var side of [-1,1]){
      b.part(id+"-foot-"+side,x+side*radius*.54,.082,z,.157,.164,radius*1.88,CEMENT,MORTAR);
    }
    b.cylinder(id+"-body",x,.16+height*.5,z,radius,height,radius,tint,{material:21,wx:.23,wy:.42});
    for(var band of [.16,.77]){
      b.cylinder(id+"-seam-"+band,x,.16+height*band,z,radius+.014,.055,radius+.014,STEEL,METAL);
    }
    b.cylinder(id+"-lid",x,height+.189,z,radius+.036,.083,radius+.031,tint,METAL);
    b.cylinder(id+"-cap",x+radius*.14,height+.263,z-.08,.143,.082,.146,IVORY,METAL);
    b.cylinder(id+"-valve",x,.338,z+radius,.046,.145,.046,[.602,.373,.204],{material:21,pitch:Math.PI/2});
  }
  function cistern(b){
    access(b,-2.29,3.03,[.523,.503,.414],[.356,.435,.399],-.078);
    roofPatch(b,"repair-from-shed",.32,2.89,2.94,2.37,[.39,.387,.352],.074);
    roofPatch(b,"roof-mortar-patch",-.73,-.21,3.17,3.80,[.51,.478,.393],-.11);
    roofPatch(b,"second-hand-roll",2.47,4.03,1.22,3.10,[.384,.402,.367],-.084);
    washStand(b);
    for(var column of [-1.15,3.52])for(var end of [-4.63,-1.44]){
      b.part("canopy-foot-"+column+"-"+end,column,.112,end,.255,.224,.245,CEMENT,MORTAR);
      b.part("canopy-post-"+column+"-"+end,column,1.532,end,.099,2.85,.096,STEEL,METAL);
      b.beam("roof-brace-"+column+"-"+end,[column,2.42,end],[column*.83+.16,2.91,end],.064,STEEL,METAL);
    }
    var sheets=[[.237,[.366,.468,.417],[.523,.446,.318]],[1.106,[.487,.465,.369],[.320,.406,.390]],
      [1.957,[.392,.466,.411],[.394,.475,.443]],[2.829,[.486,.427,.326],[.512,.497,.391]]];
    for(var [offset,north,east] of sheets){
      var z=-4.54+offset,low=2.879+offset*.030;
      b.part("tin-west-"+offset,-.131,low+.155,z,2.48,.079,.916,north,{...SHEET,roll:-.121});
      b.part("tin-east-"+offset,2.358,low+.147,z,2.52,.080,.921,east,{...SHEET,roll:.110});
      b.beam("standing-rib-"+offset,[-1.35,low+.342,z-.43],[1.038,low+.050,z-.43],.038,STEEL,METAL);
    }
    b.beam("rain-gutter",[1.108,2.867,-4.99],[1.108,2.976,-1.19],.157,STEEL,METAL);
    b.beam("gutter-outfall",[1.108,2.87,-4.84],[1.16,2.43,-5.11],.105,STEEL,METAL);
    b.beam("reservoir-inlet",[1.16,2.43,-5.11],[1.22,1.98,-5.26],.093,STEEL,METAL);
    tank(b,"collector",1.22,-5.31,.555,1.49,[.391,.502,.460]);
    tank(b,"reserve",2.75,-5.29,.726,1.12,[.446,.431,.337]);
    b.beam("balance-hose",[1.23,.336,-4.758],[2.86,.336,-4.571],.067,RUBBER,METAL);
    b.beam("hose-feed",[1.26,.068,-4.72],[-.32,.068,-2.992],.068,RUBBER,METAL);
    b.beam("sink-link",[-.32,.068,-2.992],[.434,.067,-2.992],.062,RUBBER,METAL);
    b.cylinder("catch-bucket",-1.91,.235,-3.83,.257,.432,.252,[.53,.353,.217],{material:27,parameter:1.20});
    b.cylinder("catch-bucket-water",-1.91,.381,-3.83,.238,.014,.231,[.37,.43,.37],{material:3,solid:false});
  }
  function radio(b){
    access(b,-2.15,3.84,[.467,.448,.379],[.435,.524,.511],.069);
    roofPatch(b,"ladder-landing-patch",.02,2.08,3.78,4.00,[.495,.471,.408],-.065);
    roofPatch(b,"old-radio-membrane",1.49,-3.33,3.50,4.52,[.316,.361,.328],.11);
    for(var x of [1.41,3.53])for(var z of [.64,3.40]){
      b.part("repair-stand-"+x+"-"+z,x,1.36,z,.091,2.72,.092,STEEL,METAL);
      b.beam("repair-brace-"+x+"-"+z,[x,2.08,z],[x,z<1?2.72:2.88,z+.39],.060,STEEL,METAL);
    }
    b.part("blue-lean-to",2.41,2.771,2.05,2.43,.09,3.27,[.32,.455,.511],{...SHEET,pitch:.078});
    b.part("brown-patch",2.73,2.888,1.24,1.54,.043,1.50,[.50,.402,.291],{...SHEET,pitch:.081});
    b.beam("repair-gutter",[1.26,2.639,3.72],[3.70,2.598,3.72],.093,STEEL,METAL);
    b.part("repair-table",2.69,.865,1.42,1.30,.151,.697,[.482,.336,.214],WOOD);
    for(var x of [2.17,3.17])for(var z of [1.20,1.64]){
      b.part("table-leg-"+x+"-"+z,x,.393,z,.083,.786,.087,STEEL,METAL);
    }
    b.part("carried-radio-case",2.54,1.055,1.47,.554,.24,.334,[.326,.349,.317],{material:22,wx:.047,wy:.063});
    b.part("receiver-panel",2.54,1.063,1.656,.473,.154,.038,[.556,.543,.444],METAL);
    for(var [i,x] of [2.425,2.553,2.669].entries())
      b.cylinder("radio-knob-"+i,x,1.079,1.685,.039,.046,.040,DARK,{material:21,pitch:Math.PI/2});
    b.part("junction-box-foot",.404,.103,-2.59,.713,.206,.48,CEMENT,MORTAR);
    b.part("junction-box",.404,.584,-2.59,.61,.827,.346,[.504,.577,.536],METAL);
    b.part("junction-label",.411,.777,-2.409,.151,.085,.034,[.786,.635,.285],{material:21,solid:false});
    b.part("junction-lock",.568,.548,-2.414,.064,.143,.067,DARK,METAL);
    var mast=[2.18,-4.32],mx=mast[0],mz=mast[1];
    b.part("mast-base",mx,.165,mz,.881,.33,.88,CEMENT,MORTAR);
    b.beam("mast",[mx,.28,mz],[mx,6.09,mz],.132,STEEL,METAL);
    for(var level of [1.04,2.89,4.62])b.cylinder("mast-band-"+level,mx,level,mz,.082,.083,.084,IVORY,METAL);
    for(var [i,p] of [[-.94,-5.94],[3.44,-5.89],[3.40,-2.63]].entries()){
      b.part("guy-fastener-"+i,p[0],.092,p[1],.293,.18,.265,STEEL,METAL);
      b.beam("guy-wire-"+i,[p[0],.19,p[1]],[mx,4.62,mz],.024,STEEL,{material:21,solid:false});
    }
    for(var aerial of [{y:5.47,span:1,cx:0,cz:0,yaw:.274},{y:4.32,span:.74,cx:-.08,cz:-.04,yaw:-.69}]){
      var c=Math.cos(aerial.yaw),s=Math.sin(aerial.yaw),reach=aerial.span;
      function point(x,z){return [mx+aerial.cx+x*c+z*s,aerial.y,mz+aerial.cz-x*s+z*c];}
      b.beam("aerial-boom-"+aerial.y,point(-1.33*reach,0),point(1.59*reach,0),.090,IVORY,METAL);
      for(var i=0;i<8;i++){
        var arm=(1.11-i*.088)*reach,x=(i*.344-1.187)*reach;
        b.beam("director-"+aerial.y+"-"+i,point(x,-arm),point(x,arm),i===0?.086:.059,
          i<2?[.60,.57,.424]:STEEL,METAL);
      }
    }
    b.beam("signal-wire-a",[.542,.34,-2.74],[1.19,.086,-3.34],.046,RUBBER,METAL);
    b.beam("signal-wire-b",[1.19,.086,-3.34],[2.129,.27,-4.27],.046,RUBBER,METAL);
    b.beam("signal-wire-c",[2.129,.27,-4.27],[2.129,5.405,-4.27],.048,RUBBER,METAL);
  }
  function leafBlade(b,id,x,y,z,bearing,length,width,tipHeight,tint){
    var fx=Math.sin(bearing),fz=Math.cos(bearing);
    function point(forward,lateral,height){return [x+fx*forward+fz*lateral,y+height,z+fz*forward-fx*lateral];}
    var root=point(0,0,0),tip=point(length,0,tipHeight),ridge=point(length*.57,0,tipHeight*.83+.13);
    for(var side of [-1,1]){
      var lobe=point(length*.59,side*width*.50,tipHeight*.67+.045);
      var tone=side<0?tint:tint.map(function(channel){return channel*.85;});
      var material={material:4,solid:false};
      b.triangle(id+"-base-"+side,[root,lobe,ridge],tone,material);
      b.triangle(id+"-tip-"+side,[lobe,tip,ridge],tone,material);
    }
  }
  function planters(b){
    access(b,-2.21,-3.22,[.539,.455,.343],[.405,.415,.316],-.052);
    roofPatch(b,"drying-cement",-.82,1.26,2.69,4.85,[.513,.473,.363],.067);
    roofPatch(b,"waterproof-sheets",2.41,1.93,2.38,5.32,[.36,.392,.339],-.071);
    var bamboo=[.530,.449,.267],tray=[.45,.326,.231],soil=[.279,.235,.184];
    for(var x of [1.58,3.44])for(var z of [-.44,3.90]){
      b.cylinder("trellis-foot-"+x+"-"+z,x,.114,z,.184,.228,.181,CLAY,MORTAR);
      b.beam("bamboo-post-"+x+"-"+z,[x,.16,z],[x,2.80,z+.062],.100,bamboo,WOOD);
      for(var y of [.72,1.34,2.05])b.cylinder("bamboo-node-"+x+"-"+z+"-"+y,x,y,z+.027,.054,.061,.053,[.385,.358,.236],WOOD);
    }
    for(var z of [-.433,.343,1.09,1.91,2.68,3.43,3.93])
      b.beam("trellis-crosspiece-"+z,[1.42,2.77,z],[3.61,2.79,z+.036],.050,bamboo,WOOD);
    for(var x of [1.52,2.14,2.76,3.44])b.beam("trellis-long-"+x,[x,2.71,-.64],[x,2.77,4.16],.066,bamboo,WOOD);
    b.part("green-net",2.87,2.825,2.204,1.38,.037,2.87,[.318,.443,.308],{material:10,wx:.13,wy:.13,detail:4,solid:false});
    for(var [i,v] of [[2.05,.136,.71,.90],[2.93,.691,.65,1.06],[2.09,1.71,.67,1.43],[3.07,2.12,.67,1.26],
       [2.06,3.17,.73,1.11],[3.23,3.19,.57,1.10],[-2.72,3.42,.76,1.23],[-1.52,3.16,.58,.90]].entries()){
      var [x,z,w,d]=v,h=.26+i%3*.085,tint=i===6?CLAY:i%2?tray:[.459,.492,.374];
      b.part("planter-body-"+i,x,h/2,z,w,h,d,tint,MORTAR);
      for(var side of [-1,1]){
        b.part("planter-lip-z-"+i+"-"+side,x,h+.027,z+side*(d/2-.032),w+.045,.075,.080,tint,MORTAR);
        b.part("planter-lip-x-"+i+"-"+side,x+side*(w/2-.025),h+.027,z,.077,.075,d-.067,tint,MORTAR);
      }
      b.part("planter-soil-"+i,x,h+.009,z,w-.17,.038,d-.17,soil,{material:7,solid:false});
      for(var plant=0;plant<3;plant++){
        var px=x+(plant===1?.09:-.054),pz=z+(plant-1)*(d-.14)*.35;
        for(var leaf=0;leaf<5;leaf++){
          var green=[[.322,.462,.223],[.250,.403,.195],[.425,.533,.241]][(i+leaf)%3];
          var angle=leaf*Math.PI*.4+plant*.474+i*.58,length=.208+(i+plant+leaf)%4*.025;
          leafBlade(b,"leaf-"+i+"-"+plant+"-"+leaf,px,h+.041,pz,angle,length,length*.72,.12+leaf%3*.034,green);
        }
      }
    }
    tank(b,"irrigation-drum",3.12,-1.11,.362,.61,[.408,.471,.393]);
    b.beam("watering-tube",[3.14,.25,-.747],[3.47,.045,-.43],.058,RUBBER,METAL);
    b.beam("pot-tube",[3.47,.045,-.43],[3.47,.044,3.73],.056,RUBBER,METAL);
    b.cylinder("roof-drain",.32,.021,4.53,.153,.041,.153,STEEL,METAL);
  }

  function site(lot,id,name,description,model,route,view,profile,visit){
    var plot=Alley.upperPlot(lot),floor=lot.h+.84;
    lot.customRoof=true;
    function point(p,y){return [plot.x+p[0],floor+y,plot.z+p[1]];}
    var [x,y,z]=point(view,view[2]);
    var stop={mode:"wait",seconds:4};
    if(visit==="wash")stop={mode:"wash",seconds:5.3,tap:[plot.x+TAP[0],floor+TAP[1],plot.z+TAP[2],floor+TAP[3]]};
    if(visit==="phone")stop={mode:"phone",seconds:4.2};
    return {
      spawn:{id:id,name:name,x:x,y:y,z:z,yaw:view[3],pitch:view[4]},
      passage:{id:id+"-door",site:"metro/"+id,precise:true,points:route.slice(0,3).map(function(p){return point(p,1.69);})},
      walk:{id:id+"-resident",points:route.map(function(p){return point(p,0);}),
        people:1,profiles:[profile],corridor:.34,laneOffset:.18,phase:.19,speed:1.03,followTreads:true,visit:stop},
      author:function(b){b.site(id,name,plot.x,plot.z,description,function(){
        b.atElevation(floor,function(){model(b);});
      },{kind:"roof-service",support:lot.id+"-roof-slab"});}
    };
  }
  function create(flower,tiles){
    function parcel(rows,row,id){return rows[row].lots.find(function(lot){return lot.id.endsWith("parcel-"+row+"-"+id);});}
    return [
      site(parcel(flower,11,"1-1"),"dieyan-lanes-flower-cistern","花背巷 · 天台接水棚",
        "两片错搭的铁皮汇水，水从中沟进入储桶。梯房出来的人沿空出的通道走到盆边。",
        cistern,[[-2.68,3.03],[.44,3.03],[.44,-.58],[.44,-2.03]],[1.55,6.30,2.22,-.159,-.125],7,"wash"),
      site(parcel(flower,10,"1-0"),"dieyan-lanes-flower-aerial","花背巷 · 屋顶天线修理台",
        "两组定向天线由三处拉线固定，棚下放着接收机和修理台。巡线工走到接线柜前查手机。",
        radio,[[-2.65,3.84],[.42,3.84],[.42,.55],[.42,-1.87]],[-2.60,-.38,2.70,.865,.144],12,"phone"),
      site(parcel(tiles,6,"1-3"),"dieyan-lanes-tiles-planters","瓦缝北坊 · 菜盆天台",
        "窄梯房外是二手菜盆、竹架和储水桶。居民沿防水层之间留出的窄路走到竹架南边。",
        planters,[[-2.79,-3.22],[.39,-3.22],[.39,-.41],[.39,3.61]],[-1.23,4.29,2.23,.925,-.19],16,"wait")
    ];
  }
  return Object.freeze({create:create});
});
