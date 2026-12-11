/* Civic swarm warning, roadside response and the walkable relief gallery. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(
    node?require("./city-shuttle-actors"):root.CityShuttleActors,
    node?require("./city-shuttle-swarm-sites"):root.CityShuttleSwarmSites,
    node?require("./city-shuttle-swarm-gallery"):root.CityShuttleSwarmGallery,
    node?require("./city-shuttle-swarm-creatures"):root.CityShuttleSwarmCreatures);
  if(node)module.exports=api;
  if(root)root.CityShuttleSwarm=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors,Sites,Gallery,Mesh){
  "use strict";
  var ID="swarm-relief-crew",WARDEN="swarm-rally-warden",RELAY="swarm-relay",
    FLOW="swarm-flow",SIGNAL="swarm-signal",MONITOR="swarm-monitor";
  var SITE=Sites.SITE,CLOSE={id:"close",label:"结束对话"},PI=Math.PI;
  var DIRECT=Object.freeze({[RELAY]:"swarm-link-relay",[FLOW]:"swarm-return-flow",[SIGNAL]:"swarm-start-signal"});
  var PHASE_LABELS={warning:"体育场南街 · 地表震动",surface:"体育场南街 · 虫群出土",
    withdraw:"虫群正在退回裂隙",clear:"体育场南街恢复通行"};
  var WARDEN_PROFILE={...Actors.PROFILES[16],top:[.181,.370,.379],bottom:[.195,.235,.263],
    longHair:false,reflective:true,hat:[.80,.79,.63],bag:false};
  var GUIDE_PROFILE={...Actors.PROFILES[6],top:[.741,.568,.294],bottom:[.255,.32,.326],
    hat:[.83,.79,.61],reflective:true};
  function mark(x,y,z){return {x:SITE.x+x,y:SITE.y+y,z:SITE.z+z};}
  function world2(p,y=0){return mark(p[0],y,p[1]);}
  function galleryPoint(id){return mark(...Gallery.MARKS[id]);}
  function limit(t){return Math.min(1,Math.max(0,t));}
  function approach(a,b,amount){return a+(b-a)*amount;}
  function dist(a,b){return Math.hypot(a.x-b.x,a.z-b.z);}
  function rise(t){return t*t*(3-2*t);}
  var order=["enlist","relay","flow","signal","done"];
  var taskTargets=[WARDEN,RELAY,FLOW,SIGNAL,null];
  var instructions=[
    "到体育场南街黄色遮棚下询问地勤沈芮。也可先进入防护廊，使用里面的观察台。",
    "从黄色遮棚走进防护廊，穿过等候间，到左侧第一组隔离继电器前按 E。",
    "沿蓝色灯带进入回流间，到挂着回流状态灯的控制台前按 E。",
    "继续走到最深处的回声发讯台，按 E 把回声引向城外沉降槽。",
    "信号已经接通。虫群撤离后，地表步道和道路会陆续恢复。"
  ];
  function choice(id,label,advance,allowed){
    return {id:id,label:label,advance:advance,allowed:allowed,unavailable:"先完成前一道工位检查。"};
  }
  function station(id,key,step,name,action,description){
    return {target:{id:id,kind:"object",speaker:name,label:action,requiresSight:true,reach:2.08,taskId:ID,
      entry:{[step]:id},locate:function(context){return context.swarm?.joined?galleryPoint(key):null;}},
      node:{text:description,choices:[choice(DIRECT[id],action,step,function(ctx){return ctx.swarm?.ready===step;}),CLOSE]}};
  }
  var relay=station(RELAY,"relay","relay","隔离继电器","切换廊内隔离继电器","接通廊内设备的回声隔离。");
  var flow=station(FLOW,"flow","flow","回流控制台","复位回流","将流量从市区管网转回废弃沉降槽。");
  var signal=station(SIGNAL,"signal","signal","回声发讯台","发出回巢回声","把仿制的低频回巢信号送往城外。");
  var MISSION={tasks:[{id:ID,title:"把虫群引回沉降槽",restartAt:"enlist",
    steps:order.map(function(step,i){return {id:step,status:i===0?"available":i===4?"complete":"active",
      targetId:taskTargets[i],instruction:instructions[i]};})}],targets:[
    {id:WARDEN,actorId:WARDEN,kind:"person",speaker:"地勤沈芮",label:"询问体育场地勤",reach:2.16,requiresSight:true,taskId:ID,
      entry:{enlist:"swarm-offer",done:"swarm-reset-offer"},locate:function(context,step){
        return (context.swarm?.available||step?.id==="done"&&context.swarm?.canRestart)?world2(Sites.LAYOUT.rally,1.48):null;
      }},
    relay.target,flow.target,signal.target,
    {id:MONITOR,kind:"object",speaker:"南街观察台",label:"查看街面实时监控",reach:2.12,requiresSight:true,
      entry:"swarm-camera-offer",locate:function(context){return context.swarm?.cameraTarget;}}
  ],nodes:{
    "swarm-offer":{text:"外侧沉降槽的甲壳从缝里顶出来了。你可以去防护廊看街面监控，也可以帮手。廊里有三台设备，按灯带走。我留在地面给进来的人指路。",
      choices:[choice("swarm-join","我去接通回声设备","enlist",function(ctx){return ctx.swarm?.available&&!ctx.carry;}),CLOSE]},
    "swarm-reset-offer":{text:"地面又动了。用过一次的回巢流程还能用，请从廊口的第一道继电器重新检查。",
      choices:[{id:"swarm-restart",label:"再走一次回巢流程",restart:"enlist",allowed:function(ctx){return ctx.swarm?.canRestart&&!ctx.carry;}},CLOSE]},
    "swarm-camera-offer":{text:"这里接的是体育场南街雨洪台的实时镜头。城里还会继续走时间。",
      choices:[{id:"swarm-watch",label:"打开地面监控",next:"swarm-camera-active"},CLOSE]},
    "swarm-camera-active":{text:"监控接通。",choices:[CLOSE]},
    [RELAY]:relay.node,[FLOW]:flow.node,[SIGNAL]:signal.node
  }};

  function survey(points){
    var length=0,paths=points.map(function(p,i){
      if(i)length+=Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1]);
      return {x:p[0],z:p[1],at:length};
    });
    return {paths:paths,length:length};
  }
  function walk(route,travel,back,ground){
    var i=route.paths.findIndex(function(p){return p.at>travel;});
    if(i<1)i=route.paths.length-1;
    var [from,to]=[route.paths[i-1],route.paths[i]],t=limit((travel-from.at)/(to.at-from.at));
    var p=mark(approach(from.x,to.x,t),0,approach(from.z,to.z,t));
    var floor=ground?.(p.x,p.z,p.y+.52,1.7);
    if(Number.isFinite(floor))p.y=floor;
    return {...p,yaw:Math.atan2(to.x-from.x,to.z-from.z)+(back?PI:0)};
  }
  function addPath(points){return survey(points.filter(function(p,i){return !i||Math.hypot(p[0]-points[i-1][0],p[1]-points[i-1][1])>.03;}));}
  function rectangle(id,p,a,z){return {id:id,kind:"swarm",pose:p,halfWidth:a,halfLength:z};}
  function source(id,kind,p,gain,radius,pitch,oneShot){
    return {id:"swarm-"+id,kind:kind,x:p.x,y:p.y,z:p.z,gain:gain,radius:radius,pitch:pitch,...oneShot};
  }
  function crewAt(p){return {...p,yaw:-.67};}

  function create(random=Math.random){
    var layout=Sites.LAYOUT,burrows=layout.burrows,street=layout.street||[[18,31],[18,41],[18,58]];
    var entry=(layout.approach||[[-9,15],[-5,8],[0,3],[0,0]]).slice(),rally=world2(layout.rally);
    var route=addPath([[-7.15,16.32],...entry.slice(1),[0,-2],[0,-6.8]]);
    var forms=[
      ["shield",18,.92,street],
      ["stalker",11,1.58,[burrows[0],[burrows[0][0]-5,burrows[0][1]+5],[burrows[0][0]-9,burrows[0][1]+1],[burrows[0][0]-7,burrows[0][1]-6]]],
      ["runner",6,2.48,[burrows[1],[burrows[1][0]-6,burrows[1][1]-3],[burrows[1][0]-10,burrows[1][1]-8]]],
      ["runner",14,2.18,[burrows[0],[burrows[0][0]+4,burrows[0][1]-5],[burrows[0][0]+9,burrows[0][1]-6]]],
      ["stalker",24,1.35,[burrows[1],[burrows[1][0]+3,burrows[1][1]-5],[burrows[1][0]+1,burrows[1][1]-13]]],
      ["runner",13,2.22,[burrows[2],[-24,36],[-16,39],[-10,34]]],
      ["runner",21,2.05,[burrows[3],[20,46],[15,40],[11,38]]],
      ["stalker",29,1.38,[burrows[2],[-20,28],[-14,24],[-10,26]]],
      ["flyer",8,3.6,[burrows[1],[burrows[1][0]-6,burrows[1][1]+4],[burrows[1][0]-17,burrows[1][1]-9],[burrows[1][0]-12,burrows[1][1]-20]]],
      ["flyer",16,3.05,[burrows[0],[burrows[0][0]-9,burrows[0][1]-5],[burrows[0][0]+2,burrows[0][1]-9]]],
      ["flyer",34,3.32,[burrows[2],[-27,23],[-19,19],[-14,22]]]
    ];
    var bugs=forms.map(function([kind,delay,speed,points],i){
      return {id:"ground-life-"+i,kind:kind,delay:delay,speed:speed,route:addPath(points),progress:0,move:1,
        pose:null,emergence:0,travel:0,yaw:null,activity:"emerge"};
    });
    var civilians=[
      {start:[-12.5,11.4],slot:[-5.0,-5.1],delay:.7,p:3},
      {start:[-12.0,4.4],slot:[-5.8,-8.8],delay:2.2,p:16},
      {start:[-5,14.3],slot:[5.4,-8.9],delay:3.3,p:19},
      {start:[-7.7,15.9],slot:[5.45,-3.9],delay:4.8,p:15}
    ].map(function(c){
      return {...c,route:addPath([c.start,...entry.slice(1),[0,-2.7],[Math.sign(c.slot[0])*1.4,-3.25],c.slot])};
    });
    var phase="idle",age=0,now=0,nearFor=0,armed=Infinity,cooldown=75+random()*50,cycle=0;
    var joined=false,doneCycle=-1,first=false,second=false,lastOperation=null,guideTravel=0;
    var camera=-1,sheltered=false,stun=0,hitAt=-Infinity,hitCount=0,lastFeet=null,finishSound=0,still=false;
    function enter(next){
      phase=next;age=0;
      if(next==="warning"){
        cycle++;armed=Infinity;nearFor=0;
        if(!joined){first=false;second=false;}
        for(var b of bugs){b.progress=0;b.travel=0;b.move=1;b.yaw=null;b.emergence=0;b.activity="emerge";b.pose=null;}
      }
      if(next==="idle"){cooldown=now+185+random()*60;nearFor=0;}
    }
    function arm(spawn){
      if(phase==="idle"&&Sites.SPAWNS.some(function(p){return p.id===spawn?.id;}))armed=now+6;
    }
    function isSheltered(p){
      return Boolean(p&&p.y<SITE.y+2.3&&Gallery.contains(p.x-SITE.x,p.z-SITE.z));
    }
    function update(dt,time,player,observer,ground,reducedMotion){
      now=time;age+=dt;
      still=reducedMotion===true;
      sheltered=isSheltered(player);
      if(!sheltered)camera=-1;
      stun=Math.max(0,stun-dt);
      if(phase==="idle"){
        var inArea=observer&&Math.hypot(SITE.x-observer[0],SITE.z-observer[2])<145;
        nearFor=inArea&&now>cooldown?nearFor+dt:0;
        if(now>=armed||nearFor>21)enter("warning");
      }else if(phase==="warning"&&age>13)enter("surface");
      else if(phase==="surface"&&age>(joined?294:154))enter("withdraw");
      else if(phase==="withdraw"&&(age>47||age>11&&bugs.every(function(b){return !b.pose||b.emergence<.003;})))enter("clear");
      else if(phase==="clear"&&age>8)enter("idle");
      if(phase==="surface"||phase==="withdraw")guideTravel=Math.min(route.length,guideTravel+dt*1.15);
      else if(phase==="clear"||phase==="idle")guideTravel=Math.max(0,guideTravel-dt*1.26);

      if(dt>0&&(phase==="surface"||phase==="withdraw")){
        for(var b of bugs){
          if(phase==="surface"&&age<b.delay||phase==="withdraw"&&!b.pose)continue;
          var out=phase==="surface",back=out?b.move<0:true;
          if(out&&age-b.delay<3){
            b.emergence=rise(limit((age-b.delay)/3));b.activity="emerge";
          }else{
            var last=b.progress,speed=out?b.speed:b.speed*1.95;
            b.progress=Math.max(0,Math.min(b.route.length,b.progress+(back?-1:1)*dt*speed));
            b.travel+=Math.abs(b.progress-last);
            if(out&&(b.progress===0||b.progress===b.route.length))b.move*=-1;
            b.emergence=out?1:Math.min(1,b.progress/3.2);
            b.activity=out?"walk":"withdraw";
          }
          var p=walk(b.route,b.progress,back,ground);
          if(b.yaw===null)b.yaw=p.yaw;
          var turn=Math.atan2(Math.sin(p.yaw-b.yaw),Math.cos(p.yaw-b.yaw));
          b.yaw+=turn*limit(dt*3.9);
          if(b.kind==="flyer"){p.y+=4.8+Math.sin(now*1.65+b.delay)*1.25;b.activity=out?"hover":"withdraw";}
          b.pose={...p,yaw:b.yaw};
        }
      }
      if(player&&!sheltered&&phase==="surface"&&now-hitAt>4&&bugs.some(function(b){
        return b.pose&&b.kind!=="flyer"&&b.emergence>.72&&Math.abs(player.y-b.pose.y)<1.4&&dist(player,b.pose)<(b.kind==="shield"?2.16:b.kind==="stalker"?1.52:.96);
      })){
        hitAt=now;hitCount++;stun=.57;lastFeet=player;
      }
    }
    function available(){return phase==="warning"||phase==="surface";}
    function status(){
      var ready=joined?(second?"signal":first?"flow":"relay"):null;
      return {available:available()&&!joined,canRestart:available()&&!joined&&cycle>doneCycle&&doneCycle>=0,
        ready:ready,joined:joined,cameraTarget:galleryPoint("observe")};
    }
    function perform(action){
      if(action==="swarm-join"||action==="swarm-restart"){
        if(!available()||joined)return false;
        joined=true;first=false;second=false;lastOperation={time:now,station:"refuge"};return true;
      }
      if(!joined)return false;
      var key=action==="swarm-link-relay"&&!first?"relay":action==="swarm-return-flow"&&first&&!second?"flow":
        action==="swarm-start-signal"&&first&&second?"signal":null;
      if(!key)return false;
      lastOperation={time:now,station:key};
      if(key==="relay")first=true;
      if(key==="flow")second=true;
      if(key==="signal"){
        joined=false;doneCycle=cycle;finishSound++;if(available())enter("withdraw");
      }
      return true;
    }
    function hazards(){
      if(!["surface","withdraw"].includes(phase))return [];
      return bugs.filter(function(b){return b.pose&&b.emergence>.62&&b.kind!=="flyer";})
        .map(function(b){
          var size=Mesh.KINDS[b.kind];
          return rectangle("swarm-"+b.id,b.pose,size.halfWidth,size.halfLength);
        });
    }
    function pedestrianHazard(p){
      if(dist(p,SITE)>115)return null;
      var near=null,distance=Infinity;
      for(var footprint of hazards()){
        var d=dist(p,footprint.pose);
        if(d<distance&&Math.abs(p.y-footprint.pose.y)<2){near=footprint;distance=d;}
      }
      return near?{...near.pose,radius:near.halfWidth+7.5,hurry:phase==="surface"}:null;
    }
    function notice(player){
      if(phase==="idle"||!player||dist(player,SITE)>435)return null;
      return {phase:phase,label:PHASE_LABELS[phase],cycle:cycle,safe:sheltered,
        remaining:phase==="warning"?Math.max(0,Math.ceil(13-age)):0,
        struck:now-hitAt<1.36,joined:joined,
        target:{...mark(0,0,.84),name:"雨洪防护廊"},
        note:now-hitAt<1.36?"甲壳贴近 · 往空处让开":phase==="clear"?"街面完成清理":joined?
          "沿蓝色灯带依次检查三个工位":sheltered?"可在防护廊内查看街面监控":"可进防护廊避险，也可到黄棚加入疏导"};
    }
    function openCamera(){
      if(!sheltered)return false;
      camera=0;return true;
    }
    function closeCamera(){camera=-1;}
    function selectCamera(delta){
      if(camera<0)return false;
      camera=(camera+delta+layout.cameras.length)%layout.cameras.length;return true;
    }
    function feed(){
      if(camera<0)return null;
      var cam=layout.cameras[camera],p=mark(cam.x,cam.y,cam.z);
      return {index:camera,total:layout.cameras.length,name:cam.name,kind:"swarm",state:[p.x,p.y,p.z,cam.yaw,cam.pitch,0,0,0]};
    }
    function shake(eye){
      var beat=now-hitAt;
      if(beat<0||beat>.52)return;
      eye[3]+=Math.sin(beat*15)*.051*(1-beat/.52);
      eye[4]-=Math.sin(Math.PI*beat/.52)*.078;
    }
    function draw(b,eye,time,ground){
      var people=0,visiblePeople=0,audio=[],near=Math.hypot(SITE.x-eye[0],SITE.z-eye[2]);
      if(near>920)return {people:people,visiblePeople:visiblePeople,audio:audio};
      if(near<160)Gallery.draw(b,SITE,{phase:phase,first:first,second:second,signal:doneCycle===cycle,
        outage:available()&&!second,time:time,reducedMotion:still});
      var galleryRange=Math.hypot(eye[0]-SITE.x-7,eye[2]-SITE.z+46.6);
      if(eye[1]<SITE.y+4.2&&galleryRange<35&&(phase==="surface"&&age>4||phase==="withdraw"&&age<7)){
        for(var juvenile=0;juvenile<2;juvenile++){
          var wave=time*.91+juvenile*2.22,back=phase==="withdraw";
          var z=back?-46.9-age*.26:-46.64+Math.sin(wave)*1.39;
          var nest={...mark(6.79+juvenile*.42,.37,z),yaw:back||Math.cos(wave)<0?PI:0};
          Mesh.draw(b,"swarm-observation-juvenile-"+juvenile,"runner",nest,{time:time,
            activity:back?"withdraw":"walk",speed:1.28,travel:wave*1.18,scale:.42-juvenile*.07,
            emergence:back?1-limit(age/7):limit((age-4)*.45),quality:galleryRange<18});
        }
      }
      function cast(id,p,profile,mode,speed,travel){
        people++;
        var d=Math.hypot(p.x-eye[0],p.y-eye[1],p.z-eye[2]);
        if(d>138)return;
        Actors.drawPerson(b,id,p,profile,mode,time,speed,d,travel);visiblePeople++;
      }
      if(near<190){
        var floor=ground?.(rally.x,rally.z,rally.y+.36,1.22);
        cast(WARDEN,crewAt({...rally,y:Number.isFinite(floor)?floor:rally.y}),WARDEN_PROFILE,"wait",0,0);
        var back=phase==="clear"||phase==="idle",leader=walk(route,guideTravel,back,ground),moving=guideTravel>0&&guideTravel<route.length;
        cast("swarm-passage-guide",leader,GUIDE_PROFILE,moving?"walk":"wait",moving?1.15:0,guideTravel);
        var parade=phase==="warning"?age:phase==="surface"?age+13:phase==="withdraw"?125:0;
        for(var [i,c] of civilians.entries()){
          var leaving=phase==="clear",distance=leaving?c.route.length-age*1.4:Math.max(0,parade-c.delay)*1.65;
          var travel=Math.max(0,Math.min(c.route.length,distance)),p=walk(c.route,travel,leaving,ground);
          var walking=travel>0&&travel<c.route.length;
          cast("swarm-neighbor-"+i,p,Actors.PROFILES[c.p],walking?(phase==="warning"?"run":"walk"):
            phase==="idle"?"wait":"phone",walking?1.65:0,distance);
        }
      }
      if(phase==="warning"||phase==="surface"||phase==="withdraw"){
        var heat=phase==="warning"?.24+limit(age/13)*.38:phase==="surface"?1:1-limit(age/34);
        for(var [i,burrow] of burrows.entries()){
          var p=world2(burrow),length=Math.hypot(eye[0]-p.x,eye[2]-p.z);
          Mesh.drawBurrow(b,"swarm-ground-split-"+i,p,heat,time,length);
          if(phase==="warning"&&age<7||phase==="surface")audio.push(source("tremor-"+i,"machinery",p,.46*heat,133,.67));
        }
        for(var bug of bugs){
          if(!bug.pose||bug.emergence<=.003)continue;
          var d=Math.hypot(eye[0]-bug.pose.x,eye[2]-bug.pose.z);
          if(d>580)continue;
          Mesh.draw(b,bug.id,bug.kind,bug.pose,{time:time,age:age-bug.delay,speed:bug.speed,
            activity:bug.activity,emergence:bug.emergence,travel:bug.travel,quality:d<115});
          if(d<105)audio.push(source(bug.id,bug.kind==="flyer"?"wind":"machinery",bug.pose,.29,91,bug.kind==="shield"?.53:1.42));
        }
        if(phase==="warning")audio.push(source("warning", "siren",rally,.29,220,.74));
      }
      if(lastOperation&&now-lastOperation.time<.36)
        audio.push(source("relay","browse-bell",lastOperation.station==="refuge"?rally:galleryPoint(lastOperation.station),
          .39,35,.91,{oneShot:true,event:lastOperation.time}));
      if(finishSound&&phase==="withdraw"&&age<.55)
        audio.push(source("return-echo","meteor-ground",galleryPoint("signal"),.59,88,1.15,{oneShot:true,event:finishSound}));
      if(lastFeet&&now-hitAt<.24)audio.push(source("near-impact","footsteps",lastFeet,.72,29,.68,{oneShot:true,event:hitCount}));
      return {people:people,visiblePeople:visiblePeople,audio:audio};
    }
    function creaturePose(id){
      return bugs.find(function(bug){return bug.id===id&&bug.emergence>.1;})?.pose;
    }
    return Object.freeze({arm:arm,update:update,status:status,notice:notice,perform:perform,draw:draw,hazards:hazards,creaturePose:creaturePose,
      pedestrianHazard:pedestrianHazard,openCamera:openCamera,closeCamera:closeCamera,selectCamera:selectCamera,feed:feed,shake:shake,
      slowed:function(){return stun>0;}});
  }
  return Object.freeze({ID:ID,WARDEN:WARDEN,MONITOR:MONITOR,DIRECT:DIRECT,MISSION:MISSION,create:create});
});
