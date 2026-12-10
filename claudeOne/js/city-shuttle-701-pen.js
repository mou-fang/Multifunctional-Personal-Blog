/* A fictional feed bay, nursery window and transfer hatch for the 701 yard. */
(function(root,factory){
  var api=factory(root);
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttle701Pen=api;
})(typeof window!=="undefined"?window:globalThis,function(root){
  "use strict";

  var FIXTURES=Object.freeze({
    console:Object.freeze([-22.9,1.23,7.66]),
    operate:Object.freeze([-22.9,.03,8.55]),
    watch:Object.freeze([-18.8,.03,8.95]),
    feed:Object.freeze([-14.75,.20,-4.10]),
    gate:Object.freeze([-9.48,0,-4])
  });
  var FLOOR=.055,NURSERY=-30.65;
  var STONE=[.386,.420,.370],BLOCK=[.267,.305,.282],STEEL=[.241,.304,.291],IRON=[.114,.145,.137],
    PAPER=[.859,.827,.696],RUST=[.482,.309,.208],FAT=[.547,.414,.255],GEL=[.310,.324,.151],
    DARKGEL=[.218,.194,.092],PUDDLE=[.195,.270,.211],AMBER=[1,.708,.290],LIME=[.544,.850,.518];
  var CONCRETE={material:24,wx:1.10,wy:.98},PAVING={material:41,wx:1.17,wy:.75},
    METAL={material:21},TRIM={...METAL,solid:false},VENT={material:22,wx:.106,wy:.142},
    RIB={material:23,wx:.44,wy:.38},LAMP={material:6,solid:false},WINDOW={material:16},
    WET={material:27,wx:.726,wy:.535,solid:false};

  function box(b,id,x0,x1,y0,y1,z0,z1,tint,surface){
    b.part(id,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,tint,surface);
  }
  function pipe(b,id,points,width,tint,trim){
    for(var i=1;i<points.length;i++){
      b.beam(id+"-"+i,points[i-1],points[i],width,tint,trim||METAL);
      if(i<points.length-1)b.ball(id+"-junction-"+i,points[i][0],points[i][1],points[i][2],
        width*.54,width*.54,width*.54,tint,trim||METAL);
    }
  }
  function lamp(b,id,x,y,z,tint,width){
    b.part(id+"-fixture",x,y+.086,z,width+.14,.183,.35,IRON,METAL);
    b.part(id+"-lens",x,y-.025,z,width,.06,.197,tint,{...LAMP,emission:.97,parameter:4.9});
  }
  function label(b,id,caption,x,y,z,width){
    b.part(id+"-sign",x,y,z,width,.48,.14,IRON,METAL);
    b.text(id+"-letters",caption,x,y+.008,z+.163,PAPER,.151);
  }

  function shell(b){
    box(b,"main-floor",-34.91,-9.14,-.23,FLOOR,-14.63,4.84,BLOCK,PAVING);
    box(b,"rear-concrete",-34.97,-9.24,0,4.72,-15.82,-15.42,STONE,CONCRETE);
    box(b,"rear-coping",-34.97,-9.24,4.70,5.02,-15.93,-15.31,RUST,RIB);
    box(b,"west-concrete",-35.02,-34.53,0,4.78,-15.64,4.65,STONE,CONCRETE);
    box(b,"west-cap",-35.02,-34.46,4.76,5.00,-15.64,4.65,RUST,RIB);
    box(b,"sill",-35,-9.34,0,.64,3.88,4.72,STONE,CONCRETE);
    box(b,"sill-cap",-35,-9.34,.64,.756,3.85,4.76,STEEL,METAL);
    box(b,"canopy",-35,-9.37,5.04,5.255,-10.92,4.95,BLOCK,RIB);
    box(b,"edge-fascia",-35,-9.37,4.87,5.35,4.74,5.03,RUST,RIB);
    for(var i=0;i<=6;i++){
      var x=-34.9+i*4.22;
      b.part("window-post-"+i,x,2.92,4.38,.163,4.50,.25,STEEL,METAL);
      b.part("post-plate-"+i,x,.87,4.61,.30,.321,.083,IRON,TRIM);
      pipe(b,"roof-rib-"+i,[[x,4.98,-10.8],[x,4.96,4.71]],.109,IRON);
      for(var j=0;j<=3;j++){
        var y=.98+j*.71;
        b.cylinder("frame-stud-"+i+"-"+j,x,y,4.524,.041,.048,.041,RUST,{...TRIM,pitch:Math.PI/2});
      }
      if(i===6)continue;
      var middle=x+2.11;
      b.part("armored-window-"+i,middle,2.864,4.50,4.051,4.07,.059,[.403,.530,.438],WINDOW);
      b.part("window-scratch-"+i,middle-.30,1.05,4.543,2.92,.028,.005,[.630,.658,.482],
        {...WET,roll:.052});
      b.beam("lower-guard-"+i,[x+.085,.92,4.67],[x+4.07,.92,4.67],.069,IRON);
      b.part("shatter-catch-"+i,middle,4.69,4.480,4.06,.266,.024,IRON,TRIM);
      if(i%2===0)lamp(b,"inspection-batten-"+i,middle,4.80,1.99,[.795,.846,.631],2.86);
    }
    for(var i=0;i<4;i++){
      var x=-32.32+6.04*i;
      b.part("wall-seam-"+i,x,2.29,-15.397,.046,4.38,.023,IRON,RIB);
      for(var j=0;j<4;j++)
        b.part("damp-stripe-"+i+"-"+j,x+.26*j,1.12-.11*j,-15.375,.24,.83+.34*j,.025,
          j%2?PUDDLE:IRON,{...WET,roll:.113-j*.046});
    }
    label(b,"pen-sign","701 / FEED BAY",-25.49,5.29,5.02,5.98);
    label(b,"hatch-sign","01  TRANSFER",-11.54,4.97,5.02,3.62);
  }

  function treatmentLane(b){
    box(b,"east-infill-back",-9.69,-9.08,0,5.54,-15.62,-8.70,BLOCK,CONCRETE);
    box(b,"east-infill-front",-9.69,-9.08,0,5.54,.87,4.70,BLOCK,CONCRETE);
    box(b,"transfer-head",-9.92,-9.035,5.43,5.74,-8.83,1.03,STEEL,METAL);
    for(var z of [-8.70,.86]){
      b.part("transfer-upright-"+z,-9.48,2.71,z,.60,5.42,.38,IRON,METAL);
      b.part("transfer-amber-"+z,-9.77,2.75,z-.055,.07,4.17,.143,AMBER,
        {...LAMP,emission:.54});
    }
    box(b,"transfer-plate",-10.56,-9.055,FLOOR,FLOOR+.027,-7.9,-.16,STEEL,VENT);
    for(var j=0;j<7;j++){
      var x=-25.8+j*2.13;
      b.part("track-mark-"+j,x,FLOOR+.008,-7.92,.72,.011,.094,[.681,.545,.318],TRIM);
      b.part("track-countermark-"+j,x,FLOOR+.008,-.27,.72,.011,.094,[.681,.545,.318],TRIM);
    }
    box(b,"trough-lining",-20.24,-13.25,FLOOR,FLOOR+.013,-5.61,-2.54,IRON,VENT);
    for(var i=0;i<2;i++){
      var z=i===0?-5.57:-2.59;
      b.part("trough-lip-"+i,-16.76,.099,z,6.95,.108,.129,STEEL,TRIM);
    }
    b.part("trough-drain",-13.27,.115,-4.051,.141,.093,3.00,STEEL,VENT);
    for(var i=0;i<6;i++){
      var x=-19.50+i*.96,z=-3.24+Math.sin(i*2.05)*.45;
      b.ball("stuck-feed-"+i,x,.080,z,.37,.034,.224,i%2?DARKGEL:GEL,WET);
    }
    for(var i=0;i<8;i++){
      var x=-29.63+i*2.29,z=i%2?-8.18:-.08;
      b.ball("runoff-patch-"+i,x,FLOOR+.013,z,1.09,.013,.42,PUDDLE,{...WET,yaw:i*.94});
      pipe(b,"runoff-smear-"+i,[[x-.53,FLOOR+.028,z-.26],[x-.17,FLOOR+.031,z-.38],
        [x+.48,FLOOR+.029,z-.28]],.043,GEL,WET);
    }
  }

  function reservoir(b){
    var x=-15.94,z=-11.22;
    box(b,"hopper-base",x-1.72,x+1.72,FLOOR,.27,z-1.46,z+1.46,IRON,CONCRETE);
    for(var i of [-1,1])
      b.beam("hopper-support-"+i,[x+i*1.17,.25,z-1.04],[x+i*.94,2.74,z+.24],.211,STEEL);
    b.cylinder("hopper-rim",x,4.06,z,1.21,.205,1.07,IRON,METAL);
    b.cylinder("hopper-tank",x,3.28,z,1.148,1.50,1.016,STEEL,{...METAL,parameter:.64});
    b.ball("hopper-underbody",x,2.50,z,.94,.48,.95,RUST,METAL);
    b.cylinder("hopper-sight-glass",x,3.33,z+1.001,.172,.93,.171,[.371,.482,.321],
      {...WINDOW,solid:false});
    b.part("hopper-meter-frame",x-.42,3.45,z+1.04,.287,.58,.14,IRON,METAL);
    for(var i=0;i<6;i++)
      b.part("hopper-meter-tick-"+i,x-.48,3.24+i*.082,z+1.13,i%2?.053:.083,.014,.017,PAPER,TRIM);
    pipe(b,"feed-supply",[[x,3.75,z],[x-2.38,4.20,z],[x-5.83,4.20,z-1.12],[-22.1,4.20,-15.14]],
      .257,RUST);
    pipe(b,"return-pipe",[[x+.56,2.64,z-.11],[x+2.09,2.64,z-1.08],[x+4.63,3.54,z-1.24],
      [-10.15,3.54,-12.46]],.156,STEEL);
    pipe(b,"feed-arm-nozzle",[[x,2.41,z],[x,2.52,z+.74],[-14.75,2.40,-8.18]],.351,STEEL);
    b.cylinder("feed-arm-pivot",-14.75,2.39,-8.18,.27,.395,.27,IRON,METAL);
    label(b,"hopper-label","RETURN",-15.92,4.30,-10.12,2.12);
  }

  function nursery(b){
    box(b,"nursery-sill",-34.38,-26.93,0,.48,-8.55,-8.20,BLOCK,CONCRETE);
    box(b,"nursery-roof",-34.38,-26.93,4.04,4.21,-15.39,-8.15,BLOCK,RIB);
    box(b,"nursery-west",-34.53,-34.38,0,4.07,-15.39,-8.17,BLOCK,CONCRETE);
    box(b,"nursery-east",-27.20,-26.92,0,4.07,-15.39,-8.17,BLOCK,CONCRETE);
    for(var i=0;i<=4;i++){
      var x=-34.35+i*1.83;
      b.part("nursery-frame-"+i,x,2.31,-8.34,.115,3.64,.145,STEEL,METAL);
      if(i<4)b.part("nursery-glass-"+i,x+.916,2.28,-8.365,1.71,3.54,.049,[.461,.699,.472],WINDOW);
    }
    box(b,"nursery-nest-base",NURSERY-3.11,NURSERY+3.00,FLOOR,.22,-15.3,-9.08,BLOCK,CONCRETE);
    lamp(b,"nursery-front-light",NURSERY,3.72,-8.78,[.927,.569,.225],5.20);
    lamp(b,"nursery-warm-light",NURSERY,3.77,-12.30,[.918,.572,.218],3.4);
    label(b,"nursery-sign","MOLT / 01",NURSERY,3.87,-8.13,3.49);
    for(var i=0;i<18;i++){
      var x=NURSERY+Math.sin(i*2.27)*2.6,z=-12.75+Math.cos(i*.942)*1.73,y=.38+(i%6)*.385;
      var r=.263+(i%4)*.084;
      b.ball("molt-sac-"+i,x,y,z,r,r*1.33,r*.69,i%3?FAT:DARKGEL,{...WET,yaw:i*.80,roll:Math.sin(i)*.35});
      b.ball("molt-sheen-"+i,x+r*.212,y+r*.31,z+r*.42,r*.48,r*.68,r*.29,
        [.691,.549,.296],{...WET,solid:false});
      pipe(b,"molt-tether-"+i,[[x,y-.094,z],[x+(i%2?.241:-.255),y*.53,z-.13],[x-.34,.18,z-.42]],
        .075,i%2?DARKGEL:GEL,WET);
    }
  }

  function control(b){
    var x=FIXTURES.console[0],z=7.02;
    b.part("console-base",x,.058,z,.94,.117,.66,IRON,CONCRETE);
    b.part("console-standard",x,.497,z,.283,.891,.327,STEEL,METAL);
    b.part("console-head",x,.98,z,.99,.265,.574,IRON,METAL);
    b.part("console-face",x,1.113,z+.046,1.005,.078,.54,STEEL,{...METAL,pitch:.149});
    b.part("console-hinge-post",x-.295,1.176,z+.129,.284,.100,.130,IRON,TRIM);
    b.part("console-slot",x+.228,1.170,z-.026,.315,.04,.218,IRON,TRIM);
    b.part("console-label",x,1.005,z+.309,.596,.115,.019,STEEL,TRIM);
    b.text("console-letter","FEED",x,.996,z+.412,PAPER,.072);
    pipe(b,"control-feed",[[x,.656,z],[x-.227,.19,z-.236],[x-.2,.069,6.28],[x-.2,.069,4.78]],
      .042,IRON,TRIM);
  }

  function author(b,site){
    b.site("701-feeding-bay","701场站 · 喂养与蜕壳隔间",site.x,site.z,
      "沿街玻璃可看见湿料进入低槽。分隔间里的蜕膜层与转运闸接在同一条作业线上。",function(){
      b.atElevation(site.y,function(){
        shell(b); treatmentLane(b); reservoir(b); nursery(b); control(b);
      });
    },{kind:"landmark"});
  }

  function clamp(v){return Math.min(1,Math.max(0,v||0));}
  function ease(v){var t=clamp(v);return t*t*(3-2*t);}
  function octant(u){return ((u%1)+1)%1;}
  function feedLine(b,phase,p,time){
    if(phase!=="feed")return;
    var arm=ease(p*6)*(1-ease((p-.80)*6)),running=ease((p-.12)*6)*(1-ease((p-.72)*7));
    pipe(b,"swing-elbow",[[-14.75,2.39,-8.18],[-14.75,2.25,-8.18+arm*2.63],[-14.75,1.78,-8.18+arm*4.08]],
      .274,STEEL,TRIM);
    if(running<=.015)return;
    for(var i=0;i<9;i++){
      var u=octant(time*1.31+i/9),jostle=Math.sin(i*2.59+time*3.46)*.082;
      var y=1.78-1.58*u*u,r=.054+(.028+u*.059)*running;
      b.ball("sliding-mash-"+i,-14.75+jostle,y,-8.18+arm*4.08+Math.sin(i*2.20)*.074,
        r,r*(1.46+.29*u),r*.81,i%3?FAT:DARKGEL,WET);
    }
    for(var i=0;i<6;i++){
      var x=-14.75+Math.sin(i*2.4)*(.22+i*.15),z=-4.1+Math.cos(i*2.4)*(.22+i*.075);
      b.ball("new-feed-"+i,x,.123+.081*running,z,.26+.11*running,.057+running*(.13-i*.013),
        .16+.09*running,i%2?FAT:GEL,WET);
    }
  }

  function animatedFixture(b,phase,p,time){
    var opening=phase==="feed"?ease((p-.77)/.23):phase==="transfer"||phase==="press"||phase==="separate"||
      phase==="fill"?1:phase==="complete"?1-ease(p*2):0;
    var gate=FIXTURES.gate,v=opening*5.56;
    if(opening<.998){
      b.part("transfer-shutter",gate[0],2.63+v,gate[2],.208,5.24,9.02,BLOCK,{...VENT,solid:false});
      b.part("shutter-bottom-bar",gate[0]-.034,.24+v,gate[2],.276,.261,9.12,IRON,TRIM);
      for(var i=0;i<8;i++)
        b.part("shutter-reinforcement-"+i,gate[0]-.119,.46+i*.617+v,gate[2],.146,.137,8.96,STEEL,TRIM);
    }
    var active=phase==="feed",lever=active?.64+Math.sin(Math.PI*p)*.36:0;
    var x=FIXTURES.console[0]-.32,z=7.14;
    b.beam("control-feed-lever",[x,1.19,z],[x,1.38-lever*.075,z+.04+lever*.166],.052,STEEL,TRIM);
    b.ball("control-feed-lever-grip",x,1.38-lever*.075,z+.04+lever*.166,.089,.054,.069,AMBER,TRIM);
    b.part("control-indicator",x+.55,1.20,7.005,.125,.026,.089,active?LIME:AMBER,
      {...LAMP,emission:active?.99:.49,parameter:.80});
    b.part("feed-head-lamp",-15.95,3.59,-10.098,.074,.278,.018,active?LIME:AMBER,
      {...LAMP,emission:active?.81:.36});
    feedLine(b,phase,p,time);
  }
  function draw(b,site,view){
    view=view||{};
    var phase=view.phase||"idle",p=clamp(view.progress),time=view.reducedMotion?0:Number(view.time)||0;
    b.site("701-feeding-motion","701场站 · 湿料、闸门和示廊状态",site.x,site.z,
      "进料臂伸到槽上方。剩料下沉后，闸板升起并露出通往处理间的轨道。",function(){
        b.atElevation(site.y,function(){animatedFixture(b,phase,p,time);});
      });
    var fauna=root.CityShuttleSwarmCreatures;
    if(!fauna)return;
    var orbit=time*.63,dx=Math.cos(orbit)*1.31,dz=-Math.sin(orbit)*.36;
    fauna.draw(b,"701-molt-juvenile","runner",{x:site.x+NURSERY+.74+Math.sin(orbit)*1.31,
      y:site.y+.24,z:site.z-9.85+Math.cos(orbit)*.36,yaw:Math.atan2(dx,dz)},{
      time:time,activity:"walk",speed:view.reducedMotion?0:Math.hypot(dx,dz)*.63,travel:time*.54,
      scale:.37,emergence:1,quality:false
    });
  }
  return Object.freeze({FIXTURES:FIXTURES,author:author,draw:draw});
});
