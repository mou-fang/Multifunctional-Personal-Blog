/* The breakfast and the opening progress together, even when seen from different streets. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-opening-sites.js"):root.CityShuttleOpeningSites,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-streets.js"):root.CityShuttleStreets);
  if(node)module.exports=api;
  if(root)root.CityShuttleOpening=api;
})(typeof window!=="undefined"?window:globalThis,function(Sites,Actors,Streets){
  "use strict";
  var ID=Sites.ID,X=Sites.X,Z=Sites.Z,GRIDDLE=Sites.GRIDDLE,DISH=Sites.DISH,RIBBON=Sites.RIBBON;
  var OUT=5.5,ORDER=19.8,COOK=21.1,FOLD=24.4,LIFT=28.4,SERVE=30.4,RETURN=33.2,ARRIVE=47.7;
  var TAKE=51.4,SHOW=53.6,UNCLASP=55.6,OPEN=58.0,ENTER=60.35,SET=67.4,DONE=71.9;
  var W=-Math.PI/2,E=Math.PI/2,PLAIN=Sites.PLAZA;
  var CHEF=[-8.145,-.30],MANAGER=[5.855,2.715],DISPLAY=[6.815,3.55],CAMERA_GUEST=[3.62,5.47];
  var MEAL_PLATE=[DISH[0],DISH[1]+.022,DISH[2]];
  var CLOTH={material:13,solid:false},METAL={material:21,solid:false};
  var OIL=[.64,.404,.191],PANCAKE=[.827,.609,.281],PAPER=[.85,.783,.615];

  function profile(index,style){return Object.assign({},Actors.PROFILES[index],style);}
  var PEOPLE={
    chef:profile(21,{top:[.362,.438,.409],hat:[.71,.653,.51],height:1.72}),
    lead:profile(13,{tailored:true,watch:true,top:[.260,.356,.321],height:1.77}),
    usher:profile(16,{bag:false,tailored:true,top:[.347,.397,.327],height:1.71}),
    manager:profile(23,{tailored:true,jewelry:4,watch:true,top:[.564,.402,.272],height:1.74}),
    photographer:profile(4,{tailored:true,top:[.698,.707,.655]}),
    regular:profile(7,{top:[.357,.350,.260],height:1.66})
  };
  function clamp(t){return Math.max(0,Math.min(1,t));}
  function ease(t,a,c){var u=clamp((t-a)/(c-a));return u*u*(3-2*u);}
  function pulse(t,a,c,edge){return ease(t,a,a+edge)*(1-ease(t,c-edge,c));}
  function angle(a,c){return Math.atan2(c[0]-a[0],c[1]-a[1]);}
  function turn(a,c,t){return a+Math.atan2(Math.sin(c-a),Math.cos(c-a))*t;}
  function lerp(a,c,t){return a.map(function(v,i){return v+(c[i]-v)*t;});}
  function track(points){
    var p={points:points.map(function(at){return [at[0],PLAIN,at[1]];})};
    p._path=Streets.segments(p);
    return p;
  }
  var LEAD_OUT=track([[4.04,2.43],[.9,2.43],[-3.55,1.89],[-4.89,.65],[-6.28,-.32]]);
  var USHER_OUT=track([[4.01,3.86],[.37,3.72],[-3.71,3.11],[-4.80,1.37]]);
  var LEAD_BACK=track([[-6.28,-.32],[-4.89,.65],[-3.55,1.89],[.9,2.43],[4.78,2.43]]);
  var USHER_BACK=track([[-4.80,1.37],[-3.69,3.07],[.37,3.72],[4.00,3.78]]);
  var USHER_IN=track([[4.00,3.78],[5.66,3.55],[7.62,3.41],[8.53,2.74]]);
  var MANAGER_IN=track([MANAGER,[6.36,2.84],DISPLAY]);
  var REGULAR_OUT=track([[-6.04,-1.32],[-4.46,-1.28],[-4.38,-3.27],[-5.73,-4.75],[-9.94,-5.56],[-14.42,-4.32]]);
  var LEAD_IN=track([[4.78,2.43],[6.42,2.32],[8.80,1.75]]);

  function pose(at,yaw,ground){
    var y=ground?.(X+at[0],Z+at[1],.79);
    return {x:at[0],y:Number.isFinite(y)?y:PLAIN,z:at[1],yaw:yaw,speed:0,travel:0};
  }
  function atDistance(path,d){
    var p=d>=path._path.length?path.points.at(-1):null;
    if(p)return [p[0],p[2]];
    var s=Streets.sample(path,Math.max(0,d));
    return [s.x,s.z];
  }
  function walking(path,t,start,end,before,after,ground){
    var u=clamp((t-start)/(end-start)),length=path._path.length;
    var d=length*(u<.092?u*u/.167072:u>.908?1-(1-u)**2/.167072:(u-.046)/.908);
    var a=atDistance(path,d-.32),c=atDistance(path,d+.32);
    var direction=turn(before,angle(a,c),ease(d,0,.45));
    var p=pose(atDistance(path,d),turn(direction,after,ease(d,length-.45,length)),ground);
    p.speed=length/(end-start)*Math.min(u/.092,(1-u)/.092,1)/.908;
    p.travel=d;
    return p;
  }
  function leadAt(t,ground){
    if(t>=68.8)return walking(LEAD_IN,t,68.8,DONE,E,W,ground);
    if(t<RETURN)return walking(LEAD_OUT,t,OUT,ORDER,W,W,ground);
    return walking(LEAD_BACK,t,RETURN,ARRIVE,W,E,ground);
  }
  function usherAt(t,ground){
    if(t>=ENTER)return walking(USHER_IN,t,ENTER,ENTER+4.55,E,W,ground);
    if(t<RETURN+.69)return walking(USHER_OUT,t,OUT+.67,ORDER+.40,W,-2.06,ground);
    var p=walking(USHER_BACK,t,RETURN+.69,ARRIVE+.39,-2.06,E,ground);
    p.yaw=turn(p.yaw,1.94,ease(t,ARRIVE+1,TAKE));
    return p;
  }
  function inFront(p,q){
    var s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    return [p.x+q[0]*c+q[2]*s,p.y+q[1],p.z-q[0]*s+q[2]*c];
  }
  function toLocal(p,q){
    var dx=q[0]-p.x,dz=q[2]-p.z,s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    return [dx*c-dz*s,q[1]-p.y,dx*s+dz*c];
  }
  function grip(p,side,at,weight){
    p.handTargets=p.handTargets||[null,null];
    p.handTargets[side<0?0:1]=lerp([side*.23,.93,.116],toLocal(p,at),weight);
  }
  function trayAt(lead,t){
    var y=1.009+lead.speed*.014*Math.sin(Actors.gaitPhase("walk",PEOPLE.lead,lead.travel,t)*2);
    return inFront(lead,[0,y,.438]);
  }
  function breakfast(t,tray,lead,manager){
    var dough=[GRIDDLE[0]+.018*ease(t,FOLD,LIFT),GRIDDLE[1]+.003,GRIDDLE[2]];
    var served=[tray[0],tray[1]+.043,tray[2]];
    if(t<LIFT)return {at:dough,owner:"griddle",yaw:W};
    if(t<SERVE){
      var at=lerp(dough,served,ease(t,LIFT,SERVE));
      at[1]+=.151*Math.sin(Math.PI*clamp((t-LIFT)/(SERVE-LIFT)));
      return {at:at,owner:"spatula",yaw:W};
    }
    if(t<TAKE)return {at:served,owner:"tray",yaw:lead.yaw};
    var reach=ease(t,TAKE,SHOW),lower=ease(t,SET-1.63,SET);
    var height=1.13+.464*pulse(t,TAKE,ENTER+1,2.04);
    var carried=inFront(manager,[-.218,height,.265]);
    var lifted=lerp(lerp(served,carried,reach),MEAL_PLATE,lower);
    return {at:lifted,owner:t<SET?"manager":"pedestal",yaw:t<SET?turn(lead.yaw,manager.yaw,reach):.08};
  }
  function iron(t,meal){
    var base=[-7.27,1.225,-.828];
    var dock=[GRIDDLE[0]-.029,GRIDDLE[1]-.006,GRIDDLE[2]+.011];
    var s=[GRIDDLE[0]-.137+.07*Math.sin(t*4.2),GRIDDLE[1]+.013,GRIDDLE[2]+.16*Math.sin(t*3.6)];
    var blade=lerp(lerp(base,s,ease(t,COOK,COOK+.57)),dock,ease(t,LIFT-.52,LIFT));
    if(t>=LIFT){
      var moving=meal.at;
      blade=[moving[0]-.047,moving[1]-.009,moving[2]+.011];
      if(t>=SERVE)blade=lerp(blade,base,ease(t,SERVE,SERVE+1.44));
    }
    return {blade:blade,handle:[blade[0]-.577,blade[1]+.036,blade[2]-.027]};
  }
  function clothPoint(edge,u,t){
    var middle=(RIBBON.near+RIBBON.far)/2;
    var fall=ease(t,UNCLASP,OPEN),settled=ease(t,OPEN,OPEN+1.2);
    var stretch=(middle-edge)*u,fold=Math.sin(u*Math.PI);
    var x=RIBBON.x+.106*fall*u+.137*fall*Math.sin(Math.PI*u*3);
    var y=RIBBON.y+(1-fall)*(-RIBBON.sag*(2*u-u*u))-
      fall*Math.min(.889,u*1.30)+Math.sin(t*10+u*8)*.017*fall*(1-settled)*u;
    var z=edge+stretch*(1-fall)+Math.sign(stretch)*fall*(.360*fold+.329*u*u);
    return [x,y,z];
  }
  function stageAt(t,ground){
    var lead=leadAt(t,ground),usher=usherAt(t,ground);
    var chef=pose(CHEF,E,ground),photographer=pose(CAMERA_GUEST,2.44,ground);
    var manager=walking(MANAGER_IN,t,63.9,SET-1.63,W,.08,ground);
    manager.yaw=turn(manager.yaw,W,ease(t,SET+.7,DONE));
    var regular=walking(REGULAR_OUT,t,23.8,37.05,W,W,ground);
    var tray=trayAt(lead,t),meal=breakfast(t,tray,lead,manager),spatula=iron(t,meal);
    chef.lookYaw=t<COOK?-.10:.008;
    if(t>=COOK-.60&&t<SERVE+2.0){
      chef.inspect=.28*pulse(t,COOK-.60,SERVE+1.8,.70);
      grip(chef,1,spatula.handle,pulse(t,COOK-.60,SERVE+2.0,.57));
    }
    for(var side of [-1,1])grip(lead,side,inFront(lead,[side*.239,tray[1]-lead.y+.030,.395]),1);
    var takes=ease(t,TAKE-1.02,TAKE)*(1-ease(t,SET,SET+.57));
    if(takes>0){
      manager.inspect=.22*pulse(t,TAKE-1.10,TAKE+1.4,.49)+.14*pulse(t,SET-1.42,SET+.19,.41);
      grip(manager,-1,[meal.at[0]+.065,meal.at[1]+.025,meal.at[2]-.058],takes);
    }
    var opens=pulse(t,SHOW+.54,UNCLASP+.73,.61);
    if(opens>0)grip(manager,1,clothPoint(RIBBON.near,1,t),opens);
    var clap=t>=UNCLASP+.6&&t<ENTER-.26;
    if(clap){
      var clapEase=pulse(t,UNCLASP+.56,ENTER-.26,.38);
      var width=.047+.071*(1-Math.cos((t-UNCLASP-.72)*Math.PI*3.6));
      for(var side of [-1,1])grip(usher,side,inFront(usher,[side*width,1.232,.297]),clapEase);
      usher.lookYaw=angle([usher.x,usher.z],[manager.x,manager.z])-usher.yaw;
    }
    var photographing=t>SHOW-.18&&t<ENTER;
    photographer.mode=photographing?"photograph":"wait";
    photographer.lookYaw=photographing?0:.16*Math.sin(t*.72);
    return {people:{chef:chef,lead:lead,usher:usher,manager:manager,photographer:photographer,regular:regular},
      tray:tray,meal:meal,spatula:spatula,ribbonOpen:t>=OPEN};
  }

  function drawTray(b,p,yaw){
    var e=new Actors.Emitter(b,{y:p[1],yaw:yaw},"tray-");
    function part(id,offset,size,tint){
      var at=e.point(offset);
      b.part("tray-"+id,p[0]+at[0],at[1],p[2]+at[2],...size,tint,{material:21,solid:false,yaw:yaw});
    }
    var brass=[.696,.581,.376],dark=[.311,.326,.276];
    part("base",[0,.014,0],[.538,.028,.381],dark);
    part("liner",[0,.033,0],[.482,.019,.328],[.548,.522,.389]);
    for(var side of [-1,1]){
      part("rim-"+side,[side*.263,.039,0],[.032,.049,.394],brass);
      part("lip-"+side,[0,.039,side*.188],[.510,.049,.026],brass);
      part("hand-grip-"+side,[side*.277,.033,-.044],[.062,.041,.169],brass);
    }
  }
  function drawMeal(b,meal,t){
    var p=meal.at,f=ease(t,FOLD,LIFT),yaw=meal.yaw;
    var rx=.246*(1-f)+.152*f,rz=.238*(1-f)+.091*f;
    var e=new Actors.Emitter(b,{y:p[1],yaw:yaw},"");
    function part(id,at,size,tint,shape,style){
      var q=e.point(at);
      b.part("breakfast-"+id,p[0]+q[0],q[1],p[2]+q[2],...size,tint,
        Object.assign({shape:shape,yaw:yaw,material:26,solid:false},style));
    }
    part("dough",[0,.012+.019*f,0],[rx*2,.021+.046*f,rz*2],PANCAKE,2,{parameter:.927});
    part("toasted-edge",[.011,.028+.040*f,-.007],[rx*1.92,.018+.009*f,rz*1.81],OIL,2,{parameter:.953});
    part("folded-top",[.004,.040+.041*f,-.005],[rx*1.69,.020+.009*f,rz*1.68],[.892,.702,.348],2,{parameter:.90});
    for(var i=0;i<7;i++){
      var dx=(i-3)*rx*.218,dz=(i%3-1)*rz*.35;
      part("scallion-"+i,[dx,.053+.043*f,dz],[.011+(i%2)*.008,.009,.017],[.433,.526,.224],1);
    }
  }
  function drawSleeve(b,at,yaw){
    var e=new Actors.Emitter(b,{y:at[1],yaw:yaw},"");
    function fold(id,offset,size,tint,angle){
      var q=e.point(offset);
      b.part("breakfast-"+id,at[0]+q[0],q[1],at[2]+q[2],...size,tint,
        {material:13,detail:20,yaw:yaw,pitch:angle,solid:false});
    }
    fold("paper-base",[-.015,.009,-.014],[.309,.016,.172],PAPER,0);
    fold("paper-open-edge",[-.017,.035,-.090],[.306,.058,.026],PAPER,-.26);
    fold("paper-red-band",[-.041,.030,.077],[.236,.045,.021],[.632,.289,.199],.22);
  }
  function drawSpatula(b,iron){
    var p=iron.blade,h=iron.handle;
    b.part("spatula-blade",p[0],p[1],p[2],.191,.014,.14,[.593,.609,.550],METAL);
    b.beam("spatula-shank",[p[0]-.072,p[1]+.008,p[2]],[h[0]+.059,h[1],h[2]],.026,[.588,.596,.54],METAL);
    b.part("spatula-handle",h[0],h[1],h[2],.129,.041,.049,[.267,.199,.153],{material:26,solid:false});
  }
  function drawRibbon(b,t){
    var red=[.694,.162,.124],stitch=[.823,.375,.239];
    for(var [i,edge] of [RIBBON.near,RIBBON.far].entries()){
      var a=clothPoint(edge,0,t);
      for(var j=1;j<=7;j++){
        var c=clothPoint(edge,j/7,t),id="ribbon-"+i+"-"+j;
        var a0=[a[0],a[1]-.056,a[2]],a1=[a[0],a[1]+.056,a[2]];
        var c0=[c[0],c[1]-.056,c[2]],c1=[c[0],c[1]+.056,c[2]];
        b.triangle(id+"a",[a0,c0,c1],red,CLOTH);
        b.triangle(id+"b",[a0,c1,a1],red,CLOTH);
        b.beam(id+"-hem",[a0[0]-.006,a0[1]+.012,a0[2]],[c0[0]-.006,c0[1]+.012,c0[2]],.008,stitch,CLOTH);
        a=c;
      }
      b.part("magnetic-clasp-"+i,a[0]-.010,a[1]+.011,a[2]+(i===0?-.030:.030),.036,.075,.067,[.778,.586,.302],METAL);
    }
  }

  var PHASES=[
    [OUT,"waiting","金棠会客厅 · 礼宾在等开场"],
    [ORDER,"outbound","礼宾带着迎宾托盘去街口"],
    [COOK,"order","街口煎饼 · 礼宾排到铛前"],
    [SERVE,"cooking","六元煎饼出炉"],
    [RETURN,"served","煎饼上了迎宾托盘"],
    [ARRIVE,"returning","礼宾把同一份煎饼带回广场"],
    [SHOW,"handoff","经理接过煎饼"],
    [UNCLASP,"presentation","开业合影 · 经理举着六元煎饼"],
    [OPEN,"opening","经理解开迎宾红带"],
    [DONE,"celebration","早饭剪彩 · 来宾鼓掌拍照"],
    [Infinity,"open","金棠会客厅 · 已开门，煎饼摆在迎宾台"]
  ];
  function Controller(){this.elapsed=0;this.started=false;this.current=stageAt(0);}
  Controller.prototype.update=function(dt,observer,ground){
    if(!this.started){
      if(!observer||observer[1]>13||Math.hypot(observer[0]-X,observer[2]-Z)>35)return;
      this.started=true;
    }
    if(this.elapsed>=DONE)return;
    this.elapsed=Math.min(DONE,this.elapsed+dt);
    this.current=stageAt(this.elapsed,ground);
  };
  Controller.prototype.blocks=function(p,radius){
    if(p.x<X-16||p.x>X+11||p.z<Z-7||p.z>Z+7||p.y>1.6)return false;
    return Object.values(this.current.people).some(function(q){
      return Math.hypot(X+q.x-p.x,Z+q.z-p.z)<radius+.36;
    });
  };
  Controller.prototype.glance=function(p){
    var t=this.elapsed;
    if(t<COOK||t>=ENTER||p.y>1.4)return null;
    var q=t<RETURN?this.current.people.chef:this.current.people.manager;
    var x=X+q.x,z=Z+q.z;
    if(Math.hypot(x-p.x,z-p.z)>13)return null;
    var diff=turn(p.yaw,angle([p.x,p.z],[x,z]),1)-p.yaw;
    return Math.abs(diff)<1.50?Math.max(-.64,Math.min(.64,diff)):null;
  };
  Controller.prototype.draw=function(b,camera,inView,worldTime,ground){
    var result={audio:[],events:[],visiblePeople:0},t=this.elapsed;
    if(!inView({x:X,y:2,z:Z},24,172))return result;
    var story=this.started?this.current:stageAt(t,ground),stage=PHASES.find(function(p){return t<p[0];});
    for(var [id,actor] of Object.entries(story.people)){
      var [x,y,z]=Sites.world([actor.x,actor.y,actor.z]),p=Object.assign({},actor,{x:x,y:y,z:z,footGround:ground});
      if(!inView(p,1.3,133))continue;
      var distance=Math.hypot(x-camera[0],y-camera[1],z-camera[2]);
      var mode=actor.mode||(actor.speed>.045?"walk":id==="chef"?"vendor":"wait");
      Actors.drawPerson(b,ID+"-"+id,p,PEOPLE[id],mode,worldTime,actor.speed,distance,actor.travel);
      if(actor.speed>.18)addSound(id,"footsteps",[actor.x,actor.y+.08,actor.z],15,.21,
        Math.floor(Actors.gaitPhase(mode,PEOPLE[id],actor.travel,worldTime)/Math.PI)+(t>=RETURN?100:0)+(t>=ENTER?100:0));
      result.visiblePeople++;
    }
    b.site(ID+"-props","同一份煎饼、礼宾托盘与迎宾红带",X,Z,"煎台、托盘、经理手里与迎宾台共用一份实际道具。",
      function(){
        drawMeal(b,story.meal,t);drawTray(b,story.tray,story.people.lead.yaw);
        var tray=story.tray;
        drawSleeve(b,t<TAKE?[tray[0],tray[1]+.043,tray[2]]:story.meal.at,t<TAKE?story.people.lead.yaw:story.meal.yaw);
        drawSpatula(b,story.spatula);drawRibbon(b,t);});
    function addSound(id,kind,at,radius,gain,event){
      var [x,y,z]=Sites.world(at);
      if(Math.hypot(x-camera[0],y-camera[1],z-camera[2])>=radius)return;
      result.audio.push({id:ID+"-"+id,kind:kind,x:x,y:y,z:z,radius:radius,gain:gain,oneShot:event!=null,event:event});
    }
    if(t>=COOK&&t<SERVE)addSound("griddle","opening-sizzle",GRIDDLE,20,.43);
    if(t>=SERVE-.15&&t<SERVE+.37)addSound("paper","paper-rustle",story.meal.at,14,.39,1);
    if(t>=UNCLASP&&t<UNCLASP+.45)addSound("clasp","vote-tap",clothPoint(RIBBON.near,1,UNCLASP),13,.32,1);
    if(t>=UNCLASP+.66&&t<UNCLASP+1.29)addSound("applause","opening-clap",[4.0,1.47,3.78],24,.51,1);
    result.events.push({id:ID,kind:"street-life",phase:stage[1],label:stage[2],range:30,x:X+.6,z:Z+2.1,
      localTime:t,meal:Sites.world(story.meal.at),holder:story.meal.owner,ribbonOpen:story.ribbonOpen});
    return result;
  };
  return Object.freeze({Controller:Controller,PEOPLE_COUNT:Object.keys(PEOPLE).length});
});
