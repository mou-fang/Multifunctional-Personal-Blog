/* The geometry shared by West Bay's A2 gate, its aircraft and the passenger camera. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleAirport=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var TERMINAL_X=-1878,TERMINAL_Z=1760,APRON=.24,CABIN_FLOOR=1.95;
  var GATE=Object.freeze({index:1,z:1676,fixedEnd:-2140,deck:2.64,planeX:-2148.12,
    doorZ:10.60,doorX:2.04,doorHalf:.68,span:5.22});
  var STAND=Object.freeze({x:GATE.planeX,y:APRON,z:GATE.z-GATE.doorZ,yaw:0,pitch:0,speed:0,gear:true});
  var LANDING=Object.freeze({x:GATE.fixedEnd+1.16,z:GATE.z});
  var SEAT=Object.freeze({x:1.16,y:CABIN_FLOOR,z:7.65,front:.49});
  var SPAWN=Object.freeze({id:"airport-scenic-gate",name:"西湾空港 · A2 观景航班",x:-1957.2,y:.36,z:GATE.z,yaw:-Math.PI/2,pitch:-.02});

  function gateLayout(b,localZ){
    // Mark the route from the hall to the upper landing without blocking the walking line.
    b.part("a2-gate-panel",-92,7.70,localZ,.13,.85,3.1,"ink");
    b.text("a2-gate-panel-caption","A2",-91.925,7.75,localZ,"ivory",.41,{yaw:Math.PI/2});
    b.part("a2-flight-board",-78,3.03,localZ+4.42,5.7,1.30,.20,"ink",{material:21});
    b.text("a2-flight-number","A2  WB27",-78,3.26,localZ+4.56,"ivory",.30);
    b.text("a2-flight-name","BAY SCENIC",-78,2.81,localZ+4.56,"warm",.25);
    [-1,1].forEach(function(v,i){
      var edgeZ=localZ+v*3.12;
      b.beam("a2-stair-handrail-"+i,[-96,5.90,edgeZ],[-81.68,1.32,edgeZ],.063,"silver");
      b.beam("a2-stair-low-rail-"+i,[-96,5.43,edgeZ],[-81.68,.85,edgeZ],.037,"silver");
      for(var k=0;k<5;k++){
        var s=k/4,x=-95.62+s*13.48,y=4.94-(x+96)*4.58/14.32;
        b.beam("a2-stair-rail-post-"+i+"-"+k,[x,y-.17,edgeZ],[x,y+.95,edgeZ],.064,"stone");
      }
      b.part("a2-flight-board-post-"+i,-78+v*2.41,1.52,localZ+4.42,.07,2.76,.08,"silver");
      b.part("a2-midline-"+i,-74,.372,localZ+v*.81,10,.02,.075,"teal",{material:21,solid:false});
      b.part("a2-bridge-end-guard-"+i,GATE.fixedEnd-TERMINAL_X+.21,GATE.deck+.48,localZ+v*2.61,
        .13,1.03,1.68,"silver",{material:21});
    });
    var standX=GATE.planeX-TERMINAL_X;
    b.part("a2-apron-lead-in",standX-21,.12,localZ-13,76,.24,92,"asphalt",{material:11});
    b.part("a2-apron-centre",standX,.255,localZ-26,.13,.027,47,"gold",{solid:false});
    b.part("a2-apron-stop",standX,.258,GATE.z-TERMINAL_Z+1.5,3.6,.027,.15,"gold",{solid:false});
    b.text("a2-apron-mark","A2",standX,.81,localZ+20,"warm",.48);
  }

  function drawGate(b,flight,camera){
    if(Math.hypot(camera[0]-GATE.fixedEnd,camera[2]-GATE.z)>310)return;
    b.site("west-bay-a2-working-bridge","西湾空港 · A2 伸缩桥",GATE.fixedEnd,GATE.z,"对接同一架观景客机，关门后缩回机坪上方",function(b){
      var travel=flight.bridge,outer=GATE.planeX+GATE.doorX;
      var span=(GATE.fixedEnd-outer-.025)*travel,dz=flight.pose.z+GATE.doorZ-GATE.z;
      if(span>.025){
        var endY=GATE.deck+(APRON+CABIN_FLOOR-GATE.deck)*travel;
        var width=GATE.span,centre=-span/2,y=(GATE.deck+endY)/2,tilt=Math.atan2(GATE.deck-endY,span);
        var length=Math.hypot(span,GATE.deck-endY),panel={roll:tilt,material:21,solid:false};
        b.part("extension-deck",centre,y-.12,0,length+.016,.24,width,"silver",panel);
        b.part("extension-roof",centre,y+2.69,0,length+.016,.20,width+.14,"ivory",panel);
        [-1,1].forEach(function(side){
          b.part("extension-glass-"+side,centre,y+1.30,side*(width/2-.06),length,2.46,.09,"glass",{roll:tilt,material:16,solid:false});
          b.beam("extension-handrail-"+side,[0,GATE.deck+.88,side*2.48],[-span,endY+.88,side*2.48],.066,"teal",{solid:false});
        });
        if(travel>.97){
          var end=outer-GATE.fixedEnd;
          b.part("bellows-header",end+.16,endY+2.17,dz,.34,.22,1.62,"ink",{material:21,solid:false});
          b.part("bellows-threshold",end+.16,endY-.015,dz,.34,.06,1.40,"silver",{material:21,solid:false});
          [-1,1].forEach(function(side){
            b.part("bellows-rail-"+side,end+.25,endY+.99,dz+side*.74,.5,1.99,.13,"ink",{material:21,solid:false});
          });
        }
      }
      if(travel<.98)b.part("gate-safety-rail",.26,GATE.deck+.88,0,.10,.14,3.48,"gold",{material:21});
      b.part("gate-indicator",.55,GATE.deck+2.32,2.88,.14,.20,.34,flight.door===1?"green":"gold",{material:6,emission:.54,solid:false});
    },{kind:"airport-gate"});
  }

  function point(pose,local){
    var [x,y,z]=local,s=Math.sin(pose.yaw),c=Math.cos(pose.yaw),sp=Math.sin(pose.pitch),cp=Math.cos(pose.pitch);
    var up=y*cp-z*sp,forward=y*sp+z*cp;
    return [pose.x+x*c+forward*s,pose.y+up,pose.z-x*s+forward*c];
  }

  function cabin(e,flight,time,A,tint){
    var b=e.b,door=GATE.doorZ,half=GATE.doorHalf,floor=CABIN_FLOOR;
    var metal={material:21},glass={material:16,glyph:" "};
    var light={material:6,emission:.46},roof=[[2.00,3.59],[1.80,4.01],[1.32,4.28],[.76,4.40],[0,4.42]];
    e.part("cabin-floor",[0,floor-.11,-.1],[3.94,.22,29.5],"silver",metal);
    e.part("centre-carpet",[0,floor+.013,-.9],[.91,.023,26.5],[.19,.27,.31],{material:21,wx:.26,wy:.32});
    [-1,1].forEach(function(side){
      var panelStart=-14.8,sections=side===1?[door-half,14.3]:[14.3];
      sections.forEach(function(end,i){
        var centre=(panelStart+end)/2,length=end-panelStart,code=side+"-"+i;
        e.part("wall-lower-"+code,[side*1.99,2.32,centre],[.13,.76,length],"ivory",metal);
        e.part("window-glass-"+code,[side*2.01,3.11,centre],[.063,.83,length],"glass",glass);
        e.part("window-brow-"+code,[side*1.99,3.61,centre],[.13,.25,length],tint,metal);
        e.beam("livery-belt-"+code,[side*2.068,2.67,panelStart],[side*2.068,2.67,end],.105,"teal",metal);
        for(var z=-12.1;z<14;z+=2.12){
          if(z<panelStart+.24||z>end-.24)continue;
          e.part("window-post-"+code+"-"+z,[side*2.022,3.11,z],[.105,.83,.42],tint,metal);
          e.part("window-sill-"+code+"-"+z,[side*1.95,2.72,z+.80],[.094,.11,1.10],"ivory",metal);
        }
        panelStart=door+half;
      });
      for(var i=0;i<roof.length-1;i++){
        var [a,ay]=roof[i],[c,cy]=roof[i+1],id=e.prefix+"cove-"+side+"-"+i;
        var corners=[[side*a,ay,-14.63],[side*c,cy,-14.63],[side*c,cy,14.34],[side*a,ay,14.34]].map(function(p){return e.point(p);});
        b.triangle(id+"a",[corners[0],corners[1],corners[2]],tint,{material:21,solid:false});
        b.triangle(id+"b",[corners[0],corners[2],corners[3]],tint,{material:21,solid:false});
      }
      e.part("overhead-lamp-"+side,[side*.91,4.06,-.95],[.18,.046,25.6],"ivory",light);
      for(var j=0;j<10;j++){
        var at=SEAT.z-j*2.09;
        e.part("overhead-bin-"+side+"-"+j,[side*1.49,3.88,at],[.81,.36,1.93],"ivory",{material:21,roll:side*.17});
        e.part("bin-latch-"+side+"-"+j,[side*1.20,3.72,at],[.08,.034,.28],"silver",metal);
        var x=side*SEAT.x,id2="row-"+j+"-"+side;
        e.part(id2+"-base",[x,floor+.18,at],[.44,.36,.51],"stone",metal);
        e.part(id2+"-pad",[x,floor+.395,at],[.72,.19,.72],j===0?"teal":"blue",{material:13});
        e.part(id2+"-back",[x,floor+.91,at-.355],[.71,1.16,.15],"blue",{pitch:.07,material:13});
        e.part(id2+"-headrest",[x,floor+1.37,at-.267],[.62,.28,.092],"ivory",{material:13});
        [-1,1].forEach(function(arm){
          e.part(id2+"-arm-"+arm,[x+.36*arm,floor+.631,at],[.073,.093,.65],"stone",metal);
        });
        e.part(id2+"-folding-tray",[x,floor+.86,at-.447],[.47,.34,.052],"silver",metal);
        if((j+side+1)%3!==1&&(j!==0||side<0)){
          var profile=A.PROFILES[(j*2+side+9)%A.PROFILES.length];
          A.person(e,id2+"-guest-",profile,"ride",time,0,true,[x,floor+(profile.child?.085:0),at+.056]);
        }
      }
      e.part("flightdeck-side-"+side,[side*1.48,3.09,15.03],[.09,1.29,2.88],"glass",glass);
      e.part("rear-storage-"+side,[side*1.28,2.88,-13.85],[1.24,1.86,1.37],"silver",metal);
    });
    e.part("flightdeck-windshield",[0,3.13,16.57],[2.93,1.28,.08],"glass",{material:16,pitch:-.20});
    e.part("cockpit-instruments",[0,2.93,16.0],[2.74,.24,.51],"ink",metal);
    e.part("flightdeck-bulkhead",[0,3.09,12.42],[3.79,2.28,.20],"stone",metal);
    e.part("aft-bulkhead",[0,3.09,-12.64],[3.78,2.26,.13],"ivory",metal);
    e.part("forward-exit-marker",[1.29,4.04,11.32],[.57,.17,.12],"green",light);
    e.part("port-door-heading",[GATE.doorX,floor+2.17,door],[.14,.21,half*2.04],"ivory",metal);
    [-1,1].forEach(function(side){
      e.part("door-jamb-"+side,[GATE.doorX,floor+1.08,door+side*(half+.035)],[.14,2.14,.073],"silver",metal);
    });
    var opening=flight.door,doorX=GATE.doorX+.21*Math.min(1,opening*4),slide=door-1.47*opening;
    e.part("port-door-base",[doorX,floor+.83,slide],[.135,1.66,half*2],"ivory",metal);
    e.part("port-door-top",[doorX,floor+2.02,slide],[.135,.28,half*2],"ivory",metal);
    e.part("port-door-window",[doorX,floor+1.77,slide],[.092,.29,.49],"glass",glass);
    [-1,1].forEach(function(side){
      e.part("port-door-window-edge-"+side,[doorX,floor+1.77,slide+side*.435],[.137,.30,.39],"ivory",metal);
    });
    e.part("door-handle",[doorX-.086,floor+1.0,slide-.41],[.096,.09,.33],"silver",metal);
    A.person(e,"captain-",A.PROFILES[12],"drive",time,0,true,[-.70,floor,14.62]);
    A.person(e,"first-officer-",A.PROFILES[4],"drive",time,0,true,[.70,floor,14.62]);
  }

  return Object.freeze({TERMINAL_X:TERMINAL_X,TERMINAL_Z:TERMINAL_Z,CABIN_FLOOR:CABIN_FLOOR,GATE:GATE,STAND:STAND,LANDING:LANDING,
    SEAT:SEAT,SPAWN:SPAWN,gateLayout:gateLayout,drawGate:drawGate,cabin:cabin,point:point});
});
