/* An unlisted night encounter. The vehicles, conversation and ship share one scene. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-visitor-sites"):root.CityShuttleVisitorSites,
    node?require("./city-shuttle-visitor-convoy"):root.CityShuttleVisitorConvoy,
    node?require("./city-shuttle-visitor-ship"):root.CityShuttleVisitorShip,
    node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleVisitor=api;
})(typeof window!=="undefined"?window:globalThis,function(Sites,Convoy,Ship,Actors){
  "use strict";
  var ALIEN="night-visitor-witness",CONSOLE="night-visitor-uplink",SPECIMEN="night-visitor-cow";
  var CLOSE={id:"close",label:"离开"};
  var APPROACH=55,INTRO=3.2,FINALE=9.3;
  var ANSWERS=new Map([["answer-42",true],["answer-67",false],["answer-114514",false],["answer-666",false],
    ["answer-queue",true],["answer-coin",false],["answer-push",false],
    ["answer-ask",true],["answer-keep",false],["answer-list",false]]);
  var SEND=new Map([["reply-hello","hello"],["reply-descend","descend"],["reply-body","body"],["reply-67","67"]]);
  var MISSION={targets:[
    {id:ALIEN,kind:"person",actorId:ALIEN,speaker:"第九号观察员",label:"与陌生访客交谈",
      reach:2.55,requiresSight:true,entry:"visitor-greeting",locate:function(c){return c.visitor?.contact;}},
    {id:CONSOLE,kind:"object",speaker:"舰上回传台",label:"查看回传台",reach:2.13,requiresSight:true,
      entry:"visitor-beacon",locate:function(c){return c.visitor?.console;}},
    {id:SPECIMEN,kind:"object",speaker:"行为观察柜",label:"查看观察柜",reach:2.12,requiresSight:true,
      entry:"visitor-specimen",locate:function(c){return c.visitor?.specimen;}}
  ],nodes:{
    "visitor-greeting":{text:"这是第九次来。前八次，你们都把我们的导航灯拍成了灯光秀。总部打算在两百年内来清空这颗星。你能给我一个重写报告的理由吗？",
      choices:[{id:"visitor-start",label:"我愿意回答",next:"visitor-q1"},CLOSE]},
    "visitor-q1":{text:"先证明你们知道什么是答案。随便选一个数字。",
      choices:[{id:"answer-42",label:"42",next:"visitor-q2"},{id:"answer-67",label:"67",next:"visitor-q2"},
        {id:"answer-114514",label:"114514",next:"visitor-q2"},{id:"answer-666",label:"666",next:"visitor-q2"}]},
    "visitor-q2":{text:"我们看到你们在一间还没开门的包子铺门口排队。为什么排在后面的人也肯等？",
      choices:[{id:"answer-coin",label:"等得久可以少付一点",next:"visitor-q3"},
        {id:"answer-queue",label:"谁先到都照这个规矩来",next:"visitor-q3"},
        {id:"answer-push",label:"每个人都在等前面的人走神",next:"visitor-q3"}]},
    "visitor-q3":{text:"假设有个不会说你们语言的东西流落在城里。你们会怎样决定它的去留？",
      choices:[{id:"answer-keep",label:"留着拍照，顺便摆摊",next:"visitor-ruling"},
        {id:"answer-list",label:"写进失物招领，等主号认领",next:"visitor-ruling"},
        {id:"answer-ask",label:"先想办法问它愿不愿意",next:"visitor-ruling"}]},
    "visitor-ruling":{text:"记录完毕。看回执。若你们还有重写报告的机会，它会在第一栏注明。",
      choices:[
        {id:"visitor-defer",label:"签收延长观察的回执",next:"visitor-clear",
          allowed:function(c){return c.visitor?.passes;},unavailable:"观察员拒绝延长。"},
        {id:"visitor-contest",label:"要求复核，接受现场对决",next:"visitor-challenge",
          allowed:function(c){return c.visitor?.readyForChallenge;},unavailable:"延长观察已获批准。"}
      ]},
    "visitor-clear":{text:"我会替你们再多争取一段观察时间。还有，别把牛写成地球最高主管。我们真照这个称谓问了八次。",choices:[CLOSE]},
    "visitor-challenge":{text:"申请收到。旁观者请退到边线。光是站着的话，将自动视为同意。",choices:[CLOSE]},
    "visitor-specimen":{text:"观察项目三：管理者。照片里这头牛从不看镜头。记录员为此写了七页关于领导力的结论。",choices:[CLOSE]},
    "visitor-beacon":{text:"第九次观察报告待发送。屏幕右上角一直在闪「声纹校验失败」。你还能改最后一句。",
      choices:[
        {id:"reply-hello",label:"这里的人值得继续接触，请先来谈。",next:"visitor-sent"},
        {id:"reply-descend",label:"欢迎来访，落地后请走机动车右道。",next:"visitor-sent"},
        {id:"reply-body",label:"你们的屁股到底长哪儿？",next:"visitor-sent"},
        {id:"reply-67",label:"67",next:"visitor-sent"},CLOSE
      ]},
    "visitor-sent":{text:"地球文本接收成功。声纹校验失败。自动转入两百年期的远航准备。",choices:[CLOSE]}
  }};

  var PEARL=[.56,.675,.682],DEEP=[.115,.165,.192],INK=[.042,.087,.117],SEAM=[.54,.48,.335],LIGHT=[.43,.96,.94];
  var SHELL={material:22,wx:.18,wy:.24,solid:false},METAL={material:21,wx:.16,wy:.12,solid:false};
  var LAMP={material:6,solid:false,emission:.74};
  function clamp(x){return Math.max(0,Math.min(1,x));}
  function smooth(x){var t=clamp(x);return t*t*(3-2*t);}
  function span(a,b){return Math.hypot(a.x-b.x,a.z-b.z);}
  function midnight(clock){return Number.isFinite(clock?.minutes)&&(clock.minutes>=1380||clock.minutes<163);}
  function eyePoint(eye){return {x:eye[0],y:eye[1],z:eye[2]};}
  function visible(p,eye,range){return span(p,eyePoint(eye))<range;}
  function readoutPuck(b,x,y,z,phase){
    b.cylinder("ground-foot",x,y+.027,z,.317,.054,.317,INK,METAL);
    b.cylinder("diffuser",x,y+.062,z,.295,.017,.295,[.23,.72,.685],{...LAMP,emission:.28});
    for(var j=0;j<7;j++){
      var t=j*Math.PI*2/7,a=t+.056;
      b.beam("azimuth-"+j,[x+Math.cos(t)*.31,y+.074,z+Math.sin(t)*.31],
        [x+Math.cos(a)*.45,y+.074,z+Math.sin(a)*.45],.023,j===phase?LIGHT:SEAM,LAMP);
    }
  }
  function outsider(b,person,phase,time,quiet){
    b.site("night-visitor-body","第九号观察员",person.x,person.z,"",function(){
      var bob=quiet?0:.016*Math.sin(time*1.73);
      var e=new Actors.Emitter(b,{x:0,y:person.y,z:0,yaw:person.yaw},"");
      e.ball("waist",[0,1.035,0],[.196,.168,.126],DEEP,SHELL);
      e.ball("rib-shell",[0,1.478,-.048],[.239,.330,.155],PEARL,SHELL);
      e.ball("chest-insert",[0,1.425,.072],[.152,.249,.076],DEEP,SHELL);
      e.beam("neck-lattice",[0,1.69,0],[0,1.883,-.03],.161,SEAM,METAL);
      e.ball("egg-crown",[0,2.042+bob,-.07],[.152,.221,.167],PEARL,SHELL);
      e.ball("front-visor",[0,2.00+bob,.064],[.135,.114,.068],INK,SHELL);
      for(var i=-1;i<=1;i++){
        e.ball("optic-"+i,[i*.071,2.014+bob+(i===0?.043:0),.122],[.029,.013,.025],
          phase==="incident"?[1,.49,.35]:LIGHT,LAMP);
      }
      for(var side of [-1,1]){
        var tag=side<0?"l-":"r-",drift=side*.018*(quiet?0:Math.sin(time*1.13));
        e.ball(tag+"shoulder",[side*.253,1.623,0],[.104,.118,.100],PEARL,SHELL);
        e.beam(tag+"upper-arm",[side*.261,1.59,.017],[side*.334,1.293+drift,.059],.109,DEEP,METAL);
        e.beam(tag+"forearm",[side*.334,1.293+drift,.059],[side*.286,1.242+drift,.221],.103,PEARL,SHELL);
        e.ball(tag+"wrist",[side*.278,1.223+drift,.259],[.043,.055,.043],PEARL,SHELL);
        for(var j=0;j<3;j++)e.beam(tag+"finger-"+j,[side*(.253+j*.024),1.208+drift,.262],
          [side*(.247+j*.027),1.184+drift,.335+j*.009],.019,DEEP,SHELL);
        e.beam(tag+"upper-leg",[side*.124,1.018,0],[side*.151,.587,-.058],.131,DEEP,METAL);
        e.beam(tag+"shin",[side*.151,.587,-.058],[side*.153,.127,.021],.134,PEARL,SHELL);
        e.ball(tag+"boot",[side*.15,.079,.079],[.087,.067,.164],DEEP,SHELL);
        e.beam(tag+"chest-seal",[side*.176,1.521,.071],[side*.094,1.31,.141],.024,SEAM,METAL);
      }
      readoutPuck(b,0,person.y,0,Math.floor(time)%7);
    });
  }
  function beamPulse(b,at,age,quiet){
    if(age<.45||age>2.9)return;
    var f=clamp((age-.48)/2.4),radius=1+f*49,fade=(1-f)**2;
    b.site("visitor-radial-pulse","观察员的光波",at.x,at.z,"",function(){
      for(var i=0;i<30;i++){
        var a=i*Math.PI/15,n=a+.183,strip=i%3===0?1.25:1;
        var left=[Math.cos(a)*radius,at.y+.63+f*.64,Math.sin(a)*radius];
        var right=[Math.cos(n)*radius,at.y+.63+f*.64,Math.sin(n)*radius];
        b.beam("pulse-"+i,left,right,Math.max(.013,.105*fade*strip),LIGHT,{...LAMP,emission:fade*(quiet?.35:.81)});
      }
    });
  }
  function fleet(b,center,f,quiet){
    b.site("visitor-future-fleet","两百年后的远航记录",center.x,center.z,"",function(){
      var departure=smooth((f-.14)/.84);
      for(var i=0;i<9;i++){
        var side=i%3-1,row=Math.floor(i/3),x=side*(27+row*9)+f*90,y=center.y+row*5+side*8+departure*(row*24+46),
          z=row* -52-34+side*13-departure*(140+row*43),hull=4.3-row*.7;
        b.ball("carrier-hull-"+i,x,y,z,hull,hull*.27,hull*2.3,[.22,.28,.39],SHELL);
        b.ball("carrier-upper-"+i,x,y+hull*.35,z-.25,hull*.49,hull*.30,hull*1.7,[.35,.42,.57],SHELL);
        for(var wing of [-1,1]){
          var at=x+wing*hull*.74;
          b.beam("flight-strip-"+i+"-"+wing,[at,y,z-hull*1.74],[at,y,z+hull*.84],.12,[.55,.78,1],LAMP);
          b.ball("aft-core-"+i+"-"+wing,at,y,z+hull*1.42,hull*.12,hull*.11,hull*.41,
            [.62,.84,1],{...LAMP,emission:.77+.63*departure});
          if(!quiet&&departure>.03)b.beam("aft-tail-"+i+"-"+wing,[at,y,z+hull*1.52],
            [at+departure*3.5,y-departure*2,z+hull*1.54+departure*10],.19,
            [.34,.59,.91],{...LAMP,emission:1.1});
        }
      }
    });
  }
  function create(){
    var site=Sites.SITE,targets=Ship.targets(site),phase="idle",time=0,phaseAge=0,age=0,nightSeen=false,quiet=false;
    var answers=[],reply=null,returned=false,discovered=false,accepted=false,playedBack=false,pulse=false,attempts=0;
    var arena=site.arena||{x:site.visitor.x-8,y:site.visitor.y,z:site.visitor.z-12};
    function enter(next){
      phase=next;phaseAge=0;
      if(next==="approach"){
        age=0;answers=[];reply=null;returned=false;discovered=false;accepted=false;playedBack=false;pulse=false;attempts++;
      }
      if(next==="finale")playedBack=true;
    }
    function outsidePlayer(point){
      return point&&span(point,site.start)<500;
    }
    function update(dt,now,clock,player,reduced){
      time=now;quiet=reduced===true;
      if(dt<=0)return;
      var night=midnight(clock);
      if(!night&&phase==="idle")nightSeen=false;
      if(phase==="idle"){
        if(!nightSeen&&night&&outsidePlayer(player)){
          nightSeen=true;enter("approach");
        }
        return;
      }
      age+=dt;phaseAge+=dt;
      if(phase==="approach"&&phaseAge>=APPROACH)enter("negotiation");
      if((phase==="approach"||phase==="negotiation")&&player&&span(player,site.ship)<44)discovered=true;
      if(phase==="accepted"&&phaseAge>13)enter("clear");
      if(phase==="negotiation"&&phaseAge>280&&player&&span(player,site.ship)>170)enter("clear");
      if(phase==="finale"&&phaseAge>=FINALE)enter("clear");
      if(phase==="clear"&&phaseAge>6)enter("idle");
    }
    function state(){
      var departure=phase==="accepted"?smooth((phaseAge-4)/8):phase==="clear"?1:0;
      return {phase:phase,phaseAge:phaseAge,age:age,time:time,approach:phase==="approach"?clamp(phaseAge/APPROACH):1,
        active:phase!=="idle"&&phase!=="clear",boardable:phase==="inside"||phase==="finale",settle:phase==="approach"?smooth((phaseAge-25)/29):1,
        doors:phase==="inside"?smooth(phaseAge/1.85):phase==="finale"?1:0,pulse:pulse,reply:reply,departure:departure,reducedMotion:quiet};
    }
    function pass(){return answers.length===3&&answers.every(Boolean);}
    function choose(action){
      if(phase==="negotiation"||phase==="challenge"){
        if(action==="visitor-start"){answers=[];return "continue";}
        if(ANSWERS.has(action)){answers.push(ANSWERS.get(action));return "continue";}
        if(action==="visitor-defer"&&pass()){
          accepted=true;enter("accepted");return "done";
        }
        if(action==="visitor-contest"&&answers.length===3&&!pass()){
          pulse=true;enter("incident");return "duel";
        }
      }
      if(phase==="inside"&&SEND.has(action)){
        reply=SEND.get(action);enter("finale");return "finale";
      }
      return null;
    }
    function dialogueTargets(){
      var contact=phase==="negotiation"||phase==="challenge"||phase==="accepted";
      return {contact:contact?{...site.visitor,y:site.visitor.y+1.91}:null,
        console:phase==="inside"?targets.console:null,specimen:phase==="inside"?targets.specimen:null,
        passes:pass(),readyForChallenge:answers.length===3&&!pass()};
    }
    function intro(){return phase==="incident"&&phaseAge<INTRO;}
    function stepDuel(dt){
      age+=dt;phaseAge+=dt;
      if(phase==="incident"&&phaseAge>=INTRO)enter("combat");
    }
    function finishDuel(result){
      if(!["incident","combat"].includes(phase))return;
      answers=[];
      enter(result==="win"?"inside":"challenge");
    }
    function playback(){
      if(phase!=="finale"||phaseAge<.6)return null;
      var f=clamp((phaseAge-.6)/(FINALE-.6)),o=site.ship;
      return {phase:"finale",progress:f,label:"两百年后 · 远航记录",
        state:[o.x+51+f*63,o.y+828+f*24,o.z+46-f*92,-.82+f*.17,-.19-f*.075,0,0,0]};
    }
    function recover(){
      if(!playedBack||phase!=="clear"||returned)return null;
      returned=true;
      var p=site.return||site.gate||site.start;
      return {x:p.x,y:p.y,z:p.z,yaw:p.yaw??site.start.yaw,pitch:-.02};
    }
    function status(){
      if(!discovered||phase==="idle")return null;
      return {phase:phase,reply:reply,accepted:accepted,attempt:attempts};
    }
    function draw(b,eye){
      var s=state(),convoy=Convoy.draw(b,site,s,eye),audio=[...(convoy?.audio||[])];
      var active=phase!=="idle"&&phase!=="clear";
      if(active&&visible(site.ship,eye,1500))Ship.draw(b,site,s,eye);
      var art=0;
      if(["negotiation","challenge","accepted","incident"].includes(phase)&&visible(site.visitor,eye,200)&&
        !(phase==="accepted"&&s.departure>.14)){
        outsider(b,site.visitor,phase,time,quiet);art=1;
      }
      if(phase==="incident"&&visible(site.visitor,eye,170)){
        beamPulse(b,site.visitor,phaseAge,quiet);
        if(phaseAge>.53&&phaseAge<.83)audio.push({id:"visitor-clearing-pulse",kind:"volcano-rumble",x:site.visitor.x,
          y:site.visitor.y+1.92,z:site.visitor.z,radius:200,gain:.75,pitch:1.27,event:attempts,oneShot:true});
      }
      if(active&&visible(site.ship,eye,370)&&(phase!=="approach"||phaseAge>22)){
        audio.push({id:"visitor-hull-tone",kind:"interior",x:site.ship.x,y:site.ship.y+4.6,z:site.ship.z,
          radius:350,gain:.29,pitch:.61+s.departure*.42});
      }
      if(phase==="finale"){
        var o=site.ship;
        fleet(b,{x:o.x,y:o.y+806,z:o.z},clamp(phaseAge/FINALE),quiet);
        audio.push({id:"visitor-epilogue-score",kind:"duel-score",x:eye[0],y:eye[1],z:eye[2],radius:80,gain:.34,pitch:.83});
      }
      return {audio:audio,people:(convoy?.people||0)+art,visiblePeople:(convoy?.visiblePeople||0)+art,
        vehicles:convoy?.vehicles||0,visibleVehicles:convoy?.visibleVehicles||0};
    }
    function hazards(){return Convoy.hazards?.(site,state())||[];}
    return Object.freeze({update:update,draw:draw,targets:dialogueTargets,choose:choose,stepDuel:stepDuel,finishDuel:finishDuel,
      intro:intro,arena:function(){return [arena.x,arena.y,arena.z];},playback:playback,recover:recover,status:status,hazards:hazards});
  }
  return Object.freeze({MISSION:MISSION,create:create});
});
