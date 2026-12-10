/* Balls and strokes run on city time and share the course's real surface. */
(function(root,factory) {
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-course.js"):root.CityShuttleCourse,
    node?require("./city-shuttle-club.js"):root.CityShuttleClub,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors);
  if (node) module.exports=api;
  if (root) root.CityShuttleGolf=api;
})(typeof window!=="undefined"?window:globalThis,function(C,Club,Actors) {
  "use strict";

  var HZ=144, DT=1/HZ, G=9.81, RADIUS=C.BALL_RADIUS;
  var CAPTURE=(C.CUP_RADIUS-RADIUS)*Math.cos(Math.PI/16);
  var FOLLOW_THROUGH=1.46;
  var LABELS={address:"球手准备",swing:"挥杆",carry:"球在空中",bounce:"球落地弹跳",roll:"球滚向果岭",
    walk:"球手走向果岭",read:"观察推杆线",putt:"推杆",drop:"球落入洞杯",holed:"已经进洞",retrieve:"捡球",return:"沿球道返回"};

  function mix(a,b,t) { return a+(b-a)*t; }
  function inBounds(x,z){return x>=C.BOUNDS[0]&&x<=C.BOUNDS[1]&&z>=C.BOUNDS[2]&&z<=C.BOUNDS[3];}
  function clamp(x,min,max) { return Math.max(min,Math.min(max,x)); }
  function ease(x) { var t=clamp(x,0,1);return t*t*(3-2*t); }
  function unit(v) { var n=Math.hypot(...v);return v.map(function(x){return x/n;}); }
  function add(a,b,k) { return a.map(function(x,i){return x+b[i]*k;}); }
  function blend(a,b,t) { return a.map(function(x,i){return mix(x,b[i],t);}); }
  function angle(a,b,t) {
    var delta=Math.atan2(Math.sin(b-a),Math.cos(b-a));
    return a+delta*t;
  }

  // Integrate at a fixed step. Replay interpolates only consecutive physical
  // samples, so varying rendering speed and switching views leave the shot intact.
  function trace(start,launch,cup,airborne,keep,playerShot) {
    var [x,y,z]=start,[vx,vy,vz]=launch,bounces=0,firstImpact=null;
    var state=airborne?"carry":"roll",samples=keep?[]:null;
    var floor=cup?C.heightAt(...cup)-C.CUP_DEPTH:0;
    function save(t) {
      if(samples) samples.push({t:t,x:x,y:y,z:z,state:state,bounces:bounces});
    }
    function finish(next,now) {
      state=next;save(now);
      return {end:[x,y,z],duration:now,firstImpact:firstImpact,bounces:bounces,samples:samples,state:state};
    }
    function lost(now) {
      if(!playerShot)return null;
      if(x<C.BOUNDS[0]+1||x>C.BOUNDS[1]-1||z<C.BOUNDS[2]+1||z>C.BOUNDS[3]-1||y<.03)return finish("out",now);
      var turf=y<=C.POND.water+RADIUS?C.surfaceAt(x,z).turf:null;
      if(turf?.detail===1&&turf.material===40){
        y=C.POND.water+RADIUS;
        return finish("water",now);
      }
      return null;
    }
    save(0);
    for (var n=1;n<=HZ*24;n++) {
      var speed=Math.hypot(vx,vz),now=n*DT;
      if (state==="carry"||state==="bounce") {
        var speed3=Math.hypot(vx,vy,vz),drag=.0048*speed3;
        var nx=x+vx*DT,nz=z+vz*DT,ny=y+vy*DT-G*DT*DT*.5;
        vx+=(.042-drag*vx)*DT;vz+=(-.052-drag*vz)*DT;vy-=(G+drag*vy)*DT;
        var surface=C.surfaceAt(nx,nz),turf=surface.turf;
        if (ny<=surface.y+RADIUS) {
          var previousFloor=C.heightAt(x,z),surfaceSpeed=(surface.y-previousFloor)/DT;
          var before=y-previousFloor-RADIUS,after=ny-surface.y-RADIUS;
          var u=clamp(before/Math.max(.0001,before-after),0,1);
          x=mix(x,nx,u);z=mix(z,nz,u);y=C.heightAt(x,z)+RADIUS;
          bounces++;
          if (!firstImpact) firstImpact={t:now,x:x,y:y,z:z};
          var slowdown=bounces===1?.46:.70,rebound=Math.max(0,surfaceSpeed-vy)*turf.bounce;
          vx*=slowdown;vz*=slowdown;vy=surfaceSpeed*slowdown+rebound;
          state=rebound>.72?"bounce":"roll";
        } else { x=nx;y=ny;z=nz; }
      } else if (state==="roll") {
        var surface=C.surfaceAt(x,z),epsilon=.135;
        var sx=(C.heightAt(x+epsilon,z)-C.heightAt(x-epsilon,z))/(2*epsilon);
        var sz=(C.heightAt(x,z+epsilon)-C.heightAt(x,z-epsilon))/(2*epsilon);
        var resistance=surface.turf.resistance;
        var friction=Math.max(0,1-resistance*DT/Math.max(.0001,speed));
        var nvx=vx*friction-G*sx*DT,nvz=vz*friction-G*sz*DT;
        var nx=x+(vx+nvx)*DT*.5,nz=z+(vz+nvz)*DT*.5;
        if (cup&&speed<.56&&Math.hypot(nx-cup[0],nz-cup[1])<CAPTURE) {
          x=nx;z=nz;y=C.heightAt(x,z)+RADIUS;vy=0;
          vx=nvx*.58;vz=nvz*.58;state="drop";
        } else {
          x=nx;z=nz;y=C.heightAt(x,z)+RADIUS;vx=nvx;vz=nvz;
          if (speed<=resistance*DT+.009&&G*Math.hypot(sx,sz)<resistance) {
            return lost(now)||finish("rest",now);
          }
        }
      } else {
        x+=vx*DT;z+=vz*DT;vy-=G*DT;y+=vy*DT;
        var dx=x-cup[0],dz=z-cup[1],d=Math.hypot(dx,dz);
        if(d>CAPTURE) {
          x=cup[0]+dx*CAPTURE/d;z=cup[1]+dz*CAPTURE/d;vx*=.18;vz*=.18;
        }
        if (y<=floor+RADIUS) {
          y=floor+RADIUS;
          return finish("holed",now);
        }
      }
      var penalty=lost(now);
      if(penalty)return penalty;
      save(now);
    }
    if(playerShot)return finish("out",HZ*24*DT);
    throw new Error("高尔夫球在轨迹范围内未停下");
  }

  function hit(start,heading,power,club,cup){
    var horizontal=power*club.speed*Math.cos(club.loft);
    return trace(start,[Math.cos(heading)*horizontal,power*club.speed*Math.sin(club.loft),Math.sin(heading)*horizontal],
      cup,club.loft>0,true,true);
  }

  function approach(hole) {
    var [x,z]=hole.tee,start=[x,C.heightAt(x,z)+.034+RADIUS,z];
    var [ddx,ddz]=hole.target.map(function(v,i){return v-hole.tee[i];});
    var [dx,dz]=unit([ddx,ddz]),target=Math.hypot(ddx,ddz),heading=Math.atan2(dz,dx);
    function strike(speed) {
      var horizontal=speed*Math.cos(.59);
      return [Math.cos(heading)*horizontal,speed*Math.sin(.59),Math.sin(heading)*horizontal];
    }
    var speed;
    for (var pass=0;pass<3;pass++) {
      var lo=26,hi=47,last;
      for (var step=0;step<15;step++) {
        speed=(lo+hi)*.5;
        last=trace(start,strike(speed),null,true,false);
        var projected=(last.end[0]-x)*dx+(last.end[2]-z)*dz;
        if (projected<target) lo=speed; else hi=speed;
      }
      if(pass<2) heading-=((last.end[2]-z)*dx-(last.end[0]-x)*dz)/target;
    }
    var launch=strike(speed);
    return Object.assign(trace(start,launch,null,true,true),{start:start,aim:unit([launch[0],launch[2]])});
  }

  function putt(start,cup) {
    var [dx,dz]=unit([cup[0]-start[0],cup[1]-start[2]]),distance=Math.hypot(cup[0]-start[0],cup[1]-start[2]);
    var stop=[cup[0]+dx*.087,cup[1]+dz*.087],speed=Math.sqrt(2*.61*distance),vx=dx*speed,vz=dz*speed;
    function landing(x,z) { return trace(start,[x,0,z],null,false,false).end; }
    // Solve on the sloping green, rather than steering the ball during the putt.
    for(var step=0;step<7;step++) {
      var e=landing(vx,vz),ax=stop[0]-e[0],az=stop[1]-e[2];
      if(Math.hypot(ax,az)<.0015) break;
      var h=.018,ex=landing(vx+h,vz),ez=landing(vx,vz+h);
      var a=(ex[0]-e[0])/h,b=(ez[0]-e[0])/h,c=(ex[2]-e[2])/h,d=(ez[2]-e[2])/h,det=a*d-b*c;
      if(Math.abs(det)<.001) break;
      vx+=(d*ax-b*az)/det;vz+=(a*az-c*ax)/det;
    }
    return Object.assign(trace(start,[vx,0,vz],cup,false,true),{start:start,aim:unit([vx,vz]),launchSpeed:Math.hypot(vx,vz)});
  }
  function sample(track,t) {
    var index=clamp(Math.floor(t*HZ),0,track.samples.length-1),a=track.samples[index],b=track.samples[index+1]||a;
    if (a===b) return a;
    var u=clamp(t*HZ-index,0,1);
    return {x:mix(a.x,b.x,u),y:mix(a.y,b.y,u),z:mix(a.z,b.z,u),state:a.state,bounces:a.bounces};
  }

  var METAL=[.347,.407,.392], IVORY=[.823,.833,.759], BRASS=[.731,.552,.266], INK=[.139,.181,.167];
  var SHOE=[.743,.758,.684], LEATHER=[.302,.238,.173];
  var WHEEL_RADIUS=.245;
  var GOLFERS=[
    {...Actors.PROFILES[4],top:[.713,.777,.721],bottom:[.313,.414,.381],golfGlove:IVORY,shoes:SHOE,hat:"ivory",watch:true,clubCrest:BRASS},
    {...Actors.PROFILES[19],top:[.642,.375,.325],bottom:[.544,.478,.367],golfGlove:IVORY,shoes:SHOE,hat:"silver",clubCrest:BRASS},
    {...Actors.PROFILES[23],top:[.783,.624,.334],bottom:[.318,.405,.367],golfGlove:IVORY,shoes:SHOE,hat:"gold",jewelry:3,watch:true,clubCrest:BRASS}
  ];
  var CADDIE={...Actors.PROFILES[12],top:[.286,.426,.343],bottom:[.569,.548,.420],hat:"ivory",shoes:SHOE,clubCrest:IVORY};

  function route(points,deck) {
    var total=0,segments=[];
    for(var i=1;i<points.length;i++) {
      var a=points[i-1],b=points[i],length=Math.hypot(b[0]-a[0],b[2]-a[2]);
      if(length<.001) continue;
      segments.push({a:a,b:b,start:total,length:length});
      total+=length;
    }
    return {segments:segments,length:total,deck:deck};
  }
  function terrain(x,z) { return [x,C.heightAt(x,z),z]; }
  function along(path,distance) {
    var d=clamp(distance,0,path.length);
    var seg=path.segments.find(function(s){return d<s.start+s.length;})||path.segments.at(-1);
    var at=(d-seg.start)/seg.length,a=seg.a,b=seg.b,p=blend(a,b,at);
    var yaw=Math.atan2(b[0]-a[0],b[2]-a[2]),pitch=-Math.atan2(b[1]-a[1],seg.length);
    return {x:p[0],y:path.deck?p[1]:C.heightAt(p[0],p[2]),z:p[2],yaw:yaw,
      pitch:path.deck?pitch:0};
  }
  function local(pose,point) {
    var dx=point[0]-pose.x,dz=point[2]-pose.z,c=Math.cos(pose.yaw),s=Math.sin(pose.yaw);
    return [dx*c-dz*s,point[1]-pose.y,dx*s+dz*c];
  }
  function world(pose,point) {
    var c=Math.cos(pose.yaw),s=Math.sin(pose.yaw);
    return [pose.x+point[0]*c+point[2]*s,pose.y+point[1],pose.z-point[0]*s+point[2]*c];
  }
  function address(ball,aim) {
    var yaw=Math.atan2(aim[1],-aim[0]),x=ball[0]-Math.sin(yaw)*.603,z=ball[2]-Math.cos(yaw)*.603;
    return {x:x,y:C.heightAt(x,z),z:z,yaw:yaw};
  }
  function stance(pose,profile,lean,lower,hips,turn,hands) {
    var s=profile.height/1.77;
    var feet=[-.224*s,.232*s].map(function(x){
      var p=world(pose,[x,0,.014]);
      return [x,C.heightAt(p[0],p[2])-pose.y+.072*s,.014];
    });
    return {...pose,golf:{lean:lean,lower:lower,hipDrop:hips,turn:turn,hands:hands,feet:feet}};
  }
  function stroke(ball,aim,profile,elapsed,putting) {
    var pose=address(ball,aim),p=local(pose,ball),half=putting?.029:.032;
    var contact=[p[0]+RADIUS+half,p[1]+.001,p[2]];
    var max=putting?.295:2.07,back=putting?.63:1.62,downswing=putting?.26:.35;
    var a;
    if(elapsed<=-back) a=.026*Math.sin((elapsed+back)*4.1);
    else if(elapsed<=-downswing) a=max*ease((elapsed+back)/(back-downswing));
    else if(elapsed<0) a=max*(1-((elapsed+downswing)/downswing)**2);
    else a=-max*(putting?.79:1.08)*ease(elapsed/(putting?.45:.62));
    var axis=unit([.016,-.953,.332]),height=putting?.890:.948;
    var grip=add(contact,axis,-height);
    if(putting) grip[0]+=Math.sin(a)*.075;
    else grip=add(grip,[.28*Math.sin(a*.87),.32*Math.sin(a*.61)**2,-.105*Math.abs(Math.sin(a))],1);
    var tilt=[axis[0]*Math.cos(a)-axis[1]*Math.sin(a),axis[0]*Math.sin(a)+axis[1]*Math.cos(a),axis[2]];
    var head=add(grip,tilt,height);
    var hands=[add(grip,tilt,-.042),add(grip,tilt,.061)];
    if(elapsed>.72){
      var relax=ease((elapsed-.72)/(FOLLOW_THROUGH-.72)),idle=hold(pose,putting,0).club;
      grip=blend(grip,idle.grip,relax);tilt=unit(blend(tilt,idle.axis,relax));head=add(grip,tilt,height);
      hands=[blend(hands[0],[-.209,.858,.065],relax),blend(hands[1],idle.grip,relax)];
      a=mix(a,idle.roll,relax);
    }
    pose=stance(pose,profile,putting?.215:.192,putting?.11:.073,.044,a*(putting?.21:.31),hands);
    return {pose:pose,club:{head:head,grip:grip,axis:tilt,roll:a,putting:putting}};
  }
  function hold(pose,putting,time) {
    var grip=[.283,.830+Math.sin(time*2.7)*.027,.103],axis=unit([.238,-.370,-.854]);
    return {pose:{...pose,clubHand:grip},club:{head:add(grip,axis,putting?.890:.948),grip:grip,axis:axis,roll:.27,putting:putting}};
  }
  function grappling(pose,profile,ball,elapsed) {
    var bend=ease(elapsed/.84)*(1-ease((elapsed-1.14)/.88)),p=local(pose,ball);
    var hand=blend([-.234,.80,.143],p,bend),base=hold(pose,true,0);
    base.pose=stance(pose,profile,.18+.41*bend,.095+.814*bend,.055+.375*bend,.16*bend,[hand,base.club.grip]);
    return {...base,held:elapsed>=.84?world(pose,hand):ball};
  }
  function moving(path,distance,begin,end) {
    var a=along(path,distance);
    a.yaw=angle(begin,a.yaw,ease(distance/.75));
    a.yaw=angle(end,a.yaw,ease((path.length-distance)/.8));
    return a;
  }
  function suspension(cart,ground) {
    var p=cart.pose,y=ground(p.x,p.z,p.y+.79);
    if(Number.isFinite(y)&&Math.abs(y-p.y)<.4) p.y=y;
    var h=[-.766,.766].map(function(end){
      var q=world(p,[0,0,end]),floor=ground(q[0],q[2],p.y+.72);
      return Number.isFinite(floor)&&Math.abs(floor-p.y)<.48?floor:p.y;
    });
    p.pitch=-Math.atan2(h[1]-h[0],1.532);
    var c=Math.cos(p.pitch),s=Math.sin(p.pitch);
    cart.wheelY={};
    for(var side of [-1,1])for(var end of [-1,1]){
      var x=side*.544,z=end*.766,height=WHEEL_RADIUS,projected;
      for(var step=0;step<2;step++){
        projected=world(p,[x,0,height*s+z*c]);
        var floor=ground(projected[0],projected[2],p.y+.73);
        if(Number.isFinite(floor)&&Math.abs(floor-p.y)<.44) height=(floor+WHEEL_RADIUS-p.y+z*s)/c;
      }
      cart.wheelY[side+"-"+end]=height;
    }
  }

  function round(hole,index) {
    var iron=approach(hole),putting=putt(iron.end,hole.cup),profile=GOLFERS[index];
    var tee=address(iron.start,iron.aim),green=address(putting.start,putting.aim),collect=address(putting.end,putting.aim);
    var cart=route(Club.CART_PATHS[index].points,true),cartBack=route(Club.CART_RETURNS[index].points,true),parked=along(cart,cart.length);
    var way=index===0?[[1467,2572],[1502,2575],[1548,2577],[parked.x-.9,parked.z-1.42]]:
      [[1802,2678],[1773,2683],[1737,2687],[parked.x+.9,parked.z+1.5]];
    var toGreen=route([terrain(tee.x,tee.z),...way.map(function(p){return terrain(...p);}),terrain(green.x,green.z)]);
    var toCup=route([terrain(green.x,green.z),terrain(collect.x,collect.z)]);
    var reverseWay=index===0?[[1566,2573],[1540,2576],[1507,2575],[1473,2571]]:
      [[1709,2668],[1739,2687],[1778,2683],[1805,2677]];
    var toTee=route([terrain(collect.x,collect.z),...reverseWay.map(function(p){return terrain(...p);}),terrain(tee.x,tee.z)]);
    var hit=index===0?8.4:19.6, depart=hit+iron.duration+.7, greenTime=depart+toGreen.length/1.64;
    var push=greenTime+3.85,cupTime=push+putting.duration,fetch=cupTime+1.02;
    var pick=fetch+toCup.length/1.36,exit=pick+2.48,period=Math.max(exit+toTee.length/1.59,exit+cartBack.length/4.4)+3.6;
    return {hole:hole,profile:profile,iron:iron,putting:putting,tee:tee,green:green,collect:collect,
      toGreen:toGreen,toCup:toCup,toTee:toTee,cart:cart,cartBack:cartBack,hit:hit,depart:depart,greenTime:greenTime,push:push,
      cupTime:cupTime,fetch:fetch,pick:pick,exit:exit,period:period};
  }
  function training() {
    var hole=C.PRACTICE,[x,z]=hole.start,putting=putt([x,C.heightAt(x,z)+RADIUS,z],hole.cup);
    var green=address(putting.start,putting.aim),collect=address(putting.end,putting.aim);
    var toCup=route([terrain(green.x,green.z),terrain(collect.x,collect.z)]);
    var toTee=route([terrain(collect.x,collect.z),terrain(green.x,green.z)]);
    var push=4.8,cupTime=push+putting.duration,fetch=cupTime+.96,pick=fetch+toCup.length/1.36,exit=pick+2.48;
    return {hole:hole,profile:GOLFERS[2],putting:putting,green:green,collect:collect,toCup:toCup,toTee:toTee,
      push:push,cupTime:cupTime,fetch:fetch,pick:pick,exit:exit,period:exit+toTee.length/1.59+2.1};
  }
  function group(r,time,ground) {
    var n=Math.floor(time/r.period),t=time-r.period*n,f=r.putting;
    var phase="address",ball=f.start,actor,mode="golf",speed=0,travel=0,cart=null;
    if(r.iron&&t<r.depart) {
      var d=t-r.hit,flight=r.iron,position=d<0?null:sample(flight,d);
      actor=d>FOLLOW_THROUGH?hold(r.tee,false,t):stroke(flight.start,flight.aim,r.profile,d,false);
      if(d>FOLLOW_THROUGH) mode="wait";
      ball=position?[position.x,position.y,position.z]:flight.start;
      phase=d< -1.62?"address":d<0?"swing":position.state==="rest"?"roll":position.state;
    }else if(r.iron&&t<r.greenTime) {
      travel=(t-r.depart)*1.64;speed=1.64;mode="walk";phase="walk";
      actor=hold(moving(r.toGreen,travel,r.tee.yaw,r.green.yaw),travel>r.toGreen.length-19,t);
    }else if(t<r.fetch) {
      var d=t-r.push,p=d<0?null:sample(f,d);
      ball=p?[p.x,p.y,p.z]:f.start;
      actor=d>FOLLOW_THROUGH?hold(r.green,true,t):stroke(f.start,f.aim,r.profile,d,true);
      if(d>FOLLOW_THROUGH) mode="wait";
      phase=d<-.63?(r.iron?"read":"address"):d<0?"putt":p.state==="roll"?"putt":p.state;
    }else if(t<r.pick) {
      travel=(t-r.fetch)*1.36;speed=1.36;mode="walk";phase="retrieve";ball=f.end;
      actor=hold(moving(r.toCup,travel,r.green.yaw,r.collect.yaw),true,t);
    }else if(t<r.exit) {
      phase="retrieve";actor=grappling(r.collect,r.profile,f.end,t-r.pick);ball=actor.held;
    }else {
      phase="return";ball=null;mode="walk";travel=(t-r.exit)*1.59;
      var base=r.tee||r.green;
      if(travel<r.toTee.length){speed=1.59;actor=hold(moving(r.toTee,travel,r.collect.yaw,base.yaw),true,t);}
      else {actor=hold(base,!r.iron,t);mode="wait";}
    }
    if(r.cart) {
      var timeOut=t-r.depart-1.7,timeBack=t-r.exit;
      var returning=timeBack>0,track=returning?r.cartBack:r.cart,unclamped=(returning?timeBack:timeOut)*4.4;
      var d=clamp(unclamped,0,track.length),active=d>0&&d<track.length,cartPose=along(track,d);
      if(returning) {
        var parked=along(r.cart,r.cart.length),start=along(r.cart,0);
        cartPose.yaw=angle(parked.yaw,cartPose.yaw,ease(d/2.5));
        cartPose.yaw=angle(start.yaw,cartPose.yaw,ease((track.length-d)/2.5));
      }
      cart={pose:cartPose,speed:active?4.4:0,travel:(returning?r.cart.length:0)+d};
      if(ground) suspension(cart,ground);
    }
    if(ground&&mode==="walk") {
      var p=actor.pose,y=ground(p.x,p.z,p.y+.80);
      if(Number.isFinite(y)&&Math.abs(y-p.y)<.65) p.y=y;
    }
    return {id:r.hole.id,kind:"golf",label:r.hole.name,phase:phase,cycle:n,t:t,ball:ball,
      strokes:r.iron?(t>=r.push?2:t>=r.hit?1:0):(t>=r.push?1:0),
      actor:actor,mode:mode,speed:speed,travel:travel,cart:cart};
  }

  function drawClub(b,id,pose,club) {
    b.site(id+"-club","球杆",pose.x,pose.z,"杆面、杆身和握把与球手的双手一起移动。",function(){
      var e=new Actors.Emitter(b,pose,""),g=club.grip,h=club.head;
      e.beam("shaft",g,h,.009,[.632,.670,.652],{material:21,glyph:"/"});
      e.beam("grip",add(g,club.axis,-.14),add(g,club.axis,.103),.028,LEATHER,{material:13,glyph:"|"});
      e.part("head",h,club.putting?[.058,.029,.111]:[.064,.039,.098],club.putting?BRASS:IVORY,
        {material:21,roll:club.roll,glyph:"="});
    });
  }
  function drawGrip(b,pose,club,profile){
    b.site("player-golf-grip","挥杆时的双手",pose.x,pose.z,"跟随球杆握把的手部动作。",function(){
      var e=new Actors.Emitter(b,pose,"");
      for(var i=0;i<2;i++){
        var hand=pose.golf.hands[i],wrist=add(hand,club.axis,-.025),side=i===0?-1:1;
        var elbow=add(wrist,[side*.139,.107,-.148],1),cuff=blend(wrist,elbow,.26);
        var color=i===0?IVORY:profile.skin,skin={material:i===0?13:28};
        e.ball("sleeve-shoulder-"+i,elbow,[.038,.041,.034],profile.top,{material:13});
        e.beam("sleeve-body-"+i,elbow,cuff,.078,profile.top,{material:13});
        e.beam("sleeve-cuff-"+i,cuff,blend(wrist,elbow,.42),.082,profile.top.map(function(c){return c*.82;}),{material:13});
        e.beam("wrist-"+i,cuff,wrist,.055,color,skin);
        e.ball("palm-"+i,hand,[.027,.040,.027],color,skin);
        for(var finger=0;finger<3;finger++){
          var knuckle=add(add(hand,club.axis,(finger-1)*.017),[side*.020,-.002,.011],1);
          e.ball("knuckle-"+i+"-"+finger,knuckle,[.015,.011,.016],color,skin);
        }
        e.ball("thumb-"+i,add(add(hand,club.axis,-.021),[-side*.021,.011,.014],1),[.017,.024,.016],color,skin);
      }
    });
  }
  function drawBall(b,id,ball,color){
    var [x,y,z]=ball;
    b.site(id,"高尔夫球",x,z,"球在实际球道、沙坑和洞杯里运动。",function(){
      b.ball("dimpled-ball",0,y,0,RADIUS,RADIUS,RADIUS,color,{material:42,glyph:"o",solid:false});
    });
  }
  function drawCart(b,id,cart,time,distance) {
    var pose=cart.pose;
    b.site(id+"-electric-cart","球童电动车",pose.x,pose.z,"窄底盘电动车沿球场专用道移动，后架固定两套球杆。",function(){
      var e=new Actors.Emitter(b,pose,""),paint=[.383,.538,.425],seats=[.639,.606,.485],shade=[.568,.616,.536];
      e.part("chassis",[0,.302,-.047],[1.17,.20,2.22],INK,{material:21,solid:true});
      e.part("bonnet",[0,.584,.866],[1.11,.35,.64],paint,{material:21,pitch:.12,solid:true});
      e.part("battery-cover",[0,.481,-.388],[1.06,.39,.66],paint,{material:21});
      e.part("footwell",[0,.233,.231],[1.02,.095,.75],INK,{material:26});
      e.part("rear-bumper",[0,.313,-1.168],[1.08,.14,.13],INK,{material:21});
      e.part("roof",[0,1.759,-.048],[1.24,.095,1.69],shade,{material:21,solid:true});
      e.part("seat-base",[0,.518,-.299],[.99,.099,.43],seats,{material:13});
      e.part("seat-back",[0,.766,-.544],[.99,.387,.106],seats,{material:13,pitch:.094});
      e.part("windscreen",[0,1.259,.738],[.97,.67,.026],GLASS_TINT,{material:16,pitch:.12});
      e.part("instrument-panel",[0,.792,.611],[.86,.135,.29],INK,{material:21});
      e.beam("steering-column",[-.28,.69,.70],[-.28,.948,.46],.031,METAL,{material:21});
      var rim=[],centre=[-.28,.957,.492];
      for(var i=0;i<9;i++){
        var a=i*Math.PI*2/9;
        rim.push(e.point([centre[0]+.158*Math.cos(a),centre[1]+.128*Math.sin(a),centre[2]+.092*Math.sin(a)]));
      }
      b.ring("steering-wheel",rim,.021,INK,{material:21,solid:false});
      for(var side of [-1,1]) {
        e.beam("front-roof-strut-"+side,[side*.522,.692,.77],[side*.531,1.731,.688],.041,METAL,{material:21});
        e.beam("rear-roof-strut-"+side,[side*.544,.422,-.80],[side*.533,1.731,-.792],.049,METAL,{material:21});
        e.part("lamp-"+side,[side*.360,.579,1.202],[.174,.112,.041],IVORY,{material:6,emission:.24,glyph:"*"});
        e.part("rear-reflector-"+side,[side*.415,.442,-1.241],[.114,.081,.027],[.638,.188,.091],{material:6,emission:.15});
        for(var end of [-1,1]){
          var tag=side+"-"+end,wheelY=cart.wheelY?.[tag]??WHEEL_RADIUS,wheel=[side*.544,wheelY,end*.766];
          e.part("rubber-"+tag,wheel,[.49,.184,.49],INK,{shape:2,roll:Math.PI/2,solid:true,glyph:"@"});
          e.part("hub-"+tag,[side*.642,wheelY,end*.766],[.297,.072,.297],METAL,{shape:2,roll:Math.PI/2});
          if(distance<38)for(var spoke=0;spoke<4;spoke++){
            var rad=cart.travel/WHEEL_RADIUS+spoke*Math.PI*.5;
            var w=[side*.684,wheelY,end*.766];
            e.beam("spoke-"+tag+"-"+spoke,w,[w[0],w[1]+.120*Math.cos(rad),w[2]+.120*Math.sin(rad)],.016,IVORY,{material:21});
          }
        }
        e.part("golf-bag-"+side,[side*.233,.794,-1.011],[.276,1.06,.272],side>0?BRASS:LEATHER,{shape:2,material:13,pitch:.16});
        e.part("bag-strap-"+side,[side*.233,.707,-1.157],[.302,.072,.045],METAL,{material:21});
        for(var club=0;club<3;club++){
          var x=side*.233+(club-1)*.07,h=1.45+club*.096;
          e.beam("bag-club-"+side+"-"+club,[x,.904,-1.003],[x,h,-1.141],.010,METAL,{material:21});
          e.part("bag-club-head-"+side+"-"+club,[x,h,-1.14],[.060,.044,.120],IVORY,{material:21});
        }
      }
      Actors.person(e,"driver-",CADDIE,"drive",time,cart.speed,distance<42,[-.28,-.02,-.083],distance>60);
    });
  }
  var GLASS_TINT=[.429,.558,.52];
  function flag(b,r,g,time,distance,reserved) {
    var [x,z]=r.hole.cup,y=C.heightAt(x,z),main=!!r.iron;
    var demoLift=main?ease((g.t-r.greenTime)/1.64)*(1-ease((g.t-r.exit-1)/1.64)):1;
    var lift=mix(demoLift,1,reserved||0);
    var [dx,dz]=r.putting.aim,fx=dz,fz=-dx,shift=.70*lift,up=.19*Math.sin(Math.PI*lift);
    var px=x+fx*shift,pz=z+fz*shift,base=C.heightAt(px,pz)+up;
    var height=main?2.13:.75;
    b.site(r.hole.id+"-flag","果岭旗杆",px,pz,"旗杆在推杆前被移到杯边，海风吹动布旗。",function(){
      b.cylinder("pole",0,base+height/2,0,.009,height,.009,IVORY,{material:21,glyph:"|",solid:false});
      b.cylinder("tick",0,base+height*.49,0,.010,.11,.010,BRASS,{material:21,glyph:"|",solid:false});
      var color=main?[.758,.461,.151]:[.392,.663,.617],last=null;
      for(var band=0;band<=4;band++){
        var u=band/4,w=main?.43:.26,drop=(main?.268:.144)*(1-u*.57),wave=Math.sin(time*4.3-u*5.4)*u*.074;
        var a=[w*u,base+height-.026-u*.051,w*u*.26+wave],c=[a[0],a[1]-drop,a[2]-.015];
        if(last){
          b.triangle("flag-wing-a-"+band,[last[0],a,c],color,{material:13,glyph:"~",solid:false});
          b.triangle("flag-wing-b-"+band,[last[0],c,last[1]],color,{material:13,glyph:"~",solid:false});
        }
        last=[a,c];
      }
    });
    if(main) {
      var close=ease((g.t-r.greenTime+.61)/.61)*(1-ease((g.t-r.exit-2.64)/.74));
      var ax=x+fx*(.97-close*.37)+dx*.28,az=z+fz*(.97-close*.37)+dz*.28;
      var person={x:ax,y:C.heightAt(ax,az),z:az,yaw:Math.atan2(x-ax,z-az)};
      if(lift>.025) person.clubHand=local(person,[px,base+.92,pz]);
      Actors.drawPerson(b,r.hole.id+"-flag-attendant",person,CADDIE,"wait",time,0,distance);
    }
  }
  function sound(g,r,camera) {
    var audio=[],ball=r.iron?.8:.66,stepsAt=r.iron?r.iron.firstImpact:null;
    function cue(id,kind,at,p,gain,radius,pitch) {
      if (g.t<at||g.t-at>.19||Math.hypot(camera[0]-p[0],camera[2]-p[2])>radius) return;
      audio.push({id:r.hole.id+"-"+id,kind:kind,x:p[0],y:p[1],z:p[2],gain:gain,radius:radius,pitch:pitch,oneShot:true,event:g.cycle});
    }
    if(r.iron){
      cue("iron","golf-strike",r.hit,r.iron.start,ball,104,1.0);
      if(stepsAt)cue("landing","ball",r.hit+stepsAt.t,[stepsAt.x,stepsAt.y,stepsAt.z],.46,70,.87);
    }
    cue("putt","golf-strike",r.push,r.putting.start,.54,44,1.26);
    cue("hole","golf-cup",r.cupTime,r.putting.end,.63,39,1.03);
    if(g.cart&&g.cart.speed>0){
      var p=g.cart.pose;
      audio.push({id:r.hole.id+"-cart",kind:"golf-cart",x:p.x,y:p.y+.54,z:p.z,gain:.53,radius:80,pitch:1});
    }
    if(g.speed>0){
      var p=g.actor.pose;
      audio.push({id:r.hole.id+"-steps",kind:"footsteps",x:p.x,y:p.y+.74,z:p.z,gain:.22,radius:27,pitch:.94,
        oneShot:true,event:Math.floor(Actors.gaitPhase("walk",r.profile,g.travel,g.t)/Math.PI)+g.cycle*1024});
    }
    return audio;
  }

  var prepared=null;
  function rounds() {
    if(!prepared) prepared=C.HOLES.map(round).concat(training());
    return prepared;
  }
  function draw(b,camera,time,visible,ground,reservations) {
    var audio=[],events=[];
    if(camera[0]<1110||camera[0]>2180||camera[2]<2270||camera[2]>2930) return {audio:audio,events:events};
    for(var r of rounds()){
      var hole=r.hole,slot=reservations?.[hole.id],g=group(r,slot?.clock??time,ground),p=g.actor.pose;
      if(slot?.aside>0){
        var offset=slot.aside*2.32,x=p.x+Math.cos(p.yaw)*offset,z=p.z-Math.sin(p.yaw)*offset;
        var yaw=p.yaw+slot.walking*Math.PI*.5*Math.sin(slot.pace*Math.PI);
        p={...p,x:x,z:z,y:C.heightAt(x,z),yaw:yaw};
        g.actor=hold(p,!r.iron,time);
        g.mode=slot.walking?"walk":"wait";g.speed=slot.walking?1.35:0;g.travel=slot.walking===-1?2.32-offset:offset;
      }
      var dist=Math.hypot(p.x-camera[0],p.y-camera[1],p.z-camera[2]);
      events.push({id:g.id,kind:g.kind,label:g.label,phase:g.phase,strokes:g.strokes,x:p.x,z:p.z,ball:g.ball});
      if(visible(p,2,420)){
        Actors.drawPerson(b,hole.id+"-golfer",p,r.profile,g.mode,time,g.speed,dist,g.travel);
        if(dist<115)drawClub(b,hole.id,p,g.actor.club);
      }
      if(!slot?.reserved&&g.ball&&Math.hypot(g.ball[0]-camera[0],g.ball[1]-camera[1],g.ball[2]-camera[2])<194)
        drawBall(b,hole.id+"-ball",g.ball,IVORY);
      if(g.cart&&visible(g.cart.pose,4,604)) {
        var c=g.cart.pose,range=Math.hypot(c.x-camera[0],c.y-camera[1],c.z-camera[2]);
        drawCart(b,hole.id,g.cart,time,range);
      }
      var [x,z]=hole.cup,fd=Math.hypot(x-camera[0],C.heightAt(x,z)-camera[1],z-camera[2]);
      if(fd<660) flag(b,r,g,time,fd,slot?.aside);
      if(!slot?.reserved)audio.push(...sound(g,r,camera));
    }
    return {audio:audio,events:events};
  }

  return Object.freeze({LABELS:LABELS,approach:approach,putt:putt,sample:sample,stroke:stroke,address:address,hold:hold,hit:hit,retrieve:grappling,inBounds:inBounds,
    rounds:rounds,group:group,draw:draw,drawBall:drawBall,drawClub:drawClub,drawGrip:drawGrip});
});
