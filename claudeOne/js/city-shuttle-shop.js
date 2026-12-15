/* All transactions are resolved against the current body in the worker. */
(function(root,factory){
  const api=factory(typeof module==="object"&&module.exports?require("./city-shuttle-west-gate"):root.CityShuttleWestGate);
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleShop=api;
})(typeof window!=="undefined"?window:globalThis,function(Gate){
  "use strict";
  const requests=[
    ["snack","我不要太辣。给我拿一包最辣的辣条。"],
    ["soda","要冰快乐水。罐子朝北摆的那瓶。"],
    ["snack","辣条能开发票吗？抬头写养生协会。"],
    ["soda","我点的无糖水，快乐那部分单独装。"],
    ["soda","一罐快乐水。下周的快乐也能预支吗？"],
    ["snack","给我辣条，我要跟楼下的鸽子谈判。"]
  ];
  function create(wallet){
    let shift=null,until=0,notice="",sequence=0,round=0,chime=null;
    function notify(message,time,duration=2.45){
      notice=message;until=time+duration;
    }
    function order(time,index){
      const choice=requests[(round*3+index)%requests.length];
      return {index,sku:choice[0],line:choice[1],time,carried:null,bonus:shift?.bonus||0};
    }
    function local(p){
      if(!p||Math.abs(p.y-.425)>.22)return null;
      const x=p.x-Gate.X,z=p.z-Gate.Z;
      return Math.abs(x)<2.83&&z>4.19&&z<10.46?{x,z}:null;
    }
    function near(p,time){
      const at=local(p);
      if(!at||p.crouched||p.carry||p.traversal)return null;
      const {x,z}=at;
      if(Math.abs(x)<1.5&&Math.abs(z-8.13)<1.55){
        if(!shift)return {id:"start",label:"穿上围裙代班 · 3 单 ¥36"};
        if(!shift.carried)return null;
        return time-shift.time>=3.06?{id:"scan",label:"扫码交给顾客"}:null;
      }
      for(const item of Gate.goods){
        if(Math.hypot(item.x-x,item.z-z)>1.56)continue;
        if(shift?.carried)return null;
        const label=shift?"取"+item.name:"买"+item.name+" · ¥"+item.price+" · 回复 "+item.heal;
        return {id:item.id,label};
      }
      return null;
    }
    function cancel(){
      shift=null;chime=null;notice="";until=0;
    }
    function update(p,time){
      if(shift&&!local(p)){
        cancel();
        notify("离开店面，已交班。本轮未结账。",time);
      }
    }
    function act(p,time,id){
      if(!id||id!==near(p,time)?.id)return false;
      if(id==="start"){
        shift=order(time,0);until=0;
      }else if(id==="scan"){
        const tip=time-shift.time<14?3:0;
        shift.bonus+=tip;
        if(shift.index===2){
          const income=36+shift.bonus;
          wallet.cash+=income;
          notify("三单收工！工资 ¥36 ＋ 小费 ¥"+shift.bonus+"，到账 ¥"+income,time,5);
          round++;shift=null;
        }else{
          shift=order(time,shift.index+1);
          notify(tip?"够快，客人多付了 ¥3 小费。":"已扫码，下一位。",time,1.45);
        }
      }else{
        const item=Gate.goods.find(entry=>entry.id===id);
        if(!item)return false;
        if(shift){
          if(id!==shift.sku){notify("客人把货推了回来。再看一眼订单。",time);return false;}
          if(shift.carried)return false;
          shift.carried=item;until=0;
        }else{
          if(wallet.health>=100){notify("体力已满，钱留着下次再花。",time);return false;}
          if(wallet.cash<item.price){notify("余额不足。收银台正在招人。",time);return false;}
          const heal=Math.min(item.heal,100-wallet.health);
          wallet.cash-=item.price;wallet.health+=heal;
          notify(item.name+"  −¥"+item.price+"    体力 ＋"+heal,time);
        }
      }
      chime={id:"shop-register",kind:"browse-bell",x:p.x,y:p.y+1.24,z:p.z,gain:.43,
        pitch:id==="scan"?1.52:1.1,radius:8,oneShot:true,event:++sequence};
      return true;
    }
    function view(p,time){
      const at=local(p),action=near(p,time);
      const message=time<until?notice:"";
      if(!at&&!message&&!shift)return null;
      const age=shift?time-shift.time:0;
      let title="通宵士多",guide="靠近货架购物，到收银台接班";
      if(shift){
        title="代班  "+(shift.index+1)+" / 3    "+(age<14?"小费倒计时 "+Math.ceil(14-age)+" 秒":"按原价结算");
        guide=shift.carried?(age<3.06?"货已备好，等顾客走到柜台":"把"+shift.carried.name+"送到柜台扫码"):
          "「"+shift.line+"」  "+(shift.sku==="soda"?"取蓝色冷柜里的快乐水":"到红色货架取辣条");
      }
      return {title,guide,message,action,active:!!shift,age,served:shift?.index,carried:shift?.carried};
    }
    return {view,update,act,cancel,sound(){const effect=chime;chime=null;return effect;}};
  }
  return Object.freeze({create});
});