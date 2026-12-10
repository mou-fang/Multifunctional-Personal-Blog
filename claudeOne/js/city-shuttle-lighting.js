/* The city clock, light circuits, and the distant projection of roadway lamps. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleLighting=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var ROAD_LENS=81,ALLEY_LENS=82,TERRACE_LENS=83,FACADE_LENS=84,MARKET_LENS=85;
  var ROAD_CONE=[.49,.94],PAVEMENT_HEIGHTS=[.28,24.2];
  var PERIODS=Object.freeze(["auto","dawn","day","dusk","night"]);
  var CYCLE_SECONDS=1200, START_MINUTE=360, SHADOW_INTERVAL=2;
  var LABELS={dawn:"黎明",day:"日间",dusk:"黄昏",night:"夜间"};
  var FIXED={
    day:{weights:[1,0,0,0],sun:[-.455,.727,.515]},
    dusk:{weights:[0,1,0,0],sun:[-.779,.194,.596]},
    night:{weights:[0,0,1,0],sun:[-.89,-.34,.27]},
    dawn:{weights:[0,0,0,1],sun:[.843,.104,.453]}
  };
  var FIXED_MOON=[.352,.525,-.775];
  // Minutes after midnight. Equal neighbouring entries hold a period between the fades.
  var KEYFRAMES=[
    [0,"night"],[265,"night"],[336,"dawn"],[382,"dawn"],[444,"day"],
    [1015,"day"],[1085,"dusk"],[1120,"dusk"],[1182,"night"],[1440,"night"]
  ];

  function wrappedTime(time){
    var seconds=Number.isFinite(time)?time:0;
    return (seconds%CYCLE_SECONDS+CYCLE_SECONDS)%CYCLE_SECONDS;
  }
  function clockMinutes(seconds){
    return (START_MINUTE+seconds*1440/CYCLE_SECONDS)%1440;
  }
  function secondsAtMinute(minutes){
    return (minutes-START_MINUTE)*CYCLE_SECONDS/1440;
  }
  function quietHours(minutes){
    // The late shift begins at 22:00 and dawn crews return between 04:30 and 06:00.
    var afterTen=(minutes+120)%1440;
    var fade=Math.min(1,afterTen/120,Math.max(0,(480-afterTen)/90));
    return fade*fade*(3-2*fade);
  }
  function keyWeights(minutes){
    var end=KEYFRAMES.findIndex(function(key){return minutes<key[0];});
    var [from,a]=KEYFRAMES[end-1],[to,b]=KEYFRAMES[end];
    var first=FIXED[a].weights;
    if(a===b)return first;
    var amount=(minutes-from)/(to-from);
    amount=amount*amount*(3-2*amount);
    return first.map(function(weight,i){return weight+(FIXED[b].weights[i]-weight)*amount;});
  }
  function normalized(v){
    var length=Math.hypot(...v);
    return v.map(function(s){return s/length;});
  }
  function solarVector(minutes){
    var angle=(minutes-360)*Math.PI/720, arc=Math.sin(angle);
    return [Math.cos(angle)*.92,arc*.88,.42+arc*.08];
  }
  function shadowView(direction){
    var sun=normalized([direction[0],Math.max(.09,direction[1]),direction[2]]);
    var horizontal=Math.hypot(sun[0],sun[2]),rx=sun[2]/horizontal,rz=-sun[0]/horizontal;
    return [rx,0,rz,sun[1]*rz,sun[2]*rx-sun[0]*rz,-sun[1]*rx,...sun];
  }
  function sample(period,time){
    var seconds=wrappedTime(time),minutes=clockMinutes(seconds),solar=period==="auto";
    var fixed=FIXED[period]||FIXED.day;
    var weights=solar?keyWeights(minutes):fixed.weights;
    var direction=solar?solarVector(minutes):fixed.sun;
    var interval=Math.floor(seconds/SHADOW_INTERVAL);
    var shadow=solar?solarVector(clockMinutes((interval+.5)*SHADOW_INTERVAL)):direction;
    return {sun:normalized(direction),moon:normalized(solar?[-direction[0],-direction[1],-.52]:FIXED_MOON),
      weights:weights,lampLevel:weights[1]*.65+weights[2]+weights[3]*.44,view:shadowView(shadow),
      shadowKey:solar?"clock-"+interval:period};
  }
  function clock(time){
    var minutes=clockMinutes(wrappedTime(time)),whole=Math.floor(minutes+1e-7)%1440,weights=keyWeights(minutes);
    var period=["day","dusk","night","dawn"][weights.indexOf(Math.max(...weights))];
    var hours=String(Math.floor(whole/60)).padStart(2,"0"),minute=String(whole%60).padStart(2,"0");
    return {seconds:time,minutes:minutes,quiet:quietHours(minutes),text:hours+":"+minute+" · "+LABELS[period]};
  }

  function roadField(lamps){
    var road=lamps.filter(function(lamp){return lamp.circuit===ROAD_LENS;});
    if(!road.length)return null;
    var west=Infinity,north=Infinity,east=-Infinity,south=-Infinity;
    for(var lamp of road){
      west=Math.min(west,lamp.x-lamp.radius);east=Math.max(east,lamp.x+lamp.radius);
      north=Math.min(north,lamp.z-lamp.radius);south=Math.max(south,lamp.z+lamp.radius);
    }
    var step=Math.max(5,(east-west)/1022,(south-north)/1022);
    var width=Math.ceil((east-west)/step)+1,height=Math.ceil((south-north)/step)+1;
    var pixels=new Uint8ClampedArray(width*height*PAVEMENT_HEIGHTS.length*4);
    for(var layer=0;layer<PAVEMENT_HEIGHTS.length;layer++){
      for(var lamp of road){
        var rise=lamp.y-PAVEMENT_HEIGHTS[layer];
        if(rise<5||rise>13)continue;
        var cx=(lamp.x-west)/step-.5,cz=(lamp.z-north)/step-.5,span=lamp.radius/step;
        for(var z=Math.max(0,Math.ceil(cz-span));z<height&&z<=cz+span;z++){
          for(var x=Math.max(0,Math.ceil(cx-span));x<width&&x<=cx+span;x++){
            var dx=(x-cx)*step,dz=(z-cz)*step;
            var distance2=dx*dx+dz*dz+rise*rise;
            if(distance2>=lamp.radius*lamp.radius)continue;
            var distance=Math.sqrt(distance2),direction=lamp.direction;
            var angle=(dx*direction[0]-rise*direction[1]+dz*direction[2])/distance;
            var t=Math.max(0,Math.min(1,(angle-ROAD_CONE[0])/(ROAD_CONE[1]-ROAD_CONE[0])));
            var falloff=1-distance/lamp.radius;
            var power=255*falloff*falloff*lamp.tint[3]*t*t*(3-2*t)*rise/(distance*(.90+distance2*.37));
            var i=((layer*height+z)*width+x)*4;
            for(var channel=0;channel<3;channel++)pixels[i+channel]+=power*lamp.tint[channel];
          }
        }
      }
    }
    return {width:width,height:height,bounds:[west,north,width*step,height*step],pixels:pixels};
  }

  return Object.freeze({ROAD_LENS:ROAD_LENS,ALLEY_LENS:ALLEY_LENS,TERRACE_LENS:TERRACE_LENS,FACADE_LENS:FACADE_LENS,MARKET_LENS:MARKET_LENS,
    ROAD_CONE:Object.freeze(ROAD_CONE),PAVEMENT_HEIGHTS:Object.freeze(PAVEMENT_HEIGHTS),PERIODS:PERIODS,
    CYCLE_SECONDS:CYCLE_SECONDS,sample:sample,clock:clock,secondsAtMinute:secondsAtMinute,roadField:roadField});
});
