const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const Shop=require("../js/city-shuttle-shop");
const Gate=require("../js/city-shuttle-west-gate");
const Scene=require("../js/city-shuttle-scene");
const City=require("../js/city-shuttle-city");
const pos=(x,z)=>({x:Gate.X+x,z:Gate.Z+z,y:.425});
const till=pos(0,7.2),snack=pos(-1.37,6),soda=pos(1.4,6);

test("shop checks the current shelf, balance, door and replenishment cap",()=>{
  const wallet={cash:5,health:86},shop=Shop.create(wallet);
  for(const p of [null,Gate.site,{...soda,y:4},{...soda,carry:"parcel"},{...soda,crouched:true},snack]){
    assert.equal(shop.act(p,1,"soda"),false);
  }
  assert.equal(shop.act(soda,2,"soda"),true);
  assert.deepEqual(wallet,{cash:0,health:100});
  assert.ok(shop.sound()?.oneShot);
  assert.equal(shop.sound(),null);
  wallet.health=90;
  assert.equal(shop.act(snack,3,"snack"),false);
  assert.match(shop.view(snack,3).message,/余额不足/);
  assert.equal(shop.view(null,7),null);
});

test("orders need the right physical shelf and a return after the customer walks in",()=>{
  const wallet={cash:6,health:70},shop=Shop.create(wallet);
  assert.ok(shop.act(till,0,"start"));
  assert.equal(shop.act(soda,1,"soda"),false);
  assert.ok(shop.act(snack,2,"snack"));
  assert.equal(shop.act(till,2.9,"scan"),false);
  assert.equal(shop.act(snack,3.2,"scan"),false);
  assert.ok(shop.act(till,4,"scan"));
  assert.equal(shop.act(till,4,"scan"),false);
  assert.ok(shop.act(soda,9,"soda"));
  assert.ok(shop.act(till,19,"scan"));
  assert.ok(shop.act(snack,20,"snack"));
  assert.ok(shop.act(till,23,"scan"));
  assert.equal(wallet.cash,6+36+6);
  assert.equal(shop.view(till,23).active,false);
  assert.equal(shop.act(till,24,"scan"),false);
  assert.ok(shop.act(till,29,"start"));
  shop.update(Gate.site,30);
  assert.equal(shop.view(till,31).active,false);
  assert.equal(wallet.cash,48);
});

test("the mapped shop is carved into the street parcel and admits the actual player",async()=>{
  const root=path.join(__dirname,"..");
  const file=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
  const {instance:{exports:e}}=await WebAssembly.instantiate(fs.readFileSync(path.join(root,file)));
  assert.ok(City.MAP.landmarks.includes(Gate.site));
  assert.ok(Scene.PLAYER_SPAWNS.includes(Gate.site));
  const scene=Scene.build();
  const pointer=e.scene_buffer(scene.objects.length);
  new Float32Array(e.memory.buffer,pointer,scene.packed.length).set(scene.packed);
  assert.equal(e.scene_commit(scene.objects.length),scene.objects.length);
  const shop=scene.sites.find(o=>o.id==="metro/"+Gate.site.id);
  const pieces=scene.objects.slice(shop.start,shop.start+shop.count);
  for(const part of ["screen","soda-banner-print","snack-banner-print","grill-top","globe-1-2-silk"]){
    assert.ok(pieces.some(o=>o.id===shop.id+"/"+part),part);
  }
  assert.equal(e.reset_player(Gate.site.x,Gate.site.y,Gate.site.z,Gate.site.yaw,0),1);
  const position=()=>new Float32Array(e.memory.buffer,e.state_ptr(),8);
  const shopSession=Shop.create({health:90,cash:10});
  function walk(flags,frames){
    for(let i=0;i<frames;i++)e.player_tick(1/60,flags,0,0);
    const [x,y,z]=position();
    return shopSession.view({x,y,z},0)?.action?.id;
  }
  walk(1,83);
  assert.equal(walk(4,42),"soda");
  assert.equal(walk(8,80),"snack");
  walk(4,39);
  assert.equal(walk(1,48),"start");
  walk(1,35);
  assert.ok(position()[2]<Gate.Z+7.8,"the solid counter stops the player");
  walk(2,151);
  assert.ok(position()[2]<Gate.Z+3.1,"the doorway is traversable both ways");
});