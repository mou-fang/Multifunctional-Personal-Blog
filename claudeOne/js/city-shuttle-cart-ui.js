/* Compact in-world timing card. Main input and touch feed exactly the same Worker route tokens. */
(function(root){
  "use strict";
  const KEY="city-shuttle:qing-cart:v1",shuttle=()=>root.CityShuttleCartRace,course=()=>root.CityShuttleCartCourse.COURSE;
  function load(){try{return shuttle().clean(JSON.parse(root.localStorage.getItem(KEY)||"null"),course());}catch{return null;}}
  function save(raw){
    if(raw?.v!==1)return;
    try{
      const clean=shuttle().clean(raw,course());
      if((load()?.rev||0)<clean.rev)root.localStorage.setItem(KEY,JSON.stringify(clean));
    }catch{}
  }
  function mount({stage,listen,act}){
    const d=stage.ownerDocument;
    function put(tag,name,parent){const e=d.createElement(tag);e.className=name;parent.append(e);return e;}
    const panel=put("aside","cs-streetpulse cs-cart-race",stage);
    panel.hidden=true;panel.setAttribute("aria-label","购物车下坡赛");
    const title=put("strong","cs-streetpulse__rank",panel),line=put("p","cs-streetpulse__line",panel),
      time=put("span","cs-cart-race__timer",panel),actions=put("div","cs-streetpulse__actions",panel),buttons={};
    for(const key of ["E","F"]){
      const button=put("button","cs-cart-race__action",actions);
      button.type="button";button.dataset.cartKey=key;button.setAttribute("aria-keyshortcuts",key);buttons[key]=button;
      listen(button,"click",event=>{event.stopPropagation();act(key);});
    }
    let prev="";
    function update(state,allowed,touch){
      if(!allowed||!state){panel.hidden=true;prev="";return false;}
      let message="",counter="";
      const s=state.phase,sec=(n)=>(n/1000).toFixed(2)+"秒";
      if(s==="start"){
        message=touch?"← → 转向，按「制动」刹车。岔口选一条路，下去把车送回牌子。":"A/D 转向，S 或空格刹车。重力带车下坡，W 只在慢处助力。";
        counter=Object.keys(state.times).map(id=>course().byId[id].label+" "+sec(state.times[id].ms)).join(" · ");
      }else if(s==="result"||s==="coast"){
        const end=state.result;
        message=end?.tooLate?"这一趟没在时限内到达。刹稳便能下车，或重新挑战。":
          [end?.badge||"停车后归还车篮",end?.newBest?"个人新纪录":null].filter(Boolean).join(" · ");
        counter=end?.ms?[state.side,sec(end.ms),state.touches?"擦边 "+state.touches:"无擦边"].join(" · "):"没有登记本轮";
      }else{
        message=state.tip;
        counter=[state.side,Math.round(state.speed*3.6)+" km/h",state.time.toFixed(1)+"秒",
          state.route?"计时牌 "+state.gate+"/"+state.gateCount:"未选路"].join(" · ");
      }
      if(state.f)message+=" 附近落不了脚时，会回起跑牌。";
      const stamp=[s,message,counter,state.title,state.e,state.f,touch].join("|");
      if(stamp===prev)return true;
      prev=stamp;panel.hidden=false;
      panel.dataset.cartPhase=s;
      title.textContent=state.title;line.textContent=message;time.textContent=counter;time.hidden=!counter;
      for(const [key,v] of [["E",state.e],["F",state.f]]){
        buttons[key].hidden=!v;
        if(v){
          buttons[key].textContent=touch?v:key+" · "+v;
          buttons[key].setAttribute("aria-label",v);
        }
      }
      return true;
    }
    return Object.freeze({update,dispose:()=>panel.remove()});
  }
  root.CityShuttleCartCard=Object.freeze({mount,load,save});
})(window);
