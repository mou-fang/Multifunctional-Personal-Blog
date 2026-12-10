/* The counter serves the same resident each time their walking route reaches it. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-mill-sites.js"):root.CityShuttleMillSites,
    node?require("./city-shuttle-actors.js"):root.CityShuttleActors);
  if(node)module.exports=api;
  if(root)root.CityShuttleMill=api;
})(typeof window!=="undefined"?window:globalThis,function(Sites,Actors){
  "use strict";
  var ID=Sites.ID,FLOOR=Sites.FLOOR,M=Sites.MILL,C=Sites.COUNTER;
  var CUSTOMER=ID+"-sweet-bowl-0",WEST=-Math.PI/2,NORTH=Math.PI;
  var GRANITE=[.535,.535,.491],IRON=[.401,.479,.396],OXIDE=[.494,.331,.217],BRASS=[.642,.526,.294];
  var STEEL={material:21,solid:false},ROCK={material:27,solid:false},PAPER={material:26,solid:false};
  var COOK=Object.assign({},Actors.PROFILES[7],{apron:true,worn:true,elder:false,hat:"ivory",top:[.547,.439,.319],height:1.67});
  var SELLER=Object.assign({},Actors.PROFILES[21],{cat:true,top:[.483,.592,.472],apron:true,height:1.68});

  function clamp(f){return Math.max(0,Math.min(1,f));}
  function ease(f){f=clamp(f);return f*f*(3-2*f);}
  function lerp(a,b,f){return a+(b-a)*f;}
  function pose(site,x,y,z,yaw){return {x:site.x+x,y:y,z:site.z+z,yaw:yaw};}
  function point(p,x,y,z){var s=Math.sin(p.yaw),c=Math.cos(p.yaw);return [p.x+x*c+z*s,p.y+y,p.z-x*s+z*c];}
  function hands(p,targets,weight){
    var s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    p.handTargets=targets.map(function(pt,i){
      if(!pt)return null;
      var dx=pt[0]-p.x,dz=pt[2]-p.z;
      return [lerp(i?.225:-.225,dx*c-dz*s,weight),lerp(.96,pt[1]-p.y,weight),lerp(.075,dx*s+dz*c,weight)];
    });
  }
  function crank(t){
    var a=t*1.58+.36*Math.sin(t*.82);
    return {a:a,y:M.axisY+.238*Math.sin(a),z:M.axisZ+.238*Math.cos(a)};
  }
  function grinding(b,site,turn,t){
    b.site(ID+"-grinder","石磨与手摇曲柄",site.x,site.z,"手、木柄、石磨的刻线和出浆嘴一起动作",function(b){
      b.cylinder("turning-upper-stone",M.x,FLOOR+1.096,M.z,.631,.199,.631,GRANITE,Object.assign({yaw:turn.a*.72,wx:.31,wy:.32},ROCK));
      b.cylinder("turned-hopper-base",M.x,FLOOR+1.254,M.z,.205,.217,.205,[.374,.383,.334],Object.assign({parameter:1.18},STEEL));
      b.cylinder("hopper-collar",M.x,FLOOR+1.401,M.z,.257,.116,.257,[.526,.553,.470],STEEL);
      b.cylinder("hopper-soybeans",M.x,FLOOR+1.458,M.z,.218,.011,.218,[.687,.562,.325],ROCK);
      for(var i=0;i<6;i++){
        var angle=turn.a*.72+i*Math.PI/3;
        var start=[M.x+.29*Math.cos(angle),FLOOR+1.199,M.z+.29*Math.sin(angle)];
        var end=[M.x+.583*Math.cos(angle+.17),FLOOR+1.199,M.z+.583*Math.sin(angle+.17)];
        b.beam("moving-groove-"+i,start,end,.021,[.42,.441,.398],STEEL);
        b.ball("bean-"+i,M.x+.141*Math.cos(i*2.51),FLOOR+1.478+(i%2)*.006,M.z+.138*Math.sin(i*2.51),.032,.022,.03,
          i%2?[.697,.594,.381]:[.723,.659,.459],ROCK);
      }
      b.cylinder("side-flywheel",M.axisX-.069,M.axisY,M.axisZ,.269,.092,.269,IRON,{roll:Math.PI/2,material:21,solid:false});
      b.beam("crank-arm",[M.axisX,M.axisY,M.axisZ],[M.axisX,turn.y,turn.z],.092,OXIDE,STEEL);
      b.beam("crank-wooden-grip",[M.axisX-.019,turn.y,turn.z],[M.axisX+.172,turn.y,turn.z],.081,BRASS,PAPER);
      b.beam("spout-lip",[M.x,FLOOR+.930,M.z+.641],[M.x,FLOOR+.856,M.z+.871],.118,IRON,STEEL);
      b.cylinder("soymilk-stream",M.x,FLOOR+.729,M.z+.872,.012,.225,.014,[.82,.79,.64],ROCK);
      for(var j=0;j<3;j++){
        var f=(t*4.1+j/3)%1;
        b.ball("drip-"+j,M.x+.011*Math.sin(t+j),FLOOR+.857-.264*f,M.z+.874+.023*f,.021,.022,.018,[.882,.837,.701],ROCK);
      }
      b.cylinder("warm-milk-surface",M.x,FLOOR+.611,M.z+.88,.307,.011,.211,[.729,.704,.56],ROCK);
    });
  }
  function packageAt(site,customer,age,owned){
    if(owned){
      return {x:customer.x+Math.sin(customer.yaw)*.438,y:customer.y+.882,z:customer.z+Math.cos(customer.yaw)*.438,yaw:customer.yaw};
    }
    var p=pose(site,C.x,C.y,lerp(C.z+.244,C.z-.311,ease((age-.55)/1.47)),0);
    var lift=ease((age-2.09)/1.21);
    p.x=lerp(p.x,customer.x+Math.sin(customer.yaw)*.438,lift);
    p.y=lerp(p.y,customer.y+.882,lift)+Math.sin(lift*Math.PI)*.062;
    p.z=lerp(p.z,customer.z+Math.cos(customer.yaw)*.438,lift);
    return p;
  }
  function bowl(b,p){
    b.site(ID+"-paper-bowl","封好的紙碗",p.x,p.z,"從豆花窗口交到客人手上的同一只紙碗",function(){
      b.cylinder("base",0,p.y+.017,0,.137,.034,.134,[.585,.482,.339],PAPER);
      b.cylinder("kraft-sleeve",0,p.y+.077,0,.158,.118,.152,[.697,.580,.392],{parameter:1.18,material:26,solid:false});
      b.cylinder("rolled-paper-rim",0,p.y+.144,0,.167,.031,.162,[.789,.737,.587],PAPER);
      b.cylinder("lid",0,p.y+.166,0,.157,.021,.154,[.847,.796,.632],PAPER);
      b.part("red-stamp",0,p.y+.179,0,.094,.006,.077,[.649,.347,.241],Object.assign({yaw:p.yaw+.18},STEEL));
      b.part("paper-tab",Math.sin(p.yaw)*.137,p.y+.165,Math.cos(p.yaw)*.137,.079,.027,.091,[.792,.739,.584],Object.assign({yaw:p.yaw},PAPER));
    });
  }
  function Controller(site,people){
    this.site=site;this.customer=people.find(function(p){return p.id===CUSTOMER;});
    this.current=null;this.ownedUntil=-1;this.orders=0;this.buying=false;
    this.update(0);
  }
  Controller.prototype.update=function(t){
    var customer=this.customer,buying=customer?.activity==="buy"&&customer.waiting>0;
    var age=buying?customer.path.visit.seconds-customer.waiting:-1;
    if(buying&&!this.buying){this.orders++;this.ownedUntil=-1;}
    if(age>=3.3)this.ownedUntil=t+17;
    this.buying=buying;
    var owned=t<this.ownedUntil;
    var load=buying||owned?packageAt(this.site,customer.pose,age,owned):null;
    this.current={turn:crank(t),load:load,age:age,owner:owned?"customer":load?"counter":null};
  };
  Controller.prototype.decorate=function(person,p){
    if(person!==this.customer)return;
    var s=this.current,load=s.load;
    if(!load||s.age>=0&&s.age<2.07)return;
    var f=s.owner==="customer"?1:ease((s.age-2.07)/.91);
    hands(p,[point(load,-.128,.09,0),point(load,.128,.09,0)],f);
    if(this.buying)p.lookYaw=0;
  };
  Controller.prototype.draw=function(b,camera,inView,t){
    var site=this.site,s=this.current,result={audio:[],events:[],visiblePeople:0},turn=s.turn;
    var mill=pose(site,M.x,FLOOR,M.z,0),register=pose(site,C.x,FLOOR,C.z,0);
    if(!inView(register,14,167))return result;
    var cook=pose(site,3.43,FLOOR,4.91,WEST),seller=pose(site,C.x,FLOOR,7.763,NORTH);
    var mDistance=Math.hypot(camera[0]-mill.x,camera[1]-mill.y,camera[2]-mill.z);
    var cDistance=Math.hypot(camera[0]-register.x,camera[1]-register.y,camera[2]-register.z);
    if(mDistance<134){
      grinding(b,site,turn,t);
      hands(cook,[site.world([M.axisX+.095,turn.y,turn.z]),site.world([3.019,FLOOR+.873,M.z-.207])],1);
      cook.lookYaw=.148*Math.sin(turn.a);
      Actors.drawPerson(b,ID+"-miller",cook,COOK,"wait",t,0,mDistance,0);
      result.visiblePeople++;
    }
    if(cDistance<134){
      if(s.age>=0&&s.age<2.09){
        var touch=ease(s.age/.55)*(1-ease((s.age-1.27)/.77)),z=Math.max(s.load.z+.088,site.z+7.043);
        seller.inspect=.22*touch;
        hands(seller,[[register.x+.128,C.y+.076,z],[register.x-.128,C.y+.078,z]],touch);
      }
      Actors.drawPerson(b,ID+"-seller",seller,SELLER,s.age>=2.1?"talk":"wait",t,0,cDistance,0);
      if(s.load)bowl(b,s.load);
      result.visiblePeople++;
    }
    if(mDistance<13)result.audio.push({id:ID+"-mill",kind:"machinery",x:mill.x,y:mill.y+.96,z:mill.z,radius:13,gain:.17,pitch:.62});
    var phase=s.age<0?"grinding":s.age<2.09?"serving":s.age<3.30?"taking":"served";
    var text={grinding:"穿樓豆坊 · 一邊磨豆一邊通行",serving:"金鍊街坊等一碗豆花",taking:"貓耳店員遞出紙碗",served:"街坊接過豆花 · 折巷照常通行"};
    result.events.push({id:ID,kind:"street-life",phase:phase,label:text[phase],range:20,x:register.x,y:2.10,z:register.z,orders:this.orders});
    return result;
  };
  return Object.freeze({Controller:Controller,PEOPLE_COUNT:2});
});
