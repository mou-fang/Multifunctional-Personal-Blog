/* The barber's prompt exists only inside the game view and uses the native world action token. */
(function(root){
  "use strict";
  const KEY="city-shuttle:shiqu-barber:v1",codec=()=>root.CityShuttleBarber;
  function load(){
    try{return codec().clean(JSON.parse(root.localStorage.getItem(KEY)||"null"));}catch{return null;}
  }
  function save(raw){
    if(raw?.v!==1)return;
    try{
      const next=codec().clean(raw);
      if((load()?.rev??0)<next.rev)root.localStorage.setItem(KEY,JSON.stringify(next));
    }catch{}
  }
  function mount({stage,listen,act}){
    const d=stage.ownerDocument;
    function make(tag,cls,parent,copy){
      const el=d.createElement(tag);el.className=cls;if(copy)el.textContent=copy;parent.append(el);return el;
    }
    const card=make("aside","cs-streetpulse cs-barber",stage);
    card.hidden=true;card.setAttribute("aria-label","石渠坊理发店");
    const title=make("span","cs-streetpulse__rank",card),line=make("p","cs-streetpulse__line",card),
      choice=make("span","cs-barber__choice",card),actions=make("div","cs-streetpulse__actions",card),buttons={};
    for(const [key,k] of [["E","E"],["F","F"],["photo","L"]]){
      const button=make("button","cs-barber__action",actions);
      button.type="button";button.dataset.barberKey=key;button.setAttribute("aria-keyshortcuts",k);buttons[key]=button;
      listen(button,"click",event=>{event.stopPropagation();act(key);});
    }
    let previous="";
    function update(frame,allowed,touch){
      const cue=frame?.barber;
      if(!allowed||!cue){card.hidden=true;previous="";return false;}
      const mark=[cue.phase,cue.title,cue.line,cue.choice,cue.mark,cue.e,cue.f,cue.photo,touch].join("|");
      if(previous===mark)return true;
      previous=mark;card.hidden=false;card.dataset.barberPhase=cue.phase;
      title.textContent=cue.title;line.textContent=cue.line;
      choice.textContent=(cue.choice||"")+(cue.mark?" · "+cue.mark:"");choice.hidden=!cue.choice;
      for(const [key,label] of [["E",cue.e],["F",cue.f],["photo",cue.photo?"冲印试镜照":null]]){
        const button=buttons[key];button.hidden=!label;
        if(label){
          button.textContent=touch?label:(key==="photo"?"L":key)+" · "+label;
          button.setAttribute("aria-label",label);
        }
      }
      return true;
    }
    return Object.freeze({update,dispose:()=>card.remove()});
  }
  root.CityShuttleBarberCard=Object.freeze({mount,load,save});
})(window);
