/* A small optional wind and brush legend, mounted fully inside the game viewport. */
(function(root){
  "use strict";
  const KEY="city-shuttle:oldtown-paper-dragon:v1",codec=()=>root.CityShuttlePaperDragon;
  function load(){
    try{return codec().clean(JSON.parse(root.localStorage.getItem(KEY)||"null"));}catch{return null;}
  }
  function save(raw){
    if(raw?.v!==1)return;
    try{
      const next=codec().clean(raw);
      if(next.kind&&next.rev>(load()?.rev??0))root.localStorage.setItem(KEY,JSON.stringify(next));
    }catch{}
  }
  function mount({stage,listen,act}){
    const d=stage.ownerDocument,make=(tag,cls,parent)=>{
      const el=d.createElement(tag);el.className=cls;parent.append(el);return el;
    };
    const card=make("aside","cs-streetpulse cs-paper-dragon",stage);
    card.hidden=true;card.setAttribute("aria-label","清洁车追纸龙");
    const header=make("header","cs-streetpulse__badge",card),title=make("span","cs-streetpulse__rank",header),
      marker=make("span","cs-paper__status",header),line=make("p","cs-streetpulse__line",card),
      bars=make("div","cs-paper__passes",card),marks=[],actions=make("div","cs-streetpulse__actions",card),buttons={};
    line.setAttribute("aria-live","polite");
    bars.setAttribute("role","meter");bars.setAttribute("aria-label","已经扫入的纸段");
    bars.setAttribute("aria-valuemin","0");bars.setAttribute("aria-valuemax","3");
    for(let i=0;i<3;i++){const el=make("i","cs-paper__segment",bars);el.setAttribute("aria-hidden","true");marks.push(el);}
    for(const key of ["E","F"]){
      const b=make("button","cs-paper__action",actions);
      b.type="button";b.dataset.paperKey=key;b.setAttribute("aria-keyshortcuts",key);
      listen(b,"click",e=>{e.stopPropagation();act(key);});buttons[key]=b;
    }
    let previous="";
    function update(q,allowed,touch){
      if(!allowed||!q){card.hidden=true;previous="";return false;}
      const m=q.meter,stamp=[q.phase,q.title,q.line,q.e,q.f,q.angle,q.wind,q.armed,q.wet,m?.done,m?.brush,m?.blocked,touch].join("|");
      if(stamp===previous)return true;
      previous=stamp;card.hidden=false;card.dataset.paperPhase=q.phase;card.dataset.paperWet=String(q.wet);
      title.textContent=q.title;line.textContent=q.line;
      bars.hidden=!m;
      if(m){
        bars.setAttribute("aria-valuenow",String(m.done));
        for(let i=0;i<marks.length;i++)marks[i].dataset.swept=String(i<m.done);
        marker.textContent=m.blocked?"让行":m.done+"/"+m.total+" · "+(m.brush>0?"左刷":"右刷");
      }else marker.textContent=["watch","wind","loop"].includes(q.phase)?(q.angle<0?"朝北白线":"朝南红线"):"";
      marker.hidden=!marker.textContent;
      for(const [k,label] of [["E",q.e],["F",q.f]]){
        const b=buttons[k];b.hidden=!label;
        if(label){b.textContent=touch?label:k+" · "+label;b.setAttribute("aria-label",label);}
      }
      return true;
    }
    return Object.freeze({update,dispose:()=>card.remove()});
  }
  root.CityShuttlePaperCard=Object.freeze({load,save,mount});
})(window);
