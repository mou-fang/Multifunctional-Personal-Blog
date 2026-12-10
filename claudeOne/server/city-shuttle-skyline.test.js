const test=require("node:test");
const assert=require("node:assert/strict");
const Geometry=require("../js/city-shuttle-geometry.js");
const Skyline=require("../js/city-shuttle-skyline.js");

test("ambient skyline height follows solid rotated building envelopes and preserves the alleys",()=>{
  const builder=new Geometry.Builder("sample");
  builder.site("district","试验街坊",0,0,"核对旋转楼体、叠层和空地的遮蔽高度",b=>{
    b.part("underlying",-26,9,0,12,18,27,"stone",{material:30,yaw:Math.PI/2});
    b.part("tower",-26,23,0,11,24,24,"stone",{material:30,yaw:Math.PI/2});
    b.cylinder("round",24,11,0,9,22,9,"glass",{material:1});
    b.part("roof-sign",-26,100,0,26,22,27,"glass",{material:1,solid:false});
    b.part("empty-paving",0,.25,0,18,.5,18,"stone",{material:2});
  });
  assert.equal(Skyline.heightField(new Float32Array(0)),null);
  const field=Skyline.heightField(builder.finish().packed);
  function height(x,z){
    const [west,north,extentX,extentZ]=field.bounds;
    const row=Math.floor((z-north)*field.height/extentZ),col=Math.floor((x-west)*field.width/extentX);
    return Skyline.HEIGHT_SCALE*Math.pow(field.pixels[row*field.width+col]/255,2);
  }
  assert.ok(Math.abs(height(-26,0)-35)<.6,"the tallest occupied envelope provides the roof height");
  assert.ok(Math.abs(height(-35,0)-35)<.6,"the longer rotated face covers the west side");
  assert.equal(height(-26,10),0,"the short rotated face does not cover the northern alley");
  assert.ok(Math.abs(height(24,0)-22)<.6);
  assert.equal(height(32,8),0,"a round building leaves the corners outside its footprint clear");
  assert.equal(height(0,0),0);
});
