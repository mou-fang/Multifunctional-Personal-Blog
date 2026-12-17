/* Offline only. Replay the unmodified production static batching path before
 * frustum culling. No browser GL context or display-rate claims are made. */
'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const Streets=require('../js/city-shuttle-streets');
const Afterhours=require('../js/city-shuttle-afterhours'),Districts=require('../js/city-shuttle-districts');
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const check=(ok,reason)=>{if(!ok)throw Error(reason);};
function compile(packet){
  const text=fs.readFileSync(path.join(__dirname,'../js/city-shuttle-original.js'),'utf8');
  const begin=text.indexOf('  function meshForm('),end=text.indexOf('  function camera(',begin);
  const sizes=text.match(/var STRIDE=(\d+), CHUNK=(\d+),/);
  check(begin>0&&end>begin&&sizes&&Number(sizes[1])===24,'renderer-ABI-changed');
  const source=text.slice(begin,end);
  const batches=vm.runInNewContext('"use strict";\n'+source+'\nbatches;',{
    STRIDE:24,CHUNK:Number(sizes[2]),Float32Array,Map,Math,Afterhours,
    window:{CityShuttleStreets:Streets,CityShuttleDistricts:Districts}
  });
  const result=batches(packet.packed,true,null,true,packet.paintRuns);
  return {...result,rendererHash:hash(text)};
}
function matchWorld(scene,packet){
  check(scene.stride===26&&scene.packed.length===26*scene.objects.length&&!scene.paintRuns?.length,
    'expected-full-render-scene');
  const worldKey=hash(scene.packed);
  const full=Streets.expandPaint(packet.packed,packet.paintRuns);
  check(hash(full)===worldKey,'compact-render-packet-mismatch');
  return worldKey;
}
// Enumerate actual shader channels independently of the renderer code.
// Visual material 30 uses a live district score in the final lane and
// therefore cannot be classified through this static furniture audit.
const BODY=[0,1,2,3,4,5,6,24,25,7,8,9,10,19,20,21,22,13,14,18,15,12,23,11];
const FACE=[0,1,2,3,4,5,6,7,8,9,10,11,12,20,21,22,19,15,18,25,24,14,23,13];
function channels(v){
  const order=v[16]===3?FACE:BODY;
  check(v.length===26&&v[order[12]]!==30&&[0,1,2,3].includes(v[16])&&v.every(Number.isFinite),'unsupported-upload-material');
  const result=Float32Array.from(order,i=>v[i]);
  result[22]||=1;
  return result;
}
const key=(shape,v,i=0)=>shape+':'+Buffer.from(v.buffer,v.byteOffset+i*4,24*4).toString('base64');
function locate(scene,upload,indices){
  const required=new Map(),xSet=new Set();
  const source=i=>scene.packed.subarray(26*i,26*i+26);
  for(const i of indices){
    check(Number.isInteger(i)&&i>=0&&i<scene.objects.length,'invalid-scene-index');
    const v=source(i),tag=key(v[16],channels(v));
    xSet.add(v[0]);
    if(!required.has(tag))required.set(tag,{authored:[],slots:[]});
  }
  // Two meshes can share the exact same pixels even though they are
  // different physical objects. Match multiplicities across the entire
  // world, including unregistered copies, before assigning any slot.
  for(let i=0;i<scene.objects.length;i++){
    if(!xSet.has(scene.packed[i*26]))continue;
    const v=source(i);
    if(v[v[16]===3?12:10]===30)continue;
    required.get(key(v[16],channels(v)))?.authored.push(i);
  }
  let at=0;
  for(const batch of upload.batches){
    check(Number.isInteger(batch.count)&&batch.count>0&&batch.offset===at*24*4,'non-contiguous-batches');
    if(!batch.micro)for(let i=at;i<at+batch.count;i++){
      if(!xSet.has(upload.data[i*24]))continue;
      const tag=key(batch.shape,upload.data,i*24);
      required.get(tag)?.slots.push(i);
    }
    at+=batch.count;
  }
  check(at*24===upload.data.length,'unaligned-upload-size');
  const slots=new Map();
  for(const {authored,slots:found} of required.values()){
    check(authored.length>0&&found.length===authored.length,'absent-or-duplicated-render-instance:'+authored[0]);
    for(let i=0;i<authored.length;i++)slots.set(authored[i],found[i]);
  }
  return slots;
}
function verify(scene,packet,indices){
  const worldKey=matchWorld(scene,packet),upload=compile(packet);
  const slots=locate(scene,upload,indices);
  return {worldKey,slots,renderer:{source:upload.rendererHash,packet:hash(packet.packed),upload:hash(upload.data),
    compactObjects:packet.packed.length/26,fullObjects:scene.packed.length/26,
    preCullInstances:upload.data.length/24,batches:upload.batches.length}};
}
module.exports={compile,matchWorld,channels,locate,verify};
