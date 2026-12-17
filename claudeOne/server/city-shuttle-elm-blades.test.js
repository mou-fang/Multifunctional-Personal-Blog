'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const G=require('../js/city-shuttle-geometry'),F=require('../js/city-shuttle-fabric');
const Night=require('../js/city-shuttle-night-lot'),Frontages=require('../js/city-shuttle-frontages');
const Physics=require('../scripts/city-shuttle-civic-seams.cjs');
const sha=v=>crypto.createHash('sha256').update(JSON.stringify(v)).digest('hex');
function commands(api=Night,noFont=false) {
 const all=[];
 for(let i=0;i<api.tileCount;i++){
   const a=[],ctx=new Proxy({},{
    set(obj,k,v){a.push([k,v]);obj[k]=v;return true;},
    get(obj,k){if(k==='measureText')return ch=>({width:noFont?0:ch.charCodeAt(0),actualBoundingBoxAscent:1});
      if(k in obj)return obj[k];return (...v)=>a.push([k,...v]);}
   });
   api.paintTile(ctx,i,(i+71)%8*256,Math.floor((i+71)/8)*128);
   all.push(a);
 }
 return all;
}
test('only the five spare vertical atlas tiles change; the night market lettering and UV order survive',()=>{
  const n=F.SIGNS.length+Frontages.PALETTE_COUNT+12;
  assert.equal(n,71);assert.equal(Night.labels,18);assert.equal(Night.tileCount,41);
  assert.equal(Math.ceil((n+Night.tileCount)/8),Math.ceil((n+36)/8));
  const all=commands(),fallback=commands(Night,true);
  assert.equal(sha(all.slice(0,36)),'830937eeef95672af6a4c0b15001886e0382b9c589cb6ed01d5e5cc272ca2fe8');
  assert.equal(sha(fallback.slice(0,36)),sha(all.slice(0,36)));
  const titles=['江边冰室','榆里旧书','风碗糖水','校门凉茶','南巷鱼丸'];
  for(const [i,title] of titles.entries()){
    const tile=Night.elmBlades[i].detail+Night.labels;
    assert.equal(n+tile,107+i);
    const text=a=>a[tile].filter(cmd=>cmd[0]==='fillText').map(c=>c[1]).join('');
    assert.equal(text(all),title);assert.equal(text(fallback),['ICED','BOOK','BOWL','TEAS','FISH'][i]);
  }
});
test('each blade faces both approaches and its two independent brackets end on the real recessed upper wall',t=>{
  const b=new G.Builder('metro'),site=b.site.bind(b);
  b.site=(id,...args)=>id==='oldtown-east-courts'?site(id,...args):{};
  F.author(b);b.site=site;
  const {streetObjects:signs}=F.authorElmSigns(b),scene=b.finish();
  const index=new Map(scene.objects.map((o,i)=>[o.id,scene.packed.subarray(i*26,i*26+26)]));
  const e=Physics.loadPhysics(scene),letters=new Set(),names=new Set(),arms=new Set();
  const near=(u,v)=>assert.ok(Math.abs(u-v)<.0003,[u,v].join(','));
  assert.equal(signs.length,22);
  let probes=0;
  for(const s of signs){
    const prefix=s.id.split('/').at(-1).split('-blade-')[0];
    const wall=index.get('metro/oldtown-east-courts/'+prefix+'-wall'),side=s.normal[0];
    const plate=index.get(s.id+'-loop'),x=plate[0],y=plate[1],z=plate[2];
    assert.equal(wall[17],1);assert.equal(plate[17],0);
    near(wall[0]+side*wall[3],s.wall[0]);near(z,s.wall[1]);
    assert.ok(Math.abs(z-wall[2])<wall[5]&&Math.abs(y-wall[1])+plate[4]<wall[4]);
    near(Math.abs(x-s.wall[0])+plate[3],s.projection);
    near(e.floor_height(x,z,1,1.6),s.groundY);
    assert.ok(y-plate[4]>s.groundY+4&&y+plate[4]<s.groundY+15);
    assert.equal(s.instanceRefs.length,7);assert.ok(s.instanceRefs.every(id=>index.has(id)));
    for(const i of [0,1]){
      const k=s.id+'-arm'+i;arms.add(k);
      const v=index.get(k);assert.ok(v[17]&&v[10]===21);
      near(v[0]-side*v[3],s.wall[0]);near(v[0]+side*v[3],x);near(v[2],z);
      assert.equal(Math.sign(v[1]-y),i?1:-1);
      assert.ok(Math.abs(v[1]-y)+v[4]<plate[4]&&v[5]<plate[5]);
    }
    let top=Infinity;
    for(let i=0;i<4;i++){
      const k=s.id+'-char'+i,g=index.get(k);letters.add(k);
      assert.ok(g[1]<top&&g[5]>plate[5]&&g[17]===0);top=g[1];
      assert.deepEqual([g[10],g[22],g[23]],[56,4,i+1]);
      near(g[0],x);near(g[2],z);names.add(g[18]);
      for(const face of [-1,1])for(const u of [-.95,0,.95])for(const v of [-.95,0,.95]){
        const a=x+u*g[3],h=g[1]+v*g[4],c=z+face*(g[5]+.06);
        assert.equal(e.static_space_clear(a,h,c,.045),1);
        assert.equal(e.static_space_clear(a,h,c+face*1.25,.045),1);
        probes+=2;
      }
    }
  }
  assert.equal(arms.size,44);assert.equal(letters.size,88);assert.equal(names.size,5);
  t.diagnostic(JSON.stringify({signs:signs.length,arms:arms.size,letters:letters.size,probes}));
});


test('a pre-Elm atlas falls back to visible front and rear enamel faces without moving a bracket',()=>{
  const fs=require('node:fs'),vm=require('node:vm');
  const file=require.resolve('../js/city-shuttle-fabric'),load=require('node:module').createRequire(file);
  const older={module:{exports:{}},require:name=>name==='./city-shuttle-night-lot.js'?{labels:18,tileCount:36}:load(name)};
  vm.runInNewContext(fs.readFileSync(file,'utf8'),older);
  const fresh=new G.Builder('metro'),stale=new G.Builder('metro');
  F.authorElmSigns(fresh);older.module.exports.authorElmSigns(stale);
  const solids=b=>b.objects.filter(o=>o.values[17]);
  assert.deepEqual(solids(stale),solids(fresh));
  const panels=stale.objects.filter(o=>o.id.endsWith('-loop'));
  assert.equal(panels.length,22);assert.ok(!stale.objects.some(o=>o.values[10]===56));
  for(const panel of panels)for(const side of [-1,1]){
    const glyph=stale.objects.find(o=>o.id===panel.id.replace(/-loop$/,'-enamel-'+side));
    const v=glyph.values;
    assert.equal(v[10],20);assert.ok(v[18]>=0&&v[18]<F.SIGNS.length);
    assert.ok(side*(v[2]-panel.values[2])+v[5]>panel.values[5]);
    assert.ok(side*Math.cos(v[6])>.999);
  }
});
