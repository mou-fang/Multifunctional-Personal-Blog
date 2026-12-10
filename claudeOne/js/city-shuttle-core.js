(function(root,factory){var api=factory();if(typeof module==="object"&&module.exports)module.exports=api;if(root)root.CityShuttleCore=api;})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  function clamp(v,a,b){return Math.max(a,Math.min(b,v));}
  function grid(width,height,detailed){
    var letterWidth=detailed?5:6,letterHeight=detailed?8.5:10.4;
    var scale=Math.max(1,width/(letterWidth*(detailed?384:320)),height/(letterHeight*(detailed?140:116)));
    var columns=Math.max(32,Math.floor(width/(letterWidth*scale)));
    var rows=Math.max(24,Math.floor(height/(letterHeight*scale)));
    return {columns:columns,rows:rows,aspect:width/Math.max(height,1)};
  }
  function flags(keys){return (keys.KeyW?1:0)|(keys.KeyS?2:0)|(keys.KeyA?4:0)|(keys.KeyD?8:0)|((keys.ShiftLeft||keys.ShiftRight)&&keys.KeyW?16:0)|((keys.KeyE||keys.Space)?32:0)|(keys.KeyQ?64:0)|(keys.KeyX?128:0);}
  function walkFlags(keys){
    return groundFlags(keys)|(keys.KeyC?1024:0)|(keys.Space?2048:0);
  }
  function groundFlags(keys){
    return (flags(keys)&143)|((keys.ShiftLeft||keys.ShiftRight)?16:0);
  }
  function driveFlags(keys){
    return groundFlags(keys)|(keys.Space?32:0)|(keys.KeyQ?64:0)|(keys.KeyR?256:0)|(keys.KeyC?512:0);
  }
  function district(x,z){var city=typeof window!=="undefined"?window.CityShuttleCity:null;var name=city&&city.district(x,z);if(name)return name;if(x>440)return "潮仓港区";if(x>240)return "镜河滨水";if(x< -300&&z>0)return "月台花园";if(x< -210)return "旧工坊区";if(z< -350)return "北城天际线";if(z< -90)return "冠塔与通光廊";return "雨巷大道";}
  return Object.freeze({grid:grid,flags:flags,walkFlags:walkFlags,driveFlags:driveFlags,district:district,clamp:clamp});
});
