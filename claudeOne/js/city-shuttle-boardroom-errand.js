/* The Bronze Court issues a seat card and files the signed minutes. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-boardroom-sites.js"):root.CityShuttleBoardroomSites);
  if(node)module.exports=api;
  if(root)root.CityShuttleBoardroomErrand=api;
})(typeof window!=="undefined"?window:globalThis,function(Sites){
  "use strict";

  var ID="bronze-court-pigeon-seat",HOST="bronze-chair-interview",AGENDA="bronze-agenda-check",CONSOLE="bronze-seat-console";
  var DURATION=Sites.SEAT_RUN_SECONDS;
  function zone(x,y,z){
    var point=Sites.world(x,y,z);
    return Object.freeze({x:point[0],y:point[1],z:point[2]});
  }
  // Eye-height anchors leave the sight check clear above the tray lip and table edge.
  var ZONES=Object.freeze({
    host:zone(Sites.CHAIRS.host.x,Sites.FLOOR+1.22,Sites.CHAIRS.host.z),
    agenda:zone(Sites.TRAY[0],Sites.TRAY[1]+.32,Sites.TRAY[2]),
    console:zone(Sites.SEAT_CONSOLE.x,Sites.SEAT_CONSOLE.top+.33,Sites.SEAT_CONSOLE.z)
  });
  var CLOSE={id:"close",label:"结束对话"}, BACK={id:"close",label:"收起"};
  var targets=[
    {id:HOST,kind:"person",label:"和会客厅主持人梁叙交谈",speaker:"梁叙",actorId:"copper-chair",
      zone:ZONES.host,reach:1.76,requiresSight:true,taskId:ID,
      entry:{offer:"bronze-seating-offer",agenda:"bronze-seating-directions",done:"bronze-seating-host-done"}},
    {id:AGENDA,kind:"object",label:"查看退件盘里的议程",speaker:"铜廊会客厅 · 退件盘",
      zone:ZONES.agenda,reach:1.68,requiresSight:true,taskId:ID,
      entry:{agenda:"bronze-seating-agenda",file:"bronze-seating-file"}},
    {id:CONSOLE,kind:"object",label:"使用桌边的席牌机",speaker:"铜廊会客厅 · 席牌机",
      zone:ZONES.console,reach:1.74,requiresSight:true,taskId:ID,
      entry:{choose:"bronze-seating-choose",done:"bronze-seating-repeat"}}
  ];
  var tasks=[{id:ID,title:"给鸽子补发董事席",restartAt:"choose",steps:[
    {id:"offer",status:"available",targetId:HOST,instruction:"进铜廊会客厅，找坐在长桌西端的梁叙。"},
    {id:"agenda",status:"active",targetId:AGENDA,instruction:"到靠南门的退件盘核对议程。"},
    {id:"choose",status:"active",targetId:CONSOLE,instruction:"到长桌南侧的席牌机，决定鸽子坐哪种席位。"},
    {id:"present",status:"active",marker:ZONES.console,instruction:"留在桌边看席牌、计票屏和鸽子开下一轮会。",
      advanceWhen:function(context){return context.elapsed>=DURATION;}},
    {id:"file",status:"active",targetId:AGENDA,instruction:"回南门旁的退件盘，收起刚送回的会议回单。"},
    {id:"done",status:"complete",instruction:"会议回单已归档。回到席牌机可以换个席位再开一轮。"}
  ]}];
  var nodes={
    "bronze-seating-offer":{text:"这张空椅本来留给董事，今天在上面坐得最稳的是那只鸽子。请你到南门边看一下议程，再决定给它发哪种席牌。会计正等着填餐费。",
      choices:[{id:"accept-pigeon-seat-errand",label:"我去核对议程",advance:"offer",next:"bronze-seating-directions"},CLOSE]},
    "bronze-seating-directions":{text:"沿长桌西侧往南走，门旁有个铜边退件盘。议程压在盘里。",choices:[CLOSE]},
    "bronze-seating-agenda":{text:"议题是「露台摆椅方向」。下面印着两种席位。正式董事可投一票，观察席可以在场旁听。两栏都勾了供水。",
      choices:[{id:"inspect-pigeon-agenda",label:"核对议题和席位规则",advance:"agenda"},BACK]},
    "bronze-seating-choose":{text:"席牌机已经读到议程。发正式席牌会开启这一轮的投票。登记观察席，计票屏会记下到场。",
      choices:[{id:"seat-pigeon-director",label:"发正式董事席牌",advance:"choose",selection:"director"},
        {id:"seat-pigeon-observer",label:"登记观察席",advance:"choose",selection:"observer"},BACK]},
    "bronze-seating-file":{text:"这轮会议的回单已送回。纸上印了席位和结果，页脚还盖着一枚三趾脚印。",
      choices:[{id:"file-pigeon-minutes",label:"收起回单并归档",advance:"file"},BACK]},
    "bronze-seating-repeat":{text:"这轮回单已经归档。席位暂时清空，可以换一张牌，再开一次会。",
      choices:[{id:"repeat-pigeon-seating",label:"换张席牌，再开一轮",restart:"choose",next:"bronze-seating-choose"},BACK]},
    "bronze-seating-host-done":{text:"会计把那枚脚印当签名收了。你想换种席位的话，桌边的机器还开着。",choices:[CLOSE]}
  };

  function view(session,time){
    var phase=session.step(ID),outcome=session.outcome(ID);
    var playing=phase==="present",finished=phase==="file"||phase==="done";
    return {phase:phase,elapsed:finished?DURATION:playing?Math.min(DURATION,session.seconds(ID,time)):0,
      program:playing||finished?outcome?.selection:undefined,run:outcome?.run||0};
  }

  var MISSION={tasks:tasks,targets:targets,nodes:nodes};
  return Object.freeze({ID:ID,DURATION:DURATION,ZONES:ZONES,MISSION:MISSION,view:view});
});
