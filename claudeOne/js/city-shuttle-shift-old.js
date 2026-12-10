/* The food window and attached tenements on the service side of the shift lane. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-alley"):root.CityShuttleAlley);
  if(node)module.exports=api;
  if(root)root.CityShuttleShiftOld=api;
})(typeof window!=="undefined"?window:globalThis,function(Alley){
  "use strict";
  var STALL=-13.6,FACE=4.48,BACK=15.6,PI=Math.PI;
  var LIME=[.564,.548,.475],PLASTER=[.461,.471,.420],BRICK=[.423,.345,.306],
    MORTAR=[.333,.342,.306],BITUMEN=[.249,.248,.212],MOSS=[.327,.358,.301],
    CERAMIC=[.610,.633,.557],DARK=[.173,.218,.203],OXIDE=[.420,.259,.175],
    IRON=[.342,.378,.355],STAINLESS=[.465,.510,.502],GLASS=[.230,.288,.262],TABLE=[.465,.373,.279],
    TILE_RIM=[.308,.459,.462];
  var CONCRETE={material:24,wx:1.11,wy:.92},TILE={material:23,wx:.16,wy:.165},
    TILE_LIGHT={...TILE,solid:false},ASPHALT={material:27,wx:1.72,wy:1.17,solid:false},
    PIPE={material:21},TRIM={...PIPE,solid:false},RIB={material:22,wx:.078,wy:.117},
    WOOD={material:26,wx:.47,wy:.26},METAL={material:21,wx:.42,wy:.28},PANE={material:16,solid:false};
  var BLOCKS=[
    {id:"repair",x:-23.01,width:7.42,face:4.91,back:14.3,levels:4,palette:[.499,.466,.381],sign:28},
    {id:"noodles",x:STALL,width:7.32,face:FACE,back:BACK,levels:5,palette:[.530,.528,.448],sign:2},
    {id:"sundries",x:-5.49,width:7.3,face:4.77,back:16.32,levels:3,palette:[.485,.505,.442],sign:43}
  ];
  var AIR_WINDOWS=[
    {x:-24.68,y:5.04,z:4.73,color:[1,.79,.57],room:"workbench"},
    {x:-21.34,y:7.81,z:4.73,color:[.75,.80,.66],room:"bedroom"},
    {x:-15.25,y:5.04,z:4.30,color:[1,.81,.53],room:"supper"},
    {x:-11.95,y:7.81,z:4.30,color:[.70,.77,1],room:"television"},
    {x:-15.25,y:10.58,z:4.30,color:[.93,.73,.49],room:"balcony"},
    {x:-7.13,y:7.81,z:4.59,color:[.91,.75,.48],room:"stairs"}
  ];
  function slab(b,id,x,y,z,w,h,d,tint,material){
    b.part(id,x,y,z,w,h,d,tint,material||CONCRETE);
  }
  function bounds(b,id,x0,x1,y0,y1,z0,z1,tint,material){
    slab(b,id,(x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5,x1-x0,y1-y0,z1-z0,tint,material);
  }
  function pipe(b,id,points,width,tint){
    points.slice(1).forEach(function(p,i){b.beam(id+"-"+i,points[i],p,width,tint,PIPE);});
    for(var i=1;i<points.length-1;i++){
      var p=points[i];
      b.ball(id+"-elbow-"+i,p[0],p[1],p[2],width*.62,width*.62,width*.62,tint,TRIM);
    }
  }
  function shopThreshold(b){
    bounds(b,"measured-lintel-apron",-17.3,-10.0,-.067,.049,2.13,7.35,PLASTER,CONCRETE);
    bounds(b,"old-wall-flags",-26.68,-17.4,-.073,.041,2.28,4.91,LIME,CONCRETE);
    bounds(b,"shop-end-flags",-9.20,-1.84,-.072,.038,2.27,4.86,PLASTER,CONCRETE);
    for(var i=0;i<11;i++){
      var x=-26.42+i*2.18;
      b.part("curb-trench-"+i,x,.042,2.25,2.14,.032,.34,BITUMEN,ASPHALT);
      b.part("trench-inner-"+i,x,.059,2.24,2.10,.026,.084,[.294,.302,.273],TRIM);
      if(i%3!==1)continue;
      b.part("inspection-grate-"+i,x,.067,2.262,.66,.021,.247,IRON,RIB);
      for(var j=0;j<5;j++)
        b.part("grate-slot-"+i+"-"+j,x-.236+j*.12,.080,2.266,.063,.004,.187,DARK,TRIM);
    }
    for(var j=0;j<8;j++){
      var x=-25.4+j*3.06,z=3.02+(j%3)*.42;
      var gravel=j%2===0?[.390,.409,.361]:[.497,.492,.425];
      b.part("patched-flag-"+j,x,.055,z,.77+(j%3)*.25,.016,.34+(j%2)*.19,gravel,
        {...ASPHALT,yaw:Math.sin(j*3.2)*.30});
      b.beam("paving-joint-"+j,[x-.22,.061,z-.16],[x+.47,.062,z+.27],.021,BITUMEN,TRIM);
    }
  }
  function sash(b,id,x,y,z,style){
    slab(b,id+"-shadow-casing",x,y,z,1.42,1.35,.118,DARK,PIPE);
    slab(b,id+"-old-class",x,y,z-.074,1.15,1.06,.026,GLASS,PANE);
    slab(b,id+"-room-back",x,y,z+.075,1.15,1.05,.07,style===1?[.242,.254,.276]:[.269,.255,.209],TRIM);
    for(var side of [-1,1]){
      slab(b,id+"-sash-"+side,x+side*.593,y,z-.105,.065,1.15,.075,IRON,TRIM);
      slab(b,id+"-rail-"+side,x,y+side*.555,z-.106,1.25,.045,.074,IRON,TRIM);
    }
    slab(b,id+"-middle",x+.12,y,z-.109,.039,1.10,.069,IRON,TRIM);
    slab(b,id+"-horizontal",x,y+.15,z-.105,1.22,.038,.069,IRON,TRIM);
    slab(b,id+"-sill",x,y-.649,z-.07,1.58,.097,.35,CERAMIC,CONCRETE);
    for(var i=0;i<5;i++)
      slab(b,id+"-security-rod-"+i,x+.212*(i-2),y,z-.26,.024,1.22,.044,
        style===2?OXIDE:IRON,TRIM);
    if(style===1){
      slab(b,id+"-sheet-curtain",x-.31,y+.065,z-.018,.45,.908,.037,[.532,.551,.487],
        {material:26,wx:.095,wy:.32,solid:false});
    }
  }
  function balcony(b,id,x,y,z,bed){
    slab(b,id+"-concrete",x,y-.083,z,2.78,.166,1.08,LIME);
    slab(b,id+"-wet-seam",x,y-.115,z-.548,2.78,.084,.017,MORTAR,TILE_LIGHT);
    b.beam(id+"-top",[x-1.37,y+.86,z-.52],[x+1.37,y+.86,z-.52],.064,IRON,PIPE);
    for(var i=0;i<10;i++)
      slab(b,id+"-spindle-"+i,x-.132-(i-4.5)*.274,y+.427,z-.507,.032,.855,.036,i%3===0?OXIDE:IRON,TRIM);
    for(var side of [-1,1]){
      b.beam(id+"-return-"+side,[x+side*1.36,y+.853,z-.52],[x+side*1.36,y+.853,z+.48],.060,IRON,PIPE);
      b.beam(id+"-bracket-"+side,[x+side*.96,y-.17,z-.46],[x+side*.96,y-.62,z+.41],.066,OXIDE,PIPE);
    }
    if(bed){
      var variegated=[.415,.402,.241];
      b.cylinder(id+"-ceramic-pot",x+.71,y+.17,z-.15,.167,.32,.14,BRICK,TILE);
      for(var i=0;i<5;i++)
        b.ball(id+"-herb-"+i,x+.67+.12*Math.cos(i*2.4),y+.41+i*.023,z-.15+.10*Math.sin(i*2.4),.075,.12,.10,
          i%2?MOSS:variegated,{material:4,solid:false});
      b.beam(id+"-clothesline",[x-1.24,y+1.30,z-.43],[x+1.20,y+1.29,z-.43],.023,DARK,TRIM);
      for(var i=0;i<3;i++){
        var dx=x-.82+i*.53,rip=i%2?.44:.29;
        for(var j=0;j<3;j++)slab(b,id+"-linen-"+i+"-"+j,dx+j*.068,y+1.26-rip*.5,z-.425+(j%2)*.012,
          .073,rip,.024,i%2?[.439,.525,.489]:[.603,.556,.452],{material:26,solid:false,roll:.033*(j-1)});
      }
    }
  }
  function compressor(b,id,x,y,z){
    slab(b,id+"-housing",x,y,z,.66,.47,.28,[.493,.509,.461],PIPE);
    b.cylinder(id+"-fan",x-.113,y,z-.153,.145,.028,.145,DARK,{...PIPE,pitch:PI/2});
    for(var i=0;i<5;i++)
      slab(b,id+"-guard-"+i,x-.112,y+(i-2)*.041,z-.170,.246,.009,.024,IRON,TRIM);
    pipe(b,id+"-refrigerant",[[x+.27,y+.06,z],[x+.41,y+.06,z+.07],
      [x+.41,y-.29,z+.07],[x+.55,y-.33,z+.07]],.023,BITUMEN);
    b.beam(id+"-brace",[x+.195,y-.25,z-.126],[x+.198,y-.42,z+.145],.037,OXIDE,PIPE);
  }
  function upperFloors(b,block){
    var {id,x,width:w,face,back,levels,palette}=block,top=3.11+levels*2.77;
    bounds(b,id+"-rear",x-w/2,x+w/2,.08,top,back-.5,back,BRICK,CONCRETE);
    for(var side of [-1,1]){
      var edge=x+side*(w/2-.16);
      slab(b,id+"-party-wall-"+side,edge,top*.5,(face+back)/2,.32,top,back-face,side>0?PLASTER:palette);
      slab(b,id+"-foot-tile-"+side,edge,1.43,face-.105,.33,2.86,.17,PLASTER,TILE);
    }
    for(var floor=0;floor<levels;floor++){
      var base=3.11+floor*2.77,skin=palette.map(function(v){return v*(.88+(floor%3)*.059);});
      var slabDepth=back-face+.46;
      slab(b,id+"-floor-"+floor,x,base-.14,(back+face)/2-.06,w+.18,.294,slabDepth,
        floor%2?PLASTER:LIME);
      slab(b,id+"-recess-"+floor,x,base+1.34,face+.33,w-.42,2.49,.645,skin,{...CONCRETE,wx:.62+floor*.07,wy:.39});
      slab(b,id+"-top-joint-"+floor,x,base+2.66,face-.02,w,.027,.057,MORTAR,TRIM);
      slab(b,id+"-tile-wainscot-"+floor,x,base+.23,face-.038,w-.45,.47,.028,skin,TILE_LIGHT);
      slab(b,id+"-repair-square-"+floor,x+.285+Math.sin(floor*9)*.53,base+.885,face-.053,
        1.12,.69,.027,[.476,.487,.416],{...ASPHALT,wx:.43,wy:.43});
      for(var side of [-1,1]){
        var localX=x+side*1.66;
        sash(b,id+"-flat-"+floor+"-"+side,localX,base+1.925,face-.12,(floor+side+2)%3);
        if(floor%2===0&&side===1)compressor(b,id+"-ac-"+floor,localX+.74,base+.46,face-.33);
      }
      if(floor%2===0)balcony(b,id+"-balcony-"+floor,x-1.67,base+.055,face-.47,floor<3);
    }
    slab(b,id+"-roof",x,top-.031,(back+face)/2,w+.39,.306,back-face+.59,LIME);
    slab(b,id+"-parapet",x,top+.49,face-.23,w+.37,.99,.22,MORTAR,TILE);
    slab(b,id+"-parapet-cap",x,top+.966,face-.23,w+.51,.088,.30,CERAMIC,CONCRETE);
    slab(b,id+"-roof-stair-box",x+w*.25,top+1.15,back-2.43,w*.33,2.32,2.31,BRICK,TILE);
    slab(b,id+"-roof-stair-lid",x+w*.25,top+2.29,back-2.43,w*.35,.13,2.46,IRON,RIB);
    var rx=x-w*.28;
    for(var side of [-1,1])
      b.beam(id+"-tank-trestle-"+side,[rx+side*.29,top,face+2.3],[rx+side*.29,top+.43,face+2.3],.072,IRON,PIPE);
    b.cylinder(id+"-roof-tank",rx,top+.92,face+2.3,.46,.99,.43,PLASTER,RIB);
    b.cylinder(id+"-roof-tank-cap",rx,top+1.43,face+2.3,.331,.087,.319,IRON,PIPE);
    pipe(b,id+"-riser",[[x-w*.435,top+.29,face+.47],[x-w*.435,top+.29,face-.171],
      [x-w*.435,top-.08,face-.311],[x-w*.435,1.14,face-.311],
      [x-w*.435+.34,.54,face-.40],[x-w*.435+.34,.16,face-.40]],.087,id==="noodles"?DARK:OXIDE);
    for(var i=0;i<levels+1;i++)
      b.cylinder(id+"-riser-coupling-"+i,x-w*.435,1.52+i*2.67,face-.31,.057,.084,.057,IRON,TRIM);
  }
  function shutter(b,id,x,z,opening,width,bottom){
    var top=2.59,drop=(top-bottom)*(1-opening);
    if(drop<.025)return;
    slab(b,id+"-panel",x,top-drop/2,z,width,drop,.093,IRON,RIB);
    for(var i=0,y=top-.083;y>top-drop+.046;y-=.104,i++)
      slab(b,id+"-slat-"+i,x,y,z-.052,width,.025,.027,
        i%4===0?[.396,.422,.391]:[.277,.317,.295],TRIM);
    slab(b,id+"-latch-bar",x,top-drop+.031,z-.056,width+.04,.06,.075,OXIDE,TRIM);
    slab(b,id+"-pull-handle",x-.36,top-drop+.054,z-.104,.17,.067,.06,IRON,TRIM);
  }
  function sideShop(b,block){
    var {x,face,id,width:w,sign}=block;
    bounds(b,id+"-rear-store-wall",x-w*.47,x+w*.47,.02,3.14,face+.81,face+1.13,DARK,CONCRETE);
    bounds(b,id+"-store-header",x-w*.49,x+w*.49,2.715,3.20,face-.01,face+.35,PLASTER,TILE);
    b.part(id+"-inside-worktop",x,.77,face+.639,w*.87,.078,.54,TABLE,WOOD);
    b.part(id+"-inside-sill",x,.034,face+.491,w*.897,.068,.91,PLASTER,CONCRETE);
    for(var side of [-1,1]){
      b.part(id+"-pilaster-"+side,x+side*w*.462,1.38,face-.19,.265,2.77,.33,PLASTER,TILE);
      b.part(id+"-surround-"+side,x+side*w*.439,1.37,face-.075,.085,2.71,.24,DARK,PIPE);
    }
    for(var i=0;i<5;i++){
      if(id==="repair"){
        b.part(id+"-surface-clamp-"+i,x+(i-2)*.78,1.12,face+.67,.156,.236,.146,
          i%2?STAINLESS:OXIDE,PIPE);
      }else{
        b.part(id+"-display-box-"+i,x+(i-2)*.78,.985,face+.62,.49,.29,.34,
          i%2?[.515,.420,.278]:MOSS,WOOD);
        b.part(id+"-display-separator-"+i,x+(i-2)*.78,.999,face+.443,.447,.029,.047,PLASTER,PIPE);
      }
    }
    Alley.chineseSign(b,id+"-shop-sign",x,2.982,face-.235,w*.72,.46,PI,sign,DARK);
  }
  function laneFixtures(b){
    b.part("distribution-case",-19.77,1.51,4.74,.50,.59,.304,IRON,RIB);
    b.part("distribution-label",-19.78,1.52,4.578,.32,.16,.023,PLASTER,TRIM);
    b.text("meters-id","07", -19.78,1.52,4.539,DARK,.074,{yaw:PI});
    pipe(b,"service-meter-pipe",[[-19.82,1.14,4.74],[-19.82,.80,4.65],[-20.6,.80,4.65],[-20.61,.14,4.61]],.068,OXIDE);
    b.ring("valve-knob",[[ -20.49,.79,4.54],[-20.41,.88,4.54],[-20.49,.99,4.54],[-20.57,.88,4.54]],
      .023,OXIDE,TRIM);
    b.beam("valve-crossbar",[-20.56,.88,4.54],[-20.42,.88,4.54],.026,OXIDE,TRIM);
    for(var j=0;j<3;j++){
      var x=-24.92+j*.49;
      b.part("delivery-crate-"+j,x,.186,3.92,.45,.292,.416,
        j%2?[.587,.467,.272]:[.373,.412,.355],{material:21,wx:.12,wy:.109});
      for(var i=0;i<3;i++)
        b.part("open-slat-"+j+"-"+i,x-.137+i*.137,.196,3.706,.073,.134,.032,MORTAR,TRIM);
    }
    var rear=[-7.76,.42,4.02],front=[-6.54,.42,4.02];
    for(var p of [rear,front]){
      var id=p===rear?"worn-bike-rear":"worn-bike-front";
      var ring=Array.from({length:16},function(_,i){var a=i*PI/8;return [p[0]+Math.cos(a)*.346,p[1]+Math.sin(a)*.346,p[2]];});
      b.ring(id+"-tyre",ring,.037,BITUMEN,TRIM);
      for(var i=0;i<8;i++)b.beam(id+"-spoke-"+i,p,ring[i*2],.010,IRON,TRIM);
    }
    var crank=[-7.19,.46,4.02],seat=[-7.54,1.05,4.02],head=[-6.67,1.08,4.02];
    for(var [i,pair] of [[rear,crank],[rear,seat],[crank,seat],[seat,head],[head,front],[head,crank]].entries())
      b.beam("bike-frame-"+i,pair[0],pair[1],.039,[.398,.295,.222],TRIM);
    b.part("bike-saddle",seat[0],1.08,4.02,.269,.046,.135,BITUMEN,TRIM);
    b.beam("bike-stem",head,[-6.63,1.19,4.02],.030,IRON,TRIM);
    b.beam("bike-grips",[-6.63,1.19,3.78],[-6.63,1.19,4.18],.028,DARK,TRIM);
    b.part("leaning-menu-board",-16.11,.64,3.76,.71,1.16,.046,[.278,.374,.325],
      {material:26,yaw:-.16,pitch:.17});
    b.text("menu-top","TAKE OUT",-16.117,.84,3.713,[.801,.766,.600],.072,{yaw:PI-.16});
    for(var i=0;i<4;i++)
      b.part("peeling-tape-"+i,-16.27+i*.10,.38+(i%2)*.10,3.647,.063,.015,.017,LIME,{...TRIM,roll:i*.14});
    for(var i=0;i<3;i++)
      b.beam("shared-wiring-"+i,[-26.6,3.43+i*.049,4.18],[-2.4,3.43+i*.057,4.24],.017,BITUMEN,TRIM);
  }
  function repairAlley(b){
    var x=-18.35,left=-19.30,right=-17.35;
    b.part("alley-trench",x-.17,.013,10.45,.205,.019,10.68,BITUMEN,ASPHALT);
    for(var i=0;i<8;i++){
      var z=5.47+i*1.31;
      b.part("alley-storm-joint-"+i,x-.17,.025,z,.16,.018,.395,IRON,TRIM);
      b.part("alley-foot-patch-"+i,x+.417,.013,z+.49,.66,.020,.72,
        i%2?[.414,.446,.389]:[.513,.492,.433],{...ASPHALT,yaw:.10*Math.sin(i*2.4)});
    }
    for(var i=0;i<11;i++){
      var z=5.39+i*.78,height=1.46+.28*Math.sin(i*4.6);
      b.part("lime-wash-repair-"+i,left+.047,height,z,.04,1.13,.67,
        i%2?[.473,.488,.438]:[.528,.511,.445],TILE_LIGHT);
      if(i%3===0)b.part("right-waterline-"+i,right-.033,.36,z,.027,.328,.73,MOSS,TILE_LIGHT);
    }
    pipe(b,"side-drainpipe",[[right-.07,10.42,12.52],[right-.10,3.15,12.52],[right-.12,.68,12.52],
      [right-.28,.21,12.73]],.097,OXIDE);
    pipe(b,"high-side-electric",[[left+.03,2.48,5.02],[left+.03,2.48,9.09],[left+.04,2.90,9.215],
      [right-.03,2.90,9.31],[right-.04,2.62,9.93],[right-.03,2.62,13.79]],.054,IRON);
    b.part("side-alley-meter-base",left+.077,1.60,8.04,.176,.414,.58,IRON,PIPE);
    b.part("side-alley-meter-face",left+.177,1.61,8.04,.041,.328,.482,DARK,RIB);
    for(var i=0;i<3;i++)
      b.part("circuit-strip-"+i,left+.202,1.68,7.894+i*.147,.012,.105,.089,
        i===1?IRON:CERAMIC,TRIM);
    Alley.chineseSign(b,"alley-meter",left+.092,1.98,8.02,.60,.255,PI/2,17,DARK);
    for(var z of [7.89,12.55])
      b.beam("overhead-support-"+z,[left+.02,2.52,z],[right-.02,2.62,z],.091,OXIDE,PIPE);
    b.part("crimped-link-eave",x,2.577,10.21,2.02,.089,4.63,[.333,.373,.365],
      {material:22,wx:.071,wy:.171,roll:.051,solid:true});
    b.part("link-eave-drip",x+.982,2.613,10.21,.046,.114,4.63,OXIDE,PIPE);
    b.beam("hose-hook",[right-.061,.99,13.54],[right-.209,1.05,13.60],.031,IRON,TRIM);
    var loops=Array.from({length:17},function(_,i){
      var a=i*PI/8;
      return [right-.132+(i%3)*.015,.78+Math.cos(a)*.237,13.54+Math.sin(a)*.198];
    });
    b.ring("wound-hose",loops,.039,[.357,.425,.325],TRIM);
    b.beam("loose-hose-tail",loops[14],[right-.22,.40,13.17],.036,[.353,.424,.323],TRIM);
    b.part("alley-lamp-cage",left+.151,2.51,11.84,.214,.189,.26,DARK,RIB);
  }
  function bowls(b,id,x,y,z,count){
    for(var i=0;i<count;i++){
      var layer=y+.047*i;
      b.cylinder(id+"-"+i,x,layer,z,.105,.047,.105,i%2?[.693,.683,.566]:CERAMIC,TILE_LIGHT);
      b.cylinder(id+"-lip-"+i,x,layer+.023,z,.118,.011,.118,i%2?TILE_RIM:PLASTER,TRIM);
    }
  }
  function windowShell(b){
    var x=STALL,z=FACE;
    bounds(b,"cook-left-jamb",x-3.42,x-1.64,.05,3.09,z-.01,z+.36,PLASTER,TILE);
    bounds(b,"cook-right-jamb",x+1.64,x+2.12,.05,3.09,z-.01,z+.36,PLASTER,TILE);
    bounds(b,"cook-west-partition",x-3.405,x-3.23,.05,3.11,z,7.75,PLASTER,TILE);
    bounds(b,"cook-storeroom-back",x-3.38,x+3.44,.05,3.05,8.13,8.39,PLASTER,TILE);
    bounds(b,"cook-rear-floor",x-3.4,x+3.44,-.072,.057,4.32,8.13,TILE_RIM,CONCRETE);
    bounds(b,"counter-sink-return",x+1.39,x+1.67,.18,1.57,5.95,7.73,IRON,PIPE);
    bounds(b,"face-spandrel",x-1.63,x+1.63,.045,1.095,z+.033,z+.325,CERAMIC,TILE);
    slab(b,"counter-worn-ledge",x,1.08,z-.018,3.40,.139,.648,[.572,.538,.473],CONCRETE);
    slab(b,"counter-steel-edge",x,1.095,z-.336,3.410,.055,.037,STAINLESS,TRIM);
    slab(b,"counter-rubber-ledge",x,1.166,z+.239,3.28,.034,.045,DARK,TRIM);
    for(var side of [-1,1])
      slab(b,"shutter-runner-"+side,x+side*1.58,1.85,z-.10,.077,1.554,.092,OXIDE,PIPE);
    slab(b,"shutter-aluminium-drum",x,2.672,z-.091,3.29,.206,.38,IRON,PIPE);
    slab(b,"shutter-pull-string",x+1.49,2.43,z-.261,.022,.377,.024,DARK,TRIM);
    slab(b,"lower-fascia",x,2.872,z-.21,3.58,.267,.190,PLASTER,TILE);
    Alley.chineseSign(b,"noodle-shop-sign",x,3.104,z-.47,3.49,.548,PI,2,TILE_RIM);
    bounds(b,"window-canopy",x-2.74,x+2.66,2.834,2.946,2.84,z-.11,[.457,.337,.224],
      {...RIB,pitch:.138,wx:.179,wy:.117});
    for(var side of [-1,1])
      b.beam("canopy-bolt-"+side,[x+side*2.09,2.32,z-.05],[x+side*2.09,2.875,z-1.39],.044,OXIDE,PIPE);
    b.beam("canopy-front",[x-2.73,2.783,2.829],[x+2.62,2.783,2.829],.073,OXIDE,PIPE);
    slab(b,"electric-ballast",x+.13,2.713,z-.84,2.07,.09,.123,IRON,PIPE);
    slab(b,"back-wall-kitchen-bench",x-.22,.995,7.628,5.88,.095,.79,STAINLESS,PIPE);
    for(var side of [-1,1]){
      slab(b,"under-table-leg-"+side,x+side*2.63,.531,7.28,.067,.93,.076,IRON,PIPE);
      slab(b,"table-back-leg-"+side,x+side*2.63,.531,7.94,.067,.93,.076,IRON,PIPE);
      slab(b,"wall-shelf-"+side,x+side*1.53,1.669,7.985,2.94,.082,.45,STAINLESS,PIPE);
    }
    var burnerX=x-1.21;
    slab(b,"burner",burnerX,1.071,7.427,.97,.079,.61,DARK,PIPE);
    b.cylinder("stockpot",burnerX,1.265,7.39,.328,.39,.314,STAINLESS,PIPE);
    b.cylinder("pot-lip",burnerX,1.468,7.39,.348,.042,.334,IRON,PIPE);
    b.cylinder("pot-lid",burnerX-.11,1.462,7.431,.344,.033,.327,STAINLESS,{...PIPE,pitch:.093});
    slab(b,"pot-lid-handle",burnerX-.12,1.51,7.431,.122,.056,.045,DARK,PIPE);
    for(var side of [-1,1])
      b.beam("stockpot-handle-"+side,[burnerX+side*.29,1.37,7.28],[burnerX+side*.402,1.37,7.45],.041,IRON,TRIM);
    for(var i=0;i<3;i++){
      bowls(b,"serving-stack-"+i,x-1.32+i*.31,1.758,7.834,4-i);
      b.cylinder("ferment-jar-"+i,x+1.20+i*.37,1.817,7.845,.108,.236,.110,
        i===1?[.494,.271,.160]:[.527,.435,.284],TILE);
      b.cylinder("ferment-lid-"+i,x+1.20+i*.37,1.944,7.845,.114,.041,.115,IRON,PIPE);
    }
    b.part("soy-wood-tray",x+.95,1.156,z-.187,.69,.02,.28,TABLE,WOOD);
    for(var i=0;i<3;i++)
      b.cylinder("service-condiment-"+i,x+.74+i*.179,1.278,z-.168,.056,.211,.061,
        i===0?[.352,.356,.253]:i===1?[.518,.288,.166]:[.602,.428,.322],TILE);
    b.part("metal-air-hood",x-1.18,2.38,7.40,1.87,.472,.81,IRON,RIB);
    b.part("hood-edge",x-1.18,2.155,6.995,1.91,.074,.109,STAINLESS,PIPE);
    pipe(b,"grease-flue",[[x-1.209,2.52,7.50],[x-1.209,3.29,7.50],[x-1.209,3.31,7.95]],.335,IRON);
    Alley.chineseSign(b,"wall-hours",x-2.43,1.82,z-.13,1.02,.535,PI,2,TABLE);
  }
  function author(b,site){
    b.site("shift-lane-old","交班巷 · 合興粉麵與補貨背街",site.x,site.z,
      "從排水槽旁通到合興粉麵的外賣窗，補貨店和樓梯間沿著背街地面排列。",function(){
        b.atElevation(site.y,function(){
          shopThreshold(b);
          for(var block of BLOCKS){
            upperFloors(b,block);
            if(block.id!=="noodles")sideShop(b,block);
          }
          windowShell(b);
          laneFixtures(b);
          repairAlley(b);
        });
      },{kind:"street-frontage"});
  }
  function flatLights(b,phase){
    var lit=phase==="dusk",late=phase==="late";
    if(!lit&&phase!=="night"&&!late)return;
    for(var room of AIR_WINDOWS){
      if(late&&room.room!=="stairs"||lit&&room.room==="bedroom")continue;
      var glow={material:6,emission:late?.68:.84,solid:false};
      b.part("window-light-"+room.room,room.x-.125,room.y,room.z-.041,.81,.923,.021,room.color,glow);
    }
  }
  function tradeHours(b,minutes){
    for(var block of [BLOCKS[0],BLOCKS[2]]){
      var start=block.id==="repair"?414:469,end=block.id==="repair"?1007:1248;
      var open=Math.min(1,Math.max(0,Math.min((minutes-start)/21,(end-minutes)/25)));
      shutter(b,block.id+"-entry-shutter",block.x,block.face-.085,open,block.width*.884,.07);
      if(open>.06)b.part(block.id+"-work-light",block.x,2.505,block.face+.378,2.57,.046,.093,
        block.id==="repair"?[.77,.87,.81]:[.95,.84,.61],{material:6,emission:1.68+open*.37,parameter:6.3,solid:false});
    }
  }
  function draw(b,site,view){
    var opening=Math.max(0,Math.min(1,view.opening||0)),phase=view.phase,time=view.time||0;
    b.site("shift-lane-noodle-shutter","合興粉麵 · 營業窗",site.x,site.z,"開窗時可走到窗口排隊取餐。",function(){
      b.atElevation(site.y,function(){
        shutter(b,"noodle-shutter",STALL,FACE-.108,opening,3.09,1.105);
        tradeHours(b,view.seconds*1.2||0);
        var active=opening>.035;
        if(active||phase==="dawn"){
          b.part("kitchen-lens",STALL-.26,2.757,6.59,1.71,.051,.114,[.86,.91,.74],
            {material:6,emission:2.04,parameter:active?6.7:4.7,solid:false});
        }
        if(active){
          b.part("window-tube",STALL+.13,2.658,FACE-.84,1.96,.063,.087,[.93,.89,.67],
            {material:6,emission:2.51,parameter:8.9,solid:false});
          if(opening>.64){
            for(var i=0;i<4;i++){
              var life=(time*.82+i*.266)%1,span=.076+life*.214;
              b.ball("pot-steam-"+i,STALL-1.01+life*.33,1.52+life*.67,7.39-life*.10,
                span,span*.974,span*.71,[.711,.746,.717],{material:32,detail:.31*(1-life),phase:2.1*i,solid:false});
            }
          }
        }else{
          b.part("window-tube-dark",STALL+.13,2.658,FACE-.84,1.96,.063,.087,CERAMIC,TRIM);
        }
        if(phase==="dusk"||phase==="night"||phase==="late")
          b.part("alley-safety-lamp",-19.04,2.504,11.84,.039,.157,.198,[.95,.738,.481],
            {material:6,emission:1.94,parameter:4.3,solid:false});
        flatLights(b,phase);
      });
    });
  }
  return Object.freeze({author:author,draw:draw});
});
