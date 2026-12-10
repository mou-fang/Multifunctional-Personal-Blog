/* Neighbours make a take-a-number queue for the coolest seat under the eaves. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleHeatLife=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";
  var ID="cotton-alley-heat",HOST="cotton-alley-wind-tickets",TAU=Math.PI*2;
  var PAPER=[.867,.800,.598],INK=[.208,.221,.176],STRIPE=[.563,.239,.162];
  var JADE=[.282,.446,.411],CREAM=[.792,.779,.652],WIRE=[.461,.505,.458],RUBBER=[.178,.194,.183];
  var METAL={material:21,solid:false},ENAMEL={material:22,wx:.13,wy:.18,solid:false};
  var CARD={material:24,wx:.14,wy:.19,solid:false};
  var HOST_PROFILE={...Actors.PROFILES[21],top:[.653,.624,.471],bottom:[.234,.297,.274],
    cloth:[3,1],longHair:false};
  var VISITOR_PROFILES=[
    {...Actors.PROFILES[7],top:[.552,.584,.497],bottom:[.311,.342,.293],worn:true,cloth:[1,3]},
    {...Actors.PROFILES[20],hat:[.711,.651,.461],top:[.673,.412,.247],bottom:[.218,.306,.294],bag:false,cloth:[1,1]},
    {...Actors.PROFILES[19],top:[.331,.536,.581],bottom:[.323,.340,.356],cloth:[3,2]}
  ];
  var MISSION={targets:[{id:HOST,actorId:HOST,kind:"person",speaker:"许婶",label:"和檐下的许婶交谈",
    entry:"heat-ticket-window",reach:1.72,requiresSight:true,locate:function(context){return context.heatHost||null;}}],nodes:{
    "heat-ticket-window":{text:"领风先取号。那把椅子是头等座，椅子背后算站票。扇头转到你这儿，就轮到你了。",
      choices:[{id:"heat-ticket",label:"给我取张风票",next:"heat-ticket-number"},
        {id:"heat-shadow",label:"可以让我影子先排队吗？",next:"heat-ticket-shadow"},{id:"close",label:"先在檐下歇会儿"}]},
    "heat-ticket-number":{text:"二十七号。票拿牢，上一位没夹住，连人带号一块儿上前追了。",
      choices:[{id:"close",label:"我拿好了"}]},
    "heat-ticket-shadow":{text:"让它去吧。扇一开，它是这里唯一一个头发不会乱的人。",
      choices:[{id:"close",label:"我替它谢谢你"}]}
  }};

  function clamp(t){return Math.max(0,Math.min(1,t));}
  function point(p){return {x:p[0],y:p[1],z:p[2]};}
  function range(camera,p){return Math.hypot(camera[0]-p.x,camera[1]-p.y,camera[2]-p.z);}
  function heading(a,b){return Math.atan2(b[0]-a[0],b[2]-a[2]);}
  function turn(a,b,t){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*t;}
  function compileRoute(points){
    var length=0,segments=[];
    for(var i=1;i<points.length;i++){
      var a=points[i-1],b=points[i],delta=b.map(function(n,k){return n-a[k];});
      var width=Math.hypot(delta[0],delta[2]);
      if(width>.001){segments.push({a:a,delta:delta,start:length,length:width,yaw:heading(a,b)});length+=width;}
    }
    return {segments:segments,length:length};
  }
  function routePose(path,distance){
    var segment=path.segments.find(function(s){return distance<s.start+s.length;})||path.segments.at(-1);
    var t=clamp((distance-segment.start)/segment.length);
    return {...point(segment.a.map(function(n,i){return n+segment.delta[i]*t;})),yaw:segment.yaw};
  }
  function restFacing(spec,fan){
    var seat=spec.route.at(-1);
    return spec.yaw??heading(seat,[fan.x,fan.y,fan.z]);
  }

  function fanHead(b,pose,angle,speed,time){
    var e=new Actors.Emitter(b,pose,""),y=1.23,bladeWidth=.34;
    function disk(id,p,r,depth,tint){
      b.cylinder(id,...e.point(p),r,depth,r,tint,{...ENAMEL,yaw:pose.yaw,pitch:Math.PI/2});
    }
    function cage(id,r,z,n,width){
      var points=Array.from({length:n},function(_,i){
        var a=i*TAU/n;
        return e.point([r*Math.cos(a),y+r*Math.sin(a),z]);
      });
      b.ring(id,points,width,WIRE,METAL);
      return points;
    }
    disk("motor-case",[0,y,-.14],.121,.186,JADE);
    disk("vented-endcap",[0,y,-.245],.090,.030,RUBBER);
    disk("drive-hub",[0,y,.024],.049,.147,WIRE);
    var rear=cage("rolled-back-edge",.37,-.065,20,.017);
    for(var i=0;i<rear.length;i+=4)b.beam("rear-brace-"+i,rear[i],e.point([0,y,-.113]),.013,WIRE,METAL);
    for(var i=0;i<3;i++){
      var a=angle+i*TAU/3,c=Math.cos(a),s=Math.sin(a);
      var piece=[[.039,-.025],[.140,-.067],[bladeWidth,-.046],[.318,.074],[.215,.118],[.063,.038]];
      var points=piece.map(function(p){return e.point([p[0]*c-p[1]*s,y+p[0]*s+p[1]*c,.015+p[1]*.29]);});
      for(var j=1;j<piece.length-1;j++)b.triangle("enamel-blade-"+i+"-"+j,[points[0],points[j],points[j+1]],
        i===1?[.734,.747,.644]:CREAM,ENAMEL);
    }
    var rim=cage("rolled-front-edge",.373,.108,20,.023),hub=e.point([0,y,.181]);
    cage("wire-hoop",.228,.149,12,.010);
    for(var i=0;i<rim.length;i++)b.beam("radial-wire-"+i,rim[i],hub,.007,i%4===0?CREAM:WIRE,METAL);
    disk("centre-set-screw",[0,y,.178],.057,.038,JADE);
    disk("centre-badge",[0,y,.199],.037,.009,CREAM);
    for(var i=0;i<2;i++){
      var x=.19+i*.072,tail=x+.024*Math.sin(time*10.2+i)*speed;
      var tip=.359*speed,z=.13;
      e.beam("paper-test-strip-base-"+i,[x,y-.285,z],[x+.007,y-.374+speed*.026,z+.32*tip],.026,PAPER,CARD);
      e.beam("paper-test-strip-tail-"+i,[x+.007,y-.374+speed*.026,z+.32*tip],
        [tail,y-.481+.108*speed,z+tip],.026,PAPER,CARD);
    }
  }
  function drawFan(b,site,state,time,distance){
    b.site(ID+"-stand-fan","棉织巷摇头风扇",site.fan.x,site.fan.z,"旧风扇护网上拴着两条用来试风的票纸。",function(){
      var fan=site.fan,pose={x:0,y:fan.y,z:0,yaw:fan.yaw},e=new Actors.Emitter(b,pose,"");
      b.cylinder("rubber-foot",0,fan.y+.023,0,.278,.046,.251,RUBBER,METAL);
      b.cylinder("enameled-foot",0,fan.y+.066,0,.252,.064,.224,JADE,ENAMEL);
      b.cylinder("painted-pedestal",0,fan.y+.57,-.030,.052,.970,.052,JADE,ENAMEL);
      b.cylinder("slip-collar",0,fan.y+.823,-.030,.077,.143,.077,WIRE,METAL);
      e.beam("raked-neck",[0,.878,-.03],[0,1.164,-.08],.091,JADE,METAL);
      e.part("speed-well",[.008,.139,.052],[.16,.139,.124],JADE,{...ENAMEL,pitch:-.31});
      for(var i=0;i<3;i++)e.part("speed-button-"+i,[(i-1)*.043,.195,.068],[.028,.018,.043],
        i===2?STRIPE:CREAM,{...ENAMEL,pitch:-.31});
      e.ball("pilot-lamp",[.052,.168,.111],[.013,.015,.012],state.fanSpeed>.08?[.639,.226,.142]:RUBBER,
        {material:6,emission:state.fanSpeed>.08?.54:0,solid:false});
      var headYaw=fan.yaw+Math.sin(state.fanTurn*.046)*state.fanSpeed*.42;
      if(distance<36)fanHead(b,{...pose,yaw:headYaw},state.fanTurn,state.fanSpeed,time);
      else b.cylinder("fan-guard-lod",0,fan.y+1.23,0,.373,.28,.373,JADE,{...METAL,yaw:headYaw,pitch:Math.PI/2});
    });
  }
  function drawStool(b,actor){
    var p=point(actor.spec.route.at(-1)),yaw=actor.restYaw;
    b.site(ID+"-cool-seat-"+actor.index,"掉漆的头等座",p.x,p.z,"风口前留着一把褪色的红凳。",function(){
      var e=new Actors.Emitter(b,{x:0,y:p.y,z:0,yaw:yaw},"");
      e.part("pressed-cap",[0,.488,-.021],[.442,.058,.398],[.615,.247,.181],{...ENAMEL,shape:2});
      e.part("nonslip-seat",[0,.520,-.019],[.337,.009,.298],[.422,.210,.174],{...ENAMEL,shape:2});
      for(var side of [-1,1]){
        for(var end of [-1,1])e.beam("splayed-leg-"+side+"-"+end,
          [side*.205,.018,end*.176],[side*.151,.474,end*.135],.038,[.683,.486,.343],METAL);
        e.beam("side-brace-"+side,[side*.18,.247,-.153],[side*.18,.247,.153],.025,[.498,.364,.272],METAL);
      }
      e.beam("back-brace",[-.183,.221,-.154],[.183,.221,-.154],.025,[.498,.364,.272],METAL);
    });
  }

  function ticket(e,id,p){
    e.part(id,p,[.105,.144,.009],PAPER,{...CARD,roll:-.18,pitch:.19});
    e.part(id+"-red-margin",[p[0]-.031,p[1]+.006,p[2]+.007],[.009,.109,.004],STRIPE,CARD);
    for(var i=0;i<2;i++)e.part(id+"-ink-"+i,[p[0]+.015,p[1]-.018+i*.033,p[2]+.009],[.047,.008,.005],INK,CARD);
  }
  function handheldFan(e,p,beat){
    var angle=.25+Math.sin(beat)*.67;
    function at(x,y,z){return [p[0]+x*Math.cos(angle)+y*Math.sin(angle),p[1]-x*Math.sin(angle)+y*Math.cos(angle),p[2]+z];}
    var pivot=at(0,.039,.022);
    e.beam("bamboo-handle",at(0,-.054,.021),pivot,.024,[.442,.312,.189],METAL);
    for(var i=0;i<6;i++){
      var a=-1.01+i*.335,b=a+.335;
      var left=at(Math.sin(a)*.218,.043+Math.cos(a)*.218,.013);
      var right=at(Math.sin(b)*.218,.043+Math.cos(b)*.218,.013);
      e.b.triangle("folded-paper-"+i,[e.point(pivot),e.point(left),e.point(right)],i%2?PAPER:[.713,.652,.463],CARD);
      e.beam("bamboo-rib-"+i,pivot,left,.009,[.442,.312,.189],METAL);
    }
  }
  function foldedFan(e,p){
    e.part("closed-fan-paper",[p[0],p[1]+.062,p[2]+.018],[.050,.203,.030],PAPER,{...CARD,roll:-.35});
    e.beam("closed-fan-handle",[p[0]-.012,p[1]-.035,p[2]],[p[0]+.067,p[1]+.151,p[2]],.021,
      [.442,.312,.189],METAL);
  }
  function bottle(e,p){
    e.part("reused-water-bottle",p,[.074,.166,.074],[.363,.580,.595],{shape:2,material:21});
    e.part("bottle-cap",[p[0],p[1]+.096,p[2]],[.041,.028,.042],CREAM,{shape:2,material:21});
    e.part("bottle-label",[p[0],p[1]-.018,p[2]],[.079,.045,.079],[.624,.738,.676],{shape:2,material:13});
  }
  function drawActor(b,actor,camera,time){
    var p=actor.pose,distance=range(camera,p),profile=actor.profile,
      mode=actor.speed>.025?"walk":actor.seat>.001?"sit":"wait";
    var pose={...p,name:actor.spec.name,seatBlend:actor.seat};
    var beat=time*6.65+actor.index*1.1,item=actor.role,hand=null;
    var resting=actor.waiting||actor.seat>.001;
    if(resting){
      var lower=actor.seat*.31;
      if(item==="fan")hand=[.271,1.133-lower+Math.sin(beat)*.045,.391+Math.cos(beat)*.059];
      else if(item==="bottle"){
        var sip=Math.pow(Math.max(0,Math.sin(time*.72+actor.index)),4);
        hand=[.230-sip*.106,1.037-lower+sip*.478,.342];
        pose.lookYaw=Math.sin(time*.51)*.39;
      }else{
        var glance=Math.pow(Math.max(0,Math.sin(time*1.09+actor.index)),2);
        hand=[.255,1.065+glance*.252,.356];
        pose.inspect=.136*glance;
      }
    }else if(item!=="ticket")hand=[.25,.844,.251+Math.sin(actor.travel*4.11)*.041];
    if(hand)pose.handTargets=[null,hand];
    Actors.drawPerson(b,ID+"-visitor-"+actor.index,pose,profile,mode,time,actor.speed,distance,actor.travel);
    if(hand&&distance<31)b.site(ID+"-visitor-prop-"+actor.index,"街坊随身用品",p.x,p.z,"蒲扇、水壶和排队的小纸签。",function(){
      var e=new Actors.Emitter(b,{...p,x:0,z:0},""),prop=[hand[0],hand[1]+.030,hand[2]+.036];
      if(item==="fan"&&resting)handheldFan(e,prop,beat);
      else if(item==="fan")foldedFan(e,prop);
      else if(item==="bottle")bottle(e,[prop[0],prop[1]+.045,prop[2]]);
      else ticket(e,"waiting-ticket",[prop[0],prop[1]+.054,prop[2]]);
    });
  }
  function drawHost(b,host,camera,time,active){
    var handling=active?.5+.5*Math.sin(time*1.64):0,
      hand=[-.257,1.041+.101*handling,.317+.028*handling];
    var pose={...host,name:"许婶",handTargets:[hand,null]},distance=range(camera,host);
    Actors.drawPerson(b,HOST,pose,HOST_PROFILE,active?"talk":"wait",time,0,distance,0);
    if(distance<34)b.site(ID+"-host-tickets","许婶的风票",host.x,host.z,"一叠撕好的纸条压在拇指下。",function(){
      var e=new Actors.Emitter(b,{...host,x:0,z:0},"");
      ticket(e,"ticket-stack",[hand[0],hand[1]+.036,hand[2]+.028]);
      e.part("manual-clip",[hand[0]+.014,hand[1]+.108,hand[2]+.039],[.027,.023,.017],RUBBER,METAL);
    });
  }

  function create(site){
    var state={active:false,fanSpeed:0,fanTurn:0};
    var actors=site.people.map(function(spec,index){
      var path=compileRoute(spec.route);
      return {spec:spec,index:index,path:path,pose:routePose(path,0),progress:0,speed:0,travel:0,depart:Infinity,
        waiting:false,seat:0,restYaw:restFacing(spec,site.fan),profile:VISITOR_PROFILES[index%3],
        pace:spec.pace??[1.12,1.21,1.14][index%3],role:spec.role??["fan","bottle","ticket"][index%3]};
    });

    function update(dt,time,climate,observer,ground){
      var heat=climate?.heat||0,active=heat>(state.active?.22:.37);
      if(active!==state.active){
        state.active=active;
        for(var actor of actors){
          var offset=active?(actor.spec.delay??actor.index*1.66):(actors.length-1-actor.index)*1.45;
          actor.depart=time+offset;
        }
      }
      state.fanSpeed+=(Number(active)-state.fanSpeed)*Math.min(1,dt*(active?1.14:.65));
      state.fanTurn=(state.fanTurn+dt*state.fanSpeed*18.4)%(TAU*1000);
      var observerNearby=observer&&Math.hypot(observer.x-site.fan.x,observer.z-site.fan.z)<70;
      for(var actor of actors){
        var canMove=time>=actor.depart&&(state.active||actor.seat<.02),goal=active?actor.path.length:0;
        var previous=actor.progress;
        if(canMove){
          var left=goal-previous;
          actor.progress+=Math.sign(left)*Math.min(Math.abs(left),dt*actor.pace);
        }
        var distance=Math.abs(actor.progress-previous);
        actor.speed=dt>0?distance/dt:0;
        actor.travel+=distance;
        actor.waiting=actor.progress>=actor.path.length-.00001;
        var seated=actor.spec.seat&&actor.waiting&&(active||time<actor.depart);
        actor.seat=clamp(actor.seat+dt*(seated?1.77:-1.92));
        var pose=routePose(actor.path,actor.progress);
        if(actor.waiting)pose.yaw=actor.restYaw;
        else if(!active&&actor.progress>0)pose.yaw+=Math.PI;
        if(observerNearby&&ground){
          var floor=ground(pose.x,pose.z,pose.y+.34);
          if(Number.isFinite(floor)&&Math.abs(floor-pose.y)<.12)pose.y=floor;
        }
        pose.yaw=turn(actor.pose.yaw,pose.yaw,Math.min(1,dt*6.8));
        actor.pose=pose;
      }
    }

    function status(){
      return {active:state.active,walking:actors.filter(function(actor){return actor.speed>.025;}).length,
        waiting:actors.filter(function(actor){return actor.waiting;}).length,fanSpeed:state.fanSpeed};
    }
    function host(){
      return state.active?{x:site.host.x,y:site.host.y+1.36,z:site.host.z}:null;
    }
    function draw(b,{camera,inView,time}){
      var audio=[],events=[],visiblePeople=0;
      var s=status(),fan=site.fan;
      if(inView(fan,4,112)){
        drawFan(b,site,state,time,range(camera,fan));
        for(var actor of actors)if(actor.spec.seat)drawStool(b,actor);
      }
      if(inView(site.host,1.85,88)){
        drawHost(b,site.host,camera,time,state.active);
        visiblePeople++;
      }
      for(var actor of actors){
        if(!inView(actor.pose,2.05,102))continue;
        drawActor(b,actor,camera,time);
        visiblePeople++;
        if(actor.speed>.16&&range(camera,actor.pose)<27)audio.push({id:ID+"-steps-"+actor.index,kind:"footsteps",
          x:actor.pose.x,y:actor.pose.y+.54,z:actor.pose.z,radius:11,gain:.19,pitch:.94+actor.index*.07,
          oneShot:true,event:Math.floor(Actors.gaitPhase("walk",actor.profile,actor.travel,time)/Math.PI)});
      }
      if(s.fanSpeed>.055&&range(camera,fan)<18)audio.push({id:ID+"-pedestal-fan",kind:"machinery",x:fan.x,y:fan.y+1.23,z:fan.z,
        radius:12,gain:s.fanSpeed*.22,pitch:.68+.25*s.fanSpeed});
      if((s.active||s.walking||s.waiting)&&range(camera,fan)<48){
        var phase=!s.active?"cooling":s.waiting===actors.length?"waiting":s.walking?"approach":"opening";
        var label={cooling:"热气散了，街坊从檐下各自回去",waiting:"棉织巷 · 街坊给摇头风扇排号",
          approach:"棉织巷 · 街坊走到檐下乘凉",opening:"棉织巷 · 许婶摆出风票"}[phase];
        events.push({id:ID,kind:"street-life",phase:phase,label:label,x:fan.x,y:fan.y+.70,z:fan.z,range:23,...s});
      }
      return {events:events,audio:audio,visiblePeople:visiblePeople,people:actors.length+1};
    }
    return Object.freeze({update:update,draw:draw,host:host});
  }
  return Object.freeze({ID:ID,MISSION:MISSION,create:create});
});
