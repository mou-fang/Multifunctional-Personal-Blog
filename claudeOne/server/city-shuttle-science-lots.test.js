'use strict';
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const Audit=require('../js/city-shuttle-city-audit');

// Match the Worker dependencies that switch the shipped city from the legacy line to the loops.
for(const module of ['rail-loops','rail-world','rail-events'])require('../js/city-shuttle-'+module);
const Scene=require('../js/city-shuttle-scene');
const root=path.resolve(__dirname,'..');
const N='metro/block-fabric-science-north/';
const S='metro/block-fabric-science-south/';
// Existing lot inventory, not an index manufactured from the observed boundaries.
const ids=[N+'south-bookstore',N+'south-makers',S+'north-wall',S+'east-tower'];
const oldArea=[139*42,153*40,367*47,61*123];
const round=n=>+n.toFixed(3);
const area=p=>p.reduce((total,a,i)=>{const c=p[(i+1)%p.length];return total+a[0]*c[1]-a[1]*c[0];},0)/2;
const same=(a,c)=>a[0]===c[0]&&a[1]===c[1];
const turn=(a,c,d)=>(c[0]-a[0])*(d[1]-c[1])-(c[1]-a[1])*(d[0]-c[0]);
const normalise=v=>[round(v[0]),round(v[2])];

function auditBoundary(scene,id){
  const mesh=[];
  scene.objects.forEach((o,i)=>{
    if(o.id!==id&&!(o.id.startsWith(id+'-exterior-')))return;
    // Use actual WebGL2 source positions, not the footprint inputs or a separate geometry copy.
    const stride=Scene.STRIDE,v=Array.from(scene.packed.subarray(i*stride,(i+1)*stride));
    assert.equal(v[16],3,o.id+' not a rendered triangle');
    assert.equal(v[17],1,o.id+' not a colliding exterior wall');
    mesh.push({id:o.id,points:[v.slice(0,3),v.slice(3,6),v.slice(6,9)]});
  });
  assert(mesh.length>0,id);
  const floorY=round(Math.min(...mesh.flatMap(m=>m.points.map(p=>p[1]))));
  const edges=mesh.map(m=>({id:m.id,p:m.points.filter(p=>round(p[1])===floorY).map(normalise)})).filter(e=>e.p.length===2);
  const first=edges.find(e=>e.id===id);
  assert.ok(first,id+' stale boundary reference');
  const words=new Set(), ring=[];
  for(let e=first;!words.has(e);){
    ring.push(e.p[0]);words.add(e);
    const next=edges.filter(r=>same(r.p[0],e.p[1]));
    assert.equal(next.length,1,id+' forked or open perimeter');
    e=next[0];
  }
  assert.equal(words.size,edges.length,id+' separate pieces were not a single first floor');
  assert.equal(mesh.length,edges.length*2,id+' unmatched sides');
  // Real, ear-clipped load-bearing deck: a centroid-fan area may look similar, so check sample
  // support with WASM in both the roof interior and the four visibly removed placement corners.
  const roof=scene.objects.filter(o=>o.id.startsWith(id+'-deck-'));
  const capArea=roof.reduce((a,o)=>a+Math.abs(area([o.values.slice(0,3),o.values.slice(3,6),o.values.slice(6,9)].map(p=>[p[0],p[2]]))),0);
  assert.equal(roof.length,ring.length-2,id+' incorrect deck triangulation');
  assert.ok(Math.abs(capArea-area(ring))<.04,id+' cap fills the uncovered corner');
  return {id,firstFloor:ring,floorY,boundaryRef:first.id};
}
async function collision(scene){
  const wasm=fs.readFileSync(path.join(root,'js/city-shuttle-engine-url.js'),'utf8').match(/"([^"]+\.wasm)"/)[1];
  const {instance:{exports:e}}=await WebAssembly.instantiate(fs.readFileSync(path.join(root,wasm)));
  const itemCount=scene.objects.filter(o=>o.values[17]>.5).length;
  const ptr=e.scene_buffer(itemCount), stride=Scene.STRIDE;
  assert.ok(ptr);
  const memory=new Float32Array(e.memory.buffer,ptr,itemCount*stride);
  let i=0;
  for(let j=0;j<scene.packed.length;j+=stride)if(scene.packed[j+17]>.5){
    memory.set(scene.packed.subarray(j,j+stride),i);
    i+=stride;
  }
  assert.equal(e.scene_commit(itemCount),itemCount);
  return e;
}
const routes=[
  {name:'沿北侧临街台地',p:[[-744,-1076.5],[-335,-1076.5]]},
  {name:'书店原门头进路',p:[[-658,-1062.35],[-658,-1074.7]]},
  {name:'创客馆原门头进路',p:[[-447,-1062.35],[-447,-1074.7]]},
  {name:'旧临街路到 L 形转角',p:[[-549,-1076],[-585,-1076],[-598,-1087.3],[-600,-1092.6]]},
  {name:'经老巷到 U 形后院',p:[[-545,-1062.35],[-545,-1128],[-475,-1128],[-475,-1112.5]]},
  {name:'双院长楼西折角',p:[[-731,-1020],[-731,-1008.9]]},
  {name:'东塔弧角前庭',p:[[-351,-947],[-351,-861.5],[-361,-861.5]]},
  {name:'原社区超市门头',p:[[-656,-944],[-656,-961]]}
];
function waypointTest(e,route){
  const pts=route.p;
  const floor=(x,z)=>e.floor_height(x,z,3,4);
  let total=0,probes=0;
  for(let i=1;i<pts.length;i++){
    const [a,b]=[pts[i-1],pts[i]],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    total+=length;
    const n=Math.ceil(length/.50);
    for(let q=0;q<=n;q++){
      for(const offset of [-.49,0,.49]){
        const x=a[0]+dx*q/n-dz*offset/length,z=a[1]+dz*q/n+dx*offset/length,y=floor(x,z);
        assert(y>.1&&y<.55,route.name+' ground '+[x,y,z]);
        for(const h of [.30,.72,1.14,1.54]){
          assert.equal(e.static_space_clear(x,y+h,z,.24),1,route.name+' obstruction '+[x,y+h,z]);
          probes++;
        }
      }
    }
  }
  const [x,z]=pts[0],dt=1/60;
  assert.equal(e.reset_player(x,floor(x,z),z,0,0),1,route.name+' invalid start');
  const state=new Float32Array(e.memory.buffer,e.state_ptr(),8);
  assert(Math.hypot(x-state[0],z-state[2])<.002,route.name+' changed start');
  let ticks=0;
  for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i],a=pts[i-1],length=Math.hypot(x-a[0],z-a[1]);
    const n=Math.ceil((length/2.08+1)/dt);
    for(let j=0;j<n&&Math.hypot(x-state[0],z-state[2])>.044;j++){
      const yaw=Math.atan2(x-state[0],state[2]-z);
      const delta=Math.atan2(Math.sin(yaw-state[3]),Math.cos(yaw-state[3]));
      e.player_tick(dt,1,delta/(dt*1.7),0);
      assert.equal(state[7],0,route.name+' player collision '+[state[0],state[1],state[2]]);
      ticks++;
    }
    assert(Math.hypot(x-state[0],z-state[2])<.045,route.name+' only reached '+[state[0],state[2]]);
  }
  return {name:route.name,metres:round(total),standingClearanceProbes:probes,nativeWasmPlayerTicks:ticks,goal:[round(state[0]),round(state[1]),round(state[2])]};
}

test('four original science-street lots have one real non-rectangular ground perimeter and keep the walks usable',async(t)=>{
  const scene=Scene.build({render:true});
  const records=ids.map(id=>auditBoundary(scene,id));
  assert.deepEqual(records.map(r=>r.firstFloor.length),[6,8,6,12]);
  assert.deepEqual(records.map(r=>r.floorY),[.36,.36,.36,.36]);
  assert.deepEqual(records.map(({firstFloor:p})=>p.filter((x,i)=>turn(p[(i+p.length-1)%p.length],x,p[(i+1)%p.length])<-.001).length),[1,2,0,0]);
  const ch=records[2].firstFloor,diag=ch.map((x,i)=>[Math.abs(x[0]-ch[(i+1)%ch.length][0]),Math.abs(x[1]-ch[(i+1)%ch.length][1])]).filter(p=>Math.min(...p)>0.02);
  assert.equal(diag.length,2);
  assert.ok(diag.every(([x,z])=>Math.abs(x-z)<.003));
  const areas=records.map((r,i)=>{
    const next=round(area(r.firstFloor));
    assert(next>oldArea[i]*.83&&next<oldArea[i]);
    return {id:r.id,before:oldArea[i],after:next,carved:round(oldArea[i]-next)};
  });
  const worldKey=crypto.createHash('sha256').update(Buffer.from(scene.packed.buffer,scene.packed.byteOffset,scene.packed.byteLength)).digest('hex');
  const manifest={source:Audit.SOURCES.buildings.manifest,scene:worldKey,ids};
  const evidence={source:Audit.SOURCES.buildings.evidence,scene:worldKey,coverage:'partial',records};
  const report=Audit.report({worldKey,manifests:{buildings:manifest},evidence:{buildings:evidence}});
  assert.deepEqual([report.buildings.observed,report.buildings.observedNonRectangular,report.buildings.share,report.buildings.status],[4,4,null,'incomplete']);
  assert.deepEqual(report.buildings.errors,['missing-or-incomplete-evidence']);
  const e=await collision(scene);
  await t.test('shaped walls stop WASM sweeps and roofs support feet without filling the four cutouts',()=>{
    for(const [i,{id,firstFloor:ring}] of records.entries()){
      // Check midpoint of each rendered edge, including all eight actual curved edges.
      ring.forEach(([x,z],j)=>{
        const p=ring[(j+1)%ring.length],mid=[(x+p[0])/2,(z+p[1])/2];
        assert.equal(e.static_space_clear(mid[0],2.4,mid[1],.13),0,id+' facet '+j+' has no collision');
      });
      const p=[[-667,-1090],[-470,-1095],[-710,-1001],[-380,-832]][i];
      const cap=e.floor_height(p[0],p[1],160,170);
      assert.ok(Math.abs(cap-[12.36,13.56,43.46,148.36][i])<.005,'missing roof support '+id+': '+cap);
      assert.equal(e.static_space_clear(p[0],1.28,p[1],.23),0,'empty masonry interior '+id);
    }
    for(const [x,z,dx,dz] of [[-601,-1086,-1,0],[-475,-1113.9,0,1],[-731,-1010.3,0,1],[-361,-861.5,-1,0]]){
      assert.equal(e.static_space_clear(x,1.8,z,.28),1,'old box still blocks '+[x,z]);
      assert.ok(Math.abs(e.floor_height(x,z,2,3)-.36)<.002);
      const yaw=Math.atan2(dx,-dz);
      assert.equal(e.reset_player(x,.36,z,yaw,0),1);
      const state=new Float32Array(e.memory.buffer,e.state_ptr(),8);
      let wall=false;
      for(let j=0;j<540;j++){
        e.player_tick(1/60,1,0,0);
        if(!state[7])continue;
        wall=true;break;
      }
      assert.ok(wall,'walked through shaped shell '+[x,z]);
      assert.ok(Math.hypot(state[0]-x,state[2]-z)>1,'hit old rectangular barrier at '+[x,z]);
    }
  });
  let solidInteriorProbes=0;
  await t.test('diagonal shoulders and the curved inside do not admit a hidden floor-level spawn',()=>{
    function inside(ring,x,z){
      let ok=false;
      for(let i=0,j=ring.length-1;i<ring.length;j=i++){
        const [a,b]=ring[i],[c,d]=ring[j];
        if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)ok=!ok;
      }
      return ok;
    }
    for(const {id,firstFloor:p} of records){
      const [west,east,north,south]=[
        Math.min(...p.map(q=>q[0])),Math.max(...p.map(q=>q[0])),
        Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[1]))
      ];
      for(let x=west+.125;x<east;x+=.5)for(let z=north+.125;z<south;z+=.5)if(inside(p,x,z)){
        for(const y of [.72,1.48,3.82]){
          assert.equal(e.static_space_clear(x,y,z,.22),0,id+' hollow masonry '+[x,y,z]);
          solidInteriorProbes++;
        }
      }
    }
    // Previously clear at both heights because it fell inside the visual wall but outside
    // the single conservative diagonal core; all normal reset offsets are inside the lot.
    assert.equal(e.static_space_clear(-732.375,1.48,-1001.375,.22),0);
    assert.equal(e.reset_player(-732.375,.36,-1001.375,0,0),0,'spawn entered a closed chamfer');
    assert(solidInteriorProbes>400000);
  });
  const walking=[];
  await t.test('street links, retail approaches and all four open corners are physically traversable',()=>{
    routes.forEach(r=>walking.push(waypointTest(e,r)));
  });
  if(process.env.CS_SCIENCE_EVIDENCE)fs.writeFileSync(process.env.CS_SCIENCE_EVIDENCE,JSON.stringify({
    scope:'The four changed lots, not the city-wide census',worldKey,manifest,evidence,areas,solidInteriorProbes,walking,
    renderObjects:scene.objects.length,solidObjects:scene.objects.filter(o=>o.values[17]>.5).length
  },null,2)+'\n');
});
