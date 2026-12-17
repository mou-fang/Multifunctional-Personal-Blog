const test=require("node:test");
const assert=require("node:assert/strict");
const Audit=require("../js/city-shuttle-city-audit.js");
const Streets=require("../js/city-shuttle-streets.js");
const Fabric=require("../js/city-shuttle-fabric.js");
const WORLD="b".repeat(64);
const road=(id,points,lanes=2,closed=false)=>({id,points,lanes,closed,width:6});
const aRoad=road("main",[[0,0,0],[30,0,30]]);
const anAlley=road("alley",[[50,0,50],[80,0,80]]);
const polyL=[[0,0],[7,0],[7,2],[3,2],[3,6],[0,6]];
const square=[[0,0],[4,0],[4,4],[0,4]];
const alias=(p,dx,dz=0)=>p.map(([x,z])=>[x+dx,z+dz]);
const building=(key,firstFloor)=>({id:"metro/"+key,boundaryRef:"scene/"+key,floorY:.36,firstFloor});
const zone=(state="scanned",emptyRects=[])=>({id:"harbor/under/ramp",state,bounds:[0,0,35,35],layer:"ground",scanRef:"proof/harbor-entry",emptyRects});
const thing=(key,out)=>({id:"harbor/"+key,instanceRefs:["mesh/"+key],...out});
const props=[
  thing("curb-car",{kind:"vehicle",placement:"curb",stationary:true,instanceRefs:["mesh/car-body","mesh/car-wheels"]}),
  thing("garage-car",{kind:"vehicle",placement:"garage",stationary:true}),
  thing("taxi",{kind:"vehicle",placement:"curb",stationary:false}),
  thing("neon",{kind:"sign",mount:"projecting"}),
  thing("flat",{kind:"sign",mount:"flush"}),
  thing("bench",{kind:"street-prop",groundY:.38,y:.72,render:"native-webgl2-instanced",instanceRefs:["mesh/seat","mesh/frame"]}),
  thing("elevated-vent",{kind:"street-prop",groundY:.38,y:8,render:"native-webgl2-instanced"}),
  thing("baked",{kind:"street-prop",groundY:.38,y:.72,render:"other"})
];
function complete(){
  const records={
    buildings:[building("l",polyL),building("box",alias(square,40))],
    props:structuredClone(props),
    voids:[zone()],
    actors:[{id:"oldtown/noon",sampleRef:"proof/actor-noon",personSeconds:100,purposefulSeconds:40}]
  };
  const manifests={},evidence={};
  for(const [key,r] of Object.entries(records)){
    manifests[key]={source:Audit.SOURCES[key].manifest,scene:WORLD,ids:r.map(x=>x.id)};
    evidence[key]={source:Audit.SOURCES[key].evidence,scene:WORLD,coverage:"complete",records:r};
  }
  manifests.voids.regions=records.voids.map(({id,layer,bounds})=>({id,layer,bounds:bounds.slice()}));
  return {roads:[aRoad],lanes:[anAlley],worldKey:WORLD,manifests,evidence};
}
const {reconstruct}=require('../scripts/city-shuttle-road-budget.cjs');
// Keep both real snapshots (2d982d7 -> ffd0e87). New geometry can improve
// these floors, but cannot replace measurements with a new hard-coded log.
const snapshots=[
  {motor:[11,8,95165.52966586711,22466.47010586306],fabric:[12,12,124415.20511456052,439.54179394083496],
    network:[23,20,219580.7347804277,22906.0118998039]},
  {motor:[22,19,96538.6544591106,29387.89307289671],fabric:[248,248,125543.96870847557,8729.899163176671],
    network:[270,267,222082.6231675868,38117.79223607337]}
];
test("frozen scene roads and Fabric are measured as authored, not as map decoration or duplicated samples",()=>{
  const r=Audit.report({roads:Streets.ROADS,lanes:Fabric.LANES});
  const expected=reconstruct(Streets.ROADS,Fabric.LANES); // no roadAudit call
  assert.equal(r.status,"incomplete");
  assert.equal(r.roads.status,expected.status);assert.deepEqual(r.roads.errors,[]);
  const {motor,fabric,footways,network}=r.roads;
  assert.deepEqual([motor.rawRoutes,motor.routes,fabric.rawRoutes,fabric.routes,fabric.aliases],[68,68,2478,2472,6]);
  assert.equal(footways.routes,4);
  assert.equal(network.routes,2540);
  assert.deepEqual(r.roads.aliases,expected.aliases);
  for(const k of ['motor','fabric','network']){
    const g=r.roads[k],a=expected.groups[k];
    assert.deepEqual([g.positiveOffAxis,g.nonOrthogonalRoutes],[a.some,a.majority]);
    assert.ok(Math.abs(g.nonOrthogonalMeters-a.off)<1e-6&&Math.abs(g.meters-a.meters)<1e-6);
    for(const archived of snapshots){
      const [some,majority,meters,off]=archived[k];
      assert.ok(g.positiveOffAxis>=some&&g.nonOrthogonalRoutes>=majority,k+' lost real routes');
      assert.ok(g.nonOrthogonalMeters>=off-1e-6&&g.lengthShare>=off/meters-1e-11,k+' lost real length');
    }
    if(expected.sourceKey==='e875bdb403ae2796f59d23a4f08e84aa222f16cb5395feeb3dbde7d72167702a'){
      const [some,majority,meters,off]=snapshots[1][k];
      assert.deepEqual([a.some,a.majority],[some,majority]);
      assert.ok(Math.abs(a.meters-meters)<1e-6&&Math.abs(a.off-off)<1e-6);
    }
  }
  const passes=g=>g.nonOrthogonalRoutes*20>g.routes*7&&g.nonOrthogonalMeters>.35*g.meters;
  assert.equal(r.roads.status,passes(motor)&&passes(network)?'pass':'fail');
  for(const key of ["buildings","props","voids","actors"])assert.equal(r[key].status,"incomplete");
  assert.deepEqual([r.buildings.share,r.props.counts,r.voids.count,r.actors.share],[null,null,null,null]);
});
test("exact and resampled/reversed physical duplicates do not improve road denominators",()=>{
  const p=[[0,0,0],[12,0,0],[12,0,12],[0,0,12],[0,0,0]];
  const q=[[12,0,6],[12,0,0],[0,0,0],[0,0,12],[12,0,12],[12,0,6]];
  const r=Audit.roadAudit([aRoad,road("alias",[[30,0,30],[10,0,10],[0,0,0]]),
    road("ring",p,2,true),road("ring-alias",q,2,true)],[anAlley]);
  assert.deepEqual(r.aliases,[{id:"alias",of:"main"},{id:"ring-alias",of:"ring"}]);
  assert.equal(r.motor.routes,2);
  assert.equal(r.motor.nonOrthogonalRoutes,1);
  assert.equal(r.motor.nonOrthogonalMeters,Math.hypot(30,30));
});
test("axis bends, slope, tiny corner rounds and exactly five degrees do not buy a new qualifying route",()=>{
  const d=100*Math.tan(5*Math.PI/180);
  const r=Audit.roadAudit([road("orthogonal-bend",[[0,0,0],[90,20,0],[92,20,2],[92,20,95]]),
    road("five",[[200,0,0],[300,0,d]])],[anAlley]);
  assert.equal(r.motor.nonOrthogonalRoutes,0);
  assert.equal(r.motor.positiveOffAxis,1);
  assert.equal(r.motor.knownSlopeMeters,90);
  assert.ok(Math.abs(r.motor.nonOrthogonalMeters-Math.SQRT2*2)<1e-9);
});
test("malformed or duplicate road IDs never pass even if valid road samples dominate",()=>{
  const r=Audit.roadAudit([aRoad,road("main",[[300,0,300],[320,0,320]]),
    road("nan",[[300,0,300],[NaN,0,320]]),road("vertical",[[30,0,300],[30,3,300]]),
    road("empty-closed",[[0,0,100],[1,0,100]],2,true),
    road("backtrack",[[0,0,100],[10,0,100],[0,0,100]])],[anAlley]);
  assert.equal(r.status,"incomplete");
  assert.deepEqual(r.errors,["duplicate-road-id:main","invalid-road-line:nan","invalid-road-segment:vertical","invalid-road-line:empty-closed","repeated-road-vertex:backtrack"]);
  assert.equal(Audit.roadAudit([aRoad],[]).status,"incomplete");
});
test("all trusted gates can pass with complete world-bound source records; values keep separate meanings",()=>{
  const r=Audit.report(complete());
  assert.equal(r.status,"pass");
  assert.equal(r.buildings.share,.5);
  assert.deepEqual(r.props.counts,{roadsideParked:1,projectingSigns:1,eyeLevelProps:1,eyeLevelInstances:2});
  assert.equal(r.voids.count,0);
  assert.equal(r.actors.share,.4);
});
test("rotated rectangles are rectangles; concave forms, genuine chamfers and curve approximations count",()=>{
  const angle=.321;
  const rotated=square.map(([x,y])=>[2+x*Math.cos(angle)-y*Math.sin(angle),2+x*Math.sin(angle)+y*Math.cos(angle)]);
  assert.equal(Audit.outline(rotated).nonRectangular,false);
  assert.equal(Audit.outline([[0,0],[2,0],[4,0],[4,4],[0,4]]).nonRectangular,false);
  assert.equal(Audit.outline(polyL).nonRectangular,true);
  assert.equal(Audit.outline([[0,0],[6,0],[6,4],[4,4],[4,2],[2,2],[2,4],[0,4]]).nonRectangular,true);
  assert.equal(Audit.outline([[0,0],[3,0],[4,1],[4,4],[0,4]]).nonRectangular,true);
  assert.equal(Audit.outline([[0,0],[4,0],[4,.85],[3.7,1.6],[3,2.2],[2.2,2.7],[0,2.7]]).nonRectangular,true);
  assert.equal(Audit.outline([[0,0],[5,5],[1,4],[4,0]]),null);
});
test("a repeated, resampled and reversed footprint cannot fill a second independent building",()=>{
  const f=complete();
  const duplicate=building("fake",[[0,6],[3,6],[3,2],[7,2],[7,0],[3,0],[0,0],[0,6]]);
  f.manifests.buildings.ids.push(duplicate.id);
  f.evidence.buildings.records.push(duplicate);
  const r=Audit.report(f);
  assert.equal(r.buildings.status,"incomplete");
  assert.equal(r.buildings.share,null);
  assert.equal(r.buildings.observedNonRectangular,1);
  assert.deepEqual(r.buildings.missing,["metro/fake"]);
});
test("malformed or reused IDs, object parts and scene revisions are not counted as proof",()=>{
  const f=complete();
  const duplicate=thing("ghost-sign",{kind:"sign",mount:"projecting",instanceRefs:["mesh/neon"]});
  f.manifests.props.ids.push(duplicate.id);
  f.evidence.props.records.push(duplicate);
  assert.equal(Audit.report(f).props.counts,null);
  assert.equal(Audit.report(f).props.observedCounts.projectingSigns,1);
  const stale=complete();stale.evidence.props.scene="c".repeat(64);
  assert.equal(Audit.report(stale).props.observed,0);
  const bad=complete();bad.manifests.buildings.ids.push(bad.manifests.buildings.ids[0]);
  assert.equal(Audit.report(bad).buildings.status,"incomplete");
  const duplicateSample=complete();
  const next={...duplicateSample.evidence.actors.records[0],id:"oldtown/game"};
  duplicateSample.manifests.actors.ids.push(next.id);
  duplicateSample.evidence.actors.records.push(next);
  assert.equal(Audit.report(duplicateSample).actors.status,"incomplete");
});
test("scanned zero needs a nonempty complete matching terrain-layer manifest, not an empty list or exemptions",()=>{
  const f=complete();
  f.evidence.voids.records=[zone("scanned",[[0,0,15,20],[0,20,25,34]])];
  assert.equal(Audit.report(f).voids.count,0);
  f.evidence.voids.records=[zone("scanned",[[0,0,15.01,16]])];
  const hit=Audit.report(f);
  assert.equal(hit.status,"fail");
  assert.equal(hit.voids.count,1);
  assert.deepEqual(hit.voids.observedEmpty[0].rect,[0,0,15.01,16]);
  for(const r of [[],[{...zone("excluded"),reason:"water"}],[{...zone(),bounds:[0,0,16,16]}]]) {
    f.evidence.voids.records=r;
    assert.equal(Audit.report(f).voids.count,null);
  }
  f.evidence.voids.records=[zone()];
  f.evidence.voids.coverage="partial";
  const partial=Audit.report(f);
  assert.equal(partial.voids.observed,1);
  assert.equal(partial.voids.count,null);
  assert.equal(partial.status,"incomplete");
});
test("35% road share and 45% first-floor shape share are strict, not rounded UI thresholds",()=>{
  const f=complete();
  f.roads=Array.from({length:20},(_,i)=>{
    const e=i<7;
    return road("threshold-"+i,[[i*50,0,0],[i*50+(e?6:10),0,e?8:0]]);
  });
  const r=Audit.roadAudit(f.roads,f.lanes);
  assert.equal(r.motor.routeShare,.35);
  assert.equal(r.motor.lengthShare,.35);
  assert.equal(r.status,"fail");
  const b=Array.from({length:20},(_,i)=>building("threshold-"+i,alias(i<9?polyL:square,i*15)));
  f.manifests.buildings.ids=b.map(x=>x.id);f.evidence.buildings.records=b;
  assert.equal(Audit.report(f).buildings.share,.45);
  assert.equal(Audit.report(f).buildings.status,"fail");
});
test("console includes visible gate evidence and never serializes an absent vacancy measurement as zero",()=>{
  const lines=[];
  const r=Audit.log({roads:Streets.ROADS,lanes:Fabric.LANES},{info:(line,data)=>lines.push({line,data})});
  assert.equal(lines.length,1);
  assert.equal(lines[0].data,r);
  const {groups}=reconstruct(Streets.ROADS,Fabric.LANES);
  for(const [label,k] of [["车行","motor"],["巷网","fabric"],["合计","network"]]){
    const a=groups[k],pct=x=>(x*100).toFixed(2)+"%";
    const part=label+" 路线一半以上偏轴 "+pct(a.routeShare)+"（"+a.majority+"/"+a.routes+"） / 偏轴里程 "+pct(a.lengthShare);
    assert.ok(lines[0].line.split(" | ").includes(part),part);
  }
  assert.match(lines[0].line,/>15×15m 空地 未核验/);
  assert.match(lines[0].line,/静车\/挑牌\/人眼层原生实例 未核验/);
});
