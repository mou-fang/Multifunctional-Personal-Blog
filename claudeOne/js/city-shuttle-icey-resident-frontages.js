/* An open repair room, drinking tap, and parcel lockers for the ICEY residential lanes. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleIceyResidentFrontages=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var INK=[.030,.052,.082],NAVY=[.092,.171,.32],SLATE=[.14,.30,.48],COBALT=[.153,.251,.422];
  var STONE=[.30,.39,.50],BLUE=[.18,.33,.58],BONE=[.74,.83,.93],PORCELAIN=[.91,.965,1],SIGNAL=[.20,.64,1];
  var PANEL={material:21},PAINT={material:21,solid:false},TILE={material:24,wx:.39,wy:.35};
  var BRICK={material:22,wx:.30,wy:.132},GLASS={material:16},LIGHT={material:6,emission:.74,solid:false};
  var LOCAL=Object.freeze({
    entrance:[0,0,3.32],counter:[-2.17,1.36,-.24],counterStand:[-1.84,0,.49],
    repairer:[-2.18,0,-1.28],water:[2.68,1.26,1.01],waterStand:[1.70,0,1.01],
    parcels:[2.83,1.43,-1.19],parcelsStand:[1.77,0,-1.19]
  });

  function rotate(point,yaw){
    var [x,y,z]=point,cos=Math.cos(yaw),sin=Math.sin(yaw);
    return [cos*x+sin*z,y,cos*z-sin*x];
  }
  function points(room){
    var yaw=room.yaw??0,floor=room.floor??0;
    return Object.fromEntries(Object.entries(LOCAL).map(function([key,p]){
      var [x,y,z]=rotate(p,yaw);
      return [key,{x:room.x+x,y:floor+y,z:room.z+z,yaw:key==="water"||key==="parcels"?yaw-Math.PI/2:yaw}];
    }));
  }
  function author(b,yaw){
    function local(x,y,z){return rotate([x,y,z],yaw);}
    return {
      part:function(id,x,y,z,w,h,d,tint,options=PANEL){
        b.part(id,...local(x,y,z),w,h,d,tint,{...options,yaw:yaw+(options.yaw??0)});
      },
      beam:function(id,a,z,width,tint,options=PANEL){
        b.beam(id,rotate(a,yaw),rotate(z,yaw),width,tint,options);
      },
      text:function(id,label,x,y,z,tint,size,turn=0){
        b.text(id,label,...local(x,y,z),tint,size,{yaw:yaw+turn});
      },
      triangle:function(id,vertices,tint){
        b.triangle(id,vertices.map(function(vertex){return rotate(vertex,yaw);}),tint,PAINT);
      },
      light:function(id,x,y,z,tint,radius){
        b.light(id,...local(x,y,z),tint,radius,{emission:.61,phase:0});
      }
    };
  }
  function structure(a){
    a.part("shop-floor",0,-.098,0,7.30,.196,5.36,[.53,.605,.69],TILE);
    a.part("floor-aisle",.075,.003,.05,1.75,.006,4.98,[.62,.706,.78],{...TILE,solid:false});
    a.part("back-wall",0,1.53,-2.544,7.30,3.07,.272,STONE,BRICK);
    a.part("back-wainscot",.04,.383,-2.384,6.92,.764,.062,NAVY,TILE);
    for(var s of [-1,1]){
      a.part("side-wall-"+s,s*3.526,1.53,0,.248,3.07,5.36,STONE,BRICK);
      a.part("side-wainscot-"+s,s*3.38,.383,.01,.049,.764,4.99,NAVY,TILE);
      a.part("facade-base-"+s,s*2.30,.369,2.55,2.62,.738,.25,COBALT,TILE);
      a.part("facade-sill-"+s,s*2.30,.769,2.55,2.63,.074,.33,BONE,PANEL);
      a.part("outer-column-"+s,s*3.517,1.856,2.55,.268,2.35,.254,NAVY);
      a.part("door-jamb-"+s,s*1.061,1.231,2.57,.074,2.49,.136,BONE);
    }
    a.part("roof",0,3.093,-.008,7.30,.17,5.36,INK);
    a.part("facade-head",0,2.78,2.532,7.30,.554,.271,NAVY);
    a.part("header-gasket",0,2.497,2.64,6.76,.043,.020,SIGNAL,PAINT);
    a.part("door-track",0,.009,2.56,2.12,.013,.13,SLATE);
    a.part("open-door",1.105,1.133,2.07,.049,2.19,.96,[.24,.44,.61],GLASS);
    for(var z of [1.59,2.55]){
      a.part("door-flange-"+z,1.105,1.140,z,.058,2.29,.059,BONE);
    }
    for(var y of [.039,1.06,2.248]){
      a.part("door-crossrail-"+y,1.105,y,2.073,.062,.045,1.008,SLATE);
    }
    a.beam("door-pull",[1.064,.930,1.685],[1.064,1.225,1.685],.052,PORCELAIN);
    a.part("threshold-mark",0,.009,2.319,1.84,.007,.071,SIGNAL,PAINT);
    for(var n=0;n<8;n++){
      var x=-.75+n*.214;
      a.part("threshold-score-"+n,x,.008,2.27,.109,.006,.026,BONE,PAINT);
    }
  }
  function windows(a){
    for(var s of [-1,1]){
      var x=s*2.275;
      a.part("shop-glass-"+s,x,1.653,2.54,2.335,1.705,.072,[.24,.44,.61],GLASS);
      for(var i of [-1,0,1]){
        a.part("pane-upright-"+s+"-"+i,x+i*1.161,1.641,2.580,.082,1.778,.101,INK);
      }
      for(var y of [1.21,2.471]){
        a.part("pane-crossrail-"+s+"-"+y,x,y,2.59,2.36,.043,.095,INK);
      }
      a.part("display-ledge-"+s,x,1.204,2.245,2.30,.085,.538,COBALT);
      a.part("window-lamp-"+s,x,2.449,2.255,1.38,.037,.08,PORCELAIN,LIGHT);
      for(var n=0;n<3;n++){
        var at=x+(n-1)*.709,tag=s+"-"+n;
        a.part("showcase-plinth-"+tag,at,1.278,2.214,.43,.057,.335,NAVY);
        a.part("showcase-card-"+tag,at,1.348,2.362,.25,.062,.023,BONE,PAINT);
        a.part("showcase-object-"+tag,at,1.508+n*.039,2.179,.34,.43+n*.078,.105,n===1?SIGNAL:STONE,{...PANEL,roll:(n-1)*.145});
        a.part("showcase-inset-"+tag,at,1.507+n*.039,2.239,.16,.20,.016,n===1?PORCELAIN:NAVY,{...PAINT,roll:(n-1)*.145});
      }
    }
    a.part("canopy",0,3.038,2.794,7.25,.091,.88,SLATE,{...PANEL,pitch:.085});
    a.part("canopy-trough",0,2.994,3.214,7.29,.122,.11,INK);
    a.part("canopy-bead",0,3.034,3.269,7.25,.020,.021,BONE,PAINT);
    for(var x of [-3.14,-1.62,1.62,3.14]){
      a.beam("holdfast-"+x,[x,2.775,2.663],[x,2.971,3.16],.055,NAVY);
    }
    a.part("enamel-sign",.06,2.772,2.715,5.01,.359,.064,INK);
    a.part("enamel-inset",.06,2.772,2.754,4.92,.303,.018,COBALT,PAINT);
    a.text("repair-title","FRAME REPAIR",-.17,2.771,2.871,PORCELAIN,.209);
    a.part("number-plate",2.01,2.772,2.779,.783,.263,.042,BONE);
    a.text("room-number","06",2.01,2.770,2.903,NAVY,.157);
    for(var s of [-1,1]){
      a.part("lamp-case-"+s,s*1.36,2.963,2.873,.384,.057,.135,INK);
      a.part("lamp-strip-"+s,s*1.36,2.931,2.873,.348,.031,.086,PORCELAIN,LIGHT);
    }
    a.light("canopy-wash",0,2.866,3.052,[.48,.70,1],5.0);
  }
  function paintedPanels(a){
    for(var side of [-1,1]){
      var x=side*2.289,z=2.686;
      // Parallel hand-painted blades break where the tile repairs meet.
      for(var n=0;n<4;n++){
        var at=x-.89+n*.365,tip=at+.50;
        a.triangle("facade-spray-"+side+"-"+n,[[at,.133,z],[tip,.424,z],[at-.061,.704,z]],n%2?SIGNAL:BONE);
        a.triangle("facade-spray-shadow-"+side+"-"+n,[[at+.05,.184,z+.004],[tip-.073,.421,z+.004],[at-.014,.551,z+.004]],n%2?SLATE:BLUE);
      }
      for(var i=0;i<9;i++){
        var markX=x-.983+i*.237,markY=.124+(i*19%12)*.050,
          tint=(i%3)?SLATE:PORCELAIN;
        a.part("facade-wear-"+side+"-"+i,markX,markY,z+.011,.036+i%3*.016,.019,.005,tint,{...PAINT,roll:i*.581});
      }
    }
  }
  function workshop(a){
    a.part("bench-plinth",-2.14,.113,-.439,2.159,.226,.682,INK);
    a.part("bench-drawers",-2.11,.508,-.441,2.242,.77,.731,SLATE);
    a.part("scuffed-bench-top",-2.102,.942,-.441,2.387,.106,.876,[.45,.54,.625],PANEL);
    for(var n=0;n<3;n++){
      var x=-2.87+n*.761;
      for(var k=0;k<2;k++){
        var y=.368+k*.319;
        a.part("drawer-face-"+n+"-"+k,x,y,-.064,.702,.278,.046,n%2?COBALT:BLUE);
        a.part("drawer-pull-"+n+"-"+k,x,y+.039,-.027,.167,.029,.042,BONE);
      }
    }
    a.part("bench-pad",-2.16,1.002,-.424,.815,.028,.58,NAVY);
    a.part("assembly-board",-2.162,1.038,-.423,.415,.043,.337,SLATE,{...PANEL,yaw:.155});
    a.part("assembly-core",-2.191,1.088,-.426,.15,.067,.137,SIGNAL,{...PANEL,yaw:.155});
    for(var x of [-2.297,-2.031])for(var z of [-.533,-.316]){
      a.part("assembly-fastener-"+x+"-"+z,x,1.075,z,.037,.019,.037,PORCELAIN);
    }
    a.part("blue-jaw-vise",-2.956,1.049,-.296,.421,.15,.337,COBALT);
    a.part("vise-jaw-left",-3.092,1.183,-.296,.124,.15,.304,BONE);
    a.part("vise-jaw-right",-2.894,1.183,-.296,.109,.15,.302,BONE);
    a.beam("vise-tommy-bar",[-2.796,1.08,-.18],[-2.796,.958,-.033],.036,PORCELAIN);
    a.beam("blue-hand-tool",[-1.543,1.013,-.477],[-1.351,1.015,-.431],.056,SIGNAL);
    a.beam("steel-hand-tool",[-1.351,1.015,-.431],[-1.223,1.019,-.401],.023,BONE);
    a.part("counter-card",-1.25,1.187,-.702,.361,.395,.037,NAVY,{...PANEL,pitch:-.157});
    a.text("counter-card-ink","WAIT",-1.25,1.224,-.59,PORCELAIN,.084);
    a.part("tool-board",-2.199,1.80,-2.33,2.301,1.508,.13,NAVY,{material:21,wx:.103,wy:.103});
    for(var level=0;level<3;level++){
      var y=.60+level*.63;
      a.part("spare-shelf-"+level,-2.13,y,-2.137,2.301,.091,.51,SLATE);
      a.part("shelf-ticket-rail-"+level,-2.13,y-.008,-1.879,2.27,.063,.033,BONE);
      for(var n=0;n<4;n++){
        var x=-2.953+n*.543,tag=level+"-"+n;
        a.part("shelf-case-"+tag,x,y+.161,-2.173,.462,.23,.34,(level+n)%2?COBALT:BLUE);
        a.part("shelf-case-card-"+tag,x,y+.161,-1.992,.213,.071,.019,BONE);
        a.part("shelf-case-pull-"+tag,x,y+.218,-1.967,.148,.028,.038,INK);
      }
    }
    for(var i=0;i<4;i++){
      var x=-2.97+i*.48;
      a.beam("hanging-handle-"+i,[x,2.29,-2.223],[x+.051,2.486,-2.219],.061,i%2?SIGNAL:BONE);
      a.beam("hanging-pin-"+i,[x+.05,2.49,-2.217],[x+.099,2.66,-2.211],.026,SLATE);
    }
    a.beam("shop-conduit",[-3.36,2.718,-2.319],[3.35,2.718,-2.319],.057,NAVY);
    a.part("flush-tube-body",-.946,2.984,-.784,2.92,.09,.176,INK);
    a.part("flush-tube",-.946,2.928,-.784,2.772,.037,.109,PORCELAIN,LIGHT);
    a.light("window-side-interior",-.626,2.82,-.258,[.64,.79,1],4.5);
  }
  function waterStation(a){
    var x=2.992,z=LOCAL.water[2];
    a.part("tap-tiled-board",3.343,1.03,z,.06,1.79,1.413,BONE,TILE);
    a.part("tap-drain-base",x,.421,z,.708,.822,.804,NAVY);
    a.part("tap-bowl-bottom",x,.862,z,.731,.092,.869,SLATE);
    a.part("tap-bowl-inner",x,.916,z,.578,.013,.703,[.255,.372,.523],PAINT);
    for(var s of [-1,1]){
      a.part("tap-bowl-long-rim-"+s,x+s*.338,.988,z,.083,.163,.884,BONE);
      a.part("tap-bowl-end-rim-"+s,x,.988,z+s*.405,.735,.163,.082,BONE);
    }
    for(var i=0;i<5;i++){
      a.part("drain-slot-"+i,2.991,.930,z+(i-2)*.034,.191,.008,.012,INK,PAINT);
    }
    a.beam("water-feed",[3.249,.101,z-.221],[3.249,1.267,z-.221],.044,SLATE);
    a.beam("water-hose",[3.249,1.267,z-.221],[3.191,1.331,z],.043,BONE);
    a.beam("tap-neck",[3.223,1.332,z],[2.864,1.336,z],.061,PORCELAIN);
    a.beam("tap-nozzle",[2.863,1.337,z],[2.863,1.229,z],.057,PORCELAIN);
    a.beam("tap-lever",[3.120,1.382,z],[3.120,1.382,z+.181],.044,SIGNAL);
    a.part("water-plate",3.295,1.719,z,.051,.253,.945,BLUE);
    a.text("water-plate-score","WATER",3.165,1.72,z,PORCELAIN,.130,-Math.PI/2);
    a.part("water-rubber-mat",2.087,.012,z,.680,.021,.795,NAVY,{material:24,wx:.13,wy:.13,solid:false});
  }
  function parcelStation(a){
    var z=LOCAL.parcels[2],face=2.874;
    a.part("locker-base",3.144,.060,z,.584,.119,1.525,INK);
    a.part("locker-shell",3.148,1.157,z,.529,2.078,1.490,COBALT);
    a.part("locker-edging",2.888,2.193,z,.127,.122,1.536,BONE);
    a.part("locker-header",face,1.929,z,.066,.292,1.395,NAVY);
    a.text("locker-title","PARCELS",face-.121,1.928,z,PORCELAIN,.157,-Math.PI/2);
    for(var column=0;column<2;column++)for(var row=0;row<3;row++){
      var at=z+(column-.5)*.681,y=.45+row*.481,tag=column+"-"+row,panel=row===1&&column===1;
      a.part("locker-hatch-"+tag,face-.038,y,at,.074,.444,.63,panel?SLATE:BLUE);
      a.part("locker-hatch-handle-"+tag,face-.096,y-.112,at+.18,.073,.039,.149,BONE);
      if(panel){
        a.part("locker-state-display",face-.087,y+.073,at+.185,.023,.09,.142,NAVY);
        a.part("locker-state-lamp",face-.103,y+.073,at+.185,.014,.031,.081,SIGNAL,LIGHT);
      }
      a.part("locker-number-spot-"+tag,face-.091,y+.083,at-.129,.035,.143,.181,BONE);
      a.text("locker-numbers-"+tag,String(1+column+2*row).padStart(2,"0"),face-.219,y+.083,at-.129,INK,.062,-Math.PI/2);
    }
    a.beam("locker-trunk-wire",[3.356,2.201,z+.539],[3.356,2.727,z+.539],.036,SLATE);
  }
  function booth(b,room){
    var yaw=room.yaw??0;
    return b.site(room.id,"艾希城 · 街坊维修室",room.x,room.z,"零件工作台、水龙头和包裹柜共用一间临街的小屋。",function(){
      b.atElevation(room.floor??0,function(){
        var a=author(b,yaw);
        structure(a);
        windows(a);
        paintedPanels(a);
        workshop(a);
        waterStation(a);
        parcelStation(a);
      });
    },{kind:"icey-street-frontage"});
  }
  return Object.freeze({booth:booth,points:points});
});
