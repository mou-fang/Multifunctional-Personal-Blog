/* A repair errand connects the upper shopping lane to the Wellback communal washroom. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-fabric"):root.CityShuttleFabric,
    node?require("./city-shuttle-amenities"):root.CityShuttleAmenities,
    node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleWaterRoom=api;
})(typeof window!=="undefined"?window:globalThis,function(Fabric,Amenities,Actors){
  "use strict";
  var ROOM=Fabric.SIDE_ROOMS.find(function(room){return room.id==="shijing-wellback-water-bay";});
  var VISIT=Amenities.walk(ROOM),TAP=VISIT.visit.tap;
  var ID="wellback-running-water",KEEPER="wellback-water-keeper",SINK="wellback-still-tap",PART="wellback-brass-handle";
  var TEST_SECONDS=3.4;
  var CARETAKER={x:627.25,y:.421,z:1335.95,yaw:Math.PI*-.29};
  var SHOPKEEPER={x:618.46,y:.3775,z:1325.05,yaw:.18};
  var COUNTER={x:619.4,z:1325.05};
  var KEEPER_ZONE={x:626.95,y:2.061,z:1336.34},TAP_ZONE={x:628.45,y:2.061,z:ROOM.z};
  var COUNTER_ZONE={x:619.4,y:2.0175,z:1326.25};
  var DONE={id:"close",label:"结束对话"},BACK={id:"close",label:"收起观察"};
  var targets=[
    {id:KEEPER,kind:"person",label:"和水房的梁姨说话",speaker:"水房的梁姨",zone:KEEPER_ZONE,reach:1.72,requiresSight:true,actorId:KEEPER,taskId:ID,
      entry:{offer:"water-greet",inspect:"water-remind",collect:"water-directions",fit:"water-fit-remind",report:"water-report",done:"water-done"}},
    {id:SINK,kind:"object",label:"查看水槽的龙头",speaker:"井背巷街坊水房",zone:TAP_ZONE,reach:1.16,requiresSight:true,taskId:ID,
      entry:{inspect:"water-inspect",collect:"water-dry",fit:"water-fit",report:"water-works",done:"water-works"}},
    {id:PART,kind:"person",label:"向小周领黄铜手柄",speaker:"上横街杂货摊的小周",zone:COUNTER_ZONE,reach:1.54,requiresSight:true,actorId:"wellback-parts-keeper",taskId:ID,
      entry:{collect:"water-parts",fit:"water-parts-empty",report:"water-parts-empty",done:"water-parts-empty"}}
  ];
  var tasks=[{id:ID,title:"让井背巷水房重新出水",steps:[
    {id:"offer",status:"available",targetId:KEEPER,instruction:"去石井围井背巷的街坊水房，在门口找梁姨。"},
    {id:"inspect",status:"active",targetId:SINK,instruction:"进水房，走到内侧水槽前检查中间的龙头。"},
    {id:"collect",status:"active",targetId:PART,instruction:"出水房右转，沿夹巷往北，到上横街路口左转。杂货摊在北侧，找小周领黄铜手柄。"},
    {id:"fit",status:"active",targetId:SINK,instruction:"沿原路回到水槽前，把黄铜手柄安到龙头上，开启试水。"},
    {id:"test",status:"active",marker:TAP_ZONE,instruction:"水正在流入槽里，等几秒看水流稳不稳。",
      advanceWhen:function(context){return context.elapsed>=TEST_SECONDS;}},
    {id:"report",status:"active",targetId:KEEPER,instruction:"试水结束。到门内北侧告诉梁姨，水房可以重新开放。"},
    {id:"done",status:"complete",instruction:"井背巷水房已恢复开放，居民可以继续用水。"}
  ]}];
  var nodes={
    "water-greet":{text:"楼上住户都来这儿洗东西。正中的龙头掉了个手柄，有人把桶留在门边等着。劳驾帮我看一下？",
      choices:[{id:"help-water-room",label:"我去看水槽",advance:"offer",next:"water-remind"},DONE]},
    "water-remind":{text:"进门靠里，三只龙头里正中那只。",choices:[DONE]},
    "water-inspect":{text:"中间龙头的手柄断了，旁边放着写有「小周」的维修单。",
      choices:[{id:"read-water-tag",label:"记下备件，去找小周",advance:"inspect"},BACK]},
    "water-dry":{text:"正中那只龙头缺少手柄。上横街北侧的小周已经留了备件。",choices:[BACK]},
    "water-directions":{text:"从房里出去往右，走到上横街再往左。小周的杂货摊就在北边。",choices:[DONE]},
    "water-parts":{text:"就是盒里这只，梁姨昨天留了纸条。她圈了三遍「不用包」，我还是给你拴根绳，免得它自己又滚回下水道。",
      choices:[{id:"take-brass-handle",label:"拿走黄铜手柄",advance:"collect",next:"water-parts-empty"},DONE]},
    "water-parts-empty":{text:"手柄已经拿走了。回去时小心门槛，刚有人擦过地。",choices:[DONE]},
    "water-fit-remind":{text:"拿来了？安到中间那只龙头上，试一下水就好。",choices:[DONE]},
    "water-fit":{text:"手柄和中间龙头吻合，水槽下的排水口留着位置。",
      choices:[{id:"fit-and-test-water",label:"装上手柄并试水",advance:"fit"},BACK]},
    "water-works":{text:"手柄牢稳，试水顺利流进了水槽。",choices:[BACK]},
    "water-report":{text:"我在门口就听见水声了。等楼上的人下来，这只桶就终于有机会做点桶该做的事了。",
      choices:[{id:"reopen-water-room",label:"水流稳了，可以开门",advance:"report",next:"water-done"},DONE]},
    "water-done":{text:"水房照常开。给你留了个干净的桶，要用的时候自己来拿。",choices:[DONE]}
  };
  var MISSION={tasks:tasks,targets:targets,nodes:nodes};
  var BRASS=[.57,.397,.18],STEEL=[.24,.30,.29],WOOD=[.38,.31,.245],BOX=[.45,.337,.22];
  var METAL={material:21,solid:false};
  var PROFILES=[
    {...Actors.PROFILES[21],top:[.31,.42,.40],bottom:[.34,.323,.283],bag:false},
    {...Actors.PROFILES[5],top:[.57,.39,.28],bottom:[.23,.30,.30],bag:false}
  ];
  function author(b){
    b.site("parts-counter","井背巷上横街杂货摊",COUNTER.x,COUNTER.z,"窄巷里带工具挂钩和备件铁盒的小摊",function(b){
      b.part("countertop",0,.97,0,1.12,.145,.51,WOOD,{material:26});
      for(var offset of [-.46,.46]){
        b.part("leg-"+offset,offset,.663,0,.086,.54,.392,STEEL,{material:21});
        b.part("boot-"+offset,offset,.42,0,.12,.08,.42,[.19,.23,.23],METAL);
      }
      b.part("lower-board",0,.554,0,.92,.082,.37,WOOD,{material:26});
      b.part("tin-box",.035,1.10,.034,.45,.123,.274,BOX,{material:21});
      b.part("box-label",.043,1.127,.175,.24,.063,.012,[.74,.70,.52],METAL);
      for(var i=0;i<3;i++){
        b.part("envelope-"+i,-.27,1.062+i*.024,-.062,.30-i*.011,.022,.20,[.62,.50,.34],{material:26,solid:false});
      }
    });
  }
  function view(step,elapsed){
    return {draw:draw,visitorRoute:VISIT.id,allowWash:step==="done",installed:["test","report","done"].includes(step),
      testing:step==="test",elapsed:elapsed,hasStock:["offer","inspect","collect"].includes(step)};
  }
  function draw(b,camera,time,service,audio,events){
    function near(x,z,range){return Math.hypot(camera[0]-x,camera[2]-z)<range;}
    if(near(CARETAKER.x,CARETAKER.z,85)){
      Actors.drawPerson(b,KEEPER,CARETAKER,PROFILES[0],service.allowWash?"wait":"vendor",time,0,Math.hypot(camera[0]-CARETAKER.x,camera[2]-CARETAKER.z),0);
    }
    if(near(SHOPKEEPER.x,SHOPKEEPER.z,85)){
      Actors.drawPerson(b,"wellback-parts-keeper",SHOPKEEPER,PROFILES[1],"vendor",time,0,Math.hypot(camera[0]-SHOPKEEPER.x,camera[2]-SHOPKEEPER.z),0);
    }
    if(near(COUNTER.x,COUNTER.z,22)&&service.hasStock){
      b.site("water-handle-stock","杂货摊的黄铜手柄",COUNTER.x,COUNTER.z,"领到备件后，铁盒内留下空位",function(b){
        b.cylinder("brass-hub",.035,1.186,.031,.069,.052,.060,BRASS,METAL);
        b.part("cross-grip",.035,1.219,.031,.168,.033,.034,BRASS,METAL);
        b.beam("cord",[-.026,1.201,.012],[-.109,1.186,-.073],.017,[.50,.34,.24],METAL);
      });
    }
    if(!near(TAP[0],TAP[2],18))return;
    b.site("wellback-tap-repair","井背巷龙头试水",TAP[0],TAP[2],"独立的黄铜手柄、试水水柱和水槽内逐帧移动的水滴",function(b){
      var meterAngle=service.testing?-.82+Math.min(1,service.elapsed*1.7)*1.48:service.installed?.66:-.82;
      b.beam("meter-needle",[.493,1.82,.52],[.493,1.82+Math.cos(meterAngle)*.086,.52+Math.sin(meterAngle)*.086],
        .012,service.installed?[.25,.42,.32]:[.50,.24,.17],METAL);
      if(service.installed){
        b.cylinder("new-hub",.336,1.518,0,.050,.036,.047,BRASS,METAL);
        b.part("new-handle",.336,1.550,0,.151,.039,.046,BRASS,METAL);
        b.part("handle-centre",.336,1.576,0,.044,.014,.041,[.81,.70,.46],METAL);
      }else{
        b.part("repair-tag",-.08,1.182,.28,.19,.011,.13,[.72,.61,.37],{material:26,solid:false,yaw:-.14});
      }
      if(service.testing){
        var depth=TAP[1]-TAP[3],pressure=Math.min(1,service.elapsed*2.9+.25);
        b.cylinder("test-stream",0,TAP[1]-depth*.5,0,.018*pressure,depth,.017*pressure,[.69,.82,.80],METAL);
        for(var i=0;i<5;i++){
          var fall=(time*7.5+i/5)%1;
          b.ball("test-drop-"+i,Math.sin(i*3.7)*.011,TAP[1]-depth*fall,Math.cos(i*3.7)*.01,.019,.018,.015,[.70,.84,.82],METAL);
        }
        for(var ring of [0,1]){
          var spread=(time*2.7+ring*.5)%1;
          b.cylinder("ripple-"+ring,.03,TAP[3]+.009+ring*.002,0,Math.max(.015,spread*.17),.004,Math.max(.015,spread*.133),
            [.42,.56,.53],{material:16,solid:false});
        }
        audio.push({id:"wellback-water-test",kind:"water",x:TAP[0],y:TAP[1],z:TAP[2],gain:.43,radius:8,pitch:1.4});
      }
    });
    events.push({id:ID,kind:"street-life",phase:service.testing?"testing":service.allowWash?"open":"idle",
      x:ROOM.x,y:.421,z:ROOM.z,label:service.testing?"井背巷水房 · 正在试水":service.allowWash?"井背巷水房 · 恢复开放":"井背巷水房 · 暂停供水",range:4.5});
  }
  return Object.freeze({ID:ID,ROOM:ROOM,VISIT:VISIT,MISSION:MISSION,TEST_SECONDS:TEST_SECONDS,author:author,view:view});
});
