const test=require("node:test");
const assert=require("node:assert/strict");
const Scene=require("../js/city-shuttle-scene.js");
const G=require("../js/city-shuttle-geometry.js");

test("Worker streaming preserves every authored float, including late panel and pavement passes",()=>{
  const packed=Scene.buildPacked(),scene=Scene.build();
  assert.equal(packed.length,scene.objects.length*Scene.STRIDE);
  assert.ok(Buffer.from(packed.buffer).equals(Buffer.from(scene.packed.buffer)));
});

test("packets release closed sites without moving indices and keep post-draw edits",()=>{
  const b=new G.PacketBuilder("metro",id=>id==="metro/late");
  const draw=b=>b.part("floor",0,0,0,1,1,1,"stone");
  const a=b.site("first","first",1,0,"",draw);
  b.objects[a.start].values[1]=1.25;
  const late=b.site("late","late",2,0,"",draw);
  assert.equal(b.objects[0],null);
  b.site("empty","empty",3,0,"",()=>{});
  b.site("last","last",4,0,"",draw);
  b.objects[late.start].values[1]=2.25;
  const out=new Float32Array(4*G.STRIDE);
  b.writeTo(out,1);
  assert.deepEqual([0,1,2,3].map(n=>out[n*G.STRIDE]),[0,1,2,4]);
  assert.deepEqual([1,2].map(n=>out[n*G.STRIDE+1]),[1.25,2.25]);
  assert.ok(b.objects.every(x=>x===null));
});

test("streaming still rejects duplicate ids and invalid numbers after delayed edits",()=>{
  const b=new G.PacketBuilder("metro",()=>false);
  const draw=b=>b.part("floor",0,0,0,1,1,1,"stone");
  b.site("first","first",1,0,"",draw);
  b.site("second","second",1,0,"",draw);
  assert.throws(()=>b.site("first","first",1,0,"",draw),/Duplicate/);
  const late=new G.PacketBuilder("metro",()=>true);
  late.site("late","late",1,0,"",draw);
  late.objects[0].values[1]=NaN;
  assert.throws(()=>late.writeTo(new Float32Array(G.STRIDE),0),/Invalid/);
});

test("road recipes restore the renderer packet in place order with no impact on physical, map or skyline records",()=>{
  const Streets=require("../js/city-shuttle-streets.js");
  const Survey=require("../js/city-shuttle-survey.js");
  const Skyline=require("../js/city-shuttle-skyline.js");
  const {packed,paintRuns}=Scene.buildPacket();
  const full=Scene.buildPacked({render:true}),expanded=Streets.expandPaint(packed,paintRuns);
  assert.ok(Buffer.from(expanded.buffer).equals(Buffer.from(full.buffer)));
  assert.ok(packed.length/Scene.STRIDE<=460000);
  assert.ok(full.length-packed.length>=14000*Scene.STRIDE);
  assert.ok(JSON.stringify(paintRuns).length<4096);
  const recipe=Streets.paintLayers(packed,paintRuns);
  for(let i=0;i<recipe.packed.length;i+=Scene.STRIDE){
    assert.equal(recipe.packed[i+17],0);
    assert.equal(recipe.packed[i+10],6);
    assert.ok(recipe.packed[i+12]<1.8);
  }
  assert.deepEqual(Survey.footprints(packed,Scene.STRIDE),Survey.footprints(full,Scene.STRIDE));
  assert.deepEqual(Skyline.heightField(packed),Skyline.heightField(full));
  assert.equal(Streets.expandPaint(full,[]),full);
  assert.throws(()=>Streets.expandPaint(packed,[{road:paintRuns[0].road,at:-1}]),/Invalid road paint/);
  assert.throws(()=>Streets.expandPaint(packed,[{road:"unknown-road",at:0}]),/Invalid road paint/);
});
