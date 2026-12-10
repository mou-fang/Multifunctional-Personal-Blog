/* Foot traffic on the cape uses the same refuge paths as the player. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleTsunamiResidents=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";
  var ROSTER=[
    {name:"袁海",profile:1,style:{top:[.25,.52,.52],bottom:[.19,.25,.28]},fromFork:112,lane:-.94,pace:3.85,delay:.38},
    {name:"陆冬",profile:3,style:{top:[.60,.50,.32]},fromFork:104,lane:-.12,pace:3.72,delay:1.18},
    {name:"柳苇",profile:2,fromFork:84,lane:-.89,pace:3.10,delay:1.90},
    {name:"彭晴",profile:16,style:{top:[.47,.35,.54]},fromFork:76,lane:-.20,pace:2.88,delay:.74},
    {name:"彭小雨",profile:8,fromFork:75,lane:-.93,pace:2.82,delay:.88},
    {name:"郭姨",profile:7,style:{top:[.48,.40,.37]},fromFork:49,lane:-.26,pace:2.42,delay:.30},
    {name:"岑晴",profile:23,style:{top:[.70,.53,.24],bag:true},fromFork:39,lane:.92,pace:3.42,delay:1.52,high:true},
    {name:"包叔",profile:18,style:{top:[.38,.51,.61]},fromFork:38,lane:.53,pace:2.95,delay:.35,high:true},
    {name:"文恬",profile:20,style:{hat:"silver",top:[.44,.60,.51]},fromFork:35,lane:1.28,pace:3.36,delay:.95,high:true}
  ];
  var VEST={...Actors.PROFILES[6],top:[.81,.54,.19],bottom:[.18,.24,.29],hat:[.82,.79,.68]};
  var CHECKER={...Actors.PROFILES[15],top:[.56,.68,.69],bottom:[.23,.31,.34],reflective:true,hat:null};
  var ACTIVE=new Set(["warning","drawdown","impact","recede"]);
  var clamp=function(value){return Math.max(0,Math.min(1,value));};
  function mix(a,b,t){return a+(b-a)*t;}
  function smooth(a,b,t){var s=clamp((t-a)/(b-a));return s*s*(3-2*s);}
  function facing(a,b){return Math.atan2(b.x-a.x,b.z-a.z);}
  function turn(from,to){return Math.atan2(Math.sin(to-from),Math.cos(to-from));}
  function point(p){return {x:p[0],y:p[1],z:p[2]};}
  function range(p,camera){return Math.hypot(p.x-camera[0],p.y-camera[1],p.z-camera[2]);}
  function flatten(p,gap){return {...p,x:p.x+gap};}
  function copy(p){return {x:p.x,y:p.y,z:p.z};}
  function makePath(points){
    var slices=[],length=0;
    for(var i=1;i<points.length;i++){
      var a=points[i-1],b=points[i],span=Math.hypot(b.x-a.x,b.z-a.z);
      if(span<.002)continue;
      var slope=(b.y-a.y)/span;
      slices.push({a:a,b:b,span:span,at:length,yaw:facing(a,b),slope:slope,stair:Boolean(a.stair||b.stair)&&Math.abs(slope)>.20});
      length+=span;
    }
    return {points:points,slices:slices,length:length};
  }
  function locate(path,meters){
    var s=path.slices.find(function(slice){return meters<=slice.at+slice.span;})||path.slices.at(-1);
    if(!s){var p=path.points.at(-1);return {...p,yaw:0,slope:0,stair:false};}
    var t=clamp((meters-s.at)/s.span);
    return {x:mix(s.a.x,s.b.x,t),y:mix(s.a.y,s.b.y,t),z:mix(s.a.z,s.b.z,t),yaw:s.yaw,slope:s.slope,stair:s.stair};
  }
  function segmentTail(path,meters){
    return path.slices.filter(function(slice){return slice.at+slice.span>meters+.01;})
      .map(function(slice){return slice.b;});
  }
  function grounded(p,sampleGround){
    var floor=sampleGround?.(p.x,p.z,p.y+.53,1.1);
    if(Number.isFinite(floor)&&Math.abs(p.y-floor)<.40)return {...p,y:floor};
    return p;
  }
  function staffAt(spec,id,name,profile,job){
    return spec?{id:id,name:name,profile:profile,job:job,pose:{...point(spec),yaw:spec[3]||0}}:null;
  }
  function drawRadio(b,officer,localHand){
    var p=officer.pose;
    b.site(officer.id+"-radio",officer.name+"的手持电台",p.x,p.z,"防护设施值守电台",function(){
      var e=new Actors.Emitter(b,{...p,x:0,z:0},"");
      var radio=[.122,.16,.173],antenna=[.165,.199,.195],dial=[.42,.46,.43];
      var [x,y,z]=localHand;
      e.part("radio-body",[x+.017,y+.036,z],[.054,.109,.037],radio,{material:21,pitch:-.13});
      e.part("screen",[x+.016,y+.060,z+.019],[.029,.020,.006],[.44,.71,.45],{material:6,emission:.45});
      e.part("talk-button",[x+.047,y+.027,z],[.009,.037,.019],dial,{material:21});
      e.beam("aerial",[x+.002,y+.087,z],[x-.002,y+.17,z-.01],.010,antenna,{material:21});
    });
  }
  function drawStaff(b,staff,phase,time,camera){
    var p=staff.pose,distance=range(p,camera),alert=ACTIVE.has(phase),movingClock=time+staff.id.length*.5;
    var dress=staff.profile,pose={...p,name:staff.name},hand=null;
    if(alert&&staff.job==="entrance"){
      var raise=smooth(.0,.96,Math.sin(movingClock*1.45)*.5+.5),s=dress.height/1.77;
      hand=[.215*s,(1.22+.18*raise)*s,(.24+.23*raise)*s];
      pose.handTargets=[[(-.24-.24*raise)*s,(.94+.42*raise)*s,(.20+.28*raise)*s],hand];
      pose.lookYaw=-.20+Math.sin(movingClock)*.20;
    }else if(staff.job==="room"){
      if(alert){
        var s=dress.height/1.77;
        hand=[.202*s,1.38*s,.29*s];
        pose.handTargets=[null,hand];pose.lookPitch=.13;
      }else if(phase==="clear")pose.lookYaw=Math.sin(time*.75)*.32;
    }else if(alert&&staff.job==="tower"){
      var raise=(Math.sin(movingClock*.83)+1)*.5,s=dress.height/1.77;
      pose.handTargets=[[-.22*s,(1.03+.28*raise)*s,.29*s],null];
      pose.lookYaw=Math.sin(movingClock*.6)*.36;
    }
    Actors.drawPerson(b,staff.id,pose,dress,"wait",time,0,distance,0);
    if(hand&&distance<42)drawRadio(b,staff,hand);
  }
  function create(site){
    var layout=site.residents;
    if(!layout)throw new Error("望潮岬撤离路线缺少坡道或避难终点");
    var approach=makePath(layout.approach.map(point));
    var shelter=layout.shelter.map(point);
    var high=layout.high.map(function(p,index){
      var previous=layout.high[index-1];
      var incline=previous?Math.abs(p[1]-previous[1])/Math.max(.2,Math.hypot(p[0]-previous[0],p[2]-previous[2])):0;
      return {...point(p),stair:p[3]===true||incline>.26};
    });
    var crew=[
      staffAt(layout.entranceStaff,"surge-entrance-warden","谭望",VEST,"entrance"),
      staffAt(layout.roomStaff,"surge-room-warden","周桥",CHECKER,"room"),
      staffAt(layout.towerStaff,"surge-tower-warden","唐观",VEST,"tower")
    ].filter(Boolean);
    var people=ROSTER.map(function(spec,index){
      var scale=Math.min(1,approach.length/118);
      var center=Math.max(2,approach.length-spec.fromFork*scale),start=flatten(locate(approach,center),spec.lane);
      return {spec:spec,id:"surge-cape-resident-"+index,profile:{...Actors.PROFILES[spec.profile],...spec.style},
        index:index,center:center,yaw:start.yaw,pose:start,meters:center,speed:0,cycles:0,travel:0,
        delay:0,mode:"idle",outward:null,route:null,waitHeading:start.yaw,resumed:-Infinity};
    });
    var previous="idle",departed=0,now=0,phaseStart=0;

    function idlePose(person,time,ground){
      var spec=person.spec,pace=.215+person.index%3*.021,amplitude=person.index===0?2.4:3.0;
      var angle=time*pace+.91*person.index;
      var arrival=Math.exp(-Math.max(0,time-person.resumed)*.28);
      var offset=Number.isFinite(person.resumed)?amplitude*Math.sin(person.resumed*pace+.91*person.index)*arrival:0;
      person.meters=person.center+amplitude*Math.sin(angle)-offset;
      var p=grounded(flatten(locate(approach,person.meters),spec.lane),ground);
      person.speed=Math.abs(amplitude*pace*Math.cos(angle));
      var yaw=p.yaw+(Math.cos(angle)<0?Math.PI:0);
      person.yaw+=turn(person.yaw,yaw)*.12;person.pose=p;
    }
    function branchFor(person){
      var spec=person.spec,branch=(spec.high?high:shelter).slice();
      var slots=spec.high?layout.highSlots:layout.shelterSlots;
      var offset=spec.high?person.index-6:person.index;
      if(slots?.[offset]){
        var end=point(slots[offset]);
        if(!spec.high){
          // Turn east in the clear aisle on the near side of the waiting slots.
          branch.pop();
          var aisle=branch.at(-1),z=aisle.z-.60;
          branch.push({x:aisle.x+.58,y:aisle.y,z:z},{x:end.x,y:end.y,z:z});
        }
        branch.push(end);
      }
      return branch;
    }
    function beginEvacuation(time){
      departed=0;
      for(var person of people){
        var spec=person.spec;
        var base,branch;
        if(person.mode==="idle"){
          base=segmentTail(approach,person.meters);
          base=base.map(function(p,index){return flatten(p,index===base.length-1?spec.lane*.24:spec.lane);});
          branch=branchFor(person);
        }else{
          base=person.mode==="return"?
            person.route.slices.filter(function(s){return s.at<person.meters;}).map(function(s){return s.a;}).reverse():
            segmentTail(person.route,person.meters);
          branch=[];
        }
        var outbound=[copy(person.pose),...base,...branch];
        person.outward=outbound;person.route=makePath(outbound);person.meters=0;
        person.mode="alert";person.delay=time+spec.delay;
      }
    }
    function beginReturn(person,time){
      var tail=segmentTail(person.route,person.meters);
      var arrived=tail.length===0;
      var reversed=arrived?person.outward.slice(0,-1).reverse():
        person.route.slices.filter(function(s){return s.at<person.meters;}).map(function(s){return s.a;}).reverse();
      var reference=flatten(locate(approach,person.center),person.spec.lane);
      person.route=makePath([copy(person.pose),...reversed,reference]);
      person.meters=0;person.mode="return";person.delay=time;
    }
    function neighbor(person,next){
      return people.some(function(other){
        if(person===other||other.mode!=="evacuate"&&other.mode!=="return"&&other.mode!=="hold")return false;
        var p=other.pose;
        if(Math.abs(next.y-p.y)>.85)return false;
        var eventual=Math.hypot(next.x-p.x,next.z-p.z);
        var current=Math.hypot(person.pose.x-p.x,person.pose.z-p.z);
        var space=person.profile.child||other.profile.child ? .40 : .57;
        return eventual<space&&eventual<current-.0005;
      });
    }
    function move(person,dt,ground){
      var meters=person.meters,path=person.route,remaining=path.length-meters;
      var level=locate(path,Math.min(path.length,meters+.46));
      var base=person.mode==="return"?(person.profile.elder?1.20:1.50):person.spec.pace;
      var brisk=Math.min(base,Math.sqrt(Math.max(0,remaining*6.5))+.09);
      var limit=level.stair?Math.min(brisk,person.mode==="return"?1.22:2.42):brisk/(1+Math.max(0,level.slope)*.72);
      person.speed=mix(person.speed,limit,1-Math.exp(-dt*9.2));
      var step=Math.min(remaining,person.speed*dt),next=grounded(locate(path,meters+step),ground);
      if(neighbor(person,next)){person.speed*=.46;return false;}
      if(step>0){
        person.meters+=step;person.travel+=step;
        person.cycles+=step/Actors.stride(person.speed>2.0?"run":"walk",person.profile);
        // Head and shoulders anticipate a turn before the feet cross it.
        var view=locate(path,Math.min(path.length,person.meters+.37));
        person.yaw+=turn(person.yaw,view.yaw)*(1-Math.exp(-dt*11));
        person.pose=next;
      }
      if(path.length-person.meters<.008){person.speed=0;return true;}
      return false;
    }
    function update(dt,time,state,ground){
      var phase=state?.phase||"idle";
      now=time;
      if(phase!==previous){
        if(phase==="warning"&&!ACTIVE.has(previous))beginEvacuation(time);
        if(phase==="clear"||phase==="idle"&&ACTIVE.has(previous))departed=time;
        phaseStart=time;
        previous=phase;
      }
      for(var person of people){
        if(person.mode==="idle"){
          var old=person.pose;idlePose(person,time,ground);
          var step=Math.hypot(person.pose.x-old.x,person.pose.z-old.z);
          if(dt>0&&step<2)person.cycles+=step/Actors.stride("walk",person.profile);
          continue;
        }
        if(person.mode==="alert"){
          var look=grounded(locate(person.route,0),ground).yaw;
          person.yaw+=turn(person.yaw,look)*Math.min(1,dt*7);
          person.speed*=Math.exp(-dt*7);
          if(time>=person.delay)person.mode="evacuate";
        }
        if(person.mode==="hold"&&(phase==="clear"||phase==="idle")&&time>=departed+.7+person.index*.82)
          beginReturn(person,time);
        if(person.mode==="evacuate"&&(phase==="clear"||phase==="idle")&&time>=departed+3.5+person.index*.33)
          beginReturn(person,time);
        if(person.mode==="evacuate"||person.mode==="return"){
          if(move(person,dt,ground)){
            if(person.mode==="return"){
              person.mode="idle";
              person.resumed=time;
            }else{
              person.mode="hold";
              person.waitHeading=person.spec.high?Math.PI+person.index*.18:.7+person.index*.54;
            }
          }
        }else if(person.mode==="hold"){
          var yaw=person.waitHeading+Math.sin(time*.67+person.index)*.20;
          person.yaw+=turn(person.yaw,yaw)*(1-Math.exp(-dt*4.2));
        }
      }
    }
    function draw(b,state,camera,inView,time){
      var phase=state?.phase||"idle",visiblePeople=0,evacuating=0,sheltered=0,highCount=0,audio=[],events=[];
      for(var person of people){
        if(person.mode==="alert"||person.mode==="evacuate")evacuating++;
        if(person.mode==="hold"){
          if(person.spec.high)highCount++;
          else sheltered++;
        }
        var distance=range(person.pose,camera);
        if(!inView(person.pose,2.8,265))continue;
        var move=person.mode==="evacuate"||person.mode==="return"||person.mode==="idle";
        var checked=person.mode==="hold"&&person.index%3===1&&Math.sin(time*.81+person.index)>.32;
        var pose={...person.pose,yaw:person.yaw,name:person.spec.name,gaitCycles:person.cycles};
        if(person.mode==="alert")pose.lookYaw=Math.sin(time*4.4+person.index)*.47;
        if(person.mode==="hold"){
          pose.lookYaw=Math.sin(time*.56+person.index)*.22;
          pose.lookPitch=checked?.22:Math.sin(time*.73+person.index)*.072;
        }
        var animation=checked?"phone":person.speed>2?"run":move&&person.speed>.09?"walk":"wait";
        Actors.drawPerson(b,person.id,pose,person.profile,animation,time,person.speed,distance,person.travel);
        visiblePeople++;
        if(distance<16&&person.speed>.85&&(animation==="run"||animation==="walk"))audio.push({
          id:person.id+"-steps",kind:"footsteps",x:pose.x,y:pose.y+.29,z:pose.z,
          gain:animation==="run"?.28:.17,pitch:.79+person.speed*.11,radius:14,oneShot:true,event:Math.floor(person.cycles*2)
        });
      }
      for(var staff of crew){
        var p=staff.pose;
        if(inView(p,3,160)){drawStaff(b,staff,phase,time,camera);visiblePeople++;}
        var beat=(now-phaseStart+staff.id.length*.154)%7.8;
        if(ACTIVE.has(phase)&&staff.job!=="tower"&&range(p,camera)<17&&beat<.17)audio.push({
          id:staff.id+"-radio-check",kind:"radio",x:p.x,y:p.y+1.36,z:p.z,gain:.25,pitch:.9,radius:12,oneShot:true,
          event:(state?.cycle||0)*1000+Math.floor((now-phaseStart+staff.id.length*.154)/7.8)
        });
      }
      if(phase!=="idle"){
        var anchor=approach.points[0];
        events.push({id:"surge-cape-residents",kind:"surge-residents",phase:phase,
          x:anchor.x,y:anchor.y,z:anchor.z,evacuating:evacuating,sheltered:sheltered,high:highCount});
      }
      return {audio:audio,events:events,visiblePeople:visiblePeople,people:people.length+crew.length};
    }
    return Object.freeze({update:update,draw:draw});
  }
  return Object.freeze({create:create});
});
