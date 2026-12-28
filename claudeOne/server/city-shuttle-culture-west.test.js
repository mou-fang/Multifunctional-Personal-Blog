'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const G=require('../js/city-shuttle-geometry'),S=require('../js/city-shuttle-streets');
const Life=require('../js/city-shuttle-life'),N=require('../js/city-shuttle-neighborhoods');
const {driveBothWays,pedestrian,hooks}=require('../scripts/city-shuttle-corridor-probes.cjs');
const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
const {measure}=require('../scripts/city-shuttle-road-budget.cjs');
const roads=['cultural-west','cultural-cross','cultural-bridge-approach','civic-north','civic-south'];
const edited=new Set([...roads.map(id=>'road-'+id),'junction-cultural-west-cross','junction-civic-services']);
const neighbours=new Set(['block-civic-hospital','block-civic-school','block-civic-zun-neighbours',
  'block-civic-north-housing','block-culture-south-business','block-culture-north-corners','block-culture-axis-gardens',
  'block-culture-quay-market','block-culture-library-museum','road-north-riverwalk-east','road-canal-east-local','road-canal-city-cross']);
const avenue=S.ROADS.find(r=>r.id==='cultural-west'),path=S.segments(avenue);
function district(compact,others){
  const b=new G.Builder('metro'),site=b.site;
  if(compact)b.paintRuns=[];
  b.site=function(id,...rest){
    return edited.has(id)||others&&neighbours.has(id)?site.call(this,id,...rest):{};
  };
  S.author(b);
  if(others)N.author(b);
  return {...b.finish(),paintRuns:b.paintRuns};
}
const scene=district(true,true),e=loadPhysics(scene);

test('Culture West connects both signals and the two bridge roads with four driveable lanes',t=>{
  const compact=district(true,false),draw=district(false,false),m=measure(avenue,'motor');
  const delta=compact.objects.length-(117+68+10+55+67+50+50);
  assert.deepEqual(compact.paintRuns.map(r=>r.road),roads);
  assert.deepEqual(S.expandPaint(compact.packed,compact.paintRuns),draw.packed);
  assert.ok(m.majority&&m.off>1700&&m.slope>520&&delta<=1200);
  assert.deepEqual([avenue.width,avenue.lanes,avenue.points[0],avenue.points.at(-1)],[28,4,[900,.08,-2010],[900,.08,590]]);
  for(const z of [-2010,-1390,-1120,-410,555])for(const x of [887,900,913])
    assert.equal(e.floor_material(x,z,1,1.5),11,'road surface '+[x,z]);
  const drive=driveBothWays([avenue],21000,e);
  assert.ok(drive.distance>5270&&drive.worst<.45);
  t.diagnostic(JSON.stringify({m,drive,delta,compact:compact.objects.length,expanded:draw.objects.length}));
});

test('both directions of the three old traffic circuits take the bends on asphalt',t=>{
  const w=new Life.World(),routes=w.routes.filter(r=>/^(civic|cultural|canal-community)--?1$/.test(r.id));
  const cars=w.vehicles.filter(v=>routes.includes(v.route));
  assert.deepEqual([routes.length,cars.length,cars.filter(v=>v.spec.type==='bus').length],[6,86,16]);
  let samples=0,worst=0;
  for(const r of routes){
    let count=0;
    for(let d=0;d<r._path.length;d+=1.75){
      const p=S.sample(r,d,r.lane);
      if(p.x<834||p.x>950)continue;
      const s=Math.sin(p.yaw),c=Math.cos(p.yaw),long=r.id.startsWith('canal')?2.72:5.48;
      for(const u of [-1.35,1.35])for(const v of [-long,long]){
        const x=p.x+c*u+s*v*Math.cos(p.pitch),z=p.z-s*u+c*v*Math.cos(p.pitch);
        const expected=p.y+.19-v*Math.sin(p.pitch),y=e.floor_height(x,z,expected+.6,2),error=Math.abs(y-expected);
        assert.equal(e.floor_material(x,z,expected+.6,2),11,r.id+' '+[x,z]);
        assert.ok(error<(Math.abs(z+2010)<24||Math.abs(z+410)<23?.142:.08),r.id+' '+[x,z,y,expected]);
        for(const h of [.8,2.1,3.38])assert.equal(e.static_space_clear(x,y+h,z,.41),1);
        count++;worst=Math.max(worst,error);
      }
    }
    assert.ok(count>600);
    samples+=count;
  }
  t.diagnostic(JSON.stringify({samples,worst}));
});

function traveller(){
  const player=pedestrian(e,(x,y,z)=>y>.24&&y<3.5&&Math.abs(y-e.floor_height(x,z,y+.6,1.6))<.04);
  return {report:player.report,both(points){
    const a=points[0];
    assert.equal(e.reset_player(a.x,e.floor_height(a.x,a.z,1,1.6),a.z,0,0),1);
    for(const p of [...points.slice(1),...points.slice(0,-1).reverse()])player.walk(p.x,p.z);
  }};
}

for(const side of [-1,1])test('continuous two-way pavement from the hospital to the quay, side '+side,t=>{
  const p=traveller();
  const line=[27,...path.segments.slice(1).map(s=>s.start),path.length-.1].map(d=>S.sample(avenue,d,side*17.1));
  p.both([...line,{x:900+side*16,z:648}]);
  const r=p.report();
  assert.ok(r.distance>5200&&r.worstStep<.17);
  t.diagnostic(JSON.stringify(r));
});

test('both print counters are accessible from the canal road and the original east courtyards',t=>{
  const p=traveller();
  for(const {x,z,front,print} of S.PRINT_STOPS)
    p.both([{x:821,z},{x:print?965:941,z},{x,z},{x,z:front+1.52}]);
  for(const [a,b,z] of [[865,881,-1872],[869,874,-1775],[911,920,-1810],[889,920,-1696],
    [916.8,963,-1080],[952.6,1017,-202],[884.7,871,493]])
    p.both([{x:a,z},{x:b,z}]);
  t.diagnostic(JSON.stringify(p.report()));
});

test('a blue print develops and a seal lands before both residents rejoin their own promenade',t=>{
  const w=new Life.World(),h=hooks(e),clock={minutes:720};
  const residents=w.people.filter(p=>p.path?.id==='cultural-west-sidewalk');
  const stops=w.activityAnchors.index.gateByRoute.get('cultural-west-sidewalk');
  assert.deepEqual([residents.length,stops.length],[17,2]);
  w.people=stops.map(({anchor},i)=>{
    assert.ok(scene.objects.some(o=>o.id===anchor.facilityId&&o.values[17]===1));
    const p=residents[i?5:1],z=anchor.gate.pose[2];
    const seg=p.path._path.segments.find(s=>s.a[2]<=z&&s.b[2]>z);
    p.distance=seg.start+seg.length*(z-seg.a[2])/seg.delta[2]-2.45;
    p.pose=S.sample(p.path,p.distance,p.side);
    return p;
  });
  const seen=new Set(),sounds=new Set(),back=new Map();
  for(let tick=1;tick<1000&&back.size<2;tick++){
    w.time=tick/10;
    w.walk(.1,h,null,null,{rain:0},clock);
    for(const [i,p] of w.people.entries()){
      const {anchor,slot}=stops[i],trip=p.activityTrip;
      if(!trip){
        if(seen.has(p.id)&&!back.has(p.id)&&p.pose.z>anchor.gate.pose[2]+2)back.set(p.id,w.time);
        continue;
      }
      assert.equal(trip.anchor,anchor);
      assert.ok(!p.blocked,'blocked at '+[p.id,p.pose.x,p.pose.z]);
      if(trip.phase!=='dwell'||trip.seconds<.6)continue;
      assert.ok(Math.hypot(p.pose.x-slot.pose[0],p.pose.z-slot.pose[2])<.02);
      const frame=()=>w.frame([p.pose.x+1,1.9,p.pose.z+2,0,0],h.ground,390/748,true,null,{clock});
      const detail='living/'+anchor.id+'/'+(i?'mark':'boat');
      if(!seen.has(p.id)){
        const f=frame();
        assert.ok(f.events.some(v=>v.speaker===p.id&&v.id===anchor.id&&v.phase==='shop-chat'));
        assert.ok(f.audio.some(v=>v.id===p.id&&v.kind==='voice'));
        assert.ok(!f.objects.some(o=>o.id===detail));
        seen.add(p.id);
      }
      if(trip.seconds>3.65&&!sounds.has(p.id)){
        const f=frame();
        assert.ok(f.audio.some(v=>v.id===anchor.id&&v.kind===(i?'trail-stamp':'paper-rustle')&&v.oneShot));
        const shown=f.objects.find(o=>o.id===detail);
        assert.ok(shown);
        if(i){
          const boat=f.objects.find(o=>o.id==='living/'+anchor.id+'/boat').values,mark=shown.values;
          assert.ok(Math.hypot(mark[0]-(boat[0]-boat[3]),mark[2]-boat[2])<mark[3]);
          assert.ok(mark[1]+mark[4]>boat[1]+boat[4]);
        }
        sounds.add(p.id);
      }
    }
  }
  assert.deepEqual([seen.size,sounds.size,back.size,w.activityAnchors.reserved.size],[2,2,2,0]);
  t.diagnostic(JSON.stringify({returned:[...back]}));
});
