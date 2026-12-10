/* Quadrupeds use distance-based footfalls, grounded paws and shared leash anchors. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleDogModels=api;
})(typeof window!=="undefined"?window:globalThis,function(A){
  "use strict";
  var FUR={material:38},LEATHER={material:13,glyph:"-"},METAL={material:21,glyph:"o"};
  var INK=[.11,.086,.070],BRASS=[.66,.57,.35],PINK=[.67,.33,.32],IVORY=[.83,.76,.60];
  var DOGS={
    hound:{stride:.38,shoulder:.275,back:.308,hip:.259,front:.240,rear:-.245,width:.094,nose:.088,
      body:[.104,.107,.340],headRise:.107,coat:[.27,.20,.15],cheek:[.59,.34,.19],belly:[.47,.30,.20],ear:[.30,.202,.14],
      harness:[.51,.29,.18],floppy:true},
    shiba:{stride:.57,shoulder:.433,back:.466,hip:.405,front:.233,rear:-.221,width:.123,nose:.113,
      body:[.136,.151,.303],headRise:.153,coat:[.70,.48,.28],cheek:[.83,.64,.43],belly:[.86,.78,.58],ear:[.64,.41,.24],
      harness:[.27,.58,.51],floppy:false}
  };
  function mix(a,b,t){return a+(b-a)*t;}
  function wrap(t){return t-Math.floor(t);}
  function local(pose,p){
    var x=p[0]-pose.x,z=p[2]-pose.z,c=Math.cos(pose.yaw),s=Math.sin(pose.yaw);
    return [x*c-z*s,p[1]-pose.y,x*s+z*c];
  }
  function world(pose,p){
    var c=Math.cos(pose.yaw),s=Math.sin(pose.yaw);
    return [pose.x+p[0]*c+p[2]*s,pose.y+p[1],pose.z-p[0]*s+p[2]*c];
  }
  function offset(p,yaw,pitch){
    var y=p[1]*Math.cos(pitch)-p[2]*Math.sin(pitch),z=p[1]*Math.sin(pitch)+p[2]*Math.cos(pitch);
    return [p[0]*Math.cos(yaw)+z*Math.sin(yaw),y,-p[0]*Math.sin(yaw)+z*Math.cos(yaw)];
  }
  function at(e,centre,yaw,pitch){
    var anchor=Object.create(e);
    anchor.pose={...e.pose,yaw:e.pose.yaw+yaw,pitch:(e.pose.pitch||0)+pitch};
    anchor.point=function(p){
      var v=offset(p,yaw,pitch);
      return e.point(v.map(function(x,i){return x+centre[i];}));
    };
    return anchor;
  }
  function mouth(s){return [0,-.38*s,1.49*s];}
  function head(e,id,model,s,age,detail,lick,bark){
    function ball(tag,x,y,z,w,h,d,tint,options){e.ball(id+tag,[x*s,y*s,z*s],[w*s,h*s,d*s],tint,options||FUR);}
    ball("skull",0,0,-.08,1.0,.94,1.06,model.coat);
    ball("face-blaze",0,-.13,.55,.768,.52,.617,model.cheek);
    ball("snout",0,-.23,.97,.54,.353,.66,model.belly);
    ball("chin",0,-.49-(bark?.15:0),.91,.48,.173,.56,model.cheek);
    ball("nose",0,-.13,1.52,.309,.213,.246,INK,{material:21,glyph:"o"});
    if(lick>0)ball("tongue",0,-.39-lick*.29,1.25+lick*.24,.225,.075,.27,PINK,{material:28});
    if(bark)ball("mouth-open",0,-.37,1.35,.344,.184,.117,INK,{material:28});
    for(var side of [-1,1]){
      ball("cheek-"+side,side*.64,-.18,.31,.49,.493,.66,model.belly);
      if(model.floppy){
        var flick=Math.sin(age*8+side*.73)*.064;
        ball("ear-base-"+side,side*.87,.16,-.34,.28,.62,.55,model.ear,{material:38,roll:side*.24});
        ball("ear-tip-"+side,side*1.08,-.54+flick,-.33,.264,.59,.463,model.ear,{material:38,roll:side*(.28+flick)});
        if(detail)ball("ear-fold-"+side,side*1.19,-.24,-.065,.112,.413,.285,[.46,.28,.21]);
      }else{
        var back=e.point([side*.67*s,.71*s,-.62*s]),left=e.point([(side*.66-.39)*s,.43*s,.19*s]),
          right=e.point([(side*.66+.36)*s,.48*s,.12*s]),tip=e.point([side*.84*s,1.61*s,-.24*s]);
        e.b.triangle(e.prefix+id+"ear-front-"+side,[left,right,tip],model.ear,{material:38,solid:false});
        e.b.triangle(e.prefix+id+"ear-root-"+side,[left,tip,back],model.coat,{material:38,solid:false});
        e.b.triangle(e.prefix+id+"ear-back-"+side,[back,tip,right],model.coat,{material:38,solid:false});
        if(detail)e.b.triangle(e.prefix+id+"ear-lining-"+side,[[side*.66-.238,.61,.142],[side*.66+.218,.62,.108],[side*.81,1.38,-.146]]
          .map(function(p){return e.point(p.map(function(v){return v*s;}));}),[.63,.42,.32],{material:38,solid:false});
      }
      ball("eye-lid-"+side,side*.685,.21,.665,.21,.145,.162,model.ear);
      ball("eye-"+side,side*.715,.213,.757,.104,.078,.083,INK,{material:28,glyph:"."});
      if(detail)ball("catchlight-"+side,side*.713,.24,.823,.029,.027,.030,IVORY,{material:6,glyph:"."});
    }
  }
  function elbow(root,end,front,height){
    var dy=end[1]-root[1],dz=end[2]-root[2],d=Math.max(.025,Math.hypot(dy,dz));
    var upper=height*(front?.53:.55),lower=height*(front?.59:.61);
    var along=Math.max(-upper,Math.min(upper,(d*d+upper*upper-lower*lower)/(2*d)));
    var bend=Math.sqrt(Math.max(0,upper*upper-along*along))*(front?-1:1);
    return [root[0],root[1]+(dy*along-dz*bend)/d,root[2]+(dz*along+dy*bend)/d];
  }
  function feet(e,state,model,ground,detail,bob){
    var pose=state.pose,cycle=state.travel/model.stride;
    for(var side of [-1,1])for(var front of [false,true]){
      // Hind and fore on one side land a quarter stride apart.
      var phase=wrap(cycle-(side>0?.5:0)-(front?.25:0)),stance=.68;
      var swing=Math.max(0,(phase-stance)/(1-stance)),ease=swing*swing*(3-2*swing);
      var step=model.stride*(phase<stance?stance*.5-phase:stance*(ease-.5));
      var settle=Math.min(1,state.speed/.30+Math.max(0,.29-state.age)/.29);
      var lift=Math.sin(Math.PI*swing)*(model.floppy?.065:.082)*settle;
      var base=front?model.front:model.rear,h=front?model.shoulder:model.hip,tag=(front?"fore":"hind")+"-"+side;
      var yOffset=model.floppy?.034:.041,x=side*model.width*.81;
      var foot=[x,yOffset,base+step],sample=world(pose,foot);
      var floor=ground?.(sample[0],sample[2],pose.y+.38);
      if(Number.isFinite(floor)&&Math.abs(floor-pose.y)<.32)foot[1]+=floor-pose.y;
      foot[1]+=lift;
      var root=[x*1.045,h+bob,base],joint=elbow(root,foot,front,h);
      e.beam(tag+"-upper",root,joint,model.width*(front?.62:.92),model.coat,{material:38,parameter:.74});
      e.ball(tag+"-joint",joint,[model.width*.29,.039,.038],model.cheek,FUR);
      e.beam(tag+"-shin",joint,foot,model.width*.46,model.belly,{material:38,parameter:.76});
      e.ball(tag+"-paw",[foot[0],foot[1]-.010,foot[2]+.026],[model.width*.36,yOffset-.010,.052],model.cheek,{material:38,glyph:"."});
      if(detail)for(var toe of [-1,0,1])
        e.ball(tag+"-toe-"+toe,[foot[0]+toe*model.width*.19,foot[1]-.020,foot[2]+.059-Math.abs(toe)*.008],[.011,.012,.017],model.belly,FUR);
    }
  }
  function bobOf(state,model){return Math.cos(state.travel/model.stride*Math.PI*4)*.008;}
  function latch(state,model){
    return [0,model.back+.095+bobOf(state,model),model.front*.33];
  }
  function headPose(state,model){
    var origin=[0,model.shoulder+model.headRise+bobOf(state,model),model.front+model.nose*.80];
    var blend=state.inspect||0,yaw=Math.sin((state.age||0)*2.7)*.09,tilt=0;
    if(state.target&&blend>0){
      var target=local(state.pose,state.target);
      yaw=Math.atan2(target[0],target[2])*blend;tilt=.43*blend;
      var end=offset(mouth(model.nose),yaw,tilt);
      origin=origin.map(function(v,i){return mix(v,target[i]-end[i],blend);});
    }
    return {origin:origin,yaw:yaw,tilt:tilt};
  }
  function mouthWorld(state){
    var model=DOGS[state.model],info=headPose(state,model),end=offset(mouth(model.nose),info.yaw,info.tilt);
    return world(state.pose,info.origin.map(function(v,i){return v+end[i];}));
  }
  function tail(e,id,start,model,s,age,detail){
    var length=model.floppy?.36:.31,wag=Math.sin(age*(model.floppy?6.1:4.9))*.106*s;
    var shape=model.floppy?[[0,0,0],[.23,.23,-.52],[.76,.43,-.94],[1,.36,-1.11]]:
      [[0,0,0],[.28,.29,-.47],[.60,.66,-.57],[.85,.89,-.39],[.93,.91,-.16],[1,.78,.024]];
    var points=shape.map(function(p){return [start[0]+p[0]*wag,start[1]+p[1]*length*s,start[2]+p[2]*length*s];});
    for(var i=1;i<points.length;i++){
      var width=(model.floppy?.059:.098)*s*(1-i/(points.length+2)*.52);
      e.beam(id+"-section-"+i,points[i-1],points[i],width,i===points.length?model.belly:model.coat,{material:38,parameter:.83});
      if(detail)e.ball(id+"-blend-"+i,points[i],[width*.49,width*.49,width*.49],model.coat,FUR);
    }
  }
  function draw(b,state,ground,detail){
    var model=DOGS[state.model],pose=state.pose,headInfo=headPose(state,model),bob=bobOf(state,model);
    b.site("dog-"+state.id,"遛狗",pose.x,pose.z,"一组四拍步态、低头喝水与有实体牵引环的邻里宠物",function(b){
      var e=new A.Emitter(b,pose,""),age=state.age||0;
      e.ball("ground-contact",[0,.018,0],[model.width*1.28,.004,model.body[2]*1.28],[.12,.10,.08],{material:25,glyph:"."});
      e.ball("ribcage",[0,model.back-model.body[1]*.46+bob,0],model.body,model.coat,FUR);
      e.ball("breast",[0,model.shoulder-.026+bob,model.front*.66],[model.width*.91,model.shoulder*.247,model.body[2]*.425],model.belly,FUR);
      e.ball("flank",[0,model.hip-.032+bob,model.rear*.64],[model.width*.98,model.shoulder*.207,model.body[2]*.45],model.coat,FUR);
      e.beam("neck",[0,model.shoulder+.02+bob,model.front*.56],headInfo.origin,model.width*1.62,model.coat,{material:38,parameter:.79});
      e.beam("throat",[0,model.shoulder-.045+bob,model.front*.718],
        [headInfo.origin[0],headInfo.origin[1]-model.nose*.54,headInfo.origin[2]+model.nose*.18],model.width*1.22,model.belly,{material:38,parameter:.8});
      var look=at(e,headInfo.origin,headInfo.yaw,headInfo.tilt);
      var lick=state.action==="drink"&&state.inspect>.96 ?Math.pow(Math.max(0,Math.sin(age*23)),1.6):0;
      head(look,"",model,model.nose,age,detail,lick,state.bark);
      feet(e,state,model,ground,detail,bob);
      tail(e,"tail",[0,model.back-.032+bob,model.rear-.031],model,1,age,detail);
      var point=latch(state,model),chest=point[1]-.123;
      for(var side of [-1,1]){
        var outer=[side*model.width*.98,chest-.042,point[2]+.019];
        e.beam("back-strap-"+side,point,outer,.029,model.harness,LEATHER);
        e.beam("breast-strap-"+side,outer,[side*model.width*.42,chest-.078,model.front+.129],.026,model.harness,LEATHER);
      }
      var ring=[[point[0]-.025,point[1]-.029,point[2]],
        [point[0]-.018,point[1]-.002,point[2]],[point[0]+.018,point[1]-.002,point[2]],
        [point[0]+.025,point[1]-.029,point[2]]];
      for(var i=0;i<ring.length;i++)e.beam("leash-ring-"+i,ring[i],ring[(i+1)%ring.length],.011,BRASS,METAL);
      if(detail)e.part("harness-tab",[model.width,model.shoulder+.004+bob,point[2]+.005],[.018,.025,.040],BRASS,METAL);
    });
  }
  function uprightHead(e,id,centre,scale,time,detail,gaze){
    var model=DOGS.shiba,headSize=scale*.172;
    head(at(e,centre,gaze,.04),id+"canine-",model,headSize,time,detail,0,false);
    var scarf=[.75,.32,.21],front=[centre[0],centre[1]-.140*scale,centre[2]+.114*scale];
    e.ball(id+"scarf-ring",[centre[0],centre[1]-.145*scale,centre[2]],[.138*scale,.059*scale,.136*scale],scarf,{material:13});
    e.part(id+"scarf-knot",front,[.088*scale,.064*scale,.060*scale],scarf,{material:13,roll:.34});
    e.beam(id+"scarf-point",front,[front[0]-.048*scale,front[1]-.13*scale,front[2]+.012*scale],.071*scale,scarf,LEATHER);
  }
  function uprightTail(e,id,height,time,detail){var s=height/1.77;tail(e,id,[0,.89*s,-.174*s],DOGS.shiba,1.37*s,time,detail);}
  function anchor(state){return world(state.pose,latch(state,DOGS[state.model]));}
  return Object.freeze({DOGS:DOGS,draw:draw,anchor:anchor,mouthWorld:mouthWorld,world:world,uprightHead:uprightHead,uprightTail:uprightTail});
});
