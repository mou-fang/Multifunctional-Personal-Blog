const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const Scene=require("../js/city-shuttle-scene"),Life=require("../js/city-shuttle-life");
const Zoo=require("../js/city-shuttle-zoo"),Escape=require("../js/city-shuttle-deer-escape");
const root=path.resolve(__dirname,"..");
const asset=fs.readFileSync(path.join(root,"js/city-shuttle-engine-url.js"),"utf8").match(/"([^"]+\.wasm)"/)[1];
const scene=Scene.build(),site=Zoo.DEER_SITE;
let e;

test.before(async()=>{
  e=(await WebAssembly.instantiate(fs.readFileSync(path.join(root,asset)))).instance.exports;
  upload(scene.packed,false);
});
function upload(data,dynamic) {
  const count=data.length/Scene.STRIDE;
  const ptr=dynamic?e.dynamic_buffer(count):e.scene_buffer(count);
  new Float32Array(e.memory.buffer,ptr,data.length).set(data);
  assert.equal(dynamic?e.dynamic_commit(count):e.scene_commit(count),count);
}
const hooks={ground:(x,z,y)=>e.floor_height(x,z,y,2),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1};
const publicWalkers=/^(westland-entry-|zoo-promenade-|qing-apron-visitors-|qing-deer-rail-)/;
const view=id=>{const s=Scene.SPAWNS.find(p=>p.id===id);return [s.x,s.y,s.z,s.yaw,s.pitch];};
function object(f,suffix){return f.objects.find(o=>o.id.endsWith(suffix));}
function xyz(o){return o.values.slice(0,3);}
function separation(a,b){return Math.hypot(...a.map((v,i)=>v-b[i]));}

test("the deer slope, loop, patrol lane and lake connection follow real ground",()=>{
  for(const points of [Escape.ROUTE.points,Escape.PATROL.points,Zoo.PATHS.find(p=>p.id==="westland-lake-link").points]){
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i];
      const n=Math.ceil(Math.hypot(b[0]-a[0],b[2]-a[2])/.48);
      for(let j=0;j<n;j++){
        const [x,y,z]=a.map((v,k)=>v+(b[k]-v)*j/n),floor=hooks.ground(x,z,y+.76);
        assert.ok(Math.abs(y-floor)<.19,"unconnected route at "+x+", "+z);
        assert.ok(hooks.clear(x,floor+.93,z,.41)&&hooks.clear(x,floor+1.67,z,.29),"obstructed route at "+x+", "+z);
      }
    }
  }
  for(const point of [site.outbound[0],site.stamp]){
    const [x,,z]=point,[left,right,north,south]=Zoo.DISTRICTS[0].bounds;
    assert.equal(x>left&&x<right&&z>north&&z<south,point===site.outbound[0]);
  }
  for(const id of ["qing-deer-slope","qing-deer-exit","qing-deer-stamp","qing-deer-police"]){
    assert.ok(hooks.clear(...view(id).slice(0,3),.8));
  }
});

test("three deer leave the zoo, get individual stamps, and return while a cyclist and walkers yield",()=>{
  const world=new Life.World(),c=world.deerEscape,camera=view("qing-deer-stamp");
  world.people=world.people.filter(p=>publicWalkers.test(p.id));
  world.routes=[];world.vehicles=[];
  const deer=c.deer,photographers=new Set(),shoulders=new Set(),checked=new Set();
  const outside=new Set(),back=new Set(),seenReopen=new Set(),phases=new Set();
  let leftPatrol=false,stoppedPatrol=false,restoredPatrol=false,closeChecked=false,checkedCart=false;
  const gateClear=()=>e.is_space_clear(site.gate.x,site.gate.y+.72,site.gate.z,.47)===1;
  const gateCamera=view("qing-deer-slope");
  function checkGate(open){
    const f=world.frame(gateCamera,hooks.ground,1.77,false);
    upload(f.packed,true);
    assert.equal(gateClear(),open);
  }
  world.update(0,hooks,camera);
  checkGate(false);
  for(let i=1;i<=1850;i++){
    const time=i/10;
    const old=deer.map(a=>[a.pose.x,a.pose.y,a.pose.z]);
    world.update(time,hooks,camera);
    phases.add(c.phase);
    if(i===120)checkGate(true);
    for(const p of [c.guide,...deer,c.patrol]){
      assert.ok(Math.abs(p.pose.y-hooks.ground(p.pose.x,p.pose.z,p.pose.y+.68))<.025);
    }
    for(let index=0;index<deer.length;index++){
      const d=deer[index],p=d.pose;
      assert.ok(separation(old[index],[p.x,p.y,p.z])<.221,index+" moved farther than one walking step at "+time);
      if(p.z>site.threshold+1)outside.add(index);
      if(outside.has(index)&&p.z<site.gate.z-3)back.add(index);
      if(Math.abs(p.z-site.gate.z)<1.35&&Math.abs(p.x-site.gate.x)<1.5)assert.equal(c.gate,1);
      if(index)assert.ok(Math.hypot(deer[index-1].pose.x-p.x,deer[index-1].pose.z-p.z)>2.00);
    }
    for(const p of world.people){
      if(p.hidden)continue;
      for(const a of deer)for(const foot of a.bodies){
        if(Math.abs(p.pose.y-foot.pose.y)<1.35)assert.ok(
          Math.hypot(p.pose.x-foot.pose.x,p.pose.z-foot.pose.z)>foot.radius+.27,
          p.id+" steps into the deer at "+time);
      }
      if(p.photoStamp===Escape.ID)photographers.add(p.id);
      if(/^(zoo-promenade|westland-entry)-/.test(p.id)&&Math.abs(p.side)>1.23)shoulders.add(p.id);
    }
    if(c.patrol.d>4&&c.patrol.speed>1)leftPatrol=true;
    if(c.patrol.d===Escape.BIKE_STOP&&c.patrol.speed===0)stoppedPatrol=true;
    if(stoppedPatrol&&c.patrol.d>Escape.PATROL._path.length-.36&&c.patrol.speed===0)restoredPatrol=true;
    if(c.stamps.length&&!checked.has(c.stamps.length)){
      const current=c.stamps.length,id=["qing-doe-chestnut","qing-buck-maple","qing-doe-ash"][current-1];
      const frame=world.frame(camera,hooks.ground,1.77,false);
      const raw=world.frame(camera,hooks.ground,1.77,true);
      assert.deepEqual(frame.events,raw.events);
      assert.ok(frame.audio.some(s=>s.kind==="trail-stamp"&&s.event===current));
      const button=object(frame,"/qing-deer-stamp-press/rubber-button"),nose=object(frame,"/"+id+"/nose");
      assert.ok(separation(xyz(nose),xyz(button))<.119,"the rendered nose contacts the actual red button");
      assert.ok(object(raw,"/qing-deer-stamp-press/ticket-"+(current-1)));
      assert.deepEqual(xyz(nose),xyz(object(raw,"/"+id+"/nose")));
      checked.add(current);
    }
    if(c.phase==="complete"){
      if(!closeChecked){checkGate(false);closeChecked=true;}
      for(const p of world.people)if(photographers.has(p.id)&&p.photoTime<=0&&p.movingSpeed>.15)seenReopen.add(p.id);
      if(seenReopen.size>=2)break;
    }
    if(c.phase==="queue"&&!checkedCart){
      const f=world.frame(camera,hooks.ground,1.77,false);
      const [x,y,z]=xyz(object(f,"/qing-deer-feed-cart/rubber-1"));
      assert.ok(Math.abs(y-.2785-hooks.ground(x,z,y+.47))<.02);
      assert.ok(object(f,"/person-qing-park-officer/qing-park-officerpedal-1"));
      checkedCart=true;
    }
  }
  assert.deepEqual([...phases],["idle","opening","outbound","outside","queue","escort","closing","complete"]);
  assert.deepEqual([...checked],[1,2,3]);
  assert.equal(outside.size,3);assert.equal(back.size,3);
  assert.ok(leftPatrol&&stoppedPatrol&&restoredPatrol&&closeChecked);
  assert.ok(photographers.size>=2&&shoulders.size>=4&&seenReopen.size>=2);
  const stopped=world.frame(camera,hooks.ground,1.77,false);
  world.update(world.time,hooks,camera);
  assert.deepEqual(world.frame(camera,hooks.ground,1.77,true).events,stopped.events);
  upload(new Float32Array(0),true);
});
