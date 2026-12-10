/* Stone channels follow the real west bank of each terrace. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-mountain-village"):root.CityShuttleMountainVillage,
    node?require("./city-shuttle-irrigation-gate"):root.CityShuttleIrrigationGate);
  if(node)module.exports=api;
  if(root)root.CityShuttleIrrigation=api;
})(typeof window!=="undefined"?window:globalThis,function(Village,Gate){
  "use strict";
  var ID="shikan-irrigation",NAME="青岬山谷 · 石坎村 · 分水石径",YAW=Village.YAW;
  var ROCK=[.394,.389,.311],LIME=[.588,.572,.477],SEDIMENT=[.30,.285,.216],WOOD=[.421,.299,.189];
  var STONE={material:23,wx:.63,wy:.36},PLANK={material:26,wx:.46,wy:.35};
  var WATER={material:3,solid:false},FOAM={material:6,solid:false,emission:.075};
  function p(u,y,v){return Village.at(u,y,v);}
  function anchor(id,name,u,y,v,yaw){
    var [x,,z]=p(u,y,v);
    return {id:ID+"-"+id,name:name,x:x,y:y,z:z,yaw:yaw??YAW};
  }
  var HOST=anchor("keeper","宋婶",-19.02,13.4496,23.55,YAW+Math.PI*.5);
  var GATE={...anchor("gate","木闸分水盒",-14.95,13.758,24.58),
    zone:anchor("gate-use","分水闸操作位",-16.85,15.16,24.58)};
  var SPAWN={...anchor("start",NAME,-17.87,13.4722,23.63,YAW-Math.PI*.5),pitch:-.14};
  var TARGETS=Object.freeze({
    rice:{id:ID+"-rice",name:"稻田进水口",zone:anchor("rice-look","稻田进水口",-17.95,10.18,3.60)},
    vegetables:{id:ID+"-vegetables",name:"菜畦进水口",zone:anchor("vegetables-look","菜畦进水口",-17.85,13.10,17.54)}
  });
  var MARKS=Object.freeze([{...GATE.zone,id:GATE.id,name:"石坎村分水闸"},...Object.values(TARGETS).map(function(branch){
    return {...branch.zone,id:branch.id,name:branch.name};
  })]);
  function coordinates(q){return [q.x,q.y,q.z];}
  var ports=Gate.ports(GATE);
  var FEED=[p(-14.95,14.32,27.38),p(-14.95,14.19,26.64),p(-14.95,13.97,26.10),coordinates(ports.inlet)];
  var RICE=[coordinates(ports.rice),p(-15.16,13.836,22.62),p(-15.10,13.815,21.18),
    p(-15.10,13.804,20.83),p(-15.10,11.975,20.61),p(-15.09,11.92,18.59),
    p(-15.06,11.895,14.15),p(-15.09,11.883,13.72),p(-15.09,10.228,13.49),p(-15.04,10.17,12.9),
    p(-15.04,10.144,7.22),p(-15.03,10.127,6.82),p(-15.05,9.012,6.57),p(-15.01,8.970,5.76),p(-14.11,8.928,5.76)];
  var GREENS=[coordinates(ports.vegetables),p(-13.78,13.834,22.47),p(-13.84,13.812,21.19),
    p(-13.84,13.79,20.83),p(-13.84,11.996,20.61),p(-13.86,11.921,19.83),p(-13.88,11.854,18.59),
    p(-11.75,11.833,18.59),p(-5.4,11.810,18.59),p(2.4,11.797,18.59),p(10.39,11.79,18.59)];
  var MAP_ROUTES=Object.freeze([
    {id:ID+"-supply",points:FEED,type:"canal",width:.62},
    {id:ID+"-to-rice",points:RICE,type:"canal",width:.60},
    {id:ID+"-to-vegetables",points:GREENS,type:"canal",width:.59}
  ]);
  function route(points,width){
    var duration=0;
    var parts=points.slice(1).map(function(end,i){
      var start=points[i],dx=end[0]-start[0],dy=end[1]-start[1],dz=end[2]-start[2],horizontal=Math.hypot(dx,dz);
      var fall=-dy>horizontal*.48,length=Math.hypot(dx,dy,dz),seconds=Math.max(.068,length/(fall?3.3:2.15));
      var part={start:start,end:end,side:[dz/horizontal,0,-dx/horizontal],begin:duration,seconds:seconds,fall:fall,width:width};
      duration+=seconds;return part;
    });
    return {parts:parts,duration:duration,end:points[points.length-1]};
  }
  var TRACKS=Object.freeze({rice:route(RICE,.60),vegetables:route(GREENS,.56)}),SUPPLY=route(FEED,.51),DELAY=.85;
  function clamp(v){return Math.max(0,Math.min(1,v));}
  function position(part,t,side,raise){
    return part.start.map(function(a,i){return a+(part.end[i]-a)*t+part.side[i]*side+(i===1?raise:0);});
  }
  function strip(b,id,part,t0,t1,left,right,raise,tint,finish){
    var a=position(part,t0,left,raise),d=position(part,t0,right,raise);
    var c=position(part,t1,left,raise),e=position(part,t1,right,raise);
    b.triangle(id+"-a",[a,c,d],tint,finish);b.triangle(id+"-b",[d,c,e],tint,finish);
  }
  function channel(b,id,track){
    track.parts.forEach(function(part,i){
      var h=part.width*.55;
      strip(b,id+"-bed-"+i,part,0,1,-h,h,-.053,part.fall?WOOD:SEDIMENT,part.fall?PLANK:STONE);
      for(var side of [-1,1]){
        var offset=side*(h-.025);
        var low=position(part,0,offset,-.06),high=position(part,1,offset,-.06);
        var a=position(part,0,offset,.092),c=position(part,1,offset,.092);
        b.triangle(id+"-bank-a-"+i+"-"+side,[low,a,high],ROCK,STONE);
        b.triangle(id+"-bank-b-"+i+"-"+side,[high,a,c],ROCK,STONE);
        b.beam(id+"-coping-"+i+"-"+side,a,c,.078,part.fall?WOOD:LIME,part.fall?PLANK:STONE);
        if(part.fall){
          var tie=position(part,.43,offset,-.15),base=tie.slice();
          base[1]-=.48;
          b.beam(id+"-chute-brace-"+i+"-"+side,tie,base,.082,WOOD,PLANK);
        }
      }
    });
  }
  function slab(b,id,u,y,v,w,h,d,tint,material){
    b.part(id,...p(u,y,v),w,h,d,tint,{...material,yaw:YAW});
  }
  function author(b){
    b.site(ID,NAME,0,0,"山坡蓄水槽、木闸、跌水板和通往两块田的分水支渠。",function(){
      slab(b,"spring-tank-foot",-14.95,13.88,27.43,2.18,.24,1.62,LIME,STONE);
      slab(b,"spring-tank-base",-14.95,14.069,27.43,1.72,.37,1.39,ROCK,STONE);
      slab(b,"tank-back",-14.95,14.39,28.07,1.72,.44,.17,LIME,STONE);
      for(var side of [-1,1]){
        slab(b,"tank-wall-"+side,-14.95+side*.77,14.386,27.43,.18,.448,1.25,ROCK,STONE);
        slab(b,"stone-mouth-"+side,-14.95+side*.46,14.314,26.84,.56,.305,.22,LIME,STONE);
      }
      slab(b,"tank-pool",-14.95,14.319,27.44,1.31,.016,1.08,[.149,.31,.274],WATER);
      slab(b,"flush-crossing",-16.61,13.678,24.58,1.18,.124,.88,LIME,STONE);
      for(var row of [-1,1]){
        slab(b,"crossing-seam-"+row,-16.61,13.745,24.58+row*.249,1.12,.006,.022,ROCK,{...STONE,solid:false});
      }
      channel(b,"supply",SUPPLY);
      channel(b,"rice",TRACKS.rice);
      channel(b,"vegetables",TRACKS.vegetables);
      slab(b,"rice-sluice-apron",-14.81,8.876,5.76,1.53,.078,.87,ROCK,STONE);
      slab(b,"greens-outlet-apron",10.41,11.755,18.59,.38,.099,.74,LIME,STONE);
    },{kind:"mountain-village",district:Village.ID});
    Gate.author(b,GATE);
  }
  function progress(state){
    var track=TRACKS[state?.selection];
    if(!track||!["flow","inspect","done"].includes(state?.step??state?.phase))return {track:null,clock:0,elapsed:0,arrived:false,opening:0};
    var elapsed=state.step==="flow"||state.phase==="flow"?state.elapsed:track.duration+DELAY+1;
    var clock=Math.max(0,elapsed-DELAY);
    return {track:track,clock:clock,elapsed:elapsed,arrived:clock>=track.duration,opening:clamp(elapsed/1.1)};
  }
  function wetRun(b,id,track,clock,time){
    track.parts.forEach(function(part,i){
      var reach=clamp((clock-part.begin)/part.seconds),half=part.width*.455;
      if(reach*part.seconds<.014)return;
      strip(b,id+"-current-"+i,part,0,reach,-half,half,.003,part.fall?[.24,.53,.50]:[.105,.346,.315],WATER);
      var wave=(time*(part.fall?2.3:1.17)-i*.31+12)%1;
      var stroke=Math.min(reach,wave+(part.fall?.29:.12));
      if(stroke-wave>.045)strip(b,id+"-ripple-"+i,part,wave,stroke,-half*.35,half*.69,.017,[.415,.602,.511],FOAM);
      if(part.fall&&reach>.93){
        for(var j=0;j<3;j++){
          var turn=(time*3.2+j/3)%1,q=position(part,1,(j-1)*.11,.035+Math.sin(turn*Math.PI)*.13);
          b.ball(id+"-landing-spray-"+i+"-"+j,...q,.032,.046,.026,[.535,.688,.57],FOAM);
        }
      }
    });
  }
  function draw(b,camera,state,time){
    var active=progress(state),audio=[],event=null;
    if(Math.hypot(camera[0]-GATE.x,camera[1]-GATE.y,camera[2]-GATE.z)>118)return {audio:audio,event:event};
    Gate.draw(b,GATE,{opening:active.opening,branch:state?.selection},time);
    // Use an origin site because its survey points already use world coordinates.
    b.site(ID+"-water","分水流向",0,0,"选中的支路由水头逐段填充。",function(){
      wetRun(b,"supply",SUPPLY,SUPPLY.duration,time);
      if(!active.track)return;
      wetRun(b,"branch",active.track,active.clock,time);
      if(active.arrived){
        var head=active.track.end,r=.13+(time*.75%1)*.18;
        b.cylinder("outlet-ripples",head[0],head[1]+.015,head[2],r,.007,r*.69,[.315,.51,.401],{...WATER,material:3});
      }
    });
    if(active.track){
      var head=active.track.parts.find(function(part){return active.clock<part.begin+part.seconds;})||active.track.parts.at(-1);
      var wet=position(head,clamp((active.clock-head.begin)/head.seconds),0,.06);
      if(active.opening>0)audio.push({id:ID+"-ditch-water",kind:"water",x:wet[0],y:wet[1],z:wet[2],gain:head.fall?.52:.30,radius:24});
      event={id:ID,phase:state.step??state.phase,selection:state.selection,arrived:active.arrived,run:state.run,
        x:wet[0],y:wet[1],z:wet[2],label:active.arrived?(state.selection==="rice"?"稻田进水口已到水":"菜畦进水口已到水"):"水正沿石槽下行"};
    }
    return {audio:audio,event:event};
  }
  return Object.freeze({ID:ID,HOST:HOST,GATE:GATE,TARGETS:TARGETS,SPAWN:SPAWN,MARKS:MARKS,
    MAP_ROUTES:MAP_ROUTES,author:author,progress:progress,draw:draw});
});
