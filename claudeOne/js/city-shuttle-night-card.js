/* Short-lived prompts inside the existing Street-Zine centre slot. */
(function(root){
  "use strict";
  const KEY="city-shuttle:night-street:v1";
  function load(){
    try{return JSON.parse(root.localStorage.getItem(KEY)||"null");}
    catch{return null;}
  }
  function save(ledger){
    if(!ledger||ledger.v!==1)return;
    try{root.localStorage.setItem(KEY,JSON.stringify(ledger));}catch{}
  }
  function mount({stage,listen,act}){
    const d=stage.ownerDocument;
    function el(tag,name,parent){
      const node=d.createElement(tag);node.className=name;parent.appendChild(node);return node;
    }
    const card=el("aside","cs-streetpulse cs-neon",stage);
    card.dataset.quiet="false";card.hidden=true;
    card.setAttribute("aria-label","霓虹不夜街");
    const header=el("header","cs-streetpulse__badge",card);
    const title=el("strong","cs-neon__title",header);
    const hint=el("span","cs-streetpulse__rank",header);
    const line=el("p","cs-neon__line",card);
    line.setAttribute("aria-live","polite");
    const actions=el("div","cs-streetpulse__actions",card);
    const buttons={};
    for(const key of ["E","F","wait"]){
      const b=el("button","cs-neon__key",actions);
      b.type="button";b.dataset.neonAction=key;
      b.setAttribute("aria-keyshortcuts",key==="wait"?"L":key);
      listen(b,"click",()=>act(key));
      buttons[key]=b;
    }
    function write(node,value){if(node.textContent!==value)node.textContent=value;}
    function update(f,enabled,touch){
      const s=f?.nightStreet,p=f?.player;
      if(!enabled||!s||!p){card.hidden=true;return false;}
      const {world:w,marker:q}=s;
      const here=s.at,waiting=s.wait!=null;
      if(!here&&!waiting&&!q){card.hidden=true;return false;}
      card.hidden=false;
      card.dataset.neonSite=here||"approach";
      card.dataset.neonPulse=w.pulse?"on":"off";
      card.dataset.neonCue=w.cue||w.note||"";
      const distance=q?Math.hypot(p.x-q.x,p.z-q.z):0;
      let arrow="";
      if(q&&distance>2){
        const a=Math.atan2(q.x-p.x,p.z-q.z)-p.yaw;
        arrow=["↑","↗","→","↘","↓","↙","←","↖"][((Math.round(4*a/Math.PI)%8)+8)%8];
      }
      const name=s.target===w.event&&root.CityShuttleNightLot.NODES[w.event]?.name;
      const target=arrow?arrow+" "+q.name+" "+Math.ceil(distance)+"m":"";
      write(title,s.title||(w.event&&name?"今夜 · "+name+"在招手":"霓虹不夜街"));
      write(hint,target||String(f.clock?.text||"").slice(0,5));
      const intro=waiting&&s.live?"巨幕找小檀，茶摊听副歌。脚下亮框可以加入。":
        waiting?"白天试音，18:00 开场。可先找小檀，也可等到入夜。":"";
      write(line,s.line||intro);line.hidden=!line.textContent;
      for(const key of Object.keys(buttons)){
        const text=key==="wait"?waiting?s.live?"歇到中午":"候场到21时":"":key==="E"?s.e:s.f;
        const button=buttons[key];
        button.hidden=!text;
        if(text)write(button,(touch?"":(key==="wait"?"L":key)+" ")+text);
      }
      actions.hidden=!s.e&&!s.f&&!waiting;
      return true;
    }
    return Object.freeze({update,dispose:()=>card.remove()});
  }
  root.CityShuttleNightCard=Object.freeze({load,save,mount});
})(window);
