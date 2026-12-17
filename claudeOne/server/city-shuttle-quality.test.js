'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const S=require('../js/city-shuttle-streets'),F=require('../js/city-shuttle-fabric');
const A=require('../js/city-shuttle-city-audit'),Q=require('../js/city-shuttle-quality');
const roads=A.roadAudit(S.ROADS,F.LANES);
const build=require('../scripts/city-shuttle-quality.cjs').release();
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const seal=body=>({body,checksum:hash(JSON.stringify(body))});
function sample(n=2){
  // An offset view catches accidental hashing of the whole backing store.
  const p=new Float32Array(n*26+8).fill(32.3),base=p.subarray(4,-4);
  const runs=[{at:1,road:'financial-north'}],layers=S.paintLayers(base,runs);
  const worldKey=hash(S.expandPaint(base,runs));
  // Compute commitments independently using node:crypto, not Q.identity.
  function key(name,v){
    const bytes=Buffer.from(v.buffer,v.byteOffset,v.byteLength),hashes=[];
    for(let i=0;i<bytes.length;i+=1048576)hashes.push(hash(bytes.subarray(i,i+1048576)));
    return hash(JSON.stringify(['city-qa/1',name,1048576,bytes.length,hashes]));
  }
  const index={compactObjects:n,visualObjects:layers.packed.length/26,
    compact:key('compact',base),paint:key('visual',layers.packed),
    recipe:key('runs',Buffer.from('[["road","financial-north",1]]')),
    layout:key('layout',Uint32Array.of(0,0,26,1,0,layers.packed.length,0,26,base.length))};
  const body={protocol:'city-qa/1',worldKey,index,roads:Q.roadKey(roads),
    buildings:{expected:2,observed:1,nonRectangular:1,pending:1},
    props:{sites:1,expected:4,observed:4,components:11,roadsideParked:1,lotParked:1,
      projectingSigns:1,eyeLevelProps:1,eyeLevelInstances:3,eyeCentres:2},
    voids:{method:'halo-centre-sweep-v19',observed:1,expected:2,pending:['network/pending'],
      witnesses:[{id:'ground/bare',rect:[11,12,27,28]}]},
    actors:{release:build,site:'neon/night-street',weather:'dry',minute:1270,duration:7.2,
      uniqueResidents:4,personSeconds:19,purposefulSeconds:10}};
  return {offline:seal(body),roads,n,base,runs,layers};
}
const verify=({offline,roads,n,base,runs,layers},...options)=>Q.verify(offline,roads,n,base,runs,layers,...options);
test('bind the exact compact view, renderer visual layer, interleave and canonical ordered recipe to one world',async()=>{
  const x=sample(),key=x.offline.body;
  assert.deepEqual(await verify(x),key);
  x.runs[0]={road:'financial-north',at:1};
  assert.deepEqual(await verify(x),key,'property insertion order is not recipe order');
  new Float32Array(x.base.buffer)[0]=-.31;
  assert.deepEqual(await verify(x),key,'unused bytes are not world rows');
  for(const change of [
    x=>x.base[5]=16.4,
    x=>x.layers.packed[26]=78.01,
    x=>x.layers.spans.reverse(),
    x=>x.layers.spans.splice(1,1),
    x=>x.layers.spans[0].end--,
    x=>x.layers.spans.unshift(x.layers.spans[0]),
    x=>x.layers.spans.push(x.layers.spans.at(-1)),
    x=>x.runs[0].road='other-road',
    x=>x.runs[0].at=0,
    x=>x.runs[0].extra=true,
    x=>x.n++,
    x=>x.runs=null,
    x=>x.layers=null,
    x=>x.offline=null,
    x=>x.offline.checksum='0'.repeat(64),
    x=>x.offline.body.worldKey='c'.repeat(64),
    x=>x.offline.body.buildings.nonRectangular=0,
    x=>x.offline.body.props.roadsideParked=2,
    x=>x.offline.body.voids.witnesses=[],
    x=>x.offline.body.actors.purposefulSeconds=18,
    x=>x.roads={...roads,status:'incomplete'}
  ]){
    const q=sample();
    change(q);
    assert.equal(await verify(q),null,String(change));
  }
});
test('reject partial, impossible or overclaimed evidence even with a freshly computed checksum',async()=>{
  for(const change of [
    b=>b.protocol='city-qa/0',
    b=>b.worldKey='not-a-world-key',
    b=>b.roads[1][0]--,
    b=>b.buildings.observed=0,
    b=>b.buildings.share=1,
    b=>b.buildings.nonRectangular++,
    b=>b.props.eyeCentres=4,
    b=>b.props.eyeLevelInstances=30,
    b=>b.props.components=1,
    b=>b.props.roadsideParked+=b.props.lotParked,
    b=>b.props.expected++,
    b=>b.props.sites=0,
    b=>b.voids.count=0,
    b=>b.voids.observed=0,
    b=>b.voids.pending.length=0,
    b=>b.voids.pending[0]='ground/bare',
    b=>b.voids.witnesses.push(b.voids.witnesses[0]),
    b=>b.voids.witnesses[0].rect[3]=27,
    b=>b.actors.weather='rain',
    b=>b.actors.minute=1271,
    b=>b.actors.personSeconds=32,
    b=>b.actors.purposefulSeconds=20,
    b=>b.actors.share=.41,
    b=>b.status='pass'
  ]){
    const x=sample();
    change(x.offline.body);x.offline=seal(x.offline.body);
    assert.equal(await verify(x),null,String(change));
  }
});
test('bounded read-only asynchronous digest, dropped or unsupported checks give no sample',async()=>{
  const whole=sample(30123),calls=[];
  const subtle={async digest(algorithm,bytes){
    assert.equal(algorithm,'SHA-256');assert.ok(bytes.byteLength<=1048576);
    calls.push(bytes);return crypto.webcrypto.subtle.digest(algorithm,bytes);
  }};
  assert.deepEqual(await verify(whole,subtle),whole.offline.body);
  const chunks=calls.filter(x=>x.buffer===whole.base.buffer);
  assert.equal(chunks.length,3);
  assert.equal(chunks.reduce((s,v)=>s+v.byteLength,0),whole.base.byteLength);
  whole.base[whole.base.length-1]=-12;
  assert.equal(await verify(whole,subtle),null);
  assert.equal(await verify(sample(),null),null);
  assert.equal(await verify(sample(),{digest(){throw Error('unavailable');}}),null);
  const x=sample(30123);let alive=true;
  assert.equal(await verify(x,{digest(algorithm,bytes){
    if(bytes.buffer===x.base.buffer)alive=false;
    return subtle.digest(algorithm,bytes);
  }},()=>alive),null);
});

test('one asynchronous report after static upload, honest unknown totals and separately labeled local samples',async()=>{
  const x=sample(),jobs=[],out=[],logger={info:(line,r)=>out.push({line,r})};
  const opts={audit:A,input:{roads:S.ROADS,lanes:F.LANES},snapshot:x.offline,objects:x.n,live:()=>true,
    logger,resources:x.offline.body.actors.release.map(a=>a[0]),defer:fn=>jobs.push(fn)};
  const mount=Q.start(opts);
  assert.equal(out.length,0);
  mount.read(x.base,x.runs,x.layers);mount.finish();mount.read(x.base,x.runs,x.layers);
  assert.equal(out.length,0,'no digest or logging stalls the first frame');
  assert.equal(jobs.length,1);
  await jobs.shift()();
  assert.equal(out.length,1);
  let {line,r}=out[0];
  assert.equal(r.scene,x.offline.body.worldKey);
  assert.equal(r.status,'incomplete');assert.equal(r.roads.status,roads.status);
  assert.equal(r.buildings.share,null);assert.equal(r.props.counts,null);
  assert.equal(r.actors.share,null);assert.equal(r.voids.count,null);
  assert.equal(r.props.observedCounts.roadsideParked,1);assert.equal(r.props.verifiedLotCars,1);
  assert.deepEqual(r.voids.missing,['network/pending']);
  assert.deepEqual(r.voids.observedEmpty,[{id:'ground/bare',rect:[11,12,27,28]}]);
  for(const label of ['>35%','>45% 未核验','中心在层内 2','伸出式招牌 1','场内另停 1','待核 1',
    '已证实 1 个空白矩形','目的驻留仅举例','21:10','全城 ≥40% 未核验'])assert.ok(line.includes(label),label);
  let live=true;
  Q.start({...opts,live:()=>live}).read(x.base,x.runs,x.layers);
  live=false;await jobs.shift()();
  assert.equal(out.length,1,'an old mount cannot report into the next game');
  for(const resources of [null,[],opts.resources.slice(1),opts.resources.map(s=>s.replace('night-cast.js?v=','night-cast.js?v=old-'))]){
    Q.start({...opts,resources}).read(x.base,x.runs,x.layers);await jobs.shift()();
    const stale=out.pop();
    assert.equal(stale.r.actors.localSample,null);
    assert.match(stale.line,/运行模块未匹配/);
    assert.doesNotMatch(stale.line,/21:10/);
    assert.equal(stale.r.scene,x.offline.body.worldKey);
    assert.equal(stale.r.props.observedCounts.roadsideParked,1);
  }
  x.base[3]+=1;
  Q.start(opts).read(x.base,x.runs,x.layers);await jobs.shift()();
  const oldRenderer=Q.start(opts);oldRenderer.finish();oldRenderer.finish();
  assert.equal(out.length,3);
  for(const {line,r} of out.slice(1)){
    assert.equal(r.scene,null);assert.equal(r.props.observed,0);
    assert.equal(r.voids.count,null);assert.equal(r.voids.observedEmpty.length,0);
    assert.match(line,/空地 未核验/);assert.doesNotMatch(line,/实证|已证实|匹配|21:10/);
  }
});

test('batching exposes the exact old views once, with byte-identical uploads and no intermediate expanded city',()=>{
  const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
  const renderer=fs.readFileSync(path.join(__dirname,'../js/city-shuttle-original.js'),'utf8');
  const p=renderer.indexOf('  function meshForm('),q=renderer.indexOf('  function camera(',p);
  assert.ok(p>0&&q>p);
  const packet=sample(),{base,runs}=packet;
  const seen=[],layers=[];
  const batches=vm.runInNewContext('"use strict";\n'+renderer.slice(p,q)+'\nbatches;',{
    STRIDE:24,CHUNK:+renderer.match(/CHUNK=(\d+)/)[1],Float32Array,Map,Math,
    Afterhours:require('../js/city-shuttle-afterhours'),
    window:{CityShuttleStreets:{paintLayers(source,recipes){
      const v=S.paintLayers(source,recipes);layers.push(v);return v;
    }},CityShuttleDistricts:require('../js/city-shuttle-districts')}
  });
  const observe=(...args)=>seen.push(args);
  const reference=batches(base,true,null,true,runs);
  const actual=batches(base,true,null,true,runs,observe);
  assert.equal(seen.length,1);assert.equal(layers.length,2);
  assert.equal(seen[0][0],base);assert.equal(seen[0][1],runs);assert.equal(seen[0][2],layers[1]);
  assert.deepEqual(actual,reference);
  batches(base,true,null,false,null,observe);
  assert.equal(seen.length,1,'dynamic geometry is not an audit packet');
});
