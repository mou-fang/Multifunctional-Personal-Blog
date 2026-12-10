/* A hinged shop sign travels through the middle market and is fitted to an existing frontage. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-flower-bus.js"):root.CityShuttleFlowerBus);
  if(node)module.exports=api;
  if(root)root.CityShuttleFishSign=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors,Motion){
  "use strict";
  var ID="shiqu-fish-sign",FLOOR=2.2975,LANE=1693.49,HOME=674.59,EAST=Math.PI/2;
  var DELIVERY_END=6.4,RATTLE_END=9.8,FOLD_END=15.2,PARK=19.5,LIFT=22.1,MOUNT=27.1,OPEN=32.2,END=42;
  var BOARD=[.506,.357,.214],SHELL=[.291,.508,.476],BELLY=[.753,.675,.465],BRASS=[.729,.495,.240];
  var BLACK=[.173,.210,.198],STEEL=[.351,.413,.365],RED=[.683,.347,.224],BONE=[.831,.786,.647];
  var WOOD={material:26,wx:.20,wy:.43,solid:false},METAL={material:21,solid:false};
  var RUBBER={material:13,solid:false},FACE={material:23,detail:1,wx:.30,wy:.23};
  var COURIER=Object.assign({},Actors.PROFILES[11],{bag:false,hat:[.36,.43,.38],top:[.655,.503,.279],bottom:[.273,.327,.367],cloth:[3,2]});
  var FITTER=Object.assign({},Actors.PROFILES[4],{bag:false,apron:true,worn:true,top:[.428,.544,.520],bottom:[.303,.347,.327],cloth:[1,2]});
  var PASSER=Object.assign({},Actors.PROFILES[13],{bag:false,jewelry:3,top:[.603,.355,.380],bottom:[.365,.326,.321]});
  var LABELS={delivery:"手推车送来木鱼招牌",rattle:"鱼鳍敲车架，路人停步",fold:"店员和送货员合上鱼鳍",position:"收窄后的招牌到了卷帘门边",mount:"木鱼离开车托，挂到墙钩上",unfold:"固定招牌，再把鱼鳍打开",clear:"手推车让出巷边，路人继续逛街",done:"木鱼挂稳，石阶市继续营业"};
  function point(x,y,z){return [x,y,z];}
  function heading(p,target){return Math.atan2(target[0]-p[0],target[2]-p[2]);}
  function spawn(suffix,name,x,y,z,target){
    return {id:ID+"-"+suffix,name:"石渠坊 · "+name,x:x,y:y,z:z,yaw:Math.atan2(target[0]-x,z-target[2]),
      pitch:Math.atan2(target[1]-y,Math.hypot(target[0]-x,target[2]-z))};
  }
  var SPAWNS=Object.freeze([
    spawn("approach","石阶市送招牌",668.65,4.355,1697.02,[665.8,3.29,LANE]),
    spawn("workbench","看师傅收鳍",673.36,4.19,1696.84,[671.6,3.53,LANE]),
    spawn("installed","卷帘门木鱼牌",677.19,4.20,1696.77,[HOME,4.12,1692.37])
  ]);
  function clamp(value){return Math.max(0,Math.min(1,value));}
  function ease(time,start,end){var u=clamp((time-start)/(end-start));return u*u*(3-2*u);}
  function pace(time,start,end,distance){var t=clamp((time-start)/(end-start));return 6*t*(1-t)*distance/(end-start);}
  function mix(a,b,t){return a+(b-a)*t;}
  function blend(a,b,t){return a.map(function(v,i){return mix(v,b[i],t);});}
  function pose(p,yaw){return {x:p[0],y:p[1],z:p[2],yaw:yaw};}
  function xyz(p){return [p.x,p.y,p.z];}
  function relative(p,w){var a=w[0]-p.x,b=w[2]-p.z,c=Math.cos(p.yaw),s=Math.sin(p.yaw);return [a*c-b*s,w[1]-p.y,a*s+b*c];}

  function author(b){
    b.site(ID,"石渠坊半山巷的招牌挂位",0,0,"旧卷帘门前的挂梁、铜销、二级上工石和装卸记号给招牌留出实体挂位",function(){
      b.part("sill-base",HOME,FLOOR+.044,1692.76,1.24,.088,.64,[.482,.463,.401],FACE);
      b.part("sill-step",HOME,FLOOR+.125,1692.54,1.09,.159,.43,[.556,.541,.455],FACE);
      b.part("wood-backer",HOME,4.24,1692.082,1.45,.263,.131,BOARD,{material:26,wx:.26,wy:.42});
      for(var side of [-1,1]){
        var x=HOME+side*.376;
        b.part("bolt-plate-"+side,x,4.24,1692.165,.107,.176,.062,STEEL,METAL);
        b.beam("steel-hanger-"+side,[x,4.213,1692.16],[x,4.213,1692.37],.067,STEEL,METAL);
        b.beam("hook-lip-"+side,[x,4.213,1692.37],[x,4.309,1692.37],.067,BRASS,METAL);
        for(var y of [4.184,4.292])b.ball("screw-"+side+"-"+y,x,y,1692.203,.017,.017,.010,BLACK,METAL);
      }
      b.part("spacer-ledger",HOME,3.89,1692.133,1.26,.079,.122,BOARD,WOOD);
      b.part("tin-number",HOME+.831,3.71,1692.09,.251,.194,.024,SHELL,METAL);
      b.text("number","27",HOME+.831,3.75,1692.109,BONE,.082,{solid:false});
      for(var [index,x] of [HOME-.923,HOME+.938].entries()){
        b.part("unloading-mark-"+index,x,FLOOR+.021,1693.80,.039,.009,.48,BELLY,METAL);
        b.part("unloading-return-"+index,x+(index===0?.084:-.084),FLOOR+.021,1694.02,.205,.010,.042,BELLY,METAL);
      }
    },{kind:"market-facility",bounds:[673.35,675.84,1691.79,1694.10]});
  }

  function world(p,u,v,w){
    var roll=p.roll||0,c=Math.cos(roll),s=Math.sin(roll);
    return Motion.worldPoint(p,[u*c-v*s,u*s+v*c,w]);
  }
  function fin(p,side,amount,wave){
    var angle=mix(.14,1.43,amount)+wave*side;
    var hinge=[-.28,-.08,side*.124];
    function local(u,v,w){return world(p,hinge[0]+u,hinge[1]+v*Math.cos(angle)+w*Math.sin(angle),
      hinge[2]+side*(w*Math.cos(angle)-v*Math.sin(angle)));}
    return {corners:[local(0,0,0),local(-.41,-.15,.26),local(-.15,-.26,.55),local(.12,-.16,.26),local(.21,.028,0)],
      grip:local(-.15,-.18,.37),pin:local(.02,0,.009)};
  }
  function drawFish(b,p,fold,wave){
    b.site(ID+"-panel","木鱼招牌",0,0,"木雕鱼身、金属侧鳍和开合销一起沿手推车和挂架移动",function(){
      var body=[[-.65,.060,.055],[-.47,.212,.119],[-.15,.307,.149],[.27,.291,.142],[.59,.179,.097],[.72,.096,.076]];
      var sides=8;
      function section(row,index){var a=index*2*Math.PI/sides;return world(p,row[0],row[1]*Math.cos(a),row[2]*Math.sin(a));}
      for(var i=1;i<body.length;i++)for(var j=0;j<sides;j++){
        var a=section(body[i-1],j),c=section(body[i],j),d=section(body[i],j+1),e=section(body[i-1],j+1);
        var tint=j>=2&&j<6?BELLY:SHELL;
        b.triangle("fish-carving-"+i+"-"+j+"a",[a,c,d],tint,WOOD);
        b.triangle("fish-carving-"+i+"-"+j+"b",[a,d,e],tint,WOOD);
      }
      for(var [index,row] of [body[0],body.at(-1)].entries())for(var j=0;j<sides;j++){
        b.triangle("nose-cap-"+index+"-"+j,[world(p,row[0],0,0),section(row,j),section(row,j+1)],SHELL,WOOD);
      }
      var tail=[world(p,-.55,0,0),world(p,-.94,.24,-wave*.13),world(p,-.87,.017,.01),world(p,-.94,-.225,wave*.13)];
      b.triangle("tail-upper",tail.slice(0,3),RED,WOOD);
      b.triangle("tail-lower",[tail[0],tail[2],tail[3]],RED,WOOD);
      for(var j=1;j<tail.length;j++)b.beam("tail-grain-"+j,tail[0],tail[j],.028,BOARD,WOOD);
      for(var side of [-1,1]){
        var hinge=fin(p,side,fold,wave),f=hinge.corners;
        for(var j=1;j<f.length-1;j++)b.triangle("hinged-fin-"+side+"-"+j,[f[0],f[j],f[j+1]],RED,METAL);
        b.ring("rolled-fin-rim-"+side,f,.023,BRASS,METAL);
        b.beam("fin-rib-"+side,f[0],f[2],.021,BOARD,WOOD);
        b.ball("hinge-pin-"+side,...hinge.pin,.043,.033,.036,BRASS,METAL);
        b.ball("carved-eye-white-"+side,...world(p,.510,.073,side*.108),.081,.073,.028,BONE,WOOD);
        b.ball("carved-eye-iris-"+side,...world(p,.528,.073,side*.127),.044,.045,.016,BLACK,METAL);
        b.ball("eye-highlight-"+side,...world(p,.544,.089,side*.139),.012,.013,.007,BONE,METAL);
        b.beam("mouth-"+side,world(p,.619,-.049,side*.082),world(p,.727,-.026,side*.071),.016,RED,METAL);
        for(var i=0;i<5;i++){
          var sx=.18-i*.113;
          b.beam("carved-scale-"+side+"-"+i,world(p,sx,.093,side*.147),world(p,sx+.027,.035,side*.151),.017,BRASS,METAL);
        }
      }
      for(var side of [-1,1]){
        var x=side*.376;
        var eye=[[x-.038,-.127,-.086],[x+.041,-.127,-.086],[x+.041,.003,-.086],[x-.038,.003,-.086]].map(function(v){return world(p,...v);});
        b.ring("load-eye-"+side,eye,.032,BRASS,METAL);
      }
    });
  }

  function drawCart(b,p,travel){
    b.site(ID+"-cart","送招牌手推车",0,0,"有轮轴、推把和木质卡槽的旧手推车沿半山巷行驶",function(){
      function q(x,y,z){return Motion.worldPoint(p,[x,y,z]);}
      function beam(id,a,c,w,tint,finish){b.beam(id,q(...a),q(...c),w,tint,finish);}
      var facing={yaw:p.yaw,material:26,wx:.25,wy:.33,solid:false};
      for(var i=0;i<5;i++)b.part("bed-batten-"+i,...q((i-2)*.134,.364,0),.123,.064,1.48,BOARD,facing);
      beam("under-axle",[-.42,.198,.23],[.42,.198,.23],.047,STEEL,METAL);
      for(var side of [-1,1]){
        beam("outside-frame-"+side,[side*.333,.365,-.78],[side*.333,.365,.76],.063,SHELL,METAL);
        beam("handle-post-"+side,[side*.292,.36,-.69],[side*.24,1.04,-.88],.045,STEEL,METAL);
        beam("rubber-grip-"+side,[side*.15,1.04,-.88],[side*.31,1.04,-.88],.056,BLACK,RUBBER);
        beam("cradle-riser-"+side,[-.25,.40,side*.47],[-.25,.865,side*.47],.078,BOARD,WOOD);
        beam("cradle-rail-"+side,[-.28,.865,side*.47],[.29,.865,side*.47],.085,BOARD,WOOD);
        var wheel=q(side*.374,.19,.24);
        b.cylinder("rubber-wheel-"+side,...wheel,.194,.078,.194,BLACK,{roll:Math.PI/2,yaw:p.yaw,material:13,solid:false});
        b.cylinder("steel-hub-"+side,...q(side*.413,.19,.24),.102,.022,.102,STEEL,{roll:Math.PI/2,yaw:p.yaw,material:21,solid:false});
        for(var i=0;i<4;i++){
          var a=travel/.19+i*Math.PI/2;
          beam("spoke-"+side+"-"+i,[side*.425,.19,.24],[side*.425,.19+Math.sin(a)*.151,.24+Math.cos(a)*.151],.017,BELLY,METAL);
        }
      }
      var nose=q(0,.386,.773);
      b.part("reflector",...nose,.214,.111,.039,RED,{yaw:p.yaw,material:6,emission:.12,solid:false});
      beam("stand",[0,.345,-.52],[0,.064,-.56],.057,STEEL,METAL);
    });
  }

  function Controller(){this.time=0;this.update(0,0);}
  Controller.prototype.update=function(dt,time,ground){
    this.time=Math.max(0,time);
    var t=this.time;
    var into=ease(t,0,DELIVERY_END),settle=ease(t,FOLD_END,PARK),out=ease(t,OPEN,END);
    var centre=mix(663.8,671.18,into)+(HOME-671.18)*settle;
    var turn=ease(t,OPEN,34.4),cartX=centre-9.81*out,cartZ=LANE+.28*Math.sin(Math.PI*turn);
    var cartY=ground?.(cartX,cartZ,FLOOR+.45);
    if(!Number.isFinite(cartY)||Math.abs(cartY-FLOOR)>.10)cartY=FLOOR;
    this.cart=pose(point(cartX,cartY,cartZ),EAST+Math.PI*turn);
    this.travel=centre-663.8+9.81*out;
    this.speed=pace(t,0,DELIVERY_END,7.38)+pace(t,FOLD_END,PARK,HOME-671.18)+pace(t,OPEN,END,9.81);
    var lift=ease(t,LIFT,LIFT+2.9),hang=ease(t,LIFT+1.6,MOUNT),fold=ease(t,10.97,14.36)*(1-ease(t,MOUNT+.5,OPEN-.45));
    var snag=ease(t,5.18,DELIVERY_END)*(1-ease(t,RATTLE_END,11.0));
    this.wave=snag?snag*Math.sin(t*17)*.20:0;
    this.fish=pose(point(centre,mix(cartY+1.111,4.26,lift)+Math.sin(Math.PI*hang)*.09,mix(LANE,1692.37,hang)),0);
    this.fish.roll=snag?snag*Math.sin(t*15)*.071:0;
    this.fold=fold;
    this.phase=t<DELIVERY_END?"delivery":t<RATTLE_END?"rattle":t<FOLD_END?"fold":t<LIFT?"position":
      t<MOUNT?"mount":t<OPEN?"unfold":t<END?"clear":"done";

    var hold=ease(t,9.1,11.2)*(1-ease(t,14.4,FOLD_END));
    var lead=ease(t,8.05,11.2)*(1-ease(t,FOLD_END,PARK)),step=ease(t,PARK,LIFT);
    var fitterX=mix(HOME+.49,671.26,lead)-.47*step;
    var fitterZ=mix(1692.69,1692.62,lead)+.04*step;
    var feet=ease(t,MOUNT+2.9,OPEN);
    fitterX+=.78*feet;fitterZ+=.40*feet;
    var fitterY=ground?.(fitterX,fitterZ,FLOOR+.42);
    if(!Number.isFinite(fitterY))fitterY=Math.abs(fitterX-HOME)<.52&&fitterZ<1692.80?FLOOR+.2045:FLOOR;
    var fitterPoint=[fitterX,fitterY,fitterZ];
    var courierPoint=Motion.worldPoint(this.cart,[0,0,-1.24]);
    if(hold>0) courierPoint=blend(courierPoint,[671.09,FLOOR,1694.36],hold);
    if(t>PARK&&t<OPEN)courierPoint=blend(courierPoint,[675.22,FLOOR,1693.50],ease(t,PARK,LIFT)*(1-ease(t,MOUNT+1.5,OPEN)));
    var watcherWalk=ease(t,0,5.3),watcherContinue=ease(t,14.72,25.55);
    var watcherPoint=[mix(677.91,672.87,watcherWalk)-9.55*watcherContinue,FLOOR,1694.87];
    var courier=pose(courierPoint,t>OPEN?this.cart.yaw:EAST);
    if(hold>.01||t>PARK&&t<OPEN)courier.yaw=heading(courierPoint,xyz(this.fish));
    var turnToFish=t>=RATTLE_END&&t<MOUNT||t>=OPEN;
    var fitter=pose(fitterPoint,turnToFish?heading(fitterPoint,xyz(this.fish)):Math.PI*.08);
    var passer=pose(watcherPoint,mix(-EAST,-2.18,ease(t,4.85,6.45)*(1-ease(t,13.28,15.1))));
    function hands(p,coords){p.handTargets=coords.map(function(w){return relative(p,w);});}
    function grips(cart){return [-1,1].map(function(side){return Motion.worldPoint(cart,[side*.24,1.04,-.88]);});}
    if(t<PARK||t>=OPEN)hands(courier,grips(this.cart));
    if(hold>.01){
      hands(courier,[world(this.fish,-.31,-.095,.074),fin(this.fish,1,fold,this.wave).grip]);
      hands(fitter,[fin(this.fish,-1,fold,this.wave).grip,world(this.fish,.185,-.122,-.089)]);
      fitter.inspect=hold*.44;
    }
    if(t>LIFT-.23&&t<MOUNT+.20){
      hands(fitter,[world(this.fish,.39,-.10,-.108),world(this.fish,-.31,-.15,-.104)]);
      hands(courier,[world(this.fish,.52,-.16,.062),Motion.worldPoint(courier,[.18,1.02,.13])]);
    }else if(t>=MOUNT+.21&&t<OPEN-1.04){
      hands(fitter,[world(this.fish,.365,-.102,-.056),fin(this.fish,-1,fold,this.wave).grip]);
    }
    if(t>5.0&&t<11.6){
      var react=ease(t,5.0,6.35)*(1-ease(t,9.7,11.6));
      passer.handTargets=[blend([-.25,.87,.17],[-.375,1.46,.35],react),blend([.23,.89,.12],[.37,1.42,.34],react)];
    }
    this.people=[
      {id:"courier",pose:courier,profile:COURIER,speed:this.speed,travel:this.travel},
      {id:"fitter",pose:fitter,profile:FITTER,speed:pace(t,8.05,11.2,4.3)+pace(t,FOLD_END,PARK,4.3)+pace(t,PARK,LIFT,.47)+pace(t,MOUNT+2.9,OPEN,.87),travel:lead*4.3+step*.51+feet*.87},
      {id:"passer",pose:passer,profile:PASSER,speed:pace(t,0,5.3,5.04)+pace(t,14.72,25.55,9.55),travel:watcherWalk*5.04+watcherContinue*9.55}
    ];
  };
  Controller.prototype.blocks=function(p,radius){
    if(p.x<661.37||p.x>678.7||p.z<1691.70||p.z>1695.82||Math.abs(p.y-FLOOR)>.70)return false;
    var a=relative(this.cart,xyz(p));
    return Math.abs(a[0])<radius+.42&&Math.abs(a[2])<radius+.84||
      this.people.some(function(person){return Math.hypot(p.x-person.pose.x,p.z-person.pose.z)<radius+.34;});
  };
  Controller.prototype.draw=function(b,camera,inView){
    var result={audio:[],events:[],visiblePeople:0},centre={x:670.4,y:FLOOR+1.24,z:LANE};
    if(!inView(centre,16,185))return result;
    drawCart(b,this.cart,this.travel);
    drawFish(b,this.fish,this.fold,this.wave);
    for(var actor of this.people){
      var p=actor.pose,distance=Math.hypot(p.x-camera[0],p.y-camera[1],p.z-camera[2]);
      if(!inView(p,.82,125))continue;
      Actors.drawPerson(b,ID+"-"+actor.id,p,actor.profile,actor.speed>0?"walk":"stand",this.time,actor.speed,distance,actor.travel);
      result.visiblePeople++;
    }
    function sound(kind,id,p,radius,gain,extra){result.audio.push(Object.assign({id:ID+"-"+id,kind:kind,x:p.x,y:p.y+.52,z:p.z,radius:radius,gain:gain},extra));}
    if(this.speed>0)sound("cart-rattle","rolling",this.cart,25,.23+this.speed*.14);
    if(this.time>=DELIVERY_END&&this.time<DELIVERY_END+.49)sound("vote-tap","fin-knock",this.fish,19,.66,{oneShot:true,event:1});
    if(this.time>=MOUNT&&this.time<MOUNT+.49)sound("trail-stamp","hook-seat",this.fish,16,.51,{oneShot:true,event:1});
    result.events.push({id:ID,kind:"street-life",phase:this.phase,label:"半山巷送招牌 · "+LABELS[this.phase],x:671.1,y:FLOOR+1.45,z:LANE,range:21});
    return result;
  };
  return Object.freeze({ID:ID,SPAWNS:SPAWNS,Controller:Controller,author:author,PEOPLE_COUNT:3,FLOOR:FLOOR});
});
