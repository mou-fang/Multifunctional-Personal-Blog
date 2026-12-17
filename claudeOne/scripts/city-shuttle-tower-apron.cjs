/* The last bridge tangent cuts the corner of the tower plaza before it
 * reaches Flower East. Keep old kerbs and the old plaza independently
 * restorable so a working drive requires BOTH fixes, in the real world. */
'use strict';
const T=require('./city-shuttle-flower-inlets.cjs');
const G=require('../js/city-shuttle-geometry');
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const H=Math.PI/2,BRIDGE=Math.atan2(145,40);
const CULTURE={
 tower:[1145,1180,0],culture:[1145,1180,BRIDGE,H,24,84],
 toNorth:[1145,1180,BRIDGE,Math.PI,22,72],toSouth:[1145,1180,BRIDGE,0,22,78],
 fromNorth:[1145,1180,0,H,18],fromSouth:[1145,1180,Math.PI,H,18]
};

const CF=[['flower-east',0,-1,0,1100],['flower-east',0,1,0,1100],
 ['flower-local-north',0,-1,0,581,'-before-drive-0'],['flower-local-north',0,1,0,581,'-before-drive-0']];
const CULTURE_HASH='881fc8950425b1418c7341f9de190373e525e994aa08a4e2546ab95c3bdce492';
const CULTURE_PATHS=[
  [[1128,1136],[1128,1224]],[[1162,1136],[1162,1224]],
  [[1128,1168],[1190,1168]],[[1128,1192],[1190,1192]]
];
const PAVING='metro/landmark-canton/tower-square-paving';
const TOWER='metro/landmark-canton/';
const plateKey='356caae32cee029eedaa9fecd81c060ea66d93be3c0a461fb0b3b045d4a8f968';
function initial(scene,sidewalk=true,plaza=true){
  const old=sidewalk?T.restore(scene,CF,CULTURE_HASH):{...scene,packed:scene.packed.slice()};
  let found=false;
  for(const [i,o] of old.objects.entries()){
    if(sidewalk&&o.id.startsWith('metro/road-flower-east/tower-walk-'))old.packed[26*i+17]=0;
    if(!plaza||!o.id.startsWith(PAVING))continue;
    if(o.id!==PAVING){old.packed[26*i+17]=0;continue;}
    const b=new G.Builder('metro');
    b.site('landmark-canton','',1000,1270,'',()=>b.part('tower-square-paving',0,.18,0,238,.36,210,'ivory',{material:2,wx:3.6,wy:3.1}));
    const plate=b.finish();
    assert.equal(plate.objects[0].id,PAVING);
    assert.equal(crypto.createHash('sha256').update(plate.packed).digest('hex'),plateKey);
    old.packed.set(plate.packed,i*26);found=true;
  }
  assert.equal(found,plaza);
  return old;
}
function snapshot(scene){
  const h=crypto.createHash('sha256');let n=0;
  for(const [i,o] of scene.objects.entries())if(o.id.startsWith(TOWER)&&!o.id.startsWith(PAVING)){
    h.update(o.id).update(scene.packed.subarray(i*26,i*26+26));n++;
  }
  return [n,h.digest('hex')];
}
function vehicles(e){return T.cars(e,Object.values(CULTURE));}
// The closest coaches are 318 m west and at the next stop on this road,
// not routed across this bridge. Don't invent a bus line to certify it.
function localFleet(e){
  // Tie the quarter-metre sampling lattice to an actual local waypoint.
  // A bend kilometres upstream must not silently move all wheel samples.
  return T.fleet(e,[[825,1208],[1145,1745.6]],/^(city-link|flower)-[-1]/,(r,segments)=>{
    const [x,z]=r.id.startsWith('flower-')?[835,1630]:[824.84375,1207.65625];
    const s=segments.find(s=>s.a[0]===x&&s.a[2]===z);
    assert.ok(s,'missing approach waypoint '+r.id);
    return s.start;
  });
}
module.exports={CF,CULTURE_HASH,CULTURE,CULTURE_PATHS,PAVING,initial,snapshot,vehicles,localFleet};
