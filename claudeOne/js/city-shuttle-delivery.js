/* A repair-shop parcel goes across Rain Avenue in the actual street taxi. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleDelivery=api;
})(typeof window!=="undefined"?window:globalThis,function(A){
  "use strict";
  var ID="rain-parcel",CAR="rain-taxi";
  var SOURCE={x:25.6,y:1.99,z:112},PICKUP={x:25.6,y:1.99,z:114.6};
  var BAY={x:8.2,y:.23,z:44},GOAL={x:25.5,y:1.99,z:44};
  var CLOSE={id:"close",label:"结束对话"};
  var SPAWN={id:"rain-parcel-start",name:"雨巷大道 · 旧钟表摊",x:23.8,y:.35,z:112,yaw:Math.PI*.5,pitch:-.09};
  function inBay(car){
    return car&&Math.abs(car.pose.x-BAY.x)<1.9&&Math.abs(car.pose.z-BAY.z)<5.85&&
      Math.abs(car.pose.y-BAY.y)<.7&&Math.abs(Math.sin(car.pose.yaw))<.22;
  }
  function trunk(context){
    var car=context.road?.(CAR);
    if(!car)return null;
    var p=car.pose;
    return {x:p.x-Math.sin(p.yaw)*2.98,y:p.y+1.65,z:p.z-Math.cos(p.yaw)*2.98};
  }
  function drawAtBay(context){return !context.vehicle&&inBay(context.road?.(CAR));}
  var targets=[
    {id:"rain-clockmaker",kind:"person",label:"和修钟师傅说话",speaker:"雨巷修钟师傅",zone:SOURCE,reach:1.55,taskId:ID,
      entry:{offer:"parcel-offer",collect:"parcel-shop-reminder",load:"parcel-shop-reminder",drive:"parcel-shop-reminder",unload:"parcel-shop-reminder",hand:"parcel-shop-reminder",done:"parcel-finished"}},
    {id:"rain-clock-crate",kind:"object",label:"查看待送木箱",speaker:"待送木箱",zone:PICKUP,reach:1.52,taskId:ID,
      entry:{collect:"parcel-pickup"}},
    {id:"rain-clock-trunk",kind:"object",label:"打开出租车后备箱",speaker:"蓝色出租车",locate:trunk,reach:1.64,taskId:ID,
      entry:{load:"parcel-load",unload:"parcel-unload"}},
    {id:"rain-exchange-desk",kind:"person",label:"和展厅前台说话",speaker:"丝带展厅前台",zone:GOAL,reach:1.55,taskId:ID,actorId:"rain-gallery-receiver",
      entry:{offer:"parcel-waiting",collect:"parcel-waiting",load:"parcel-waiting",drive:"parcel-waiting",unload:"parcel-waiting",hand:"parcel-arrival",done:"parcel-finished"}}
  ];
  var tasks=[{id:ID,title:"给展厅送一座慢钟",steps:[
    {id:"offer",status:"available",targetId:targets[0].id,instruction:"去雨巷大道的旧钟表摊找修钟师傅。"},
    {id:"collect",status:"active",targetId:targets[1].id,instruction:"到钟表摊靠南的木箱旁，取走要送的钟。"},
    {id:"load",status:"active",targetId:targets[2].id,instruction:"从摊前过路沿，到蓝色出租车车尾把木箱放进后备箱。"},
    {id:"drive",status:"active",marker:BAY,vehicleId:CAR,instruction:"接管同一辆出租车，沿大道开到丝带展厅门外的铜色标线内。",
      advanceWhen:function(c){return c.vehicle?.id===CAR&&inBay(c.vehicle)&&Math.abs(c.vehicle.speed)<.65&&(c.driven?.(CAR)||0)>=45;}},
    {id:"unload",status:"active",targetId:targets[2].id,marker:BAY,vehicleId:CAR,instruction:"把车停稳，按 E 下车，再到车尾取回木箱。"},
    {id:"hand",status:"active",targetId:targets[3].id,instruction:"提着木箱走过路沿，到丝带展厅找前台。"},
    {id:"done",status:"complete",instruction:"慢钟已经在展厅展台上。"}
  ]}];
  var nodes={
    "parcel-offer":{text:"这座钟每天慢十七秒，我修好了齿轮，展厅偏说那是作品的一部分。麻烦用门口那辆蓝车送过去，车钥匙就在车上。",
      choices:[{id:"accept-parcel",label:"我来送这座钟",advance:"offer",next:"parcel-shop-reminder"},CLOSE]},
    "parcel-shop-reminder":{text:"木箱就在摊子南头。从车尾装箱，往北开，展厅门外有铜色停车线。",choices:[CLOSE]},
    "parcel-pickup":{text:"箱盖贴着一张单子，写着「易碎」和「慢一点」。",
      choices:[{id:"take-parcel",label:"提起木箱",advance:"collect",allowed:function(context){return !context.carry;},unavailable:"请先放下手上的东西。"},CLOSE]},
    "parcel-load":{text:"后备箱里铺了条旧毯子，正好给这座钟垫底。",
      choices:[{id:"load-parcel",label:"把木箱放进后备箱",advance:"load"},CLOSE]},
    "parcel-unload":{text:"木箱还在毯子上，没挪过位置。",
      choices:[{id:"unload-parcel",label:"取回木箱",advance:"unload",allowed:function(context){return !context.carry&&drawAtBay(context);},unavailable:"请空出双手，并把车沿大道方向停在展厅外的铜色标线内。"},CLOSE]},
    "parcel-waiting":{text:"我们等的是修好以后依旧走慢的那座钟。展台已经空出来了。",choices:[CLOSE]},
    "parcel-arrival":{text:"到了。时间走得慢一点，参观的人就能多待一会儿。只能这么解释，不然财务会来问分秒。",
      choices:[{id:"give-parcel",label:"把慢钟交给前台",advance:"hand",next:"parcel-finished"},CLOSE]},
    "parcel-finished":{text:"钟已经摆上了。开幕时间照旧，不过请看门口那只准的。",choices:[CLOSE]}
  };
  var MISSION={tasks:tasks,targets:targets,nodes:nodes};
  function carrying(step){return step==="load"||step==="hand";}
  var GREEN=[.27,.36,.31],RUST=[.41,.24,.18],WOOD=[.39,.30,.218],COPPER=[.62,.44,.255],IVORY=[.75,.76,.70];
  var METAL={material:21},TILE={material:24,wx:.7,wy:.62},PROP={solid:false};
  function curbLink(b,z){
    b.part("level-crossing",-8.03,.205,z,5.48,.27,7.15,[.42,.45,.44],TILE);
    for(var i=-2;i<=2;i++)b.part("traction-strip-"+i,-7.8,.343,z+i*1.13,3.2,.008,.042,[.46,.49,.47],PROP);
  }
  function clock(b,id,x,y,z,r,tint){
    var face={yaw:Math.PI/2,pitch:Math.PI/2,solid:false};
    b.cylinder(id+"-case",x,y,z,r,.087,r,tint,{...face,material:21});
    b.cylinder(id+"-dial",x-.048,y,z,r*.83,.009,r*.83,IVORY,face);
    for(var i=0;i<12;i++){
      var a=i*Math.PI/6,u=Math.sin(a)*r,v=Math.cos(a)*r;
      b.beam(id+"-mark-"+i,[x-.057,y+v*.69,z+u*.69],[x-.057,y+v*.78,z+u*.78],r*.043,RUST,PROP);
    }
    b.beam(id+"-minute",[x-.062,y,z],[x-.062,y+r*.39,z-r*.43],r*.075,[.2,.24,.23],PROP);
    b.beam(id+"-hour",[x-.063,y,z],[x-.063,y+r*.18,z+r*.30],r*.119,[.25,.17,.12],PROP);
    b.ball(id+"-pin",x-.068,y,z,.008,r*.079,r*.079,COPPER,PROP);
  }
  function author(b){
    b.site("clock-stall","雨巷旧钟表摊",25,112,"窄工作台、旧雨檐和摆过几轮生意的修钟摊",function(b){
      curbLink(b,2);
      b.part("patched-floor",3,.34,0,6,.055,9,[.52,.48,.40],TILE);
      for(var z of [-3.8,3.6])b.part("awning-post-"+z,1.8,1.59,z,.095,2.55,.115,GREEN,METAL);
      b.part("canvas-roof",4.25,2.77,0,6.1,.14,8.5,[.49,.42,.28],{material:22,roll:-.07});
      b.part("seamed-canvas",3.85,2.84,-1.7,5.54,.017,3.0,[.39,.34,.27],{material:22,roll:-.07});
      b.part("back-board",6.5,1.47,0,.19,2.26,7.8,GREEN,{material:23});
      b.part("bench",2.31,.93,-.9,1.20,.18,4.32,WOOD,{material:26});
      for(var z of [-2.6,.8])b.part("bench-foot-"+z,2.31,.63,z,1.03,.53,.095,GREEN,METAL);
      b.part("parts-drawers",3.12,1.38,-2.54,.64,.66,1.22,RUST,{material:26});
      for(var i=0;i<6;i++)b.part("drawer-pull-"+i,2.789,1.17+i*.087,-2.54,.048,.025,.49,COPPER,METAL);
      var clocks=[[2.34,1.23,-2.2,.20],[2.57,1.32,-1.55,.28],[2.37,1.16,.18,.14]];
      clocks.forEach(function(c,i){clock(b,"bench-clock-"+i,...c,i===1?RUST:WOOD);});
      b.part("crate-stand",1.99,.62,2.6,.69,.48,.76,WOOD,{material:26});
      b.part("street-sign",.92,2.49,-.25,.10,.42,4.05,GREEN,METAL);
      b.text("shop-name","CLOCK REPAIR",.859,2.49,-.25,IVORY,.24,{yaw:-Math.PI/2});
    });
    b.site("clock-gallery","丝带展厅前台",25,44,"石材前台、蓝玻璃雨棚、独立展台和车旁落脚处",function(b){
      curbLink(b,0);
      for(var z of [-8,8]){
        b.part("parking-cross-"+z,-16.8,.239,z,5.6,.009,.087,COPPER,PROP);
      }
      for(var x of [-19.6,-14])b.part("parking-edge-"+x,x,.239,0,.086,.009,16,COPPER,PROP);
      b.part("stone-apron",5,.36,0,9.8,.071,10.0,[.61,.63,.61],TILE);
      for(var z of [-4.75,4.78])b.part("glass-support-"+z,2.0,1.92,z,.13,3.19,.13,COPPER,METAL);
      b.part("canopy-glass",5.03,3.43,0,7.15,.088,10.2,[.34,.55,.57],{material:16});
      for(var z of [-4.62,-.02,4.62])b.beam("canopy-rib-"+z,[1.48,3.406,z],[8.61,3.406,z],.11,COPPER,METAL);
      b.part("stone-desk",2.10,.82,-.4,.97,.91,3.22,[.61,.64,.61],TILE);
      b.part("bronze-desk-cap",2.10,1.29,-.4,1.05,.074,3.30,COPPER,METAL);
      b.part("exhibit-plinth",5.19,.865,2.9,1.32,1.02,1.29,[.67,.69,.64],TILE);
      b.part("plinth-tag",5.13,1.42,2.32,.42,.045,.23,[.34,.42,.43],{pitch:-.17,material:21});
      b.part("gallery-sign",1.64,2.91,0,.10,.37,4.5,[.18,.29,.30],METAL);
      b.text("gallery-name","RIBBON GALLERY",1.57,2.91,0,IVORY,.25,{yaw:-Math.PI/2});
    });
  }
  function crate(b,x,y,z,yaw){
    b.site("clock-crate","包起来的慢钟",x,z,"一只随交接进度和实际车身移动的旧木箱",function(b){
      b.part("wood",0,y,0,.52,.42,.40,[.54,.37,.216],{material:26,yaw:yaw,solid:false});
      for(var dx of [-.15,.15]){
        b.part("strap-"+dx,dx*Math.cos(yaw),y+.215,dx*-Math.sin(yaw),.047,.014,.41,[.176,.199,.188],{material:21,yaw:yaw,solid:false});
      }
      b.part("paper",0,y+.224,.04,.22,.013,.15,IVORY,{yaw:yaw,solid:false});
    });
  }
  function draw(b,camera,time,scene){
    function near(x,z,limit){return Math.hypot(camera[0]-x,camera[2]-z)<limit;}
    if(near(28.75,111.76,190))A.drawPerson(b,"rain-clockmaker",{x:28.75,y:.37,z:111.76,yaw:-Math.PI/2},
      { ...A.PROFILES[7],top:[.39,.32,.27],bottom:[.25,.30,.27]},"vendor",time,0,Math.hypot(camera[0]-28.75,camera[2]-111.76),0);
    if(near(28.52,43.52,190))A.drawPerson(b,"rain-gallery-receiver",{x:28.52,y:.39,z:43.52,yaw:-Math.PI/2},
      {...A.PROFILES[4],top:[.27,.40,.45],bottom:[.22,.255,.26]},"wait",time,0,Math.hypot(camera[0]-28.52,camera[2]-43.52),0);
    if(["offer","collect"].includes(scene.step)&&near(26.98,114.6,180))crate(b,26.98,1.06,114.6,0);
    if(scene.player?.parcel){
      var p=scene.player,yaw=p.bodyYaw??p.yaw;
      crate(b,p.x+Math.sin(yaw)*.48,p.y+1.01-.26*(p.crouch||0),p.z-Math.cos(yaw)*.48,Math.PI-yaw);
    }
    if(["drive","unload"].includes(scene.step)){
      var car=scene.road?.(CAR);
      if(car){var p=car.pose,x=p.x-Math.sin(p.yaw)*1.43,z=p.z-Math.cos(p.yaw)*1.43;if(near(x,z,160))crate(b,x,p.y+.72,z,p.yaw);}
    }
    if(scene.step==="done"&&near(30.19,46.9,130)){
      b.site("clock-exhibit","展厅慢钟",30.19,46.9,"完成交付后的展品固定在丝带展厅展台上",function(b){
        clock(b,"slow-clock",0,1.79,0,.34,COPPER);
        b.part("clock-base",0,1.43,.012,.64,.048,.32,COPPER,METAL);
      });
    }
  }
  return Object.freeze({ID:ID,CAR:CAR,SPAWN:SPAWN,MISSION:MISSION,carrying:carrying,author:author,draw:draw});
});
