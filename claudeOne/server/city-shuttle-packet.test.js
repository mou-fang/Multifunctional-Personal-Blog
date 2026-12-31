const test=require("node:test");
const assert=require("node:assert/strict");
const Scene=require("../js/city-shuttle-scene.js");
const G=require("../js/city-shuttle-geometry.js");

const GROVES="qing-cape-groves";
const EXHIBIT_GROUPS={
  "icey-market-arcade":["icey-market-arcade","icey-guide-lectern"],
  "icey-arts-plaza":["icey-arts-plaza","icey-social-plaza","icey-optical-museum","after-icey-mask-museum"],
  "icey-cut-lanes":["icey-cut-lanes"],"icey-service-lanes":["icey-service-lanes"]
};
const SITE_KEYS=[GROVES,...Object.keys(EXHIBIT_GROUPS)];
const REPLAY_BLOCKS=["block-financial-northwest","block-fabric-science-north","block-fabric-river-west","block-fabric-river-east"];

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

test("road, guideway and distant surface recipes restore the renderer packet in place order with no impact on physical, map or skyline records",()=>{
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
  let paint=0,guideway=0,sea=0,vault=0,relief=0,produce=0,stops=0,art=0,blocks=0,siteDetails=0;
  const spans=recipe.spans.filter(span=>span.paint);
  // Each road still contributes one uninterrupted paint interval, even
  // when consecutive roads share a marker. Alleys and stops interleave.
  assert.deepEqual([...new Set(spans.map(span=>span.run))],paintRuns);
  const group=paintRuns.find(r=>r.roads);
  assert.deepEqual(group.roads.filter((_,i)=>i%2===0).map(Streets.paintRoadId),Streets.ROADS.filter(r=>r.type!=="walk"&&r.lanes>1).map(r=>r.id));
  assert.equal(spans.filter(s=>!s.run.alley&&!s.run.stops).length,
    paintRuns.filter(r=>!r.alley&&!r.stops).reduce((n,r)=>n+(r.roads?(r.roads.length+1)/2:1),0));
  for(const span of spans){
    const run=span.run;
    for(let i=span.start;i<span.end;i+=Scene.STRIDE){
      assert.equal(recipe.packed[i+17],0);
      const triangle=recipe.packed[i+16]===3;
      assert.ok(recipe.packed[i+(triangle?14:12)]<1.8);
      if(run.alley==="oldtown-market-hall"){
        assert.equal(recipe.packed[i+(triangle?14:12)],0);
        assert.ok(triangle?recipe.packed[i+12]===21:
          recipe.packed[i+16]===1&&[0,4,21].includes(recipe.packed[i+10]));
        produce++;
      }else if(run.alley?.startsWith("block-")){
        assert.equal(run.v,2);
        blocks++;
      }else if(SITE_KEYS.includes(run.alley)){
        assert.equal(run.v,2);
        siteDetails++;
      }else if(run.alley){
        const kinds=run.v===2?[10,13,16,21,22,23,24]:[21,22,24];
        assert.ok(!triangle&&kinds.includes(recipe.packed[i+10]));
        assert.equal(recipe.packed[i+12],0);
        relief++;
      }else if(run.stops){
        assert.equal(run.stops,"fff");
        stops++;
      }else if(run.surface==="tideline"){
        assert.ok(triangle&&recipe.packed[i+12]===3);
        sea++;
      }else if(run.surface==="vault"){
        const material=recipe.packed[i+(triangle?12:10)];
        assert.ok(triangle?material===51:[6,21].includes(material));
        vault++;
      }else if(run.surface?.startsWith("cave-")){
        art++;
      }else if(run.road||run.roads){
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
  assert.deepEqual([sea,vault],[3412,3266]);
  assert.equal(produce,3996);
  assert.equal(relief+produce+blocks+siteDetails,paintRuns.filter(r=>r.alley).reduce((n,r)=>n+r.relief,0));
  const authored=paintRuns.filter(r=>r.alley?.startsWith("block-"));
  assert.deepEqual(authored.map(r=>r.alley),REPLAY_BLOCKS);
  assert.equal(blocks,authored.reduce((n,r)=>n+r.relief,0));
  const sites=paintRuns.filter(r=>SITE_KEYS.includes(r.alley));
  assert.deepEqual(sites.map(r=>r.alley),SITE_KEYS);
  assert.equal(siteDetails,sites.reduce((n,r)=>n+r.relief,0));
  assert.equal(stops,6418);
  assert.equal(art,1995);
  assert.deepEqual(paintRuns.filter(r=>r.stops).map(r=>r.relief),[stops]);
  assert.ok(relief>=8900&&paintRuns.filter(r=>r.alley).length>=14);
  assert.equal(full.length-packed.length,(paint+guideway+sea+vault+relief+produce+stops+art+blocks+siteDetails)*Scene.STRIDE);
  assert.deepEqual(Survey.footprints(packed,Scene.STRIDE),Survey.footprints(full,Scene.STRIDE));
  assert.deepEqual(Skyline.heightField(packed),Skyline.heightField(full));
  assert.equal(Streets.expandPaint(full,[]),full);
  assert.throws(()=>Streets.expandPaint(packed,[{...group,at:-1}]),/Invalid road paint/);
  assert.throws(()=>Streets.expandPaint(packed,[{road:"unknown-road",at:0}]),/Invalid road paint/);
});

test("grouped road paint retains each ID, relative insertion and old markers across scene offsets",async()=>{
  const Streets=require("../js/city-shuttle-streets"),Quality=require("../js/city-shuttle-quality");
  const ids=["financial-east","financial-north","west-connector"],prefix=7;
  function build(compact){
    const b=new G.Builder("metro"),site=b.site.bind(b);
    if(compact)b.paintRuns=[];
    b.site=(key,...args)=>ids.some(id=>key==="road-"+id)?site(key,...args):{};
    Streets.author(b);
    const data=b.finish().packed,packed=new Float32Array(prefix*G.STRIDE+data.length);
    packed.set(data,prefix*G.STRIDE);
    return {packed,runs:b.paintRuns};
  }
  const {packed,runs}=build(true),full=build(false).packed;
  const translate=r=>({...r,at:r.at+prefix}),legacy=runs.map(translate);
  const grouped=structuredClone(Streets.packPaintRuns(runs).map(translate)),[run]=grouped;
  const oldGroup={at:legacy[0].at,roads:[ids[0],legacy[1].at-legacy[0].at,ids[1],legacy[2].at-legacy[1].at,ids[2]]};
  assert.deepEqual(grouped,[{at:legacy[0].at,roads:["~pm",oldGroup.roads[1],"~pv",oldGroup.roads[3],"~Pi"]}]);
  const line={rail:"L1",at:legacy[1].at};
  assert.deepEqual(Streets.packPaintRuns([legacy[0],line,...legacy.slice(1)]),[legacy[0],line,
    {at:legacy[1].at,roads:["~pv",run.roads[3],"~Pi"]}]);
  for(const list of [legacy,[oldGroup],grouped])assert.ok(Buffer.from(Streets.expandPaint(packed,list).buffer).equals(Buffer.from(full.buffer)));
  const wide=Streets.ROADS.filter(r=>r.type!=="walk"&&r.lanes>1).map(r=>r.id);
  const raw=[...wide,"~pm","~future-east","~~north","new-ramp"];
  const [all]=Streets.packPaintRuns(raw.map((road,at)=>({road,at})));
  assert.deepEqual(all.roads.filter((_,i)=>i%2===0).map(Streets.paintRoadId),raw);
  assert.equal(all.roads.at(-1),"new-ramp");
  for(const invalid of ["~","~pm!","~pm?","~pmv"])
    assert.throws(()=>Streets.paintLayers(packed,[{...run,roads:[invalid,1,ids[1]]}]),/Invalid road paint/);
  const layers=Streets.paintLayers(packed,grouped),subtle=require("node:crypto").webcrypto.subtle;
  const key=async r=>(await Quality.identity(packed,[r],layers,subtle)).recipe;
  const original=await key(run),changedId=run.roads.slice(),changedStep=run.roads.slice();
  changedId[2]="financial-south";changedStep[1]--;
  for(const roads of [changedId,changedStep])assert.notEqual(await key({...run,roads}),original);
  for(const bad of [{road:ids[0]},{roads:[]},{roads:[ids[0],1]},{roads:[ids[0],0,ids[1]]},
    {roads:[ids[0],1.5,ids[1]]},{roads:[ids[0],packed.length,ids[1]]},{roads:[ids[0],1,""]}]){
    assert.throws(()=>Streets.paintLayers(packed,[{...run,...bad}]),/Invalid road paint/);
    await assert.rejects(key({...run,...bad}),/Unverified/);
  }
  assert.throws(()=>Streets.paintLayers(packed,[run,legacy[1]]),/Invalid road paint/);
  assert.throws(()=>Streets.paintLayers(packed,[{...run,roads:[ids[0],1,"unknown-road"]}]),/Invalid road paint/);
});


test("twelve rail stops replay their scenery between original stairs, sills and the vault",async()=>{
  const Rail=require("../js/city-shuttle-rail-world"),Streets=require("../js/city-shuttle-streets");
  const Quality=require("../js/city-shuttle-quality"),Upload=require("../scripts/city-shuttle-street-upload.cjs");
  const crypto=require("node:crypto"),hash=x=>crypto.createHash("sha256").update(x).digest("hex");
  const full=new G.Builder("metro"),stream=new G.PacketBuilder("metro",()=>false);
  stream.paintRuns=[];
  Rail.author(full);
  Rail.author(stream);
  const packed=new Float32Array(stream.objects.length*G.STRIDE),paintRuns=stream.paintRuns;
  stream.writeTo(packed,0);
  const original=full.finish(),[run]=paintRuns;
  const art=["jungle","ghost404","crystal","lab","magma"];
  assert.deepEqual(paintRuns,[{stops:"fff",at:0,kept:2046,relief:6418},{surface:"vault",at:2064},
    ...art.map((id,i)=>({surface:"cave-"+id,at:2065+i}))]);
  // 33719f3 had the same vault run and no station split.
  const old=original.packed.subarray(0,8482*G.STRIDE);
  // The five landscapes follow both legacy runs. Keep the original
  // hashes, the append order and all pre-existing stations fixed.
  const legacy=original.packed.subarray(0,11748*G.STRIDE);
  const landscapes=original.objects.slice(11748);
  assert.deepEqual(full.sites.slice(-5).map(q=>[q.id,q.start,q.count]),[
    ["metro/cave-art-jungle",11748,467],["metro/cave-art-ghost404",12215,421],
    ["metro/cave-art-crystal",12636,353],["metro/cave-art-lab",12989,384],["metro/cave-art-magma",13373,375]]);
  assert.equal(hash(original.packed.subarray(0,12636*G.STRIDE)),
    "50ed29ee64210c2919ee95ef4392d49616894a792b9a9a49b0fe7f9de984311b");
  assert.equal(landscapes.length,2000);
  assert.ok(landscapes.every(o=>!o.values[17]));
  const supports=full.sites.slice(-5).map(q=>original.objects[q.start]);
  assert.deepEqual([...stream.ids],original.objects.slice(0,old.length/G.STRIDE).concat(landscapes).map(o=>o.id));
  assert.equal(hash(legacy),"9396a931501f2754e19a823896a78daf04ac1aa107e489f96a19a5c074636fdf");
  assert.equal(hash(old),"09313ec114289e0acd557983eb07ed9904624ac676e3132b94b96525b1bf27b4");
  assert.deepEqual(Streets.expandPaint(old,[{surface:"vault",at:8482}]),legacy);
  assert.deepEqual(Streets.expandPaint(packed.subarray(0,2064*G.STRIDE),paintRuns.slice(0,2)),legacy);
  assert.deepEqual(packed.subarray(2064*G.STRIDE),Float32Array.from(supports.flatMap(o=>o.values)));
  assert.throws(()=>Streets.paintLayers(packed,[{surface:"cave-lab",at:2065}]),/support mismatch/);
  assert.throws(()=>Streets.paintLayers(packed,[{surface:"cave-none",at:2065}]),/Invalid cave/);
  assert.ok(Buffer.from(Streets.expandPaint(packed,paintRuns).buffer).equals(Buffer.from(original.packed.buffer)));
  const solid=original.objects.filter(o=>o.values[17]);
  assert.equal(solid.length,run.kept);
  assert.deepEqual(packed.subarray(0,run.kept*G.STRIDE),Float32Array.from(solid.flatMap(o=>o.values)));
  const before=Upload.compile(original),after=Upload.compile({packed,paintRuns});
  assert.equal(hash(before.data),hash(after.data));
  assert.equal(JSON.stringify(before.batches),JSON.stringify(after.batches));
  const layers=Streets.paintLayers(packed,paintRuns);
  const identity=r=>Quality.identity(packed,[r,...paintRuns.slice(1)],layers,crypto.webcrypto.subtle);
  assert.equal((await identity(run)).visualObjects,6418+3266+1995);
  for(const patch of [{stops:"0"},{stops:"fff0"},{stops:"1g"},{alley:"north-courts"},{v:2},{surface:"vault"}]){
    const invalid={...run,...patch};
    assert.throws(()=>Streets.paintLayers(packed,[invalid]),/rail stop|street relief/i);
    await assert.rejects(identity(invalid),/Unverified/);
  }
  for(const patch of [{stops:"ffe"},{at:1},{kept:2045},{relief:6417}])
    assert.throws(()=>Streets.paintLayers(packed,[{...run,...patch}]),/street relief/i);
  // A local packet may omit most stops, and starts after another site.
  const pair=new G.Builder("metro"),site=pair.site.bind(pair);
  pair.paintRuns=[];
  site("prefix","",0,0,"",b=>b.part("floor",0,0,0,1,1,1,"stone"));
  pair.site=(id,...args)=>id==="loop-cbd"||id==="loop-crystal"||id==="cave-art-lab"?site(id,...args):{};
  Rail.author(pair);
  assert.equal(pair.paintRuns[0].stops,"41");
  const expected=[pair.objects[0],...original.objects.filter(o=>["metro/loop-cbd","metro/loop-crystal","metro/cave-art-lab"].includes(o.owner))];
  assert.deepEqual(Streets.expandPaint(pair.finish().packed,pair.paintRuns),Float32Array.from(expected.flatMap(o=>o.values)));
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

test("sea and vault replay original owner IDs, complete triangles and pre-cull video buffers",()=>{
  const Streets=require("../js/city-shuttle-streets.js"),Upload=require("../scripts/city-shuttle-street-upload.cjs");
  const hash=b=>require("node:crypto").createHash("sha256").update(b).digest("hex");
  // Fingerprints of the original two sites before the render split.
  const surfaces=[
    [require("../js/city-shuttle-south-shore.js"),"south-open-water","tideline",3,3415,
      "2e4d717f9462f61b40b637a9d64927fe7c6a599b9e128a916fd499482c2ba460",
      "16ab131d4468750fbab85ee07239d81ff3bb98adcbeb0dd0feb5c01477219f99"],
    [require("../js/city-shuttle-rail-world.js"),"deep-loop-shell","vault",18,3284,
      "989e50fb914984b5da0cb073d4f9baa075172666c5ecb99d33a6962147930ad0",
      "baa19dcc40c48ed8af0d375593632438ce38d3c9d5a3e5d94d866a7f2c17014e"]
  ];
  const source=new G.Builder("metro"),compact=new G.Builder("metro");
  compact.paintRuns=[];
  for(const [mod,site,surface,prefix,total,key,ids] of surfaces){
    const at=compact.objects.length;
    for(const builder of [source,compact]){
      const include=builder.site.bind(builder);
      builder.site=(id,...rest)=>id===site?include(id,...rest):{};
      mod.author(builder);
      delete builder.site;
    }
    const tail=new G.Builder("metro");
    if(surface==="vault")mod.vaultInterior(tail);else mod.tideline(tail);
    assert.equal(source.sites.at(-1).count,total);
    assert.equal(compact.sites.at(-1).count,prefix);
    assert.deepEqual(compact.paintRuns.at(-1),{surface,at:at+prefix});
    const selected=compact.objects.slice(at).concat(tail.objects);
    assert.equal(selected.length,total);
    assert.ok(selected.every(o=>o.owner==="metro/"+site));
    assert.equal(hash(selected.map(o=>o.id).join("\n")),ids);
    assert.equal(hash(new Float32Array(selected.flatMap(o=>o.values))),key);
  }
  const full=source.finish(),packet={...compact.finish(),paintRuns:compact.paintRuns};
  assert.equal(hash(Streets.expandPaint(packet.packed,packet.paintRuns)),hash(full.packed));
  const original=Upload.compile(full),replay=Upload.compile(packet);
  assert.equal(hash(replay.data),hash(original.data));
  assert.equal(hash(JSON.stringify(replay.batches)),hash(JSON.stringify(original.batches)));
  // Captures from before the split already embed both surfaces in the base.
  const line={at:0,road:"oldtown-north"},rail={at:0,rail:"L1"};
  assert.equal(hash(Streets.expandPaint(full.packed,[line,rail])),
    hash(Streets.expandPaint(packet.packed,[line,rail,...packet.paintRuns])));
  for(const invalid of [{at:0,surface:"unknown"},{...line,surface:"vault"},{...rail,surface:"tideline"}])
    assert.throws(()=>Streets.expandPaint(packet.packed,[invalid]),/Invalid surface/);
});

test("district drainage interleaves the original owners, IDs and floats; lamps stay on the base and old packets stay valid",()=>{
  const Streets=require("../js/city-shuttle-streets"),Fabric=require("../js/city-shuttle-fabric");
  const Upload=require("../scripts/city-shuttle-street-upload.cjs");
  const sha=value=>require("node:crypto").createHash("sha256").update(value).digest("hex");
  const districts=["north-courts","oldtown-courts","rongqiao","tangxi","dock-village","loom-court","nancang","banyan-lanes"];
  const source=new G.Builder("metro"),compact=new G.Builder("metro");
  compact.paintRuns=[];
  for(const b of [source,compact]){
    const site=b.site.bind(b);
    b.site=(id,...rest)=>districts.includes(id)?site(id,...rest):{};
    Fabric.author(b);
  }
  const runs=compact.paintRuns,full=source.finish(),short=compact.finish();
  assert.deepEqual(runs.map(r=>r.alley).sort(),districts.filter(d=>d!=="banyan-lanes").sort());
  const originalIds=source.objects.map(o=>o.owner+"|"+o.id);
  const merged=[];
  let at=0;
  for(const r of runs){
    merged.push(...compact.objects.slice(at,r.at));
    const details=new G.Builder("metro"),order=[];
    const actual=Fabric.replayStreetRelief(details,r.alley,(kept,visual)=>{
      order.push(visual?~details.objects.length:r.at+kept);
    },r.fronts,r.v);
    assert.deepEqual([actual.kept,actual.relief],[r.kept,r.relief]);
    assert.ok(details.objects.every(o=>!o.values[17]&&!o.values[12]));
    for(const n of order)merged.push(n<0?details.objects[~n]:compact.objects[n]);
    at=r.at+r.kept;
  }
  merged.push(...compact.objects.slice(at));
  assert.equal(sha(merged.map(o=>o.owner+"|"+o.id).join("\n")),sha(originalIds.join("\n")));
  assert.equal(sha(Streets.expandPaint(short.packed,runs)),sha(full.packed));
  const before=Upload.compile(full),after=Upload.compile({...short,paintRuns:runs});
  assert.equal(sha(before.data),sha(after.data));
  assert.equal(sha(JSON.stringify(before.batches)),sha(JSON.stringify(after.batches)));
  // Older snapshots already have all their drainage surfaces.
  const road={at:0,road:"oldtown-north"};
  assert.equal(sha(Streets.expandPaint(full.packed,[road])),sha(Streets.expandPaint(short.packed,[road,...runs])));
  const first=runs[0];
  for(const bad of [{alley:"banyan-lanes"},{road:road.road},{at:first.at+1},{kept:first.kept-1},
    {relief:first.relief+1},{kept:0},{relief:-1},{alley:"missing"}])
    assert.throws(()=>Streets.expandPaint(short.packed,[{...first,...bad}]),/street relief/i);
  const corrupted=short.packed.slice();
  corrupted[first.at*G.STRIDE+17]=0;
  assert.throws(()=>Streets.expandPaint(corrupted,runs),/Street relief mismatch/);
});

function checkFacadePackets(t,ids,{legacyPaving,minimum,retain,annexes=[]}){
  const Streets=require("../js/city-shuttle-streets"),Fabric=require("../js/city-shuttle-fabric");
  const Upload=require("../scripts/city-shuttle-street-upload.cjs");
  const Survey=require("../js/city-shuttle-survey"),Skyline=require("../js/city-shuttle-skyline");
  const hash=x=>require("node:crypto").createHash("sha256").update(x).digest("hex");
  function build(compact){
    const b=compact?new G.PacketBuilder("metro",()=>false):new G.Builder("metro"),site=b.site.bind(b);
    if(compact)b.paintRuns=[];
    // A skipped parking site still receives metadata from the car author.
    b.site=(id,...rest)=>ids.includes(id)||annexes.includes(id)?site(id,...rest):site(id,id,0,0,"",()=>{});
    Fabric.author(b);
    if(!compact)return b.finish();
    const packed=new Float32Array(b.objects.length*G.STRIDE);
    b.writeTo(packed,0);
    return {packed,paintRuns:b.paintRuns,ids:[...b.ids]};
  }
  const full=build(false),short=build(true),runs=short.paintRuns;
  assert.deepEqual(short.ids,full.objects.map(o=>o.id));
  assert.deepEqual(runs.map(r=>[r.alley,r.v,r.fronts]),ids.map(id=>[id,2,undefined]));
  if(annexes.length){
    let offset=runs.at(-1).at+runs.at(-1).kept;
    for(const id of annexes){
      const {start,count}=full.sites.find(s=>s.id==="metro/"+id);
      assert.ok(count>0);
      assert.equal(hash(short.packed.subarray(offset*G.STRIDE,(offset+count)*G.STRIDE)),
        hash(full.packed.subarray(start*G.STRIDE,(start+count)*G.STRIDE)));
      offset+=count;
    }
    assert.equal(offset*G.STRIDE,short.packed.length);
  }
  const oldRuns=[],old=[];
  let at=0,removed=0;
  for(const run of runs){
    const first=run.at+removed;
    removed+=run.relief;
    if(legacyPaving){
      // Older village packets replayed drainage and sometimes wall services.
      const site=full.sites.find(s=>s.id==="metro/"+run.alley);
      while(at<first)old.push(full.objects[at++].values);
      const oldStart=old.length;
      const legacy=Fabric.replayStreetRelief(new G.Builder("metro"),run.alley,(k,visual,v)=>{
        assert.deepEqual(v,full.objects[at].values);
        if(!visual)old.push(v);
        at++;
      });
      oldRuns.push({...legacy,at:oldStart});
      while(at<site.start+site.count)old.push(full.objects[at++].values);
    }
    const paint=new G.Builder("metro"),expected=[];
    let n=first;
    Fabric.replayStreetRelief(paint,run.alley,(k,visual,v)=>{
      const o=full.objects[n++];
      assert.deepEqual(v,o.values);
      if(visual){
        assert.ok(!v[17]&&v[16]!==3&&!v[12]&&[10,13,16,21,22,23,24].includes(v[10]));
        if(v[10]===16)assert.match(o.id,/-(meter-window|rear-entry-glazing)$/);
        if(retain)assert.doesNotMatch(o.id,retain);
        expected.push(o.id);
      }
    },run.fronts,run.v);
    assert.deepEqual(paint.objects.map(o=>o.id),expected);
  }
  const previous=legacyPaving?Float32Array.from(old.flat()):full.packed,canonical=hash(full.packed);
  assert.equal(hash(Streets.expandPaint(previous,oldRuns)),canonical);
  assert.equal(hash(Streets.expandPaint(short.packed,runs)),canonical);
  const saved=(previous.length-short.packed.length)/G.STRIDE;
  assert.ok(saved>=minimum);
  const required=data=>{
    const out=[];
    for(let i=0;i<data.length;i+=G.STRIDE)if(data[i+17]||data[i+(data[i+16]===3?14:12)])
      out.push(...data.subarray(i,i+G.STRIDE));
    return hash(Float32Array.from(out));
  };
  assert.equal(required(short.packed),required(full.packed));
  assert.deepEqual(Survey.footprints(short.packed,G.STRIDE),Survey.footprints(full.packed,G.STRIDE));
  assert.deepEqual(Skyline.heightField(short.packed),Skyline.heightField(full.packed));
  const before=Upload.compile(full),after=Upload.compile(short);
  assert.equal(hash(before.data),hash(after.data));
  assert.equal(hash(JSON.stringify(before.batches)),hash(JSON.stringify(after.batches)));
  for(const bad of [{v:undefined},{v:3},{fronts:1},{fronts:2},{alley:"north-courts"}])
    assert.throws(()=>Streets.expandPaint(short.packed,[{...runs[0],...bad}]),/street relief/i);
  t.diagnostic(JSON.stringify({saved,canonical,legacy:previous.length/G.STRIDE,base:short.packed.length/G.STRIDE}));
}

test("two village facades keep the same solids, lights, draw order and legacy pavement packets",t=>{
  checkFacadePackets(t,["rongqiao","ferry-village"],{legacyPaving:true,minimum:2700});
});

test("Shijing East and both Shidong blocks replay from the original unmarked street inventory",t=>{
  checkFacadePackets(t,["shijing-east","shidong-north","shidong-south"],{legacyPaving:false,minimum:3300});
});

test("four Shijing blocks share one site and retain their original workshop, roof and meter records",t=>{
  checkFacadePackets(t,["shijing-wai"],{legacyPaving:false,minimum:4600,retain:/-room-|-service-|-replacement-sheet$/});
});

test("Litchi and Shiqu replay lane finishes across levels while retaining the sign hooks and market stairs",t=>{
  checkFacadePackets(t,["litchi-lanes","shiqu-quarter"],{legacyPaving:false,minimum:2100,
    retain:/-room-|-service-|-replacement-sheet$|\/(tea-|south-|barber-|stone-market-|upper-market-|bridge-)/,
    annexes:["shiqu-fish-sign"]});
});

test("Wellback and Dieyan replay street details while rooftop sites and stair supper remain in the base",t=>{
  checkFacadePackets(t,["shijing-wellback","dieyan-lanes"],{legacyPaving:false,minimum:5200,
    retain:/-room-|-service-|-replacement-sheet$/,
    annexes:["dieyan-lanes-flower-cistern","dieyan-lanes-flower-aerial","dieyan-lanes-tiles-planters","flower-stair-supper"]});
});

test("service streets recover meter and rear-door glass without changing old packets, maps or uploads",t=>{
  checkFacadePackets(t,["tangxi","dock-village","loom-court","nancang"],{legacyPaving:true,minimum:1900});
});

test("old frontage captures retain their glass and the audit binds each street recipe version",async()=>{
  const Streets=require("../js/city-shuttle-streets"),Fabric=require("../js/city-shuttle-fabric");
  const Quality=require("../js/city-shuttle-quality"),subtle=require("node:crypto").webcrypto.subtle;
  const kept=[],full=[];
  const legacy=Fabric.replayStreetRelief(new G.Builder("metro"),"shijing-east",(index,detail,v)=>{
    if(!detail)kept.push(...v);
    full.push(...v);
  },1);
  assert.equal(legacy.fronts,1);
  const base=Float32Array.from(kept),expected=Float32Array.from(full);
  assert.deepEqual(Streets.expandPaint(base,[legacy]),expected);
  const layers=Streets.paintLayers(base,[legacy]);
  for(let i=0;i<layers.packed.length;i+=G.STRIDE)assert.notEqual(layers.packed[i+10],16);
  // Isolate the recipe field from the hashes of geometry and ordering.
  const {fronts,...plain}=legacy;
  const key=async run=>(await Quality.identity(base,[run],layers,subtle)).recipe;
  const keys=await Promise.all([plain,legacy,{...plain,v:2}].map(key));
  assert.equal(new Set(keys).size,3);
  for(const bad of [{fronts:2},{v:3},{v:2,fronts:1},{extra:true}])
    await assert.rejects(key({...plain,...bad}),/Unverified/);
});

test("the original 96 market counters reassemble byte for byte with all physical fittings on the Worker",()=>{
  const Streets=require("../js/city-shuttle-streets"),Fabric=require("../js/city-shuttle-fabric");
  const Upload=require("../scripts/city-shuttle-street-upload.cjs");
  const sha=value=>require("node:crypto").createHash("sha256").update(value).digest("hex");
  function hall(compact){
    const b=new G.Builder("metro"),site=b.site.bind(b);
    if(compact)b.paintRuns=[];
    b.site=(id,...args)=>id==="oldtown-market-hall"?site(id,...args):{};
    Fabric.author(b);
    return {...b.finish(),paintRuns:b.paintRuns};
  }
  const full=hall(false),short=hall(true),run=short.paintRuns[0];
  assert.equal(Fabric.MARKET_COUNTERS.length,96);
  assert.deepEqual(short.paintRuns,[{alley:"oldtown-market-hall",at:0,kept:4577,relief:3996}]);
  // Golden hashes from the uncompressed hall on 6645212.
  assert.equal(sha(full.packed),"160dae5c57a1abfbd906a54418ab77051ad866ca4de097e105fd16509bb5bc25");
  const ids="24e1cb33817cdf290cd358413a9eef56cec76b8648d12422c5cc2af66c335415";
  const kept=full.objects.filter(o=>!o.id.includes("-goods-"));
  assert.deepEqual(short.objects,kept);
  assert.equal(kept.filter(o=>o.values[17]).length,4179);
  const details=new G.Builder("metro"),order=[];
  Fabric.replayStreetRelief(details,run.alley,(index,visual)=>{
    order.push(visual?~details.objects.length:index);
  });
  assert.equal(sha(order.map(i=>i<0?details.objects[~i].id:kept[i].id).join("\n")),ids);
  const expand=(src,r=run)=>Streets.expandPaint(src,[r]);
  assert.equal(sha(expand(short.packed)),sha(full.packed));
  const before=Upload.compile(full),after=Upload.compile(short);
  assert.equal(sha(before.data),sha(after.data));
  assert.equal(JSON.stringify(after.batches),JSON.stringify(before.batches));
  for(const delta of [{at:1},{kept:run.kept-1},{relief:run.relief+1}])
    assert.throws(()=>expand(short.packed,{...run,...delta}),/street relief/i);
  const stale=short.packed.slice();
  stale[kept.findIndex(o=>o.id.endsWith("/stall-74-tray-2"))*G.STRIDE+1]+=.125;
  assert.throws(()=>expand(stale),/Street relief mismatch/);
});

test("four authored blocks replay in GPU order while collisions and lamps stay in the streamed packet",()=>{
  const N=require("../js/city-shuttle-neighborhoods"),Streets=require("../js/city-shuttle-streets");
  const Upload=require("../scripts/city-shuttle-street-upload.cjs");
  const keys=REPLAY_BLOCKS;
  const source=new G.Builder(),stream=new G.PacketBuilder("metro",()=>false);
  stream.paintRuns=[];
  for(const key of keys){
    N.authorBlock(source,key);
    N.authorBlock(stream,key);
  }
  const original=source.finish(),packed=new Float32Array(stream.objects.length*G.STRIDE);
  stream.writeTo(packed,0);
  const paintRuns=structuredClone(Streets.packPaintRuns(stream.paintRuns));
  assert.deepEqual([...stream.ids],[...source.ids]);
  assert.deepEqual(paintRuns.map(r=>r.alley),keys);
  const kept=original.objects.filter(({values:v})=>v[17]||Math.fround(v[v[16]===3?14:12])>=1.8);
  assert.deepEqual(packed,Float32Array.from(kept.flatMap(o=>o.values)));
  assert.ok(original.objects.length-kept.length>=1100);
  const expanded=Streets.expandPaint(packed,paintRuns);
  assert.ok(Buffer.from(expanded.buffer).equals(Buffer.from(original.packed.buffer)));
  const Survey=require("../js/city-shuttle-survey"),Skyline=require("../js/city-shuttle-skyline");
  assert.deepEqual(Survey.footprints(packed,G.STRIDE),Survey.footprints(original.packed,G.STRIDE));
  assert.deepEqual(Skyline.heightField(packed),Skyline.heightField(original.packed));
  const before=Upload.compile(original),after=Upload.compile({packed,paintRuns});
  assert.ok(Buffer.from(before.data.buffer).equals(Buffer.from(after.data.buffer)));
  assert.deepEqual(structuredClone(before.batches),structuredClone(after.batches));
  const [first]=paintRuns;
  for(const patch of [{v:undefined},{v:3},{fronts:1},{alley:"block-unknown"},{kept:first.kept-1}])
    assert.throws(()=>Streets.paintLayers(packed,[{...first,...patch}]),/street relief/i);
  packed[1]+=.125;
  assert.throws(()=>Streets.paintLayers(packed,[first]),/Street relief mismatch/);
});

test("forest crowns replay in the streamed packet without removing any trunks, rocks or adjacent rows",()=>{
  const Streets=require("../js/city-shuttle-streets"),Zoo=require("../js/city-shuttle-zoo");
  const full=new G.Builder("metro"),base=new G.PacketBuilder("metro",()=>false);
  base.paintRuns=[];
  for(const b of [full,base]){
    const boundary=id=>b.site(id,id,0,0,"",draw=>draw.part("stone",0,0,0,1,1,1,"stone"));
    boundary("before");
    Zoo.authorGroves(b);
    boundary("after");
  }
  const original=full.finish(),packed=new Float32Array(base.objects.length*G.STRIDE);
  base.writeTo(packed,0);
  assert.deepEqual([...base.ids],[...full.ids]);
  assert.deepEqual(base.paintRuns,[{alley:GROVES,v:2,at:1,kept:1264,relief:2438}]);
  const kept=original.objects.filter(({values:v})=>v[17]||v[16]!==1||v[10]!==4||v[12]!==0);
  assert.deepEqual(packed,Float32Array.from(kept.flatMap(o=>o.values)));
  assert.deepEqual(Streets.expandPaint(packed,base.paintRuns),original.packed);
  assert.throws(()=>Streets.paintLayers(packed,[{...base.paintRuns[0],at:0}]),/street relief/i);
});

test("exhibit lanes and galleries replay in order while mission counters, booths and photo sites remain intact",()=>{
  const Streets=require("../js/city-shuttle-streets"),Exhibit=require("../js/city-shuttle-icey-exhibit");
  const Upload=require("../scripts/city-shuttle-street-upload.cjs");
  const full=new G.Builder("exhibit"),base=new G.Builder("exhibit");
  base.paintRuns=[];
  Exhibit.author(full);
  Exhibit.author(base);
  const original=full.finish(),short=base.finish(),runs=structuredClone(base.paintRuns);
  assert.deepEqual([...base.ids],[...full.ids]);
  assert.deepEqual(runs.map(r=>[r.alley,r.v]),Object.keys(EXHIBIT_GROUPS).map(id=>[id,2]));
  const sites=new Set(Object.values(EXHIBIT_GROUPS).flat().map(id=>"exhibit/"+id));
  const kept=original.objects.filter(({owner,id,values:v})=>
    !sites.has(owner)||v[17]||Math.fround(v[v[16]===3?14:12])>=1.8||
    owner==="exhibit/icey-guide-lectern"||/^exhibit\/icey-market-arcade\/(repair|ticket)-/.test(id));
  assert.deepEqual(short.objects,kept);
  assert.ok(original.objects.length-kept.length>=7150);
  for(const run of runs){
    const group=EXHIBIT_GROUPS[run.alley].map(id=>short.sites.find(s=>s.id==="exhibit/"+id));
    assert.deepEqual([run.at,run.kept],[group[0].start,group.reduce((n,s)=>n+s.count,0)]);
    for(const site of group){
      const before=original.sites.find(s=>s.id===site.id);
      assert.deepEqual({...site,start:before.start,count:before.count},before);
      assert.deepEqual(short.objects.slice(site.start,site.start+site.count),kept.filter(o=>o.owner===site.id));
    }
    for(const patch of [{v:undefined},{v:3},{fronts:1},{at:run.at+1},{relief:run.relief+1}])
      assert.throws(()=>Streets.paintLayers(short.packed,[{...run,...patch}]),/street relief/i);
  }
  assert.equal(Streets.expandPaint(original.packed,[]),original.packed);
  const restored=Streets.expandPaint(short.packed,runs);
  assert.ok(Buffer.from(restored.buffer).equals(Buffer.from(original.packed.buffer)));
  const before=Upload.compile(original),after=Upload.compile({...short,paintRuns:runs});
  assert.deepEqual(before.data,after.data);
  assert.deepEqual(structuredClone(before.batches),structuredClone(after.batches));
});
