/* Local service rounds. Route distance, handled objects and pedestrian reactions share the city clock. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-streets.js"):root.CityShuttleStreets,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-street-care-sites.js"):root.CityShuttleStreetCareSites,
    node?require("./city-shuttle-street-care-errand.js"):root.CityShuttleStreetCareErrand);
  if(node)module.exports=api;
  if(root)root.CityShuttleStreetCare=api;
})(typeof window!=="undefined"?window:globalThis,function(Streets,Actors,Sites,Errand){
  "use strict";
  var STEEL=[.39,.40,.35],RUBBER=[.112,.134,.115],PAINT=[.26,.39,.325],CREAM=[.76,.72,.57];
  var GOLD=[.75,.59,.27],BRISTLE=[.479,.341,.174],METAL={material:21};
  var COLLECTOR=Object.assign({},Actors.PROFILES[6],{id:"banyan-cleaner",worn:true,bag:false,
    hat:[.59,.42,.19],top:[.60,.355,.155],bottom:[.29,.29,.24],height:1.74});
  var GRIPS=[[-.27,1.00,.465],[.27,1.00,.465]];
  var LIFT_SECONDS=2.6;
  var BUNDLE_HEIGHT=.39,CARRY_FORWARD=.61,CARRY_HEIGHT=.912,GRIP_HEIGHT=.235,GRIP_FORWARD=-.13;
  var CARDBOARD=[.61,.459,.275],CARDBOARD_EDGE=[.423,.323,.204],BINDING=[.826,.706,.525];
  var RACK_PAINT=[.293,.385,.327],RACK_EDGE=[.472,.512,.415],RUST=[.444,.287,.163];
  var RACK_STEEL=[.304,.328,.305];
  var HOST_PROFILE=Object.assign({},Actors.PROFILES[7],{id:"banyan-lane-keeper",worn:true,apron:true,
    top:[.52,.337,.245],bottom:[.217,.268,.232],height:1.66});
  var SHOPPER_PROFILE=Object.assign({},Actors.PROFILES[16],{id:"banyan-lane-customer",worn:true,bag:true,
    top:[.34,.44,.465],bottom:[.26,.285,.254],height:1.71});
  var RECYCLING_LABELS={offer:"背巷 · 廖姨在等人幫忙",lift:"背巷 · 搬起綑好的紙板",carry:"背巷 · 把紙板放上分類架",
    report:"背巷 · 先讓買菜的街坊走過去",done:"背巷 · 路已騰開"};
  var LABELS={
    market:{idle:"清運站 · 待出發",collecting:"清運中 · 裝袋",moving:"清運中 · 請慢行",waiting:"清運車 · 讓人先行",stored:"清運車 · 已回收集棚"},
    garden:{idle:"露台保洁机 · 充电",moving:"露台清扫",waiting:"保洁机 · 等候行人",caught:"桌牌搭上保洁机",docked:"保洁机回充 · 桌牌到了充电位"}
  };

  function smooth(value){
    var t=Math.max(0,Math.min(1,value));return t*t*(3-2*t);
  }
  function mix(a,b,t){return a+(b-a)*t;}
  function route(points){var plan={points:points};plan._path=Streets.segments(plan);return plan;}
  var MARKET=route(Sites.MARKET),GARDEN=route(Sites.GARDEN);
  var SHOPPER_START=[Errand.PICKUP.x,Errand.PICKUP.y,Errand.PICKUP.z-1.22];
  var SHOPPER=route([SHOPPER_START,[Errand.PICKUP.x,Errand.PICKUP.y,Errand.PICKUP.z+1.10],
    [Errand.PICKUP.x+.45,Errand.PICKUP.y,Errand.PICKUP.z+1.93],
    [Errand.PICKUP.x+1.24,Errand.PICKUP.y,Errand.PICKUP.z+2.31]]);
  function marker(plan,point){return plan._path.segments[plan.points.indexOf(point)].start;}
  var BAG_STOPS=Sites.BAGS.map(function(bag){return marker(MARKET,bag.stop);});
  var LEAF_STOPS=Sites.LEAVES.map(function(point){return marker(GARDEN,point);});
  var BLOW_STOPS=[Sites.CARD.origin,Sites.CARD.first,Sites.CARD.last].map(function(point){return marker(GARDEN,point);});
  function sample(road,distance){
    return Streets.sample(road,Math.max(0,Math.min(road._path.length-.00001,distance)));
  }
  function floorAt(hooks,x,z,y){
    if(!hooks)return y;
    var floor=hooks.ground(x,z,y+.65);
    return Number.isFinite(floor)&&Math.abs(floor-y)<.31?floor:null;
  }
  function roadPose(road,distance,hooks){
    var p=sample(road,distance);
    var a=sample(road,distance-.47),b=sample(road,distance+.47);
    p.y=floorAt(hooks,p.x,p.z,p.y);
    p.yaw=Math.atan2(b.x-a.x,b.z-a.z);
    return p;
  }
  function carryLift(player){
    var stride=(player.gaitCycles||0)*Math.PI*2;
    return CARRY_HEIGHT-.27*(player.crouch||0)+Math.sin(stride)**2*.024*Math.min(1,(player.speed||0)/1.4);
  }
  function carryPose(player){
    var yaw=Math.PI-(player.bodyYaw??player.yaw??0);
    return {x:player.x+Math.sin(yaw)*CARRY_FORWARD,y:player.y+carryLift(player),z:player.z+Math.cos(yaw)*CARRY_FORWARD,yaw:yaw};
  }
  function carryHands(player){
    var height=carryLift(player)+GRIP_HEIGHT,width=Errand.PICKUP.width/2,forward=CARRY_FORWARD+GRIP_FORWARD;
    return [[-width,height,forward],[width,height,forward]];
  }
  function pickupBlocks(pose,radius){
    var p=Errand.PICKUP;
    if(Math.abs(p.y-pose.y)>.90)return false;
    var dx=Math.max(0,Math.abs(p.x-pose.x)-p.width/2),dz=Math.max(0,Math.abs(p.z-pose.z)-p.depth/2);
    return Math.hypot(dx,dz)<=radius;
  }
  function ahead(p,d){
    return {x:p.x+Math.sin(p.yaw)*d,y:p.y,z:p.z+Math.cos(p.yaw)*d};
  }
  function clearance(p,world,hooks,people){
    if(p.y==null)return false;
    for(var [forward,h,r] of world){
      var part=ahead(p,forward),floor=floorAt(hooks,part.x,part.z,p.y);
      if(floor==null||hooks&&!hooks.clear(part.x,floor+h,part.z,r))return false;
      for(var person of people){
        if(person.hidden||Math.abs(person.pose.y-p.y)>1.1)continue;
        var gap=r+(person.mode==="cycle"?.80:.44);
        if(Math.abs(part.x-person.pose.x)<gap&&(part.x-person.pose.x)**2+(part.z-person.pose.z)**2<gap*gap)return false;
      }
    }
    return true;
  }
  // Full footprint, measured from the pusher's hips or the centre of the cleaner.
  var CART_CLEAR=[[0,1,.35],[.63,.64,.44],[1.17,.67,.46]],
    ROBOT_CLEAR=[[-.22,.32,.28],[.23,.35,.31]],SHOPPER_CLEAR=[[0,.98,.34]];
  function carrier(road){return {d:0,speed:0,pose:roadPose(road,0),phase:"idle"};}
  function move(actor,road,goal,maxSpeed,dt,hooks,people,footprint){
    var speed=Math.min(maxSpeed,actor.speed+dt*1.55);
    var distance=Math.min(goal,actor.d+speed*dt);
    var pose=roadPose(road,distance,hooks);
    if(!clearance(pose,footprint,hooks,people)){actor.speed=0;return "waiting";}
    actor.d=distance;actor.pose=pose;actor.speed=distance===goal?0:speed;
    return "moving";
  }
  function Controller(){
    this.market=carrier(MARKET);
    this.garden=carrier(GARDEN);
    this.footprints=[[this.market,CART_CLEAR],[this.garden,ROBOT_CLEAR]];
    this.collected=0;this.lift=null;
    this.leaves=0;this.cardStage=0;this.cardMove=null;this.caughtAt=null;
    this.time=0;
    this.recyclingPhase=null;this.openedAt=null;this.shopper=carrier(SHOPPER);
  }
  Controller.prototype.prepare=function(hooks){
    for(var [actor,road] of [[this.market,MARKET],[this.garden,GARDEN]]){
      var pose=roadPose(road,actor.d,hooks);
      if(pose.y!=null)actor.pose=pose;
    }
  };
  Controller.prototype.blocks=function(pose,radius){
    if(Errand.blocked(this.recyclingPhase)&&pickupBlocks(pose,radius))return true;
    for(var [actor,footprint] of this.footprints){
      var body=actor.pose;
      if(Math.abs(body.x-pose.x)>3||Math.abs(body.y-pose.y)>1.1||Math.abs(body.z-pose.z)>3)continue;
      for(var [forward,,r] of footprint){
        var part=ahead(body,forward),gap=r+radius;
        if((part.x-pose.x)**2+(part.z-pose.z)**2<gap*gap)return true;
      }
    }
    return false;
  };
  Controller.prototype.photo=function(person){
    var p=person.pose,target=this.garden.pose,after=this.time-(this.caughtAt??Infinity);
    if(after<0||after>6||!person.id.startsWith("terrace-outdoor-")||this.blocks(p,.66))return null;
    if(Math.hypot(p.x-target.x,p.z-target.z)>8) return null;
    return {stamp:"terrace-reservation-card",yaw:Math.atan2(target.x-p.x,target.z-p.z)};
  };
  Controller.prototype.updateMarket=function(dt,time,hooks,people){
    var worker=this.market;
    if(time<Sites.CONDITIONS.market.start||worker.phase==="stored")return;
    if(this.lift!=null){
      this.lift+=dt;
      if(this.lift<LIFT_SECONDS)return;
      this.collected++;
      this.lift=null;
    }
    var stop=BAG_STOPS[this.collected]??MARKET._path.length;
    worker.phase=move(worker,MARKET,stop,.94,dt,hooks,people,CART_CLEAR);
    if(worker.d===stop){
      if(this.collected===Sites.BAGS.length)worker.phase="stored";
      else {worker.phase="collecting";this.lift=0;}
    }
  };
  Controller.prototype.updateGarden=function(dt,time,hooks,people){
    var cleaner=this.garden;
    if(time<Sites.CONDITIONS.garden.start||cleaner.phase==="docked")return;
    cleaner.phase=move(cleaner,GARDEN,GARDEN._path.length,1.20,dt,hooks,people,ROBOT_CLEAR);
    if(cleaner.d+.415>=LEAF_STOPS[this.leaves])this.leaves++;
    if(this.cardMove&&time>=this.cardMove.start+this.cardMove.duration)this.cardMove=null;
    if(this.cardStage===0&&cleaner.d>=BLOW_STOPS[0]-4.7){
      this.cardMove={a:Sites.CARD.stand,b:Sites.CARD.origin,start:time,duration:1.18,fromSlot:true};
      this.cardStage=1;
    }else if(this.cardStage===1&&!this.cardMove&&cleaner.d>=BLOW_STOPS[0]-.91){
      this.cardMove={a:Sites.CARD.origin,b:Sites.CARD.first,start:time,duration:1.03};
      this.cardStage=2;
    }else if(this.cardStage===2&&!this.cardMove&&cleaner.d>=BLOW_STOPS[1]-.91){
      this.cardMove={a:Sites.CARD.first,b:Sites.CARD.last,start:time,duration:1.52};
      this.cardStage=3;
    }else if(this.cardStage===3&&!this.cardMove&&cleaner.d+.41>=BLOW_STOPS[2]){
      this.cardStage=4;
      this.caughtAt=time;
    }
    if(cleaner.d===GARDEN._path.length)cleaner.phase="docked";
    else if(cleaner.phase==="moving"&&this.cardStage===4)cleaner.phase="caught";
  };
  Controller.prototype.update=function(dt,time,hooks,people,mission){
    this.time=time;
    var phase=mission?.phase;
    this.recyclingPhase=phase;
    if(phase==="report"||phase==="done"){
      this.openedAt??=time-(mission.elapsed||0);
      var shopper=this.shopper;
      if(time-this.openedAt>.30&&shopper.d<SHOPPER._path.length){
        var next=roadPose(SHOPPER,Math.min(SHOPPER._path.length,shopper.d+1.05*dt),hooks);
        if(this.blocks(next,.34))shopper.speed=0;
        else move(shopper,SHOPPER,SHOPPER._path.length,1.05,dt,hooks,people,SHOPPER_CLEAR);
      }
    }
    // The events only interact with the people in their own street.
    var local=function(p){return Math.abs(p.pose.x-this.x)<7&&Math.abs(p.pose.z-this.z)<7;};
    if(this.market.phase!=="stored"&&time>=Sites.CONDITIONS.market.start)
      this.updateMarket(dt,time,hooks,people.filter(local,this.market.pose));
    if(this.garden.phase!=="docked"&&time>=Sites.CONDITIONS.garden.start)
      this.updateGarden(dt,time,hooks,people.filter(local,this.garden.pose));
  };

  function drawBundle(b,at,solid){
    var width=Errand.PICKUP.width,depth=Errand.PICKUP.depth,height=BUNDLE_HEIGHT;
    b.site(Errand.PICKUP.id,"捆好的舊紙板",at.x,at.z,"磨毛的瓦楞紙邊、兩圈麻繩與一張過期便條",function(){
      var e=new Actors.Emitter(b,at),paper={material:24,wx:.81,wy:.18};
      e.part("bundle-core",[0,height/2,0],[width,height,depth],CARDBOARD_EDGE,{...paper,solid:solid});
      for(var i=0;i<10;i++){
        var y=.018+i*.038,shift=((i*7)%5-2)*.010;
        var tint=CARDBOARD.map(function(value){return value*(.76+.051*(i%4));});
        for(var side of [-1,1]){
          e.part("layer-edge-"+i+"-"+side,[shift,y,side*(depth/2+.003)],[width-.025-i%3*.030,.024,.014],tint,paper);
          e.part("layer-side-"+i+"-"+side,[side*(width/2+.003),y,shift],[.013,.024,depth-.022-i%4*.019],tint,paper);
        }
      }
      e.part("top-flap",[-.021,height+.006,.019],[width-.034,.018,depth-.035],CARDBOARD,paper);
      e.part("fold-line",[-.093,height+.017,.021],[.009,.005,.54],CARDBOARD_EDGE,{material:21});
      e.part("stain",[-.22,height+.017,.15],[.11,.004,.105],[.39,.29,.172],{shape:1,material:24});
      for(var x of [-.218,.218]){
        var ring=[[x,.018,-depth/2-.011],[x,height-.022,-depth/2-.016],[x,height+.024,-depth/2+.029],
          [x,height+.024,depth/2-.026],[x,height-.025,depth/2+.016],[x,.018,depth/2+.011]];
        for(var j=1;j<ring.length;j++)e.beam("tie-"+x+"-"+j,ring[j-1],ring[j],.022,BINDING,{material:13});
        e.ball("knot-"+x,[x,height+.038,.046],[.026,.020,.036],BINDING,{material:13});
        e.beam("loose-end-"+x,[x,height+.039,.046],[x+.076,height+.026,.117],.013,BINDING,{material:13});
      }
      for(var side of [-1,1]){
        var gripX=side*(width/2+.008),grip=[gripX,GRIP_HEIGHT,GRIP_FORWARD];
        e.beam("grip-"+side,[gripX,GRIP_HEIGHT,GRIP_FORWARD-.057],[gripX,GRIP_HEIGHT,GRIP_FORWARD+.068],.024,BINDING,{material:13});
        e.beam("grip-tail-"+side,grip,[side*(width/2-.016),height+.018,GRIP_FORWARD+.028],.018,BINDING,{material:13});
      }
      e.part("time-note",[.047,height+.021,-.097],[.18,.008,.147],CREAM,{material:24,yaw:.15});
      for(var i=0;i<3;i++)e.part("time-note-line-"+i,[.044,height+.026,-.136+i*.036],[.124-i*.021,.006,.010],CARDBOARD_EDGE,{material:21,yaw:.15});
    });
  }

  function drawSortingShelf(b){
    var shelf=Errand.SHELF,paving=Errand.PICKUP.y,h=shelf.y;
    b.site(shelf.id,"收集棚分類架",shelf.x,shelf.z,"補漆鐵架、層板和紙張分類牌",function(){
      var painted={material:23,wx:.32,wy:.29,solid:false},structure={...painted,solid:true},metal={material:21,solid:false};
      for(var x of [-.51,.51])for(var z of [-.345,.345]){
        b.part("post-"+x+"-"+z,x,paving+.589,z,.048,1.178,.061,RACK_PAINT,structure);
        b.part("foot-"+x+"-"+z,x,paving+.018,z,.101,.034,.122,RUST,metal);
        b.part("worn-corner-"+x+"-"+z,x+.022,h+.15,z,.010,.19,.030,RUST,metal);
      }
      for(var j=0;j<2;j++){
        var y=h+j*.66;
        b.part("shelf-"+j,0,y-.032,0,1.074,.064,.733,RACK_STEEL,structure);
        b.part("shelf-edge-"+j,.536,y-.023,0,.035,.063,.738,RACK_EDGE,metal);
        b.part("side-rail-"+j,0,y-.020,j?.351:-.351,1.067,.074,.028,RACK_PAINT,painted);
      }
      b.part("paper-sign",.554,h-.060,.033,.026,.077,.301,CREAM,metal);
      b.text("paper-type","PAPER",.572,h-.057,.033,CARDBOARD_EDGE,.039,{yaw:Math.PI/2,solid:false});
      b.part("old-newsprint",-.302,h+.683,-.131,.241,.045,.308,[.63,.594,.483],painted);
      b.part("newsprint-fold",-.304,h+.712,-.120,.239,.013,.303,[.721,.672,.553],painted);
    });
  }

  function bagPosition(spec,index,care){
    var p=care.market.pose,slot=[.13-index*.27,.511+spec.radius*.73,1.18+index*.15];
    var onCart=new Actors.Emitter(null,p).point(slot);
    var start=[spec.x,.389+spec.radius*.73,spec.z],end=[p.x+onCart[0],onCart[1],p.z+onCart[2]];
    if(index<care.collected)return end;
    if(index!==care.collected||care.lift==null)return start;
    var q=smooth((care.lift-.54)/1.46);
    return [mix(start[0],end[0],q),mix(start[1],end[1],q)+Math.sin(q*Math.PI)*.42,mix(start[2],end[2],q)];
  }
  function drawSack(b,spec,position){
    var [x,y,z]=position,r=spec.radius;
    b.site(spec.id,"待收垃圾袋",x,z,"袋身和打结处一同从地面移动到推车托盘",function(){
      b.ball("body",0,y,0,r,r*.76,r*.81,spec.tint,{material:13,solid:false,glyph:"o"});
      b.ball("fold",r*.28,y+.075,r*.24,r*.62,r*.44,r*.69,spec.tint.map(function(v){return v*.89;}),{material:13,solid:false});
      b.part("tied-neck",.018,y+r*.70,-.017,.080,.107,.072,STEEL,{material:13,roll:.27,solid:false,glyph:":"});
      b.beam("knot-tail",[-.021,y+r*.84,.002],[-.085,y+r*.94,.015],.035,STEEL,{material:13,solid:false});
    });
  }
  function collectorPose(care){
    var p=care.market.pose;
    if(care.lift==null)return Object.assign({},p,{handTargets:GRIPS});
    var spec=Sites.BAGS[care.collected],position=bagPosition(spec,care.collected,care);
    var dx=position[0]-p.x,dz=position[2]-p.z,cos=Math.cos(p.yaw),sin=Math.sin(p.yaw);
    var hand=[dx*cos-dz*sin,position[1]-p.y+spec.radius*.78,dx*sin+dz*cos];
    var contact=smooth(care.lift/.54)*(1-smooth((care.lift-1.74)/.64));
    var reach=GRIPS[0].map(function(v,i){return mix(v,hand[i],contact);});
    return Object.assign({},p,{inspect:smooth(care.lift/.57)*(1-smooth((care.lift-.9)/1.43))*.85,handTargets:[reach,GRIPS[1]]});
  }
  function drawCart(b,worker,ground){
    var p=worker.pose,options={material:23,wx:.29,wy:.24,detail:1};
    b.site("refuse-cart","清運手推車",p.x,p.z,"鋼架、橡膠輪、磨舊托盤、反光牌和雙手扶手",function(){
      var e=new Actors.Emitter(b,p);
      e.part("tray",[0,.474,1.07],[.93,.095,1.08],PAINT,options);
      for(var side of [-1,1]){
        e.part("tray-side-"+side,[side*.448,.661,1.11],[.058,.304,.99],PAINT,options);
        e.part("rim-"+side,[side*.45,.822,1.12],[.059,.064,1.02],STEEL,METAL);
        e.beam("handle-"+side,[side*.27,1,.465],[side*.40,.53,.92],.041,STEEL,METAL);
        e.beam("grip-"+side,[side*.16,1,.465],[side*.33,1,.465],.058,RUBBER,{material:13});
        var q=e.point([side*.494,0,1.18]),wheelGround=ground?.(p.x+q[0],p.z+q[2],p.y+.64);
        var y=(Number.isFinite(wheelGround)?wheelGround:p.y)+.23;
        b.part("tyre-"+side,q[0],y,q[2],.453,.098,.453,RUBBER,
          {shape:2,yaw:p.yaw,roll:Math.PI/2,parameter:1,material:13,solid:false,glyph:"o"});
        b.part("hubcap-"+side,q[0]+Math.cos(p.yaw)*side*.043,y,q[2]-Math.sin(p.yaw)*side*.043,.329,.016,.329,STEEL,
          {shape:2,yaw:p.yaw,roll:Math.PI/2,parameter:1,material:21,solid:false});
        for(var i=0;i<3;i++){
          var angle=worker.d/.23+i*Math.PI*2/3,end=q[2]+Math.cos(p.yaw)*Math.cos(angle)*.131,
            x=q[0]+Math.sin(p.yaw)*Math.cos(angle)*.131+Math.cos(p.yaw)*side*.058;
          b.beam("spoke-"+side+"-"+i,[q[0]+Math.cos(p.yaw)*side*.058,y,q[2]-Math.sin(p.yaw)*side*.058],
            [x,y+Math.sin(angle)*.13,end-Math.sin(p.yaw)*side*.058],.021,RUBBER,{material:21,solid:false});
        }
      }
      e.part("tray-nose",[0,.655,1.586],[.916,.288,.054],PAINT,options);
      e.part("tow-plate",[0,.625,1.619],[.27,.123,.02],GOLD,{material:21,glyph:"="});
      e.part("foot",[0,.293,.62],[.13,.38,.13],STEEL,METAL);
    });
  }
  function cardPose(care){
    if(care.cardStage===4){
      var robot=care.garden.pose,p=ahead(robot,.443);
      return {x:p.x,y:p.y+.408,z:p.z,yaw:robot.yaw,pitch:.21};
    }
    var move=care.cardMove,point=[Sites.CARD.stand,Sites.CARD.origin,Sites.CARD.first,Sites.CARD.last][care.cardStage];
    if(!move)return {x:point[0],y:point[1]+(care.cardStage===0?.123:.019),z:point[2],
      yaw:care.cardStage===0?0:.38,pitch:care.cardStage===0?-.10:Math.PI/2};
    var t=(care.time-move.start)/move.duration,f=smooth(t),arc=Math.sin(t*Math.PI);
    return {x:mix(move.a[0],move.b[0],f),y:mix(move.a[1]+(move.fromSlot?.123:.019),move.b[1]+.019,f)+arc*.54,
      z:mix(move.a[2],move.b[2],f),yaw:(move.fromSlot?f*.38:.38)+arc*1.15,
      pitch:mix(move.fromSlot?-.10:Math.PI/2,Math.PI/2,f)+arc*2.2};
  }
  function drawCard(b,p){
    b.site("reservation-card","露台的预约桌牌",p.x,p.z,"预约桌牌沿露台被风翻动，最后挂在清洁机前缘",function(){
      var e=new Actors.Emitter(b,p);
      e.part("card-stock",[0,0,0],[.411,.285,.022],CREAM,{material:26,wx:.017,glyph:"="});
      e.part("card-border",[0,.092,.016],[.378,.040,.010],GOLD,{material:21,glyph:"-"});
      e.part("card-ink-a",[-.053,-.007,.015],[.212,.058,.010],[.31,.34,.247],{glyph:"-"});
      e.part("card-ink-b",[-.051,-.062,.015],[.216,.021,.010],[.24,.33,.275],{glyph:"-"});
      e.part("card-mark",[.111,-.015,.014],[.061,.071,.012],[.60,.322,.168],{glyph:"*"});
      e.part("back-stamp",[.094,.073,-.015],[.064,.045,.009],[.60,.322,.168],{glyph:"*"});
    });
  }
  function drawRobot(b,care){
    var robot=care.garden,p=robot.pose,docked=robot.phase==="docked"||robot.phase==="idle";
    b.site("terrace-scrubber","露台清洁机",p.x,p.z,"保险杠、滚轮、液箱、状态灯和两盘接地边刷",function(){
      var e=new Actors.Emitter(b,p);
      e.part("bumper",[0,.174,0],[.896,.14,.920],RUBBER,{shape:2,parameter:1,material:13,glyph:"o"});
      e.part("housing",[0,.292,-.016],[.803,.229,.828],[.64,.677,.597],{shape:2,parameter:.89,material:21});
      e.part("service-lid",[0,.444,-.086],[.568,.110,.514],PAINT,{shape:2,parameter:.71,material:21});
      e.part("rangefinder",[0,.502,-.093],[.177,.056,.167],RUBBER,{shape:2,parameter:1,material:21});
      e.part("front-rubber-seal",[0,.302,.385],[.346,.118,.044],RUBBER,METAL);
      e.part("intake",[0,.071,.323],[.29,.066,.108],RUBBER,METAL);
      e.part("status-lamp",[0,.360,.395],[.105,.031,.022],docked?[.32,.67,.47]:GOLD,
        {material:6,emission:docked?.52:.55+Math.sin(care.time*4)*.28,glyph:"*"});
      for(var side of [-1,1]){
        e.part("tyre-"+side,[side*.362,.119,-.12],[.217,.14,.217],RUBBER,
          {shape:2,parameter:1,roll:Math.PI/2,material:13,glyph:"o"});
        e.part("brush-hub-"+side,[side*.229,.102,.255],[.235,.049,.235],STEEL,{shape:2,parameter:1,material:21});
        for(var i=0;i<5;i++){
          var arc=(side*(docked?0:care.time*16)+i*Math.PI*.4);
          var x=side*.229,z=.255;
          e.beam("brush-"+side+"-"+i,[x+Math.sin(arc)*.073,.087,z+Math.cos(arc)*.073],
            [x+Math.sin(arc+.30)*.173,.025,z+Math.cos(arc+.30)*.173],.037,BRISTLE,{material:13});
        }
      }
    });
  }
  Controller.prototype.draw=function(b,camera,ground,visible,mission,player){
    var worker=this.market,cleaner=this.garden,p=worker.pose,r=cleaner.pose,audio=[],visiblePeople=0;
    var distance=function(target){return Math.hypot(camera[0]-target.x,camera[1]-target.y,camera[2]-target.z);};
    function sound(kind,id,target,radius,gain,other){
      if(distance(target)<radius)audio.push(Object.assign({kind:kind,id:id,x:target.x,y:target.y+.42,z:target.z,radius:radius,gain:gain},other));
    }
    if(visible(p,3.3,210)){
      var mode=this.lift!=null?"collect":worker.speed>.02?"walk":"wait";
      Actors.drawPerson(b,"banyan-cleaner",collectorPose(this),COLLECTOR,mode,this.time,worker.speed,distance(p),worker.d);
      drawCart(b,worker,ground);
      visiblePeople++;
    }
    for(var i=0;i<Sites.BAGS.length;i++){
      var point=bagPosition(Sites.BAGS[i],i,this);
      if(visible({x:point[0],y:point[1],z:point[2]},1.2,74))drawSack(b,Sites.BAGS[i],point);
    }
    if(worker.speed>.02)sound("footsteps","banyan-cleaner",p,18,.22,{oneShot:true,event:Math.floor(Actors.gaitPhase("walk",COLLECTOR,worker.d,this.time)/Math.PI)});
    if(this.lift!=null)sound("paper-rustle","bag-lift",p,13,.49,{oneShot:true,event:this.collected});
    if(visible(r,1.7,112))drawRobot(b,this);
    var card=cardPose(this);
    if(visible(card,.54,64))drawCard(b,card);
    for(var i=this.leaves;i<Sites.LEAVES.length;i++){
      var [x,y,z]=Sites.LEAVES[i];
      if(!visible({x:x,y:y,z:z},.47,52))continue;
      b.site("terrace-leaves-"+i,"露台落叶",x,z,"边刷经过后进入保洁机集尘盒",function(){
        for(var j=0;j<3;j++)b.part("leaf-"+j,(j-1)*.091,y+.019,(j-1)*.078,.092-j*.012,.013,.069,
          j%2?GOLD:[.55,.413,.192],{yaw:j*.74,material:13,glyph:",",solid:false});
      });
    }
    if(cleaner.phase!=="idle"&&cleaner.phase!=="docked")sound("sweeper","terrace-scrubber",r,26,cleaner.speed>.01?.52:.20);
    if(this.cardMove)sound("paper-rustle","terrace-card",card,19,.50,{oneShot:true,event:this.cardStage});
    var events=[[worker,"market","banyan-cleaning",18],[cleaner,"garden","terrace-scrubber",25]].map(function([actor,area,id,range]){
      return {id:id,kind:"street-life",phase:actor.phase,label:LABELS[area][actor.phase],
        x:actor.pose.x,z:actor.pose.z,range:range};
    });
    if(mission?.phase){
      var phase=mission.phase,blocked=Errand.blocked(phase),carried=Errand.carrying(phase),stored=phase==="report"||phase==="done";
      var pickup=Errand.PICKUP,shelf=Errand.SHELF,host=Errand.HOST,shopper=this.shopper;
      var crossed=shopper.d>pickup.z-SHOPPER_START[2]+pickup.depth/2+.21;
      var load=blocked?pickup:stored?shelf:carried&&player?.carry===Errand.CARRY_ID?carryPose(player):null;
      if(load&&visible(load,1.2,100))drawBundle(b,load,blocked);
      if(visible(shelf,1.4,100))drawSortingShelf(b);
      if(visible(host,.7,90)){
        var hostPose={...host,lookYaw:stored?.35:-.17};
        Actors.drawPerson(b,host.id,hostPose,HOST_PROFILE,phase==="done"?"talk":"wait",this.time,0,distance(host),0);
        visiblePeople++;
      }
      if(visible(shopper.pose,.7,90)){
        var shopperPose={...shopper.pose,name:"芝姐",lookYaw:stored?0:-.15};
        var mode=shopper.speed>.02?"walk":"wait";
        Actors.drawPerson(b,"banyan-lane-shopper",shopperPose,SHOPPER_PROFILE,mode,this.time,shopper.speed,distance(shopperPose),shopper.d);
        if(mode==="walk")sound("footsteps","banyan-lane-shopper",shopperPose,14,.25,{oneShot:true,
          event:Math.floor(Actors.gaitPhase("walk",SHOPPER_PROFILE,shopper.d,this.time)/Math.PI)});
        visiblePeople++;
      }
      if(carried&&load&&mission.elapsed<.63)sound("paper-rustle","banyan-bundle-lift",load,15,.57,{oneShot:true,event:1});
      if(phase==="report"&&mission.elapsed<.67)sound("paper-rustle","banyan-bundle-store",shelf,15,.59,{oneShot:true,event:1});
      events.push({id:Errand.ID,kind:"street-life",phase:phase,label:phase==="report"&&crossed?"背巷 · 芝姐從新通道走過去了":RECYCLING_LABELS[phase],
        x:pickup.x,z:pickup.z,range:14,blocked:blocked,carried:carried,stored:stored,crossed:crossed,residentTravel:shopper.d});
    }
    return {visiblePeople:visiblePeople,audio:audio,events:events};
  };
  return Object.freeze({Controller:Controller,carryHands:carryHands,carryPose:carryPose});
});
