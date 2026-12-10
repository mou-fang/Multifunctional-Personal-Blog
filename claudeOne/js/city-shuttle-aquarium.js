/* The shop waits for the shared passage before moving a single aquarium. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-streets.js"):root.CityShuttleStreets);
  if(node)module.exports=api;
  if(root)root.CityShuttleAquarium=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors,Streets){
  "use strict";
  var EAST=Math.PI/2,NORTH=Math.PI,WEST=-EAST,SOUTH=0;
  var GATE_N=-6.58,GATE_S=6.30,START_READY=9.1,DRIVE=19.0,STAGE=4.5,TRANSFER=4.4;
  var CART_HEIGHT=.712,WHEEL=.114;
  var PARTS={material:21,solid:false},TIRE={material:13,solid:false},GLASS={material:16,solid:false};
  var IRON=[.342,.418,.365],CORK=[.489,.379,.268],RUBBER=[.211,.242,.211],GLINT=[.513,.671,.625];
  var PEOPLE={
    pusher:Object.assign({},Actors.PROFILES[20],{worn:true,hat:null,bag:false,top:[.391,.427,.345],bottom:[.344,.303,.236],height:1.72}),
    keeper:Object.assign({},Actors.PROFILES[19],{apron:true,bag:false,top:[.493,.392,.308],bottom:[.308,.358,.324],height:1.67})
  };
  var LABELS={loading:"棉織巷 · 試水台推缸",waiting:"魚缸在門內等側弄騰空",turning:"手推車先轉正再進窄弄",
    alley:"金魚先行 · 街坊在巷口等車",parking:"推車轉進金魚檔",
    aligning:"側弄恢復通行 · 架好接缸位置",transfer:"同一只魚缸滑上接缸架",settled:"魚缸就位 · 金魚靠近玻璃"};

  function clamp(t){return Math.max(0,Math.min(1,t));}
  function ease(t){var f=clamp(t);return f*f*(3-2*f);}
  function lerp(a,b,f){return a+(b-a)*f;}
  function angle(a,b,f){return a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*f;}
  function corner(a,b,c){
    return Array.from({length:13},function(_,i){
      var t=i/12,s=1-t;return a.map(function(v,k){return s*s*v+2*s*t*b[k]+t*t*c[k];});
    });
  }
  function line(points){var route={points:points.map(function(p){return [p[0],0,p[1]];})};route._path=Streets.segments(route);return route;}
  function routes(s){
    var z=s.start.z,n=s.dock.z,run=.96;
    return line([[s.waitX,z]].concat(corner([-run,z],[0,z],[0,z-run]),
      corner([0,n+run],[0,n],[run,n]),[[s.dock.x,n]]));
  }
  function distanceAt(t,length){
    var f=clamp(t),r=.08;
    return length*(f<r?f*f/(2*r*(1-r)):f>1-r?1-(1-f)**2/(2*r*(1-r)):(f-r*.5)/(1-r));
  }
  function along(route,d){return Streets.sample(route,Math.max(0,Math.min(route._path.length-.000001,d)),0);}
  function local(p,x,y,z){
    var c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    return [p.x+c*x+s*z,p.y+y,p.z-s*x+c*z];
  }
  function atFloor(s,x,z,ground){
    var h=ground?.(s.x+x,s.z+z,1.12);
    return Number.isFinite(h)&&Math.abs(h-s.street)<.20?h:s.floor;
  }
  function wheels(s,c,ground){
    var feet=[];
    for(var x of [-.342,.342])for(var z of [-.451,.454]){
      var p=local(c,x,0,z);
      feet.push({x:p[0],y:atFloor(s,p[0],p[2],ground),z:p[2],front:z>0});
    }
    return feet;
  }
  function cartAt(s,route,t,depart,ground){
    var step=depart==null?0:Math.max(0,t-depart),d=distanceAt(step/DRIVE,route._path.length);
    var pre=distanceAt((t-4.85)/3.4,s.waitX-s.start.x),p=along(route,d),f=clamp(step/DRIVE);
    var backward=along(route,d-.15),ahead=along(route,d+.15);
    var yaw=Math.atan2(ahead.x-backward.x,ahead.z-backward.z),ramp=Math.min(1,(t-4.85)/.36,(8.25-t)/.36);
    var speed=t<8.25?Math.max(0,ramp)*.62:route._path.length/DRIVE*Math.min(f/.08,(1-f)/.08,1)/.92;
    var c={x:depart==null?s.start.x+pre:p.x,y:0,z:depart==null?s.start.z:p.z,
      yaw:depart==null?EAST:yaw,travel:pre+d,speed:speed};
    c.wheels=wheels(s,c,ground);
    c.y=c.wheels.reduce(function(total,w){return total+w.y;},0)/c.wheels.length;
    return c;
  }
  function grounded(s,x,z,yaw,ground){return {x:x,y:atFloor(s,x,z,ground),z:z,yaw:yaw,speed:0,travel:0,mode:"wait"};}
  function wrists(p,points,weight){
    var sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
    p.handTargets=points.map(function(pt,i){
      var dx=pt[0]-p.x,dz=pt[2]-p.z;
      return [lerp(i===0?-.22:.22,dx*cos-dz*sin,weight),lerp(.91,pt[1]-p.y,weight),lerp(.08,dx*sin+dz*cos,weight)];
    });
  }
  function walk(s,a,b,time,yawFrom,yawTo,ground){
    var t=clamp(time),f=ease(t),direction=Math.atan2(b[0]-a[0],b[1]-a[1]);
    var yaw=angle(angle(yawFrom,direction,ease(t*4)),yawTo,ease((t-.72)/.28));
    var p=grounded(s,lerp(a[0],b[0],f),lerp(a[1],b[1],f),yaw,ground);
    if(t>0&&t<1){p.mode="walk";p.speed=.56;}
    p.travel=Math.hypot(b[0]-a[0],b[1]-a[1])*f;
    return p;
  }

  function stateAt(s,route,t,depart,ground){
    var after=depart==null?-100:t-depart-DRIVE,z=s.dock.z;
    var cart=cartAt(s,route,t,depart,ground),offset=local(cart,0,0,-1.047),fraction=ease((after-STAGE)/TRANSFER);
    var tank={x:lerp(cart.x,s.stand.x,fraction),y:lerp(cart.y+CART_HEIGHT,s.stand.y,fraction),z:cart.z,
      yaw:cart.yaw,rock:cart.speed*.022*Math.sin(5.2*t+cart.travel*1.1),nudge:cart.speed*.033*Math.sin(t*3.5),scale:1};
    var push=grounded(s,offset[0],offset[2],cart.yaw,ground),keeper=grounded(s,2.29,z-1.68,SOUTH,ground);
    push.speed=cart.speed;push.mode=cart.speed>.045?"walk":"wait";push.travel=cart.travel;
    if(after<.02)wrists(push,[local(cart,-.228,.901,-.758),local(cart,.228,.901,-.758)],ease(t/2.7));

    var a=[2.273,z],b=[2.273,z+1.063],c=[s.dock.x-.135,z+1.063],k=[2.29,z-1.68],k2=[s.dock.x+.15,z-1.081];
    if(after>=.02){
      push=after<1.72?walk(s,a,b,after/1.72,EAST,EAST,ground):walk(s,b,c,(after-1.72)/2.38,EAST,NORTH,ground);
      keeper=walk(s,k,k2,(after-.64)/3.70,SOUTH,SOUTH,ground);
    }else if(depart!=null&&t-depart>DRIVE-4.1){
      wrists(keeper,[local(keeper,-.36,1.02,.15),local(keeper,.31,1.43,.20)],ease((t-depart-DRIVE+4.1)/1.6));
    }
    if(after>=STAGE){
      push=grounded(s,tank.x-.135,z+1.063,NORTH,ground);
      keeper=grounded(s,tank.x+.15,z-1.081,SOUTH,ground);
      var f=ease((after-STAGE)/.55)*(1-ease((after-STAGE-TRANSFER-.10)/.78));
      var armIn=.36*f;
      push.inspect=armIn;keeper.inspect=armIn;
      wrists(push,[[tank.x+.19,tank.y+.25,z+.290],[tank.x-.19,tank.y+.25,z+.290]],f);
      wrists(keeper,[[tank.x-.19,tank.y+.25,z-.290],[tank.x+.19,tank.y+.25,z-.290]],f);
      if(fraction<1){push.travel=tank.x-s.dock.x;keeper.travel=push.travel;}
      else if(after>STAGE+TRANSFER+1){push.mode="talk";keeper.inspect=.17;}
    }
    if(after>=STAGE+TRANSFER+2.2)keeper.mode="talk";
    var phase=t<8.25?"loading":depart==null?"waiting":t-depart<3.9?"turning":cart.x<.27?"alley":
      after<0?"parking":after<STAGE?"aligning":fraction<1?"transfer":"settled";
    return {cart:cart,tank:tank,pusher:push,keeper:keeper,phase:phase,owner:fraction>=1?"stand":fraction>0?"sliding":"cart"};
  }

  function trolley(b,c){
    function part(id,x,y,z,w,h,d,tint,options){b.part("trolley-"+id,...local(c,x,y,z),w,h,d,tint,Object.assign({yaw:c.yaw},options||PARTS));}
    part("bed",0,CART_HEIGHT-.04,0,.748,.080,1.278,IRON);
    part("rubber-mat",0,CART_HEIGHT-.009,0,.662,.014,1.185,RUBBER,TIRE);
    part("lower-tool-shelf",0,.288,-.013,.674,.064,1.02,IRON);
    part("rubber-bumper",0,.586,.645,.728,.075,.071,RUBBER,TIRE);
    for(var side of [-1,1]){
      part("flange-"+side,side*.344,.654,0,.07,.124,1.14,IRON);
      b.beam("trolley-handle-support-"+side,local(c,side*.308,.285,-.486),
        local(c,side*.227,.901,-.758),.044,IRON,PARTS);
    }
    b.beam("trolley-handle",local(c,-.287,.901,-.758),local(c,.287,.901,-.758),.059,RUBBER,TIRE);
    for(var [i,w] of c.wheels.entries()){
      var cy=w.y+WHEEL,spin=c.travel/WHEEL,rotation=c.yaw+(w.front?.05:0);
      b.cylinder("wheel-"+i,w.x,cy,w.z,WHEEL,.074,WHEEL,RUBBER,{roll:Math.PI/2,yaw:rotation,material:13,solid:false});
      var s=Math.sin(rotation),co=Math.cos(rotation),hub=[w.x+.049*co,cy,w.z-.049*s];
      b.cylinder("wheel-hub-"+i,...hub,.057,.044,.057,IRON,{roll:Math.PI/2,yaw:rotation,material:21,solid:false});
      b.beam("caster-"+i,[w.x,cy,w.z],[w.x,c.y+.29,w.z],.043,IRON,PARTS);
      for(var j=0;j<3;j++){
        var a=spin+j*Math.PI*2/3,depth=.077*Math.cos(a);
        b.beam("wheel-spoke-"+i+"-"+j,hub,[hub[0]+s*depth,hub[1]+.077*Math.sin(a),hub[2]+co*depth],.018,GLINT,PARTS);
      }
    }
  }

  function goldfish(b,id,p,t,scale,orange){
    var gold=orange?[.95,.488,.143]:[.872,.768,.562],deep=orange?[.743,.279,.099]:[.841,.498,.264];
    function at(x,y,z){return local(p,x*scale,y*scale,z*scale);}
    function fin(label,p0,p1,p2,tint){b.triangle(id+"-"+label,[at(...p0),at(...p1),at(...p2)],tint,{material:27,solid:false});}
    b.ball(id+"-body",...at(0,0,0),.069*scale,.086*scale,.133*scale,gold,{yaw:p.yaw,material:27,solid:false});
    b.ball(id+"-shoulder",...at(0,-.006,.071),.061*scale,.069*scale,.076*scale,orange?deep:gold,
      {yaw:p.yaw,material:27,solid:false});
    b.ball(id+"-nose",...at(0,-.012,.119),.031*scale,.024*scale,.022*scale,gold,{yaw:p.yaw,material:27,solid:false});
    var swish=.031*Math.sin(t*7.5);
    fin("dorsal",[0,.053,-.074],[0,.135,-.047],[0,.069,.051],deep);
    for(var side of [-1,1]){
      var eye=at(side*.052,.018,.103);
      b.ball(id+"-eye-"+side,...eye,.012*scale,.014*scale,.014*scale,[.18,.168,.109],{material:27,solid:false});
      fin("fan-"+side,[swish,0,-.102],[swish+side*.063,.046,-.221],[swish+side*.051,-.048,-.191],side===1?gold:deep);
      var o=side*(.097+.018*Math.sin(t*5.3+side));
      fin("pectoral-"+side,[side*.049,-.009,.043],[o,-.036,-.023],[side*.050,-.006,-.084],deep);
    }
    for(var i=0;i<3;i++){
      b.ball(id+"-scale-patch-"+i,...at((i%2?-1:1)*.053,.031-i*.015,.012-i*.042),.013*scale,.016*scale,.034*scale,
        orange?[.903,.613,.249]:[.845,.519,.327],{yaw:p.yaw,material:27,solid:false});
    }
  }

  function tankModel(b,id,p,time,rested){
    var scale=p.scale,wx=.304,wz=.557,top=.522;
    function at(x,y,z){return local(p,x*scale,y*scale,z*scale);}
    function part(name,x,y,z,w,h,d,tint,options){
      b.part(id+"-"+name,...at(x,y,z),w*scale,h*scale,d*scale,tint,Object.assign({yaw:p.yaw},options||PARTS));
    }
    part("bottom",0,.024,0,.629,.048,1.137,[.316,.321,.269]);
    part("gravel",0,.062,0,.555,.041,1.057,CORK,{material:24,wx:.051,wy:.063,solid:false});
    for(var side of [-1,1]){
      part("side-glass-"+side,side*wx,.279,0,.015,.476,1.118,GLINT,GLASS);
      part("end-glass-"+side,0,.279,side*wz,.612,.476,.015,GLINT,GLASS);
      part("side-rim-"+side,side*wx,top-.011,0,.036,.034,1.148,IRON);
      part("end-rim-"+side,0,top-.011,side*wz,.639,.034,.035,IRON);
      for(var end of [-1,1])part("seal-"+side+"-"+end,side*wx,.276,end*wz,.024,.467,.025,IRON);
    }
    var surface=[[-.286,-.541],[.286,-.541],[.286,.541],[-.286,.541]].map(function(v){
      return at(v[0],.414+v[0]*p.rock+v[1]*p.nudge,v[1]);
    });
    b.triangle(id+"-surface-a",[surface[0],surface[3],surface[2]],[.31,.60,.61],GLASS);
    b.triangle(id+"-surface-b",[surface[0],surface[2],surface[1]],[.31,.60,.61],GLASS);
    for(var i=0;i<4;i++)b.beam(id+"-waterline-"+i,surface[i],surface[(i+1)%4],.009*scale,GLINT,GLASS);
    for(var i=0;i<4;i++){
      var root=at(.203,.083,.337+(i-1.5)*.067),tip=at(.23+Math.sin(time*2.1+i)*.023,.221+i*.026,.305+(i-1.5)*.081);
      var vein=at(.148,.151+i*.017,.34+(i-1.5)*.065);
      b.triangle(id+"-grass-"+i,[root,vein,tip],i%2?[.205,.411,.265]:[.28,.46,.256],{material:4,solid:false});
    }
    for(var i=0;i<2;i++){
      var f=time*(rested?.84:.95)+i*Math.PI,fx=.117*Math.cos(f),fz=.295*Math.sin(f);
      var fish=at(fx,.214+i*.046+Math.sin(f*2)*.02,fz);
      var look=p.yaw+Math.atan2(-.117*Math.sin(f),.295*Math.cos(f));
      goldfish(b,id+"-fish-"+i,{x:fish[0],y:fish[1],z:fish[2],yaw:look},time+i,scale*(i?.73:.97),i===0);
    }
  }

  function Controller(site){
    this.site=site;this.route=routes(site);this.t=0;this.depart=null;this.started=false;this.reserved=false;
    this.current=stateAt(site,this.route,0,null);
  }
  Controller.prototype.update=function(dt,observer,ground,people){
    var site=this.site;
    if(!this.started){
      if(!observer||observer[1]>10||Math.hypot(observer[0]-site.x,observer[2]-site.z)>16)return;
      this.started=true;
    }
    this.t+=dt;
    if(this.depart==null&&this.t>=START_READY){
      var occupied=people.some(function(p){
        var z=p.pose.z-site.z;
        return !p.hidden&&p.pose.y<1.6&&Math.abs(p.pose.x-site.x)<1.27&&z>GATE_N-.35&&z<GATE_S+.35;
      });
      if(!occupied)this.depart=this.t;
    }
    this.current=stateAt(site,this.route,this.t,this.depart,ground);
    this.reserved=this.depart!=null&&this.current.cart.x<2.68;
  };
  Controller.prototype.holds=function(p){
    if(!this.reserved||!p.id.startsWith(this.site.lane+"-"))return false;
    var z=p.pose.z-this.site.z;
    return (p.direction>0&&z>=GATE_N-.79&&z<=GATE_N+.15)||(p.direction<0&&z<=GATE_S+.79&&z>=GATE_S-.15);
  };
  Controller.prototype.blocks=function(p,radius){
    var s=this.site,x=p.x-s.x,z=p.z-s.z;
    if(Math.abs(x)>6.1||Math.abs(z)>8.3||p.y>1.9)return false;
    var c=this.current.cart,yaw=c.yaw,dx=x-c.x,dz=z-c.z,cos=Math.cos(yaw),sin=Math.sin(yaw);
    if(Math.abs(dx*cos-dz*sin)<.36+radius&&Math.abs(dx*sin+dz*cos)<.70+radius)return true;
    return [this.current.pusher,this.current.keeper].some(function(a){return Math.hypot(x-a.x,z-a.z)<radius+.40;});
  };

  Controller.prototype.draw=function(b,camera,visible,worldTime){
    var s=this.site,status=this.current,t=this.started?this.t:worldTime,out={audio:[],events:[],visiblePeople:0,visibleAnimals:0};
    if(!visible({x:s.x,y:2,z:s.z},10,119))return out;
    b.site(s.id+"-models","棉織巷的魚檔與推缸",s.x,s.z,"同一組玻璃、游魚和手推車隨場景時間移動",function(){
      trolley(b,status.cart);
      tankModel(b,"delivery-tank",status.tank,t,status.owner==="stand");
      for(var [i,x] of [3.67,4.97].entries()){
        tankModel(b,"shop-tank-"+i,{x:x,y:1.16,z:-2.57,yaw:EAST,scale:.81,rock:0,nudge:0},t+i*2,true);
        for(var j=0;j<4;j++){
          var rise=(t*1.8+j*.25+i*.18)%1;
          b.ball("aerator-"+i+"-"+j,x+.26+.014*Math.sin(t*2.5+j),1.243+rise*.238,-2.57+.016*j,
            .013,.012,.013,[.61,.76,.70],GLASS);
        }
      }
    });
    out.visibleAnimals=6;
    for(var id of ["pusher","keeper"]){
      var item=status[id],p=Object.assign({},item,{x:item.x+s.x,z:item.z+s.z});
      var d=Math.hypot(p.x-camera[0],p.y-camera[1],p.z-camera[2]);
      Actors.drawPerson(b,s.id+"-"+id,p,PEOPLE[id],item.mode,t,item.speed,d,item.travel);
      out.visiblePeople++;
    }
    var c=status.cart;
    if(c.speed>.09)out.audio.push({id:s.id+"-cart",kind:"cart-rattle",x:s.x+c.x,y:c.y+.31,z:s.z+c.z,
      gain:.29+c.speed*.16,radius:20});
    out.audio.push({id:s.id+"-filter",kind:"water",x:s.x+4.10,y:1.43,z:s.z-2.57,gain:.23,radius:12});
    out.events.push({id:s.id,kind:"street-life",phase:status.phase,label:LABELS[status.phase],x:s.x,y:2,z:s.z,
      range:18,localTime:this.t,owner:status.owner,cart:[s.x+c.x,c.y,s.z+c.z],yaw:c.yaw,reserved:this.reserved});
    return out;
  };
  return Object.freeze({Controller:Controller,PEOPLE_COUNT:Object.keys(PEOPLE).length,ANIMAL_COUNT:6});
});
