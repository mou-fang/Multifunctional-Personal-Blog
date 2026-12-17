/* The optional noodle-shop card never leaves the game stage. */
(function(root){
  "use strict";
  const KEY="city-shuttle:oldtown-sign-mixup:v1",game=()=>root.CityShuttleSignMixup;
  function load(){try{return game().clean(JSON.parse(root.localStorage.getItem(KEY)||"null"));}catch{return null;}}
  function save(raw){
    if(raw?.v!==1)return;
    try{
      const next=game().clean(raw);
      if(next.kind&&next.rev>(load()?.rev??0))root.localStorage.setItem(KEY,JSON.stringify(next));
    }catch{}
  }
  function mount({stage,listen,act}){
    const d=stage.ownerDocument;
    const make=(tag,cls,parent)=>{const el=d.createElement(tag);el.className=cls;parent.append(el);return el;};
    const card=make("aside","cs-streetpulse cs-sign-mixup",stage);
    card.hidden=true;card.setAttribute("aria-label","招牌误会");
    const head=make("header","cs-streetpulse__badge",card),label=make("span","cs-streetpulse__rank",head),
      plate=make("span","cs-sign-mixup__plate",head),copy=make("p","cs-streetpulse__line",card),
      actions=make("div","cs-streetpulse__actions",card),keys={};
    copy.setAttribute("aria-live","polite");
    for(const k of ["E","F"]){
      const b=make("button","cs-sign-mixup__key",actions);
      b.type="button";b.dataset.signMixupKey=k;b.setAttribute("aria-keyshortcuts",k);
      listen(b,"click",e=>{e.stopPropagation();act(k);});keys[k]=b;
    }
    let prior="";
    function update(v,enabled,touch){
      if(!enabled||!v){card.hidden=true;prior="";return false;}
      const state=[v.phase,v.title,v.line,v.e,v.f,v.posted,v.chosen,v.angle,v.turning,v.meal,v.listening,touch].join("|");
      if(prior===state)return true;
      prior=state;card.hidden=false;card.dataset.signMixupPhase=v.phase;
      card.dataset.signMixupDish=v.posted||v.chosen||"none";
      label.textContent=v.title;copy.textContent=v.line;
      const menu=game().MENU;
      plate.textContent=v.chosen?(v.turning?"正在翻面":v.angle>1?"字片背面":menu[v.chosen].glyph+" 字朝外"):
        v.posted?(v.listening?"点单 · ":"今日 · ")+menu[v.posted].sign:"";
      plate.hidden=!plate.textContent;
      for(const [k,item] of [["E",v.e],["F",v.f]]){
        const b=keys[k];b.hidden=!item;
        if(item){b.textContent=touch?item:k+" · "+item;b.setAttribute("aria-label",item);}
      }
      return true;
    }
    return Object.freeze({update,dispose:()=>card.remove()});
  }
  root.CityShuttleSignMixupCard=Object.freeze({load,save,mount});
})(window);
