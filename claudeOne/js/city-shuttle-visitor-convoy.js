/* The unannounced late-night convoy follows the road into the county turnout. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleVisitorConvoy=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";

  var FLEET=[
    {id:"visitor-convoy-lead",kind:"car",queue:0,stop:0,paint:[.78,.801,.795],driver:12,w:1.04,l:2.45},
    {id:"visitor-convoy-utility",kind:"truck",queue:14,stop:12,paint:[.336,.372,.301],driver:17,w:1.33,l:4.12},
    {id:"visitor-convoy-watch",kind:"van",queue:27,stop:24,paint:[.64,.70,.71],driver:19,w:1.13,l:2.64},
    {id:"visitor-convoy-pair",kind:"car",queue:40,stop:36,paint:[.749,.792,.802],driver:9,w:1.04,l:2.45},
    {id:"visitor-convoy-tail",kind:"car",queue:51,stop:47,paint:[.619,.656,.674],driver:13,w:1.04,l:2.45}
  ];
  var CREW=[
    {id:"visitor-convoy-walker-lead",name:"岬道巡员",slot:0,side:-1,offset:2.85,fore:2.20,profile:12},
    {id:"visitor-convoy-walker-radio",name:"临时通信员",slot:1,side:1,offset:2.6,fore:1.20,profile:17},
    {id:"visitor-convoy-walker-escort",name:"岬道巡员",slot:2,side:-1,offset:2.35,fore:.68,profile:19}
  ];
  var SECONDS=55,TRACKS=new WeakMap();
  var DARK=[.074,.124,.157],STRIPE=[.114,.354,.426],ORANGE=[.76,.475,.202],
    WHITE=[.835,.878,.85],RED=[.853,.267,.219],BLUE=[.271,.568,.864];
  var METAL={material:21,wx:.20,wy:.16},BODY={material:22,wx:.18,wy:.12};
  var LENS={material:6},GLASS={material:16};

  function clamp(t){return Math.max(0,Math.min(1,t));}
  function mix(a,b,t){return a+(b-a)*t;}
  function ease(t){var v=clamp(t);return v*v*(3-2*v);}
  function angular(a,b,t){var d=b-a;return a+Math.atan2(Math.sin(d),Math.cos(d))*t;}
  function point(value){
    return Array.isArray(value)?{x:value[0],y:value[1],z:value[2]}:value;
  }
  function buildTrack(site){
    if(TRACKS.has(site))return TRACKS.get(site);
    var config=site.convoy||{},points=(config.path||site.path).map(point),parts=[],length=0;
    for(var i=1;i<points.length;i++){
      var a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z,extent=Math.hypot(dx,dz);
      if(extent<.01)continue;
      parts.push({a:a,b:b,start:length,end:length+extent,dx:dx,dz:dz,extent:extent});
      length+=extent;
    }
    var track={parts:parts,length:length,config:config};
    var parking=config.parking||site.convoyParking||[],end=Math.max(1,length-1.5);
    track.plans=parts.length?FLEET.map(function(spec,i){
      var park=parking[i]?point(parking[i]):null;
      return {spec:spec,park:park,stop:park?nearest(track,park):end-spec.stop};
    }):[];
    track.speed=track.plans.length?
      Math.max(...track.plans.map(function(p){return p.stop+p.spec.queue;}))/(SECONDS-2.525):0;
    TRACKS.set(site,track);
    return track;
  }
  function surface(track,distance){
    var d=Math.min(track.length,Math.max(0,distance));
    var seg=track.parts.find(function(p){return d<=p.end;})||track.parts.at(-1);
    var f=clamp((d-seg.start)/seg.extent),a=seg.a,b=seg.b;
    return {x:mix(a.x,b.x,f),y:mix(a.y,b.y,f),z:mix(a.z,b.z,f)};
  }
  function roadPose(track,distance){
    var position=surface(track,distance),near=surface(track,distance-2),ahead=surface(track,distance+2);
    var yaw=Math.atan2(ahead.x-near.x,ahead.z-near.z);
    var lane=track.config.lane??-1.55;
    return {x:position.x+Math.cos(yaw)*lane,y:position.y,z:position.z-Math.sin(yaw)*lane,yaw:yaw,
      pitch:Math.atan2(near.y-ahead.y,Math.max(.1,Math.hypot(ahead.x-near.x,ahead.z-near.z)))};
  }
  function nearest(track,p){
    var best=Infinity,dist=track.length;
    for(var section of track.parts){
      var dx=p.x-section.a.x,dz=p.z-section.a.z;
      var ratio=clamp((dx*section.dx+dz*section.dz)/(section.extent*section.extent));
      var gap=Math.hypot(dx-section.dx*ratio,dz-section.dz*ratio);
      if(gap>=best)continue;
      best=gap;dist=section.start+ratio*section.extent;
    }
    return dist;
  }
  function parkPose(track,distance,plan){
    var pose=roadPose(track,distance),point=plan.park;
    if(!point||distance<plan.stop-11.7)return pose;
    var blend=ease((distance-plan.stop+11.7)/11.7);
    var ideal=roadPose(track,plan.stop);
    return {x:pose.x+(point.x-ideal.x)*blend,y:pose.y+(point.y-ideal.y)*blend,
      z:pose.z+(point.z-ideal.z)*blend,yaw:angular(pose.yaw,point.yaw??ideal.yaw,blend),pitch:pose.pitch*(1-blend)};
  }
  function travel(time,end,maxSpeed){
    var accel=2.05,brake=3.0,cruise=end-maxSpeed*brake*.5;
    var slows=cruise/maxSpeed+accel*.5;
    if(time<accel)return {distance:maxSpeed*time*time/(2*accel),speed:maxSpeed*time/accel};
    if(time<slows)return {distance:maxSpeed*(time-accel*.5),speed:maxSpeed};
    var u=Math.min(brake,time-slows);
    return {distance:cruise+maxSpeed*(u-u*u/(2*brake)),speed:maxSpeed*(1-u/brake)};
  }
  function moveSide(p,x,z){
    return {...p,x:p.x+x*Math.cos(p.yaw)+z*Math.sin(p.yaw),
      z:p.z-x*Math.sin(p.yaw)+z*Math.cos(p.yaw)};
  }
  function fleetAt(site,state){
    if(!state||state.phase==="idle")return [];
    var track=buildTrack(site);
    if(!track.parts.length)return [];
    var t=Number.isFinite(state.approach)?state.approach*SECONDS:
      state.phase==="approach"?Math.max(0,state.age??state.phaseAge??0):SECONDS;
    var speed=track.speed;
    var clearing=state.phase==="clear";
    var leaving=clearing?Math.max(0,state.phaseAge||0):0;
    var pulse=state.pulse===true||state.phase==="incident"||state.phase==="combat";
    var sincePulse=state.phase==="incident"?state.phaseAge||0:4;
    return track.plans.flatMap(function(plan,index){
      var spec=plan.spec,journey=travel(t,plan.stop+spec.queue,speed);
      var d=journey.distance-spec.queue;
      if(d<0)return [];
      var parked=journey.speed<.04,pose=parkPose(track,d,plan);
      if(clearing&&parked){
        var rearward=Math.max(0,leaving-(1.6+(FLEET.length-1-index)*.36));
        var direction=angular(pose.yaw,pose.yaw+Math.PI,ease(leaving/1.7));
        if(rearward>0){
          var travelled=rearward*speed*1.22;
          if(d-travelled<3)return [];
          pose=parkPose(track,d-travelled,plan);direction=pose.yaw+Math.PI;
        }
        pose={...pose,yaw:direction};
        return [{...spec,pose,distance:d,speed:rearward>0?speed*1.22:0,parked:false,retreat:true}];
      }
      if(pulse&&index<2&&parked){
        var root=site.visitor||site.clearing;
        var hitAge=Math.max(0,sincePulse-.48-Math.hypot(pose.x-root.x,pose.z-root.z)*2.4/49);
        var shift=ease(hitAge/.81);
        var hop=Math.sin(Math.PI*clamp(hitAge/1.22))*(index===0?.83:.54);
        pose=moveSide(pose,shift*(index===0?-2.10:1.64),shift*(index===0?-.6:.4));
        pose={...pose,y:pose.y+hop,roll:hop*(index===0?-.25:.12),yaw:pose.yaw+shift*(index===0?-.32:.14)};
      }
      return [{...spec,pose,distance:d,speed:journey.speed,parked,retreat:false}];
    });
  }

  function cycle(time,offset,reduced){
    if(reduced)return .38;
    return .5+.5*Math.sin(time*3.5+offset);
  }
  function signalBar(e,time,seed,reduced,height,utility){
    var lens=utility?ORANGE:BLUE,other=utility?ORANGE:RED;
    var pulse=cycle(time,seed,reduced),bar=height+.095;
    e.part("bar-rail",[0,height,-.27],[1.26,.088,.243],DARK,METAL);
    e.part("bar-divider",[0,bar,-.27],[.113,.104,.21],DARK,METAL);
    for(var side of [-1,1]){
      var center=side*.39,tint=side<0?lens:other;
      var power=side<0?pulse:1-pulse;
      e.part("lamp-housing-"+side,[center,bar,-.27],[.61,.118,.23],tint,BODY);
      for(var head of [-1,1])for(var j=0;j<3;j++)
        e.part("lamp-lens-"+side+"-"+head+"-"+j,[center+(j-1)*.174,bar,-.27+head*.124],[.14,.091,.035],
          tint,{...LENS,emission:.22+power*1.38});
      if(power>.76&&!reduced)e.part("lamp-spill-"+side,[center,bar+.15,-.22],[.25,.08,.12],tint,
        {...LENS,parameter:8,emission:1.78+power*.51});
    }
  }
  function policeFinish(b,vehicle,time,reduced,distance){
    var p=vehicle.pose,van=vehicle.kind==="van",width=van?2.12:1.94,roof=van?2.28:1.80,length=van?5.2:4.6;
    b.site("visitor-sedan-trim-"+vehicle.id,"岬道夜间巡车",p.x,p.z,"反光腰线、蓝红灯条和夜间编号。",function(){
      var e=new Actors.Emitter(b,p,"");
      signalBar(e,time,van?2.7:.65+vehicle.stop*.017,reduced,roof+.10,false);
      if(distance>270)return;
      for(var side of [-1,1]){
        var edge=side*(width*.505);
        e.part("belt-"+side,[edge,.837,-.01],[.044,.27,length*.80],STRIPE,BODY);
        e.part("reflective-"+side,[edge+side*.024,.772,.2],[.020,.046,length*.68],WHITE,
          {...LENS,emission:.06});
        for(var mark=0;mark<3;mark++)
          e.part("door-check-"+side+"-"+mark,[edge+side*.028,.901,-.625+mark*.142],
            [.023,.125,.093],WHITE,{...LENS,emission:.13});
        e.part("fender-marker-"+side,[edge,.875,length*.358],[.035,.086,.116],RED,{...LENS,emission:.26});
      }
      e.part("rear-belt",[0,.891,-length*.501],[width*.86,.245,.017],STRIPE,BODY);
      for(var i=0;i<5;i++)e.part("reflector-"+i,[(i-2)*.241,.854,-length*.504],[.153,.054,.019],
        i%2?WHITE:BLUE,{...LENS,emission:.24});
    });
  }
  function utility(b,vehicle,time,reduced,distance){
    var p=vehicle.pose,low=distance>270,coat=vehicle.paint;
    b.site("visitor-engineering-vehicle","县路信号保障车",p.x,p.z,"专用三轴信号车，带伸缩观测桅、拾音盒和后置电缆仓。",function(){
      var e=new Actors.Emitter(b,p,"");
      e.part("ladder-chassis",[0,.57,0],[2.36,.30,7.70],DARK,METAL);
      e.part("lower-sill",[0,.866,-.553],[2.56,.51,6.86],coat,BODY);
      e.part("cab-nose",[0,1.46,3.36],[2.47,1.08,1.27],coat,{...BODY,pitch:-.195});
      e.part("cab-armature",[0,2.013,1.981],[2.46,1.03,1.62],coat,BODY);
      e.part("slant-screen",[0,2.183,2.831],[2.08,.78,.052],[.25,.423,.458],{...GLASS,pitch:.20});
      e.part("cab-roof",[0,2.714,2.20],[2.48,.16,1.91],coat,{...BODY,pitch:.02});
      e.part("carrier-box",[0,2.103,-1.06],[2.55,2.10,4.57],coat,BODY);
      e.part("upper-edge",[0,3.201,-1.07],[2.62,.16,4.69],[.25,.288,.246],METAL);
      e.part("top-batten",[0,3.300,-1.77],[2.08,.12,1.32],DARK,METAL);
      e.part("brush-bumper",[0,.858,4.004],[2.56,.302,.153],DARK,METAL);
      e.part("rear-rail",[0,.801,-4.04],[2.49,.267,.13],DARK,METAL);
      e.part("louver-grille",[0,1.484,4.018],[1.32,.438,.106],DARK,{...BODY,wx:.06,wy:.06});
      e.part("rear-seam",[0,1.91,-3.368],[.043,1.51,.032],DARK,METAL);
      if(!low&&!vehicle.parked&&distance<82){
        Actors.person(e,"cab-operator-",Actors.PROFILES[vehicle.driver],"drive",time,0,true,[-.58,.71,2.07]);
      }
      for(var side of [-1,1]){
        var x=side*1.31;
        for(var [j,z] of [2.54,-1.99,-3.08].entries()){
          e.part("truck-wheel-"+side+"-"+j,[x,.495,z],[.915,.357,.915],DARK,{shape:2,roll:Math.PI/2});
          var roll=vehicle.distance/.455;
          e.part("wheel-hub-"+side+"-"+j,[x+side*.193,.495,z],[.48,.066,.48],
            [.362,.397,.385],{...METAL,shape:2,roll:Math.PI/2});
          if(!low)for(var lug=0;lug<4;lug++){
            var angle=roll+lug*Math.PI/2;
            e.ball("lug-"+side+"-"+j+"-"+lug,[x+side*.225,.50+Math.cos(angle)*.142,
              z+Math.sin(angle)*.142],[.021,.036,.036],WHITE,METAL);
          }
        }
        e.part("side-glass-"+side,[side*1.238,2.192,2.204],[.047,.69,1.11],[.228,.399,.424],GLASS);
        e.part("side-stripe-"+side,[x+.007*side,1.153,-.98],[.045,.127,4.53],ORANGE,{...LENS,emission:.14});
        e.part("equipment-panel-"+side,[side*1.297,1.923,-.475],[.055,1.50,1.44],coat,{...BODY,wx:.19});
        e.part("neck-marker-"+side,[side*1.12,2.518,3.02],[.154,.086,.052],ORANGE,{...LENS,emission:.47});
        e.part("rear-tail-"+side,[side*.935,1.058,-4.112],[.255,.15,.041],RED,
          {...LENS,emission:vehicle.parked?.9:.43});
        e.part("headlamp-cover-"+side,[side*.94,1.223,4.035],[.352,.209,.11],WHITE,{...LENS,emission:1.1});
        e.light("road-beam-"+side,[side*.94,1.210,4.129],WHITE,48,{pitch:.115,emission:2.20});
        if(low)continue;
        e.beam("mirror-arm-"+side,[side*1.20,2.136,2.83],[side*1.59,2.113,3.03],.056,DARK,METAL);
        e.part("mirror-"+side,[side*1.61,2.119,3.12],[.141,.247,.147],DARK,METAL);
        for(var rung=0;rung<5;rung++)
          e.part("roof-lock-"+side+"-"+rung,[side*1.245,3.189,-2.78+rung*.854],[.11,.122,.075],WHITE,METAL);
        for(var vent=0;vent<7;vent++)e.part("intake-"+side+"-"+vent,[side*1.307,2.498,-2.492+vent*.104],
          [.025,.157,.046],DARK,METAL);
        e.part("rear-reflective-"+side,[side*.82,.698,-4.116],[.29,.079,.024],WHITE,{...LENS,emission:.25});
      }
      var mast=vehicle.parked?1.26:.34;
      e.beam("observation-mast",[0,3.337,-1.71],[0,3.337+mast,-1.71],.106,ORANGE,METAL);
      e.beam("pickup-crosspiece",[-.49,3.32+mast,-1.71],[.49,3.32+mast,-1.71],.058,WHITE,METAL);
      for(var side of [-1,1])e.part("pickup-"+side,[side*.44,3.38+mast,-1.71],[.17,.151,.199],DARK,METAL);
      if(!low){
        b.cylinder("rear-hose-spool",...e.point([.72,1.943,-3.428]),.29,.118,.29,DARK,
          {...METAL,yaw:p.yaw,pitch:Math.PI/2,solid:false});
        e.beam("rear-pull-loop",[-.70,1.65,-3.433],[-.33,1.65,-3.433],.052,WHITE,METAL);
        e.part("letter-panel",[0,2.387,-3.435],[1.91,.39,.06],DARK,METAL);
        var label=e.point([0,2.427,-3.576]);
        b.text("field-lettering","SIG-04",...label,ORANGE,.194,{yaw:p.yaw+Math.PI});
      }
      signalBar(e,time,1.74,reduced,2.774,true);
    });
  }
  function crewAt(site,state,vehicles){
    if(!state||state.phase==="approach"||state.phase==="clear")return [];
    var age=state.phaseAge??0,reacting=state.phase==="incident"&&age<2.25;
    return CREW.flatMap(function(spec,i){
      var unit=vehicles.find(function(v){return v.id===FLEET[spec.slot].id;});
      if(!unit?.parked)return [];
      var nominal=moveSide(unit.pose,spec.side*spec.offset,spec.fore);
      var authored=site.convoy?.crew?.[i];
      var target=authored?{...nominal,...point(authored)}:nominal;
      var step=state.phase==="negotiation"?ease((age-i*.42)/2.8):1;
      var beginning=moveSide(unit.pose,spec.side*(unit.w+.22),1.0);
      var pose={x:mix(beginning.x,target.x,step),y:target.y,z:mix(beginning.z,target.z,step)};
      pose.yaw=step<.96?Math.atan2(target.x-beginning.x,target.z-beginning.z):
        Math.atan2(site.clearing.x-pose.x,site.clearing.z-pose.z);
      if(reacting){
        var s=ease(age/.73),fall=s*(1-ease((age-1.42)/.55));
        pose=moveSide(pose,spec.side*.57*fall,-.51*fall);
        pose.crouch=fall*.52;
        pose.handTargets=[[-.31,1.45,.22],[.30,1.40,.27]];
      }
      return [{...spec,pose,walking:step<.99,travel:step*2.8}];
    });
  }
  function crewArt(b,entry,time,distance){
    var p=entry.pose,base=Actors.PROFILES[entry.profile];
    var profile={...base,top:entry.slot===1?[.505,.456,.31]:[.228,.351,.413],
      bottom:[.187,.233,.251],cloth:[3,1]};
    Actors.drawPerson(b,entry.id,p,profile,entry.walking?"walk":"wait",time,entry.walking?1.23:0,distance,entry.travel);
    if(distance>65)return;
    b.site(entry.id+"-kit",entry.name,p.x,p.z,"可见反光识别条和带旋钮终端。",function(){
      var e=new Actors.Emitter(b,p,"");
      var lower=.19*(p.crouch||0);
      e.part("back-reflector",[0,1.218-lower,-.128],[.285,.064,.018],WHITE,{...LENS,emission:.095});
      e.part("chest-reflector",[.096,1.285-lower,.127],[.092,.045,.021],ORANGE,{...LENS,emission:.085});
      if(entry.slot===1){
        e.part("handset",[.236,1.00-lower,.121],[.112,.155,.051],DARK,METAL);
        e.part("status",[.239,1.041-lower,.154],[.046,.022,.015],BLUE,{...LENS,emission:.49});
        e.beam("lanyard",[.184,1.28-lower,.093],[.218,1.063-lower,.14],.023,DARK,METAL);
      }
    });
  }
  function eyePosition(eye){
    return Array.isArray(eye)||ArrayBuffer.isView(eye)?{x:eye[0],y:eye[1],z:eye[2]}:eye;
  }
  function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);}
  function hazards(site,state){
    return fleetAt(site,state).map(function(v){return {id:v.id,pose:v.pose,halfWidth:v.w,halfLength:v.l};});
  }
  function draw(b,site,state,eye){
    var audio=[],live=fleetAt(site,state),people=crewAt(site,state,live),visiblePeople=0,visibleVehicles=0;
    var camera=eyePosition(eye),time=state?.age||0,quiet=state?.reducedMotion===true;
    for(var vehicle of live){
      var pose=vehicle.pose,d=distance(camera,pose);
      if(d<1020){
        if(vehicle.kind==="truck")utility(b,vehicle,time,quiet,d);
        else{
          var open=vehicle.parked&&state.phase==="negotiation"?ease((state.phaseAge||0)/.32)*
            (1-ease(((state.phaseAge||0)-1.6)/.66))*.86:0;
          Actors.drawVehicle(b,vehicle.id,pose,{type:vehicle.kind,paint:vehicle.paint,speed:vehicle.speed,
            driver:vehicle.driver,hideDriver:vehicle.parked,doorAngle:open,braking:vehicle.parked||vehicle.speed<3,
            wheelTravel:vehicle.distance,passengers:[]},time,d);
          policeFinish(b,vehicle,time,quiet,d);
        }
        visibleVehicles++;
      }
      if(d<225){
        var running=vehicle.speed>.15||vehicle.id==="visitor-convoy-utility";
        if(running)audio.push({id:vehicle.id+"-motor",kind:vehicle.kind==="truck"?"truck":"car",x:pose.x,
          y:pose.y+1.05,z:pose.z,gain:vehicle.speed>.15?.54:.20,
          pitch:.72+vehicle.speed*.057,radius:vehicle.kind==="truck"?207:119});
        if(vehicle.id==="visitor-convoy-lead"&&state.phase==="approach"&&time>4&&time%13<1.05)
          audio.push({id:"visitor-convoy-distant-chirp",kind:"siren",x:pose.x,y:pose.y+1.65,z:pose.z,
            gain:.16,pitch:.85,radius:205});
      }
    }
    for(var entry of people){
      var gap=distance(camera,entry.pose);
      if(gap<210){crewArt(b,entry,time,gap);visiblePeople++;}
      if(entry.slot===1&&gap<48&&time%8<1.2)audio.push({id:"visitor-convoy-radio",kind:"radio",x:entry.pose.x,
        y:entry.pose.y+1.36,z:entry.pose.z,gain:.31,radius:42,pitch:.91});
    }
    return {audio:audio,people:people.length,vehicles:live.length,visiblePeople:visiblePeople,visibleVehicles:visibleVehicles};
  }
  return Object.freeze({draw:draw,hazards:hazards});
});
