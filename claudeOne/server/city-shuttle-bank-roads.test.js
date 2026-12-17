'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const S=require('../js/city-shuttle-streets'),A=require('../js/city-shuttle-city-audit');
const Life=require('../js/city-shuttle-life');
const {physics,driveBothWays,pedestrian}=require('../scripts/city-shuttle-corridor-probes.cjs');
const west=S.ROADS.find(r=>r.id==='financial-west');
const north=S.ROADS.find(r=>r.id==='financial-north');

function wheel(e,p,coach=false){
  const y=e.floor_height(p.x,p.z,p.y+.78,1.58),m=e.floor_material(p.x,p.z,p.y+.78,1.58);
  const table=(Math.abs(p.z+1380)<=23&&Math.abs(p.x+1750)<=23)||
              (Math.abs(p.z+710)<=22&&Math.abs(p.x+890)<=22);
  const level=table?y>=.267&&y<.417:Math.abs(y-p.y-.19)<(coach?.105:.007);
  assert.ok(m===11&&level,'wrong running surface '+[p.x,p.z,p.y,m,y]);
  for(const h of [.49,1.43,3.04])assert.ok(e.static_space_clear(p.x,y+h,p.z,.294),'body contact '+[p.x,y+h,p.z]);
}
test('financial west crests above the park and both running surfaces reach the original intersections',t=>{
  const e=physics();
  assert.deepEqual([west.width,north.width,west.lanes,north.lanes],[28,22,4,2]);
  assert.deepEqual([west.points[0],west.points.at(-1)],[[-1750,.08,-2040],[-1750,.08,615]]);
  assert.deepEqual([north.points[0],north.points.at(-1)],[[-1800,.08,-1380],[-810,.08,-1380]]);
  assert.ok(Math.max(...west.points.map(p=>p[1]))>3.6);
  let samples=0;
  for(const r of [west,north]){
    const m=A.roadAudit([r],[]).motor,{length}=S.segments(r),h=r.width/2;
    assert.equal(m.nonOrthogonalRoutes,1);
    assert.ok(m.nonOrthogonalMeters>(r===west?1600:710));
    for(let d=.013;d<length;d+=.175)for(const o of [2-h,-h*.5,-4,0,4,h*.5,h-2]){
      wheel(e,S.sample(r,d,o));samples++;
    }
  }
  // Former physical obstructions: cross-street walks, two streetlights,
  // the SW apron of the stadium, then the left turn onto Science West.
  for(const [x,z] of [[-1738,-1993],[-1762,-724],[-1762,-697],[-1750,-645],[-1750,-615],
    [-1750,597],[-1734,614],[-906.89,-712.23],[-887.77,-1060],[-887.77,-1039],
    [-1401.73,624.8],[-869.46,-1389],[-823,-1387]])wheel(e,{x,z,y:.08});
  const v=driveBothWays([west,north],35000);
  assert.ok(samples>149000&&v.distance>7400&&v.turns>32000&&v.worst<.55);
  t.diagnostic(JSON.stringify({samples,...v}));
});

test('preserve the bank stop and take the crest on both original bus lines, not the old axes',t=>{
  const e=physics(),w=new Life.World();
  const routes=w.routes.filter(r=>/^(financial|city-link)--?1$/.test(r.id));
  const vehicles=w.vehicles.filter(v=>routes.includes(v.route));
  assert.equal(routes.length,4);assert.equal(vehicles.length,64);
  assert.equal(vehicles.filter(v=>v.spec.type==='bus').length,16);
  assert.deepEqual(routes.flatMap(r=>r.busStops.map(p=>[r.id,p.id,p.x,p.z])),[['financial-1','financial',-890,-829]]);
  let tires=0;
  for(const r of routes){
    const express=r.id.startsWith('city-link');
    let raised=0,westBends=0,eastBends=0;
    for(let d=.013;d<r._path.length;d+=.173){
      const p=S.sample(r,d,r.lane),c=Math.cos(p.yaw),s=Math.sin(p.yaw);
      if(express&&(p.z< -1740||p.z>627||p.x< -1798||p.x> -1390))continue;
      const center=S.sample(r,d,0);
      if(center.x< -1764&&center.z> -1339&&center.z< -850)westBends++;
      if(center.z< -1392&&center.x> -1715&&center.x< -941)eastBends++;
      if(center.y>3&&center.z<206&&center.z> -200)raised++;
      for(const u of [-1.27,1.27])for(const v of [-3.38,3.32]){
        wheel(e,{x:p.x+c*u+s*v,z:p.z-s*u+c*v,y:p.y},true);tires++;
      }
    }
    assert.ok(westBends>250&&(express?raised>550:eastBends>250),r.id+' missed a bend');
  }
  assert.ok(tires>270000);t.diagnostic(JSON.stringify({tires}));
});

function traverse(e,line){
  const pose=new Float32Array(e.memory.buffer,e.state_ptr(),8),p=line[0];
  assert.equal(e.reset_player(p.x,e.floor_height(p.x,p.z,.92,1.6),p.z,0,0),1);
  let distance=0,worst=0;
  for(let k=1;k<line.length;k++){
    const a=line[k-1],b=line[k],len=Math.hypot(a.x-b.x,a.z-b.z);
    let limit=Math.ceil(len*35)+60;
    while(limit--){
      const [px,py,pz,yaw]=pose,d=Math.hypot(b.x-px,b.z-pz);
      if(d<.035)break;
      const angle=Math.atan2(b.x-px,pz-b.z)-yaw,dt=Math.min(1/60,d/2.12);
      e.player_tick(dt,1,Math.atan2(Math.sin(angle),Math.cos(angle))/(dt*1.7),0);
      const step=Math.hypot(pose[0]-px,pose[2]-pz),grade=b.y+(a.y-b.y)*d/len;
      assert.ok(step<.055&&py>=grade+.158&&py<grade+.393,'left the walking surface '+[px,py,pz,grade]);
      distance+=step;worst=Math.max(worst,Math.abs(pose[1]-py));
    }
    assert.ok(limit>=0,'blocked at '+pose.slice(0,3));
  }
  return {distance,worst};
}

test('walk through North Green Tunnel, up both sides of the bank and into the existing stadium apron',t=>{
  const e=physics(),walker=pedestrian(e);
  let distance=0,worst=0,samples=0;
  for(const r of [west,north]){
    const {segments,length}=S.segments(r),h=r.width/2;
    for(const side of [-1,1]){
      // The existing tunnel wall starts 3 m outside the running lane.
      // Keep a through route inside it; do not move the wall or signals.
      for(let d=.013;d<length;d+=.182)for(const o of [2.23,2.4,2.64]){
        const p=S.sample(r,d,side*(h+o)),y=e.floor_height(p.x,p.z,p.y+.78,1.58);
        assert.ok(y>p.y+.178&&y<p.y+.373&&e.static_space_clear(p.x,y+.49,p.z,.294)&&
          e.static_space_clear(p.x,y+1.43,p.z,.294),'broken shoulder '+[p.x,y,p.z]);
        samples++;
      }
      const line=segments.map(s=>s.start).concat(length-.02).map(d=>S.sample(r,d,side*(h+2.45)));
      const v=traverse(e,line.concat(line.slice().reverse().slice(1)));
      distance+=v.distance;worst=Math.max(worst,v.worst);
    }
  }
  for(const x of [-860,-825]){
    assert.equal(e.reset_player(x,.27,-1380,0,0),1);
    walker.walk(x,-1445);walker.walk(x,-1380);
  }
  for(const x of [-809.9,-780,-705,-690,-517,-458.56])for(const z of [-1391.01,-1390.99,-1388.51])
    assert.ok(e.floor_height(x,z,.91,1.6)>.35,'lost the unaffected east apron '+[x,z]);
  assert.ok(walker.report().distance>259&&distance>14850&&worst<.18&&samples>122000);
  t.diagnostic(JSON.stringify({distance,worst,samples,arena:walker.report()}));
});

test('a real toe on both faces of each crest joint sees asphalt, never the recessed lower deck',t=>{
  const e=physics();
  let samples=0,worst=0;
  for(const seg of S.segments(west).segments){
    if(seg.a[2]< -744||seg.a[2]>578)continue;
    for(let i=-136;i<=136;i++)for(const gap of [-.005,-.001,-.0001,-.00001,0,.00001,.0001,.001,.005]){
      const p=S.sample(west,seg.start+gap,i/10),y=e.floor_height(p.x,p.z,p.y+.79,1.6);
      assert.equal(e.floor_material(p.x,p.z,p.y+.79,1.6),11);
      worst=Math.max(worst,Math.abs(y-p.y-.19));samples++;
    }
  }
  assert.ok(samples>=157248&&worst<.001);
  t.diagnostic(JSON.stringify({samples,worst}));
});

test('walk laterally down to the grass or the original court walks, and back up without mounting a ledge',t=>{
  const e=physics(),pose=new Float32Array(e.memory.buffer,e.state_ptr(),8);
  const length=S.segments(west).length;
  let count=0,distance=0,worst=0,detours=0;
  for(let d=4;d<length;d+=7.63){
    const centre=S.sample(west,d,0);
    if(centre.z<=-587||centre.z>=563)continue;
    for(const side of [-1,1]){
      // Walk round the actual lamp columns on the east curb. Both
      // endpoints stay on the original perpendicular cross section.
      const column=28+Math.round((d-28)/76)*76;
      const pass=side===1&&Math.abs(d-column)<.88 ? column+1.28 : d;
      if(pass!==d)detours++;
      const line=[0,13,15.2,17.93,18+(centre.y+.45)*6+1.52].map((o,i)=>
        S.sample(west,i===0||i===4?d:pass,side*o));
      const a=line[0];
      assert.equal(e.reset_player(a.x,a.y+.37,a.z,0,0),1);
      assert.ok(Math.hypot(pose[0]-a.x,pose[2]-a.z)<.01);
      for(const b of line.slice(1).concat(line.slice().reverse().slice(1))){
        let ticks=0;
        while(Math.hypot(b.x-pose[0],b.z-pose[2])>.125){
          const [px,py,pz,yaw]=pose,angle=Math.atan2(b.x-px,pz-b.z)-yaw;
          assert.ok(++ticks<1200,'stuck on the bank at '+[d,side,px,py,pz]);
          e.player_tick(1/60,1,Math.atan2(Math.sin(angle),Math.cos(angle))*60/1.7,0);
          const delta=Math.hypot(pose[0]-px,pose[2]-pz);
          assert.ok(delta<.055);
          distance+=delta;worst=Math.max(worst,Math.abs(pose[1]-py));
        }
      }
      count+=2;
    }
  }
  assert.equal(count,616);assert.ok(detours>0&&distance>18500&&worst<.18);
  t.diagnostic(JSON.stringify({count,detours,distance,worst}));
});
