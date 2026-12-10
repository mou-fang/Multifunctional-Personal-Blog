/* Waterfront neighbours pause to watch the northern sky. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleAuroraWatch=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";
  var HOST="aurora-watch-mai";
  var PROFILES=[
    {...Actors.PROFILES[19],top:[.414,.353,.516],bottom:[.247,.285,.315],sleeves:true,watch:true},
    {...Actors.PROFILES[4],top:[.650,.544,.386],bottom:[.262,.306,.294],sleeves:true},
    {...Actors.PROFILES[10],top:[.292,.450,.416],bottom:[.270,.306,.380]},
    {...Actors.PROFILES[7],top:[.556,.480,.357],bottom:[.347,.332,.306],worn:true}
  ];
  var MISSION={
    targets:[{id:HOST,actorId:HOST,kind:"person",speaker:"麦青",label:"和栏边的麦青交谈",entry:"aurora-waterfront",
      reach:1.85,requiresSight:true,locate:function(context){return context.auroraHost||null;}}],
    nodes:{
      "aurora-waterfront":{text:"我刚给家里发了张照片。我妈说天没看清，让我把窗帘拉开重拍。你看，整条江都没挂帘子。",
        choices:[{id:"aurora-mother",label:"那你怎么回的？",next:"aurora-mother-reply"},
          {id:"aurora-frame",label:"这儿怎么取景？",next:"aurora-frame-reply"},{id:"close",label:"我也看会儿"}]},
      "aurora-mother-reply":{text:"我让她在家下楼看看。她已经把拖鞋换成球鞋了，说看不着就跑过来。",
        choices:[{id:"close",label:"那给她留个位"}]},
      "aurora-frame-reply":{text:"往北，把栏杆压到画面最底下。别急着把屏幕照得跟白天似的，等绿光自己折回来。",
        choices:[{id:"close",label:"我等下一道光"}]}
    }
  };
  var METAL={material:21,solid:false},DARK=[.112,.132,.145],GLASS=[.136,.198,.223];

  function smooth(from,to,value){
    var t=Math.max(0,Math.min(1,(value-from)/(to-from)));
    return t*t*(3-2*t);
  }
  function blend(a,b,t){return a+(b-a)*t;}
  function facing(a,b){return Math.atan2(b[0]-a[0],b[2]-a[2]);}
  function rotate(a,b,t){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;}
  function distance(camera,p){return Math.hypot(camera[0]-p.x,camera[1]-p.y,camera[2]-p.z);}
  function route(points){
    var length=0,sections=[];
    for(var i=1;i<points.length;i++){
      var a=points[i-1],b=points[i],span=Math.hypot(b[0]-a[0],b[2]-a[2]);
      if(span<.001)continue;
      sections.push({a:a,b:b,span:span,start:length,yaw:facing(a,b)});
      length+=span;
    }
    return {sections:sections,length:length};
  }
  function routePose(path,progress){
    var s=path.sections.find(function(s){return progress<s.start+s.span;})||path.sections.at(-1);
    var t=Math.max(0,Math.min(1,(progress-s.start)/s.span));
    return {x:blend(s.a[0],s.b[0],t),y:blend(s.a[1],s.b[1],t),z:blend(s.a[2],s.b[2],t),yaw:s.yaw};
  }

  function lookPose(actor,pose,phase,period){
    pose.lookYaw=Math.sin(phase*.73+actor.index)*.16;
    pose.lookPitch=-.22-Math.sin(phase*.67+actor.index*1.8)*.10;
    var point=smooth(2.1,2.72,phase)*(1-smooth(period*.55,period*.62,phase));
    if(point<.005)return;
    var s=actor.profile.height/1.77;
    pose.handTargets=[null,[blend(.201,.245,point)*s,blend(.862,1.54,point)*s,
      blend(.060,.50,point)*s]];
  }
  function photoPose(actor,pose,phase,period){
    var role=actor.role,portrait=actor.spec.orientation==="portrait";
    var raise=smooth(1.10,2.02,phase)*(1-smooth(period*.65,period*.74,phase));
    var lower=smooth(.39,1.06,phase)*(1-smooth(period*.85,period-.2,phase));
    var s=actor.profile.height/1.77,sway=Math.sin(phase*2.35+actor.index)*.008;
    var x=(portrait?.095:.012)+sway,y=blend(1.045,1.494+(portrait?.027:0),raise);
    var forward=blend(.24,.447,raise),pitch=blend(.30,-.37,raise);
    var edge=role==="camera"?.073:portrait?.034:.076;
    pose.lookYaw=blend(portrait?.17:0,Math.sin(phase*.59+actor.index)*.11,raise);
    pose.lookPitch=blend(.15,-.34,raise);
    if(lower<.005)return null;
    pose.handTargets=[
      [blend(-.20,x-edge,lower)*s,blend(.862,y-(portrait?.052:.021),lower)*s,blend(.060,forward-.012,lower)*s],
      [blend(.20,x+edge,lower)*s,blend(.862,y-(portrait?.026:.017),lower)*s,blend(.060,forward-.020,lower)*s]
    ];
    return {point:[x*s,y*s,forward*s],pitch:pitch,portrait:portrait,scale:s,show:lower>.42};
  }
  function drawDevice(b,actor,device,time){
    var p=actor.pose,s=device.scale;
    b.site("aurora-camera-"+actor.id,"拍极光的相机",p.x,p.z,"抬起取景、拍摄和回看极光的器材。",function(){
      var hand=new Actors.Emitter(b,{x:0,y:p.y,z:0,yaw:p.yaw},"");
      var centre=hand.point(device.point);
      var e=new Actors.Emitter(b,{x:0,y:centre[1],z:0,yaw:p.yaw,pitch:device.pitch},"");
      var worldPoint=e.point.bind(e);
      e.point=function(local){
        var q=worldPoint(local);
        return [q[0]+centre[0],q[1],q[2]+centre[2]];
      };
      var realCamera=actor.role==="camera";
      var wide=(realCamera?.173:device.portrait?.075:.157)*s;
      var tall=(realCamera?.100:device.portrait?.152:.078)*s;
      var depth=(realCamera?.060:.027)*s;
      var color=realCamera?[.27,.246,.208]:actor.index%2===0?[.322,.257,.536]:[.218,.419,.350];
      e.part("case",[0,0,0],[wide,tall,depth],color,METAL);
      e.part("screen-bezel",[0,0,-depth*.48],[wide*.92,tall*.90,.006*s],DARK,METAL);
      var flash=time-actor.shotAt<.12;
      e.part("screen",[0,0,-depth*.62],[wide*.84,tall*.81,.004*s],flash?[.42,.68,.67]:[.14,.34,.31],
        {material:6,emission:flash?.74:.22,solid:false});
      e.part("display-horizon",[0,-tall*.12,-depth*.72],[wide*.66,.003*s,.004*s],[.29,.61,.50],
        {material:6,emission:.30,solid:false});
      if(realCamera){
        e.part("lens-outer",[0,.003*s,.046*s],[.082*s,.044*s,.081*s],DARK,{...METAL,shape:2,pitch:Math.PI/2});
        e.part("lens-glass",[0,.003*s,.071*s],[.057*s,.007*s,.056*s],GLASS,{...METAL,shape:2,pitch:Math.PI/2});
        e.part("shutter",[wide*.30,tall*.50,0],[.024*s,.012*s,.029*s],[.48,.46,.40],METAL);
      }else{
        var cameraX=-wide*.35,cameraY=tall*.29;
        e.part("lens-island",[cameraX,cameraY,depth*.51],[.025*s,.024*s,.006*s],DARK,METAL);
        for(var i=0;i<2;i++)e.ball("lens-"+i,[cameraX+(.014*s)*i,cameraY,depth*.68],
          [.005*s,.005*s,.002*s],GLASS,METAL);
      }
    });
  }

  function create(site){
    var active=false;
    var people=site.people.map(function(spec,index){
      var path=route(spec.route),role=spec.role||"photo";
      return {spec:spec,path:path,role:role,index:index,id:role==="host"?HOST:site.id+"-guest-"+index,
        profile:Actors.PROFILES[spec.profile]||PROFILES[index%PROFILES.length],
        heading:spec.yaw??site.viewYaw??Math.PI,pose:routePose(path,0),progress:0,depart:Infinity,
        speed:0,travel:0,rest:0,shotAt:-Infinity,shots:0,aim:0};
    });
    var speaker=people.find(function(actor){return actor.role==="host";});

    function update(dt,time,weather){
      var aurora=weather?.aurora||0;
      var next=aurora>(active?.20:.33);
      if(active!==next){
        active=next;
        for(var actor of people){
          var delay=active?(actor.spec.delay??actor.index*1.22):(people.length-1-actor.index)*.76;
          actor.depart=time+delay;
        }
      }
      for(var actor of people){
        var previous=actor.progress,goal=active?actor.path.length:0;
        if(time>=actor.depart){
          var remaining=goal-previous,step=dt*(actor.spec.speed??(1.18+(actor.index%3)*.11));
          actor.progress+=Math.sign(remaining)*Math.min(Math.abs(remaining),step);
        }
        var moved=Math.abs(actor.progress-previous),atRail=actor.path.length-actor.progress<.00001;
        actor.speed=dt>0?moved/dt:0;
        actor.travel+=moved;
        var pose=routePose(actor.path,actor.progress);
        if(atRail)pose.yaw=actor.heading;
        else if(!active)pose.yaw+=Math.PI;
        pose.yaw=rotate(actor.pose.yaw,pose.yaw,1-Math.exp(-dt*5.9));
        actor.pose=pose;

        if(!atRail||(!active&&time>=actor.depart)){
          actor.rest=0;
          actor.aim=0;
          continue;
        }
        actor.rest+=dt;
        var period=watchPeriod(actor);
        var phase=(actor.rest+actor.index*.35)%period;
        if(actor.role!=="look"&&phase>=period*.49&&phase<period*.64&&time-actor.shotAt>period*.64){
          actor.shotAt=time;
          actor.shots++;
        }
        actor.aim=actor.role!=="look"&&phase>=2.02&&phase<period*.67?1:0;
      }
    }

    function host(){
      if(!active||!speaker||speaker.rest<=.25)return null;
      var p=speaker.pose;
      return {x:p.x,y:p.y+speaker.profile.height*.79,z:p.z};
    }
    function draw(builder,{camera,inView,time}){
      var visiblePeople=0,events=[],audio=[],watching=0,photographing=0,approaching=0,shots=0;
      for(var actor of people){
        var p=actor.pose,range=distance(camera,p),moving=actor.speed>.025;
        if(moving)approaching++;
        if(actor.rest>0)watching++;
        photographing+=actor.aim;
        shots+=actor.shots;
        if(!inView(p,1.75,138))continue;

        var pose={...p,name:actor.spec.name};
        var device=null;
        if(actor.rest>.1){
          var period=watchPeriod(actor),phase=(actor.rest+actor.index*.35)%period;
          if(actor.role==="look")lookPose(actor,pose,phase,period);
          else device=photoPose(actor,pose,phase,period);
        }
        Actors.drawPerson(builder,actor.id,pose,actor.profile,moving?"walk":"wait",time,actor.speed,range,actor.travel);
        if(device?.show&&range<35)drawDevice(builder,actor,device,time);
        if(actor.role==="camera"&&time-actor.shotAt<.14&&range<22)audio.push({
          id:actor.id+"-shutter",kind:"vote-tap",event:actor.shots,oneShot:true,x:p.x,y:p.y+1.44,z:p.z,
          gain:.25,pitch:1.27,radius:12
        });
        visiblePeople++;
      }
      if((active||approaching||watching)&&distance(camera,site)<88){
        var phase=!active?"disperse":photographing>0?"photograph":watching>0?"watch":"arriving";
        var label={disperse:"极光变淡，栏边的街坊慢慢走开",photograph:"北天极光 · 街坊停在江边拍照",
          watch:"北天极光 · 江边有人抬头看天",arriving:"北天极光 · 街坊往江边走"}[phase];
        events.push({id:site.id,kind:"street-life",phase:phase,label:label,x:site.x,y:site.y,z:site.z,range:30,
          watching:watching,photographing:photographing,approaching:approaching,shots:shots});
      }
      return {events:events,audio:audio,visiblePeople:visiblePeople,people:people.length};
    }
    return Object.freeze({update:update,draw:draw,host:host});
  }
  function watchPeriod(actor){
    return (actor.role==="host"?13.3:actor.role==="camera"?10.5:8.2)+actor.index*.73;
  }
  return Object.freeze({MISSION:MISSION,create:create});
});
