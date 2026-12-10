/* Shared traffic, animal motion and pedestrian reactions around the wetland. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-streets.js"):root.CityShuttleStreets,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-animal-models.js"):root.CityShuttleAnimalModels,
    node?require("./city-shuttle-wetland-walk-sites.js"):root.CityShuttleWetlandWalkSites);
  if(node)module.exports=api;
  if(root)root.CityShuttleWetlandWalks=api;
})(typeof window!=="undefined"?window:globalThis,function(S,A,M,Sites){
  "use strict";
  var X=Sites.XING,B=Sites.BEACH,STAMP=Sites.PAD,TAU=Math.PI*2;
  var ELEPHANT_ID="wetland-elephant",CROC_ID="wetland-crocodile";
  var ELEPHANT_LABELS={start:"大象准备出门",walk:"大象走到斑马线",hold:"请稍等 · 大象优先",cross:"大象正在过街",
    north:"盖章亭排队",stamp:"用象鼻盖出行章",turn:"拿了印章要回去",holdReturn:"返程等车让行",crossReturn:"大象正在返程",south:"回到湿地公园",complete:"大象散步结束"};
  var CROC_LABELS={walk:"芦苇湾 · 遛鳄鱼",yield:"鳄鱼停步让行",inspect:"鳄鱼绕开井盖",wade:"鳄鱼沿坡下水",swim:"鳄鱼沿水渠游行",climb:"鳄鱼上岸"};
  var KEEPER={...A.PROFILES[10],bag:false,hat:null,reflective:true,tailored:true,top:[.71,.49,.22],bottom:[.30,.35,.34]};
  var CLERK={...A.PROFILES[11],hat:null,top:[.38,.46,.44],bottom:[.30,.34,.33]};
  var CANAL_GUIDE={...A.PROFILES[16],bag:false,hat:null,tailored:true,top:[.46,.59,.49],bottom:[.31,.33,.36]};
  var STAMP_POSITION={x:2093.11,z:2175.14,y:.41,yaw:0};
  var STOP_SIGNAL=[.99,.31,.17],GO_SIGNAL=[.41,.81,.46],AMBER=[.99,.66,.23];

  function mix(a,b,t){return a+(b-a)*t;}
  function clamp(v,low,high){return Math.min(high,Math.max(low,v));}
  function smooth(q){q=clamp(q,0,1);return q*q*(3-2*q);}
  function turn(a,b){return ((a-b+TAU*1.5)%TAU)-Math.PI;}
  function direction(a,b){return Math.atan2(b.x-a.x,b.z-a.z);}
  function dist(a,b){return Math.hypot(a.x-b.x,a.z-b.z);}
  function surface(ground,x,z,guess){
    var y=ground?.(x,z,guess+.63);
    return Number.isFinite(y)?y:guess;
  }
  function local(p,x,y,z){
    var c=Math.cos(p.yaw),s=Math.sin(p.yaw),pitch=p.walkPitch||0,cp=Math.cos(pitch),sp=Math.sin(pitch),
      up=y*cp-z*sp,forward=z*cp+y*sp;
    return [p.x+x*c+forward*s,p.y+up,p.z-x*s+forward*c];
  }
  function fitted(p,ground,y){return {...p,y:surface(ground,p.x,p.z,y)};}
  function route(points){
    var path={points:points.map(function(p){return [p[0],0,p[1]];})};
    path._path=S.segments(path);
    return path;
  }
  function at(path,d){return S.sample(path,clamp(d,0,path._path.length-.000001));}
  function aimed(path,d){
    var p=at(path,d);p.yaw=direction(at(path,d-.43),at(path,d+.43));
    return p;
  }
  function spot(path,index){return index<path._path.segments.length?path._path.segments[index].start:path._path.length;}
  function human(id,profile,pose,prev,dt,mode){
    var steps=prev&&dt?dist(pose,prev.pose):0;
    return {id:id,profile:profile,pose:pose,speed:dt?steps/dt:0,travel:(prev?.travel||0)+steps,
      mode:mode||(steps>.001?"walk":"wait")};
  }
  function groundedPerson(p,clear){
    if(!clear)return true;
    return clear(p.x,p.y+.66,p.z,.35)&&clear(p.x,p.y+1.05,p.z,.36)&&clear(p.x,p.y+1.56,p.z,.24);
  }
  function zone(pose,radius){return {pose:pose,radius:radius};}
  function bodyZones(animal,samples){
    return samples.map(function([z,r]){var p=local(animal,0,0,z*animal.scale);return zone({x:p[0],y:p[1],z:p[2]},r*animal.scale);});
  }
  function bodyBlocks(bodies,p,r){
    return bodies.some(function(b){return Math.abs(p.y-b.pose.y)<1.36&&dist(b.pose,p)<b.radius+r+.07;});
  }
  function laneSafe(bodies,crowd){return !crowd.some(function(p){return bodyBlocks(bodies,p.pose,.388);});}
  function contacts(bodies,ground,clear,vertical,floorTolerance){
    for(var b of bodies){
      var p=b.pose,y=surface(ground,p.x,p.z,p.y);
      if(Math.abs(y-p.y)>floorTolerance||clear&&!clear(p.x,p.y+vertical,p.z,b.radius))return false;
    }
    return true;
  }
  function observerPose(pose,subject){
    if(dist(pose,subject)>16||Math.abs(pose.y-subject.y)>2.05)return null;
    return clamp(turn(direction(pose,subject),pose.yaw),-.89,.89);
  }

  var WATERFRONT_CROSSING=Object.assign({routePrefix:"waterfront-"},X);

  var ELE_PATH=route(Sites.ELEPHANT);
  var MARKS=Sites.ELEPHANT.flatMap(function(p,i){return p[2]?[{phase:p[2],at:spot(ELE_PATH,i)}]:[];});
  var OUTBOUND=MARKS.find(function(p){return p.phase==="hold";}).at,
    HOMEWARD=MARKS.find(function(p){return p.phase==="hold-return";}).at;
  var ELE_BODY=[[2.28,.72],[1.10,.99],[0,1.04],[-1.02,.91],[-1.87,.71]];
  function Elephant(){
    this.distance=0;this.travel=0;this.phase="start";this.age=0;this.cycle=0;this.next=0;
    this.gate=new S.YieldCrossing(WATERFRONT_CROSSING);this.state=this.place(0,null,0);
  }
  Elephant.prototype.place=function(d,ground,dt){
    var prev=this.state,p=aimed(ELE_PATH,d),a=fitted(p,ground,.41),size=.84;
    if(this.phase==="stamp")a.yaw=Math.PI;
    var pace=dt&&prev?dist(a,prev.animal)/dt:0;
    a=Object.assign(a,{id:ELEPHANT_ID,name:"大象阿桥",species:"elephant",scale:size,phase:.8,lateralWalk:true,walkPermit:true,
      speed:pace,travel:this.travel+pace*dt,behavior:pace>.08?"walk":"stand",tint:[.54,.48,.43]});
    if(this.phase==="stamp"){
      a.behavior="inspect";a.target={...STAMP,lead:0};
      a.reaching=smooth(this.age/1.65)*smooth((6.4-this.age)/1.7);
    }
    if(this.phase==="cross"||this.phase==="crossReturn"){
      var stepOff=d-(this.phase==="cross"?OUTBOUND:HOMEWARD);
      if(stepOff>.16&&stepOff<1.40&&pace>.025)a.behavior="call";
    }
    var k=local(a,-2.04,0,-.49),keeper=fitted({x:k[0],z:k[2],yaw:a.yaw},ground,.41);
    if(pace<.06)keeper.lookYaw=clamp(turn(direction(keeper,a),keeper.yaw),-.78,.78);
    var clerk=fitted(STAMP_POSITION,ground,.41);
    if(this.phase==="stamp"){
      var reach=Math.sin(Math.PI*clamp(this.age/5.2,0,1));
      clerk.handTargets=[null,[.217,1.045-reach*.088,.255+reach*.285]];
      clerk.lookYaw=clamp(turn(direction(clerk,a),clerk.yaw),-.72,.72);
    }
    var keeperActor=human("wetland-elephant-keeper",KEEPER,keeper,prev?.keeper,dt);
    var clerkActor=human("wetland-permit-clerk",CLERK,clerk,prev?.clerk,dt,this.phase==="stamp"?"talk":"wait");
    return {animal:a,keeper:keeperActor,clerk:clerkActor,
      bodies:bodyZones(a,ELE_BODY).concat(zone(keeper,.42),zone(clerk,.43))};
  };
  Elephant.prototype.step=function(dt,hooks,vehicles,crowd){
    this.age+=dt;
    if(this.gate.waiting){
      this.gate.age+=dt;
      this.gate.cleared(vehicles);
    }
    var move=true;
    if(this.phase==="start"||this.phase==="complete"){
      move=false;
      if(this.age>(this.phase==="start"?4.2:17.0)){
        if(this.phase==="complete"){
          this.distance=0;this.next=0;this.cycle++;
        }
        this.phase="walk";this.age=0;
      }
    }else if(this.phase==="hold"||this.phase==="holdReturn"){
      move=false;
      if(this.gate.cleared(vehicles)){
        this.phase=this.phase==="hold"?"cross":"crossReturn";this.age=0;
      }
    }else if(this.phase==="stamp"){
      move=false;
      if(this.age>=6.43){this.phase="turn";this.age=0;}
    }
    var target=this.distance,mark=MARKS[this.next];
    if(move&&mark){
      var gap=mark.at-target,nominal=this.phase==="cross"||this.phase==="crossReturn"?1.19:1.10;
      target+=Math.min(gap,dt*Math.min(nominal,.36+gap*.67));
      if(target+1e-8>=mark.at)target=mark.at;
    }
    var state=this.place(target,hooks?.ground,dt),{animal,keeper,clerk,bodies}=state;
    var valid=contacts(bodies.slice(0,ELE_BODY.length),hooks?.ground,hooks?.clear,1.60,.35)
      &&groundedPerson(keeper.pose,hooks?.clear)&&groundedPerson(clerk.pose,hooks?.clear)&&laneSafe(bodies,crowd);
    if(!valid){
      this.state.animal.speed=this.state.keeper.speed=0;
      this.state.keeper.mode="wait";this.yielding=true;return;
    }
    this.yielding=false;this.state=state;this.distance=target;this.travel=animal.travel;
    if(move&&mark&&target===mark.at){
      this.next++;this.age=0;
      if(mark.phase==="hold"||mark.phase==="hold-return"){
        this.phase=mark.phase==="hold"?"hold":"holdReturn";
        this.gate.request(vehicles);
      }else if(mark.phase==="approach-north"||mark.phase==="approach-south"){
        this.phase=mark.phase==="approach-north"?"north":"south";
        this.gate.release();
      }else this.phase=mark.phase;
    }
  };

  var CROC_POINTS=Sites.CROC,CROC_PATH=route(CROC_POINTS),CROC_BODY=[[.96,.46],[.24,.57],[-.51,.59],[-1.18,.54],[-2.20,.32]];
  var INSPECT=spot(CROC_PATH,CROC_POINTS.findIndex(function(p){return p[4]==="inspect";}));
  function keeperOn(d){
    d=(d+CROC_PATH._path.length)%CROC_PATH._path.length;
    var segments=CROC_PATH._path.segments;
    for(var i=0;i<segments.length-1&&d>=segments[i].start+segments[i].length;i++){}
    var s=segments[i],t=(d-s.start)/s.length,a=CROC_POINTS[i],c=CROC_POINTS[i+1];
    return {x:mix(a[2],c[2],t),z:mix(a[3],c[3],t)};
  }
  function rope(start,end){
    return Array.from({length:10},function(_,i){
      var t=i/9;return [mix(start[0],end[0],t),mix(start[1],end[1],t)-.215*4*t*(1-t),mix(start[2],end[2],t)];
    });
  }
  function inBasin(x,z){return x>B.west&&x<B.east&&z>B.north+.15&&z<B.south-.15;}
  function Crocodile(){
    this.distance=0;this.cycle=0;this.time=0;this.marked=false;this.stop=0;this.travel=0;this.wet=0;this.prints=[];this.lastPrint=0;
    this.state=this.place(0,null,0);
  }
  Crocodile.prototype.place=function(d,ground,dt){
    var prev=this.state,p=S.sample(CROC_PATH,d),before=S.sample(CROC_PATH,d-.37),after=S.sample(CROC_PATH,d+.37);
    p.yaw=direction(before,after);
    var y=surface(ground,p.x,p.z,B.top),depth=inBasin(p.x,p.z)?B.water-y:0,immersion=smooth((depth-.04)/.50),scale=.79;
    var dx=Math.sin(p.yaw)*1.16,dz=Math.cos(p.yaw)*1.16,h0=surface(ground,p.x-dx,p.z-dz,y),h1=surface(ground,p.x+dx,p.z+dz,y);
    var pitch=-Math.atan2(h1-h0,2.32)*(1-immersion);
    var animal={...p,y:Math.max(y,B.water-.38*scale*immersion),surface:y,immersion:immersion,species:"crocodile",id:CROC_ID,name:"短吻鳄慢慢",
      scale:scale,tint:[.46,.51,.28],phase:1.2,walkPermit:true,walkPitch:pitch,speed:prev&&dt?dist(p,prev.animal)/dt:0};
    if(!inBasin(p.x,p.z))animal.y=y;
    animal.travel=this.travel+dt*animal.speed;
    animal.tailPhase=(prev?.animal.tailPhase||0)+dt*(1.1+immersion*2.05);
    var heading=direction(keeperOn(d-.39),keeperOn(d+.39)),keeper=fitted({...keeperOn(d),yaw:heading},ground,B.top);
    var towards=turn(direction(keeper,animal),heading),s=CANAL_GUIDE.height/1.77;
    keeper.lookYaw=clamp(towards,-.74,.74);
    keeper.handTargets=[null,[(.224+Math.sin(towards)*.089)*s,1.03*s,(.16+Math.cos(towards)*.16)*s]];
    var lead=rope(local(keeper,...keeper.handTargets[1]),M.crocClip(animal));
    var phase=this.stop>0?"inspect":immersion>.84?"swim":immersion>.035?(animal.x<2074?"wade":"climb"):"walk";
    animal.behavior=phase==="swim"?"swim":phase==="inspect"?"bask":animal.speed>.02?"walk":"stand";
    return {animal:animal,keeper:human("wetland-croc-keeper",CANAL_GUIDE,keeper,prev?.keeper,dt),lead:lead,phase:phase,
      bodies:bodyZones(animal,CROC_BODY).concat(zone(keeper,.42))};
  };
  Crocodile.prototype.step=function(dt,hooks,crowd){
    var length=CROC_PATH._path.length,d=this.distance,marked=this.marked,stop=Math.max(0,this.stop-dt),previous=this.state.animal;
    this.time+=dt;
    this.prints=this.prints.filter(function(p){return p.until>this.time;},this);
    var pace=mix(.98,1.32,previous.immersion);
    var next=!this.stop?(d+pace*dt)%length:d,finish=next<d-1;
    var stopped=!marked&&d<=INSPECT&&next>=INSPECT&&this.stop===0;
    if(stopped){marked=true;next=INSPECT;stop=3.8;}
    var state=this.place(next,hooks?.ground,dt),{animal,keeper,lead,bodies}=state;
    var clear=hooks?.clear;
    var room=groundedPerson(keeper.pose,clear)&&(!clear||lead.every(function(p){return clear(...p,.016);}));
    if(room&&clear)room=bodies.slice(0,CROC_BODY.length).every(function(body){
      var p=body.pose,floor=surface(hooks.ground,p.x,p.z,p.y);
      return clear(p.x,Math.max(p.y+.34,floor+.36),p.z,body.radius*.59);
    });
    if(!room||!laneSafe(bodies,crowd)){
      this.state.animal.speed=this.state.keeper.speed=0;this.state.keeper.mode="wait";this.yielding=true;return;
    }
    this.yielding=false;this.distance=next;this.travel=animal.travel;this.state=state;this.marked=marked;this.stop=stop;
    if(finish){this.cycle++;this.marked=false;}
    if(stopped){state.phase="inspect";state.animal.behavior="bask";}
    if(animal.immersion>.75)this.wet=this.time+22;
    if(animal.immersion<.045&&animal.speed>.13&&this.wet>this.time&&this.travel-this.lastPrint>.70){
      var foot=local(animal,this.prints.length%2?.49:-.49,0,-1.13);
      if(!inBasin(foot[0],foot[2])){
        foot[1]=surface(hooks?.ground,foot[0],foot[2],animal.y)+.006;
        this.prints.push({id:Math.round(this.travel*100),p:foot,until:this.time+10,yaw:animal.yaw});
      }
      this.lastPrint=this.travel;
    }
  };

  function humanDraw(b,p,camera,time){
    var q=p.pose;
    A.drawPerson(b,p.id,q,p.profile,p.mode,time,p.speed,Math.hypot(q.x-camera[0],q.y-camera[1],q.z-camera[2]),p.travel);
  }
  function signal(b,gate){
    var active=gate.waiting?(gate.age<.8?"amber":"red"):"green";
    b.site("wetland-yield-lamps","大象过街信号",X.x,X.z,"状态由车辆与斑马线净空共同控制",function(b){
      for(var side of [-1,1])for(var [name,y,tint] of [["red",3.015,STOP_SIGNAL],["amber",2.805,AMBER],["green",2.598,GO_SIGNAL]]){
        b.ball(name+"-"+side,side*6.578,y,-side*11.68,.086,.082,.089,name===active?tint:[.18,.22,.19],
          {material:6,emission:name===active?1.25:0,glyph:name===active?"*":".",solid:false});
      }
    });
  }
  function cordDraw(b,croc,rope){
    var a=croc;
    b.site("wetland-croc-lead","鳄鱼的散步带",a.x,a.z,"松弛的散步带连接岸上手部与鳄背的识别牌扣点",function(b){
      function point(p){return [p[0]-a.x,p[1],p[2]-a.z];}
      for(var i=1;i<rope.length;i++)
        b.beam("lead-"+i,point(rope[i-1]),point(rope[i]),.026,[.66,.38,.12],{material:21,glyph:"-",solid:false});
      var p=point(rope[0]);b.ball("hand-grip",p[0],p[1],p[2],.032,.024,.031,[.69,.61,.38],{material:21,solid:false});
    });
  }
  function waterMarks(b,w){
    var a=w.state.animal;
    b.site("canal-water-traces","渠面尾波和上岸的脚印",a.x,a.z,"尾波受渠宽约束，湿足痕随城市时间淡去",function(b){
      var phase=w.time*1.64;
      if(a.immersion>.18&&a.speed>.13)for(var i=0;i<7;i++){
        var t=(phase+i/7)%1,z=.65-t*3.07,x=(i%2?1:-1)*(.27+t*.62)*a.immersion;
        var start=local(a,x,0,z),end=local(a,x*(1.20+t*.15),0,z-.47-t*.46);
        if(!inBasin(start[0],start[2])||!inBasin(end[0],end[2]))continue;
        b.beam("rip-"+i,[start[0]-a.x,B.water+.011,start[2]-a.z],[end[0]-a.x,B.water+.011,end[2]-a.z],
          (.021+t*.032)*a.scale,[.53,.63,.55],{material:21,solid:false,glyph:"~"});
      }
      for(var mark of w.prints){
        var p=mark.p,fade=clamp((mark.until-w.time)/10,0,1);
        b.ball("trail-"+mark.id,p[0]-a.x,p[1],p[2]-a.z,.112,.006,.201,[.19,.25,.20],
          {material:35,detail:fade*.40,yaw:mark.yaw,solid:false});
      }
    });
  }
  function stampDraw(b,elephant){
    if(elephant.phase!=="stamp"&&elephant.phase!=="turn")return;
    var y=STAMP.y+.031,marked=elephant.phase==="turn"||elephant.age>2.85;
    b.site("wetland-trunk-permit","大象的散步许可证",STAMP.x,STAMP.z,"三维盖章面和带红印的硬纸卡",function(b){
      b.part("card",0,y,0,.56,.014,.42,[.80,.75,.59],{material:13,solid:false});
      for(var i=0;i<3;i++)b.part("form-line-"+i,-.074,y+.008,-.112+i*.079,.292,.006,.013,[.36,.40,.33],{material:21,solid:false});
      if(marked)b.cylinder("red-approval",.16,y+.009,.094,.090,.006,.092,[.66,.27,.19],{material:6,emission:.19,solid:false,glyph:"o"});
    });
  }
  function near(who,x,z,limit){return Math.abs(who.x-x)<limit&&Math.abs(who.z-z)<limit;}
  function Controller(){this.elephant=new Elephant();this.croc=new Crocodile();this.ready=false;this.time=0;}
  Controller.prototype.prepare=function(hooks){
    if(this.ready||!hooks)return;
    this.ready=true;
    this.elephant.state=this.elephant.place(0,hooks.ground,0);
    this.croc.state=this.croc.place(0,hooks.ground,0);
  };
  Controller.prototype.blocks=function(pose,r){
    if(near(pose,X.x,X.z,44))return bodyBlocks(this.elephant.state.bodies,pose,r);
    if(near(pose,2075,2275,32))return bodyBlocks(this.croc.state.bodies,pose,r);
    return false;
  };
  Controller.prototype.glance=function(pose){
    if(near(pose,X.x,X.z,44))return observerPose(pose,this.elephant.state.animal);
    if(near(pose,2075,2275,32))return observerPose(pose,this.croc.state.animal);
    return null;
  };
  Controller.prototype.photo=function(person){
    var pose=person.pose,a;
    if(person.id?.startsWith("wetland-channel-boardwalk-")&&this.croc.state.phase==="swim")
      a=this.croc.state.animal;
    else if(person.id?.startsWith("wetland-south-side-")&&this.elephant.phase==="cross")
      a=this.elephant.state.animal;
    if(!a||dist(pose,a)>(a.species==="elephant"?11:13.5)||Math.abs(pose.y-a.y)>1.6)return null;
    return {stamp:a.id+":"+(a.species==="elephant"?this.elephant.cycle:this.croc.cycle),yaw:direction(pose,a)};
  };
  Controller.prototype.trafficCap=function(v,target){return this.elephant.gate.cap(v,target);};
  Controller.prototype.update=function(dt,time,hooks,vehicles,people){
    this.time=time;
    var nearCross=[],nearCanal=[];
    for(var p of people){
      if(p.hidden)continue;
      if(near(p.pose,X.x,X.z,46))nearCross.push(p);
      else if(near(p.pose,2075,2275,34))nearCanal.push(p);
    }
    this.elephant.step(dt,hooks,vehicles,nearCross);
    this.croc.step(dt,hooks,nearCanal);
  };
  Controller.prototype.draw=function(b,camera,ground,inView){
    var e=this.elephant,w=this.croc,a=e.state.animal,c=w.state.animal,now=this.time,audio=[],visibleAnimals=0,visiblePeople=0;
    var floor=function(x,z){return surface(ground,x,z,.83);};
    if(inView(a,8,510)){
      M.draw(b,a,now,Math.hypot(camera[0]-a.x,camera[2]-a.z),floor);
      humanDraw(b,e.state.keeper,camera,now);
      visibleAnimals++;visiblePeople++;
      if(a.behavior==="call"&&Math.hypot(camera[0]-a.x,camera[2]-a.z)<130)
        audio.push({id:ELEPHANT_ID,kind:"elephant",x:a.x,y:a.y+2.0,z:a.z,oneShot:true,event:e.cycle*2+(e.phase==="crossReturn"?1:0),gain:.75,radius:130});
    }
    if(inView({x:X.x,y:1.8,z:X.z},27,420)){signal(b,e.gate);stampDraw(b,e);}
    if(inView(e.state.clerk.pose,4,390)){humanDraw(b,e.state.clerk,camera,now);visiblePeople++;}
    if(inView(c,7,310)){
      M.draw(b,c,now,Math.hypot(camera[0]-c.x,camera[2]-c.z),floor);
      humanDraw(b,w.state.keeper,camera,now);
      cordDraw(b,c,w.state.lead);
      waterMarks(b,w);
      visibleAnimals++;visiblePeople++;
      if(c.immersion>.19&&c.speed>.10&&Math.hypot(camera[0]-c.x,camera[2]-c.z)<47)
        audio.push({id:CROC_ID+"-wash",kind:"water",x:c.x,y:B.water,z:c.z,gain:.32,radius:47,pitch:1.09});
    }
    return {audio:audio,visibleAnimals:visibleAnimals,visiblePeople:visiblePeople,events:[
      {id:ELEPHANT_ID,kind:"street-life",x:X.x,z:X.z,range:33,pose:[a.x,a.y,a.z],phase:e.phase,cycle:e.cycle,
        label:ELEPHANT_LABELS[e.phase],closed:e.gate.waiting,stopped:e.gate.stopped,reaching:a.reaching||0},
      {id:CROC_ID,kind:"street-life",x:c.x,z:c.z,pose:[c.x,c.y,c.z],phase:w.yielding?"yield":w.state.phase,cycle:w.cycle,
        label:CROC_LABELS[w.yielding?"yield":w.state.phase],immersion:c.immersion,prints:w.prints.length}
    ]};
  };
  return Object.freeze({Controller:Controller,WALKS:Sites.WALKS});
});
