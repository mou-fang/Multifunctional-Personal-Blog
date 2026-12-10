/* The repair bench lets a visitor test each way of mounting the same canopy. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleIceyServiceErrand=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";

  var INK=[.027,.052,.090],INDIGO=[.061,.121,.236],BLUE=[.191,.432,.720],ICE=[.350,.667,.942];
  var WHITE=[.887,.952,1],CLOUD=[.668,.791,.936],METAL={material:21},CLOTH={material:13,solid:false};
  var OWNER=Object.freeze({...Actors.PROFILES[21],height:1.69,top:INDIGO,bottom:BLUE,shoes:INK,shoeTint:CLOUD,
    cloth:[2,1],iceyPatch:2,sleeves:true,hat:null,bag:false,apron:false,jewelry:0});
  var TEST_SECONDS=3.75;

  function mix(a,b,t){return a+(b-a)*t;}
  function ease(x){var t=Math.min(1,Math.max(0,x));return t*t*(3-2*t);}
  function range(camera,p){return Math.hypot(camera[0]-p.x,camera[1]-p.y,camera[2]-p.z);}
  function displayPoint(stand,floor){
    // The table is to the left of the clear interaction aisle.
    var yaw=stand.yaw||0,side=-1.46,fore=-.18;
    return {x:stand.x+side*Math.cos(yaw)+fore*Math.sin(yaw),y:floor+.937,
      z:stand.z-side*Math.sin(yaw)+fore*Math.cos(yaw),yaw:yaw};
  }

  function renderUmbrella(b,id,position,state,now){
    var testing=state?.step==="demo",complete=state?.step==="done";
    var elapsed=complete?TEST_SECONDS:testing?state.elapsed:0;
    var unfold=ease((elapsed-.12)/.82);
    var invert=state?.selection==="reverse"?ease((elapsed-1.08)/.41):0;
    var impulse=invert>0&&testing?Math.sin(elapsed*21)*Math.exp(-Math.max(0,elapsed-1.12)*5)*.044:0;
    var openRadius=mix(.078,.598,unfold)*(1-.18*invert);
    var cap=.888;
    var rim=mix(.24,.651,unfold)+invert*.52+impulse;

    b.site(id+"-prop","试装台上的蓝白折伞",position.x,position.z,"同一把伞装在桌上的夹座里。",function(){
      var e=new Actors.Emitter(b,position,"");
      e.part("pad",[0,.018,0],[.37,.036,.331],INDIGO,METAL);
      e.part("gripper",[0,.098,0],[.119,.129,.116],BLUE,METAL);
      e.part("release",[.084,.092,.028],[.103,.042,.041],ICE,METAL);
      e.beam("shaft",[0,.111,0],[0,cap+.034,0],.032,CLOUD,METAL);
      e.ball("tip",[0,cap+.027,0],[.047,.042,.045],ICE,METAL);
      var runner=mix(.282,.592,unfold);
      e.part("runner",[0,runner,0],[.089,.069,.089],BLUE,{...METAL,shape:2,parameter:.83});

      var ring=[],joint=[];
      for(var n=0;n<8;n++){
        var angle=n*Math.PI*.25;
        ring.push([Math.cos(angle)*openRadius,rim+(n%2?-.021:.012)*unfold,Math.sin(angle)*openRadius]);
        joint.push([Math.cos(angle)*openRadius*.56,mix(cap,rim,.45)+.031*(1-invert)*unfold,Math.sin(angle)*openRadius*.56]);
      }
      var peak=[0,cap,0], underside=[0,runner+.011,0];
      function face(label,vertices,color){b.triangle(label,vertices.map(function(v){return e.point(v);}),color,CLOTH);}
      for(var i=0;i<ring.length;i++){
        var next=(i+1)%ring.length,color=invert>.58?(i%2?BLUE:INDIGO):(i%2?WHITE:ICE);
        face("canopy-centre-"+i,[peak,joint[i],joint[next]],color);
        face("canopy-panel-a-"+i,[joint[i],ring[i],ring[next]],color);
        face("canopy-panel-b-"+i,[joint[i],ring[next],joint[next]],color);
        e.beam("rib-up-"+i,[0,cap-.022,0],joint[i],.017,CLOUD,METAL);
        e.beam("rib-out-"+i,joint[i],ring[i],.017,INDIGO,METAL);
        e.beam("push-rod-"+i,underside,joint[i],.012,BLUE,METAL);
        e.beam("seam-"+i,ring[i],ring[next],.019,INK,CLOTH);
        e.ball("tip-"+i,ring[i],[.020,.022,.020],ICE,METAL);
      }

      if(testing&&elapsed>2.05){
        for(var k=0;k<8;k++){
          var phase=((elapsed-2.05)*1.55+k*.173)%1;
          var theta=k*2.39996,radial=.141+(k%4)*.089;
          var slip=invert>.5?-.075*phase:.148*ease((phase-.61)*2.55);
          var height=1.57-phase*.94;
          if(invert>.5)height=Math.max(cap+.047,height);
          var x=Math.cos(theta)*(radial+slip),z=Math.sin(theta)*(radial+slip);
          e.part("test-drop-"+k,[x,height,z],[.019,.052,.019],ICE,{material:6,emission:.38,shape:1});
        }
      }
      if(invert>.93){
        var ripple=.132+(now%1)*.088;
        e.part("caught-water",[0,cap+.059,0],[ripple,.013,ripple],ICE,{material:16,emission:.09,shape:1});
      }
    });
  }

  function create(sites){
    var {HOST,STAND,FLOOR}=sites,ID=sites.ID+"-rain-errand";
    var bench=STAND.zone||{x:STAND.x,y:FLOOR+1.10,z:STAND.z};
    var host=HOST.zone||{x:HOST.x,y:HOST.y+1.40,z:HOST.z};
    var prop=displayPoint(STAND,FLOOR);
    var CLOSE={id:"close",label:"回到骑楼"};
    var nodes={
      [ID+"-offer"]:{text:"这把伞摔了一次，旁白却坚持说伞面应该朝天，好把雨存起来。试装台在左边，你去看看吧。",choices:[
        {id:ID+"-accept",label:"去试装台试伞",advance:"offer"},CLOSE]},
      [ID+"-choose"]:{text:"拉下拨片，伞面会打开。等伞骨锁住，喷头会滴几滴水。你想试哪一面？",choices:[
        {id:ID+"-forward",label:"按图装好，再撑开",advance:"bench",selection:"forward"},
        {id:ID+"-reverse",label:"跟着旁白先装反",advance:"bench",selection:"reverse"},CLOSE]},
      [ID+"-watch"]:{text:"先听伞骨扣住，再看水往哪边走。",choices:[CLOSE]},
      [ID+"-done"]:{text:"伞一撑开，水就会告诉你哪面朝天。还想换一面的话，把拨片重新扣回去。",choices:[
        {id:ID+"-retake",label:"重新折起来再试",restart:"bench",next:ID+"-choose"},CLOSE]}
    };
    var MISSION={tasks:[{id:ID,title:"伞到底朝哪边撑",restartAt:"bench",steps:[
      {id:"offer",status:"available",targetId:HOST.id,instruction:"从补帧巷骑楼进修伞铺，和许岑说话。"},
      {id:"bench",status:"active",targetId:STAND.id,instruction:"对着试装台按 E，选择正常安装或反装测试。"},
      {id:"demo",status:"active",targetId:STAND.id,instruction:"看伞骨扣住后，雨水沿伞边滑走还是积在伞里。",
        advanceWhen:function(context){return context.elapsed>=TEST_SECONDS;}},
      {id:"done",status:"complete",instruction:"试伞结束。可用试装台换一面重试。"}
    ]}],targets:[
      {id:HOST.id,kind:"person",actorId:HOST.id,speaker:HOST.name,label:"请许岑看看伞骨",taskId:ID,
        zone:host,reach:HOST.reach??1.78,requiresSight:true,entry:{offer:ID+"-offer"}},
      {id:STAND.id,kind:"object",objectId:ID+"-prop",speaker:"补帧巷试装台",label:"操作试装台",taskId:ID,
        zone:bench,reach:STAND.reach??1.41,requiresSight:true,
        entry:{bench:ID+"-choose",demo:ID+"-watch",done:ID+"-done"}}
    ],nodes:nodes};
    function view(session,time){
      var outcome=session.outcome(ID);
      return {step:session.step(ID),selection:outcome?.selection,run:outcome?.run||0,elapsed:session.seconds(ID,time)};
    }
    function draw(b,camera,inView,state,time){
      var visiblePeople=0,audio=[],event=null;
      var step=state?.step||"offer",testing=step==="demo";
      if(inView(HOST,1.95,87)){
        var angle=Math.atan2(prop.x-HOST.x,prop.z-HOST.z)-HOST.yaw;
        var glance=Math.atan2(Math.sin(angle),Math.cos(angle));
        var lookYaw=testing?Math.max(-.70,Math.min(.70,glance)):Math.sin(time*.69)*.16;
        Actors.drawPerson(b,HOST.id,{...HOST,lookYaw:lookYaw},OWNER,step==="bench"?"talk":"wait",time,0,range(camera,HOST),0);
        visiblePeople=1;
      }
      if(inView(prop,1.4,62))renderUmbrella(b,ID,prop,state,time);
      if(range(camera,prop)<46){
        if(testing&&state.elapsed<1.1){
          audio.push({id:ID+"-fabric",kind:"paper-rustle",event:state.run,oneShot:true,
            x:prop.x,y:prop.y+.65,z:prop.z,gain:.27,radius:13});
        }
        if(testing&&state.elapsed>=.82&&state.elapsed<1.53){
          audio.push({id:ID+"-lock",kind:"vote-tap",event:state.run,oneShot:true,
            x:prop.x,y:prop.y+.6,z:prop.z,gain:.29,radius:13,pitch:state.selection==="reverse"?.78:1.28});
        }
        event={id:ID,phase:step,selection:state?.selection,run:state?.run||0,x:prop.x,y:prop.y,z:prop.z,
          label:testing?"试装台正在撑伞":step==="done"?(state.selection==="reverse"?"反装伞接住了几滴水":"伞面把水引到边沿"):"补帧巷修伞铺"};
      }
      return {residents:1,visiblePeople:visiblePeople,audio:audio,event:event};
    }
    return Object.freeze({ID:ID,MISSION:MISSION,view:view,draw:draw});
  }
  return Object.freeze({create:create});
});
