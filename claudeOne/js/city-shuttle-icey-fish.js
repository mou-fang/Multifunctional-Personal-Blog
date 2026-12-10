/* The arcade's misread order moves one prop from the kitchen to the chosen guest. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-icey-fish-sites"):root.CityShuttleIceyFishSites,
    node?require("./city-shuttle-actors"):root.CityShuttleActors,
    node?require("./city-shuttle-icey-visitors"):root.CityShuttleIceyVisitors);
  if(node)module.exports=api;
  if(root)root.CityShuttleIceyFish=api;
})(typeof window!=="undefined"?window:globalThis,function(S,A,Visitors){
  "use strict";

  var ID=S.ID,CARRY_ID=ID+"-tray",PREP=6.2,SERVE=8.0;
  var [TICKET,ARROW]=S.TABLES,SHOP=S.SHOP,COOK=S.COOK;
  var TABLE_TARGETS=Object.freeze({ticket:TICKET.id,arrow:ARROW.id});
  var END={id:"close",label:"回到骑楼"},LATER={id:"close",label:"先等等"};
  function choice(id,label,advance,extra){return {id:ID+"-"+id,label:label,advance:advance,...extra};}
  var nodes={
    "stone-fish-offer":{text:"石锅鱼啊，石锅鱼。03 桌点了鱼，机子偏说是 30。那边还真有人等着拍一口锅。先等我把鱼起锅，往哪边送你来选。",choices:[
      choice("cook","我来端这口锅","offer"),END]},
    "stone-fish-prep":{text:"再等一下，等我把锅从灶台挪到窗沿。叫号机喜欢抢答，听见 30 也先别走。",choices:[END]},
    "stone-fish-collect":{text:"锅在窗口，托盘可以双手端。近处 03 桌写着「吃饭」，长椅过去还有一桌 30 写着「拍完再吃」。",
      choices:[choice("by-ticket","照桌牌送去 03 桌","collect",{selection:"ticket",allowed:emptyHands,unavailable:"先交掉手上正在搬的东西。"}),
        choice("by-arrow","跟叫号箭头去 30 桌","collect",{selection:"arrow",allowed:emptyHands,unavailable:"先交掉手上正在搬的东西。"}),LATER]},
    "stone-fish-out":{text:"沿骑楼这边一直走，桌脚上有号牌。锅还热，小心端。",choices:[END]},
    "stone-fish-ticket":{text:"03。你看，我连围裙上的号码都印对了。放在蓝色锅垫上吧，趁热。",choices:[choice("set-ticket","放下石锅鱼","carry"),LATER]},
    "stone-fish-arrow":{text:"别揭盖，我要拍的是热气。说名字的时候请念三十，叫号机就会觉得自己没说错。",choices:[choice("set-arrow","把锅放进取景框","carry"),LATER]},
    "stone-fish-ticket-after":{text:"真香。今天最讲道理的是这块写对号码的桌牌。",choices:[END]},
    "stone-fish-arrow-after":{text:"等锅气聚成箭头，这张就能收工。别挡着，看它还想指去哪里。",choices:[END]},
    "stone-fish-done":{text:"锅到了。03 吃饭，30 拍锅气，我把两桌都写进菜单了。还可以再出一锅。",choices:[
      {id:ID+"-repeat",label:"再出一锅",restart:"offer",next:"stone-fish-offer"},END]}
  };
  function emptyHands(context){return !context.carry;}
  var MISSION={
    tasks:[{id:ID,title:"石锅鱼叫号跑偏",restartAt:"offer",steps:[
      {id:"offer",status:"available",targetId:SHOP.id,instruction:"到返程骑楼的石锅鱼档和阮汐说话。"},
      {id:"prep",status:"active",marker:SHOP.zone,instruction:"等阮汐把石锅端到窗口。",advanceWhen:function(c){return c.elapsed>=PREP;}},
      {id:"collect",status:"active",targetId:SHOP.id,instruction:"双手取锅，选照桌牌或跟叫号箭头。"},
      {id:"carry",status:"active",targetsByChoice:TABLE_TARGETS,instruction:"端着石锅沿返程骑楼走，把它放到引导所指的桌上。"},
      {id:"serve",status:"active",targetsByChoice:TABLE_TARGETS,instruction:"看看客人怎么处理这锅鱼。",advanceWhen:function(c){return c.elapsed>=SERVE;}},
      {id:"done",status:"complete",instruction:"客人收到石锅鱼。回窗口可再开一单。"}]}],
    targets:[
      {id:SHOP.id,actorId:COOK.id,kind:"person",label:"和石锅鱼档的阮汐交谈",speaker:COOK.name,zone:SHOP.zone,
        reach:SHOP.reach,requiresSight:true,taskId:ID,entry:{offer:"stone-fish-offer",prep:"stone-fish-prep",collect:"stone-fish-collect",carry:"stone-fish-out",done:"stone-fish-done"}},
      {id:TICKET.id,kind:"person",label:"把锅交给 03 桌唐师傅",speaker:TICKET.name,actorId:TICKET.id,zone:TICKET.zone,reach:1.73,
        labels:{serve:"和 03 桌的唐师傅说话"},requiresSight:true,taskId:ID,entry:{carry:"stone-fish-ticket",serve:"stone-fish-ticket-after"}},
      {id:ARROW.id,kind:"person",label:"把锅放到 30 桌取景框",speaker:ARROW.name,actorId:ARROW.id,zone:ARROW.zone,reach:1.73,
        labels:{serve:"和 30 桌的路棠说话"},requiresSight:true,taskId:ID,entry:{carry:"stone-fish-arrow",serve:"stone-fish-arrow-after"}}
    ],nodes:nodes
  };
  function view(session,time){
    var outcome=session.outcome(ID);
    return {phase:session.step(ID),elapsed:session.seconds(ID,time),selection:outcome?.selection,run:outcome?.run||0};
  }

  var BLACK=[.042,.069,.106],NAVY=[.102,.19,.33],BLUE=[.19,.39,.71],ICE=[.37,.68,.99],ASH=[.48,.57,.68];
  var PALE=[.71,.817,.96],BONE=[.86,.925,1],WHITE=[.937,.962,1],SOUP=[.216,.341,.48];
  var BODY={material:21,solid:false},ENAMEL={material:24,solid:false,wx:.096,wy:.108};
  var LED={material:6,emission:.88,solid:false},LAPSE=2*Math.PI,GRIP=.353,REACH=.665;
  var COOK_LOOK=Visitors.dress({...A.PROFILES[11],bag:false,apron:true,height:1.74},COOK.id);
  var DINERS=[Visitors.dress({...A.PROFILES[16],bag:false},TICKET.id),Visitors.dress({...A.PROFILES[3],bag:false},ARROW.id)];
  function clamp(t){return Math.max(0,Math.min(1,t));}
  function ease(t){var f=clamp(t);return f*f*(3-2*f);}
  function mix(a,b,t){return a+(b-a)*t;}
  function near(camera,site,r){return Math.hypot(camera[0]-site.x,camera[2]-site.z)<r;}
  function selected(state){return state.selection==="arrow"?ARROW:TICKET;}
  function carrying(phase){return phase==="carry";}
  function carriedHeight(player){
    return 1.055-.28*(player.crouch||0)+.020*Math.min(1,player.speed||0)*Math.sin((player.gaitCycles||0)*LAPSE)**2;
  }
  function carried(player){
    var yaw=Math.PI-(player.bodyYaw??player.yaw??0);
    return {x:player.x+Math.sin(yaw)*REACH,y:player.y+carriedHeight(player),z:player.z+Math.cos(yaw)*REACH,yaw:yaw};
  }
  function carryHands(player){
    var y=carriedHeight(player)+.100;
    return [[-GRIP,y,REACH],[GRIP,y,REACH]];
  }
  function move(a,b,t,lift){
    return {x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)+Math.sin(t*Math.PI)*lift,z:mix(a.z,b.z,t),yaw:mix(a.yaw||0,b.yaw||0,t)};
  }
  function position(state,player){
    if(state.phase==="offer")return S.STOVE;
    if(state.phase==="prep")return move(S.STOVE,S.PASS,ease((state.elapsed-3.70)/2.18),.21);
    if(state.phase==="collect")return S.PASS;
    if(state.phase==="carry")return player?.carry===CARRY_ID?
      move({...S.PASS,yaw:Math.PI},carried(player),ease(state.elapsed/.33),.058):null;
    var table=selected(state),land={...table,y:table.y+.017};
    return state.phase==="serve"&&player&&state.elapsed<.42?move(carried(player),land,ease(state.elapsed/.42),.037):land;
  }
  function steam(e,time,strength){
    for(var i=0;i<9;i++){
      var f=(i/9+time*.41)%1,r=.038+f*.072;
      var a=i*2.39996,timeDrift=1-Math.cos(f*Math.PI);
      var x=Math.sin(a+i*.14+time*.8)*(.09+f*.071)+f*.14,z=Math.cos(a+time*.89)*(.084+f*.079);
      e.ball("steam-"+i,[x,.24+.73*f,z],[r*(1+timeDrift*.21),r*1.89,r],
        i%3===0?BONE:PALE,{material:32,detail:strength*(1-f)*.46,solid:false});
    }
  }
  function dish(b,p,state,time){
    var served=["serve","done"].includes(state.phase);
    var lid=state.phase==="collect"?1:state.phase==="carry"?1:state.phase==="offer"?0:state.phase==="prep"?ease((state.elapsed-4.38)/.66):1-ease((state.elapsed-.65)/.84);
    if(state.phase==="done")lid=0;
    b.site(CARRY_ID,"送餐用的蓝边石锅",p.x,p.z,"同一只脚圈、同一只石锅和两侧把手随状态移动。",function(){
      var e=new A.Emitter(b,{y:p.y,yaw:p.yaw||0},"pot-");
      e.part("tray",[0,.028,0],[.742,.052,.545],BLACK,{...BODY,shape:2});
      e.part("tray-band",[0,.055,0],[.726,.025,.519],BLUE,{...BODY,shape:2});
      e.part("cast-foot",[0,.074,0],[.431,.058,.351],BLACK,{...ENAMEL,shape:2});
      e.part("stone-body",[0,.140,0],[.502,.175,.413],NAVY,{...ENAMEL,shape:2});
      e.part("stone-rim",[0,.212,0],[.541,.046,.446],PALE,{...ENAMEL,shape:2});
      e.part("inner-well",[0,.232,0],[.472,.025,.386],SOUP,{...BODY,shape:2});
      for(var side of [-1,1]){
        for(var z of [-.070,.070])e.beam("handle-root-"+side+"-"+z,[side*.244,.152,z],[side*GRIP,.101,z],.042,BLUE);
        e.beam("handle-grip-"+side,[side*GRIP,.101,-.076],[side*GRIP,.101,.076],.046,PALE);
        e.part("serial-plate-"+side,[side*.196,.077,side*.236],[.124,.016,.051],ICE,LED);
      }
      for(var i=0;i<9;i++){
        var ang=i*2.39,r=.032+i*.015,x=Math.sin(ang)*r,z=Math.cos(ang)*r*.73;
        e.part("fish-slice-"+i,[x,.254+i%3*.008,z],[.081,.027,.055],i%4?BONE:ASH,
          {...BODY,shape:1,yaw:ang,roll:.16*(i%3-1)});
        if(i%2===0)e.part("blue-garnish-"+i,[x+.018,.268,z+.014],[.030,.014,.011],ICE,{...BODY,yaw:ang});
      }
      var at=lid>.04?[.060*(1-lid),.266+(1-lid)*.12,-(1-lid)*.198]:[.08,.105,-.326];
      e.part("lid-edge",at,[.54,.052,.448],NAVY,{...ENAMEL,shape:2,pitch:(1-lid)*.74});
      e.part("lid-knob",[at[0],at[1]+.060,at[2]],[.109,.106,.104],PALE,{...BODY,shape:1});
      steam(e,time,served?.94:1-lid*.66);
      if(served&&state.selection==="arrow"&&state.elapsed>=2.2&&state.elapsed<6.65){
        var f=(state.elapsed-2.2)/4.45,flow=(state.elapsed*2.3)%1;
        var vertices=[[.245,.93,0],[-.264,.93,0],[-.102,1.058,0],[-.264,.93,0],[-.102,.799,0]];
        for(var j=1;j<vertices.length;j++){
          var from=vertices[j-1],to=vertices[j];
          if(j===3)continue;
          e.beam("steam-arrow-"+j,from.map(function(v,i){return i===1?v+.07*flow:v;}),
            to.map(function(v,i){return i===1?v+.07*flow:v;}),.034,BONE,
            {material:32,detail:.32*Math.sin(f*Math.PI),solid:false});
        }
      }
    });
  }
  function prop(b,id,pose,phone,grip){
    var side=grip?.[0]||0,y=grip?.[1]||(phone?1.414:1.064),front=grip?.[2]||(phone?.395:.47);
    var cos=Math.cos(pose.yaw),sin=Math.sin(pose.yaw);
    var x=pose.x+cos*side+sin*front,z=pose.z-sin*side+cos*front;
    b.site(id,phone?"锅气摄影的蓝壳相机":"伸进铁锅的长柄汤勺",x,z,"手中小件保留实际的握持位置。",function(){
      var e=new A.Emitter(b,{y:pose.y+y,yaw:pose.yaw},"");
      if(phone){
        e.part("camera-body",[0,0,0],[.273,.133,.069],BLUE,BODY);
        e.part("camera-lens",[0,.006,.061],[.111,.094,.071],BLACK,{...BODY,shape:2,pitch:Math.PI*.5});
        e.part("camera-glint",[.002,.006,.10],[.069,.069,.009],ICE,LED);
        e.part("camera-screen",[.021,.006,-.038],[.162,.091,.013],PALE,LED);
      }else{
        e.beam("handle",[.098,.05,-.086],[.022,-.014,.241],.030,PALE);
        e.part("scoop",[.015,-.023,.269],[.112,.036,.129],ASH,{...BODY,shape:1});
      }
    });
  }
  function drawCook(b,state,time){
    var pose={...COOK},cooking=state.phase==="prep"&&state.elapsed<3.70;
    var moving=state.phase==="prep"&&state.elapsed>=3.70;
    if(cooking){
      var twist=Math.sin(time*5.3);
      pose.yaw=Math.PI-.79+twist*.059;
      pose.handTargets=[[-.22,1.019,.39],[.16,1.02+twist*.028,.47]];
    }else if(moving){
      var n=ease((state.elapsed-3.70)/2.18);
      pose.x=mix(COOK.x,COOK.x+.47,n);
      pose.z=mix(COOK.z,COOK.z-.30,n);
      pose.handTargets=[[-.27,.84,.43],[.27,.84,.43]];
    }
    A.drawPerson(b,COOK.id,pose,COOK_LOOK,"wait",time,0,8,0);
    if(cooking)prop(b,ID+"-ladle",pose,false);
  }
  function drawGuest(b,table,state,time,i){
    var focus=selected(state)===table&&(state.phase==="serve"||state.phase==="done");
    var t=focus?(state.phase==="done"?1:ease((state.elapsed-.52)/2.34)):0;
    var closer=table===ARROW?{x:table.x+.38,y:S.Y,z:table.z+.75}:table.seated;
    var pose={...move(table.actor,closer,t,0),name:table.name,yaw:Math.PI};
    pose.yaw=t>0&&t<.94?Math.atan2(closer.x-table.actor.x,closer.z-table.actor.z):Math.PI;
    var photo=table===ARROW&&focus&&t>=.94&&state.phase==="serve"&&state.elapsed<6.78;
    var eating=table===TICKET&&focus&&t>=.94;
    var seated=eating?(state.phase==="done"?1:ease((state.elapsed-2.41)/.78)):0;
    var mode=eating?(seated>=.99?"sit":"exit"):t>0&&t<.94?"walk":"wait";
    if(photo)pose.handTargets=[[-.125,1.41,.41],[.124,1.42,.414]];
    if(eating){
      pose.seatBlend=seated;
      var nibble=.5+.5*Math.sin(state.phase==="done"?time*2.87:state.elapsed*3.1);
      pose.handTargets=[[-.16,.76,.37],[.13,.79+nibble*.45,.31-nibble*.07]];
    }
    A.drawPerson(b,table.id,pose,DINERS[i],mode,time,mode==="walk"?1.30:0,8,t*2.55);
    if(photo)prop(b,ID+"-camera",pose,true);
    if(eating)prop(b,ID+"-diner-spoon",pose,false,pose.handTargets[1]);
  }
  function callNumbers(b,state,time){
    var active=state.phase!=="offer",arrow=state.selection!=="ticket",cycling=state.phase==="prep"||state.phase==="collect";
    if(cycling)arrow=Math.floor(time*1.2)%2===0;
    b.site(ID+"-order-board","会念反号码的叫号机",SHOP.x,SHOP.z,"叫号面板先交替显示 03 和 30，总是亮着返程骑楼的蓝条。",function(b){
      b.part("call-box",.02,2.354,-.024,.93,.523,.156,BLACK,BODY);
      b.text("call-digits",active?(arrow?"30":"03"):"03",.01,2.391,-.140,ICE,.204,{yaw:Math.PI});
      b.part("call-bottom-line",.02,2.163,-.112,.71,.019,.031,active?ICE:PALE,LED);
      for(var j=0;j<3;j++){
        b.part("queue-rivet-"+j,.466,2.305+j*.084,-.063,.031,.020,.037,PALE,BODY);
      }
    });
  }
  function draw(b,camera,player,state,profile,time,audio){
    state=state||{phase:"offer",elapsed:0};
    var residents=0;
    if(near(camera,SHOP,36)){
      drawCook(b,state,time);callNumbers(b,state,time);residents++;
      if(state.phase==="prep"&&state.elapsed<4.05)
        audio.push({id:ID+"-sizzle",kind:"opening-sizzle",x:S.STOVE.x,y:S.STOVE.y,z:S.STOVE.z,gain:.27,radius:15});
      if(state.phase==="collect"&&state.elapsed<.8)
        audio.push({id:ID+"-called",kind:"browse-bell",x:SHOP.x,y:2.35,z:SHOP.z,gain:.44,radius:25,pitch:1.17,oneShot:true,event:state.run+1});
    }
    for(var [i,table] of S.TABLES.entries())if(near(camera,table,30)){
      drawGuest(b,table,state,time,i);residents++;
    }
    var p=position(state,player);
    if(p&&near(camera,p,37)){
      dish(b,p,state,time);
      if(state.phase==="serve"&&state.selection==="arrow"&&state.elapsed>=3.14&&state.elapsed<3.62)
        audio.push({id:ID+"-shutter",kind:"vote-tap",x:p.x,y:p.y+.43,z:p.z,gain:.53,radius:12,oneShot:true,event:state.run});
    }
    if(carrying(state.phase)&&player?.carry===CARRY_ID&&!player.showBody&&p){
      var yaw=carried(player).yaw;
      b.site(ID+"-carry-sleeves","端锅时的双手",player.x,player.z,"托盘两侧的手部与石锅保持同向。",function(){
        var e=new A.Emitter(b,{y:player.y,yaw:yaw},"");
        for(var [i,hand] of carryHands(player).entries()){
          e.beam("sleeve-"+i,[hand[0]*1.28,hand[1]-.21,hand[2]-.35],[hand[0]*1.07,hand[1]-.064,hand[2]-.099],.086,profile.top,{material:13});
          e.ball("hand-"+i,hand,[.043,.041,.064],profile.skin,{material:28});
        }
      });
    }
    var event=p&&state.phase==="serve"?{id:ID,kind:"street-life",phase:state.selection,label:state.selection==="arrow"?
      "30 号桌 · 拍一口会指路的锅气":"03 号桌 · 趁热吃石锅鱼",range:13,x:p.x,y:p.y,z:p.z}:null;
    return {residents:residents,event:event};
  }
  return Object.freeze({ID:ID,CARRY_ID:CARRY_ID,RESIDENTS:S.TABLES.length+1,MISSION:MISSION,view:view,carrying:carrying,carryHands:carryHands,draw:draw});
});
