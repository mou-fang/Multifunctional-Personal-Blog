/* Small Street-Zine receipt strip. This HUD never owns a balance, a
 * timer, an NPC or a cashout. Touch and keyboard use the same Worker packet. */
(function(root){
  "use strict";
  const KEY="city-shuttle:longlight-mart:v1",codec=()=>root.CityShuttleLonglightMart;
  function load(){
    try{return codec().sanitize(JSON.parse(root.localStorage.getItem(KEY)||"null"));}catch{return null;}
  }
  function save(raw){
    if(!raw||raw.v!==1)return;
    try{
      const ledger=codec().sanitize(raw);
      if((load()?.rev||0)>=ledger.rev)return;
      root.localStorage.setItem(KEY,JSON.stringify(ledger));
    }catch{}
  }
  function mount({stage,listen,act}){
    const d=stage.ownerDocument;
    function el(tag,cls,at){
      const o=d.createElement(tag);o.className=cls;at.appendChild(o);return o;
    }
    const card=el("aside","cs-streetpulse cs-mart",stage);card.hidden=true;card.dataset.quiet="false";
    card.setAttribute("aria-label","长明便利店收银");
    const head=el("header","cs-streetpulse__badge",card);
    const title=el("strong","cs-mart__title",head),stamp=el("span","cs-streetpulse__rank",head);
    const line=el("p","cs-mart__line",card);line.setAttribute("aria-live","polite");
    const info=el("small","cs-mart__info",card);
    const buttons=el("div","cs-streetpulse__actions",card),bind={};
    for(const key of ["E","F"]){
      const b=el("button","cs-mart__key",buttons);b.dataset.martKey=key;b.type="button";
      b.setAttribute("aria-keyshortcuts",key);listen(b,"click",()=>act(key));bind[key]=b;
    }
    const set=(node,text)=>{if(node.textContent!==text)node.textContent=text;};
    function update(f,active,touch){
      const m=f?.mart,p=f?.player;
      if(!m||!p||!active||f.interaction?.dialogue||(!m.active&&!m.e&&!m.f&&m.phase!=="payment")){
        card.hidden=true;return false;
      }
      card.hidden=false;card.dataset.martPhase=m.phase;card.dataset.martPulse=m.pulse;
      set(title,m.customer?m.customer+" · 长明便利":"长明便利");
      set(stamp,m.phase==="result"?"班 "+m.score+"/6 · 最高 "+m.best:
        m.active?(m.done+"/3 张"+(m.remaining!=null?" · "+m.remaining+" 秒":"")):"24h");
      set(line,m.line);
      const q=m.marker,dist=q?Math.hypot(p.x-q.x,p.z-q.z):0;
      let marker="";
      if(q&&dist>1.65){
        const n=((Math.round(4*(Math.atan2(q.x-p.x,p.z-q.z)-p.yaw)/Math.PI)%8)+8)%8;
        marker=["↑","↗","→","↘","↓","↙","←","↖"][n]+" "+q.name+" · "+Math.ceil(dist)+" 米";
      }
      const bag=codec().FOOD[m.item]?.label;
      const labels=[bag?"手上 "+bag:"",marker].filter(Boolean);
      info.hidden=!labels.length;set(info,labels.join(" ／ "));
      for(const key of ["E","F"]){
        const word=key==="E"?m.e:m.f,button=bind[key];
        button.hidden=!word;if(word)set(button,(touch?"":key+"  ")+word);
      }
      buttons.hidden=!m.e&&!m.f;
      return true;
    }
    return Object.freeze({update,dispose:()=>card.remove()});
  }
  root.CityShuttleLonglightMartCard=Object.freeze({load,save,mount});
})(window);
