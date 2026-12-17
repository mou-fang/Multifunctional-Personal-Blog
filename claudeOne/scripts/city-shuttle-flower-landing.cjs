/* Local controller and walking probes. Retain all pre-existing building
 * solids; counterfactuals restore the measured cuts, not another map. */
'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const T=require('./city-shuttle-flower-inlets.cjs');
const G=require('../js/city-shuttle-geometry'),H=Math.PI/2;
const lanes={
 straight:[1570,1630,0],cross:[1570,1630,H,undefined,16,34,30],
 northEast:[1570,1630,0,H,15,34,16],southEast:[1570,1630,Math.PI,H,15,34,16],
 westSouth:[1570,1630,H,0],westNorth:[1570,1630,H,Math.PI]
};
const through=[
 [[1557,1583],[1557,1677]],[[1582,1583],[1582,1677]],
 [[1541,1616.2],[1608,1616.2]],[[1541,1643.8],[1608,1643.8]],
 [[1612,1600],[1612,1660]],[[1576,1600],[1576,1660]]
];
const GROUP='metro/block-fabric-flower-east-outer/';
const OLD_ROAD='3b876f1f3f3987d3e0dd427084cd72b3a659c2ef54e03c7f3489f4f9c3cf4e50';
const OLD_CURB='c9fb844e7ce49a68ab8980a1d846e54175e09118fcc3ff6de77d58ae5526ffd8';
const OLD_LIP='5a23debef2a7342b04cc1c5ac6fc6fd1702422d5e8e657e24f24b2b2e91b9e7b';
const OLD_APRON='53236927578a9ec73161033231206acef29f7090af3a27a0687f930526870d00';
const HOUSES='ae498bc88d7ca553178a77bf4a784d2732e3e7e38f63d3c5077855126a9faa40';
const split=['block','block-by-bakery','block-south','block-return-a','block-return-b'].map(s=>GROUP+s);
const walks=[-1,1].map(side=>['flower-cross',0,side,335.05,1110,'-after-drive']);
const ramp=/^metro\/junction-flower-local-cross\/north-south-approach--?1$/;
const curb=/^metro\/road-flower-cross\/curb-0--?1-4$/;
const hash=()=>crypto.createHash('sha256');
function legacy(scene,keys=['apron','sidewalk','ramp','curb']){
  const old=keys.includes('sidewalk')?T.restore(scene,walks,OLD_ROAD):{...scene,packed:scene.packed.slice()};
  const b=new G.Builder('metro');
  b.site('block-fabric-flower-east-outer','',1654,1702,'',()=>
    b.part('block',0,.18,0,130,.36,977,'stone',{material:2,wx:2.8,wy:3.1}));
  const block=b.finish();
  const turns=hash(),ends=hash(),homes=hash(),apron=hash();
  let restored=0,houses=0;
  for(const [i,o] of old.objects.entries()){
    const id=o.id;
    if(!o.owner.startsWith('metro/'))continue;
    const v=old.packed.subarray(i*26,i*26+26);
    if(id.startsWith(GROUP)&&!split.includes(id)){homes.update(id).update(v);houses++;}
    if(keys.includes('apron')&&split.includes(id)){
      if(id===split[0]){
        assert.equal(block.objects[0].id,id);v.set(block.packed);
        apron.update(id).update(v);restored++;
      }else v[17]=0;
    }else if(keys.includes('return')&&split.slice(-2).includes(id))v[17]=0;
    if(keys.includes('curb')&&curb.test(id)){v[1]=.33;ends.update(id).update(v);}
    if(keys.includes('ramp')&&ramp.test(id)){v[5]=2.5;turns.update(id).update(v);}
  }
  if(keys.includes('apron')){assert.equal(restored,1);assert.equal(apron.digest('hex'),OLD_APRON);}
  if(keys.includes('curb'))assert.equal(ends.digest('hex'),OLD_CURB);
  if(keys.includes('ramp'))assert.equal(turns.digest('hex'),OLD_LIP);
  assert.equal(houses,238);assert.equal(homes.digest('hex'),HOUSES);
  return old;
}
// The curved crest of the legacy drain reaches .47 m, so the usual
// level-walk .46 m cutoff is not the team's accessibility criterion here.
// Count a crossing only when the native player actually reaches the
// opposite sidewalk. Do not move or steer the player around a lip.
function stepAcross(e,x,dir,lead=15){
  const start=1630-lead*dir,end=1630+lead*dir;
  const y=e.floor_height(x,start,1,1.6);
  assert.ok(y>.35&&y<.42);
  assert.equal(e.reset_player(x,y,start,dir===1?Math.PI:0,0),1);
  const p=new Float32Array(e.memory.buffer,e.state_ptr(),8);
  let highest=0,lowest=1,step=0,drift=0;
  for(let i=0;i<60*lead+50;i++){
    const [u,h,z,yaw]=p,rem=Math.hypot(end-z,u-x);
    if(rem<.035)return {x,dir,tick:i,step,highest,lowest,drift};
    const a=Math.atan2(x-u,z-end)-yaw,dt=Math.min(1/60,rem/2.12);
    e.player_tick(dt,1,Math.atan2(Math.sin(a),Math.cos(a))/(dt*1.7),0);
    highest=Math.max(highest,p[1]);lowest=Math.min(lowest,p[1]);drift=Math.max(drift,Math.abs(p[0]-x));
    step=Math.max(step,Math.abs(p[1]-h));
    assert.ok(Math.hypot(u-p[0],z-p[2])<.04&&p[1]>.26&&p[1]<.471);
  }
  return {x,dir,blocked:true,at:[p[0],p[1],p[2]]};
}
const crossings=(e,section,lead)=>section.flatMap(x=>[-1,1].map(d=>stepAcross(e,x,d,lead)));
const interior=[1589.5,1591.5,1595,1604,1606,1609,1609.98,1609.999,1610.25,1611];
const tips=[1610,1610.08,1610.11,1610.17,1610.22];
const fleet=e=>T.fleet(e,[[1570,1630]],/^flower-neighbours-/);
module.exports={lanes,through,legacy,GROUP,curb,split,stepAcross,crossings,interior,tips,fleet};
