"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const G=require("../js/city-shuttle-geometry"),S=require("../js/city-shuttle-streets");
const N=require("../js/city-shuttle-neighborhoods"),F=require("../js/city-shuttle-rail-fleet");
const {loadPhysics}=require("../scripts/city-shuttle-civic-seams.cjs");
const {pedestrian}=require("../scripts/city-shuttle-corridor-probes.cjs");

const b=new G.Builder(),site=b.site;
b.site("land","",0,0,"",()=>b.part("bank",-1590,-1.1,-1570,540,2,530,"green"));
b.site=function(id,...args){
  return id==="block-financial-northwest"||id==="road-financial-north"?site.call(this,id,...args):{};
};
N.author(b);S.author(b);
const scene=b.finish(),e=loadPhysics(scene);

test("the bank and kitchen both open onto the curved pavement across the garden",()=>{
  const street=S.ROADS.find(r=>r.id==="financial-north");
  for(const x of [-1617,-1531]){
    const s=S.segments(street).segments.find(s=>s.a[0]<=x&&s.b[0]>x);
    const q=S.sample(street,s.start+s.length*(x-s.a[0])/(s.b[0]-s.a[0]),13);
    for(const lane of [-1,0,1]){
      const p=pedestrian(e,(x,y,z)=>y>.34&&y<.44);
      assert.equal(e.reset_player(q.x+lane,.43,q.z,0,0),1);
      p.walk(q.x+lane,-1438.26);
      p.walk(q.x+lane,q.z);
      assert.ok(p.report().worstStep<.05);
    }
  }
  const shape=key=>scene.objects.find(o=>o.id.endsWith("/"+key)).values;
  for(const n of [16,9]){
    const dish=shape("dish-"+n),pool=shape("mirror-"+n);
    assert.ok(Math.abs(dish[3]*dish[23]-pool[3])<.001);
  }
});

test("the roof signs clear both suspended services through the L2 bend",()=>{
  for(const service of [2,3]){
    const {line,direction}=F.SCHEDULES[service];
    assert.equal(line.id,"L2");
    const bend=line.curve.knots.at(-4);
    for(let d=bend-132;d<=bend+164;d+=.5){
      const car=F.carPose({service,meters:d-direction*30.75},30.75);
      const {x,y,z,yaw,pitch}=car,c=Math.cos(yaw),s=Math.sin(yaw);
      for(const h of [.78,2.2,3.53,4.77])for(const u of [-1.51,0,1.51]){
        const v=Math.sin(pitch)*h;
        assert.ok(e.static_space_clear(x+u*c+v*s,y+h*Math.cos(pitch),z-u*s+v*c,.27),
          "L2 crossing the roof at "+[direction,d,h,u]);
      }
    }
  }
});
