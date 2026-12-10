/* The apiary harvest moves from the upper hives to the farmhouse courtyard. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-mountain-village.js"):root.CityShuttleMountainVillage);
  if(node)module.exports=api;
  if(root)root.CityShuttleApiaryErrand=api;
})(typeof window!=="undefined"?window:globalThis,function(Village){
  "use strict";
  var ID="shikan-honey-batch",CARRY_ID="shikan-honey-frame";
  var SPIN_SECONDS=6.4,POUR_SECONDS=2.5;
  var HOUSE_FLOOR=Village.LEVELS[4].y,APIARY_FLOOR=Village.LEVELS[5].y;

  function anchor(id,name,u,y,v,yaw=Village.YAW){
    var [x,y,z]=Village.at(u,y,v);
    return Object.freeze({id:id,name:name,x:x,y:y,z:z,yaw:yaw});
  }
  var HOST=anchor("shikan-honey-host","阿禾",-3.85,HOUSE_FLOOR,30.64);
  var PICKUP=anchor("shikan-honey-pickup","林缘备脾架",-10.15,APIARY_FLOOR,38.75);
  var EXTRACTOR=anchor("shikan-honey-extractor","手摇取蜜机",-2,HOUSE_FLOOR,32.45);
  var LABEL=anchor("shikan-honey-label","封瓶桌",-.65,HOUSE_FLOOR,32.33);
  var SPAWN=Object.freeze({...anchor("shikan-honey-start","青岬山谷 · 石坎村 · 蜂蜜装瓶",
    -3.60,HOUSE_FLOOR,29.60,-Village.YAW),pitch:-.10});

  function zone(anchor,height){
    return Object.freeze({x:anchor.x,y:anchor.y+height,z:anchor.z});
  }
  var extractorZone=zone(EXTRACTOR,1.20);
  var CLOSE={id:"close",label:"结束对话"},BACK={id:"close",label:"先等等"};
  var targets=[
    {id:HOST.id,kind:"person",label:"和养蜂人阿禾交谈",speaker:HOST.name,actorId:HOST.id,
      zone:zone(HOST,1.30),reach:1.65,requiresSight:true,taskId:ID,
      entry:{offer:"shikan-honey-offer",report:"shikan-honey-report",done:"shikan-honey-done"}},
    {id:PICKUP.id,kind:"object",label:"取一框备好的蜜脾",speaker:PICKUP.name,
      zone:zone(PICKUP,1.10),reach:1.65,requiresSight:true,taskId:ID,entry:{collect:"shikan-honey-pickup"}},
    {id:EXTRACTOR.id,kind:"object",label:"操作院里的手摇取蜜机",speaker:EXTRACTOR.name,
      zone:extractorZone,reach:1.75,requiresSight:true,taskId:ID,
      entry:{carry:"shikan-honey-spin",fill:"shikan-honey-fill"}},
    {id:LABEL.id,kind:"object",label:"封好蜜罐并贴签",speaker:LABEL.name,
      zone:zone(LABEL,1.20),reach:1.62,requiresSight:true,taskId:ID,entry:{label:"shikan-honey-label"}}
  ];
  var tasks=[{id:ID,title:"石坎村的第一罐蜜",steps:[
    {id:"offer",status:"available",targetId:HOST.id,instruction:"到石坎村农舍前找养蜂人阿禾。"},
    {id:"collect",status:"active",targetId:PICKUP.id,instruction:"沿农舍西侧的石坡走到上层蜂场，到备脾架前取一框蜜脾。"},
    {id:"carry",status:"active",targetId:EXTRACTOR.id,instruction:"捧着蜜脾沿石坡回农舍，把巢框装进院里的手摇取蜜机。"},
    {id:"spin",status:"active",marker:extractorZone,instruction:"在院里等摇柄停稳，取出的蜜会落进桶底。",
      advanceWhen:function(context){return context.elapsed>=SPIN_SECONDS;}},
    {id:"fill",status:"active",targetId:EXTRACTOR.id,instruction:"到取蜜机旁打开铜嘴，把蜜放进空玻璃罐。"},
    {id:"pour",status:"active",marker:extractorZone,instruction:"等玻璃罐装满，蜜线收住后再去封瓶桌。",
      advanceWhen:function(context){return context.elapsed>=POUR_SECONDS;}},
    {id:"label",status:"active",targetId:LABEL.id,instruction:"去旁边的封瓶桌，拧盖贴上石坎村的批次签。"},
    {id:"report",status:"active",targetId:HOST.id,instruction:"把装瓶的事告诉院里的阿禾。"},
    {id:"done",status:"complete",instruction:"这一罐蜜已装瓶贴签，留在石坎村的封瓶桌上。"}
  ]}];
  var nodes={
    "shikan-honey-offer":{text:"上面蜂场留了一框备好的蜜脾。沿院子西边的石坡上去拿，再搬回这台手摇桶。今天这批签我还没写，你来开第一罐？",
      choices:[{id:"accept-shikan-honey",label:"我来装第一罐",advance:"offer"},CLOSE]},
    "shikan-honey-pickup":{text:"这一框已备好，两侧木把可以托住。装瓶的院子在下一层，沿来时的石坡回去。",
      choices:[{id:"lift-shikan-honey-frame",label:"双手捧起蜜脾",advance:"collect",
        allowed:function(context){return !context.carry;},unavailable:"先放下手上的东西。"},BACK]},
    "shikan-honey-spin":{text:"桶盖已经掀开，巢框正好卡在转篮的槽里。",
      choices:[{id:"start-shikan-honey-extractor",label:"放进巢框，转动摇柄",advance:"carry",
        allowed:function(context){return context.carry===CARRY_ID;},unavailable:"先从上层备脾架取一框蜜脾。"},BACK]},
    "shikan-honey-fill":{text:"摇柄停了，空罐已经放在铜嘴下面。",
      choices:[{id:"bottle-shikan-honey",label:"打开铜嘴装蜜",advance:"fill"},BACK]},
    "shikan-honey-label":{text:"罐里的蜜已经平了。桌上的纸签印着石坎村，空出来的那格留给这一批。",
      choices:[{id:"label-shikan-honey",label:"封盖贴上批次签",advance:"label"},BACK]},
    "shikan-honey-report":{text:"我听见铜嘴关上了。今天这一罐顺利吗？",
      choices:[{id:"report-shikan-honey",label:"第一罐已装瓶贴签",advance:"report",next:"shikan-honey-done"},CLOSE]},
    "shikan-honey-done":{text:"那罐先留在桌上，晚些给修坡的几个人尝一尝。剩下的签带回屋，别让山风替我发货。",choices:[CLOSE]}
  };

  function carrying(phase){return phase==="carry";}
  function view(session,time){return {phase:session.step(ID),elapsed:session.seconds(ID,time)};}

  var MISSION={tasks:tasks,targets:targets,nodes:nodes};
  return Object.freeze({ID:ID,CARRY_ID:CARRY_ID,HOST:HOST,PICKUP:PICKUP,EXTRACTOR:EXTRACTOR,LABEL:LABEL,SPAWN:SPAWN,
    SPIN_SECONDS:SPIN_SECONDS,POUR_SECONDS:POUR_SECONDS,MISSION:MISSION,carrying:carrying,view:view});
});
