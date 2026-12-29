/* One frame in flight at a time. Rust owns simulation, BVH and surface sampling. */
"use strict";
var engine = null, life = null, originalScene = null, originalPaint = null, generation = 0;
var weather=null,observedRain=0,clockOffset=0;
var snowPlay=null,snowControl=null;
var heatLife=null,sandbox=null;
var auroraWatch=null,auroraTraffic=null;
var meteor=null;
var tsunami=null,volcano=null,hail=null,hailMarket=null,tornado=null,lightning=null,visitor=null,swarm=null,plant=null,villa=null,visitorDuel=false;
var walking = false, avatar = null, interactions = null, driving = null, golf = null;
var odometer = new Map();
var traversalSequence = 0;
var duel=null,duelInvite=null,duelYaw=0,duelOrbit=0,duelNumber=0;
var duelResidents=[];
var arenaShelf=null,arenaPrompt=null,metroNetwork=null;
// Reserve room before the first import. The local resident sample needs
// the full release list, including the WASM loaded after the scripts.
// Timing is optional; a restricted Worker must still start normally.
try{self.performance?.setResourceTimingBufferSize?.(1024);}catch{}
importScripts("city-shuttle-rail-loops.js?v=20261217-pta-rail-ribbon","city-shuttle-rail-fleet.js?v=20261216-pta-v3-91cea60");
importScripts("city-shuttle-arena-sites.js?v=20261216-pta-v3-91cea60","city-shuttle-arena.js?v=20261216-pta-v3-91cea60",
  "city-shuttle-arena-props.js?v=20261216-pta-v3-91cea60");
var exhibitZone=null,exhibitChime=0,iceyDirection=null,photoReceipt=null;
importScripts("city-shuttle-cart-race.js?v=20261217-pta-qing-cart");
importScripts("city-shuttle-barber.js?v=20261217-pta-shiqu-cut","city-shuttle-barber-lot.js?v=20261217-pta-shiqu-cut");
importScripts("city-shuttle-park-gym-lot.js?v=20261227-pta-tray-v27","city-shuttle-park-gym.js?v=20261227-pta-stadium-v28");
importScripts("city-shuttle-night-lot.js?v=20261217-pta-elm-blades");
importScripts("city-shuttle-toxic-fishing.js?v=20261217-pta-fishing-live","city-shuttle-toxic-fishing-lot.js?v=20261217-pta-fishing-live");
importScripts("city-shuttle-drift-table-lot.js?v=20261217-pta-drift-table-r2","city-shuttle-drift-table.js?v=20261217-pta-drift-table-r2");
importScripts("city-shuttle-shift-photo.js?v=20261217-pta-shift-portrait","city-shuttle-shift-photo-lot.js?v=20261217-pta-shift-portrait");
importScripts("city-shuttle-shift-parking.js?v=20261217-pta-shift-parking");
importScripts("city-shuttle-sail-light-lot.js?v=20261217-pta-sail-light","city-shuttle-sail-light.js?v=20261217-pta-sail-light");
importScripts("city-shuttle-port-repair-lot.js?v=20261217-pta-crane-seven","city-shuttle-port-repair.js?v=20261217-pta-crane-seven");
importScripts("city-shuttle-quay-game-lot.js?v=20261226-pta-foam-v25","city-shuttle-quay-game.js?v=20261226-pta-foam-v25","city-shuttle-quay-live.js?v=20261226-pta-foam-v25");
importScripts("city-shuttle-paper-dragon.js?v=20261217-pta-paper-dragon","city-shuttle-paper-lot.js?v=20261217-pta-paper-dragon");
importScripts("city-shuttle-sign-mixup.js?v=20261217-pta-noodle-sign","city-shuttle-sign-mixup-lot.js?v=20261217-pta-noodle-sign");
importScripts("city-shuttle-moon-caddie.js?v=20261217-pta-shallow-moon","city-shuttle-moon-lot.js?v=20261217-pta-shallow-moon");
importScripts("city-shuttle-vending.js?v=20261217-pta-tin-revisit","city-shuttle-vending-lot.js?v=20261217-pta-empty-tin");
importScripts("city-shuttle-longlight-mart.js?v=20261217-pta-mart-return","city-shuttle-longlight-mart-lot.js?v=20261217-pta-mart");
importScripts("city-shuttle-bridge-radio.js?v=20261216-pta-v3-91cea60","city-shuttle-east-port-row.js?v=20261216-pta-v3-91cea60","city-shuttle-east-court.js?v=20261216-pta-v3-east-pair");
importScripts("city-shuttle-river-bench.js?v=20261217-pta-river-waiting-bench-r2");
importScripts("city-shuttle-geometry.js?v=20261217-pta-pack1","city-shuttle-lighting.js?v=20261202-market-hall-shift","city-shuttle-weather.js?v=20261203-city-thunder", "city-shuttle-streets.js?v=20261229-pta-galleries-v70","city-shuttle-goose-sites.js?v=20261201-flower-geese","city-shuttle-airport.js?v=20261128-airport-scenic-fit", "city-shuttle-neighborhoods.js?v=20261229-pta-riverside-v72","city-shuttle-wardrobe.js?v=20261117-balloon-coach","city-shuttle-street-visits.js?v=20261228-pta-supper-v45","city-shuttle-actors.js?v=20261217-pta-form-ferry-v20","city-shuttle-cycle.js?v=20261129-city-cycle","city-shuttle-helipads.js?v=20261129-city-rotorcraft-r2", "city-shuttle-rotorcraft.js?v=20261129-city-rotorcraft-r2", "city-shuttle-sky.js?v=20261129-city-rotorcraft-r2","city-shuttle-waterbus-sites.js?v=20261201-water-bus-03","city-shuttle-transit.js?v=20261228-pta-dais-v51","city-shuttle-alley.js?v=20261227-pta-shidong-v38","city-shuttle-amenities.js?v=20261120-city-mending-hall","city-shuttle-stool-lane-sites.js?v=20261117-city-lights","city-shuttle-litchi-court.js?v=20261117-market-hoist", "city-shuttle-litchi.js?v=20261216-pta-v3-9b3d49a","city-shuttle-shijing.js?v=20261229-pta-rope-v63","city-shuttle-mill-sites.js?v=20261117-balloon-coach", "city-shuttle-passage-sites.js?v=20261120-city-mending-hall","city-shuttle-market-villages.js?v=20261228-pta-mill-v47","city-shuttle-flower-bus-sites.js?v=20261201-flower-crew", "city-shuttle-flower-bus.js?v=20261201-flower-crew", "city-shuttle-bus-ride.js?v=20261201-flower-crew", "city-shuttle-fish-sign.js?v=20261118-foothill-streets", "city-shuttle-steps-quarter.js?v=20261217-pta-shiqu-current","city-shuttle-wellback.js?v=20261120-city-mending-hall","city-shuttle-eaves-roofs.js?v=20261117-balloon-coach","city-shuttle-stair-supper-sites.js?v=20261117-balloon-coach","city-shuttle-fan-repair.js?v=20261118-village-frontage", "city-shuttle-eaves.js?v=20261118-village-frontage", "city-shuttle-aquarium-sites.js?v=20261117-balloon-coach","city-shuttle-river-terrace.js?v=20261202-city-routines", "city-shuttle-block-buildings.js?v=20261117-balloon-coach", "city-shuttle-frontages.js?v=20261226-pta-dock-v25", "city-shuttle-fabric.js?v=20261229-pta-rope-v63","city-shuttle-events.js?v=20261217-pta-dock-curves","city-shuttle-westland.js?v=20261120-city-mending-hall","city-shuttle-cart-course.js?v=20261217-pta-qing-cart", "city-shuttle-foothill.js?v=20261118-foothill-streets", "city-shuttle-mountain-village.js?v=20261127-apiary-r2","city-shuttle-irrigation-gate.js?v=20261202-shikan-irrigation","city-shuttle-irrigation.js?v=20261202-shikan-irrigation-r2", "city-shuttle-apiary-errand.js?v=20261127-apiary-r2", "city-shuttle-apiary-work.js?v=20261127-apiary-r2","city-shuttle-capybara-sites.js?v=20261117-balloon-coach","city-shuttle-zoo.js?v=20261118-foothill-streets","city-shuttle-animal-models.js?v=20261117-balloon-coach","city-shuttle-capybaras.js?v=20261117-balloon-coach","city-shuttle-wildlife.js?v=20261117-balloon-coach","city-shuttle-deer-escape.js?v=20261117-balloon-coach","city-shuttle-course.js?v=20261117-balloon-coach","city-shuttle-club.js?v=20261217-pta-shallow-moon-r3","city-shuttle-golf.js?v=20261201-shallow-bay-round-r5","city-shuttle-golf-play.js?v=20261201-shallow-bay-round-r5","city-shuttle-pet-sites.js?v=20261117-balloon-coach","city-shuttle-dog-models.js?v=20261117-balloon-coach","city-shuttle-pets.js?v=20261129-duel-roster","city-shuttle-wetland-walk-sites.js?v=20261117-balloon-coach","city-shuttle-wetland-walks.js?v=20261117-balloon-coach","city-shuttle-street-care-sites.js?v=20261217-pta-pack1", "city-shuttle-street-care-errand.js?v=20261127-banyan-carry-r2","city-shuttle-street-care.js?v=20261127-banyan-carry-r2","city-shuttle-boardroom-sites.js?v=20261126-copper-seat-r3","city-shuttle-pigeon.js?v=20261117-balloon-coach","city-shuttle-boardroom.js?v=20261126-copper-seat-r3", "city-shuttle-boardroom-errand.js?v=20261126-copper-seat-r3","city-shuttle-rain-sites.js?v=20261210-wet-market", "city-shuttle-rain.js?v=20261210-wet-market", "city-shuttle-woodland-sites.js?v=20261117-balloon-coach", "city-shuttle-woodland.js?v=20261117-balloon-coach", "city-shuttle-linen-sites.js?v=20261117-balloon-coach", "city-shuttle-linen.js?v=20261117-balloon-coach", "city-shuttle-balloon-bus-sites.js?v=20261117-balloon-coach", "city-shuttle-stool-lane.js?v=20261117-stool-lane", "city-shuttle-balloon-bus.js?v=20261117-balloon-coach", "city-shuttle-opening-sites.js?v=20261117-balloon-coach", "city-shuttle-opening.js?v=20261117-balloon-coach", "city-shuttle-ferry-sites.js?v=20261201-river-07-helm-r2", "city-shuttle-finance-show.js?v=20261217-pta-pack1", "city-shuttle-boat-drive.js?v=20261226-pta-alley-tapes-v24", "city-shuttle-icey-fish-sites.js?v=20261201-icey-stone-pot","city-shuttle-icey-neighborhood.js?v=20261201-icey-stone-pot", "city-shuttle-icey-arts.js?v=20261128-icey-portrait-r2", "city-shuttle-icey-show.js?v=20261126-icey-show", "city-shuttle-icey-visitors.js?v=20261202-icey-cut-lanes","city-shuttle-icey-fish.js?v=20261201-icey-stone-pot", "city-shuttle-icey-show-errand.js?v=20261126-icey-show", "city-shuttle-icey-monument.js?v=20261128-icey-portrait-r3", "city-shuttle-icey-errand.js?v=20261126-icey-plaza-r3", "city-shuttle-icey-resident-frontages.js?v=20261202-icey-cut-lanes","city-shuttle-icey-resident-sites.js?v=20261202-icey-cut-lanes","city-shuttle-icey-photo-sites.js?v=20261202-icey-photo-r2","city-shuttle-icey-service-frontage.js?v=20261202-icey-service-lanes","city-shuttle-icey-service-lanes.js?v=20261202-icey-service-lanes","city-shuttle-icey-arrow-stalls.js?v=20261202-icey-arrow-market","city-shuttle-icey-arrow-swap.js?v=20261202-icey-arrow-market-r3","city-shuttle-icey-arrow-market.js?v=20261202-icey-arrow-market-r3","city-shuttle-icey-exhibit.js?v=20261202-icey-arrow-market", "city-shuttle-south-shore.js?v=20261217-pta-pack-deepring", "city-shuttle-market-routine.js?v=20261202-market-hall-shift", "city-shuttle-traffic-routine.js?v=20261202-city-routines-r2", "city-shuttle-snow-sites.js?v=20261202-city-snow-r3", "city-shuttle-snow-play.js?v=20261202-city-snow-r2", "city-shuttle-heat-sites.js?v=20261202-city-heat", "city-shuttle-heat-life.js?v=20261202-city-heat", "city-shuttle-aurora-sites.js?v=20261203-city-aurora", "city-shuttle-aurora-watch.js?v=20261203-city-aurora", "city-shuttle-aurora-traffic.js?v=20261217-pta-river", "city-shuttle-meteor-sites.js?v=20261204-meteor-fall-r2", "city-shuttle-meteor-vfx.js?v=20261204-meteor-fall-r2", "city-shuttle-meteor-mining.js?v=20261203-city-meteor-impact-r2", "city-shuttle-meteor-tools.js?v=20261203-city-meteor-impact-r2", "city-shuttle-meteor-station.js?v=20261203-city-meteor-impact-r2", "city-shuttle-meteor-fire.js?v=20261204-meteor-fall-r2", "city-shuttle-meteor.js?v=20261204-meteor-fall-r2", "city-shuttle-tsunami-sites.js?v=20261203-city-tsunami", "city-shuttle-tsunami-wave.js?v=20261203-city-tsunami", "city-shuttle-tsunami-residents.js?v=20261203-city-tsunami", "city-shuttle-tsunami.js?v=20261203-city-tsunami", "city-shuttle-volcano-sites.js?v=20261203-city-volcano-r2", "city-shuttle-volcano-flow.js?v=20261203-city-volcano-r2", "city-shuttle-volcano-plume.js?v=20261203-city-volcano-r2", "city-shuttle-volcano.js?v=20261203-city-hail-r3", "city-shuttle-hail.js?v=20261203-city-hail-r3", "city-shuttle-hail-market.js?v=20261210-wet-market", "city-shuttle-tornado-sites.js?v=20261203-city-tornado", "city-shuttle-tornado-cloud.js?v=20261203-city-tornado", "city-shuttle-tornado.js?v=20261203-city-tornado", "city-shuttle-lightning-sites.js?v=20261203-city-thunder", "city-shuttle-lightning-bolts.js?v=20261203-city-thunder", "city-shuttle-lightning.js?v=20261203-city-thunder", "city-shuttle-visitor-sites.js?v=20261216-pta-v3-91cea60", "city-shuttle-visitor-ship.js?v=20261204-city-visitor", "city-shuttle-visitor-convoy.js?v=20261204-city-visitor", "city-shuttle-visitor.js?v=20261204-city-visitor", "city-shuttle-shift-sites.js?v=20261217-pta-silver-portal", "city-shuttle-shift-old.js?v=20261204-shift-lane-r2", "city-shuttle-shift-front.js?v=20261204-shift-lane-r2", "city-shuttle-shift.js?v=20261204-shift-lane-r2", "city-shuttle-swarm-sites.js?v=20261204-city-swarm-r3", "city-shuttle-swarm-gallery.js?v=20261204-city-swarm-r3", "city-shuttle-swarm-creatures.js?v=20261205-forest-701", "city-shuttle-swarm.js?v=20261204-city-swarm-r3", "city-shuttle-701-sites.js?v=20261205-forest-701", "city-shuttle-701-pen.js?v=20261205-forest-701", "city-shuttle-701-machine.js?v=20261205-forest-701", "city-shuttle-701.js?v=20261205-forest-701", "city-shuttle-villa-sites.js?v=20261210-cape-crossing", "city-shuttle-villa-house.js?v=20261210-cape-crossing", "city-shuttle-villa-lower.js?v=20261210-cape-crossing", "city-shuttle-villa.js?v=20261210-cape-crossing", "city-shuttle-city.js?v=20261229-pta-pack-v58","city-shuttle-delivery.js?v=20261127-banyan-carry-r2","city-shuttle-water-fixtures.js?v=20261120-city-mending-hall","city-shuttle-water-room.js?v=20261120-city-mending-hall","city-shuttle-low-passage.js?v=20261120-city-mending-hall","city-shuttle-traversal-sites.js?v=20261120-city-mending-hall","city-shuttle-duel-stage.js?v=20261126-city-duel-residents", "city-shuttle-duel.js?v=20261216-pta-v3-91cea60","city-shuttle-duel-contacts.js?v=20261129-duel-roster", "city-shuttle-duel-actors.js?v=20261216-pta-v3-91cea60", "city-shuttle-daily-street.js?v=20261217-pta-market-scale","city-shuttle-market-scale.js?v=20261217-pta-market-scale","city-shuttle-shift-parking-lot.js?v=20261217-pta-shift-parking","city-shuttle-river-duty.js?v=20261217-pta-river-window-host","city-shuttle-scene.js?v=20261226-pta-foam-v25","city-shuttle-stair-supper.js?v=20261117-balloon-coach","city-shuttle-aquarium.js?v=20261117-balloon-coach","city-shuttle-ferry.js?v=20261201-river-07-helm-r2", "city-shuttle-ferry-ride.js?v=20261201-river-07-helm-r2","city-shuttle-waterbus.js?v=20261201-water-bus-03","city-shuttle-ferry-drive.js?v=20261201-river-07-helm-r2", "city-shuttle-mill.js?v=20261117-balloon-coach", "city-shuttle-litchi-hoist.js?v=20261117-market-hoist", "city-shuttle-interactions.js?v=20261217-pta-sail-tin", "city-shuttle-passage-life.js?v=20261120-city-mending-hall","city-shuttle-goose-models.js?v=20261201-flower-geese","city-shuttle-geese.js?v=20261201-flower-geese","city-shuttle-icey-resident-errand.js?v=20261202-icey-cut-lanes","city-shuttle-icey-photo-errand.js?v=20261202-icey-photo","city-shuttle-icey-service-errand.js?v=20261202-icey-service-lanes","city-shuttle-irrigation-errand.js?v=20261202-shikan-irrigation","city-shuttle-weather-people.js?v=20261202-city-rain-front","city-shuttle-life.js?v=20261229-pta-terrace-v65", "city-shuttle-road-drive.js?v=20261201-flower-crew","city-shuttle-bus-drive.js?v=20261201-flower-crew", "city-shuttle-rail-drive.js?v=20261216-pta-v3-91cea60", "city-shuttle-train-ride.js?v=20261216-pta-v3-91cea60", "city-shuttle-air-drive.js?v=20261128-airport-scenic", "city-shuttle-plane-ride.js?v=20261128-airport-scenic", "city-shuttle-helicopter-drive.js?v=20261226-pta-alley-tapes-v24", "city-shuttle-vehicle-control.js?v=20261226-pta-alley-tapes-v24");
importScripts("city-shuttle-river-clerk.js?v=20261226-pta-alley-tapes-v24");
importScripts("city-shuttle-tangxi-radio.js?v=20261226-pta-alley-tapes-v24");
importScripts("city-shuttle-dock-rubbing.js?v=20261226-pta-window-v26");
importScripts("city-shuttle-waiting-room.js?v=20261227-pta-relay-v26");
importScripts("city-shuttle-oil-share.js?v=20261229-pta-oil-v59");
importScripts("city-shuttle-canal-print.js?v=20261229-pta-negative-v56");
importScripts("city-shuttle-back-page.js?v=20261228-pta-clip-v50");
importScripts("city-shuttle-moon-bowls.js?v=20261228-pta-supper-v45");
importScripts("city-shuttle-lantern-walk.js?v=20261227-pta-lantern-v37");
importScripts("city-shuttle-weather-studio.js?v=20261227-pta-studio-v33");
importScripts("city-shuttle-red-runner.js?v=20261227-pta-runner-v32");
importScripts("city-shuttle-river-morning.js?v=20261217-pta-river-morning-live");
importScripts("city-shuttle-districts.js?v=20261216-pta-v3-91cea60","city-shuttle-survey.js?v=20261216-pta-v3-91cea60");
importScripts("city-shuttle-rail-world.js?v=20261229-pta-galleries-v70");
importScripts("city-shuttle-street-actors.js?v=20261216-pta-v3-91cea60","city-shuttle-sandbox.js?v=20261227-pta-studio-v33");
importScripts("city-shuttle-rail-cast.js?v=20261216-pta-v3-91cea60","city-shuttle-rail-events.js?v=20261216-pta-v3-91cea60");
importScripts("city-shuttle-night-story.js?v=20261217-pta-neon-finale","city-shuttle-night-cast.js?v=20261217-pta-quiet-corner",
  "city-shuttle-night-procession.js?v=20261217-pta-neon-finale","city-shuttle-night-street.js?v=20261217-pta-neon-finale");
importScripts("city-shuttle-port-repair-live.js?v=20261217-pta-crane-freight-yield","city-shuttle-sail-light-live.js?v=20261217-pta-sail-light","city-shuttle-drift-table-live.js?v=20261217-pta-drift-table-r2","city-shuttle-shift-photo-live.js?v=20261217-pta-shift-portrait-fill");
importScripts("city-shuttle-shift-parking-live.js?v=20261217-pta-shift-parking");
importScripts("city-shuttle-soup.js?v=20261226-pta-alley-tapes-v24");
var soup=null;
var shiftParking=null,parkingCast=null;
var nightStreet=null,fishing=null,mart=null,marketScale=null,barber=null,barberShot=null,portRepair=null,portCast=null,quayGame=null,sailLight=null,sailCast=null,vending=null,driftTable=null,driftCast=null,moon=null,shiftPhoto=null,shiftCast=null,paper=null;
var railEvents=null,labView=null,cart=null,parkGym=null;
var railReplaced=false,eastCourt=null,signMixup=null;
function resetPosition(spawn){
  if(!walking){engine.reset_flight(spawn.x,spawn.y,spawn.z,spawn.yaw,spawn.pitch);return true;}
  if(!engine.reset_player(spawn.x,spawn.y,spawn.z,spawn.yaw,spawn.pitch))return false;
  eastCourt?.cancel();
  nightStreet?.invalidate();
  marketScale?.invalidate();
  portRepair?.relocate();
  quayGame?.reset();
  sailLight?.reset();
  driftTable?.reset();
  shiftPhoto?.relocate();
  shiftParking?.relocate();
  fishing?.relocate();
  soup?.relocate();
  life?.redRunner?.reset();
  mart?.reset();barber?.reset();barberShot=null;cart?.reset();vending?.reset();moon?.reset();paper?.reset();signMixup?.reset();parkGym?.reset();
  duelResidents=[];arenaPrompt=null;
  avatar={bodyYaw:spawn.yaw,travel:0,gaitCycles:0,crouch:0,eyeHeight:engine.player_eye_height()};
  life?.clearPuddleSteps();
  return true;
}
function bodyState(){return new Float32Array(engine.memory.buffer,engine.state_ptr(),8);}
function traversalState(){
  var values=new Float32Array(engine.memory.buffer,engine.player_traversal_ptr(),6);
  return values[0]?{kind:values[0],progress:values[1],yaw:values[2],contact:[values[3],values[4],values[5]]}:null;
}
function feet(){
  var p=bodyState();
  return {x:p[0],y:p[1],z:p[2],yaw:p[3]};
}
function groundHeight(x,z,above,depth){return engine.floor_height(x,z,above,depth??2);}
function clearSpace(x,y,z,r){return engine.static_space_clear(x,y,z,r)===1;}
function cameraClear(from,to){return engine.static_camera_distance(...from,...to);}
function miningSight(from,to){
  var delta=to.map(function(value,index){return value-from[index];});
  var samples=Math.max(1,Math.ceil(Math.hypot(...delta)/.13));
  for(var i=1;i<=samples;i++){
    var t=i/samples;
    if(!clearSpace(from[0]+delta[0]*t,from[1]+delta[1]*t,from[2]+delta[2]*t,.053))return false;
  }
  return true;
}
function localTrafficBlocked(pose,id){
  return life.trafficNear(pose.x,pose.z,pose.y,1.13,id,driving?.render.road);
}
var golfHooks={ground:groundHeight,clear:clearSpace,placePlayer:resetPosition,sight:function(from,to){
  return engine.static_camera_distance(from.x,from.y+.89,from.z,to[0],to[1]+.89,to[2])>.98;
}};
function createDriving(){
  var rail=metroNetwork,air=self.CityShuttleAirDrive.create(life);
  var planeRide=self.CityShuttlePlaneRide.create(air);
  var controllers={
    road:self.CityShuttleRoadDrive.create(life,self.CityShuttleLife.PARKED),
    cycle:self.CityShuttleCycle.create(),
    rail:rail,
    air:air,
    helicopter:self.CityShuttleHelicopterDrive.create(),
    boat:self.CityShuttleBoatDrive.create(life),
    ferry:self.CityShuttleFerryRide.create(life.ferry),
    ferryDrive:self.CityShuttleFerryDrive.create(life.ferry),
    waterBus:life.waterBus,
    busDrive:self.CityShuttleBusDrive.create(life.flowerBus),
    busRide:self.CityShuttleBusRide.create(life.flowerBus),
    trainRide:self.CityShuttleTrainRide.create(rail),
    planeRide:planeRide
  };
  return self.CityShuttleVehicleControl.create(controllers,{
    riverClerk:self.CityShuttleRiverClerk,
    time:function(){return engine.world_time();},
    ground:groundHeight,
    clear:function(x,y,z,r){return clearSpace(x,y,z,r)&&(!villa||villa.garageAllows(x,y,z,r));},
    floorMaterial:function(x,z,above,depth){return engine.floor_material(x,z,above,depth??2);},
    traffic:function(x,z,y,r,id){return life.trafficNear(x,z,y,r,id,controllers.road)||controllers.cycle.blocks(x,z,y,r,id);},
    launch:function(){return controllers.boat.vehicle()?.pose;},
    people:function(x,z,y,r){return life.peopleNear(x,z,y,r);},
    cameraClear:cameraClear,
    runwayAvailable:function(){return planeRide.runwayAvailable(engine.world_time());},
    placePlayer:resetPosition
  });
}
function viewForPlayer(body,firstPerson,dt,moved,flags,traversal){
  var [x,y,z,yaw,pitch,,speed]=body,eyeHeight=engine.player_eye_height(),crouched=engine.player_crouched()===1;
  var mode=speed>2.75?"run":speed>.08?"walk":"wait";
  var wasTraversing=avatar.traversal;
  var landed=wasTraversing&&!traversal&&wasTraversing.progress>.73;
  if(traversal){
    if(!wasTraversing)traversalSequence++;
    mode=traversal.kind===1?"vault":"climb";
  }
  avatar.traversal=traversal;
  var blend=1-Math.exp(-dt*14),crouchTarget=crouched?1:0;
  avatar.crouch+=(crouchTarget-avatar.crouch)*blend;
  avatar.eyeHeight+=(eyeHeight-avatar.eyeHeight)*blend;
  // When entering a low space, the rendered head and view both obey its actual clearance.
  var lowCeiling=crouched&&engine.static_camera_distance(x,y+eyeHeight,z,x,y+1.75,z)<.995;
  if(lowCeiling){
    avatar.crouch=1;
    avatar.eyeHeight=eyeHeight;
  }
  if(Math.abs(crouchTarget-avatar.crouch)<.001){avatar.crouch=crouchTarget;avatar.eyeHeight=eyeHeight;}
  var A=self.CityShuttleActors;
  if(moved>0&&!traversal&&!wasTraversing)avatar.gaitCycles+=moved/A.stride(mode,A.PROFILES[0],avatar.crouch);
  var eye=y+avatar.eyeHeight;
  var player={x:x,y:y,z:z,yaw:yaw,speed:speed,
    mode:mode,bodyYaw:avatar.bodyYaw,travel:avatar.travel,gaitCycles:avatar.gaitCycles,crouch:avatar.crouch,
    crouched:crouched,headroomBlocked:crouched&&!(flags&1024)};
  if(traversal)player.traversal=traversal;
  if(landed)player.landing=traversalSequence;
  var view=[x,eye,z,yaw,pitch,0,speed,body[7]];
  if(!firstPerson){
    var reach=4.15-1.50*avatar.crouch,side=.61-.24*avatar.crouch;
    var target=[x-Math.sin(yaw)*Math.cos(pitch)*reach+Math.cos(yaw)*side,
      lowCeiling?eye-.02:eye-Math.sin(pitch)*reach+.36-.28*avatar.crouch,
      z+Math.cos(yaw)*Math.cos(pitch)*reach+Math.sin(yaw)*side];
    var clear=engine.player_camera_distance(...target);
    var distance=avatar.cameraClear==null||clear<avatar.cameraClear?clear:
      avatar.cameraClear+(clear-avatar.cameraClear)*(1-Math.exp(-dt*12));
    avatar.cameraClear=distance;
    if(distance>.27){
      for(var i=0;i<3;i++)view[i]+=(target[i]-view[i])*distance;
      player.showBody=true;
    }
  }else avatar.cameraClear=null;
  return {state:view,player:player};
}
function playerEye(){
  var p=bodyState();
  return {x:p[0],y:p[1]+engine.player_eye_height(),z:p[2]};
}
function missionRoad(id){return driving?.render.road.lookup(id,groundHeight)||null;}
function drivenDistance(id){return odometer.get(id)||0;}
function canReach(p,zone){return engine.static_camera_distance(p.x,p.y,p.z,zone.x,zone.y,zone.z)>.98;}
function roofed(x,y,z){return engine.static_camera_distance(x,y,z,x,y+24,z)<.985;}
var hailHooks={ground:groundHeight,material:function(x,z,above,depth){return engine.floor_material(x,z,above,depth);}};
function courtFeet(){
  if(cart?.active()||duel||duelInvite||railCameraPlaying()||tsunami?.feed()||visitor?.playback()||swarm?.feed()||villa?.feed()||engine.player_crouched())return null;
  return snowFeet();
}
function snowFeet(){
  return walking&&!driving?.current()&&!golf?.locked()&&!traversalState()&&!carriedLoad()?feet():null;
}
var snowHooks={ground:function(x,z,above){return groundHeight(x,z,above);},
  blocked:function(a,b){return engine.static_camera_distance(...a,...b)<.98;}};
function inCabin(controlled,firstPerson){
  if(!controlled?.vehicle||!firstPerson)return false;
  var vehicle=controlled.vehicle,kind=vehicle.kind;
  if(kind==="cycle"||kind==="boat")return false;
  if((kind==="ferry"||kind==="ferry-drive")&&vehicle.passenger)
    return Math.abs(vehicle.passenger.z-vehicle.pose.z)<6.1;
  if(kind==="water-bus-drive"&&vehicle.passenger)
    return vehicle.phase!=="boarding"&&vehicle.phase!=="leaving";
  return true;
}
function missionContext(vehicle){
  var now=engine.world_time(),irrigation=self.CityShuttleLife.IRRIGATION_ERRAND;
  var shift=self.CityShuttleShift.ID;
  var field=interactions&&irrigation.view(interactions,now);
  var arrowSwap=interactions&&self.CityShuttleLife.ICEY_ARROW_ERRAND.view(interactions,now);
  var run=interactions?.outcome(self.CityShuttleIceyPhotoSites.ID)?.run;
  return {vehicle:vehicle,road:missionRoad,driven:drivenDistance,time:now,canReach:canReach,
    carry:carriedLoad(),shiftMinutes:self.CityShuttleLighting.clock(now+clockOffset).minutes,
    shiftMealSettled:interactions?.step(shift)==="done"&&interactions.seconds(shift,now)<16,swarm:swarm?.status(),plant:plant?.status(),villa:villa?.status(),
    geese:life?.geese.state(),photo:photoReceipt?.run===run?photoReceipt:null,arrowSwap:arrowSwap,rainAtLane:observedRain,
    heatHost:heatLife?.host(),auroraHost:auroraWatch?.host(),...meteor?.targets(),tsunamiConsole:tsunami?.consoleTarget(),volcano:volcano?.targets(),hailMarket:hailMarket?.targets(),tornado:tornado?.targets(),lightning:lightning?.targets(),visitor:visitor?.targets(),
    irrigation:{id:irrigation.ID,arrived:self.CityShuttleIrrigation.progress(field).arrived}};
}
function activePhoto(state){
  var sites=self.CityShuttleIceyPhotoSites;
  if(state?.step!=="develop"||!state.run||photoReceipt?.run===state.run)return null;
  var shot=sites.SHOTS[state.selection];
  return shot?{...shot,id:sites.ID,run:state.run,selection:state.selection}:null;
}
function uploadGeometry(packed,dynamic){
  var stride=self.CityShuttleScene.STRIDE,solid=17;
  if(packed.length%stride!==0)throw new Error("城市几何记录不完整");
  var count=0;
  for(var source=solid;source<packed.length;source+=stride)if(packed[source]>.5)count++;
  var pointer=dynamic?engine.dynamic_buffer(count):engine.scene_buffer(count);
  if(!pointer)throw new Error(dynamic?"城市活动超出碰撞容量":"城市超出静态场景容量");
  var destination=new Float32Array(engine.memory.buffer,pointer,count*stride);
  {
    // Both triangles and primitives use the same solidity slot as Rust's decoder.
    // Transfer contiguous runs so the complete render buffer stays untouched.
    var start=0,written=0;
    while(start<packed.length){
      if(!(packed[start+solid]>.5)){start+=stride;continue;}
      var end=start+stride;
      while(end<packed.length&&packed[end+solid]>.5)end+=stride;
      destination.set(packed.subarray(start,end),written);
      written+=end-start;start=end;
    }
  }
  var committed=dynamic?engine.dynamic_commit(count):engine.scene_commit(count);
  if(committed!==count)throw new Error(dynamic?"城市活动数据不完整":"城市数据不完整");
  return committed;
}
function carriedLoad(){
  if(!interactions)return null;
  var delivery=self.CityShuttleDelivery,streetCare=self.CityShuttleStreetCareErrand,apiary=self.CityShuttleApiaryErrand,fish=self.CityShuttleIceyFish;
  if(delivery.carrying(interactions.step(delivery.ID)))return "parcel";
  if(streetCare.carrying(interactions.step(streetCare.ID)))return streetCare.CARRY_ID;
  if(apiary.carrying(interactions.step(apiary.ID)))return apiary.CARRY_ID;
  if(fish.carrying(interactions.step(fish.ID)))return fish.CARRY_ID;
  var shift=self.CityShuttleShift;
  if(shift.carrying(interactions.step(shift.ID)))return shift.CARRY_ID;
  var yard=self.CityShuttle701;
  if(yard.carrying(interactions.step(yard.ID)))return yard.CARRY_ID;
  var geese=self.CityShuttleGeese;
  return geese.carrying(interactions.step(geese.ID))?geese.CARRY_ID:null;
}
function duelObserver(player){
  duelResidents=[];
  if(!player||player.traversal||player.carry||driving?.current()||golf?.locked())return;
  var reach=self.CityShuttleDuelStage.GUIDE.reach,contacts=self.CityShuttleDuelContacts;
  return function(id,pose,profile,mode,name){
    if(id!=="controlled-player"&&contacts.eligible(player,pose,profile,mode,reach)){
      duelResidents.push({id:id,pose:pose,profile:profile,mode:mode,name:name||pose.name});
    }
  };
}
function duelContacts(){
  if(!walking||driving?.current()||golf?.locked()||traversalState()||carriedLoad())return [];
  return self.CityShuttleDuelContacts.reachable(duelResidents,feet(),playerEye(),self.CityShuttleDuelStage.GUIDE,
    canReach,interactions.residentName);
}
function sendDuelFrame(message,elapsed,start){
  if(visitorDuel)visitor.stepDuel(elapsed);
  var intro=visitorDuel&&visitor.intro();
  var before=duel.snapshot(),player=before.player,rival=before.rival;
  var origin=visitorDuel?visitor.arena():self.CityShuttleDuelStage.ORIGIN;
  var heading=Math.atan2(rival.x-player.x,player.z-rival.z);
  duelOrbit=Math.max(-.72,Math.min(.72,duelOrbit+(message.turnX||0)*elapsed*.98));
  var turn=heading+duelOrbit-duelYaw;
  duelYaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-elapsed*8));
  if(!intro)duel.step(elapsed,message.flags,duelYaw);
  var view=duel.snapshot(),p=view.player,q=view.rival;
  if(view.ticket)view.ticket.viewYaw=duelYaw;
  if(!visitorDuel&&view.phase==="loss")view.waitingRoom=true;
  if(view.phase==="win"&&before.phase==="active")view.receipt=arenaShelf?.win(q.id);
  var back=5.65+Math.min(3.6,Math.hypot(p.x-q.x,p.z-q.z)*.24);
  var offset=[p.x-Math.sin(duelYaw)*back,p.z+Math.cos(duelYaw)*back];
  var radius=Math.hypot(...offset);
  if(radius>19.3)offset=offset.map(function(value){return value*19.3/radius;});
  var eye=[origin[0]+offset[0],origin[1]+3.30,origin[2]+offset[1]];
  var aim=[p.x+(q.x-p.x)*.37,p.z+(q.z-p.z)*.37];
  var dx=aim[0]-offset[0],dz=aim[1]-offset[1];
  var camera=[...eye,Math.atan2(dx,-dz),Math.atan2(-2.15,Math.hypot(dx,dz)),0,p.speed||0,0];
  if(intro){
    var p=self.CityShuttleVisitorSites.SITE.visitor;
    camera=[p.x-11,p.y+2.7,p.z-15,Math.atan2(11,-15),.034,0,0,0];
  }
  var b=new self.CityShuttleGeometry.Builder("duel-live");
  b.skinPoses=[];b.skinEye=camera;
  var encounter=visitorDuel?visitor.draw(b,camera):null;
  if(!intro)self.CityShuttleDuelActors.draw(b,origin,view,camera);
  if(intro)view.intro=true;
  var packed=b.finish().packed;
  var sound=[{id:"duel-score",kind:"duel-score",x:eye[0],y:eye[1],z:eye[2],radius:80,gain:.54}];
  if(encounter)sound.push(...encounter.audio);
  var contact=view.effects.findLast(function(event){return ["hit","block","break","parry","signed","late"].includes(event.kind);});
  if(contact&&view.time-contact.time<.17)sound.push({id:"duel-impact",kind:"duel-clash",x:origin[0]+contact.x,
    y:origin[1]+contact.y,z:origin[2]+contact.z,radius:30,gain:.72,oneShot:true,event:duelNumber*100000+contact.id});
  var frame={type:"frame",view:"original",state:camera,serial:message.serial,geometry:packed,people:b.skinPoses,
    time:engine.world_time(),clock:self.CityShuttleLighting.clock(engine.world_time()+clockOffset),elapsed:performance.now()-start,duel:view,events:[],audio:sound};
  self.postMessage(frame,[packed.buffer]);
}
function railCameraPlaying(){
  var phase=railEvents?.encounter()?.phase;
  return phase==="dash"||phase==="fountain";
}
// The developer report can quote a local offline resident sample only
// when this Worker actually loaded the same gameplay releases. No fetch,
// source reads, page URLs or extra messages. Fail closed on limited timing.
function qualitySources(wasm){
  try{
    const here=new URL(self.location.href),folder=new URL(".",here).href,core=new URL(wasm,here);
    const worker=here.href.slice(folder.length),name=core.pathname.split("/").pop();
    if(!/^city-shuttle-worker\.js\?v=[\w.-]+$/.test(worker)||core.origin!==here.origin||
       !/^city-shuttle-[a-f0-9]+\.wasm$/.test(name)||core.search||core.hash)return null;
    const resources=new Set([worker]);let loaded=false;
    for(const r of self.performance.getEntriesByType("resource")){
      if(r.name===core.href){loaded=true;resources.add(name);}
      if(!r.name.startsWith(folder))continue;
      const file=r.name.slice(folder.length);
      if(/^city-shuttle-[\w-]+\.js\?v=[\w.-]+$/.test(file))resources.add(file);
    }
    return loaded&&resources.size>2?Array.from(resources).sort():null;
  }catch{return null;}
}
self.onmessage = async function(event) {
  var message = event.data;
  // A previously offered interaction can still be queued as the camera
  // cuts to a tunnel run or the fountain. Only the active scene owns input;
  // keep reset, fresh frames and the event's own skip/token path alive.
  if(railCameraPlaying()||quayGame?.locked()){
    if(["vehicle","rail","golf"].includes(message.type)){
      self.postMessage({type:message.type,changed:false,action:message.action});return;
    }
    if(message.type==="arena-collect"){
      self.postMessage({type:"arena-receipt",receipt:null});return;
    }
    if(message.type==="snow-action"||message.type==="duel"&&["talk","start"].includes(message.action)||
        message.type==="interaction"&&["open","choose"].includes(message.action))return;
  }
  if(message.type === "init") {
    var ticket = ++generation;
    try {
      var response = await fetch(message.wasmUrl);
      if(!response.ok) throw new Error("城市核心加载失败（" + response.status + "）");
      var instance = await WebAssembly.instantiate(await response.arrayBuffer(), {});
      if(ticket !== generation) return;
      engine = instance.instance.exports;
      if(!engine.scene_stride||engine.scene_stride()!==message.stride)throw new Error("城市与渲染核心的版本不一致，请刷新页面。");
      if(engine.engine_version()<5||!engine.dynamic_buffer||!engine.floor_height||!engine.static_space_clear)throw new Error("城市渲染核心未更新，请刷新页面。");
      walking=message.control==="walk";
      soup=null;
      parkGym=walking?self.CityShuttleParkGym.create({ledger:message.gymLedger,reach:canReach}):null;
      nightStreet=walking?self.CityShuttleNightStreet.create({ledger:message.nightLedger,clear:clearSpace,reach:canReach,ground:groundHeight}):null;
      fishing=walking?self.CityShuttleToxicFishing.create({ledger:message.fishLedger,
        reach:(p,q)=>canReach({...p,y:p.y+.81},{...q,y:q.y+.81})}):null;
      barber=walking?self.CityShuttleBarber.create({ledger:message.barberLedger,
        reach:(p,q)=>canReach({...p,y:p.y+.82},{...q,y:q.y+.82})}):null;
      mart=walking?self.CityShuttleLonglightMart.create({ledger:message.martLedger,
        reach:(p,q)=>canReach({...p,y:p.y+.81},{...q,y:q.y+.81})}):null;
      vending=walking?self.CityShuttleVending.create({ledger:message.vendingLedger,
        reach:(p,q)=>canReach({...p,y:p.y+.82},{...q,y:q.y+.82})}):null;
      moon=walking?self.CityShuttleMoonCaddie.create({ledger:message.moonLedger,
        ground:(x,z)=>groundHeight(x,z,4.7,3.1),reach:(p,q)=>canReach({...p,y:p.y+.82},{...q,y:q.y+.82})}):null;
      paper=walking?self.CityShuttlePaperDragon.create({ledger:message.paperLedger,
        ground:(x,z)=>groundHeight(x,z,1.1,1.8),reach:(p,q)=>canReach({...p,y:p.y+.73},{...q,y:q.y+.73})}):null;
      signMixup=walking?self.CityShuttleSignMixup.create({ledger:message.signMixupLedger,
        reach:(p,q)=>canReach({...p,y:p.y+.83},{...q,y:q.y+.83})}):null;
      eastCourt=walking?self.CityShuttleEastCourt.create():null;
      marketScale=walking?self.CityShuttleMarketScale.create({reach:canReach}):null;
      portRepair=walking?self.CityShuttlePortRepair.create({reach:canReach}):null;
      portCast=walking?self.CityShuttlePortRepairLive.create():null;
      quayGame=walking?self.CityShuttleQuayGame.create({reach:canReach}):null;
      sailLight=walking?self.CityShuttleSailLight.create({reach:canReach}):null;
      sailCast=walking?self.CityShuttleSailLightLive.create():null;
      driftTable=walking?self.CityShuttleDriftTable.create({reach:canReach}):null;
      driftCast=walking?self.CityShuttleDriftTableLive.create():null;
      shiftPhoto=walking?self.CityShuttleShiftPhoto.create({ledger:message.shiftPhotoLedger,interact:canReach,clear:(p,q)=>engine.static_camera_distance(p.x,p.y,p.z,q.x,q.y,q.z)}):null;
      shiftCast=walking?self.CityShuttleShiftPhotoLive.create():null;
      shiftParking=walking?self.CityShuttleShiftParking.create({ledger:message.shiftParkingLedger,canReach}):null;
      parkingCast=walking?self.CityShuttleShiftParkingLive.create():null;
      arenaShelf=walking?self.CityShuttleArena.create(message.arenaState):null;
      arenaPrompt=null;
      iceyDirection=null;
      photoReceipt=null;
      if(walking&&(engine.engine_version()<7||!engine.player_eye_height||!engine.player_crouched||!engine.player_traversal_ptr))throw new Error("城市操控核心未更新，请刷新页面。");
      const riverChime=walking?new self.CityShuttleStreetVisits.RiverChime(self.CityShuttleStreets.RIVER_COVES):null;
      const oil=walking?self.CityShuttleOilShare.create(self.CityShuttleFabric.ACTIVITY_ANCHORS,message.oilLedger):null;
      const canal=walking?self.CityShuttleCanalPrint.create(self.CityShuttleStreets.PRINT_STOPS,message.canalLedger):null;
      const press=walking?self.CityShuttleBackPage.create(self.CityShuttleStreets.SCORE_PRESS,message.pressLedger):null;
      const bowls=walking?self.CityShuttleMoonBowls.create(self.CityShuttleFabric,message.bowlLedger):null;
      const lantern=walking?self.CityShuttleLanternWalk.create(self.CityShuttleFabric,message.lanternLedger):null;
      const studio=walking?self.CityShuttleWeatherStudio.create(self.CityShuttleNeighborhoods.WEATHER_STUDIO,message.studioLedger):null;
      const hall=walking?self.CityShuttleWaitingRoom.create(self.CityShuttleNeighborhoods.WAIT_HALL,message.hallLedger):null;
      const rubbing=walking?self.CityShuttleDockRubbing.create(self.CityShuttleFabric.ACTIVITY_ANCHORS,message.dockRubbing):null;
      const dial=walking?self.CityShuttleTangxiRadio.create(self.CityShuttleFabric.ACTIVITY_ANCHORS,message.tangxiTape):null;
      const riverMorning=walking?self.CityShuttleRiverMorning.create():null;
      interactions=walking?self.CityShuttleInteractions.createSession([
        self.CityShuttleFabric.ELM_MENU.mission,riverChime.mission,riverMorning.mission,dial.mission,rubbing.mission,hall.mission,studio.mission,lantern.mission,bowls.mission,press.mission,canal.mission,oil.mission,
        self.CityShuttleBridgeRadio.MISSION,
        self.CityShuttleDailyStreet.MISSION,
        self.CityShuttleEastPort.MISSION,
        self.CityShuttleDelivery.MISSION,self.CityShuttleWaterRoom.MISSION,self.CityShuttleIceyErrand.MISSION,
        self.CityShuttleIceyShowErrand.MISSION,self.CityShuttleBoardroomErrand.MISSION,self.CityShuttleStreetCareErrand.MISSION,
        self.CityShuttleApiaryErrand.MISSION,self.CityShuttleIceyFish.MISSION,self.CityShuttleGeese.MISSION,self.CityShuttleRain.MISSION,
        self.CityShuttleLife.ICEY_RESIDENT_ERRAND.MISSION,self.CityShuttleLife.ICEY_PHOTO_ERRAND.MISSION,self.CityShuttleLife.ICEY_SERVICE_ERRAND.MISSION,self.CityShuttleLife.ICEY_ARROW_ERRAND.MISSION,self.CityShuttleLife.IRRIGATION_ERRAND.MISSION,
        self.CityShuttleHeatLife.MISSION,self.CityShuttleAuroraWatch.MISSION,self.CityShuttleMeteor.MISSION,self.CityShuttleTsunami.MISSION,self.CityShuttleVolcano.MISSION,self.CityShuttleHailMarket.MISSION,self.CityShuttleTornado.MISSION,self.CityShuttleLightning.MISSION,self.CityShuttleVisitor.MISSION,self.CityShuttleShift.MISSION,self.CityShuttleSwarm.MISSION,self.CityShuttle701.MISSION,self.CityShuttleVilla.MISSION
      ]):null;
      odometer.clear();
      traversalSequence=0;
      duel=null;duelInvite=null;visitorDuel=false;
      exhibitZone=null;exhibitChime=0;
      var packet=message.scene?message:self.CityShuttleScene.buildPacket();
      var scene=message.scene||packet.packed;
      originalPaint=packet.paintRuns||null;
      var loaded=uploadGeometry(scene,false);
      originalScene=scene;
      if(!resetPosition(message.spawn))throw new Error("无法在这个入口站立，请刷新页面。");
      auroraTraffic=walking?self.CityShuttleAuroraTraffic.create():null;
      meteor=walking?self.CityShuttleMeteor.create():null;
      tsunami=walking?self.CityShuttleTsunami.create():null;
      volcano=walking?self.CityShuttleVolcano.create():null;
      volcano?.arm(message.spawn);
      hail=walking?self.CityShuttleHail.create():null;
      hailMarket=walking?self.CityShuttleHailMarket.create():null;
      tornado=walking?self.CityShuttleTornado.create():null;
      tornado?.arm(message.spawn);
      lightning=walking?self.CityShuttleLightning.create():null;
      lightning?.arm(message.spawn);
      visitor=walking?self.CityShuttleVisitor.create():null;
      swarm=walking?self.CityShuttleSwarm.create():null;
      swarm?.arm(message.spawn);
      plant=walking?self.CityShuttle701.create():null;
      plant?.arm(message.spawn);
      villa=walking?self.CityShuttleVilla.create():null;
      villa?.arm(message.spawn);
      life=new self.CityShuttleLife.World({streetShift:walking,shopRegulars:walking&&message.shopRegulars,auroraTraffic:auroraTraffic,meteor:meteor,tsunami:tsunami,volcano:volcano,hail:hail,hailMarket:hailMarket,tornado:tornado,lightning:lightning,visitor:visitor,swarm:swarm,plant:plant,villa:villa,signMixup});
      life.riverChime=riverChime;
      life.waitingRoom=hall;
      life.weatherStudio=studio;
      life.lanternWalk=lantern;
      life.trainPhotos=walking?self.CityShuttleRailWorld.createPhotos(message.trainAlbum):null;
      life.oilShare=oil;
      life.canalPrint=canal;
      life.backPage=press;
      life.moonBowls=bowls;bowls?.bind(life);
      life.redRunner=walking?self.CityShuttleRedRunner.create({gate:self.CityShuttleStreets.STADIUM_GATE,
        ledger:message.runnerLedger,reach:canReach}):null;
      life.tangxiDial=dial;life.dockRubbing=rubbing;
      life.riverMorning=riverMorning;
      weather=new self.CityShuttleWeather.Controller();
      sandbox=walking?self.CityShuttleSandbox.create():null;
      snowPlay=walking?self.CityShuttleSnowPlay.create(self.CityShuttleSnowSites.SITE):null;
      heatLife=walking?self.CityShuttleHeatLife.create(self.CityShuttleHeatSites.SITE):null;
      auroraWatch=walking?self.CityShuttleAuroraWatch.create(self.CityShuttleAuroraSites.SITE):null;
      snowControl=null;
      observedRain=0;
      clockOffset=0;
      metroNetwork=self.CityShuttleRailDrive.create(life,self.CityShuttleRailFleet);
      driving=walking?createDriving():null;
      labView=walking?self.CityShuttleRailWorld.labArrival():null;
      railEvents=walking?self.CityShuttleRailEvents.create({
        world:self.CityShuttleRailWorld,ledger:message.railLedger,
        landing:function(spawn){
          if(driving.current()||duel||duelInvite||!resetPosition(spawn))return false;
          railReplaced=true;
          interactions?.dismiss(playerEye());
          return true;
        },
        portal:function(id){
          if(id!=="finance-promenade"||driving.current()||duel||duelInvite)return false;
          var spawn=self.CityShuttleScene.PLAYER_SPAWNS.find(p=>p.id===id);
          if(!spawn||!resetPosition(spawn))return false;
          railReplaced=true;
          interactions?.dismiss(playerEye());
          return {...feet(),pitch:bodyState()[4]};
        }
      }):null;
      golf=walking?self.CityShuttleGolfPlay.create():null;
      cart=walking?self.CityShuttleCartRace.create({course:self.CityShuttleCartCourse.COURSE,recovery:self.CityShuttleCartCourse.RECOVERY,ledger:message.cartLedger,
        ground:(x,z)=>engine.floor_height(x,z,self.CityShuttleWestland.heightAt(x,z)+1.25,3.2),
        clear:(x,y,z,r)=>engine.static_space_clear(x,y,z,r)===1,
        land:p=>{
          if(!engine.reset_player(p.x,p.y,p.z,p.yaw,p.pitch))return false;
          avatar={bodyYaw:p.yaw,travel:0,gaitCycles:0,crouch:0,eyeHeight:engine.player_eye_height()};
          life?.clearPuddleSteps();return true;
        }}):null;
      const footprint=walking?self.CityShuttleSurvey.footprints(scene,message.stride):null;
      self.postMessage({type:"ready",objects:scene.length/message.stride,collisionObjects:loaded,version:engine.engine_version(),footprint,
        ...(walking&&message.checkSources?{qualitySources:qualitySources(response.url)}:{})},footprint?[footprint.buffer]:[]);
    } catch(error) {self.postMessage({type:"error",message:error.message});}
  } else if(message.type === "frame" && engine) {
    try {
      if(message.view!=="original")throw new Error("城市只支持 WebGL2 三维画面。");
      var start = performance.now();
      var frameClock=self.CityShuttleRailFleet.frameClock(message.dt,message.railElapsed);
      var elapsed=frameClock.physics,remaining=elapsed,railElapsed=frameClock.seconds;
      if(duel){sendDuelFrame(message,elapsed,start);return;}
      var tick=walking?engine.player_tick:engine.flight_tick;
      var inVehicle=driving?.current();
      var golfing=golf?.locked(),cartIn=cart?.active();
      var flags=message.flags,carry=walking&&!inVehicle?carriedLoad():null;
      if(carry)flags&=~2048;
      if(carry==="banyan-bundle")flags=(flags&~16)|128;
      if(carry===self.CityShuttleApiaryErrand.CARRY_ID||carry===self.CityShuttleIceyFish.CARRY_ID||carry===self.CityShuttleGeese.CARRY_ID)flags&=~16;
      if(carry===self.CityShuttle701.CARRY_ID)flags&=~16;
      if(swarm?.slowed()&&!inVehicle)flags=0;
      var prior=walking?feet():null;
      // The engine may cap dt for collision. A platform clock must not slow
      // down with frame rate, or keep running behind a paused menu.
      var railLocked=railCameraPlaying(),onCrane=quayGame?.locked();
      // The foam trolley reads the pad instead of the avatar. Keep normal
      // collisions, clocks and all pedestrians running under the booth.
      if(onCrane)flags=0;
      metroNetwork.dispatch(railElapsed,flags,!railLocked&&!inVehicle&&!golfing&&!cartIn?prior:null);
      while(remaining>1e-6) {
        var dt=Math.min(remaining,1/60);
        if(inVehicle||railLocked||cartIn||onCrane)tick(dt,0,0,0);
        else if(golfing)tick(dt,0,0,0);
        else {
          const localFlags=parkGym?.wear()?parkGym.gate(flags,{...feet(),bodyYaw:avatar.bodyYaw},dt,message.turnX):flags;
          if(!walking||!self.CityShuttleRailWorld.transport(engine,dt,localFlags,message.turnX,message.turnY))
            tick(dt,localFlags,message.turnX,message.turnY);
        }
        driving?.update(dt,message.flags);
        if(cartIn)cart.advance(dt,{steer:((flags&8)?1:0)-((flags&4)?1:0),push:!!(flags&1),
          brake:!!(flags&(2|32)),wet:observedRain});
        remaining-=dt;
      }
      var now=engine.world_time();
      golf?.update(elapsed,message.golfTurn,now,golfHooks,inVehicle?.pose||feet());
      var state=Array.from(bodyState());
      var player=null;
      var controlled=driving?.frame(message.perspective==="first",elapsed,message.turnX,message.turnY,
        {seconds:railElapsed,aspect:message.aspect,reduced:!!message.reducedMotion})||
        (cartIn?self.CityShuttleCartCourse.camera(cart.pose(),message.perspective==="first",cameraClear,!!message.reducedMotion):null);
      var golfView=golf?.playerPose(message.perspective==="first",now,self.CityShuttleLife.PLAYER_PROFILE,cameraClear);
      if(controlled){
        state=controlled.state;player=controlled.player;
      }else if(golfView){
        state=golfView.state;player=golfView.player;
      }else if(walking){
        var traversal=traversalState();
        var dx=state[0]-prior.x,dz=state[2]-prior.z,moved=inVehicle||golfing?0:Math.hypot(dx,dz);
        avatar.travel+=moved;
        if(traversal)avatar.bodyYaw=traversal.yaw;
        else if(elapsed>0){
          var facing=moved>.001?Math.atan2(dx,-dz):state[3];
          var angle=facing-avatar.bodyYaw;
          avatar.bodyYaw+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-elapsed*(moved>.001?16:8)));
        }
        var view=viewForPlayer(state,message.perspective==="first",elapsed,moved,flags,traversal);
        state=view.state;player=view.player;
      }
      var original=message.view==="original";
      if(original&&walking){
        tsunami?.update(elapsed,now,player,state,groundHeight);
        volcano?.update(elapsed,now,player,message.reducedMotion===true);
        tornado?.update(elapsed,now,player,message.reducedMotion===true);
        swarm?.update(elapsed,now,!controlled?player:null,state,groundHeight,message.reducedMotion);
        plant?.update(elapsed,now,player,message.reducedMotion);
        var refuge=tsunami?.rescue()||volcano?.rescue()||tornado?.rescue();
        if(refuge&&resetPosition(refuge)){
          driving?.reset();controlled=null;
          interactions?.dismiss(playerEye());
          var relocated=viewForPlayer(Array.from(bodyState()),message.perspective==="first",0,0,0,null);
          state=relocated.state;player=relocated.player;
        }
        if(!controlled)tornado?.sway(state);
        if(!controlled&&!message.reducedMotion)swarm?.shake(state);
      }
      var lighting=self.CityShuttleLighting,minute=message.clockMinute;
      if(original&&Number.isFinite(minute)&&minute>=0&&minute<1440)clockOffset=lighting.secondsAtMinute(minute)-now;
      var clock=lighting.clock(now+clockOffset);
      if(original)villa?.update(elapsed,now,player,driving?.current(),message.pilot|0,clock);
      if(original&&visitor){
        visitor.update(elapsed,now,player?clock:null,player,message.reducedMotion===true);
        var visitorExit=visitor.recover();
        if(visitorExit&&resetPosition(visitorExit)){
          driving?.reset();controlled=null;
          interactions?.dismiss(playerEye());
          var afterVisitor=viewForPlayer(Array.from(bodyState()),message.perspective==="first",0,0,0,null);
          state=afterVisitor.state;player=afterVisitor.player;
        }
      }
      var precipitation=weather.update(now,original?message.weather:"clear",clock.seconds);
      if(original&&lightning){
        lightning.update(elapsed,now,player,precipitation,life.people,roofed,message.reducedMotion===true);
        var regionalLightning=lightning.exposure(state);
        precipitation={...precipitation,rain:Math.max(precipitation.rain,regionalLightning.rain),
          wetness:Math.max(precipitation.wetness,regionalLightning.wet)};
      }
      var controls={...driving?.render,rail:metroNetwork,weather:precipitation,clock:clock,reducedMotion:message.reducedMotion===true,
        seatPlayer:original&&!controlled&&!railLocked&&!player?.traversal?player:null};
      if(original&&volcano)controls.volcanoAsh=volcano.weatherAt(state)?.local||0;
      if(original&&meteor){
        var freeMiner=!railLocked&&!controlled&&!golfView&&!player?.traversal&&!carry&&!tsunami?.feed()&&!swarm?.feed()&&!villa?.feed()?player:null;
        meteor.update(elapsed,now,freeMiner,state,{eyeHeight:engine.player_eye_height(),
          firstPerson:message.perspective==="first",profile:self.CityShuttleLife.PLAYER_PROFILE,
          clear:miningSight,ground:groundHeight,blocked:localTrafficBlocked,reducedMotion:message.reducedMotion===true},message.mineHeld===true);
        var tool=controls.meteorTool=meteor.toolPose();
        if(tool?.active&&message.perspective==="first"&&!message.reducedMotion){
          var [x,y,z]=tool.point,run=Math.hypot(x-state[0],z-state[2]);
          var focus=Math.atan2(y-state[1],Math.max(run,.25))-state[4];
          if(focus<-.10)state[4]+=Math.max(-.24,focus*.47)*Math.sin(Math.PI*tool.phase);
        }
        if(!message.reducedMotion)meteor.shake(state);
      }
      heatLife?.update(elapsed,now,precipitation,{x:state[0],z:state[2]},groundHeight);
      auroraWatch?.update(elapsed,now,precipitation);
      auroraTraffic?.update(elapsed,precipitation,state,{ground:groundHeight,blocked:localTrafficBlocked});
      if(original){controls.heatLife=heatLife;controls.auroraWatch=auroraWatch;}
      var mission;
      if(interactions){
        var vehicle=driving.current();
        if(inVehicle&&vehicle?.id===inVehicle.id&&Number.isFinite(vehicle.travel)){
          odometer.set(vehicle.id,drivenDistance(vehicle.id)+Math.max(0,vehicle.travel-inVehicle.travel));
        }
        mission=missionContext(vehicle);
        interactions.tick(mission);
        var delivery=self.CityShuttleDelivery;
        var water=self.CityShuttleWaterRoom,icey=self.CityShuttleIceyErrand,show=self.CityShuttleIceyShowErrand;
        var apiary=self.CityShuttleApiaryErrand,honey=self.CityShuttleApiaryWork;
        if(!controlled&&carry){
          player.carry=carry;
          if(carry==="parcel")player.parcel=true;
        }
        controls={...controls,delivery:{draw:delivery.draw,state:{step:interactions.step(delivery.ID),road:missionRoad}},
          waterRoom:water.view(interactions.step(water.ID),interactions.seconds(water.ID,mission.time)),
          iceyErrand:{draw:icey.draw,step:interactions.step(icey.ID),seconds:interactions.seconds(icey.ID,mission.time)},
          iceyShow:{state:show.view(interactions,mission.time),draw:self.CityShuttleIceyShow.draw,drawCard:show.drawCard},
          boardroomErrand:self.CityShuttleBoardroomErrand.view(interactions,mission.time),
          streetCareErrand:self.CityShuttleStreetCareErrand.view(interactions,mission.time),
          shiftStep:interactions.step(self.CityShuttleShift.ID),shiftMealSettled:mission.shiftMealSettled,
          stoneFish:self.CityShuttleIceyFish.view(interactions,mission.time),
          iceyResident:self.CityShuttleLife.ICEY_RESIDENT_ERRAND.view(interactions,mission.time),
          iceyPhoto:{...self.CityShuttleLife.ICEY_PHOTO_ERRAND.view(interactions,mission.time),exposing:message.photoShutter===true},
          iceyService:self.CityShuttleLife.ICEY_SERVICE_ERRAND.view(interactions,mission.time),
          iceyArrow:self.CityShuttleLife.ICEY_ARROW_ERRAND.view(interactions,mission.time),
          irrigation:self.CityShuttleLife.IRRIGATION_ERRAND.view(interactions,mission.time),
          geese:{...self.CityShuttleGeese.view(interactions,mission.time),player:controlled?null:player},
          apiaryWork:{state:apiary.view(interactions,mission.time),draw:honey.draw,carryHands:honey.carryHands,carryId:apiary.CARRY_ID},
          golfPlay:{...golf.world(now,golfView?.golfAction),draw:self.CityShuttleGolfPlay.draw},
          iceyDirection:iceyDirection};
      }
      const counterEye=walking&&!controlled&&!golfView&&!railLocked&&!player?.traversal?playerEye():null;
      const redMoon=life.moonBowls?.evening(clock.minutes,original&&message.cityLight==="auto");
      if(life.moonBowls?.atShop(counterEye)){
        life.moonBowls.hold(interactions.dialogueAt(counterEye,mission)?.targetId);
      }else life.moonBowls?.hold(null);
      life.tangxiDial?.tick(now,counterEye);
      life.dockRubbing?.tick(now,carry?null:counterEye);
      life.update(engine.world_time(),{ground:groundHeight,clear:clearSpace,roofed},state,controls);
      if(controlled&&["bus-ride","bus-drive"].includes(controlled.vehicle.kind)){
        // The same traffic update that positions the bus also moves its passenger.
        var synced=driving.frame(message.perspective==="first",0,0,0);
        if(synced){controlled=synced;state=synced.state;player=synced.player;}
      }
      var shot=original&&!controlled&&!golfView?activePhoto(controls?.iceyPhoto):null;
      var feed=original&&!shot&&!controlled?(tsunami?.feed()||swarm?.feed()||villa?.feed()):null;
      var observeResident=duelObserver(original&&!shot&&!feed&&!controlled&&player);
      var visitorPlayback=original?visitor?.playback():null;
      if(quayGame){
        const api=self.CityShuttleQuayGame,lot=self.CityShuttleQuayGameLot;
        const blocked=!original||!!(visitorPlayback||feed||shot||railLocked||controlled||golfView||
          interactions?.dialogueAt(playerEye(),mission));
        quayGame.update({p:blocked?null:courtFeet(),dt:elapsed,minutes:clock.minutes,
          busy:blocked,flags:onCrane?message.flags:0});
        if(quayGame.locked())state=api.camera(message.aspect);
        controls.quayGame=(b,audio,events)=>{
          events.push(api.marker());
          if(Math.hypot(eye[0]-lot.X,eye[2]-lot.Z)<96)
            self.CityShuttleQuayLive.draw(b,audio,quayGame.world(),eye,!!message.reducedMotion);
        };
      }
      var eye=visitorPlayback?.state||feed?.state||shot?.state||state;
      var climate=original?life.rain.weather(precipitation,eye):null;
      if(climate){
        var ash=volcano?.weatherAt(eye),windstorm=tornado?.weatherAt(eye),thunder=lightning?.exposure(eye);
        var covered=(climate.rain>0||climate.wetness>0||climate.snow>0||climate.snowCover>0||climate.hail>.001||climate.heat>.001||ash?.local>.001)&&
          (inCabin(controlled,message.perspective==="first")||roofed(...eye.slice(0,3)));
        var meteorDust=meteor?.dustAt(eye)||0;
        if(meteorDust>.008&&(covered||inCabin(controlled,message.perspective==="first")||roofed(...eye.slice(0,3))))meteorDust*=.21;
        climate={...climate,volcanicAsh:ash,windstorm:windstorm,lightning:thunder,meteorDust:meteorDust,label:thunder?.cloud>.44?"连雷暴":windstorm?.dust>.12?"龙卷风扬尘":ash?.local>.12?"落火山灰":
          self.CityShuttleWeather.label(climate.rain,climate.snow,climate.heat,climate.aurora,climate.hail,climate.hailWarning),exposure:covered?0:1};
        if(hail&&hailMarket){
          hail.update(elapsed,now,{...climate,reducedMotion:message.reducedMotion===true},eye,hailHooks,self.CityShuttleHailMarket.CATCHER);
          hailMarket.update(elapsed,now,climate,hail.latestImpacts());
        }
        if(climate.heat>.001){
          var floor=groundHeight(eye[0],eye[2],eye[1]-.18,36);
          if(Number.isFinite(floor))climate.ground=floor;
          if(!shot&&!controlled&&player&&eye[1]-floor<5){
            var head=player.y+engine.player_eye_height(),sun=lighting.sample("auto",clock.seconds).sun;
            var shaded=roofed(player.x,head,player.z);
            var sunlit=!shaded&&sun[1]>.18&&engine.static_camera_distance(player.x,head,player.z,
              player.x+sun[0]*125,head+sun[1]*125,player.z+sun[2]*125)>.985;
            climate.heatFeel=shaded?"檐下较凉":sunlit?"日头正晒":sun[1]>.18?"背阴处闷热":"露天闷热";
          }
        }
        controls.visibleWeather=climate;
        controls.roofed=roofed;
      }
      observedRain=climate?.rain||0;
      if(mission)mission.rainAtLane=observedRain;
      if(snowPlay&&climate){
        var walker=railLocked||shot||feed?null:snowFeet();
        var outside=walker&&(climate.snow||climate.snowCover)&&!roofed(walker.x,walker.y+1.62,walker.z);
        var snowClimate={...climate,exposure:outside?1:0};
        if(!walker)snowPlay.drop?.();
        snowControl={camera:state,climate:snowClimate};
        snowPlay.tick(elapsed,walker,state,snowClimate,snowHooks);
        controls.snowPlay=snowPlay;
        controls.snowFirstPerson=message.perspective==="first";
      }
      if(sandbox){
        var alerts={tsunami:tsunami?.notice(player),swarm:swarm?.notice(player),
          tornado:tornado?.notice(player),volcano:volcano?.notice(player),
          meteor:meteor?.notice(),lightning:lightning?.notice(player),visitor:visitor?.status()};
        sandbox.update(elapsed,{player,vehicle:controlled?.vehicle,eye,clock,weather:climate,people:life.people,
          ground:groundHeight,clear:clearSpace,worldTime:now,reducedMotion:!!message.reducedMotion,
          deferAmbient:life.weatherStudio?.shooting(player)||life.lanternWalk?.active(player)||life.moonBowls?.active(player)||life.backPage?.active(player)||life.trainPhotos?.active(player)||life.canalPrint?.active(player)||life.oilShare?.active(player),
          action:railLocked||onCrane?null:message.sandboxAction,phoneFamous:!!message.phoneFamous,
          blocked:!!(onCrane||railLocked||shot||feed||visitorPlayback||golfView||carry||player?.traversal||duelInvite||
            life.redRunner?.playing()&&!message.sandboxAction),
          disaster:self.CityShuttleSandbox.conflict(player,alerts)});
        controls.sandbox=sandbox;
      }
      if(railEvents){
        railReplaced=false;
        railEvents.tick(railElapsed,{
          player,vehicle:controlled?.vehicle,seat:inVehicle?.camera?.seat,reducedMotion:!!message.reducedMotion,
          blocked:!!(shot||feed||visitorPlayback||golfView||carry||player?.traversal||duelInvite)
        });
        if(railReplaced){
          // Both a successful return and the fountain exit update WASM now,
          // not on the next frame. Keep the camera, marker and player in sync.
          var afterRail=viewForPlayer(Array.from(bodyState()),message.perspective==="first",0,0,0,null);
          state=eye=afterRail.state;player=afterRail.player;
        }
        controls.railEncounter=railEvents.encounter();
        var cinematic=controls.railEncounter;
        var reveal=labView.view(cinematic,controlled?.vehicle,railEvents.snapshot(),railElapsed,message);
        if(cinematic?.stationId==="lab"&&cinematic.phase==="cab")
          controls.railEncounter={...cinematic,approach:controlled?.vehicle?.direction<0?-1:1};
        if(reveal){state=eye=reveal;player={...player,showBody:false};}
        if(cinematic?.phase==="dash"||cinematic?.phase==="fountain"){
          var railDash=cinematic.phase==="dash"?self.CityShuttleRailWorld.dash(cinematic):
            self.CityShuttleRailWorld.fountain?.(cinematic);
          if(railDash?.state?.length===8&&railDash.state.every(Number.isFinite)){
            if(cinematic.phase==="fountain"&&cinematic.progress>.745){
              // World returns to eye level. Restore the collision-tested boom
              // at the same rate, so third-person riders don't jump on exit.
              var blendBack=Math.min(1,(cinematic.progress-.745)/.255);
              blendBack=blendBack*blendBack*(3-2*blendBack);
              var origin=cinematic.origin;
              railDash.state[0]+=(state[0]-origin.x)*blendBack;
              railDash.state[1]+=(state[1]-origin.y-1.64)*blendBack;
              railDash.state[2]+=(state[2]-origin.z)*blendBack;
            }
            state=eye=railDash.state;
            player={...player,showBody:false};
          }else railDash=null;
        }
      }
      arenaPrompt=null;
      railLocked=railCameraPlaying();
      if(arenaShelf&&original&&!railLocked&&!shot&&!feed&&!visitorPlayback){
        controls.arenaShelf=arenaShelf;
        if(!duelInvite&&!controlled&&!golfView&&!player?.traversal&&!carry)
          arenaPrompt=arenaShelf.near(snowFeet(),playerEye(),canReach);
      }
      const cartLedger=cart?.takeLedger();
      let barberSnapshot=null;
      if(original&&interactions){
        const now=engine.world_time();
        controls.bridgeRadio=self.CityShuttleBridgeRadio.listen(interactions,eye,now,message.reducedMotion);
        const borrowed=self.CityShuttleDailyStreet.localDraw(interactions,eye,now,precipitation,message.reducedMotion);
        marketScale?.update({dt:elapsed,time:now,clock,weather:precipitation,
          player:shot||feed||visitorPlayback||railLocked?null:courtFeet(),busy:!!(shot||feed||visitorPlayback||railLocked)});
        const scales=marketScale?.draw(eye,message.reducedMotion);
        controls.dailyStreet=scales?(b,audio)=>{borrowed?.(b,audio);scales(b,audio);}:borrowed;
        const rowDraw=self.CityShuttleEastPort.draw(interactions,eye,now,message.reducedMotion);
        controls.nightStreet=nightStreet?.update({dt:elapsed,time:now,clock,rain:precipitation.rain,eye,
          aspect:message.aspect,reduced:!!message.reducedMotion,player:courtFeet(),busy:!!(shot||feed||visitorPlayback||railLocked)});
        var courtFrame=eastCourt?.view(now,shot||feed||visitorPlayback?null:courtFeet(),canReach);
        if(fishing){
          fishing.update({p:courtFeet(),dt:elapsed,minutes:clock.minutes,rain:precipitation.rain,
            busy:!!(shot||feed||visitorPlayback||railLocked)});
          controls.fishing=(b,audio)=>self.CityShuttleToxicFishingLot.draw(b,audio,fishing,eye,now,!!message.reducedMotion);
        }
        if(cart)controls.cartRace=(b,audio)=>self.CityShuttleCartCourse.draw(b,audio,cart,eye);
        if(barber){
          const p=courtFeet(),blocked=!!(shot||feed||visitorPlayback||railLocked);
          barber.update(p,elapsed,blocked);
          controls.barberLook=barber.look();
          if(barberShot){
            const request=barberShot;barberShot=null;
            const portrait=!blocked&&p&&barber.view()?.photo&&self.CityShuttleBarberLot.portrait(p,canReach);
            if(portrait){
              eye=portrait;
              barberSnapshot=request;controls.barberLook=request.look;
            }
          }
          controls.barber=(b,audio)=>self.CityShuttleBarberLot.draw(b,audio,barber,eye,now,!!message.reducedMotion,self.CityShuttleActors);
        }
        if(mart){
          const p=courtFeet(),blocked=!!(shot||feed||visitorPlayback||railLocked);
          mart.update(p,elapsed,blocked,clock.minutes);
          if(p&&!blocked&&mart.view()){
            const view=mart.world();
            controls.martApron=view.onDuty;
            controls.martGrip=self.CityShuttleLonglightMartLot.grip(view,!!message.reducedMotion);
          }
          controls.mart=(b,audio)=>self.CityShuttleLonglightMartLot.draw(b,audio,mart,eye,player,now,!!message.reducedMotion);
        }
        if(portRepair&&portCast){
          const blocked=!!(shot||feed||visitorPlayback||railLocked),p=blocked?null:courtFeet();
          portRepair.update({p,dt:elapsed,minutes:clock.minutes,rain:precipitation.rain,busy:blocked});
          if(Math.hypot(eye[0]-2753,eye[2]+1275)<142&&Math.abs(eye[1]-.36)<49){
            portCast.update(elapsed,now,portRepair.world().shift,p,{ground:groundHeight,clear:clearSpace});
            controls.portRepair=(b,audio)=>self.CityShuttlePortRepairLive.draw(b,audio,portRepair,portCast,eye,!!message.reducedMotion);
          }
        }
        if(sailLight&&sailCast){
          const blocked=!!(shot||feed||visitorPlayback||railLocked),p=blocked?null:courtFeet();
          sailLight.update({p,dt:elapsed,time:now,minutes:clock.minutes,rain:precipitation.rain,
            oldRepair:portRepair?.world().stamp===7,blocked});
          if(Math.hypot(eye[0]-2755,eye[2]+1399)<140&&Math.abs(eye[1]-.36)<37){
            sailCast.update(elapsed,sailLight.world(),p,{ground:groundHeight,clear:clearSpace});
            controls.sailLight=(b,audio)=>self.CityShuttleSailLightLive.draw(b,audio,sailLight,sailCast,eye,!!message.reducedMotion);
          }
        }
        if(vending){
          const p=courtFeet(),blocked=!!(shot||feed||visitorPlayback||railLocked||interactions?.dialogueAt(playerEye(),mission));
          const cue=vending.update(p,elapsed,precipitation.rain,blocked);
          const lot=self.CityShuttleVendingLot,drawPlayer=blocked||!p||!cue?.held?null:player;
          if(drawPlayer)controls.vendingGrip=cue.held;
          controls.vending=(b,audio)=>lot.draw(b,audio,vending,eye,now,!!message.reducedMotion,self.CityShuttleActors,drawPlayer);
        }
        if(driftTable&&driftCast){
          const busy=!!(shot||feed||visitorPlayback||railLocked),p=busy?null:courtFeet();
          driftTable.update({p,dt:elapsed,minutes:clock.minutes,rain:precipitation.rain,busy});
          if(Math.hypot(eye[0]-2803,eye[2]+1422)<121&&Math.abs(eye[1]-.36)<35){
            driftCast.update(elapsed,now,driftTable.snapshot().weather,p,{ground:groundHeight,clear:clearSpace});
            controls.driftTable=(b,audio)=>self.CityShuttleDriftTableLive.draw(b,audio,driftTable,driftCast,eye,!!message.reducedMotion);
          }
        }
        if(moon){
          const p=courtFeet(),api=self.CityShuttleMoonCaddie,at=api.N.tee;
          const nearMoon=p&&Math.hypot(p.x-at.x,p.z-at.z)<35,
            higher=driftTable?.view()?.at||sailLight?.view()?.at||vending?.view()?.at||
              nearMoon&&(golf?.hud(p,now,golfHooks)?.near||interactions.dialogueAt(playerEye(),mission)),
            blocked=!!(shot||feed||visitorPlayback||railLocked||higher);
          const cue=moon.update(p,elapsed,precipitation.rain,blocked),lot=self.CityShuttleMoonLot;
          if(cue?.held)controls.moonCarry=true;
          if(cue&&p&&Math.hypot(p.x-at.x,p.z-at.z)<1.05){
            const elapsed=moon.world().stroke;
            if(elapsed!=null||cue.phase==="aim")controls.moonStroke={elapsed:elapsed??-1.62,p:api.LAUNCH};
          }
          controls.moonCaddie=(b,audio)=>lot.draw(b,audio,moon,eye,now,!!message.reducedMotion,
            self.CityShuttleActors,blocked||!p?null:player,groundHeight);
        }
        if(shiftParking&&parkingCast){
          const climate={dt:elapsed,minutes:clock.minutes,rain:precipitation.rain};
          if(Math.hypot(eye[0]-2154,eye[2]+893)<100&&Math.abs(eye[1]-.36)<20){
            const blocked=!!(shot||feed||visitorPlayback||railLocked||interactions?.dialogueAt(playerEye(),mission)),
              p=blocked?null:courtFeet();
            parkingCast.update(elapsed,now,shiftParking.snapshot(),p,{ground:groundHeight,clear:clearSpace});
            shiftParking.update({...climate,p,crew:parkingCast.crew(),busy:blocked});
            controls.shiftParking=(b,audio)=>self.CityShuttleShiftParkingLive.draw(b,audio,shiftParking,parkingCast,eye,!!message.reducedMotion);
          }else shiftParking.update({...climate,busy:true});
        }
        if(shiftPhoto&&shiftCast){
          const climate={dt:elapsed,minutes:clock.minutes,rain:precipitation.rain};
          if(Math.hypot(eye[0]-2758,eye[2]+1657)<120&&Math.abs(eye[1]-.36)<20){
            const blocked=!!(shot||feed||visitorPlayback||railLocked||interactions?.dialogueAt(playerEye(),mission));
            const f=blocked?null:courtFeet(),p=f?{...f,speed:player?.speed||0}:null;
            shiftCast.update(elapsed,now,shiftPhoto.snapshot(),p,{ground:groundHeight,clear:clearSpace});
            shiftPhoto.update({...climate,p,busy:blocked,camera:state,aspect:message.aspect,perspective:message.perspective,
              subjects:shiftCast.subjects(),hoistY:self.CityShuttleTransit.portHoistY(life.time)});
            controls.shiftPhoto=(b,audio)=>self.CityShuttleShiftPhotoLive.draw(b,audio,shiftPhoto,shiftCast,eye,!!message.reducedMotion);
          }else shiftPhoto.update({...climate,busy:true});
        }
        if(paper){
          const p=courtFeet(),at=self.CityShuttlePaperDragon.FIELD,
            nearPaper=p&&Math.hypot(p.x-at.x,p.z-at.z)<35,
            higher=driftTable?.view()?.at||sailLight?.view()?.at||vending?.view()?.at||moon?.view()?.at||
              shiftPhoto?.peek()?.at||nearPaper&&(golf?.hud(p,now,golfHooks)?.near||interactions.dialogueAt(playerEye(),mission)),
            busy=!!(!p||shot||feed||visitorPlayback||railLocked||higher);
          const occupied=(from,to)=>life.peopleNear(to.x,to.z,to.y,1.06)||
            life.peopleNear((from.x+to.x)*.5,(from.z+to.z)*.5,to.y,.98);
          paper.update(p,elapsed,precipitation.rain,busy,occupied);
          controls.paperDragon=(b,audio)=>self.CityShuttlePaperLot.draw(b,audio,paper,eye,now,!!message.reducedMotion,
            self.CityShuttleActors,self.CityShuttleDogModels,groundHeight);
        }
        if(signMixup){
          const p=courtFeet(),at=self.CityShuttleSignMixup.FIELD,near=p&&Math.hypot(p.x-at.x,p.z-at.z)<34,
            higher=shiftParking?.peek()?.at||paper?.view()?.at||shiftPhoto?.peek()?.at||moon?.view()?.at||driftTable?.view()?.at||
              near&&(golf?.hud(p,now,golfHooks)?.near||interactions.dialogueAt(playerEye(),mission));
          signMixup.update(p,elapsed,precipitation.rain,!!(!p||shot||feed||visitorPlayback||railLocked||higher),near?life.signGuest():null);
          controls.signMixup=b=>self.CityShuttleSignMixupLot.geometry(b,signMixup,eye,now,!!message.reducedMotion,
            self.CityShuttleActors,groundHeight);
        }
        if(parkGym){
          const lot=self.CityShuttleParkGymLot;
          const point=!controlled&&snowFeet(),near=point&&lot.nearby(point,14);
          const busy=!!(shot||feed||visitorPlayback||railLocked||duelInvite||
            near&&interactions?.dialogueAt(playerEye(),mission));
          parkGym.update(point?{...point,crouched:engine.player_crouched()===1,crouch:player?.crouch||0,speed:player?.speed||0}:null,elapsed,busy);
          if(!busy&&near)controls.gym={coat:parkGym.wear(),board:parkGym.board(),exercise:parkGym.pose(),lot};
          if(Math.hypot(eye[0]-lot.X,eye[2]-lot.Z)<70&&Math.abs(eye[1]-lot.F)<14)
            controls.gymDraw=(b,audio)=>lot.draw(b,audio,eye,parkGym.world(),self.CityShuttleActors,!!message.reducedMotion);
        }
        if(message.soupOrder&&!soup){
          soup=self.CityShuttleSoup.create({people:life.people,anchors:life.activityAnchors,reach:canReach,roofed,
            absent:actor=>tornado?.motion(actor.id)||lightning?.reaction(actor)?.holding});
        }
        if(message.soupOrder||soup?.pending()){
          const occupied=!!(controlled||golfView||carry||player?.traversal||controls.meteorTool||
              controls.martGrip||controls.vendingGrip||controls.moonCarry||controls.gym?.exercise||
              snowControl?.climate?.snowCover&&snowPlay?.view(walker,snowControl.climate,state)?.held),
            blocked=!!(shot||feed||visitorPlayback||railLocked||duelInvite||interactions.dialogueAt(playerEye(),mission));
          soup.update({order:message.soupOrder,action:message.soupAction,p:occupied?null:player,
            eye:playerEye(),dt:elapsed,time:now,rain:precipitation.rain,busy:blocked,occupied});
          soup.rig(controls,blocked||occupied?null:player,eye,now,!!message.reducedMotion);
        }
        const courtDraw=eastCourt?.draw(eye,now,message.reducedMotion);
        controls.eastPort=courtDraw?(b,audio)=>{rowDraw?.(b,audio);courtDraw(b,audio);}:rowDraw;
      }
      const streetState=sandbox?.snapshot(),runner=life.redRunner;
      if(runner){
        // Keep crouch live. Most other walk-up activities use courtFeet(),
        // which would invalidate the low beat as soon as the player took it.
        const busy=runner.near(player)&&!!(shot||feed||visitorPlayback||railLocked||controlled||golfView||
          onCrane||cartIn||duelInvite||arenaPrompt||streetState?.active||streetState?.wanted||
          self.CityShuttleSandbox.conflict(player,alerts)||controls.meteorTool||message.soupOrder||
          interactions.dialogueAt(playerEye(),mission)||interactions.nearby(playerEye(),mission)||
          driving.nearby(player));
        runner.update(player,elapsed,busy);
      }
      if(life.weatherStudio||life.lanternWalk||life.moonBowls||life.backPage||life.trainPhotos||life.canalPrint||life.oilShare){
        const free=counterEye&&!carry&&!shot&&!feed&&!visitorPlayback&&!onCrane&&!cartIn&&!duelInvite&&!arenaPrompt&&
          !streetState?.active&&!streetState?.wanted;
        life.weatherStudio?.update(free?player:null,elapsed,precipitation);
        const onWalk=free&&!message.soupOrder&&!controls.meteorTool&&!self.CityShuttleSandbox.conflict(player,alerts);
        const photos=life.trainPhotos;
        if(photos?.begin(eye,onWalk&&photos.active(player)&&!interactions.dialogueAt(counterEye,mission)?player:null,elapsed))
          controls.trainPhotos=photos;
        life.oilShare?.update(onWalk&&life.oilShare.active(player)&&
          !interactions.dialogueAt(counterEye,mission)?player:null,elapsed,canReach,onWalk);
        life.canalPrint?.update(onWalk&&life.canalPrint.active(player)&&
          !interactions.dialogueAt(counterEye,mission)?player:null,elapsed,precipitation.rain,roofed);
        life.backPage?.update(onWalk&&life.backPage.active(player)&&
          !interactions.dialogueAt(counterEye,mission)?player:null,elapsed);
        life.moonBowls?.update(onWalk&&life.moonBowls.active(player)&&
          !interactions.dialogueAt(counterEye,mission)?player:null,elapsed);
        life.lanternWalk?.update(onWalk&&life.lanternWalk.active(player)&&
          !interactions.dialogueAt(counterEye,mission)?player:null,elapsed);
      }
      const actor=barberSnapshot&&player?{...player,showBody:true,bodyYaw:0,crouch:0,mode:"wait",speed:0}:player;
      var live=life.frame(eye,groundHeight,message.aspect,original,shot||feed||visitorPlayback||railDash?null:actor,controls,observeResident);
      uploadGeometry(live.packed,true);
      var audio=feed?live.audio.map(function(source){return {...source,gain:source.gain*.56};}):live.audio;
      var frame={type:"frame",state:visitorPlayback?.state||feed?.state||state,serial:message.serial,life:live.metrics,audio:audio,time:live.time,clock:clock,events:live.events};
      if(streetState)frame.sandbox=streetState;
      if(redMoon)frame.redMoon=redMoon;
      if(life.trainPhotos){
        frame.events.push(life.trainPhotos.marker());
        if(life.trainPhotos.hint())frame.photoCue=life.trainPhotos.hint();
        const stamp=life.trainPhotos.drain();
        if(stamp)frame.trainAlbum=stamp;
      }
      if(life.oilShare?.hint())frame.oilHint=life.oilShare.hint();
      const oilLedger=life.oilShare?.drain();
      if(oilLedger)frame.oilLedger=oilLedger;
      if(life.canalPrint?.hint())frame.canalHint=life.canalPrint.hint();
      const canalLedger=life.canalPrint?.drain();
      if(canalLedger)frame.canalLedger=canalLedger;
      if(life.backPage?.hint())frame.pressHint=life.backPage.hint();
      const pressLedger=life.backPage?.drain();
      if(pressLedger)frame.pressLedger=pressLedger;
      if(life.moonBowls?.hint())frame.bowlHint=life.moonBowls.hint();
      const bowlLedger=life.moonBowls?.drain();
      if(bowlLedger)frame.bowlLedger=bowlLedger;
      if(life.lanternWalk?.hint())frame.lanternHint=life.lanternWalk.hint();
      const lanternLedger=life.lanternWalk?.drain();
      if(lanternLedger)frame.lanternLedger=lanternLedger;
      if(life.weatherStudio?.hint())frame.studioHint=life.weatherStudio.hint();
      const studioLedger=life.weatherStudio?.drain();
      if(studioLedger)frame.studioLedger=studioLedger;
      if(runner?.view())frame.redRunner=runner.view();
      const runnerLedger=runner?.drain();
      if(runnerLedger)frame.runnerLedger=runnerLedger;
      if(original&&meteor){frame.meteor=alerts?.meteor||meteor.notice();frame.mining=meteor.status();}
      if(original&&volcano)frame.volcano=alerts?.volcano||volcano.notice(player);
      if(original&&tornado)frame.tornado=alerts?.tornado||tornado.notice(player);
      if(original&&lightning)frame.lightning=alerts?.lightning||lightning.notice(player);
      if(original&&swarm)frame.swarm=alerts?.swarm||swarm.notice(player);
      if(original&&plant)frame.plant=mission?.plant||null;
      if(original&&villa)frame.villa=villa.notice(player);
      if(original&&visitor){
        frame.visitor=visitor.status();
        if(visitorPlayback)frame.visitorPlayback={label:visitorPlayback.label,progress:visitorPlayback.progress};
      }
      if(original&&tsunami)frame.tsunami=alerts?.tsunami||tsunami.notice(player);
      if(feed)frame.tsunamiFeed={index:feed.index,total:feed.total,name:feed.name,kind:feed.kind,guidance:feed.guidance};
      if(climate){
        frame.weather=climate;
        if(climate.rain>.001)frame.audio.unshift({id:"city-weather-rain",kind:"rain",x:state[0],y:state[1],z:state[2],
          gain:climate.rain*(climate.exposure?.84:.28),pitch:climate.exposure?1:.71,radius:36});
        if(climate.hail>.025)frame.audio.unshift({id:"city-weather-hail",kind:"hail-bed",x:eye[0],y:eye[1],z:eye[2],
          gain:climate.hail*(climate.exposure?.53:.38),pitch:climate.exposure?1:.83,muffle:climate.exposure?0:.78,radius:49});
        if(climate.snow>.19)frame.audio.unshift({id:"city-weather-snow",kind:"wind",x:state[0],y:state[1],z:state[2],
          gain:climate.snow*(climate.exposure?.32:.074),pitch:.82,radius:6});
        if(snowControl)frame.snow=snowPlay.view(walker,snowControl.climate,snowControl.camera);
      }
      if(railEvents){
        frame.railEvent=railEvents.snapshot();
        if(reveal)frame.railEvent={...frame.railEvent,phase:"sighting",exitLabel:"跳过",prompt:""};
        var nightLedger=railEvents.takeLedger();
        if(nightLedger)frame.railLedger=nightLedger;
        var nightBed=railEvents.bed(eye);
        if(nightBed)frame.audio.unshift(nightBed);
        var eventSound=railEvents.sound(eye);
        if(eventSound)frame.audio.unshift(eventSound);
      }
      if(arenaPrompt)frame.parcel=arenaPrompt;
      if(shot)frame.photo={...shot,exposing:controls.iceyPhoto.exposing};
      if(player)frame.player=player;
      if(barberSnapshot){frame.state=eye;frame.barberPhoto=barberSnapshot;}
      if(interactions){
        frame.interaction=interactions.snapshot(railLocked||controlled||golfView||feed||visitorPlayback||player?.traversal?null:playerEye(),mission);
        if(!railLocked&&!controlled&&original&&self.CityShuttleDuelStage)frame.duelNear=duelContacts()[0]||null;
        var exhibit=original&&!controlled&&player&&self.CityShuttleIceyExhibit.status(player);
        frame.exhibit=exhibit||null;
        if(exhibit?.id!==exhibitZone){
          exhibitZone=exhibit?.id;
          if(exhibit)frame.audio.unshift({id:"exhibit-narrator",kind:"browse-bell",x:exhibit.x,y:exhibit.y+1,z:exhibit.z,
            gain:.42,pitch:exhibit.id==="icey-exhibit-after"?.83:1.15,radius:22,oneShot:true,event:++exhibitChime});
        }
      }
      if(driving){
        frame.vehicle=controlled?.vehicle||null;
        frame.vehicleNearby=railLocked||controlled||golfView||player?.carry||player?.traversal?null:driving.nearby(player);
        if(!controlled&&!railLocked){
          frame.ferryStatus=driving.status(player);frame.busStatus=driving.busStatus(player);
          frame.railStatus=driving.railStatus(player);frame.planeStatus=driving.planeStatus(player);
        }
      }
      if(golf){
        var golfPlayer=railLocked||controlled||player?.carry||player?.traversal||player?.crouched?null:feet();
        frame.golf=golf.hud(golfPlayer,now,golfHooks);
      }
      if(courtFrame)frame.eastCourt=courtFrame;
      if(nightStreet?.view())frame.nightStreet=nightStreet.view();
      if(marketScale?.view())frame.marketScale=marketScale.view();
      if(portRepair?.view())frame.portRepair=portRepair.view();
      const craneCue=quayGame?.view();
      if(craneCue)frame.quayGame=craneCue;
      if(sailLight?.view())frame.sailLight=sailLight.view();
      if(driftTable?.view())frame.driftTable=driftTable.view();
      if(shiftPhoto?.peek())frame.shiftPhoto=shiftPhoto.peek();
      if(original&&shiftParking?.peek())frame.shiftParking=shiftParking.peek();
      const shiftExposure=shiftPhoto?.takeCapture();
      if(shiftExposure)frame.shiftPhotoCapture=shiftExposure;
      if(fishing?.view())frame.fishing=fishing.view();
      if(mart?.view())frame.mart=mart.view();
      if(soup?.view())frame.soup=soup.view();
      if(barber?.view())frame.barber=barber.view();
      const cartView=cart?.view(courtFeet(),!!(shot||feed||visitorPlayback||railLocked));
      if(cartView)frame.cartRace=cartView;
      if(cartLedger)frame.cartLedger=cartLedger;
      const shopRegulars=walking&&life.activityAnchors.takeRegulars();
      if(shopRegulars)frame.shopRegulars=shopRegulars;
      const tape=life.tangxiDial?.takeLedger();
      if(tape)frame.tangxiTape=tape;
      const imprint=life.dockRubbing?.takeLedger();
      if(imprint)frame.dockRubbing=imprint;
      if(vending?.view())frame.vending=vending.view();
      if(moon?.view())frame.moonCaddie=moon.view();
      if(paper?.view())frame.paperDragon=paper.view();
      if(signMixup?.view())frame.signMixup=signMixup.view();
      if(parkGym?.view())frame.parkGym=parkGym.view();
      const gymLedger=parkGym?.drain();
      if(gymLedger)frame.gymLedger=gymLedger;
      var ledger=nightStreet?.drain();
      if(ledger)frame.nightLedger=ledger;
      var transfer=[live.packed.buffer];
      frame.view="original";frame.geometry=live.packed;frame.people=live.people;
      if(originalScene){
        frame.scene=originalScene;transfer.push(originalScene.buffer);originalScene=null;
        if(originalPaint){frame.paintRuns=originalPaint;originalPaint=null;}
      }
      frame.elapsed=performance.now()-start;
      self.postMessage(frame,transfer);
    } catch(error) {self.postMessage({type:"error",message:error.message});}
  } else if(message.type==="snow-action"&&snowPlay&&snowControl&&!duel){
    var walker=snowFeet();
    if(walker)snowPlay.action(message.action,walker,snowControl.camera,snowControl.climate,snowHooks);
  } else if(message.type==="tsunami-feed"&&!duel){
    var viewer=tsunami?.feed()?tsunami:swarm?.feed()?swarm:villa?.feed()?villa:null;
    if(message.action==="close")viewer?.closeCamera();
    else if(message.action==="next"||message.action==="previous")viewer?.selectCamera?.(message.action==="next"?1:-1);
    self.postMessage({type:"tsunami-feed",action:message.action});
  } else if(message.type==="photo-result"&&interactions){
    var shot=activePhoto(self.CityShuttleLife.ICEY_PHOTO_ERRAND.view(interactions,engine.world_time()));
    if(!shot||shot.id!==message.id||shot.run!==message.run)return;
    photoReceipt={id:shot.id,run:shot.run,ready:message.ready===true,failed:message.ready!==true};
    interactions.tick(missionContext(driving?.current()));
  } else if(message.type === "reset" && engine) {
    if(duel)return;
    duelInvite=null;
    if(!resetPosition(message.spawn))self.postMessage({type:"spawn-blocked"});
    else {
      snowPlay?.drop?.();
      snowControl=null;
      meteor?.clearStroke();
      meteor?.arm(message.spawn.id);
      tsunami?.closeCamera();
      swarm?.closeCamera();
      swarm?.arm(message.spawn);
      plant?.arm(message.spawn);
      villa?.closeCamera();
      villa?.arm(message.spawn);
      tsunami?.arm(message.spawn);
      volcano?.arm(message.spawn);
      tornado?.arm(message.spawn);
      lightning?.arm(message.spawn);
      hail?.reset();
      driving?.reset();
      sandbox?.reset();
      railEvents?.reset();
      labView=walking?self.CityShuttleRailWorld.labArrival():null;
      golf?.resetView(engine.world_time(),message.spawn);
      interactions?.dismiss(playerEye());
    }
  } else if(message.type==="rail-event"&&railEvents&&!duel&&!duelInvite){
    if(!labView?.skip(message))railEvents.submit(message);
  } else if(message.type==="arena-collect"&&arenaShelf){
    // Verify both the last visible prompt and current feet. A map pin is never a pickup.
    var receipt=null;
    if(arenaPrompt&&arenaPrompt.id===message.id&&message.rest===arenaPrompt.rest&&!duel&&!duelInvite&&
      !visitor?.playback()&&!tsunami?.feed()&&!swarm?.feed()&&!villa?.feed()){
      receipt=arenaShelf.collect(message,snowFeet(),playerEye(),canReach);
    }
    arenaPrompt=null;
    self.postMessage({type:"arena-receipt",receipt:receipt});
  } else if(message.type==="duel"&&walking&&interactions){
    if(message.action==="leave"&&duel){
      if(visitorDuel)visitor.finishDuel(duel.snapshot().phase);
      else if(duel.snapshot().phase==="loss")life.waitingRoom?.offer();
      duel=null;duelInvite=null;visitorDuel=false;
      self.postMessage({type:"duel",action:"leave"});
    }else if(message.action==="talk"&&!duel){
      var contacts=duelContacts(),invited=message.id?contacts.find(function(person){return person.id===message.id;}):contacts[0];
      if(invited){
        if(life.redRunner?.playing())life.redRunner.reset(14);
        duelInvite=invited;
        self.postMessage({type:"duel",action:"talk",invite:invited,contacts:contacts.map(function(person){
          return {id:person.id,name:person.name,distance:person.distance};
        })});
      }else if(duelInvite){duelInvite=null;self.postMessage({type:"duel",action:"unavailable"});}
    }else if(message.action==="cancel")duelInvite=null;
    else if(message.action==="start"&&!duel&&duelInvite){
      var rival=duelContacts().find(function(person){return person.id===duelInvite.id;});
      duelInvite=null;
      if(!rival){self.postMessage({type:"duel",action:"unavailable"});return;}
      visitorDuel=false;
      arenaPrompt=null;
      duel=self.CityShuttleDuel.create({...rival,...arenaShelf.equip(message.relic,message.express)});
      duelYaw=0;duelOrbit=0;duelNumber++;
      interactions.dismiss();
      self.postMessage({type:"duel",action:"start"});
    }
  } else if(message.type==="red-runner"&&life?.redRunner&&!duel&&!duelInvite&&!quayGame?.locked()){
    const p=courtFeet();
    if(p&&life.redRunner.near(p)&&!arenaPrompt&&!driving.nearby(p)&&!duelContacts().length){
      const m=missionContext(null);
      if(!interactions.dialogueAt(playerEye(),m)&&!interactions.nearby(playerEye(),m))
        life.redRunner.join(message.serial,{...p,speed:bodyState()[6]});
    }
  } else if(message.type==="shift-photo"&&shiftPhoto&&!duel&&!interactions?.dialogueAt(playerEye(),missionContext(null))){
    if(shiftPhoto.action(message,courtFeet())){
      interactions?.dismiss();
      const proof=shiftPhoto.takeLedger();
      if(proof){
        self.postMessage({type:"shift-photo-ledger",ledger:proof});
        const s=shiftPhoto.snapshot();
        if(s.printed[s.mode]?.print==="pocket")self.postMessage({type:"shift-photo-preview",ticket:s.clip?.ticket});
      }
    }
  } else if(message.type==="shift-parking"&&shiftParking&&!duel&&!interactions?.dialogueAt(playerEye(),missionContext(null))){
    if(shiftParking.action(message,courtFeet())){
      interactions?.dismiss();
      const ledger=shiftParking.takeLedger();
      if(ledger)self.postMessage({type:"shift-parking-ledger",ledger});
    }
  } else if(message.type==="shift-photo-result"&&shiftPhoto){
    shiftPhoto.receipt(message.ticket,message.ready,message.thumb);
  } else if(message.type==="drift-table"&&driftTable&&!duel){
    if(driftTable.action(message,courtFeet()))interactions?.dismiss();
  } else if(message.type==="sail-light"&&sailLight&&!duel){
    if(sailLight.action(message,courtFeet()))interactions?.dismiss();
  } else if(message.type==="quay-game"&&quayGame&&!duel){
    if(quayGame.action(message,courtFeet()))interactions?.dismiss();
  } else if(message.type==="port-repair"&&portRepair&&!duel){
    if(portRepair.action(message,courtFeet()))interactions?.dismiss();
  } else if(message.type==="street-scale"&&marketScale&&!duel){
    if(marketScale.action(message,courtFeet()))interactions?.dismiss();
  } else if(message.type==="night-street"&&nightStreet&&!duel){
    const receipt=nightStreet.act(message,courtFeet());
    if(Number.isFinite(receipt?.minute))
      clockOffset=self.CityShuttleLighting.secondsAtMinute(receipt.minute)-engine.world_time();
    if(receipt?.ledger)self.postMessage({type:"night-ledger",ledger:receipt.ledger});
  } else if(message.type==="flower-vending"&&vending&&!duel&&!interactions?.dialogueAt(playerEye(),missionContext(null))){
    if(vending.act(message,courtFeet())){
      const ledger=vending.takeLedger();
      if(ledger)self.postMessage({type:"vending-ledger",ledger});
    }
  } else if(message.type==="shallow-moon"&&moon&&!duel){
    const p=courtFeet(),now=engine.world_time();
    if(p&&!driftTable?.view()?.at&&!interactions?.dialogueAt(playerEye(),missionContext(null))&&!golf?.hud(p,now,golfHooks)?.near&&moon.act(message,p)){
      const ledger=moon.takeLedger();
      if(ledger)self.postMessage({type:"moon-ledger",ledger});
    }
  } else if(message.type==="sign-mixup"&&signMixup&&!duel){
    const p=courtFeet();
    if(p&&!shiftParking?.peek()?.at&&!paper?.view()?.at&&!shiftPhoto?.peek()?.at&&!moon?.view()?.at&&!driftTable?.view()?.at&&
      !interactions?.dialogueAt(playerEye(),missionContext(null))&&signMixup.act(message,p)){
      const ledger=signMixup.takeLedger();
      if(ledger)self.postMessage({type:"sign-mixup-ledger",ledger});
    }
  } else if(message.type==="paper-dragon"&&paper&&!duel){
    const p=courtFeet();
    if(p&&!driftTable?.view()?.at&&!sailLight?.view()?.at&&!vending?.view()?.at&&!moon?.view()?.at&&!shiftPhoto?.peek()?.at&&
      !interactions?.dialogueAt(playerEye(),missionContext(null))&&paper.act(message,p)){
      const ledger=paper.takeLedger();
      if(ledger)self.postMessage({type:"paper-ledger",ledger});
    }
  } else if(message.type==="toxic-fishing"&&fishing&&!duel){
    if(fishing.act(message,courtFeet())){
      const ledger=fishing.takeLedger();
      if(ledger)self.postMessage({type:"fish-ledger",ledger});
    }
  } else if(message.type==="qing-cart"&&cart&&!duel){
    if(cart.act(message,courtFeet(),!!driving?.current()))interactions?.dismiss(playerEye());
  } else if(message.type==="shiqu-barber"&&barber&&!duel){
    if(message.key==="photo"){
      if(!barberShot)barberShot=barber.takePhoto(message,courtFeet());
    }else if(barber.act(message,courtFeet())){
      const ledger=barber.takeLedger();
      if(ledger)self.postMessage({type:"barber-ledger",ledger});
    }
  } else if(message.type==="longlight-mart"&&mart&&!duel){
    if(mart.act(message,courtFeet())){
      const ledger=mart.takeLedger(),request=mart.takePurchase();
      if(ledger)self.postMessage({type:"mart-ledger",ledger});
      if(request)self.postMessage({type:"mart-purchase",request});
    }
  } else if(message.type==="mart-checkout-result"&&mart){
    const supply=mart.checkoutResult(message);
    if(supply)self.postMessage({type:"mart-supply",supply});
  } else if(message.type==="park-gym"&&parkGym&&!duel&&!duelInvite&&!railCameraPlaying()&&
    !tsunami?.feed()&&!swarm?.feed()&&!villa?.feed()&&!visitor?.playback()&&
    !interactions?.dialogueAt(playerEye(),missionContext(null))){
    const p=snowFeet();
    if(p&&parkGym.act(message,{...p,crouched:engine.player_crouched()===1,crouch:avatar.crouch})){
      const ledger=parkGym.drain();
      if(ledger)self.postMessage({type:"gym-ledger",ledger});
    }
  } else if(message.type==="east-court"&&eastCourt&&!duel){
    if(message.kind==="cancel")eastCourt.cancel();
    else eastCourt.action(message,engine.world_time(),courtFeet(),canReach);
  } else if(message.type==="golf"&&golf&&!duel){
    var golfFeet=!driving?.current()&&!traversalState()&&!carriedLoad()&&engine.player_crouched()!==1?feet():null;
    var golfChanged=golf.action(message.action,message.id,golfFeet,engine.world_time(),golfHooks);
    if(golfChanged&&message.action==="activate"){interactions.dismiss();duelInvite=null;}
    self.postMessage({type:"golf",changed:golfChanged,action:message.action});
  } else if(message.type==="rail"&&driving&&!duel&&!golf?.locked()){
    var changed=driving.railAction(message.action);
    self.postMessage({type:"rail",changed:changed,action:message.action});
  } else if(message.type==="vehicle"&&driving&&!duel&&!golf?.locked()){
    var changed=message.action==="leave"?driving.leave():
      message.action==="board"&&!carriedLoad()&&!traversalState()&&driving.board(message.id,feet());
    if(changed)interactions.dismiss();
    self.postMessage({type:"vehicle",changed:changed,action:message.action});
  } else if(message.type==="interaction"&&interactions&&!duel&&!visitor?.playback()&&!swarm?.feed()&&!villa?.feed()){
    var vehicle=driving?.current(),eye=vehicle||traversalState()||golf?.locked()?null:playerEye(),context=missionContext(vehicle),result=null;
    var swarmApi=self.CityShuttleSwarm,plantApi=self.CityShuttle701,homeApi=self.CityShuttleVilla;
    if(message.action==="track")result=interactions.track(message.id,eye,context);
    else if(!eye)return;
    else if(message.action==="open"){
      if(meteor&&message.targetId===self.CityShuttleMeteor.WORK&&
        interactions.nearby(eye,context)?.id===message.targetId&&meteor.useStation())
        result=interactions.dismiss(eye,context);
      else {
        result=interactions.interact(eye,message.targetId,context);
        var direct=result?.dialogue?.targetId,plantAction=plantApi.DIRECT[direct];
        var action=plantAction||swarmApi.DIRECT[direct];
        if(direct===self.CityShuttleFabric.ELM_MENU.id){
          life.elmMenu.flip(eye,context.time);
          result=interactions.dismiss(eye,context);
        }else if(life.tangxiDial?.press(direct,eye,context.time)||life.dockRubbing?.press(direct,eye,context.time)||
          life.riverChime?.play(direct,context.time)){
          result=interactions.dismiss(eye,context);
        }else if(action){
          var taskId=plantAction?plantApi.ID:swarmApi.ID,station=plantAction?plant:swarm;
          var before=interactions.step(taskId);
          result=interactions.respond(action,eye,context);
          if(result&&interactions.step(taskId)!==before)station.perform(action);
          result=interactions.snapshot(eye,missionContext(vehicle));
        }else if(villa&&homeApi.DIRECT[direct]){
          villa.operate(homeApi.DIRECT[direct],feet(),vehicle);
          result=interactions.dismiss(eye,missionContext(vehicle));
        }
      }
    }
    else if(message.action==="dismiss")result=interactions.dismiss(eye,context);
    else if(message.action==="choose"){
      var reliefStep=interactions.step(swarmApi.ID),plantStep=interactions.step(plantApi.ID);
      var homeTalk=message.choice.startsWith("villa-")?interactions.snapshot(eye,context).dialogue?.targetId:null;
      var morningChoice=message.choice.startsWith("river-dawn-")&&
        interactions.dialogueAt(eye,context)?.targetId===self.CityShuttleRiverMorning.ID;
      const oilTarget=message.choice.startsWith("five-cups-")&&interactions.dialogueAt(eye,context)?.targetId;
      const canalTarget=message.choice.startsWith("canal-letter-")&&interactions.dialogueAt(eye,context)?.targetId;
      const pressTarget=message.choice.startsWith("back-page-")&&interactions.dialogueAt(eye,context)?.targetId;
      const bowlTarget=message.choice.startsWith("moon-bowls-")&&interactions.dialogueAt(eye,context)?.targetId;
      const lanternTarget=message.choice.startsWith("lantern-walk-")&&interactions.dialogueAt(eye,context)?.targetId;
      const studioTarget=message.choice.startsWith("wx-six-")&&interactions.dialogueAt(eye,context)?.targetId;
      const hallTarget=message.choice.startsWith("wind-fare-")&&interactions.dialogueAt(eye,context)?.targetId;
      result=interactions.respond(message.choice,eye,context);
      // Reuse the original sight and choice checks, including dismissal
      // on departure. The client never supplies a stage or a receipt.
      if(result&&oilTarget&&life.oilShare?.choose(oilTarget,message.choice)){
        result=interactions.snapshot(eye,context);
        self.postMessage({type:"oil-ledger",receipt:life.oilShare.drain()});
      }
      if(result&&canalTarget&&life.canalPrint?.choose(canalTarget,message.choice)){
        result=interactions.snapshot(eye,context);
        self.postMessage({type:"canal-ledger",receipt:life.canalPrint.drain()});
      }
      if(result&&pressTarget&&life.backPage?.choose(pressTarget,message.choice)){
        result=interactions.snapshot(eye,context);
        self.postMessage({type:"press-ledger",receipt:life.backPage.drain()});
      }
      if(result&&bowlTarget&&life.moonBowls?.choose(bowlTarget,message.choice,context.rainAtLane)){
        result=interactions.snapshot(eye,context);
        const receipt=life.moonBowls.drain();
        if(receipt)self.postMessage({type:"bowl-ledger",receipt});
      }
      if(result&&lanternTarget&&life.lanternWalk?.choose(lanternTarget,message.choice)){
        result=interactions.snapshot(eye,context);
        self.postMessage({type:"lantern-ledger",receipt:life.lanternWalk.drain()});
      }
      if(result&&studioTarget&&life.weatherStudio?.choose(studioTarget,message.choice)){
        result=interactions.snapshot(eye,context);
        self.postMessage({type:"studio-ledger",receipt:life.weatherStudio.drain()});
      }
      if(result&&hallTarget&&life.waitingRoom?.choose(hallTarget,message.choice,context.time)){
        result=interactions.snapshot(eye,context);
        const receipt=life.waitingRoom.takeLedger();
        if(receipt)self.postMessage({type:"waiting-room-ledger",receipt});
      }
      if(result&&morningChoice)life.riverMorning?.choose(message.choice,context);
      if(result&&homeTalk===homeApi.DEVICE.bedroom&&(message.choice==="villa-dawn"||message.choice==="villa-dusk")){
        clockOffset=self.CityShuttleLighting.secondsAtMinute(message.choice==="villa-dawn"?370:1115)-engine.world_time();
      }
      if(result&&homeTalk===homeApi.DEVICE.console&&villa.operate(message.choice,feet(),vehicle)&&message.choice==="villa-fly"){
        self.postMessage({type:"tsunami-feed",action:"open",interaction:interactions.dismiss(eye,missionContext(vehicle))});return;
      }
      if(result&&interactions.step(swarmApi.ID)!==reliefStep){
        swarm.perform(message.choice);
        result=interactions.snapshot(eye,missionContext(vehicle));
      }
      if(result&&interactions.step(plantApi.ID)!==plantStep){
        plant.perform(message.choice);
        result=interactions.snapshot(eye,missionContext(vehicle));
      }
      if(result?.dialogue?.targetId===swarmApi.MONITOR&&message.choice==="swarm-watch"&&swarm.openCamera()){
        self.postMessage({type:"tsunami-feed",action:"open",interaction:interactions.dismiss(eye,context)});return;
      }
      var meteorApi=self.CityShuttleMeteor;
      if(meteor&&result?.dialogue?.targetId===meteorApi.GUARD&&message.choice==="meteor-permit"){
        meteor.permit();context=missionContext(vehicle);
        result=interactions.snapshot(eye,context);
      }else if(meteor&&result?.dialogue?.targetId===meteorApi.HANDOFF&&message.choice==="meteor-finish"&&meteor.finish())
        result=interactions.dismiss(eye,missionContext(vehicle));
      if(tsunami&&result?.dialogue?.targetId===self.CityShuttleTsunami.CONSOLE&&message.choice==="tsunami-feed"&&tsunami.openCamera()){
        result=interactions.dismiss(eye,context);
        self.postMessage({type:"tsunami-feed",action:"open",interaction:result});return;
      }
      if(tornado&&result?.dialogue&&message.choice==="tornado-file")tornado.deliver();
      if(lightning&&result?.dialogue&&message.choice==="lightning-backup")lightning.switchBackup();
      if(visitor&&result?.dialogue){
        var visiting=visitor.choose(message.choice);
        if(visiting==="duel"){
          visitorDuel=true;
          arenaPrompt=null;
          duel=self.CityShuttleDuel.create({...arenaShelf.equip(message.relic,false),profile:"visitor",id:"night-visitor-witness",name:"第九号观察员",
            appearance:{scale:1.09,width:.88}});
          duelYaw=0;duelOrbit=0;duelNumber++;duelInvite=null;
          interactions.dismiss(playerEye());
          self.postMessage({type:"duel",action:"start"});return;
        }
        if(visiting==="finale")result=interactions.dismiss(playerEye(),missionContext(vehicle));
        else if(visiting==="continue")result=interactions.snapshot(playerEye(),missionContext(vehicle));
      }
      var direction=self.CityShuttleIceyErrand.DISPLAY_CHOICES[message.choice];
      if(result?.dialogue&&direction)iceyDirection=direction;
    }
    self.postMessage({type:"interaction",action:message.action,state:result||interactions.snapshot(eye,context)});
  }
};
