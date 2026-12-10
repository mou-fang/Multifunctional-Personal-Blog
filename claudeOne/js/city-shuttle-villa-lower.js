/* An original walkable civil refuge and coastal observation station under the villa. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleVillaLower=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var MARKS=Object.freeze({
    power:Object.freeze([-11.15,1.31,-8.92]),
    signals:Object.freeze([-2.55,1.31,-10.18]),
    console:Object.freeze([7.25,1.31,-8.20])
  });
  var STANCES=Object.freeze({
    power:Object.freeze([-11.15,0,-7.47]),
    signals:Object.freeze([-2.55,0,-8.73]),
    console:Object.freeze([7.25,0,-6.75])
  });
  var STAIR=Object.freeze({x:-17,near:6.055,far:-5.095,width:3.42,rise:3.6});
  var WALK=Object.freeze([
    [-17,3.6,7.1],[-17,3.6,6.17],[-17,0,-5.34],[-17,0,-7.43],[-13.42,0,-7.43],
    STANCES.power,[-7.18,0,-7.43],[-4.81,0,-8.19],STANCES.signals,[-.92,0,-7.28],
    [3.65,0,-6.75],STANCES.console
  ].map(Object.freeze));
  var WALL=[.332,.366,.365],STONE=[.487,.504,.488],PAVE=[.323,.368,.355],RIB=[.263,.324,.311],
    IRON=[.187,.239,.234],STEEL=[.364,.425,.401],INK=[.089,.139,.140],
    WHITE=[.828,.842,.792],TEAL=[.268,.494,.452],AQUA=[.429,.860,.749],
    AMBER=[.945,.660,.328],BRONZE=[.598,.460,.281],WOOD=[.462,.373,.261],
    LEATHER=[.457,.456,.344],GLAZE=[.529,.692,.638];
  var CEMENT={material:24,wx:1.60,wy:.90},TILE={material:41,wx:.94,wy:.72},
    METAL={material:21,wx:.43,wy:.42},CLAD={material:23,wx:.72,wy:.55},
    WOODEN={material:26,wx:.42,wy:1.69},FABRIC={material:13},
    GLASS={material:16},TRIM={...METAL,solid:false},LENS={material:6,solid:false};
  var TOP=3.38;

  function slab(b,id,x0,x1,y0,y1,z0,z1,color,material){
    b.part(id,(x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5,x1-x0,y1-y0,z1-z0,color,material);
  }
  function pipe(b,id,path,width,tint,options=TRIM){
    for(var i=1;i<path.length;i++)b.beam(id+"-"+i,path[i-1],path[i],width,tint,options);
    for(var i=1;i<path.length-1;i++)
      b.ball(id+"-elbow-"+i,...path[i],width*.57,width*.57,width*.57,tint,options);
  }
  function label(b,id,name,x,y,z,span,size=.10,tint=WHITE){
    b.part(id+"-slip",x,y,z,span,.31,.046,INK,TRIM);
    b.text(id,name,x,y+.024,z+.095,tint,size);
  }
  function wall(b,id,x0,x1,z0,z1){
    slab(b,id,x0,x1,-.20,TOP,z0,z1,WALL,CEMENT);
  }
  function guard(b,id,x,p,q){
    var end=q[1]-p[1],length=q[2]-p[2],count=Math.ceil(Math.abs(length)/1.3);
    for(var i=0;i<=count;i++){
      var t=i/count,y=p[1]+end*t,z=p[2]+length*t;
      b.cylinder(id+"-post-"+i,x,y+.46,z,.037,.92,.037,STEEL,METAL);
      b.cylinder(id+"-shoe-"+i,x,y+.026,z,.077,.052,.077,IRON,METAL);
    }
    b.beam(id+"-grip",[x,p[1]+.94,p[2]],[x,q[1]+.94,q[2]],.061,BRONZE,METAL);
    b.beam(id+"-mid",[x,p[1]+.42,p[2]],[x,q[1]+.42,q[2]],.034,STEEL,METAL);
  }
  function stairs(b){
    var n=23,pitch=(STAIR.near-STAIR.far)/n,step=STAIR.rise/n,x=STAIR.x;
    for(var i=0;i<n;i++){
      var y=STAIR.rise-i*step,z=STAIR.near-pitch*(i+.5);
      b.part("stair-stone-"+i,x,y*.5-.121,z,STAIR.width,y+.242,pitch+.008,
        i%5===0?STONE:PAVE,TILE);
      b.part("stair-brass-"+i,x,y+.006,z-pitch*.445,3.23,.012,.041,BRONZE,TRIM);
    }
    for(var side of [-1,1]){
      var railX=x+side*1.64;
      guard(b,"stair-rail-"+side,railX,[railX,3.49,5.78],[railX,.17,-4.65]);
      b.beam("wall-stringer-"+side,[railX+side*.12,3.20,6.05],
        [railX+side*.12,.135,-5.13],.151,IRON,METAL);
    }
    slab(b,"stair-landing",-19.08,-14.91,-.22,0,-7.66,-5.075,PAVE,TILE);
    wall(b,"stair-east-return-wall",-14.95,-14.72,-4.87,6.04);
    for(var i=0;i<8;i++){
      b.part("wall-step-hood-"+i,-14.703,3.13-i*.423,4.69-i*1.294,.078,.147,.26,IRON,TRIM);
      b.part("wall-step-guide-"+i,-14.755,3.105-i*.423,4.69-i*1.294,.021,.061,.188,
        [.849,.734,.526],{...LENS,emission:.44});
    }
  }
  function shell(b){
    slab(b,"foundation",-22.43,18.44,-.301,0,-15.54,11.43,PAVE,TILE);
    wall(b,"north-retaining",-22.43,18.44,-15.52,-15.10);
    wall(b,"south-retaining",-22.43,18.44,10.97,11.42);
    wall(b,"west-retaining",-22.43,-22.04,-15.52,11.42);
    wall(b,"east-retaining",18.04,18.44,-15.52,11.42);
    // Four ceiling plates leave the entire flight open to the villa's interior.
    for(var [i,x0,x1,z0,z1] of [
      [0,-22.41,-19.13,-15.12,10.99],[1,-14.91,18.22,-15.12,10.99],
      [2,-19.13,-14.91,-15.12,-5.20],[3,-19.13,-14.91,6.08,10.99]
    ])slab(b,"ceiling-acoustic-"+i,x0,x1,TOP,3.48,z0,z1,IRON,CLAD);
    for(var [i,x] of [-13.18,-5.6,3.02,11.15,16.42].entries()){
      b.part("wall-seam-n-"+i,x,1.62,-15.076,.052,3.12,.058,STEEL,TRIM);
      b.part("wall-seam-s-"+i,x,1.62,10.946,.052,3.12,.058,STEEL,TRIM);
    }
    for(var [i,z] of [-11.2,-1.9,7.02].entries()){
      b.beam("roof-rib-"+i,[-14.58,3.308,z],[17.98,3.308,z],.138,STEEL,METAL);
      b.part("roof-service-light-"+i,2.4,3.206,z,7.4,.081,.163,IRON,TRIM);
    }
    for(var [i,x] of [-9.95,9.55].entries()){
      b.part("walk-guide-"+i,x,.009,-2.8,.104,.013,12.57,BRONZE,{...CLAD,solid:false});
      b.part("drain-long-"+i,x+(i===0?-.36:.41),.012,-2.8,.11,.017,12.55,RIB,TRIM);
    }
    for(var side of [-1,1]){
      var x=side<0?-21.72:17.69;
      pipe(b,"sprinkler-main-"+side,[[x,2.86,-14.72],[x,2.86,10.69]],.088,STEEL);
      for(var i=0;i<5;i++){
        var z=-12.85+i*5.15;
        pipe(b,"return-branch-"+side+"-"+i,[[x,2.86,z],[x-side*.33,2.86,z],[x-side*.34,2.66,z]],.052,BRONZE);
      }
    }
    pipe(b,"ceiling-service-main",[[-14.52,2.89,-10.04],[-9.82,2.89,-10.04],
      [-9.82,2.89,-12.49],[-1.67,2.89,-12.49],[2.47,2.89,-12.49],
      [2.47,2.89,-11.47],[11.38,2.89,-11.47]],.16,STEEL);
    pipe(b,"ceiling-service-second",[[-14.52,3.025,-10.37],[-9.53,3.025,-10.37],
      [-9.53,3.025,-12.88],[11.48,3.025,-12.88]],.097,BRONZE);
  }
  function terminal(b,id,p,title,span){
    var [x,,z]=p;
    var back=z-.78,front=z-.233;
    slab(b,id+"-pedestal",x-span*.47,x+span*.47,.029,.931,back-.17,front,IRON,METAL);
    slab(b,id+"-skid",x-span*.52,x+span*.52,.035,.112,back-.22,front+.055,STEEL,METAL);
    b.part(id+"-control-deck",x,1.106,(back+front)*.5,span,.31,front-back+.01,STEEL,
      {...METAL,pitch:-.14});
    b.part(id+"-display-back",x,1.437,back+.041,span*.90,.384,.105,INK,METAL);
    b.part(id+"-display-glass",x,1.445,back+.102,span*.815,.309,.027,GLAZE,{...GLASS,solid:false});
    b.part(id+"-switch-rail",x,1.185,z-.395,span*.822,.051,.102,RIB,TRIM);
    for(var i=0;i<7;i++){
      var previous=x+(i-3)*span*.111;
      b.part(id+"-physical-key-"+i,previous,1.218,z-.393,span*.060,.034,.078,
        i===1||i===4?BRONZE:STEEL,TRIM);
    }
    label(b,id+"-identify",title,x,1.701,back+.095,span+.13,.091);
  }
  function equipmentBank(b){
    terminal(b,"house-battery-changeover",MARKS.power,"01 / RESERVE",1.77);
    terminal(b,"house-sensor-relay",MARKS.signals,"02 / RELAY",1.83);
    terminal(b,"house-observation-control",MARKS.console,"03 / COAST WATCH",2.43);
    for(var [i,x] of [-13.3,-11.78,-10.25,-8.73,-5.12,-3.59,-2.08].entries()){
      var h=i<4?2.31:2.02,z=i<4?-12.46:-13.41;
      b.part("rack-"+i,x,h*.5+.09,z,1.38,h,1.69,i<4?STEEL:IRON,METAL);
      b.part("rack-face-"+i,x,h*.54,z+.851,1.31,h*.86,.041,i<4?RIB:INK,CLAD);
      b.part("rack-handle-"+i,x+.412,1.38,z+.897,.063,.312,.052,BRONZE,TRIM);
      for(var j=0;j<5;j++){
        b.part("rack-gill-"+i+"-"+j,x,.39+j*.17,z+.883,1.018,.065,.046,INK,TRIM);
        b.part("rack-filler-"+i+"-"+j,x,.436+j*.17,z+.887,1.025,.014,.041,STEEL,TRIM);
      }
      b.part("rack-number-"+i,x-.278,h*.78,z+.886,.23,.128,.020,WHITE,TRIM);
      if(i<4)b.part("rack-state-plaque-"+i,x+.285,h*.75,z+.914,.23,.071,.020,TEAL,TRIM);
    }
    slab(b,"wall-display-back",3.55,10.91,1.37,2.81,-14.32,-14.04,INK,METAL);
    slab(b,"wall-display-edge",3.68,10.78,1.48,2.71,-14.04,-13.99,STEEL,TRIM);
    slab(b,"wall-display-panel",3.76,10.70,1.54,2.65,-13.986,-13.972,
      [.150,.272,.255],{...CLAD,solid:false});
    label(b,"upstream-title","HEADLAND / STATUS",7.23,2.992,-14.13,4.00,.136);
    for(var [i,x] of [4.41,7.26,10.14].entries()){
      b.part("wall-display-bracket-"+i,x,1.301,-14.21,.322,.117,.29,IRON,METAL);
    }
    pipe(b,"screen-feed",[[7.25,2.84,-14.27],[7.25,3.14,-14.27],[7.25,3.14,-12.06]],.123,STEEL);
  }
  function observationBay(b){
    slab(b,"environment-plinth",11.84,17.46,0,.079,-13.95,-4.27,STONE,TILE);
    slab(b,"environment-glazing",11.80,11.86,.58,2.85,-13.49,-4.49,GLAZE,GLASS);
    for(var [i,z] of [-13.49,-11.24,-8.99,-6.74,-4.49].entries())
      b.part("environment-mullion-"+i,11.829,1.477,z,.134,2.97,.128,STEEL,METAL);
    slab(b,"environment-base",11.67,11.95,0,.594,-13.49,-4.49,RIB,METAL);
    slab(b,"environment-lintel",11.72,11.89,2.845,3.16,-13.49,-4.49,IRON,METAL);
    slab(b,"environment-back",11.83,17.45,0,3.31,-14.01,-13.86,WALL,CEMENT);
    slab(b,"environment-end",11.83,17.47,0,3.28,-4.54,-4.38,WALL,CEMENT);
    for(var [i,z] of [-12.02,-9.04,-6.03].entries()){
      var x=14.14,r=.56+i*.08,end=2.61-i*.13;
      b.cylinder("column-bed-"+i,x,.269,z,r+.19,.379,r+.19,IRON,METAL);
      b.cylinder("column-trim-"+i,x,.489,z,r+.064,.080,r+.064,STEEL,METAL);
      b.cylinder("column-shell-"+i,x,(.537+end)*.5,z,r,end-.537,r,GLAZE,GLASS);
      b.cylinder("column-top-"+i,x,end+.06,z,r+.095,.137,r+.095,BRONZE,METAL);
      b.cylinder("column-tie-"+i,x,end*.647,z,r+.041,.052,r+.041,STEEL,METAL);
      for(var [j,side] of [-1,1].entries()){
        b.beam("column-cage-"+i+"-"+j,[x+side*(r+.062),.406,z],
          [x+side*(r+.065),end+.105,z],.049,STEEL,METAL);
      }
      pipe(b,"column-loop-"+i,[[x,end+.132,z],[x,2.94,z],[17.05,2.94,z],
        [17.05,.56,z],[x+.97,.56,z]],.097,BRONZE);
      b.part("column-check-"+i,16.36,.985,z,.292,.55,.382,TEAL,METAL);
    }
    b.beam("inspection-handle",[11.549,.94,-12.96],[11.549,.94,-4.92],.049,BRONZE,METAL);
    for(var [i,z] of [-13.04,-10.48,-7.84,-5.13].entries()){
      b.part("inspection-rib-"+i,11.775,.94,z,.476,.085,.076,STEEL,METAL);
    }
    b.part("inspection-sign-back",11.676,2.593,-9.19,.056,.309,2.38,INK,TRIM);
    b.text("inspection-sign","AIR SAMPLES",11.612,2.610,-9.19,WHITE,.114,{yaw:-Math.PI/2});
  }
  function chair(b,id,x,z){
    for(var side of [-1,1]){
      b.beam(id+"-front-leg-"+side,[x+side*.246,.04,z+.24],[x+side*.246,.51,z+.194],.071,STEEL,METAL);
      b.beam(id+"-back-leg-"+side,[x+side*.246,.04,z-.29],[x+side*.246,.87,z-.28],.068,STEEL,METAL);
      b.beam(id+"-arm-"+side,[x+side*.321,.668,z-.275],[x+side*.321,.658,z+.135],.071,WOOD,WOODEN);
    }
    b.part(id+"-seat",x,.476,z,.629,.128,.618,LEATHER,FABRIC);
    b.part(id+"-back",x,.711,z-.285,.608,.396,.117,LEATHER,{...FABRIC,pitch:.09});
  }
  function refuge(b){
    for(var [i,x] of [-9.65,-8.43,-7.21,5.94,7.16,8.38].entries())chair(b,"rest-chair-"+i,x,6.73);
    b.part("waiting-carpet",-1.06,.009,6.91,22.74,.013,4.30,[.226,.287,.267],{...FABRIC,solid:false});
    slab(b,"waiting-table",-3.44,1.48,.724,.825,6.02,7.21,WOOD,WOODEN);
    for(var x of [-3.09,1.13])
      b.part("waiting-table-foot-"+x,x,.358,6.65,.135,.718,.631,IRON,METAL);
    for(var [i,x] of [-2.86,-2.44,.36,.78].entries()){
      b.cylinder("waiting-tumbler-"+i,x,.874,6.63,.056,.097,.056,GLAZE,{...GLASS,solid:false});
      b.cylinder("waiting-coaster-"+i,x,.837,6.63,.077,.013,.077,BRONZE,TRIM);
    }
    b.part("rest-blanket-fold",8.36,.574,6.72,.407,.108,.434,[.595,.553,.440],FABRIC);
    for(var [i,x] of [-10.74,-8.94,-7.13].entries()){
      b.part("water-cabinet-"+i,x,1.01,9.64,1.47,2.02,1.14,STEEL,METAL);
      b.part("water-cabinet-door-"+i,x,1.03,9.05,1.36,1.86,.05,i===0?RIB:TEAL,TRIM);
      b.part("water-cabinet-pull-"+i,x+.47,1.17,9.00,.08,.37,.054,BRONZE,TRIM);
      b.part("water-cabinet-detail-"+i,x-.25,1.50,8.989,.36,.14,.009,WHITE,TRIM);
    }
    label(b,"refuge-label","SHELTER / 06",-.76,2.705,10.704,3.56,.155);
    b.part("refuge-back-cushion",-.83,1.693,10.74,7.12,1.54,.161,LEATHER,FABRIC);
    for(var i=0;i<11;i++){
      var x=-4.10+i*.652;
      b.part("refuge-back-slat-"+i,x,2.31,10.609,.042,1.67,.084,WOOD,WOODEN);
    }
    b.part("return-direction-back",-17.03,1.937,-9.74,2.64,.43,.101,INK,TRIM);
    b.text("return-direction","B1 > WATCH",-17.03,1.95,-9.681,WHITE,.155);
    b.part("return-direction-pier",-17.03,.950,-9.75,.102,1.89,.101,IRON,METAL);
    pipe(b,"air-exchange-duct",[[17.16,2.97,9.40],[17.17,2.97,3.55],[17.17,2.97,-3.54]],.36,STEEL);
    for(var [i,z] of [8.42,5.11,1.5,-1.81].entries())
      b.part("refuge-air-grille-"+i,17.16,2.83,z,.45,.055,.37,RIB,{...CLAD,solid:false});
  }
  function author(b,site){
    b.site("villa-lower-coast-watch","住宅地下观测站与临时避护间",site.x,site.z,
      "从室内楼梯走入，沿备用电源和感测中继抵达海岬观测台。",function(){
        b.atElevation(site.y,function(){
          shell(b);
          stairs(b);
          equipmentBank(b);
          observationBay(b);
          refuge(b);
        });
      },{kind:"landmark"});
  }
  function level(v){return Number.isFinite(v)?Math.min(1,Math.max(0,v)):v===true?1:0;}
  function lamp(b,id,x,y,z,power,tint,width){
    b.part(id+"-strip",x,y,z,width,.026,.085,tint,{...LENS,emission:Math.max(.19,power*.67)});
    b.part(id+"-point",x,y-.029,z,.039,.032,.039,tint,{...LENS,emission:power,parameter:5.8});
  }
  function terminalLive(b,id,point,brightness,tint,reading){
    var [x,,z]=point;
    b.part(id+"-beacon",x-.445,1.247,z-.418,.104,.039,.061,tint,{...LENS,emission:.33+brightness*.57});
    b.part(id+"-panel",x,1.451,z-.650,1.088,.237,.013,[.143,.292,.269],{...LENS,emission:.16+brightness*.36});
    for(var i=0;i<4;i++)
      b.part(id+"-letterline-"+i,x-.078+i*.038,1.497-i*.038,z-.636,.45-i*.057,.009,.005,
        tint,{...LENS,emission:.38+reading*.69});
  }
  function draw(b,site,view={}){
    var power=level(view.power),signals=level(view.signals);
    var time=Number.isFinite(view.time)?view.time:0;
    var alert=view.phase==="warning"||view.phase==="pilot"||view.phase==="drift";
    var still=view.reducedMotion===true,blink=still?1:.84+.16*Math.sin(time*2.35);
    var paper=[.941,.900,.758],lead=alert?AMBER:AQUA;
    b.site("villa-coast-watch-live","避护站设备读数与场内照明",site.x,site.z,
      "备用回路、观测信号和玻璃采样筒都随当前站内状态变化。",function(){
        b.atElevation(site.y,function(){
          for(var [i,x,y,z,w] of [
            [0,-13.09,3.17,-8.21,2.61],[1,-7.62,3.18,-8.21,2.61],
            [2,-2.74,3.18,-7.71,2.61],[3,4.6,3.17,-7.38,2.64],
            [4,9.0,3.17,-8.42,2.53],[5,-5.2,3.18,6.46,2.72],
            [6,6.4,3.18,6.45,3.02],[7,-16.92,3.219,-7.3,2.7]
          ]){
            var selected=i<4&&alert;
            lamp(b,"lower-light-"+i,x,y,z,.29+power*(selected?1.17*blink:1.67),selected?AMBER:paper,w);
          }
          terminalLive(b,"reserve-panel",MARKS.power,power,power>.3?AQUA:AMBER,power);
          terminalLive(b,"relay-panel",MARKS.signals,power,signals>.3?AQUA:AMBER,signals);
          terminalLive(b,"watch-panel",MARKS.console,power,lead,signals);
          for(var i=0;i<7;i++){
            var x=[-13.3,-11.78,-10.25,-8.73,-5.12,-3.59,-2.08][i],rear=i<4?-11.541:-12.49;
            var height=i<4?1.943:1.703;
            b.part("rack-battery-led-"+i,x+.27,height,rear,.052,.065,.022,
              power>.1?AQUA:AMBER,{...LENS,emission:power>.1?.91:.47*blink});
          }
          for(var i=0;i<9;i++){
            var thick=i%3===0;
            b.part("graph-column-"+i,4.04+i*.80,2.082,-13.963,.010,.89,.006,
              thick?[.260,.467,.390]:[.215,.349,.308],{...LENS,emission:signals*.37+.08});
          }
          for(var i=0;i<5;i++)
            b.part("graph-row-"+i,7.24,1.744+i*.179,-13.961,6.42,.008,.006,
              [.208,.379,.328],{...LENS,emission:signals*.40+.078});
          for(var i=0;i<13;i++){
            var x=4.08+i*.501;
            var j=signals*(.11*Math.sin(i*.83+(still?0:time*.44))+.046*Math.sin(i*1.93));
            var k=signals*(.11*Math.sin((i+1)*.83+(still?0:time*.44))+.046*Math.sin((i+1)*1.93));
            b.beam("screen-sensor-trace-"+i,[x,2.023+j,-13.941],
              [x+.501,2.023+k,-13.941],.023,lead,{...LENS,emission:.25+signals*.89});
          }
          var stationStatus=view.phase==="recovered"?"BUOY IN TOW":view.phase==="drift"?"BUOY OFFSHORE":
            view.phase==="pilot"?"LIVE TRACK":view.phase==="warning"?"FIELD NOTICE":signals>.5?"LINK READY":"STANDBY";
          b.text("wall-screen-state",stationStatus,7.24,2.425,-13.867,lead,.123);
          for(var i=0;i<3;i++){
            var z=[-12.02,-9.04,-6.03][i],x=14.14,r=.56+i*.08,end=2.61-i*.13;
            var lit=power*(.35+signals*.65),h=.59+signals*(.42+i*.11);
            b.cylinder("ambient-column-level-"+i,x,.517+h*.5,z,r*.81,h,r*.81,
              i===0?[.234,.619,.541]:i===1?[.406,.579,.358]:[.523,.572,.431],
              {...GLASS,solid:false,emission:lit*.24});
            var glow=.83+signals*.29*i;
            b.part("column-base-light-"+i,x,.539,z,.051,.047,.051,
              i===0?AQUA:paper,{...LENS,emission:lit*1.8,parameter:4.6});
            for(var j=0;j<5;j++){
              var offset=(.117*j+((still?0:time)*.20+i*.08))%1;
              b.ball("column-buoy-"+i+"-"+j,x+Math.sin(j*2.38)*r*.55,
                Math.min(end-.23,.604+offset*(glow-.10)),z+Math.cos(j*2.38)*r*.54,
                .033,.046,.033,i===0?AQUA:paper,{...LENS,emission:lit*.74});
            }
          }
        });
      });
  }
  function contains(x,y,z){return y>=-.29&&y<3.38&&x>-22.02&&x<18.02&&z>-15.13&&z<10.96;}
  return Object.freeze({MARKS:MARKS,STANCES:STANCES,WALK:WALK,STAIR:STAIR,author:author,draw:draw,contains:contains});
});
