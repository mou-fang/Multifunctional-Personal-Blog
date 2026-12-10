/* A local job joins the exhibit walk, a repair shop and a working municipal printer. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-icey-neighborhood"):root.CityShuttleIceyNeighborhood,
    node?require("./city-shuttle-icey-visitors"):root.CityShuttleIceyVisitors,
    node?require("./city-shuttle-icey-arts"):root.CityShuttleIceyArts);
  if(node)module.exports=api;
  if(root)root.CityShuttleIceyErrand=api;
})(typeof window!=="undefined"?window:globalThis,function(Neighborhood,Visitors,Arts){
  "use strict";

  var ID="icey-wrong-arrow", REPAIR="icey-route-repair", TICKET="icey-detour-counter";
  var ATTENDANT=Visitors.ATTENDANT, GUIDE=ATTENDANT.id;
  var DESK=Neighborhood.STATIONS.ticket, BENCH=Neighborhood.STATIONS.repair;
  var SHOP="exhibit/icey-market-arcade/";
  var OPTICAL=Arts.STATIONS.optical,MASKS=Arts.STATIONS.masks;
  var DISPLAY_CHOICES=Object.freeze({"icey-display-follow":"follow","icey-display-reverse":"reverse"});
  var PRINT_TIME=2.4;
  var CLOSE={id:"close",label:"结束对话"}, BACK={id:"close",label:"收起观察"};
  var guideZone={x:ATTENDANT.x,y:ATTENDANT.y+1.36,z:ATTENDANT.z-.28};
  var repairZone=BENCH.use;
  var ticketZone=DESK.use;
  var targets=[
    {id:GUIDE,kind:"person",label:"和罗栖交谈",speaker:ATTENDANT.name,zone:guideZone,reach:1.95,
      requiresSight:true,actorId:GUIDE,taskId:ID,entry:{offer:"icey-route-offer",repair:"icey-route-directions",
        file:"icey-route-east",printing:"icey-route-east",claim:"icey-route-east",done:"icey-route-thanks"}},
    {id:REPAIR,kind:"object",label:"检查维修台的箭头",speaker:"箭头维修铺",zone:repairZone,reach:2.1,
      requiresSight:true,objectId:SHOP+BENCH.prop,taskId:ID,entry:{offer:"icey-route-locked",repair:"icey-route-align",
        file:"icey-route-aligned",printing:"icey-route-aligned",claim:"icey-route-aligned",done:"icey-route-aligned"}},
    {id:TICKET,kind:"object",label:"操作反向通行柜",speaker:"反向通行柜",zone:ticketZone,reach:2.1,
      requiresSight:true,objectId:SHOP+DESK.prop,taskId:ID,entry:{offer:"icey-route-out",repair:"icey-route-out",
        file:"icey-route-file",printing:"icey-route-print",claim:"icey-route-claim",done:"icey-route-receipt"}},
    {id:OPTICAL.id,kind:"object",label:"操作《艾希》光学校准台",speaker:OPTICAL.name,
      zone:{x:OPTICAL.x,y:OPTICAL.y+1.38,z:OPTICAL.z},reach:OPTICAL.reach,requiresSight:true,entry:"icey-optical-plaque"},
    {id:MASKS.id,kind:"object",label:"阅读《艾希：续》面谱册",speaker:MASKS.name,
      zone:{x:MASKS.x,y:MASKS.y+1.38,z:MASKS.z},reach:MASKS.reach,requiresSight:true,entry:"icey-masks-plaque"}
  ];
  var tasks=[{id:ID,title:"给走错的箭头办张证",steps:[
    {id:"offer",status:"available",targetId:GUIDE,instruction:"从展街入口过正中的短桥，在蓝色路标东侧找检票员罗栖。"},
    {id:"repair",status:"active",targetId:REPAIR,instruction:"到展台后方的骑楼，往西去箭头维修铺，在蓝色终端前检查反装的箭头。"},
    {id:"file",status:"active",targetId:TICKET,instruction:"沿骑楼往东，去黑底白边的反向通行柜打印通行条。"},
    {id:"printing",status:"active",marker:ticketZone,instruction:"通行条正在出票，留意柜台下方的接纸盘。",
      advanceWhen:function(context){return context.elapsed>=PRINT_TIME;}},
    {id:"claim",status:"active",targetId:TICKET,instruction:"通行条已落到盘里。站在柜前按 E 拿走。"},
    {id:"done",status:"complete",instruction:"已为这块箭头取得反向通行资格。"}
  ]}];
  var nodes={
    "icey-route-offer":{text:"骑楼那边有块箭头装反了。修当然能修，可它说自己往西走了八年，没走错。帮它办张反向通行条？",
      choices:[{id:"help-icey-arrow",label:"我去给它办证",advance:"offer",next:"icey-route-directions"},CLOSE]},
    "icey-route-directions":{text:"展台后边有两条穿到骑楼的通道。找西头架着电路板的铺子，按住箭身转半圈就行。别把整面墙转过去。",
      choices:[CLOSE]},
    "icey-route-east":{text:"复位了就拿维修台的校对结果去东头。那个柜子做事很慢，好处是它也只管自己的事。",choices:[CLOSE]},
    "icey-route-thanks":{text:"它的证办下来了。明天如果它又向反方向指，记得先问它的反方向是哪一边。",choices:[CLOSE]},
    "icey-route-locked":{text:"屏幕上的箭头贴反了。银色挂牌写着「请先向罗栖登记」。",choices:[BACK]},
    "icey-route-align":{text:"对照电路板可知，两排发光段其实是同一块箭头。原正向触点在它的背面。",
      choices:[{id:"align-icey-arrow",label:"复位箭头，读取校对结果",advance:"repair"},BACK]},
    "icey-route-aligned":{text:"新的方向与白色校准灯同时点亮。台面上写着「骑楼东侧可打印」。",choices:[BACK]},
    "icey-route-out":{text:"屏幕停在「请先提供已校准的箭头」。出口下方有个空接纸盘。",choices:[BACK]},
    "icey-route-file":{text:"方向已校准。分类端列出两个选项，票面会同时注明来和去。",
      choices:[{id:"print-follow-slip",label:"按指示走，打印一张",advance:"file",next:"icey-route-follow"},
        {id:"print-detour-slip",label:"走反方向，也打印一张",advance:"file",next:"icey-route-detour"},BACK]},
    "icey-route-follow":{text:"系统登记为「主动配合」。收起面板后，纸带会从出纸口落下。",choices:[BACK]},
    "icey-route-detour":{text:"系统登记为「逆向配合」。旁白要求加收一次回头费，柜台直接驳回了。收起面板后看接纸盘。",choices:[BACK]},
    "icey-route-print":{text:"纸带正在通过滚轮。盘子会接住，先把手放外面。",choices:[BACK]},
    "icey-route-claim":{text:"最上面一栏写着「此向有效」，把票翻过来还是同一句。",
      choices:[{id:"claim-icey-slip",label:"拿走双向通行条",advance:"claim",next:"icey-route-receipt"},BACK]},
    "icey-route-receipt":{text:"柜台又亮起「空闲」。这次它没有追问你，究竟哪一边才是你的正向。",choices:[BACK]},
    "icey-optical-plaque":{text:"投影器把同一束光折成两条路线。请选择箭头方向，看看墙面那一头的信号。",
      choices:[{id:"icey-display-follow",label:"让它顺着指示",next:"icey-optical-forward"},
        {id:"icey-display-reverse",label:"把指示转向",next:"icey-optical-reverse"},BACK]},
    "icey-optical-forward":{text:"按你的选择打开了正向信号。旁白刚准备说「正如我所料」，通讯员替它点了静音。",choices:[BACK]},
    "icey-optical-reverse":{text:"馆墙亮起反向箭头。系统坚持记录为正向，因为表里只有「正向」这一列。",choices:[BACK]},
    "icey-masks-plaque":{text:"这些是馆员创作的面谱。两组刻痕可能来自不同的人，也可能只是上一轮把脸戴歪了。",
      choices:[{id:"icey-open-mask-index",label:"查看最后一张面谱的登记",next:"icey-masks-index"},BACK]},
    "icey-masks-index":{text:"编号从 01 排到 07，最后一张还叫 01。代班馆员留了一句：「编号没印错，我们又排回来了。」",choices:[BACK]}
  };
  var MISSION={tasks:tasks,targets:targets,nodes:nodes};
  var BLUE=[.25,.60,1], WHITE=[.88,.94,1], PAPER=[.82,.89,1], INK=[.08,.15,.27];
  var DISPLAY={material:6,emission:.96,solid:false}, PROP={material:26,solid:false};

  function draw(b,camera,step,seconds,audio){
    var aligned=["file","printing","claim","done"].includes(step);
    if(Math.hypot(camera[0]-BENCH.x,camera[1]-BENCH.y,camera[2]-BENCH.z)<32){
      var phase=step==="file"?Math.min(1,seconds/.85):aligned?1:0;
      var theta=Math.PI*(1-phase*phase*(3-2*phase)), sine=Math.sin(theta), cosine=Math.cos(theta);
      var z=BENCH.z-.105, y=BENCH.y;
      b.site("icey-repair-sign","维修铺在校准的箭头",BENCH.x,z,"在蓝色屏面上转动的线路箭头",function(b){
        function point(x,offset){return [x*cosine-offset*sine,y+x*sine+offset*cosine,0];}
        var tip=point(.33,0), tint=aligned?WHITE:BLUE;
        b.beam("stem",point(-.33,0),tip,.039,tint,DISPLAY);
        b.beam("upper",point(.17,.16),tip,.039,tint,DISPLAY);
        b.beam("lower",point(.17,-.16),tip,.039,tint,DISPLAY);
      });
    }
    if(!["printing","claim"].includes(step)||
      Math.hypot(camera[0]-DESK.x,camera[1]-DESK.y,camera[2]-DESK.z)>30)return;
    var slot=Neighborhood.RECEIPT, t=step==="claim"?PRINT_TIME:seconds;
    var feed=Math.max(.06,Math.min(1,t/.98)), fall=Math.min(1,Math.max(0,(t-1.13)/.82));
    var h=.20*feed, hanging=slot.y-h*.5;
    var center=hanging+(slot.trayY+.024-hanging)*fall*fall;
    var angle=fall*Math.PI*.47, z=slot.z-.092-fall*.032;
    b.site("icey-live-receipt","反向通行柜的纸条",slot.x,z,"票从出纸口滑下，落入接纸盘",function(b){
      b.part("paper",0,center,0,.265,h,.012,PAPER,{...PROP,pitch:angle});
      for(var n=0;n<3;n++){
        var offset=h*(.25-.25*n);
        b.part("line-"+n,-.032,center+Math.cos(angle)*offset,-.009+Math.sin(angle)*offset,
          .126-n*.016,.012,.003,INK,{...PROP,pitch:angle});
      }
    });
    if(step==="printing"&&seconds>1.43&&seconds<1.78)audio.push({
      id:"icey-printer-stamp",kind:"trail-stamp",x:slot.x,y:slot.y,z:slot.z,gain:.54,pitch:.96,radius:18,oneShot:true,event:1
    });
  }
  return Object.freeze({ID:ID,MISSION:MISSION,draw:draw,DISPLAY_CHOICES:DISPLAY_CHOICES});
});
