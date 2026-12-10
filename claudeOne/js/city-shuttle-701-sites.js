/* Woodline service yard and public viewing route. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttle701Sites=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var SITE=Object.freeze({id:"west-701-yard",name:"山海绿廊 · 林缘 701 场",x:-2330,y:.34,z:-760});
  var BOUNDS=Object.freeze([SITE.x-42,SITE.x+44,SITE.z-30,SITE.z+32]);
  var ENTRY_ROUTE=Object.freeze([[0,0,18],[0,0,28],[0,.005,53],[0,.012,70],
    [0,.017,94],[0,.030,109.8],[0,.07,113.8],[0,.07,115.8]].map(Object.freeze));
  var CONCRETE={material:24,wx:1.92,wy:1.40},PAVING={material:41,wx:1.63,wy:1.38};
  var TRAIL={material:7,wx:2.7,wy:1.48},METAL={material:21,wx:.32,wy:.23};
  var CORRUGATED={material:22,wx:.17,wy:.64},ROOF={material:27,wx:1.1,wy:1.8};
  var OPAQUE={material:23,wx:.71,wy:1.26},PLANK={material:26,wx:.87,wy:.72};
  var GRATE={material:10,wx:.126,wy:.14,detail:4};
  var GROUND=[.337,.363,.305],PAVE=[.476,.502,.443],DARK=[.184,.234,.218];
  var IRON=[.341,.363,.333],RUST=[.493,.326,.218],MOSS=[.293,.353,.239];
  var AMBER=[.818,.645,.338],LIGHT=[.925,.896,.724],CHALK=[.765,.795,.683];
  var PEAT=[.285,.292,.194],STONE=[.415,.439,.370],GLASS=[.516,.683,.612];
  function world(x,y,z){return [SITE.x+x,SITE.y+y,SITE.z+z];}
  function spawn(suffix,name,x,y,z,focusX,focusZ,pitch){
    return Object.freeze({id:SITE.id+"-"+suffix,name:SITE.name+" · "+name,x:SITE.x+x,y:SITE.y+y,
      z:SITE.z+z,yaw:Math.atan2(focusX-x,z-focusZ),pitch:pitch});
  }
  var SPAWNS=Object.freeze([
    spawn("approach","林道入口",-2,0,25,-24,5,-.022),
    spawn("feed-view","喂养观测廊",-26.7,0,12,-22.8,-4,-.084),
    spawn("press-view","压壳观测窗",4,0,12,3.5,-5,-.062),
    spawn("road","横街人行道",0,.07,115.8,0,25,-.022)
  ]);
  function passage(suffix,name,points){
    return Object.freeze({id:SITE.id+"-"+suffix,site:"metro/"+SITE.id,name:name,kind:"walk",precise:true,
      points:Object.freeze(points.map(function(p){return Object.freeze(world(p[0],p[1],p[2]));}))});
  }
  var PASSAGES=Object.freeze([
    passage("access","北侧人行道与 701 场接驳路",ENTRY_ROUTE),
    passage("viewing","喂养区到入罐台的观测廊",[[-34,0,12],[-22.5,0,12],
      [0,0,12],[16,0,12],[32,0,12]]),
    passage("north-verge","西城联络横街北侧人行道",[[-12,.07,115.8],[0,.07,115.8],[12,.07,115.8]])
  ]);

  function slab(b,id,x0,x1,z0,z1,top,depth,tint,material){
    b.part(id,(x0+x1)*.5,top-depth*.5,(z0+z1)*.5,x1-x0,depth,z1-z0,tint,material);
  }
  function quad(b,id,vertices,tint,material){
    b.triangle(id+"-a",[vertices[0],vertices[1],vertices[2]],tint,material);
    b.triangle(id+"-b",[vertices[0],vertices[2],vertices[3]],tint,material);
  }
  function bolt(b,id,x,y,z){
    b.cylinder(id,x,y,z,.048,.038,.048,IRON,METAL);
  }
  function yardGround(b){
    slab(b,"machine-foundation",-39.90,39.9,-21.7,8.25,0,.31,GROUND,CONCRETE);
    slab(b,"public-concourse",-39.9,39.9,8.25,17.6,0,.31,PAVE,PAVING);
    slab(b,"entry-apron",-39.9,39.9,17.6,29.6,0,.31,STONE,CONCRETE);
    for(var x=-39,i=0;x<39;x+=4.8,i++){
      b.part("saw-cut-"+i,x,.004,13,.022,.007,9.26,DARK,{...CONCRETE,solid:false});
      b.part("saw-cut-yard-"+i,x,.004,23.6,.036,.007,11.1,DARK,{...CONCRETE,solid:false});
      if(i%3===1)b.part("shallow-patch-"+i,x+.7,.004,18.83,.93,.007,.72,GROUND,{...CONCRETE,solid:false});
    }
    for(var z of [8.53,16.94]){
      b.part("rolled-lane-mark-"+z,0,.009,z,77.4,.009,.082,AMBER,{...OPAQUE,solid:false});
      for(var j=0;j<16;j++){
        var a=-37.8+j*4.7;
        for(var side of [-1,1])
          b.beam("grate-"+z+"-"+j+"-"+side,[a,.023,z+side*.171],[a+.82,.023,z+side*.171],.031,IRON,{...METAL,solid:false});
        b.part("drain-"+z+"-"+j,a+.41,.007,z+.172,.801,.012,.292,DARK,
          {material:22,wx:.086,wy:.193,solid:false});
      }
    }
    for(var k=0;k<7;k++){
      var offset=-36+k*12.0;
      b.part("parking-chevron-"+k,offset,.013,26.2,2.87,.011,.081,CHALK,{...OPAQUE,solid:false});
      b.part("parking-return-"+k,offset+1.43,.013,24.91,.081,.011,2.64,CHALK,{...OPAQUE,solid:false});
    }
    for(var i=1;i<ENTRY_ROUTE.length;i++){
      var a=ENTRY_ROUTE[i-1],c=ENTRY_ROUTE[i],width=i===7?3.15:i===6?2.97:2.86;
      var mat=i>=6?PAVING:TRAIL,tint=i>=6?PAVE:[.422,.395,.298];
      quad(b,"tracked-access-"+i,[[-width,a[1]-.004,a[2]],[-width,c[1],c[2]],[width,c[1],c[2]],[width,a[1]-.004,a[2]]],tint,mat);
      if(i<6)for(var side of [-1,1]){
        b.beam("track-lip-"+i+"-"+side,[side*(width-.025),a[1]-.045,a[2]],
          [side*(width-.025),c[1]-.037,c[2]],.081,GROUND,{...TRAIL,solid:false});
      }
    }
    for(var i=0;i<17;i++){
      var z=31.16+i*4.3,x=.19*Math.sin(i*2.23),y=z<53?-.028:z<71?-.046:-.060;
      b.part("middle-gravel-ridge-"+i,x,y,z,.44+i%3*.074,.015,.85+(i%5)*.16,
        [.378,.375,.295],{...TRAIL,solid:false,yaw:.075*Math.cos(i*8.7)});
    }
  }
  function fieldTree(b,id,x,z,scale,base=-.065,pale=false){
    var bark=pale?[.356,.345,.278]:[.236,.258,.194];
    var twig=pale?[.326,.333,.229]:[.277,.328,.215];
    b.beam(id+"-stem",[x,base,z],[x-.17*scale,base+3.1*scale,z+.16*scale],.235*scale,bark,PLANK);
    for(var [j,side] of [-1,1].entries()){
      b.beam(id+"-branch-"+side,[x,base+1.85*scale,z],[x+side*.86*scale,base+3.56*scale,z-side*.21*scale],
        .107*scale,bark,{...PLANK,solid:false});
      b.ball(id+"-outer-crown-"+side,x+side*.77*scale,base+(3.42+j*.26)*scale,z-side*.27*scale,
        scale*(.73+j*.16),scale*(1.05+j*.13),scale*(.91-j*.11),twig,{...TRAIL,solid:false});
    }
    b.ball(id+"-leader",x-.31*scale,base+4.04*scale,z+.19*scale,
      .76*scale,1.17*scale,.77*scale,pale?[.398,.428,.258]:MOSS,{...TRAIL,solid:false});
  }
  function boundsAndField(b){
    for(var [i,[x,z,s]] of [[-37.7,-24.4,1.24],[-31.6,-25.2,.89],[-22.9,-27.8,1.21],[-14.1,-24.7,1.13],
      [15.5,-26.2,.99],[22.0,-27.5,1.21],[41,-24.2,1.37],[-41.2,7.35,.86],[41.7,14.9,1.16],
      [-12.84,45.7,.98],[13.3,54,1.08],[-17.4,71.6,1.4],[16.2,81.3,1.14],[8.6,97.0,.97],[-9.7,104.8,.9]].entries())
      fieldTree(b,"windbreak-"+i,x,z,s,-.067,i%4===0);
    for(var i=0;i<31;i++){
      var z=32+i*2.54,x=(i%2?-1:1)*(5.8+(i*4.88)%9);
      b.ball("tuft-"+i,x,.050,z, .27+(i%5)*.093,.18+(i%3)*.06,.55+(i%6)*.081,
        i%4?MOSS:PEAT,{...TRAIL,solid:false,yaw:i*.45});
      if(i%6===2)b.ball("path-edge-gravel-"+i,x*.68,-.037,z+.55,.26,.117,.27,STONE,{...TRAIL,solid:false});
    }
    for(var side of [-1,1]){
      var lateral=side*40.52,spacing=3.90;
      for(var i=0;i<12;i++){
        var z=-19.52+i*spacing;
        b.part("boundary-post-"+side+"-"+i,lateral,1.087,z,.096,2.18,.095,IRON,METAL);
        b.part("boundary-base-"+side+"-"+i,lateral,.089,z,.277,.178,.277,STONE,CONCRETE);
      }
      b.part("wire-mesh-"+side,lateral,1.238,1.93,.068,1.72,42.86,IRON,GRATE);
      b.beam("wire-mesh-top-"+side,[lateral,2.16,-19.52],[lateral,2.16,23.38],.072,IRON,METAL);
      b.beam("wire-mesh-foot-"+side,[lateral,.3,-19.52],[lateral,.3,23.38],.052,IRON,METAL);
    }
    for(var x of [-4.53,4.53]){
      b.part("yard-gate-pier-"+x,x,2.254,29.22,.32,4.51,.32,IRON,METAL);
      b.part("yard-gate-foot-"+x,x,.186,29.22,.59,.37,.58,STONE,CONCRETE);
      b.part("yard-pier-band-"+x,x,1.056,29.22,.347,.16,.35,AMBER,OPAQUE);
    }
    b.beam("yard-gate-spreader",[-4.52,4.40,29.22],[4.52,4.40,29.22],.278,IRON,METAL);
    b.part("yard-gate-sign",0,4.026,29.39,5.88,.604,.165,DARK,METAL);
    b.text("yard-gate-701","701  /  SERVICE YARD",0,4.042,29.49,CHALK,.222);
    for(var side of [-1,1]){
      b.cylinder("yard-gate-globe-"+side,side*3.52,3.80,29.35,.113,.168,.12,AMBER,
        {material:6,emission:.77,parameter:5.7,solid:false});
      b.beam("gate-bracket-"+side,[side*4.43,3.29,29.22],[side*3.41,4.37,29.22],.095,RUST,METAL);
    }
    b.part("roadside-stake",-2.24,.689,111.11,.092,1.30,.088,IRON,METAL);
    b.part("roadside-marker",-2.24,1.434,111.24,1.59,.43,.124,DARK,METAL);
    b.text("roadside-number","701", -2.24,1.44,111.33,CHALK,.178);
  }
  function post(b,id,x,z,height){
    b.part(id+"-pedestal",x,.250,z,.687,.50,.71,STONE,CONCRETE);
    b.part(id+"-post",x,(height+.45)*.5,z,.267,height-.45,.285,IRON,METAL);
    b.part(id+"-cap",x,height-.073,z,.418,.185,.46,DARK,METAL);
    for(var side of [-1,1])bolt(b,id+"-bolt-"+side,x+.229*side,.469,z+.232);
  }
  function latticeRoof(b,id,left,right,zBack,zFront,base){
    var depth=zFront-zBack,zRidge=zBack+depth*.48,ridge=base+1.39;
    var seamW=right-left,leftInside=left+.018,rightInside=right-.018;
    var bays=Math.ceil(seamW/5.55);
    for(var i=0;i<bays;i++){
      var x0=left+i*seamW/bays,x1=left+(i+1)*seamW/bays,tint=i%3===0?[.343,.392,.372]:[.302,.348,.331];
      quad(b,id+"-roof-back-"+i,[[x0,base+.07,zBack],[x0,ridge,zRidge],[x1,ridge,zRidge],[x1,base+.07,zBack]],tint,
        {...ROOF,solid:false});
      quad(b,id+"-roof-front-"+i,[[x0,ridge,zRidge],[x0,base,zFront],[x1,base,zFront],[x1,ridge,zRidge]],tint,
        {...ROOF,solid:false});
      var x=x0+.004;
      b.beam(id+"-roof-seam-back-"+i,[x,base+.108,zBack],[x,ridge+.062,zRidge],.11,DARK,{...METAL,solid:false});
      b.beam(id+"-roof-seam-front-"+i,[x,ridge+.062,zRidge],[x,base+.069,zFront],.11,DARK,{...METAL,solid:false});
      b.beam(id+"-ceiling-tie-"+i,[x,base-.16,zBack+.21],[x,base-.16,zFront-.16],.144,IRON,METAL);
      b.beam(id+"-ceiling-brace-"+i,[x,base-.139,zFront-2.01],[x,ridge-.12,zRidge],.081,RUST,METAL);
      if(i%2===0){
        var lampZ=zFront-.37,lightX=(x0+x1)*.5;
        b.part(id+"-lamp-cap-"+i,lightX,base-.36,lampZ,.66,.155,.37,DARK,METAL);
        b.part(id+"-lamp-diffuser-"+i,lightX,base-.444,lampZ,.53,.038,.31,LIGHT,
          {material:6,emission:1.47,parameter:15.0,solid:false});
      }
    }
    for(var [i,[z,y]] of [[zBack,base],[zRidge,ridge],[zFront,base]].entries())
      b.beam(id+"-roof-longitudinal-"+i,[leftInside,y+.061,z],[rightInside,y+.061,z],i===1?.177:.215,
        i===1?IRON:DARK,METAL);
    b.beam(id+"-front-gutter",[left,base-.19,zFront+.145],[right,base-.19,zFront+.145],.249,IRON,METAL);
  }
  function rearWall(b,id,left,right,height){
    var w=right-left,x=(left+right)*.5,z=-16.58;
    var glassY=height-1.16,sill=glassY-.395,head=glassY+.395;
    b.part(id+"-foot-wall",x,.912,z,w,1.82,.34,STONE,CONCRETE);
    b.part(id+"-upper-wall",x,(1.79+sill)*.5,z,w,sill-1.79,.273,IRON,CORRUGATED);
    b.part(id+"-wall-head",x,(head+height)*.5,z,w,height-head,.273,IRON,CORRUGATED);
    var count=Math.floor(w/4.16),spacing=w/count,jamb=(spacing-2.24)*.5;
    for(var i=0;i<count;i++){
      var at=left+(i+.5)*spacing;
      b.part(id+"-wall-column-"+i,at,1.8,z-.17,.159,3.57,.278,DARK,METAL);
      for(var s of [-1,1])
        b.part(id+"-wall-pane-jamb-"+i+"-"+s,at+s*(1.12+jamb*.5),glassY,z,jamb,.801,.273,IRON,CORRUGATED);
      b.part(id+"-wall-inspection-pane-"+i,at,glassY,z-.051,2.24,.79,.041,GLASS,
        {material:16,solid:false});
      b.beam(id+"-wall-pane-rail-"+i,[at-1.143,head,z+.144],
        [at+1.143,head,z+.144],.079,DARK,METAL);
      b.part(id+"-wall-pane-mullion-"+i,at,glassY,z+.09,.081,.869,.151,IRON,METAL);
      if(i%3===1)b.part(id+"-weathered-base-panel-"+i,at,.623,z-.178,2.59,1.04,.018,GROUND,{...CONCRETE,solid:false});
    }
  }
  function dispatchYard(b){
    var x=36.38,z=-11.72;
    for(var j=0;j<3;j++){
      var a=x+j*1.65,tall=3.75+j*.38;
      b.cylinder("rear-air-stack-"+j,a,tall*.5,z,.248,tall,.248,IRON,{...CORRUGATED,solid:true});
      b.cylinder("rear-stack-neck-"+j,a,tall-.10,z,.29,.25,.29,DARK,METAL);
      b.cylinder("rear-stack-brow-"+j,a,tall+.13,z,.405,.095,.405,RUST,METAL);
    }
    b.part("yard-water-cistern-housing",31.32,1.06,-21.43,7.2,2.12,3.67,IRON,CORRUGATED);
    b.part("rear-pump-plinth",31.32,.148,-21.43,7.46,.296,4.0,STONE,CONCRETE);
    b.part("yard-cistern-door",31.87,1.06,-19.582,1.78,1.67,.045,DARK,METAL);
    b.beam("yard-cistern-pipe-a",[31.22,2.10,-21.86],[31.22,3.06,-21.86],.254,RUST,METAL);
    b.beam("yard-cistern-pipe-b",[31.22,3.06,-21.86],[37.2,3.06,-21.86],.254,RUST,METAL);
    b.beam("yard-cistern-pipe-c",[37.2,3.06,-21.86],[37.2,3.06,-15.9],.254,RUST,METAL);
    for(var x of [33.6,37.2]){
      b.part("yard-cistern-pipe-stay-"+x,x,1.55,-21.86,.118,3.10,.118,IRON,METAL);
      b.cylinder("yard-cistern-pipe-retainer-"+x,x,3.065,-21.86,.158,.091,.158,DARK,METAL);
    }
  }
  function facility(b){
    var zones=[
      ["brood-west",-35.58,-8.34,7.96,"01  /  FEED GALLERY"],
      ["works-east",-8.31,35.70,8.32,"02  /  PRESS  +  03  /  FILL"]
    ];
    for(var [id,left,right,height,title] of zones){
      rearWall(b,id,left,right,height);
      latticeRoof(b,id,left-.42,right+.42,-17.02,7.56,height);
      var span=right-left,cx=(left+right)*.5,z=7.47;
      b.part(id+"-view-fascia",cx,height-.562,z,span,.97,.164,DARK,METAL);
      b.text(id+"-view-sign",title,cx,height-.57,z+.105,CHALK,.395);
      for(var s of [left,right])post(b,id+"-front-upright-"+s,s,7.35,height-.128);
    }
    for(var x of [-35.61,35.72]){
      var side=x<0?-1:1;
      b.part("end-wall-plinth-"+side,x,1.112,-4.94,.33,2.22,22.35,STONE,CONCRETE);
      b.part("end-wall-siding-"+side,x,4.83,-4.96,.32,5.30,22.35,IRON,CORRUGATED);
      for(var i=0;i<6;i++)
        b.part("end-wall-exterior-fold-"+side+"-"+i,x+side*.194,3.92,-14.73+i*3.12,.084,5.48,.089,RUST,METAL);
      b.beam("rain-chain-upright-"+side,[x+side*.268,7.61,7.49],[x+side*.268,.33,7.49],.124,IRON,METAL);
    }
    dispatchYard(b);
  }
  function author(b){
    b.site(SITE.id,SITE.name,SITE.x,SITE.z,"旧林务支路接入 701 场，沿连续观测廊可往返于喂养区、压壳间与入罐台。",function(){
      b.atElevation(SITE.y,function(){
        yardGround(b);
        boundsAndField(b);
        facility(b);
      });
    },{kind:"landmark",bounds:BOUNDS});
  }
  return Object.freeze({SITE:SITE,BOUNDS:BOUNDS,SPAWNS:SPAWNS,ENTRY_ROUTE:ENTRY_ROUTE,PASSAGES:PASSAGES,author:author});
});
