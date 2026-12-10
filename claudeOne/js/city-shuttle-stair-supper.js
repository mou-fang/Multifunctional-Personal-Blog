/* Supper makes two handoffs on the way from the key shop to the third floor. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-streets.js"):root.CityShuttleStreets);
  if(node)module.exports=api;
  if(root)root.CityShuttleStairSupper=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors,Streets){
  "use strict";
  var EAST=Math.PI/2,WEST=-EAST,NORTH=Math.PI,SOUTH=0;
  var PICK=4.6,GO=8.4,FIRST=25.10,HANDUP=26.25,TAKEUP=28.22,CLIMB=29.30;
  var THIRD=49.35,HANDOVER=50.18,TAKEOVER=52.22,ENTER=53.35,SET=61.12,OPEN=65.52,DONE=70.5;
  var PHASES=[
    [PICK,"shop","花背巷 · 配匙铺旁等饭"], [GO,"lift","邻居从架上提起蒸笼"],
    [HANDUP,"climb","一楼提饭 · 二楼伸手来接"], [TAKEUP,"landing","饭篮在折梯平台交到下一双手"],
    [HANDOVER,"bridge","饭篮沿三楼夹巷连廊过楼"], [TAKEOVER,"handoff","连廊口接到同一篮饭"],
    [SET,"table","送进窗边的小饭桌"], [DONE,"serve","揭开蒸笼 · 二楼的灯又亮了"],
    [Infinity,"supper","花背巷 · 窗边开饭"]
  ];
  var BASKET=[.568,.413,.237],BAND=[.73,.553,.303],LID=[.656,.487,.282];
  var REED={material:26,solid:false};

  function profile(index,details){return Object.assign({},Actors.PROFILES[index],details);}
  var PEOPLE={
    runner:profile(7,{bag:false,hat:null,worn:true,top:[.448,.373,.283],height:1.66}),
    neighbour:profile(17,{bag:false,apron:false,top:[.303,.442,.384],bottom:[.342,.325,.266],height:1.74}),
    host:profile(19,{bag:false,longHair:true,top:[.574,.366,.278],bottom:[.322,.349,.307],height:1.68}),
    guest:profile(23,{bag:false,watch:true,jewelry:2,top:[.526,.426,.321],height:1.72})
  };

  function clamp(v){return Math.max(0,Math.min(1,v));}
  function ease(t,start,end){var f=clamp((t-start)/(end-start));return f*f*(3-2*f);}
  function blend(a,b,f){return a.map(function(v,i){return v+(b[i]-v)*f;});}
  function turn(a,b,f){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f;}
  function track(points){var line={points:points};line._path=Streets.segments(line);return line;}

  function routes(s){
    var g=s.ground,m=s.middle,u=s.upper,w=s.west,f=-1.22,z=s.bridge.mealLane;
    var lower=s.climb(w,g,f),upper=s.climb(w,m,f);
    var shop=[-5.075,g,-1.30],join=[-3.29,m,f],
      westEnd=[2.91,u,z],eastEnd=[4.13,u,z],window=[4.04,u,s.table[2]],guest=[4.25,u,-7.75];
    return {
      guest:guest,
      shop:track([[-4.11,g,.86],[-4.11,g,-1.33],shop]),
      carry:track([shop,[-4.16,g,f]].concat(lower)),
      back:track(lower.slice().reverse().concat([[w.up,g,.84],[-3.26,g,.84]])),
      wait:track([[-1.51,m,-1.34],[-2.02,m,f],join]),
      upstairs:track([join].concat(upper,[[w.down,u,z],westEnd])),
      hostWait:track([[4.12,u,-3.69],[4.12,u,-2.04],eastEnd]),
      windowIn:track([eastEnd,[4.12,u,-2.35],[4.15,u,-4.00],window]),
      follow:track([westEnd,[2.55,u,-2.32],[2.65,u,-4.34]])
    };
  }

  function pose(s,p,yaw,ground){
    var floor=ground?.(s.x+p[0],s.z+p[2],p[1]+.48);
    return {x:p[0],y:Number.isFinite(floor)&&Math.abs(floor-p[1])<.34?floor:p[1],z:p[2],yaw:yaw,
      speed:0,travel:0,mode:"wait",footGround:ground};
  }

  function onPath(line,distance){
    if(distance>=line._path.length)return line.points.at(-1);
    var p=Streets.sample(line,Math.max(0,distance));
    return [p.x,p.y,p.z];
  }

  function move(s,line,t,start,end,from,to,ground){
    var length=line._path.length,f=clamp((t-start)/(end-start)),ramp=.09;
    var d=length*(f<ramp?f*f/(2*ramp*(1-ramp)):f>1-ramp?1-(1-f)**2/(2*ramp*(1-ramp)):(f-ramp*.5)/(1-ramp));
    var before=onPath(line,d-.32),here=onPath(line,d),ahead=onPath(line,d+.32);
    var yaw=Math.atan2(ahead[0]-before[0],ahead[2]-before[2]);
    yaw=turn(turn(from,yaw,ease(d,0,.48)),to,ease(d,length-.60,length));
    var p=pose(s,here,yaw,ground);
    p.speed=length/(end-start)*Math.min(f/ramp,(1-f)/ramp,1)/(1-ramp);
    p.mode=p.speed>.04?"walk":"wait";
    p.travel=d;
    return p;
  }

  function carryPoint(p,t){
    var bob=.014*Math.sin(t*10.3)*Math.min(1,p.speed),reach=.47;
    return [p.x+reach*Math.sin(p.yaw),p.y+.91+bob,p.z+reach*Math.cos(p.yaw)];
  }

  function passBasket(from,to,t,start,end){
    var f=ease(t,start,end);
    return {at:blend(carryPoint(from,t),carryPoint(to,t),f),yaw:turn(from.yaw,to.yaw,f),
      owner:f<.5?from.role:to.role,contact:[from.role,to.role]};
  }

  function supper(s,r,t,ground){
    var a=t<GO?move(s,r.shop,t,0,3.96,NORTH,SOUTH,ground):t<30.66?
      move(s,r.carry,t,GO,FIRST,SOUTH,EAST,ground):move(s,r.back,t,30.66,48.81,EAST,WEST,ground);
    var b=t<CLIMB?move(s,r.wait,t,17.5,21.9,WEST,WEST,ground):t<54.08?
      move(s,r.upstairs,t,CLIMB,THIRD,WEST,EAST,ground):move(s,r.follow,t,54.08,61.08,EAST,2.95,ground);
    var c=t<ENTER?move(s,r.hostWait,t,43.25,48.80,NORTH,WEST,ground):move(s,r.windowIn,t,ENTER,58.42,WEST,WEST,ground);
    var d=pose(s,r.guest,-.57,ground);
    a.role="runner";b.role="neighbour";c.role="host";
    a.inspect=.21*ease(t,3.96,PICK)*(1-ease(t,6.27,GO));
    c.inspect=.34*ease(t,58.81,60.16)*(1-ease(t,OPEN,66.25));
    d.mode=t>60.65?"talk":"wait";
    if(t>DONE){a.mode="talk";b.mode="talk";c.mode="talk";}
    var dish=[s.table[0]+.245,s.table[1],s.table[2]-.255];
    var basket={at:s.pickup,yaw:EAST,owner:"shelf",contact:[]};
    if(t>=PICK&&t<HANDUP){
      basket={at:blend(s.pickup,carryPoint(a,t),ease(t,PICK,GO-.56)),yaw:turn(EAST,a.yaw,ease(t,PICK,GO-.56)),
        owner:"runner",contact:["runner"]};
    }else if(t>=HANDUP&&t<TAKEUP){
      basket=passBasket(a,b,t,HANDUP,TAKEUP);
    }else if(t>=TAKEUP&&t<HANDOVER){
      basket={at:carryPoint(b,t),yaw:b.yaw,owner:"neighbour",contact:["neighbour"]};
    }else if(t>=HANDOVER&&t<TAKEOVER){
      basket=passBasket(b,c,t,HANDOVER,TAKEOVER);
    }else if(t>=TAKEOVER&&t<SET){
      var put=ease(t,58.90,SET);
      basket={at:blend(carryPoint(c,t),dish,put),yaw:turn(c.yaw,WEST,put),owner:"host",contact:["host"]};
    }else if(t>=SET){
      basket={at:dish,yaw:WEST,owner:"table",contact:[]};
    }
    var lidAt=[basket.at[0],basket.at[1]+.193,basket.at[2]],lidYaw=basket.yaw;
    if(t>62.63){
      var up=ease(t,62.63,63.74),away=ease(t,63.66,OPEN);
      lidAt=blend(lidAt,[s.table[0]+.288,s.table[1],s.table[2]+.299],away);
      lidAt[1]+=.220*up*(1-away);
      lidYaw=turn(basket.yaw,-2.31,away);
    }
    return {people:{runner:a,neighbour:b,host:c,guest:d},basket:basket,lid:lidAt,lidYaw:lidYaw,
      lit:t<8.7||t>=62.10||(t<12.6&&Math.sin(t*7.8)>.58),
      phase:PHASES.find(function(p){return t<p[0];})};
  }

  function wrist(p,side,at,amount){
    var dx=at[0]-p.x,dz=at[2]-p.z,sz=Math.sin(p.yaw),cz=Math.cos(p.yaw);
    p.handTargets=p.handTargets||[null,null];
    p.handTargets[side<0?0:1]=blend([side*.245,.94,.12],[dx*cz-dz*sz,at[1]-p.y,dx*sz+dz*cz],amount);
  }

  function holdBasket(s,t){
    var basket=s.basket,at=basket.at;
    for(var id of basket.contact){
      var p=s.people[id],reach=id==="runner"?ease(t,PICK,PICK+.48):1;
      var sameSide=Math.cos(basket.yaw-p.yaw)>=0?1:-1,lift=0;
      if(basket.contact.length===2){
        var f=t<TAKEUP?ease(t,HANDUP,TAKEUP):ease(t,HANDOVER,TAKEOVER);
        var from=id===basket.contact[0];
        reach=from?1-ease(f,.54,1):ease(f,0,.48);
        lift=(from?-.019:.019)*Math.sin(Math.PI*f);
      }
      for(var side of [-1,1]){
        var offset=side*sameSide*.267;
        var x=at[0]+offset*Math.cos(basket.yaw),z=at[2]-offset*Math.sin(basket.yaw);
        wrist(p,side,[x,at[1]+.117+lift,z],reach);
      }
    }
    if(t>=SET&&t<SET+.57){
      for(var side of [-1,1])wrist(s.people.host,side,[at[0],at[1]+.117,at[2]+side*.267],1-ease(t,SET,SET+.57));
    }
    if(t>=62.12&&t<OPEN+.43){
      var weight=ease(t,62.12,62.65)*(1-ease(t,OPEN,OPEN+.43));
      wrist(s.people.host,1,[s.lid[0],s.lid[1]+.074,s.lid[2]],weight);
    }
  }

  function utensils(b,s){
    var basket=s.basket,at=basket.at,turn=basket.yaw,x=at[0],y=at[1],z=at[2];
    b.cylinder("supper-basket-base",x,y+.079,z,.254,.158,.237,BASKET,REED);
    for(var [i,h] of [.021,.062,.112,.163].entries()){
      b.cylinder("supper-basket-band-"+i,x,y+h,z,.263,.016,.245,i%2?BAND:[.452,.333,.202],REED);
    }
    for(var side of [-1,1]){
      var fx=x+side*.267*Math.cos(turn),fz=z-side*.267*Math.sin(turn);
      b.part("basket-loop-"+side,fx,y+.116,fz,.112,.061,.133,[.482,.347,.206],
        {yaw:turn,material:26,solid:false});
    }
    b.cylinder("supper-rice",x,y+.168,z,.204,.034,.189,[.853,.787,.622],REED);
    for(var [i,p] of [[-.108,-.083,.081],[.087,.051,.065],[.044,-.092,.059],[-.077,.104,.067]].entries()){
      b.ball("supper-greens-"+i,x+p[0],y+.186+i*.004,z+p[1],p[2],.029,p[2]*.65,
        i===2?[.697,.352,.181]:[.375,.463,.259],REED);
    }
    var lid=s.lid;
    b.cylinder("supper-basket-lid",lid[0],lid[1]+.028,lid[2],.268,.056,.251,LID,
      {yaw:s.lidYaw,material:26,solid:false});
    b.ball("supper-lid-grip",lid[0],lid[1]+.075,lid[2],.081,.031,.038,BAND,
      {yaw:s.lidYaw,material:26,solid:false});
  }

  function Controller(site){
    this.site=site;this.routes=routes(site);this.elapsed=0;this.started=false;
    this.current=supper(site,this.routes,0);
  }

  Controller.prototype.update=function(dt,observer,ground){
    var s=this.site;
    if(!this.started){
      if(!observer||observer[1]>s.upper+4||Math.hypot(observer[0]-s.x,observer[2]-s.z)>18)return;
      this.started=true;
    }
    this.elapsed+=dt;
    this.current=supper(s,this.routes,this.elapsed,ground);
    holdBasket(this.current,this.elapsed);
  };

  Controller.prototype.blocks=function(p,radius){
    var s=this.site,x=p.x-s.x,z=p.z-s.z;
    if(x< -8||x>6||z< -9||z>1.9||p.y>s.upper+1.1)return false;
    return Object.values(this.current.people).some(function(q){
      return Math.abs(p.y-q.y)<1.12&&(x-q.x)**2+(z-q.z)**2<(radius+.42)**2;
    });
  };

  Controller.prototype.draw=function(b,camera,visible,worldTime){
    var s=this.site,t=this.elapsed,state=this.current,out={audio:[],events:[],visiblePeople:0};
    if(!visible({x:s.x,y:s.middle,z:s.z},22,180))return out;
    b.site(s.id+"-utensils","走楼梯的饭篮",s.x,s.z,"同一只饭篮经两次交手到三楼饭桌",function(){
      utensils(b,state);
      b.part("second-floor-tube",...s.tube,.98,.052,.105,state.lit?[.909,.84,.62]:[.322,.373,.328],
        {material:6,emission:state.lit?2.62:0,parameter:6.8,solid:false});
    });
    for(var [id,person] of Object.entries(state.people)){
      var p=Object.assign({},person,{x:s.x+person.x,z:s.z+person.z});
      var distance=Math.hypot(p.x-camera[0],p.y-camera[1],p.z-camera[2]);
      if(!visible(p,1.6,100))continue;
      Actors.drawPerson(b,s.id+"-"+id,p,PEOPLE[id],p.mode,this.started?t:worldTime,p.speed,distance,p.travel);
      out.visiblePeople++;
      if(p.speed>.10&&distance<18)out.audio.push({id:s.id+"-"+id+"-steps",kind:"footsteps",
        x:p.x,y:p.y+.1,z:p.z,gain:.24,radius:18,oneShot:true,
        event:Math.floor(Actors.gaitPhase("walk",PEOPLE[id],p.travel,t)/Math.PI)});
    }
    if(t>=SET&&t<SET+.48)out.audio.push({id:s.id+"-table",kind:"paper-rustle",x:s.x+s.table[0],y:s.table[1],
      z:s.z+s.table[2],gain:.41,radius:15,oneShot:true,event:1});
    out.events.push({id:s.id,kind:"street-life",phase:state.phase[1],label:state.phase[2],x:s.x,y:s.middle,z:s.z-1.3,
      range:21,localTime:t,basket:s.world(state.basket.at),owner:state.basket.owner,lit:state.lit,lidOpen:t>=OPEN});
    return out;
  };

  return Object.freeze({Controller:Controller,PEOPLE_COUNT:Object.keys(PEOPLE).length});
});
