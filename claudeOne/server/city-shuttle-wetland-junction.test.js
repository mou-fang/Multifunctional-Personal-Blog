'use strict';
const {test,before}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const Scene=require('../js/city-shuttle-scene');
const City=require('../js/city-shuttle-city'),Streets=require('../js/city-shuttle-streets');
const Life=require('../js/city-shuttle-life'),Atlas=require('../js/city-shuttle-atlas');
const RoadDrive=require('../js/city-shuttle-road-drive');
const Visitor=require('../js/city-shuttle-visitor-sites'),Wetland=require('../js/city-shuttle-wetland-walk-sites');

let engine,scene;
before(async()=>{
  const root=path.resolve(__dirname,'..');
  const wasm=fs.readFileSync(path.join(root,'js/city-shuttle-engine-url.js'),'utf8').match(/"([^"]+\.wasm)"/)[1];
  ({instance:{exports:engine}}=await WebAssembly.instantiate(fs.readFileSync(path.join(root,wasm))));
  scene=Scene.build();
  const ptr=engine.scene_buffer(scene.objects.length);
  assert.ok(ptr);
  new Float32Array(engine.memory.buffer,ptr,scene.packed.length).set(scene.packed);
  assert.equal(engine.scene_commit(scene.objects.length),scene.objects.length);
});

const ground=(x,z,y,d=2)=>engine.floor_height(x,z,y,d);
const surface=(x,z,y,d=2)=>engine.floor_material(x,z,y,d);
const clear=(x,y,z,r)=>engine.static_space_clear(x,y,z,r)===1;
const near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);

test('the real surfaced merge preserves existing roads, both map directions and the visitor approach',()=>{
  const registry=new Atlas.WorldMetadataRegistry(),from={x:2525,y:.08,z:2200},to={x:2560,y:.08,z:2170};
  assert.equal(City.ROADS,Streets.ROADS);
  registry.setRoads('city',City.ROADS);
  for(const [a,b,first,next,turn] of [
    [from,to,'湿地社区路','东岸社区东路','左转'],[to,from,'东岸社区东路','湿地社区路','右转']
  ]){
    const route=registry.graph('drive').route(a,b);
    assert.deepEqual(route.points,[{x:a.x,z:a.z},{x:2560,z:2200},{x:b.x,z:b.z}]);
    assert.equal(route.length,65);
    assert.equal(route.first,first);
    assert.equal(route.turn.next,next);
    assert.equal(route.turn.side,turn);
    for(let i=1;i<route.points.length;i++){
      const p=route.points[i-1],q=route.points[i],steps=Math.ceil(near(p,q)/.5);
      for(let n=0;n<=steps;n++){
        const x=p.x+(q.x-p.x)*n/steps,z=p.z+(q.z-p.z)*n/steps;
        assert([2,11].includes(surface(x,z,.9)));
      }
    }
  }
  const wet=Streets.ROADS.find(r=>r.id==='wetland-road');
  assert.equal(wet.width,19);
  assert.deepEqual(wet.pedestrianCuts,[[Wetland.XING.x,Wetland.XING.z,Wetland.XING.span]]);
  const route=Life.CIRCUITS.find(r=>r.id==='waterfront');
  const east=Streets.ROADS.find(r=>r.id==='wetland-east-link');
  assert.deepEqual(route.points.slice(1,-1),east.points);
  assert.deepEqual(route.points.filter(p=>p[2]===1890||p[2]===2200),
    [[1740,.08,1890],[2560,.08,1890],[2560,.08,2200],[1740,.08,2200]]);
  const first=scene.objects.filter(o=>o.owner==='metro/wetland-flood-service-road');
  const apron=first.filter(o=>/^shoulder-1-[34]-(near|far)$/.test(o.id.split('/').at(-1)));
  assert.equal(apron.length,4);
  assert.ok(apron.every(o=>o.values[16]===3&&o.values[17]===1&&o.values[12]===11));
  assert.equal(first.find(o=>o.id.endsWith('/shoulder-1-5-near')).values[12],7,'keep the actual gravel beyond the junction');
  assert.equal(first.find(o=>o.id.endsWith('/shoulder--1-4-near')).values[12],7,'do not pave the opposite flood shoulder');
  assert.equal(surface(2553.04953278,2203.98685945,.87),11);
  assert.ok(Math.abs(ground(2553.04953278,2203.98685945,.87)-.27)<.015);
  for(const q of Visitor.SITE.path.slice(2,8)){
    assert.ok(Math.abs(ground(q.x,q.z,q.y+.38)-q.y)<.022,'convoy loses contact with its authored route '+JSON.stringify(q));
    assert.ok(clear(q.x,q.y+1.28,q.z,.41));
  }
});

test('both existing service directions support every bus wheel and the full body at close intervals',()=>{
  const world=new Life.World();
  const routes=world.routes.filter(p=>p.id.startsWith('waterfront-'));
  assert.equal(routes.length,2);
  let supports=0,body=0;
  for(const route of routes){
    assert.ok(route.smoothLane&&Math.abs(route._path.length-2252.65436574)<.005);
    assert.deepEqual(route.busStops,[],'no fictional new bus stops on the wetland circuit');
    for(let d=.1;d<route._path.length;d+=.2){
      const p=Streets.sample(route,d,route.lane),sin=Math.sin(p.yaw),cos=Math.cos(p.yaw);
      for(const [wide,long,heights] of [[1.15,4.3,[1.4]],[1.35,5.48,[.34,1.4,2.8]]]){
        for(const x of [-wide,wide])for(const z of [-long,long]){
          const px=p.x+x*cos+z*sin*Math.cos(p.pitch),pz=p.z-x*sin+z*cos*Math.cos(p.pitch),py=p.y+.19-z*Math.sin(p.pitch);
          const y=ground(px,pz,py+.6),m=surface(px,pz,py+.6);
          assert.ok([2,5,11].includes(m)&&Math.abs(y-py)<.28,route.id+' lacks solid road at '+[px,py,pz,m]);
          supports++;
          for(const h of heights){
            assert.ok(clear(px,py+h,pz,.10),route.id+' clips '+[px,py+h,pz]);
            body++;
          }
        }
      }
    }
  }
  assert.equal(supports,180208);
  assert.equal(body,360416);

  // Do not replace the existing service bus with the manual-drive fixture.
  world.people=[];
  world.routes=routes;
  world.vehicles=routes.map(r=>world.vehicles.find(v=>v.route===r&&v.spec.type==='bus'));
  world.vehicles.forEach(v=>{
    const east=v.route.id==='waterfront-1',start=east?{x:2560,z:2165}:{x:2515,z:2200};
    let best=Infinity;
    for(let d=0;d<v.route._path.length;d+=.4){
      const delta=near(Streets.sample(v.route,d,0),start);
      if(delta<best){best=delta;v.distance=d;}
    }
    assert(best<.45);
  });
  const passed=new Set();
  for(let i=0;i<=400;i++){
    world.update(i*.10,{ground,clear});
    for(const v of world.vehicles){
      const q=Streets.sample(v.route,v.distance,v.route.lane);
      if(v.route.id==='waterfront-1'?q.x<2538&&Math.abs(q.z-2200)<4:q.z<2170&&Math.abs(q.x-2560)<4)passed.add(v.id);
    }
  }
  assert.equal(passed.size,2);
});

test('the original steering/body collider takes a drivable coach through the merge, parks it and reboards the same coach',()=>{
  const parked={id:'fixture-wetland-coach',type:'bus',paint:'blue',x:2530,y:.27,z:2202.5,yaw:Math.PI/2};
  const spawn={x:2534.4,y:.27,z:2200.58,yaw:Math.PI,pitch:0};
  const driver=RoadDrive.create([], [parked]);
  let landed=null,elapsed=0,high=0;
  const hooks={ground,clear,floorMaterial:surface,placePlayer:p=>{
    landed=p;
    return engine.reset_player(p.x,p.y,p.z,p.yaw,p.pitch)===1;
  }};
  assert.equal(engine.reset_player(spawn.x,spawn.y,spawn.z,spawn.yaw,spawn.pitch),1);
  assert.equal(driver.candidate(spawn,hooks)?.id,parked.id);
  assert.equal(driver.board(parked.id,spawn,hooks),true);
  function until(check,keys){
    while(!check(driver.vehicle())){
      elapsed+=1/60;
      assert(elapsed<30,'turn or stopping could not finish');
      const v=driver.update(1/60,keys,hooks);
      assert.equal(v.blocked,false,JSON.stringify(v.pose));
      high=Math.max(high,v.pose.y);
    }
  }
  const throttle=1,precise=128,steer=4,brake=32;
  until(v=>v.pose.x>2548,throttle|precise);
  until(v=>(v.pose.yaw+Math.PI*2)%(Math.PI*2)>Math.PI-.05,throttle|precise|steer);
  until(v=>v.pose.z<2162,throttle|precise);
  until(v=>Math.abs(v.speed)<.01,brake);
  const end=driver.vehicle();
  assert(end.travel>67&&end.travel<69&&high<.284);
  assert.ok(end.pose.x>2562&&end.pose.x<2566&&end.pose.z<2163);
  const footing=driver.leave(hooks);
  assert.ok(footing&&landed);
  assert.equal(driver.vehicle(),null);
  assert.deepEqual(driver.parked(parked,ground).pose,end.pose);
  assert.equal(driver.candidate(footing,hooks)?.id,parked.id);
  assert.equal(driver.board(parked.id,footing,hooks),true);
  assert.equal(driver.vehicle().id,parked.id);
});
