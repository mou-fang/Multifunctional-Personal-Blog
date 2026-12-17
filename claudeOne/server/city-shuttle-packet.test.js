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

test("road and guideway recipes restore the renderer packet in place order with no impact on physical, map or skyline records",()=>{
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
  let paint=0,guideway=0;
  const spans=recipe.spans.filter(span=>span.paint);
  assert.equal(spans.length,paintRuns.length);
  for(const [n,span] of spans.entries()){
    const run=paintRuns[n];
    for(let i=span.start;i<span.end;i+=Scene.STRIDE){
      assert.equal(recipe.packed[i+17],0);
      assert.ok(recipe.packed[i+12]<1.8);
      if(run.road){
        assert.equal(recipe.packed[i+10],6);
        paint++;
      }else{
        assert.ok(["L1","L2"].includes(run.rail));
        assert.ok([0,6,21].includes(recipe.packed[i+10]));
        guideway++;
      }
    }
  }
  assert.ok(paint>=14000);assert.equal(guideway,10664);
  assert.deepEqual(Survey.footprints(packed,Scene.STRIDE),Survey.footprints(full,Scene.STRIDE));
  assert.deepEqual(Skyline.heightField(packed),Skyline.heightField(full));
  assert.equal(Streets.expandPaint(full,[]),full);
  assert.throws(()=>Streets.expandPaint(packed,[{road:paintRuns[0].road,at:-1}]),/Invalid road paint/);
  assert.throws(()=>Streets.expandPaint(packed,[{road:"unknown-road",at:0}]),/Invalid road paint/);
});


test("both original guideways keep labels, trestles, termini and legacy paint-only replay order",()=>{
  const Loops=require("../js/city-shuttle-rail-loops.js"),Streets=require("../js/city-shuttle-streets.js");
  const hash=b=>require("node:crypto").createHash("sha256").update(b).digest("hex");
  const full=new G.Builder("metro"),compact=new G.Builder("metro");
  compact.paintRuns=[];
  Loops.infrastructure(full);Loops.infrastructure(compact);
  const original=full.finish().packed,head=compact.finish().packed;
  assert.deepEqual(full.sites.map(s=>s.count),[5930,4842]);
  assert.deepEqual(compact.sites.map(s=>s.count),[60,48]);
  // Fingerprints recorded before splitting the two loops.
  assert.equal(hash(original),"8dacd4b29b1369907f88b7de4608038405f92127ab53fede25de73b558e06fcd");
  assert.equal(hash(full.objects.map(o=>o.id).join("\n")),"33acb42df66e7f7462df6870c09964d444894467e3ba0083b8ba3171a3f18969");
  const expanded=Streets.expandPaint(head,compact.paintRuns);
  assert.equal(hash(expanded),hash(original));
  for(const [i,run] of compact.paintRuns.entries()){
    const tail=new G.Builder("metro"),source=full.sites[i],prefix=compact.sites[i];
    Loops.infrastructure(tail,run.rail);
    const ids=compact.objects.slice(prefix.start,prefix.start+prefix.count).concat(tail.objects).map(o=>o.id);
    assert.deepEqual(ids,full.objects.slice(source.start,source.start+source.count).map(o=>o.id));
  }
  const line={road:"oldtown-north",at:0};
  // Older captures already contain all guideway rows and no rail recipes.
  assert.equal(hash(Streets.expandPaint(original,[line])),hash(Streets.expandPaint(head,[line,...compact.paintRuns])));
  for(const run of [{rail:"L3",at:0},{...line,rail:"L1"}])
    assert.throws(()=>Streets.expandPaint(head,[run]),/Invalid guideway/);
});
