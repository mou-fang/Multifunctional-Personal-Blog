/* Collected receipts live beside the city settings, never in a remote account. */
(function(host){
  "use strict";
  const Arena=host.CityShuttleArena,sites=host.CityShuttleArenaSites;
  const actions=[
    ["KeyQ","轻击","轻击"],["KeyX","重击","重击，长按蓄力，前进中按下跳击"],["ShiftLeft","架势","按住格挡，临击轻触招架"],
    ["Space","翻滚","翻滚"],["KeyR","补瓶","饮用回复瓶"],["KeyC","泥团","投出腐泥团"]
  ];
  const FEEDBACK={parry:"招架成功，快反击",signed:"收件，盖章！",late:"这张归对方",unclaimed:"无人签收",
    splash:"冷链断了！",red:"红灯，停！",bluescreen:"系统忙，请稍后",suction:"吸回体力",break:"架势已破"};
  function mount({root,stage,canvas,duelHud,markers,send,canPick}){
    const document=root.ownerDocument;
    let saved=null,ephemeral=false;
    try{saved=JSON.parse(host.localStorage.getItem(Arena.SAVE)||"null");}catch(_){ephemeral=true;}
    let shelf=Arena.create(saved),held=shelf.ready(saved?.equipped)?saved.equipped:"standard";
    let near=null,pending=false,receiptTime=0,record="",hint="";
    function element(tag,cls,parent){
      const el=document.createElement(tag);
      el.className=cls;parent.append(el);return el;
    }
    function label(el,value){if(el.textContent!==value)el.textContent=value;}
    const prompt=element("button","cs-parcel-pick",stage);
    prompt.type="button";prompt.hidden=true;prompt.dataset.csArenaCollect="";
    prompt.setAttribute("aria-keyshortcuts","Y");
    const toast=element("aside","cs-parcel-receipt",stage);
    toast.setAttribute("role","status");toast.hidden=true;
    const heading=element("strong","",toast),caption=element("span","",toast);
    const hud=element("div","cs-parcel-match",duelHud);
    const loadout=element("span","",hud),score=element("strong","",hud);
    const strip=duelHud.querySelector(".cs-duel-actions p");
    const oldHelp=strip?.textContent;
    if(strip)label(strip,"Q 轻击 · X 蓄力 · 前进 + X 跳击 · 空格翻滚 · Shift 招架 / 按住格挡");
    // Keep the city's multi-touch capture, cancellation, blur and key buffering in one place.
    const touch=root.querySelector(".cs-touch");
    const group=touch?element("div","cs-parcel-combat",touch):null;
    if(group){
      group.hidden=true;
      for(const [code,name,description] of actions){
        const button=element("button","",group);
        button.type="button";button.dataset.touchKey=code;button.dataset.arenaKey=code;
        button.setAttribute("aria-label",description);label(button,name);
      }
    }
    function store(){
      try{
        host.localStorage.setItem(Arena.SAVE,JSON.stringify({...shelf.state(),equipped:held}));
        ephemeral=false;
      }catch(_){ephemeral=true;}
    }
    function refresh(){markers(shelf.markers());}
    function pick(){
      if(!canPick()||!near||pending||near.rest&&near.rested)return false;
      pending=true;prompt.disabled=true;
      send({type:"arena-collect",id:near.id,rest:near.rest});canvas.focus();return true;
    }
    prompt.addEventListener("click",pick);
    function mode(value){
      prompt.hidden=true;near=null;toast.hidden=true;
      if(group)group.hidden=!value;
      hint="";
    }
    function receipt(r){
      pending=false;prompt.disabled=false;
      if(!r)return;
      near=null;prompt.hidden=true;
      const before=shelf.count();
      if(r.save){shelf=Arena.create(r.save);store();}
      if(shelf.count()!==before)refresh();
      if(r.action==="win"){
        hint=r.unlock?"新挂件 · "+r.unlock:"";
        return;
      }
      receiptTime=performance.now()+4800;
      label(heading,r.action==="rest"?"歇脚完毕 · 下一场多带一瓶":
        "第 "+shelf.count()+" 件 / 100  ·  "+r.name);
      const line=r.action==="rest"?"岑璃把一瓶热茶塞进了你的包。":r.complete?"失物全部归档，解锁百收外骨骼和无限泥团！":
        [r.note,r.unlock?"解锁"+r.unlock+"，交谈时可换装。":"",r.station?"驿站亮了。":""].join("");
      label(caption,line+(ephemeral?"（浏览器未能保存，仅本次有效）":""));
      toast.hidden=false;
    }
    function update(frame,enabled){
      near=enabled&&!frame.duel?frame.parcel:null;
      prompt.hidden=!near||pending||near.rest&&near.rested;
      toast.hidden=!enabled||!!frame.duel||performance.now()>=receiptTime;
      if(near&&!prompt.hidden){
        const pad=root.dataset.touch==="true"?"":"Y · ";
        label(prompt,pad+(near.rest?"歇脚 · 下场多一瓶":"拾取 "+near.name+" · "+near.no));
      }
      if(frame.duel?.receipt)receipt(frame.duel.receipt);
    }
    function note(view,fallback){
      const p=view.player,t=view.ticket;
      const extra=p.charge>0&&p.mode==="windup"?"蓄力 "+Math.round(100*p.charge)+"%":
        p.relic==="signal"?(Arena.red(view.time)?"红灯 · 重击定身":"等红灯"):(p.exo?"百收外骨骼":"");
      const gear=Arena.item(p.relic).name;
      label(loadout,extra?gear+" · "+extra:gear);
      if(group)group.hidden=view.phase!=="active"||!!view.intro;
      const stamps=t?"抢章  "+t.you+" : "+t.them+(view.phase==="active"?"  ·  "+
        Arena.aim(p,t)+" · "+t.remaining.toFixed(1)+" 秒":""):"";
      label(score,stamps);
      score.hidden=!t;score.dataset.inside=String(!!t?.inside);
      if(view.phase!=="active"){
        if(hint)label(loadout,hint);
        return t?.winner?(view.phase==="win"?"三章齐，准时下班":"派件超时"):fallback;
      }
      if(!t){label(score,Arena.title(view.rival));score.hidden=false;}
      const e=view.effects.findLast(a=>FEEDBACK[a.kind]&&view.time-a.time<.72);
      if(e)return FEEDBACK[e.kind];
      return p.leap&&(p.mode==="windup"||p.mode==="swing")?"跃起":fallback;
    }
    function options(){
      return [
        {id:"arena-trial",label:"抢章赛 · 先拿三章也能赢"},
        {id:"arena-stock",label:"换装备 · "+Arena.item(held).name},
        {id:"arena-ledger/0",label:"失物单 · "+shelf.count()+" / 100"}
      ];
    }
    function journal(page){
      const collected=shelf.state().found.reverse(),max=Math.max(0,Math.ceil(collected.length/4)-1);
      const index=Math.min(max,Math.max(0,Number(page)||0));
      const rows=collected.slice(index*4,index*4+4).map(id=>sites.find(s=>s.id===id));
      const choices=[];
      if(index<max)choices.push({id:"arena-ledger/"+(index+1),label:"往前翻"});
      if(index>0)choices.push({id:"arena-ledger/"+(index-1),label:"往后翻"});
      choices.push({id:"duel-back",label:"合上失物单"});
      const str=rows.map(s=>s.no+" · "+s.address+"\n"+s.note).join("\n\n");
      return {speaker:"失物单 "+collected.length+" / 100",text:(str||
        "捡到一件就开张。菜市西口有只金灿灿的马桶搋子，往前走几步就能看见。")+"\n\n"+
        (collected.length===100?"百收外骨骼已启用：精力上限 140，泥团不限量。":
        "凑齐一百件有外骨骼。各区的蓝光和金光，地图上也能找。"),choices};
    }
    function choose(address){
      if(address==="arena-trial")return {speaker:"抢章赛 · 加急件",
        text:"听钟声。圈由金变青就是站对了。两个人都在圈里？按住格挡，章就归你。先攒三章，或者让对方倒下。输赢都送你回原地。",
        choices:[{id:"arena-sign",label:"上台抢章 · "+Arena.item(held).name},{id:"duel-back",label:"回去换件装备"}]};
      if(address==="arena-stock"){
        const choices=Arena.ITEMS.map(r=>({id:"arena-item/"+r.id,
          label:(held===r.id?"已装备 · ":"")+r.name+" · "+r.note,disabled:!shelf.ready(r.id),
          reason:"拾取 "+r.need+" 件失物，或胜过 "+r.wins+" 位不同的对手"}));
        choices.push({id:"duel-back",label:"就带这件"});
        return {speaker:"悬台寄存处",text:"失物 "+shelf.count()+" / 100 · 胜过 "+shelf.victories()+
          " 位对手。点按重击，按住蓄力，前进时按重击可跳击。快挨打时轻点格挡，能弹开对手。",choices};
      }
      if(address.startsWith("arena-ledger/"))return journal(address.split("/")[1]);
      if(address.startsWith("arena-item/")){
        const id=address.split("/")[1];
        if(shelf.ready(id)){held=id;store();}
        return null;
      }
      return null;
    }
    function dispose(){
      if(strip)label(strip,oldHelp||"");
      prompt.removeEventListener("click",pick);
      group?.remove();hud.remove();toast.remove();prompt.remove();
    }
    return Object.freeze({update,note,mode,pick,receipt,refresh,options,choose,dispose,
      state:()=>shelf.state(),relic:()=>held,
      ready:id=>shelf.ready(id),
      equip:id=>{
        if(!shelf.ready(id))return false;
        held=id;store();return true;
      }});
  }
  host.CityShuttleArenaUI=Object.freeze({mount});
})(window);
