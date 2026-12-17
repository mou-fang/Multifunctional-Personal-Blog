"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const G=require("../js/city-shuttle-geometry"),R=require("../js/city-shuttle-river-duty"),
  Visits=require("../js/city-shuttle-street-visits"),Life=require("../js/city-shuttle-life"),Streets=require("../js/city-shuttle-streets"),
  {loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs");
const b=new G.Builder(R.PREFIX);
b.site("original-apron","sample the supported original apron plane",0,0,"",()=>{
  for(const q of R.TYPES)b.part("original-plane-"+q.id,q.x,.215,q.z+3.92,33,.43,22.5,"stone",{material:24});
});
R.author(b);
const e=loadPhysics(b.finish());
const roof=(x,y,z)=>e.static_camera_distance(x,y,z,x,y+24,z)<.985;
const clear=(x,y,z,r)=>e.static_space_clear(x,y,z,r)===1;
const wrap=y=>Math.atan2(Math.sin(y),Math.cos(y));
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
const pos=()=>Array.from(new Float32Array(e.memory.buffer,e.state_ptr(),8));
test("new river work anchors use two separate solid roofs, accessible counters and the open old route",t=>{
  const sites=b.finish().sites,marks=R.anchors();let points=0,steps=0,metres=0,peak=0;
  for(const [i,q] of R.TYPES.entries()){
    const a=marks[i],slot=a.slots[0],site=sites.find(s=>s.id===R.PREFIX+"/"+q.id);
    assert.equal(site.streetObjects.length,3);
    assert.deepEqual(site.streetObjects.map(p=>p.kind),Array(3).fill("street-prop"));
    assert.ok(site.streetObjects.every(o=>o.instanceRefs.length>=4&&o.groundY===R.Y&&o.instanceRefs.every(id=>id.startsWith(site.id+"/"))));
    assert.ok(b.objects.some(o=>o.id===a.facilityId&&o.values[17]>.5));
    for(const x of [-.24,0,.24])for(const z of [-.24,0,.24]){
      const px=slot.pose[0]+x,pz=slot.pose[2]+z;
      assert.ok(roof(px,slot.pose[1]+1.53,pz));assert.ok(clear(px,slot.pose[1]+1.58,pz,.22));points++;
    }
    assert.ok(!roof(q.gate[0],q.gate[1]+1.53,q.gate[2]));
    for(const before of [-3.6,0,3.6]){
      const source=[q.x+before,R.Y,1100],route=[q.gate,...q.inbound,q.pose,...q.outbound,q.gate,source];
      assert.equal(e.reset_player(...source,Math.PI,0),1);
      for(const stop of route){
        let got=false;
        for(let n=0;n<5500;n++){
          const p=pos(),d=dist(p,stop);if(d<.045){got=true;break;}
          const yaw=Math.atan2(stop[0]-p[0],p[2]-stop[2]),dt=1/120;
          e.player_tick(dt,1,wrap(yaw-p[3])/(1.7*dt),0);const end=pos();
          const dy=Math.abs(end[1]-p[1]);assert.ok(dy<.09);
          metres+=dist(end,p);steps++;peak=Math.max(peak,dy);
        }
        assert.ok(got,JSON.stringify({site:q.id,stop,at:pos()}));
      }
    }
  }
  for(const cove of Streets.RIVER_COVES){
    const chime=new Visits.RiverChime(Streets.RIVER_COVES);
    const zone=chime.notes.get("river-chime-"+cove.key).zone;
    for(const q of R.TYPES)assert.ok(Math.hypot(zone.x-q.pose[0],zone.z-q.pose[2])>4.2);
  }
  const w=new Life.World({streetShift:true});
  assert.equal(w.riverStaff.length,7);
  assert.deepEqual(["oldtown-river-shops","oldtown-river-east"].map(id=>w.people.filter(p=>p.path?.id===id).length),[35,32]);
  t.diagnostic(JSON.stringify({points,steps,metres,peak,objects:b.objects.length,originalPeople:w.people.length}));
});
test("a verified wet berth can be entered, but an uncovered or interrupted one releases back to the identical old route",t=>{
  function member(q,id){
    return {id,path:{id:q.route},pose:{x:q.gate[0],y:q.gate[1],z:q.gate[2]},mode:"walk",speed:1.31,travel:0,yaw:Math.PI};
  }
  const dt=.06;let checked=0,early=0;
  for(const q of R.TYPES)for(const scenario of ["dry","wet","closed","broken-roof","hail-on-way","hail-at-counter","clock-ticks-close"]){
    const game=new Visits.ActivityAnchors(R.anchors()),p=member(q,q.id+"-old-route"),context={
      minute:scenario==="closed"?q.hours[1]:930,enabled:true,heavyRain:scenario!=="dry",interrupt:false,
      placement:(_p,r)=>({...r,y:e.floor_height(r.x,r.z,1.12,2)}),
      free:(_p,r)=>[.34,.63,1.04,1.53].every(h=>clear(r.x,r.y+h,r.z,.268)),
      occupy:(u,r)=>{u.pose=r;},covered:scenario==="broken-roof"?()=>false:roof
    };
    let seen=false,arrived=false,tapped=false,frames=0,done=false,steps=0;
    for(let i=0;i<2400;i++){
      const pre=p.activityTrip?.phase,old={...p.pose};
      if(scenario==="hail-on-way"&&i===45||scenario==="hail-at-counter"&&pre==="dwell"&&p.activityTrip.seconds>2.75){
        context.interrupt=true;context.enabled=false;tapped=true;
      }
      if(scenario==="clock-ticks-close"&&pre==="dwell"&&!tapped){context.minute=q.hours[1]+1;tapped=true;}
      const active=game.step(p,dt,context);const delta=Math.hypot(old.x-p.pose.x,old.z-p.pose.z);
      assert.ok(delta<=.0800001);
      if(seen&&!p.activityTrip){done=true;break;}
      if(!active)break;
      seen=true;frames++;if(delta>0)steps++;
      if(game.match(p)){
        arrived=true;
        assert.ok(roof(p.pose.x,p.pose.y+1.53,p.pose.z));
        assert.ok(Math.hypot(p.pose.x-q.pose[0],p.pose.z-q.pose[2])<.000002);
      }
    }
    if(["closed","broken-roof"].includes(scenario)){
      assert.equal(seen,false);assert.equal(game.active.size,0);
    }else{
      assert.equal(done,true,JSON.stringify({scenario,trip:p.activityTrip,p}));
      assert.equal(p.pose.x,q.gate[0]);assert.equal(p.pose.z,q.gate[2]);assert.ok(Math.abs(p.pose.y-q.gate[1])<.00002);
      assert.equal(game.reserved.size,0);assert.equal(game.active.size,0);assert.ok(steps>70);
      if(scenario==="hail-on-way"){assert.equal(arrived,false);early++;}
      else {assert.equal(arrived,true);if(scenario==="hail-at-counter")early++;}
      checked+=frames;
    }
  }
  t.diagnostic(JSON.stringify({checked,early}));
});

test("both rendered duty figures really stand on their shoes and reach different parts of the supported ledge",t=>{
  const A=require("../js/city-shuttle-actors");
  let checked=0,maxReach=0,minToe=Infinity;
  for(const [i,q] of R.TYPES.entries()){
    const a=R.anchors()[i],section=b.finish().sites.find(o=>o.id===R.PREFIX+"/"+q.id);
    const pose=(trip)=>({x:q.pose[0],y:q.pose[1],z:q.pose[2],yaw:Math.PI});
    for(const index of [0,1,4,7,12,17,19,23]){
      const profile=A.PROFILES[index],actions=[];
      for(let n=0;n<21;n++){
        const trip={anchor:a,slot:a.slots[0],phase:"dwell",seconds:n*.17},
          p=pose(trip),actor=new G.Builder("duty");
        assert.ok(R.decorate(trip,p,profile));
        actor.skinPoses=[];actor.skinEye=[p.x,p.y+1.65,p.z+3.8];
        A.drawPerson(actor,"resident",p,profile,q.mode,trip.seconds,0,5,0);
        assert.equal(actor.skinPoses.length,1);
        const model=actor.skinPoses[0],joint=i=>model.joints.slice(i*3,i*3+3);
        assert.equal(model.grounded,true);
        const scale=profile.height/1.77;
        assert.ok(joint(4)[1]-p.y>1.715*scale);
        const soles=actor.objects.filter(o=>/sole--?1$/.test(o.id));
        assert.equal(soles.length,2);
        for(const sole of soles){
          const [x,y,z,w,h]=sole.values;
          const foot=e.floor_height(x,z,q.pose[1]+.22,2);
          assert.ok(Math.abs(y-h-foot)<.018,JSON.stringify({y,h,foot,sole:sole.values.slice(0,9),id:sole.id,idx:index}));
        }
        for(const [shoulder,wrist,knee,ankle,toe] of [[5,7,14,15,16],[9,11,18,19,20]]){
          const a=joint(ankle),f=joint(toe),k=joint(knee),h=joint(shoulder),w=joint(wrist);
          const g=e.floor_height(f[0],f[2],q.pose[1]+.21,2);
          assert.ok(Math.abs(a[1]-q.pose[1]-.085*scale)<.00015);
          assert.ok(Math.abs(a[2]-p.z)<.33*scale&&Math.abs(k[2]-p.z)<.30*scale);
          assert.ok(Math.abs(f[1]-g-.037*scale)<.00015);
          assert.ok(Math.hypot(w[0]-h[0],w[1]-h[1],w[2]-h[2])<.79*scale);
          minToe=Math.min(minToe,f[1]-g);maxReach=Math.max(maxReach,Math.abs(w[2]-p.z));checked++;
        }
        actions.push(joint(q.id==="ferry-board"?7:11));
      }
      assert.ok(actions.some((v,i)=>i&&Math.hypot(v[1]-actions[i-1][1],v[2]-actions[i-1][2])>.015));
    }
    assert.ok(section.streetObjects.find(o=>o.fixture==="river-task-counter").instanceRefs.some(id=>id.endsWith("writing-ledge")));
    assert.equal(R.decorate({anchor:a,slot:a.slots[0],phase:"return"},pose(),A.PROFILES[0]),false);
  }
  t.diagnostic(JSON.stringify({checked,minToe,maxReach}));
});

test("all real shorter residents can make contact with the lower workpiece without opening another queue slot",t=>{
  const A=require("../js/city-shuttle-actors"),w=new Life.World({streetShift:true});
  const families=R.anchors().filter(a=>a.id.startsWith("river-duty-")),shorter=w.people.filter(p=>/^oldtown-river-(shops|east)-\d+$/.test(p.id)&&p.profile.height<1.5);
  assert.ok(shorter.length>=4);
  const results=[];
  for(const [i,site] of families.entries()){
    const q=R.TYPES[i],low=site.slots[1],fixture=q.id==="ferry-board"?"low-stamp-pad":"low-score";
    const surface=b.objects.find(o=>o.id===R.PREFIX+"/"+q.id+"/"+fixture);
    assert.ok(surface&&surface.values[17]>.5);
    const touch=q.lowTouch;
    assert.ok(Math.abs(touch[0]-surface.values[0])<surface.values[3]&&
      Math.abs(touch[2]-surface.values[2])<surface.values[5]&&
      Math.abs(touch[1]-(surface.values[1]+surface.values[4]))<.014);
    for(const p of shorter.filter(p=>p.path.id===q.route)){
      assert.ok(low.accepts(p));assert.equal(site.slots[0].accepts(p),false);
      const h=p.profile.height/1.77;
      assert.ok([.63,1.04,1.54].every((y,n)=>clear(low.pose[0],low.pose[1]+y*h,low.pose[2],(n===2?.24:.41)*h)));
      const time=(i===0?3.2:4.5)*.43,
        actor=new G.Builder("duty"),pose={x:low.pose[0],y:low.pose[1],z:low.pose[2],yaw:Math.PI};
      R.decorate({anchor:site,slot:low,phase:"dwell",seconds:time},pose,p.profile);
      actor.skinPoses=[];actor.skinEye=[pose.x,pose.y+1.6,pose.z+3];
      A.drawPerson(actor,p.id,pose,{...p.profile,headStyle:undefined,headModel:undefined},q.mode,time,0,5,0);
      const m=actor.skinPoses[0];
      assert.ok(m?.grounded);
      const joint=n=>m.joints.slice(n*3,n*3+3),target=joint(i===0?7:11),shoulder=joint(i===0?5:9);
      const miss=Math.hypot(...target.map((v,j)=>v-touch[j])),
        reach=Math.hypot(...target.map((v,j)=>v-shoulder[j]));
      assert.ok(miss<.02&&reach<=.80*h,JSON.stringify({q:q.id,id:p.id,miss,reach,h}));
      for(const piece of actor.objects.filter(o=>/sole--?1$/.test(o.id))){
        const [x,y,z,_w,r]=piece.values;
        assert.ok(Math.abs(y-r-e.floor_height(x,z,pose.y+.18,1.5))<.016);
      }
      const game=new Visits.ActivityAnchors(R.anchors());
      const candidate={id:p.id+"-approach",path:p.path,pose:{x:q.gate[0],y:q.gate[1],z:q.gate[2]},mode:"walk",profile:p.profile},
        other={...candidate,id:p.id+"-next"},context={minute:780,enabled:true,heavyRain:true,covered:roof};
      assert.equal(game.begin(candidate,context)?.slot.id,low.id);
      assert.equal(game.begin(other,context),null);
      results.push({id:p.id,height:p.profile.height,miss:Math.round(miss*1000),reach:Math.round(reach*1000)});
    }
  }
  assert.equal(results.length,shorter.length);
  t.diagnostic(JSON.stringify(results));
});

test("a scoped covered river exception never opens a noodle-shop or other route, and distant-weather/early return still works",()=>{
  const duty=R.anchors()[0],regular={...duty,id:"old-counter",group:"old-counter",capacity:1,gate:duty.gate,
    slots:[{...duty.slots[0],id:"old-counter/slot",covered:false}]};
  const noodles={...duty,id:"sign-mixup-example",group:"sign-mixup-example",capacity:1,
    gate:{...duty.gate,route:"oldtown-noodle"},
    slots:[{...duty.slots[0],speed:1.17,id:"sign-mixup/slot",covered:false}]};
  const game=new Visits.ActivityAnchors([regular,noodles,duty]),dt=.06;
  const walks=(id,route)=>({id,path:{id:route},pose:{x:duty.gate.pose[0],y:duty.gate.pose[1],z:duty.gate.pose[2]},
    mode:"walk",profile:{height:1.77},yaw:Math.PI,speed:1.31});
  const p=walks("river-old",duty.gate.route),other=walks("noodle-old",noodles.gate.route);
  const context={minute:930,enabled:false,interrupt:true,riverRain:true,heavyRain:true,covered:roof,
    placement:(_p,r)=>r,free:()=>true,occupy:(p,r)=>{p.pose=r;}};
  assert.equal(game.begin(other,context),null);
  assert.equal(game.begin(p,context)?.anchor.id,duty.id);
  for(let i=0;i<760;i++){game.step(p,dt,context);if(game.match(p))break;}
  assert.equal(game.match(p)?.anchor.id,duty.id);
  context.riverRain=false; // A real danger supersedes this protected work.
  game.step(p,dt,context);
  assert.equal(p.activityTrip.phase,"return");
  assert.equal(game.match(p),null);
  context.heavyRain=false;
  context.allowDistantEvent=a=>a===noodles;
  assert.equal(game.begin(walks("far-river",duty.gate.route),context),null);
  assert.equal(game.begin(other,context)?.anchor.id,noodles.id);
  for(let i=0;i<760;i++){game.step(other,dt,context);if(game.match(other))break;}
  assert.equal(game.match(other)?.anchor.id,noodles.id);
  context.returnAnchor=noodles;
  game.step(other,dt,context);
  assert.equal(other.activityTrip.phase,"return");
  assert.equal(game.match(other),null);
});
