/* Public rink-side approach, street link and garden over the pump gallery. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleSwarmSites=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var SITE=Object.freeze({id:"civic-swarm-gate",name:"体育场南街 · 雨洪联络台",x:-508,y:.36,z:-1394});
  var BOUNDS=Object.freeze([SITE.x-34,SITE.x+37,SITE.z-69,SITE.z+43]);
  var DECK=4.90,RAMP_X=27.2,RAMP_FOOT=27,RAMP_HEAD=-20;
  var LAYOUT=Object.freeze({
    rally:[-9,15],approach:[[-9,15],[-4,9],[0,4],[0,0]],
    burrows:[[17.5,30.5],[30,37],[-26,32.5],[24,48]],
    street:[[17.5,30.5],[20,39],[19,46],[14,52],[6,55],[-6,55],[-17,53],[-24,49],[-24,40]],
    cameras:Object.freeze([
      {name:"南街路肩",x:-23.4,y:4.8,z:42.8,yaw:1.38,pitch:-.15},
      {name:"雨水花园上方",x:13,y:6.50,z:-.58,yaw:Math.PI-.12,pitch:-.22}
    ]),
    high:[15,DECK,-8],
    shelter:[[0,0],[0,-2],[0,-5]],
    civilian:[[[-27,43],[-25,35],[-23,25],[-18,22],[-14,20]],[[4,43],[3,34],[-1,27],[-4,22],[-9,20]],
      [[-9,14],[-4,8],[0,4],[0,0],[0,-4]]],
    road:{id:"science-north",x:-2,z:54}
  });
  var GREY=[.51,.535,.518],PALE=[.66,.679,.64],DARK=[.25,.299,.287],GREEN=[.23,.368,.301],
    TURF=[.31,.402,.275],RUST=[.47,.312,.205],BRASS=[.66,.548,.352],
    YELLOW=[.782,.651,.307],GLOW=[.91,.85,.67],GLAZING=[.357,.537,.534];
  var STONE={material:41,wx:1.26,wy:.63},CEMENT={material:24,wx:1.45,wy:1.10},
    METAL={material:21},GRASS={material:7,wx:1.55,wy:1.3},WOOD={material:26},
    LID={material:22,wx:.077,wy:.19,solid:false},GLASS={material:16,solid:false};
  function world(x,z,y=SITE.y){return [SITE.x+x,y,SITE.z+z];}
  function spawn(suffix,name,x,z,aimX,aimZ,y=.034){
    return {id:SITE.id+"-"+suffix,name:"雨洪联络台 · "+name,x:SITE.x+x,y:SITE.y+y,z:SITE.z+z,
      yaw:Math.atan2(aimX-x,z-aimZ),pitch:-.10};
  }
  var SPAWNS=Object.freeze([
    spawn("assembly","南广场集结口",-13,20,-6,7),
    spawn("road","体育场南街人行道",-22,42.7,8,34,.05),
    spawn("deck","雨水花园观察台",13,-8,15,40,DECK)
  ]);
  function path(id,name,points){
    return {id:SITE.id+"-"+id,name:name,site:"metro/"+SITE.id,kind:"walk",precise:true,
      points:points.map(function([x,y,z]){return world(x,z,SITE.y+y);})};
  }
  var PASSAGES=Object.freeze([
    path("street-assembly","体育场南街至集结区",[[-8,.05,44],[-8,.034,39],[-9,.034,25],[-9,.034,15]]),
    path("west-stadium","体育场边环路",[[-33,.034,20],[-33,.034,10],[-33,.034,1],[-33,0,-13],[-45,0,-28]]),
    path("door","泵房接驳路",[[-9,.034,15],[-4,.034,9],[0,.034,4],[0,0,0]]),
    path("deck","雨水花园斜坡",[[22,.034,28],[27.2,.034,27],[27.2,2.22,6],[27.2,DECK,-20],
      [27.2,DECK,-22],[19,DECK,-22],[13,DECK,-8]])
  ]);
  function slab(b,id,x0,x1,z0,z1,top,depth,color=PALE,options=STONE){
    b.part(id,(x0+x1)/2,top-depth/2,(z0+z1)/2,x1-x0,depth,z1-z0,color,options);
  }
  function stripe(b,id,x,z,span,depth,y,color=YELLOW){
    b.part(id,x,y,z,span,.008,depth,color,{material:23,solid:false});
  }
  function railing(b,id,a,c,infill){
    var range=Math.hypot(c[0]-a[0],c[2]-a[2]),steps=Math.ceil(range/2.22);
    for(var h of [.19,1.06]){
      var start=[a[0],a[1]+h,a[2]],end=[c[0],c[1]+h,c[2]];
      b.beam(id+"-beam-"+h,start,end,h>.6?.078:.043,DARK,METAL);
    }
    for(var i=0;i<=steps;i++){
      var f=i/steps,x=a[0]+(c[0]-a[0])*f,y=a[1]+(c[1]-a[1])*f,z=a[2]+(c[2]-a[2])*f;
      b.part(id+"-base-"+i,x,y+.035,z,.159,.07,.16,GREY,METAL);
      b.part(id+"-upright-"+i,x,y+.554,z,.064,1.06,.072,DARK,METAL);
      if(infill&&i<steps){
        var mid=(i+.5)/steps,p=[a[0]+(c[0]-a[0])*mid,a[1]+(c[1]-a[1])*mid+.61,a[2]+(c[2]-a[2])*mid];
        b.part(id+"-baluster-"+i,p[0],p[1],p[2],.041,.78,.041,RUST,METAL);
      }
    }
  }
  function sign(b,id,x,z,y,width,main,sub){
    for(var s of [-1,1]){
      b.part(id+"-socket-"+s,x+s*width*.43,.062,z,.31,.124,.32,GREY,CEMENT);
      b.part(id+"-post-"+s,x+s*width*.43,y*.47,z,.061,y*.94,.067,DARK,METAL);
    }
    b.part(id+"-frame",x,y,z,width,.61,.11,DARK,METAL);
    b.part(id+"-face",x,y,z+.058,width-.09,.54,.015,GREEN,{material:23,solid:false});
    b.text(id+"-title",main,x,y+.078,z+.073,GLOW,.151);
    b.text(id+"-caption",sub,x,y-.151,z+.073,YELLOW,.096);
  }
  function bench(b,id,x,z,y){
    for(var side of [-1,1]){
      b.part(id+"-cast-foot-"+side,x+side*.79,y+.253,z,.10,.506,.49,DARK,METAL);
      b.beam(id+"-back-stay-"+side,[x+side*.79,y+.46,z-.18],[x+side*.79,y+.92,z-.28],.052,DARK,METAL);
    }
    for(var i=0;i<4;i++)b.part(id+"-slat-"+i,x,y+.48,z+(i-1.5)*.112,1.98,.046,.096,[.502,.406,.286],WOOD);
    for(var i=0;i<3;i++)b.part(id+"-back-"+i,x,y+.62+i*.119,z-.258,1.99,.099,.060,[.522,.415,.291],WOOD);
  }
  function landscape(b,id,x,z,y,scale){
    var bed=1.28*scale,seam=.21*scale;
    slab(b,id+"-stone-lip",x-bed,x+bed,z-bed,z+bed,y+seam,seam,PALE,CEMENT);
    slab(b,id+"-bed",x-bed+.12,x+bed-.12,z-bed+.12,z+bed-.12,y+seam+.012,.035,TURF,GRASS);
    b.tree(id+"-elm",x,z,[[0,0,0,.09,scale*3.18,-.13,.132*scale],
      [.06,scale*1.98,-.07,-.9*scale,scale*3.86,.23,.075*scale],
      [.08,scale*2.07,-.10,.82*scale,scale*4.13,-.28,.058*scale]],
      [[-.73*scale,scale*3.36,.17,1.27*scale,1.38*scale,1.17*scale],
        [.79*scale,scale*3.62,-.18,1.39*scale,1.36*scale,1.20*scale],
        [.11,scale*4.11,.08,1.36*scale,1.10*scale,1.23*scale]],[.281,.413,.278],y+seam);
  }
  function intake(b,id,x,z,width,depth){
    b.part(id+"-concrete-flange",x,.038,z,width,.015,depth,GREY,{...CEMENT,solid:false});
    b.part(id+"-fitted-grating",x,.046,z,width-.12,.014,depth-.14,DARK,LID);
    b.part(id+"-central-spline",x,.058,z,.052,.012,depth-.14,GREY,{...METAL,solid:false});
    for(var i=0;i<4;i++){
      var dx=(i%2?1:-1)*(width/2-.10),dz=(i>1?1:-1)*(depth/2-.09);
      b.cylinder(id+"-bolt-"+i,x+dx,.057,z+dz,.022,.014,.022,BRASS,{...METAL,solid:false});
    }
  }
  function forecourt(b){
    slab(b,"public-paving",-34,37,-1.05,42.65,.034,.56,GREY,STONE);
    slab(b,"west-footway",-34,-27,-30,-1.05,.034,.13,PALE,STONE);
    slab(b,"front-vestibule",-3.07,3.07,-.25,7.9,.036,.095,PALE,STONE);
    var cuts=[[-25,-18],[-8,-2],[2,12],[22,34]];
    for(var z of [9.3,17.9,27.4,37.5])for(var [a,c] of cuts){
      b.part("drainage-strip-"+z+"-"+a,(a+c)*.5,.041,z,c-a,.016,.10,DARK,LID);
    }
    for(var i=0;i<12;i++){
      var x=-8+Math.sin(i/11*1.52)*8.53,z=16.1-i*1.30;
      if(i%3===1){
        b.beam("route-chevron-L-"+i,[x-.38,.044,z+.29],[x,.044,z-.24],.069,YELLOW,{material:23,solid:false});
        b.beam("route-chevron-R-"+i,[x+.38,.044,z+.29],[x,.044,z-.24],.069,YELLOW,{material:23,solid:false});
      }else stripe(b,"route-centre-"+i,x,z,.071,.54,.044,YELLOW);
    }
    stripe(b,"assembly-box-label",-9,17.65,5.32,.085,.043);
    stripe(b,"assembly-box-west",-11.65,15.0,.085,5.3,.043);
    stripe(b,"assembly-box-east",-6.35,15.0,.085,5.3,.043);
    sign(b,"assembly-identification",-17.2,21.43,2.19,2.70,"ASSEMBLY","SOUTH FORECOURT");
    sign(b,"garden-direction",31.2,23.55,2.23,2.82,"RAMP / GARDEN","PUBLIC DECK");
    sign(b,"lower-direction",4.37,9.85,2.15,2.86,"PUMP GALLERY","LOWER ENTRANCE");
    intake(b,"east-intake",17.5,30.5,3.91,3.56);
    intake(b,"street-intake",30,37,3.13,2.65);
    intake(b,"west-intake",-26,32.5,2.6,3.2);
    for(var [i,x] of [-30.9,7.1,31.8].entries()){
      var z=[11.2,23.1,11.4][i];
      landscape(b,"street-elm-"+i,x,z,.034,1.08+i*.08);
      bench(b,"tree-seat-"+i,x+(i===2?-2.5:2.53),z,.038);
    }
  }
  function forecourtShelter(b){
    var x=-21.5,z=15.6;
    slab(b,"shelter-platform",x-4.57,x+4.57,z-3.06,z+3.06,.09,.07,PALE,STONE);
    for(var sx of [-1,1])for(var sz of [-1,1]){
      var zx=x+sx*4.23,zz=z+sz*2.68;
      b.part("shelter-plinth-"+sx+"-"+sz,zx,.14,zz,.26,.28,.27,GREY,CEMENT);
      b.beam("shelter-column-"+sx+"-"+sz,[zx,.18,zz],[zx,3.23+sx*.09,zz],.119,RUST,METAL);
    }
    for(var i=0;i<9;i++){
      var a=x-4.72+i*1.13,y=3.27+(a-x)*.022;
      b.part("folded-shelter-canopy-"+i,a,y,z,1.16,.095,6.01,i%2?[.422,.403,.352]:[.492,.469,.385],{...METAL,roll:.025});
      b.beam("shelter-rib-"+i,[a,y-.14,z-3.04],[a,y-.14,z+3.04],.067,DARK,METAL);
    }
    for(var i=0;i<4;i++){
      var a=x-3.12+i*2.10;
      b.part("shelter-screen-"+i,a,1.14,z-2.64,2.02,1.65,.039,GLAZING,GLASS);
      b.part("shelter-screen-stile-"+i,a-1.02,1.22,z-2.64,.074,1.95,.08,DARK,METAL);
    }
    bench(b,"shelter-bench-west",x-2.35,z-2.0,.09);
    bench(b,"shelter-bench-east",x+1.89,z-2.0,.09);
    b.part("shelter-map",x-4.17,1.65,z+.58,.09,.78,1.01,DARK,METAL);
    b.part("shelter-map-insert",x-4.113,1.65,z+.58,.036,.64,.88,[.704,.724,.629],{material:23,solid:false});
    for(var a of [-24.6,-18.45])b.part("porch-lamp-"+a,a,3.09,z+.92,.72,.06,.12,GLOW,{material:6,emission:1.63,parameter:5.0,solid:false});
  }
  function retainingShell(b){
    slab(b,"planted-cloister-deck",-18.4,24.77,-68.6,.22,DECK,.456,PALE,CEMENT);
    var foot=4.42,wallTop=foot*.5;
    b.part("lower-retaining-wall-west",-18.18,wallTop,-34.32,.46,foot,68.28,GREY,CEMENT);
    b.part("lower-retaining-wall-east",24.53,wallTop,-34.32,.46,foot,68.28,GREY,CEMENT);
    b.part("lower-retaining-wall-north",3.18,wallTop,-68.38,43.17,foot,.43,GREY,CEMENT);
    for(var [side,a,c] of [["west",-18.45,-2.16],["east",2.16,24.76]]){
      b.part("entrance-wing-"+side,(a+c)*.5,wallTop,.006,c-a,foot,.391,GREY,CEMENT);
      for(var j=0;j<Math.floor((c-a)/2.35);j++){
        var x=a+.63+j*2.35,h=j%3===0?2.88:3.32;
        b.part("weathered-rib-"+side+"-"+j,x,h*.5,.262,.12,h,.17,[.428,.473,.441],CEMENT);
      }
      b.part("plinth-band-"+side,(a+c)*.5,.28,.24,c-a,.56,.09,DARK,CEMENT);
    }
    for(var side of [-1,1])b.part("portal-liner-"+side,side*2.12,1.87,.14,.14,3.74,.62,[.321,.386,.351],METAL);
    b.part("portal-lintel",0,3.76,.14,4.45,.23,.57,[.331,.387,.340],METAL);
    b.part("portal-blade",0,3.31,1.25,5.27,.09,2.47,DARK,METAL);
    b.part("portal-label-plate",0,3.49,2.47,4.81,.31,.097,GREEN,METAL);
    b.text("portal-label","PUMP GALLERY",0,3.58,2.535,GLOW,.214);
    for(var side of [-1,1]){
      b.part("portal-small-light-"+side,side*1.31,3.27,1.84,.73,.055,.19,GLOW,{material:6,emission:1.91,parameter:4.78,solid:false});
    }
  }
  function ramp(b){
    var half=2.35,a=[RAMP_X-half,.034,RAMP_FOOT],c=[RAMP_X+half,.034,RAMP_FOOT],
      d=[RAMP_X+half,DECK,RAMP_HEAD],e=[RAMP_X-half,DECK,RAMP_HEAD];
    b.triangle("outer-grade-a",[a,c,d],PALE,STONE);
    b.triangle("outer-grade-b",[a,d,e],PALE,STONE);
    for(var side of [-1,1]){
      var x=RAMP_X+side*(half-.09),start=[x,.034,RAMP_FOOT],end=[x,DECK,RAMP_HEAD];
      b.beam("incline-edge-"+side,[x,-.061,RAMP_FOOT],[x,DECK-.096,RAMP_HEAD],.213,GREY,CEMENT);
      railing(b,"ramp-rail-"+side,start,end,true);
      for(var i=0;i<8;i++){
        var f=(i+1)/9,y=.034+(DECK-.034)*f,z=RAMP_FOOT+(RAMP_HEAD-RAMP_FOOT)*f;
        b.part("ramp-pier-"+side+"-"+i,x-.25*side,y*.5-.07,z,.36,y+.05,.41,GREY,CEMENT);
      }
    }
    slab(b,"deck-ramp-landing",21,29.56,-25.15,RAMP_HEAD,DECK,.30,PALE,STONE);
    railing(b,"ramp-landing-front",[24.7,DECK,-20.09],[26.04,DECK,-20.09],false);
    railing(b,"ramp-landing-east",[29.45,DECK,-20.0],[29.45,DECK,-25.10],true);
    railing(b,"ramp-landing-north",[29.45,DECK,-25.10],[24.65,DECK,-25.10],true);
  }
  function deckGarden(b){
    var railPaths=[
      [[-18.17,DECK,-68.38],[-18.17,DECK,.04]], [[-18.17,DECK,.04],[24.55,DECK,.04]],
      [[24.55,DECK,.04],[24.55,DECK,-19.92]], [[24.55,DECK,-25.27],[24.55,DECK,-68.38]],
      [[-18.17,DECK,-68.38],[24.55,DECK,-68.38]]
    ];
    for(var [i,[a,c]] of railPaths.entries())railing(b,"roof-perimeter-"+i,a,c,true);
    for(var [i,x,z] of [[0,-12.8,-7.3],[1,-12.8,-19.6],[2,-12.8,-32.8],[3,18.4,-37.2],[4,16.2,-58.2]]){
      landscape(b,"garden-elm-"+i,x,z,DECK,1.12);
      bench(b,"upper-bench-"+i,x+(x<0?2.4:-2.4),z,DECK);
    }
    slab(b,"sunken-planting-edge",-8.9,8.6,-62.6,-38.3,DECK+.32,.32,PALE,CEMENT);
    slab(b,"sunken-planting-soil",-8.68,8.38,-62.38,-38.52,DECK+.336,.037,TURF,GRASS);
    for(var i=0;i<15;i++){
      var z=-61.5+1.49*i,x=Math.sin(i*.8)*3.9;
      for(var j of [-1,1])b.ball("sedge-"+i+"-"+j,x+j*.81,DECK+.54,z,.38,.35,.23,[.391,.478,.266],{...GRASS,solid:false});
    }
    b.part("upper-deck-edge-line",1.40,DECK+.021,-2.03,37.67,.012,.078,YELLOW,{material:23,solid:false});
  }
  function observationCameras(b){
    LAYOUT.cameras.forEach(function(cam,i){
      var base=i===0?.048:DECK;
      b.cylinder("survey-mast-"+i,cam.x,(base+cam.y)*.5,cam.z,.052,cam.y-base,.052,DARK,METAL);
      b.part("survey-mast-foot-"+i,cam.x,base+.069,cam.z,.28,.138,.28,GREY,CEMENT);
      b.part("survey-head-"+i,cam.x,cam.y,cam.z,.23,.168,.33,PALE,{...METAL,yaw:Math.PI-cam.yaw,pitch:cam.pitch});
      var sign=cam.yaw;
      b.part("survey-lens-"+i,cam.x+Math.sin(sign)*.177,cam.y-.011,cam.z-Math.cos(sign)*.177,
        .132,.10,.019,[.125,.183,.166],{...METAL,yaw:Math.PI-sign,pitch:cam.pitch,solid:false});
    });
  }
  function author(b){
    b.site(SITE.id,SITE.name,SITE.x,SITE.z,"体育场和南街之间的雨水花园、应急集结台与可步行进入的泵廊入口。",function(){
      b.atElevation(SITE.y,function(){
        forecourt(b);
        forecourtShelter(b);
        retainingShell(b);
        ramp(b);
        deckGarden(b);
        observationCameras(b);
      });
    },{kind:"landmark"});
  }
  return Object.freeze({SITE:SITE,LAYOUT:LAYOUT,BOUNDS:BOUNDS,SPAWNS:SPAWNS,PASSAGES:PASSAGES,author:author,world:world});
});
