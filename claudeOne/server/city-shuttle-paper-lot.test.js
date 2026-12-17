'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const Scene=require('../js/city-shuttle-scene'),G=require('../js/city-shuttle-geometry'),
  Actor=require('../js/city-shuttle-actors'),Dogs=require('../js/city-shuttle-dog-models'),
  P=require('../js/city-shuttle-paper-dragon'),L=require('../js/city-shuttle-paper-lot'),
  E=require('../scripts/city-shuttle-clearance.cjs');
const geom=fn=>{const b=new G.Builder('paper-test');fn(b);return b.finish().objects;};
const art=geom(b=>b.site(P.ID,'kit',0,0,'',()=>L.staticArt(b)));
const box=o=>E.envelope(o.values.map(Math.fround)),values=o=>o.values.map(Math.fround),
  at=(items,tag)=>{const o=items.find(o=>o.id.endsWith('/'+tag)||o.id.endsWith(tag));assert.ok(o,tag);return o;};
const xy=p=>Array.isArray(p)?{x:p[0],z:p[1]}:p;
function engine(){
  const wasm=path.join(__dirname,'..',fs.readFileSync(path.join(__dirname,'../js/city-shuttle-engine-url.js'),'utf8').split('"')[1]);
  const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(wasm))).exports;
  const a=Scene.buildPacket().packed,s=Scene.STRIDE;
  let n=0;for(let i=17;i<a.length;i+=s)if(a[i]>.5)n++;
  const ptr=e.scene_buffer(n),solids=new Float32Array(e.memory.buffer,ptr,n*s);
  for(let i=0,j=0;i<a.length;i+=s)if(a[i+17]>.5){solids.set(a.subarray(i,i+s),j);j+=s;}
  assert.equal(e.scene_commit(n),n);return e;
}
function walk(e,p){
  let m=0;
  const a=new Float32Array(e.memory.buffer,e.state_ptr(),8);
  for(let n=0;n<1050;n++){
    const x=a[0],z=a[2],y=a[1],r=Math.hypot(p.x-x,p.z-z);
    if(r<=.100)return m;
    const delta=Math.atan2(p.x-x,z-p.z)-a[3];
    e.player_tick(1/60,r>.32?17:1,Math.atan2(Math.sin(delta),Math.cos(delta))*60/1.7,0);
    m+=Math.hypot(a[0]-x,a[2]-z);
    assert.ok(Math.abs(a[1]-y)<.22);
  }
  assert.fail(JSON.stringify({p,m,actual:[...a].slice(0,4)}));
}
const disc=(q,s,r)=>q[0]<s.x+r&&q[2]>s.x-r&&q[1]<s.z+r&&q[3]>s.z-r;
const volume=(world,Actors=null,D=null)=>{
  const s={takeSounds:()=>[],world:()=>world};
  return geom(b=>L.draw(b,[],s,[P.FIELD.x,1.8,P.FIELD.z],world.t,false,Actors,D,()=>P.Y));
};
test('the six stations are reachable from the old Powder Noodle start and leave both existing walkways physically clear',()=>{
  const e=engine(),s=Scene.PLAYER_SPAWNS.find(p=>p.id===P.ARRIVAL_ID),q=P.N;
  const court=(x,z)=>e.floor_height(x,z,1.55,1.3);
  assert.ok(s&&s.id==='oldtown-crooked-arcade'&&Scene.PLAYER_SPAWNS.every(v=>v.id!==P.ID));
  assert.equal(e.reset_player(s.x,s.y,s.z,s.yaw,s.pitch),1);
  let distance=0;
  const tour=[...P.ACCESS,q.gate,[-129.80,1505.85],q.sweep,[-120.35,1505.22],[-115.59,1503.63],q.bin,q.hat,q.ribbon];
  for(const p of tour)distance+=walk(e,xy(p));
  assert.ok(distance>525&&distance<575,distance);
  const aside=[-119.68,1501.69],corner=[-132.2,1503.76],out=[-151.06,1509.5];
  assert.ok(Math.hypot(out[0]-P.FIELD.x,out[1]-P.FIELD.z)>20);
  for(const p of [aside,corner,out,corner,aside,q.ribbon,aside,corner,out,corner,aside,q.hat])distance+=walk(e,xy(p));
  const bench=art.map(o=>[o.id,box(o)]).filter(([,b])=>b[5]>.315+.13);
  for(const p of Object.values(q)){
    const y=court(p.x,p.z);
    assert.ok(Math.abs(y-P.Y)<.008,JSON.stringify({p,y}));
    for(const h of [.32,.86,1.48])assert.equal(e.static_space_clear(p.x,y+h,p.z,.278),1);
    for(const [id,b] of bench)if(b[5]-b[4]>.1)assert.ok(!disc(b,p,.278),JSON.stringify({id,p}));
  }
  for(const z of [1496.74,1497.3,1497.86,1497.982,1508.14,1508.70,1509.26])
    for(let i=0;i<=154;i++){
      const x=-147+38*i/154,y=court(x,z);assert.ok(Math.abs(y-P.Y)<.09,JSON.stringify({x,z,y}));
      for(const [id,b] of bench)assert.ok(!disc(b,{x,z},.29),JSON.stringify({id,x,z}));
    }
});
test('Float32 vehicle and brushes stay in the service strip and avoid authored fixtures',()=>{
  const def=P.create({seed:123}).world(),staticTall=art.map(o=>[o.id,box(o)]).filter(([,b])=>b[5]>.445);
  let count=0;
  const length=P.PATH.slice(1).reduce((d,p,i)=>d+Math.hypot(p[0]-P.PATH[i][0],p[1]-P.PATH[i][1]),0);
  for(let i=0;i<=345;i++){
    const cart=P.routeAt(length*i/345),world={...def,phase:'sweep',t:i/57,cart,running:true,brush:i%2?1:-1},draw=volume(world);
    for(const o of draw.filter(o=>o.id.includes('/paper-cart-'))){
      const a=box(o);assert.ok(a[1]>1499.5&&a[3]<1506.1,JSON.stringify({id:o.id,i,a}));
      assert.ok(a[4]>=P.Y-.018,JSON.stringify({id:o.id,i,a}));
      if(a[5]>.445)for(const [id,b] of staticTall)
        assert.ok(a[0]>=b[2]||b[0]>=a[2]||a[1]>=b[3]||b[1]>=a[3]||a[4]>=b[5]||b[4]>=a[5],JSON.stringify({id,part:o.id,i,a,b}));
      count++;
    }
  }
  assert.equal(count,346*26);
  const cross=box(at(art,'paper-wind-crossbar'));
  for(const side of [-1,1]){
    const rail=box(at(art,'paper-wind-rail-'+side));
    assert.ok(cross[0]<rail[2]&&rail[0]<cross[2]&&cross[1]<rail[3]&&rail[1]<cross[3]);
  }
});
test('the retained paper is stitched onto the real hat at every stance or visible in front of the actual window',()=>{
  const cap=P.create({ledger:{v:1,kind:'hat',rev:1}}),window=P.create({ledger:{v:1,kind:'ribbon',rev:1}});
  const pane=box(at(art,'paper-window-display-pane'));
  for(let i=0;i<121;i++){
    const a=volume({...cap.world(),t:i/12,phase:i%2?'watch':'revisit'},Actor,Dogs);
    const knot=values(at(a,'paper-cleanerpaper-hat-knot')),brim=box(at(a,'paper-cleanercap-brim'));
    assert.ok(disc(brim,{x:knot[0],z:knot[2]},.012));
    for(const tag of ['paper-cleanerpaper-kept-hat-tip','paper-cleanerpaper-kept-hat-fold']){
      const point=values(at(a,tag));
      const q=point.slice(0,3).map((v,k)=>(v-knot[k])/knot[k+3]);
      assert.ok(Math.hypot(...q)<1,JSON.stringify({tag,q,frame:i}));
    }
    const b=volume({...window.world(),t:i/12},Actor,Dogs);
    assert.ok(box(at(b,'paper-kept-ribbon'))[1]>pane[3]+.01);
    assert.equal(a.filter(o=>o.id.endsWith('/paper-kept-ribbon')).length,0);
    assert.equal(b.filter(o=>o.id.endsWith('paper-cleanerpaper-hat-knot')).length,0);
  }
});
