/* A resident moves a bundled stack of cardboard to the reclaim shed. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleStreetCareErrand=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var ID="banyan-clear-service-lane",CARRY_ID="banyan-bundle";
  var HOST=Object.freeze({id:"banyan-clear-lane-host",name:"廖姨",x:-941.56,y:.373,z:1832.05,yaw:.70});
  var PICKUP=Object.freeze({id:"banyan-clear-lane-bundle",x:-940.63,y:.373,z:1831.56,yaw:0,width:.74,depth:.60});
  var SHELF=Object.freeze({id:"banyan-clear-lane-shelf",x:-941.63,y:.702,z:1836.72,yaw:0});
  var SPAWN=Object.freeze({id:"banyan-sanitation",name:"榕樹里 · 背街清運",x:PICKUP.x,y:PICKUP.y,z:1833.16,yaw:0,pitch:-.12});

  function eyeAnchor(site,lift){return Object.freeze({x:site.x,y:site.y+lift,z:site.z});}
  var CLOSE={id:"close",label:"结束对话"},BACK={id:"close",label:"先等等"};
  var targets=[
    {id:HOST.id,kind:"person",label:"和背街的廖姨交谈",speaker:HOST.name,actorId:HOST.id,
      zone:eyeAnchor(HOST,1.23),reach:1.69,requiresSight:true,taskId:ID,
      entry:{offer:"banyan-clear-offer",report:"banyan-clear-report",done:"banyan-clear-thanks"}},
    {id:PICKUP.id,kind:"object",label:"搬起巷中的旧纸板",speaker:"背街 · 捆好的旧纸板",
      zone:eyeAnchor(PICKUP,1.00),reach:1.42,requiresSight:true,taskId:ID,
      entry:{lift:"banyan-clear-pickup"}},
    {id:SHELF.id,kind:"object",label:"把纸板放上收集棚的架子",speaker:"背街 · 收集棚",
      zone:eyeAnchor(SHELF,.95),reach:1.69,requiresSight:true,taskId:ID,
      entry:{carry:"banyan-clear-shelf"}}
  ];
  var tasks=[{id:ID,title:"给背巷腾条路",steps:[
    {id:"offer",status:"available",targetId:HOST.id,instruction:"在榕樹里背街找收集棚外的廖姨。"},
    {id:"lift",status:"active",targetId:PICKUP.id,instruction:"走近巷子中间挡路的那捆纸板，把它搬起来。"},
    {id:"carry",status:"active",targetId:SHELF.id,instruction:"带着纸板往回走，从棚子东面的开口绕到架子前。"},
    {id:"report",status:"active",targetId:HOST.id,instruction:"回巷口告诉廖姨，纸板已放上架。"},
    {id:"done",status:"complete",instruction:"纸板已经上架，清运和行人可以从原来的背巷通过。"}
  ]}];
  var nodes={
    "banyan-clear-offer":{text:"这捆纸板说好只放三分钟。那张纸条写的是昨天。劳驾搬到收集棚的架子上，留出巷子给推车和过路的人。",
      choices:[{id:"accept-banyan-clearance",label:"我来把纸板挪开",advance:"offer"},CLOSE]},
    "banyan-clear-pickup":{text:"纸板用两道绳捆好了，可以双手搬。架子在收集棚里，开口朝东。",
      choices:[{id:"lift-banyan-bundle",label:"搬起纸板",advance:"lift",allowed:function(context){return !context.carry;},
        unavailable:"先放下手上的东西。"},BACK]},
    "banyan-clear-shelf":{text:"下层的空位刚好能放这捆纸板。旧纸和塑料分着收。",
      choices:[{id:"store-banyan-bundle",label:"把纸板放上架",advance:"carry"},BACK]},
    "banyan-clear-report":{text:"棚里的架子够宽吗？我从这边已经看得见地上的排水槽了。",
      choices:[{id:"report-banyan-clearance",label:"纸板上架了，巷子能走了",advance:"report",next:"banyan-clear-thanks"},CLOSE]},
    "banyan-clear-thanks":{text:"好，推车过来也有地方让人。那张写着三分钟的纸条留着吧，下次谁要占道，就让他把日期写全。",choices:[CLOSE]}
  };

  function carrying(phase){return phase==="carry";}
  function blocked(phase){return phase==="offer"||phase==="lift";}
  function view(session,time){return {phase:session.step(ID),elapsed:session.seconds(ID,time)};}

  var MISSION={tasks:tasks,targets:targets,nodes:nodes};
  return Object.freeze({ID:ID,CARRY_ID:CARRY_ID,SPAWN:SPAWN,HOST:HOST,PICKUP:PICKUP,SHELF:SHELF,
    MISSION:MISSION,view:view,carrying:carrying,blocked:blocked});
});
