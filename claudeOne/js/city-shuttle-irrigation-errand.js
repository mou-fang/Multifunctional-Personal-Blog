/* The irrigation errand follows the actual arrival of water at the selected field. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleIrrigationErrand=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";

  var FARMER=Object.freeze({...Actors.PROFILES[11],height:1.67,top:[.49,.54,.32],bottom:[.255,.276,.220],
    shoes:[.315,.254,.18],hat:[.57,.44,.26],cloth:[2,1],sleeves:true,bag:false,apron:false,jewelry:0});

  function range(camera,point){return Math.hypot(camera[0]-point.x,camera[1]-point.y,camera[2]-point.z);}

  function create(sites){
    var {ID,HOST,GATE,TARGETS}=sites;
    var destinations=Object.freeze({rice:TARGETS.rice.id,vegetables:TARGETS.vegetables.id});
    var hostZone=HOST.zone||{x:HOST.x,y:HOST.y+1.35,z:HOST.z};
    var CLOSE={id:"close",label:"返回田埂"};
    var CONFIRM={id:ID+"-confirm",label:"水到了这一层",advance:"inspect"};
    var nodes={
      [ID+"-offer"]:{text:"上面的分水闸刚修好。扳一次只开一边。你挑一块田，放水后沿田埂下去，帮我看看哪一层先收着。",choices:[
        {id:ID+"-accept",label:"去分水闸看看",advance:"offer"},CLOSE]},
      [ID+"-choose"]:{text:"稻田要补水，菜畦要润沟。扳到哪边，水就沿哪边的石槽下坡。",choices:[
        {id:ID+"-rice",label:"开稻田一侧的闸",advance:"choose",selection:"rice"},
        {id:ID+"-vegetables",label:"开菜畦一侧的闸",advance:"choose",selection:"vegetables"},CLOSE]},
      [ID+"-flow"]:{text:"水还在过石坎。先在田埂上等一等，等渠口进水再确认。",choices:[CLOSE]},
      [ID+"-rice-inlet"]:{text:"这口已经进水，水在稻脚之间散开了。田埂还干着，走边上就好。",choices:[CONFIRM,CLOSE]},
      [ID+"-vegetables-inlet"]:{text:"水已经顺着菜畦槽流到这一层。先让根边的土慢慢吃水。",choices:[CONFIRM,CLOSE]},
      [ID+"-done"]:{text:"这一趟水已经送到。要试另一块田，可以回分水闸再扳一次。",choices:[
        {id:ID+"-retake",label:"再开一次分水闸",restart:"choose",next:ID+"-choose"},CLOSE]}
    };
    function arrival(context){
      var irrigation=context.irrigation;
      return irrigation?.arrived===true&&(irrigation.id==null||irrigation.id===ID);
    }
    var MISSION={tasks:[{id:ID,title:"石坎村分一渠水",restartAt:"choose",steps:[
      {id:"offer",status:"available",targetId:HOST.id,instruction:"在石坎村的水渠边找"+HOST.name+"。"},
      {id:"choose",status:"active",targetId:GATE.id,instruction:"去上层分水闸，选稻田或菜畦。"},
      {id:"flow",status:"active",targetsByChoice:destinations,instruction:"沿田埂走向选中的地块，观察水流下坡。",advanceWhen:arrival},
      {id:"inspect",status:"active",targetsByChoice:destinations,instruction:"走到进水口按 E，确认这一层已经进水。"},
      {id:"done",status:"complete",instruction:"已查看田头进水口。回分水闸可以换另一条渠。"}
    ]}],targets:[
      {id:HOST.id,kind:"person",actorId:HOST.id,speaker:HOST.name,label:"问"+HOST.name+"怎么放水",taskId:ID,
        zone:hostZone,reach:HOST.reach??1.76,requiresSight:true,entry:{offer:ID+"-offer"}},
      {id:GATE.id,kind:"object",objectId:GATE.id,speaker:"上层分水闸",label:"扳动分水闸",taskId:ID,
        labels:{done:"重新试用分水闸"},zone:GATE.zone,reach:GATE.reach??1.62,requiresSight:true,
        entry:{choose:ID+"-choose",done:ID+"-done"}},
      {id:TARGETS.rice.id,kind:"object",speaker:"下层稻田进水口",label:"查看稻田进水口",taskId:ID,
        zone:TARGETS.rice.zone,reach:TARGETS.rice.reach??1.66,requiresSight:true,
        entry:{flow:ID+"-flow",inspect:ID+"-rice-inlet"}},
      {id:TARGETS.vegetables.id,kind:"object",speaker:"菜畦进水口",label:"查看菜畦进水口",taskId:ID,
        zone:TARGETS.vegetables.zone,reach:TARGETS.vegetables.reach??1.66,requiresSight:true,
        entry:{flow:ID+"-flow",inspect:ID+"-vegetables-inlet"}}
    ],nodes:nodes};

    function view(session,time){
      var outcome=session.outcome(ID),step=session.step(ID);
      return {step:step,phase:step,selection:outcome?.selection,run:outcome?.run||0,elapsed:session.seconds(ID,time)};
    }
    function draw(b,camera,inView,state,time){
      var visiblePeople=0;
      if(inView(HOST,1.8,90)){
        var step=state?.step;
        var point=step==="flow"||step==="inspect"?TARGETS[state.selection]?.zone:GATE.zone;
        var yaw=HOST.yaw||0,angle=point?Math.atan2(point.x-HOST.x,point.z-HOST.z)-yaw:0;
        var glance=Math.atan2(Math.sin(angle),Math.cos(angle));
        var lookYaw=step==="flow"||step==="inspect"?Math.max(-.67,Math.min(.67,glance)):Math.sin(time*.58)*.17;
        Actors.drawPerson(b,HOST.id,{...HOST,lookYaw:lookYaw},FARMER,step==="choose"?"talk":"wait",time,0,range(camera,HOST),0);
        visiblePeople=1;
      }
      return {residents:1,visiblePeople:visiblePeople,audio:[],event:null};
    }
    return Object.freeze({ID:ID,MISSION:MISSION,view:view,draw:draw});
  }
  return Object.freeze({create:create});
});
