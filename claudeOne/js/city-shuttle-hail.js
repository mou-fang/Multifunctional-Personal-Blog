/* Near-field hail follows world-space paths and leaves ice on the surfaces it hits. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleHail=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var ICE={material:46,wx:.095,wy:.094,solid:false},FROST={material:45,wx:.055,wy:.067,solid:false};
  var STEELY=[.54,.67,.77],CLEAR=[.74,.85,.92],WHITE=[.91,.95,.98];
  var METAL=new Set([21,22,27]),TAU=Math.PI*2;
  function clamp(x,min,max){return Math.max(min,Math.min(max,x));}

  function create(random=Math.random){
    var stones=[],fragments=[],rest=[],impacts=[],audio=[],last=null;
    var strength=0,quiet=false,budget=0,sequence=0,catchTime=0,heardAt=0,landings=0;
    function reset(){
      stones.length=fragments.length=rest.length=impacts.length=audio.length=0;
      last=null;budget=0;catchTime=0;heardAt=0;landings=0;
    }
    function start(x,z,eye,wind,hooks,catcher){
      var size=random(),intensity=clamp((strength-.40)/.59,0,1);
      var radius=catcher?.067+random()*(.034+.061*intensity):.025+.061*size*size+intensity*.15*size**9;
      if(!catcher&&intensity>.84&&random()<.092)radius=.18+random()*.095;
      var vy=-(17+radius*48+random()*5),vx=(wind[0]||0)*(3.4+1.8*random()),vz=(wind[1]||0)*(3.4+1.8*random());
      var startY=eye[1]+13+random()*9;
      if(catcher){
        var descent=(Math.sqrt(vy*vy+28*Math.max(0,startY-catcher.y-radius))+vy)/14;
        x-=vx*descent;z-=vz*descent;
      }
      var surface=hooks.ground(x,z,startY-.12,34);
      if(!Number.isFinite(surface))return;
      stones.push({id:++sequence,x:x,y:startY,z:z,vx:vx,vy:vy,vz:vz,r:radius,
        seed:random()*TAU,roof:surface,changedX:x,changedZ:z,bounce:0,life:2.9});
    }
    function noteHit(s,time,eye,hooks){
      var material=hooks.material?.(s.x,s.z,s.roof+.18,.35);
      var energy=Math.min(1,-s.vy*s.r*.36+(s.bounce===0?.13:0));
      var near=Math.hypot(s.x-eye[0],s.roof-eye[1],s.z-eye[2]);
      if(s.bounce===0){
        landings++;
        impacts.push({id:s.id,x:s.x,y:s.roof,z:s.z,radius:s.r,energy:energy,material:material});
      }
      if(near<19&&time>=heardAt&&s.bounce===0){
        var metal=METAL.has(material);
        audio.push({id:metal?"hail-metal-contact":"hail-pavement-contact",kind:metal?"hail-metal":"hail-impact",
          x:s.x,y:s.roof+.04,z:s.z,radius:39,gain:.19+.46*energy,pitch:clamp(1.35-s.r*2.4,.65,1.5),event:s.id,oneShot:true});
        heardAt=time+(metal?.105:.16);
      }
      if(!quiet&&near<18&&s.bounce===0&&energy>.36&&fragments.length<125){
        for(var i=0;i<(s.r>.13?5:2);i++){
          var angle=s.seed+i*2.52,run=.5+random()*2;
          fragments.push({id:s.id+"-"+i,x:s.x,y:s.roof+.03,z:s.z,vx:Math.cos(angle)*run,
            vz:Math.sin(angle)*run,vy:1.15+random()*1.6,r:s.r*(.12+random()*.16),life:.14+random()*.24,age:0});
        }
      }
      s.y=s.roof+s.r;
      s.bounce++;
      s.vy=-s.vy*(s.bounce===1?.27:.38);
      s.vx*=s.bounce===1?.61:.68;s.vz*=s.bounce===1?.61:.68;
      if(s.bounce<3&&s.vy>1.08)return;
      if(near<25&&rest.length<112&&s.r>.037){
        rest.push({...s,life:6+random()*13,age:0});
      }
      s.life=0;
    }
    function update(dt,time,weather,eye,hooks,catcher){
      strength=weather?.hail||0;quiet=weather?.reducedMotion===true;
      if(last&&Math.hypot(last[0]-eye[0],last[1]-eye[1],last[2]-eye[2])>44)reset();
      last=eye.slice(0,3);
      if(dt<=0)return;
      impacts.length=audio.length=0;
      if(strength>.045){
        budget+=dt*(quiet?21:110)*strength;
        var wind=weather.wind||[0,0],yaw=eye[3]||0;
        while(budget>=1&&stones.length<(quiet?42:165)){
          var direction=yaw+(random()-.50)*(random()<.78?2.38:TAU);
          var d=2.9+random()**1.55*26;
          start(eye[0]+Math.sin(direction)*d,eye[2]-Math.cos(direction)*d,eye,wind,hooks,null);
          budget--;
        }
        budget=Math.min(budget,1);
        if(catcher&&strength>.34&&time>catchTime&&Math.hypot(eye[0]-catcher.x,eye[2]-catcher.z)<34){
          start(catcher.x+(random()-.5)*.35,catcher.z+(random()-.5)*.35,eye,wind,hooks,catcher);
          catchTime=time+1.4+random()*1.2;
        }
      }else budget=0;
      for(var p of stones){
        var old=p.y;
        p.x+=p.vx*dt;p.z+=p.vz*dt;p.y+=p.vy*dt;p.vy-=14*dt;p.life-=dt;
        var shifted=Math.hypot(p.x-p.changedX,p.z-p.changedZ);
        if(p.vy<0&&(p.y-p.r<=p.roof+.16||shifted>.95)){
          var floor=hooks.ground(p.x,p.z,Math.max(old+.11,p.y+p.r+.12),Math.max(1.1,old-p.y+2.5));
          if(Number.isFinite(floor)){
            p.roof=floor;p.changedX=p.x;p.changedZ=p.z;
            if(p.y-p.r<=floor&&old>floor-p.r)noteHit(p,time,eye,hooks);
          }else if(shifted>.95){
            p.roof=p.y-2.3;p.changedX=p.x;p.changedZ=p.z;
          }
        }
        if(p.y<eye[1]-33)p.life=0;
      }
      for(var f of fragments)f.age+=dt;
      for(var ice of rest)ice.age+=dt;
      stones=stones.filter(function(p){return p.life>0;});
      fragments=fragments.filter(function(f){return f.age<f.life;});
      rest=rest.filter(function(p){return p.age<p.life;});
    }
    function piece(b,tag,p,y,r,detail){
      var size=r*(.90+.18*Math.sin(p.seed)),yaw=p.seed+(1.45-p.life)*4.7;
      b.ball(tag,p.x,y,p.z,size,r*.83,r,CLEAR,{...ICE,yaw:yaw,roll:.51});
      if(!detail)return;
      var x=Math.cos(yaw)*r,z=Math.sin(yaw)*r;
      b.ball(tag+"-milky-lobe",p.x+x*.27,y+.25*r,p.z+z*.27,r*.74,r*.56,r*.71,WHITE,
        {...FROST,yaw:yaw,roll:.40});
      b.ball(tag+"-blue-rime",p.x-x*.59,y-.11*r,p.z-z*.59,r*.54,r*.53,r*.43,STEELY,
        {...ICE,yaw:yaw,roll:-.34});
    }
    function draw(b,camera,inView){
      if(stones.length||fragments.length||rest.length)
        b.site("weather-hail-field","风下冰雹",0,0,"冰粒落地、反弹、碎裂和融化。",function(){
          for(var s of stones){
            var d=Math.hypot(s.x-camera[0],s.y-camera[1],s.z-camera[2]);
            if(!inView(s,1.1,32)||s.r<.045&&d>16)continue;
            piece(b,"stone-"+s.id,s,s.y,s.r,!quiet&&s.r>.105&&d<15);
          }
          for(var ice of rest){
            var melt=clamp((ice.life-ice.age)/3,0,1);
            if(melt<.01||!inView(ice,1,23))continue;
            piece(b,"rest-"+ice.id,ice,ice.roof+ice.r*.52*melt,ice.r*.76*melt,ice.r>.10&&melt>.43);
          }
          for(var f of fragments){
            var y=f.y+f.vy*f.age-7*f.age*f.age;
            if(y<=f.y||!inView(f,1,20))continue;
            var size=f.r*(1-.45*f.age/f.life);
            b.ball("chip-"+f.id,f.x+f.vx*f.age,y,f.z+f.vz*f.age,size,size*.55,size*.72,WHITE,ICE);
          }
        });
      return {audio:audio,metrics:{airborne:stones.length,settled:rest.length,landings:landings}};
    }
    return Object.freeze({update:update,draw:draw,reset:reset,latestImpacts:function(){return impacts;}});
  }
  return Object.freeze({create:create});
});
