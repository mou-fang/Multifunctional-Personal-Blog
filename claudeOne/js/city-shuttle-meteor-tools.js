/* Held salvage equipment shares the player rig, not a separate interaction screen. */
(function(root,factory){
  var api=factory(typeof module==="object"&&module.exports?require("./city-shuttle-actors.js"):root.CityShuttleActors);
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleMeteorTools=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";
  var CONTACT_PHASE=.58;
  var METAL={material:21},IRON={material:27},GRIP={material:13},WOOD={material:26,wx:.17,wy:.27};
  var GRAY=[.35,.39,.40],DARK=[.125,.156,.174],EDGE=[.63,.67,.65],ALUMINUM=[.54,.63,.65];
  var TIPS=[[0,-.207,.65],[0,.102,.625],[0,.062,.654],[0,.102,.698],[0,.048,.518]];
  var COLORS=[[.55,.58,.51],[.37,.79,.90],[.28,.82,.66],[.66,.48,.92],[.95,.70,.29]];
  var TAU=Math.PI*2;

  function clamp(t){return Math.min(1,Math.max(0,t));}
  function ease(t){t=clamp(t);return t*t*(3-2*t);}
  function blend(a,b,t){return a.map(function(v,i){return v+(b[i]-v)*t;});}
  function sum(a,b){return a.map(function(v,i){return v+b[i];});}
  function delta(a,b){return a.map(function(v,i){return v-b[i];});}
  function scale(a,f){return a.map(function(v){return v*f;});}
  function unit(a){var length=Math.hypot(...a)||1;return scale(a,1/length);}
  function actorPoint(pose,p){
    var s=Math.sin(pose.yaw),c=Math.cos(pose.yaw);
    return [pose.x+c*p[0]+s*p[2],pose.y+p[1],pose.z-s*p[0]+c*p[2]];
  }
  function actorLocal(pose,p){
    var dx=p[0]-pose.x,dz=p[2]-pose.z,s=Math.sin(pose.yaw),c=Math.cos(pose.yaw);
    return [dx*c-dz*s,p[1]-pose.y,dx*s+dz*c];
  }
  function toolPoint(frame,p){
    var s=Math.sin(frame.yaw),c=Math.cos(frame.yaw),sp=Math.sin(frame.pitch),cp=Math.cos(frame.pitch);
    var z=p[1]*sp+p[2]*cp;
    return [frame.at[0]+c*p[0]+s*z,frame.at[1]+p[1]*cp-p[2]*sp,frame.at[2]-s*p[0]+c*z];
  }
  function facing(pose,point,amount){
    if(!point||amount<=0)return pose.yaw;
    var yaw=Math.atan2(point[0]-pose.x,point[2]-pose.z),turn=yaw-pose.yaw;
    return pose.yaw+Math.atan2(Math.sin(turn),Math.cos(turn))*amount;
  }
  function aim(frame,target,local){
    var d=delta(target,frame.at),run=Math.hypot(d[0],d[2]);
    return {yaw:run>.03?Math.atan2(d[0],d[2]):frame.yaw,
      pitch:Math.atan2(local[1],local[2])-Math.atan2(d[1],Math.max(.02,run))};
  }
  function cameraSpace(camera){
    var yaw=camera[3],pitch=camera[4],s=Math.sin(yaw),c=Math.cos(yaw),p=Math.sin(pitch),q=Math.cos(pitch);
    var eye=camera.slice(0,3),front=[s*q,p,-c*q],right=[c,0,s],up=[-s*p,q,c*p];
    return function(point){return sum(eye,sum(scale(right,point[0]),sum(scale(up,point[1]),scale(front,point[2]))));};
  }

  function stance(body,action,size){
    var tier=Math.max(0,Math.min(4,action.tier|0)),active=Boolean(action.active);
    var phase=active?clamp(action.phase||0):0,point=action.point;
    var raised=ease(phase/.34),stroke=ease((phase-.32)/.26),lower=ease((phase-CONTACT_PHASE)/.42);
    var line=ease((phase-.10)/.48)*(1-ease((phase-.77)/.23));
    var pose={...body,yaw:facing(body,point,active?ease(phase/.22):0)};
    var hold=[.25,.985,.355],frame={at:actorPoint(pose,scale(hold,size)),yaw:pose.yaw,pitch:-.58};
    var left;
    if(tier===0){
      var lift=[.31,1.65,.103],contact=[.23,.985,.60];
      if(point){
        var q=actorLocal(pose,point),from=scale(contact,size),direction=unit(delta(q,from));
        var grip=delta(q,scale(direction,Math.hypot(...TIPS[0])*size));
        contact=[Math.min(.41,Math.max(-.08,grip[0]/size)),
          Math.min(1.3,Math.max(.73,grip[1]/size)),Math.min(.68,Math.max(.20,grip[2]/size))];
      }
      hold=blend(blend(blend(hold,lift,raised),contact,stroke),hold,lower);
      frame.at=actorPoint(pose,scale(hold,size));
      frame.pitch=-.69-raised*.97+stroke*1.99-lower*.99;
      if(point&&stroke>0){
        var align=stroke*(1-lower),target=aim(frame,point,TIPS[0]);
        var turn=target.yaw-frame.yaw;
        frame.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*align;
        frame.pitch+=(target.pitch-frame.pitch)*align;
      }
      var second=actorLocal(pose,toolPoint(frame,scale([-.030,.014,-.203],size)));
      left=blend(scale([-.215,.92,.10],size),second,raised*(1-lower));
    }else{
      var push=stroke*(1-lower),jolt=Math.sin(phase*Math.PI*16)*line;
      hold=[.196-jolt*.013,1.035-push*.11+jolt*.018,.423+push*.12];
      if(tier===2){hold[1]-=.087;hold[2]+=.025;}
      if(tier===3)hold[0]-=.054;
      if(tier===4){hold[0]-=.046;hold[1]-=.084;}
      frame.at=actorPoint(pose,scale(hold,size));
      frame.pitch=tier===4?.09:.15;
      if(point&&line>0){
        var target=aim(frame,point,TIPS[tier]);
        frame.yaw=target.yaw;frame.pitch+=(target.pitch-frame.pitch)*line;
      }
      var reach=tier===4?[-.241+line*.24,.11+raised*.21-stroke*.13,.23]:
        tier===3?[-.237,.060,.32]:[-.230,.016,.285];
      left=actorLocal(pose,toolPoint(frame,scale(reach,size)));
    }
    pose.handTargets=[left,scale(hold,size)];
    if(active){
      pose.crouch=Math.max(pose.crouch||0,.18*stroke*(1-lower));
      pose.lookPitch=.07+.23*line;
    }
    return {pose:pose,frame:frame,tier:tier,line:line,phase:phase,impact:stroke*(1-lower)};
  }

  function pick(e){
    e.beam("ash-handle",[0,0,-.257],[0,0,.595],.048,[.49,.327,.192],WOOD);
    e.beam("leather-grip",[0,0,-.25],[0,0,-.027],.066,[.19,.138,.093],GRIP);
    for(var n=0;n<5;n++){
      var z=-.23+n*.036;
      e.beam("grip-seam-"+n,[.026,.015,z],[.027,-.014,z+.013],.007,[.49,.35,.20],WOOD);
    }
    e.part("struck-pin",[0,0,.527],[.087,.077,.151],GRAY,METAL);
    var rings=[[.126,.542,.047,.061],[.042,.566,.083,.094],[-.051,.602,.076,.086],[-.131,.623,.048,.049]]
      .map(function([y,z,w,d]){return [[-w/2,y,z-d/2],[w/2,y,z-d/2],[w/2,y,z+d/2],[-w/2,y,z+d/2]];});
    for(var i=0;i<rings.length-1;i++){
      var a=rings[i],b=rings[i+1];
      for(var j=0;j<4;j++){
        var k=(j+1)%4,face=j===2?EDGE:i%2?GRAY:[.25,.28,.29];
        e.b.triangle("forged-head-"+i+"-"+j+"a",[e.point(a[j]),e.point(b[j]),e.point(b[k])],face,{...IRON,solid:false});
        e.b.triangle("forged-head-"+i+"-"+j+"b",[e.point(a[j]),e.point(b[k]),e.point(a[k])],face,{...IRON,solid:false});
      }
    }
    for(var i=0;i<4;i++){
      var k=(i+1)%4,first=rings[0],last=rings.at(-1);
      e.b.triangle("peen-tip-"+i,[e.point(first[i]),e.point(first[k]),e.point([0,.206,.577])],GRAY,{...IRON,solid:false});
      e.b.triangle("mining-point-"+i,[e.point(last[k]),e.point(last[i]),e.point(TIPS[0])],EDGE,{...IRON,solid:false});
    }
  }
  function brace(e,paint){
    e.beam("lower-insulated-grip",[0,-.146,-.042],[0,.078,.008],.098,DARK,GRIP);
    e.beam("loop-left",[-.064,-.089,.019],[-.178,.044,.202],.031,paint,METAL);
    e.beam("loop-right",[.064,-.089,.019],[.109,.044,.221],.031,paint,METAL);
    e.beam("left-assist",[-.263,.009,.276],[-.143,.009,.276],.079,DARK,GRIP);
  }
  function barrel(e,id,center,radius,length,tint,options){
    e.part(id,center,[radius*2,length,radius*2],tint,{shape:2,parameter:1,pitch:Math.PI/2,...options});
  }
  function prism(e,on,time){
    var blue=[.205,.384,.46];
    brace(e,blue);
    e.part("ceramic-prism-case",[0,.113,.235],[.244,.208,.405],blue,METAL);
    e.part("copper-heat-sink",[0,.205,.239],[.181,.043,.290],[.55,.346,.21],IRON);
    for(var i=0;i<5;i++){
      e.part("cooling-fin-"+i,[0,.231,.139+i*.054],[.210,.029,.016],DARK,METAL);
      e.part("voltage-mark-"+i,[.126,.122,.093+i*.048],[.015,.034,.022],COLORS[1],
        {material:6,emission:.14+on*.46});
    }
    barrel(e,"heat-shield",[0,.105,.45],.153,.110,ALUMINUM,METAL);
    barrel(e,"ceramic-ring",[0,.105,.509],.108,.039,DARK,METAL);
    var crystal=[0,.103,.549],points=[];
    for(var i=0;i<6;i++){
      var a=i*TAU/6;
      points.push([Math.cos(a)*.071,.103+Math.sin(a)*.071,.519]);
    }
    for(var i=0;i<6;i++){
      e.b.triangle("prism-facet-"+i,[e.point(points[i]),e.point(points[(i+1)%6]),e.point([0,.102,.621])],
        i%2?[.31,.67,.87]:[.68,.893,.98],{material:6,emission:.28+on*(.65+.18*Math.sin(time*16+i)),solid:false});
    }
    e.ball("cold-emitter",crystal,[.014,.014,.021],COLORS[1],{material:6,emission:.30+on*1.2});
  }
  function rollers(e,on,time){
    var mint=[.208,.42,.397];
    brace(e,mint);
    e.part("motor-bed",[0,.073,.208],[.306,.181,.342],mint,METAL);
    e.part("motor-intake",[0,.171,.174],[.188,.047,.198],DARK,{...METAL,material:22,wx:.08,wy:.08});
    var spread=.078,spin=time*(3+on*26);
    for(var side of [-1,1]){
      var x=side*.200;
      e.part("roller-cheek-"+side,[x,.079,.443],[.065,.194,.316],GRAY,METAL);
      e.part("cheek-rib-"+side,[x+side*.016,.179,.441],[.050,.039,.300],mint,METAL);
      for(var j=0;j<3;j++)e.ball("cheek-bolt-"+side+"-"+j,[x+side*.037,.092,.338+j*.085],
        [.020,.022,.022],EDGE,IRON);
      var y=.079+side*spread;
      e.part("roller-drum-"+side,[0,y,.536],[.174,.343,.174],GRAY,{shape:2,parameter:1,roll:Math.PI/2,...IRON});
      for(var i=0;i<10;i++){
        var angle=spin*side+i*TAU/10;
        for(var col=-1;col<=1;col++){
          var a=angle+col*.14;
          e.part("diamond-tooth-"+side+"-"+i+"-"+col,[col*.097,y+.088*Math.cos(a),.536+.088*Math.sin(a)],
            [.068,.037,.031],i%3===0?COLORS[2]:EDGE,{pitch:a,material:i%3===0?6:27,emission:i%3===0?.24+.28*on:0});
        }
      }
    }
  }
  function horn(e,on,time){
    var enamel=[.35,.275,.51];
    brace(e,enamel);
    e.part("compressor",[0,.093,.201],[.226,.190,.380],enamel,METAL);
    barrel(e,"rear-cap",[0,.103,.067],.121,.077,DARK,METAL);
    var rings=[[.239,.083],[.349,.114],[.493,.184],[.611,.254],[.696,.268]],shell=[];
    for(var i=0;i<rings.length;i++){
      var [z,r]=rings[i],section=[];
      for(var j=0;j<12;j++){
        var a=j*TAU/12;
        section.push([r*Math.cos(a),.102+r*Math.sin(a),z]);
      }
      shell.push(section);
      e.b.ring("flare-rib-"+i,section.map(function(p){return e.point(p);}),i===4?.029:.016,
        i===4?ALUMINUM:enamel,{...IRON,solid:false});
    }
    for(var i=1;i<shell.length;i++)for(var j=0;j<12;j++){
      var k=(j+1)%12,a=shell[i-1],b=shell[i];
      var color=j%3===0?[.445,.322,.63]:[.267,.235,.387];
      e.b.triangle("enamel-flare-"+i+"-"+j+"a",[e.point(a[j]),e.point(b[j]),e.point(b[k])],color,{...METAL,solid:false});
      e.b.triangle("enamel-flare-"+i+"-"+j+"b",[e.point(a[j]),e.point(b[k]),e.point(a[k])],color,{...METAL,solid:false});
    }
    barrel(e,"intake-coil",[0,.102,.323],.098,.024,DARK,METAL);
    for(var i=0;i<5;i++){
      var a=time*(1+on*17)+i*TAU/5;
      e.beam("suction-vane-"+i,[0,.102,.335],[Math.cos(a)*.091,.102+Math.sin(a)*.091,.348],.022,
        COLORS[3],{material:6,emission:.26+on*.66});
    }
  }
  function backspace(e,on,time,impact){
    var amber=[.57,.401,.236],key=[.84,.76,.52],depress=impact*.058;
    brace(e,amber);
    e.part("keyboard-housing",[0,.046,.246],[.481,.145,.448],DARK,{...METAL,wx:.10,wy:.09});
    e.part("raised-switch",[0,.133-depress,.238],[.393,.079,.319],amber,METAL);
    e.part("key-bevel",[0,.174-depress,.237],[.417,.054,.340],key,{material:27,wx:.17,wy:.13});
    e.part("key-top",[0,.208-depress,.235],[.365,.022,.283],[.91,.83,.62],IRON);
    var y=.222-depress,arrow=COLORS[4];
    e.beam("engraved-shaft",[-.112,y,.234],[.114,y,.234],.022,DARK,METAL);
    e.beam("engraved-arrow-north",[-.113,y,.234],[-.049,y,.295],.026,DARK,METAL);
    e.beam("engraved-arrow-south",[-.113,y,.234],[-.049,y,.173],.026,DARK,METAL);
    for(var i=0;i<8;i++){
      var lit=on*(.43+.42*Math.sin(time*25+i*.58));
      e.part("status-pixel-"+i,[-.17+i*.048,.06,.478],[.031,.024,.029],arrow,
        {material:6,emission:.22+lit});
    }
    e.part("reset-directory-slot",[0,-.033,.314],[.247,.021,.091],GRAY,METAL);
  }

  function cameraStance(action,camera,size){
    var project=cameraSpace(camera),tier=Math.max(0,Math.min(4,action.tier|0));
    var phase=action.active?clamp(action.phase||0):0;
    var lift=ease(phase/.34),stroke=ease((phase-.31)/.27),returning=ease((phase-CONTACT_PHASE)/.42);
    var line=ease((phase-.10)/.48)*(1-ease((phase-.77)/.23));
    var camPitch=camera[4],yaw=Math.PI-camera[3],ready=project([.32,-.255,.685]);
    var frame={at:ready,yaw:yaw,pitch:-camPitch};
    var left;
    if(tier===0){
      var lifted=project([.405,-.128,.62]);
      var contact=action.point?sum(action.point,scale(unit(delta(ready,action.point)),Math.hypot(...TIPS[0])*size)):
        project([.243,-.326,.84]);
      frame.at=blend(blend(blend(ready,lifted,lift),contact,stroke),ready,returning);
      frame.pitch-=.70+lift*.69;
      if(action.point&&stroke>0){
        var target=aim(frame,action.point,TIPS[0]),amount=stroke*(1-returning),turn=target.yaw-yaw;
        frame.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*amount;
        frame.pitch+=(target.pitch-frame.pitch)*amount;
      }
      var handAt=toolPoint(frame,scale([-.026,.009,-.18],size));
      left=blend(project([-.24,-.391,.56]),handAt,lift*(1-returning));
    }else{
      var push=stroke*(1-returning),jolt=Math.sin(phase*Math.PI*16)*line;
      var height=tier===4?-.302:tier===3?-.275:-.232;
      ready=project([tier===3?.28:.32,height,.68]);
      frame.at=blend(ready,project([.272+jolt*.013,height-.030+jolt*.019,.80]),push);
      frame.pitch+=tier===4?.13:.07;
      if(action.point&&line>0){
        var target=aim(frame,action.point,TIPS[tier]),turn=target.yaw-yaw;
        frame.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*line;
        frame.pitch+=(target.pitch-frame.pitch)*line;
      }
      var reach=tier===4?[-.241+line*.24,.11+lift*.21-stroke*.13,.23]:
        tier===3?[-.237,.060,.32]:[-.230,.016,.285];
      left=toolPoint(frame,scale(reach,size));
    }
    return {frame:frame,tier:tier,line:line,impact:stroke*(1-returning),wrists:[left,frame.at]};
  }
  function playerStance(player,action,firstPerson,camera,profile){
    var size=(profile?.height||1.77)/1.77;
    return firstPerson?cameraStance(action,camera,size):
      stance({...player,yaw:Math.PI-(player.bodyYaw??player.yaw??0)},action,size);
  }
  function rig(pose,action,profile){
    return action?stance(pose,action,(profile?.height||1.77)/1.77).pose:pose;
  }
  function tip(player,action,firstPerson,camera,profile){
    if(!player||!action)return null;
    var data=playerStance(player,action,firstPerson,camera,profile);
    return toolPoint(data.frame,scale(TIPS[data.tier],(profile?.height||1.77)/1.77));
  }
  function viewArms(b,data,camera,profile){
    var project=cameraSpace(camera);
    for(var i=0;i<2;i++){
      var side=i?1:-1,wrist=data.wrists[i];
      var elbow=project([side*.39,-.41,.46]);
      var sleeve=blend(elbow,wrist,.57);
      if(Math.hypot(...delta(elbow,sleeve))<.01||Math.hypot(...delta(sleeve,wrist))<.01)continue;
      b.beam("jacket-"+i,elbow,sleeve,.115,profile?.top||[.282,.375,.413],{...GRIP,solid:false});
      b.beam("arm-"+i,sleeve,wrist,.086,profile?.skin||[.72,.51,.36],{material:28,solid:false});
      b.ball("knuckles-"+i,wrist[0],wrist[1],wrist[2],.066,.060,.076,[.214,.24,.248],{...GRIP,solid:false});
      b.ball("thumb-"+i,wrist[0]+side*.044,wrist[1]+.017,wrist[2],.030,.039,.046,[.274,.293,.301],
        {...GRIP,solid:false});
    }
  }
  var MODELS=[pick,prism,rollers,horn,backspace];
  function draw(b,player,action,firstPerson,camera,time,profile){
    if(!b||!player||!action)return;
    var data=playerStance(player,action,firstPerson,camera,profile),frame=data.frame,size=(profile?.height||1.77)/1.77;
    b.site("held-meteor-tool","手持陨石开采设备",0,0,"设备与角色动作实时同步。",function(){
      if(firstPerson)viewArms(b,data,camera,profile);
      var e=new Actors.Emitter(b,{x:0,y:0,z:0,yaw:frame.yaw,pitch:frame.pitch},"");
      e.point=function(p){return toolPoint(frame,scale(p,size));};
      MODELS[data.tier](e,data.line,time||0,data.impact);
    });
  }
  return Object.freeze({CONTACT_PHASE:CONTACT_PHASE,rig:rig,draw:draw,tip:tip});
});
