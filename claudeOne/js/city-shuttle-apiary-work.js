/* One frame of comb, from the apiary rack to the courtyard extractor. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors,
    node?require("./city-shuttle-mountain-village"):root.CityShuttleMountainVillage,
    node?require("./city-shuttle-apiary-errand"):root.CityShuttleApiaryErrand);
  if(node)module.exports=api;
  if(root)root.CityShuttleApiaryWork=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors,Village,Task){
  "use strict";

  var TAU=Math.PI*2,CARRY_REACH=.49,LOADING_TIME=.83;
  var WOOD=[.448,.323,.197],OLD_WOOD=[.378,.305,.204],TIN=[.535,.568,.527],DARK=[.27,.336,.325];
  var BRASS=[.65,.519,.288],WAX=[.816,.574,.218],HONEY=[.766,.444,.095],PAPER=[.802,.754,.590];
  var TIMBER={material:26,wx:.28,wy:.38},METAL={material:21},ROUND={shape:2,parameter:1,material:21};
  var STATION_LABELS={offer:"石坎村 · 山蜜工棚",collect:"石坎村 · 去蜂场取一框蜂脾",carry:"石坎村 · 把蜂脾带到晒场摇蜜机",
    spin:"石坎村 · 正在摇蜜",fill:"石坎村 · 蜂蜜已摇出，可以开龙头",pour:"石坎村 · 山蜜流进玻璃罐",
    label:"石坎村 · 去木案贴签",report:"石坎村 · 蜜罐已贴签，去找阿禾",done:"石坎村 · 一罐山蜜做好了"};
  var KEEPER=Object.assign({},Actors.PROFILES[21],{worn:true,apron:true,hat:[.625,.568,.398],
    top:[.463,.392,.277],bottom:[.294,.340,.291],height:1.68});

  function clamp(t){return Math.max(0,Math.min(1,t));}
  function ease(t){var u=clamp(t);return u*u*(3-2*u);}
  function mix(a,b,t){return a+(b-a)*t;}
  function angleOf(p){return p.yaw??Village.YAW;}
  function offset(p,x,y,z){
    var yaw=angleOf(p),c=Math.cos(yaw),s=Math.sin(yaw);
    return {x:p.x+c*x+s*z,y:p.y+y,z:p.z-s*x+c*z,yaw:yaw};
  }
  function relativeHand(p,target){
    var yaw=angleOf(p),c=Math.cos(yaw),s=Math.sin(yaw),x=target.x-p.x,z=target.z-p.z;
    return [c*x-s*z,target.y-p.y,s*x+c*z];
  }
  function carriedHeight(player){
    var gait=(player.gaitCycles||0)*TAU;
    return .96-.258*(player.crouch||0)+Math.sin(gait)**2*.019*Math.min(1,(player.speed||0)/1.2);
  }
  function carryPose(player){
    return offset({x:player.x,y:player.y,z:player.z,yaw:Math.PI-(player.bodyYaw??player.yaw??0)},0,carriedHeight(player),CARRY_REACH);
  }
  function carryHands(player){
    var height=carriedHeight(player)+.122;
    return [[-.307,height,CARRY_REACH],[.307,height,CARRY_REACH]];
  }
  function machine(){return {...Task.EXTRACTOR,yaw:Village.YAW};}
  function preparation(){return offset({...Task.PICKUP,yaw:Village.YAW},0,0,.14);}
  function bench(){return {...Task.LABEL,yaw:Village.YAW};}
  function motion(state){
    var phase=state.phase,elapsed=state.elapsed||0;
    var t=phase==="spin"?clamp((elapsed-LOADING_TIME)/(Task.SPIN_SECONDS-LOADING_TIME)):0;
    var crankAngle=TAU*4*(t-Math.sin(TAU*t)/TAU);
    var pourTime=Task.POUR_SECONDS||2.5;
    var jarFill=phase==="pour"?ease((elapsed-.17)/(pourTime-.38)):["label","report","done"].includes(phase)?1:0;
    var combLocation=["offer","collect"].includes(phase)?"rack":phase==="carry"?"hands":"extractor";
    return {phase:phase,elapsed:elapsed,crankAngle:crankAngle,rotorAngle:crankAngle*2,
      rotationSpeed:phase==="spin"?1-Math.cos(TAU*t):0,jarFill:jarFill,combLocation:combLocation,
      dripping:phase==="pour"&&elapsed>.15&&elapsed<pourTime-.10,
      labeled:phase==="report"||phase==="done"};
  }

  function drawFrame(b,pose,drained){
    b.site("shikan-honey-comb","杉木蜜脾框",pose.x,pose.z,"一只可搬运的木框，正反两面都有压过的蜂房和挂耳。",function(b){
      var e=new Actors.Emitter(b,pose);
      e.part("wax-core",[0,0,0],[.540,.360,.048],WAX,{material:24,wx:.086,wy:.069});
      for(var side of [-1,1]){
        e.part("side-rail-"+side,[side*.288,0,0],[.037,.433,.070],OLD_WOOD,TIMBER);
        e.part("crossbar-"+side,[0,side*.208,0],[side>0?.694:.598,.033,.077],WOOD,TIMBER);
        e.part("peg-"+side,[side*.286,.207,.040],[.038,.019,.010],BRASS,METAL);
      }
      var face=drained?[.738,.532,.267]:[.929,.727,.327];
      for(var z of [-.031,.031])for(var row=0;row<5;row++)for(var col=0;col<8;col++){
        var x=(col-3.5)*.058+(row%2?.012:-.012),y=(row-2)*.060;
        if(Math.abs(x)>.242)continue;
        e.part("cell-"+z+"-"+row+"-"+col,[x,y,z],[.050,.051,.010],(row+col)%4===0?face:WAX,
          {shape:2,parameter:.77,pitch:Math.PI/2,material:24,wx:.056,wy:.049});
      }
    });
  }

  function drawPreparation(b,p){
    b.site("shikan-comb-rack","林缘蜂脾架",p.x,p.z,"木架边放着帆布盖和一个用过的分蜜叉。",function(b){
      var e=new Actors.Emitter(b,p);
      for(var x of [-.44,.44]){
        e.part("rack-leg-"+x,[x,.441,0],[.078,.879,.511],OLD_WOOD,TIMBER);
        e.beam("brace-"+x,[x,.25,-.24],[x,.76,.24],.047,WOOD,TIMBER);
      }
      e.part("rack-top",[0,.915,0],[1.022,.089,.627],WOOD,TIMBER);
      e.part("frame-stop",[0,.993,-.186],[.756,.112,.073],OLD_WOOD,TIMBER);
      e.part("canvas",[.326,.970,.166],[.251,.031,.243],PAPER,{material:13,yaw:.153});
      e.beam("comb-fork-handle",[-.453,.974,.146],[-.315,.995,.201],.037,WOOD,TIMBER);
      for(var i=0;i<4;i++)e.beam("fork-pin-"+i,[-.318,.995,.185+i*.016],[-.262,1.017,.207+i*.016],.009,TIN,METAL);
    });
  }

  function rotorHandle(p,rad){
    return offset(p,-.561,.970+Math.cos(rad)*.152,Math.sin(rad)*.152);
  }
  function drawExtractor(b,p,state){
    b.site("shikan-honey-extractor","手摇摇蜜机",p.x,p.z,"旧镀锌桶以分段桶壁、皮带齿轮和透明观察片显示摇蜜过程。",function(b){
      var e=new Actors.Emitter(b,p);
      for(var i=0;i<3;i++){
        var t=i/3*TAU+.28;
        e.beam("leg-"+i,[Math.cos(t)*.317,.49,Math.sin(t)*.317],[Math.cos(t)*.446,.061,Math.sin(t)*.446],.063,DARK,METAL);
        e.part("foot-"+i,[Math.cos(t)*.446,.035,Math.sin(t)*.446],[.144,.057,.138],BRASS,ROUND);
      }
      e.part("base-disc",[0,.493,0],[.827,.073,.827],DARK,ROUND);
      for(var i=0;i<18;i++){
        var a=i/18*TAU,x=Math.sin(a)*.414,z=Math.cos(a)*.414;
        e.part("lower-skin-"+i,[x,.604,z],[.146,.172,.038],i%4===0?DARK:TIN,{...METAL,yaw:a});
        var window=i===0||i===1||i===17;
        e.part("upper-skin-"+i,[x,.913,z],[.146,.450,.032],window?[.50,.654,.615]:TIN,
          {...METAL,yaw:a,material:window?35:21,detail:window?.16:0});
        e.part("top-rim-"+i,[x,1.151,z],[.150,.039,.065],BRASS,{...METAL,yaw:a});
      }
      e.part("axle-foot",[0,.56,0],[.167,.110,.167],BRASS,ROUND);
      e.part("spindle",[0,.842,0],[.037,.568,.037],BRASS,ROUND);
      e.part("spindle-key",[0,1.183,0],[.088,.089,.088],TIN,ROUND);
      if(state.combLocation==="extractor"||state.phase==="spin")for(var side of [-1,1]){
        var theta=state.rotorAngle+side*Math.PI/2;
        e.part("rotor-mark-"+side,[Math.sin(theta)*.307,1.161,Math.cos(theta)*.307],[.053,.027,.119],BRASS,{...METAL,yaw:theta});
      }
      e.part("crank-bracket",[-.412,.970,0],[.152,.194,.204],DARK,METAL);
      e.part("crank-axle",[-.482,.970,0],[.156,.058,.058],BRASS,METAL);
      var radial=[-.521,.970+Math.cos(state.crankAngle)*.152,Math.sin(state.crankAngle)*.152];
      e.beam("crank-arm",[-.519,.970,0],radial,.033,BRASS,METAL);
      e.beam("crank-grip",radial,[-.601,radial[1],radial[2]],.054,WOOD,TIMBER);
      e.part("jar-ledge",[0,.357,.560],[.350,.095,.337],WOOD,TIMBER);
      e.beam("ledge-bracket",[.03,.192,.36],[.03,.350,.664],.066,DARK,METAL);
      e.beam("outlet-tap",[0,.753,.392],[0,.753,.560],.073,BRASS,METAL);
      e.beam("outlet-lip",[0,.753,.560],[0,.691,.560],.057,BRASS,METAL);
      var tapTurn=state.dripping?0:Math.PI/2;
      e.beam("tap-lever",[0,.802,.475],[Math.sin(tapTurn)*.131,.805,.475+Math.cos(tapTurn)*.131],.037,DARK,METAL);
    });
  }

  function drawLabelBench(b,p){
    b.site("shikan-honey-label-bench","晒场贴签案",p.x,p.z,"旧杉木案留了一张晒场标签、细绳和蓝边搪瓷盖。",function(b){
      var e=new Actors.Emitter(b,p);
      for(var side of [-1,1]){
        e.part("trestle-"+side,[side*.414,.393,0],[.083,.782,.485],OLD_WOOD,TIMBER);
        e.beam("bench-strut-"+side,[side*.412,.255,.205],[side*.17,.779,.205],.045,WOOD,TIMBER);
      }
      e.part("label-top",[0,.811,0],[1.048,.115,.688],WOOD,TIMBER);
      e.part("paper-labels",[.260,.879,.013],[.238,.020,.159],PAPER,{material:24,yaw:.27});
      e.part("paper-scrap",[.249,.895,.037],[.160,.009,.078],[.67,.594,.415],{material:24,yaw:-.17});
      e.part("string-roll",[-.329,.934,-.126],[.129,.125,.128],PAPER,ROUND);
      e.beam("loose-label-string",[-.328,.913,-.066],[-.222,.883,.025],.012,[.628,.523,.351],{material:13});
      e.part("enamel-cover",[.318,.891,-.161],[.161,.027,.159],[.317,.459,.438],ROUND);
    });
  }

  function jarAt(state,press,label){
    var underTap=offset(press,0,.405,.560),onBench=offset(label,-.08,.875,.050);
    if(state.phase==="label"){
      var t=ease(state.elapsed/.89);
      return {x:mix(underTap.x,onBench.x,t),y:mix(underTap.y,onBench.y,t)+Math.sin(t*Math.PI)*.114,
        z:mix(underTap.z,onBench.z,t),yaw:onBench.yaw};
    }
    return state.labeled?onBench:underTap;
  }
  function drawJar(b,p,state){
    b.site("shikan-honey-jar","山蜜玻璃罐",p.x,p.z,"玻璃底和罐肩之间可看到蜜面；贴签后有盖、麻绳和晒场纸签。",function(b){
      var e=new Actors.Emitter(b,p);
      var glass={shape:2,parameter:1,material:35,detail:.16};
      e.part("jar-glass",[0,.111,0],[.219,.204,.219],[.609,.701,.629],glass);
      e.part("jar-base",[0,.017,0],[.217,.033,.217],[.469,.583,.466],glass);
      e.part("jar-shoulder",[0,.217,0],[.186,.026,.186],[.574,.654,.565],glass);
      e.part("jar-thread",[0,.240,0],[.163,.021,.163],[.572,.666,.588],glass);
      if(state.jarFill>.006){
        var height=.169*state.jarFill;
        e.part("honey-fill",[0,.026+height/2,0],[.174,height,.174],HONEY,ROUND);
        e.part("honey-surface",[0,.029+height,0],[.174,.006,.173],[.859,.543,.104],ROUND);
      }
      if(state.labeled){
        e.part("lid",[0,.257,0],[.182,.036,.182],[.297,.443,.418],ROUND);
        e.part("jar-label",[0,.141,.107],[.141,.093,.018],PAPER,{material:24,wx:.13,wy:.092});
        e.part("label-ink",[0,.156,.118],[.101,.013,.005],[.358,.315,.215],METAL);
        e.part("label-border",[0,.111,.119],[.119,.008,.005],BRASS,METAL);
        e.part("label-tie",[0,.132,0],[.223,.012,.223],[.649,.538,.352],ROUND);
      }
    });
  }
  function drawStream(b,p,state){
    b.site("shikan-honey-stream","打开的山蜜龙头",p.x,p.z,"金色蜜流从龙头落到同一只罐子里。",function(b){
      var e=new Actors.Emitter(b,p),h=.405+.033+.174*state.jarFill;
      e.beam("honey-stream",[0,.692,.560],[.005,h,.559],.024,HONEY,METAL);
      e.beam("stream-glint",[.009,.682,.565],[.011,h+.017,.565],.006,[.939,.655,.201],METAL);
      var pulse=(state.elapsed*3.8)%1;
      e.ball("falling-drop",[.003,mix(.674,h+.012,pulse),.562],[.019,.027,.019],[.872,.522,.101],METAL);
    });
  }

  function frameAt(state,p,upper,player){
    if(state.combLocation==="rack")return offset(upper,0,1.184,-.115);
    if(state.combLocation==="hands")return player?.carry===Task.CARRY_ID?carryPose(player):null;
    var insert=state.phase==="spin"?ease(state.elapsed/LOADING_TIME):1;
    var mounted=offset(p,0,mix(1.465,.884,insert),mix(.23,0,insert));
    mounted.yaw+=state.rotorAngle;
    return mounted;
  }
  function approach(from,to,elapsed,duration){
    var distance=Math.hypot(to.x-from.x,to.z-from.z),t=clamp(elapsed/duration);
    var toward=Math.atan2(to.x-from.x,to.z-from.z);
    var turn=Math.atan2(Math.sin(to.yaw-toward),Math.cos(to.yaw-toward));
    return {x:mix(from.x,to.x,t),y:mix(from.y,to.y,t),z:mix(from.z,to.z,t),yaw:toward+turn*ease((t-.65)/.35),
      travel:distance*t,speed:t<1?distance/duration:0};
  }
  function keeperAt(state,p){
    var host={...Task.HOST,yaw:angleOf(Task.HOST)};
    var crank=offset(p,-.928,0,-.033),tap=offset(p,-.56,0,.64);
    crank.yaw=p.yaw+Math.PI/2;tap.yaw=p.yaw+1.82;
    if(state.phase==="spin"){
      if(state.elapsed<LOADING_TIME)return approach(host,crank,state.elapsed,LOADING_TIME);
      var hand=rotorHandle(p,state.crankAngle),brace=offset(p,-.442,1.135,-.231);
      crank.handTargets=[relativeHand(crank,hand),relativeHand(crank,brace)];
      return crank;
    }
    if(state.phase==="fill")return crank;
    if(state.phase==="pour"){
      if(state.elapsed<.61)return approach(crank,tap,state.elapsed,.61);
      var grip=offset(p,-.053,.820,.532);
      tap.handTargets=[relativeHand(tap,grip),null];
      return tap;
    }
    if(state.phase==="label"&&state.elapsed<1.31)return approach(tap,host,state.elapsed,1.31);
    return host;
  }

  function draw(b,camera,visible,mission,player,worldTime){
    if(!mission?.phase)return {visiblePeople:0,people:0,audio:[],events:[]};
    var state=motion(mission),press=machine(),upper=preparation(),label=bench();
    var person=keeperAt(state,press),jar=jarAt(state,press,label),comb=frameAt(state,press,upper,player);
    var audio=[],visiblePeople=0;
    function distance(target){return Math.hypot(camera[0]-target.x,camera[1]-target.y,camera[2]-target.z);}
    function sound(kind,id,p,gain,radius,more){
      if(distance(p)<radius)audio.push({kind:kind,id:id,x:p.x,y:p.y,z:p.z,gain:gain,radius:radius,...more});
    }
    if(visible(upper,1.4,105))drawPreparation(b,upper);
    if(visible(press,1.9,105))drawExtractor(b,press,state);
    if(visible(label,1.45,105))drawLabelBench(b,label);
    if(comb&&visible(comb,.82,95))drawFrame(b,comb,state.combLocation==="extractor"&&state.phase!=="spin");
    if(visible(jar,.5,55))drawJar(b,jar,state);
    if(state.dripping&&visible(press,1.3,55))drawStream(b,press,state);
    if(visible(person,.8,105)){
      var mode=person.speed>.05?"walk":state.labeled?"talk":"wait";
      Actors.drawPerson(b,Task.HOST.id,{...person,name:Task.HOST.name},KEEPER,mode,worldTime,person.speed||0,distance(person),person.travel||0);
      visiblePeople++;
    }
    if(state.phase==="spin"&&state.elapsed>.30&&state.elapsed<1.02)
      sound("paper-rustle","shikan-seat-honey-frame",offset(press,0,1,0),.35,16,{oneShot:true,event:1});
    if(state.rotationSpeed>.10)
      sound("apiary-crank","shikan-extractor-crank",offset(press,-.49,.98,0),.19+.13*state.rotationSpeed,18,{pitch:.72+.21*state.rotationSpeed});
    if(state.dripping)sound("apiary-pour","shikan-honey-pour",offset(press,0,.60,.56),.42,13);
    if(state.phase==="report"&&state.elapsed<.72)
      sound("paper-rustle","shikan-label-honey-jar",offset(jar,0,.12,0),.40,12,{oneShot:true,event:1});
    var anchor=state.phase==="collect"?upper:press;
    var event={id:Task.ID,kind:"street-life",phase:state.phase,label:STATION_LABELS[state.phase],x:anchor.x,y:anchor.y,z:anchor.z,range:16,
      crankAngle:state.crankAngle,rotorAngle:state.rotorAngle,rotationSpeed:state.rotationSpeed,jarFill:state.jarFill,dripping:state.dripping,
      combLocation:state.combLocation,labeled:state.labeled};
    return {visiblePeople:visiblePeople,people:1,audio:audio,events:[event]};
  }

  return Object.freeze({draw:draw,carryPose:carryPose,carryHands:carryHands,motion:motion});
});
