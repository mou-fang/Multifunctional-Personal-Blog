/* An optional reading strip on the game HUD, never a new desktop or game-side controller. */
(function(root){
  "use strict";
  const KEY="city-shuttle:flower-vending-13:v1",codec=()=>root.CityShuttleVending;
  function load(){
    try{return codec().clean(JSON.parse(root.localStorage.getItem(KEY)||"null"));}catch{return null;}
  }
  function save(raw){
    if(raw?.v!==1)return;
    try{
      const next=codec().clean(raw);
      if(next.kind&&next.rev>(load()?.rev??0))
        root.localStorage.setItem(KEY,JSON.stringify(next));
    }catch{}
  }
  function mount({stage,listen,act}){
    const d=stage.ownerDocument;
    function make(tag,cls,parent){
      const el=d.createElement(tag);el.className=cls;parent.append(el);return el;
    }
    const card=make("aside","cs-streetpulse cs-vending",stage);
    card.hidden=true;card.setAttribute("aria-label","第十三只空罐");
    const badge=make("header","cs-streetpulse__badge",card),title=make("span","cs-streetpulse__rank",badge),
      meter=make("span","cs-vending__meter",badge),line=make("p","cs-streetpulse__line",card),
      actions=make("div","cs-streetpulse__actions",card),buttons={};
    line.setAttribute("aria-live","polite");
    for(const key of ["E","F"]){
      const button=make("button","cs-vending__action",actions);
      button.type="button";button.dataset.vendingKey=key;button.setAttribute("aria-keyshortcuts",key);buttons[key]=button;
      listen(button,"click",event=>{event.stopPropagation();act(key);});
    }
    let previous="";
    function update(cue,allowed,touch){
      if(!allowed||!cue){card.hidden=true;previous="";return false;}
      const mark=[cue.phase,cue.title,cue.line,cue.held,cue.progress,cue.e,cue.f,cue.wet,touch].join("|");
      if(previous===mark)return true;
      previous=mark;card.hidden=false;card.dataset.vendingPhase=cue.phase;
      card.dataset.wet=String(!!cue.wet);title.textContent=cue.title;
      line.textContent=cue.line;
      meter.textContent=cue.progress||((cue.held||0)>0?cue.held+"/2":"");
      meter.hidden=!meter.textContent;
      for(const [key,label] of [["E",cue.e],["F",cue.f]]){
        const button=buttons[key];button.hidden=!label;
        if(label){
          button.textContent=touch?label:key+" · "+label;
          button.setAttribute("aria-label",label);
        }
      }
      return true;
    }
    return Object.freeze({update,dispose:()=>card.remove()});
  }
  root.CityShuttleVendingCard=Object.freeze({mount,load,save});
})(window);
