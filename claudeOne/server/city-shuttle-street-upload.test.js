'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../js/city-shuttle-geometry'),U=require('../scripts/city-shuttle-street-upload.cjs');

function fixtures(){
  const b=new G.Builder('sample');
  b.site('awning','',315,-422,'',()=>{
    for(const id of ['post','second-copy'])b.cylinder(id,3,1,4,.1,2,.1,'silver',{material:21,parameter:.7});
    b.triangle('skin',[[0,3,0],[0,2,2],[2,2,2]],'brick',{solid:false,material:22});
    b.beam('brace',[0,3,0],[1,2,2],.1,'silver');
    b.ball('lamp',5,4,1,.25,.2,.26,'gold',{material:6,emission:2});
  });
  return b.finish();
}
test('native batching preserves solid, thin triangular, illuminated and repeated components, one slot each',()=>{
  const scene=fixtures(),packet={packed:scene.packed,paintRuns:[]};
  const ids=scene.objects.map((o,i)=>i);
  const result=U.verify(scene,packet,ids);
  assert.equal(result.renderer.preCullInstances,ids.length);
  assert.equal(new Set(result.slots.values()).size,ids.length);
  const upload=U.compile(packet);
  for(const [i,slot] of result.slots){
    const shape=scene.packed[i*26+16];
    const batch=upload.batches.find(b=>b.offset<=slot*96&&b.offset+b.count*96>slot*96);
    assert.equal(batch.shape,shape);
    assert.deepEqual(upload.data.slice(slot*24,slot*24+24),U.channels(scene.packed.slice(i*26,i*26+26)));
  }
  // A missing duplicate must not be concealed by an unregistered twin.
  const lost=result.slots.get(1);upload.data[lost*24+13]+=.1;
  assert.throws(()=>U.locate(scene,upload,[0]),/absent-or-duplicated/);
  const wrong=scene.packed.slice();wrong[0]+=.1;
  assert.throws(()=>U.matchWorld(scene,{...packet,packed:wrong}),/mismatch/);
  assert.throws(()=>U.matchWorld({...scene,paintRuns:[{}]},packet),/expected-full/);
});
test('changed batch shape, bad offsets and unsupported dynamic-score materials fail closed',()=>{
  const s=fixtures(),p={packed:s.packed,paintRuns:[]},a=U.compile(p);
  const first=a.batches[0],original=first.shape;
  first.shape=99;
  assert.throws(()=>U.locate(s,a,[0]),/absent-or-duplicated/);
  first.shape=original;first.offset=1;
  assert.throws(()=>U.locate(s,a,[0]),/non-contiguous/);
  const v=p.packed.slice(0,26);v[10]=30;
  assert.throws(()=>U.channels(v),/unsupported/);
});

test('oversized pieces at offset zero in separate buffers each get an independent cull bound',()=>{
  // Tangxi foundation and long drain. Both start at index 0 in the
  // same 192 m cell, one in the physics packet and one in the paint.
  const b=new G.Builder('sample');
  b.site('tangxi','',0,0,'',()=>{
    b.part('base',-800,.18,2298.5,492,.36,229,'stone',{material:24});
    b.part('drain',-800,.379,2209.2,490.3,.012,.16,'silver',{material:21,solid:false});
  });
  const {packed}=b.finish(),expected=U.compile({packed});
  const source=require('node:fs').readFileSync(require.resolve('../js/city-shuttle-original'),'utf8');
  const render=source.slice(source.indexOf('  function meshForm('),source.indexOf('  function camera('));
  const layers={packed:packed.subarray(26),spans:[{start:0,end:26},{start:0,end:26,paint:true}]};
  const batches=require('node:vm').runInNewContext(render+'\nbatches;',{
    STRIDE:24,CHUNK:+source.match(/CHUNK=(\d+)/)[1],Float32Array,Map,Math,
    window:{CityShuttleStreets:{paintLayers:()=>layers}}
  });
  const got=batches(packed.subarray(0,26),true,null,false,[{}]);
  assert.equal(got.batches.length,2);
  assert.equal(JSON.stringify(got.batches),JSON.stringify(expected.batches));
  assert.deepEqual(got.data,expected.data);
});

test('cell keys preserve layers, materials and transparent order across mixed-radix boundaries',()=>{
  // A separate reference groups the generated rows by their public tuple,
  // not the numeric representation in the renderer. Repeat each row with a
  // different trim to detect reordering even in transparent and deep passes.
  const rows=[],wanted=new Map(),grid=[-1025,-1024,-1,0,1,1023,1024];
  function emit(cx,cz,y,layer,shape,material,pass,detail=0,form='',huge=false){
    const effect=[32,33,34,35,47].includes(material),triangle=shape===3;
    const unit=material===47?32:192,x=cx*unit,z=cz*unit,r=huge?193:.125;
    const v=new Float32Array(26);
    v.set(triangle?[x,y,z,x+r,y,z,x,y,z+r]:[x,y,z,r,r,r]);
    v[16]=shape;v[triangle?12:10]=material;v[18]=detail;
    v[20]=rows.length+1;
    const single=huge||material===32||material===33;
    const tuple=[layer,pass,shape,cx,cz,form,single?'row'+rows.length:effect?'fx'+material:''];
    const key=JSON.stringify(tuple);rows.push(v);
    if(!wanted.has(key))wanted.set(key,{layer,pass,shape,form,markers:[]});
    wanted.get(key).markers.push(v[20]);
  }
  for(let repeat=0;repeat<2;repeat++){
    for(const cx of grid)for(const cz of grid)for(const [y,layer] of [[-10,-1],[-9,0],[-2,1]]){
      for(let shape=0;shape<4;shape++){
        for(const [m,pass] of [[0,0],[17,1],[16,2],[25,2],[30,3]])emit(cx,cz,y,layer,shape,m,pass);
      }
    }
    for(const m of [32,33,34,35,47])emit(0,0,0,1,0,m,2);
    for(const [m,d,form] of [[4,6,'broadleaf'],[4,7,'pine'],[28,8,'head'],[13,10,'shirt'],[13,20,'apron']])
      emit(0,0,0,1,1,m,0,d,form);
    emit(0,0,0,1,0,0,0,0,'',true);
  }
  const packed=new Float32Array(rows.length*26);
  rows.forEach((v,i)=>packed.set(v,i*26));
  const out=U.compile({packed,paintRuns:[]});
  assert.equal(out.data.length,rows.length*24);
  assert.equal(out.batches.length,wanted.size);
  let i=0,offset=0;
  for(const {layer,pass,shape,form,markers} of wanted.values()){
    const b=out.batches[i++];
    assert.deepEqual([b.layer,b.pass,b.shape,b.form,b.offset,b.count],[layer,pass,shape,form,offset*4,markers.length]);
    for(const marker of markers){
      assert.equal(out.data[offset+(shape===3?13:14)],marker);
      offset+=24;
    }
  }
});
