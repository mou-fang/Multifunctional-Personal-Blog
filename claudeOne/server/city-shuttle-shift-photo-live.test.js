"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const P=require("../js/city-shuttle-shift-photo"),L=require("../js/city-shuttle-shift-photo-lot"),
  Cast=require("../js/city-shuttle-shift-photo-live"),G=require("../js/city-shuttle-geometry"),Photo=require("../js/city-shuttle-photo");
const {loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs");
const b=new G.Builder(P.PREFIX);
b.site("existing-deck","old deck",0,0,"",()=>b.part("quay",2771,.18,-1490,161,.36,1320,"asphalt",{material:2}));
L.author(b);
const engine=loadPhysics(b.finish()),
  probe={ground:(x,z,h)=>engine.floor_height(x,z,h,2),clear:(x,y,z,r)=>engine.static_space_clear(x,y,z,r)};
test("two actual shoulders arrive in the camera frame and return to their separate working sides",t=>{
  const results=[];
  for(const weather of ["day","night","rain-night"]){
    const cast=Cast.create(),mode={phase:"framing",mode:"crew",weather},visited=new Map(),
      player=P.PLATE,prior=new Map();
    let time=0,both=null,visible=0,checked=0;
    for(let i=0;i<2300;i++){
      time+=.06;cast.update(.06,time,mode,player,probe);
      if(i===540)mode.phase="idle";
      const people=cast.poses();
      visible=Math.max(visible,people.length);
      for(const q of people){
        const a=prior.get(q.id),d=a?Math.hypot(a.x-q.x,a.z-q.z):0;
        assert.ok(d<=.099||i-a.i>1,[q.id,d]);
        assert.ok([.34,.68,1.12,1.51].every(h=>probe.clear(q.x,q.y+h,q.z,.256)),q.id);checked++;
        if(a&&a.i===i-1&&d>.015&&d<=.099&&q.mode==="walk"){
          const x=(q.x-a.x)/d,z=(q.z-a.z)/d;
          assert.ok(x*Math.sin(q.yaw)+z*Math.cos(q.yaw)>.919,[q.id,x,z,q.yaw]);
        }
        const row=visited.get(q.id)||{dwell:0,changed:0};visited.set(q.id,row);
        if(d>.018&&d<.099)row.changed++;else if(q.mode!=="walk")row.dwell++;
        prior.set(q.id,{...q,i});
      }
      if(both===null&&cast.subjects().every(q=>q?.ready))both=time;
    }
    const expected=weather==="day"?5:6;
    assert.ok(both>6&&both<9.1);assert.equal(visible,expected);
    for(const [id,q] of visited)if(id!=="darkroom-keeper")assert.ok(q.changed>50&&q.dwell>50,[id,q]);
    results.push({weather,both,visible,checked});
  }
  t.diagnostic(JSON.stringify(results));
});
test("a locally captured colour strip creates exactly the physical clipped pixels near the photo wall",()=>{
  const thumb="3a8b93".repeat(P.TW*P.TH);
  assert.equal(Photo.filename({kind:"port-shift",selection:"panorama"}),"东港-北岸交班照-全景.png");
  assert.equal(P.thumbnail(thumb),thumb);
  for(const fake of [thumb+"11",thumb.toUpperCase(),thumb.replaceAll("3","x"),new Array(18*12)])assert.equal(P.thumbnail(fake),"");
  let size=null,draw=null;
  const c={ownerDocument:{createElement:()=>({getContext:() => ({
    fillRect(){},
    drawImage(canvas,...args){assert.equal(canvas,c);draw=args;},
    getImageData(x,y,w,h){size=[w,h];return {data:new Uint8ClampedArray(w*h*4).fill(134)};}
  })})},width:320,height:568};
  const sample=Photo.thumbnail(c,P.TW,P.TH);
  assert.deepEqual(size,[P.TW,P.TH]);assert.deepEqual(draw.slice(0,4),[0,0,320,568]);assert.ok(draw[4]>5&&draw[5]===0&&draw[7]===12);assert.equal(sample,"868686".repeat(P.TW*P.TH));
  const word={...P.BOOTH,weather:"night",phase:"done",printed:{crew:{print:"wall",weather:"night",thumb},hoist:{print:"pocket",weather:"day",thumb}}};
  const cast=Cast.create(),builder=new G.Builder("test");
  Cast.draw(builder,[],{snapshot:()=>word},cast,[P.BOOTH.x,P.Y+1.5,P.BOOTH.z],false);
  const s=builder.finish(),records=s.objects.flatMap((o,i)=>o.id.includes("/photo-")?[s.packed.subarray(i*26,(i+1)*26)]:[]);
  assert.equal(records.length,216);
  assert.ok(records[0][2]<records[12][2]);
  assert.ok(records.every(v=>Math.abs(v[7]-0x3a/255)<1e-5&&Math.abs(v[8]-0x8b/255)<1e-5&&Math.abs(v[9]-0x93/255)<1e-5));
});

test("steady real portrait fill is local, leaves the shooting spine clear, and never plays a strobe",()=>{
  const C=require("../scripts/city-shuttle-clearance.cjs"),cast=Cast.create(),eye=[P.PLATE.x,P.Y+1.64,P.PLATE.z];
  function sample(weather,mode,phase,reduced=false){
    const b=new G.Builder("test");
    Cast.draw(b,[],{snapshot:()=>({weather,mode,phase,printed:{}})},cast,eye,reduced);
    const s=b.finish();
    return s.objects.flatMap((o,i)=>o.id.includes("/portrait-fill-")?
      [{id:o.id,data:Array.from(s.packed.subarray(i*26,(i+1)*26))}]:[]);
  }
  const normal=sample("rain-night","crew","framing"),lights=normal.filter(s=>s.data[10]===6&&s.data[12]>=1.8);
  assert.equal(normal.length,16);
  assert.equal(lights.length,2);
  for(const q of normal){
    const box=C.envelope(q.data);
    assert.ok(!C.overlap(P.SPINE,box)&&C.inside(P.BOUNDS,box)&&q.data[17]===0,q.id);
    assert.ok(box[4]>=P.Y-.001&&box[5]<P.RIM.high,q.id);
  }
  const teeth=P.CREW.map(p=>lights.reduce((acc,t)=>{
    const [x,y,z]=t.data,d=Math.hypot(x-p.x,y-p.y-1.5,z-p.z),reach=t.data[23],cos=Math.max(0,(p.z-z)/d);
    return acc+t.data[12]*.82*Math.max(0,1-d/reach)**2/(.90+d*d*.37)*cos;
  },0));
  assert.ok(teeth.every(lux=>lux>.105&&lux<.40),teeth);
  for(const phase of ["exposure","await"]){
    assert.deepEqual(sample("rain-night","crew",phase,true),normal);
    assert.deepEqual(sample("rain-night","crew",phase,false),normal);
  }
  for(const [weather,mode,phase] of [["rain-day","crew","framing"],["night","hoist","framing"],["night","crew","return"],["night","","idle"]]){
    const rest=sample(weather,mode,phase);
    assert.equal(rest.length,16);
    assert.ok(rest.every(q=>q.data[12]<1.8));
  }
});
