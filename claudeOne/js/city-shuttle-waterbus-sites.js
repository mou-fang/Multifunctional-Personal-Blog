/* The two working terminals and the coordinates used by the along-river service. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleWaterBusSites=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";

  var INDEX=2,ID="water-bus-"+INDEX,LABEL="沿江 3 号水巴";
  var WATER=-.13,MAIN=1.32,UPPER=4.30,FLOOR=WATER+MAIN,STREET=.36;
  var WIDTH=4.55,LENGTH=13.25,LANE=948,PIER_GAP=5.54;
  var DWELL=29,SAIL=69,OPEN=1.75,CLOSE=1.85,INITIAL_DOCK_AGE=4.5;
  var STAIR=Object.freeze({x:2.48,from:-9.50,to:.06,width:1.48,steps:18});
  var HELMS=Object.freeze({
    "1":Object.freeze({x:-.68,y:UPPER,z:2.68,direction:1}),
    "-1":Object.freeze({x:-.68,y:UPPER,z:-2.68,direction:-1})
  });
  var STONE={material:24,wx:.82,wy:.66},TREAD={material:22,wx:.21,wy:.27};
  var STEEL={material:21},GLASS={material:16,solid:false},PAINT={material:21,solid:false};
  var CREAM=[.77,.79,.71],GOLD=[.72,.53,.24],DEEP=[.165,.274,.31],INK=[.125,.212,.244];
  var BRIDGE=[.39,.45,.44],LIGHT=[.88,.81,.62];

  function port(short,name,english,x,edge,fresh){
    var id="water-bus-"+short,spawn=Object.freeze({id:id+"-helm",name:name+" · 水巴驾驶交班",
      x:x-.68,y:FLOOR,z:edge+4.20,yaw:0,pitch:-.045});
    return Object.freeze({id:id,name:name,english:english,x:x,edge:edge,z:edge-PIER_GAP,
      deck:FLOOR,spawn:spawn,fresh:fresh});
  }
  var PORTS=Object.freeze([
    port("flower","花城水上巴士","FLOWER CITY",1346,984.50,false),
    port("raffles","朝天门客运码头","CHAOTIANMEN",2270,986.50,true)
  ]);
  var SPAWNS=Object.freeze(PORTS.map(function(p){return p.spawn;}));
  function clamp(t){return Math.max(0,Math.min(1,t));}
  function smooth(t){var f=clamp(t);return f*f*(3-2*f);}
  function mix(a,b,t){return a+(b-a)*t;}
  function berth(i){return PORTS[i];}
  function shoreZ(x){
    var [west,east]=PORTS;
    return LANE+(west.z-LANE)*(1-smooth((x-west.x)/118))+(east.z-LANE)*(1-smooth((east.x-x)/126));
  }
  var [west,east]=PORTS;
  var ROUTE=Object.freeze({type:"ferry",width:6,
    points:Object.freeze([west.x,west.x+28,west.x+59,west.x+118,east.x-126,east.x-66,east.x-33,east.x].map(function(x){
      return Object.freeze([x,WATER,shoreZ(x)]);
    }))});
  var WALKS=Object.freeze(PORTS.map(function(p){
    return Object.freeze({type:"walk",width:6.6,points:Object.freeze([[p.x,STREET,1050],[p.x,STREET,1034],[p.x,FLOOR,p.edge+9.4],[p.x,FLOOR,p.edge+1]])});
  }));
  function local(boat,x,y,z){
    var c=Math.cos(boat.yaw),s=Math.sin(boat.yaw);
    return [boat.x+x*c+z*s,boat.y+y,boat.z-x*s+z*c];
  }
  function schedule(time){
    var span=DWELL+SAIL,cycle=2*span,t=((time%cycle)+cycle)%cycle;
    var from=t<span?0:1,to=1-from,direction=from===0?1:-1,age=t-from*span;
    var a=berth(from),b=berth(to),x=a.x,z=a.z,yaw=Math.PI/2,speed=0,doors=0;
    if(age<DWELL){
      doors=Math.min(smooth(age/OPEN),smooth((DWELL-age)/CLOSE));
      return {x:x,y:WATER,z:z,yaw:yaw,speed:0,direction:direction,
        berth:from,next:to,doors:doors,dockAge:age,arrival:true,phase:age<OPEN?"berthing":age>DWELL-CLOSE?"casting":"docked"};
    }
    var run=age-DWELL,entry=6.6,distance;
    if(run<entry)distance=run*run/(2*entry);
    else if(run>SAIL-entry)distance=SAIL-entry-(SAIL-run)**2/(2*entry);
    else distance=run-entry/2;
    x=mix(a.x,b.x,distance/(SAIL-entry));
    z=shoreZ(x);
    yaw=Math.atan2(1,shoreZ(x+.5)-shoreZ(x-.5));
    var grade=(shoreZ(x+.5)-shoreZ(x-.5));
    speed=Math.min(1,run/entry,(SAIL-run)/entry)*Math.abs(b.x-a.x)/(SAIL-entry)*Math.hypot(1,grade);
    return {x:x,y:WATER+Math.sin(time*1.7)*.065*clamp(speed/5),z:z,yaw:yaw,
      speed:speed,direction:direction,berth:null,next:to,doors:0,dockAge:0,phase:"sailing"};
  }
  function stairY(z){return mix(MAIN,UPPER,clamp((z-STAIR.from)/(STAIR.to-STAIR.from)));}
  function apron(b,port){
    var edge=port.edge,nose=edge+10.1,runEnd=1033.7,gate=port.fresh?6.6:6.8,
      finish=port.fresh?[.47,.55,.54]:[.495,.487,.40],roof=port.fresh?[.39,.57,.57]:[.52,.386,.239];
    b.part("quay-float",0,FLOOR-.39,edge+5.23,51,.78,10.46,finish,STONE);
    b.part("low-deck",0,STREET-.20,(edge+10.2+1033.3)/2,64,.40,1033.3-edge-10.2,finish,STONE);
    var grade=Math.atan((FLOOR-STREET)/(runEnd-nose));
    b.part("access-grade",0,(FLOOR+STREET)/2-.084,(nose+runEnd)/2,gate,.168,
      Math.hypot(FLOOR-STREET,runEnd-nose)+.16,CREAM,{...TREAD,pitch:grade});
    b.part("land-connection",0,STREET-.173,1043.06,gate+.18,.346,18.9,finish,STONE);
    b.part("ramp-top-overlap",0,FLOOR-.039,nose,.01+gate,.078,.47,CREAM,TREAD);
    b.part("berth-edge",0,FLOOR-.195,edge+.134,50.9,.38,.265,DEEP,STEEL);
    for(var lane of [-1,1]){
      for(var z of [nose+.45,1010.3,1020.6,1032.8]){
        var y=mix(FLOOR,STREET,clamp((z-nose)/(runEnd-nose)));
        b.part("ramp-post-"+lane+"-"+z,lane*(gate/2-.085),y+.55,z,.10,1.1,.1,DEEP,STEEL);
      }
      b.beam("slope-rail-"+lane,[lane*(gate/2-.085),FLOOR+1.07,nose],
        [lane*(gate/2-.085),STREET+1.07,runEnd],.091,DEEP,STEEL);
      b.beam("head-rail-"+lane,[lane*1.65,FLOOR+1.05,edge+.21],[lane*25.18,FLOOR+1.05,edge+.21],.095,DEEP,STEEL);
      b.beam("head-knee-"+lane,[lane*1.65,FLOOR+.55,edge+.21],[lane*25.18,FLOOR+.55,edge+.21],.065,DEEP,STEEL);
      for(var i=0;i<8;i++){
        var x=lane*(1.65+i*3.34);
        b.part("quay-post-"+lane+"-"+i,x,FLOOR+.56,edge+.21,.112,1.12,.112,DEEP,STEEL);
      }
      for(var x of [5.2,11.5,19.3,23.6]){
        b.cylinder("pile-"+lane+"-"+x,lane*x,-.84,edge+1.13,.41,2.94,.42,INK,STEEL);
        b.part("steel-fender-"+lane+"-"+x,lane*x,FLOOR-.49,edge+.07,.595,.52,.20,INK,STEEL);
      }
      b.cylinder("bollard-"+lane,lane*6.6,FLOOR+.19,edge+1.14,.143,.38,.143,INK,STEEL);
      b.cylinder("bollard-cap-"+lane,lane*6.6,FLOOR+.40,edge+1.14,.189,.082,.189,GOLD,STEEL);
      b.part("crew-mark-"+lane,-.68+lane*.46,FLOOR+.01,edge+4.20,.055,.014,1.35,GOLD,PAINT);
    }
    for(var i=0;i<13;i++){
      b.part("warning-rib-"+i,(i-6)*.228,FLOOR+.01,edge+.56,.19,.012,.68,GOLD,PAINT);
    }
    var wing=port.fresh?12.8:-13.4,shelter=edge+6.68;
    b.part("canopy",wing,FLOOR+3.31,shelter,17.2,.268,5.3,roof,STEEL);
    b.part("canopy-fascia",wing,FLOOR+3.24,shelter-2.67,17.22,.36,.16,DEEP,STEEL);
    b.part("canopy-panel",wing,FLOOR+1.8,shelter+2.38,12.3,2.68,.083,BRIDGE,GLASS);
    b.text("station-lettering",port.english,wing,FLOOR+3.24,shelter-2.77,CREAM,.37,{yaw:Math.PI});
    b.part("bench",wing,FLOOR+.53,shelter+1.61,6.5,.132,.53,roof,STEEL);
    b.part("bench-back",wing,FLOOR+.82,shelter+1.89,6.5,.46,.11,DEEP,STEEL);
    for(var i of [-1,1]){
      b.cylinder("canopy-column-"+i,wing+i*8.28,FLOOR+1.65,shelter+1.94,.16,3.30,.16,DEEP,STEEL);
      b.part("bench-support-"+i,wing+i*1.82,FLOOR+.255,shelter+1.61,.31,.51,.43,INK,STEEL);
    }
    b.light("shelter-light",wing,FLOOR+3.03,shelter,LIGHT,22,{emission:1.12});
    b.part("crew-board-foot",-2.2,FLOOR+.06,edge+4.21,.48,.12,.54,INK,STEEL);
    b.cylinder("crew-board-post",-2.2,FLOOR+.78,edge+4.21,.047,1.56,.047,DEEP,STEEL);
    b.part("crew-board",-2.2,FLOOR+1.58,edge+4.21,1.00,.32,.16,DEEP,STEEL);
    b.text("crew-board-land-label","CREW 03",-2.2,FLOOR+1.59,edge+4.289,CREAM,.105);
    b.text("crew-board-river-label","CREW 03",-2.2,FLOOR+1.59,edge+4.131,CREAM,.105,{yaw:Math.PI});
    b.part("platform-gate-clear",.62,FLOOR+.008,edge+6.7,.051,.014,4.3,GOLD,PAINT);
  }
  function author(b){
    for(var port of PORTS)b.site(port.id,port.name,port.x,0,
      "滨江步道经低坡接到有盖候船平台，登船口与沿江三号水巴的登船桥相接。",function(site){apron(site,port);},
      {kind:"dock",bounds:[port.x-32,port.x+32,port.edge,1052.5]});
    b.site(ID+"-fairway","花城至朝天门沿江航标",west.x,LANE,"六组浮标沿主江隔开靠码头的浮台与公共航道。",function(b){
      for(var [i,step] of [.085,.247,.416,.585,.754,.914].entries()){
        var x=(east.x-west.x)*step,z=shoreZ(west.x+x)-LANE;
        for(var side of [-1,1]){
          var lane=z+side*15.15,prefix="marker-"+i+"-"+side+"-";
          var tint=side>0?[.708,.305,.166]:[.245,.501,.428];
          b.cylinder(prefix+"hull",x,-.48,lane,.59,.365,.59,tint,PAINT);
          b.cylinder(prefix+"skirt",x,-.313,lane,.62,.09,.62,CREAM,PAINT);
          b.beam(prefix+"left-strut",[x-.35,-.23,lane],[x,1.07,lane],.058,tint,PAINT);
          b.beam(prefix+"right-strut",[x+.35,-.23,lane],[x,1.07,lane],.058,tint,PAINT);
          b.part(prefix+"light",x,1.13,lane,.117,.157,.114,tint,{material:6,emission:1.25,solid:false});
        }
      }
    },{kind:"ferry-navigation"});
  }
  return Object.freeze({INDEX:INDEX,ID:ID,LABEL:LABEL,WATER:WATER,MAIN:MAIN,UPPER:UPPER,FLOOR:FLOOR,
    WIDTH:WIDTH,LENGTH:LENGTH,LANE:LANE,DWELL:DWELL,SAIL:SAIL,OPEN:OPEN,CLOSE:CLOSE,INITIAL_DOCK_AGE:INITIAL_DOCK_AGE,
    STAIR:STAIR,HELMS:HELMS,PORTS:PORTS,SPAWNS:SPAWNS,ROUTE:ROUTE,WALKS:WALKS,
    author:author,schedule:schedule,local:local,stairY:stairY});
});
