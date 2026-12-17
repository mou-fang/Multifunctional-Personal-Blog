'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Scene=require('../js/city-shuttle-scene'),T=require('../scripts/city-shuttle-airport-bend.cjs');
const scene=Scene.build({render:true});
test('the two independent former obstructions reproduce on tangent, lane-following controller turns',t=>{
  const before=T.restore(scene),runs=T.traffic(before);
  assert.equal(runs.length,12);
  for(const r of runs){
    assert.ok(r.blocked&&r.hit&&r.hit[3]===.46&&r.worst<.5);
    assert.equal(r.wheels,r.frames*4);
    // Northbound into the bend: wheels are already atop the old plaza
    // before the nose first meets the untrimmed walkway. On the reverse
    // journey the wheels are on asphalt when the plaza catches the nose.
    assert.equal(r.covered,r.dir<0?r.wheels:0);
    assert.deepEqual(T.blame(before,r.hit),[r.dir<0?T.OWNER+'/sidewalk-0--1':T.APRON]);
  }
  t.diagnostic(JSON.stringify(runs.map(r=>[r.dir,r.offset,r.distance,r.hit])));
});

test('only the two inner pavement ends and curbs change; the road, paint, lights and four anchor points remain',()=>{
  const crypto=require('node:crypto'),map=T.inventory(scene),old=T.oldWalk(),h=crypto.createHash('sha256');
  assert.deepEqual(T.ROAD.points,[[-2450,.08,1200],[-1650,.08,1200],[-1580,.08,1650],[-1560,.08,2240]]);
  assert.equal(T.ROAD.width,34);assert.equal(T.ROAD.lanes,4);
  let fixed=0,mitres=0;
  for(const [id,{v}] of map){
    if(id.startsWith(T.OWNER+'/corner-walk-')){
      assert.ok(v[16]===3&&v[17]===1&&v[12]===2);
      assert.ok((v[3]-v[0])*(v[8]-v[2])<(v[5]-v[2])*(v[6]-v[0]));mitres++;
    }else if(!old.has(id)){
      h.update(id).update(v);fixed++;
    }
  }
  assert.equal(fixed,483);assert.equal(mitres,2);
  assert.equal(h.digest('hex'),'b232771d1238dcaaedc1d5e5062650ba917ea7eef8156f9bffabce2e3abbd6fb');
});
test('replay the isolated street and then the full pedestrian surface, including both outer offset lines',t=>{
  const G=require('../js/city-shuttle-geometry'),S=require('../js/city-shuttle-streets');
  const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
  const b=new G.Builder('metro');S.author(b);
  const straight=T.traffic(b.finish());
  assert.ok(straight.every(r=>!r.blocked&&!r.covered&&r.distance>119));
  const x=T.walk(loadPhysics(scene));
  assert.equal(x.samples,18036);
  t.diagnostic(JSON.stringify(x));
});

test('the two plaza sections retain the old outside faces, every neighbour and both tilted frontage seams',t=>{
  const crypto=require('node:crypto'),h=crypto.createHash('sha256');
  const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
  const C=require('../scripts/city-shuttle-clearance.cjs');
  let fixed=0,caps=0,pieces=0;
  scene.objects.forEach(({id,owner},i)=>{
    if(owner!=='metro/block-airport-living')return;
    const v=scene.packed.subarray(i*26,i*26+26);
    if(!id.startsWith(T.APRON)){fixed++;h.update(id).update(v);return;}
    const a=C.envelope(v);
    assert.ok(v[17]===1&&a[4]>=-.001&&a[5]<.361);
    if(v[16]===3){
      const side=id.startsWith(T.APRON+'-east')?1:-1;
      for(let j=0;j<9;j+=3){
        const [x,,z]=v.subarray(j,j+3);
        const d=(450*(x+1650)-70*(z-1200))*side/Math.hypot(450,70);
        assert.ok(z>=1221.5&&z<=1412.5&&d>=17&&d<47);
      }
      if(id.endsWith('-top')){
        assert.ok(v[12]===2&&Math.abs(a[4]-.36)<.001);
        assert.ok((v[3]-v[0])*(v[8]-v[2])<(v[5]-v[2])*(v[6]-v[0]));caps++;
      }
    }else{
      assert.ok(v[10]===2&&Math.abs(a[5]-.36)<.001);
      assert.ok(Math.abs(a[1]-1221.5)<.001&&Math.abs(a[3]-1412.5)<.001);
      if(id===T.APRON)assert.ok(Math.abs(a[0]+2039.5)<.001);
      else assert.ok(id===T.APRON+'-east'&&Math.abs(a[2]+1476.5)<.001);
    }
    pieces++;
  });
  assert.deepEqual([fixed,caps,pieces],[96,2,18]);
  assert.equal(h.digest('hex'),'262dbdae267f8e33e82b1b2acdbd2b8632ef2d5fd1fa36247b8b4af994f3549a');
  const x=T.frontage(loadPhysics(scene));
  assert.ok(x.roadway===10710&&x.walkway===6120&&x.plaza===10710&&x.joints>9000);
  t.diagnostic(JSON.stringify(x));
});

test('removing either repair is sufficient to reinstate its own physical obstruction',()=>{
  const before=T.restore(scene);
  for(const plate of [true,false]){
    const packed=scene.packed.slice();
    scene.objects.forEach(({id,owner},i)=>{
      const selected=plate?id.startsWith(T.APRON):owner===T.OWNER;
      if(selected)packed.set(before.packed.subarray(i*26,i*26+26),i*26);
    });
    const mixed={...scene,packed};
    const runs=T.traffic(mixed);
    for(const r of runs){
      assert.equal(r.blocked,plate||r.dir<0);
      if(r.blocked)assert.deepEqual(T.blame(mixed,r.hit),[plate?T.APRON:T.OWNER+'/sidewalk-0--1']);
    }
  }
});

test('all twelve native drives pass the full 191 metre slab, stop beyond it and reboard',t=>{
  const runs=T.traffic(scene,undefined,235);
  assert.equal(runs.length,12);
  for(const r of runs)assert.ok(!r.hit&&!r.blocked&&!r.covered&&r.worst<.5&&r.distance>300&&r.wheels===r.frames*4);
  t.diagnostic(JSON.stringify({meters:runs.reduce((s,r)=>s+r.distance,0),wheels:runs.reduce((s,r)=>s+r.wheels,0)}));
});

test('both original airport traffic loops, commuter paths and seats are unchanged in native physics',t=>{
  const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
  const before=T.airportLife(loadPhysics(T.restore(scene)));
  const now=T.airportLife(loadPhysics(scene));
  assert.deepEqual(now,before);
  assert.deepEqual(now.fleet,{bus:6,car:18,van:4});
  assert.ok(now.routes===2&&now.residents===50&&now.feet>2800&&now.seats>=12&&now.wheels>55000);
  t.diagnostic(JSON.stringify(now));
});
