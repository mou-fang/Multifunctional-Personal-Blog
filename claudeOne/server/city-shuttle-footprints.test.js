'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const Census=require('../scripts/city-shuttle-footprints.cjs');
const Audit=require('../js/city-shuttle-city-audit');
const Fabric=require('../js/city-shuttle-fabric');
const Scene=require('../js/city-shuttle-scene');

const rect=(l,n,r,s)=>[[l,n],[r,n],[r,s],[l,s]];
const intersect=(a,b)=>Census.conflicts([{id:'a',firstFloor:a},{id:'b',firstFloor:b}]);

test('positive-area overlaps exclude both addresses, not shared edges or open courtyards',()=>{
  const square=rect(0,0,4,4),u=[[0,0],[1,0],[1,3],[3,3],[3,0],[4,0],[4,4],[0,4]];
  assert.deepEqual(intersect(square,rect(4,0,10,4)),[]);
  assert.deepEqual(intersect(square,rect(-4,-4,0,0)),[]);
  assert.deepEqual(intersect(u,rect(1,1,3,3)),[]);
  assert.equal(intersect(square,square).length,1);
  assert.equal(intersect(u,rect(1,1,3,3.01)).length,1);
  assert.equal(intersect([[0,0],[4,4],[4,4.1],[0,.1]],[[0,2],[4,-2],[4,-1.9],[0,2.1]]).length,1);
});

test('source roster is independent; real packed collision walls, not doors or decoration, determine the result',()=>{
  const plans=Census.inventory();
  assert.equal(plans.size,2161);
  const scene=Scene.build({render:true}),worldKey=createHash('sha256').update(scene.packed).digest('hex');
  const groups=Census.collect(scene,plans);
  const checked=Census.survey(scene);
  assert.equal(checked.worldKey,worldKey);
  const {audit,byKind,pending,disputed,intersections}=checked;
  assert.deepEqual([audit.status,audit.share,checked.evidence.buildings.coverage],['incomplete',null,'partial']);
  // At Shidong's first market the rebuilt south pier recovers one
  // previously unverified address. Both markets keep their old roster.
  assert.deepEqual([audit.expected,audit.observed,audit.observedNonRectangular],[2161,2073,1448]);
  assert.deepEqual(new Set(audit.missing),new Set(pending.map(p=>p.id)));
  assert.equal(pending.length,88);
  // The old overlapping masonry at this corner was replaced by a full
  // solid ring. Account for its recovered address in the denominator.
  const restored=checked.evidence.buildings.records.find(r=>r.id==='metro/rongqiao/parcel-5-0-6');
  assert.ok(restored&&Audit.outline(restored.firstFloor).nonRectangular);
  assert.equal(intersections.length,3);
  assert.equal(disputed.length,6);
  assert.ok(disputed.every(r=>audit.missing.includes(r.id)));
  assert.equal(disputed.filter(r=>Audit.outline(r.firstFloor).nonRectangular).length,3);
  assert.deepEqual(byKind.elm,{expected:42,verified:42,nonRectangular:42});
  assert.deepEqual(byKind.stepped,{expected:427,verified:427,nonRectangular:427});
  assert.deepEqual(byKind.workshop,{expected:977,verified:977,nonRectangular:977});
  assert.equal(byKind.prism.nonRectangular,2);
  assert.equal(byKind.litchi.verified,172);
  for(const kind of ['village','podium','box','litchi'])assert.equal(byKind[kind].nonRectangular,0);
  const records=checked.evidence.buildings.records;
  // Check every rendered component too, including the 255 non-solid
  // surface records restored from the compact worker packet.
  const bankFirst=scene.objects.filter(o=>o.id.startsWith('metro/financial-south-blocks/')&&
    /side-alley-(0-|1-[0-2]$|1-[0-2]-)|parcel-(0-|1-0-)/.test(o.id));
  assert.equal(bankFirst.length,2504);
  const frozen=createHash('sha256').update(JSON.stringify(bankFirst.map(o=>[o.id,...o.values]))).digest('hex');
  assert.equal(frozen.slice(0,24),'ae2837edde90e71a88f64191');
  // The register still has the same addresses. Each new bend must be
  // backed by both a complete ring of packed walls and a real map polygon.
  const workshops=records.filter(r=>plans.get(r.id).kind==='workshop');
  const outlines=new Map(Fabric.VILLAGE_OUTLINES.map(o=>[o.id,o.points]));
  assert.equal(outlines.size,workshops.length);
  assert.deepEqual(['rongqiao','ferry-village','tangxi','dock-village','loom-court','nancang','banyan-lanes','shidong-south','shidong-north','shijing-east'].map(key=>
    workshops.filter(r=>r.id.startsWith('metro/'+key+'/')).length),[118,103,155,64,38,58,41,60,108,54]);
  assert.equal(workshops.filter(r=>r.id.startsWith('metro/shijing-wai/well-parcel-')).length,56);
  assert.equal(workshops.filter(r=>r.id.startsWith('metro/shijing-wai/herbs-parcel-')).length,40);
  assert.equal(workshops.filter(r=>r.id.startsWith('metro/shijing-wai/mill-parcel-')).length,37);
  assert.equal(workshops.filter(r=>r.id.startsWith('metro/shijing-wai/tiles-parcel-')).length,45);
  assert.deepEqual(pending.filter(p=>p.id.startsWith('metro/shijing-wai/mill-')).map(p=>[p.id,p.reason]),
    ['2-0-1','2-0-2','3-0-0','3-0-1'].map(lot=>['metro/shijing-wai/mill-parcel-'+lot,'annex']));
  // The shop on the first market's south side now has continuous
  // masonry between both openings. The tailor hall uses a separate mesh.
  assert.ok(workshops.some(r=>r.id==='metro/shidong-north/parcel-6-0-1'));
  assert.deepEqual(pending.filter(r=>r.id.startsWith('metro/shidong-north/')).map(r=>[r.id,r.reason]),[
    ['metro/shidong-north/parcel-11-0-3','out-of-bounds-opening'],
    ['metro/shidong-north/parcel-11-1-0','special-hall']
  ]);
  assert.deepEqual(pending.filter(r=>r.id.startsWith('metro/shijing-east/')).map(r=>[r.id,r.reason]),[
    ['metro/shijing-east/parcel-6-0-2','special-hall']
  ]);
  const market=records.filter(r=>r.id.startsWith('metro/banyan-lanes/'));
  assert.equal(market.length,58);
  assert.ok(workshops.some(r=>r.id==='metro/banyan-lanes/parcel-2-2-1'));
  for(const r of workshops){
    const ring=outlines.get(r.id);
    assert.equal(ring?.length,r.firstFloor.length,r.id);
    for(const [i,[x,z]] of r.firstFloor.entries())
      assert.ok(Math.hypot(x-ring[i][0],z-ring[i][1])<.0006,r.id+' map misses its masonry');
  }
  const loom=records.filter(r=>r.id.startsWith('metro/loom-court/'));
  assert.equal(loom.length,53);
  assert.deepEqual(pending.filter(p=>p.id.startsWith('metro/loom-court/')).map(p=>[p.id,p.reason]),
    ['1-0-1','2-0-0','3-0-0','3-0-1','4-1-0','7-1-4','8-0-2'].map(lot=>
      ['metro/loom-court/parcel-'+lot,lot==='2-0-0'?'through-passage':'annex']));
  const dock=records.filter(r=>r.id.startsWith('metro/dock-village/'));
  assert.equal(dock.length,66);
  assert.deepEqual(pending.filter(p=>p.id.startsWith('metro/dock-village/')).map(p=>[p.id,p.reason]),
    ['0-0-2','2-1-2','4-0-1','5-1-3'].map(lot=>['metro/dock-village/parcel-'+lot,'annex']));
  const tangxi=workshops.filter(r=>r.id.startsWith('metro/tangxi/'));
  const untouched=['1-0-3','2-1-0','3-1-2','4-0-5','6-1-5'];
  const tangxiLots=Array.from({length:8},(_,row)=>[9,11].flatMap((n,j)=>
    Array.from({length:n},(_,i)=>row+'-'+j+'-'+i))).flat();
  assert.deepEqual(tangxi.map(r=>r.id).sort(),tangxiLots.filter(id=>!untouched.includes(id))
    .map(id=>'metro/tangxi/parcel-'+id).sort());
  const bank=records.filter(r=>r.id.startsWith('metro/financial-south-blocks/')&&Audit.outline(r.firstFloor).nonRectangular);
  const expected=[[0,0,8],[0,1,8],[1,0,4],[1,1,4],[2,0,7],[3,0,4],
    [3,1,3],[4,0,4],[4,1,3],[5,0,5],[5,1,6]].flatMap(([row,strip,n])=>
    Array.from({length:n},(_,i)=>'metro/financial-south-blocks/parcel-'+row+'-'+strip+'-'+i));
  assert.deepEqual(bank.map(r=>r.id).sort(),expected.sort());
  const {classify}=require('../scripts/city-shuttle-footprint-review.cjs');
  for(const r of loom)if(plans.get(r.id).kind==='workshop')
    assert.ok(classify(r.firstFloor).ratio>.13,r.id+' lost its loom bay');
  for(const r of dock)if(plans.get(r.id).kind==='workshop')
    assert.ok(classify(r.firstFloor).ratio>.07,r.id+' lost its loading bay');
  for(const r of tangxi)assert.ok(classify(r.firstFloor).ratio>(r.id.includes('parcel-5-0-')?.07:.055),r.id+' has no real folded bay');
  for(const r of bank)assert.ok(classify(r.firstFloor).ratio>.07,r.id+' has no substantial ground recess');
  // One end building beside Silver Bay's flight route intentionally
  // keeps its rectangular walls. No shading panel counts as a footprint.
  const river=records.filter(r=>r.id.startsWith('metro/west-river-blocks/')&&Audit.outline(r.firstFloor).nonRectangular);
  const quay=[[0,0,8],[0,1,8],[1,0,9],[1,1,8],[2,0,8],[2,1,9]].flatMap(([row,strip,n])=>
    Array.from({length:n},(_,i)=>'metro/west-river-blocks/parcel-'+row+'-'+strip+'-'+i));
  assert.deepEqual(river.map(r=>r.id).sort(),quay.filter(id=>!id.endsWith('parcel-1-1-0')).sort());
  for(const r of river)assert.ok(classify(r.firstFloor).ratio>.07,r.id+' has no substantial quay recess');
  const elmNecks=records.filter(r=>r.id.startsWith('metro/oldtown-east-courts/')&&plans.get(r.id).kind==='stepped');
  const elmExpected=[[0,0,6],[0,1,7],[1,0,6],[1,1,7],[3,0,6],[3,1,7],[4,0,5],[4,1,7],[5,0,6],[5,1,7]].flatMap(([row,strip,n])=>
    Array.from({length:n},(_,i)=>'metro/oldtown-east-courts/parcel-'+row+'-'+strip+'-'+i));
  assert.deepEqual(elmNecks.map(r=>r.id).sort(),elmExpected.sort());
  for(const r of elmNecks)assert.ok(classify(r.firstFloor).ratio>.06,r.id+' has no deep Elm bay');
  const arcade=records.filter(r=>r.id.startsWith('metro/oldtown-courts/')&&Audit.outline(r.firstFloor).nonRectangular);
  assert.deepEqual(arcade.map(r=>r.id).sort(),[0,1,2,3,4,5].flatMap(row=>
    Array.from({length:row===2?7:8},(_,i)=>'metro/oldtown-courts/parcel-'+row+'-0-'+i)));
  for(const r of arcade){
    const outer=/parcel-[05]-/.test(r.id);
    assert.equal(plans.get(r.id).kind,outer?'stepped':'elm');
    if(outer)assert.ok(classify(r.firstFloor).ratio>.085,r.id+' lost its shop court');
  }
  assert.ok(records.some(r=>r.floorY>1),'stepped villages must use the real elevation');
  for(const r of records){
    assert.ok(plans.has(r.id));
    const wall=groups.get(r.id)[0];
    assert.equal(r.boundaryRef,wall.id);
    assert.equal(wall.v[17],1);
    assert.ok(Math.abs((wall.v[16]===3?wall.v[1]:wall.v[1]-wall.v[4])-r.floorY)<.0006);
  }

  // Deleting interior masonry, not just a corner, must invalidate a square.
  const find=kind=>records.find(r=>plans.get(r.id).kind===kind).id;
  const rejected=(id,parts)=>assert.throws(()=>Census.verify(plans.get(id),parts));
  for(const kind of ['village','podium','stepped','workshop','litchi','elm','prism','box']){
    const id=find(kind),parts=groups.get(id);
    rejected(id,[]);
    for(let i=0;i<parts.length;i++)rejected(id,parts.filter((_,j)=>j!==i));
    const altered=parts.map(({id,v})=>({id,v:v.slice()}));
    altered[0].v[17]=0;rejected(id,altered);
    altered[0].v[17]=1;
    altered[0].v[1]+=7;rejected(id,altered);
  }
  const back='metro/tangxi/parcel-5-1-7',thin=groups.get(back).map(({id,v})=>({id,v:v.slice()}));
  thin[0].v[4]-=.1;thin[0].v[1]-=.1;
  rejected(back,thin);
  // A rotated box or four measured doors alone cannot replace a wing.
  assert.throws(()=>Census.verify({...plans.get(back),envelope:[]},groups.get(back)));
  const id=find('village'),plan=plans.get(id);
  assert.equal(plan.cuts.length,4);
  assert.throws(()=>Census.verify({...plan,cuts:[]},groups.get(id)));
  const pocket=find('stepped'),registered=plans.get(pocket);
  const altered=registered.envelope.map(p=>p.slice());
  altered[3][0]+=.15;altered[4][0]+=.15;
  assert.throws(()=>Census.verify({...registered,envelope:altered},groups.get(pocket)));
  const short=groups.get(pocket).map(({id,v})=>({id,v:v.slice()}));
  const core=short.find(p=>p.id.includes('podium-core')).v;
  core[4]-=.5;core[1]-=.5;
  rejected(pocket,short);
  const bent=find('elm'),fake=groups.get(bent).map(({id,v})=>({id,v:v.slice()}));
  fake[1].v[3]+=.05;rejected(bent,fake);
  assert.equal(Census.inventory().size,2161);
});

test('a compact diagnostic packet cannot silently sign a different world',()=>{
  assert.throws(()=>Census.survey({paintRuns:[{road:'example',at:0}]}),/render:true/);
});


test('village street maps draw the verified court edges in both themes',t=>{
  const previous=global.Path2D;
  global.Path2D=class{
    points=[];
    moveTo(x,z){this.points=[[x,z]];}
    lineTo(x,z){this.points.push([x,z]);}
    closePath(){this.closed=true;}
    rect(){} ellipse(){} addPath(){}
  };
  t.after(()=>{if(previous)global.Path2D=previous;else delete global.Path2D;});
  const Maps=require('../js/city-shuttle-map');
  for(const theme of ['neumorphism','liquid-glass']){
    const drawn=new Set();
    const ctx=new Proxy({
      fill(path){if(path?.closed)drawn.add(JSON.stringify(path.points));},
      measureText:()=>({width:18})
    },{get:(o,k)=>o[k]??(()=>{})});
    const map=Maps.create({clientWidth:320,clientHeight:320,getContext:()=>ctx,
      ownerDocument:{body:{dataset:{theme}},defaultView:{devicePixelRatio:1}}},{range:560});
    for(const [x,z] of [[-1250,2304],[-700,532],[-801,2296],[1591,-749],[-945,1800],[-990,2040],[-612,2059.6],[-608,1750],[588,1552]])assert.ok(map.draw({x,z}));
    for(const lot of Fabric.VILLAGE_OUTLINES)assert.ok(drawn.has(JSON.stringify(lot.points)),theme+' missed '+lot.id);
    map.dispose();
  }
});
