/* Wearable rain gear follows the normal pedestrian gait and hand rig. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleWeatherPeople=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";
  var UMBRELLAS=[
    [.084,.176,.252],[.331,.176,.208],[.559,.423,.222],[.224,.369,.323],[.348,.437,.493]
  ];
  var COATS=[
    [.661,.454,.135],[.284,.422,.385],[.494,.236,.186],[.316,.364,.476],[.537,.587,.527]
  ];
  var ICEY=[[.110,.221,.392],[.213,.457,.759],[.673,.806,.937],[.075,.121,.207]];
  var CLOTH={material:13,solid:false},METAL={material:21,solid:false};
  var RUBBER=[.059,.069,.080],WIRE=[.329,.371,.374];
  var coatProfiles=new WeakMap();

  function hash(id){
    var value=2166136261;
    for(var i=0;i<id.length;i++)value=Math.imul(value^id.charCodeAt(i),16777619);
    return value>>>0;
  }
  function gear(id){
    var choice=hash(id)%100;
    return choice<42?"umbrella":choice<68?"coat":"none";
  }
  function color(palette,profile,key){
    var collection=profile.iceyPatch?ICEY:palette;
    return collection[Math.floor(key/100)%collection.length];
  }
  function shade(tint,amount){return tint.map(function(c){return c*amount;});}
  function clamp(t){return Math.min(1,Math.max(0,t));}
  function ease(t){var u=clamp(t);return u*u*(3-2*u);}
  function mix(a,b,t){return a+(b-a)*t;}
  function face(e,id,polygon,tint){
    e.b.triangle(id,polygon.map(function(point){return e.point(point);}),tint,CLOTH);
  }
  function coatProfile(profile,tint){
    var variants=coatProfiles.get(profile);
    if(!variants){variants=new Map();coatProfiles.set(profile,variants);}
    if(!variants.has(tint)){
      variants.set(tint,{...profile,top:tint,sleeves:true,hat:null,apron:false,tailored:false,worn:false,jewelry:0,
        wardrobeGear:null,shoeTint:[.55,.69,.75]});
    }
    return variants.get(tint);
  }
  function movement(pose,profile,mode,time,speed,travel){
    var s=profile.height/1.77,walking=mode==="walk"||mode==="run";
    var gait=Actors.gaitPhase(mode,profile,travel,time,0,pose.gaitCycles);
    var moving=walking?Math.min(1,Math.abs(speed||0)/.12):0;
    return {
      scale:s,bodyWidth:profile.bodyWidth||1,bob:Math.pow(Math.sin(gait),2)*moving*.019,
      sway:Math.sin(gait)*moving*.015,lean:(pose.inspect||0)*.59+(profile.elder?.05:mode==="run"?.073:0)
    };
  }
  function raincoat(e,fit,tint,id,detail,hood){
    var s=fit.scale,w=fit.bodyWidth;
    function p(x,y,z){return [(x+fit.sway)*s,(y+fit.bob)*s,z*s];}
    var top=[],bottom=[],vertices=detail?8:6;
    for(var i=0;i<vertices;i++){
      var turn=(i+.5)*Math.PI*2/vertices,side=Math.sin(turn),front=Math.cos(turn);
      top.push(p(side*.190*w,1.115,front*.122+fit.lean*.46));
      bottom.push(p(side*.237*w,.727+(i%2)*.014,front*.162));
    }
    for(var i=0;i<vertices;i++){
      var j=(i+1)%vertices,c=i%3===0?shade(tint,.92):tint;
      face(e,id+"-skirt-a-"+i,[top[i],bottom[i],bottom[j]],c);
      face(e,id+"-skirt-b-"+i,[top[i],bottom[j],top[j]],c);
    }
    if(detail){
      e.beam(id+"-zip",p(0,.771,.152),p(0,1.380,.119+fit.lean*.77),.019*s,shade(tint,.45),METAL);
      for(var side of [-1,1]){
        e.beam(id+"-flap-"+side,p(side*.079,.974,.130),p(side*.161,.947,.096),.021*s,shade(tint,.76),CLOTH);
        e.part(id+"-tab-"+side,p(side*.105,.922,.133),[.026*s,.044*s,.015*s],shade(tint,.55),METAL);
      }
    }
    if(!hood)return;
    // An open hood wraps around the sides of the face and leaves the front clear.
    var low=[],middle=[],high=[],h=fit.lean+.005;
    for(var i=0;i<=vertices;i++){
      var lowTurn=.91+(Math.PI*2-1.82)*i/vertices,midTurn=.71+(Math.PI*2-1.42)*i/vertices;
      var topTurn=.35+(Math.PI*2-.70)*i/vertices;
      low.push(p(.119*Math.sin(lowTurn),1.485,.124*Math.cos(lowTurn)+h));
      middle.push(p(.136*Math.sin(midTurn),1.650,.132*Math.cos(midTurn)+h));
      high.push(p(.095*Math.sin(topTurn),1.768,.091*Math.cos(topTurn)+h));
    }
    var apex=p(0,1.820,h-.016);
    for(var i=0;i<vertices;i++){
      var panel=i%3?shade(tint,.85):tint;
      face(e,id+"-hood-hem-a-"+i,[low[i],low[i+1],middle[i+1]],panel);
      face(e,id+"-hood-hem-b-"+i,[low[i],middle[i+1],middle[i]],panel);
      face(e,id+"-hood-crown-a-"+i,[middle[i],middle[i+1],high[i+1]],tint);
      face(e,id+"-hood-crown-b-"+i,[middle[i],high[i+1],high[i]],tint);
      face(e,id+"-hood-cap-"+i,[high[i],high[i+1],apex],panel);
    }
    face(e,id+"-hood-visor",[high[0],apex,high[vertices]],tint);
    if(detail){
      for(var i of [0,vertices]){
        e.beam(id+"-hood-piping-low-"+i,low[i],middle[i],.018*s,shade(tint,.64),CLOTH);
        e.beam(id+"-hood-piping-high-"+i,middle[i],high[i],.018*s,shade(tint,.64),CLOTH);
      }
      e.beam(id+"-visor-piping",high[0],high[vertices],.021*s,shade(tint,.71),CLOTH);
    }
  }
  function grip(fit,time,opening){
    var s=fit.scale,wave=Math.sin(time*2.1);
    return [(mix(.217,.262,opening)+fit.sway)*s,(fit.bob+mix(.907,1.142,opening)+wave*.012)*s,
      (mix(.105,.278,opening)+wave*.013)*s];
  }
  function umbrella(e,fit,tint,id,hand,open,detail,time){
    var s=fit.scale,lift=ease(open/.43),spread=ease((open-.31)/.69);
    var angle=mix(-2.71,.093+Math.sin(time*1.37)*.043,lift);
    var sa=Math.sin(angle),ca=Math.cos(angle),hx=-.89,hz=-Math.sqrt(1-hx*hx);
    var axis=[hx*sa,ca,hz*sa],u=[hx*ca,-sa,hz*ca],v=[hz,0,-hx];
    var height=mix(.64,1.019,lift)*s,r=mix(.022,.577,spread)*s,fall=mix(.50,.221,spread)*s;
    var apex=hand.map(function(c,i){return c+axis[i]*height;});
    function cap(x,z,level){
      return apex.map(function(c,i){return c+u[i]*x+v[i]*z-axis[i]*level;});
    }
    var mark=detail?8:6,inside=[],edge=[],cloth=shade(tint,.93);
    e.beam(id+"-handle",hand.map(function(c,i){return c-axis[i]*.09*s;}),hand,.043*s,RUBBER,METAL);
    e.beam(id+"-shaft",hand,apex,.020*s,WIRE,METAL);
    if(detail){
      e.ball(id+"-ferrule",cap(0,0,-.012*s),[.015*s,.031*s,.015*s],RUBBER,METAL);
      e.ball(id+"-slider",cap(0,0,mix(.46,.29,spread)*s),[.022*s,.028*s,.022*s],WIRE,METAL);
    }
    if(spread<.10){
      e.beam(id+"-folds",cap(0,0,.038*s),cap(0,0,fall),r*1.45,tint,{material:13,parameter:.49});
      return;
    }
    for(var i=0;i<mark;i++){
      var turn=(i+.5)*Math.PI*2/mark;
      var x=Math.sin(turn)*r,z=Math.cos(turn)*r;
      // When folded, the fabric runs down the pole with the runner near the grip.
      inside.push(cap(x*.53,z*.53,fall*.34));
      edge.push(cap(x,z,fall));
    }
    for(var i=0;i<mark;i++){
      var j=(i+1)%mark,panel=i%2?cloth:tint;
      if(detail){
        face(e,id+"-top-panel-"+i,[apex,inside[j],inside[i]],panel);
        face(e,id+"-side-panel-a-"+i,[inside[i],inside[j],edge[j]],panel);
        face(e,id+"-side-panel-b-"+i,[inside[i],edge[j],edge[i]],panel);
        e.beam(id+"-rib-tip-"+i,inside[i],edge[i],.009*s,shade(tint,.62),METAL);
        e.beam(id+"-sewn-edge-"+i,edge[i],edge[j],.012*s,shade(tint,.68),CLOTH);
      }else{
        face(e,id+"-canopy-panel-"+i,[apex,edge[j],edge[i]],panel);
      }
    }
  }
  function draw(b,id,pose,profile,mode,time,speed,distance,travel,equipment,opening=1){
    if(equipment!=="umbrella"&&equipment!=="coat"){
      Actors.drawPerson(b,id,pose,profile,mode,time,speed,distance,travel);
      return;
    }
    var fit=movement(pose,profile,mode,time,speed,travel),key=hash(id),open=clamp(opening);
    var coat=equipment==="coat",tint=color(coat?COATS:UMBRELLAS,profile,key);
    if(!coat&&distance>135){
      Actors.drawPerson(b,id,pose,profile,mode,time,speed,distance,travel);
      return;
    }
    var hand=coat?null:grip(fit,time,open);
    var actor=coat?pose:{...pose,handTargets:[pose.handTargets?.[0],hand]};
    Actors.drawPerson(b,id,actor,coat?coatProfile(profile,tint):profile,mode,time,speed,distance,travel);
    if(coat&&distance>89)return;
    var label="weather-kit-"+id;
    b.site(label,coat?"防雨外套":"行人雨伞",pose.x,pose.z,"随人物步态更新的雨具。",function(){
      var e=new Actors.Emitter(b,pose,"");
      if(coat)raincoat(e,fit,tint,label,distance<38,!profile.headModel);
      else umbrella(e,fit,tint,label,hand,open,distance<42,time);
    });
  }
  return Object.freeze({gear:gear,draw:draw});
});
