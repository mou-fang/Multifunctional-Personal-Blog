/* The two courtyards receive the same inflow. The authored pavement determines where it collects. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-streets.js"):root.CityShuttleStreets,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-rain-sites.js"):root.CityShuttleRainSites,
    function(){return node?require("./city-shuttle-weather-people.js"):root.CityShuttleWeatherPeople;});
  if(node)module.exports=api;
  if(root)root.CityShuttleRain=api;
})(typeof window!=="undefined"?window:globalThis,function(Streets,Actors,Sites,weatherPeople){
  "use strict";
  var BASINS=Sites.BASINS,GRATE=BASINS[0].grate,STEPS=Sites.STEPS,SHELF=Sites.DUCK_SHELF,BIN=Sites.BIN;
  var REACH_FILM=26.4,LIFT_FILM=29.4,TRASH_RELEASE=38.95;
  var REACH_DUCK=48.6,LIFT_DUCK=51.3,DUCK_RELEASE=62.2;
  var DUCK_START=-18.95,DUCK_DOCK=-6.73,DUCK_GRIP=[-.082,.088,-.022],TOOL_LENGTH=1.33;
  var FILM_START=[GRATE[0]-.025,GRATE[1]+.060,GRATE[2]];
  var FILM_DUMP=[BIN[0],BIN[1]+.161,BIN[2]];
  var TOOL={solid:false,material:21,glyph:"/"},RUBBER={solid:false,material:33,glyph:"o"};
  var PROFILES=Actors.PROFILES;
  var KEEPER=Object.assign({},PROFILES[6],{top:[.58,.416,.214],bottom:[.285,.319,.306],hat:[.67,.581,.408],worn:true});
  var DANCER_POSE=[-17.80,Sites.RIM,-7.03],DANCER_ID=Sites.ID+"-dancer";
  var DANCER=Object.assign({},PROFILES[10],{top:[.657,.246,.186],bottom:[.172,.286,.351],shoes:[.52,.44,.31],bag:false});
  var dancerZone=Sites.world([DANCER_POSE[0],DANCER_POSE[1]+1.42,DANCER_POSE[2]]);
  var MISSION={targets:[{id:DANCER_ID,actorId:DANCER_ID,kind:"person",speaker:"林岸",label:"问林岸为什么在雨里跳舞",
    entry:"rain-dancer-greeting",reach:1.68,requiresSight:true,locate:function(context){
      return context.rainAtLane>.14?{x:dancerZone[0],y:dancerZone[1],z:dancerZone[2]}:null;
    }}],nodes:{
    "rain-dancer-greeting":{text:"我就爱下雨。铁檐每漏四滴，底下的桶就响一下。听，正好够我转一圈。",
      choices:[{id:"ask-rain-boots",label:"你鞋都进水了",next:"rain-dancer-boots"},{id:"close",label:"让她接着跳"}]},
    "rain-dancer-boots":{text:"早进了。我一抬脚就有沙锤，左脚比右脚还饱满。",choices:[{id:"close",label:"回到巷子"}]}
  }};
  var RESIDENTS=[
    {profile:Object.assign({},PROFILES[7],{worn:true}),speed:.93,side:-.34,start:1.4,delay:0,gear:"none"},
    {profile:PROFILES[16],speed:1.18,side:.35,start:0,delay:15,gear:"umbrella"},
    {profile:PROFILES[3],speed:1.29,side:-.34,start:0,delay:25,gear:"coat"},
    {profile:PROFILES[18],speed:1.10,side:.35,start:7.33,delay:0,gear:"none"}
  ];
  var PEOPLE_COUNT=RESIDENTS.length+2;
  function clamp(n,a,b){return Math.min(b,Math.max(a,n));}
  function mix(a,b,t){return a+(b-a)*t;}
  function blend(a,b,t){return a.map(function(n,i){return mix(n,b[i],t);});}
  function ease(t,a,b){var u=clamp((t-a)/(b-a),0,1);return u*u*(3-2*u);}
  function sum(a,b){return a.map(function(n,i){return n+b[i];});}
  function minus(a,b){return a.map(function(n,i){return n-b[i];});}
  function scale(a,k){return a.map(function(n){return n*k;});}
  function unit(a){return scale(a,1/Math.hypot(...a));}
  function angle(a,b){return Math.atan2(b[0]-a[0],b[2]-a[2]);}
  function turn(a,b,t){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;}

  function wetPolygon(triangle,level){
    var wet=[];
    for(var i=0;i<3;i++){
      var a=triangle[i],b=triangle[(i+1)%3],inA=a[1]<=level,inB=b[1]<=level;
      if(inA)wet.push(a);
      if(inA!==inB)wet.push(blend(a,b,(level-a[1])/(b[1]-a[1])));
    }
    return wet;
  }
  function storage(basin,level){
    var volume=0;
    for(var face of basin.triangles){
      var wet=wetPolygon(face,level);
      for(var j=1;j<wet.length-1;j++){
        var a=wet[0],b=wet[j],c=wet[j+1];
        volume+=Math.abs(Sites.area2(a,b,c))*(level*3-a[1]-b[1]-c[1])/6;
      }
    }
    return volume;
  }
  var CURVES=BASINS.map(function(basin){
    var step=(Sites.MAX_WATER-basin.min)/120;
    var volume=Array.from({length:121},function(_,i){return storage(basin,basin.min+step*i);});
    return {step:step,volume:volume,capacity:volume.at(-1)};
  });
  function elevation(index,volume){
    var curve=CURVES[index],samples=curve.volume,lo=0,hi=samples.length-1;
    while(hi-lo>1){var mid=(lo+hi)>>1;if(samples[mid]<=volume)lo=mid;else hi=mid;}
    return BASINS[index].min+curve.step*(lo+clamp((volume-samples[lo])/(samples[hi]-samples[lo]),0,1));
  }
  function storm(t){return ease(t,2.2,6.6)*(1-ease(t,25.0,36.2));}
  function channelZ(x){
    var rows=BASINS[0].sections;
    for(var i=1;i<rows.length;i++){
      var a=rows[i-1][3],b=rows[i][3];
      if(x<=b[0])return mix(a[2],b[2],clamp((x-a[0])/(b[0]-a[0]),0,1));
    }
    return rows.at(-1)[3][2];
  }
  function route(points){var r={points:points};r._path=Streets.segments(r);return r;}
  function underAwning(p){
    var bounds=Sites.COVER;
    return p.x>bounds.west+.23&&p.x<bounds.east-.23&&p.z>bounds.north+.23&&p.z<bounds.south-.23;
  }
  function population(){
    return RESIDENTS.map(function(spec,i){
      var west=i%2===0,start=west?Sites.FRONT:Sites.BACK,finish=west?Sites.BACK:Sites.FRONT;
      function side(p){return [p[0]+(west?-.16:.16),p[1],p[2]+spec.side];}
      function covered(p){return Sites.point(p[0],-4.22+spec.side);}
      var middle=(west?BASINS[0].sections:BASINS[0].sections.slice().reverse()).map(function(row){return row[3];});
      var short=[start,...middle,finish].map(side),dry=[side(start),side(covered(start)),side(covered(finish)),side(finish)];
      var paths={low:route(short),covered:route(dry)};
      var reverse=Object.fromEntries(Object.entries(paths).map(function(entry){return [entry[0],route(entry[1].points.slice().reverse())];}));
      var waiting=spec.delay>0;
      return {spec:spec,paths:paths,reverse:reverse,way:"low",along:spec.start,travel:spec.start,
        gait:spec.start/Actors.stride("walk",spec.profile),out:true,rest:spec.delay,speed:waiting?0:spec.speed,
        mode:waiting?"wait":"walk",choices:0,pose:Streets.sample(paths.low,spec.start),offset:0,
        pause:0,settled:false,umbrella:0,coat:false};
    });
  }
  function stepPose(r,along,offset,hooks,p,budget){
    var next=Streets.sample(r,along,offset),dx=next.x-p.x,dz=next.z-p.z;
    var ratio=Math.min(1,budget/(Math.hypot(dx,dz)||1));
    next.x=p.x+dx*ratio;
    next.z=p.z+dz*ratio;
    next.y=Sites.height(BASINS[0],next.x,next.z);
    var x=Sites.X+next.x,z=Sites.Z+next.z;
    if(hooks?.ground){
      var floor=hooks.ground(x,z,next.y+.13);
      if(Number.isFinite(floor)&&Math.abs(floor-next.y)<.12)next.y=floor;
    }
    if(hooks?.clear&&(!hooks.clear(x,next.y+.88,z,.36)||!hooks.clear(x,next.y+1.54,z,.24)))return null;
    return {pose:next,progress:ratio};
  }
  function walk(person,dt,levels,closed,rain,hooks){
    var r=(person.out?person.paths:person.reverse)[person.way],p=person.pose;
    var sheltered=underAwning(p),spec=person.spec,rushing=rain>.31&&!sheltered&&spec.gear==="none";
    if(spec.gear==="umbrella")person.umbrella=clamp(person.umbrella+(rain>.10&&!sheltered?2.8:-3.1)*dt,0,1);
    if(spec.gear==="coat"&&rain>.16&&!sheltered)person.coat=true;
    if(person.along>=r._path.length-.005||person.rest>0){
      person.rest-=dt;
      if(person.rest<=0){
        if(person.along>=r._path.length-.005)person.out=!person.out;
        person.way=closed||rain>.45&&spec.gear==="none"?"covered":"low";
        person.choices++;person.along=0;person.rest=0;person.settled=false;person.offset=0;
        r=(person.out?person.paths:person.reverse)[person.way];
      }
    }
    var water=sheltered?0:levels[0]-Sites.height(BASINS[0],p.x,p.z);
    if(person.way==="covered"&&sheltered&&rain>.31&&!person.settled&&spec.gear==="none"){
      person.pause=.67;
      person.settled=true;
    }
    var mode=rushing&&water<.04&&!spec.profile.elder?"run":"walk";
    var pace=mode==="run"?spec.speed*1.85:spec.speed*(rushing?1.20:1);
    var speed=pace*(water>.016?clamp(1-water*4,.50,1):1);
    var advance=Math.min(speed*dt,r._path.length-.004-person.along);
    person.speed=0;person.mode="wait";
    if(person.pause>0){person.pause=Math.max(0,person.pause-dt);return;}
    if(person.rest>0||advance<=0)return;
    var along=person.along+advance,offset=person.offset;
    // Stay within this side of the arcade, easing back to the route after passing a fixture.
    var towardRoute=Math.sign(offset)*Math.max(0,Math.abs(offset)-advance*.75);
    var candidates=offset===0?[0,-.22,.22,-.42,.42]:[towardRoute,offset,Math.sign(offset)*.42,-Math.sign(offset)*.42];
    var result=null;
    for(var side of candidates){
      result=stepPose(r,along,side,hooks,p,advance*1.08);
      if(result){person.offset=side;break;}
    }
    if(!result)return;
    var next=result.pose,moved=Math.hypot(next.x-p.x,next.z-p.z);
    person.along+=advance*result.progress;person.travel+=moved;
    if(person.along>=r._path.length-.005)person.rest=2.1;
    person.gait+=moved/Actors.stride(mode,spec.profile);
    person.mode=mode;person.speed=moved/dt;
    next.yaw=turn(p.yaw,next.yaw,clamp(dt*5.2,0,1));
    person.pose=next;
  }

  var STATION=Sites.point(-10.51,3.29),PAD=Sites.point(STEPS.x,STEPS.z,STEPS.floor);
  var BINSIDE=Sites.point(-12.36,2.99),SHELFSIDE=Sites.point(-9.79,3.20);
  var ELBOW=Sites.point(-6.43,2.72),EDGE=Sites.point(-8.57,2.92);
  var JOBS=[
    {begin:17.4,end:23.95,path:route([STATION,EDGE,ELBOW,PAD]),yaw:Math.PI},
    {begin:LIFT_FILM,end:37.05,path:route([PAD,ELBOW,EDGE,BINSIDE]),yaw:angle(BINSIDE,BIN)},
    {begin:39.64,end:47.14,path:route([BINSIDE,EDGE,ELBOW,PAD]),yaw:Math.PI},
    {begin:53.05,end:59.17,path:route([PAD,ELBOW,EDGE,SHELFSIDE]),yaw:angle(SHELFSIDE,SHELF)}
  ];
  function worker(t){
    var pose={x:STATION[0],y:STATION[1],z:STATION[2],yaw:2.20,speed:0,travel:0,inspect:0};
    for(var job of JOBS){
      if(t<job.begin)break;
      var duration=job.end-job.begin,length=job.path._path.length,f=clamp((t-job.begin)/duration,0,1);
      var distance=Math.min(length-.0001,length*f),p=Streets.sample(job.path,distance),toYaw=p.yaw;
      var yaw=turn(pose.yaw,toYaw,ease(f,0,.095));
      pose=Object.assign(pose,p,{yaw:turn(yaw,job.yaw,ease(f,.83,1)),travel:pose.travel+distance,
        speed:length/duration*ease(f,0,.07)*(1-ease(f,.92,1))});
    }
    return pose;
  }
  function fromHand(p,x,y,z){var s=Math.sin(p.yaw),c=Math.cos(p.yaw);return [p.x+x*c+z*s,p.y+y,p.z-x*s+z*c];}
  function toHand(p,q){var s=Math.sin(p.yaw),c=Math.cos(p.yaw),x=q[0]-p.x,z=q[2]-p.z;return [x*c-z*s,q[1]-p.y,x*s+z*c];}
  function tool(t,p,duckTarget){
    var hand=fromHand(p,.235,1.006,.258),forward=unit([Math.sin(p.yaw),-.20,Math.cos(p.yaw)]);
    var target=null,amount=0;
    if(t>=23.95&&t<LIFT_FILM){
      var lifting=ease(t,REACH_FILM+.45,LIFT_FILM);
      target=sum(FILM_START,[0,.57*lifting,.18*lifting]);
      amount=ease(t,23.95,REACH_FILM)*(1-ease(t,28.25,LIFT_FILM));
      p.inspect=.72*amount;
    }else if(t>=37.05&&t<39.64){
      target=FILM_DUMP;amount=ease(t,37.05,38.55)*(1-ease(t,TRASH_RELEASE+.21,39.64));
    }else if(duckTarget&&t>=48&&t<53.05){
      var lift=ease(t,LIFT_DUCK,53.05);
      target=sum(sum(duckTarget,DUCK_GRIP),[0,.55*lift,.18*lift]);
      amount=ease(t,48,LIFT_DUCK)*(1-ease(t,52.18,53.05));p.inspect=.65*amount;
    }else if(duckTarget&&t>=59.17){
      target=sum(SHELF,DUCK_GRIP);
      amount=ease(t,59.17,DUCK_RELEASE)*(1-ease(t,DUCK_RELEASE+.25,63.56));
    }
    if(amount>0){
      var direction=unit(minus(target,hand));
      hand=blend(hand,minus(target,scale(direction,TOOL_LENGTH)),amount);
      forward=unit(blend(forward,direction,amount));
    }
    return {hand:hand,tip:sum(hand,scale(forward,TOOL_LENGTH)),forward:forward};
  }
  function duckPosition(duck,level,time){
    var floor=Sites.height(BASINS[0],duck.x,duck.z),depth=Math.max(0,level-floor-.015);
    return [duck.x,floor+depth+Math.min(.008,depth*.26)*Math.sin(time*5.4),duck.z];
  }
  function Controller(){
    this.elapsed=0;this.near=0;this.rain=0;this.blocked=true;this.closed=false;
    this.water=BASINS.map(function(basin){return {volume:0,level:basin.min,out:0,overflow:0};});
    this.duck={x:DUCK_START,z:channelZ(DUCK_START),target:null};
    this.people=population();
  }
  Controller.prototype.update=function(dt,observer,hooks,weather){
    if(!(dt>0))return;
    if(typeof hooks==="function")hooks={ground:hooks};
    if(this.elapsed===0){
      if(weather&&weather.rain<.014&&(weather.mode!=="auto"||weather.snow>.075||weather.heat>.12))return;
      var seen=observer&&observer[1]<16&&Math.hypot(observer[0]-Sites.X,observer[2]-Sites.Z)<36;
      this.near=seen?this.near+dt:0;
      if(this.near<2.6)return;
    }
    var steps=Math.ceil(dt/.02),step=dt/steps;
    for(var j=0;j<steps;j++){
      this.elapsed+=step;
      var t=this.elapsed,regional=weather?.rain||0;
      var rain=!weather||weather.mode==="auto"&&weather.snow<.075&&!(weather.heat>.12)?Math.max(storm(t),regional):regional,inflow=.290*rain;
      if(this.blocked&&t>=REACH_FILM&&tool(t,worker(t),null).tip[1]>FILM_START[1]+.106)this.blocked=false;
      this.rain=rain;
      for(var i=0;i<this.water.length;i++){
        var basin=BASINS[i],water=this.water[i],capacity=CURVES[i].capacity;
        var available=water.volume+inflow*step,head=Math.max(0,water.level-basin.min-.006);
        var coefficient=i===1?1.72:this.blocked?.043:1.08;
        water.out=Math.min(available/step,coefficient*Math.sqrt(head));
        var remaining=available-water.out*step;
        water.overflow+=Math.max(0,remaining-capacity);
        water.volume=Math.min(capacity,remaining);water.level=elevation(i,water.volume);
      }
      var level=this.water[0].level,duck=this.duck,depth=level-Sites.height(BASINS[0],duck.x,duck.z);
      this.closed=this.closed?level>.454:level>=.525;
      if(duck.x<DUCK_DOCK&&depth>.025){
        duck.x=Math.min(DUCK_DOCK,duck.x+step*clamp(depth*13.5,.34,1.24));
        duck.z=channelZ(duck.x)-.035;
      }
      if(!duck.target&&duck.x===DUCK_DOCK&&t>=LIFT_DUCK)duck.target=duckPosition(duck,level,t);
    }
    var levels=this.water.map(function(w){return w.level;}),closed=this.closed,rain=this.rain;
    this.people.forEach(function(person){walk(person,dt,levels,closed,rain,hooks);});
  };

  Controller.prototype.weather=function(regional,camera){
    if(!regional||!camera||camera[1]>28)return regional;
    var distance=Math.hypot(camera[0]-Sites.X,camera[2]-Sites.Z);
    if(distance>=76)return regional;
    var weight=1-ease(distance,38,76);
    var wet=clamp((this.water[0].level-BASINS[0].min)/.13,0,1)*weight;
    var rain=regional.mode==="auto"&&!(regional.heat>.12)?Math.max(regional.rain,this.rain*weight):regional.rain;
    return {...regional,rain:rain,wetness:Math.max(regional.wetness,wet)};
  };

  function surface(b,basin,level,i){
    if(level-basin.min<.009)return;
    var tint=i?[.257,.396,.398]:[.257,.323,.257];
    basin.triangles.forEach(function(face,j){
      var wet=wetPolygon(face,level).map(function(p){return [p[0],level+.0015,p[2]];});
      for(var k=1;k<wet.length-1;k++){
        if(Math.abs(Sites.area2(wet[0],wet[k],wet[k+1]))>.0012){
          b.triangle("pool-"+i+"-"+j+"-"+k,[wet[0],wet[k],wet[k+1]],tint,{material:3,solid:false,glyph:"~"});
        }
      }
    });
  }
  function streaks(b,t,rain,water){
    var cover=Sites.COVER;
    for(var i=0;i<Math.floor(rain*142);i++){
      var x=-27.5+(i*.61803398875%1)*55.9,z=-8.11+(i*.38166%1)*14;
      var floor=Sites.height(BASINS[x<0?0:1],x,z),pond=water[x<0?0:1].level;
      var v=1-(t*(.83+i%5*.034)+i*.1948327)%1,y=Math.max(floor,pond)+v*8.5;
      if(z>cover.north&&z<cover.south&&x>cover.west&&x<cover.east&&y<cover.roof)continue;
      if(z>3.9&&y<4.46&&(x>4.4||x< -6.8))continue;
      b.beam("rain-"+i,[x,y,z],[x-.058,y+.455,z+.071],.041,[.507,.594,.595],{material:21,glyph:"|",solid:false});
    }
  }
  function duckModel(b,p){
    var [x,y,z]=p,yellow=[.958,.733,.123],gold=[.862,.529,.107],orange=[.961,.404,.103];
    b.ball("duck-belly",x,y+.097,z,.177,.096,.111,yellow,RUBBER);
    b.ball("duck-neck",x+.085,y+.136,z,.077,.087,.074,yellow,RUBBER);
    b.ball("duck-head",x+.116,y+.201,z,.079,.070,.066,yellow,RUBBER);
    b.ball("duck-tail",x-.133,y+.143,z,.053,.049,.071,yellow,RUBBER);
    b.ball("duck-beak",x+.201,y+.195,z,.056,.025,.047,orange,RUBBER);
    b.ball("duck-beak-seam",x+.223,y+.184,z,.034,.003,.037,gold,RUBBER);
    for(var side of [-1,1]){
      b.ball("duck-wing-"+side,x-.032,y+.113,z+side*.079,.093,.046,.034,gold,RUBBER);
      b.ball("duck-eye-"+side,x+.144,y+.226,z+side*.049,.013,.015,.012,[.11,.105,.09],RUBBER);
    }
  }
  function bag(b,p){
    var [x,y,z]=p,tint=[.19,.215,.194],streak=[.290,.317,.269];
    b.ball("film-bundle",x+.072,y-.031,z,.205,.043,.145,tint,{solid:false,material:13,glyph:"%"});
    b.ball("film-crease",x+.154,y-.011,z+.046,.118,.024,.082,streak,{solid:false,material:13,glyph:"%"});
    b.beam("film-handle",[x-.030,y-.023,z-.019],p,.031,tint,TOOL);
    for(var side of [-1,1]){
      var at=[x+.088+side*.115,y-.037,z+side*.108],edge=[x+.19+side*.118,y-.050,z+side*.153];
      b.beam("film-seam-"+side,at,edge,.023,streak,TOOL);
    }
  }
  function grabber(b,act,open){
    var tip=act.tip,f=act.forward,rear=minus(act.hand,scale(f,.118)),collar=minus(tip,scale(f,.165));
    var plane=unit([f[2],0,-f[0]]);
    b.beam("grabber-grip",rear,sum(act.hand,scale(f,.103)),.058,[.173,.195,.172],TOOL);
    b.beam("grabber-shaft",act.hand,collar,.025,[.624,.633,.569],TOOL);
    b.beam("grabber-ferrule",minus(collar,scale(f,.075)),collar,.046,[.378,.391,.332],TOOL);
    for(var side of [-1,1]){
      var claw=sum(minus(tip,scale(f,.064)),scale(plane,side*(.047+open*.035)));
      b.beam("grabber-jaw-"+side,collar,claw,.021,[.439,.472,.405],TOOL);
      b.beam("grabber-tip-"+side,claw,sum(tip,scale(plane,side*(.016+open*.049))),.026,[.273,.293,.253],TOOL);
    }
  }
  function phase(c){
    if(c.elapsed<3)return "waiting";
    if(c.duck.target&&c.elapsed>=DUCK_RELEASE)return "shelf";
    if(c.duck.target)return "carrying";
    if(c.closed)return c.blocked?"detour":"draining";
    if(!c.blocked)return "reopened";
    return "collecting";
  }
  var OLD_LABELS={waiting:"接雨巷 · 菜市工坊",collecting:"舊排水口被薄膜堵住 · 黃鴨順水漂走",
    detour:"低巷積水 · 街坊從鐵簷下繞行",draining:"工友夾走薄膜 · 舊巷開始退水",
    reopened:"低巷重新通行 · 工友到排水口接鴨",carrying:"菜市第一艘船靠岸 · 黃鴨回工坊",
    shelf:"黃鴨停在修理台 · 舊巷恢復通行"};
  Controller.prototype.draw=function(b,camera,inView,worldTime,ground,postRain,visibleWeather){
    var state=phase(this),t=this.elapsed,levels=this.water.map(function(w){return w.level;});
    var events=[
      {id:Sites.ID,kind:"street-life",x:Sites.X-12.4,z:Sites.Z,range:18,phase:state,label:OLD_LABELS[state],
        localTime:t,levels:levels,blocked:this.blocked,covered:this.people.filter(function(p){return p.way==="covered";}).length},
      {id:Sites.ID+"-tea",kind:"street-life",x:Sites.X+14.8,z:Sites.Z,range:17,phase:this.rain>.02?"tea-rain":"tea-street",
        label:this.rain>.02?"新鋪茶街 · 雨水沿石面流入通暢的排水口":"新鋪茶街 · 石面與黃銅店窗"}
    ];
    var audio=[],count=0;
    if(!inView({x:Sites.X,y:1.7,z:Sites.Z},35,125))return {events:events,audio:audio,visiblePeople:count};
    function emit(id,p,profile,equipment,opening){
      var xyz=Sites.world([p.x,p.y,p.z]);
      var pose=Object.assign({},p,{x:xyz[0],y:xyz[1],z:xyz[2],pitch:0,footGround:ground});
      if(!inView(pose,1,100))return;
      var range=Math.hypot(camera[0]-pose.x,camera[1]-pose.y,camera[2]-pose.z),mode=p.mode||(p.speed>.02?"walk":"wait");
      var actor=Sites.ID+"-"+id,kit=equipment?weatherPeople():null;
      if(kit)kit.draw(b,actor,pose,profile,mode,worldTime,p.speed,range,p.travel,equipment,opening);
      else Actors.drawPerson(b,actor,pose,profile,mode,worldTime,p.speed,range,p.travel);
      count++;
      if(p.speed>.15&&range<16){
        var wet=levels[0]-p.y>.019;
        audio.push({id:actor,kind:wet?"puddle-step":"footsteps",x:pose.x,y:pose.y+.09,z:pose.z,
          gain:mode==="run"?.30:.22,radius:17,oneShot:true,event:Math.floor(Actors.gaitPhase(mode,profile,p.travel,worldTime,0,p.gaitCycles)/Math.PI)});
      }
    }
    var p=worker(t),action=tool(t,p,this.duck.target||((t>=48&&this.duck.x===DUCK_DOCK)?duckPosition(this.duck,levels[0],t):null));
    p.handTargets=[null,toHand(p,action.hand)];p.lookYaw=.12*Math.sin(t*1.8)*(1-p.inspect);
    emit("keeper",p,KEEPER);
    this.people.forEach(function(person,i){
      var p={...person.pose,mode:person.mode,speed:person.speed,travel:person.travel,gaitCycles:person.gait};
      if(person.pause>0){
        var shake=Math.sin(person.pause*43)*Math.sin(person.pause/.67*Math.PI);
        p.lookPitch=.17+shake*.06;
        p.handTargets=[[-.32,.93,.22+shake*.08],[.31,1.09,.25-shake*.08]];
      }else if(person.mode==="run"){
        p.lookPitch=.11;
        p.handTargets=[[-.29,1.50,.19],null];
      }
      var equipment=person.umbrella>.025?"umbrella":person.coat?"coat":null;
      emit("resident-"+i,p,person.spec.profile,equipment,person.umbrella);
    });
    var dancing=(visibleWeather?.rain??this.rain)>.14,turn=worldTime*1.45;
    var radius=dancing?.255:0;
    emit("dancer",{x:DANCER_POSE[0]+Math.sin(turn)*radius,y:DANCER_POSE[1],z:DANCER_POSE[2]+Math.cos(turn)*radius,
      yaw:dancing?turn+Math.PI*.5:2.3,speed:dancing?.58:0,travel:worldTime*.58,
      handTargets:dancing?[[-.34,1.15+Math.sin(turn*2)*.22,.13],[.34,1.30+Math.cos(turn*2)*.24,.16]]:null},DANCER);
    var carrying=!!this.duck.target&&t<DUCK_RELEASE;
    var toy=carrying?minus(action.tip,DUCK_GRIP):this.duck.target?SHELF:duckPosition(this.duck,levels[0],t);
    var film=t<REACH_FILM?FILM_START:t<TRASH_RELEASE?action.tip:[BIN[0],Math.max(.806,FILM_DUMP[1]-4.9*(t-TRASH_RELEASE)**2),BIN[2]];
    var rain=this.rain,water=this.water;
    b.site(Sites.ID+"-water","接雨巷的雨、水面和漂流鴨",Sites.X,Sites.Z,"同一場雨落入兩條實際有坡度的巷道。",function(){
      surface(b,BASINS[0],levels[0],0);surface(b,BASINS[1],levels[1],1);
      if(!postRain)streaks(b,t,rain,water);
      var holding=t>=REACH_FILM&&t<TRASH_RELEASE||carrying;
      grabber(b,action,holding?0:1);bag(b,film);duckModel(b,toy);
    });
    if(rain>.005&&!postRain)for(var side of [-1,1]){
      var sheltered=camera[2]-Sites.Z>Sites.COVER.north&&camera[2]-Sites.Z<Sites.COVER.south&&
        camera[0]-Sites.X<Sites.COVER.east&&camera[0]-Sites.X>Sites.COVER.west&&camera[1]<Sites.COVER.roof;
      audio.push({id:Sites.ID+"-rain-"+side,kind:"rain",x:Sites.X+side*14,y:2.4,z:Sites.Z+.46,
        gain:rain*(sheltered?.41:.82),radius:31});
    }
    if(!this.blocked&&this.water[0].out>.02)audio.push({id:Sites.ID+"-gully",kind:"water",x:Sites.X+GRATE[0],y:GRATE[1],z:Sites.Z+GRATE[2],
      gain:clamp(this.water[0].out*2.32,0,.66),radius:10});
    return {events:events,audio:audio,visiblePeople:count};
  };
  return Object.freeze({Controller:Controller,PEOPLE_COUNT:PEOPLE_COUNT,MISSION:MISSION});
});
