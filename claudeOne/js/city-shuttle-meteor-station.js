/* The recovery station is a piece of street equipment with its own live readout. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleMeteorStation=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";
  var TEAL=[.236,.352,.367],EDGE=[.413,.513,.519],STEEL=[.566,.616,.605],BOLT=[.699,.708,.668];
  var RUBBER=[.114,.147,.151],INK=[.062,.110,.121],WHITE=[.791,.865,.812],WOOD=[.430,.279,.162];
  var MINT=[.328,.772,.589],YELLOW=[.911,.685,.259],BLUE=[.286,.661,.807],VIOLET=[.608,.515,.795];
  var METAL={material:21,wx:.22,wy:.17},BRUSHED={material:27,wx:.22,wy:.12};
  var GASKET={material:23,wx:.135,wy:.14},PLASTIC={material:24,wx:.18,wy:.11};
  var TIER_COLORS=[YELLOW,BLUE,MINT,VIOLET,YELLOW];
  var TIER_SERIALS=["P-01","L-02","D-03","H-04","BKSP"];

  function digits(e,id,value,x,y,z,scale,color){
    for(var i=0;i<value.length;i++){
      if(value[i]===" ")continue;
      var center=x+(i-(value.length-1)*.5)*scale*.70;
      e.part(id+"-"+i,[center,y,z],[scale*.67,scale,.007],color,
        {material:8,glyph:value[i],emission:.11});
    }
  }
  function light(e,id,p,size,tint,watt){
    e.part(id,p,size,tint,{material:6,emission:watt});
  }
  function drawer(e){
    e.part("bay-foundation",[0,.43,-.021],[.856,.748,.444],TEAL,{...METAL,solid:true});
    e.part("case-floor",[0,.101,-.018],[.923,.106,.497],RUBBER,{...PLASTIC,solid:true});
    for(var side of [-1,1]){
      var x=side*.444;
      e.part("folded-jamb-"+side,[x,.46,.011],[.045,.75,.496],EDGE,METAL);
      e.part("case-toe-"+side,[x*.96,.046,.008],[.119,.063,.44],RUBBER,GASKET);
      e.part("side-panel-"+side,[side*.470,.494,-.044],[.025,.597,.382],TEAL,METAL);
      for(var height of [.23,.73]){
        e.part("corner-bolt-"+side+"-"+height,[x,height,.264],[.024,.025,.012],BOLT,
          {shape:2,pitch:Math.PI/2,material:27});
      }
      e.beam("transport-handle-"+side,[side*.48,.693,-.14],[side*.48,.693,.045],.026,STEEL,METAL);
      for(var z of [-.14,.045])
        e.beam("transport-standoff-"+side+"-"+z,[side*.463,.693,z],[side*.48,.693,z],.026,STEEL,METAL);
    }
    e.part("drawer-gasket",[0,.34,.232],[.771,.362,.022],RUBBER,GASKET);
    e.part("drawer-shelf",[0,.179,.20],[.759,.050,.15],STEEL,METAL);
    e.part("drawer-grip",[-.239,.235,.257],[.167,.030,.032],STEEL,BRUSHED);
    e.part("filter-plate",[.263,.319,.251],[.193,.162,.019],EDGE,METAL);
    for(var i=0;i<6;i++){
      e.part("filter-slot-"+i,[.263,.260+i*.024,.263],[.154,.007,.009],INK,GASKET);
    }
    e.part("lid-rubber",[0,.864,-.012],[.928,.027,.53],RUBBER,GASKET);
    e.part("lid-deck",[0,.908,-.012],[.996,.069,.564],TEAL,{...METAL,solid:true});
    e.part("lid-steel",[0,.946,-.031],[.944,.019,.498],STEEL,BRUSHED);
    for(var side of [-1,1])for(var z of [-.242,.199]){
      e.part("lid-fastener-"+side+"-"+z,[side*.446,.959,z],[.033,.012,.033],BOLT,
        {shape:2,material:27});
    }
  }
  function pick(e,id,y){
    e.beam(id+"-shaft",[-.41,y,.111],[.08,y,.106],.032,WOOD,{material:26});
    e.beam(id+"-grip",[-.156,y,.108],[.087,y,.106],.043,RUBBER,GASKET);
    e.part(id+"-eye",[-.384,y,.11],[.062,.057,.065],STEEL,BRUSHED);
    e.beam(id+"-heel",[-.387,y,.116],[-.365,y+.018,.218],.036,STEEL,BRUSHED);
    e.beam(id+"-hammer-end",[-.385,y,.111],[-.356,y-.021,.027],.027,STEEL,BRUSHED);
    e.part(id+"-hammer-face",[-.355,y-.023,.023],[.025,.028,.025],EDGE,METAL);
  }
  function dock(e,info,tier){
    var offer=info.upgrade?Math.min(tier+1,4):tier,accent=TIER_COLORS[offer];
    e.part("foam-liner",[-.139,.376,.251],[.401,.187,.014],INK,PLASTIC);
    e.part("foam-cutout",[-.139,.376,.261],[.388,.137,.011],RUBBER,GASKET);
    if(!info.permitted){
      pick(e,"issued-pick",.996);
    }else if(offer===1){
      e.part("laser-supply",[-.184,.375,.273],[.219,.085,.022],BLUE,METAL);
      for(var n=0;n<3;n++)
        e.part("laser-fin-"+n,[-.261+n*.030,.403,.289],[.011,.040,.015],STEEL,METAL);
      e.part("laser-collar",[-.045,.378,.276],[.077,.058,.026],TEAL,BRUSHED);
      light(e,"laser-window",[-.013,.376,.291],[.017,.038,.009],BLUE,info.upgrade?.available ? .54 : .17);
    }else if(offer===2){
      e.part("roller-housing",[-.143,.376,.277],[.271,.122,.034],EDGE,METAL);
      for(var side of [-1,1]){
        var x=-.143+side*.058;
        e.part("roller-cartridge-"+side,[x,.377,.298],[.085,.085,.031],RUBBER,
          {shape:2,pitch:Math.PI/2,material:27});
        for(var tooth=0;tooth<6;tooth++){
          var a=tooth*Math.PI/3+side*.3;
          e.part("roller-tooth-"+side+"-"+tooth,[x+Math.cos(a)*.032,.377+Math.sin(a)*.032,.318],
            [.012,.012,.01],STEEL,BRUSHED);
        }
      }
    }else if(offer===3){
      e.part("fan-collar",[-.216,.377,.290],[.108,.067,.068],VIOLET,METAL);
      e.beam("tapered-duct",[-.224,.377,.290],[-.094,.377,.291],.064,EDGE,{...METAL,parameter:.54});
      e.part("bell-rim",[-.092,.379,.296],[.122,.111,.021],STEEL,{shape:2,pitch:Math.PI/2,material:27});
      e.part("bell-shadow",[-.092,.379,.309],[.097,.080,.012],INK,{shape:2,pitch:Math.PI/2,material:24});
    }else if(offer===4){
      e.part("backspace-body",[-.144,.376,.283],[.268,.102,.041],RUBBER,METAL);
      e.part("keycap",[-.143,.381,.309],[.237,.079,.032],[.721,.714,.615],PLASTIC);
      digits(e,"keycap-legend","<--",-.141,.382,.330,.033,INK);
    }
    e.part("dock-placard",[-.151,.491,.260],[.373,.050,.015],INK,PLASTIC);
    digits(e,"dock-serial",TIER_SERIALS[info.permitted?offer:0],-.151,.493,.271,.030,accent);
  }
  function console(e,info,tier,time){
    e.part("console-socket",[-.164,.994,-.145],[.495,.078,.168],RUBBER,GASKET);
    e.part("console-casing",[-.163,1.129,-.175],[.527,.264,.134],EDGE,METAL);
    e.part("console-rim",[-.163,1.130,-.099],[.501,.237,.031],RUBBER,PLASTIC);
    e.part("console-screen",[-.163,1.130,-.079],[.463,.210,.014],INK,PLASTIC);
    var progress=Math.max(0,Math.min(1,info.progress||0)),percent=Math.floor(progress*100);
    var credits=Math.max(0,Math.min(99999,Math.floor(info.credits||0)));
    var available=Boolean(info.upgrade?.available),working=Boolean(info.auto&&info.permitted&&progress<1);
    var signal=info.canFinish?MINT:available?BLUE:YELLOW;
    var intensity=working?.89+Math.sin(time*8)*.15:.78;
    digits(e,"console-progress",("00"+percent).slice(-3)+"%",-.284,1.195,-.065,.044,WHITE);
    digits(e,"console-credit","CR "+credits,-.076,1.195,-.065,.035,TIER_COLORS[tier]);
    var indicator=info.canFinish?"HANDOFF":info.upgrade?("UP "+info.upgrade.price):"MAX KIT";
    digits(e,"console-offer",indicator,-.173,1.099,-.065,.029,signal);
    for(var i=0;i<12;i++){
      var filled=(i+.5)/12<=progress;
      light(e,"progress-segment-"+i,[-.364+i*.0365,1.055,-.064],[.027,.013,.009],
        filled?MINT:[.157,.222,.237],filled?intensity:.09);
    }
    for(var i=0;i<3;i++){
      var color=i===2?signal:i===1?BLUE:WHITE;
      e.part("selector-"+i,[-.327+i*.071,.869,.275],[.025,.026,.018],RUBBER,
        {shape:2,pitch:Math.PI/2,material:21});
      light(e,"selector-led-"+i,[-.327+i*.071,.870,.288],[.009,.01,.007],color,(i===2&&available?.88:.24));
    }
    e.part("fork-mount",[.375,.992,-.212],[.096,.088,.078],TEAL,METAL);
    e.beam("beacon-stud",[.375,1.011,-.213],[.375,1.269,-.213],.036,STEEL,METAL);
    e.part("beacon-gasket",[.375,1.265,-.213],[.104,.048,.104],RUBBER,
      {shape:2,material:23});
    var beacon=info.canFinish?MINT:YELLOW;
    light(e,"beacon",[.375,1.326,-.213],[.084,.078,.084],beacon,info.canFinish?1.18+Math.sin(time*4)*.11:.27);
    e.part("beacon-hood",[.375,1.375,-.213],[.101,.023,.101],RUBBER,
      {shape:2,material:23});
  }
  function scales(e,info){
    e.part("scale-housing",[.259,.993,.050],[.383,.075,.348],TEAL,METAL);
    e.part("scale-recess",[.259,1.035,.051],[.335,.013,.297],STEEL,BRUSHED);
    for(var side of [-1,1]){
      e.part("tray-long-rim-"+side,[.259+side*.173,1.061,.051],[.023,.047,.328],EDGE,METAL);
      e.part("tray-short-rim-"+side,[.259,1.061,.051+side*.159],[.341,.047,.023],EDGE,METAL);
    }
    e.part("scale-display",[.257,.996,.234],[.175,.038,.013],INK,PLASTIC);
    var weight=Math.max(0,Math.min(9999,Math.floor(info.reward?.amount||0)));
    digits(e,"scale-units",weight+" KG",.257,.997,.244,.024,MINT);
    var count=Math.min(7,Math.ceil((info.progress||0)*14));
    var pieces=[
      [.212,0,.087,.054,.049,.040],[.302,0,.064,.040,.044,.048],[.195,0,-.004,.057,.041,.048],
      [.271,0,-.043,.058,.048,.039],[.351,0,.023,.047,.054,.040],[.324,0,-.044,.040,.042,.038],
      [.237,.038,.045,.068,.040,.034]
    ];
    for(var i=0;i<count;i++){
      var stone=pieces[i],x=stone[0],y=1.035+stone[1],z=stone[2],w=stone[3],h=stone[4],d=stone[5];
      var top=[x-.01,y+h,z-.009],rim=[[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w*.42,y,z+d/2],[x-w*.41,y,z+d/2]];
      for(var side=0;side<4;side++){
        var face=[rim[side],rim[(side+1)%4],top].map(function(p){return e.point(p);});
        e.b.triangle("tray-ore-"+i+"-"+side,face,side===2?BLUE:[.188+side*.023,.248+side*.023,.291+side*.024],
          {material:24,solid:false});
      }
    }
    if(info.canFinish){
      e.part("handoff-folder",[-.213,.97,.157],[.265,.024,.184],[.672,.458,.222],
        {...PLASTIC,yaw:.10});
      e.part("handoff-paper",[-.214,.986,.154],[.211,.009,.143],WHITE,{...PLASTIC,yaw:.10});
      for(var i=0;i<3;i++)
        e.part("handoff-rule-"+i,[-.215,.994,.116+i*.025],[.134,.007,.004],EDGE,PLASTIC);
      e.part("handoff-clip",[-.210,.999,.205],[.062,.012,.022],STEEL,BRUSHED);
    }
  }
  function draw(builder,site,snapshot,sceneTime){
    var work=site?.work;
    if(!work)return;
    var info=snapshot||{},tier=Math.min(4,Math.max(0,Math.floor(info.tier||0)));
    var time=Number.isFinite(sceneTime)?sceneTime:0;
    builder.site("meteor-workbench","陨石采样回收台",work.x,work.z,
      "可在现场读取开采进度、称重并更换设备。",function(b){
        var e=new Actors.Emitter(b,{x:0,y:work.y,z:0,yaw:work.yaw||0},"");
        drawer(e);
        dock(e,info,tier);
        console(e,info,tier,time);
        scales(e,info);
      });
  }
  return Object.freeze({draw:draw});
});
