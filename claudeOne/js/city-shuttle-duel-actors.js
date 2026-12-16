/* Articulated ceremonial armor and effects for the original aerial arena. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors,
    node?require("./city-shuttle-dog-models"):root.CityShuttleDogModels,
    node?require("./city-shuttle-arena-props"):root.CityShuttleArenaProps);
  if(node)module.exports=api;
  if(root)root.CityShuttleDuelActors=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors,Dogs,Props){
  "use strict";

  var METAL={material:21,solid:false};
  var CLOTH={material:13,solid:false};
  var GLASS={material:16,solid:false};
  var LUMEN={material:6,emission:.72,solid:false};
  var EARTH=[.32,.205,.092],PEBBLE=[.56,.37,.17],SPORE=[.56,.74,.20];
  var GEAR=[
    {steel:[.30,.50,.53],edge:[.64,.80,.77],cloth:[.17,.32,.39],lining:[.58,.37,.24],lamp:[.36,.88,.89]},
    {steel:[.52,.36,.27],edge:[.83,.68,.42],cloth:[.42,.17,.16],lining:[.23,.23,.32],lamp:[1.,.59,.25]}
  ];
  var RIVAL_TRIM=[
    {steel:[.49,.35,.25],edge:[.85,.69,.43]},
    {steel:[.31,.37,.49],edge:[.70,.74,.86]},
    {steel:[.42,.29,.35],edge:[.87,.63,.53]}
  ];
  var BLADES={
    windsteel:{length:1,width:1,bend:1},
    reedblade:{length:.89,width:.73,bend:-.42},
    belliron:{length:1.04,width:1.17,bend:.43}
  };
  var SHAFT=[.18,.21,.24],SOLE=[.11,.11,.14],PI=Math.PI;

  function clamp(t){return Math.max(0,Math.min(1,t));}
  function smooth(t){t=clamp(t);return t*t*(3-2*t);}
  function ramp(t,a,b){return smooth((t-a)/(b-a));}
  function blend(a,b,t){return a.map(function(value,i){return value+(b[i]-value)*t;});}
  function offset(a,b,t){return a.map(function(value,i){return value+b[i]*t;});}
  function delta(a,b){return a.map(function(value,i){return value-b[i];});}
  function cross(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];}
  function unit(v){var length=Math.hypot(...v);return v.map(function(n){return n/Math.max(.00001,length);});}

  function rivalGear(actor){
    var base=GEAR[1],appearance=actor.appearance;
    if(actor.profile==="visitor")return {steel:[.43,.58,.62],edge:[.76,.88,.87],cloth:[.10,.19,.24],
      lining:[.16,.33,.39],lamp:[.30,.92,.89],profile:"visitor"};
    if(!appearance)return base;
    var hash=0;
    for(var character of actor.id)hash=(Math.imul(hash,31)+character.codePointAt(0))>>>0;
    var trim=actor.guide?base:RIVAL_TRIM[hash%RIVAL_TRIM.length];
    var top=appearance.top||base.cloth,bottom=appearance.bottom||base.lining;
    return {...base,...trim,cloth:top,lining:bottom,trousers:bottom,skin:appearance.skin,hair:appearance.hair,
      cat:appearance.cat,canine:appearance.canine,jewelry:appearance.jewelry,
      side:actor.guide?0:(hash&1?1:-1),profile:actor.profile};
  }

  function bodyPose(actor,time){
    var mode=actor.mode,t=clamp(actor.progress||0),walk=mode==="walk";
    var gait=(actor.travel||0)*5.6,energy=Math.min(1,Math.abs(actor.speed||0)*.45);
    var pulse=Math.sin(PI*t),footWave=walk?Math.sin(gait)*energy:0;
    var hip=[0,.99+(walk?.020*Math.abs(footWave):.009*Math.sin(time*3.2)),0];
    var feet=[[-.19,.080,.22-footWave*.26],[.20,.080,-.17+footWave*.26]];
    if(walk){
      feet[0][1]+=.10*Math.max(0,Math.cos(gait))*energy;
      feet[1][1]+=.10*Math.max(0,-Math.cos(gait))*energy;
    }
    var bend=.11,turn=0,tilt=0,spin=0,tuck=0;
    var grip=[.30,1.23,.39],edge=[.51,.81,.28],freeHand=null,item=null,sweep=0;
    if(mode==="windup"){
      var charge=smooth(t);
      hip[1]-=.10*charge;turn=-.52*charge;bend-=.22*charge;
      grip=blend(grip,[.41,1.54,.15],charge);edge=blend(edge,[.68,.66,-.32],charge);
      feet[1][2]-=.14*charge;
    }else if(mode==="swing"){
      var cut=smooth(t),angle=1.33-2.70*cut;
      hip[1]-=.10;hip[2]+=.15*cut;turn=-.52+1.03*cut;bend=-.11+.48*cut;
      grip=[.44-.74*cut,1.54-.32*cut,.15+.47*Math.sin(PI*cut)];
      edge=[Math.sin(angle),.68-.89*cut,Math.cos(angle)*.85-.20];
      feet[0][2]+=.21*cut;sweep=cut;
    }else if(mode==="recover"){
      var returnToReady=smooth(t);
      hip[1]-=.10*(1-returnToReady);hip[2]=.15*(1-returnToReady);
      turn=.51*(1-returnToReady);bend=.37-.26*returnToReady;
      grip=blend([-.30,1.22,.15],grip,returnToReady);
      edge=blend([-.98,-.21,-.03],edge,returnToReady);
      feet[0][2]+=.21*(1-returnToReady);
    }else if(mode==="guard"){
      hip[1]-=.13;bend=.23;grip=[.26,1.39,.49];edge=[-.94,.53,.14];
      feet[0][2]+=.12;
    }else if(mode==="roll"){
      tuck=ramp(t,0,.22)*(1-ramp(t,.76,1));
      spin=PI*2*ramp(t,.12,.85);
      hip=blend(hip,[0,.54,-.04],tuck);
      grip=blend(grip,[.30,.68,.34],tuck);edge=blend(edge,[.98,.08,-.12],tuck);
      feet=[blend(feet[0],[-.15,.39,.27],tuck),blend(feet[1],[.15,.34,.11],tuck)];
    }else if(mode==="drink"||mode==="throw"){
      grip=[.32,.96,.19];edge=[.60,-.55,.58];
      if(mode==="drink"){
        var sip=ramp(t,0,.38)*(1-ramp(t,.62,1));
        freeHand=blend([-.30,.91,.20],[-.081,1.61,.24],sip);
        bend=-.09*sip;item=t>.05&&t<.93?"flask":null;
      }else{
        var wind=ramp(t,0,.39),release=ramp(t,.38,.61),rest=ramp(t,.60,1);
        var drawn=blend([-.31,.97,.23],[-.43,1.54,-.28],wind);
        freeHand=blend(blend(drawn,[-.29,1.36,.68],release),[-.31,1.04,.28],rest);
        bend=.36*release*(1-rest);turn=-.43*wind+.75*release-.32*rest;
        item=t<.57?"glob":null;
      }
    }else if(mode==="stagger"){
      bend=-.53*pulse;turn=.34*pulse;tilt=-.16*pulse;
      hip[1]-=.15*pulse;grip=blend(grip,[.55,.94,.13],pulse);edge=blend(edge,[.92,.37,-.10],pulse);
      freeHand=blend([-.26,1.05,.25],[-.56,1.08,.05],pulse);
    }else if(mode==="down"){
      var fall=smooth(t||1);
      spin=-1.32*fall;tilt=-.24*fall;hip[1]-=.10*fall;
      grip=blend(grip,[.54,.95,.11],fall);edge=blend(edge,[.95,.08,.11],fall);
      freeHand=blend([-.26,1.05,.25],[-.48,.88,.15],fall);
    }
    if(actor.heavy&&(mode==="windup"||mode==="swing"||mode==="recover")){
      var ready=mode==="windup"?smooth(t):mode==="swing"?1:1-smooth(t);
      var impact=mode==="swing"?smooth(t):mode==="recover"?1:0;
      var lift=actor.leap?(mode==="windup"?.64*Math.sin(t*PI*.59):mode==="swing"?.615*(1-ramp(t,0,.53)):0):0;
      var brace=blend([.25,1.78,-.19],[.13,.93,.65],impact);
      grip=blend([.30,1.23,.39],brace,ready);
      edge=blend([.51,.81,.28],blend([.31,.76,-.58],[.01,-.39,.94],impact),ready);
      hip[1]+=lift-.12*ready*(1-impact);grip[1]+=lift;
      feet[0][1]+=lift*1.25;feet[1][1]+=lift;
      bend+=.18*impact*ready;turn*=.37;
    }
    if(actor.relic==="twins"&&!freeHand){
      freeHand=mode==="guard"?[-.29,1.38,.39]:[-.32,1.14+.15*pulse,mode==="swing"?.57:.27];
      if(actor.leap)freeHand[1]+=Math.max(0,hip[1]-.99);
    }
    var collar=offset(hip,[0,1,bend],.46-.21*tuck);
    var head=offset(collar,[0,1,bend],.20-.06*tuck);
    var shoulders=[offset(collar,[-Math.cos(turn),-.07,Math.sin(turn)],.23),
      offset(collar,[Math.cos(turn),-.07,-Math.sin(turn)],.23)];
    edge=unit(edge);
    var wrists=[freeHand||offset(grip,edge,-.19),grip];
    var elbows=wrists.map(function(wrist,index){
      var side=index===0?-1:1,shoulder=shoulders[index];
      return offset(blend(shoulder,wrist,.55),[side,-.45,-.26],.16-.05*tuck);
    });
    var legs=feet.map(function(foot,index){
      var side=index===0?-1:1,root=offset(hip,[side,0,0],.126);
      return [root,offset(blend(root,foot,.54),[side*.21,0,1],.17+.10*tuck),foot];
    });
    return {hip:hip,collar:collar,head:head,shoulders:shoulders,wrists:wrists,elbows:elbows,
      legs:legs,spin:spin,tilt:tilt,edge:edge,sweep:sweep,item:item,tuck:tuck,twoHands:!freeHand};
  }

  function frame(pose,yaw,size,width){
    var sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pose.spin),cp=Math.cos(pose.spin);
    var st=Math.sin(pose.tilt),ct=Math.cos(pose.tilt);
    function rotate(p){
      var lift=p[1]*cp-p[2]*sp,forward=p[1]*sp+p[2]*cp;
      var right=p[0]*ct-lift*st,y=p[0]*st+lift*ct;
      return [right*cy+forward*sy,y,-right*sy+forward*cy];
    }
    var pivot=pose.tuck?.49:.72;
    function local(p){return rotate([p[0]*width,p[1]-pivot,p[2]]);}
    var minimum=0;
    if(pose.spin||pose.tilt){
      var points=[[pose.head,.208],[pose.collar,.18],[pose.hip,.17]];
      pose.legs.forEach(function(leg){
        var foot=leg[2];
        points.push([leg[1],.09],[foot,.096],
          [offset(foot,[0,-.16,1],.066),Math.hypot(.066*cp,.143*sp)],
          [offset(foot,[0,-.11,1],.158),Math.hypot(.053*cp,.067*sp)]);
      });
      pose.elbows.forEach(function(elbow){points.push([elbow,.075]);});
      minimum=Math.max(0,...points.map(function(entry){return entry[1]-local(entry[0])[1]-pivot;}));
    }
    function point(p){
      var q=local(p);
      return [q[0]*size,(q[1]+pivot+minimum)*size,q[2]*size];
    }
    return {point:point,up:[st,cp*ct,-sp*ct],spin:pose.spin,yaw:yaw,size:size};
  }

  function distinctiveGear(b,pose,space,gear,time){
    var q=space.point,s=space.size,fur=gear.hair||gear.edge;
    if(gear.cat){
      for(var side of [-1,1]){
        var x=pose.head[0]+side*.091, y=pose.head[1]+.156,z=pose.head[2]-.015;
        var outer=[x+side*.067,y-.016,z+.026],inner=[x-side*.051,y+.022,z+.026];
        var tip=[x+side*.026,y+.167,z-.016],rear=[x,y-.009,z-.057];
        b.triangle("cat-ear-front-"+side,[q(outer),q(tip),q(inner)],fur,{material:29,solid:false});
        b.triangle("cat-ear-back-"+side,[q(inner),q(tip),q(rear)],fur,{material:29,solid:false});
        b.triangle("cat-ear-side-"+side,[q(rear),q(tip),q(outer)],fur,{material:29,solid:false});
        b.triangle("cat-ear-lining-"+side,[q(blend(outer,inner,.25)),q(offset(blend(tip,inner,.25),[0,0,1],.014)),
          q(blend(outer,inner,.78))],[.55,.31,.28],{material:29,solid:false});
      }
    }
    if(gear.cat||gear.canine){
      var tint=gear.canine?Dogs.DOGS.shiba.coat:fur;
      var root=offset(pose.hip,[0,.26,-1],.145),last=q(root);
      for(var segment=1;segment<=10;segment++){
        var t=segment/10,tip=gear.canine?[.18*t*Math.sin(time*2.2),.21*Math.sin(t*PI*.95),-.24*Math.sin(t*PI*.78)]:
          [.32*Math.sin(time*1.5+t*1.7)*t,.41*Math.sin(t*PI*.71),-.46*t+.11*t*t];
        var next=q(offset(root,tip,1));
        next[1]=Math.max(.045*s,next[1]);
        b.beam("identity-tail-"+segment,last,next,(gear.canine?.098-.051*t:.066-.026*t)*s,tint,{material:29,solid:false});
        last=next;
      }
      b.ball("identity-tail-tip",...last,.028*s,.027*s,.028*s,gear.canine?Dogs.DOGS.shiba.cheek:fur,{material:29,solid:false});
    }
    var gold=[.82,.61,.25],neck=offset(pose.collar,[0,-.08,1],.120);
    for(var chain=0;chain<(gear.jewelry||0);chain++){
      var last=null,pendant=null;
      for(var bead=0;bead<=10;bead++){
        var a=(bead-5)*PI/10,curve=Math.cos(a);
        var link=q(offset(neck,[Math.sin(a)*(.145+chain*.017),-curve*(.126+chain*.047),.025+curve*.061+chain*.003],1));
        if(last)b.beam("heirloom-chain-"+chain+"-"+bead,last,link,.018*s,gold,METAL);
        if(bead===5)pendant=link;
        last=link;
      }
      b.ball("heirloom-pendant-"+chain,...pendant,.023*s,.038*s,.014*s,gold,METAL);
    }
  }

  function keepBladeAboveDeck(pose,space,model){
    var lift=pose.edge.reduce(function(sum,v,i){return sum+v*space.up[i];},0);
    var minimum=(.19-space.point(pose.wrists[1])[1])/(1.57*model.length*space.size);
    if(lift>=minimum)return;
    var level=unit(offset(pose.edge,space.up,-lift));
    pose.edge=offset(level.map(function(v){return v*Math.sqrt(1-minimum*minimum);}),space.up,minimum);
    if(pose.twoHands){
      pose.wrists[0]=offset(pose.wrists[1],pose.edge,-.19);
      pose.elbows[0]=offset(blend(pose.shoulders[0],pose.wrists[0],.55),[-1,-.45,-.26],.16-.05*pose.tuck);
    }
  }

  function costume(b,pose,space,gear,time,isRival){
    var q=space.point,size=space.size;
    function plate(id,p,r,tint,material){
      b.ball(id,...q(p),r[0]*size,r[1]*size,r[2]*size,tint,{...(material||METAL),yaw:space.yaw,pitch:-space.spin});
    }
    function brace(id,a,c,w,tint,material){b.beam(id,q(a),q(c),w*size,tint,material||METAL);}
    function facet(id,a,c,d,tint,material){b.triangle(id,[q(a),q(c),q(d)],tint,material||METAL);}

    var mantle=offset(pose.collar,[0,-1,0],.05);
    var chest=blend(pose.collar,pose.hip,.43);
    plate("undersuit",blend(pose.hip,pose.collar,.43),[.204,.259-.095*pose.tuck,.132],gear.cloth);
    plate("cuirass",offset(chest,[0,0,1],.055),[.206,.19-.057*pose.tuck,.124],gear.steel);
    plate("waist-kit",pose.hip,[.174,.126,.133],SHAFT);
    for(var s of [-1,1]){
      var ridge=offset(chest,[s,0,1.03],.13);
      brace("chest-edge-"+s,offset(ridge,[.20*s,1,0],.087),offset(ridge,[-.83*s,-1,.1],.095),.023,gear.edge);
    }
    plate("lapel-clasp",offset(mantle,[0,-.39,1],.154),[.039,.043,.025],gear.lamp);
    if(gear.side){
      var shoulder=pose.shoulders[gear.side===1?1:0];
      brace("mantle-fastening",offset(shoulder,[0,-.12,1],.146),offset(chest,[gear.side*.26,.16,1],.179),.044,gear.cloth,CLOTH);
    }

    if(gear.canine){
      var e=new Actors.Emitter(b,{yaw:space.yaw,pitch:-space.spin},"");
      e.point=q;
      Dogs.uprightHead(e,"arena-",pose.head,1,time,true,0);
    }else{
      plate("helm-bell",offset(pose.head,[0,.19,0],.086),[.120,.147,.119],gear.steel);
      plate("helm-rim",offset(pose.head,[0,-1,.22],.056),[.131,.081,.128],gear.edge);
      plate("face-veil",offset(pose.head,[0,-.032,1],.102),[.111,.073,.030],SHAFT);
      if(gear.skin){
        plate("face-profile",offset(pose.head,[0,-.48,1],.119),[.091,.072,.046],gear.skin,CLOTH);
        brace("cheek-guard",offset(pose.head,[-.79,-.71,1],.126),offset(pose.head,[.79,-.71,1],.126),.025,gear.edge);
      }
      for(var side of [-1,1]){
        var eye=offset(pose.head,[side*.59,.22,1],.126);
        brace("visor-glow-"+side,offset(eye,[-.34,0,0],.065),offset(eye,[.34,.13,0],.065),.013,gear.lamp,LUMEN);
        var temple=offset(pose.head,[side*.98,.09,.08],.121);
        plate("rivet-"+side,temple,[.018,.024,.025],gear.edge);
        if(gear.cat)continue;
        var brow=offset(pose.head,[side*.8,.65,.45],.122);
        var finDirection=[side*(isRival?.78:.26),1.43,-.41];
        if(gear.profile==="courier")finDirection=[side*.58,side===gear.side?1.73:1.13,-1.08];
        if(gear.profile==="caretaker")finDirection=[side*1.19,1.23,side===gear.side?.19:-.28];
        var fin=offset(pose.head,finDirection,.132);
        facet("helm-crest-"+side,brow,fin,offset(brow,[0,0,-1],.146),gear.edge);
      }
    }
    if(gear.cat||gear.canine||gear.jewelry)distinctiveGear(b,pose,space,gear,time);

    pose.legs.forEach(function(leg,index){
      var hip=leg[0],knee=leg[1],foot=leg[2],shoulder=pose.shoulders[index],elbow=pose.elbows[index],wrist=pose.wrists[index];
      brace("thigh-"+index,hip,knee,.159,gear.trousers||gear.cloth,CLOTH);
      plate("knee-"+index,knee,[.085,.107,.071],gear.edge);
      brace("greave-"+index,knee,foot,.135,gear.steel);
      plate("boot-"+index,offset(foot,[0,-.16,1],.066),[.079,.066,.143],SHAFT);
      plate("boot-toe-"+index,offset(foot,[0,-.11,1],.158),[.078,.053,.067],gear.edge);
      brace("upper-arm-"+index,shoulder,elbow,.127,gear.cloth,CLOTH);
      plate("pauldron-"+index,offset(shoulder,[0,.3,0],.071),[.131,.120,.145],gear.steel);
      plate("pauldron-rim-"+index,offset(shoulder,[0,.5,1],.089),[.110,.051,.064],gear.edge);
      brace("vambrace-"+index,elbow,wrist,.105,gear.steel);
      plate("glove-"+index,wrist,[.052,.063,.049],SHAFT);
    });

    var kite=.17-.08*pose.tuck;
    for(var side of [-1,1]){
      var top=offset(mantle,[side*.84,0,-.62],kite);
      var hem=offset(pose.hip,[side*1.04,-.97,-1.37+Math.sin(time*3.9+side*.67)*.18],kite*1.73);
      var middle=offset(blend(top,hem,.45),[0,0,-.08],.55);
      var seam=offset(hem,[side*-.76,1.15,.22],kite);
      facet("mantle-"+side,top,middle,seam,gear.cloth,CLOTH);
      facet("mantle-lining-"+side,middle,hem,seam,gear.lining,CLOTH);
    }
  }

  function blade(b,pose,space,gear,model){
    var q=space.point,size=space.size,grip=pose.wrists[1],edge=pose.edge;
    var side=unit(cross(edge,Math.abs(edge[2])>.90?[0,1,0]:[0,0,1]));
    var depth=unit(cross(side,edge)),guard=offset(grip,edge,.12);
    b.beam("wrapped-grip",q(offset(grip,edge,-.27)),q(guard),.064*size,SHAFT,METAL);
    b.beam("split-quillon",q(offset(guard,side,-.155)),q(offset(guard,side,.155)),.048*size,gear.edge,METAL);
    b.ball("pommel",...q(offset(grip,edge,-.274)),.047*size,.047*size,.047*size,gear.edge,METAL);

    var stations=[[.15,.085,.034,0],[.32,.162,.044,.027],[.94,.136,.039,.055],[1.31,.093,.027,.098],[1.57,.016,.013,.132]];
    function along(at){return .15+(at-.15)*model.length;}
    function bladePoint(at,bend){return offset(offset(grip,edge,along(at)),side,bend*model.bend);}
    var rings=stations.map(function(station){
      var center=bladePoint(station[0],station[3]),width=station[1]*model.width;
      return [offset(center,side,-width),offset(center,depth,station[2]),
        offset(center,side,width),offset(center,depth,-station[2])].map(q);
    });
    for(var i=1;i<rings.length;i++){
      var start=rings[i-1],finish=rings[i];
      for(var panel=0;panel<4;panel++){
        var next=(panel+1)%4,id="blade-facet-"+i+"-"+panel;
        var tint=panel%2===0?gear.edge:gear.steel;
        var material=panel%2===0?GLASS:METAL;
        b.triangle(id+"-a",[start[panel],start[next],finish[next]],tint,material);
        b.triangle(id+"-b",[start[panel],finish[next],finish[panel]],tint,material);
      }
    }
    b.beam("blade-heart",q(bladePoint(.22,0)),q(bladePoint(1.46,.107)),.018*size,gear.lamp,{...LUMEN,emission:.42});
    if(pose.sweep>.12&&pose.sweep<.88){
      var tip=bladePoint(1.54,.13),tail=offset(tip,side,.75*(1-pose.sweep));
      b.triangle("swing-glimmer",[q(bladePoint(.70,0)),q(tip),q(tail)],gear.lamp,GLASS);
    }
  }

  function glob(b,id,p,size){
    b.ball(id+"-core",...p,size,size*.69,size*.91,EARTH,{material:27,solid:false});
    for(var i=0;i<6;i++){
      var theta=i*2.399,lift=(i%3-1)*size*.31,distance=size*(.66+i%2*.16);
      var at=[p[0]+Math.cos(theta)*distance,p[1]+lift,p[2]+Math.sin(theta)*distance];
      b.ball(id+"-clod-"+i,...at,size*.41,size*.34,size*.39,i%2?EARTH:PEBBLE,{material:27,solid:false});
    }
  }

  function fighter(b,id,actor,origin,time,isRival){
    var gear=isRival?rivalGear(actor):GEAR[0],pose=bodyPose(actor,time);
    var space=frame(pose,PI-actor.yaw,actor.appearance?.scale||1,actor.appearance?.width||1);
    var model=Object.hasOwn(BLADES,actor.weapon)?BLADES[actor.weapon]:BLADES.windsteel;
    keepBladeAboveDeck(pose,space,model);
    b.site(id,actor.name||"悬庭对手",origin[0]+actor.x,origin[2]+actor.z,"用关节驱动的悬庭礼甲与发光叶刃",function(){
      b.atElevation(origin[1],function(){
        costume(b,pose,space,gear,time,isRival);
        if(actor.weapon==="spectrum"){
          var focus=space.point(pose.head),charging=actor.mode==="windup"?actor.progress:.16;
          for(var i=-1;i<=1;i++)b.ball("optic-"+i,focus[0]+.092*i*Math.cos(actor.yaw),focus[1]+.028*(1-Math.abs(i)),
            focus[2]+.10*Math.cos(actor.yaw),.039,.023,.039,gear.lamp,{...LUMEN,emission:.48+charging*.61});
        }else if(!Props.relic(b,pose,space,actor,time))blade(b,pose,space,gear,model);
        if(actor.exo)for(var side of [-1,1]){
          var high=space.point(offset(pose.collar,[side,.12,-.49],.28));
          var low=space.point(offset(pose.hip,[side,.09,-.71],.18));
          b.beam("exo-link-"+side,high,low,.079,[.86,.62,.19],METAL);
          b.ball("exo-light-"+side,...high,.073,.073,.073,[.29,1,.78],LUMEN);
        }
        if(actor.heavy&&actor.charge>0&&actor.mode==="windup"){
          var ember=space.point(offset(pose.wrists[1],pose.edge,1.2)),radius=.055+.093*actor.charge;
          b.ball("held-charge",...ember,radius,radius,radius,actor.charge>=.98?[1,.87,.41]:gear.lamp,LUMEN);
        }
        if(pose.item==="glob")glob(b,"in-hand",space.point(pose.wrists[0]),.103);
        if(pose.item==="flask"){
          var hold=space.point(pose.wrists[0]);
          b.ball("flask-body",...offset(hold,[0,1,0],.040),.060,.090,.052,[.84,.45,.24],{...GLASS,emission:.34});
          b.cylinder("flask-neck",...offset(hold,[0,1,0],.122),.029,.061,.026,gear.edge,METAL);
        }
        if(actor.poison>0){
          for(var n=0;n<4;n++){
            var phase=(time*1.61+n*.239)%1,a=time*3.7+n*1.571,r=.33+.18*phase;
            b.ball("status-wisp-"+n,Math.sin(a)*r,.33+phase*.88,Math.cos(a)*r,.034,.051,.033,SPORE,{...LUMEN,emission:.37});
          }
        }
      });
    });
  }

  function effects(b,snapshot,origin){
    var list=snapshot.effects||[],projectile=snapshot.projectile;
    if(!list.length&&!projectile)return;
    b.site("duel-effects","悬庭对决特效",origin[0],origin[2],"着地土屑、护具闪光与恢复余光",function(){
      b.atElevation(origin[1],function(){
        if(projectile){
          var p=[projectile.x,projectile.y,projectile.z];
          glob(b,"airborne",p,.137);
          for(var n=1;n<=3;n++){
            var a=snapshot.player;
            b.ball("mud-drift-"+n,p[0]+(a.x-p[0])*.038*n,p[1]+.033*n,p[2]+(a.z-p[2])*.038*n,
              .076-.014*n,.052,.071,SPORE,{...LUMEN,emission:.28});
          }
          b.ball("airborne-speck",p[0]-.12,p[1]+.055,p[2]+.08,.049,.039,.045,SPORE,LUMEN);
        }
        for(var i=0;i<list.length;i++){
          var e=list[i],age=Math.max(0,snapshot.time-e.time),mud=e.kind==="poison"||e.kind==="splat";
          if(Props.burst(b,e,i,age))continue;
          if(e.kind==="spectral-wave"){
            var reach=Math.min(5.75,age*32+.3),fade=1-clamp(age/.48);
            if(fade<.05)continue;
            var angle=e.yaw||0;
            for(var s=-4;s<4;s++){
              var a=angle+s*.228,c=a+.215;
              b.beam("spectrum-"+i+"-"+s,[e.x+Math.sin(a)*reach,1.24,e.z-Math.cos(a)*reach],
                [e.x+Math.sin(c)*reach,1.24,e.z-Math.cos(c)*reach],.025+.062*fade,[.37,.95,.90],{...LUMEN,emission:fade});
            }
            continue;
          }
          var tint=mud?SPORE:e.kind==="block"?[.53,.88,.92]:[.96,.72,.31];
          var duration=mud?.69:.39,fade=clamp(1-age/duration);
          if(fade<.04)continue;
          for(var j=0;j<6;j++){
            var a=j*PI/3+i,radial=(.19+age*1.26)*(1+j%3*.14);
            var y=Math.max(.066,(e.y??1.04)+Math.sin(age/duration*PI)*(.19+j*.054));
            var r=(.027+(mud?.030:.007)*(j%2))*fade;
            b.ball("spark-"+i+"-"+j,e.x+Math.cos(a)*radial,y,e.z+Math.sin(a)*radial,r,r*1.39,r,mud&&j%2?EARTH:tint,LUMEN);
          }
        }
      });
    });
  }

  function draw(b,origin,snapshot){
    if(!snapshot?.player||!snapshot.rival)return;
    var at=Array.isArray(origin)?origin:[origin.x,origin.y,origin.z];
    fighter(b,"duel-player",snapshot.player,at,snapshot.time,false);
    fighter(b,"duel-rival",snapshot.rival,at,snapshot.time,true);
    Props.contest(b,snapshot,at);
    effects(b,snapshot,at);
  }

  return Object.freeze({draw:draw});
});
