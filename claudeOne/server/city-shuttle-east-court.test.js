'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const T=require('../js/city-shuttle-east-court'),G=require('../js/city-shuttle-geometry');
const Scene=require('../js/city-shuttle-scene'),S=Scene.build({render:true});
const C=require('../scripts/city-shuttle-clearance.cjs');
const {survey,defaultPlan}=require('../scripts/city-shuttle-vacancy.cjs');
const base=path.join(__dirname,'..');
const engine=fs.readFileSync(path.join(base,'js/city-shuttle-engine-url.js'),'utf8').match(/"([^"]+\.wasm)"/)[1];
const E=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(path.join(base,engine)))).exports;
const solids=S.objects.filter(o=>o.values[17]>.5).length,ptr=E.scene_buffer(solids);
assert.ok(ptr);
const mem=new Float32Array(E.memory.buffer,ptr,solids*Scene.STRIDE);
for(let i=0,j=0;i<S.packed.length;i+=Scene.STRIDE)if(S.packed[i+17]>.5){
  mem.set(S.packed.subarray(i,i+Scene.STRIDE),j);j+=Scene.STRIDE;
}
assert.equal(E.scene_commit(solids),solids);
const floor=(x,z)=>E.floor_height(x,z,.56,1.35);
const view=()=>new Float32Array(E.memory.buffer,E.state_ptr(),8);
const check=(a,b)=>E.static_camera_distance(a.x,a.y,a.z,b.x,b.y,b.z)>.98;
const feet=i=>{
  const [x,z]=T.floorPoint(...T.SPOTS[i]);return {x,y:floor(x,z),z,yaw:T.SPAWN.yaw};
};

test('east market: exactly the two ramp lips may touch inherited architecture',t=>{
  const site=S.sites.find(s=>s.id===T.SPAWN.siteId),prefix=site.id+'/';
  assert.ok(site&&site.count>0&&site.count<=850);
  assert.equal(site.streetObjects.length,T.STOCK.length);
  // The cap is on the compact static packet, not the offline render
  // expansion. Still compare every render byte to production before using it.
  const packet=Scene.buildPacket?Scene.buildPacket():S;
  assert.ok(packet.packed.length/Scene.STRIDE<=460000);
  const render=packet.paintRuns?.length?require('../js/city-shuttle-streets').expandPaint(packet.packed,packet.paintRuns):packet.packed;
  assert.ok(Buffer.from(render.buffer,render.byteOffset,render.byteLength).equals(Buffer.from(S.packed.buffer,S.packed.byteOffset,S.packed.byteLength)));
  const box=v=>C.envelope(new Float32Array(v.values));
  const ext=S.objects.slice(site.start,site.start+site.count);
  const area=C.expand(T.BOUNDS,5),prox=[];
  for(const o of S.objects){
    if(o.id.startsWith(prefix)||o.id==='metro/city-ground/north-east-land')continue;
    const b=box(o);
    if(C.overlap(b,area)&&b[5]>-.18&&b[4]<7)prox.push([o.id,b]);
  }
  const touch=[];
  for(const item of ext){
    assert.ok(item.id.startsWith(prefix));
    const a=box(item);
    for(const [id,b] of prox)if(C.overlap(a,b)&&a[5]>b[4]+.001&&a[4]<b[5]-.001)
      touch.push([item.id,id]);
  }
  assert.deepEqual(touch,['l','r'].map(k=>[prefix+'dock-ramp-'+k,'metro/dock-village/foundation']));
  t.diagnostic(JSON.stringify({total:S.objects.length,solids,added:ext.length,touch}));
});

test('the whole 143 × 76 m parent window, independent continuous bound on any orientation',t=>{
  const q=survey(S,defaultPlan());
  const y=Object.values(q.proofs).find(z=>z.domain.id==='east-port/north-block');
  assert.equal(y.proof,'occupied-any-orientation');assert.deepEqual(y.domain.bounds,T.BOUNDS);
  assert.deepEqual(y.emptyRects,[]);assert.equal(q.audit.count,null);
  assert.ok(q.scope.pending.length>0);
  const own=y.occupiedCentres.filter(pt=>pt.id.startsWith(T.SPAWN.siteId+'/'));
  assert.equal(new Set(own.map(pt=>pt.owner)).size,T.STOCK.length);
  for(const point of y.occupiedCentres){
    assert.equal(S.objects[point.index].id,point.id);
    assert.equal(E.static_space_clear(...point.xyz,.005),0,point.id);
  }
  // Every possible centre of a rotated 15 m square lies inside this
  // inset. For each unit cell, bound all its points by the farthest
  // corner from a *single* solid witness. No lattice-only inference.
  const [left,top,right,bottom]=C.expand(T.BOUNDS,-7.5);
  let max=0,cells=0;
  for(let x=left;x<right;x++)for(let z=top;z<bottom;z++){
    let bound=Infinity;
    for(const {xyz:[a,,b]} of y.occupiedCentres){
      const dx=Math.abs(a-x-.5)+.5,dz=Math.abs(b-z-.5)+.5;
      bound=Math.min(bound,dx*dx+dz*dz);
    }
    assert.ok(bound<7.5*7.5,[x,z,bound]);max=Math.max(max,bound);cells++;
  }
  assert.equal(cells,7808);
  t.diagnostic(JSON.stringify({world:q.worldKey,solidCentres:y.occupiedCentres.length,addedOwners:T.STOCK.length,
    cells,maxDistanceBound:Math.sqrt(max),pending:q.scope.pending.length,count:q.audit.count}));
});

test('all five paths, both directions, centre and six edge bands walk natively, not just point probes',t=>{
  let combos=0,travel=0,ticks=0;
  for(const [k,P] of Object.entries(T.WALKS))for(let i=1;i<P.length;i++)for(const dir of [1,-1])
    for(const offset of [-.65,-.5,-.25,0,.25,.5,.65]){
      const [p,q]=dir===1?[P[i-1],P[i]]:[P[i],P[i-1]],dx=q[0]-p[0],dz=q[1]-p[1],L=Math.hypot(dx,dz);
      const x=p[0]+dz*offset/L,z=p[1]-dx*offset/L,u=x+dx,v=z+dz;
      assert.equal(E.reset_player(x,floor(x,z),z,Math.atan2(dx,-dz),0),1);
      const remaining=()=>Math.hypot(view()[0]-u,view()[2]-v);
      for(let j=0;remaining()>.08&&j<Math.ceil(L*32)+60;j++){
        const [xx,,zz,a]=view(),ad=Math.atan2(u-xx,zz-v)-a;
        E.player_tick(1/60,1,Math.atan2(Math.sin(ad),Math.cos(ad))*60/1.7,0);
        const d=Math.hypot(view()[0]-xx,view()[2]-zz);
        assert.ok(d<.19);
        travel+=d;ticks++;
      }
      combos++;
      assert.ok(remaining()<=.08,JSON.stringify({k,i,dir,offset,position:[...view()].slice(0,3)}));
    }
  assert.ok(combos>=448);t.diagnostic(JSON.stringify({combos,travel,ticks}));
});

test('three actual marks, timing window and real downward crossing; rim and board ricochets are not points',t=>{
  let count=0,contacts=0,valid=0,longest=0;
  for(const [i,[u,v]] of T.SPOTS.entries()){
    const aim=T.idealPower(i),perfect=T.shoot(u,v,aim,i);
    assert.ok(perfect.bankAt<perfect.basketAt&&perfect.basketAt<perfect.land);
    assert.equal(perfect.rimAt,null);
    for(const pt of perfect.arc){
      const [x,y,z]=T.toWorld(...pt);
      // WASM uses box dilation (not a sphere). Check the inscribed core
      // against every static object, and the actual sphere against the rim.
      assert.equal(E.static_space_clear(x,y,z,T.BALL/Math.sqrt(3)),1);
      assert.ok(Math.hypot(Math.hypot(pt[0]-T.HOOP[0],pt[2])-T.RING,y-T.HOOP[1])>=T.TUBE+T.BALL);
    }
    for(let du=-.405;du<=.41;du+=.135)for(let dv=-.405;dv<=.41;dv+=.135)for(let j=0;j<=100;j++){
      const shot=T.shoot(u+du,v+dv,j/100,i);
      if(Math.abs(j/100-aim)<.0601)assert.ok(shot.basketAt);
      if(j===0||j===100)assert.equal(shot.basketAt,null);
      if(shot.rimAt&&!shot.basketAt)contacts++;
      if(shot.basketAt){
        const index=Math.round(shot.basketAt/T.step),a=shot.arc[index-1],b=shot.arc[index];
        assert.ok(a[1]>T.HOOP[1]&&b[1]<=T.HOOP[1]);
        const k=(a[1]-T.HOOP[1])/(a[1]-b[1]);
        assert.ok(Math.hypot(a[0]+k*(b[0]-a[0])-T.HOOP[0],a[2]+k*(b[2]-a[2]))<=T.RING-T.TUBE-T.BALL);
        valid++;
      }
      // The rear weld is a real horizontal bracket, not a hole behind
      // the ring. Verify the complete ball, including rebounding misses.
      const w=T.WELD;
      for(const [a,b,c] of shot.arc)if(a>8&&b<3.18&&b>2.87)
        assert.ok(Math.hypot(Math.max(0,Math.abs(a-w.x)-w.w/2),Math.max(0,Math.abs(b-T.HOOP[1])-w.h/2),
          Math.max(0,Math.abs(c)-w.d/2))>=T.BALL-1e-6);
      const [x,y,z]=shot.arc.at(-1);
      assert.ok(Math.abs(y-T.SPAWN.y-T.BALL)<1e-6&&Math.abs(z)<3.91&&x<9.84);
      count++;longest=Math.max(longest,shot.land);
    }
  }
  assert.ok(contacts>0&&valid>0&&longest<5);
  t.diagnostic(JSON.stringify({count,contacts,valid,longest}));
});

test('stand, face, see, start and release on the same pad; stale inputs and walking away never launch',()=>{
  const api=T.create(),p=feet(0),start=api.view(0,p,check).command;
  for(const q of [null,T.SPAWN,{...p,y:p.y+1},{...p,yaw:p.yaw+Math.PI},feet(1)]){
    assert.equal(api.action(start,.1,q,check),false);
  }
  assert.equal(api.action(start,.1,p,()=>false),false);
  assert.ok(api.action(start,.2,p,check));assert.ok(!api.action(start,.22,p,check));
  const command=api.view(.23,p,check).command;
  assert.ok(!api.action(command,.5,feet(1),check));
  assert.ok(!api.action(command,.8,p,check));
  const state=api.view(.81,p,check);
  assert.equal(state.shots,0);assert.equal(state.kind,'ready');
  assert.ok(api.action(state.command,1,p,check));assert.equal(api.view(11.02,p,check).kind,'ready');
});

test('five attempts: repeat a pad, fill the last bowl late, or make all three early; replay is explicit',()=>{
  for(const sequence of [[0,0,0,0,0],[0,2,-1,2,1],[0,1,2,1,0]]){
    let t=0,mask=0,score=0,bells=0,attempts=0;
    const api=T.create();
    for(const index of sequence){
      const i=Math.max(0,index),p=feet(i),open=api.view(t,p,check).command;
      assert.ok(api.action(open,t,p,check));t+=(index<0?.01:T.idealPower(i))*T.period;
      const command=api.view(t,p,check).command;
      assert.ok(api.action(command,t,p,check));assert.ok(!api.action(command,t,p,check));
      assert.equal(api.view(t+.1,p,check).command,null);
      if(index>=0){mask|=1<<index;score++;}
      attempts++;
      // Step off the original mark during flight; the score belongs to launch.
      const other=feet((i+1)%3),out=api.view(t+1.36,other,check);
      const b=new G.Builder('probe'),audio=[];
      api.draw([other.x,1.52,other.z],t+1.36,true)(b,audio);
      const data=b.finish();
      assert.equal(data.objects.filter(o=>o.id.includes('/rice-')&&o.values[12]>0).length,((mask&1)>0)+((mask&2)>0)+((mask&4)>0));
      assert.ok(data.objects.every(o=>o.values[17]===0&&o.values[0]>1500));
      bells+=audio.filter(a=>a.id==='east-port-court-rice').length;
      if(index>=0)assert.equal(out.score,score);
      t+=6;
      const after=api.view(t,other,check);
      assert.equal(after.lit,mask);assert.equal(after.shots,attempts);assert.equal(after.score,score);
    }
    assert.equal(bells,mask===7?1:0);
    const p=feet(0),over=api.view(t+60,p,check);
    assert.equal(over.kind,'replay');assert.equal(over.lit,mask);
    assert.ok(api.action(over.command,t+61,p,check));
    const reset=api.view(t+61,p,check);assert.equal(reset.shots,0);assert.equal(reset.lit,0);
  }
});
