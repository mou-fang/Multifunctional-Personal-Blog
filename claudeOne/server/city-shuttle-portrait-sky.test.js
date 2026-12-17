"use strict";
const fs=require("node:fs"),vm=require("node:vm"),test=require("node:test"),assert=require("node:assert/strict");
test("play-state meteor notices cannot masquerade as trailer sky coordinates",()=>{
  const exposed={CityShuttleBlockBuildings:{WINDOW_FINISH_STEP:1024},CityShuttleFabric:{SIGNS:[]},CityShuttleLighting:{PAVEMENT_HEIGHTS:[0.27,0.43],ROAD_CONE:[.7,.9]}};
  const window=new Proxy(exposed,{get:(obj,key)=>obj[key]??{}});vm.runInNewContext(fs.readFileSync(require.resolve("../js/city-shuttle-original.js"),"utf8"),{window});
  const {skyMeteor}=window.CityShuttleOriginal;
  const sky={opacity:.72,head:[1,2,3],tail:[4,5,6]},notice={id:"test-fall",phase:"repair",opacity:.4,target:{x:1,y:2,z:3}};
  assert.equal(skyMeteor(sky),sky);
  for(const item of [notice,{...sky,head:undefined},{...sky,tail:[2,1]},{...sky,tail:[1,2,NaN]},{...sky,opacity:0},{...sky,opacity:Infinity},null])
    assert.equal(skyMeteor(item),null);
});

test("production sky upload receives the real world notice and the real trailer meteor without confusing them",()=>{
  const original=fs.readFileSync(require.resolve("../js/city-shuttle-original.js"),"utf8");
  const globals={CityShuttleBlockBuildings:{WINDOW_FINISH_STEP:1024},CityShuttleFabric:{SIGNS:[]},
    CityShuttleLighting:{PAVEMENT_HEIGHTS:[.27,.43],ROAD_CONE:[.7,.9]}};
  const window=new Proxy(globals,{get:(obj,key)=>obj[key]??{}});
  vm.runInNewContext(original,{window});
  const {skyMeteor}=window.CityShuttleOriginal;
  const Meteor=require("../js/city-shuttle-meteor"),sites=require("../js/city-shuttle-meteor-sites");
  const incident=Meteor.create(()=>.51);
  incident.arm(sites.SITES[0].spawn.id);incident.update(.11,7.02,null,null,{},false);
  const notice=incident.notice();
  assert.equal(notice.phase,"fall");assert.equal(notice.head,undefined);
  const cue=require("../js/city-shuttle-trailer-timeline").sample(36.2).meteor;
  assert.ok(cue?.opacity>0);
  const a=original.indexOf("      function drawSky(frame,cam,light,weather){");
  const z=original.indexOf("      function draw(frame,width,height,period){",a+1);
  assert.ok(a>=0&&z>a);
  const uploads=[],prop=new Proxy({}, {get:(_obj,k)=>k}),none=()=>void 0;
  const gl=new Proxy({
    uniform1f:(name,value)=>uploads.push([name,value]),
    uniform3fv:(name,value)=>uploads.push([name,Array.from(value)])
  },{get:(obj,k)=>obj[k]??none});
  const args={skyMeteor,gl,s:prop,skyProgram:{},skyTexture:{},skyReady:true,nightGamma:1,
    strikeUniforms:none,AuroraSites:{POLE:[0,0]},motion:{matches:false}};
  const text=original.slice(a,z),make=t=>vm.runInNewContext(t+";drawSky;",args);
  const cam={eye:[13,4,-21],view:[],lens:[1,1]},light={sun:[0,1,0],moon:[0,-1,0],weights:[1,0,0,0]};
  assert.throws(()=>make(text.replace("skyMeteor(frame.meteor)","frame.meteor"))({meteor:notice},cam,light,{}),/reading 'map'/);
  uploads.length=0;make(text)({meteor:notice},cam,light,{});
  assert.deepEqual(uploads.filter(a=>a[0].startsWith("trailerMeteor")),[["trailerMeteorOpacity",0]]);
  uploads.length=0;make(text)({meteor:cue},cam,light,{});
  assert.deepEqual(uploads.filter(a=>a[0].startsWith("trailerMeteor")),[
    ["trailerMeteorOpacity",cue.opacity],
    ["trailerMeteorHead",cue.head.map((x,i)=>x-cam.eye[i])],
    ["trailerMeteorTail",cue.tail.map((x,i)=>x-cam.eye[i])]
  ]);
});
