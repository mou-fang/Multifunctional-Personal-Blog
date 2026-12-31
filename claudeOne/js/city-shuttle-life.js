/* Authored activity and traffic schedules driven by the city clock. */
(function(root,factory){var node=typeof module==="object"&&module.exports,api=factory(node?require("./city-shuttle-geometry.js"):root.CityShuttleGeometry,node?require("./city-shuttle-streets.js"):root.CityShuttleStreets,node?require("./city-shuttle-actors.js"):root.CityShuttleActors,node?require("./city-shuttle-transit.js"):root.CityShuttleTransit,node?require("./city-shuttle-sky.js"):root.CityShuttleSky,node?require("./city-shuttle-fabric.js"):root.CityShuttleFabric,node?require("./city-shuttle-events.js"):root.CityShuttleEvents,node?require("./city-shuttle-zoo.js"):root.CityShuttleZoo,node?require("./city-shuttle-wildlife.js"):root.CityShuttleWildlife,node?require("./city-shuttle-club.js"):root.CityShuttleClub,node?require("./city-shuttle-golf.js"):root.CityShuttleGolf,node?require("./city-shuttle-pets.js"):root.CityShuttlePets,node?require("./city-shuttle-wetland-walks.js"):root.CityShuttleWetlandWalks,node?require("./city-shuttle-deer-escape.js"):root.CityShuttleDeerEscape,node?require("./city-shuttle-street-care-sites.js"):root.CityShuttleStreetCareSites,node?require("./city-shuttle-street-care.js"):root.CityShuttleStreetCare,node?require("./city-shuttle-boardroom-sites.js"):root.CityShuttleBoardroomSites,node?require("./city-shuttle-boardroom.js"):root.CityShuttleBoardroom,node?require("./city-shuttle-rain-sites.js"):root.CityShuttleRainSites,node?require("./city-shuttle-rain.js"):root.CityShuttleRain,node?require("./city-shuttle-woodland-sites.js"):root.CityShuttleWoodlandSites,node?require("./city-shuttle-woodland.js"):root.CityShuttleWoodland,node?require("./city-shuttle-linen-sites.js"):root.CityShuttleLinenSites,node?require("./city-shuttle-linen.js"):root.CityShuttleLinen,node?require("./city-shuttle-flower-bus-sites.js"):root.CityShuttleFlowerBusSites,node?require("./city-shuttle-flower-bus.js"):root.CityShuttleFlowerBus,node?require("./city-shuttle-opening.js"):root.CityShuttleOpening,node?require("./city-shuttle-capybaras.js"):root.CityShuttleCapybaras,node?require("./city-shuttle-stair-supper.js"):root.CityShuttleStairSupper,node?require("./city-shuttle-aquarium.js"):root.CityShuttleAquarium,node?require("./city-shuttle-ferry-sites.js"):root.CityShuttleFerrySites,node?require("./city-shuttle-ferry.js"):root.CityShuttleFerry,node?require("./city-shuttle-mill.js"):root.CityShuttleMill,node?require("./city-shuttle-river-terrace.js"):root.CityShuttleRiverTerrace,node?require("./city-shuttle-wardrobe.js"):root.CityShuttleWardrobe,node?require("./city-shuttle-street-visits.js"):root.CityShuttleStreetVisits,node?require("./city-shuttle-daily-street"):root.CityShuttleDailyStreet,node?require("./city-shuttle-balloon-bus-sites.js"):root.CityShuttleBalloonBusSites,node?require("./city-shuttle-balloon-bus.js"):root.CityShuttleBalloonBus,node?require("./city-shuttle-stool-lane.js"):root.CityShuttleStoolLane,node?require("./city-shuttle-litchi-hoist.js"):root.CityShuttleLitchiHoist,node?require("./city-shuttle-fan-repair.js"):root.CityShuttleFanRepair,node?require("./city-shuttle-fish-sign.js"):root.CityShuttleFishSign,node?require("./city-shuttle-passage-life.js"):root.CityShuttlePassageLife,node?require("./city-shuttle-duel-stage.js"):root.CityShuttleDuelStage,node?require("./city-shuttle-icey-visitors.js"):root.CityShuttleIceyVisitors,node?require("./city-shuttle-icey-exhibit.js"):root.CityShuttleIceyExhibit,node?require("./city-shuttle-south-shore.js"):root.CityShuttleSouthShore,node?require("./city-shuttle-cycle.js"):root.CityShuttleCycle,node?require("./city-shuttle-waterbus.js"):root.CityShuttleWaterBus,node?require("./city-shuttle-icey-fish.js"):root.CityShuttleIceyFish,node?require("./city-shuttle-geese.js"):root.CityShuttleGeese,node?require("./city-shuttle-icey-resident-sites.js"):root.CityShuttleIceyResidentSites,node?require("./city-shuttle-icey-resident-errand.js"):root.CityShuttleIceyResidentErrand,node?require("./city-shuttle-icey-photo-sites.js"):root.CityShuttleIceyPhotoSites,node?require("./city-shuttle-icey-photo-errand.js"):root.CityShuttleIceyPhotoErrand,node?require("./city-shuttle-icey-service-lanes.js"):root.CityShuttleIceyServiceLanes,node?require("./city-shuttle-icey-service-errand.js"):root.CityShuttleIceyServiceErrand,node?require("./city-shuttle-irrigation.js"):root.CityShuttleIrrigation,node?require("./city-shuttle-irrigation-errand.js"):root.CityShuttleIrrigationErrand,node?require("./city-shuttle-icey-arrow-market.js"):root.CityShuttleIceyArrowMarket,node?require("./city-shuttle-weather-people.js"):root.CityShuttleWeatherPeople,node?require("./city-shuttle-market-routine.js"):root.CityShuttleMarketRoutine,node?require("./city-shuttle-traffic-routine.js"):root.CityShuttleTrafficRoutine,node?require("./city-shuttle-shift.js"):root.CityShuttleShift,node?require("./city-shuttle-villa.js"):root.CityShuttleVilla,node?require("./city-shuttle-river-duty"):root.CityShuttleRiverDuty,node?require("./city-shuttle-river-bench"):root.CityShuttleRiverBench,node?require("./city-shuttle-neighborhoods.js"):root.CityShuttleNeighborhoods);if(node)module.exports=api;if(root)root.CityShuttleLife=api;})(typeof window!=="undefined"?window:globalThis,function(G,S,A,Transit,Sky,Fabric,Events,Zoo,Wildlife,Club,Golf,Pets,WetlandWalks,DeerEscape,StreetCareSites,StreetCare,BoardroomSites,Boardroom,RainSites,Rain,WoodlandSites,Woodland,LinenSites,Linen,FlowerBusSites,FlowerBus,Opening,Capybaras,StairSupper,Aquarium,FerrySites,Ferry,Mill,RiverTerrace,Wardrobe,StreetVisits,DailyStreet,BalloonSites,Balloons,StoolLane,LitchiHoist,FanRepair,FishSign,PassageLife,DuelStage,IceyVisitors,IceyExhibit,SouthShore,Cycle,WaterBus,IceyFish,Geese,IceyResidentSites,IceyResidentErrand,IceyPhotoSites,IceyPhotoErrand,IceyServiceLanes,IceyServiceErrand,Irrigation,IrrigationErrand,IceyArrowMarket,WeatherPeople,MarketRoutine,TrafficRoutine,Shift,Villa,RiverDuty,RiverBench,Neighborhoods){
  "use strict";
    if(!G||!S||!A||!Transit||!Sky)throw new Error("City life dependencies are missing");
  var ICEY_RESIDENT_ERRAND=IceyResidentErrand.create(IceyResidentSites.ERRAND);
  var ICEY_PHOTO_ERRAND=IceyPhotoErrand.create(IceyPhotoSites);
  var ICEY_SERVICE_ERRAND=IceyServiceErrand.create(IceyServiceLanes);
  var ICEY_ARROW_ERRAND=IceyArrowMarket.ERRAND;
  var IRRIGATION_ERRAND=IrrigationErrand.create(Irrigation);
  var PLAYER_PROFILE=Object.freeze(Object.assign({},A.PROFILES[0],{
    top:[.27,.39,.27],bottom:[.15,.192,.242],shoes:[.65,.55,.43]
  }));
  function rounded(points,radius,open){var base=points.slice();if(!open&&Math.hypot(...base[0].map(function(v,j){return v-base[base.length-1][j];}))<.01)base.pop();var out=open?[base[0]]:[];
    for(var i=open?1:0;i<base.length-(open?1:0);i++){var p=base[(i+base.length-1)%base.length],q=base[i],r=base[(i+1)%base.length],a=p.map(function(v,j){return v-q[j];}),b=r.map(function(v,j){return v-q[j];}),la=Math.hypot(...a),lb=Math.hypot(...b),distance=Math.min(radius,la*.25,lb*.25);
      if(la<.01||lb<.01)throw new Error("Activity path has duplicate corners");
      var start=q.map(function(v,j){return v+a[j]/la*distance;}),end=q.map(function(v,j){return v+b[j]/lb*distance;});out.push(start);
      for(var step=1;step<=8;step++){var t=step/8,s=1-t;out.push(q.map(function(v,j){return s*s*start[j]+2*s*t*v+t*t*end[j];}));}
    }out.push(open?base[base.length-1]:out[0]);return out;
  }
  function path(points,closed,radius,smoothLane){var value={points:closed?rounded(points,radius||9):points.slice(),closed:!!closed,smoothLane:!!smoothLane};value._path=S.segments(value);return value;}
  function point(p,distance,offset){return S.sample(p,Math.min(Math.max(distance,0),p._path.length-.00001),offset);}
  function difference(a,b){return ((a-b+Math.PI*3)%(Math.PI*2))-Math.PI;}
  function visible(p,camera,aspect,radius,range){var dx=p.x-camera[0],dy=p.y-camera[1],dz=p.z-camera[2],distance=Math.hypot(dx,dy,dz);if(distance>range)return false;if(distance<110||camera.length<5)return true;
    var sy=Math.sin(camera[3]),cy=Math.cos(camera[3]),sp=Math.sin(camera[4]),cp=Math.cos(camera[4]),forward=dx*sy*cp+dy*sp-dz*cy*cp,right=dx*cy+dz*sy,up=-dx*sy*sp+dy*cp+dz*cy*sp;
    return forward> -radius&&Math.abs(right)<Math.max(0,forward)*.62*(aspect||1.7)+radius&&Math.abs(up)<Math.max(0,forward)*.62+radius;
  }
  function supported(p,pose,hooks){if(!hooks)return pose;var floor=hooks.ground(pose.x,pose.z,pose.y+.8);if(!Number.isFinite(floor)||Math.abs(floor-pose.y)>.65)return null;
    var scale=p.profile.height/1.77,r=(p.mode==="cycle"?.60:.41)*scale;
    if(!hooks.clear(pose.x,floor+.63*scale,pose.z,r)||!hooks.clear(pose.x,floor+1.04*scale,pose.z,r)||!hooks.clear(pose.x,floor+1.54*scale,pose.z,.24*scale))return null;
    pose.y=floor-(p.mode==="cycle"?.01:.014*scale);return pose;
  }
  function crowdRadius(p){return p.mode==="cycle"?.85:.43*p.profile.height/1.77;}
  // City coordinates span less than one row of the numeric spatial grid.
  function cellKey(p){return Math.floor(p.x/2)*8192+Math.floor(p.z/2);}
  function green(time,junction,northSouth){var phase=(time+junction.phase)%64;return northSouth?phase<27:phase>=32&&phase<59;}
  function light(time,junction,northSouth){var phase=(time+junction.phase)%64;if(green(time,junction,northSouth))return "green";if(northSouth?phase>=27&&phase<30:phase>=59&&phase<62)return "gold";return "red";}
  var expressRoad=S.ROADS.find(function(r){return r.id==="ring-express";}),expressPoints=expressRoad.points;
  // The coach turns back 140 degrees from the incoming ramp to the west
  // carriageway. A generic ten-metre quadratic makes its inner lane reverse.
  // Insert the two tangent points and a physical, constant-radius turning arc.
  function rampTurn(approach,destination){
    var q=approach[0],p=approach[1],angle=Math.atan2(q[2]-p[2],q[0]-p[0]);
    var sweep=Math.atan2(destination[2]-q[2],destination[0]-q[0])-angle;
    var radius=12,cut=radius*Math.tan(sweep*.5);
    var cx=q[0]-cut*Math.cos(angle)-radius*Math.sin(angle);
    var cz=q[2]-cut*Math.sin(angle)+radius*Math.cos(angle);
    var arc=[];
    for(var k=0;k<=24;k++){
      var a=angle+sweep*k/24;
      arc.push([cx+radius*Math.sin(a),q[1],cz-radius*Math.cos(a)]);
    }
    return approach.slice(1).reverse().concat(arc);
  }
  var southRamp=S.ROADS.find(function(r){return r.id==="south-ramp-east";}).points;
  var northRamp=S.ROADS.find(function(r){return r.id==="north-ramp-west";}).points;
  function interchange(ramp){
    var i=expressPoints.findIndex(function(p){return p.every(function(v,k){return v===ramp[0][k];});});
    if(i<0)throw Error("Missing ring-road interchange");
    return i;
  }
  var westernArc=expressPoints.slice(interchange(southRamp)+1,interchange(northRamp));
  var CITY_LINK=[[1145,.08,2110]].concat(rampTurn(southRamp,westernArc[0]),westernArc,northRamp,S.bankSpan("financial-west",-1735,610),[[-1750,.08,610]],S.bankSpan("west-bridge-approach",-1750,-1400),S.ROADS.find(function(r){return r.id==="oldtown-bridge";}).points,[[825,.08,1200],[825,.08,2110]]);
  var northCanalBridge=S.ROADS.find(function(r){return r.id==="civic-north-bridge";}).points;
  var southCanalBridge=S.ROADS.find(function(r){return r.id==="civic-south-bridge";}).points.slice().reverse();
  // Departure spacing is measured from the original woodland crossing, not
  // from a fraction of the loop. Extending its far side must not make the
  // ranger wait through an empty traffic cycle or change the stop timetable.
  var WOODLAND_OFFSETS=Object.freeze({
    "-1":Object.freeze([319.58,21.34,-276.91,205.66,-92.58,389.99,91.74,-206.51]),
    "1":Object.freeze([-98.23,384.35,86.10,-212.15,270.43,-27.82,-326.07,156.51])
  });
  // The bus follows the same parking-apron curves as the street.
  // The two corner approaches are long enough for its 10 m turn arcs.
  var eastBank=S.ROADS.find(function(r){return r.id==="wetland-east-link";}).points;
  function scienceCircuit(north){
    return [[-810,.08,north],[-270,.08,north],...S.bankSpan("science-east",north,-630),
      [-270,.08,-630],...S.bankSpan("science-south",-270,-810),[-810,.08,-630]];
  }
  var CIRCUITS=Object.freeze([
    {id:"flower",points:[[1145,.08,1630],[1145,.08,2110],[825,.08,2110],[825,.08,1630]],lane:3.75,speed:10.2,units:22,bus:3,busStops:[{id:"tower",x:1145,z:1745.6,direction:-1}].concat(FlowerBusSites.STOPS)},
    {id:"financial",points:[[-1750,.08,-1380],...S.bankSpan("financial-north",-1750,-890),
      [-890,.08,-1380],...S.bankSpan("financial-east",-1380,-710),[-890,.08,-710],
      ...S.bankSpan("financial-south",-890,-1750),[-1750,.08,-710],...S.bankSpan("financial-west",-710,-1380)],smoothLane:true,lane:3.5,speed:11.5,units:20,bus:4,busStops:[{id:"financial",x:-890,z:-829,direction:1}]},
    {id:"cultural",points:[[900,.08,-1390],[1440,.08,-1390],...S.bankSpan("cultural-east",-1390,-410),
      [1440,.08,-410],[900,.08,-410],...S.bankSpan("cultural-west",-410,-1390)],smoothLane:true,lane:3.5,speed:11.0,units:18,bus:2},
    {id:"oldtown",points:[[-530,.08,1200],[350,.08,1200],[350,.08,2170],[-530,.08,2170]],lane:2.5,speed:8.3,units:15,bus:3},
    {id:"port",points:[[1740,.08,-2010],...S.dockSpan(-2010,-860,true),[2380,.08,-860],[1740,.08,-860],...S.dockSpan(-860,-2010)],smoothLane:true,lane:4.0,speed:10.5,units:13,freight:true},
    {id:"civic",points:[[-215,.08,-2010],...northCanalBridge,[900,.08,-2010],...S.bankSpan("cultural-west",-2010,-1390),
      [900,.08,-1390],...southCanalBridge,
      [-215,.08,-1390],...S.bankSpan("old-west-extension",-1390,-2010)],smoothLane:true,lane:3.25,speed:10.3,units:18,bus:3},
    {id:"port-shift",points:[[1740,.08,-1190],[2380,.08,-1190],...S.dockSpan(-1190,254,true),[2380,.08,254],...S.bankSpan("port-waterfront",2380,1740),[1740,.08,254],...S.dockSpan(254,-1190)],smoothLane:true,lane:3.5,speed:9.7,units:13,bus:2,freight:true},
    {id:"airport",points:[[-2085,.08,1419],[-1715,.08,1419],[-1715,.08,2210],[-2085,.08,2210]],lane:2.4,speed:7.5,units:14,bus:3,busStops:[{id:"airport",x:-1715,z:1827,direction:1}]},
    {id:"waterfront",points:[[1740,.08,1890],...eastBank,[1740,.08,2200]],smoothLane:true,lane:2.5,speed:8.0,units:16,bus:4},
    {id:"rain-avenue",points:[[0,.04,-359],[0,.04,183],[-215,.04,183],[-215,.04,-12],[-236,.04,-27],[-241,.04,-60],[-241,.04,-95],[-236,.04,-125],[-215,.04,-140],[-215,.04,-359]],lane:3.2,speed:7.4,units:16,bus:4},
    {id:"city-link",points:CITY_LINK,lane:3,speed:12,units:12,bus:2},
    {id:"science",points:scienceCircuit(-1340),smoothLane:true,lane:3,speed:8.6,units:18,bus:4},
    {id:"canal-community",points:[[810,.08,-1390],[900,.08,-1390],...S.bankSpan("cultural-west",-1390,-1120),
      [900,.08,-1120],[810,.08,-1120]],smoothLane:true,lane:3,speed:7.5,units:7},
    {id:"flower-neighbours",points:[[1570,.08,1180],[1740,.08,1180],[1740,.08,2110],[1570,.08,2110]],lane:3,speed:8.5,units:14,bus:4,busStops:BalloonSites.STOPS},
    {id:"science-local",points:scienceCircuit(-1050),smoothLane:true,lane:3,speed:8.1,units:14,bus:4},
    {id:"woodland-bus",points:S.WOODLAND_ROUTE,lane:2.8,speed:7.2,units:8,bus:4,
      busStops:[{id:"park-loop",x:WoodlandSites.X+28.4,z:WoodlandSites.Z,direction:-1}]}
  ]);
  var PAINTS=Object.freeze([[.64,.66,.63],[.19,.31,.46],[.55,.23,.19],[.28,.48,.43],[.65,.55,.35],[.43,.45,.50],[.29,.36,.42],[.55,.48,.40],[.25,.38,.53],[.61,.63,.56],[.47,.34,.30],[.33,.43,.37]]);
  var DRIVERS=Object.freeze([12,13,4,18,0,22,6,14,20,3,10,23,2,15,16,11]);
  var PARKED=Object.freeze([
    {id:"rain-bus",x:-8,y:.15,z:245,yaw:0,type:"bus",paint:"red",driver:12},
    {id:"rain-taxi",x:7,y:.15,z:113,yaw:Math.PI,type:"car",paint:"blue",driver:12,taxi:true},
    {id:"market-delivery",x:92,y:.15,z:33,yaw:.13,type:"van",paint:"gold"},
    {id:"hospital-ambulance",x:1307,y:.36,z:-1698,yaw:Math.PI/2,type:"van",paint:"white",driver:15,emergency:"ambulance"},
    {id:"fire-tender",x:1575,y:.36,z:-1735,yaw:0,type:"truck",paint:"red",driver:6,emergency:"fire"},
    {id:"airport-tug",x:-2052,y:.16,z:1690,yaw:0,type:"van",paint:"gold",driver:6},
    {id:"garage-ground-a",x:2407,y:.585,z:1998,yaw:Math.PI/2,type:"car",paint:"silver"},
    {id:"garage-ground-b",x:2407,y:.585,z:2013,yaw:Math.PI/2,type:"car",paint:"red"},
    {id:"garage-ground-c",x:2472,y:.585,z:2070,yaw:-Math.PI/2,type:"car",paint:"teal"},
    {id:"garage-middle-a",x:2407,y:4.585,z:2028,yaw:Math.PI/2,type:"car",paint:"blue"},
    {id:"garage-middle-b",x:2472,y:4.585,z:2007,yaw:-Math.PI/2,type:"van",paint:"white"},
    {id:"garage-upper-a",x:2407,y:8.585,z:2037,yaw:Math.PI/2,type:"car",paint:"gold"},
    {id:"garage-upper-b",x:2472,y:8.585,z:2073,yaw:-Math.PI/2,type:"car",paint:"silver"},
    Villa.homeCar(),expressRoad.bay.car,...S.STATION_CARS
  ]);
  var FOOTPRINTS={car:[1.02,2.48],van:[1.14,2.72],truck:[1.36,4.15],bus:[1.35,5.48]};
  function footprint(pose,type,id){
    var size=FOOTPRINTS[type]||FOOTPRINTS.car;
    return {id:id,pose:pose,halfWidth:size[0],halfLength:size[1]};
  }
  function trafficContains(vehicle,x,z,y,r){
    var pose=vehicle.pose;
    if(Math.abs(y-pose.y)>2)return false;
    var dx=x-pose.x,dz=z-pose.z;
    if(Math.abs(dx)>vehicle.halfLength+r+.25||Math.abs(dz)>vehicle.halfLength+r+.25)return false;
    var sin=Math.sin(pose.yaw),cos=Math.cos(pose.yaw);
    return Math.abs(dx*cos-dz*sin)<vehicle.halfWidth+r&&Math.abs(dx*sin+dz*cos)<vehicle.halfLength+r;
  }
  // Append new routes so existing pedestrians keep the body profiles assigned by route index.
  // Keep the original route indices for residents whose profile is assigned by route order.
  function stadiumApproach(side){
    const road=S.ROADS.find(r=>r.id==="civic-north-west"),path=S.segments(road);
    const gate=S.STADIUM_GATE;
    const edge=path.segments.filter(s=>{
      const d=(s.a[0]-gate.x)*side;
      return d>=gate.half&&d<=(side<0?158:144);
    });
    if(side>0)edge.reverse();
    const points=edge.map(s=>{
      const p=S.sample(road,s.start,-17.62);
      return [p.x,p.y+gate.rise,p.z];
    });
    const x=gate.x+side*4;
    points.push([x+side*3,.08+gate.rise,gate.z+17.62],[x,.38,-1920.8],[x,.38,-1912],[x,.36,-1905]);
    return {id:side<0?"stadium-warmup":"stadium-photo",points,appendRoster:true,miterOffset:true,
      people:1,phase:.27,profiles:[side<0?1:3],mode:side<0?"run":"walk",speed:side<0?2.43:1.28,
      corridor:.58,laneOffset:.22,visit:side<0?{mode:"stretch",seconds:11.8}:{mode:"photograph",seconds:8.6}};
  }
  // Use the pavement's own miter points, including the straight
  // section shared with the market entrance. Clip by world z to keep
  // the original walking limits on the office and river approaches.
  function eastPromenade(id,offset,north,south){
    var road=S.ROADS.find(r=>r.id===id),points=[];
    for(var seg of S.segments(road).segments){
      var a=S.sample(road,seg.start,offset);
      if(a.z>=south)break;
      var b=S.sample(road,seg.start+seg.length,offset);
      if(b.z<=north)continue;
      var at=z=>{
        var f=(z-a.z)/(b.z-a.z);
        return [a.x+(b.x-a.x)*f,a.y+(b.y-a.y)*f+.31,z];
      };
      points.push(at(Math.max(north,a.z)));
      if(b.z>=south)points.push(at(south));
    }
    return points;
  }
  const printWalk=eastPromenade("cultural-west",-16.4,-1250,-489);
  const printVisits=S.PRINT_STOPS.map(function(stop){
    var {id,x,z,front,print}=stop;
    var i=printWalk.findIndex(q=>q[2]>z),a=printWalk[i-1],c=printWalk[i];
    var gateX=a[0]+(c[0]-a[0])*(z-a[2])/(c[2]-a[2]);
    var turn=[x,.40,z];
    return {id,facilityId:"metro/road-cultural-west/"+id+"-counter",group:id,groupCapacity:1,capacity:1,
      counter:true,printStop:stop,hours:print?[450,1080]:[540,1240],
      gate:{route:"cultural-west-sidewalk",pose:[gateX,.39,z],radius:1.05},
      slots:[{id:id+"/guest",pose:[x,.40,front+1.52],yaw:Math.PI,covered:true,mode:print?"work":"buy",
        seconds:print?11:8.7,inbound:[turn],outbound:[turn]}]};
  });
  function issuePrint(p,trip,pose,b,events,audio,still,canal){
    var {id,x,front,print}=trip.anchor.printStop,time=trip.seconds;
    var label=canal?.remark(print)||(print?"「把运河桥也晒进去。桥下那条船是我家的。」":"「章盖在船尾吧，别压着桥洞。」");
    if(time<3.4){
      events.push({id,kind:"street-life",phase:"shop-chat",speaker:p.id,label,x:pose.x,y:pose.y+1.4,z:pose.z,range:5.5});
      audio.push({id:p.id,kind:"voice",x:pose.x,y:pose.y+1.36,z:pose.z,gain:.18,pitch:p.profile.elder?.85:1,radius:7});
    }
    if(time>=3.4&&time<3.95)audio.push({id,kind:print?"paper-rustle":"trail-stamp",x,y:1.5,z:front+.24,
      radius:9,gain:.23,oneShot:true,event:Math.floor(p.travel)});
    // The roller reveals the print. At the post office the seal touches
    // the stern before the red mark appears on the card.
    b.site(id,print?"运河蓝晒":"船尾邮戳",x,front,label,function(){
      var paper={solid:false},length=print&&!still ? .09+.67*Math.max(0,Math.min(1,(time-2.4)/1.5)) : .76;
      b.part("card",0,1.49,length/2-.14,1.08,.033,length,"ivory",paper);
      if(length>.63){
        b.part("canal",0,1.51,.35,.94,.015,.32,"blue",paper);
        for(var side of [-1,1])b.part("bridge-"+side,side*.36,1.51,.09,.18,.015,.27,"teal",paper);
        b.part("span",0,1.51,-.02,.89,.02,.06,"teal",paper);
        b.part("boat",.16,1.53,.30,.36,.018,.08,"gold",paper);
      }
      if(!print){
        var lift=still ? .25 : .38*Math.min(1,Math.abs(time-3.4)*3);
        b.cylinder("seal",0,1.624+lift,.24,.12,.15,.12,"brick",paper);
        b.cylinder("lever",0,1.955+lift/2,.24,.04,.59-lift,.04,"silver",paper);
        if(time>=3.4)b.cylinder("mark",0,1.543,.24,.105,.012,.105,"red",paper);
      }
    });
  }
  const cultureWalk=eastPromenade("cultural-east",17.1,-1260,590);
  const financeWalk=eastPromenade("financial-east",16.15,-1310,-766);
  // Keep the two original turnarounds on the straight sections. Walkers
  // follow the outside shoulder of the hotel bend and the raised garden.
  const southWalk=[[-1707,.39,-697]];
  for(var seg of S.segments(S.ROADS.find(r=>r.id==="financial-south")).segments){
    if(seg.a[0]<=-1707||seg.a[0]>=-938)continue;
    southWalk.push([seg.a[0]-13*seg.incoming.x,seg.a[1]+.31,seg.a[2]-13*seg.incoming.z]);
  }
  southWalk.push([-938,.39,-697]);
  const counterVisits=S.CULTURE_STOPS.concat(S.SCORE_PRESS).map(function(stop){
    var {id,x,z,front}=stop,coffee=id==="work-cafe";
    var press=stop===S.SCORE_PRESS,walk=press?financeWalk:cultureWalk;
    var i=walk.findIndex(q=>q[2]>z),a=walk[i-1],c=walk[i];
    var gateX=a[0]+(c[0]-a[0])*(z-a[2])/(c[2]-a[2]);
    var approach=[[press?-841:1469.5,.36,z],[x,.36,z]];
    var area=press?"financial-east":"cultural-east";
    return {id,facilityId:"metro/road-"+area+"/"+id+"-counter",group:id,
      groupCapacity:1,capacity:1,counter:true,passage:stop,hours:coffee?[360,1120]:[390,1360],
      gate:{route:area+"-sidewalk",pose:[gateX,.39,z],radius:1.02},
      slots:[{id:id+"/guest",pose:[x,.36,front+1.77],yaw:Math.PI,covered:press,mode:coffee||press?"buy":"phone",
        seconds:coffee?9.4:7.8,inbound:approach,outbound:approach.slice().reverse()}]};
  });
  function counterPickup(p,trip,pose,b,events,audio,backPage){
    var {id,x,front}=trip.anchor.passage,coffee=id==="work-cafe",time=trip.seconds;
    var label=coffee?"「两杯热的。另一杯送去对面图书室。」":"「妈，雨伞放在剧院东门了。」";
    var press=trip.anchor.passage===S.SCORE_PRESS;
    if(press)label=backPage?.reader()||"「蓝队补时那一脚上了头版！给我留一份。」";
    if(press&&time>=3.7)b.site(id,"球场晚报",x,front,label,function(){
      b.part("folded-paper",0,1.57,.47,.62,.09,.48,"ivory",{material:5,glyph:"=",solid:false});
      const edition=backPage?.edition()||0;
      b.part("headline",0,1.62,.60,.57,.012,.12,["blue","teal","warm"][edition],{solid:false});
      if(edition){
        b.part("cut",-.13,1.625,.39,.265,.016,.177,"ink",{solid:false});
        const high=edition===2;
        b.part("keeper",-.13,1.636,.39,high?.049:.182,.012,high?.13:.049,"ivory",{solid:false,yaw:high?0:.39});
        b.part("mitt",-.05,1.638,.327,.037,.012,.036,"red",{solid:false});
      }
    });
    if(time<3.7){
      events.push({id,kind:"street-life",phase:"shop-chat",speaker:p.id,label,x:pose.x,y:pose.y+1.4,z:pose.z,range:5.5});
      audio.push({id:p.id,kind:"voice",x:pose.x,y:pose.y+1.36,z:pose.z,gain:.18,pitch:p.profile.elder?.85:1,radius:7});
    }
    if(time>=3.7&&time<4.35)audio.push({id,kind:coffee?"browse-bell":"paper-rustle",x,y:1.48,z:front+.71,
      radius:10,gain:.24,oneShot:true,event:Math.floor(p.travel)});
    if(coffee&&time>=3.7)b.site(id,"咖啡出杯",x,front,label,function(){
      for(var side of [-1,1]){
        b.cylinder("cup-"+side,side*.18,1.54,.69,.085,.24,.085,"ivory",{solid:false});
        b.cylinder("lid-"+side,side*.18,1.67,.69,.098,.03,.098,"ink",{solid:false});
      }
    });
  }
  function springResidents(){
    const walks=Neighborhoods.SPRING_WALKS.map(function(path,i){
      return {...path,speed:[1.21,1.14,1.28,1.09,1.52][i],people:[13,5,4,4,9][i],
        laneOffset:.61,corridor:.89,miterOffset:true,appendRoster:true};
    });
    // Window customers stop off the crossing line, then return to the court.
    for(const [id,route,mode,seconds,item,label] of [
      ["patterns",[[-265,94],[-281,93],[-281,89.26]],"browse",9.3,"paper","照着纸样找红翅的风筝"],
      ["parcel",[[181,83],[170,78],[169,69.84]],"browse",7.4,"phone","在寄件窗核对手机里的地址"],
      ["water",[[136,16],[132,11],[132,6.4]],"photograph",6.8]
    ])walks.push({id:"spring-"+id,points:route.map(([x,z])=>[x+1174,.36,z-2155]),
      people:1,speed:1.09,laneOffset:0,corridor:.47,miterOffset:true,appendRoster:true,
      visit:{mode:mode,seconds:seconds,window:item?{item:item,label:label}:null}});
    return walks;
  }
  function westReaders(){
    // Keep the road centre in the foot graph only. Visitors leave
    // from the high pavement and follow the gallery ramp in both directions.
    var porch=S.SOUTH_WALKS.find(r=>r.id==="west-page-hall").points.slice(1);
    var street=S.ROADS.find(r=>r.id==="west-connector");
    var counters=S.segments(street).segments.filter(s=>s.a[0]>-1700&&s.a[0]<-1280).map(s=>{
      var p=S.sample(street,s.start,15.92);
      return [p.x,p.y+.33,p.z];
    });
    return [
      {id:"west-page-hall",points:porch,speed:1.12,people:6,miterOffset:true,
        laneOffset:.64,corridor:.93,appendRoster:true},
      {id:"west-page-photo",points:[[-1998,.36,-790],[-1985,.36,-790],[-1984,.36,-782]],
        speed:1.04,people:1,laneOffset:0,corridor:.48,appendRoster:true,
        visit:{mode:"photograph",seconds:8.4}},
      {id:"west-book-arcade",points:counters,speed:1.24,people:13,miterOffset:true,
        laneOffset:.58,corridor:.75,appendRoster:true},
      {id:"west-book-reader",points:[[-1559,.41,-642.3],[-1547,.41,-642.3],[-1547,.36,-644.94]],
        speed:1.05,people:1,corridor:.47,laneOffset:0,appendRoster:true,
        visit:{mode:"browse",seconds:7.6,window:{item:"paper",label:"照着书单找橱窗里的新书"}}}
    ];
  }
  var WALK_PATHS=Object.freeze([
    {id:"tower-axis",points:[[1000,.36,1445],[1000,.36,2030]],speed:1.28,people:52,crossings:true},
    {id:"tower-east-sidewalk",points:[[1129.45,.39,1430],[1129.45,.39,2075]],speed:1.34,people:32,crossings:true,spread:.25},
    {id:"tower-west-sidewalk",points:[[838.5,.39,1410],[838.5,.39,2077]],speed:1.25,people:29,crossings:true,spread:.15},
    {id:"flower-cross-north",points:[[855,.39,1614],[1098,.39,1614]],speed:1.3,people:11,spread:.3},
    {id:"canton-square-west",points:[[920,.35,1187],[920,.35,1267],[920,.35,1371],[954,.35,1371]],speed:1.1,people:8},
    {id:"canton-square-front",points:[[962,.35,1355],[1088,.35,1355]],speed:1.16,people:9},
    {id:"financial-east-sidewalk",points:financeWalk,miterOffset:true,speed:1.38,people:15,spread:.25,corridor:.64,laneOffset:.52},
    {id:"financial-south-sidewalk",points:southWalk,miterOffset:true,speed:1.27,people:14},
    {id:"shanghai-entry",points:[[-1380,.35,-973],[-1290,.35,-973],[-1180,.35,-973]],speed:1.14,people:7},
    {id:"cultural-west-sidewalk",points:printWalk,miterOffset:true,speed:1.30,people:17,spread:.25,corridor:.72,laneOffset:.58},
    {id:"cultural-east-sidewalk",points:cultureWalk,miterOffset:true,crossings:true,speed:1.4,people:16,spread:.25,corridor:.72,laneOffset:.58},
    {id:"opera-front",points:[[1152,.35,568],[1341,.35,568]],speed:1.05,people:11},
    {id:"oldtown-market",points:[[-517,.39,1240],[-517,.39,1590]],speed:1.02,people:14},
    {id:"oldtown-cross",points:[[-410,.39,1186.7],[298,.39,1186.7]],speed:1.24,people:29,spread:.25},
    {id:"north-river-runners",points:[[-1220,.36,651],[-325,.36,651]],speed:2.7,people:10,mode:"run"},
    {id:"south-river-cyclists",points:[[615,.36,1048],[1558,.36,1048]],speed:4.4,people:9,mode:"cycle",spread:1.15,corridor:1.55},
    {id:"raffles-crystal",points:[[1802,248.79,1515],[2105,248.79,1515]],speed:1.0,people:8},
    {id:"civic-sidewalk",points:[[562,.39,-1993],[834,.39,-1993]],speed:1.19,people:13},
    {id:"port-sidewalk",points:[[1770,.39,-846.5],[2318,.39,-846.5]],speed:1.25,people:19},
    {id:"west-park-walk",points:[[-2263,.36,-1600],[-2261,.36,-1450],[-2263,.36,-1169]],speed:1.16,people:19},
    {id:"lake-boardwalk",points:[[-2449,.36,-941],[-2393,.36,-990],[-2279,.36,-1000],[-2191,.36,-943]],speed:1.11,people:21},
    {id:"playground-walk",points:[[-2460,.36,-165],[-2280,.36,-165],[-2160,.36,-165]],speed:1.03,people:24},
    {id:"hospital-arrival",points:[[967,.36,-1966],[1270,.36,-1966]],speed:1.16,people:23},
    {id:"school-front",points:[[987,.36,-1328],[1335,.36,-1328]],speed:1.23,people:20},
    {id:"station-hall",points:[[-1430,.36,-2129],[-760,.36,-2129]],speed:1.38,people:37},
    {id:"station-platform",points:[[-1534,15.10,-2218.9],[-1445,15.10,-2218.9]],speed:1.07,people:12,spread:.3},
    {id:"airport-terminal",points:[[-1854,.36,1588],[-1854,.36,1945]],speed:1.24,people:29},
    {id:"airport-arrival",points:[[-1747,.36,1587],[-1747,.36,1943]],speed:1.33,people:21},
    {id:"raffles-waterfront",points:[[2165,.36,1048],[2480,.36,1048]],speed:1.16,people:22},
    {id:"rain-avenue-west",points:[[-21,.32,225],[-21,.32,305]],speed:1.1,people:17,spread:.25},
    {id:"rain-avenue-east",points:[[24.8,.32,227],[24.8,.32,309]],speed:1.2,people:18,spread:.25},
    {id:"stadium-runners",points:[[-610,.47,-1650],[-614.1,.47,-1616.3],[-625.8,.47,-1587.8],[-643.3,.47,-1568.7],[-664,.47,-1562],[-684.7,.47,-1568.7],[-702.2,.47,-1587.8],[-713.9,.47,-1616.3],[-718,.47,-1650],[-713.9,.47,-1683.7],[-702.2,.47,-1712.2],[-684.7,.47,-1731.3],[-664,.47,-1738],[-643.3,.47,-1731.3],[-625.8,.47,-1712.2],[-614.1,.47,-1683.7],[-610,.47,-1650]],speed:2.6,people:24,mode:"run",closed:true,spread:.65},
    {id:"stadium-blue-team",points:[[-687,.58,-1668],[-641,.58,-1668]],speed:2.3,people:6,mode:"run",profiles:[1,14,4],team:"blue",spread:2.4},
    {id:"stadium-white-team",points:[[-685,.58,-1632],[-643,.58,-1632]],speed:2.1,people:6,mode:"run",profiles:[4,12,18],team:"white",spread:2.4},
    {id:"science-shops",points:[[-760,.39,-1062],[-320,.39,-1062]],speed:1.25,people:27},
    // Stay on the plaza side of the ICEY return stair. The old straight
    // centreline crossed its low guard and treads near x=-519.6.
    {id:"science-shops-south",points:rounded([[-760,.39,-1039],[-557,.39,-1039.04],
      [-532.875,.39,-1039.85],[-531.375,.39,-1039.85],[-524,.39,-1038.33],[-522.1,.39,-1037.77],
      [-520.05,.39,-1036.56],[-511,.39,-1036.56],
      [-481.25,.39,-1039.665],[-479.125,.39,-1039.665],[-471,.39,-1039.04],[-320,.39,-1039]],1.85,true),
      speed:1.20,people:28,corridor:1.3,laneOffset:.62,walkQueue:[-563,-467]},
    {id:"science-south",points:[[-797,.39,-1250],[-797,.39,-720]],speed:1.3,people:21,crossings:true},
    {id:"media-community",points:[[-170,.36,-1274],[210,.36,-1274]],speed:1.22,people:23},
    {id:"canal-east-community",points:[[821,.39,-1020],[821,.39,-710]],speed:1.3,people:22},
    {id:"oldtown-river-shops",points:[[-1320,.39,1100],[-590,.39,1100]],speed:1.16,people:35},
    {id:"oldtown-river-east",points:[[-485,.39,1100],[270,.39,1100]],speed:1.25,people:32},
    {id:"flower-east-neighbours",points:[[1557,.39,1230],[1557,.39,2050]],speed:1.28,people:44,crossings:true},
    {id:"rail-access-east",points:[[1722,.39,-2160],[1722,.39,-2030]],speed:1.32,people:16},
    {id:"western-terminal-approach",points:[[-2241,.37,-2115],[-2241,.39,-2030]],speed:1.29,people:12},
    {id:"zun-quay-readers",points:[[490,.37,-1975],[490,.37,-1801]],speed:1.21,people:12},
    {id:"dock-shift-path",points:[[1986,.37,-1208],[1986,.37,-1280]],speed:1.34,people:14},
    {id:"dock-river-walk",points:[[2134,.37,277],[2134,.37,475],[2117,.37,549],[2117,.37,640]],speed:1.25,people:20},
    {id:"culture-quay-walk",points:[[730,.37,548],[730,.37,617],[829,.37,617]],speed:1.19,people:18},
    {id:"rain-riverfront-walk",points:[[32,.37,534],[32,.37,639],[145,.37,639]],speed:1.17,people:15}
  ].concat(Fabric.WALK_PATHS,Zoo.WALKS,Club.WALKS,WetlandWalks.WALKS,StreetCareSites.WALKS,Fabric.STEPS_WALKS,Fabric.WELLBACK_WALKS,BoardroomSites.WALKS,RainSites.WALKS,WoodlandSites.WALKS,LinenSites.WALKS,Fabric.EAVES_WALKS,Capybaras.WALKS,Fabric.SUPPER.walks,FerrySites.WALKS,Fabric.MILL.walks,RiverTerrace.WALKS,StreetVisits.WALKS,DailyStreet.WALKS,DailyStreet.MARKET_WALKS,BalloonSites.WALKS,Fabric.STOOL_LANE.walks,Fabric.LITCHI_COURT_WALK,SouthShore.WALKS,Sky.helipads.ROUTES,Geese.WALKS,IceyResidentSites.WALKS,IceyServiceLanes.WALKS,IceyArrowMarket.WALKS,stadiumApproach(-1),stadiumApproach(1),
    // Stay on the same survey as the physical deck. Append after the
    // previous roster so the old resident profiles and IDs stay stable.
    Neighborhoods.MARSH_WALKS.filter(r=>!r.closed&&r.id!=="west-marsh-porch").map(function(r){
      var bridge=r.id==="west-marsh-oxbow",hall=r.id==="west-marsh-wing";
      return {id:r.id,points:r.points,people:bridge?11:hall?8:6,speed:bridge?.96:hall?1.08:1.27,
        laneOffset:.57,corridor:.85,miterOffset:true,appendRoster:true};
    }),{...Neighborhoods.TIDE_PATH,people:8,speed:1.24,laneOffset:.61,corridor:.99,miterOffset:true,appendRoster:true},westReaders(),
    Neighborhoods.REED_WALKS.map(function(r,i){
      return {...r,people:[9,8,4][i],speed:1.09,laneOffset:.61,corridor:.87,miterOffset:true,appendRoster:true};
    }),springResidents(),
    Neighborhoods.QUAY_WALKS.slice(1).map(function(r,i){
      return {...r,people:i?4:3,speed:1.08,laneOffset:.62,corridor:.91,miterOffset:true,appendRoster:true};
    }),{id:"quay-shelf",people:1,speed:.97,points:[[546,.365,-1829],[543,.365,-1836],[543,.365,-1843.1]],
      corridor:.48,laneOffset:0,miterOffset:true,appendRoster:true,
      visit:{mode:"browse",seconds:12,window:{item:"paper",label:"按借阅条上的编号找书"}}})
    .sort(function(a,b){return Number(Boolean(a.appendRoster))-Number(Boolean(b.appendRoster));}));
  var RIVER_VISITS=StreetVisits.riverVisits(S.RIVER_COVES);
  var SOCIAL=Object.freeze([
    {id:"rongqiao-produce-customer",x:-1404.15,y:.3775,z:2302.73,yaw:Math.PI,profile:16,mode:"buy"},
    {id:"rongqiao-fruit-customer",x:-1391.15,y:.3775,z:2305.43,yaw:0,profile:21,mode:"buy"},
    {id:"rongqiao-standpipe-neighbour",x:-1258.42,y:.3775,z:2232.09,yaw:Math.PI,profile:7,mode:"wait"},
    {id:"tangxi-workbench-neighbour",x:-885.2,y:.3775,z:2294.22,yaw:Math.PI,profile:20,mode:"buy"},
    {id:"ferry-stall-neighbour",x:-851.10,y:.3775,z:531.47,yaw:Math.PI,profile:11,mode:"buy"},
    {id:"dock-repair-neighbour",x:1489.14,y:.3775,z:-750.78,yaw:Math.PI,profile:6,mode:"buy"},
    {id:"canton-couple-a",x:960,y:.35,z:1368,yaw:Math.PI/2,profile:0,mode:"talk"},
    {id:"canton-couple-b",x:961.35,y:.35,z:1368,yaw:-Math.PI/2,profile:2,mode:"talk"},
    {id:"canton-phone",x:1059,y:.35,z:1357,yaw:.3,profile:19,mode:"phone"},
    {id:"tower-parent",x:999,y:.36,z:1423,yaw:1.4,profile:23,mode:"talk"},
    {id:"tower-child",x:1000.3,y:.36,z:1423,yaw:-1.4,profile:9,mode:"wait"},
    {id:"flower-bus-wait-a",x:1128,y:.39,z:1739,yaw:Math.PI/2,profile:3,mode:"wait"},
    {id:"flower-bus-wait-b",x:1128,y:.39,z:1741,yaw:Math.PI/2,profile:8,mode:"wait"},
    {id:"flower-bus-wait-c",x:1127,y:.39,z:1744,yaw:Math.PI/2,profile:18,mode:"phone"},
    {id:"financial-stop-a",x:-875,y:.39,z:-824,yaw:-Math.PI/2,profile:13,mode:"wait"},
    {id:"financial-stop-b",x:-875,y:.39,z:-827,yaw:-Math.PI/2,profile:16,mode:"phone"},
    {id:"opera-friends-a",x:1159,y:.35,z:565,yaw:.6,profile:5,mode:"talk"},
    {id:"opera-friends-b",x:1160,y:.35,z:566,yaw:-2.6,profile:10,mode:"talk"},
    {id:"crystal-cafe-a",x:1995.7,y:248.80,z:1512,yaw:Math.PI/2,profile:4,mode:"sit"},
    {id:"crystal-cafe-b",x:2000.3,y:248.79,z:1512,yaw:-Math.PI/2,profile:2,mode:"talk"},
    {id:"crystal-garden",x:1830,y:248.79,z:1510,yaw:0,profile:7,mode:"wait"},
    {id:"oldtown-customer",x:-501.15,y:.35,z:1447,yaw:Math.PI/2,profile:21,mode:"buy"},
    {id:"oldtown-student",x:-502.1,y:.35,z:1452.8,yaw:.3,profile:8,mode:"phone"},
    {id:"civic-doctor",x:1140,y:.36,z:-1966,yaw:.2,profile:15,mode:"wait"},
    {id:"civic-conversation-a",x:725,y:.39,z:-1993,yaw:1.5,profile:4,mode:"talk"},
    {id:"civic-conversation-b",x:726.3,y:.39,z:-1993,yaw:-1.5,profile:15,mode:"talk"},
    {id:"port-worker",x:2048,y:.39,z:-846.5,yaw:Math.PI,profile:6,mode:"phone"},
    {id:"riverside-stretch",x:-826,y:.36,z:650,yaw:1,profile:1,mode:"stretch"},
    {id:"axis-cafe-reader",x:1023,y:.36,z:1654.85,yaw:0,profile:13,mode:"work",appearance:{id:"cafe-designer",tailored:true,watch:true,top:[.19,.25,.30],bottom:[.16,.19,.22]}},
    {id:"axis-cafe-friend",x:1032,y:.36,z:1656.85,yaw:0,profile:23,mode:"eat",appearance:{jewelry:3,watch:true,top:[.56,.24,.37]}},
    {id:"banyan-court-neighbour",x:-829,y:.36,z:1808.3,yaw:0,profile:7,mode:"sit"},
    {id:"banyan-court-reader",x:-815.7,y:.36,z:1806,yaw:Math.PI/2,profile:18,mode:"sit-phone"},
    {id:"banyan-sheltering-neighbour",x:-939.9,y:.36,z:1823.1,yaw:Math.PI/2,profile:22,mode:"sit",appearance:{worn:true,bag:true,top:[.29,.31,.26],bottom:[.26,.24,.22]}},
    {id:"axis-cafe-waiter",x:1025,y:.36,z:1658,yaw:-.8,profile:11,mode:"talk",appearance:{cat:true}},
    {id:"axis-garden-sitter",x:979,y:.36,z:1848,yaw:0,profile:7,mode:"sit"},
    {id:"park-parent",x:-2364,y:.36,z:-372,yaw:0,profile:23,mode:"sit"},
    {id:"park-child",x:-2362.8,y:.36,z:-370.7,yaw:Math.PI,profile:9,mode:"talk"},
    {id:"park-tai-chi-a",x:-2274,y:.36,z:-356,yaw:0,profile:17,mode:"taichi"},
    {id:"park-tai-chi-b",x:-2270,y:.36,z:-356,yaw:.2,profile:7,mode:"taichi"},
    {id:"park-basketball",x:-2239,y:.49,z:-462,yaw:0,profile:1,mode:"basketball"},
    {id:"park-basketball-friend",x:-2231,y:.49,z:-461,yaw:-1.4,profile:14,mode:"talk"},
    {id:"station-platform-sit",x:-1538,y:15.11,z:-2220,yaw:0,profile:13,mode:"sit"},
    {id:"airport-seated",x:-1834,y:.36,z:1720,yaw:Math.PI/2,profile:0,mode:"sit"},
    {id:"airport-seat-west-a",x:-1948,y:.36,z:1648.92,yaw:Math.PI/2,profile:13,mode:"sit"},
    {id:"airport-seat-west-b",x:-1948,y:.36,z:1651.08,yaw:Math.PI/2,profile:19,mode:"sit"},
    {id:"airport-seat-mid-a",x:-1933,y:.36,z:1718.92,yaw:Math.PI/2,profile:4,mode:"sit"},
    {id:"airport-seat-mid-b",x:-1933,y:.36,z:1720,yaw:Math.PI/2,profile:16,mode:"sit"},
    {id:"airport-seat-south-a",x:-1948,y:.36,z:1791.54,yaw:Math.PI/2,profile:7,mode:"sit"},
    {id:"airport-seat-south-b",x:-1948,y:.36,z:1793.7,yaw:Math.PI/2,profile:18,mode:"sit"},
    {id:"airport-seat-family",x:-1933,y:.36,z:1860.38,yaw:Math.PI/2,profile:23,mode:"sit"},
    {id:"airport-family-child",x:-1930.6,y:.36,z:1861.2,yaw:-Math.PI/2,profile:9,mode:"wait"},
    {id:"airport-service-agent",x:-1897,y:.36,z:1788.3,yaw:Math.PI,profile:15,mode:"wait"},
    {id:"airport-a2-gate-agent",x:-1951.8,y:.36,z:1680.1,yaw:-Math.PI*.43,profile:20,mode:"wait"},
    {id:"airport-coffee-customer",x:-1935,y:.36,z:1960.8,yaw:0,profile:10,mode:"buy"},
    {id:"lake-watch-a",x:-2231,y:.51,z:-716,yaw:0,profile:4,mode:"sit"},
    {id:"lake-watch-b",x:-2229.8,y:.51,z:-716,yaw:0,profile:16,mode:"sit"}
  ].concat(Fabric.VENDORS,Club.SOCIAL,SouthShore.SOCIAL,IceyResidentSites.REPAIRER,IceyServiceLanes.STAFF,IceyArrowMarket.STAFF,Fabric.FRONTAGE_ACTIVITIES,RIVER_VISITS.people,DailyStreet.PEOPLE,DailyStreet.MARKET_PEOPLE));
  var AMBIENT=Object.freeze([
    {id:"main-river",kind:"water",x:1000,y:0,z:850,radius:340,gain:.65},
    {id:"west-river",kind:"water",x:-1350,y:0,z:850,radius:350,gain:.55},
    {id:"canton-pool",kind:"fountain",x:919,y:.6,z:1315,radius:42,gain:.5},
    {id:"west-park",kind:"birds",x:-2200,y:8,z:-800,radius:450,gain:.45},
    {id:"flower-avenue",kind:"crowd",x:1000,y:1,z:1710,radius:130,gain:.24},
    {id:"oldtown-market",kind:"crowd",x:-530,y:1,z:1470,radius:130,gain:.32},
    {id:"oldtown-covered-market",kind:"crowd",x:-866,y:1.45,z:1669,radius:84,gain:.30},
    {id:"rongqiao-stalls",kind:"crowd",x:-1400,y:1.4,z:2304,radius:62,gain:.32},
    {id:"dock-workshop-tools",kind:"machinery",x:1517,y:1.1,z:-746.18,radius:23,gain:.22},
    {id:"dock-yard-conversation",kind:"crowd",x:1489.66,y:1.22,z:-850.65,radius:13,gain:.15},
    {id:"financial-plaza",kind:"crowd",x:-1270,y:1,z:-840,radius:120,gain:.2},
    {id:"opera-plaza",kind:"crowd",x:1220,y:1,z:560,radius:110,gain:.22},
    {id:"crystal-interior",kind:"interior",x:1950,y:255,z:1516,radius:65,gain:.18},
    {id:"port-machinery",kind:"machinery",x:2758,y:27,z:-1520,radius:240,gain:.38},
    {id:"axis-fountain",kind:"fountain",x:976,y:1,z:1685,radius:55,gain:.57},
    {id:"lake-water",kind:"water",x:-2316,y:1,z:-865,radius:175,gain:.5},
    {id:"lake-birds",kind:"birds",x:-2320,y:8,z:-874,radius:210,gain:.38},
    {id:"wetland-birds",kind:"birds",x:2224,y:8,z:2390,radius:270,gain:.46},
    {id:"school-crowd",kind:"crowd",x:1170,y:1,z:-1190,radius:145,gain:.35},
    {id:"station-crowd",kind:"crowd",x:-1100,y:1,z:-2130,radius:240,gain:.39},
    {id:"terminal-interior",kind:"interior",x:-1878,y:9,z:1760,radius:180,gain:.29},
    {id:"play-swing",kind:"swing",x:-2331.5,y:2,z:-314,radius:30,gain:.25},
    {id:"rain-avenue-crowd",kind:"crowd",x:0,y:1,z:267,radius:120,gain:.3},
    {id:"north-tunnel",kind:"interior",x:-1750,y:4,z:-1900,radius:130,gain:.2}
  ].concat(Zoo.AMBIENT,Club.AMBIENT,SouthShore.AMBIENT));
  function stopPoints(route){var result=[];S.JUNCTIONS.forEach(function(j){var best=Infinity,distance=0,northSouth=true;
    route._path.segments.forEach(function(seg){var dx=seg.b[0]-seg.a[0],dz=seg.b[2]-seg.a[2],length2=dx*dx+dz*dz,t=Math.max(0,Math.min(1,((j.x-seg.a[0])*dx+(j.z-seg.a[2])*dz)/Math.max(.001,length2))),x=seg.a[0]+dx*t,z=seg.a[2]+dz*t,dist=(x-j.x)**2+(z-j.z)**2;
      if(dist<best){best=dist;distance=seg.start+t*seg.length;northSouth=Math.abs(dz)>Math.abs(dx);}
    });if(best<900)result.push({junction:j,distance:distance,northSouth:northSouth});
  });return result;}
  // Distribute each new length only between its own two corner tangents.
  // Apply in travel order so the other three sides keep their departures,
  // including vehicles waiting for the first light beside the tunnel.
  function financeDepartures(route){
    function stretch(axis,match){
      var tangents=route._path.segments.filter(s=>match(s.a));
      var first=tangents[0],last=tangents.at(-1),span=Math.abs(last.a[axis]-first.a[axis]);
      return {start:first.start,span,extra:last.start-first.start-span};
    }
    var east=stretch(2,p=>p[0]===-890&&p[2]>-1380&&p[2]<-710);
    var south=stretch(0,p=>p[2]===-710&&p[0]>-1750&&p[0]<-890);
    var order=east.start<south.start?[east,south]:[south,east];
    return function(fraction){
      var d=fraction*(route._path.length-east.extra-south.extra);
      for(var s of order)d+=s.extra*Math.min(1,Math.max(0,(d-s.start)/s.span));
      return d;
    };
  }
  function World(options){
    this.auroraTraffic=options?.auroraTraffic||null;
    this.meteor=options?.meteor||null;
    this.tsunami=options?.tsunami||null;
    this.volcano=options?.volcano||null;
    this.hail=options?.hail||null;
    this.hailMarket=options?.hailMarket||null;
    this.tornado=options?.tornado||null;
    this.lightning=options?.lightning||null;
    this.visitor=options?.visitor||null;
    this.swarm=options?.swarm||null;
    this.plant=options?.plant||null;
    this.villa=options?.villa||null;
    this.time=0;this.vehicles=[];this.people=[];this.routes=[];this.occupiedCrossings=new Set();
    CIRCUITS.forEach(function(c,index){[-1,1].forEach(function(direction){var route=path(direction>0?c.points:c.points.slice().reverse(),true,10,c.smoothLane||c.id==="city-link");route.id=c.id+"-"+direction;route.stops=stopPoints(route);route.busStops=(c.busStops||[]).filter(function(s){return s.direction===direction;}).map(function(s){var best=Infinity,distance=0;route._path.segments.forEach(function(seg){var dx=seg.b[0]-seg.a[0],dz=seg.b[2]-seg.a[2],f=Math.max(0,Math.min(1,((s.x-seg.a[0])*dx+(s.z-seg.a[2])*dz)/(dx*dx+dz*dz))),d=(seg.a[0]+dx*f-s.x)**2+(seg.a[2]+dz*f-s.z)**2;if(d<best){best=d;distance=seg.start+seg.length*f;}});return Object.assign({},s,{distance:distance});});route.lane=c.lane;route.speed=c.speed;this.routes.push(route);
      var loopLength=route._path.length,woodland=c.id==="woodland-bus";
      var departures=c.id==="financial"?financeDepartures(route):null;
      var crossing=woodland?new S.YieldCrossing(S.WOODLAND_CROSSING).signedAhead({route:route,distance:0}):Infinity;
      for(var i=0;i<c.units;i++){var bus=c.bus&&i%c.bus===0&&i<9,truck=c.freight&&i%3!==0,emergency=c.id==="civic"&&i===11,kind=emergency?"van":bus?"bus":truck?"truck":i%7===4?"van":"car";
        var seeded=woodland?WOODLAND_OFFSETS[direction][i]:undefined;
        var distance=Number.isFinite(seeded)&&Number.isFinite(crossing)?(crossing+seeded+2*loopLength)%loopLength:((i*.618034+index*.071+.03)%1)*loopLength;
        if(departures)distance=departures(distance/loopLength);
        var actor={id:route.id+"-"+i,route:route,distance:distance,speed:c.speed*(.82+(i%4)*.05),maxSpeed:c.speed*(.88+(i%4)*.04),length:bus?10.8:truck?8.6:kind==="van"?5.2:4.6,
        spec:{type:kind,paint:emergency?"white":PAINTS[(i+index*3+(direction>0?0:5))%PAINTS.length],driver:emergency?15:DRIVERS[(i+index)%DRIVERS.length],passengers:bus?[3,4,8,10,16,18,0,7]:truck||emergency?[]:[(i+3)%24],taxi:!bus&&!truck&&i%5===0,emergency:emergency?"ambulance":null}};
        if(bus&&route.id===FlowerBusSites.ROUTE){actor.spec.boardable=true;actor.spec.paint=[.73,.66,.46];actor.spec.passengers=[];}
        if(actor.id===BalloonSites.VEHICLE)Object.assign(actor.spec,{boardable:true,routeNumber:"23",paint:[.438,.666,.585],passengers:[]});
        this.vehicles.push(actor);
      }
    },this);},this);
    if(options?.streetShift){
      var taxi=this.vehicles.find(function(v){return v.id==="rain-avenue--1-5";});
      var segment=taxi.route._path.segments.find(function(s){return s.a[0]===0&&s.b[0]===0&&s.a[2]>=153&&s.b[2]<=153;});
      taxi.distance=segment.start+segment.a[2]-153;
      taxi.speed=0;taxi.dwell=50;taxi.shiftOffset=6.3;taxi.shift="雨巷交班出租车";
      taxi.spec.passengers=[];taxi.spec.atStop=true;taxi.spec.braking=true;
    }
    var express=expressRoad;[-1,1].forEach(function(direction){var route={points:direction>0?express.points:express.points.slice().reverse(),closed:true,smoothLane:express.smoothLane,id:"express-"+direction,lane:6.0,speed:29,stops:[]};route._path=S.segments(route);this.routes.push(route);
      for(var i=0;i<55;i++)this.vehicles.push({id:route.id+"-"+i,route:route,distance:(i/55+.007)%1*route._path.length,speed:26+i%5,maxSpeed:27+i%5,length:i%9===0?8.6:4.6,spec:{type:i%9===0?"truck":"car",paint:PAINTS[(i+direction+12)%PAINTS.length],driver:DRIVERS[(i+7)%DRIVERS.length],passengers:i%9===0?[]:[i%24],cargo:i%2?"silver":"teal"}});
    },this);
    WALK_PATHS.forEach(function(w,index){
      // The pottery crossing bends 90 degrees on its far pavement. Keep
      // both queues on their continuous miters rather than jumping across
      // the corner into the opposite queue when changing chords.
      // The Elm doglegs need continuous offsets too, not crossing AI.
      var route=path(w.points,!!w.closed,5,!!w.roadCrossing||!!w.miterOffset),length=route._path.length;
      route.id=w.id;
      var wardrobe=Wardrobe.role(w);
      route.stops=w.crossings?stopPoints(route):[];
      route.visit=w.visit;
      route.followTreads=w.followTreads;
      route.walkQueue=w.walkQueue;
       route.treadHeight=w.treadHeight;
      route.corridor=w.corridor||Math.max(.85,(w.spread||.55)+.35);
      route.roadCrossing=w.roadCrossing?new S.YieldCrossing(w.roadCrossing):null;
      var offset=w.laneOffset??(w.roadCrossing?Math.min(.61,route.corridor):Math.min(route.corridor*.75,Math.max(.47,(w.spread||.55)*.8)));
      for(var i=0;i<w.people;i++){
        var direction=i%2?1:-1,side=direction*offset;
        var start=w.roadCrossing?.starts?.[i]??(i+(w.phase??.5))/w.people*length;
        var distance=start>=0?start:length+start;
        var id=w.id+"-"+i,pose=point(route,distance,side),profile=A.PROFILES[w.profiles?w.profiles[i%w.profiles.length]:(i+index*3)%A.PROFILES.length];
        if(w.appearance)profile=Object.assign({},profile,w.appearance);
        if(w.team)profile=Object.assign({},profile,{bag:false,hat:null,top:w.team==="blue"?[.21,.47,.64]:[.74,.78,.73],bottom:[.17,.25,.34]});
        if(wardrobe)profile=Wardrobe.dress(profile,wardrobe,id,w.wardrobe);
        this.people.push({id:id,path:route,distance:distance,side:side,baseSide:Math.abs(side),direction:direction,
          speed:w.speed*(.9+i%3*.06),profile:profile,mode:w.mode||"walk",waiting:0,yaw:pose.yaw+(i%2?0:Math.PI),
          pose:pose,movingSpeed:0,travel:0,rainGear:w.rainGear?.[i]});
      }
    },this);
    this.signMixup=options?.signMixup||null;
    this.signAnchors=this.signMixup?.entryAnchors()||[];
    this.elmMenu=new StreetVisits.WindMenu(Fabric.ELM_MENU);
    this.riverStaff=[];
    this.dailyStaff=[];
    this.marketVendors=[];
    SOCIAL.forEach(function(s){
      var pose={x:s.x,y:s.y,z:s.z,yaw:s.yaw};
      var person={id:s.id,pose:pose,profile:s.appearance?Object.assign({},A.PROFILES[s.profile],s.appearance):A.PROFILES[s.profile],mode:s.mode,speed:0,direction:0};
      if(s.anchor)person.activityAnchor=s.anchor;
      if(RIVER_VISITS.people.includes(s))this.riverStaff.push(person);
      if(DailyStreet.PEOPLE.includes(s)||DailyStreet.MARKET_PEOPLE.includes(s))this.dailyStaff.push(person);
      this.people.push(person);
      if(s.hallPitch){
        person.marketDuty=MarketRoutine.vendorRoute(s.hallPitch,pose);
        this.marketVendors.push(person);
      }
    },this);
    this.activityAnchors=new StreetVisits.ActivityAnchors(Fabric.ACTIVITY_ANCHORS.concat(this.elmMenu.anchor,RIVER_VISITS.sites,DailyStreet.ANCHORS,DailyStreet.MARKET_ANCHORS,this.signAnchors,RiverDuty.anchors(),RiverBench.anchors(),counterVisits,printVisits,StreetVisits.villageShops(this.people)));
    if(options?.shopRegulars)this.activityAnchors.restoreRegulars(this.people,options.shopRegulars);
    this.events=new Events.Controller();this.people=this.people.concat(this.events.people);
    this.wildlife=new Wildlife.Controller();
    this.pets=new Pets.Controller();
    this.wetland=new WetlandWalks.Controller();
    this.deerEscape=new DeerEscape.Controller();
    this.streetCare=new StreetCare.Controller();
    this.boardroom=new Boardroom.Controller();
    this.rain=new Rain.Controller();
    this.puddleSteps=[];this.puddleContact=null;this.puddleSequence=0;
    this.woodland=new Woodland.Controller();
    this.linen=new Linen.Controller();
    this.flowerBus=new FlowerBus.Controller(this.vehicles);
    this.balloonBus=new Balloons.Controller(this.vehicles);
    this.stoolLane=new StoolLane.Controller(Fabric.STOOL_LANE);
    this.fanRepair=new FanRepair.Controller(Fabric.FAN_REPAIR);
    this.fishSign=new FishSign.Controller();
    this.passageLife=new PassageLife.Controller(Fabric.MENDING_HALL.life);
    this.litchiHoist=new LitchiHoist.Controller();
    this.opening=new Opening.Controller();
    this.capybaras=new Capybaras.Controller();
    this.supper=new StairSupper.Controller(Fabric.SUPPER);
    this.aquarium=new Aquarium.Controller(Fabric.AQUARIUM);
    this.ferry=new Ferry.Controller();
    this.waterBus=WaterBus.create(this.ferry.river);
    this.geese=new Geese.Controller();
    this.mill=new Mill.Controller(Fabric.MILL,this.people);
  }
  World.prototype.preparePeople=function(hooks){if(this.peoplePrepared||!hooks)return;this.peoplePrepared=true;
    var placed=this.people.filter(function(p){return !p.path&&!p.hidden;}),pets=this.pets,wetland=this.wetland,deer=this.deerEscape,care=this.streetCare,bus=this.flowerBus,opening=this.opening,capybaras=this.capybaras,supper=this.supper,aquarium=this.aquarium,balloons=this.balloonBus,stools=this.stoolLane,hoist=this.litchiHoist,fanRepair=this.fanRepair,fishSign=this.fishSign,passageLife=this.passageLife;
    pets.prepare(hooks);
    wetland.prepare(hooks);
    deer.prepare(hooks);
    care.prepare(hooks);
    function empty(p,pose){var radius=crowdRadius(p);return !pets.blocks(pose,radius)&&!wetland.blocks(pose,radius)&&!deer.blocks(pose,radius)&&!care.blocks(pose,radius)&&!bus.blocks(pose,radius)&&!opening.blocks(pose,radius)&&!capybaras.blocks(pose,radius)&&!supper.blocks(pose,radius)&&!aquarium.blocks(pose,radius)&&!balloons.blocks(pose,radius)&&!stools.blocks(pose,radius)&&!hoist.blocks(pose,radius)&&!fanRepair.blocks(pose,radius)&&!fishSign.blocks(pose,radius)&&!passageLife.blocks(pose,radius)&&!placed.some(function(q){var min=radius+crowdRadius(q)+.12;return Math.abs(pose.y-q.pose.y)<1.1&&(pose.x-q.pose.x)**2+(pose.z-q.pose.z)**2<min*min;});}
    this.people.forEach(function(p){if(!p.path||p.hidden)return;var initial=supported(p,Object.assign({},p.pose),hooks);if(initial&&!empty(p,initial))initial=null;
      if(!initial){for(var d=0;d<18&&!initial;d+=.6)for(var direction of [1,-1]){if(initial)break;for(var side of [p.side,0,.75,-.75,p.path.corridor,-p.path.corridor]){if(Math.abs(side)>p.path.corridor)continue;var distance=Math.max(.001,Math.min(p.path._path.length-.001,p.distance+direction*d)),test=supported(p,point(p.path,distance,side),hooks);if(test&&empty(p,test)){p.distance=distance;p.side=side;initial=test;break;}}}}
      if(!initial)throw new Error("步道没有可用站位："+p.id);p.pose=initial;placed.push(p);
    });
  };
  function crossingOffset(person,crossing){
    var at=crossing.config,axis=at.axis==="x"?"z":"x";
    return person.pose[axis]-at[axis];
  }
  function waitsAtCurb(person,vehicles,clearance){
    var crossing=person.path.roadCrossing;
    if(!crossing)return false;
    var at=crossing.config,offset=crossingOffset(person,crossing);
    var approach=Math.abs(offset)-at.roadWidth*.5;
    if(offset*person.direction>=0||approach<.22||approach>1.53)return false;
    // A gap to the centre line at the slowest walker speed plus six
    // seconds to react. Once committed, both traffic directions yield until
    // the final pedestrian clears the far kerb (occupiedCrossings).
    if(!clearance.has(crossing))clearance.set(crossing,crossing.canWalk(vehicles,at.roadWidth*.5/.99+6.0));
    return !clearance.get(crossing);
  }
  function walkToShelter(person,weather,dt,hooks,near,free,occupy){
    var fallingAsh=weather?.streetAsh||0,ice=weather?.hail||0;
    var run=person.shelter,rain=Math.max(weather?.rain||0,(weather?.snow||0)*.68),heat=weather?.heat||0;
    if(person.shelterRetry)person.shelterRetry=Math.max(0,person.shelterRetry-dt);
    if(!run&&!person.shelterRetry&&near&&(ice>.36||weather?.hailWarning||fallingAsh>.39||rain>.51||heat>.66)&&person.mode==="walk"&&!person.path.roadCrossing){
      person.rainGear??=WeatherPeople.gear(person.id);
      var cooling=heat>rain;
      var branch=(ice>.36||weather?.hailWarning||fallingAsh>.39||person.rainGear==="none"||cooling&&person.rainGear!=="umbrella")&&RainSites.shelter(person);
      if(branch){
        var p=person.pose;
        run=person.shelter={points:[[p.x,p.y,p.z],...branch],next:1,returning:false,blocked:0,cooling:cooling};
      }
    }
    if(!run)return false;
    var staying=ice>.16||weather?.hailWarning||fallingAsh>.21||(run.cooling?heat>.43:rain>.24);
    if(!run.returning&&(!staying||run.blocked>4.2)){
      if(run.blocked>4.2)person.shelterRetry=10;
      run.returning=true;run.next--;run.blocked=0;
    }
    var target=run.points[run.next];
    if(!target)return true;
    var pose=person.pose,dx=target[0]-pose.x,dz=target[2]-pose.z,length=Math.hypot(dx,dz);
    var maxSpeed=run.returning||run.cooling?person.speed:person.profile.elder?1.73:2.65;
    var travel=Math.min(length,maxSpeed*dt),fraction=length?travel/length:1;
    var next=supported(person,{x:pose.x+dx*fraction,y:pose.y+(target[1]-pose.y)*fraction,z:pose.z+dz*fraction},hooks);
    if(next&&free(person,next)){
      var desired=length>.02?Math.atan2(dx,dz):person.yaw;
      person.yaw+=difference(desired,person.yaw)*Math.min(1,dt*9);
      next.yaw=person.yaw;
      person.movingSpeed=travel/Math.max(.001,dt);
      person.travel+=travel;
      run.blocked=0;
      occupy(person,next);
      if(fraction===1){
        run.next+=run.returning?-1:1;
        if(run.next<0)person.shelter=null;
      }
    }else run.blocked+=dt;
    return true;
  }
  function avoidStreetHazard(person,hazard){
    var pose=person.pose,path=person.path;
    var distance=hazard?Math.hypot(pose.x-hazard.x,pose.z-hazard.z):Infinity;
    if(distance<(hazard?.radius||0)&&Math.abs(pose.y-hazard.y)<5&&!person.eventOwned&&!path.roadCrossing){
      if(!person.meteorEscape){
        person.meteorEscape={mode:person.mode,speed:person.speed};
        person.waiting=0;person.activity=null;person.photoTime=0;
      }
      var length=path._path.length,ahead=person.distance+person.direction*1.3;
      var step=point(path,path.closed?(ahead+length)%length:Math.min(length-.001,Math.max(.001,ahead)),person.side);
      if(Math.hypot(step.x-hazard.x,step.z-hazard.z)<distance-.05){
        var reverse=person.distance-person.direction*1.3;
        var exit=point(path,path.closed?(reverse+length)%length:Math.min(length-.001,Math.max(.001,reverse)),person.side);
        if(Math.hypot(exit.x-hazard.x,exit.z-hazard.z)>=distance-.05){
          person.direction*=-1;person.detourSide=null;
        }else person.waiting=Math.max(person.waiting,.42);
      }
      if(person.mode!=="cycle"){
        person.mode=hazard.hurry?"run":"walk";
        person.speed=Math.max(person.meteorEscape.speed,hazard.hurry?(person.profile.elder?1.58:2.76):1.38);
      }
    }else if(person.meteorEscape){
      person.mode=person.meteorEscape.mode;person.speed=person.meteorEscape.speed;person.meteorEscape=null;
    }
  }
  World.prototype.walk=function(elapsed,hooks,observer,cycle,weather,clock,seatPlayer){var storm=this.tornado,lightning=this.lightning,buckets=new Map(),crossingClearance=new Map(),geese=this.geese,pets=this.pets,wetland=this.wetland,deer=this.deerEscape,care=this.streetCare,bus=this.flowerBus,opening=this.opening,capybaras=this.capybaras,supper=this.supper,aquarium=this.aquarium,balloons=this.balloonBus,stools=this.stoolLane,hoist=this.litchiHoist,fanRepair=this.fanRepair,fishSign=this.fishSign,passageLife=this.passageLife;this.people.forEach(function(p){if(p.hidden||storm?.motion(p.id))return;var key=cellKey(p.pose);if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(p);});
    var impact=this.meteor?.pedestrianHazard(),wind=storm?.roadHazard(),swarm=this.swarm;
    if(wind)wind.hurry=true;
    function free(p,pose){
      if(seatPlayer&&p.shopStreet&&p.path===p.shopStreet&&StreetVisits.playerInWay(seatPlayer,p.pose,pose))return false;
      var cx=Math.floor(pose.x/2),cz=Math.floor(pose.z/2),r=crowdRadius(p);if(cycle?.blocks(pose.x,pose.z,pose.y,r)||pets.blocks(pose,r)||geese.blocks(pose,r)||wetland.blocks(pose,r)||deer.blocks(pose,r)||care.blocks(pose,r)||bus.blocks(pose,r)||opening.blocks(pose,r)||capybaras.blocks(pose,r)||supper.blocks(pose,r)||aquarium.blocks(pose,r)||balloons.blocks(pose,r)||stools.blocks(pose,r)||hoist.blocks(pose,r)||fanRepair.blocks(pose,r)||fishSign.blocks(pose,r)||passageLife.blocks(pose,r))return false;for(var x=cx-1;x<=cx+1;x++)for(var z=cz-1;z<=cz+1;z++){var nearby=buckets.get(x*8192+z);if(!nearby)continue;for(var q of nearby){if(q===p||Math.abs(pose.y-q.pose.y)>1.1)continue;var min=r+crowdRadius(q)+.12;if((pose.x-q.pose.x)**2+(pose.z-q.pose.z)**2<min*min)return false;}}return true;}
    function occupy(p,pose){
      var old=buckets.get(cellKey(p.pose));
      old.splice(old.indexOf(p),1);
      p.pose=pose;
      var key=cellKey(pose);
      if(!buckets.has(key))buckets.set(key,[]);
      buckets.get(key).push(p);
    }
    var anchors=this.activityAnchors;
    const onStreet=p=>buckets.get(cellKey(p.pose))?.includes(p);
    anchors.sweep(this.people,onStreet);
    var activityContext={placement:hooks?function(p,pose){return supported(p,pose,hooks);}:null,free:free,occupy:occupy,
      onStreet,shopExit:(p,distance)=>point(p.path,distance,p.side),
      minute:clock?.minutes??360,enabled:true,interrupt:false,heavyRain:false,riverRain:false,covered:hooks?.roofed,
      seatPlayer:seatPlayer,seatGround:hooks?.ground,seatClear:hooks?.clear,time:this.time,rain:weather?.rain||0,ferryService:this.ferry.current.service};
    this.people.forEach(function(p){if(!p.path||p.hidden)return;
      var dt=elapsed,near=false;
      if(observer){
        var distance2=(p.pose.x-observer[0])**2+(p.pose.y-observer[1])**2+(p.pose.z-observer[2])**2;
        near=distance2<104**2;
        var interval=distance2<185**2?0:distance2<420**2?.046:.090;
        p.walkDelta=(p.walkDelta||0)+elapsed;
        if(p.walkDelta<interval)return;
        dt=Math.min(.12,p.walkDelta);p.walkDelta-=dt;
      }
      if(storm?.motion(p.id)||dt>0&&p.mode!=="cycle"&&!p.eventOwned&&storm?.attempt(p.id,"person",p.pose))return;
      var danger=wind&&(!impact||Math.hypot(p.pose.x-wind.x,p.pose.z-wind.z)<Math.hypot(p.pose.x-impact.x,p.pose.z-impact.z))?wind:impact;
      var insects=swarm?.pedestrianHazard(p.pose);
      if(insects&&(!danger||Math.hypot(p.pose.x-insects.x,p.pose.z-insects.z)<Math.hypot(p.pose.x-danger.x,p.pose.z-danger.z)))danger=insects;
      if(danger||p.meteorEscape)avoidStreetHazard(p,danger);
      var startled=lightning?.reaction(p);
      if(startled?.kind==="shock"&&startled.holding){p.movingSpeed=0;return;}
      p.movingSpeed=0;if(p.waiting>0){p.waiting=Math.max(0,p.waiting-dt);if(!p.waiting)p.activity=null;return;}
      if(p.photoTime>0){p.photoTime=Math.max(0,p.photoTime-dt);return;}
      const harshLocal=Boolean(p.meteorEscape||weather?.hailWarning||weather?.streetAsh>.39),heavyRain=weather?.rain>.64;
      const localWeather=harshLocal||heavyRain;
      activityContext.heavyRain=heavyRain;activityContext.riverRain=heavyRain&&!harshLocal&&!danger;
      const leavingWeather=Boolean(danger||localWeather);
      activityContext.enabled=!leavingWeather;activityContext.interrupt=leavingWeather;activityContext.returnAnchor=null;
      activityContext.allowDistantEvent=null;
      // A distant disaster still has its own game event, but this covered
      // shop should not expel someone when neither its feet nor its approach
      // is in the effect radius. Old anchor policies outside this shop stay put.
      if(this.signMixup&&danger&&!localWeather&&this.signAnchors.some(a=>p.path?.id===a.gate.route)){
        const radius=Number.isFinite(danger.radius)?danger.radius:Infinity;
        if(Math.hypot(danger.x-p.pose.x,danger.z-p.pose.z)>radius+2.4&&
           this.signAnchors.every(a=>{
             const seat=a.slots[0].pose;
             return Math.hypot(danger.x-seat[0],danger.z-seat[2])>radius+34;
           }))activityContext.allowDistantEvent=a=>this.signAnchors.includes(a);
      }
      const trial=p.activityTrip||p.shopDeparture?.trip;
      if(trial&&this.signAnchors.includes(trial.anchor)){
        if(this.signMixup?.releaseGuest(p.id))activityContext.returnAnchor=trial.anchor;
        // Free the literal counter space once clear. The departing original actor
        // retains the returning trip and must still walk all the way back.
        if(trial.phase==="return"&&Math.hypot(p.pose.x-trial.slot.pose[0],p.pose.z-trial.slot.pose[2])>1.48&&
          anchors.reserved.get(trial.slot.id)===p.id){
          anchors.reserved.delete(trial.slot.id);
          anchors.index.groups.get(trial.anchor.group).holders.delete(p.id);
        }
      }
      if(trial&&anchors.step(p,dt,activityContext))return;
      if(walkToShelter(p,weather,dt,hooks,near,free,occupy))return;
      var snapshot=wetland.photo(p)??deer.photo(p)??care.photo(p)??this.woodland.photo(p)??balloons.photo(p)??geese.photo(p);
      if(snapshot&&snapshot.stamp!==p.photoStamp){p.photoStamp=snapshot.stamp;p.photoYaw=snapshot.yaw;p.photoTime=2.65;return;}
      if(anchors.step(p,dt,activityContext))return;
      // After turning around, a resident may be on the wrong half of the
      // crossing. Waiting for a car must stop forward motion, not prevent a
      // checked lateral step to clear the exit for people already on the road.
      var crossingLane=!!p.path.roadCrossing;
      if(crossingLane&&(Math.abs(p.side-p.direction*p.baseSide)>.04||waitsAtCurb(p,this.vehicles,crossingClearance))){
        p.blocked=true;p.detourSide=null;p.stuck=0;
        var move=Math.max(-dt*.85,Math.min(dt*.85,p.direction*p.baseSide-p.side));
        if(Math.abs(move)<1e-6)return;
        var nextSide=p.side+move,shifted=supported(p,point(p.path,p.distance,nextSide),hooks);
        if(shifted&&free(p,shifted)){
          p.side=nextSide;p.travel+=Math.abs(move);p.movingSpeed=Math.abs(move)/dt;
          shifted.yaw=p.yaw;occupy(p,shifted);
        }
        return;
      }
      p.blocked=aquarium.holds(p)||(p.path.stops||[]).some(function(stop){var ahead=(stop.distance-p.distance)*p.direction,edge=stop.junction.width/2+2.4;return ahead>=edge&&ahead<edge+1.5&&!green(this.time,stop.junction,stop.northSouth);},this);if(p.blocked)return;
      var stride=p.speed*dt*(startled?.kind==="startle"&&startled.holding?1.51:1);
      var length=p.path._path.length,distance=p.distance+p.direction*stride;
      var arrival=distance>=length?p.path.visit:null;
      if(!arrival&&!p.path.closed&&(distance<=0||distance>=length)){
        p.direction*=-1;p.waiting=.7;return;
      }
      distance=arrival?length-.00001:(distance+length)%length;
      var approaching=p.path.visit&&p.direction>0&&length-distance<1.8;
      // Keep a queue on each side of the crossing and its approaches.
      // Overtaking a stopped neighbour would put both queues in one lane.
      var queue=crossingLane||p.path.walkQueue&&p.pose.x>p.path.walkQueue[0]&&p.pose.x<p.path.walkQueue[1];
      var desired=approaching?0:(queue?null:p.detourSide)??deer.shoulder(p)??p.direction*p.baseSide;
      var step=dt*.85,side=p.side+Math.max(-step,Math.min(step,desired-p.side)),sides=[side,p.side,p.side+step,p.side-step],accepted=null,acceptedSide=p.side;
      var queuedOnClearWalk=false;
      for(var candidate of sides){
        if(Math.abs(candidate)>p.path.corridor||queue&&Math.abs(candidate-p.direction*p.baseSide)>(crossingLane ? .04 : .12))continue;
        var pose=supported(p,point(p.path,distance,candidate),hooks);
        if(!pose)continue;
        if(free(p,pose)){accepted=pose;acceptedSide=candidate;break;}
        if(queue)queuedOnClearWalk=true;
      }
      // A resident ahead is not a wall. On the station shoulder, stay on the
      // measured side and wait to be let through instead of reversing into the oncoming lane.
      if(!accepted&&queuedOnClearWalk){p.blocked=true;p.stuck=0;return;}
      if(!accepted){if(p.detourSide==null){var look=Math.max(.001,Math.min(p.path._path.length-.001,p.distance+p.direction*1.2));for(var target of [p.path.corridor,-p.path.corridor]){var future=supported(p,point(p.path,look,target),hooks);if(future&&free(p,future)){p.detourSide=target;p.detourRemaining=3.5;break;}}}
        if(p.detourSide!=null){var candidate=p.side+Math.sign(p.detourSide-p.side)*step;if(Math.abs(candidate)<=p.path.corridor){var pose=supported(p,point(p.path,p.distance,candidate),hooks);if(pose&&free(p,pose)){accepted=pose;acceptedSide=candidate;distance=p.distance;}}}}
      if(accepted){var dx=accepted.x-p.pose.x,dz=accepted.z-p.pose.z,travel=Math.hypot(dx,dz),advancing=distance!==p.distance;p.travel+=travel;p.routeTravel=(p.routeTravel||0)+(advancing?stride:0);p.movingSpeed=travel/Math.max(dt,.001);var yaw=advancing?accepted.yaw+(p.direction<0?Math.PI:0):Math.atan2(dx,dz);p.distance=distance;p.side=acceptedSide;p.stuck=advancing?0:(p.stuck||0)+dt;if(advancing&&p.detourSide!=null){p.detourRemaining-=p.speed*dt;if(p.detourRemaining<=0)p.detourSide=null;}p.yaw+=difference(yaw,p.yaw)*Math.min(1,dt*7);
        if(arrival&&Math.abs(acceptedSide)<.055){
          p.direction=-1;p.waiting=arrival.seconds;p.activity=arrival.mode;p.movingSpeed=0;p.yaw=accepted.yaw;
        }
        accepted.yaw=p.yaw;occupy(p,accepted);
      }
      else {p.stuck=(p.stuck||0)+dt;p.blocked=true;}
      if(p.stuck>2.2){p.direction*=-1;p.detourSide=null;p.stuck=0;p.waiting=.35;}
    },this);
    this.elmMenu.update(anchors,this.time);
    this.pedestrianBuckets=buckets;
  };
  World.prototype.signGuest=function(){
    for(const a of this.signAnchors){
      const id=this.activityAnchors.reserved.get(a.slots[0].id),p=this.activityAnchors.active.get(id),trip=p?.activityTrip;
      if(trip?.anchor===a)return {id,phase:trip.phase,seconds:trip.seconds};
    }
    return null;
  };
  World.prototype.peopleNear=function(x,z,y,r){
    function intersects(person){
      if(person.hidden||Math.abs(y-person.pose.y)>.95)return false;
      var range=r+crowdRadius(person);
      return (x-person.pose.x)**2+(z-person.pose.z)**2<range*range;
    }
    if(!this.pedestrianBuckets)return this.people.some(intersects);
    var span=r+.88;
    for(var i=Math.floor((x-span)/2);i<=Math.floor((x+span)/2);i++){
      for(var j=Math.floor((z-span)/2);j<=Math.floor((z+span)/2);j++){
        if(this.pedestrianBuckets.get(i*8192+j)?.some(intersects))return true;
      }
    }
    return false;
  };
  function roadOffset(v){return v.route.lane+(v.pullOver||0)+(v.shiftOffset||0);}
  function roadPose(v,ground){
    var pose=point(v.route,v.distance,roadOffset(v));
    var floor=ground?.(pose.x,pose.z,pose.y+.8),drop=v.spec.type==="car"||v.spec.type==="van"?.01:0;
    pose.y=(Number.isFinite(floor)?floor:pose.y+.19)-drop;
    return pose;
  }
  function canHandOver(v){return !!(v?.shift&&!v.meteorDisabled&&v.dwell>0&&Math.abs(v.speed)<=.035&&!v.spec.passengers.length);}
  World.prototype.liveRoadVehicles=function(player,ground){
    return this.vehicles.filter(canHandOver).map(function(v){
      var pose=roadPose(v,ground);
      return {...pose,id:v.id,label:v.shift,type:v.spec.type,paint:v.spec.paint,taxi:v.spec.taxi,speed:v.speed,passengers:[]};
    }).filter(function(v){return Math.abs(v.x-player.x)<12&&Math.abs(v.z-player.z)<12;});
  };
  World.prototype.claimRoadVehicle=function(id){
    var index=this.vehicles.findIndex(function(v){return v.id===id;});
    if(!canHandOver(this.vehicles[index]))return false;
    // The vehicle keeps its ID and moves from the route fleet to the driving controller.
    this.vehicles.splice(index,1);
    this.trafficFootprints=null;
    return true;
  };
  World.prototype.trafficNear=function(x,z,y,r,excluded,road){
    if(this.geese.blocksDrive({x:x,y:y,z:z},r))return true;
    if(!this.trafficFootprints){
      var storm=this.tornado;
      var moving=this.vehicles.filter(function(v){return !storm?.motion(v.id);}).map(function(v){
        var pose=v.spec.boardable?FlowerBus.vehiclePose(v):point(v.route,v.distance,roadOffset(v));
        return footprint(pose,v.spec.type,v.id);
      });
      var stopped=PARKED.concat(road?.stowed?.()||[]).map(function(p){var vehicle=road?.parked(p);return vehicle===null?null:footprint(vehicle?.pose||p,p.type,p.id);}).filter(Boolean);
      this.trafficFootprints=moving.concat(stopped);
    }
    function occupied(vehicle){return vehicle.id!==excluded&&trafficContains(vehicle,x,z,y,r);}
    return this.trafficFootprints.some(occupied)||Boolean(this.auroraTraffic?.hazards().some(occupied))||
      Boolean(this.meteor?.hazards().some(occupied))||Boolean(this.visitor?.hazards().some(occupied))||
      Boolean(this.swarm?.hazards().some(occupied));
  };
  function driverHazards(road){
    if(!road)return [];
    var active=road.vehicle(),poses=road.movedVehicles().map(function(vehicle){
      return {pose:vehicle.pose,halfLength:vehicle.length*.5};
    });
    return active?poses.concat(footprint(active.pose,active.spec.type,active.id)):poses;
  }
  function playerTrafficLimit(vehicle,target,hazards){
    if(!hazards.length)return target;
    var here=point(vehicle.route,vehicle.distance,vehicle.route.lane),sin=Math.sin(here.yaw),cos=Math.cos(here.yaw);
    for(var hazard of hazards){
      var pose=hazard.pose,dx=pose.x-here.x,dz=pose.z-here.z;
      if(Math.abs(pose.y-here.y)>2||Math.abs(dx)>52||Math.abs(dz)>52)continue;
      var ahead=dx*sin+dz*cos,lateral=Math.abs(dx*cos-dz*sin);
      var front=hazard.halfLength,side=2.45;
      if(hazard.kind==="swarm"){
        var along=Math.abs(Math.cos(pose.yaw-here.yaw)),across=Math.abs(Math.sin(pose.yaw-here.yaw));
        front=hazard.halfLength*along+hazard.halfWidth*across;
        side=hazard.halfLength*across+hazard.halfWidth*along+1.16;
      }
      if(ahead>0&&ahead<50&&lateral<side)target=Math.min(target,Math.sqrt(Math.max(0,5*(ahead-front-vehicle.length*.5-2.2))));
    }
    return target;
  }
  World.prototype.update=function(time,hooks,observer,controls){this.preparePeople(hooks);var dt=Math.max(0,Math.min(.12,time-this.time));this.time=time;
    this.riverChime?.tick(time,observer);
    this.ferry.update(time);
    if(controls?.clock){
      for(var host of this.riverStaff.concat(this.dailyStaff)){
        // Finish serving any guest who arrived before closing.
        var stall=this.activityAnchors.index.anchors.get(host.activityAnchor),m=controls.clock.minutes;
        host.hidden=m<stall.hours[0]||m>=stall.hours[1];
        // Sharing approach capacity with a self-service cabinet does not
        // reopen a closed shop. Only a guest who still needs a host does.
        if(host.hidden)for(var guest of this.activityAnchors.index.groups.get(stall.group).holders){
          if(this.activityAnchors.active.get(guest)?.activityTrip?.anchor.retainHost!==false){
            host.hidden=false;break;
          }
        }
      }
      for(var vendor of this.marketVendors){
        var shift=MarketRoutine.vendorAt(vendor.marketDuty,controls.clock.minutes);
        vendor.hidden=!shift;
        if(shift){vendor.pose=shift.pose;vendor.shiftSpeed=shift.speed;vendor.travel=shift.travel;}
      }
    }
    if(dt===0)return;
    this.events.update(dt,time,this,hooks);
    this.wildlife.update(time,this.people);
    this.wetland.update(dt,time,hooks,this.vehicles,this.people);
    this.deerEscape.update(dt,time,hooks,this.people);
    this.streetCare.update(dt,time,hooks,this.people,controls?.streetCareErrand);
    this.boardroom.update(dt,observer,controls?.boardroomErrand);
    this.rain.update(dt,observer,hooks,controls?.weather);
    this.woodland.update(dt,observer,hooks?.ground,this.vehicles);
    this.linen.update(dt,observer);
    this.passageLife.update(dt,observer,hooks?.ground);
    this.opening.update(dt,observer,hooks?.ground);
    this.capybaras.update(dt,observer,hooks?.ground);
    this.supper.update(dt,observer,hooks?.ground);
    this.aquarium.update(dt,observer,hooks?.ground,this.people);
    var hazards=driverHazards(controls?.road);
    if(this.auroraTraffic)hazards.push(...this.auroraTraffic.hazards());
    if(this.meteor)hazards.push(...this.meteor.hazards());
    if(this.visitor)hazards.push(...this.visitor.hazards());
    if(this.swarm)hazards.push(...this.swarm.hazards());
    var meteorRoad=this.meteor?.roadImpact(),storm=this.tornado,wind=storm?.roadHazard();
    var automatic=this.vehicles.filter(function(v){
      if(!v.manual)return true;
      hazards.push(footprint(v.manual.pose,v.spec.type,v.id));return false;
    });
    this.geese.update(dt,time,observer,hooks?.ground,automatic,hazards,controls?.geese);
    this.occupiedCrossings.clear();
    for(var person of this.people){
      var crossing=person.path?.roadCrossing;
      if(crossing&&!person.hidden&&Math.abs(crossingOffset(person,crossing))<crossing.config.roadWidth*.5+.16){
        this.occupiedCrossings.add(crossing);
      }
    }
    var speeds=new Map(),timetable=TrafficRoutine.schedule(controls?.clock?.minutes);
    var brakingWeather=1-.41*(controls?.weather?.hail||0);
    if(controls?.cycle)hazards.push(...controls.cycle.hazards());
    this.routes.forEach(function(route){var cars=this.vehicles.filter(function(v){return v.route===route&&!v.manual;}).sort(function(a,b){return a.distance-b.distance;});
      cars.forEach(function(v,i){var next=cars[(i+1)%cars.length];
        if(next.shiftOffset>3.4&&cars.length>2)next=cars[(i+2)%cars.length];
        if(meteorRoad?.landing&&!v.meteorDisabled){
          var candidate=point(v.route,v.distance,roadOffset(v));
          if(Math.abs(candidate.y-meteorRoad.y)<2&&
            Math.hypot(candidate.x-meteorRoad.x,candidate.z-meteorRoad.z)<meteorRoad.radius*.62+v.length*.34)
            v.meteorDisabled=true;
        }else if(v.meteorDisabled&&!meteorRoad)v.meteorDisabled=false;
        if(v.meteorDisabled){speeds.set(v,0);return;}
        if(storm?.motion(v.id)){speeds.set(v,0);return;}
        var windy=false;
        if(wind&&!v.spec.boardable){
          var normalPose=point(v.route,v.distance,roadOffset(v));
          windy=Math.abs(normalPose.y-wind.y)<5&&Math.hypot(normalPose.x-wind.x,normalPose.z-wind.z)<wind.radius+19;
          var carriesPassengers=v.spec.type==="bus"||v.spec.emergency;
          if(dt>0&&windy&&!carriesPassengers&&storm.attempt(v.id,"car",normalPose)){
            speeds.set(v,0);return;
          }
        }
        var gap=(next.distance-v.distance+route._path.length)%route._path.length-(v.length+next.length)/2,target=this.events.traffic(v,dt);
        target=TrafficRoutine.pace(v,target,timetable)*brakingWeather;
        if(windy)target=Math.min(target,3.4);
        target=this.geese.trafficCap(v,this.woodland.trafficCap(v,this.wetland.trafficCap(v,target)));
        for(var crossing of this.occupiedCrossings)target=crossing.pedestrianCap(v,target);
        target=playerTrafficLimit(v,target,hazards);
        if(cars.length>1)target=Math.min(target,Math.sqrt(Math.max(0,2*2.8*(gap-3.2))));
        route.stops.forEach(function(stop){var ahead=(stop.distance-v.distance+route._path.length)%route._path.length;
          if(!green(time,stop.junction,stop.northSouth)&&ahead<Math.max(35,v.speed*v.speed/5+22))target=Math.min(target,Math.sqrt(Math.max(0,2*2.9*(ahead-14-v.length/2))));
        });
        if(v.spec.boardable)target=FlowerBus.traffic(v,target);
        else{
        v.dwell=Math.max(0,(v.dwell||0)-dt);if(v.dwell>0)target=0;
        if(v.shiftOffset&&v.dwell===0)v.shiftOffset=Math.max(0,v.shiftOffset-dt*1.16);
        if(v.spec.type==="bus"&&v.dwell===0)(route.busStops||[]).forEach(function(stop){var ahead=(stop.distance-v.distance+route._path.length)%route._path.length;if(v.servedStop===stop.id&&ahead>route._path.length/2)v.servedStop=null;if(v.servedStop===stop.id)return;if(ahead<45)target=Math.min(target,Math.sqrt(Math.max(0,2*2.2*ahead)));if(ahead<.7&&v.speed<.45){var boarding=TrafficRoutine.stop(v,timetable);v.dwell=boarding.seconds;if(boarding.passengers)v.spec.passengers=boarding.passengers;v.servedStop=stop.id;target=0;}});
        v.spec.atStop=v.dwell>0;
        }
        var speed=Math.max(0,v.speed+Math.max(-dt*3.2,Math.min(dt*1.8,target-v.speed)));
        speeds.set(v,v.spec.boardable?FlowerBus.limitTravel(v,speed,dt):speed);
      },this);
    },this);
    this.vehicles.forEach(function(v){
      if(v.manual)return;
      var speed=speeds.get(v),travel=speed*dt;
      v.spec.braking=speed<v.speed-.025||speed<.2;
      v.speed=speed;
      if(v.spec.boardable)v.spec.wheelTravel=(v.spec.wheelTravel||0)+travel;
      v.distance=(v.distance+travel)%v.route._path.length;
    });
    this.trafficFootprints=null;
    this.flowerBus.update(dt,hooks?.ground,this.vehicles);
    this.balloonBus.update(dt,time,hooks?.ground,this.vehicles);
    this.stoolLane.update(dt,time,hooks?.ground,this.people);
    this.fanRepair.update(dt,time,hooks?.ground,this.people);
    this.fishSign.update(dt,time,hooks?.ground);
    this.litchiHoist.update(dt,observer,hooks?.ground);
    this.pets.update(dt,hooks,this.people);
    var streetWeather=this.rain.weather(controls?.weather,observer);
    this.walk(dt,hooks,observer,controls?.cycle,{...streetWeather,streetAsh:controls?.volcanoAsh},controls?.clock,controls?.seatPlayer);
    this.mill.update(time);
  };
  World.prototype.clearPuddleSteps=function(){this.puddleSteps.length=0;this.puddleContact=null;};
  World.prototype.drawPuddleSteps=function(b,audio,player,step,reducedMotion){
    var contacts=this.puddleSteps,time=this.time;
    while(contacts.length&&time-contacts[0].time>=.54)contacts.shift();
    if(player&&!player.transport&&!player.traversal&&(step!==null||player.landing)){
      var landing=Boolean(player.landing),key=landing?"landing-"+player.landing:"step-"+step;
      var x=player.x-RainSites.X,z=player.z-RainSites.Z;
      if(key!==this.puddleContact&&x>=-26&&x<=26&&Math.abs(z)<2.85){
        var yaw=player.bodyYaw||0,side=landing?0:(step%2?.114:-.114);
        var reach=landing?0:A.stride(player.mode,PLAYER_PROFILE,player.crouch)*.27;
        x+=Math.sin(yaw)*reach+Math.cos(yaw)*side;
        z-=Math.cos(yaw)*reach-Math.sin(yaw)*side;
        var basin=x<0?0:1,level=this.rain.water[basin].level;
        var depth=level-RainSites.height(RainSites.BASINS[basin],x,z);
        if(depth>.011&&player.y<=level+.045){
          var power=Math.min(1,.29+depth*3.2+(landing?.33:player.mode==="run"?.19:0));
          var id=++this.puddleSequence;
          contacts.push({id:id,x:x,z:z,basin:basin,time:time,power:power});
          audio.push({id:"controlled-player-puddle",kind:"puddle-step",x:x+RainSites.X,y:level,z:z+RainSites.Z,
            gain:power*.72,radius:13,pitch:landing?.84:1,oneShot:true,event:id});
        }
      }
      this.puddleContact=key;
    }
    if(reducedMotion||!contacts.length)return;
    var water=this.rain.water;
    b.site("puddle-steps","接雨巷的水花",RainSites.X,RainSites.Z,"鞋底踩入积水的位置会泛起水圈。",function(){
      for(var contact of contacts){
        var level=water[contact.basin].level,terrain=RainSites.BASINS[contact.basin];
        var age=time-contact.time,strength=contact.power,fade=Math.max(0,1-age/.54);
        var radius=.042+age*(.48+strength*.52),height=level+.007;
        var color=[.30+fade*.22,.47+fade*.21,.49+fade*.23];
        if(level-RainSites.height(terrain,contact.x,contact.z)<.007)continue;
        for(var i=0;i<10;i++){
          var a=i*Math.PI/5,c=(i+1)*Math.PI/5;
          var x=contact.x+Math.cos(a)*radius,z=contact.z+Math.sin(a)*radius;
          var u=contact.x+Math.cos(c)*radius,v=contact.z+Math.sin(c)*radius;
          if(Math.max(RainSites.height(terrain,x,z),RainSites.height(terrain,u,v))<level-.004){
            b.beam("ring-"+contact.id+"-"+i,[x,height,z],[u,height,v],.003+.011*fade,color,
              {material:16,emission:.16*fade,solid:false});
          }
          if(i>=5||age>.25)continue;
          var spread=age*(.45+.05*i)*strength,arc=age*(1.12+.11*i)*strength-4.9*age*age;
          if(arc>.005)b.ball("drop-"+contact.id+"-"+i,contact.x+Math.cos(a)*spread,level+arc,contact.z+Math.sin(a)*spread,
            .012,.018,.012,color,{material:16,emission:.2,solid:false});
        }
      }
    });
  };
  World.prototype.frame=function(camera,ground,aspect,original,player,controls,observeResident){var b=new G.Builder("living"),audio=[],windowVisits=[],metrics={people:this.people.length,vehicles:this.vehicles.length+PARKED.length+1,visiblePeople:0,visibleVehicles:0};
    var apiaryWork=controls?.apiaryWork,golfPlay=controls?.golfPlay;
    var shift=original&&controls?.clock?Shift:null;
    if(original){b.skinPoses=[];b.skinEye=camera;}
    b.observeResident=observeResident;
    var miner=original&&player&&controls?.meteorTool&&!golfPlay?.action?controls.meteorTool:null;
    var meteorTools=miner?globalThis.CityShuttleMeteorTools:null;
    if(original&&player?.showBody){
      var onTransport=["ferry","ferry-drive","water-bus-drive","bus-ride","bus-drive","train-ride","plane-ride","trolley-race"].includes(player.transport);
      var pose={x:player.x,y:player.y,z:player.z,yaw:Math.PI-player.bodyYaw,pitch:player.pitch,footGround:onTransport?null:ground,
        crouch:player.crouch,gaitCycles:player.gaitCycles,seatBlend:player.seatBlend};
      if(player.traversal){
        var contact=player.traversal.contact,dx=contact[0]-player.x,dz=contact[2]-player.z;
        var sin=Math.sin(pose.yaw),cos=Math.cos(pose.yaw);
        pose.traversal={kind:player.traversal.kind,progress:player.traversal.progress,
          contact:[dx*cos-dz*sin,contact[1]-player.y,dx*sin+dz*cos]};
      }
      if(player.parcel){var height=.91-.26*(player.crouch||0);pose.handTargets=[[-.265,height,.47],[.265,height,.47]];}
      if(player.carry==="banyan-bundle")pose.handTargets=StreetCare.carryHands(player);
      if(apiaryWork&&player.carry===apiaryWork.carryId)pose.handTargets=apiaryWork.carryHands(player);
      if(player.carry===IceyFish.CARRY_ID)pose.handTargets=IceyFish.carryHands(player);
      if(player.carry===Geese.CARRY_ID)pose.handTargets=Geese.carryHands(player);
      if(shift&&player.carry===shift.CARRY_ID)pose.handTargets=shift.carryHands(player);
      if(player.carry&&player.carry===this.plant?.carryId)pose.handTargets=this.plant.carryHands(player);
      var playerProfile=IceyExhibit.contains(pose.x,pose.z)?IceyVisitors.dress(PLAYER_PROFILE,"controlled-player"):PLAYER_PROFILE;
      if(controls?.barberLook&&globalThis.CityShuttleBarber){
        playerProfile=globalThis.CityShuttleBarber.wear(controls.barberLook,playerProfile);
        if(controls.reducedMotion&&playerProfile.headStyle)playerProfile={...playerProfile,stillHead:true};
      }
      if(controls?.martApron&&!player.transport)playerProfile={...playerProfile,apron:true};
      if(player.transport==="trolley-race")pose.handTargets=[[-.23,.45,.51],[.23,.45,.51]];
      if(controls?.soupHands&&!player.carry&&!player.traversal&&!player.transport)
        pose.handTargets=controls.soupHands;
      else if(controls?.martGrip&&!player.carry&&!player.traversal&&!player.transport)
        pose.handTargets=[null,controls.martGrip];
      else if(controls?.vendingGrip&&!player.carry&&!player.traversal&&!player.transport)
        pose.handTargets=[[-.17,.98,.32],controls.vendingGrip>1?[.17,.98,.32]:null];
      else if(controls?.moonCarry&&!player.carry&&!player.traversal&&!player.transport)
        pose.handTargets=[[-.209,.99,.48],[.209,.99,.48]];
      if(golfPlay?.action)pose=golfPlay.action.pose;
      else if(golfPlay?.club&&!player.transport&&!player.carry&&!player.traversal&&!player.crouch&&
        !["queue","clear","next","score"].includes(golfPlay.phase)&&Golf.inBounds(pose.x,pose.z)){
        var carryingClub=Golf.hold(pose,golfPlay.club.loft===0,this.time);
        pose=carryingClub.pose;
        Golf.drawClub(b,"player-held-golf",pose,carryingClub.club);
      }
      else if(controls?.moonStroke&&!player.carry&&!player.traversal&&!player.transport&&player.speed<.28){
        const at=controls.moonStroke.p,rig=Golf.stroke([at.x,at.y,at.z],[1,-.102],playerProfile,controls.moonStroke.elapsed,false);
        pose={...pose,yaw:rig.pose.yaw,golf:rig.pose.golf};
        Golf.drawClub(b,"moon-training-rod",pose,rig.club);
      }
      if(controls?.snowPlay&&!player.transport&&!player.traversal&&!player.carry&&!golfPlay?.action)
        pose=controls.snowPlay.playerRig(pose);
      const gym=controls?.gym;
      if(gym?.coat)playerProfile={...playerProfile,bodyWidth:(playerProfile.bodyWidth||1)*1.12};
      if(gym?.exercise)pose=gym.lot.playerRig(pose,gym.exercise);
      if(miner)pose=meteorTools.rig(pose,miner,playerProfile);
      A.drawPerson(b,"controlled-player",pose,playerProfile,player.mode,this.time,player.speed,3,player.travel);
      if(gym?.coat)gym.lot.actorParts(b,pose,true,gym.board);
    }
    if(miner)meteorTools.draw(b,player,miner,!player.showBody,camera,this.time,PLAYER_PROFILE);
    var guide=DuelStage.GUIDE,guideDistance=Math.hypot(guide.x-camera[0],guide.y-camera[1],guide.z-camera[2]);
    metrics.people++;
    if(guideDistance<110){DuelStage.drawGuide(b,this.time,guideDistance);metrics.visiblePeople++;}
    if(original&&controls?.arenaShelf)globalThis.CityShuttleArenaProps.city(b,controls.arenaShelf,camera,
      controls.reducedMotion?0:this.time);
    var playerStep=null;
    if(player?.speed>.08&&(player.mode==="walk"||player.mode==="run")){
      playerStep=Math.floor(A.gaitPhase(player.mode,PLAYER_PROFILE,player.travel,this.time,player.crouch,player.gaitCycles)/Math.PI);
      audio.push({id:"controlled-player-steps",kind:"footsteps",x:player.x,y:player.y+.4,z:player.z,
        gain:player.crouched?.26:player.mode==="run"?.65:.43,pitch:1,oneShot:true,
        event:playerStep});
    }
    if(player?.landing)audio.push({id:"controlled-player-land",kind:"footsteps",x:player.x,y:player.y+.18,z:player.z,
      gain:.58,pitch:.86,oneShot:true,event:player.landing});
    if(original)this.drawPuddleSteps(b,audio,player,playerStep,controls?.reducedMotion);
    this.vehicles.forEach(function(v){
      var inWind=original&&this.tornado?.motion(v.id);
      var pose=inWind||(v.spec.boardable?FlowerBus.vehiclePose(v,ground):roadPose(v,ground));
      var distance=Math.hypot(pose.x-camera[0],pose.y-camera[1],pose.z-camera[2]);
      v.spec.alert=!!v.spec.emergency&&(this.time+v.id.length*3.1)%120<9;
      if(visible(pose,camera,aspect,90,3600)){
        v.spec.speed=v.speed;
        var ahead=point(v.route,(v.distance+2)%v.route._path.length,v.route.lane);
        v.spec.turning=v.manual?Math.abs(v.spec.steering||0)>.12:Math.abs(difference(ahead.yaw,pose.yaw))>.04;
        var spec=v.manual?{...v.spec,hideDriver:!v.manual.playerSeated||controls?.firstPerson,
          driverProfile:PLAYER_PROFILE,reliefDriver:true,firstPersonDriver:v.manual.playerSeated&&controls?.firstPerson}:v.spec;
        if(v.meteorDisabled)spec={...spec,meteorDamage:true,turning:true,braking:true};
        A.drawVehicle(b,v.id,pose,spec,this.time,distance);metrics.visibleVehicles++;
      }
      if(distance<170&&!v.meteorDisabled&&!inWind)audio.push({id:v.id,kind:v.spec.type==="bus"?"bus":v.spec.type==="truck"?"truck":"car",x:pose.x,y:pose.y+1,z:pose.z,gain:.55,pitch:.7+v.speed*.045,speed:v.speed,
        horn:v.speed<.4&&(this.time+v.id.length*2.7)%37<.45,braking:v.spec.braking,doors:v.spec.boardable?v.spec.doorOpen>.01:v.spec.atStop});
      if(distance<380&&v.spec.alert)audio.push({id:v.id+"-siren",kind:"siren",x:pose.x,y:pose.y+2,z:pose.z,gain:.35,radius:380,pitch:1});
    },this);
    var road=controls?.road;
    var supplemental=road?.stowed?.()||[];
    metrics.vehicles+=supplemental.length;
    PARKED.concat(supplemental).forEach(function(p){
      var override=road?.parked(p,ground);
      if(override===null)return;
      var spec=override?.spec||{type:p.type,paint:p.paint,driver:p.driver==null?false:p.driver,passengers:[],parked:true,taxi:!!p.taxi,speed:0,emergency:p.emergency};
      var pose=override?.pose||{x:p.x,y:p.y,z:p.z,yaw:p.yaw};
      if(!override&&ground){
        var floor=ground(p.x,p.z,p.y+.8);
        if(Number.isFinite(floor))pose.y=floor-(p.type==="car"||p.type==="van"?.01:0);
      }
      var distance=Math.hypot(pose.x-camera[0],pose.y-camera[1],pose.z-camera[2]);
      if(distance<4200){A.drawVehicle(b,p.id,pose,spec,this.time,distance);metrics.visibleVehicles++;}
    },this);
    var controlled=road?.vehicle();
    if(controlled){
      if(!PARKED.some(function(p){return p.id===controlled.id;}))metrics.vehicles++;
      var pose=controlled.pose,speed=Math.abs(controlled.speed);
      var spec=Object.assign({},controlled.spec,{driverProfile:PLAYER_PROFILE,hideDriver:controls.firstPerson});
      A.drawVehicle(b,controlled.id,pose,spec,this.time,5);metrics.visibleVehicles++;
      audio.push({id:controlled.id,kind:spec.type==="bus"?"bus":spec.type==="truck"?"truck":"car",
        x:pose.x,y:pose.y+1,z:pose.z,gain:.72,pitch:.68+speed*.043,speed:speed,
        braking:spec.braking,doors:spec.doorOpen>0});
    }
    var cycle=controls?.cycle,landedBikes=cycle?cycle.parked():Cycle.PARKED.map(function(record){return {pose:record,record:record};});
    metrics.vehicles+=Cycle.PARKED.length;
    for(var bike of landedBikes){
      var distance=Math.hypot(bike.pose.x-camera[0],bike.pose.y-camera[1],bike.pose.z-camera[2]);
      if(distance<108){Cycle.draw(b,bike,this.time,null,false,distance);metrics.visibleVehicles++;}
    }
    var mounted=cycle?.vehicle();
    if(mounted){
      Cycle.draw(b,mounted,this.time,PLAYER_PROFILE,controls.firstPerson,3);
      metrics.visibleVehicles++;
      if(Math.abs(mounted.speed)>.11)audio.push({id:mounted.id,kind:"cycle",x:mounted.pose.x,y:mounted.pose.y+.41,
        z:mounted.pose.z,gain:mounted.braking?.43:.38,pitch:.66+Math.abs(mounted.speed)*.078,speed:Math.abs(mounted.speed)});
    }
    var waterRoom=controls?.waterRoom,weather=controls?.visibleWeather;
    if(weather)metrics.weatherPeople={umbrella:0,coat:0,running:0,sheltered:0};
    this.people.forEach(function(p){if(p.hidden)return;
      var flying=original&&this.tornado?.motion(p.id);
      if(flying){
        if(visible(flying,camera,aspect,3,900)){
          flying.handTargets=[[-.43,1.62,.19],[.44,1.54,.31]];
          var height=Math.hypot(flying.x-camera[0],flying.y-camera[1],flying.z-camera[2]);
          A.drawPerson(b,p.id,flying,p.profile,"wait",this.time,0,height,p.travel);
          metrics.visiblePeople++;
        }
        return;
      }
      var pose=Object.assign({},p.pose);pose.yaw=p.path?p.yaw:pose.yaw;if(p.path&&ground&&!this.peoplePrepared){var floor=ground(pose.x,pose.z,pose.y+.8);if(Number.isFinite(floor))pose.y=floor-(p.mode==="cycle"?.01:.014*p.profile.height/1.77);}var distance=Math.hypot(pose.x-camera[0],pose.y-camera[1],pose.z-camera[2]);
      var mode=p.mode==="cycle"?"cycle":p.photoTime>0?"photograph":p.activity||(p.waiting>0||p.blocked?"wait":p.mode),speed=p.path?p.movingSpeed||0:p.shiftSpeed||0;
      if(p.marketDuty&&speed>0)mode="walk";
      var shock=original&&this.lightning?.reaction(p);
      if(shock?.kind==="shock"&&shock.holding){
        var recoil=(1-shock.progress)*(shock.quiet?.24:.72);
        pose.crouch=.33*recoil;
        pose.roll=(shock.quiet?.06:.18)*Math.sin(shock.progress*17)*recoil;
        pose.handTargets=[[-.35,1.38+.19*recoil,.27],[.35,1.36+.20*recoil,.25]];
        mode="wait";speed=0;
      }else if(shock?.kind==="startle"&&shock.holding&&speed>.2)mode="run";
      if(p.shelter){
        mode=speed>.14?p.shelter.returning||p.shelter.cooling?"walk":"run":"wait";
        if(metrics.weatherPeople&&distance<100&&!p.shelter.returning){
          if(mode==="run")metrics.weatherPeople.running++;
          if(p.shelter.next===p.shelter.points.length)metrics.weatherPeople.sheltered++;
        }
      }
      var chatting=false;
      if(mode==="cycle")pose.cycleTravel=p.travel;
      if(mode==="wash"&&waterRoom&&!waterRoom.allowWash&&p.path?.id===waterRoom.visitorRoute)mode="wait";
      if(visible(pose,camera,aspect,3,900)){
        if(controls?.soupGuest?.id===p.id){
          pose.yaw=controls.soupGuest.yaw;pose.handTargets=controls.soupGuest.handTargets;
          pose.name="罗阿鹭";mode="talk";speed=0;
        }
        if(mode==="photograph"){
          if(p.photoTime>0)pose.yaw=p.photoYaw;
          pose.lookYaw=0;
        }
        else pose.lookYaw=this.pets.glance(pose)??this.wetland.glance(pose)??this.deerEscape.glance(pose)??this.linen.glance(pose)??this.opening.glance(pose);
        if(original)RiverDuty.decorate(p.activityTrip,pose,p.profile);
        if(original&&this.riverMorning&&((p.id==="river-cove-fish-keeper"&&mode==="talk")||
          (mode==="buy"&&p.activityTrip?.anchor.id==="river-cove-fish")))
          this.riverMorning.decorate(p.id,pose,this.time,controls?.clock?.minutes,weather?.rain||0,p.activityTrip);
        if(mode==="browse"){
          var visit=p.path.visit,display=visit.window,progress=1-p.waiting/visit.seconds;
          pose.browse={item:display.item,progress:progress};
          pose.lookYaw=Math.sin(progress*9)*.12;
          if(distance<18)windowVisits.push({id:p.id,kind:"street-life",phase:"browse",x:pose.x,y:pose.y,z:pose.z,label:display.label,range:11});
        }
         if(p.path?.followTreads&&distance<65){
           var treadHeight=p.path.treadHeight;
           pose.footGround=treadHeight?function(x,z,above){return treadHeight(x,z,above)??ground?.(x,z,above);}:ground;
         }
        this.mill.decorate(p,pose);
        var profile=IceyExhibit.contains(pose.x,pose.z)?IceyVisitors.dress(p.profile,p.id):p.profile;
        if(p.name)pose.name=p.name;
        var gear="none",rain=weather?.rain||0,snowfall=weather?.snow||0;
        var precipitation=Math.max(rain,snowfall*.86,(weather?.snowCover||0)*.24);
        if(precipitation>.085&&distance<82&&!p.shelter&&controls?.soupGuest?.id!==p.id&&["walk","wait","talk","vendor"].includes(mode)){
          var cover=p.weatherCover;
          if(!cover||Math.hypot(cover.x-pose.x,cover.y-pose.y,cover.z-pose.z)>.78){
            cover=p.weatherCover={x:pose.x,y:pose.y,z:pose.z,
              roof:controls.roofed?.(pose.x,pose.y+profile.height+.03,pose.z)};
          }
          if(!cover.roof){
            gear=p.rainGear??=WeatherPeople.gear(p.id);
            if((snowfall>.10||weather.snowCover>.29)&&(gear==="none"||gear==="umbrella"&&snowfall<.20))gear="coat";
            if(gear!=="none")metrics.weatherPeople[gear]++;
          }
        }
        if(controls?.sandbox?.reaction(p,pose,mode,speed)){mode="photograph";speed=0;}
        if(original&&distance<22&&p.activityTrip?.anchor.passage&&p.activityTrip.phase==="dwell"&&mode===p.activityTrip.slot.mode){
          counterPickup(p,p.activityTrip,pose,b,windowVisits,audio,this.backPage);
          chatting=true;
        }
        if(original&&distance<40&&p.activityTrip?.anchor.herbJob)
          chatting=Fabric.herbWork(p,pose,mode,b,windowVisits,audio,distance,controls?.reducedMotion);
        if(original&&distance<40&&p.activityTrip?.anchor.oilJob)
          chatting=Fabric.oilWork(p,pose,mode,b,windowVisits,audio,distance,controls?.reducedMotion,this.oilShare?.remark());
        if(original&&distance<40&&p.activityTrip?.anchor.tileJob)
          chatting=Fabric.tileWork(p,pose,mode,b,windowVisits,audio,distance,controls?.reducedMotion);
        if(original&&distance<40&&p.activityTrip?.anchor.wellJob)
          chatting=Fabric.wellWork(p,pose,mode,b,windowVisits,audio,distance,controls?.reducedMotion);
        if(original&&distance<40&&p.activityTrip?.anchor.dockJob)
          chatting=Fabric.dockWork(p,pose,mode,b,windowVisits,audio,distance,controls?.reducedMotion);
        if(original&&distance<22&&p.activityTrip?.anchor.printStop&&p.activityTrip.phase==="dwell"&&mode===p.activityTrip.slot.mode){
          issuePrint(p,p.activityTrip,pose,b,windowVisits,audio,controls?.reducedMotion,this.canalPrint);
          chatting=true;
        }
        if(original&&distance<40&&(p.shopCounter||p.activityTrip?.anchor.shop))
          chatting=this.activityAnchors.shopChat(p,pose,mode,b,A.Emitter,windowVisits,audio,distance,controls?.reducedMotion,gear);
        if(gear==="none")A.drawPerson(b,p.id,pose,profile,mode,this.time,speed,distance,p.travel);
        else WeatherPeople.draw(b,p.id,pose,profile,mode,this.time,speed,distance,p.travel,gear,Math.min(1,(precipitation-.085)*5.2));
        metrics.visiblePeople++;
      }
      if(mode==="wash"&&distance<18&&p.path?.visit?.tap){
        var tap=p.path.visit.tap,id=p.id+"-tap",time=this.time,span=tap[1]-tap[3];
        b.site(id,"水房出水",tap[0],tap[2],"居民使用水槽时从龙头流入盆内",function(){
          b.cylinder("stream",0,tap[1]-span*.26,0,.014,span*.52,.015,[.61,.70,.65],{material:21,glyph:":",solid:false});
          for(var i=0;i<3;i++){
            var fall=(time*6.2+i/3)%1;
            b.ball("drop-"+i,Math.sin(i*3.7)*.011,tap[1]-span*(.46+fall*.49),Math.cos(i*3.7)*.008,
              .013,.019,.012,[.63,.72,.67],{material:21,glyph:".",solid:false});
          }
        });
        audio.push({id:id,kind:"water",x:tap[0],y:tap[1],z:tap[2],gain:.26,radius:9,pitch:1.4});
      }
      if(!chatting&&distance<40&&(speed>0||["talk","phone","buy","vendor"].includes(mode)))audio.push({id:p.id,kind:speed>0?mode==="cycle"?"cycle":"footsteps":"voice",x:pose.x,y:pose.y+1.3,z:pose.z,gain:speed>0?.23:.18,pitch:p.profile.child?1.4:p.profile.elder?.85:1,oneShot:speed>0&&mode!=="cycle",event:Math.floor(A.gaitPhase(mode,p.profile,p.travel,this.time)/Math.PI)});
    },this);
    S.JUNCTIONS.forEach(function(j){if(!visible({x:j.x,y:3,z:j.z},camera,aspect,30,1400))return;b.site("signals-"+j.id,"信号灯 "+j.id,j.x,j.z,"按道路方向交替运行的红黄绿交通灯",function(b){var edge=j.width/2+1.7;
      [[-edge,-edge],[edge,-edge],[edge,edge],[-edge,edge]].forEach(function(p,i){var yaw=i*Math.PI/2,active=light(this.time,j,i%2===0);[["red",4.95],["gold",4.5],["green",4.05]].forEach(function(c){b.ball("lamp-"+i+"-"+c[0],p[0]+Math.sin(yaw)*.22,c[1],p[1]+Math.cos(yaw)*.22,.115,.115,.065,active===c[0]?c[0]:[.055,.065,.06],{material:6,emission:active===c[0]?1.1:0,solid:false,glyph:"*",yaw:yaw});});},this);
    }.bind(this));},this);
    var transit=Transit.draw(b,this.time,camera,{...controls,riverTraffic:this.ferry.river,drawWaterBus:WaterBus.draw},PLAYER_PROFILE,player),sky=Sky.draw(b,this.time,camera,controls?.helicopter,controls?.firstPerson,PLAYER_PROFILE),incident=this.events.draw(b,camera,this.time);
    SouthShore.draw(b,this.time,camera);
    var inView=function(p,radius,range) { return visible(p,camera,aspect,radius,range); };
    var snow=controls?.snowPlay?.draw(b,{camera:camera,inView:inView,time:this.time,player:player,firstPerson:controls?.snowFirstPerson});
    if(snow){metrics.visiblePeople+=snow.visiblePeople;audio.push(...snow.audio);}
    var cooling=controls?.heatLife?.draw(b,{camera:camera,inView:inView,time:this.time});
    if(cooling){
      metrics.people+=cooling.people;
      metrics.visiblePeople+=cooling.visiblePeople;
      audio.push(...cooling.audio);
      windowVisits.push(...cooling.events);
    }
    var northernLights=controls?.auroraWatch?.draw(b,{camera:camera,inView:inView,time:this.time});
    if(northernLights){
      metrics.people+=northernLights.people;
      metrics.visiblePeople+=northernLights.visiblePeople;
      audio.push(...northernLights.audio);
      windowVisits.push(...northernLights.events);
    }
    var auroraTraffic=original?this.auroraTraffic?.draw(b,{camera:camera,inView:inView,time:this.time}):null;
    if(auroraTraffic){
      metrics.people+=auroraTraffic.people;
      metrics.vehicles+=auroraTraffic.vehicles;
      metrics.visiblePeople+=auroraTraffic.visiblePeople;
      metrics.visibleVehicles+=auroraTraffic.visibleVehicles;
      audio.push(...auroraTraffic.audio);
      windowVisits.push(...auroraTraffic.events);
    }
    var meteor=original?this.meteor?.draw(b,camera,this.time):null;
    if(meteor){
      metrics.visiblePeople+=meteor.visiblePeople;metrics.visibleVehicles+=meteor.visibleVehicles||0;
      metrics.people+=meteor.people||0;metrics.vehicles+=meteor.vehicles||0;audio.push(...meteor.audio);
    }
    var coast=original?this.tsunami?.draw(b,camera,inView,this.time):null;
    if(coast){
      metrics.visiblePeople+=coast.visiblePeople;metrics.people+=coast.people;
      audio.push(...coast.audio);windowVisits.push(...coast.events);
    }
    if(original&&this.hail){
      var hail=this.hail.draw(b,camera,inView);
      metrics.hail=hail.metrics;
      audio.push(...hail.audio);
    }
    if(original&&this.hailMarket){
      var stall=this.hailMarket.draw(b,camera,inView);
      metrics.visiblePeople+=stall.visiblePeople;metrics.people+=stall.people;
    }
    if(original&&this.visitor){
      var encounter=this.visitor.draw(b,camera);
      metrics.people+=encounter.people;metrics.visiblePeople+=encounter.visiblePeople;
      metrics.vehicles+=encounter.vehicles;metrics.visibleVehicles+=encounter.visibleVehicles;
      audio.push(...encounter.audio);
    }
    if(original&&this.lightning){
      var flashes=this.lightning.draw(b,camera,inView);
      metrics.people+=flashes.people;metrics.visiblePeople+=flashes.visiblePeople;
      audio.push(...flashes.audio);
    }
    if(original&&this.tornado){
      var tornado=this.tornado.draw(b,camera,inView);
      metrics.visiblePeople+=tornado.visiblePeople;metrics.people+=tornado.people;
      audio.push(...tornado.audio);
    }
    var volcanic=original?this.volcano?.draw(b,camera,inView,this.time):null;
    if(volcanic){
      metrics.visiblePeople+=volcanic.visiblePeople;metrics.people+=volcanic.people;
      audio.push(...volcanic.audio);
    }
    var swarm=original?this.swarm?.draw(b,camera,this.time,ground):null;
    if(swarm){
      metrics.people+=swarm.people;metrics.visiblePeople+=swarm.visiblePeople;audio.push(...swarm.audio);
    }
    var plant=original?this.plant?.draw(b,camera,player,PLAYER_PROFILE):null;
    if(plant){
      metrics.people+=plant.people;metrics.visiblePeople+=plant.visiblePeople;audio.push(...plant.audio);
    }
    var villa=original?this.villa?.draw(b,camera,this.time,controls?.clock,controls?.reducedMotion):null;
    if(villa)audio.push(...villa.audio);
    var wildlife=this.wildlife.draw(b,camera,ground,inView),golf=Golf.draw(b,camera,this.time,inView,ground,golfPlay?.reservations),pets=this.pets.draw(b,camera,ground,inView),
      wetland=this.wetland.draw(b,camera,ground,inView),deer=this.deerEscape.draw(b,camera,ground,inView),
      care=this.streetCare.draw(b,camera,ground,inView,controls?.streetCareErrand,player),boardroom=this.boardroom.draw(b,camera,inView,this.time,controls?.boardroomErrand),
      rain=this.rain.draw(b,camera,inView,this.time,ground,original&&Boolean(controls?.weather),weather),
      woodland=this.woodland.draw(b,camera,inView,ground,this.time),
      linen=this.linen.draw(b,camera,inView,ground,this.time),flowerBus=this.flowerBus.draw(b,camera,inView,this.time,ground),
      opening=this.opening.draw(b,camera,inView,this.time,ground),
      capybaras=this.capybaras.draw(b,camera,ground,inView,this.time),supper=this.supper.draw(b,camera,inView,this.time),aquarium=this.aquarium.draw(b,camera,inView,this.time),
      ferry=this.ferry.draw(b,camera,inView,this.time,player?.transport==="ferry-drive"&&player.mode==="helm"?
        {firstPerson:controls?.firstPerson,profile:PLAYER_PROFILE}:null),mill=this.mill.draw(b,camera,inView,this.time),
      riverTerrace=RiverTerrace.draw(b,camera,inView,this.time,controls?.clock),balloons=this.balloonBus.draw(b,camera,inView,this.time),stools=this.stoolLane.draw(b,camera,inView,this.time),
       hoist=this.litchiHoist.draw(b,camera,inView,this.time),fanRepair=this.fanRepair.draw(b,camera,inView,this.time),fishSign=this.fishSign.draw(b,camera,inView),
       passageLife=this.passageLife.draw(b,camera,inView,this.time);
    var clock=controls?.clock;
    if(clock)MarketRoutine.drawCovers(b,camera,Fabric.MARKET_COUNTERS,clock.minutes);
    var market=clock?MarketRoutine.draw(b,{minutes:clock.minutes,time:this.time,camera:camera,inView:inView}):null;
    var port=clock?TrafficRoutine.drawDock(b,camera,ground,TrafficRoutine.schedule(clock.minutes),this.time):null;
    if(market){metrics.people+=MarketRoutine.PEOPLE_COUNT;metrics.visiblePeople+=market.visiblePeople;audio.push(...market.audio);}
    if(port){metrics.people++;metrics.visiblePeople+=port.visiblePeople;audio.push(...port.audio);}
    if(shift){
      var streetShift=shift.draw(b,camera,clock,this.time,controls.shiftStep||"offer",controls.shiftMealSettled,player,PLAYER_PROFILE);
      metrics.people+=streetShift.people;metrics.visiblePeople+=streetShift.visiblePeople;audio.push(...streetShift.audio);
    }
    var iceyShow=controls?.iceyShow,iceyVisitors=IceyVisitors.draw(b,camera,inView,this.time,iceyShow?.state);
    var harvest=apiaryWork?.draw(b,camera,inView,apiaryWork.state,player,this.time);
    var geese=this.geese.draw(b,camera,inView,player,controls?.geese,PLAYER_PROFILE);
    var iceyMail=ICEY_RESIDENT_ERRAND.draw(b,camera,inView,controls?.iceyResident,this.time);
    var iceyPhoto=ICEY_PHOTO_ERRAND.draw(b,camera,inView,controls?.iceyPhoto,this.time);
    var iceyService=ICEY_SERVICE_ERRAND.draw(b,camera,inView,controls?.iceyService,this.time);
    var iceyArrow=ICEY_ARROW_ERRAND.draw(b,camera,inView,controls?.iceyArrow,this.time);
    var irrigation=Irrigation.draw(b,camera,controls?.irrigation,this.time);
    var fieldKeeper=IRRIGATION_ERRAND.draw(b,camera,inView,controls?.irrigation,this.time);
    var stoneFish=IceyFish.draw(b,camera,player,controls?.stoneFish,PLAYER_PROFILE,this.time,audio);
    if(golfPlay)audio.push(...golfPlay.draw(b,camera,golfPlay,PLAYER_PROFILE,!player?.showBody));
    if(Math.hypot(camera[0]-this.events.truck.x,camera[2]-this.events.truck.z)<3000)metrics.visibleVehicles++;
    audio=audio.concat(transit.audio.filter(function(s){return Math.hypot(s.x-camera[0],s.y-camera[1],s.z-camera[2])<s.radius;}),sky.audio,incident.audio,wildlife.audio,golf.audio,pets.audio,wetland.audio,deer.audio,care.audio,boardroom.audio,rain.audio,woodland.audio,linen.audio,flowerBus.audio,opening.audio,capybaras.audio,supper.audio,aquarium.audio,ferry.audio,mill.audio,balloons.audio,stools.audio,hoist.audio,fanRepair.audio,fishSign.audio,passageLife.audio);
    Object.assign(metrics,transit.metrics,sky.metrics,wildlife.metrics,pets.metrics);
    metrics.visiblePeople+=pets.metrics.petPeople+ferry.visiblePeople+mill.visiblePeople+riverTerrace.visiblePeople;
    metrics.boats+=ferry.boats;
    metrics.visiblePeople+=wetland.visiblePeople+deer.visiblePeople+care.visiblePeople+boardroom.visiblePeople+rain.visiblePeople+woodland.visiblePeople+linen.visiblePeople+flowerBus.visiblePeople+opening.visiblePeople+capybaras.visiblePeople+supper.visiblePeople+aquarium.visiblePeople+balloons.visiblePeople+stools.visiblePeople+hoist.visiblePeople+fanRepair.visiblePeople+fishSign.visiblePeople+passageLife.visiblePeople;
    metrics.people+=pets.metrics.petResidents+13+Rain.PEOPLE_COUNT+Linen.PEOPLE_COUNT+FlowerBus.PEOPLE_COUNT+Opening.PEOPLE_COUNT+Capybaras.PEOPLE_COUNT+StairSupper.PEOPLE_COUNT+Aquarium.PEOPLE_COUNT+Ferry.PEOPLE_COUNT+Mill.PEOPLE_COUNT+RiverTerrace.PEOPLE_COUNT+Balloons.PEOPLE_COUNT+StoolLane.PEOPLE_COUNT+LitchiHoist.PEOPLE_COUNT+FanRepair.PEOPLE_COUNT+FishSign.PEOPLE_COUNT+PassageLife.PEOPLE_COUNT;
    metrics.people+=iceyVisitors.people+IceyFish.RESIDENTS+Geese.RESIDENTS+iceyMail.residents+iceyPhoto.residents+iceyService.residents+iceyArrow.residents+fieldKeeper.residents;
    metrics.visiblePeople+=iceyVisitors.visiblePeople+stoneFish.residents+geese.residents+iceyMail.visiblePeople+iceyPhoto.visiblePeople+iceyService.visiblePeople+iceyArrow.visiblePeople+fieldKeeper.visiblePeople;
    audio.push(...iceyVisitors.audio,...geese.audio,...iceyMail.audio,...iceyPhoto.audio,...iceyService.audio,...iceyArrow.audio,...irrigation.audio,...fieldKeeper.audio);
    if(harvest){metrics.people+=harvest.people;metrics.visiblePeople+=harvest.visiblePeople;audio.push(...harvest.audio);}
    metrics.animals+=6+Woodland.ANIMALS+Capybaras.ANIMALS+Aquarium.ANIMAL_COUNT+Geese.ANIMALS;
    metrics.visibleAnimals+=wetland.visibleAnimals+deer.visibleAnimals+boardroom.visibleAnimals+woodland.visibleAnimals+capybaras.visibleAnimals+aquarium.visibleAnimals+geese.animals;
    if(Math.hypot(-2239-camera[0],-462-camera[2])<75)audio.push({id:"park-ball",kind:"ball",x:-2238.72,y:.8,z:-461.68,gain:.52,radius:75,oneShot:true,event:Math.floor(this.time*5/Math.PI)});
    var quiet=clock?.quiet||0;
    AMBIENT.forEach(function(s){
      var distance=Math.hypot(s.x-camera[0],s.y-camera[1],s.z-camera[2]);
      if(distance>=s.radius)return;
      var attenuation=s.kind==="birds"?.90:s.kind==="crowd"?.74:0;
      audio.push(attenuation&&quiet?{...s,gain:s.gain*(1-attenuation*quiet)}:s);
    });
    if(original)Fabric.drawWindlass(b,camera,this.activityAnchors,controls?.reducedMotion);
    if(original)this.oilShare?.draw(b,audio,windowVisits,camera);
    if(original)this.canalPrint?.draw(b,audio,windowVisits,camera);
    if(original)this.backPage?.draw(b,audio,windowVisits,camera,ground);
    if(original)this.moonBowls?.draw(b,audio,windowVisits,camera,this.time,controls?.reducedMotion,clock);
    if(original)this.lanternWalk?.draw(b,audio,windowVisits,camera,this.time,controls?.reducedMotion,clock);
    if(original&&this.weatherStudio){
      metrics.people++;
      metrics.visiblePeople+=this.weatherStudio.draw(b,audio,windowVisits,camera,A,this.time,controls?.reducedMotion);
    }
    if(original&&this.redRunner){
      const performer=this.redRunner.draw(b,audio,windowVisits,camera,A,controls?.reducedMotion);
      metrics.people+=performer;metrics.visiblePeople+=performer;
    }
    if(original&&this.waitingRoom){
      metrics.people+=3;
      metrics.visiblePeople+=this.waitingRoom.draw(b,audio,windowVisits,camera,A,this.time,controls?.reducedMotion);
    }
    if(original)this.dockRubbing?.draw(b,audio,windowVisits,camera,this.activityAnchors,controls?.reducedMotion);
    if(original)this.tangxiDial?.draw(b,audio,windowVisits,camera,this.activityAnchors,controls?.reducedMotion);
    if(original)this.elmMenu.draw(b,audio,windowVisits,camera,this.time,controls?.reducedMotion);
    if(original){
      this.riverChime?.draw(b,audio,windowVisits,camera,controls?.reducedMotion);
      this.riverMorning?.draw(b,audio,camera,{time:this.time,minutes:clock?.minutes,rain:weather?.rain||0,reducedMotion:controls?.reducedMotion});
    }
    if(waterRoom)waterRoom.draw(b,camera,this.time,waterRoom,audio,windowVisits);
    var iceyErrand=controls?.iceyErrand;
    if(iceyErrand)iceyErrand.draw(b,camera,iceyErrand.step,iceyErrand.seconds,audio);
    if(iceyShow){
      iceyShow.drawCard(b,camera,iceyShow.state.phase);
      iceyShow.draw(b,camera,iceyShow.state,audio,windowVisits);
    }
    IceyExhibit.drawArt(b,this.time,camera,controls?.iceyDirection);
    if(original&&controls?.bridgeRadio)controls.bridgeRadio(b,audio);
    if(original&&controls?.riverClerk){controls.riverClerk(b,audio);metrics.boats++;}
    if(original&&controls?.dailyStreet)controls.dailyStreet(b,audio);
    if(original&&controls?.eastPort)controls.eastPort(b,audio);
    if(original&&controls?.shiftParking){
      const parking=controls.shiftParking(b,audio);metrics.shiftParking=parking;
      metrics.people+=parking.people;metrics.visiblePeople+=parking.visible;
    }
    if(original&&controls?.shiftPhoto){
      const portrait=controls.shiftPhoto(b,audio);metrics.shiftPhoto=portrait;
      metrics.people+=portrait.people;metrics.visiblePeople+=portrait.visible;
    }
    if(original&&controls?.driftTable){
      const board=controls.driftTable(b,audio);
      metrics.driftTable=board;metrics.people+=board.people;metrics.visiblePeople+=board.visible;
    }
    if(original&&controls?.sailLight){
      const north=controls.sailLight(b,audio);
      metrics.sailLight=north;metrics.people+=north.people;metrics.visiblePeople+=north.visible;
    }
    if(original&&controls?.quayGame)controls.quayGame(b,audio,windowVisits);
    if(original&&controls?.portRepair){
      const repair=controls.portRepair(b,audio);
      metrics.portRepair=repair;metrics.people+=repair.people;metrics.visiblePeople+=repair.visible;
    }
    if(original&&controls?.fishing?.(b,audio)){
      metrics.people++;metrics.visiblePeople++;
    }
    if(original&&controls?.cartRace)controls.cartRace(b,audio);
    if(original&&controls?.barber){
      const guests=controls.barber(b,audio)||0;
      metrics.people+=guests;metrics.visiblePeople+=guests;
    }
    if(original&&controls?.soupDraw)controls.soupDraw(b,audio);
    if(original&&controls?.mart){
      const staff=controls.mart(b,audio)||0;
      metrics.people+=staff;metrics.visiblePeople+=staff;
    }
    if(original&&controls?.vending){
      const visitors=controls.vending(b,audio)||0;
      metrics.people+=visitors;metrics.visiblePeople+=visitors;
    }
    if(original&&controls?.moonCaddie){
      const team=controls.moonCaddie(b,audio)||0;
      metrics.people+=team;metrics.visiblePeople+=team;
    }
    if(original&&controls?.signMixup){
      const kitchen=controls.signMixup(b);
      audio.push(...kitchen.audio);
      metrics.people+=kitchen.people;metrics.visiblePeople+=kitchen.people;
    }
    if(original&&controls?.gymDraw){
      const coach=controls.gymDraw(b,audio)||0;
      metrics.people+=coach;metrics.visiblePeople+=coach;
    }
    if(original&&controls?.paperDragon){
      const figures=controls.paperDragon(b,audio);
      metrics.people+=figures.people;metrics.visiblePeople+=figures.people;
      metrics.animals=(metrics.animals||0)+figures.animals;metrics.visibleAnimals=(metrics.visibleAnimals||0)+figures.animals;
    }
    if(original&&controls?.nightStreet){
      const neon=controls.nightStreet(b,audio);
      metrics.neon=neon;
      metrics.people+=neon.people;metrics.visiblePeople+=neon.visible;
    }
    if(original&&controls?.sandbox){
      var street=controls.sandbox.draw(b,camera,aspect);
      audio.push(...street.audio);
      metrics.people+=street.people;metrics.visiblePeople+=street.visiblePeople;
      metrics.animals+=street.animals;metrics.visibleAnimals+=street.visibleAnimals;
    }
    function score(s){
      var distance=Math.hypot(s.x-camera[0],s.y-camera[1],s.z-camera[2]);
      var reference=s.kind==="thunder-roll"?920:s.kind==="lightning-breaker"?28:s.kind==="tornado-wind"?560:s.kind==="tornado-metal"?34:s.kind==="volcano-rumble"?440:s.kind==="hail-metal"||s.kind==="hail-impact"?24:
        s.kind==="meteor-entry"?160:s.kind==="meteor-ground"?105:s.kind==="meteor-impact"?370:s.kind==="meteor-debris"?35:
        ["crowd","water","rain","birds","plane","helicopter","rail","machinery"].includes(s.kind)?22:8;
      return (s.gain||.2)/(1+distance/reference);
    }
    audio.sort(function(a,c){return score(c)-score(a);});
    var incidents=[incident.event,wildlife.event,deer.event];
    metrics.activeIncidents=incidents.filter(function(event) { return !["idle","complete"].includes(event.phase); }).length;
    if(controls?.delivery)controls.delivery.draw(b,camera,this.time,{...controls.delivery.state,player:player});
    var built=b.finish();return {packed:built.packed,objects:built.objects,people:b.skinPoses,audio:audio.slice(0,28),metrics:metrics,time:this.time,events:incidents.concat(golf.events,pets.events,wetland.events,care.events,boardroom.events,rain.events,woodland.events,linen.events,flowerBus.events,opening.events,capybaras.events,supper.events,aquarium.events,ferry.events,mill.events,riverTerrace.events,snow?.event?[snow.event]:[],market?.events||[],port?.event?[port.event]:[],windowVisits,balloons.events,stools.events,hoist.events,fanRepair.events,fishSign.events,passageLife.events,harvest?.events||[],stoneFish.event?[stoneFish.event]:[],geese.event?[geese.event]:[],iceyMail.event?[iceyMail.event]:[],iceyPhoto.event?[iceyPhoto.event]:[],iceyService.event?[iceyService.event]:[],iceyArrow.event?[iceyArrow.event]:[],irrigation.event?[irrigation.event]:[])};
  };
  return Object.freeze({World:World,ICEY_RESIDENT_ERRAND:ICEY_RESIDENT_ERRAND,ICEY_PHOTO_ERRAND:ICEY_PHOTO_ERRAND,ICEY_SERVICE_ERRAND:ICEY_SERVICE_ERRAND,ICEY_ARROW_ERRAND:ICEY_ARROW_ERRAND,IRRIGATION_ERRAND:IRRIGATION_ERRAND,CIRCUITS:CIRCUITS,WALK_PATHS:WALK_PATHS,SOCIAL:SOCIAL,AMBIENT:AMBIENT,PARKED:PARKED,PLAYER_PROFILE:PLAYER_PROFILE,
    green:green,light:light,supported:supported,visible:visible});
});
