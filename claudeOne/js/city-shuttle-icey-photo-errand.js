/* The Return Arcade photo stand develops the frame taken by the city renderer. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleIceyPhotoErrand=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";

  var INK=[.043,.084,.153],BLUE=[.146,.330,.565],ICE=[.418,.719,.977],WHITE=[.865,.928,.989];
  var HOST_LOOK=Object.freeze({...Actors.PROFILES[19],height:1.68,top:BLUE,bottom:INK,shoes:INK,
    shoeTint:ICE,cloth:[2,1],iceyPatch:1,sleeves:true,bag:false,apron:false,hat:null,jewelry:0});

  function range(camera,point){
    return Math.hypot(camera[0]-point.x,camera[1]-point.y,camera[2]-point.z);
  }
  function create(sites){
    var {ID,HOST,STAND}=sites;
    var hostZone=HOST.zone||{x:HOST.x,y:HOST.y+1.39,z:HOST.z},cameraZone=STAND.zone;
    var CLOSE={id:"close",label:"回到广场"};
    var nodes={
      [ID+"-offer"]:{text:"旁白给游客统一规定了全景。我给脚架又加了一档，专拍冠冕下那张真人脸。你想用哪档，得自己去按快门。",choices:[
        {id:ID+"-accept",label:"去脚架前取景",advance:"offer"},CLOSE]},
      [ID+"-remind"]:{text:"相机锁在脚架上。走到机位标线里，按 E 就能选全景或特写。",choices:[CLOSE]},
      [ID+"-choose"]:{text:"全景会收进底座、冠冕和火炬，特写对准冠冕下的真人脸。选好后会进入取景，按空格或者点「拍照」就能按下快门。",choices:[
        {id:ID+"-monument",label:"取景 · 巨像全景",advance:"shoot",selection:"monument"},
        {id:ID+"-portrait",label:"取景 · 真人大头特写",advance:"shoot",selection:"portrait"},CLOSE]},
      [ID+"-develop"]:{text:"取景时可以按空格或点「拍照」，按 Esc 取消。",choices:[CLOSE]},
      [ID+"-done"]:{text:"本轮拍摄已结束。可以查看成片，也可以重新选取景再拍一张。",choices:[
        {id:ID+"-retake",label:"再拍一张",restart:"shoot",next:ID+"-choose"},CLOSE]}
    };
    var targets=[
      {id:HOST.id,kind:"person",actorId:HOST.id,speaker:HOST.name,label:"向"+HOST.name+"询问拍照",
        taskId:ID,zone:hostZone,reach:HOST.reach??1.8,requiresSight:true,
        entry:{offer:ID+"-offer",shoot:ID+"-remind"}},
      {id:STAND.id,kind:"object",objectId:STAND.id,speaker:"返程照相亭",label:"操作脚架相机",
        labels:{develop:"查看相机状态",done:"再次使用相机"},taskId:ID,
        zone:cameraZone,reach:STAND.reach??1.55,requiresSight:true,
        entry:{shoot:ID+"-choose",develop:ID+"-develop",done:ID+"-done"}}
    ];
    var MISSION={tasks:[{id:ID,title:"给自由补丁像拍张照",restartAt:"shoot",steps:[
      {id:"offer",status:"available",targetId:HOST.id,instruction:"在艾希城创作广场附近找照相亭的"+HOST.name+"。"},
      {id:"shoot",status:"active",targetId:STAND.id,instruction:"走到脚架机位，按 E 选择巨像全景或真人大头特写。"},
      {id:"develop",status:"active",targetId:STAND.id,instruction:"按空格或点「拍照」按下快门。按 Esc 取消。",
        advanceWhen:function(context){
          return context.photo?.id===ID&&(context.photo.ready===true||context.photo.failed===true||context.photo.cancelled===true);
        }},
      {id:"done",status:"complete",instruction:"本轮拍摄已结束。回脚架前按 E 可以重拍。"}
    ]}],targets:targets,nodes:nodes};

    function view(session,time){
      var outcome=session.outcome(ID);
      return {step:session.step(ID),run:outcome?.run||0,selection:outcome?.selection,elapsed:session.seconds(ID,time)};
    }
    function draw(b,camera,inView,state,time){
      var visiblePeople=0,audio=[],event=null,step=state?.step||"offer";
      var developing=step==="develop",exposing=developing&&state?.exposing===true;
      if(inView(HOST,1.9,108)){
        var direction=Math.atan2(STAND.x-HOST.x,STAND.z-HOST.z)-HOST.yaw;
        var glance=Math.atan2(Math.sin(direction),Math.cos(direction));
        var look=developing?Math.max(-.62,Math.min(.62,glance)):Math.sin(time*.54)*.18;
        var pose={...HOST,lookYaw:look};
        Actors.drawPerson(b,HOST.id,pose,HOST_LOOK,step==="shoot"?"talk":"wait",time,0,range(camera,HOST),0);
        visiblePeople=1;
      }
      if(STAND.lamp&&developing&&inView(STAND.lamp,.16,68)){
        var lamp=STAND.lamp;
        b.site(ID+"-exposure-light","相机取景指示灯",lamp.x,lamp.z,"取景时亮蓝灯，快门触发时亮白灯。",function(){
          b.part("running-indicator",0,lamp.y,0,.094,.065,.052,exposing?WHITE:ICE,
            {material:6,emission:exposing?1.05:.55,solid:false,yaw:STAND.yaw||0});
        });
      }
      if(range(camera,cameraZone)<54){
        if(exposing){
          audio.push({id:ID+"-shutter",kind:"vote-tap",event:state.run,oneShot:true,
            x:STAND.x,y:cameraZone.y,z:STAND.z,gain:.30,pitch:1.39,radius:19});
        }
        event={id:ID,phase:step,run:state?.run||0,selection:state?.selection,
          x:STAND.x,y:cameraZone.y,z:STAND.z,
          label:exposing?"照相亭正在出片":developing?"照相亭正在取景":step==="done"?"照相亭可重新取景":"返程照相亭"};
      }
      return {residents:1,visiblePeople:visiblePeople,audio:audio,event:event};
    }
    return Object.freeze({ID:ID,MISSION:MISSION,view:view,draw:draw});
  }
  return Object.freeze({create:create});
});
