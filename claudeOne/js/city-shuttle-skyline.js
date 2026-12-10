/* Building envelopes sampled for the original view's distant ambient shading. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleSkyline=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var STRIDE=26,HEIGHT_SCALE=512;

  function heightField(scene){
    var buildings=[];
    var west=Infinity,north=Infinity,east=-Infinity,south=-Infinity;
    for(var i=0;i<scene.length;i+=STRIDE){
      var shape=scene[i+16],material=scene[i+10],hx=scene[i+3],hy=scene[i+4],hz=scene[i+5];
      if((shape!==0&&shape!==2)||(material!==1&&material!==19&&material!==30)||scene[i+17]!==1||
          hx<2.1||hz<2.1||hy<3.35||Math.abs(scene[i+24])+Math.abs(scene[i+25])>.05)continue;
      var x=scene[i],z=scene[i+2],yaw=scene[i+6],c=Math.cos(yaw),s=Math.sin(yaw),top=scene[i+1]+hy;
      var reachX=Math.abs(c)*hx+Math.abs(s)*hz,reachZ=Math.abs(s)*hx+Math.abs(c)*hz;
      buildings.push({x:x,z:z,hx:hx,hz:hz,c:c,s:s,reachX:reachX,reachZ:reachZ,round:shape===2,
        value:Math.round(255*Math.sqrt(Math.min(HEIGHT_SCALE,Math.max(0,top))/HEIGHT_SCALE))});
      west=Math.min(west,x-reachX);east=Math.max(east,x+reachX);
      north=Math.min(north,z-reachZ);south=Math.max(south,z+reachZ);
    }
    if(!buildings.length)return null;
    var pad=36;
    west-=pad;north-=pad;east+=pad;south+=pad;
    var step=Math.max(3.65,(east-west)/1534,(south-north)/1534);
    var width=Math.ceil((east-west)/step),height=Math.ceil((south-north)/step);
    var pixels=new Uint8Array(width*height);
    for(var building of buildings){
      var x0=Math.max(0,Math.floor((building.x-building.reachX-west)/step));
      var x1=Math.min(width,Math.ceil((building.x+building.reachX-west)/step));
      var z0=Math.max(0,Math.floor((building.z-building.reachZ-north)/step));
      var z1=Math.min(height,Math.ceil((building.z+building.reachZ-north)/step));
      for(var row=z0;row<z1;row++){
        var dz=north+(row+.5)*step-building.z;
        for(var col=x0;col<x1;col++){
          var dx=west+(col+.5)*step-building.x;
          var lx=(dx*building.c-dz*building.s)/building.hx;
          var lz=(dx*building.s+dz*building.c)/building.hz;
          if(building.round?lx*lx+lz*lz>1:Math.max(Math.abs(lx),Math.abs(lz))>1)continue;
          var index=row*width+col;
          pixels[index]=Math.max(pixels[index],building.value);
        }
      }
    }
    return {width:width,height:height,bounds:[west,north,width*step,height*step],pixels:pixels};
  }

  return Object.freeze({HEIGHT_SCALE:HEIGHT_SCALE,heightField:heightField});
});
