'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const crypto=require('node:crypto'),vm=require('node:vm');
const B=require('../scripts/city-shuttle-quality.cjs');
const A=require('../js/city-shuttle-city-audit'),S=require('../js/city-shuttle-streets');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const worldKey=hash('fixture');
function packet(name,ids,records,meta={}){
  const source=A.SOURCES[name];
  const q={worldKey,manifests:{[name]:{source:source.manifest,scene:worldKey,ids,...meta}},
    evidence:{[name]:{source:source.evidence,scene:worldKey,coverage:'partial',records}}};
  q.audit=A.report(q)[name];
  return q;
}
test('the complete byte sequence independently binds a real road recipe to the four runtime commitments',async()=>{
  const p={packed:Float32Array.from({length:78},(_,i)=>i/19),
    paintRuns:[{road:'financial-east',at:1},{road:'port-gate',at:3}]};
  const layers=S.paintLayers(p.packed,p.paintRuns);
  const key=hash(S.expandPaint(p.packed,p.paintRuns));
  const a=await B.bind(key,p,layers);
  assert.equal(a.compactObjects,3);assert.equal(a.visualObjects,layers.packed.length/26);
  await assert.rejects(B.bind(hash(p.packed),p,layers),/full stream/);
  layers.packed[43]+=1;
  await assert.rejects(B.bind(key,p,layers),/full stream/);
  const lens={window:{}};
  vm.runInNewContext(B.script({x:'</script>'}),lens);
  assert.equal(lens.window.CityShuttleQualitySnapshot.x,'</script>');
  assert.ok(!B.script({x:'</script>'}).includes('</script>'));
});
test('partial first-floor IDs remain the denominator, and a mixed world or overlapping index cannot publish',()=>{
  const q=packet('buildings',['plot/a','plot/b'],[{id:'plot/a',boundaryRef:'boundary/a',floorY:1,
    firstFloor:[[1,1],[10,1],[10,4],[7,4],[7,10],[1,10]]}]);
  q.pending=[{id:'plot/b'}];
  assert.deepEqual(B.buildings(q,worldKey),{observed:1,expected:2,nonRectangular:1,pending:1});
  assert.throws(()=>B.buildings(q,hash('other')),/mixed worlds/);
  q.pending[0].id='plot/a';
  assert.throws(()=>B.buildings(q,worldKey),/denominator/);
  q.manifests.buildings.ids.push('plot/b');
  assert.throws(()=>B.buildings(q,worldKey),/unattributable/);
});
test('separate genuine roadside from off-street vehicles; count fixtures, own slots and eye-height centers separately',()=>{
  const ids=['one/car','one/lot','one/sign','one/bench'];
  const rows=[{kind:'vehicle',placement:'curb',stationary:true},{kind:'vehicle',placement:'lot',stationary:true},
    {kind:'sign',mount:'projecting'},{kind:'street-prop',y:1.2,groundY:.3,render:'native-webgl2-instanced'}]
    .map((r,i)=>({...r,id:ids[i],instanceRefs:i===3?['m/3','m/4']:['m/'+i]}));
  const q=packet('props',ids,rows),compact=hash('pack');
  q.scope={registrationOnly:true,preCullOnly:true,citywideCount:null,sites:['one'],verifiedLotCars:1,components:5,eyeCentreInstances:1};
  q.renderer={packet:compact,preCullInstances:6,fullObjects:5,compactObjects:4};
  q.proofs=ids.map((id,i)=>({id,indices:i===3?[3,4]:[i],slots:i===3?[3,4]:[i],
    evidence:i===3?{level:'eye',centres:1}:{placement:rows[i].placement}}));
  const read=()=>B.props(q,worldKey,compact,{compactObjects:4,visualObjects:1});
  assert.deepEqual(read(),{sites:1,observed:4,expected:4,components:5,roadsideParked:1,
    lotParked:1,projectingSigns:1,eyeLevelProps:1,eyeLevelInstances:2,eyeCentres:1});
  q.scope.verifiedLotCars=0;assert.throws(read,/inventory/);q.scope.verifiedLotCars=1;
  q.proofs[1].slots[0]=0;assert.throws(read,/reused/);q.proofs[1].slots[0]=1;
  q.proofs[3].evidence.centres=2;assert.throws(read,/inventory/);
});
test('a >15m witness and each pending layer remain distinct; stale scans are never treated as zero',()=>{
  const ids=['ground/first','network/other'],regions=ids.map((id,i)=>({id,layer:id.split('/')[0],bounds:[50*i,1,50*i+39,40]}));
  const proof={state:'scanned',emptyRects:[[2,4,20,22]],domain:regions[0]};
  const ref='proof/'+hash(JSON.stringify({worldKey,proof}));
  const q=packet('voids',ids,[{...regions[0],scanRef:ref,state:proof.state,emptyRects:proof.emptyRects}],{regions});
  q.proofs={[ref]:structuredClone(proof)};q.version=19;
  q.scope={pending:[ids[1]],coverage:'partial',method:'halo-centre-sweep-v19',count:null,side:15,observedWitnesses:1};
  assert.deepEqual(B.voids(q,worldKey),{method:q.scope.method,expected:2,observed:1,pending:[ids[1]],
    witnesses:[{id:ids[0],rect:proof.emptyRects[0]}]});
  q.scope.count=0;assert.throws(()=>B.voids(q,worldKey),/vacancy coverage/);q.scope.count=null;
  q.proofs[ref].domain.bounds[0]+=1;assert.throws(()=>B.voids(q,worldKey),/vacancy witness/);
});

test('reserve timing once before the real imports; absent, restricted or truncated timing never stalls the Worker',()=>{
  const fs=require('node:fs'),path=require('node:path');
  const source=fs.readFileSync(path.join(__dirname,'../js/city-shuttle-worker.js'),'utf8');
  const urls=B.release().map(([id])=>id),worker=urls.find(x=>x.startsWith('city-shuttle-worker.js?'));
  const core=urls.find(x=>x.endsWith('.wasm')),folder='https://local.invalid/dev/js/';
  const wasm=new URL('../libs/'+core,folder).href;
  for(const mode of ['normal','missing','denied','getter','ignored']){
    let limit=250;
    const entries=[],calls=[],loaded=[];
    function add(name){if(entries.length<limit)entries.push({name});}
    const perf={
      getEntriesByType:type=>type==='resource'?entries:[],
      setResourceTimingBufferSize(n){
        assert.equal(this,perf);calls.push([loaded.length,n]);
        if(mode==='denied')throw Error('unavailable');
        if(mode==='normal')limit=n;
      }
    };
    const self={location:{href:folder+worker},performance:perf};
    if(mode==='missing')delete perf.setResourceTimingBufferSize;
    if(mode==='getter')Object.defineProperty(self,'performance',{get(){throw Error('restricted');}});
    // Run the entire Worker bootstrap, with real import declarations and
    // a bounded timing list. No real network request or engine is needed.
    const ctx={self,URL,importScripts(...ids){
      for(const name of ids){loaded.push(name);add(folder+name);}
    }};
    vm.runInNewContext(source,ctx);
    assert.equal(typeof self.onmessage,'function');
    assert.deepEqual(loaded.slice().sort(),urls.filter(id=>id!==worker&&id!==core));
    assert.deepEqual(calls,mode==='missing'||mode==='getter'?[]:[[0,1024]]);
    // Account for auxiliary resources and simulate the late engine fetch.
    for(let i=0;i<300;i++)add(folder+'auxiliary-'+i);
    add(wasm);
    const result=ctx.qualitySources(wasm);
    if(mode==='normal')assert.deepEqual(Array.from(result),urls);
    else assert.equal(result,null,mode);
  }
});
test('Worker observes actual same-origin releases only; resource timing is optional and cannot block startup',()=>{
  const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..');
  const source=fs.readFileSync(path.join(root,'js/city-shuttle-worker.js'),'utf8');
  const begin=source.indexOf('function qualitySources('),end=source.indexOf('self.onmessage = ',begin);
  assert.ok(begin>0&&end>begin);
  const releases=B.release().map(a=>a[0]),folder='https://local.invalid/dev/js/';
  const worker=releases.find(id=>id.startsWith('city-shuttle-worker.js?'));
  const core=new URL('../libs/'+releases.find(id=>id.endsWith('.wasm')),folder).href;
  const entries=releases.filter(id=>id!==worker).map(id=>({name:id.endsWith('.wasm')?core:folder+id}));
  entries.push({name:'https://other.invalid/js/city-shuttle-other.js?v=foreign'},
    {name:folder+'city-shuttle-real.js?v=test&private=value'},{name:folder+'unrelated.js'});
  const self={location:{href:folder+worker},performance:{getEntriesByType:k=>k==='resource'?entries:[]}};
  const read=vm.runInNewContext(source.slice(begin,end)+'\nqualitySources;', {self,URL});
  assert.deepEqual(Array.from(read(core)),releases);
  entries.splice(4,1);
  assert.notDeepEqual(Array.from(read(core)||[]),releases);
  assert.equal(read('https://foreign.invalid/city-shuttle-123.wasm'),null);
  self.performance={getEntriesByType(){throw Error('restricted');}};
  assert.equal(read(core),null);
  delete self.performance;
  assert.equal(read(core),null);
  delete self.location;
  assert.equal(read(core),null);
});
test('a changed imported file, Worker or engine with an unchanged release ID blocks regeneration and CI',()=>{
  const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..');
  const published=B.release();
  assert.doesNotThrow(()=>B.guard(published,B.release(),true));
  for(const target of ['night-cast.js','worker.js','life.js','street-visits.js','.wasm']){
    const changed=B.release(file=>{
      const bytes=fs.readFileSync(path.join(root,file));
      return file.endsWith(target)?Buffer.concat([bytes,Buffer.from('\n')]):bytes;
    });
    for(const strict of [true,false])assert.throws(()=>B.guard(published,changed,strict),/without version bump/);
  }
  const bumped=published.map(([id,hash])=>[id.replace('night-cast.js?v=','night-cast.js?v=new-'),hash]);
  assert.doesNotThrow(()=>B.guard(published,bumped,false));
  assert.throws(()=>B.guard(published,bumped,true),/stale resident/);
});

test('the developer route alone loads the read-only city evidence after the audit engine and before entry',()=>{
  const fs=require('node:fs'),path=require('node:path');
  const text=fs.readFileSync(path.join(__dirname,'../js/page-registry.js'),'utf8');
  const first=text.indexOf('developerJs:'),last=text.indexOf(']',first);
  const dependencies=['city-shuttle-city-audit','city-shuttle-quality','city-shuttle-quality-snapshot','city-shuttle'];
  let offset=first;
  for(const file of dependencies){
    const link='"js/'+file+'.js?v=';
    const cursor=text.indexOf(link);
    assert.ok(cursor>offset&&cursor<last,file);
    assert.equal(text.lastIndexOf(link),cursor);
    offset=cursor;
  }
  assert.ok(!text.includes('scripts/city-shuttle-quality.cjs'));
});

test('developer-only evidence failures clear cached claims, never turn game dependencies into optional assets',async()=>{
  const fs=require('node:fs'),path=require('node:path');
  const code=fs.readFileSync(path.join(__dirname,'../js/city-shuttle-trailer.js'),'utf8');
  const start=code.indexOf('  function loadAsset('),end=code.indexOf('  function show(',start);
  assert.ok(start>0&&end>start);
  const optional=['js/city-shuttle-quality.js?v=fresh','js/city-shuttle-quality-snapshot.js?v=fresh'];
  async function trial(target,developer){
    const paths=[...new Set([...optional,'js/city-shuttle.js?v=fresh',target])];
    const window={location:{origin:'https://city.invalid'},CityShuttleQualitySnapshot:{cached:true}};
    const metadata={developerJs:developer?paths:paths.slice()},removed=[];
    const document={
      createElement:()=>({remove(){removed.push(this.src);}}),
      head:{append(node){queueMicrotask(()=>node.src===new URL(target,window.location.origin+'/').href?
        node.onerror():node.onload());}}
    };
    const api=vm.runInNewContext(code.slice(start,end)+'\nloadScripts;',
      {window,document,URL,metadata,resources:new Map(),scriptGroups:new WeakMap()});
    if(developer&&optional.includes(target)){
      await api(paths);
      assert.equal(window.CityShuttleQualitySnapshot,null);
      assert.deepEqual(removed,[window.location.origin+'/'+target]);
    }else{
      await assert.rejects(api(paths),/Failed to load/);
      assert.equal(removed.length,paths.length);
      assert.equal(window.CityShuttleQualitySnapshot.cached,true);
    }
  }
  for(const path of optional){await trial(path,true);await trial(path,false);}
  for(const path of ['js/city-shuttle.js?v=fresh','js/city-shuttle-original.js?v=fresh',
    'js/city-shuttle-quality-controls.js?v=fresh','https://other.invalid/'+optional[0],
    'js/other/city-shuttle-quality.js?v=fresh',optional[1]+'&role=game'])await trial(path,true);
});

test('only the changed night cast and the exact single corresponding import are eligible for partial refresh',()=>{
  const fs=require('node:fs'),path=require('node:path'),root=path.join(__dirname,'..');
  const old=B.release(),read=file=>fs.readFileSync(path.join(root,file));
  const oldId=old.find(([id])=>id.startsWith('city-shuttle-night-cast.js?'))[0];
  const bumped=oldId+'-new';
  function changed(mutate=(_,p)=>p){
    let worker;
    const rows=B.release(file=>{
      let bytes=read(file);
      if(file==='js/city-shuttle-worker.js')bytes=Buffer.from(bytes.toString().replace(oldId,bumped));
      if(file==='js/city-shuttle.js')bytes=Buffer.from(bytes.toString().replace('worker.js?v=','worker.js?v=new-'));
      if(file==='js/city-shuttle-night-cast.js')bytes=Buffer.concat([bytes,Buffer.from('\n')]);
      bytes=mutate(file,bytes);
      if(file==='js/city-shuttle-worker.js')worker=bytes;
      return bytes;
    });
    return [rows,worker];
  }
  const [next,source]=changed();
  assert.doesNotThrow(()=>B.nightRelease(old,next,source));
  assert.throws(()=>B.nightRelease(old,old,source),/eligible/);
  assert.throws(()=>B.nightRelease(old,next.slice(1),source),/unrelated module/);
  assert.throws(()=>B.nightRelease(old,next,read('js/city-shuttle-worker.js')),/one cast import/);
  for(const name of ['worker.js','life.js','.wasm','night-lot.js']){
    const args=changed((file,data)=>file.endsWith(name)?Buffer.concat([data,Buffer.from('\n')]):data);
    assert.throws(()=>B.nightRelease(old,...args),/one cast import|without version bump/);
  }
  const [extra,extraCode]=changed((file,data)=>file.endsWith('worker.js')?
    Buffer.from(data.toString().replace('life.js?v=','life.js?v=new-')):data);
  assert.throws(()=>B.nightRelease(old,extra,extraCode),/unrelated module/);
  const [duplicate,code]=changed((file,data)=>file.endsWith('worker.js')?
    Buffer.from(data.toString()+'\n// '+JSON.stringify(bumped)):data);
  assert.throws(()=>B.nightRelease(old,duplicate,code),/one cast import/);
  const [same,body]=changed((file,data)=>file.endsWith('night-cast.js')?read(file):data);
  assert.throws(()=>B.nightRelease(old,same,body),/eligible/);
});
test('actor refresh refuses stale checksums, road totals and every channel of the actual render identity',()=>{
  const fs=require('node:fs'),path=require('node:path');
  const text=fs.readFileSync(path.join(__dirname,'../js/city-shuttle-quality-snapshot.js'),'utf8');
  const latest=JSON.parse(text.match(/window\.CityShuttleQualitySnapshot=(.*);\s*$/)[1]);
  const {body}=latest;
  const roads={status:'fail',errors:[]};
  ['motor','fabric','network'].forEach((id,i)=>{
    const [routes,nonOrthogonalRoutes,m,off]=body.roads[i];
    roads[id]={routes,nonOrthogonalRoutes,meters:m/1000,nonOrthogonalMeters:off/1000};
  });
  const args=[body.worldKey,body.index,roads];
  assert.equal(B.preserve(latest,...args),body);
  assert.throws(()=>B.preserve({...latest,checksum:hash('bad')},...args),/checksum/);
  assert.throws(()=>B.preserve(latest,hash('wrong'),body.index,roads),/render identity/);
  for(const field of Object.keys(body.index)){
    const index={...body.index,[field]:typeof body.index[field]==='string'?hash(field):body.index[field]+1};
    assert.throws(()=>B.preserve(latest,body.worldKey,index,roads),/render identity|Unverified/);
  }
  roads.fabric.meters+=.01;
  assert.throws(()=>B.preserve(latest,...args),/Unverified/);
});
