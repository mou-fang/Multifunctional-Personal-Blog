/* Compact, transferable cartography from the same static geometry loaded by the collision worker.
   Layout: world x, z, half-width, half-depth, yaw. No second scene build or hand-authored lots. */
(function(host){
  "use strict";
  function footprints(packed,stride){
    if(!packed||!Number.isInteger(stride)||stride<26)return new Float32Array(0);
    const result=[];
    for(let i=0;i+stride<=packed.length;i+=stride){
      if(packed[i+16]!==0||!packed[i+17]||packed[i+24]||packed[i+25])continue;
      const halfWidth=packed[i+3],halfDepth=packed[i+5],halfHeight=packed[i+4];
      // Exclude paving, bridge slabs, street furniture, floating signs and upper-storey adornments.
      if(halfWidth<1.35||halfDepth<1.35||halfHeight<1.45||packed[i+1]-halfHeight>32||packed[i+1]+halfHeight<1)continue;
      result.push(packed[i],packed[i+2],halfWidth,halfDepth,packed[i+6]);
    }
    return new Float32Array(result);
  }
  const api=Object.freeze({footprints});
  if(typeof module==="object"&&module.exports)module.exports=api;else host.CityShuttleSurvey=api;
})(typeof self!=="undefined"?self:globalThis);
