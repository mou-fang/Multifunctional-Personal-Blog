'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../js/city-shuttle-geometry'),Neighborhoods=require('../js/city-shuttle-neighborhoods');
const Streets=require('../js/city-shuttle-streets');
const {physics}=require('../scripts/city-shuttle-corridor-probes.cjs');
const yards=new Set(['west-middle','market-middle','east-middle','southwest','south-centre','southeast']
  .map(s=>'metro/block-oldtown-'+s));

test('six residential and school aprons no longer overwrite the two original through streets',t=>{
  const e=physics();let tires=0;
  function check(x,z){
    const y=e.floor_height(x,z,1,1.6),m=e.floor_material(x,z,1,1.6);
    if(m!==11||Math.abs(y-.27)>.002)assert.fail('covered road at '+[x,z,y,m]);
    tires++;
  }
  // Follow both mitered edges through the former yard footprints. This
  // includes the entire old station overlap and both western corners.
  function boundary(points,x){
    const i=points.findIndex(([end],k)=>k>0&&x<=end);
    const [a,b]=points[i-1],[c,d]=points[i];
    return b+(x-a)*(d-b)/(c-a);
  }
  const footprints={
    'oldtown-centre-local':[[-1450,-1130],[-981.5,-646.5],[-500,-176]],
    'oldtown-south-local':[[-1450,-1130],[-981.5,-642.5],[-500,-169],[-79.5,279.5]]
  };
  for(const [road,ranges] of Object.entries(footprints))for(const [a,c] of ranges){
    const rim=side=>Streets.yardRim(road,side,a,c);
    const north=rim(1),south=rim(-1);
    for(let x=a;x<=c;x+=.25){
      const u=boundary(north,x),v=boundary(south,x);
      assert.ok(v-u>=9.999);
      for(let i=2;i<=38;i++){
        const z=u+i*(v-u)/40;
        check(x,z);
        for(const h of [.85,1.65,2.74,3.64])
          if(!e.static_space_clear(x,h,z,.16))assert.fail('street obstruction '+[x,h,z]);
      }
    }
  }
  for(const [x,z] of [[-170,1552],[-162,1950]]){
    for(let dx=-21;dx<=21;dx+=.25)for(let dz=-4.5;dz<=4.5;dz+=.25)check(x+dx,z+dz);
  }
  assert.ok(tires>350000);
  t.diagnostic(JSON.stringify({tires}));
});

test('accessible wall toes, original school and clinic doors and the occupied photo dais retain solid landings',t=>{
  const b=new G.Builder('metro');Neighborhoods.author(b);
  const e=physics();let count=0,free=0,buildings=0;
  function check(x,z){
    const y=e.floor_height(x,z,1,1.6);count++;
    if(!e.static_space_clear(x,y+.66,z,.34))return;
    if(!(y>.35&&y<.49))assert.fail('footing undercut '+[x,z,y]);
    free++;
  }
  for(const o of b.objects){
    if(!yards.has(o.owner))continue;
    const [cx,cy,cz,sx,sy,sz,a]=o.values;
    if(Math.abs(cy-sy-.36)>.05||cy+sy<3.5||!o.values[17])continue;
    buildings++;
    for(const d of [-1,1])for(let i=0;i<=16;i++){
      const u=sx*(i/8-1),v=sz*(i/8-1),c=Math.cos(a),s=Math.sin(a);
      check(cx+c*u+s*d*(sz+.45),cz-s*u+c*d*(sz+.45));
      check(cx+s*v+c*d*(sx+.45),cz+c*v-s*d*(sx+.45));
    }
  }
  assert.ok(buildings>=33&&free>=1830);
  for(const [x,z] of [[-323,2105],[-1292,2110],[-991.65,1558.35],[-1100.55,1957.2],[-658,1547.5],[-670,1553.4]]){
    for(let i=-1.75;i<=1.75;i+=.25)for(let j=-1;j<=1;j+=.25)check(x+i,z+j);
  }
  assert.ok(Math.abs(e.floor_height(-658,1547.5,1,1.6)-.36)<.001);
  assert.equal(e.floor_material(-658,1547.5,1,1.6),41);
  assert.ok(Math.abs(e.floor_height(-670,1553.4,1,1.6)-.48)<.001);
  t.diagnostic(JSON.stringify({buildings,count,free}));
});

test('original west caps and wider southern yards retain all four return walks',t=>{
  const e=physics(),{walk,report}=require('../scripts/city-shuttle-corridor-probes.cjs').pedestrian(e);
  const routes=[[[-1443,1942],[-1443,1957]],[[-1437,1552],[-1447,1552]],
    [[-178,1940.5],[-170.5,1940.5]],[[-174.8,1942],[-174.8,1940.33]]];
  for(const [[x,z],goal] of routes){
    assert.equal(e.reset_player(x,e.floor_height(x,z,1,1.6),z,0,0),1);
    walk(...goal);walk(x,z);
  }
  let probes=0;
  for(const [west,east,north,south] of [[-1450,-1440,1545,1559],[-1450,-1448,1943,1945.5],
    [-1448,-1440,1943,1957],[-1131,-1130,1939,1957],[-178,-169,1940,1946],[-647,-642.5,1941,1946]]){
    for(let j=0;j<=Math.round((east-west)*20);j++)for(let k=0;k<=Math.round((south-north)*20);k++){
      const x=west+j*.05,z=north+k*.05,y=e.floor_height(x,z,1,1.6);
      if(!(y>.26))assert.fail('lost yard corner '+[x,z,y]);
      probes++;
    }
  }
  const {distance,worstStep,frames}=report();
  assert.ok(probes>140000&&distance>67&&worstStep<.17);
  t.diagnostic(JSON.stringify({probes,distance,worstStep,frames}));
});
