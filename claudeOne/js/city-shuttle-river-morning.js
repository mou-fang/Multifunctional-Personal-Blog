/* A short dawn hand-off at the original ice counter. All geometry is transient:
 * the original cove floor, trays, vendor, errands and waterfront route stay put. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-streets"):root.CityShuttleStreets);
  if(node)module.exports=api;else root.CityShuttleRiverMorning=api;
})(typeof globalThis==="object"?globalThis:this,function(Streets){
  "use strict";
  const c=Streets.RIVER_COVES.find(c=>c.key==="fish"),ID="river-dawn-tag",
    OWNER="river-cove-fish-keeper",BOARD="metro/river-cove-fish/board",TOP=1.445,
    // The prompt is in front of the original board, not inside its thick
    // player-camera sphere. It is separate from the centre instrument.
    ZONE=Object.freeze({x:c.x+1.16,y:1.91,z:c.z+1.04}),
    WATCH=Object.freeze([c.x+1.20,.43,c.z+1.55]),
    OPEN=Object.freeze([360,550]),REACH=1.07,
    OPTIONS=Object.freeze([
      Object.freeze({key:"river-dawn-ferry",id:"ferry",label:"白签 · 先给赶船客",box:"白签",
        line:"白签滑到出货沿。老板看过签，下一份标成「赶船，先取」。",x0:.10,x1:-.61,
        color:[.91,.86,.63],mark:[.36,.19,.095],shape:"paper",pitch:1.29}),
      Object.freeze({key:"river-dawn-ice",id:"ice",label:"蓝签 · 先给远路客加冰",box:"蓝签",
        line:"蓝签滑到冰盒边。老板看过签，下一份标成「远路，留冰」。",x0:.92,x1:.60,
        color:[.205,.64,.84],mark:[.10,.25,.39],shape:"round",pitch:.79})
    ]);
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>x*x*(3-2*x);
  const close={id:"close",label:"继续走"};
  function openAt(minutes,rain=0){
    return Number.isFinite(minutes)&&minutes>=OPEN[0]&&minutes<OPEN[1]&&Number.isFinite(rain)&&rain<.45;
  }
  function model(){
    let lit=null,serial=0;
    const define=(o)=>({id:o.key,label:o.label,next:ID+"-"+o.id,
      allowed:ctx=>ready(ctx),unavailable:"这份正出着，等一会儿"});
    const mission={
      targets:[{id:ID,kind:"object",objectId:BOARD,label:"清晨递牌",speaker:"冰鲜档老板",
        reach:REACH,requiresSight:true,dismissOnLeave:true,locate:ctx=>openAt(ctx.shiftMinutes,ctx.rainAtLane??0)?ZONE:null,entry:ID}],
      nodes:{[ID]:{text:"开档两份鱼都在台上。白签让赶船客先拿；蓝签给走远路的那份先补冰。你递哪一张？",
        choices:[...OPTIONS.map(define),{id:"close",label:"不插手"}]},
      ...Object.fromEntries(OPTIONS.map(o=>[ID+"-"+o.id,{text:o.line,choices:[close]}]))}
    };
    function ready(ctx){
      return Number.isFinite(ctx.time)&&openAt(ctx.shiftMinutes,ctx.rainAtLane??0)&&
        (!lit||ctx.time-lit.time>=24);
    }
    function choose(key,ctx){
      const option=OPTIONS.find(o=>o.key===key);
      if(!option||!ready(ctx))return false;
      lit={option,time:ctx.time,serial:++serial};
      return true;
    }
    function current(time,minutes,rain){
      if(!lit||!openAt(minutes,rain)||time<lit.time||time-lit.time>=24)return null;
      return {...lit,age:time-lit.time};
    }
    function decorate(id,pose,time,minutes,rain,trip){
      const vendor=id===OWNER,guest=trip?.anchor?.id===c.id&&trip.phase==="dwell";
      const state=(vendor||guest)&&current(time,minutes,rain);
      if(!state||state.age>2.2)return false;
      // A shopper who is already on the old reserved spot can follow the
      // sign with their eyes. No customer is created or called from afar.
      const turn=vendor?(state.option.id==="ferry"?.34:.18):(state.option.id==="ferry"?.19:-.16);
      const span=ease(clamp(state.age/.4))*ease(clamp((2.2-state.age)/.43));
      pose.lookYaw=turn*span;
      pose.lookPitch=(vendor?-.09:.13)*Math.sin(Math.min(1,state.age/2.2)*Math.PI);
      return true;
    }
    function draw(b,audio,camera,state){
      if(!state||!camera||!openAt(state.minutes,state.rain)||Math.hypot(camera[0]-c.x,camera[2]-c.z)>27)return;
      const now=current(state.time,state.minutes,state.rain);
      b.site(ID,"清晨递牌",c.x,c.z,"白签交赶船客，蓝签补冰。签片沿冷台前缘滑向各自位置。",()=>{
        for(const o of OPTIONS){
          const on=now?.option===o,age=on?now.age:0,
            slide=on?(state.reducedMotion?1:ease(clamp(age/.7))):0,
            x=o.x0+(o.x1-o.x0)*slide,z=.493+(on?(o.id==="ice"?-.009:.01)*slide:0),
            mw={solid:false,material:22},ink={solid:false,material:6,emission:on?1.14:.16};
          if(o.shape==="round"){
            b.cylinder(o.id+"-tag",x,TOP+.011,z,.061,.021,.048,o.color,mw);
            b.part(o.id+"-ridge",x,TOP+.022,z,.068,.004,.021,o.mark,ink);
          }else{
            b.part(o.id+"-tag",x,TOP+.011,z,.151,.022,.111,o.color,mw);
            for(const step of [-1,1])b.part(o.id+"-ridge-"+step,x,TOP+.023,z+step*.021,.098,.004,.009,o.mark,ink);
          }
          if(on&&age<7.5){
            const end=state.reducedMotion?1:ease(clamp(age/.52));
            if(end>0)b.part(o.id+"-receipt",x+.155,TOP+.003,z,.128*end,.006,.102,o.color,
              {solid:false,material:6,emission:o.id==="ice"?1.42:.87});
          }
        }
      });
      if(now&&now.age<.51){
        const o=now.option,kind=o.id==="ice"?"trail-stamp":"browse-bell";
        audio.unshift({id:ID+"-issued",kind,x:c.x+o.x1,y:TOP+.12,z:c.z+.48,
          gain:o.id==="ice"?.37:.41,radius:13,pitch:o.pitch,oneShot:true,event:now.serial});
      }
    }
    return Object.freeze({mission,choose,ready,current,draw,decorate});
  }
  return Object.freeze({ID,OWNER,BOARD,TOP,ZONE,WATCH,OPEN,REACH,OPTIONS,openAt,create:model});
});
