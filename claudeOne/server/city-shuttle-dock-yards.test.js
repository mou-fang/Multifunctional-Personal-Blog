'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const Scene=require('../js/city-shuttle-scene'),Streets=require('../js/city-shuttle-streets');
const C=require('../scripts/city-shuttle-clearance.cjs');
const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
const {upload}=require('../scripts/city-shuttle-audit-physics.cjs');
const road=Streets.ROADS.find(r=>r.id==='port-gate');
const scene=Scene.build(),e=loadPhysics(scene),yards=scene.sites.filter(s=>s.kind==='dock-yard');
const rim=Streets.segments(road).segments.map(q=>Streets.sample(road,q.start,20)).filter(q=>q.z>-1390&&q.z<-960);
function margin(z){
  const i=rim.findIndex(p=>p.z>=z),a=rim[i-1],b=rim[i];
  return a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z);
}

// A >15 m square of any rotation contains a 7.5 m open disk. Partition
// the possible centre domain from the inner curb to the old reserve (also
// include the narrower loading step). Prove all corners of each continuous
// strip lie in the SAME real furniture body's radius, not just its midpoint.
function certificate(site,scene,route){
 const items=scene.objects.slice(site.start,site.start+site.count);
 const v=i=>scene.packed.subarray(i*26,i*26+26);
 const step=v(site.start+items.findIndex(o=>o.id.endsWith('/rear-step')));
 const owned=new Set(site.streetObjects.flatMap(a=>a.instanceRefs));
 const centres=items.map((o,i)=>owned.has(o.id)?v(site.start+i):null)
   .filter(p=>p&&p[17]&&p[16]!==3&&p[1]>.99&&p[1]<2.91&&Math.min(p[3],p[4],p[5])>.029&&Math.max(p[3],p[4],p[5])>.14);
 const edge=Streets.segments(route).segments.map(q=>Streets.sample(route,q.start,16))
    .filter(q=>q.z>site.z-100&&q.z<site.z+100);
 let bands=0,worst=0,at;
 for(let i=1;i<edge.length;i++){
   const a=edge[i-1],b=edge[i];if(a.z>=b.z)throw Error('non-monotone edge');
   const x=z=>a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z);
   for(let z=a.z;z<b.z;z+=.25){
     const hi=Math.min(b.z,z+.25);
     if(hi<step[2]-step[5]||z>step[2]+step[5])continue;
     const loX=Math.min(x(z),x(hi))+7.48,hiX=2399.95-7.48;
     if(loX>hiX)continue;
     let best=Infinity;
     for(const p of centres){
       const dx=Math.max(Math.abs(p[0]-loX),Math.abs(p[0]-hiX));
       const dz=Math.max(Math.abs(p[2]-z),Math.abs(p[2]-hi));
       best=Math.min(best,Math.hypot(dx,dz));
     }
     if(best>worst){worst=best;at=[z,loX,hiX]}
     bands++;
   }
 }
 return {bands,worst,at};
}

test('two reclaimed service aprons have their own supported furniture; a missing rack must invalidate the local proof',t=>{
  assert.deepEqual(yards.map(s=>s.id),['metro/dock-patch-yard','metro/dock-ice-yard']);
  for(const site of yards){
    const items=scene.objects.slice(site.start,site.start+site.count);
    const group=new Set(site.streetObjects.flatMap(o=>o.instanceRefs));
    assert.equal(site.streetObjects.length,10);
    let clearance=Infinity;
    for(let i=0;i<items.length;i++){
      const index=(site.start+i)*26,bb=C.envelope(scene.packed.subarray(index,index+26));
      assert.ok(bb[2]<2399.96,items[i].id+' outside the former road reserve');
      if(!group.has(items[i].id))continue;
      const edge=Math.max(margin(bb[1]),margin(bb[3]),...rim.filter(p=>p.z>bb[1]&&p.z<bb[3]).map(p=>p.x));
      clearance=Math.min(clearance,bb[0]-edge);
    }
    assert.ok(clearance>.55);
    const cert=certificate(site,scene,road);
    assert.ok(cert.bands>=180&&cert.worst<6.4);
    const cut={...site,streetObjects:site.streetObjects.filter(o=>!o.id.endsWith('/rack1'))};
    assert.ok(certificate(cut,scene,road).worst>7.5,'the proof must use registered solids');
    t.diagnostic(JSON.stringify({id:site.id,clearance,...cert}));
  }
});

test('enter from the road walk, stand at the counter, then carry stock across the loading bevel and step in either direction',t=>{
  const pose=new Float32Array(e.memory.buffer,e.state_ptr(),8);
  let trips=0,meters=0,ticks=0,worst=0;
  function go(target){
    const limit=45+36*Math.abs(pose[0]-target);
    for(let i=0;i<limit;i++){
      const x=pose[0],y=pose[1],dx=target-x;
      if(Math.abs(dx)<.035)return;
      const dt=Math.min(1/60,Math.abs(dx)/2.12),err=Math.sign(dx)*Math.PI/2-pose[3];
      e.player_tick(dt,1,Math.atan2(Math.sin(err),Math.cos(err))/(dt*1.7),0);
      assert.ok(pose[1]>=-.101&&pose[1]<.435&&Math.abs(pose[0]-x)<.055);
      meters+=Math.abs(pose[0]-x);ticks++;worst=Math.max(worst,Math.abs(pose[1]-y));
    }
    assert.fail('blocked at '+pose.slice(0,3)+' heading to '+target);
  }
  for(const site of yards)for(const dz of [-32,-20,-16,-6,0,6,16,20,32])for(const delta of [-.4,0,.4]){
    const z=site.z+dz+delta,x=margin(z)-1.23;
    assert.equal(e.reset_player(x,.43,z,Math.PI/2,0),1);
    const target=dz===0?2390.18:Math.abs(dz)===6?2393.73:2401;
    go(target);
    assert.ok(Math.abs(pose[1]-(target===2401?-.10:.43))<.003);
    go(x);assert.ok(Math.abs(pose[1]-.43)<.002);trips++;
  }
  assert.ok(trips===54&&meters>800&&worst>.26&&worst<.28);
  t.diagnostic(JSON.stringify({trips,meters,ticks,worst}));
});

test('the old earth is covered by a continuous real floor after removing every furnishing',t=>{
  const bare={...scene,packed:scene.packed.slice()},all=new Set(yards.flatMap(s=>s.streetObjects.flatMap(o=>o.instanceRefs)));
  for(const site of yards)for(let i=site.start;i<site.start+site.count;i++)
    if(all.has(scene.objects[i].id))bare.packed[26*i+17]=0;
  upload(e,bare);
  try{
    let samples=0;
    for(const site of yards){
      const i=scene.objects.findIndex(o=>o.id===site.id+'/rear-step'),step=scene.packed.subarray(26*i,26*i+26);
      for(let z=step[2]-step[5]+.02;z<step[2]+step[5]-.02;z+=.075){
        for(let x=margin(z)-.10;x<2399.95;x+=.113){
          const y=e.floor_height(x,z,.91,1.4);
          const bevel=x>2398.48&&Math.abs(z-step[2])<step[5]-.05;
          const expected=bevel?.43-(x-2398.48)*.27/1.47:.43;
          assert.ok(Math.abs(y-expected)<.001,'yard edge '+[x,z,y,expected]);samples++;
        }
      }
    }
    assert.ok(samples>250000);t.diagnostic(JSON.stringify({samples}));
  }finally{upload(e,scene);}
});

test('all posts and lights meet the true underside of the pitched striped canopies',()=>{
  for(const site of yards){
    const pieces=scene.objects.slice(site.start,site.start+site.count);
    const supports=pieces.filter(o=>o.id.includes('/upright-')||o.id.endsWith('/task-light'));
    assert.equal(supports.length,5);
    for(const o of supports){
      const v=o.values,panel=pieces.find(q=>q.id.includes('/cover-')&&Math.abs(q.values[2]-v[2])<=q.values[5]);
      const roof=panel.values,top=v[1]+v[4];
      for(const x of [v[0]-v[3],v[0]+v[3]]){
        const mid=roof[1]+(x-roof[0])*Math.tan(roof[25]),half=roof[4]/Math.cos(roof[25]);
        assert.ok(top>mid-half+.01&&top<mid+half-.01,o.id);
      }
      if(o.id.includes('/upright-'))assert.ok(Math.abs(v[1]-v[4]-.43)<.001);
    }
  }
});

test('longitudinal walks clear all four tips of the diagonal loading aprons, not just their cross sections',t=>{
  const pose=new Float32Array(e.memory.buffer,e.state_ptr(),8);
  let traversals=0,meters=0;
  for(const site of yards){
    const i=scene.objects.findIndex(o=>o.id===site.id+'/rear-step'),step=scene.packed.subarray(i*26,i*26+26);
    for(const d of [1,-1])for(const x of [2397.10,2397.90,2398.19,2398.35,2398.47,2398.67,2399.20,2399.91,2400.20]){
      const z=step[2]-step[5]*d;
      const widths=x>=2398.48&&x<=2399.95?[5,15]:[5];
      for(const width of widths){
        const a=z-width*d,b=z+(width===5?8:15)*d,y=e.floor_height(x,a,.61,1.55);
        assert.equal(e.reset_player(x,y,a,d>0?Math.PI:0,0),1);
        for(const target of [b,a]){
          let stopped=0;
          for(let n=0;n<1200&&Math.abs(target-pose[2])>=.065;n++){
            const yaw=(target>pose[2]?Math.PI:0)-pose[3],prev=pose[2];
            e.player_tick(1/60,1,Math.atan2(Math.sin(yaw),Math.cos(yaw))*60/1.7,0);
            const delta=Math.abs(pose[2]-prev);
            if(delta<.002)stopped++;
            assert.ok(stopped<=5&&delta<.055,'wedge tip '+[x,pose[2],target]);
            meters+=delta;
          }
          assert.ok(Math.abs(target-pose[2])<.065);traversals++;
        }
      }
    }
  }
  assert.equal(traversals,96);t.diagnostic(JSON.stringify({traversals,meters}));
});
