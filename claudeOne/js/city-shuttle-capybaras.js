/* A family of swimmers turns the check-in window into a waiting room for one afternoon. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-capybara-sites.js"):root.CityShuttleCapybaraSites,
    node?require("./city-shuttle-animal-models.js"):root.CityShuttleAnimalModels,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-streets.js"):root.CityShuttleStreets);
  if(node)module.exports=api;
  if(root)root.CityShuttleCapybaras=api;
})(typeof window!=="undefined"?window:globalThis,function(Sites,Models,Actors,Streets){
  "use strict";
  var ID=Sites.ID,X=Sites.X,Z=Sites.Z,LEVEL=Sites.POOL.level,DECK=Sites.DECK;
  var ENTER=3.8,ASHORE=29.7,QUEUE=44.4,ROLL=36.7,CART_STOP=51.4,LIFT=53.1,LOWER=55.9,
    PAD_DOWN=58.8,DIVERT=44.4,SETTLE=67.9,RESUME=72.6;
  var N=Math.PI,E=Math.PI/2,BRASS=[.58,.479,.294],STEEL=[.367,.415,.387],DIRT=[.225,.237,.216];
  var METAL={material:21,solid:false};
  var FAMILY=[
    {name:"麦芽",scale:1.04,offset:[0,0],coat:[.547,.395,.261]},
    {name:"榆皮",scale:.95,offset:[-1.66,.25],coat:[.487,.352,.231]},
    {name:"豆包",scale:.69,offset:[1.55,-.04],coat:[.605,.459,.304]},
    {name:"团子",scale:.64,offset:[-.21,-1.57],coat:[.568,.418,.291]}
  ];
  function outfit(index,style){return Object.assign({},Actors.PROFILES[index],style);}
  var PEOPLE={
    keeper:outfit(20,{bag:false,hat:"ivory",top:[.459,.521,.333],bottom:[.285,.338,.279],height:1.73}),
    clerk:outfit(11,{apron:false,top:[.420,.552,.429],bottom:[.27,.340,.290]}),
    guest:outfit(19,{top:[.604,.391,.335],longHair:true}),
    friend:outfit(13,{top:[.482,.515,.497],watch:true,height:1.79})
  };
  function clamp(x){return Math.min(1,Math.max(0,x));}
  function mix(a,b,t){return a+(b-a)*t;}
  function blend(a,b,t){return a.map(function(v,i){return mix(v,b[i],t);});}
  function ease(t,a,b){var v=clamp((t-a)/(b-a));return v*v*(3-2*v);}
  function turn(a,b,k){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;}
  function groundAt(ground,x,z,deck){
    var base=deck?DECK:Sites.terrain(x,z),y=ground?.(X+x,Z+z,base+.53);
    return Number.isFinite(y)?y:base;
  }
  function route(points){
    var r={points:points.map(function(p){return [p[0],0,p[1]];})};
    r._path=Streets.segments(r);return r;
  }
  function atDistance(r,d){
    if(d>=r._path.length){var p=r.points.at(-1);return [p[0],p[2]];}
    var p=Streets.sample(r,Math.max(0,d));
    return [p.x,p.z];
  }
  function heading(a,b){return Math.atan2(b[0]-a[0],b[1]-a[1]);}
  function walk(r,t,start,end,first,last){
    var u=clamp((t-start)/(end-start)),edge=.093,length=r._path.length;
    var v=u<edge?u*u/(2*edge):u>1-edge?(1-edge)-(1-u)**2/(2*edge):u-edge/2;
    var travelled=v/(1-edge)*length;
    var a=atDistance(r,travelled-.29),c=atDistance(r,travelled+.29);
    var yaw=turn(first,heading(a,c),ease(travelled,0,.53));
    return {p:atDistance(r,travelled),yaw:turn(yaw,last,ease(travelled,length-.57,length)),
      speed:Math.min(u/edge,(1-u)/edge,1)*length/(end-start)/(1-edge),travel:travelled};
  }
  var BANK=[7.56,-12.03],QUEUE_FACE=[Sites.CHECK_IN[0],Sites.CHECK_IN[1]],PAD=[Sites.MAT[0],Sites.MAT[1]];
  var SWIM=route([[21.1,-9.85],[23.3,-13.59],[22.4,-18.92],[18.19,-22.11],[13.58,-23.1],
    [10.10,-19.24],[8.81,-15.38],BANK]);
  var LINE=route([BANK,[6.10,-8.26],[4.23,-5.04],[3.31,-2.97],QUEUE_FACE]);
  var LEAVE=route([QUEUE_FACE,[4.86,-2.78],[7.07,-4.49],PAD]);
  var MEADOW=route([PAD,[11.9,-6.38],[15.4,-6.92],[19.33,-7.75],[20.19,-10.15],[17.08,-10.25],[12.86,-9.09],PAD]);
  var CART=route([[-6.78,-8.90],[-3.81,-8.90],[.91,-8.75],[5.50,-8.05],[8.74,-7.48]]);
  var STEP=route([[7.88,-7.48],[7.79,-6.26],[8.70,-6.19]]);
  var CLEAR=route([[8.70,-6.19],[7.58,-6.48],[6.16,-7.18]]);
  var STAND=route([[-6.29,6.82],[-1.96,6.84],[.99,6.14],[2.82,4.32]]);
  var LINE_UP=route([[-6.23,4.69],[-2.85,4.62],[.21,4.75],[1.01,4.91]]);
  var BYPASS=route([[1.01,4.91],[2.93,6.35],[7.11,6.91],[11.62,6.99],[13.60,4.86]]);
  var WATCH=route([[2.82,4.32],[2.90,5.96],[5.40,6.60],[9.30,6.61],[13.89,6.60],[17.26,4.83]]);

  function pose(p,yaw,ground,deck){
    return {x:p[0],y:groundAt(ground,p[0],p[1],deck),z:p[1],yaw:yaw,speed:0,travel:0};
  }
  function person(path,t,start,end,first,last,ground,deck){
    var f=walk(path,t,start,end,first,last),p=pose(f.p,f.yaw,ground,deck);
    p.speed=f.speed;p.travel=f.travel;return p;
  }
  function relative(p,point){
    var x=point[0]-p.x,z=point[2]-p.z,s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    return [x*c-z*s,point[1]-p.y,x*s+z*c];
  }
  function inFront(p,l){
    var s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    return [p.x+l[0]*c+l[2]*s,p.y+l[1],p.z-l[0]*s+l[2]*c];
  }
  function matTop(ground){
    return groundAt(ground,PAD[0],PAD[1],false)+.111;
  }
  function matSurface(ground,pad,x,z){
    if(pad.onGround&&Math.abs(x-X-PAD[0])<Sites.PAD_WIDTH*.491&&Math.abs(z-Z-PAD[1])<Sites.PAD_DEPTH*.493)return pad.y+.051;
    return groundAt(ground,x-X,z-Z,false);
  }
  function cartAndKeeper(t,ground){
    var cart=person(CART,t,ROLL,CART_STOP,E,E,ground,false);
    var behind=inFront(cart,[0,0,-.86]);
    var keeper=pose([behind[0],behind[2]],cart.yaw,ground,false);
    keeper.speed=cart.speed;keeper.travel=cart.travel;
    if(t>CART_STOP+.2)keeper=person(STEP,t,LIFT+.40,LOWER,E,.141,ground,false);
    if(t>PAD_DOWN+.22)keeper=person(CLEAR,t,PAD_DOWN+.48,63.5,.141,1.4,ground,false);
    var raised=ease(t,CART_STOP+.18,LIFT),lowered=ease(t,LOWER,PAD_DOWN);
    var cargo=inFront(cart,[.034,.591,-.135]),hold=inFront(keeper,[0,1.018,.403]);
    var landing=[PAD[0],matTop(ground)-.051,PAD[1]];
    var p=blend(blend(cargo,hold,raised),landing,lowered);
    var pad={x:p[0],y:p[1],z:p[2],yaw:turn(cart.yaw,0,raised),spread:ease(t,PAD_DOWN-.45,PAD_DOWN+1.15),onGround:t>=PAD_DOWN};
    if(t>=ROLL-.50&&t<CART_STOP+.59){
      var gripping=ease(t,ROLL-.5,ROLL)* (1-ease(t,CART_STOP,CART_STOP+.59));
      keeper.handTargets=[-.248,.248].map(function(side){
        return blend([side,.956,.15],relative(keeper,inFront(cart,[side,1.033,-.721])),gripping);
      });
    }
    if(t>CART_STOP+.59&&t<PAD_DOWN+.42){
      var clutch=ease(t,CART_STOP+.59,LIFT)*(1-ease(t,PAD_DOWN,PAD_DOWN+.42));
      var crouch=ease(t,LOWER,LOWER+2.5)*(1-ease(t,PAD_DOWN,PAD_DOWN+.65));
      keeper.inspect=.96*crouch;
      keeper.seatBlend=crouch;
      keeper.handTargets=[-.319,.319].map(function(side){
        return blend([side*.72,1.01,.16],relative(keeper,[pad.x+side,pad.y+.052,pad.z-.05]),clutch);
      });
    }
    return {cart:cart,keeper:keeper,pad:pad};
  }
  function herdAt(t,ground,pad){
    var f,travel=0,rest=0,graze=0;
    if(t<ASHORE)f=walk(SWIM,t,ENTER,ASHORE,2.4,-.45);
    else if(t<59.2){
      f=walk(LINE,t,ASHORE,QUEUE,-.45,0);travel=SWIM._path.length;
      rest=ease(t,QUEUE+.15,QUEUE+2.05)*(1-ease(t,57.4,59.2));
    }else if(t<77.5){
      f=walk(LEAVE,t,59.2,SETTLE,0,-.69);travel=SWIM._path.length+LINE._path.length;
      rest=ease(t,SETTLE+.08,SETTLE+1.16)*(1-ease(t,75.7,77.5));
    }else{
      var cycle=(t-77.5)%36.6;
      f=walk(MEADOW,cycle,0,31.9,-.69,-.69);
      travel=SWIM._path.length+LINE._path.length+LEAVE._path.length;
      graze=ease(cycle,31.2,32.1)*(1-ease(cycle,36.0,36.6));
    }
    return FAMILY.map(function(a,index){
      var p=a.offset;
      var x=f.p[0]+p[0],z=f.p[1]+p[1],bed=matSurface(ground,pad,X+x,Z+z),depth=Math.max(0,LEVEL-bed);
      var float=ease(depth,.088,.507*a.scale),y=Math.max(bed,LEVEL-a.scale*.507);
      var grazing=t<3.82?(1-ease(t,2.1,3.82))*.81:graze*.95;
      var dx=Math.sin(f.yaw)*.27*a.scale,dz=Math.cos(f.yaw)*.27*a.scale,walkPitch=0;
      if(float<.98){
        var front=matSurface(ground,pad,X+x+dx,Z+z+dz),back=matSurface(ground,pad,X+x-dx,Z+z-dz);
        walkPitch=Math.max(-.42,Math.min(.42,Math.atan2(back-front,a.scale*.54)))*(1-float);
      }
      return {id:ID+"-"+index,name:a.name,species:"capybara",x:X+x,y:y,z:Z+z,yaw:f.yaw,scale:a.scale,
        float:float,tint:a.coat,rest:rest,graze:grazing,walkPitch:walkPitch,phase:index*1.137,speed:f.speed,travel:travel+f.travel};
    });
  }
  function stage(t,ground){
    var stuff=cartAndKeeper(t,ground);
    var guest=t<RESUME?person(STAND,t,25,39.35,E,N,ground,true):
      person(WATCH,t,RESUME,RESUME+14.65,N,N,ground,true);
    var friend=t<47.7?person(LINE_UP,t,27.3,41.5,E,N,ground,true):
      person(BYPASS,t,47.7,60.76,N,N,ground,true);
    var clerk=pose([5.89,3.57],turn(0,-2.52,ease(t,QUEUE-1,QUEUE+2)),ground,true);
    if(t>=QUEUE+2.55&&t<=QUEUE+8.61)guest.mode="photograph";
    if(t>=QUEUE&&t<=QUEUE+4.0)clerk.mode="talk";
    return {people:{keeper:stuff.keeper,clerk:clerk,guest:guest,friend:friend},
      animals:herdAt(t,ground,stuff.pad),cart:stuff.cart,pad:stuff.pad};
  }
  function cartModel(b,p,ground){
    var e=new Actors.Emitter(b,{y:p.y,yaw:p.yaw},"cart-");
    function part(id,pt,size,tint,options){
      var q=e.point(pt);
      b.part("cart-"+id,p.x+q[0],q[1],p.z+q[2],...size,tint,Object.assign({yaw:p.yaw,solid:false},options));
    }
    function end(pt){var q=e.point(pt);return [p.x+q[0],q[1],p.z+q[2]];}
    part("deck",[0,.493,0],[1.02,.091,1.28],[.513,.392,.248],{material:26});
    for(var side of [-1,1]){
      part("side-sill-"+side,[side*.465,.597,0],[.065,.164,1.20],STEEL,{material:21});
      var a=[side*.357,.363,-.501],c=[side*.248,1.033,-.721];
      b.beam("cart-upright-"+side,end(a),end(c),.045,STEEL,METAL);
      for(var axle of [-.377,.421]){
        var centre=end([side*.469,0,axle]),height=groundAt(ground,centre[0],centre[2],false)-p.y+.1955;
        var wheel=[side*.469,height,axle];
        part("rubber-"+side+"-"+axle,wheel,[.391,.089,.391],DIRT,{shape:2,material:21,roll:Math.PI/2});
        part("hub-"+side+"-"+axle,[wheel[0]+side*.046,height,axle],[.119,.031,.119],BRASS,{shape:2,material:21,roll:Math.PI/2});
      }
    }
    b.beam("cart-grip",end([-.277,1.033,-.721]),end([.277,1.033,-.721]),.058,DIRT,METAL);
  }
  function drawPad(b,p){
    var spread=p.spread,w=mix(.84,Sites.PAD_WIDTH,spread),d=mix(.628,Sites.PAD_DEPTH,spread);
    var green=[.508,.525,.386],binding=[.562,.460,.303],e=new Actors.Emitter(b,{y:p.y,yaw:p.yaw},"");
    function part(id,q,size,tint){
      var c=e.point(q);
      b.part("nap-pad-"+id,p.x+c[0],c[1],p.z+c[2],...size,tint,{material:13,detail:20,solid:false,yaw:p.yaw});
    }
    part("canvas",[0,0,0],[w,.102,d],green);
    for(var side of [-1,1]){
      part("piped-edge-"+side,[side*(w*.5-.020),.034,0],[.035,.047,d-.049],binding);
      part("sewn-fold-"+side,[side*w*.248,.052,.008],[.018,.017,d-.132],[.602,.541,.397]);
    }
    part("bound-end",[0,.035,d*.5-.025],[w-.071,.053,.046],binding);
  }
  function wake(b,a,time){
    b.site(a.id+"-wake","水豚短尾波",a.x,a.z,"蹼足推动水豚时，波纹从吻边往后延伸",function(){
      var e=new Actors.Emitter(b,{y:LEVEL+.023,yaw:a.yaw},"");
      for(var i=0;i<3;i++){
        var u=(time*1.22+i/3)%1,d=.23+u*.83,width=.17+u*.46;
        for(var side of [-1,1])e.beam("wake-"+i+"-"+side,[side*.095,0,.19-d],
          [side*width,.002,.03-d-.39],.018+.014*(1-u),[.533,.650,.553],
          {material:34,detail:(1-u)*.61,solid:false,glyph:"~"});
      }
    });
  }
  var PHASES=[
    [ENTER,"bank","水豚池 · 岸边觅食"],
    [ASHORE,"swimming","水豚一家先后下水"],
    [QUEUE,"approaching","水豚沿浅岸走向检票廊"],
    [LIFT,"queue","水豚在栏内占了检票窗口"],
    [PAD_DOWN,"unloading","饲养员把车上的软垫搬到草地"],
    [SETTLE,"returning","水豚让开检票口，走去认领软垫"],
    [RESUME,"settled","软垫已被占用，检票廊恢复通行"],
    [Infinity,"open","水豚池 · 午睡与觅食"]
  ];
  function Controller(){this.elapsed=0;this.started=false;this.current=stage(0);}
  Controller.prototype.update=function(dt,observer,ground){
    if(!this.started){
      if(!observer||observer[1]>28||Math.hypot(observer[0]-X-5,observer[2]-Z+7)>50)return;
      this.started=true;
    }
    this.elapsed+=dt;
    this.current=stage(this.elapsed,ground);
  };
  Controller.prototype.blocks=function(p,radius){
    if(p.x<X-9||p.x>X+20||p.z<Z+1.8||p.z>Z+8.9)return false;
    var people=this.current.people;
    return [people.guest,people.friend,people.clerk].some(function(q){
      return Math.abs(p.y-q.y)<1.1&&Math.hypot(p.x-X-q.x,p.z-Z-q.z)<radius+.33;
    });
  };
  Controller.prototype.draw=function(b,camera,ground,visible,worldTime){
    var t=this.elapsed,results={audio:[],events:[],visiblePeople:0,visibleAnimals:0};
    if(!visible({x:X+9,y:10,z:Z-13},41,215))return results;
    var s=this.current,sceneTime=this.started?t:worldTime,phase=PHASES.find(function(p){return t<p[0];});
    function distance(x,y,z){return Math.hypot(camera[0]-x,camera[1]-y,camera[2]-z);}
    function sound(id,kind,p,radius,gain,event){
      var [x,y,z]=Sites.at(...p);
      if(distance(x,y,z)<radius)results.audio.push({id:ID+"-"+id,kind:kind,x:x,y:y,z:z,radius:radius,gain:gain,
        oneShot:event!=null,event:event});
    }
    for(var a of s.animals){
      if(!visible(a,1.48,190))continue;
      var d=distance(a.x,a.y,a.z);
      Models.draw(b,a,sceneTime,d,function(x,z){return matSurface(ground,s.pad,x,z);});
      results.visibleAnimals++;
      if(a.float>.23&&a.speed>.18&&d<70){
        wake(b,a,t);
        sound(a.id+"-paddle","water",[a.x-X,LEVEL,a.z-Z],22,.21+a.float*.08);
      }
    }
    for(var [id,p] of Object.entries(s.people)){
      var [x,y,z]=Sites.at(p.x,p.y,p.z),actor=Object.assign({},p,{x:x,y:y,z:z,footGround:ground});
      if(!visible(actor,1.46,140))continue;
      var mode=p.mode||(p.speed>.04?"walk":"wait");
      Actors.drawPerson(b,ID+"-"+id,actor,PEOPLE[id],mode,sceneTime,p.speed,distance(x,y,z),p.travel);
      if(p.speed>.15)sound(id,"footsteps",[p.x,p.y+.06,p.z],18,.19,
        Math.floor(Actors.gaitPhase(mode,PEOPLE[id],p.travel,sceneTime)/Math.PI)+(t>CART_STOP?100:0));
      results.visiblePeople++;
    }
    b.site(ID+"-implements","检票廊周围的物件",X,Z,"同一个软垫从推车经饲养员的双手放到坡岸",function(){
      cartModel(b,s.cart,ground);drawPad(b,s.pad);
    });
    if(s.cart.speed>.14)sound("wheels","cart-rattle",[s.cart.x,s.cart.y+.27,s.cart.z],25,.45);
    if(t>=PAD_DOWN&&t<PAD_DOWN+.40)sound("cloth","paper-rustle",[s.pad.x,s.pad.y+.10,s.pad.z],23,.38,1);
    results.events.push({id:ID,kind:"street-life",phase:phase[1],label:phase[2],x:X+5.0,y:10.1,z:Z-1.5,range:44,
      localTime:t,lead:[s.animals[0].x,s.animals[0].y,s.animals[0].z],pad:Sites.at(s.pad.x,s.pad.y,s.pad.z),
      padDown:s.pad.onGround,detour:t>=DIVERT&&t<RESUME,swimmers:s.animals.filter(function(a){return a.float>.80;}).length});
    return results;
  };
  return Object.freeze({Controller:Controller,WALKS:Sites.WALKS,ANIMALS:FAMILY.length,PEOPLE_COUNT:Object.keys(PEOPLE).length});
});
