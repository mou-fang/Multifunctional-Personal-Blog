/* Articulated blue-bar city pigeon with separate covert, primary and tail feathers. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttlePigeon=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";
  var BLUE=[.387,.455,.518],ASH=[.513,.556,.590],GREY=[.296,.330,.384],BLACK=[.125,.147,.168];
  var GREEN=[.242,.435,.326],VIOLET=[.405,.297,.446],ROSE=[.586,.322,.352];
  function mix(a,b,t){return a+(b-a)*t;}
  function blend(a,b,t){return a.map(function(v,i){return mix(v,b[i],t);});}
  function feather(e,id,a,c,width,tint,glyph){
    var dx=c[0]-a[0],dy=c[1]-a[1],dz=c[2]-a[2];
    var length=Math.hypot(dx,dy,dz);
    e.part(id,blend(a,c,.5),[width,.012,length+.012],tint,
      {shape:1,yaw:Math.atan2(dx,dz),pitch:-Math.atan2(dy,Math.hypot(dx,dz)),glyph:glyph||"/"});
  }
  function wings(e,pose,bob,detail){
    var amount=pose.spread||0,angle=pose.flap||0;
    for(var side of [-1,1]){
      var root=[side*.060,.181+bob,.039],wrist=[
        side*mix(.102,.209*Math.cos(angle),amount),
        .160+bob+.139*amount*Math.sin(angle),
        mix(-.014,.023,amount)];
      feather(e,"shoulder-"+side,root,wrist,mix(.130,.106,amount),ASH,")");
      var feathers=detail?8:4;
      for(var i=0;i<feathers;i++){
        var t=i/(feathers-1),tip=[
          side*mix(.089-.032*t,(.218+.109*t)*Math.cos(angle),amount),
          .152+bob-.018*t+amount*(.168+.061*t)*Math.sin(angle),
          -.164+.025*t+amount*(.015+.060*t)];
        var base=blend(root,wrist,.21+.74*t);
        feather(e,"primary-"+side+"-"+i,base,tip,.036,blend(GREY,BLUE,t*.55),"/");
        if(detail)feather(e,"covert-"+side+"-"+i,[base[0]+side*.004,base[1]+.008,base[2]],
          blend(base,tip,.60),.031,i%3===0?BLUE:ASH,"'");
      }
      for(var index=0;index<2;index++){
        var z=-.033-index*.049;
        var foldedA=[side*.084,.198+bob-index*.012,z],
          foldedC=[side*.110,.166+bob-index*.025,z-.013];
        var openedA=[side*.095,.193+bob+.080*Math.sin(angle),z+.039],
          openedC=[side*(.218+index*.028)*Math.cos(angle),.176+bob+.154*Math.sin(angle),z+.039];
        e.beam("dark-wingbar-"+side+"-"+index,blend(foldedA,openedA,amount),blend(foldedC,openedC,amount),.014,BLACK,{glyph:"-"});
      }
    }
  }
  function feet(e,pose,bob,detail){
    var flight=pose.spread||0;
    for(var side of [-1,1]){
      var phase=((pose.travel||0)/.196+(side<0?.5:0))%1,walk=pose.walk||0;
      var swing=Math.max(0,(phase-.61)/.39);
      var z=walk*.121*(phase<=.61?.5-phase/.61:swing-.5);
      var ankle=[side*.043,.026+Math.sin(Math.PI*swing)*.050*walk+flight*.088,z-.006-flight*.067];
      var toe=[side*.045,ankle[1]-.019,ankle[2]+.060];
      if(side<0&&pose.press){
        var touch=pose.press.center,reach=pose.press.reach;
        toe=blend(toe,touch,reach);
        toe[1]+=pose.press.lift;
        ankle=[toe[0],toe[1]+.018,toe[2]-.050];
      }
      var hip=[side*.041,.112+bob,-.014];
      var knee=[side*.052,ankle[1]*.55+.041+bob*.64,ankle[2]-.027];
      e.beam("shank-"+side,hip,knee,.018,GREY,{glyph:"/"});
      e.beam("tarsus-"+side,knee,ankle,.012,ROSE,{glyph:"|"});
      e.beam("toe-"+side,ankle,toe,.010,ROSE,{glyph:"-"});
      if(detail){
        for(var f of [-1,1])e.beam("outer-toe-"+side+"-"+f,ankle,
          [toe[0]+f*.020,toe[1]+.003,toe[2]-.008],.008,ROSE,{glyph:"-"});
        e.beam("rear-toe-"+side,ankle,[ankle[0]-side*.011,ankle[1]-.018,ankle[2]-.023],.008,ROSE,{glyph:"-"});
        e.beam("nail-"+side,toe,[toe[0],toe[1]-.002,toe[2]+.008],.006,BLACK,{glyph:"."});
      }
    }
  }
  function draw(b,id,pose,time,distance){
    var detail=distance<24;
    b.site(id,"城鸽",pose.x,pose.z,"蓝灰色城市鸽的飞羽、尾羽和逐步着地的足趾。",function(b){
      var e=new Actors.Emitter(b,pose,"");
      var walk=pose.walk||0,step=((pose.travel||0)/.098)%1;
      var bob=Math.sin(step*Math.PI)**2*.011*walk+Math.sin(time*3.2)*.0022*(1-walk)*(1-(pose.spread||0));
      var thrust=(step<.75?.5-step/.75:(step-.75)/.25-.5)*.037*walk;
      var dip=pose.dip||0;
      e.ball("body",[0,.155+bob,-.021],[.089,.085,.112],BLUE,{glyph:"o"});
      e.ball("breast",[0,.154+bob,.052],[.074,.084,.087],ASH,{glyph:"u"});
      e.ball("neck",[0,.216+bob-dip*.050,.066+thrust],[.055,.076,.055],VIOLET,{glyph:":"});
      for(var side of [-1,1])e.ball("neck-green-"+side,[side*.045,.224+bob-dip*.047,.080+thrust],
        [.017,.051,.046],GREEN,{glyph:":"});
      var head=[(pose.look||0)*.012,.273+bob-dip*.063,.114+thrust+dip*.042];
      e.ball("head",head,[.044,.047,.052],GREY,{glyph:"o"});
      e.beam("beak",[head[0],head[1]-.014,head[2]+.041],[head[0],head[1]-.018,head[2]+.073],.020,BLACK,{parameter:.28,glyph:">"});
      e.ball("cere",[head[0],head[1]-.006,head[2]+.046],[.014,.013,.015],[.78,.766,.684],{glyph:"."});
      if(detail){
        for(var side of [-1,1]){
          var x=head[0]+side*.040,y=head[1]+.009,z=head[2]+.018;
          e.ball("orbital-ring-"+side,[x,y,z],[.005,.013,.013],[.365,.30,.30],{glyph:"o"});
          e.ball("orange-iris-"+side,[x+side*.004,y,z],[.004,.009,.009],[.805,.457,.175],{glyph:"o"});
          e.ball("pupil-"+side,[x+side*.006,y+.001,z+.002],[.003,.005,.005],BLACK,{glyph:"."});
        }
      }
      for(var i=-2;i<=2;i++){
        if(!detail&&i%2)continue;
        var spacing=.014+(pose.spread||0)*.008;
        var a=[i*.011,.159+bob,-.092],c=[i*spacing,.126+bob,-.184+Math.abs(i)*.008];
        feather(e,"rectrix-"+i,a,c,.033,BLUE,"/");
        feather(e,"tail-band-"+i,blend(a,c,.77).map(function(v,j){return j===1?v+.005:v;}),c,.028,BLACK,"-");
      }
      wings(e,pose,bob,detail);
      feet(e,pose,bob,detail);
    });
  }
  return Object.freeze({draw:draw});
});
