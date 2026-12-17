/* Local scores only. The touch buttons send the same typed, single-use
 * Worker intents as the keyboard; neither button can submit a score. */
(function(root){
  "use strict";
  const KEY="city-shuttle:toxic-fishing:v1";
  function load(){
    try{return JSON.parse(root.localStorage.getItem(KEY)||"null");}catch{return null;}
  }
  function save(ledger){
    if(!ledger||ledger.v!==1)return;
    try{
      const clean=root.CityShuttleToxicFishing.sanitize(ledger);
      const previous=root.CityShuttleToxicFishing.sanitize(load());
      if(previous.revision>=clean.revision)return;
      root.localStorage.setItem(KEY,JSON.stringify(clean));
    }catch{}
  }
  function mount({stage,listen,act}){
    const d=stage.ownerDocument;
    const card=d.createElement("aside");card.className="cs-streetpulse cs-fishing";card.hidden=true;
    card.dataset.quiet="false";card.setAttribute("aria-label","毒液港荧光钓赛");
    function el(tag,name,parent){
      const n=d.createElement(tag);n.className=name;parent.appendChild(n);return n;
    }
    const header=el("header","cs-streetpulse__badge",card);
    const title=el("strong","cs-fishing__title",header);
    const tally=el("span","cs-streetpulse__rank",header);
    const line=el("p","cs-fishing__line",card);
    line.setAttribute("aria-live","polite");
    const book=el("small","cs-fishing__book",card);book.hidden=true;
    const band=el("div","cs-fishing__band",card);
    const legend=el("span","cs-fishing__legend",band);
    const meter=el("meter","cs-fishing__tension",band);meter.min=0;meter.max=1;
    meter.low=.21;meter.high=.67;meter.optimum=.43;meter.setAttribute("aria-label","鱼线张力");
    const buttons={},actions=el("div","cs-streetpulse__actions",card);
    for(const key of ["E","F"]){
      const b=el("button","cs-fishing__key",actions);
      b.type="button";b.dataset.fishKey=key;b.setAttribute("aria-keyshortcuts",key);
      listen(b,"click",()=>act(key));buttons[key]=b;
    }
    stage.appendChild(card);
    const text=(n,s)=>{if(n.textContent!==s)n.textContent=s;};
    function update(f,enabled,touch){
      const v=f?.fishing,p=f?.player;
      // Looking around the harbour stays an ordinary HUD. The hint only
      // occupies the interaction slot once a usable point or round is active.
      if(!v||!p||!enabled||f.interaction?.dialogue||(!v.active&&!v.e&&!v.f)){
        card.hidden=true;return false;
      }
      card.hidden=false;card.dataset.fishPhase=v.phase;card.dataset.fishCue=v.pulse;
      const target=v.marker,d=target?Math.hypot(p.x-target.x,p.z-target.z):0;
      const arrow=target&&d>2?["↑","↗","→","↘","↓","↙","←","↖"]
        [((Math.round(4*(Math.atan2(target.x-p.x,p.z-target.z)-p.yaw)/Math.PI)%8)+8)%8]:"";
      text(title,v.zone.startsWith("毒液港")||!v.zone?"毒液港 · 荧光钓赛":v.zone);
      const result=v.phase==="result";
      text(tally,(v.badge?"★ ":"")+(result?"本轮 "+v.score+" · 纪录 "+v.best+" · 吊机 7":
        v.active?v.attempt+"/3 投 · "+v.score+" 分":"纪录 "+v.best+" · 吊机 7"));
      text(line,v.line);
      book.hidden=!v.help&&v.phase!=="result"&&!arrow;
      const scores=Object.entries(v.fish).filter(([,n])=>n>0).map(([id,n])=>root.CityShuttleToxicFishing.SPECIES[id].name+"×"+n);
      const guide=arrow+" "+(target?.id==="toxic-fishing-desk"?"小满的桌":target?.name||"")+" · "+Math.ceil(d)+"m";
      text(book,v.help||v.phase==="result"?(scores.length?"图鉴 "+scores.join(" / "):"还没记过鱼，第一次来可试泡沫线。"):guide);
      band.hidden=v.tension===null;
      if(v.tension!==null){
        meter.value=v.tension;
        text(legend,"线 "+(v.tension>.68?"偏紧":v.tension<.22?"偏松":"有余量"));
      }
      for(const key of Object.keys(buttons)){
        const b=buttons[key],label=key==="E"?v.e:v.f;
        b.hidden=!label;
        if(label)text(b,(touch?"":key+"  ")+label);
      }
      actions.hidden=!v.e&&!v.f;
      return true;
    }
    return Object.freeze({update,dispose:()=>card.remove()});
  }
  root.CityShuttleToxicFishingCard=Object.freeze({load,save,mount});
})(window);
