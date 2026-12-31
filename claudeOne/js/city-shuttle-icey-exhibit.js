/* Original public art on the science district promenade. Game titles are exhibit labels. */
(function (root, factory) {
  var node=typeof module==="object"&&module.exports;
  var api = factory(node?require("./city-shuttle-icey-neighborhood"):root.CityShuttleIceyNeighborhood,
    node?require("./city-shuttle-icey-arts"):root.CityShuttleIceyArts,
    node?require("./city-shuttle-icey-monument"):root.CityShuttleIceyMonument,
    node?require("./city-shuttle-icey-show"):root.CityShuttleIceyShow,
    node?require("./city-shuttle-icey-fish-sites"):root.CityShuttleIceyFishSites,
    node?require("./city-shuttle-icey-resident-sites"):root.CityShuttleIceyResidentSites,
    node?require("./city-shuttle-icey-photo-sites"):root.CityShuttleIceyPhotoSites,
    node?require("./city-shuttle-icey-service-lanes"):root.CityShuttleIceyServiceLanes,
    node?require("./city-shuttle-icey-arrow-market"):root.CityShuttleIceyArrowMarket,
    node?require("./city-shuttle-streets"):root.CityShuttleStreets);
  if (node) module.exports = api;
  if (root) root.CityShuttleIceyExhibit = api;
})(typeof window !== "undefined" ? window : globalThis, function (Neighborhood,Arts,Monument,Show,Fish,Residents,Photo,Services,ArrowMarket,Streets) {
  "use strict";

  var ID = "icey-exhibit", X = -571, Z = -1027, DECK = .427, SIDEWALK = .41;
  var BLUE = [.24,.65,.99], WHITE = [.85,.92,1], PALE = [.64,.77,.94];
  var INK = [.037,.067,.12], STEEL = [.18,.28,.46], SLATE = [.12,.22,.37];
  var TILE = {material:24,wx:.89,wy:.91}, METAL = {material:21};
  var GLASS = {material:16,solid:false}, LIT = {material:6,emission:1.65,parameter:2.2,solid:false};

  function p(x,y,z) { return Object.freeze([X+x,y,Z+z]); }
  function route(id, width, points) { return Object.freeze({id:ID+"-"+id,type:"walk",width:width,points:Object.freeze(points)}); }
  function zone(id, x, z, radius, label) { return Object.freeze({id:id,x:X+x,y:DECK,z:Z+z,radius:radius,label:label}); }
  function entry(id,name,x,z){
    return Object.freeze({id:id,name:name,x:x,y:DECK,z:z,...Monument.entranceView(x,z,Arts.PLAZA)});
  }
  var SPAWN=entry(ID,"艾希主题展街 · 旁白入口",X,Z-10.5);
  var SPAWNS=Object.freeze([SPAWN,entry(Arts.PLAZA.id,"艾希城 · "+Arts.PLAZA.name,Arts.PLAZA.x,-1038.2),
    entry(Arts.SOCIAL_PLAZA.id,"艾希城 · "+Arts.SOCIAL_PLAZA.name,-390.7,-1038.2),
    Object.freeze({...Residents.SPAWN,...Monument.entranceView(Residents.SPAWN.x,Residents.SPAWN.z,Arts.PLAZA)}),Photo.SPAWN,
    Object.freeze({...ArrowMarket.SPAWN,...Monument.entranceView(ArrowMarket.SPAWN.x,ArrowMarket.SPAWN.z,Arts.PLAZA)})]);
  var STORE_SPAWN=Object.freeze({...Fish.SPAWN,...Monument.entranceView(Fish.SPAWN.x,Fish.SPAWN.z,Arts.PLAZA)});
  var DISTRICT = Object.freeze({id:ID,name:"艾希城 · 展街",bounds:Object.freeze([X-46.6,X+46.6,Z-12.1,Z+3.69])});
  var DISTRICTS = Object.freeze([DISTRICT,
    Object.freeze({id:Arts.SOCIAL_PLAZA.id,name:"艾希城 · 街演广场",bounds:Arts.SOCIAL_PLAZA.bounds}),
    Object.freeze({id:"icey-arts",name:"艾希城 · 艺术馆",bounds:Arts.BOUNDS}),
    Object.freeze({id:"icey-market-arcade",name:"艾希城 · 返程骑楼",bounds:Neighborhood.BOUNDS}),ArrowMarket.DISTRICT,Residents.DISTRICT,Services.DISTRICT]);

  function contains(x,z,margin){
    margin=margin||0;
    return DISTRICTS.some(function(area){
      var [west,east,north,south]=area.bounds;
      return x>=west-margin&&x<=east+margin&&z>=north-margin&&z<=south+margin;
    });
  }
  var JUNCTION = p(0,DECK,0), EARLY = p(37.5,DECK,0), AFTER = p(-37.5,DECK,0);
  var ROUTES = Object.freeze([
    route("entry",3.8,[p(0,SIDEWALK,-12.45),p(0,DECK,-10.5),JUNCTION]),
    route("follow",5.0,[JUNCTION,EARLY,p(42.2,DECK,0)]),
    route("detour",5.0,[JUNCTION,AFTER,p(-42.2,DECK,0)]),
    route("east-connection",2.9,[EARLY,p(37.5,DECK,-10.5),p(37.5,SIDEWALK,-12.45)]),
    route("west-connection",2.9,[AFTER,p(-37.5,DECK,-10.5),p(-37.5,SIDEWALK,-12.45)])
  ]);
  var ZONES = Object.freeze([
    zone("icey-arrow",0,-.8,4.5,"旁白：跟着蓝色箭头。它今天第一天上班，别让它失望。"),
    zone("icey-exhibit-original",37.5,0,5.1,"《艾希》展站 · 旁白：路线正确。三块路牌因此拿到了全勤奖。"),
    zone("icey-exhibit-after",-37.5,0,5.1,"《艾希：续》展站 · 旁白：你又没听。系统已给你盖章：合格的不合格访客。")
  ]);

  function status(player) {
    if (!player || Math.abs(player.y-DECK) > .85) return null;
    return ZONES.find(function(area) { return Math.hypot(player.x-area.x,player.z-area.z) <= area.radius; }) || null;
  }
  function rail(b,id,a,c,z,tint) {
    b.part(id+"-seat",(a+c)/2,DECK+.56,z,c-a,.92,.11,tint,METAL);
    b.part(id+"-cap",(a+c)/2,DECK+1.01,z,c-a,.087,.132,PALE,METAL);
    for (var x=a+.26,index=0; x<c; x+=5.12,index++) {
      b.part(id+"-frame-"+index,x,DECK+.48,z,.15,.96,.21,STEEL,METAL);
      b.part(id+"-drain-"+index,x+.82,DECK+.013,z*.895,.72,.020,.16,INK,{material:24,wx:.07,wy:.13,solid:false});
    }
  }
  function bridge(b,id,x,width) {
    b.part(id+"-deck",x,.14,-7.36,width,.574,9.36,[.21,.31,.49],TILE);
    for (var side of [-1,1]) {
      var edge = x+side*(width/2-.10);
      b.part(id+"-edge-"+side,edge,DECK+.53,-7.38,.11,.94,8.48,STEEL,METAL);
      b.part(id+"-cap-"+side,edge,DECK+1.012,-7.38,.16,.075,8.57,PALE,METAL);
    }
    for (var mark=0; mark<5; mark++) {
      b.part(id+"-threshold-"+mark,x,DECK+.014,-10.74+mark*.24,width-.42,.024,.044,PALE,{material:21,solid:false});
    }
  }
  function arrow(b,id,x,y,z,color,long) {
    var length = long?1.42:.62, height = long?.63:.28, style={...LIT,emission:1.25};
    b.beam(id+"-stem",[x-length,y,z],[x+length,y,z],long?.09:.047,color,style);
    b.beam(id+"-upper",[x+length-height,y+height,z],[x+length,y,z],long?.09:.047,color,style);
    b.beam(id+"-lower",[x+length-height,y-height,z],[x+length,y,z],long?.09:.047,color,style);
  }
  function entrance(b) {
    b.part("shared-portal-roof",0,3.88,-7.20,5.05,.18,3.90,INK,METAL);
    for (var side of [-1,1]) {
      b.part("shared-portal-column-"+side,side*2.20,2.092,-7.24,.18,3.33,.22,STEEL,METAL);
      b.part("shared-portal-foot-"+side,side*2.20,DECK+.127,-7.24,.41,.255,.48,INK,TILE);
      b.part("shared-portal-lamp-"+side,side*2.02,3.72,-7.23,.092,.072,3.2,PALE,LIT);
    }
    b.part("shared-portal-billboard",0,3.16,-9.03,4.69,.86,.18,INK,METAL);
    b.text("shared-portal-title","ICEY EXHIBITS",0,3.18,-9.24,PALE,.31,{yaw:Math.PI});
    b.part("directory-body",0,1.91,2.70,6.42,2.92,.29,INK,METAL);
    b.part("directory-shade",0,3.38,2.60,6.56,.172,.58,STEEL,METAL);
    b.part("directory-accent",0,.902,2.517,6.19,.034,.022,BLUE,LIT);
    b.text("directory-copy","FOLLOW",-.65,2.37,2.45,PALE,.304,{yaw:Math.PI});
    arrow(b,"directory-arrow",.18,1.59,2.49,BLUE,true);
    b.text("directory-caption","01  /  02",0,1.00,2.44,PALE,.147,{yaw:Math.PI});
  }
  function projection(b,x) {
    // The east installation directs an illuminated line through suspended instruments.
    b.part("optical-back",x+4.37,2.69,0,.23,4.54,6.50,INK,METAL);
    b.part("optical-canopy",x+1.47,4.89,0,6.34,.24,6.70,STEEL,METAL);
    for (var side of [-1,1]) {
      var z=side*2.95;
      b.part("optical-side-"+side,x+(side<0?2.21:.96),2.66,z,side<0?4.03:6.38,4.47,.18,INK,METAL);
      b.part("optical-window-"+side,x+(side<0?1.63:-1.12),2.33,z-side*.11,2.13,1.87,.054,BLUE,GLASS);
      b.beam("optical-rim-"+side,[x-1.58,4.6,z-side*.22],[x+4.50,4.6,z-side*.22],.072,BLUE,LIT);
      b.part("optical-base-"+side,x+2.46,.526,z-side*.68,1.68,.19,.93,INK,TILE);
      b.loft("prism-"+side,[{y:.65,points:[[x+2.15,z-1.4],[x+3.52,z-.82],[x+2.01,z-.31]]},
        {y:2.08,points:[[x+2.78,z-1.17],[x+3.05,z-.83],[x+2.69,z-.47]]}],BLUE,{material:16,solid:false});
    }
    b.part("optical-display",x+4.20,2.64,0,.115,2.8,4.86,SLATE,METAL);
    b.text("optical-title","ICEY",x+4.02,3.63,0,PALE,.631,{yaw:-Math.PI/2});
    b.text("optical-label","PROJECTION 01",x+4.01,2.68,0,BLUE,.264,{yaw:-Math.PI/2});
    for (var i=0;i<7;i++){
      b.part("optical-signal-"+i,x+4.135,1.72,(i-3)*.57,.042,.18+i*.062,.052,BLUE,LIT);
    }
  }
  function archive(b,x) {
    // The west installation files arrows pointed towards their own paperwork.
    b.part("archive-cabinet",x-4.67,1.95,0,.69,3.06,6.15,INK,METAL);
    b.part("archive-canopy",x-1.93,4.44,0,6.64,.24,6.68,SLATE,{material:22,wx:.12,wy:.19});
    b.part("archive-topline",x-1.92,4.36,0,.055,.13,5.98,WHITE,LIT);
    for (var side of [-1,1]) {
      var z=side*3.04;
      b.part("archive-foot-"+side,x-.49,.68,z,.67,.51,.42,STEEL,TILE);
      b.beam("archive-angle-"+side,[x-.52,.82,z],[x+1.16,4.38,z],.16,SLATE,METAL);
      b.part("archive-pinboard-"+side,x-2.26,1.86,z,.72,2.68,.33,SLATE,METAL);
      for (var n=0;n<3;n++) {
        b.part("archive-memo-"+side+"-"+n,x-2.19,1.16+n*.451,z-side*.179,.19,.228,.028,PALE,
          {material:21,yaw:side*(.088+n*.12),solid:false});
      }
    }
    for (var i=0;i<8;i++) {
      var rackZ=(i-3.5)*.696;
      for (var j=0;j<3;j++) {
        var open = (i+2*j)%5===1?.17:.015, y=1.02+j*.647;
        b.part("drawer-"+i+"-"+j,x-4.26+open,y,rackZ,.14,.518,.582,i%2?SLATE:STEEL,METAL);
        b.part("drawer-handle-"+i+"-"+j,x-4.16+open,y+.011,rackZ,.08,.064,.267,WHITE,METAL);
      }
    }
    b.text("archive-title","AFTER ICEY",x-4.10,3.55,0,PALE,.412,{yaw:Math.PI/2});
    b.text("archive-label","UNFILED 02",x-4.04,3.03,0,WHITE,.243,{yaw:Math.PI/2});
    arrow(b,"archive-self-arrow",x-2.64,1.35,2.31,WHITE,false);
  }
  function authorArcade(b,visit) {
    // The repair screen and ticket lamp are mission targets. Keep their
    // entire counters and the guide stand, including non-solid inserts.
    return Streets.blockRelief(b,"icey-market-arcade",Neighborhood.author,visit,
      label=>/^(repair|ticket|lectern)-/.test(label));
  }
  function authorGalleries(b,visit) {
    return Streets.blockRelief(b,Arts.PLAZA.id,Arts.author,visit);
  }
  function author(b) {
    b.site(ID,DISTRICT.name,X,Z,"蓝黑色架空步道把科创横街接到两处互动展站，蓝色箭头与白边档案柜指向两种旁白。",function(b) {
      b.part("gallery-foundation",0,.145,0,93.2,.564,7.24,[.23,.31,.44],TILE);
      bridge(b,"central-link",0,4.45);
      bridge(b,"east-link",37.5,3.42);
      bridge(b,"west-link",-37.5,3.42);
      rail(b,"north-west-rail",-46.5,-39.25,-3.56,STEEL);
      rail(b,"west-rail",-35.75,-2.24,-3.56,STEEL);
      rail(b,"east-rail",2.24,35.75,-3.56,STEEL);
      rail(b,"north-east-rail",39.25,46.5,-3.56,STEEL);
      var railStart=-46.5, opening=1.75;
      for(var link of Neighborhood.GALLERY_LINKS){
        var center=link-X;
        rail(b,"back-rail-"+link,railStart,center-opening,3.56,STEEL);
        railStart=center+opening;
      }
      rail(b,"back-rail-east",railStart,46.5,3.56,STEEL);
      for (var [side,tint] of [[-1,WHITE],[1,BLUE]]) {
        for (var i=0;i<7;i++) {
          var x=side*(4.05+i*4.86);
          b.part("walk-strip-"+side+"-"+i,x,DECK+.019,.79,3.68,.028,.063,tint,LIT);
          b.part("walk-tile-"+side+"-"+i,x,DECK+.010,-.57,2.88,.013,.14,STEEL,{material:24,solid:false});
        }
      }
      for (var x of [6.9,16.9,26.9]) arrow(b,"guide-beacon-"+x,x,1.043,3.36,BLUE,false);
      b.part("west-worktop",-19.06,1.015,2.80,2.30,.12,.63,SLATE,TILE);
      b.part("west-worktop-base",-19.06,.716,2.8,1.38,.58,.48,STEEL,METAL);
      b.text("west-ticket","NO ARROW",-19.06,1.72,2.63,WHITE,.215,{yaw:Math.PI});
      entrance(b);
      projection(b,39.5);
      archive(b,-39.5);
      b.light("arrow-wash",18,3.3,1.70,BLUE,13,{emission:.62});
      b.light("drawer-wash",-39.1,3.0,.83,WHITE,11,{emission:.63});
    },{kind:"exhibit",bounds:DISTRICT.bounds});
    authorArcade(b);
    Fish.author(b);
    authorGalleries(b);
    Show.author(b);
    Monument.author(b,Arts.PLAZA);
    Monument.streetWall(b,Neighborhood.BOUNDS[0],Arts.BOUNDS[1]);
    Residents.author(b);
    Photo.author(b);
    Services.author(b);
    ArrowMarket.author(b);
  }
  return Object.freeze({SPAWN:SPAWN,SPAWNS:SPAWNS,STORE_SPAWN:STORE_SPAWN,DISTRICT:DISTRICT,DISTRICTS:DISTRICTS,
    ROUTES:ROUTES,MAP_ROUTES:Object.freeze(ROUTES.concat(Neighborhood.ROUTES,Arts.ROUTES,Residents.MAP_ROUTES,Services.MAP_ROUTES,ArrowMarket.WALKS)),RESIDENT_MARKS:Object.freeze(Residents.MARKS.concat(Services.MARKS,ArrowMarket.MARKS)),PHOTO_MARK:{...Photo.STAND,name:"返程照相亭"},ZONES:ZONES,
    author:author,authorArcade:authorArcade,authorGalleries:authorGalleries,status:status,contains:contains,drawArt:Arts.draw});
});
