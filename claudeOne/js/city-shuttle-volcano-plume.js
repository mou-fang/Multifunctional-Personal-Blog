/* Vent steam, a buoyant ash column and ballistic ejecta in city world coordinates. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleVolcanoPlume=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var TAU=Math.PI*2;
  // Large vent volumes use the renderer's broad billows and smooth fountain gradients.
  var SMOKE={material:32,wx:128,solid:false,glyph:"~"};
  var BASALT={material:27,wx:5.5,wy:3.1,solid:false};
  var HOT={material:6,solid:false,glyph:"*"};
  var GLOW={material:33,wx:128,solid:false,glyph:"*"};
  var STEAM=[.68,.67,.64],ASH_CORE=[.123,.108,.100],ASH_TOP=[.371,.361,.354];
  var ORANGE=[1,.31,.049],YELLOW=[1,.76,.28],RED=[.75,.167,.035],ROCK=[.113,.086,.072];
  var PHASES=new Set(["warning","eruption","ashfall","cool"]);
  var ERUPTION_OFFSETS={eruption:0,ashfall:19,cool:62};

  function clamp(value){return Math.max(0,Math.min(1,value));}
  function mix(a,b,t){return a+(b-a)*t;}
  function smooth(lo,hi,value){
    var t=clamp((value-lo)/(hi-lo));return t*t*(3-2*t);
  }
  function tint(a,b,t){return a.map(function(n,i){return mix(n,b[i],t);});}
  function scale(rgb,amount){return rgb.map(function(n){return n*amount;});}
  function hash(i,stream){
    var n=Math.imul(i+37,0x85ebca6b)^Math.imul(stream+29,0x9e3779b9);
    n=Math.imul(n^(n>>>16),0x7feb352d);
    return ((n^(n>>>15))>>>0)/4294967296;
  }
  function plumeAge(event){
    if(Number.isFinite(event.eruptionAge))return Math.max(0,event.eruptionAge);
    return (event.phaseAge||0)+ERUPTION_OFFSETS[event.phase];
  }
  function windVector(wind){
    var x=wind?.x??.43,z=wind?.z??.90,length=Math.hypot(x,z)||1;
    return {x:x/length,z:z/length,yaw:Math.atan2(x,z)};
  }
  function smoke(b,label,x,y,z,rx,ry,rz,paint,density,yaw){
    if(density<.019)return;
    b.ball(label,x,y,z,rx,ry,rz,paint,{...SMOKE,detail:density,yaw:yaw});
  }

  function steam(b,site,event,range,wind){
    var warning=event.phase==="warning",age=Math.max(0,event.phaseAge||0);
    var strength=warning?.35+.65*smooth(0,37,age):1-smooth(6,43,age);
    if(strength<.02)return;
    var vents=site.fumaroles||[
      {x:site.vent.x-23,y:site.vent.y+7,z:site.vent.z+16},
      {x:site.vent.x+18,y:site.vent.y+3,z:site.vent.z+7},
      {x:site.vent.x-8,y:site.vent.y,z:site.vent.z-24}
    ];
    var n=range<1300?6:4;
    vents.forEach(function(vent,k){
      for(var i=0;i<n;i++){
        var birth=event.reducedMotion?i/n:(age*(.11+k*.017)+i/n+k*.16)%1;
        var t=smooth(0,1,birth),side=(hash(i,k+9)-.5)*14*t;
        var drift=t*t*(28+k*8),lift=t*(22+strength*44+k*7);
        var radius=3+(14+k*1.4)*t;
        smoke(b,"fumarole-"+k+"-"+i,vent.x-site.vent.x+wind.x*drift-wind.z*side,
          vent.y+lift,vent.z-site.vent.z+wind.z*drift+wind.x*side,
          radius*.87,radius*1.11,radius*1.18,STEAM,
          (.19+strength*.39)*smooth(0,.08,birth)*(1-smooth(.59,1,birth)),wind.yaw);
      }
    });
  }

  function rise(travel,thrust){
    // Rising gas entrains cool air, broadens and begins to drift above the vent.
    return (310-74*(1-thrust))*(1-Math.exp(-travel/6.8))+98*(1-Math.exp(-travel/20));
  }
  function ashPacket(b,index,travel,born,vent,wind,range,still){
    if(travel<0||travel>65)return;
    var thrust=1-.47*smooth(4,39,born);
    var loft=rise(travel,thrust),crown=smooth(140,375,loft);
    var angle=TAU*hash(index,1)+(still?0:travel*.13),twist=loft*.055*(.42+hash(index,5));
    var drift=travel*(2.5+5.8*crown),shear=drift*crown*.52;
    var x=wind.x*drift+wind.z*shear+Math.cos(angle)*twist;
    var y=vent.y+loft+8*(hash(index,8)-.5)*crown;
    var z=wind.z*drift-wind.x*shear+Math.sin(angle)*twist;
    var width=(8+44*(1-Math.exp(-loft/92))+travel*1.30)*(.82+hash(index,7)*.34);
    var height=width*mix(1.42,.47,crown);
    var density=smooth(0,1.65,travel)*(1-smooth(36,65,travel))*(.55+.12*thrust);
    var color=tint(ASH_CORE,ASH_TOP,clamp(.76*crown+.20*smooth(9,58,travel)));
    color=scale(color,.90+.19*hash(index,13));
    smoke(b,"ash-core-"+index,x,y,z,width,height,width*(1.02+crown*.55),color,density,wind.yaw);
    if(range>2800&&index%3!==0)return;
    var shoulder=angle+TAU*.37;
    var offset=width*(.58+.26*hash(index,12));
    var bulge=width*(.42+.29*hash(index,21));
    smoke(b,"ash-billow-"+index,x+Math.cos(shoulder)*offset,y+height*.33,z+Math.sin(shoulder)*offset,
      bulge,bulge*mix(1.03,.71,crown),bulge*1.3,
      tint(color,ASH_TOP,.25),density*.76,wind.yaw+angle*.25);
    if(range>1200||index%2!==0)return;
    var under=shoulder+2.2;
    smoke(b,"ash-undercurl-"+index,x+Math.cos(under)*width*.65,y-height*.34,z+Math.sin(under)*width*.65,
      bulge*.84,bulge*.72,bulge*1.22,scale(color,.85),density*.61,wind.yaw);
  }
  function column(b,vent,event,range,wind){
    var age=plumeAge(event);
    var cadence=range<1500?1.72:range<2800?2.26:3.12;
    var last=Math.floor(Math.min(40,age)/cadence);
    var first=Math.max(0,Math.floor((age-65)/cadence));
    for(var i=first;i<=last;i++){
      var born=i*cadence;
      ashPacket(b,i,age-born,born,vent,wind,range,event.reducedMotion);
    }
    if(age>=8||event.reducedMotion)return;
    var spreading=smooth(0,6,age),swelling=smooth(.1,3,age),density=swelling*(1-smooth(3.9,8,age))*.37;
    for(var i=0;i<6;i++){
      var angle=i*TAU/6+hash(i,24)*.41;
      var radius=14+45*spreading,span=3+27*spreading;
      smoke(b,"collar-"+i,Math.cos(angle)*radius,vent.y+11+17*spreading,
        Math.sin(angle)*radius,span,span*.72,span*1.27,scale(ASH_CORE,1.17),density,angle);
    }
  }

  function ballistic(b,vent,event,range){
    var t=plumeAge(event),fade=1-smooth(11,39,t);
    if(fade<=0)return;
    var height=12+39*fade, pool=.26+.74*fade;
    b.ball("incandescent-vent",0,vent.y+3.7,0,10*pool,3.4*pool,9.4*pool,
      scale(RED,pool),{...HOT,emission:1.03*fade});
    if(event.reducedMotion)return;
    var bursts=1+2.7*(1-smooth(.8,6,t));
    var flare=fade*(.64+.36*Math.sin(t*5.4)*Math.sin(t*3.8));
    if(range<2850&&fade>.018){
      b.ball("fountain-glow",1.3,vent.y+height*.51*fade,-.5,5.9*fade,13*fade+24*flare,4.4*fade,ORANGE,
        {...GLOW,roll:.15,yaw:.28});
      b.ball("fountain-side-glow",-3.1-2.6*flare,vent.y+height*.46*fade,2.1,4.3*fade,8*fade+16*flare,3.2*fade,RED,
        {...GLOW,roll:-.34,yaw:-.44});
    }
    var interval=range<1500?.235:.52,first=Math.max(0,Math.floor((t-12.4)/interval));
    var last=Math.floor(Math.min(35,t)/interval);
    for(var i=first;i<=last;i++){
      var birth=i*interval,age=t-birth;
      if(birth>9&&hash(i,18)>1-smooth(9,36,birth))continue;
      var angle=TAU*hash(i,16),bomb=i%7===0&&birth<18;
      var velocity=bomb?40+21*hash(i,10):23+23*hash(i,10)+bursts;
      var speed=bomb?12+15*hash(i,20):3+8*hash(i,20);
      var y=vent.y+5+velocity*age-4.9*age*age;
      if(y<vent.y+(bomb?-66:2))continue;
      var offset=2+speed*age,dx=Math.cos(angle),dz=Math.sin(angle),x=dx*offset,z=dz*offset;
      var redHeat=1-smooth(.4,bomb?10:6.1,age);
      if(redHeat<.035)continue;
      var size=(bomb?1.13:.42)*(1+hash(i,23)*1.17)*(.77+.23*redHeat);
      var tailAge=Math.max(0,age-(bomb?.16:.24));
      var tail=2+speed*tailAge;
      var back=[dx*tail,vent.y+5+velocity*tailAge-4.9*tailAge*tailAge,dz*tail];
      var color=tint(RED,i%3===0?YELLOW:ORANGE,redHeat);
      if(velocity*age>.18&&Math.hypot(x-back[0],y-back[1],z-back[2])>.08)
        b.beam("ejecta-tail-"+i,[x,y,z],back,size*.72,color,{...HOT,emission:1.26*redHeat});
      if(!bomb)continue;
      b.ball("ejecta-basalt-"+i,x,y,z,size,size*.76,size*.84,ROCK,
        {...BASALT,yaw:angle+age*3.2,roll:age*2.2});
      b.ball("ejecta-heat-"+i,x-dx*size*.63,y+size*.22,z-dz*size*.63,
        size*.64,size*.38,size*.63,color,{...HOT,emission:1.33*redHeat});
      if(range<1200)
        smoke(b,"ejecta-smoke-"+i,back[0]-dx*2,back[1]+1.6,back[2]-dz*2,
          size*1.2,size*2.7,size*1.19,ASH_CORE,redHeat*.36,angle);
    }
  }

  function draw(builder,site,event,eye){
    if(!site?.vent||!PHASES.has(event?.phase))return;
    var vent=site.vent,x=eye?.[0]??eye?.x??vent.x,z=eye?.[2]??eye?.z??vent.z;
    var range=Math.hypot(x-vent.x,z-vent.z);
    if(range>7300)return;
    var wind=windVector(event.wind);
    builder.site("volcano-plume","乌砾山喷发柱",vent.x,vent.z,"火口蒸汽、上升的火山灰和灼热喷出物。",function(b){
      if(event.phase==="warning"||event.phase==="cool")steam(b,site,event,range,wind);
      if(event.phase==="warning")return;
      column(b,vent,event,range,wind);
      if(event.phase==="eruption"||event.phase==="ashfall")ballistic(b,vent,event,range);
    });
  }
  return Object.freeze({draw:draw});
});
