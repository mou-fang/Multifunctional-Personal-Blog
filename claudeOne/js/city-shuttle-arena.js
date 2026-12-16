/* Shared inventory rules. The world worker, not the HUD, signs each receipt. */
(function(root,factory){
  var node=typeof module==="object"&&module.exports;
  var api=factory(node?require("./city-shuttle-arena-sites"):root.CityShuttleArenaSites);
  if(node)module.exports=api;
  if(root)root.CityShuttleArena=api;
})(typeof window!=="undefined"?window:globalThis,function(sites){
  "use strict";

  var STOPS=new Set(["lost-001","lost-021","lost-049","lost-081"]);
  var ITEMS=Object.freeze([
    {id:"standard",name:"雾钟重刃",note:"蓄满重击可击破格挡",need:0,wins:0},
    {id:"tuna",name:"冰冻巨型金枪鱼",note:"重击溅水，打断对方蓄势",need:1,wins:1},
    {id:"signal",name:"连根拔起的红绿灯柱",note:"看灯落点，红灯重击定身",need:8,wins:3},
    {id:"keys",name:"程序员染血机械键盘",note:"重击打出一圈蓝屏波",need:21,wins:6},
    {id:"twins",name:"双持黄金马桶搋子",note:"命中吸回体力，重击额外回血",need:50,wins:9}
  ].map(Object.freeze));
  var registry=new Map(sites.map(function(s){return [s.id,s];}));
  var SAVE="city-shuttle:lost-property:v1";
  var REACH=1.95;
  function item(id){return ITEMS.find(function(r){return r.id===id;})||ITEMS[0];}
  function red(time){return time%4.5<1.8;}
  function aim(player,ticket){
    if(ticket.inside)return player.mode==="guard"?"守圈中":"按住格挡";
    var dx=ticket.x-player.x,dz=ticket.z-player.z;
    // Same yaw and axes as duel movement, not the avatar's animated turn or roll.
    var a=Math.atan2(dx,-dz)-(ticket.viewYaw||0),octant=Math.round(a*4/Math.PI);
    return "↑↗→↘↓↙←↖"[(octant%8+8)%8]+" "+Math.ceil(Math.hypot(dx,dz))+" 米";
  }
  function title(rival){
    if(rival.guide)return "不肯下班的守钟人";
    if(rival.profile==="visitor")return "失约的天外来客";
    if(rival.appearance?.canine)return "永不签收的门房";
    if(rival.appearance?.cat)return "次日达的夜行客";
    return rival.profile==="courier"?"比电梯快一步":rival.profile==="caretaker"?"旧街最后的钥匙":"末班车的执铃人";
  }
  function create(saved){
    var found=new Set(),wins=new Set(),rested=false;
    if(saved&&saved.version===1){
      if(Array.isArray(saved.found))for(var id of saved.found)if(registry.has(id))found.add(id);
      if(Array.isArray(saved.wins))for(var rival of saved.wins.slice(0,2048))
        if(typeof rival==="string"&&rival.length>0&&rival.length<=160)wins.add(rival);
    }
    function state(){return {version:1,found:Array.from(found),wins:Array.from(wins)};}
    function ready(id){
      var r=item(id);
      return r.id===id&&(found.size>=r.need||wins.size>=r.wins);
    }
    function stock(){return ITEMS.filter(function(r){return ready(r.id);});}
    function markers(){
      var out=[{kind:"duel",id:"mist-bell",x:-951.5,z:1668,name:"雾钟引路人 · 岑璃",
        detail:"靠近交谈，可选一对一或抢章赛。",radius:3.2}];
      for(var s of sites){
        if(!found.has(s.id))out.push({kind:"collectible",id:s.id,x:s.x,z:s.z,name:s.no+" · "+s.name,
          radius:REACH,detail:s.address+" · 步行靠近拾取"});
        else if(STOPS.has(s.id))out.push({kind:"sight",id:s.id+"-rest",x:s.x,z:s.z,name:"搋子驿站 · "+s.address,
          radius:REACH,detail:"歇脚，下一场多带一瓶。"});
      }
      return out;
    }
    // Filter vertical levels as well as streets. An adjacent upstairs parcel isn't reachable.
    function near(body,eye,sight){
      if(!body||!eye||!sight)return null;
      var best=null,distance=REACH;
      for(var s of sites){
        var rest=found.has(s.id);
        if(rest&&!STOPS.has(s.id))continue;
        var dx=s.x-body.x,dz=s.z-body.z;
        if(Math.abs(s.y-body.y)>.79||Math.abs(dx)>distance||Math.abs(dz)>distance)continue;
        var d=Math.hypot(dx,dz);
        if(d>distance||!sight(eye,{x:s.x,y:s.y+.76,z:s.z}))continue;
        best={id:s.id,name:rest?"搋子驿站":s.name,no:s.no,rest:rest,rested:rested,count:found.size};
        distance=d;
      }
      return best;
    }
    function collect(request,body,eye,sight){
      var here=near(body,eye,sight);
      if(!request||!here||request.id!==here.id||request.rest!==here.rest)return null;
      if(here.rest){
        rested=true;
        return {action:"rest",id:here.id};
      }
      var before=stock().length;
      found.add(here.id);
      var s=registry.get(here.id);
      return {action:"pick",id:s.id,station:STOPS.has(s.id),note:s.note,name:s.name,no:s.no,
        unlock:stock()[before]?.name,complete:found.size===sites.length,save:state()};
    }
    function win(id){
      if(!id||wins.has(id)||wins.size>=2048)return null;
      var before=stock().length;
      wins.add(id);
      return {action:"win",unlock:stock()[before]?.name,save:state()};
    }
    function equip(id,trial){
      var loadout={relic:ready(id)?id:"standard",express:trial===true,rested:rested,exo:found.size===sites.length};
      rested=false;
      return loadout;
    }
    function eachVisible(eye,visit){
      for(var s of sites){
        if(Math.abs(s.x-eye[0])>58||Math.abs(s.z-eye[2])>58||Math.abs(s.y-eye[1])>23)continue;
        var station=found.has(s.id);
        if(station&&!STOPS.has(s.id))continue;
        var distance=Math.hypot(s.x-eye[0],s.z-eye[2],s.y-eye[1]);
        if(distance<58)visit(s,station,distance);
      }
    }
    return Object.freeze({state:state,markers:markers,near:near,collect:collect,equip:equip,ready:ready,stock:stock,
      win:win,eachVisible:eachVisible,count:function(){return found.size;},victories:function(){return wins.size;}});
  }
  return Object.freeze({ITEMS:ITEMS,SAVE:SAVE,REACH:REACH,item:item,title:title,aim:aim,create:create,red:red});
});
