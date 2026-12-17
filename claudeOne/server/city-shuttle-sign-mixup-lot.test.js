'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const Scene=require('../js/city-shuttle-scene'),G=require('../js/city-shuttle-geometry'),
  Life=require('../js/city-shuttle-life'),District=require('../js/city-shuttle-neighborhoods'),
  S=require('../js/city-shuttle-sign-mixup'),Lot=require('../js/city-shuttle-sign-mixup-lot'),
  E=require('../scripts/city-shuttle-clearance.cjs'),N=S.N;
function geo(fn){const b=new G.Builder('sign-audit');fn(b);return b.finish().objects;}
const art=geo(b=>b.site('kit','kit',0,0,'',()=>Lot.staticArt(b)));
const shape=(a,tag)=>{const o=a.find(v=>v.id.endsWith('/'+tag));assert.ok(o,tag);return o.values.map(Math.fround);};
const bnd=(a,tag)=>E.envelope(shape(a,tag));
function meet(a,b){return [0,1,4].every((i,j)=>a[i]<=b[[2,3,5][j]]+.001&&b[i]<=a[[2,3,5][j]]+.001);}
let cached=null;
function engine(){
  if(cached)return cached;
  const p=path.join(__dirname,'..',fs.readFileSync(path.join(__dirname,'../js/city-shuttle-engine-url.js'),'utf8').split('"')[1]);
  const e=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(p))).exports;
  const a=Scene.buildPacket().packed,s=Scene.STRIDE;
  let n=0;for(let i=17;i<a.length;i+=s)if(a[i]>.5)n++;
  const ptr=e.scene_buffer(n),solids=new Float32Array(e.memory.buffer,ptr,n*s);
  for(let i=0,j=0;i<a.length;i+=s)if(a[i+17]>.5){solids.set(a.subarray(i,i+s),j);j+=s;}
  assert.equal(e.scene_commit(n),n);cached=e;return e;
}
const xy=p=>Array.isArray(p)?{x:p[0],z:p[1]}:p;
function walk(e,d){
  const pos=new Float32Array(e.memory.buffer,e.state_ptr(),8),p=xy(d);
  let traveled=0;
  for(let i=0;i<950;i++){
    const [x,y,z,yaw]=pos,r=Math.hypot(x-p.x,z-p.z);if(r<.085)return traveled;
    const error=Math.atan2(p.x-x,z-p.z)-yaw;
    e.player_tick(1/60,r>.32?17:1,Math.atan2(Math.sin(error),Math.cos(error))*60/1.7,0);
    assert.ok(Math.abs(y-pos[1])<=.055,JSON.stringify({p,y,at:[...pos].slice(0,3)}));
    traveled+=Math.hypot(x-pos[0],z-pos[2]);
  }
  assert.fail(JSON.stringify({p,at:[...pos].slice(0,3)}));
}
function live(w){
  return geo(b=>Lot.geometry(b,{world:()=>w,takeSounds:()=>[]},[S.FIELD.x,1.8,S.FIELD.z],1,false,null,()=>S.Y));
}
test('the real existing noodle front and broad through arcade stay, and all five work points are on the original native floor',()=>{
  const e=engine(),start=Scene.PLAYER_SPAWNS.find(v=>v.id===S.ARRIVAL_ID);
  assert.ok(start&&Scene.PLAYER_SPAWNS.every(v=>v.id!==S.ID));
  const oldShop=geo(b=>District.author(b));
  const front=shape(oldShop,'noodle-west-front'),house=shape(oldShop,'west-shop-sign');
  assert.deepEqual(front.slice(0,3),[-488,Math.fround(2.4),1371]);
  assert.deepEqual(house.slice(0,3),[-489,Math.fround(5.4),1377]);
  assert.equal(e.reset_player(start.x,start.y,start.z,start.yaw,start.pitch),1);
  let m=0;
  for(const p of [...S.ACCESS,N.rack,N.mount,N.cook,N.serve,[-497.93,1391.2],[-506.12,1403.72],start])m+=walk(e,p);
  assert.ok(m>74&&m<105,m);
  for(const p of Object.values(N)){
    const y=e.floor_height(p.x,p.z,1.2,1.8);assert.ok(Math.abs(y-S.Y)<.005,y);
    for(const h of [.34,.72,1.30,1.60])assert.equal(e.static_space_clear(p.x,y+h,p.z,.280),1);
  }
  for(const x of [-498.0,-496.7,-495.6])for(let i=0;i<=63;i++){
    const z=1383+i*.25,y=e.floor_height(x,z,1.24,1.9);
    assert.equal(e.static_space_clear(x,y+1.07,z,.310),1);
  }
});
test('the real signs have connected hinges and tables; the soup bowl is open and the dry dish has a visibly different silhouette',()=>{
  const link=bnd(art,'mixup-jig-crosshead');
  assert.ok(meet(link,bnd(art,'mixup-jig-upright')));
  for(const side of [-1,1])assert.ok(meet(link,bnd(art,'mixup-jig-handle-'+side)));
  for(const table of ['letter-rack','cook-table','serving-lip']){
    const counter=bnd(art,'mixup-'+table+'-counter');
    for(const x of [-1,1])for(const z of [-1,1])assert.ok(meet(counter,bnd(art,'mixup-'+table+'-leg-'+x+'-'+z)));
  }
  const base=S.create().world();
  for(const kind of ['soup','dry']){
    for(const a of [0,Math.PI*.4,Math.PI*.8,Math.PI]){
      const w={...base,phase:'hang',chosen:kind,angle:a},placed=live(w);
      const plate=shape(placed,'physical-turn-letter-enamel');
      assert.ok(Math.abs(Math.atan2(Math.sin(plate[6]-Lot.JIG.yaw-a),Math.cos(plate[6]-Lot.JIG.yaw-a)))<.00001);
      const str=shape(placed,'physical-turn-letter-ink-0-1');
      assert.ok((str[0]-plate[0])*Math.sin(plate[6])+(str[2]-plate[2])*Math.cos(plate[6])>.033);
    }
    const placed=live({...base,kind,posted:kind,showBowl:kind,phase:'result'});
    const plate=bnd(placed,'posted-trial-enamel-enamel');
    for(const side of [-1,1])assert.ok(meet(plate,bnd(art,'mixup-slot-pin-'+side)));
    const body=bnd(placed,kind==='soup'?'real-portion-white-bowl':'real-portion-blue-tray'),serve=bnd(art,'mixup-serving-lip-counter');
    assert.ok(meet(body,serve));
    if(kind==='soup'){
      assert.ok(shape(placed,'real-portion-open-side-a-1')[16]===3);
      assert.ok(bnd(placed,'real-portion-broth')[4]>bnd(placed,'real-portion-white-bowl')[5]);
      assert.ok(placed.some(o=>o.id.endsWith('/real-portion-steam-0')));
    }else{
      assert.ok(shape(placed,'real-portion-wide-ribbon-5')[16]===0);
      assert.ok(!placed.some(o=>o.id.includes('-broth')));
    }
  }
});
test('the same original cook-lane resident approaches, orders, and leaves either of the two real routes with no snap',()=>{
  const e=engine(),hooks={ground:(x,z,h)=>e.floor_height(x,z,h,1.75),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)};
  for(const west of [true,false]){
    const g=S.create(),w=new Life.World({signMixup:g});
    w.people=w.people.filter(a=>a.path?.id===S.GUEST_ROUTE);
    if(!west)w.signAnchors[1].gate.accepts=()=>false;
    if(west)w.meteor={pedestrianHazard:()=>w.time>18?{x:2490,z:-2250,y:.36,radius:24,hurry:true}:null};
    let p=N.watch,previous=null,max=0,visitor=false,doneAt=null,returning=false,ended=false;
    function tap(k){const q=g.view();assert.ok(q?.[k.toLowerCase()],q?.line);assert.ok(g.act({key:k,at:q.at,serial:q.serial},p));}
    function move(q){p=q;g.update(p,0,0,false,w.signGuest());}
    for(let i=0;i<1000;i++){
      w.time+=.10;w.walk(.10,hooks,[p.x,p.y+1.65,p.z],null,null,{minutes:730});
      const old=w.signGuest(),person=w.people.find(k=>old?.id===k.id);
      if(person){
        if(previous?.id===person.id)max=Math.max(max,Math.hypot(person.pose.x-previous.x,person.pose.z-previous.z));
        previous={id:person.id,x:person.pose.x,z:person.pose.z};
        if(old.phase==='dwell')visitor=true;
        if(old.phase==='return')returning=true;
      }
      g.update(p,.10,0,false,old);
      if(i===62)tap('E');
      if(i===117){move(N.rack);tap('E');}
      if(i===134){move(N.mount);tap('F');}
      if(i===144)tap('E');
      if(i===156){move(N.cook);tap('E');}
      if(!doneAt&&i>174&&old?.phase==='dwell'){
        move(N.serve);tap('E');doneAt=w.time;
        assert.equal(old.id,S.GUEST_ROUTE+'-0');
      }
      if(doneAt&&!w.activityAnchors.active.has(S.GUEST_ROUTE+'-0')){ended=true;break;}
    }
    assert.ok(visitor&&returning&&ended&&max<.144,JSON.stringify({west,visitor,returning,ended,max}));
    assert.ok(doneAt<(west?31:74),doneAt);
    assert.deepEqual(g.takeLedger(),{v:1,rev:1,kind:'soup',seen:false});
    if(west){
      move({x:-506.12,y:.4,z:1403.72});move(N.serve);
      assert.equal(g.view().e,'亮出留下的碗招呼');tap('E');
      assert.equal(g.takeLedger(),null);
      let returningGuest=null;
      for(let i=0;i<825;i++){
        w.time+=.10;w.walk(.10,hooks,[p.x,p.y+1.65,p.z],null,null,{minutes:730});
        const old=w.signGuest();g.update(p,.10,0,false,old);
        if(g.view()?.phase==='revisit'&&g.view().e){
          returningGuest=old;tap('E');break;
        }
      }
      assert.equal(returningGuest?.id,S.GUEST_ROUTE+'-2');
      assert.deepEqual(g.takeLedger(),{v:1,rev:2,kind:'soup',seen:true});
    }
  }
});
test('the old guest turns back on the physical path for a real local hazard or a player who actually leaves',()=>{
  const e=engine(),hooks={ground:(x,z,h)=>e.floor_height(x,z,h,1.75),clear:(x,y,z,r)=>e.static_space_clear(x,y,z,r)};
  for(const cause of ['nearby','leave','rain']){
    const sign=S.create(),world=new Life.World({signMixup:sign});
    world.people=world.people.filter(p=>p.path?.id===S.GUEST_ROUTE);
    let p=N.watch,threat=false,rain=0,slotId=null,stepMax=0,last=null,returning=false,ended=false;
    for(let i=0;i<620;i++){
      if(cause==='nearby'&&threat)world.meteor={pedestrianHazard:()=>({x:N.serve.x,z:N.serve.z,y:N.serve.y,radius:12,hurry:false})};
      const weather={rain};
      world.time+=.10;world.walk(.10,hooks,[p.x,p.y+1.65,p.z],null,weather,{minutes:721});
      const g=world.signGuest(),active=world.activityAnchors.active.get(slotId),trip=active?.activityTrip;
      const v=sign.update(p,.10,rain,false,g);
      if(i===62)assert.ok(sign.act({key:'E',at:v.at,serial:v.serial},p));
      if(!slotId&&g?.phase==='approach')slotId=g.id;
      if(i===108&&slotId){
        if(cause==='nearby')threat=true;
        else if(cause==='rain')rain=.81;
        else p={x:-508.12,y:.40,z:1403.72};
      }
      if(active&&last){
        const d=Math.hypot(active.pose.x-last.x,active.pose.z-last.z);stepMax=Math.max(stepMax,d);
      }
      if(active)last={...active.pose};else last=null;
      if(trip?.phase==='return')returning=true;
      if(returning&&!active){ended=true;break;}
    }
    assert.ok(slotId&&returning&&ended&&stepMax<.165,JSON.stringify({cause,slotId,returning,ended,stepMax}));
    assert.equal(sign.takeLedger(),null);
  }
});
