/* The request podium controls a mechanical cue arrow at ICEY's public stage. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-icey-arts"):root.CityShuttleIceyArts);
  if(node)module.exports=api;
  if(root)root.CityShuttleIceyShow=api;
})(typeof window!=="undefined"?window:globalThis,function(Arts){
  "use strict";

  var shell=Arts.SOCIAL_PLAZA.stage;
  var STAGE=Object.freeze({
    x:shell.x,y:shell.y,z:shell.z,front:shell.z-shell.depth/2,
    railY:3.29,railZ:shell.z+shell.depth/2-.71,
    podium:Object.freeze({x:-418.8,y:.427,z:-1020.65}),
    interaction:Object.freeze({x:-418.8,y:1.86,z:-1021.02})
  });
  var DURATION=10.8;
  var TIMING=Object.freeze({start:1.5,turn:4.2,applause:8.6});
  var PROGRAMS=Object.freeze({
    forward:Object.freeze({label:"顺向演出",direction:1,first:"闻弦先唱，关棱接场",last:"箭头抵达正向站牌"}),
    reverse:Object.freeze({label:"反向演出",direction:-1,first:"关棱先抛球，闻弦接场",last:"箭头折回了起点"})
  });
  var INK=[.035,.055,.09], BLUE=[.13,.31,.62], STEEL=[.36,.52,.73], WHITE=[.83,.92,.99];
  var COLD=[.27,.59,.97], ICE=[.58,.8,1];
  var NON_SOLID_METAL={material:21,solid:false}, METAL={material:21};
  var EMITTER={material:6,emission:1.6,solid:false};
  var START_X=-3.65, END_X=3.65, TICKS=13;

  function author(b){
    b.site("icey-stage-cue-rail","街演提词轨",STAGE.x,STAGE.railZ,
      "台后两根铝轨供领奏箭头沿站牌跑动，两端各有一只限位开关。",function(b){
      var y=STAGE.railY;
      b.part("backing",0,y,0,8.42,.51,.10,INK,NON_SOLID_METAL);
      for(var side of [-1,1]){
        b.part("rail-"+side,0,y+side*.139,-.066,8.18,.036,.048,STEEL,NON_SOLID_METAL);
        b.part("end-switch-"+side,side*4.03,y,-.106,.19,.28,.12,BLUE,NON_SOLID_METAL);
        b.part("end-switch-cap-"+side,side*4.03,y,-.177,.078,.078,.036,WHITE,NON_SOLID_METAL);
        b.part("mount-"+side,side*3.55,y+.326,.177,.065,.31,.40,STEEL,NON_SOLID_METAL);
      }
      for(var i=0;i<TICKS;i++){
        var x=START_X+(END_X-START_X)*i/(TICKS-1);
        b.part("cue-slot-"+i,x,y-.296,-.025,.235,.103,.075,INK,NON_SOLID_METAL);
      }
      b.text("left-station","A",START_X,y-.63,-.09,STEEL,.15,{yaw:Math.PI});
      b.text("right-station","B",END_X,y-.63,-.09,STEEL,.15,{yaw:Math.PI});
    },{kind:"exhibit"});

    var p=STAGE.podium;
    b.site("icey-show-podium","街演点演台",p.x,p.z,"面向广场过道的旧提词台，带蓝色按键和白色票孔。",function(b){
      b.part("foot",0,p.y+.052,0,.62,.104,.44,INK,METAL);
      b.part("stem",0,p.y+.458,.012,.27,.77,.26,BLUE,METAL);
      b.part("slanted-desk",0,p.y+.89,-.034,.58,.218,.39,INK,{...METAL,pitch:.13});
      b.part("face",0,p.y+.911,-.219,.51,.105,.02,STEEL,NON_SOLID_METAL);
      b.part("card-slot",.038,p.y+.934,-.234,.285,.017,.019,INK,NON_SOLID_METAL);
      b.cylinder("cue-button",-.174,p.y+1.002,-.097,.047,.032,.047,BLUE,NON_SOLID_METAL);
      b.text("use-label","CUE",0,p.y+.697,-.155,WHITE,.105,{yaw:Math.PI});
    },{kind:"exhibit"});
  }

  function smooth(value){
    var t=Math.min(1,Math.max(0,value));
    return t*t*(3-2*t);
  }

  function cue(program,elapsed){
    var toMid=smooth((elapsed-TIMING.start)/(TIMING.turn-TIMING.start));
    var toEnd=smooth((elapsed-TIMING.turn-.3)/(TIMING.applause-TIMING.turn-.3));
    var x=program.direction<0?START_X*(1-toMid+toEnd):START_X*(1-toMid)+END_X*toEnd;
    var twist=program.direction<0?Math.PI*smooth((elapsed-TIMING.turn)/.65):0;
    return {x:x,twist:twist};
  }

  function arrow(b,x,twist,level){
    var y=STAGE.railY, sin=Math.sin(twist), cos=Math.cos(twist);
    var lit={...EMITTER,emission:level};
    b.part("carriage",x,y,-.166,.38,.214,.15,BLUE,NON_SOLID_METAL);
    for(var side of [-1,1])b.cylinder("guide-wheel-"+side,x+side*.127,y-.108,-.189,.067,.052,.067,
      STEEL,{...NON_SOLID_METAL,pitch:Math.PI/2});
    function point(dx,dy){return [x+dx*cos-dy*sin,y+dx*sin+dy*cos,-.303];}
    var tip=point(.49,0);
    b.beam("arrow-stem",point(-.51,0),tip,.116,ICE,lit);
    b.beam("arrow-upstroke",point(.184,.225),tip,.106,WHITE,lit);
    b.beam("arrow-downstroke",point(.184,-.225),tip,.106,WHITE,lit);
  }

  function audioCue(audio,id,kind,run,x,y,z,gain,pitch,radius){
    if(!audio||run==null)return;
    audio.push({id:"icey-request-"+id,kind:kind,x:x,y:y,z:z,gain:gain,pitch:pitch,radius:radius,oneShot:true,event:run});
  }

  function draw(b,camera,state,audio,events){
    if(!state||!camera||Math.hypot(camera[0]-STAGE.x,camera[1]-STAGE.y,camera[2]-STAGE.z)>46)return;
    var phase=state.phase;
    var playing=phase==="playing"&&Number.isFinite(state.elapsed)&&state.elapsed>=0&&state.elapsed<DURATION;
    var program=Object.hasOwn(PROGRAMS,state.program)?PROGRAMS[state.program]:null;
    var elapsed=playing?state.elapsed:phase==="done"&&program?DURATION:0;
    var finish=elapsed>=TIMING.applause;
    var focal=program&&elapsed>0?cue(program,elapsed):{x:START_X,twist:0};

    b.site("icey-live-show","街演提词轨现场",STAGE.x,STAGE.railZ,
      "白色箭头、沿途格灯和两侧席灯跟随现场点演推进。",function(b){
      arrow(b,focal.x,focal.twist,playing?1.92:finish?.89:.44);
      for(var i=0;i<TICKS;i++){
        var distance=(END_X-START_X)*i/(TICKS-1);
        var x=START_X+distance;
        var travelled=program?.direction<0&&elapsed>TIMING.turn
          ?x<=.04&&x>=focal.x-.11:x<=focal.x+.11;
        var seen=elapsed>0&&travelled;
        b.part("rail-indicator-"+i,x,STAGE.railY-.296,-.074,.165,.048,.041,
          seen?ICE:STEEL,{...EMITTER,emission:seen?1.27:.18});
      }
      if(playing&&program){
        var active=elapsed<TIMING.turn?-program.direction:program.direction;
        for(var side of [-1,1]){
          var bright=finish||elapsed>=TIMING.start&&side===active;
          b.part("performer-mark-"+side,side*2,4.125,STAGE.front-STAGE.railZ+.46,
            .182,.053,.19,bright?WHITE:BLUE,{...EMITTER,emission:bright?1.8:.34});
        }
      }
    });

    var p=STAGE.podium;
    if(phase==="choose"||playing||phase==="done"){
      b.site("icey-live-podium","点演控制灯",p.x,p.z,"按键透镜显示点演状态。",function(b){
        b.cylinder("podium-ready",-.174,p.y+1.020,-.097,.038,.018,.038,phase==="choose"?ICE:COLD,EMITTER);
      });
    }
    if(!playing||!program)return;
    if(elapsed>=.06&&elapsed<.5){
      audioCue(audio,"two-up","browse-bell",state.run,STAGE.x,3,STAGE.railZ,.53,program.direction>0?1.1:.9,25);
    }else if(elapsed>=TIMING.turn&&elapsed<TIMING.turn+.42){
      audioCue(audio,"handoff","browse-bell",state.run,STAGE.x+focal.x,STAGE.railY,STAGE.railZ,.42,program.direction>0?1.28:.79,23);
    }
    if(events)events.push({id:"icey-requested-stage",kind:"street-life",phase:finish?"applause":"playing",
      label:program.label+" · "+(finish?program.last:elapsed<TIMING.start?"准备开场":elapsed<TIMING.turn?program.first:"轮到另一位接场"),
      x:STAGE.x,y:1.55,z:STAGE.front,range:20,program:state.program});
  }

  return Object.freeze({STAGE:STAGE,DURATION:DURATION,TIMING:TIMING,PROGRAMS:PROGRAMS,author:author,draw:draw});
});
