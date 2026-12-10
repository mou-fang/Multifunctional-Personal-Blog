/* Resolve street encounters from the people actually present in the scene. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-duel"):root.CityShuttleDuel);
  if(node)module.exports=api;
  if(root)root.CityShuttleDuelContacts=api;
})(typeof window!=="undefined"?window:globalThis,function(Duel){
  "use strict";

  var SURNAMES="梁陈周林方叶郑苏陆许何吴谢沈顾罗谭阮钟邱程关岑丁任宋秦余彭江石卢庄马倪";
  var FIRST="映以向清时秋砚书景思元嘉明亦南知云文初昭向亭安星悦若可远天泊";
  var SECOND="归闻舟和川宁言雨青岚桥松庭辰语清溪桐宁怀禾越竹微宜弦林淮";
  var SEATED=new Set(["sit","sit-phone","eat","work"]);
  var UNAVAILABLE=new Set(["drive","ride","cycle","swing","hose"]);

  function nameOf(id){
    var hash=2166136261;
    for(var c of id)hash=Math.imul(hash^c.codePointAt(0),16777619)>>>0;
    return SURNAMES[hash%SURNAMES.length]+FIRST[(hash>>>9)%FIRST.length]+SECOND[(hash>>>18)%SECOND.length];
  }
  function eligible(p,pose,profile,mode,reach){
    if(!p||!pose||!profile||profile.child||UNAVAILABLE.has(mode)||pose.onDeck===false)return false;
    return Math.abs(p.y-pose.y)<=.7&&Math.hypot(pose.x-p.x,pose.z-p.z)<reach;
  }
  function style(resident,guide){
    var p=resident.profile;
    if(Object.hasOwn(Duel.PROFILES,resident.pose.duelStyle))return resident.pose.duelStyle;
    if(guide||p.species==="canine"||p.elder||p.firefighter||p.reflective)return "caretaker";
    if(p.cat||p.wardrobe==="courier"||p.id==="delivery-green"||p.id==="teal-cyclist")return "courier";
    return "sentinel";
  }
  function reachable(residents,player,eye,guide,canReach,registeredName){
    var facingX=Math.sin(player.yaw),facingZ=-Math.cos(player.yaw),matches=[];
    for(var resident of residents){
      var {id,pose,profile,mode}=resident;
      if(!eligible(player,pose,profile,mode,guide.reach))continue;
      var dx=pose.x-player.x,dz=pose.z-player.z,distance=Math.hypot(dx,dz);
      var offset=Number.isFinite(pose.seatBlend)?1-.20*pose.seatBlend:SEATED.has(mode)?.80:1;
      var head={x:pose.x,y:pose.y+profile.height*.85*offset-.40*(pose.crouch||0),z:pose.z};
      if(!canReach(eye,head))continue;
      var alignment=distance>.01?(dx*facingX+dz*facingZ)/distance:1;
      var score=alignment>.72?(1-alignment)*guide.reach+distance*.12:guide.reach+distance;
      var isGuide=id===guide.id;
      matches.push({score:score,item:{id:id,name:resident.name||registeredName(id)||nameOf(id),guide:isGuide,
        distance:distance,profile:style(resident,isGuide),
        appearance:Duel.appearance({top:profile.top,bottom:profile.bottom,skin:profile.skin,hair:profile.hair,scale:profile.height/1.77,
          width:profile.bodyWidth,cat:profile.cat,jewelry:profile.jewelry,canine:profile.species==="canine"})}});
    }
    matches.sort(function(a,b){return a.score-b.score||a.item.id.localeCompare(b.item.id);});
    return matches.map(function(match){return match.item;});
  }
  return Object.freeze({eligible:eligible,reachable:reachable});
});
