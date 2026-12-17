'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Streets=require('../js/city-shuttle-streets'),Life=require('../js/city-shuttle-life');
const {physics,hooks,pedestrian}=require('../scripts/city-shuttle-corridor-probes.cjs');
const crossings=[[-530,1200,22],[350,1200,22],[-530,2170,21],[350,2170,21],[-530,1552,10],[-530,1950,10]];
const controls=Streets.JUNCTIONS.filter(j=>j.id.startsWith('oldtown-'));

function wheel(e,x,z){
  const y=e.floor_height(x,z,1,1.6),m=e.floor_material(x,z,1,1.6);
  let target=.27;
  // These three raised crossings intentionally rise fourteen centimetres.
  // Keep the original approach gradient and table, not a blanket .41 m.
  for(const j of controls){
    const dx=Math.abs(x-j.x),dz=Math.abs(z-j.z);
    if(Math.min(dx,dz)<j.width/2)target+=Math.max(0,Math.min(.14,.028*(j.width/2+8.5-Math.max(dx,dz))));
  }
  if(Math.abs(y-target)>.003||m!==11)assert.fail('stone across traffic at '+[x,z,m,y,target]);
  for(const h of [.85,1.6,2.7,3.9])if(!e.static_space_clear(x,h,z,.18))assert.fail('blocked lane at '+[x,h,z]);
}

test('through lanes are free of old sidewalks and lamp columns, including the measured raised tables',t=>{
  assert.deepEqual(controls.map(j=>[j.x,j.z,j.width]),[[-530,1200,22],[-530,2170,22],[-530,1552,20]]);
  const e=physics();let checks=0;
  for(const [x,z,width] of crossings){
    for(let dx=-21;dx<=21;dx+=.14)for(let dz=-21;dz<=21;dz+=.14){
      if(Math.abs(dx)>9.75&&Math.abs(dz)>width/2-.25)continue;
      wheel(e,x+dx,z+dz);checks++;
    }
  }
  assert.ok(checks>360000);t.diagnostic(JSON.stringify({checks}));
});

test('two real coach itineraries maintain tyre contact, stop at red and move again',t=>{
  const e=physics(),h=hooks(e),w=new Life.World();
  w.routes=w.routes.filter(r=>r.id.startsWith('oldtown-'));
  w.vehicles=w.vehicles.filter(v=>w.routes.includes(v.route));w.people=[];
  assert.equal(w.routes.length,2);assert.equal(w.vehicles.length,30);
  let probes=0;
  for(const route of w.routes)for(let d=.05;d<route._path.length;d+=.2){
    const p=Streets.sample(route,d,route.lane),s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    for(const u of [-1.35,1.35])for(const v of [-5.48,0,5.48]){
      wheel(e,p.x+c*u+s*v,p.z-s*u+c*v);probes++;
    }
  }
  const waiting=new Set(),released=new Set(),moved=new Map();
  for(let i=0;i<=1300;i++){
    const now=i/10;w.update(now,h);
    for(const v of w.vehicles){
      if(v.speed<.05&&v.route.stops.some(s=>{
        const gap=(s.distance-v.distance+v.route._path.length)%v.route._path.length;
        return gap<34&&!Life.green(now,s.junction,s.northSouth);
      }))waiting.add(v.id);
      if(waiting.has(v.id)&&v.speed>2)released.add(v.id);
      moved.set(v.id,(moved.get(v.id)||0)+v.speed/10);
    }
  }
  const shortest=Math.min(...moved.values());
  assert.ok(probes>220000&&shortest>100&&released.size>0);
  t.diagnostic(JSON.stringify({probes,shortest,vehicles:moved.size,waiting:waiting.size,released:released.size}));
});

test('four foot crossings per intersection can still be walked in both directions',t=>{
  const e=physics(),{walk,report}=pedestrian(e);
  for(const [x,z,width] of crossings)for(const side of [-1,1])for(const horizontal of [true,false]){
    const inset=horizontal?3.2:z===1552?(side<0?.85:2.85):1.8;
    const px=x+(horizontal?0:side*(10+inset)),pz=z+(horizontal?side*(width*.5+inset):0);
    const a=[px-(horizontal?22:0),pz-(horizontal?0:22)],b=[px+(horizontal?22:0),pz+(horizontal?0:22)];
    assert.equal(e.reset_player(a[0],e.floor_height(a[0],a[1],1,1.6),a[1],0,0),1);
    walk(...b);walk(...a);
  }
  const {distance,worstStep,frames}=report();
  assert.ok(distance>2100&&worstStep<.17);
  t.diagnostic(JSON.stringify({distance,worstStep,frames}));
});

test('all raised table lips stay supported at the exact Float32 seams and both sides of the gradient',t=>{
  const e=physics();let probes=0,worst=0;
  const offsets=[-.042,-.04,-.039,-.037,-.005,-.003,-.002,-.001,-.0005,-.00012207,-.000061,-.00003,
    0,.00003,.000061,.00012207,.0005,.001,.002,.003,.005,.037,.039,.04,.042];
  for(const j of controls){
    const width=crossings.find(c=>c[0]===j.x&&c[1]===j.z)[2];
    for(const side of [-1,1])for(const vertical of [true,false])for(const lip of [3.5,8.5]){
      const half=vertical?10:width*.5;
      for(let u=.25-half;u<half;u+=.25)for(const offset of offsets){
        const d=side*(j.width*.5+lip+offset);
        const x=Math.fround(j.x+(vertical?u:d)),z=Math.fround(j.z+(vertical?d:u));
        const r=Math.max(Math.abs(x-j.x),Math.abs(z-j.z));
        const target=.27+Math.min(.14,Math.max(0,.028*(j.width*.5+8.5-r)));
        for(const top of [.9,1,1.1,1.4]){
          const y=e.floor_height(x,z,top,1.6),m=e.floor_material(x,z,top,1.6);
          if(m!==11||Math.abs(y-target)>.0015)assert.fail('bad lip '+[x,z,top,y,m,target]);
          worst=Math.max(worst,Math.abs(y-target));probes++;
        }
      }
    }
  }
  assert.equal(probes,178400);
  t.diagnostic(JSON.stringify({probes,worst}));
});
