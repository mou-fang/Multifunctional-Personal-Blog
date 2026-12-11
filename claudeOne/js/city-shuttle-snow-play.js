/* A friendly, self-contained snowball game on surveyed public ground. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleSnowPlay=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors){
  "use strict";
  var PACK_SECONDS=.72,GRAVITY=8.2,LAUNCH_SPEED=11.4,MAX_AIR_TIME=1.85;
  var SNOW=[.84,.918,.958],CRUST=[.682,.788,.857],RIM=[.928,.964,.989];
  var MITTEN=[.226,.268,.330],CUFF=[.168,.232,.308],WHITE=[.901,.916,.942],RED=[.652,.176,.146];
  var PROP={material:45,solid:false},FABRIC={material:13,solid:false};
  var RIGHT=[.29,1.102,.416],LEFT=[-.27,1.076,.382];
  var WINTER_TOPS=[[.306,.396,.543],[.639,.337,.177],[.367,.469,.400]];
  var WINTER_CAPS=[[.520,.616,.716],[.461,.250,.176],[.208,.337,.313]];

  function clamp(value){return Math.min(1,Math.max(0,value));}
  function ease(value){var t=clamp(value);return t*t*(3-2*t);}
  function mix(a,b,t){return a+(b-a)*t;}
  function blend(a,b,t){return a.map(function(value,i){return mix(value,b[i],t);});}
  function angleDelta(a,b){return Math.atan2(Math.sin(b-a),Math.cos(b-a));}
  function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);}
  function bearing(a,b){return Math.atan2(b.x-a.x,b.z-a.z);}
  function coordinates(p){return [p.x,p.y,p.z];}
  function point(p){return {x:p[0],y:p[1],z:p[2]};}
  function localPoint(pose,offset){
    var s=Math.sin(pose.yaw),c=Math.cos(pose.yaw),[x,y,z]=offset;
    return [pose.x+x*c+z*s,pose.y+y,pose.z-x*s+z*c];
  }
  function noise(id,slot){
    var n=Math.sin(id*92.173+slot*71.289)*43758.5453;
    return n-Math.floor(n);
  }
  function covered(climate){
    return (climate?.snowCover||0)>.085&&(climate.snow==null||climate.snow>.025);
  }
  function cameraBasis(camera){
    var yaw=camera[3]||0,pitch=camera[4]||0,s=Math.sin(yaw),c=Math.cos(yaw),p=Math.sin(pitch),q=Math.cos(pitch);
    return {front:[s*q,p,-c*q],right:[c,0,s],up:[-s*p,q,c*p]};
  }
  function screenPoint(camera,basis,u,v,depth){
    return [0,1,2].map(function(i){return camera[i]+basis.front[i]*depth+basis.right[i]*u+basis.up[i]*v;});
  }
  function center(person){return [person.x,person.y+1.11,person.z];}
  function hitsSegment(a,b,target,radius){
    var dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],length=dx*dx+dy*dy+dz*dz;
    var t=length?clamp(((target[0]-a[0])*dx+(target[1]-a[1])*dy+(target[2]-a[2])*dz)/length):0;
    return Math.hypot(a[0]+dx*t-target[0],a[1]+dy*t-target[1],a[2]+dz*t-target[2])<=radius?t:null;
  }
  function launched(at,velocity,owner,floor,id){
    return {id:id,at:at,position:at,velocity:velocity,owner:owner,floor:floor,age:0};
  }
  function arc(ball,age){
    return [ball.at[0]+ball.velocity[0]*age,ball.at[1]+ball.velocity[1]*age-GRAVITY*age*age*.5,
      ball.at[2]+ball.velocity[2]*age];
  }
  function guided(at,target){
    var d=Math.max(.32,Math.min(1.2,Math.hypot(target[0]-at[0],target[2]-at[2])/LAUNCH_SPEED));
    return [(target[0]-at[0])/d,(target[1]-at[1])/d+GRAVITY*d*.5,(target[2]-at[2])/d];
  }
  function snowball(b,id,p,r){
    b.ball(id,p[0],p[1],p[2],r*.99,r*.96,r*1.035,SNOW,PROP);
    b.ball(id+"-cap",p[0]+r*.44,p[1]+r*.59,p[2]+r*.14,r*.38,r*.35,r*.37,RIM,PROP);
    b.ball(id+"-packed-side",p[0]-r*.58,p[1]-r*.14,p[2]+r*.28,r*.36,r*.43,r*.34,SNOW,PROP);
  }
  function santaProfile(profile){
    return {...profile,top:RED,hat:null,hair:[.72,.73,.74]};
  }
  function festive(b,person,pose,profile){
    b.site("winter-costume-"+person.id,"红帽雪地来客",pose.x,pose.z,"红绒帽、白边和袖口随街坊动作一起移动。",function(){
      var e=new Actors.Emitter(b,pose,""),s=profile.height/1.77;
      var lower=pose.crouch*.55||0,hatY=(1.77-lower)*s;
      e.part("fleece-collar",[0,(1.406-lower)*s,.078],[.287,.073,.142],WHITE,{...FABRIC,shape:2});
      e.ball("hat-band",[0,hatY-.022,.01],[.152*s,.064*s,.136*s],WHITE,FABRIC);
      e.ball("rose-velvet",[.013,hatY+.054,-.025],[.133*s,.106*s,.125*s],RED,FABRIC);
      e.beam("fold",[.019,hatY+.098,-.041],[.117,hatY+.156,-.082],.107*s,RED,FABRIC);
      e.ball("pom",[.146,hatY+.16,-.098],[.052,.049,.053],WHITE,FABRIC);
      e.ball("beard",[.005,(1.532-lower)*s,.119*s],[.114*s,.091*s,.072*s],WHITE,FABRIC);
      e.ball("beard-tip",[.011,(1.470-lower)*s,.133*s],[.067*s,.077*s,.052*s],WHITE,FABRIC);
    });
  }
  function actorGesture(actor,now){
    var pose={...actor.pose};
    if(actor.windup){
      var t=clamp((now-actor.windup.started)/.80);
      var dip=t<.36?Math.sin(t/.36*Math.PI)*.57:0;
      pose.crouch=dip;
      pose.handTargets=t<.36?
        [blend(LEFT,[-.119,.53,.405],dip),blend(RIGHT,[.101,.53,.434],dip)]:
        [LEFT,blend([.28,1.39,-.04],[.22,1.23,.56],ease((t-.48)/.52))];
    }else if(now-actor.lastHit<.55){
      var surprise=Math.sin(clamp((now-actor.lastHit)/.55)*Math.PI);
      pose.handTargets=[blend(LEFT,[-.416,1.325,.28],surprise),blend(RIGHT,[.410,1.359,.29],surprise)];
      pose.crouch=surprise*.105;
    }else if(actor.joined){
      pose.handTargets=[LEFT,RIGHT];
    }
    return pose;
  }

  function create(site){
    var roster=site.participants.map(function(spec,index){
      var ordinary=typeof spec.profile==="object"?spec.profile:Actors.PROFILES[spec.profile??[16,21,6][index%3]];
      var initialYaw=spec.yaw??bearing(spec,site);
      return {id:spec.id,name:spec.name,pose:{x:spec.x,y:spec.y,z:spec.z,
        yaw:initialYaw,name:spec.name},ordinary:ordinary,initialYaw:initialYaw,
        profile:{...ordinary,top:WINTER_TOPS[index%3],hat:WINTER_CAPS[index%3],sleeves:true,longHair:false,bag:false},index:index,
        joined:false,nextAt:Infinity,lastHit:-5,windup:null};
    });
    var state={time:0,season:false,held:false,packing:0,scoop:null,balls:[],bursts:[],sounds:[],
      last:"",noticeUntil:0,nextId:0,festive:false,casts:0,hits:0,playerHits:0,releasedAt:-1};

    function drop(){
      state.held=false;state.packing=0;state.scoop=null;state.releasedAt=state.time-1;
    }
    function reset(){
      state.season=false;drop();state.balls.length=0;
      state.bursts.length=0;state.sounds.length=0;state.last="";state.noticeUntil=0;
      state.festive=false;state.casts=0;state.hits=0;state.playerHits=0;
      for(var actor of roster){
        actor.joined=false;actor.windup=null;actor.nextAt=Infinity;actor.lastHit=-5;
        actor.pose.yaw=actor.initialYaw;
      }
    }
    function notice(text,seconds){
      state.last=text;
      state.noticeUntil=state.time+seconds;
    }
    function sound(kind,p,gain,pitch,id){
      var source={id:site.id+"-snow-"+kind,kind:kind,x:p[0],y:p[1],z:p[2],
        gain:gain,pitch:pitch,radius:17,oneShot:true,event:id,expires:state.time+.15};
      var current=state.sounds.findIndex(function(item){return item.kind===kind;});
      if(current<0)state.sounds.push(source);
      else state.sounds[current]=source;
    }
    function burst(at,number,struck){
      state.bursts.push({id:number,at:at,time:state.time,struck:struck});
      sound("paper-rustle",at,struck?.50:.36,struck?.70:.83,number);
    }
    function aimAt(player,camera,hooks){
      if(!camera||distance(player,site)>site.radius)return null;
      var f=cameraBasis(camera).front,match=null,best=Infinity;
      for(var actor of roster){
        if(distance(player,actor.pose)>14)continue;
        var p=center(actor.pose),shift=p.map(function(v,i){return v-camera[i];});
        var reach=shift[0]*f[0]+shift[1]*f[1]+shift[2]*f[2];
        if(reach<.6||reach>=best)continue;
        var off=Math.hypot(shift[0]-f[0]*reach,shift[1]-f[1]*reach,shift[2]-f[2]*reach);
        if(off>.68||hooks?.blocked?.(camera.slice(0,3),p))continue;
        match=actor;best=reach;
      }
      return match;
    }
    function canPack(player,climate){
      return !!player&&covered(climate)&&climate.exposure!==0&&
        !state.held&&!state.packing&&!player.traversal&&!player.carry;
    }
    function action(key,player,camera,climate,hooks){
      if(key==="pack"&&canPack(player,climate)){
        state.packing=PACK_SECONDS;
        state.scoop=[player.x,player.y+.044,player.z];
        return true;
      }
      if(key!=="throw"||!player||!camera||!state.held||!covered(climate)||player.traversal||player.carry)return false;
      var basis=cameraBasis(camera),forward=basis.front,right=basis.right;
      var from=[player.x+forward[0]*.55+right[0]*.22,player.y+1.34,player.z+forward[2]*.55+right[2]*.22];
      var target=aimAt(player,camera,hooks),goal=target&&center(target.pose);
      var velocity=goal?guided(from,goal):[forward[0]*LAUNCH_SPEED,forward[1]*LAUNCH_SPEED+1.12,forward[2]*LAUNCH_SPEED];
      state.held=false;
      state.casts++;
      state.releasedAt=state.time;
      var id=++state.nextId;
      state.balls.push(launched(from,velocity,"player",player.y,id));
      sound("swing",from,.44,1.15,id);
      return true;
    }
    function react(actor){
      var first=!actor.joined;
      actor.lastHit=state.time;
      if(!first)return;
      actor.joined=true;
      actor.nextAt=state.time+.49+actor.index*.14;
      notice(actor.name+"笑了，也开始搓雪球",3.7);
    }
    function throwTarget(actor,player,hooks){
      var start=center(actor.pose),preferred=roster.filter(function(other){return other!==actor;});
      preferred.sort(function(a,b){return Number(a.joined)-Number(b.joined)||distance(a.pose,actor.pose)-distance(b.pose,actor.pose);});
      for(var candidate of preferred){
        if(candidate.joined)break;
        if(!hooks?.blocked?.(start,center(candidate.pose)))return candidate.pose;
      }
      if(player&&distance(player,actor.pose)<10&&(actor.index+Math.floor(state.time/2.04))%3===0&&
        !hooks?.blocked?.(start,center(player)))return player;
      return preferred.find(function(candidate){return !hooks?.blocked?.(start,center(candidate.pose));})?.pose||null;
    }
    function advancePeople(dt,player,hooks){
      for(var actor of roster){
        if(!actor.joined)continue;
        if(actor.windup){
          var windup=actor.windup,angle=bearing(actor.pose,windup.to);
          actor.pose.yaw+=angleDelta(actor.pose.yaw,angle)*Math.min(1,dt*8.5);
          if(state.time-windup.started<.80)continue;
          var at=localPoint(actor.pose,[.22,1.23,.56]);
          if(!hooks?.blocked?.(at,windup.goal)){
            state.balls.push(launched(at,guided(at,windup.goal),actor.id,actor.pose.y,++state.nextId));
            sound("swing",at,.34,1.16,state.nextId);
          }
          actor.windup=null;
          actor.nextAt=state.time+2.45+actor.index*.63;
        }else if(state.time>=actor.nextAt){
          var to=throwTarget(actor,player,hooks);
          if(to)actor.windup={to:to,goal:center(to),started:state.time};
          else actor.nextAt=state.time+.80;
        }
      }
    }
    function advanceBalls(dt,player,hooks){
      state.balls=state.balls.filter(function(ball){
        var from=ball.position,to=arc(ball,ball.age+dt);
        var ground=hooks?.ground?.(to[0],to[2],Math.max(from[1],to[1])+.14)??ball.floor;
        var blocked=hooks?.blocked?.(from,to),landed=Number.isFinite(ground)&&ground+.072>=to[1]&&to[1]<from[1];
        if(blocked||landed||ball.age+dt>=MAX_AIR_TIME){
          if(blocked||landed)burst(landed?[to[0],ground+.083,to[2]]:from,ball.id,false);
          if(ball.owner==="player")notice("雪球落下了，再搓一颗",2.5);
          return false;
        }
        var hit=null,earliest=Infinity;
        for(var actor of roster){
          if(actor.id===ball.owner)continue;
          var at=hitsSegment(from,to,center(actor.pose),.48);
          if(at!==null&&at<earliest){hit=actor;earliest=at;}
        }
        if(ball.owner!=="player"&&player&&distance(player,site)<=site.radius){
          var touched=hitsSegment(from,to,center(player),.40);
          if(touched!==null&&touched<earliest){
            burst(blend(from,to,touched),ball.id,true);
            state.playerHits++;
            notice("雪球扑散在身前",2.1);
            return false;
          }
        }
        if(hit){
          react(hit);
          if(ball.owner==="player")state.hits++;
          burst(blend(from,to,earliest),ball.id,true);
          return false;
        }
        ball.position=to;
        ball.age+=dt;
        return true;
      });
    }
    function tick(dt,player,camera,climate,hooks){
      var winter=covered(climate);
      if(!winter){
        if(state.season||state.held||state.packing)reset();
        return;
      }
      if(!state.season){
        state.season=true;
        state.festive=(climate.snow||0)>.75;
      }
      if(!(dt>0))return;
      state.time+=dt;
      if(!player||player.traversal||player.carry)drop();
      if(state.packing){
        if(climate.exposure===0||distance(player,point(state.scoop))>1.05){
          state.packing=0;state.scoop=null;
        }else{
          state.packing=Math.max(0,state.packing-dt);
          if(!state.packing){
            state.held=true;
            burst(state.scoop,++state.nextId,false);
            state.scoop=null;
          }
        }
      }
      advanceBalls(dt,player,hooks);
      advancePeople(dt,player,hooks);
      state.bursts=state.bursts.filter(function(effect){return state.time-effect.time<.61;});
      state.sounds=state.sounds.filter(function(item){return item.expires>=state.time;});
    }
    function view(player,climate,camera){
      var participants=roster.length,joined=roster.filter(function(actor){return actor.joined;}).length;
      var packing=state.packing>0,held=state.held&&covered(climate);
      var canThrow=held&&!!player&&!player.traversal&&!player.carry;
      var status=state.noticeUntil>state.time?state.last:participants>0&&joined===participants?"街坊们开始互相抛雪球":joined?
        "雪球接力已经开始":packing?"从地上拢一把雪":held?"手里有一颗雪球":"";
      return {canPack:canPack(player,climate),canThrow:canThrow,packing:packing,
        progress:packing?1-state.packing/PACK_SECONDS:0,held:held,status:status,
        participants:participants,joined:joined,aimedAt:canThrow?aimAt(player,camera)?.name??null:null,
        throws:state.casts,hits:state.hits,received:state.playerHits};
    }
    function playerRig(pose){
      if(state.packing){
        var t=1-state.packing/PACK_SECONDS,dip=Math.sin(t*Math.PI);
        return {...pose,crouch:Math.max(pose.crouch||0,.79*dip),
          handTargets:[blend(LEFT,[-.105,.42,.458],dip),blend(RIGHT,[.116,.43,.47],dip)]};
      }
      if(state.held)return {...pose,handTargets:[LEFT,RIGHT]};
      var release=1-clamp((state.time-state.releasedAt)/.32);
      if(release)return {...pose,handTargets:[LEFT,blend(RIGHT,[.203,1.28,.639],ease(release))]};
      return pose;
    }
    function draw(b,options){
      var {camera,inView,time,player,firstPerson}=options;
      var count=0,near=distance(point(camera),site)<105;
      if(near){
        for(var actor of roster){
          var place=actorGesture(actor,state.time),range=distance(place,point(camera));
          if(!inView(place,1.9,102))continue;
          var santa=state.season&&state.festive&&actor.index===2;
          var profile=santa?santaProfile(actor.profile):state.season?actor.profile:actor.ordinary;
          Actors.drawPerson(b,actor.id,place,profile,"wait",time,0,range,0);
          if(santa)festive(b,actor,place,profile);
          if(actor.windup&&state.time-actor.windup.started>=.29){
            b.site("snow-packing-"+actor.id,"街坊手中的雪球",0,0,"街坊把刚搓好的雪举了起来。",function(){
              var wrist=place.handTargets?.[1]||RIGHT;
              snowball(b,"snowball",localPoint(place,[wrist[0]+.031,wrist[1]+.05,wrist[2]+.018]),.091);
            });
          }
          count++;
        }
      }
      var release=1-clamp((state.time-state.releasedAt)/.26);
      var shaping=state.packing&&state.packing<.36&&firstPerson;
      if(player&&(state.held||firstPerson&&(shaping||release))){
        b.site("snowball-in-hand","手中的雪球",0,0,"保持在当前视角可见的白色雪球。",function(){
          var hand;
          if(firstPerson){
            var basis=cameraBasis(camera);
            var forming=shaping?ease(1-state.packing/.36):1;
            var u=.32-.105*(shaping?1-forming:release),v=-.278-(shaping?.24*(1-forming):0)+release*.116;
            var depth=.735+release*.198;
            hand=screenPoint(camera,basis,u,v,depth);
            var below=screenPoint(camera,basis,.43,-.44,.708);
            var grip=screenPoint(camera,basis,u,v-.074,depth-.01);
            b.beam("jacket-cuff",below,grip,.106,CUFF,FABRIC);
            b.ball("mitten",grip[0],grip[1],grip[2],.084,.062,.085,MITTEN,FABRIC);
            if(shaping){
              var left=screenPoint(camera,basis,u-.13,v-.024,depth+.01);
              var sleeve=screenPoint(camera,basis,-.033,-.615,.728);
              b.beam("packing-left-cuff",sleeve,left,.098,CUFF,FABRIC);
              b.ball("packing-left-mitten",left[0],left[1],left[2],.081,.062,.080,MITTEN,FABRIC);
              snowball(b,"forming-snow",hand,.070+.033*forming);
            }
          }else{
            var yaw=Math.PI-(player.bodyYaw??player.yaw??0);
            hand=localPoint({...player,yaw},[RIGHT[0]+.032,RIGHT[1]+.054,RIGHT[2]+.014]);
          }
          if(state.held)snowball(b,"packed-snow",hand,.103);
        });
      }
      if(state.season&&(state.balls.length||state.bursts.length||state.scoop)){
        b.site("snowball-play-geometry","雪球与飞雪",0,0,"雪球散成轻雪后落地。",function(){
          for(var ball of state.balls){
            if(inView(point(ball.position),.2,75))snowball(b,"toss-"+ball.id,ball.position,.086);
          }
          for(var effect of state.bursts){
            if(!inView(point(effect.at),.7,65))continue;
            var age=state.time-effect.time,scatter=effect.struck?1.22:.83;
            for(var i=0;i<15;i++){
              var theta=noise(effect.id,i)*Math.PI*2,speed=(.31+noise(i,effect.id)*1.64)*scatter;
              var [x,y,z]=effect.at,scale=(.016+noise(effect.id,i+38)*.032)*(1-age/.67);
              x+=Math.cos(theta)*speed*age;z+=Math.sin(theta)*speed*age;
              y+=age*(.76+noise(effect.id,i+7)*2.08)-age*age*3.4;
              if(y<effect.at[1]-.28)continue;
              b.ball("powder-"+effect.id+"-"+i,x,y,z,scale,scale*.73,scale*.95,i%4?SNOW:RIM,PROP);
            }
          }
          if(state.scoop){
            b.ball("scoop-print",...state.scoop,.22,.026,.17,CRUST,PROP);
          }
        });
      }
      var joined=roster.filter(function(actor){return actor.joined;}).length;
      var event=near&&state.season?{id:site.id+"-snow-play",kind:"street-life",x:site.x,y:site.y,z:site.z,range:20,
        phase:joined?"snowball-play":"snow-ready",joined:joined,participants:roster.length,
        label:joined?"街坊在雪地球场接力抛雪球":state.festive?"雪地球场 · 红帽来客找人抛雪球":"雪地球场 · 搓一颗松雪雪球"}:null;
      return {event:event,audio:state.sounds,visiblePeople:count};
    }
    return Object.freeze({action:action,tick:tick,view:view,draw:draw,playerRig:playerRig,drop:drop,reset:reset});
  }
  return Object.freeze({create:create,santaProfile:santaProfile,festive:festive});
});
