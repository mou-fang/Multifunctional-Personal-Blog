"use strict";
/* These two angled edge seats have a square supported contact patch. The
 * older across-body 30cm line instead passes out through both edges.
 * This narrow check applies only to the new registered ferry waits. */
function supportedPerch(engine,p){
  const a=p.activityTrip,pose=p.pose;
  if(a?.phase!=="dwell"||a.seatProgress!==1||!a.slot.motion||
    !a.anchor.id.startsWith("river-ferry-perch-")||
    !Number.isFinite(pose.benchAnkle)||!pose.benchStep?.every(s=>Math.abs(s.lift)<.001))return false;
  const {x,y,z,yaw}=pose,s=p.profile.height/1.77;
  if(Math.abs(engine.floor_height(x,z,y+.10,1.2)-y)>=.065)return false;
  if(![[1.17,.18],[1.40,.19]].every(([h,r])=>engine.static_space_clear(x,y+h*s,z,r*s)===1))return false;
  // The square lies under the actual grounded pelvis, not merely
  // somewhere in the footprint of its registered piece of furniture.
  for(const dx of [-.025,0,.025])for(const dz of [-.025,0,.025]){
    const board=engine.floor_height(x+dx,z+dz,y+.66,1.2);
    if(Math.abs(board-.91)>.009)return false;
  }
  const cos=Math.cos(yaw),sin=Math.sin(yaw),soleY=y+(pose.benchLift||0)+.008*s;
  for(const side of [-1,1]){
    const u=side*.105*s*(p.profile.bodyWidth||1),v=pose.benchAnkle+.047*s,
      sx=x+cos*u+sin*v,sz=z-sin*u+cos*v;
    if(Math.abs(engine.floor_height(sx,sz,soleY+.19,1.2)-soleY)>.014)return false;
  }
  return true;
}
module.exports={supportedPerch};
