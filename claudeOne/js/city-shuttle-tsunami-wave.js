/* An authored bore and exposed tidal shelf share the same water-height model. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-south-shore.js"):root.CityShuttleSouthShore);
  if(node)module.exports=api;
  if(root)root.CityShuttleTsunamiWave=api;
})(typeof window!=="undefined"?window:globalThis,function(Shore){
  "use strict";
  var CAPE=514,SEA=Shore.SEA,MIN_X=-1438,MAX_X=2422;
  var SHELF_WIDTH=116;
  // Distances run from the foot of the bore toward deeper water.
  var PROFILE=[[0,0],[9,.06],[18,.31],[27,.70],[37,1],[54,.95],
    [86,.78],[138,.69],[212,.60],[328,.51],[510,.35],[765,.14],[1130,0]];
  var WATER={material:3,solid:false},SAND={material:24,wx:5.5,wy:8.4,solid:false};
  var FOAM=[.692,.765,.724],WHITECAP=[.798,.840,.788];
  var MUD=[.344,.300,.219],WET_SAND=[.421,.396,.296];
  var FLOTSAM=[[.36,.291,.180],[.468,.392,.243],[.192,.319,.273],[.327,.362,.291]];
  var WATERLINE=Shore.WATERLINE.filter(function(p){return p[0]>MIN_X-120&&p[0]<MAX_X+120;});
  var SPANS=[];
  for(var x=MIN_X;x<MAX_X;){
    SPANS.push(x);
    x=Math.min(MAX_X,x+(Math.abs(x-CAPE)<430?29:111));
  }
  SPANS.push(MAX_X);

  function clamp(value){return Math.max(0,Math.min(1,value));}
  function mix(a,b,t){return a+(b-a)*t;}
  function ease(lo,hi,value){var t=clamp((value-lo)/(hi-lo));return t*t*(3-2*t);}
  function magnitude(x){return ease(MIN_X,MIN_X+370,x)*(1-ease(MAX_X-410,MAX_X,x));}
  function tint(a,b,t){return a.map(function(channel,i){return mix(channel,b[i],t);});}
  function shoreAt(x){
    var i=WATERLINE.findIndex(function(p){return p[0]>=x;});
    if(i<=0)return WATERLINE[i===0?0:WATERLINE.length-1][1];
    var a=WATERLINE[i-1],b=WATERLINE[i];
    return mix(a[1],b[1],clamp((x-a[0])/(b[0]-a[0])));
  }
  function motion(state){
    var p=clamp(state?.progress||0);
    if(state?.phase==="impact"){
      return {lead:mix(3675,2968,p),bend:p,
        energy:mix(.37,1,ease(0,.67,p))*(1-.11*ease(.90,1,p))};
    }
    if(state?.phase==="recede"){
      return {lead:2968+640*ease(.02,1,p),bend:1+p,
        energy:.89*(1-ease(0,.98,p)),returning:true};
    }
    return null;
  }
  function exposedDistance(state,x){
    var p=clamp(state?.progress||0),strength;
    if(state?.phase==="drawdown")strength=ease(0,1,p);
    else if(state?.phase==="impact")strength=1;
    else if(state?.phase==="recede")strength=1-ease(.07,.91,p);
    else return 0;
    return (SHELF_WIDTH+16*Math.sin(x*.014+.8)+13*Math.cos(x*.005))*magnitude(x)*strength;
  }
  function leadAt(flow,x){
    var head=x-CAPE;
    return flow.lead+.29*(shoreAt(x)-shoreAt(CAPE))+
      Math.sin(head*.008+flow.bend*3.25)*8.6+
      Math.sin(head*.026-flow.bend*8.0)*2.9;
  }
  function frontAt(state,x){
    var flow=motion(state);
    return flow?leadAt(flow,x):shoreAt(x)+exposedDistance(state,x);
  }
  function crestAt(flow,x){
    var focus=Math.exp(-Math.pow((x-CAPE)/384,2));
    var lobes=1+.064*Math.sin(x*.017+flow.bend*6)+.033*Math.sin(x*.053-flow.bend*5.2);
    return (9.3+12.2*focus)*flow.energy*magnitude(x)*lobes;
  }
  function shapeAt(offset){
    if(offset<=0||offset>=PROFILE.at(-1)[0])return 0;
    var row=1;
    while(PROFILE[row][0]<offset)row++;
    var a=PROFILE[row-1],b=PROFILE[row];
    return mix(a[1],b[1],(offset-a[0])/(b[0]-a[0]));
  }
  function heightAt(flow,x,offset,crest){
    var weight=shapeAt(offset);
    var ripples=.97+.021*Math.sin(x*.023+offset*.073-flow.bend*17)+.012*Math.sin(x*.043-offset*.089);
    return SEA+weight*(crest??crestAt(flow,x))*ripples;
  }
  function waterAt(state,x,z){
    var flow=motion(state);
    if(!flow||x<=MIN_X||x>=MAX_X)return null;
    var y=heightAt(flow,x,z-leadAt(flow,x));
    if(y<=SEA+.038||y<=Shore.heightAt(x,z)+.028)return null;
    return y;
  }
  function quad(b,id,a,c,d,e,color,style){
    b.triangle(id+"-a",[a,d,c],color,style);
    b.triangle(id+"-b",[a,e,d],color,style);
  }
  function exposedShelf(b,state,flow){
    if(state.phase!=="drawdown"&&state.phase!=="impact"&&state.phase!=="recede")return;
    for(var i=1;i<SPANS.length;i++){
      var x0=SPANS[i-1],x1=SPANS[i],width0=exposedDistance(state,x0),width1=exposedDistance(state,x1);
      if(Math.max(width0,width1)<.22)continue;
      var z0=shoreAt(x0)-1.1,z1=shoreAt(x1)-1.1;
      var lead0=flow&&leadAt(flow,x0),lead1=flow&&leadAt(flow,x1);
      function edge(x,z,width,f,row){
        var rib=Math.sin(x*.019+row*1.39)*.074*f*(1-f);
        return [x,SEA+.039+.012*Math.cos(x*.057+row*.72),z+Math.max(.07,width)*(f+rib)];
      }
      for(var band=0;band<4;band++){
        var a=band*.25,c=(band+1)*.25;
        if(flow?.energy>.1&&z0+width0*a>lead0+12&&z1+width1*a>lead1+12&&
          z0+width0*c<lead0+860&&z1+width1*c<lead1+860)continue;
        var fleck=.46+.27*Math.sin(i*.75+band*.94)+.18*Math.cos(i*1.91-band*.63);
        var sediment=tint(MUD,WET_SAND,clamp(fleck*(1-band*.12)));
        quad(b,"tidal-shelf-"+i+"-"+band,edge(x0,z0,width0,a,band),edge(x1,z1,width1,a,band),
          edge(x1,z1,width1,c,band+1),edge(x0,z0,width0,c,band+1),sediment,SAND);
      }
      // Depressions retain reflective threads of water as the surrounding sand shows.
      if(width0+width1>21&&i%3!==0){
        var xmid=mix(x0,x1,.28),middle=mix(z0,z1,.28),span=mix(width0,width1,.28);
        var end=xmid+(x1-x0)*.44,drift=.51+.13*Math.sin(i*1.47);
        var depth=middle+span*drift,y=SEA+.057;
        b.triangle("stranded-pool-"+i,[[xmid,y,depth-2],[end,y,depth+span*.12],
          [xmid+(x1-x0)*.19,y,depth+span*.16]],[.245,.348,.304],WATER);
      }
    }
  }
  function section(flow,x){
    return {x:x,z:leadAt(flow,x),crest:crestAt(flow,x)};
  }
  function surfacePoint(flow,rib,offset,rise){
    return [rib.x,heightAt(flow,rib.x,offset,rib.crest)+(rise||0),rib.z+offset];
  }
  function waterColor(flow,row,x){
    var shift=.10*Math.sin(x*.011+flow.bend*4.1)+.066*Math.sin(x*.031-row*.64);
    var shallow=flow.returning?.55:.18+.38*ease(.48,1,flow.bend);
    var color=tint([.126,.294,.311],[.350,.345,.243],shallow);
    if(row<4)color=tint(color,[.258,.444,.424],row===3?.56:.22);
    else if(row>7)color=tint(color,[.083,.262,.312],ease(7,12,row)*.87);
    return tint(color,[.319,.432,.398],clamp(.16+shift));
  }
  function drawFlotsam(b,flow,camera,time){
    if(flow.bend<.53||flow.energy<.11)return;
    for(var i=0;i<25;i++){
      var x=CAPE-439+i*39+Math.sin(i*2.31)*23;
      x+=Math.sin(time*.43+i)*1.4+Math.sin(i*.8)*flow.bend*13;
      var rib=section(flow,x);
      var trough=76+(i%6)*22+Math.sin(i*1.5)*13;
      var p=surfacePoint(flow,rib,trough,.16);
      if(Math.hypot(camera[0]-p[0],camera[2]-p[2])>560||p[1]<Shore.heightAt(p[0],p[2])+.22)continue;
      var yaw=.95+Math.sin(i*2.41)*1.72+time*.24;
      var length=1.5+Math.sin(i*1.12)*.49+(i%3)*.29;
      b.part("runoff-timber-"+i,p[0],p[1],p[2],length,.17,.30,FLOTSAM[i%FLOTSAM.length],
        {material:26,yaw:yaw,roll:Math.sin(time*2+i)*.2,solid:false});
      if(i%6===2)b.part("runoff-timber-brace-"+i,p[0],p[1]+.085,p[2],.22,.18,.95,FLOTSAM[i%FLOTSAM.length],
        {material:26,yaw:yaw,solid:false});
    }
  }
  function drawWater(b,flow,time,camera){
    for(var i=1;i<SPANS.length;i++){
      var a=section(flow,SPANS[i-1]),c=section(flow,SPANS[i]);
      if(Math.max(a.crest,c.crest)<.06)continue;
      var previous=null;
      for(var row=0;row<PROFILE.length;row++){
        var offset=PROFILE[row][0],lift=.031;
        var left=surfacePoint(flow,a,offset,lift),right=surfacePoint(flow,c,offset,lift);
        if(previous)quad(b,"bore-"+i+"-"+row,previous[0],previous[1],right,left,waterColor(flow,row,(a.x+c.x)/2),WATER);
        previous=[left,right];
      }
      if(Math.max(a.crest,c.crest)<.5)continue;
      var near=Math.hypot((a.x+c.x)/2-camera[0],(a.z+c.z)/2-camera[2]);
      var trails=near<680?5:3;
      for(var strand=0;strand<trails;strand++){
        if(strand>1&&(i+strand*3)%7===0)continue;
        var ridge=[29,42,69,111,188][strand];
        var advance=flow.returning?time*1.4:-time*2.7;
        var leftShift=Math.sin(a.x*.040+strand*1.3+advance*.16)*(1+1.28*strand);
        var rightShift=Math.sin(c.x*.040+strand*1.3+advance*.16)*(1+1.28*strand);
        var thickness=(strand===0?2.28:1.54+strand*.41)*(.72+flow.energy*.34);
        var lift=.23+strand*.014;
        var paint={material:34,detail:clamp((.62-strand*.077)*flow.energy+.08),solid:false};
        quad(b,"surf-streak-"+i+"-"+strand,surfacePoint(flow,a,ridge+leftShift,lift),
          surfacePoint(flow,c,ridge+rightShift,lift),surfacePoint(flow,c,ridge+rightShift+thickness,lift),
          surfacePoint(flow,a,ridge+leftShift+thickness,lift),strand<2?WHITECAP:FOAM,paint);
      }
      if(near>980||flow.energy<.23||i%2===0)continue;
      var mid=section(flow,mix(a.x,c.x,.54));
      var leap=Math.sin(i*.91+time*2.35)*1.3;
      var roll=flow.returning?27:32+leap*.85;
      var crest=surfacePoint(flow,mid,roll,.34+flow.energy*.95);
      var ground=Shore.heightAt(crest[0],crest[2]);
      if(crest[1]<ground+.24)continue;
      b.ball("breakers-mist-"+i,crest[0],crest[1],crest[2],(c.x-a.x)*.27,
        (.48+flow.energy*1.52)*(1+.12*leap),1.9+flow.energy*2.23,FOAM,
        {material:32,detail:.28+flow.energy*.16,solid:false,phase:i*.86});
      if(near<590){
        var flicker=.6+.4*Math.sin(time*3.8+i*.8);
        b.ball("breakers-spindrift-"+i,crest[0]+leap*.78,crest[1]+1.22*flicker,crest[2]-1.14,2.3+flicker,
          .29+flow.energy*.54,.72+flicker*.28,WHITECAP,{material:32,detail:.32,solid:false});
      }
    }
    drawFlotsam(b,flow,camera,time);
  }
  function draw(b,state,camera,time){
    var audio=[],flow=motion(state);
    if(!state||!camera||state.phase!=="drawdown"&&!flow)return {audio:audio};
    if(Math.hypot(camera[0]-CAPE,camera[2]-3300)>2490)return {audio:audio};
    b.site("tide-cape-bore","望潮岬涌浪",0,0,"随海岸地势推进的涌浪与回流水面。",function(){
      exposedShelf(b,state,flow);
      if(flow?.energy>.009)drawWater(b,flow,time,camera);
    });
    if(flow?.energy>.026){
      var x=Math.max(MIN_X+295,Math.min(MAX_X-280,camera[0]*.35+CAPE*.65));
      var along=leadAt(flow,x)+43;
      audio.push({id:"tide-cape-bore-roar",kind:"water",x:x,y:3,z:along,radius:1750,
        gain:(.9+flow.energy*2.75)*magnitude(x),pitch:flow.returning?.67:.45});
      audio.push({id:"tide-cape-bore-foam",kind:"water",x:x+(camera[0]-x)*.23,y:7,z:along-16,radius:760,
        gain:flow.energy*.78,pitch:flow.returning?.92:1.21});
    }else if(state.phase==="drawdown"){
      audio.push({id:"tide-cape-drawdown",kind:"water",x:CAPE,y:0,z:frontAt(state,CAPE),radius:710,
        gain:.22+.48*clamp(state.progress||0),pitch:.76});
    }
    return {audio:audio};
  }
  return Object.freeze({draw:draw,waterAt:waterAt,frontAt:frontAt});
});
