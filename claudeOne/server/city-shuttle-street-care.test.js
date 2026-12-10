const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const Scene=require("../js/city-shuttle-scene"),Life=require("../js/city-shuttle-life");
const Sites=require("../js/city-shuttle-street-care-sites");
const Errand=require("../js/city-shuttle-street-care-errand");
const root=path.resolve(__dirname,".."),scene=Scene.build();
const asset=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
let e;

test.before(async()=>{
  e=(await WebAssembly.instantiate(fs.readFileSync(path.join(root,asset)))).instance.exports;
  const ptr=e.scene_buffer(scene.objects.length);
  new Float32Array(e.memory.buffer,ptr,scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length),scene.objects.length);
});

const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
const view=(spawn)=>[spawn.x,spawn.y,spawn.z,spawn.yaw,spawn.pitch];
const named=(frame,suffix)=>frame.objects.find(o=>o.id.endsWith(suffix))?.values.slice(0,3);
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));

function boxesOverlap(a,b){
  if(Math.abs(a[1]-b[1])>=a[4]+b[4]-.003)return false;
  const axes=box=>[[Math.cos(box[6]),-Math.sin(box[6])],[Math.sin(box[6]),Math.cos(box[6])]];
  const dot=([x,z],[u,v])=>x*u+z*v;
  const span=(box,[width,depth],axis)=>box[3]*Math.abs(dot(width,axis))+box[5]*Math.abs(dot(depth,axis));
  const left=axes(a),right=axes(b),delta=[a[0]-b[0],a[2]-b[2]];
  return [...left,...right].every(axis=>Math.abs(dot(delta,axis))<span(a,left,axis)+span(b,right,axis)-.003);
}

test("market, maintained old workshops and garden have distinct finishes without changing walkable support",()=>{
  const profiles=new Map();
  for(const site of scene.sites.filter(s=>s.surfaceCondition)){
    const slabs=scene.objects.slice(site.start,site.start+site.count)
      .filter(o=>o.values[16]===0&&(o.values[10]===24||o.values[10]===2)&&o.values[18]>=70);
    if(!slabs.length)continue;
    const condition=Sites.CONDITIONS[site.surfaceCondition];
    for(const o of slabs){
      assert.equal(o.values[18],70+condition.age);
      assert.equal(o.values[22],condition.upkeep);
      assert.equal(o.values[17],1);
    }
    profiles.set(site.surfaceCondition,condition);
  }
  assert.equal(profiles.size,3);
  assert.ok(profiles.get("workshop").age>.70);
  assert.ok(profiles.get("workshop").upkeep>profiles.get("market").upkeep);
  assert.ok(profiles.get("garden").age<.25);
  for(const s of Sites.SPAWNS)assert.ok(hooks.clear(s.x,s.y,s.z,.8),s.id);
});

test("street care moves the same sacks and card through physical rounds while residents can keep walking",()=>{
  const w=new Life.World(),care=w.streetCare,market=view(Sites.SPAWNS[0]),garden=[1012,2.2,1660.32,.22,-.12];
  const serviceArea=p=>p.pose.x<-929&&p.pose.x>-951&&p.pose.z>1805&&p.pose.z<1842||
    p.pose.x>997&&p.pose.x<1046&&p.pose.z>1644&&p.pose.z<1671;
  w.people=w.people.filter(serviceArea);w.routes=[];w.vehicles=[];
  w.update(0,hooks,market);
  const from=Sites.BAGS.map(b=>named(w.frame(market,hooks.ground,1.78,false),"/"+b.id+"/body"));
  const snapped=new Set(),resumed=new Set(),lifted=new Set();
  let yielded=false,caught=false,flight=false;
  for(let i=1;i<=850;i++){
    const time=i/10,old=[care.market.pose,care.garden.pose];
    w.update(time,hooks,i%2?market:garden);
    for(const [j,body] of [care.market.pose,care.garden.pose].entries()){
      assert.ok(Math.abs(body.y-hooks.ground(body.x,body.z,body.y+.65))<.02);
      assert.ok(Math.hypot(body.x-old[j].x,body.z-old[j].z)<.13,"equipment remains on its moving path");
    }
    yielded||=care.market.phase==="waiting"||care.garden.phase==="waiting";
    if(care.lift>1.23&&!lifted.has(care.collected)){
      const actor=Sites.BAGS[care.collected],f=w.frame(market,hooks.ground,1.78,false);
      const sack=named(f,"/"+actor.id+"/body");
      assert.ok(sack[1]>from[care.collected][1]+.23,"the carried bag leaves the pavement");
      assert.ok(f.audio.some(a=>a.kind==="paper-rustle"&&a.event===care.collected));
      lifted.add(care.collected);
    }
    if(!flight&&care.cardMove&&care.cardStage===2){
      const f=w.frame(view(Sites.SPAWNS[1]),hooks.ground,1.78,false);
      const p=named(f,"/reservation-card/card-stock");
      assert.ok(p&&p[1]>.36,"the drawn card is detached from its holder");
      flight=true;
    }
    if(!caught&&care.cardStage===4){
      const ascii=w.frame(garden,hooks.ground,1.78,false),raw=w.frame(garden,hooks.ground,1.78,true);
      assert.deepEqual(ascii.events,raw.events);
      const card="/reservation-card/card-stock",robot="/terrace-scrubber/front-rubber-seal";
      const [x,y,z]=named(ascii,card);
      assert.ok(distance([x,y-.14,z],named(ascii,robot))<.09);
      assert.deepEqual(named(ascii,card),named(raw,card));
      assert.ok(ascii.audio.some(a=>a.kind==="sweeper"));
      caught=true;
    }
    for(const p of w.people){
      if(p.photoStamp==="terrace-reservation-card")snapped.add(p.id);
      if(snapped.has(p.id)&&p.photoTime===0&&p.movingSpeed>.2)resumed.add(p.id);
    }
    if(care.garden.phase==="docked"&&care.market.phase==="stored")break;
  }
  assert.equal(care.market.phase,"stored");assert.equal(care.collected,2);
  assert.equal(care.garden.phase,"docked");assert.equal(care.leaves,3);
  assert.equal(lifted.size,2);
  assert.ok(yielded&&caught&&flight&&snapped.size>=1&&resumed.size>=1);
  const shed=[-937.85,2.18,1834.80,-1.72,-.12];
  const stored=w.frame(shed,hooks.ground,1.78,false);
  for(const spec of Sites.BAGS)assert.ok(distance(named(stored,"/"+spec.id+"/body"),named(stored,"/refuse-cart/tray"))<.45);
  w.update(w.time,hooks,market);
  assert.deepEqual(w.frame(market,hooks.ground,1.78,true).events,stored.events);
  const sorted=w.frame(shed,hooks.ground,1.78,true,undefined,{streetCareErrand:{phase:"done",elapsed:2}});
  const cart=sorted.objects.filter(o=>o.id.includes("/refuse-cart/")&&o.values[16]===0);
  const shelf=sorted.objects.filter(o=>o.id.includes("/"+Errand.SHELF.id+"/")&&o.values[17]===1);
  const bundle=sorted.objects.find(o=>o.id.endsWith("/"+Errand.PICKUP.id+"/bundle-core"));
  assert.ok(cart.length>4&&shelf.length===6&&bundle,"parked cart, shelf and stored bundle are all drawn");
  for(const a of cart)for(const b of [...shelf,bundle])
    assert.equal(boxesOverlap(a.values,b.values),false,a.id+" overlaps "+b.id);
});
