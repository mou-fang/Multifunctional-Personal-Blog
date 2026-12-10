/* A reserved playing slot on the same Shallow Bay course as the city golfers. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-course"):root.CityShuttleCourse,
    node?require("./city-shuttle-club"):root.CityShuttleClub,
    node?require("./city-shuttle-golf"):root.CityShuttleGolf);
  if(node)module.exports=api;
  if(root)root.CityShuttleGolfPlay=api;
})(typeof window!=="undefined"?window:globalThis,function(C,Club,Golf){
  "use strict";

  var COURSES=C.HOLES.concat(C.PRACTICE),WALK_ASIDE=1.8,CHARGE_SECONDS=1.38;
  var CLUBS=Object.freeze([
    Object.freeze({name:"7 号铁杆",speed:46,loft:.59,windup:1.62}),
    Object.freeze({name:"挖起杆",speed:26,loft:.77,windup:1.62}),
    Object.freeze({name:"推杆",speed:6.2,loft:0,windup:.63})
  ]);
  var LIES={"39/0":"长草","39/1":"球道","39/2":"果岭边","39/3":"果岭","39/4":"发球台","40/0":"沙坑"};
  var WHITE=[.96,.93,.81],GOLD=[.86,.67,.29],TEAL=[.26,.63,.49];

  function limit(value,min,max){return Math.max(min,Math.min(max,value));}
  function range(p,x,z){return p?Math.hypot(p.x-x,p.z-z):Infinity;}
  function nearCourse(p){return p&&p.x>=C.BOUNDS[0]-38&&p.x<=C.BOUNDS[1]+38&&p.z>=C.BOUNDS[2]-38&&p.z<=C.BOUNDS[3]+38;}
  function toward(x,z,toX,toZ){return Math.atan2(toZ-z,toX-x);}
  function horizontal(angle){return [Math.cos(angle),Math.sin(angle)];}
  function lieAt(ball){var turf=C.surfaceAt(ball[0],ball[2]).turf;return LIES[turf.material+"/"+turf.detail]||"长草";}
  function onTee(hole){
    var [x,z]=hole.tee||hole.start;
    return [x,C.heightAt(x,z)+C.BALL_RADIUS+(hole.tee ? .034 : 0),z];
  }
  function stationAt(player,filter){
    return Club.PLAY_STATIONS.find(function(site){
      var s=site.spawn;
      return (!filter||site.hole===filter)&&range(player,s.x,s.z)<1.85&&Math.abs(player.y-s.y)<.48;
    });
  }

  function address(ball,heading,hooks){
    var p=Golf.address(ball,horizontal(heading));
    var y=hooks.ground(p.x,p.z,p.y+.23,.55);
    if(!Number.isFinite(y)||Math.abs(y-p.y)>.09||!hooks.clear(p.x,y+.82,p.z,.28)||
      !hooks.clear(p.x,y+1.45,p.z,.26))return null;
    return {...p,y:y};
  }

  function create(){
    var slots=Object.create(null),round=null,serial=0;
    function slot(id,time){
      var entry=slots[id];
      if(!entry)return null;
      if(entry.end!==null&&time>=entry.end){
        entry.delay+=entry.end-entry.start;
        entry.start=null;entry.end=null;
      }
      if(entry.start===null)return {clock:time-entry.delay};
      var amount=limit(Math.min(time-entry.start,entry.end===null?WALK_ASIDE:entry.end-time)/WALK_ASIDE,0,1);
      return {clock:entry.start-entry.delay,reserved:true,aside:amount*amount*(3-2*amount),
        walking:amount>0&&amount<1?entry.end===null?1:-1:0,pace:amount};
    }
    function reserve(time){
      var id=round.hole.id,entry=slots[id]||(slots[id]={delay:0,start:null,end:null});
      entry.start=time;entry.end=null;round.phase="clear";round.slotTime=time;
    }
    function release(time){
      var entry=round&&slots[round.hole.id];
      if(entry?.start!=null&&entry.end===null)entry.end=time+WALK_ASIDE;
    }
    function queue(hole,card,whole){
      var ball=onTee(hole);
      round={hole:hole,phase:"queue",card:card,whole:whole,strokes:0,ball:ball,offTee:!!hole.tee,
        angle:toward(ball[0],ball[2],...hole.cup),club:hole.tee?0:2,power:0,charging:false,shot:null,notice:""};
      readGreen();
    }
    function readGreen(){
      var r=round;
      r.guide=null;
      if(r.club!==2||!["果岭","果岭边"].includes(lieAt(r.ball)))return;
      var [x,z]=r.hole.cup,distance=Math.hypot(x-r.ball[0],z-r.ball[2]);
      if(distance<.048||distance>12)return;
      var line;
      try{line=Golf.putt(r.ball,r.hole.cup);}catch(error){return;}
      var power=line.launchSpeed/CLUBS[2].speed;
      if(line.state!=="holed"||power<.055||power>1)return;
      r.angle=Math.atan2(line.aim[1],line.aim[0]);
      r.guide=power;
    }
    function end(time){release(time);round=null;}
    function locked(){return round?.phase==="aim"||round?.phase==="swing"||round?.phase==="collecting";}
    function stopCharge(){
      if(round){round.power=0;round.charging=false;}
    }
    function stand(){
      return round?.address&&{x:round.address.x,y:round.address.y,z:round.address.z,
        yaw:Math.atan2(Math.cos(round.angle),-Math.sin(round.angle)),pitch:-.20};
    }
    function walkAway(hooks){
      stopCharge();
      hooks.placePlayer(stand());
    }
    function resetView(time,spawn){
      if(round&&!nearCourse(spawn)){end(time);return;}
      if(round?.phase==="aim"){round.phase="ready";stopCharge();}
      else if(round?.phase==="swing")round.phase="flight";
      else if(round?.phase==="collecting")round.phase="collect";
    }

    function candidate(player,hooks){
      if(!player)return null;
      if(round?.phase==="aim")return {id:"golf-away",label:"放下球杆，离开击球站位"};
      if(!round||round.phase==="score"||round.phase==="next"){
        var station=stationAt(player,round?.phase==="next"?C.HOLES[1].id:null);
        if(station)return {id:station.hole,label:round?.phase==="next"?"准备第二洞 · 芦影":
          station.hole===C.PRACTICE.id?"借推杆上练习果岭":station.hole===C.HOLES[0].id?"借杆打两洞":"借杆打芦影一洞"};
      }
      if(round?.phase==="drop"&&range(player,round.ball[0],round.ball[2])<1.75&&Math.abs(player.y-round.ball[1])<.56)
        return {id:"golf-drop",label:"在上一杆的位置补球"};
      if(["ready","collect"].includes(round?.phase)&&range(player,round.ball[0],round.ball[2])<1.6&&Math.abs(player.y-round.ball[1])<.51){
        var p=address(round.ball,round.angle,hooks);
        if(p&&hooks.sight(player,[p.x,p.y,p.z]))return round.phase==="collect"?{id:"golf-collect",label:"从洞杯捡球"}:{id:"golf-address",label:"握杆瞄准"};
      }
      return null;
    }
    function enter(id,player,hooks,time){
      var option=candidate(player,hooks);
      if(!option||option.id!==id)return false;
      if(id==="golf-away"){walkAway(hooks);round.phase="ready";return true;}
      if(id==="golf-drop"){round.phase="ready";round.notice="已补球并计入罚杆";return true;}
      if(id==="golf-address"||id==="golf-collect"){
        round.address=address(round.ball,round.angle,hooks);
        if(!round.address||!hooks.placePlayer(stand()))return false;
        round.phase=id==="golf-collect"?"collecting":"aim";round.collectAt=time;round.notice="";return true;
      }
      var hole=COURSES.find(function(item){return item.id===id;});
      if(round?.phase==="next")queue(hole,round.card,true);
      else queue(hole,[],hole===C.HOLES[0]);
      return true;
    }

    function strike(time){
      if(!round?.charging||round.phase!=="aim")return false;
      var club=CLUBS[round.club],strength=round.power;
      var marker=round.guide,power=marker!==null&&Math.abs(strength-marker)<=.033?marker:Math.max(.055,strength);
      var track=Golf.hit(round.ball,round.angle,power,club,round.hole.cup);
      round.shot={track:track,origin:round.ball.slice(),strikeAt:time+club.windup,club:club,id:++serial,power:power,offTee:round.offTee};
      round.phase="swing";round.strokes++;stopCharge();
      return true;
    }
    function action(name,id,player,time,hooks){
      if(name==="activate")return enter(id,player,hooks,time);
      if(name==="cancel-power"){stopCharge();return true;}
      if(name==="finish"&&round&&!locked()&&!round.shot){end(time);return true;}
      if(round?.phase!=="aim")return false;
      if(name==="charge"){round.charging=true;return true;}
      if(name==="strike")return strike(time);
      if(name==="club"&&round.hole!==C.PRACTICE&&!round.charging){
        var oldHeading=round.angle;
        round.club=(round.club+1)%CLUBS.length;
        readGreen();
        var stance=address(round.ball,round.angle,hooks);
        if(stance)round.address=stance;
        else {round.angle=oldHeading;round.guide=null;}
        return true;
      }
      return false;
    }

    function settle(hooks){
      var r=round,s=r.shot,track=s.track,previous=s.origin;
      r.shot=null;r.tail=s;
      if(track.state==="holed"){
        r.ball=track.end;r.phase="collect";r.club=2;r.notice="";
        return;
      }
      r.ball=track.end;r.offTee=false;
      r.angle=toward(r.ball[0],r.ball[2],...r.hole.cup);
      // If the actual stance is obstructed, allow relief behind the shot rather than placing the golfer inside a prop.
      var offsets=[0,.23,-.23,.52,-.52,1.05,-1.05,Math.PI];
      var clearAngle=track.state==="rest"?offsets.find(function(angle){return address(r.ball,r.angle+angle,hooks);}):undefined;
      if(clearAngle===undefined){
        r.ball=previous;r.offTee=s.offTee;r.angle=toward(previous[0],previous[2],...r.hole.cup);
        r.strokes++;r.phase="drop";r.notice=track.state==="water"?"下水 · 罚一杆":track.state==="out"?"出界 · 罚一杆":"球位被挡住 · 罚一杆补球";
      }else{
        r.angle+=clearAngle;r.phase="ready";r.notice="";
      }
      var lie=lieAt(r.ball);
      r.club=r.hole===C.PRACTICE||lie==="果岭"||lie==="果岭边"?2:
        lie==="沙坑"||Math.hypot(r.ball[0]-r.hole.cup[0],r.ball[2]-r.hole.cup[1])<64?1:0;
      var safeAngle=r.angle;
      readGreen();
      if(!address(r.ball,r.angle,hooks)){r.angle=safeAngle;r.guide=null;}
    }

    function update(dt,turn,time,hooks,player){
      if(!round||!dt)return;
      var r=round;
      if(player&&!locked()&&!r.shot&&!nearCourse(player)){end(time);return;}
      if(r.tail&&time-r.tail.strikeAt>r.tail.track.duration+.75)r.tail=null;
      if(r.phase==="queue"){
        var schedule=slot(r.hole.id,time);
        if(schedule?.reserved)return;
        var demo=Golf.rounds().find(function(group){return group.hole===r.hole;});
        var phase=Golf.group(demo,schedule?.clock??time).phase;
        if(!["swing","carry","bounce","roll","putt","drop","holed","retrieve"].includes(phase))reserve(time);
      }else if(r.phase==="clear"&&time-r.slotTime>=WALK_ASIDE){
        r.phase="ready";
      }else if(r.phase==="aim"){
        if(r.charging)r.power=Math.min(1,r.power+dt/CHARGE_SECONDS);
        else if(turn){
          var rate=CLUBS[r.club].loft?.64:.178;
          var angle=r.angle+limit(turn,-1,1)*dt*rate,stance=address(r.ball,angle,hooks);
          if(stance){r.angle=angle;r.address=stance;}
        }
      }else if(r.phase==="collecting"&&time-r.collectAt>=2.15){
        walkAway(hooks);
        r.card.push({id:r.hole.id,name:r.hole.name,strokes:r.strokes,par:r.hole.tee?3:2});
        r.phase=r.whole&&r.hole===C.HOLES[0]?"next":"score";
        release(time);
      }
      if(r.shot){
        var elapsed=time-r.shot.strikeAt;
        if(r.phase==="swing"&&elapsed>=1.43){walkAway(hooks);r.phase="flight";}
        if(elapsed>=Math.max(1.46,r.shot.track.duration))settle(hooks);
      }
    }

    function playerPose(first,time,profile,sight){
      if(!locked())return null;
      var r=round,s=r.shot,club=CLUBS[r.club],dir=horizontal(r.angle);
      var animated=r.phase==="collecting"?Golf.retrieve(Golf.address(r.ball,dir),profile,r.ball,time-r.collectAt):
        Golf.stroke(s?s.origin:r.ball,dir,profile,s?time-s.strikeAt:-club.windup-.22,club.loft===0);
      var p=animated.pose,origin=s?s.origin:r.ball;
      var head=[p.x,p.y+(first?1.63:1.49),p.z],eye=head;
      var aim=[origin[0]+dir[0]*.58,origin[1]+.23,origin[2]+dir[1]*.58];
      if(!first){
        var behind=[p.x-dir[0]*3.85+dir[1]*1.29,p.y+2.56,p.z-dir[1]*3.85-dir[0]*1.29];
        var clear=sight(head,behind);
        eye=head.map(function(v,i){return v+(behind[i]-v)*clear;});
        aim=[origin[0]+dir[0]*2.35,origin[1]+.33,origin[2]+dir[1]*2.35];
      }
      var dx=aim[0]-eye[0],dz=aim[2]-eye[2],yaw=Math.atan2(dx,-dz),pitch=Math.atan2(aim[1]-eye[1],Math.hypot(dx,dz));
      return {state:[...eye,yaw,pitch,0,0,0],golfAction:animated,player:{x:p.x,y:p.y,z:p.z,yaw:yaw,
        bodyYaw:Math.PI-p.yaw,mode:"golf",speed:0,travel:0,showBody:!first}};
    }

    function ballAt(time){
      if(!round||["queue","clear","drop","next","score"].includes(round.phase))return null;
      if(!round.shot||time<round.shot.strikeAt)return round.ball;
      var p=Golf.sample(round.shot.track,time-round.shot.strikeAt);
      return [p.x,p.y,p.z];
    }
    function world(time,action){
      var reservations={};
      for(var id of Object.keys(slots))reservations[id]=slot(id,time);
      return {reservations:reservations,action:action,ball:action?.held||ballAt(time),angle:round?.angle,phase:round?.phase,
        club:round&&CLUBS[round.club],shot:round?.shot||round?.tail,time:time};
    }
    function hud(player,time,hooks){
      if(!round)return {near:candidate(player,hooks)};
      if(player&&!locked()&&!nearCourse(player))return {};
      var r=round,flag=r.hole.cup,marker,pos=ballAt(time)||r.ball;
      if(r.phase==="next")marker=Club.PLAY_STATIONS[1].spawn;
      else if(!["aim","swing","score","collecting"].includes(r.phase)){
        marker={x:pos[0],z:pos[2],name:r.phase==="drop"?"浅湾 · 补球点":r.phase==="collect"?"浅湾 · 洞杯":"浅湾 · 球的位置"};
      }
      var detail={
        queue:"等场上的球手打完这一杆",
        clear:"球手正在让开击球线",
        ready:r.notice||"走到球旁按 E，站定后再瞄准",
        aim:"A / D 瞄准"+(r.hole!==C.PRACTICE?" · Q 换杆":"")+" · 按住空格，松手击球",
        swing:"挥杆中",
        flight:"沿球道走向落点，等球停稳",
        drop:r.notice+" · 回上一杆位置按 E 补球",
        collect:"进洞 · 到旗杆旁按 E 捡球",
        collecting:"从洞杯取球",
        next:"沿池塘北边步道，到芦影发球台按 E",
        score:"成绩已记录，回借杆台可以再打一轮"
      };
      return {near:candidate(player,hooks),phase:r.phase,label:(r.hole.tee?(r.hole===C.HOLES[0]?"1 号洞 · ":"2 号洞 · "):"")+r.hole.name,
        club:CLUBS[r.club].name,lie:r.phase==="flight"?"球在移动":lieAt(r.ball),strokes:r.strokes,par:r.hole.tee?3:2,power:r.power,charging:r.charging,
        aiming:r.phase==="aim",locked:locked(),detail:detail[r.phase],marker:marker,distance:Math.hypot(pos[0]-flag[0],pos[2]-flag[1]),
        card:r.card.slice(),strikePower:r.shot?.power,guide:r.guide};
    }
    return Object.freeze({action:action,update:update,locked:locked,world:world,hud:hud,playerPose:playerPose,resetView:resetView});
  }

  function draw(b,camera,state,profile,first){
    if(!state)return [];
    var ball=state.ball,action=state.action,audio=[],shot=state.shot;
    if(action){
      Golf.drawClub(b,"player-golf",action.pose,action.club);
      if(first)Golf.drawGrip(b,action.pose,action.club,profile);
    }
    if(ball&&Math.hypot(ball[0]-camera[0],ball[1]-camera[1],ball[2]-camera[2])<205){
      Golf.drawBall(b,"player-golf-ball",ball,WHITE);
      if(state.phase==="aim"){
        var [dx,dz]=horizontal(state.angle);
        b.site("player-golf-aim","击球瞄准线",ball[0],ball[2],"沿球道坡面标出当前击球方向。",function(){
          for(var i=0;i<10;i++){
            var d=.14+i*.22,x=dx*d,z=dz*d,y=C.heightAt(ball[0]+x,ball[2]+z);
            b.ball("shot-aim-"+i,x,y+.028,z,.029,.020,.029,i%3===2?WHITE:GOLD,{material:6,emission:.52,solid:false});
          }
        });
      }else if(state.phase==="ready"){
        var [x,y,z]=ball;
        b.site("player-golf-beacon","球位标记",x,z,"给正在找球的球手标出落点。",function(){
          b.cylinder("stem",0,y+.251,0,.013,.42,.013,TEAL,{material:6,emission:.7,solid:false});
          b.ball("top",0,y+.49,0,.047,.039,.047,TEAL,{material:6,emission:.64,solid:false});
        });
      }
    }
    if(shot){
      function cue(label,kind,after,point,radius,gain,pitch){
        var d=state.time-shot.strikeAt-after;
        if(d>=0&&d<.22)audio.push({id:"player-golf-"+label,kind:kind,x:point[0],y:point[1],z:point[2],
          radius:radius,gain:gain,pitch:pitch,oneShot:true,event:shot.id});
      }
      cue("strike","golf-strike",0,shot.origin,72,.74,shot.club.loft===0?1.26:1);
      var impact=shot.track.firstImpact;
      if(impact)cue("impact","ball",impact.t,[impact.x,impact.y,impact.z],48,.47,.9);
      if(shot.track.state==="holed")cue("cup","golf-cup",shot.track.duration,shot.track.end,45,.72,1);
      if(shot.track.state==="water"){
        var point=shot.track.end,waterTime=state.time-shot.strikeAt-shot.track.duration;
        cue("splash","golf-splash",shot.track.duration,point,50,.62,1);
        if(waterTime>=0&&waterTime<.42&&Math.hypot(point[0]-camera[0],point[2]-camera[2])<90){
          b.site("shot-splash","高尔夫球落水",point[0],point[2],"水花从球的落点溅开。",function(){
            for(var i=0;i<7;i++){
              var a=i*2.39996,spread=(.58+(i%3)*.24)*waterTime;
              var y=point[1]+(1.75+(i%3)*.29)*waterTime-4.8*waterTime*waterTime;
              if(y>point[1])b.ball("water-drop-"+i,Math.cos(a)*spread,y,Math.sin(a)*spread,.016,.021,.016,
                [.52,.74,.77],{material:16,emission:.18,solid:false});
            }
          });
        }
      }
    }
    return audio;
  }

  return Object.freeze({create:create,draw:draw,CLUBS:CLUBS,CHARGE_SECONDS:CHARGE_SECONDS});
});
