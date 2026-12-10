/* Architecture, furniture and operational fixtures above the villa's lower level. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleVillaHouse=api;
})(typeof self!=="undefined"?self:globalThis,function(){
  "use strict";

  var FLOOR=3.60,UPPER=7.60;
  var GARAGE=Object.freeze({x0:14.215,x1:23.825,z:16.72,bottom:FLOOR,height:3.50});
  var MARKS=Object.freeze({
    lights:Object.freeze([1.91,4.94,14.45]),
    garage:Object.freeze([12.91,4.93,13.37]),
    bedroom:Object.freeze([19.8,8.74,-9.96]),
    gallery:Object.freeze([-9.75,5.11,-14.2]),
    car:Object.freeze([18.25,3.60,5.25])
  });
  var WALK=Object.freeze({
    entrance:[[0,FLOOR,19],[0,FLOOR,14],[0,FLOOR,0],[0,FLOOR,-13.6]],
    lower:[[0,FLOOR,14],[-5,FLOOR,12],[-17,FLOOR,11.42],[-17,FLOOR,7.1]],
    stairs:[[0,FLOOR,12],[-9.25,FLOOR,10.55],[-9.25,UPPER,-1.80],[-9.25,UPPER,-14.45]],
    bedroom:[[-9.25,UPPER,-14.45],[8.7,UPPER,-14.45],[18.8,UPPER,-14.45],[19.8,UPPER,-10.72]],
    driveway:[[18.25,FLOOR,20],[18.25,FLOOR,5.25]]
  });
  var STONE=[.755,.699,.587],PEARL=[.789,.764,.682],GRAIN=[.546,.405,.274],
    DARK=[.176,.210,.199],BRONZE=[.589,.469,.303],GLAZE=[.444,.619,.609],
    LINEN=[.788,.714,.579],INDIGO=[.245,.369,.396],OLIVE=[.338,.412,.303],
    TERRACOTTA=[.686,.409,.271],MALACHITE=[.258,.385,.337],ASH=[.600,.637,.598];
  var MASON={material:24,wx:1.54,wy:1.28},
    TRAVERTINE={material:41,wx:1.72,wy:1.62},
    TIMBER={material:26,wx:.48,wy:2.33},
    ALUMINIUM={material:21,wx:2.26,wy:.29},
    GLASS={material:16},TRIM={...ALUMINIUM,solid:false},
    RUG={material:27,wx:.65,wy:.76,solid:false},
    CLOTH={material:27,wx:.47,wy:.56},
    ENAMEL={material:23,wx:1.03,wy:.67},
    LIGHT={material:6,emission:.3,solid:false};

  function box(b,id,x0,x1,y0,y1,z0,z1,tint,material){
    b.part(id,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,tint,material);
  }
  function slab(b,id,x0,x1,z0,z1,top,deep,tint,material){
    box(b,id,x0,x1,top-deep,top,z0,z1,tint,material);
  }
  function xWall(b,id,a,c,y0,y1,z,tint=PEARL,material=MASON){
    box(b,id,a,c,y0,y1,z-.19,z+.19,tint,material);
  }
  function zWall(b,id,a,c,y0,y1,x,tint=PEARL,material=MASON){
    box(b,id,x-.19,x+.19,y0,y1,a,c,tint,material);
  }
  function frameAcross(b,id,a,c,y0,y1,z,step){
    var mid=(a+c)/2,wide=c-a,tall=y1-y0;
    b.part(id+"-pane",mid,(y1+y0)/2,z,wide,tall,.085,GLAZE,GLASS);
    for(var i=0;i<=step;i++){
      var x=a+wide*i/step;
      b.part(id+"-mullion-"+i,x,(y1+y0)/2,z,.13,tall,.21,DARK,ALUMINIUM);
    }
    for(var y of [y0,y1])b.part(id+"-sill-"+y,mid,y,z,wide+.19,.12,.26,BRONZE,TRIM);
  }
  function frameAlong(b,id,a,c,y0,y1,x,step){
    var mid=(a+c)/2,wide=c-a,tall=y1-y0;
    b.part(id+"-pane",x,(y1+y0)/2,mid,.085,tall,wide,GLAZE,GLASS);
    for(var i=0;i<=step;i++){
      var z=a+wide*i/step;
      b.part(id+"-mullion-"+i,x,(y1+y0)/2,z,.21,tall,.13,DARK,ALUMINIUM);
    }
    for(var y of [y0,y1])b.part(id+"-sill-"+y,x,y,mid,.26,.12,wide+.19,BRONZE,TRIM);
  }
  function glazeRail(b,id,a,c){
    var x0=a[0],y=a[1],z0=a[2],x1=c[0],z1=c[2],dist=Math.hypot(x1-x0,z1-z0);
    var count=Math.ceil(dist/2.55);
    if(Math.abs(x0-x1)>.02)frameAcross(b,id,x0,x1,y+.115,y+1.10,z0,count);
    else frameAlong(b,id,z0,z1,y+.115,y+1.10,x0,count);
  }
  function paving(b){
    var strip=[
      ["west",-26.7,-19.05,-17.6,17.3],["west-hole-top",-19.05,-14.95,6.05,17.3],
      ["west-hole-back",-19.05,-14.95,-17.6,-5.15],["living",-14.95,13.54,-17.6,17.3],
      ["east-room",13.54,25.7,-17.6,1.81],["garage",13.54,25.7,1.81,17.3]
    ];
    strip.forEach(function([id,x0,x1,z0,z1]){
      slab(b,"floor-"+id,x0,x1,z0,z1,FLOOR,.44,id==="garage"?ASH:STONE,
        id==="garage"?{material:24,wx:2.3,wy:1.48}:TRAVERTINE);
    });
    for(var x=-13.8;x<13;x+=2.34){
      b.part("stitch-x-"+x,x,FLOOR+.01,0,.027,.009,33.1,[.396,.339,.254],{...ENAMEL,solid:false});
    }
    for(var z=-16;z<17;z+=2.54){
      b.part("stitch-z-"+z,-.97,FLOOR+.01,z,25.9,.009,.022,[.396,.339,.254],{...ENAMEL,solid:false});
    }
    glazeRail(b,"b1-west",[-19.09,FLOOR,-5.19],[-19.09,FLOOR,6.04]);
    glazeRail(b,"b1-east",[-14.91,FLOOR,-5.19],[-14.91,FLOOR,6.04]);
    glazeRail(b,"b1-north",[-19.09,FLOOR,-5.19],[-14.91,FLOOR,-5.19]);
    for(var z=-4.8;z<6.1;z+=.91){
      b.part("stair-hole-inlay-"+z,-19.23,FLOOR+.018,z,.04,.018,.67,BRONZE,TRIM);
    }
  }
  function westWing(b){
    zWall(b,"quarry-backbone",-17.60,16.80,FLOOR,7.53,-26.1,STONE);
    xWall(b,"west-front-stone",-26.1,-16.82,FLOOR,7.49,16.71,STONE);
    frameAcross(b,"west-entry-slot",-16.80,-12.0,FLOOR+.12,7.40,16.71,2);
    xWall(b,"west-entry-cedar",-12,-8.6,FLOOR,7.49,16.71,GRAIN,TIMBER);
    xWall(b,"west-window-to-core",-8.6,-6.70,FLOOR,7.49,16.71,PEARL);
    xWall(b,"west-rear-corner",-26.15,-21.27,FLOOR,7.62,-17.24);
    frameAcross(b,"dining-window",-21.27,-6.24,FLOOR+.09,7.57,-17.22,5);
    slab(b,"cedar-west-overhang",-27.02,-22.83,-18.07,17.21,8.05,.46,DARK,ALUMINIUM);
    slab(b,"cedar-south-overhang",-22.83,-7.69,13.39,17.21,8.05,.46,DARK,ALUMINIUM);
    slab(b,"cedar-north-overhang",-22.83,-7.69,-18.07,-17.29,8.05,.46,DARK,ALUMINIUM);
    for(var z=-17;z<17;z+=.50){
      b.part("outside-cedar-"+z,-26.41,5.6,z,.22,3.97,.205,GRAIN,TIMBER);
    }
    for(var x=-26.0;x<-16.9;x+=1.21){
      b.part("quarried-coping-"+x,x,4.15,16.94,1.15,.048,.095,BRONZE,TRIM);
    }
  }
  function coreWalls(b){
    frameAcross(b,"entry-west-glass",-6.70,-2.45,3.66,7.06,16.71,2);
    frameAcross(b,"entry-east-glass",2.45,9.94,3.66,7.06,16.71,3);
    for(var x of [-2.48,2.48]){
      b.part("door-jamb-"+x,x,5.32,16.71,.158,3.43,.34,BRONZE,ALUMINIUM);
    }
    b.part("door-lintel",0,7.115,16.71,5.12,.27,.44,BRONZE,ALUMINIUM);
    frameAcross(b,"atrium-entry-top",-6.70,9.94,7.20,10.65,16.71,6);
    xWall(b,"front-service-return",9.94,13.48,FLOOR,7.46,16.71,GRAIN,TIMBER);
    frameAcross(b,"atrium-rear-glass",-6.24,13.47,FLOOR+.09,10.72,-17.22,8);
    slab(b,"entry-awning",-7.35,12.9,13.7,17.80,7.43,.23,PEARL,TRAVERTINE);
    for(var x=-6.8;x<12.3;x+=.23){
      b.part("canopy-lath-"+x,x,7.18,15.64,.112,.085,4.24,GRAIN,{...TIMBER,solid:false});
    }
    var posts=[[-6.48,-13.55],[10.98,-13.55],[-6.48,10.18],[11.48,10.18]];
    posts.forEach(function([x,z],i){
      b.part("atrium-column-"+i,x,7.24,z,.28,7.28,.67,DARK,ALUMINIUM);
      b.part("atrium-bronze-foot-"+i,x,3.82,z,.39,.40,.78,BRONZE,TRIM);
    });
  }
  function eastWing(b){
    zWall(b,"garage-side",1.43,16.78,FLOOR,7.52,25.21,STONE);
    xWall(b,"portal-west-reveal",13.39,14.10,FLOOR,7.20,16.71,STONE);
    xWall(b,"portal-east-reveal",23.94,25.22,FLOOR,7.20,16.71,STONE);
    xWall(b,"portal-beam",13.39,25.22,7.10,7.73,16.71,DARK,ALUMINIUM);
    xWall(b,"garage-rear",13.40,25.22,FLOOR,7.55,1.57,ASH);
    zWall(b,"garage-divider-front",7.64,16.86,FLOOR,7.51,13.48,DARK);
    zWall(b,"garage-divider-rear",1.60,5.19,FLOOR,7.51,13.48,STONE);
    box(b,"garage-interior-lintel",13.29,13.67,6.38,7.51,5.19,7.64,STONE,MASON);
    frameAlong(b,"media-side-glass",-16.88,1.37,FLOOR+.27,7.42,25.20,6);
    frameAcross(b,"media-rear-glass",13.47,25.20,FLOOR+.27,7.42,-17.22,4);
    for(var x of [14.12,23.93]){
      b.part("garage-door-channel-"+x,x,5.39,16.75,.11,3.49,.21,BRONZE,ALUMINIUM);
      b.part("garage-track-"+x,x,7.029,14.58,.14,.12,4.53,BRONZE,TRIM);
    }
    slab(b,"garage-roof",13.12,26.12,1.63,17.58,8.02,.47,PEARL,TRAVERTINE);
    for(var j=0;j<8;j++){
      b.part("garage-metal-sill-"+j,14.28+j*1.33,FLOOR+.028,17.14,.63,.015,.14,BRONZE,TRIM);
    }
    for(var x of [15.20,20.27,23.82]){
      b.part("parking-bar-"+x,x,FLOOR+.011,8.74,.08,.016,8.13,[.74,.63,.37],TRIM);
    }
    for(var i=0;i<5;i++){
      var x=15.01+i*1.9;
      b.part("garage-base-cabinet-"+i,x,4.04,2.20,1.77,.86,.76,DARK,ENAMEL);
      b.part("garage-drawer-"+i,x,4.23,2.60,1.70,.23,.049,ASH,TRIM);
      b.part("garage-pull-"+i,x,4.23,2.66,.41,.051,.045,BRONZE,TRIM);
    }
    for(var z of [6.4,10.65,14.4]){
      b.part("garage-batten-case-"+z,19.29,7.33,z,7.47,.14,.13,DARK,ALUMINIUM);
      b.part("garage-batten-lens-"+z,19.29,7.245,z,6.96,.039,.065,PEARL,TRIM);
    }
  }
  function upperStairs(b){
    var bottom=9.80,top=-1.09,steps=25,rise=(UPPER-FLOOR)/steps,run=(bottom-top)/steps;
    for(var i=0;i<steps;i++){
      var nz=bottom-(i+1)*run,sz=bottom-i*run,y=FLOOR+(i+1)*rise;
      slab(b,"upper-tread-"+i,-10.89,-7.61,nz,sz+.011,y,.28,i%3===1?LINEN:PEARL,TRAVERTINE);
      b.part("upper-noseline-"+i,-9.25,y+.012,sz-.044,3.23,.016,.061,BRONZE,TRIM);
    }
    for(var x of [-10.89,-7.61]){
      b.beam("upper-stringer-"+x,[x,FLOOR-.18,bottom],[x,UPPER-.24,top],.23,DARK,ALUMINIUM);
      b.beam("upper-grasp-"+x,[x,FLOOR+1.06,bottom],[x,UPPER+1.06,top],.094,BRONZE,ALUMINIUM);
      for(var i=0;i<=steps;i+=3){
        var z=bottom-(i+.08)*run,y=FLOOR+i*rise;
        b.part("upper-picket-"+x+"-"+i,x,y+.49,z,.075,.98,.074,DARK,ALUMINIUM);
      }
    }
  }
  function upperShell(b){
    var upper=[
      ["west-salon",-22.81,-11.11,-17.28,13.27],
      ["west-bridge",-11.11,-6.51,-17.28,-1.09],
      ["approach-lip",-11.11,-6.51,10.03,13.27],
      ["rear-gallery",-6.51,13.16,-17.28,-12.67],
      ["suite",13.16,25.2,-17.28,1.67]
    ];
    upper.forEach(function([id,x0,x1,z0,z1]){
      slab(b,"upper-"+id,x0,x1,z0,z1,UPPER,.39,PEARL,TRAVERTINE);
      b.part("upper-fascia-"+id,(x0+x1)/2,UPPER-.22,z1,(x1-x0),.23,.16,GRAIN,TIMBER);
    });
    glazeRail(b,"rear-overlook",[-6.49,UPPER,-12.65],[13.15,UPPER,-12.65]);
    glazeRail(b,"west-atrium",[-6.48,UPPER,-12.63],[-6.48,UPPER,-1.08]);
    glazeRail(b,"west-long-stair-void",[-11.18,UPPER,-1.03],[-11.18,UPPER,10.00]);
    glazeRail(b,"stair-foot-overhang",[-11.18,UPPER,10.03],[-6.51,UPPER,10.03]);
    glazeRail(b,"front-west-edge",[-22.79,UPPER,13.22],[-6.51,UPPER,13.22]);
    frameAcross(b,"upper-under-timber-rear",-22.81,-6.24,UPPER+.10,10.78,-17.22,6);
    frameAlong(b,"upper-west-window",-16.8,13.21,UPPER+.1,10.78,-22.81,6);
    frameAcross(b,"upper-west-front",-22.75,-11.18,UPPER+.10,10.78,13.27,4);
    frameAcross(b,"suite-rear-window",13.17,25.20,UPPER+.10,10.78,-17.22,4);
    frameAlong(b,"suite-side-glass",-17.17,1.64,UPPER+.14,10.81,25.20,6);
    frameAcross(b,"suite-south-window",13.19,25.20,UPPER+.09,10.78,1.63,5);
    zWall(b,"suite-entry-north",-17.13,-16.12,UPPER,10.77,13.43,GRAIN,TIMBER);
    zWall(b,"suite-entry-south",-13.13,1.56,UPPER,10.77,13.43,GRAIN,TIMBER);
    box(b,"suite-door-crown",13.24,13.62,10.03,10.80,-16.13,-13.13,DARK,ALUMINIUM);
    upperStairs(b);
  }
  function detailedRoof(b){
    var roofBands=[
      ["upper-west",-23.35,-7.18,-17.87,13.63,11.25],
      ["upper-rear",-7.2,13.14,-17.88,-7.57,11.42],
      ["upper-front",-7.20,13.11,4.86,17.48,11.42],
      ["lantern-left",-7.2,-4.7,-7.58,4.88,11.42],
      ["lantern-right",5.34,13.16,-7.58,4.88,11.42],
      ["bed-suite",13.09,26.09,-17.87,2.14,11.24]
    ];
    roofBands.forEach(function([id,x0,x1,z0,z1,y]){
      slab(b,"roof-"+id,x0,x1,z0,z1,y,.385,PEARL,TRAVERTINE);
      b.part("roof-drip-"+id,(x0+x1)/2,y-.18,z1,(x1-x0)+.12,.37,.17,BRONZE,ALUMINIUM);
    });
    slab(b,"rain-skylight",-4.73,5.36,-7.60,4.89,11.29,.11,GLAZE,GLASS);
    for(var x=-4.71;x<5.37;x+=1.66){
      b.part("lantern-rib-"+x,x,11.23,-1.38,.094,.22,12.49,DARK,ALUMINIUM);
    }
    for(var [i,y,z] of [[0,10.93,-7.57],[1,10.93,4.86]]){
      b.part("lantern-cedar-case-"+i,.30,y,z,10.56,.28,.22,GRAIN,TIMBER);
    }
    for(var i=0;i<6;i++){
      var x=-3.30+i*1.36,y=9.78-.14*(i%3);
      b.beam("atrium-pendant-cable-"+i,[x,11.16,-.95],[x,y+.12,-.95],.026,DARK,ALUMINIUM);
      b.cylinder("atrium-pendant-bronze-"+i,x,y,-.95,.37,.27,.37,BRONZE,ALUMINIUM);
      b.cylinder("atrium-pendant-glass-"+i,x,y-.14,-.95,.263,.077,.263,LINEN,GLASS);
    }
  }
  function bookcase(b,id,x,y,z,w,shelves){
    box(b,id+"-back",x-w/2,x+w/2,y,y+2.44,z-.24,z-.10,GRAIN,TIMBER);
    for(var i=0;i<shelves;i++){
      var shelf=y+.14+i*.43;
      b.part(id+"-shelf-"+i,x,shelf,z,w,.063,.46,BRONZE,TIMBER);
      for(var j=0;j<13;j++){
        var q=x-w*.43+j*w*.066,thick=.096+(j%3)*.021,h=.19+((j*3+i)%5)*.026;
        b.part(id+"-book-"+i+"-"+j,q,shelf+.039+h/2,z+.055,thick,h,.21,
          [INDIGO,LINEN,OLIVE,TERRACOTTA][(j+i)%4],{...CLOTH,solid:false,roll:j%5===3?.11:0});
      }
    }
    for(var s of [-1,1])b.part(id+"-side-"+s,x+s*(w/2-.038),y+1.22,z,.075,2.44,.46,GRAIN,TIMBER);
  }
  function couch(b,id,x,y,z,w,d,facing){
    b.part(id+"-shadow",x,y+.22,z,w-.2,.25,d-.10,DARK,ALUMINIUM);
    b.part(id+"-base",x,y+.41,z,w,.30,d,LINEN,CLOTH);
    var count=Math.max(1,Math.round(w/1.3));
    for(var i=0;i<count;i++){
      var a=x-w/2+(i+.5)*w/count;
      b.part(id+"-seat-"+i,a,y+.603,z+facing*.105,w/count-.066,.183,d-.24,LINEN,CLOTH);
      b.part(id+"-back-"+i,a,y+.965,z-facing*(d/2-.13),w/count-.066,.66,.26,LINEN,{...CLOTH,pitch:facing*.15});
      if(i%2===0){
        b.part(id+"-pillow-"+i,a+.14,y+.91,z-facing*(d/2-.31),.43,.42,.21,
          i%3===0?INDIGO:TERRACOTTA,{...CLOTH,pitch:facing*.18,roll:i%3===0?.20:-.2});
      }
    }
    for(var s of [-1,1])b.part(id+"-boucle-arm-"+s,x+s*(w/2-.11),y+.72,z,.25,.48,d,LINEN,CLOTH);
  }
  function chair(b,id,x,y,z,yaw){
    b.part(id+"-seat",x,y+.515,z,.62,.125,.61,GRAIN,{...TIMBER,yaw});
    var c=Math.cos(yaw),s=Math.sin(yaw);
    b.part(id+"-back",x-s*.27,y+.843,z-c*.27,.585,.52,.105,LINEN,{...CLOTH,yaw,pitch:-.105});
    for(var a of [-.235,.235])for(var q of [-.23,.23]){
      b.part(id+"-leg-"+a+"-"+q,x+a*c+q*s,y+.249,z+q*c-a*s,.056,.5,.056,DARK,{...ALUMINIUM,yaw});
    }
  }
  function planter(b,id,x,y,z,w,h){
    b.cylinder(id+"-planter",x,y+.28,z,w,.54,w,STONE,{...MASON,parameter:.92});
    b.cylinder(id+"-soil",x,y+.55,z,w*.85,.035,w*.85,[.287,.244,.163],{material:24,solid:false});
    for(var i=0;i<5;i++){
      var a=i*1.257,p=x+Math.sin(a)*w*.71,q=z+Math.cos(a)*w*.71;
      b.beam(id+"-stem-"+i,[x,y+.55,z],[p,y+h*(.77+.05*i),q],.035,OLIVE,{...TIMBER,solid:false});
      b.ball(id+"-leaf-"+i,p,y+h*(.74+.05*i),q,w*.53,.11,w*.68,
        i%2?MALACHITE:OLIVE,{material:4,detail:4,solid:false,pitch:.52,yaw:a});
    }
  }
  function furnishedGround(b){
    b.part("entry-inlay",0,FLOOR+.023,12.98,3.92,.019,4.88,INDIGO,RUG);
    b.part("hall-wall-switch-block",2.52,4.73,14.45,.42,2.26,.49,GRAIN,TIMBER);
    b.part("hall-switch",2.278,4.94,14.45,.064,.19,.19,BRONZE,TRIM);
    b.part("hall-switch-inset",2.24,4.94,14.45,.019,.087,.077,DARK,TRIM);
    b.part("garage-switch",13.25,4.93,13.37,.089,.23,.22,BRONZE,TRIM);
    b.part("garage-switch-inset",13.20,4.93,13.37,.028,.097,.088,DARK,TRIM);
    planter(b,"entry-planter",-3.87,FLOOR,13.85,.60,1.78);
    planter(b,"living-planter",11.80,FLOOR,-10.87,.62,2.28);
    b.part("living-rug",6.30,FLOOR+.026,1.97,8.37,.031,10.00,INDIGO,RUG);
    for(var j=0;j<7;j++){
      b.part("carpet-stripe-"+j,6.30,FLOOR+.043,1.97-4.27+j*1.42,8.26,.008,.03,LINEN,RUG);
    }
    couch(b,"main-couch",7.0,FLOOR,5.34,6.62,1.58,-1);
    couch(b,"rear-facing-couch",7.0,FLOOR,-1.10,5.11,1.51,1);
    b.cylinder("black-walnut-coffee-table",7.21,4.06,2.0,1.74,.125,.90,GRAIN,TIMBER);
    b.cylinder("coffee-table-foot",7.21,3.81,2,.177,.46,.35,BRONZE,ALUMINIUM);
    b.part("coffee-art-book",6.60,4.141,2.12,.46,.042,.32,TERRACOTTA,{...CLOTH,solid:false,yaw:.113});
    b.cylinder("coffee-water-glass",7.68,4.197,1.74,.087,.152,.088,GLAZE,{...GLASS,solid:false});
    b.part("chimney-base",11.96,4.07,2.05,1.26,.69,2.81,STONE,MASON);
    b.part("chimney-hood",12.12,6.38,2.05,1.07,2.92,2.24,DARK,MASON);
    b.part("hearth-back",12.06,4.62,2.06,.38,.38,1.93,DARK,ALUMINIUM);
    b.part("hearth-screen",11.65,4.65,2.06,.06,.42,2.05,GLAZE,GLASS);
    for(var j=0;j<5;j++){
      b.ball("hearth-stone-"+j,11.91,4.485,1.33+j*.36,.11,.12,.15,
        j%2?BRONZE:MALACHITE,{material:24,solid:false});
    }
    var tableX=-11.9,tableZ=-10.19;
    b.part("dining-table",tableX,FLOOR+.861,tableZ,4.18,.12,1.36,GRAIN,TIMBER);
    for(var x of [-1.48,1.48]){
      b.part("dining-foot-"+x,tableX+x,3.99,tableZ,.16,.78,.73,DARK,ALUMINIUM);
    }
    for(var i=-1;i<=1;i++){
      chair(b,"dining-front-"+i,tableX+i*1.31,FLOOR,tableZ+1.03,Math.PI);
      chair(b,"dining-rear-"+i,tableX+i*1.31,FLOOR,tableZ-1.03,0);
      b.cylinder("dining-plate-"+i,tableX+1.30*i,4.535,tableZ+.4,.135,.03,.135,LINEN,{...ENAMEL,solid:false});
    }
    b.cylinder("dining-vase",tableX,4.66,tableZ,.12,.28,.127,MALACHITE,{...ENAMEL,solid:false});
    b.part("kitchen-slab",-22.13,FLOOR+.98,-11.7,6.34,.13,1.19,STONE,TRAVERTINE);
    for(var j=0;j<5;j++){
      var x=-24.60+j*1.176;
      b.part("kitchen-cabinet-"+j,x,FLOOR+.44,-11.72,1.12,.85,1.01,GRAIN,TIMBER);
      b.part("kitchen-handle-"+j,x,FLOOR+.76,-11.14,.41,.046,.047,BRONZE,TRIM);
    }
    b.part("kitchen-basin",-23.96,FLOOR+1.059,-11.71,.95,.033,.57,ASH,TRIM);
    b.beam("kitchen-spout",[-23.96,FLOOR+1.05,-12.02],[-23.96,FLOOR+1.43,-12.02],.027,BRONZE,ALUMINIUM);
    b.beam("kitchen-tap-reach",[-23.96,FLOOR+1.43,-12.02],[-23.96,FLOOR+1.43,-11.72],.027,BRONZE,ALUMINIUM);
    b.part("landscape-console",MARKS.gallery[0],FLOOR+.66,-15.02,3.71,.66,.59,GRAIN,TIMBER);
    b.part("landscape-console-top",MARKS.gallery[0],4.65,-15.04,3.78,.16,.69,STONE,TRAVERTINE);
    b.part("landscape-reader-column",MARKS.gallery[0],4.93,-14.75,.18,.52,.22,BRONZE,ALUMINIUM);
    b.part("landscape-readout",MARKS.gallery[0],5.11,-14.40,.84,.42,.086,MALACHITE,TRIM);
    for(var i=0;i<4;i++){
      b.part("landscape-screen-line-"+i,MARKS.gallery[0],5.01+i*.061,-14.35,.5+i*.07,.016,.02,GLAZE,LIGHT);
    }
    b.part("media-wool-carpet",20.21,FLOOR+.021,-7.66,7.16,.019,9.08,OLIVE,RUG);
    couch(b,"cinema-seat",20.04,FLOOR,-6.98,6.14,1.48,-1);
    b.part("media-console",20.3,4.07,-13.56,7.03,.78,.74,GRAIN,TIMBER);
    b.part("media-screen",20.3,5.80,-13.56,5.99,2.77,.18,DARK,ALUMINIUM);
    b.part("media-screen-facet",20.3,5.80,-13.452,5.68,2.34,.032,INDIGO,TRIM);
    for(var x of [16.4,24.20])b.part("hifi-"+x,x,5.18,-13.52,.53,2.51,.63,DARK,ALUMINIUM);
  }
  function furnishedUpper(b){
    bookcase(b,"library-wall",-17.82,UPPER,10.73,6.37,5);
    b.part("library-rug",-17.73,UPPER+.023,5.16,7.06,.018,6.37,OLIVE,RUG);
    couch(b,"library-banquette",-17.07,UPPER,7.42,4.34,1.29,-1);
    b.part("reading-table",-17.05,UPPER+.47,4.88,2.06,.12,1.12,STONE,TRAVERTINE);
    b.cylinder("reading-table-base",-17.05,UPPER+.229,4.88,.29,.46,.29,BRONZE,ALUMINIUM);
    planter(b,"library-planter",-20.40,UPPER,2.72,.56,1.81);
    planter(b,"overlook-planter",10.72,UPPER,-15.85,.39,1.63);
    b.part("upper-suite-bed-platform",19.49,UPPER+.218,-6.27,3.24,.39,2.89,GRAIN,TIMBER);
    b.part("upper-suite-bed",19.49,UPPER+.535,-6.26,3.10,.267,2.72,LINEN,CLOTH);
    b.part("upper-suite-headboard",19.49,UPPER+.91,-4.84,3.12,1.79,.28,GRAIN,TIMBER);
    b.part("suite-duvet",19.49,UPPER+.716,-6.57,3.03,.12,2.06,[.648,.660,.570],CLOTH);
    for(var s of [-1,1]){
      b.part("suite-pillow-"+s,19.49+s*.75,UPPER+.754,-5.37,1.16,.19,.52,
        LINEN,{...CLOTH,pitch:.18,roll:s*.069});
      b.part("suite-wood-nightstand-"+s,19.49+s*2.19,UPPER+.39,-5.43,.69,.73,.58,GRAIN,TIMBER);
      b.cylinder("suite-lamp-shade-"+s,19.49+s*2.19,UPPER+1.17,-5.43,.23,.22,.23,PEARL,GLASS);
    }
    b.part("suite-rest-bench",19.49,UPPER+.31,-8.36,2.74,.59,.56,MALACHITE,CLOTH);
    b.part("suite-rug",19.45,UPPER+.017,-6.52,7.83,.022,6.30,LINEN,RUG);
    b.part("suite-switch-stand",MARKS.bedroom[0],UPPER+.49,-9.42,.255,.95,.20,BRONZE,ALUMINIUM);
    b.part("suite-switch-bezel",MARKS.bedroom[0],MARKS.bedroom[1],-9.53,.43,.24,.08,DARK,ALUMINIUM);
    b.part("suite-switch-button",MARKS.bedroom[0],MARKS.bedroom[1],-9.585,.13,.11,.029,BRONZE,TRIM);
    for(var i=0;i<5;i++){
      var x=15.91+i*1.66;
      b.part("suite-door-closet-"+i,x,UPPER+1.16,-.13,1.61,2.27,.74,GRAIN,TIMBER);
      b.part("suite-door-handle-"+i,x+.54,UPPER+1.11,-.528,.055,.31,.052,BRONZE,TRIM);
    }
  }
  function shell(b){
    paving(b);
    westWing(b);
    coreWalls(b);
    eastWing(b);
    upperShell(b);
    detailedRoof(b);
    furnishedGround(b);
    furnishedUpper(b);
  }
  function author(b,site){
    b.site("villa-main-house","云序山居",site.x,site.z,
      "横跨山脚的住宅，沿挑空厅可以走到玻璃起居廊、独立睡房和并列车库。",
      function(){b.atElevation(site.y,function(){shell(b);});},{kind:"landmark"});
  }
  function bulb(b,id,x,y,z,tone,power,radius){
    b.part(id,x,y,z,.10,.074,.10,tone,{material:6,emission:power,parameter:radius,solid:false});
  }
  function garagePanel(b,open){
    var n=7,low=GARAGE.bottom+.095,stack=GARAGE.bottom+GARAGE.height-.03,slat=.483;
    var x=(GARAGE.x0+GARAGE.x1)/2,width=GARAGE.x1-GARAGE.x0;
    for(var i=0;i<n;i++){
      var vertical=low+(i+.5)*slat+(stack-low)*open;
      var fold=0,z=GARAGE.z;
      if(vertical>stack){
        z-=vertical-stack;
        fold=Math.min(Math.PI*.5,(vertical-stack)/.35*Math.PI*.5);
        vertical=stack;
      }
      b.part("sectional-slat-"+i,x,vertical,z,width,.47,.105,
        i%3===0?BRONZE:DARK,{...ALUMINIUM,pitch:fold});
      var rise=.137*Math.cos(fold)-.061*Math.sin(fold);
      var depth=.137*Math.sin(fold)+.061*Math.cos(fold);
      b.part("sectional-brass-strip-"+i,x,vertical+rise,z+depth,width-.11,.023,.026,BRONZE,{...TRIM,pitch:fold});
    }
  }
  function draw(b,site,view={}){
    var raw=view.garageOpen,open=typeof raw==="boolean"?(raw?1:0):Math.max(0,Math.min(1,Number(raw)||0));
    var night=Boolean(view.dark),lit=view.livingLights===undefined?night:Boolean(view.livingLights);
    b.site("villa-house-live","云序山居室内灯与车库门",site.x,site.z,
      "庭院投下夕照，车库卷节沿着两条铜色轨道收至天花。",
      function(){
        b.atElevation(site.y,function(){
          garagePanel(b,open);
          if(lit){
            for(var i=0;i<6;i++){
              var x=-3.30+i*1.36,y=9.57-.14*(i%3);
              bulb(b,"pendant-live-"+i,x,y,-.95,[1.0,.820,.561],1.31,8.7);
            }
            bulb(b,"dining-light",-11.88,7.13,-10.12,[1.0,.850,.639],1.61,9.8);
            bulb(b,"foyer-light",0,7.14,13.39,[.988,.890,.724],1.61,8.3);
            bulb(b,"window-wall-light",-21.94,7.14,-11.32,[1.0,.864,.652],1.31,9.0);
            for(var s of [-1,1])
              bulb(b,"nightstand-warmth-"+s,19.49+s*2.19,UPPER+1.22,-5.43,
                [1.0,.740,.472],1.52,6.2);
            for(var i=0;i<5;i++){
              var x=-4.79+i*3.41;
              b.part("gallery-footlight-"+i,x,UPPER+.034,-12.93,2.04,.020,.058,
                [.926,.758,.480],{material:6,emission:.57,solid:false});
            }
          }
          if(night||open>.14)for(var z of [6.4,10.65,14.4]){
            bulb(b,"garage-live-"+z,19.29,7.18,z,[.904,.930,.827],1.19,8.3);
          }
          bulb(b,"living-control",2.206,4.937,14.45,lit?[.331,.943,.626]:[.738,.507,.269],.66,0);
          bulb(b,"door-control",13.149,4.93,13.37,open>.9?[.331,.943,.626]:[.738,.507,.269],.72,0);
        });
      },{kind:"building"});
  }
  return Object.freeze({FLOOR:FLOOR,UPPER:UPPER,GARAGE:GARAGE,MARKS:MARKS,WALK:WALK,author:author,draw:draw});
});
