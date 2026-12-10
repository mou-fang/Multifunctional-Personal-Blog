/* A rotating condensation funnel, cloud base and low dust skirt in world space. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleTornadoCloud=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var TAU=Math.PI*2;
  var CLOUD={material:32,wx:128,solid:false,glyph:"~"};
  var CHIP={material:27,solid:false,wx:.54,wy:.62};
  var CORE=[.207,.229,.240],DARK=[.127,.149,.162],RIM=[.466,.506,.515];
  var SHELF=[.365,.412,.452],LOAM=[.389,.326,.271],GRIT=[.298,.257,.223];
  var DEBRIS=[[.274,.204,.132],[.363,.337,.288],[.585,.551,.448],[.262,.351,.358]];
  var PHASES=new Set(["warning","touchdown","crossing","lifting"]);
  function clamp(t){return Math.max(0,Math.min(1,t));}
  function mix(a,b,t){return a+(b-a)*t;}
  function smooth(a,b,t){t=clamp((t-a)/(b-a));return t*t*(3-2*t);}
  function tint(a,b,t){return a.map(function(value,i){return mix(value,b[i],t);});}
  function hash(i,salt){
    var key=Math.imul(i+79,0x7feb352d)^Math.imul(salt+59,0x9e3779b9);
    key=Math.imul(key^(key>>>16),0x846ca68b);
    return ((key^(key>>>16))>>>0)/4294967296;
  }
  function progress(state,seconds){
    return Number.isFinite(state.phaseProgress)?clamp(state.phaseProgress):clamp((state.phaseAge||0)/seconds);
  }
  function shape(state){
    if(state.phase==="warning"){
      var w=progress(state,22);
      return {lower:mix(.94,.73,smooth(.25,1,w)),funnel:smooth(.17,.88,w)*.7,dust:0};
    }
    if(state.phase==="touchdown"){
      var t=progress(state,8);
      return {lower:.73*(1-smooth(0,.92,t)),funnel:mix(.70,1,smooth(0,.71,t)),dust:smooth(.41,1,t)};
    }
    if(state.phase==="lifting"){
      var lift=progress(state,9);
      return {lower:.85*smooth(.06,1,lift),funnel:1-smooth(.40,1,lift),dust:1-smooth(.1,.79,lift),rope:smooth(.04,1,lift)};
    }
    return {lower:0,funnel:1,dust:1};
  }
  function smoke(b,id,x,y,z,rx,ry,rz,paint,density,angles){
    if(density<.018)return;
    b.ball(id,x,y,z,rx,ry,rz,paint,{...CLOUD,...angles,detail:density});
  }
  function frame(state,range){
    var track=state.trackYaw??state.yaw??.57;
    var bx=state.wind?.x??Math.sin(track),bz=state.wind?.z??Math.cos(track);
    var stretch=Math.hypot(bx,bz)||1;
    var time=state.reducedMotion?0:state.age||0;
    var spin=state.reducedMotion?0:(state.rotation??time*.82);
    return {x:bx/stretch,z:bz/stretch,time:time,spin:spin,quiet:state.reducedMotion,
      radius:Math.max(11,state.radius||30),height:Math.max(75,state.height||220),
      strength:.47+.53*clamp(state.intensity??1),ground:state.y,
      near:range<390,mid:range<1350};
  }
  function centre(f,t){
    var along=f.radius*(.24*t+2.2*t*t+.21*t*Math.sin(f.time*.63+t*4.2));
    var lateral=f.radius*Math.sin(t*6.12+f.time*.33)*Math.sin(t*Math.PI)*(.42+.56*t);
    return [f.x*along+f.z*lateral,f.ground+t*f.height,f.z*along-f.x*lateral];
  }
  function width(f,t,phase){
    var neck=.34+.14*Math.exp(-t*17)+.46*t+.97*t**4;
    var bulge=1+.13*Math.sin(t*14.6-f.time*.55);
    return f.radius*neck*bulge*mix(1,.41,(phase.rope||0)*(1-t*.74));
  }
  function bank(b,f,phase){
    var count=f.mid?8:5,density=f.strength*(.35+phase.funnel*.38)*(1-smooth(.54,1,phase.rope||0));
    for(var i=0;i<count;i++){
      var a=i/count*TAU+f.spin*.12;
      var spread=f.radius*(1.94+hash(i,1)*1.23),span=f.radius*(1.52+hash(i,3)*1.52);
      var [x,y,z]=centre(f,.98+hash(i,8)*.18);
      x+=Math.cos(a)*spread;z+=Math.sin(a)*spread;
      var paint=tint(CORE,SHELF,.25+hash(i,4)*.75);
      smoke(b,"cloud-bank-"+i,x,y,z,span,span*(.20+hash(i,12)*.17),span*1.47,paint,
        density*(.69+.29*hash(i,6)),{yaw:a});
    }
    for(var j=0;j<(f.mid?5:3);j++){
      var slip=j*.54-.73,a0=f.spin*.17+slip;
      var [x,y,z]=centre(f,.958+hash(j,14)*.055);
      var span=f.radius*(.92+hash(j,15)*.67),radius=f.radius*(1.22+hash(j,19)*.59);
      smoke(b,"ragged-wall-cloud-"+j,x+Math.cos(a0)*radius,y-f.radius*.16*hash(j,16),z+Math.sin(a0)*radius,
        span,span*.24,span*1.16,tint(SHELF,CORE,.41),density*.62,{yaw:a0});
    }
  }
  function funnel(b,f,phase){
    if(phase.funnel<.03)return;
    var depth=.995-phase.lower;
    var count=Math.max(5,Math.ceil((f.near?20:f.mid?17:14)*depth));
    var columnOpacity=phase.funnel*f.strength;
    for(var i=0;i<count;i++){
      var k=(i+.34)/count,t=phase.lower+depth*k;
      var [x,y,z]=centre(f,t),span=width(f,t,phase);
      var pale=clamp(.17+.27*t+.32*hash(i,2));
      var tintCore=tint(DARK,CORE,pale);
      var edgeMix=smooth(0,.22,k);
      var shapeSpan=span*mix(.55,1,edgeMix);
      // Adjacent volumes overlap through their full body to keep one continuous column.
      var bodyY=f.height*depth/count*(1.27+.16*hash(i,5));
      smoke(b,"funnel-core-"+i,x,y,z,shapeSpan*.96,bodyY,shapeSpan*1.04,tintCore,
        columnOpacity*mix(.56,.72,edgeMix),{yaw:f.spin*.18+i*.153});
    }
    var ribbons=f.near?3:2,steps=Math.max(3,Math.ceil((f.near?12:f.mid?10:8)*depth));
    for(var row=0;row<ribbons;row++){
      for(var j=0;j<steps;j++){
        var k=(j+.45)/steps,t=phase.lower+depth*k;
        var angle=(row/ribbons)*TAU+t*17.5-f.spin*(.83+.12*row)+.36*Math.sin(t*24+row);
        var [x,y,z]=centre(f,t),span=width(f,t,phase);
        var off=span*(.62+.13*Math.sin(j*2.1+row)),soften=clamp(.52+.30*Math.cos(angle+.57));
        var mist=tint(CORE,RIM,soften);
        var radius=span*(.43+.20*hash(j,row+312));
        smoke(b,"condensation-band-"+row+"-"+j,x+Math.cos(angle)*off,y,z+Math.sin(angle)*off,
          radius*.67,f.height*depth/steps*.60,radius*1.45,mist,
          columnOpacity*mix(.27,.53,soften)*smooth(0,.11,k),{yaw:-angle,roll:.14});
      }
    }
  }
  function dust(b,f,phase,state){
    if(phase.dust<.025)return;
    var count=f.near?16:f.mid?11:7,power=phase.dust*f.strength;
    var exit=state.phase==="lifting"?progress(state,9):0;
    for(var i=0;i<count;i++){
      var a=i*TAU/count+f.spin*(i%2?.98:.79);
      var loop=f.radius*(.40+1.31*hash(i,41));
      var height=f.radius*(.12+.36*hash(i,42));
      var span=f.radius*(.27+.37*hash(i,43));
      var taper=1+.37*exit;
      var shade=tint(GRIT,LOAM,.19+.67*hash(i,46));
      smoke(b,"dust-collar-"+i,
        Math.cos(a)*loop*taper+f.x*f.radius*exit*.5,
        f.ground+height,Math.sin(a)*loop*taper+f.z*f.radius*exit*.5,
        span*.71,height*.78,span*1.67,shade,power*(.38+.21*hash(i,47)),{yaw:-a});
    }
    if(!f.mid)return;
    for(var j=0;j<6;j++){
      var a0=j*1.036+f.spin*1.08,r=f.radius*(.88+.43*hash(j,30));
      var span=f.radius*(.29+.16*hash(j,31)),rise=f.radius*(.45+.48*hash(j,32));
      smoke(b,"dust-suction-"+j,Math.cos(a0)*r,f.ground+rise,Math.sin(a0)*r,
        span*.72,rise*.62,span,tint(LOAM,CORE,.42),power*.30,{yaw:a0,roll:.34});
    }
    for(var band=0;band<(f.near?4:2);band++){
      var curl=band*1.64+f.spin*.21,rim=f.radius*(1.55+.27*hash(band,52));
      smoke(b,"surface-gust-"+band,Math.cos(curl)*rim,f.ground+f.radius*.096,Math.sin(curl)*rim,
        f.radius*.33,f.radius*.15,f.radius*.92,LOAM,power*.21,{yaw:-curl});
    }
    if(f.quiet||!f.near)return;
    for(var k=0;k<31;k++){
      var life=4+8*hash(k,58),seed=hash(k,61);
      var rise=(f.time/life+seed)%1;
      var angle=TAU*hash(k,62)+f.spin*(.68+.86*hash(k,65))+rise*2.5;
      var distance=f.radius*(.81+.85*hash(k,64))*(1-.29*rise)*mix(1,1.5,exit);
      var y=f.ground+.2+f.height*(.05+.32*hash(k,67))*Math.pow(rise,1.39);
      var lifetime=smooth(0,.075,rise)*(1-smooth(.80,1,rise));
      var size=(.10+.77*hash(k,66)**2)*(1-.44*rise)*smooth(0,.13,power)*lifetime;
      if(size<.035)continue;
      b.part("flying-litter-"+k,Math.cos(angle)*distance,y,Math.sin(angle)*distance,
        size*.99,size*.18,size*1.59,DEBRIS[k%4],
        {...CHIP,pitch:f.spin*2.46+seed*3.22,yaw:angle,roll:f.spin*1.54});
    }
  }
  function draw(builder,state,eye){
    if(!PHASES.has(state?.phase)||![state.x,state.y,state.z].every(Number.isFinite))return;
    var x=eye?.[0]??eye?.x??state.x,z=eye?.[2]??eye?.z??state.z;
    var range=Math.hypot(x-state.x,z-state.z);
    if(range>6400)return;
    var f=frame(state,range),phase=shape(state);
    builder.site("street-tornado-cloud","穿街龙卷云柱",state.x,state.z,"低层雨云、旋转凝结漏斗和卷起的地面尘屑。",function(b){
      bank(b,f,phase);
      funnel(b,f,phase);
      dust(b,f,phase,state);
    });
  }
  return Object.freeze({draw:draw});
});
