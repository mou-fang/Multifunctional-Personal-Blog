/* Authored cloud banks and airborne wildlife share the city's world clock. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-actors.js"):root.CityShuttleActors,
    node?require("./city-shuttle-helipads"):root.CityShuttleHelipads,
    node?require("./city-shuttle-rotorcraft"):root.CityShuttleRotorcraft);
  if(node)module.exports=api;
  if(root)root.CityShuttleSky=api;
})(typeof window!=="undefined"?window:globalThis,function(Actors,Helipads,Rotorcraft){
  "use strict";
  var TAU=Math.PI*2;
  var PAD=[2518,.34,568];
  var HELICOPTER_ROUTE=[
    [0,PAD,[0,0,0]],[10,PAD,[0,0,0]],[22,[2518,62,568],[0,7,0]],
    [33,[2480,132,720],[-12,3,22]],[52,[1810,158,851],[-38,0,1]],[73,[1030,156,870],[-38,.1,1]],
    [103,[-90,170,902],[-33,0,0]],[129,[-890,149,889],[-23,0,-2]],[143,[-1100,147,798],[0,0,-9]],
    [162,[-800,185,755],[26,1,0]],[193,[320,196,770],[38,0,1]],[226,[1570,183,827],[38,0,0]],
    [249,[2415,165,806],[28,-1,-6]],[259,[2566,137,716],[0,-3,-16]],[270,[2518,64,568],[0,-6,0]],
    [283,PAD,[0,0,0]],[296,PAD,[0,0,0]]
  ];
  // Each row is a cloud lobe: x, y, z, then its three radii.
  var CLOUDS=[
    {id:"west",centre:[-1790,1000,-3280],lobes:[[-345,-22,0,230,86,150],[-134,16,20,276,127,206],[94,39,0,283,149,202],[312,-18,36,212,89,143],[483,-39,24,148,61,109]]},
    {id:"north",centre:[580,1240,-3720],lobes:[[-286,-44,95,277,81,146],[-44,30,8,275,151,173],[182,56,-17,236,153,182],[364,-25,60,214,91,164],[576,-56,38,182,62,117]]},
    {id:"canal",centre:[125,920,-720],lobes:[[-290,-30,16,220,65,126],[-102,23,-18,234,114,155],[79,49,-17,193,125,137],[241,-5,38,189,87,131],[400,-37,12,167,52,119]]},
    {id:"harbor",centre:[2600,1170,-1740],lobes:[[-347,-21,12,306,73,163],[-75,32,-4,281,119,180],[150,69,11,246,133,169],[325,-13,-10,217,79,151],[510,-29,44,162,66,120]]},
    {id:"sea",centre:[4410,1090,760],lobes:[[-160,-22,-184,243,73,225],[10,55,13,288,142,282],[-76,7,242,218,89,212],[58,-34,454,212,63,190]]},
    {id:"wetland",centre:[2320,900,3070],lobes:[[-265,-24,12,189,65,127],[-89,35,-16,211,127,158],[103,52,44,244,142,166],[335,-21,40,213,78,140]]},
    {id:"west-bay",centre:[-2770,1050,2780],lobes:[[-202,-17,-39,204,92,174],[-12,26,19,247,134,193],[216,-21,29,196,69,147],[390,-45,35,164,58,110]]},
    {id:"offshore",centre:[-4380,1310,-150],lobes:[[0,8,-283,239,106,273],[53,49,-66,259,136,275],[-23,0,176,211,102,241],[79,-27,391,173,73,178]]}
  ];
  var FLOCKS=[
    {id:"flower-gulls",x:1025,y:132,z:866,rx:76,rz:46,period:43,phase:.28,count:6,size:1.1},
    {id:"west-river",x:-1210,y:65,z:850,rx:214,rz:83,period:66,phase:1.6,count:6,size:1},
    {id:"lake-swifts",x:-2308,y:31,z:-856,rx:99,rz:68,period:35,phase:1.5,count:5,size:.72},
    {id:"wetland-herons",x:2250,y:44,z:2422,rx:130,rz:94,period:59,phase:2.3,count:4,size:1.38},
    {id:"port-gulls",x:2490,y:56,z:777,rx:178,rz:82,period:57,phase:.8,count:6,size:1.08},
    {id:"tide-cape-gulls",x:635,y:44,z:3044,rx:91,rz:57,period:47,phase:.72,count:7,size:1.08}
  ];
  function sampleFlight(keys,time,phase){
    var period=keys[keys.length-1][0];
    var local=((time+(phase||0))%period+period)%period;
    var index=1;
    while(local>=keys[index][0])index++;
    var a=keys[index-1],b=keys[index],duration=b[0]-a[0],t=(local-a[0])/duration,t2=t*t,t3=t2*t;
    var position=[],velocity=[];
    for(var i=0;i<3;i++){
      position.push((2*t3-3*t2+1)*a[1][i]+(t3-2*t2+t)*duration*a[2][i]+(-2*t3+3*t2)*b[1][i]+(t3-t2)*duration*b[2][i]);
      velocity.push((6*t2-6*t)*(a[1][i]-b[1][i])/duration+(3*t2-4*t+1)*a[2][i]+(3*t2-2*t)*b[2][i]);
    }
    return {position:position,velocity:velocity};
  }
  function helicopterPose(time){
    var sample=sampleFlight(HELICOPTER_ROUTE,time,72),p=sample.position,v=sample.velocity;
    var horizontal=Math.hypot(v[0],v[2]),idle=-.24;
    var delta=(Math.atan2(v[0],v[2])-idle+3*Math.PI)%TAU-Math.PI;
    return {x:p[0],y:p[1],z:p[2],yaw:idle+delta*Math.min(1,horizontal/8),pitch:.086*Math.min(1,horizontal/36),speed:Math.hypot(...v)};
  }
  function author(b){
    b.site("port-heliport","东港滨江救援停机坪",PAD[0],PAD[2],"城市救援机垂直起降，标识、边灯和步道与东港滨水连通",function(b){
      b.part("heliport-apron",0,.17,0,52,.34,58,"asphalt",{material:11});
      b.part("waterside-approach",0,.18,56,7,.36,58,"stone",{material:2});
      b.cylinder("landing-circle",0,.352,0,16.2,.028,16.2,"ivory",{solid:false});
      b.cylinder("landing-field",0,.372,0,15.15,.028,15.15,"teal",{solid:false});
      [-3.5,3.5].forEach(function(x,i){b.part("H-mark-upright-"+i,x,.398,0,1.25,.016,11,"ivory",{solid:false});});
      b.part("H-mark-crossbar",0,.398,0,7,.016,1.4,"ivory",{solid:false});
      [[-23,-24],[23,-24],[-23,24],[23,24]].forEach(function(p,i){b.light("pad-edge-"+i,p[0],.55,p[1],"gold",7,{emission:.65});});
      b.part("windsock-pole",-23,4.0,-18,.16,7.6,.16,"silver");
      b.beam("windsock",[-23,7.73,-18],[-25.6,7.2,-19.6],.48,"red",{solid:false});
    },{kind:"airport"});
    Helipads.author(b);
  }
  function drawClouds(b,time,camera){
    var count=0;
    CLOUDS.forEach(function(bank,i){
      var p=bank.centre,x=p[0]+Math.sin(time*.0018+i*.62)*186,z=p[2]+Math.sin(time*.0011+i*.73)*115;
      if(Math.hypot(x-camera[0],p[1]-camera[1],z-camera[2])>8800)return;
      b.site("cloud-"+bank.id,"积云",x,z,"随风缓慢移动、可以飞近的立体云团",function(b){
        bank.lobes.forEach(function(lobe,n){
          b.ball("lobe-"+n,lobe[0],p[1]+lobe[1],lobe[2],lobe[3],lobe[4],lobe[5],[.97,.982,1],{material:17,solid:false});
        });
      });
      count++;
    });
    return count;
  }
  function birdPose(flock,time,index){
    var angle=time*TAU/flock.period+flock.phase-index*.065;
    var ring=1+(index%3-1)*.095,flap=Math.sin(time*(flock.size>1.2?5.4:9.6)+index*1.45);
    return {x:flock.x+Math.cos(angle)*flock.rx*ring,z:flock.z+Math.sin(angle)*flock.rz*ring,
      y:flock.y+(index%3-1)*4+Math.sin(angle*2+.32)*7+flap*.25,
      yaw:Math.atan2(-Math.sin(angle)*flock.rx,Math.cos(angle)*flock.rz),flap:flap,size:flock.size*(1+(index%3-1)*.06)};
  }
  function drawBird(b,id,p){
    b.site("bird-"+id,"飞鸟",p.x,p.z,"翼根、翼尖和尾羽随真实飞行方向及拍翼节奏运动",function(b){
      var e=new Actors.Emitter(b,p,id+"-"),s=p.size;
      e.ball("body",[0,0,0],[s*.19,s*.18,s*.58],"ivory",{material:18,glyph:p.flap<-.40?"^":p.flap>.50?"v":"w"});
      e.ball("head",[0,.09*s,.43*s],[.145*s,.14*s,.19*s],"ivory");
      e.ball("beak",[0,.075*s,.64*s],[.06*s,.052*s,.15*s],"gold");
      function face(name,points,tint){
        b.triangle(id+"-"+name,points.map(function(v){return e.point(v.map(function(n){return n*s;}));}),tint,{solid:false});
      }
      [-1,1].forEach(function(side){
        var shoulder=[side*.10,.045,.30],mid=[side*.85,p.flap*.45,.07],tip=[side*1.62,p.flap*.77,-.39],trailing=[side*.82,p.flap*.44,-.53],root=[side*.12,-.025,-.26];
        face("wing-root-"+side,[shoulder,mid,root],"ivory");
        face("wing-trailing-"+side,[root,mid,trailing],"silver");
        face("wing-tip-"+side,[mid,tip,trailing],"roof");
      });
      face("tail",[[0,.025,-.18],[-.36,.07,-.91],[.36,.07,-.91]],"silver");
    });
  }
  function draw(b,time,camera,training,firstPerson,playerProfile){
    var audio=[],metrics={clouds:drawClouds(b,time,camera),birds:0,helicopters:0};
    FLOCKS.forEach(function(flock){
      var leader=birdPose(flock,time,0),distance=Math.hypot(leader.x-camera[0],leader.y-camera[1],leader.z-camera[2]);
      if(distance>1850)return;
      for(var i=0;i<flock.count;i++)drawBird(b,flock.id+"-"+i,birdPose(flock,time,i));
      metrics.birds+=flock.count;
      if(distance<240)audio.push({id:flock.id,kind:"birds",x:leader.x,y:leader.y,z:leader.z,radius:240,gain:.45,pitch:1.1/flock.size});
    });
    var helicopter=helicopterPose(time),distance=Math.hypot(helicopter.x-camera[0],helicopter.y-camera[1],helicopter.z-camera[2]);
    if(distance<5200){
      Rotorcraft.author(b,"rescue-helicopter",helicopter,time,distance,{pilot:Actors.PROFILES[12]});
      metrics.helicopters++;
      if(distance<950)audio.push({id:"rescue-rotor",kind:"helicopter",x:helicopter.x,y:helicopter.y+4,z:helicopter.z,radius:950,gain:.77,pitch:1+helicopter.speed*.004});
    }
    if(training){
      var rotor=training.display(time),pose=rotor.pose,active=Boolean(training.vehicle());
      var range=Math.hypot(pose.x-camera[0],pose.y-camera[1],pose.z-camera[2]);
      if(range<5200){
        Rotorcraft.author(b,rotor.id,pose,time,range,{training:true,pilot:active?playerProfile:null,hidePilot:active&&firstPerson});
        metrics.helicopters++;
        if(range<950&&pose.spool>.028)audio.push({id:rotor.id+"-rotor",kind:"helicopter",x:pose.x,y:pose.y+3.7,z:pose.z,
          radius:950,gain:.76*pose.spool,pitch:.64+pose.spool*.38+rotor.speed*.0033+Math.max(0,pose.vertical)*.013});
      }
    }
    return {audio:audio,metrics:metrics};
  }
  return Object.freeze({author:author,draw:draw,drawBird:drawBird,sampleFlight:sampleFlight,helicopterPose:helicopterPose,helipads:Helipads});
});
