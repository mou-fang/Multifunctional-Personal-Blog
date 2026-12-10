/* The east-port wind watch room stands beside an open length of Repair Street. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleTornadoSites=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";
  var X=2105,Z=-1161,FLOOR=.42,ID="tornado-port-watch";
  var STONE={material:24,wx:1.2,wy:.79},METAL={material:21,wx:.31,wy:.19},
    COAT={material:22,wx:.41,wy:.29},PAINT={material:23,wx:.17,wy:.20,solid:false},
    GLASS={material:16},CLOTH={material:13,wx:.61,wy:.52};
  var DARK=[.19,.241,.237],PETROL=[.214,.358,.346],TEAL=[.293,.414,.381],
    CONCRETE=[.452,.472,.422],LIGHT=[.659,.677,.584],CEMENT=[.490,.493,.433],
    SAFETY=[.77,.587,.277],RUST=[.45,.281,.212],WHITE=[.864,.846,.719],INK=[.115,.152,.144];
  function point(x,y,z,yaw=0){return Object.freeze({x:x,y:y,z:z,yaw:yaw});}
  var PATH=Object.freeze([[1839,-1190],[1902,-1188.9],[1966,-1187.2],[2035,-1190.4],[2094,-1188.2],[2159,-1191.4],[2220,-1190.2]]
    .map(function(p){return point(p[0],.27,p[1]);}));
  var ENTRANCE={...point(2099.8,FLOOR,-1166.48,Math.PI),id:"tornado-port-entry",name:"听风值守室入口"};
  var SHELTER={...point(2105,FLOOR,-1161.55,-1.24),id:"tornado-port-shelter",name:"东港 · 听风值守室"};
  var WATCHER={...point(2107.4,FLOOR,-1161.1,-1.05),id:"tornado-port-warden",name:"林值"};
  var OBSERVATION={...point(2099.8,FLOOR,-1177.6,-1.43),id:ID,name:"东港修造街 · 听风值守室外",pitch:.065};
  var SPAWNS=Object.freeze([Object.freeze(OBSERVATION),Object.freeze({...SHELTER,id:"tornado-port-inside",pitch:.09})]);
  function prop(id,kind,x,z,yaw,weight,size){return Object.freeze({id:id,kind:kind,x:x,y:.27,z:z,yaw:yaw,weight:weight,size:size});}
  var PROPS=Object.freeze([
    Object.freeze({...prop("inspection-mascot","mascot",2052,-1181.4,1.51,.19,1),recover:true,
      recovery:point(2120.1,.41,-1177.92,.14),interactionOffset:1.02}),
    prop("catering-cart","cart",2024.7,-1181.9,.63,.49,1),
    prop("shift-board","sign",2012.2,-1198,.10,.21,1),
    prop("sort-bin","bin",2070.3,-1181.4,.69,.32,1),
    prop("parcel-lid","panel",1987.8,-1182.0,.45,.12,1),
    prop("municipal-inspector","person",2060.9,-1182.0,1.04,.47,1),
    prop("shift-trolley","cart",2079.9,-1197.8,2.46,.51,.83)
  ]);
  var SITE=Object.freeze({id:ID,name:"东港修造街 · 听风值守室",path:PATH,shelter:SHELTER,entrance:ENTRANCE,
    watcher:WATCHER,observation:OBSERVATION,props:PROPS});
  var MARKS=Object.freeze([SHELTER,ENTRANCE]);
  var PASSAGES=Object.freeze([{id:SHELTER.id,name:"听风值守室避险步道",kind:"walk",points:[
    [OBSERVATION.x,.41,OBSERVATION.z],[ENTRANCE.x,FLOOR,ENTRANCE.z],[2099.8,FLOOR,-1162.4],[SHELTER.x,FLOOR,SHELTER.z]
  ]}]);
  function insideShelter(player){
    return Boolean(player&&player.x>2098.65&&player.x<2111.35&&player.z>-1165.93&&player.z<-1156.05&&
      player.y>FLOOR-.24&&player.y<FLOOR+1.4);
  }

  function foundation(b){
    b.part("pad",0,.15,0,14.8,.54,11.7,CEMENT,STONE);
    b.part("apron",-.96,.15,-10.67,10.82,.54,12.18,[.544,.557,.500],STONE);
    b.part("apron-west-shoulder",-7.21,.06,-10.67,1.93,.34,12.18,TEAL,STONE);
    b.part("apron-east-shoulder",5.36,.06,-10.67,1.93,.34,12.18,TEAL,STONE);
    var lane=-5.20;
    for(var i=0;i<7;i++){
      var z=-16.32+i*1.35;
      b.part("approach-mark-"+i,lane,.426,z,1.06,.012,.23,i%2===0?SAFETY:[.53,.50,.342],PAINT);
      for(var j=0;j<7;j++)
        b.ball("tactile-stud-"+i+"-"+j,lane+(j-3)*.154,.438,z,.036,.012,.033,SAFETY,PAINT);
    }
    b.part("threshold",lane,FLOOR+.023,-5.34,2.07,.046,.19,LIGHT,METAL);
    for(var x of [-4.18,4.25]){
      b.part("drain-run-"+x,x,.425,-8.36,.255,.018,5.40,DARK,{...METAL,solid:false});
      for(var j=0;j<14;j++)b.part("drain-bar-"+x+"-"+j,x,.436,-10.95+j*.396,.254,.015,.040,
        [.37,.401,.36],{...METAL,solid:false});
    }
  }

  function windowWall(b,id,x,z,width,yaw){
    var dx=Math.cos(yaw),dz=-Math.sin(yaw);
    function place(tag,along,y,w,h,d,tint,options){
      b.part(id+"-"+tag,x+dx*along,y,z+dz*along,w,h,d,tint,{...options,yaw:yaw});
    }
    place("base",0,.918,width,1.0,.42,CONCRETE,STONE);
    place("mid-sill",0,1.47,width,.18,.53,LIGHT,STONE);
    place("upper-beam",0,3.012,width,1.12,.44,CONCRETE,STONE);
    place("pressure-glazing",0,1.965,width-.32,.94,.075,[.34,.454,.43],GLASS);
    place("cap",0,2.50,width,.085,.32,TEAL,METAL);
    place("seat",0,1.57,width,.082,.33,DARK,METAL);
    for(var i=0;i<=3;i++)place("glazing-frame-"+i,(-.5+i/3)*(width-.18),2.015,.062,.94,.15,PETROL,METAL);
  }
  function shelter(b){
    foundation(b);
    b.part("back-wall",0,2.05,5.27,13.62,3.26,.42,CONCRETE,STONE);
    b.part("east-wall",6.78,2.05,0,.43,3.26,10.7,CONCRETE,STONE);
    b.part("west-north-jamb",-6.78,2.05,-4.61,.43,3.26,1.32,CONCRETE,STONE);
    b.part("west-south-jamb",-6.78,2.05,3.31,.43,3.26,4.42,CONCRETE,STONE);
    windowWall(b,"west-wall",-6.78,-1.419,5.12,Math.PI/2);
    b.part("front-end-west",-6.53,2.05,-5.28,.64,3.26,.45,CONCRETE,STONE);
    b.part("front-end-entry",-3.90,2.05,-5.28,.65,3.26,.45,CONCRETE,STONE);
    b.part("front-end-east",6.36,2.05,-5.28,1.00,3.26,.45,CONCRETE,STONE);
    windowWall(b,"north-wall",1.135,-5.28,9.7,0);
    b.part("door-header",-5.23,3.012,-5.28,2.03,1.12,.45,CONCRETE,STONE);
    b.part("door-strike",-6.11,1.56,-5.30,.082,2.28,.53,TEAL,METAL);
    b.part("door-hinge",-4.33,1.56,-5.30,.088,2.28,.53,TEAL,METAL);
    b.part("entry-baffle",-4.043,1.82,-3.96,.30,2.80,2.45,[.54,.575,.513],STONE);
    b.part("entry-baffle-tip",-4.043,1.34,-2.74,.321,1.73,.054,SAFETY,{...COAT,solid:false});
    b.part("roof-bearing",0,3.74,0,13.98,.41,10.98,[.495,.516,.458],STONE);
    b.part("roof-raised-edge",0,4.04,0,14.2,.21,11.22,DARK,METAL);
    b.part("roof-deck",0,4.18,0,13.92,.18,10.95,TEAL,COAT);
    for(var side of [-1,1]){
      b.part("roof-long-gutter-"+side,side*7.07,3.984,0,.17,.16,11.25,DARK,METAL);
      b.beam("roof-pipe-"+side,[side*6.93,3.95,5.14],[side*6.93,.74,5.14],.105,TEAL,METAL);
      b.part("roof-gutter-cap-"+side,0,3.978,side*5.57,14.12,.16,.13,DARK,METAL);
    }
    for(var x of [-4.9,.2,4.9]){
      b.beam("roof-standing-seam-"+x,[x,4.296,-5.39],[x,4.296,5.37],.058,TEAL,{...METAL,solid:false});
      b.part("under-roof-hanger-"+x,x,3.48,0,.075,.13,10.36,PETROL,METAL);
    }
    b.part("exterior-plate",-.8,3.02,-5.535,4.95,.492,.092,PETROL,COAT);
    b.text("port-watch-title","WIND WATCH",-.8,3.04,-5.629,WHITE,.232,{yaw:Math.PI});
    b.part("entry-number-plate",-6.21,2.58,-5.553,.433,.29,.08,PETROL,COAT);
    b.text("entry-number","03",-6.21,2.583,-5.628,WHITE,.12,{yaw:Math.PI});
    b.part("entry-rain-hood",-5.25,3.68,-5.96,2.98,.102,1.24,TEAL,COAT);
    for(var x of [-6.32,-4.18])
      b.beam("hood-rake-"+x,[x,3.65,-6.45],[x,3.24,-5.5],.098,PETROL,METAL);
    instrumentMast(b);
    fittings(b);
  }
  function instrumentMast(b){
    var x=4.35,y=4.27,z=3.39;
    b.part("mast-anchor",x,y+.056,z,.71,.112,.67,[.38,.411,.388],METAL);
    b.cylinder("mast",x,y+1.95,z,.057,3.9,.057,[.53,.57,.526],METAL);
    b.beam("mast-safety-lanyard",[x,y+.77,z],[x+1.66,y+.014,z-1.13],.032,DARK,METAL);
    b.beam("mast-guy",[x,y+2.45,z],[x-1.52,y+.014,z-1.36],.026,DARK,METAL);
    b.cylinder("anemometer-hub",x,y+3.74,z,.115,.16,.115,SAFETY,METAL);
    for(var i=0;i<3;i++){
      var a=i*Math.PI*2/3,x2=x+Math.cos(a)*.45,z2=z+Math.sin(a)*.45;
      b.beam("anemometer-arm-"+i,[x,y+3.76,z],[x2,y+3.76,z2],.032,TEAL,METAL);
      b.ball("anemometer-bowl-"+i,x2,y+3.79,z2,.125,.073,.11,DARK,METAL);
    }
    b.cylinder("mast-obstruction-light",x,y+4.0,z,.097,.126,.097,[.77,.225,.136],{material:6,emission:.66,solid:false});
    b.part("inspection-cabinet",5.34,y+.34,2.02,.69,.68,.48,TEAL,COAT);
    b.part("inspection-handle",5.49,y+.382,1.754,.08,.042,.045,DARK,METAL);
  }
  function fittings(b){
    for(var [i,x] of [-.85,3.58].entries()){
      b.part("interior-strip-housing-"+i,x,3.431,-1.68,2.24,.10,.114,TEAL,METAL);
      b.part("interior-strip-glow-"+i,x,3.376,-1.68,2.14,.027,.075,[.879,.817,.632],
        {material:6,emission:1.54,parameter:12,solid:false});
    }
    b.part("air-baffle-frame",4.52,2.8,5.003,2.57,.512,.18,DARK,METAL);
    for(var i=0;i<8;i++)
      b.part("air-baffle-slats-"+i,4.52,2.606+i*.054,4.887,2.34,.023,.08,TEAL,
        {...COAT,pitch:.39,solid:false});
    b.part("locker",4.85,1.37,4.90,2.50,1.90,.52,TEAL,COAT);
    for(var i=0;i<3;i++){
      var x=4.07+i*.78;
      b.part("locker-face-"+i,x,1.39,4.614,.752,1.78,.091,i===1?[.36,.44,.349]:PETROL,COAT);
      b.part("locker-pull-"+i,x+.228,1.47,4.535,.042,.154,.058,SAFETY,METAL);
    }
    b.part("bench-base",-1.62,.594,4.66,3.51,.348,.56,DARK,METAL);
    for(var i=0;i<4;i++)
      b.part("bench-top-"+i,-1.62,.834,4.404+i*.167,3.7,.117,.139,[.514,.417,.316],{material:26});
    b.part("desk-base",5.76,.825,1.6,1.34,.81,1.27,PETROL,COAT);
    b.part("desk-top",5.68,1.268,1.6,1.58,.076,1.50,LIGHT,STONE);
    b.part("weather-radio",5.80,1.45,1.84,.65,.264,.402,DARK,COAT);
    b.part("radio-face",5.467,1.443,1.84,.026,.180,.325,INK,METAL);
    for(var i=0;i<4;i++)
      b.part("radio-vent-"+i,5.443,1.409+i*.023,1.859,.019,.007,.173,TEAL,{...METAL,solid:false});
    b.ball("radio-status",5.429,1.493,1.752,.018,.018,.016,[.431,.74,.42],{material:6,emission:1.03,solid:false});
    b.beam("radio-aerial",[6.01,1.54,1.91],[6.055,1.98,1.96],.015,DARK,METAL);
    b.part("ledger",5.29,1.321,1.30,.397,.019,.37,[.811,.760,.61],PAINT);
    for(var i=0;i<5;i++)b.part("ledger-row-"+i,5.286+i*.057,1.333,1.30,.009,.006,.271,[.472,.475,.42],PAINT);
  }

  function serial(e,x,y){
    var marks=[
      [0,0, .077,.02],[-.038,.059,.021,.114],[.038,.059,.021,.114],[0,.118,.077,.02],
      [.094,.090,.019,.072],[.142,.060,.077,.020],[.170,.058,.019,.120]
    ];
    for(var [i,m] of marks.entries())
      e.part("clipboard-serial-"+i,[x+m[0],y+m[1],.733],[m[2],m[3],.011],INK,PAINT);
  }
  function mascot(e){
    var CANVAS=[.319,.502,.491],EDGE=[.206,.358,.35],REFLECT=[.672,.783,.687],
      HELMET=[.88,.645,.248],BOOT=[.23,.274,.263],CHEEK=[.661,.495,.343];
    e.ball("inflated-coat", [0,1.855,0],[.83,1.015,.594],CANVAS,CLOTH);
    e.ball("tail-seam",[0,1.922,-.464],[.527,.699,.194],EDGE,CLOTH);
    e.ball("inflated-shell-head",[0,3.102,0],[.674,.647,.604],REFLECT,CLOTH);
    e.ball("safety-hard-hat",[0,3.607,.014],[.759,.454,.646],HELMET,{material:22,wx:.23,wy:.24});
    e.ball("hard-hat-rim",[0,3.372,.139],[.787,.112,.729],HELMET,METAL);
    e.beam("hat-crown-stitched-rib",[0,3.459,.616],[0,3.961,.031],.054,REFLECT,CLOTH);
    for(var side of [-1,1]){
      var x=side*.289;
      e.ball("wide-eye-"+side,[x,3.124,.542],[.170,.198,.097],WHITE,CLOTH);
      e.ball("dark-pupil-"+side,[x+.023,3.091,.624],[.071,.095,.041],INK,CLOTH);
      e.ball("twinkle-"+side,[x+.042,3.135,.660],[.022,.024,.014],WHITE,CLOTH);
      e.ball("round-cheek-"+side,[side*.407,2.906,.480],[.117,.078,.096],CHEEK,CLOTH);
      e.ball("leg-inflatable-"+side,[side*.393,.734,0],[.365,.690,.346],EDGE,CLOTH);
      e.ball("boot-inflatable-"+side,[side*.393,.233,.208],[.421,.212,.550],BOOT,CLOTH);
      e.beam("reflective-suspender-"+side,[side*.348,2.58,.432],[side*.401,1.48,.517],.115,HELMET,CLOTH);
      e.beam("loose-tether-"+side,[side*.401,.111,-.137],[side*.831,.048,-.82],.034,DARK,CLOTH);
    }
    e.ball("nose-piping",[0,2.960,.608],[.119,.097,.098],CHEEK,CLOTH);
    e.beam("mouth-left",[-.213,2.842,.551],[-.022,2.773,.570],.075,INK,CLOTH);
    e.beam("mouth-right",[-.022,2.773,.570],[.209,2.848,.551],.075,INK,CLOTH);
    e.ball("waving-arm-upper",[-.973,2.080,-.021],[.308,.738,.282],CANVAS,{...CLOTH,roll:-.598});
    e.ball("waving-glove",[-1.410,2.620,.015],[.347,.311,.326],HELMET,CLOTH);
    e.ball("holding-forearm",[.753,1.951,.135],[.295,.605,.282],CANVAS,{...CLOTH,roll:.267});
    e.ball("holding-glove",[.825,1.605,.461],[.260,.249,.258],HELMET,CLOTH);
    e.part("inspection-pad",[.831,1.696,.592],[.963,.917,.117],BOOT,{...COAT,roll:.126,pitch:-.087});
    e.part("inspection-paper",[.825,1.692,.660],[.752,.705,.023],WHITE,{...PAINT,roll:.126,pitch:-.087});
    e.part("inspection-clip",[.776,1.984,.697],[.349,.137,.077],TEAL,{...COAT,roll:.126});
    e.beam("inspection-check-stem",[.573,1.677,.697],[.726,1.509,.705],.071,EDGE,CLOTH);
    e.beam("inspection-check-ascender",[.726,1.509,.705],[1.018,1.806,.677],.071,EDGE,CLOTH);
    serial(e,.740,1.382);
    e.part("waist-reflective-band",[0,1.51,.566],[.92,.127,.11],HELMET,CLOTH);
    e.beam("vent-tube",[.22,.26,-.35],[.58,.10,-.96],.155,BOOT,CLOTH);
  }
  function cart(e,b){
    for(var side of [-1,1]){
      var z=side*.78;
      e.part("wheel-axle-"+side,[0,.236,z],[1.24,.073,.063],DARK,METAL);
      for(var x of [-.53,.53]){
        var at=e.point([x,.237,z]),opts={material:21,pitch:Math.PI/2+(e.pose.pitch||0),roll:Math.PI/2+(e.pose.roll||0),
          yaw:e.pose.yaw||0,solid:false};
        b.cylinder("rubber-wheel-"+side+"-"+x,...at,.194,.099,.197,INK,opts);
        b.cylinder("hubcap-"+side+"-"+x,...at,.093,.106,.094,TEAL,opts);
      }
      e.part("trolley-lower-deck-"+side,[0,.431,z*.74],[1.14,.081,.71],OLDWOOD,COAT);
      e.part("trolley-corner-post-"+side,[side*.49,.872,.735],[.093,.96,.091],PETROL,METAL);
      e.part("trolley-corner-post-rear-"+side,[side*.49,.872,-.735],[.093,.96,.091],PETROL,METAL);
    }
    e.part("trolley-display-side-a",[-.48,.783,0],[.067,.55,1.45],[.564,.513,.366],COAT);
    e.part("trolley-display-side-b",[.48,.783,0],[.067,.55,1.45],[.564,.513,.366],COAT);
    e.part("trolley-enamel-counter",[0,1.309,0],[1.21,.106,1.77],TEAL,COAT);
    e.part("stacked-bowl-bag",[-.272,1.45,.183],[.44,.18,.59],[.743,.691,.532],{material:13});
    e.beam("push-handle-left",[-.50,.95,-.79],[-.50,1.31,-1.13],.084,DARK,METAL);
    e.beam("push-handle-right",[.50,.95,-.79],[.50,1.31,-1.13],.084,DARK,METAL);
    e.beam("handle-grip",[-.50,1.31,-1.13],[.50,1.31,-1.13],.095,RUST,METAL);
  }
  var OLDWOOD=[.438,.364,.267];
  function sign(e){
    for(var side of [-1,1]){
      e.beam("paint-leg-n-"+side,[side*.57,.036,-.46],[side*.57,1.407,0],.065,DARK,METAL);
      e.beam("paint-leg-s-"+side,[side*.57,.036,.46],[side*.57,1.407,0],.065,DARK,METAL);
    }
    e.part("laminated-board",[0,.923,.165],[1.25,.75,.079],SAFETY,{...COAT,pitch:.267});
    e.beam("turn-right-body",[-.34,.888,.194],[.39,.888,.194],.091,PETROL,METAL);
    e.beam("turn-right-top",[.120,1.174,.269],[.39,.888,.194],.091,PETROL,METAL);
    e.beam("turn-right-bottom",[.120,.605,.119],[.39,.888,.194],.091,PETROL,METAL);
  }
  function bin(e){
    e.part("cage-base",[0,.403,0],[.81,.79,.71],PETROL,COAT);
    e.part("weather-lid",[0,.841,-.021],[.87,.105,.78],TEAL,COAT);
    e.beam("lid-grab",[-.153,.895,-.117],[.153,.895,-.117],.066,DARK,METAL);
    for(var i=0;i<4;i++){
      var y=.115+i*.152;
      e.beam("press-line-"+i,[-.386,y,.358],[.386,y,.358],.025,TEAL,METAL);
    }
    e.part("decals",[0,.596,.363],[.364,.144,.011],SAFETY,PAINT);
  }
  function panel(e){
    e.part("rim",[0,.177,0],[1.16,.084,.88],TEAL,{...COAT,roll:.217});
    e.part("face",[0,.225,0],[1.10,.022,.821],SAFETY,{...COAT,roll:.217});
    for(var i=0;i<5;i++)e.part("reinforcement-"+i,[.187*i-.374,.24,.02],[.024,.034,.74],DARK,
      {...METAL,roll:.217});
  }
  function drawProp(b,prop,pose){
    if(prop.kind==="person")return;
    var at={...prop,...pose};
    b.site("tornado-prop-"+prop.id,prop.kind==="mascot"?"充气巡检员":"东港街面陈设",at.x,at.z,"",function(){
      var e=new Actors.Emitter(b,at,"");
      if(prop.kind==="mascot")mascot(e);
      else if(prop.kind==="cart")cart(e,b);
      else if(prop.kind==="sign")sign(e);
      else if(prop.kind==="bin")bin(e);
      else if(prop.kind==="panel")panel(e);
    });
  }
  function author(b){
    b.site(ID,"东港 · 听风值守室",X,Z,"由修造街侧的步道进入，隔着加固观察窗可以看向街面。",shelter,
      {kind:"civic-shelter",bounds:[2097.6,2112.4,-1177,-1155.2]});
  }
  return Object.freeze({SITE:SITE,SPAWNS:SPAWNS,MARKS:MARKS,PASSAGES:PASSAGES,
    insideShelter:insideShelter,author:author,drawProp:drawProp});
});
