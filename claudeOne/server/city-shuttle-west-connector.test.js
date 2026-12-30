'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../js/city-shuttle-geometry'),S=require('../js/city-shuttle-streets');
const N=require('../js/city-shuttle-neighborhoods'),F=require('../js/city-shuttle-fabric');
const Woodland=require('../js/city-shuttle-woodland-sites'),Villa=require('../js/city-shuttle-villa-sites');
const Court=require('../js/city-shuttle-boardroom-sites'),Life=require('../js/city-shuttle-life');
const {WorldMetadataRegistry}=require('../js/city-shuttle-atlas');
const {measure}=require('../scripts/city-shuttle-road-budget.cjs');
const {loadPhysics}=require('../scripts/city-shuttle-civic-seams.cjs');
const {pedestrian,hooks}=require('../scripts/city-shuttle-corridor-probes.cjs');
const road=S.ROADS.find(r=>r.id==='west-connector');
const ridge='road-west-connector',old=new Map([
  [ridge,93],['road-woodland-west-link',82],['road-woodland-east-link',82],
  [Villa.SITE.id,1451],[Woodland.ID,1031],['block-fabric-financial-south',51]
]);
const neighbours=new Set(['road-financial-south','road-financial-west','road-financial-east',
  'road-science-west','road-science-south','junction-financial-east-south','block-financial-street-life',
  'block-financial-west-warehouses','block-financial-southwest','block-financial-southeast',
  'financial-south-blocks','block-west-playground','block-west-lake-park',Court.ID]);
function district(){
  const b=new G.Builder('metro'),site=b.site;
  b.paintRuns=[];
  b.site('land','北岸',0,0,'',()=>{
    b.part('north-west-land',-1180,-1.1,-950,2940,2,3250,'green',{material:7});
    b.part('west-park-earth',-2250,.02,-1000,720,.14,2210,'green',{material:7});
  });
  b.site=function(id,...args){
    return old.has(id)||neighbours.has(id)?site.call(this,id,...args):{};
  };
  for(const author of [S,N,F,Court,Woodland,Villa])author.author(b);
  return b.finish();
}
const scene=district(),e=loadPhysics(scene),h=hooks(e);
test('the four lanes climb the gallery ridge within a separate net budget',t=>{
  const m=measure(road,'motor');
  assert.deepEqual([road.width,road.lanes,road.points[0],road.points.at(-1)],[26,4,[-2450,.08,-630],[-720,.08,-630]]);
  assert.ok(m.majority&&m.off>1050&&m.slope>315);
  const delta={};
  for(const [id,before] of old){
    const site=scene.sites.find(s=>s.id==='metro/'+id);
    assert.ok(site?.count,id);
    delta[id]=site.count-before;
  }
  const net=Object.values(delta).reduce((x,y)=>x+y);
  assert.equal(delta[ridge],1126-93);
  assert.ok(delta[ridge]<=1050&&net>0&&net<=1050,JSON.stringify(delta));
  const lamps=scene.objects.filter(o=>o.id.startsWith('metro/'+ridge+'/lamp-post-'));
  assert.equal(lamps.length,23);
  for(const {id,values:[x,y,z,,half]} of lamps){
    const ground=h.ground(x,z,y-half+.35,1);
    assert.ok(Math.abs(y-half-ground)<.003,id);
  }
  // The old estate apron and both oblique bus mouths overlapped lanes.
  // Check immediately inside the outside stripes as well as the median.
  // The uphill service streets rise by 9–22 mm at the south stripe.
  const south=new Map([[-2425,.289],[-2416,.292],[-2105,.279]]);
  for(const x of [-2428.4,-2425,-2416,-2243.8,-2105,-1750,-890,-810]){
    for(const z of [-642.93,-630,-617.07]){
      assert.equal(e.floor_material(x,z,.9,1),11,[x,z].join());
      const y=z===-617.07&&south.has(x)?south.get(x):.27;
      assert.ok(Math.abs(h.ground(x,z,.9,1)-y)<.005,[x,z].join());
    }
  }
  t.diagnostic(JSON.stringify({m,delta,net,lamps:lamps.length}));
});

test('five original south passages and the gallery follow the foot graph in both directions',t=>{
  const registry=new WorldMetadataRegistry();
  registry.setRoads('local',[road,S.ROADS.find(r=>r.id==='financial-south'),...S.SOUTH_WALKS]);
  const foot=registry.graph('foot'),car=registry.graph('drive');
  const walk=pedestrian(e,(x,y,z)=>y>.24&&y<2.12);
  const place=([x,y,z])=>({x,y,z});
  for(const id of ['south-dim-sum','south-books','south-gallery','south-metro','south-bronze-court','west-page-hall']){
    const r=S.SOUTH_WALKS.find(w=>w.id===id),a=place(r.points[0]),b=place(r.points.at(-1));
    assert.ok(!car.edges.some(edge=>edge.road===r));
    for(const [from,to] of [[a,b],[b,a]]){
      const trip=foot.route(from,to);
      assert.ok(trip&&trip.last<.01&&trip.approach<.01&&Math.abs(trip.lengthTotal-S.segments(r).length)<.05,id);
    }
    const path=S.segments({...r,smoothLane:true});
    for(const offset of id==='west-page-hall'?[0,-1.96,1.96]:[0]){
      const at=d=>S.sample({_path:path},d,offset);
      const points=path.segments.map(s=>at(s.start)).concat(at(path.length-.0001)),start=points[0];
      assert.ok(h.placePlayer({...start,y:h.ground(start.x,start.z,start.y+.8)}));
      for(const p of points.slice(1).concat(points.slice(0,-1).reverse()))walk.walk(p.x,p.z);
    }
  }
  const result=walk.report();
  assert.ok(result.distance>1978&&result.worstStep<.145);
  t.diagnostic(JSON.stringify(result));
});

test('the narrower terrace portal and the two crossing signals sit on their original thresholds',t=>{
  const bases=scene.objects.filter(o=>o.id.startsWith('metro/'+Woodland.ID+'/traffic-post-base-'));
  assert.equal(bases.length,2);
  for(const {id,values:[x,y,z,,half]} of bases){
    assert.ok(Math.abs(y-half-h.ground(x,z,y-half+.018,1))<.0011,id);
  }
  const court=S.SOUTH_WALKS.find(r=>r.id==='south-bronze-court'),[x,y,z]=court.points.at(-3);
  assert.equal(court.width,3.3);
  assert.deepEqual(court.points.at(-4),[-1173.1,.416,-683.62]);
  const walk=pedestrian(e,(x,y,z)=>Math.abs(y-.416)<.025);
  for(const side of [-1.21,1.21]){
    assert.equal(e.reset_player(x+side,y,z-4,0,0),1);
    walk.walk(x+side,z+4);
    walk.walk(x+side,z-4);
  }
  t.diagnostic(JSON.stringify(walk.report()));
});

test('visitors walk under the turning page and pause clear of the bookshop through path',t=>{
  const w=new Life.World();
  w.people=w.people.filter(p=>/^west-(page|book)-/.test(p.path?.id));
  const paths=[...new Set(w.people.map(p=>p.path))],visits=new Set(),returned=new Set();
  assert.deepEqual([paths.length,w.people.length],[4,21]);
  let samples=0;
  for(const r of paths){
    const tall=w.people.filter(p=>p.path===r).sort((a,b)=>b.profile.height-a.profile.height)[0];
    for(const side of [-r.corridor,0,r.corridor])for(let d=.001;d<r._path.length;d+=.31){
      const p=S.sample(r,d,side);
      assert.ok(Math.abs(h.ground(p.x,p.z,p.y+.8)-p.y)<.05&&Life.supported(tall,p,h),[r.id,d,side].join());
      samples++;
    }
  }
  for(let tick=1;tick<=680;tick++){
    const before=w.people.map(p=>p.direction);
    w.time=tick/10;
    w.walk(.1,h,null,null,{rain:0},{minutes:890});
    w.people.forEach((p,i)=>{
      assert.ok(!p.blocked,p.id);
      if(p.direction!==before[i])assert.ok(Math.min(p.distance,p.path._path.length-p.distance)<.16,p.id);
      if(p.activity)visits.add(p.activity);
      else if(p.path.visit&&visits.has(p.path.visit.mode)&&p.direction<0&&p.distance<p.path._path.length-2)
        returned.add(p.path.visit.mode);
    });
  }
  assert.deepEqual(returned,new Set(['browse','photograph']));
  t.diagnostic(JSON.stringify({samples,people:w.people.length,seconds:w.time,returned:[...returned]}));
});
