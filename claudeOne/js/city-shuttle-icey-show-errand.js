/* A printed request card lets the visitor choose the next number at the plaza stage. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-icey-arts"):root.CityShuttleIceyArts,
    node?require("./city-shuttle-icey-show"):root.CityShuttleIceyShow);
  if(node)module.exports=api;
  if(root)root.CityShuttleIceyShowErrand=api;
})(typeof window!=="undefined"?window:globalThis,function(Arts,Show){
  "use strict";

  var ID="icey-plaza-request", VENDOR="icey-plaza-print-vendor", CONSOLE="icey-plaza-show-console";
  var vendor=Arts.SOCIAL_PLAZA.vendors[1];
  var vendorZone={x:vendor[0],y:1.88,z:vendor[2]-1.55};
  var counter={x:vendor[0],z:vendor[2]-1.66,y:1.292};
  var station=Show.STAGE.interaction;
  var CLOSE={id:"close",label:"结束对话"}, LEAVE={id:"close",label:"回到广场"};
  var targets=[
    {id:VENDOR,kind:"person",label:"和明信片摊主兰隽交谈",speaker:"兰隽",actorId:VENDOR,zone:vendorZone,reach:1.95,
      taskId:ID,requiresSight:true,entry:{offer:"icey-show-offer",collect:"icey-show-pickup",choose:"icey-show-directions",
        playing:"icey-show-away",done:"icey-show-vendor-done"}},
    {id:CONSOLE,kind:"object",label:"使用广场点歌台",speaker:"街演广场 · 点歌台",zone:station,reach:1.85,
      taskId:ID,requiresSight:true,entry:{offer:"icey-show-no-card",collect:"icey-show-no-card",
        choose:"icey-show-programs",done:"icey-show-done"}}
  ];
  var tasks=[{id:ID,title:"一首走反方向的歌",restartAt:"choose",steps:[
    {id:"offer",status:"available",targetId:VENDOR,instruction:"到街演广场的明信片摊，和旁边的兰隽交谈。"},
    {id:"collect",status:"active",targetId:VENDOR,instruction:"兰隽把点歌卡留在摊上。留在车前按 E 拿走。"},
    {id:"choose",status:"active",targetId:CONSOLE,instruction:"带着卡去舞台前的点歌台，选顺放或倒放。"},
    {id:"playing",status:"active",marker:station,instruction:"看舞台的走位灯、歌手和小丑完成点歌表演。",
      advanceWhen:function(context){return context.elapsed>=Show.DURATION;}},
    {id:"done",status:"complete",instruction:"已为街演广场点过一首歌。回到点歌台可换个顺序再演。"}
  ]}];
  var nodes={
    "icey-show-offer":{text:"舞台今晚试了个新按钮。按顺放，闻弦先唱。按倒放，关棱先扔球。旁白坚持说节目只能从前往后排，我就多印了几张卡。要一张吗？",
      choices:[{id:"reserve-icey-show-card",label:"请帮我留一张点歌卡",advance:"offer"},CLOSE]},
    "icey-show-pickup":{text:"蓝边那张给你。上面两枚箭头都盖了章，谁先演你说了算。",
      choices:[{id:"take-icey-show-card",label:"拿走蓝边点歌卡",advance:"collect",next:"icey-show-directions"},CLOSE]},
    "icey-show-directions":{text:"沿着广场往东走，点歌台在小舞台前，站在台下就能够到。卡可以再用，别被机器收进纸箱。",
      choices:[CLOSE]},
    "icey-show-away":{text:"点歌台已经亮了。等响过最后一声铃，来回头看这只箭头有没有偷懒。",choices:[CLOSE]},
    "icey-show-vendor-done":{text:"节目单还贴在老地方。刚才有人看完倒放，鼓掌也试着从合起来开始，后来还是改回来了。",choices:[CLOSE]},
    "icey-show-no-card":{text:"读卡口亮着。旁边的小字写着「卡在明信片摊，点歌台不卖卡」。",choices:[LEAVE]},
    "icey-show-programs":{text:"读卡成功。你想让哪一个人先开始？按下按钮后看舞台。",
      choices:[{id:"play-icey-show-forward",label:"顺放，歌手先开场",advance:"choose",selection:"forward"},
        {id:"play-icey-show-reverse",label:"倒放，小丑先开场",advance:"choose",selection:"reverse"},LEAVE]},
    "icey-show-done":{text:"刚才的点歌卡从退卡口出来了，下一次仍可使用。旁白还留着一个空白位置，等你把顺序再换一次。",
      choices:[{id:"repeat-icey-show",label:"拿着同一张卡再点一次",restart:"choose",next:"icey-show-programs"},LEAVE]}
  };
  var MISSION={tasks:tasks,targets:targets,nodes:nodes};
  var PAPER=[.75,.865,.995], BLUE=[.19,.40,.76], STROKE={material:21,solid:false};

  function drawCard(b,camera,phase){
    if(phase!=="collect"||Math.hypot(camera[0]-counter.x,camera[1]-counter.y,camera[2]-counter.z)>15)return;
    b.site("icey-plaza-request-card","兰隽留在柜台上的蓝边点歌卡",counter.x,counter.z,"取走后柜台露出空位",function(b){
      b.part("card-paper",0,counter.y,0,.244,.008,.175,PAPER,STROKE);
      b.part("card-edge",-.099,counter.y+.005,0,.018,.004,.17,BLUE,STROKE);
      for(var i=0;i<3;i++)b.part("card-mark-"+i,.021,counter.y+.006,(i-1)*.04,.112-i*.022,.006,.017,BLUE,STROKE);
    });
  }
  function view(session,time){
    var outcome=session.outcome(ID);
    return {phase:session.step(ID),elapsed:session.seconds(ID,time),program:outcome?.selection,run:outcome?.run||0};
  }
  return Object.freeze({ID:ID,MISSION:MISSION,view:view,drawCard:drawCard});
});
