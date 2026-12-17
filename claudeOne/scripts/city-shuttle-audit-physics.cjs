/* Upload only the solids used by native physics. Keep all render records
 * (including non-colliding lane paint) in the signed audit packet. */
'use strict';
function upload(e,scene){
  const {packed,stride}=scene;
  if(stride!==26||packed.length!==stride*scene.objects.length)throw Error('Bad static geometry packet');
  let count=0;
  for(let i=17;i<packed.length;i+=stride)if(packed[i]>.5)count++;
  const ptr=e.scene_buffer(count);
  if(!ptr)throw Error('No room for '+count+' physical records');
  const mem=new Float32Array(e.memory.buffer,ptr,count*stride);
  for(let i=0,j=0;i<packed.length;i+=stride)if(packed[i+17]>.5){
    mem.set(packed.subarray(i,i+stride),j);j+=stride;
  }
  if(e.scene_commit(count)!==count)throw Error('Partial static geometry upload');
  return count;
}
module.exports={upload};
