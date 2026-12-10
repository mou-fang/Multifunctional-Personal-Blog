const test=require("node:test");
const assert=require("node:assert/strict");
const Lighting=require("../js/city-shuttle-lighting.js");

test("the distant roadway light field follows the lamp beam and separates overlapping deck elevations",()=>{
  const ground={x:0,y:9.6,z:0,radius:36,circuit:Lighting.ROAD_LENS,direction:[-.42,-Math.sqrt(1-.42*.42),0],tint:[1,.60,.28,37]};
  const elevated={...ground,y:33.6,tint:[.66,.80,1,48]};
  const alley={...ground,circuit:Lighting.ALLEY_LENS,tint:[0,1,0,10000]};
  assert.equal(Lighting.roadField([alley]),null);
  const field=Lighting.roadField([ground,elevated,alley]);
  assert.deepEqual(field,Lighting.roadField([ground,elevated]));
  function sample(x,z,layer){
    const [west,north,width,height]=field.bounds;
    const col=Math.floor((x-west)/width*field.width);
    const row=Math.floor((z-north)/height*field.height);
    const i=((layer*field.height+row)*field.width+col)*4;
    return Array.from(field.pixels.slice(i,i+3));
  }
  const street=sample(-10,0,0),deck=sample(-10,0,1),outside=sample(10,0,0);
  assert.ok(street[0]>street[1]&&street[1]>street[2]&&street[2]>0);
  assert.ok(deck[2]>deck[1]&&deck[1]>deck[0]&&deck[0]>0);
  assert.ok(street[0]>outside[0]*3,"the lamp points across the road from the post");
  assert.deepEqual(sample(33,30,0),[0,0,0]);
});
