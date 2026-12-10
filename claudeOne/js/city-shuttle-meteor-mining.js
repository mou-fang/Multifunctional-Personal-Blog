/* The incident controller calls this ledger only when a world-space tool stroke connects. */
(function(root,factory){
  var api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleMeteorMining=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  var MASS=10000,HANDBACK=.90;
  var TOOLS=Object.freeze([
    {name:"短柄镐",verb:"挥镐",power:61,price:0,duration:.52,reach:1.42},
    {name:"棱镜激光钻",verb:"切割",power:126,price:110,duration:.44,reach:2.12},
    {name:"金刚石对辊机",verb:"碾碎",power:224,price:300,duration:.40,reach:1.81},
    {name:"反装吸矿喇叭",verb:"吸矿",power:345,price:560,duration:.37,reach:2.35},
    {name:"月面退格键",verb:"按退格",power:540,price:890,duration:.32,reach:2.28}
  ]);
  var SEAMS=[{at:0,name:"含铁外壳",value:.245},{at:.17,name:"蓝晶矿脉",value:.273},
    {at:.46,name:"致密金属层",value:.296},{at:.73,name:"银白核心",value:.332}];

  function create(){
    var mass,total,credits,tier,lastHit,chain,complete;
    function reset(available=MASS){
      mass=0;total=available;credits=0;tier=0;lastHit=-Infinity;chain=0;complete=false;
    }
    function seam(){return SEAMS.findLast(function(layer){return mass>=layer.at*total;});}
    function strike(time){
      if(complete||mass>=total)return null;
      chain=time-lastHit<.82?chain+1:1;
      lastHit=time;
      var scale=total/MASS,surge=chain%5===0;
      var amount=Math.min(total-mass,Math.round(TOOLS[tier].power*(surge?1.62:1)*scale));
      var payout=Math.max(1,Math.round(amount/scale*seam().value));
      mass+=amount;credits+=payout;
      return {credits:payout,amount:amount,surge:surge};
    }
    function upgrade(){
      var next=TOOLS[tier+1];
      if(!next||credits<next.price||mass===total||complete)return false;
      credits-=next.price;tier++;chain=0;return true;
    }
    function finish(){
      if(complete||mass<=total*HANDBACK)return false;
      complete=true;return true;
    }
    function snapshot(){
      var tool=TOOLS[tier],next=TOOLS[tier+1];
      return {progress:mass/total,removed:mass,total:total,credits:credits,tier:tier,equipment:tool.name,
        verb:tool.verb,seam:seam().name,chain:chain,
        upgrade:next?{name:next.name,price:next.price,available:credits>=next.price&&mass<total&&!complete}:null,
        canFinish:mass>total*HANDBACK,complete:complete};
    }
    reset();
    return Object.freeze({strike:strike,upgrade:upgrade,finish:finish,snapshot:snapshot,reset:reset});
  }
  return Object.freeze({create:create,TOOLS:TOOLS});
});
