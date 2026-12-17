/* Compact, optional practice cue inside the game canvas viewport. */
(function(root){
  "use strict";
  const KEY="city-shuttle:shallow-moon-caddie:v1",codec=()=>root.CityShuttleMoonCaddie;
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
    const d=stage.ownerDocument;
    const make=(tag,cls,parent)=>{
      const e=d.createElement(tag);e.className=cls;parent.append(e);return e;
    };
    const card=make("aside","cs-streetpulse cs-moon-caddie",stage);
    card.hidden=true;card.setAttribute("aria-label","球童追月");
    const badge=make("header","cs-streetpulse__badge",card),title=make("span","cs-streetpulse__rank",badge),
      num=make("span","cs-moon__percent",badge),line=make("p","cs-streetpulse__line",card),
      meter=make("div","cs-moon__measure",card),band=make("b","cs-moon__zone",meter),
      needle=make("i","cs-moon__needle",meter),actions=make("div","cs-streetpulse__actions",card),buttons={};
    band.setAttribute("aria-hidden","true");needle.setAttribute("aria-hidden","true");
    meter.setAttribute("role","meter");meter.setAttribute("aria-label","挥杆力度");
    meter.setAttribute("aria-valuemin","0");meter.setAttribute("aria-valuemax","100");
    line.setAttribute("aria-live","polite");
    for(const key of ["E","F"]){
      const button=make("button","cs-moon__action",actions);
      button.type="button";button.dataset.moonKey=key;
      button.setAttribute("aria-keyshortcuts",key);
      listen(button,"click",event=>{event.stopPropagation();act(key);});
      buttons[key]=button;
    }
    let previous="",last=-1;
    function update(q,allowed,touch){
      if(!allowed||!q){card.hidden=true;previous="";last=-1;return false;}
      const mark=[q.phase,q.title,q.line,q.at,q.e,q.f,q.meter?.style,q.meter?.range?.join(";"),touch].join("|");
      if(previous!==mark){
        previous=mark;card.hidden=false;card.dataset.moonPhase=q.phase;
        title.textContent=q.meter?.style?q.title+" · "+q.meter.style:q.title;
        line.textContent=q.line;meter.hidden=num.hidden=!q.meter;last=-1;
        if(q.meter){
          meter.style.setProperty("--moon-lo",q.meter.range[0]*100+"%");
          meter.style.setProperty("--moon-hi",(q.meter.range[1]-q.meter.range[0])*100+"%");
        }
        for(const [k,label] of [["E",q.e],["F",q.f]]){
          const b=buttons[k];b.hidden=!label;
          if(label){b.textContent=touch?label:k+" · "+label;b.setAttribute("aria-label",label);}
        }
      }
      if(q.meter){
        const percent=Math.round(q.meter.power*100);
        if(percent!==last){
          last=percent;num.textContent=percent+"%";
          meter.setAttribute("aria-valuenow",String(percent));
          meter.style.setProperty("--moon-position",q.meter.power*100+"%");
        }
        meter.dataset.ready=String(q.meter.green);
      }
      return true;
    }
    return Object.freeze({update,dispose:()=>card.remove()});
  }
  root.CityShuttleMoonCard=Object.freeze({load,save,mount});
})(window);
