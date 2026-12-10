/* A repair stall that collects hail on the open side of the covered lane. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors,
    node?require("./city-shuttle-alley"):root.CityShuttleAlley);
  if(node)module.exports=api;
  if(root)root.CityShuttleHailMarket=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors,Alley){
  "use strict";
  var ID="banyan-hail-desk",VENDOR="banyan-hail-vendor",PAN="banyan-hail-pan";
  var X=-775.2,Y=.62,Z=1879.52;
  var CHECKOUT_Z=1881.42;
  var CATCHER=Object.freeze({x:X,y:Y+.82,z:1877.35});
  var SPAWNS=Object.freeze([
    {id:"hail-market",name:"榕樹里 · 天降冰块摊",x:-780.1,y:Y,z:1875.35,yaw:2.21,pitch:-.11},
    {id:"hail-awning",name:"榕樹里 · 冰雹铁檐下",x:-779.05,y:Y,z:1879.58,yaw:1.07,pitch:-.04}
  ]);
  var NAMES=["江阿剪","阿谭","程白"];
  var PEOPLE=[
    {...Actors.PROFILES[21],top:[.73,.53,.285],bottom:[.25,.26,.28],cloth:[2,1]},
    {...Actors.PROFILES[19],top:[.49,.61,.57],bottom:[.245,.26,.32],cloth:[3,1]},
    {...Actors.PROFILES[10],top:[.68,.40,.29],bottom:[.26,.29,.25],cloth:[2,2]}
  ];
  var ROUTES=[
    {open:[-773.66,1878.28],cover:[-773.66,CHECKOUT_Z+.03],yaw:-1.88},
    {open:[-777.55,1875.39],cover:[-777.52,CHECKOUT_Z+.02],yaw:2.16},
    {open:[-771.56,1876.66],cover:[-771.56,CHECKOUT_Z+.05],yaw:-1.94}
  ];
  var WOOD={material:26,wx:.39,wy:.24},STEEL={material:21,wx:.18,wy:.13},PAINT={material:22,wx:.75,wy:.32};
  var OLD=[.39,.27,.18],TAN=[.74,.65,.47],INK=[.13,.18,.19],BLUE=[.21,.43,.49],RED=[.67,.25,.16];
  var SIGN=Alley.SIGNS.findIndex(function(sign){return sign[0]==="天降冰塊";});
  var CLOSE={id:"close",label:"离开"};
  var MISSION={targets:[
    {id:VENDOR,kind:"person",actorId:VENDOR,speaker:NAMES[0],label:"和冰块摊的江阿剪交谈",reach:2.22,requiresSight:true,
      locate:function(c){return c.hailMarket?.vendor;},taskId:ID,
      entry:{accept:"hail-deal",wait:"hail-directions",report:"hail-receipt",done:"hail-done"}},
    {id:PAN,kind:"object",speaker:"冰块摊的接雹秤",label:"查看接雹秤",reach:2.22,requiresSight:true,
      locate:function(c){return c.hailMarket?.pan;},taskId:ID,entry:{wait:"hail-measure",report:"hail-weighed",done:"hail-weighed"}}
  ],tasks:[{id:ID,title:"天降冰块，按颗收费",steps:[
    {id:"accept",status:"available",targetId:VENDOR,instruction:"到榕樹里铁檐下问江阿剪，为什么把伞倒过来摆。"},
    {id:"wait",status:"active",targetId:PAN,instruction:"等待接雹秤落下一颗够大的冰雹，走到秤旁记录。"},
    {id:"report",status:"active",targetId:VENDOR,instruction:"把称量结果拿给江阿剪，盖一张收据。"},
    {id:"done",status:"complete",instruction:"摊主给云开出了一张落雹占道收据。"}
  ]}],nodes:{
    "hail-deal":{text:"我本来卖伞，今天改收冰。伞倒过来，伞骨就成了筛子。最大的那颗记账，云欠我一颗钱。",
      choices:[{id:"hail-take",label:"我帮你秤一颗",advance:"accept",next:"hail-directions"},CLOSE]},
    "hail-directions":{text:"秤架在铁檐外沿。等它接住一颗拳头大的，亮灯就记数。外沿挨砸记我的，在中间挨砸记云的。",
      choices:[CLOSE]},
    "hail-measure":{text:"接雹盘上的指针会停在本场最重的一次。",
      choices:[{id:"hail-weigh",label:"抄下最大一颗的重量",advance:"wait",next:"hail-weighed",
        allowed:function(c){return c.hailMarket?.recorded;},unavailable:"还没有接到合格样本。可在铁檐内等候。"},CLOSE]},
    "hail-weighed":{text:"已经抄下了读数。冰化了，这张单也能交。",choices:[CLOSE]},
    "hail-receipt":{text:"行，抬头写‘北边来的灰云’，收款人写我。它要是还下雨，催缴也算送达。",
      choices:[{id:"hail-stamp",label:"给灰云开收据",advance:"report",next:"hail-done"},CLOSE]},
    "hail-done":{text:"卖完这阵，我把秤擦干再卖伞。你要收据就拿副联，正联得挂回天上。",choices:[CLOSE]}
  }};
  var RECEIPT={material:24,wx:.14,wy:.21,solid:false};
  function checkout(b){
    var z=CHECKOUT_Z-Z;
    b.part("cash-crate",.15,Y+.37,z,1.27,.74,.43,OLD,WOOD);
    b.part("checkout-shelf",.15,Y+.771,z,1.38,.083,.56,TAN,WOOD);
    for(var j=0;j<3;j++)b.part("cart-lath-"+j,.15,Y+.18+j*.212,z-.221,1.25,.165,.026,
      j===1?BLUE:OLD,WOOD);
    for(var x of [-.49,.79])b.part("counter-corner-"+x,x,Y+.367,z-.228,.052,.682,.038,INK,STEEL);
    b.part("receipt-box",.40,Y+.826,z+.02,.32,.079,.235,INK,PAINT);
    b.part("paper-offcut",.40,Y+.876,z+.02,.24,.011,.161,[.86,.828,.72],RECEIPT);
    b.part("mending-pad",-.23,Y+.822,z-.02,.45,.017,.343,[.236,.308,.310],
      {material:13,solid:false});
    b.cylinder("thread-spool",-.357,Y+.865,z+.052,.055,.074,.055,RED,WOOD);
    b.beam("replacement-rib",[-.36,Y+.841,z-.13],[.02,Y+.841,z+.047],.019,INK,STEEL);
    b.beam("spare-rib",[-.33,Y+.842,z-.093],[.031,Y+.842,z+.080],.019,INK,STEEL);
    b.beam("umbrella-handle",[-.42,Y+.838,z+.085],[-.20,Y+.838,z+.159],.046,OLD,WOOD);
    Alley.chineseSign(b,"stall-sign",.12,Y+2.07,z,1.94,.56,Math.PI,SIGN,BLUE,true);
    for(var x of [-.65,.89])b.beam("sign-hanger-"+x,[x,Y+2.31,z],[x,3.41,z+.19],.033,BLUE,STEEL);
  }
  function author(b){
    b.site(ID,"天降冰块摊",X,Z,"修伞柜靠铁檐内侧，过路的人能从檐廊中间穿过去。檐外的倒伞把冰雹接入弹簧秤盘。",function(){
      var z=CATCHER.z-Z;
      checkout(b);
      b.part("scale-base",0,Y+.08,z,.62,.16,.61,INK,STEEL);
      b.cylinder("scale-leg",0,Y+.385,z,.091,.55,.091,BLUE,STEEL);
      b.part("scale-housing",0,Y+.640,z,.61,.26,.49,BLUE,PAINT);
      b.part("scale-cover",0,Y+.787,z,.78,.066,.70,TAN,STEEL);
      b.part("scale-display",0,Y+.679,z+.254,.37,.141,.023,INK,PAINT);
      for(var i=0;i<10;i++){
        var a=i*Math.PI/5,c=(i+1)*Math.PI/5;
        var left=[Math.cos(a)*.39,Y+1.012,z+Math.sin(a)*.385];
        var right=[Math.cos(c)*.39,Y+1.012,z+Math.sin(c)*.385];
        b.triangle("inverted-cloth-"+i,[[0,Y+.823,z],left,right],i%2?RED:[.52,.39,.26],{material:13,solid:false});
        b.beam("wired-rim-"+i,left,right,.024,RED,STEEL);
        b.beam("umbrella-rib-"+i,[0,Y+.84,z],left,.018,TAN,STEEL);
      }
      b.part("warning-stripe",.0,Y+.018,z-.45,1.38,.016,.067,TAN,RECEIPT);
    },{kind:"weather-stall",bounds:[X-5,X+5,Z-6,CHECKOUT_Z+.55]});
  }
  function displayMass(b,grams){
    var numerals=["012456","25","02346","02356","1235","01356","013456","025","0123456","012356"];
    var bars=[[0,.033,.044,.008],[-.022,.018,.008,.028],[.022,.018,.008,.028],[0,0,.044,.008],
      [-.022,-.018,.008,.028],[.022,-.018,.008,.028],[0,-.033,.044,.008]];
    var chars=String(Math.min(grams,9999)).padStart(4," ");
    for(var i=0;i<chars.length;i++){
      var active=numerals[Number.parseInt(chars[i],10)]||"";
      for(var [index,[dx,dy,w,h]] of bars.entries()){
        if(active.includes(index))b.part("digit-"+i+"-"+index,-.126+i*.068+dx,Y+.678+dy,.271,w,h,.014,
          [.48,.82,.53],{material:6,emission:.58,solid:false});
      }
    }
    b.part("display-unit",.143,Y+.648,.271,.012,.024,.014,[.48,.82,.53],{material:6,emission:.40,solid:false});
  }
  function create(){
    var people=ROUTES.map(function(){return {blend:0,travel:0};}),time=0,samples=[],recorded=false,large=0,lastHit=-Infinity;
    function pose(index){
      var p=people[index],r=ROUTES[index];
      return {x:r.open[0]+(r.cover[0]-r.open[0])*p.blend,y:Y,
        z:r.open[1]+(r.cover[1]-r.open[1])*p.blend,yaw:p.moving?p.inward?0:Math.PI:r.yaw,name:NAMES[index]};
    }
    function targets(){
      var merchant=pose(0);
      return {vendor:{...merchant,y:merchant.y+1.38},
        pan:{x:CATCHER.x,y:Y+1.39,z:CATCHER.z+.41},recorded:recorded};
    }
    function update(dt,now,weather,impacts){
      time=now;
      if(!dt)return;
      var incoming=weather.hailWarning||weather.hail>.17;
      for(var [i,p] of people.entries()){
        var stride=dt*(incoming?1.05:.30)/(i===0?.72:1);
        var next=incoming?Math.min(1,p.blend+stride):Math.max(0,p.blend-stride);
        p.inward=incoming;p.moving=Math.abs(next-p.blend)>.00001;
        p.travel+=Math.abs(next-p.blend)*Math.abs(ROUTES[i].cover[1]-ROUTES[i].open[1]);
        p.blend=next;
      }
      for(var hit of impacts){
        if(Math.hypot(hit.x-CATCHER.x,hit.z-CATCHER.z)>.33||Math.abs(hit.y-CATCHER.y)>.27||hit.radius<.065)continue;
        recorded=true;large=Math.max(large,hit.radius);
        samples.push({r:hit.radius,at:now,id:hit.id});lastHit=now;
      }
      samples=samples.filter(function(sample){return now-sample.at<25;}).slice(-6);
    }
    function draw(b,eye,inView){
      var near=Math.hypot(X-eye[0],Z-eye[2]),visible=0;
      if(near>105)return {people:3,visiblePeople:0,audio:[]};
      for(var [i,p] of people.entries()){
        var at=pose(i);
        if(!inView(at,2.5,105))continue;
        if(p.inward&&p.moving&&i!==1){
          var lid=i===2,height=PEOPLE[i].height;
          at.handTargets=lid?[[-.24,height+.09,.135],[.24,height+.09,.135]]:[[-.26,.98,.37],[.26,.98,.37]];
          b.site("hail-stall-carry-"+i,lid?"挡雹锅盖":"收摊箱",at.x,at.z,"",function(){
            var emit=new Actors.Emitter(b,at,"");
            if(lid){
              var center=emit.point([0,height+.126,.126]);
              b.cylinder("pressed-rim",...center,.312,.027,.292,[.68,.69,.65],{...STEEL,solid:false});
              emit.ball("cap",[0,height+.146,.126],[.286,.063,.265],[.58,.62,.62],STEEL);
              b.cylinder("bent-handle",center[0],center[1]+.109,center[2],.050,.09,.049,INK,{...STEEL,solid:false});
            }else{
              emit.part("produce-case",[0,1.02,.375],[.60,.32,.43],OLD,WOOD);
              emit.part("cardboard-lid",[0,1.19,.375],[.62,.054,.46],TAN,RECEIPT);
              emit.part("string-tie",[0,1.225,.371],[.033,.013,.47],INK,RECEIPT);
            }
          });
        }
        Actors.drawPerson(b,i===0?VENDOR:ID+"-neighbor-"+i,at,PEOPLE[i],
          p.moving?(p.inward&&i>0?"run":"walk"):i===0?"vendor":"wait",time,p.moving?(p.inward?2.25:1.05):0,near,p.travel);
        visible++;
      }
      if(inView(CATCHER,4,40)){
        b.site("hail-live-scale","接雹秤读数",CATCHER.x,CATCHER.z,"记录本场秤到的最大冰块。",function(){
          var offset=lastHit+1.40>time?Math.sin((time-lastHit)*29)*Math.exp(-(time-lastHit)*5)*.026:0;
          b.ball("indicator",.238,Y+.695+offset,.269,.035,.022,.016,large>0?[.44,.80,.49]:[.58,.35,.19],
            {material:6,emission:large>0?.82:.13,solid:false});
          if(large>0)displayMass(b,Math.round((4/3)*Math.PI*large**3*890*1000));
          for(var [i,p] of samples.entries()){
            var r=p.r*Math.min(1,(25-time+p.at)/5),a=i*2.40;
            b.ball("caught-"+p.id,Math.cos(a)*.19,Y+.82+r*.57,Math.sin(a)*.19,r,r*.68,r*.82,
              i%2?[.64,.768,.821]:[.82,.893,.920],{material:22,solid:false,wx:.08,wy:.08});
          }
        });
      }
      return {people:3,visiblePeople:visible,audio:[]};
    }
    return Object.freeze({targets:targets,update:update,draw:draw});
  }
  return Object.freeze({SPAWNS:SPAWNS,CATCHER:CATCHER,MISSION:MISSION,author:author,create:create});
});
