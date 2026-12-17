/* Game-contained curtain and queue hint for the quay darkroom. */
(function(root){
  "use strict";
  const KEY="pta-port-shift-photo-v1",text=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
  function load(){
    try{const s=root.localStorage.getItem(KEY);return s&&s.length<=4000?JSON.parse(s):null;}catch{return null;}
  }
  function save(ledger){
    try{const s=JSON.stringify(ledger);if(s&&s.length<=4000)root.localStorage.setItem(KEY,s);}catch{}
  }
  function mount({stage,listen,act}){
    const doc=stage.ownerDocument,box=doc.createElement("aside"),frame=doc.createElement("div");
    box.className="cs-shift-photo";frame.className="cs-shift-photo__finder";frame.setAttribute("aria-hidden","true");
    box.innerHTML="<strong></strong><span aria-live=\"polite\"></span><div><button type=\"button\" data-key=\"E\"></button><button type=\"button\" data-key=\"F\"></button></div>";
    box.hidden=true;frame.hidden=true;box.setAttribute("aria-label","东港北岸交班照");
    stage.append(box,frame);
    const title=box.querySelector("strong"),body=box.querySelector("span"),buttons=[...box.querySelectorAll("button")];
    for(const button of buttons){
      listen(button,"pointerdown",event=>event.stopPropagation());
      listen(button,"click",event=>{event.preventDefault();event.stopPropagation();act(button.dataset.key);});
    }
    function update(c,on,touch){
      const visible=!!on&&!!c;
      box.hidden=!visible;frame.hidden=!visible||c.phase!=="framing"||c.at!=="plate";
      if(!visible)return false;
      text(title,c.title);text(body,c.line);
      frame.dataset.ready=c.f?"yes":"no";
      if(c.aim&&Number.isFinite(c.aim.x)&&Number.isFinite(c.aim.y)){
        frame.style.setProperty("--subject-x",Math.round(50+37*Math.max(-1,Math.min(1,c.aim.x)))+"%");
        frame.style.setProperty("--subject-y",Math.round(50-38*Math.max(-1,Math.min(1,c.aim.y)))+"%");
        frame.dataset.subject="yes";
      }else frame.dataset.subject="no";
      for(const button of buttons){
        const key=button.dataset.key,name=key==="E"?c.e:c.f;
        button.hidden=!touch||!name;
        if(name){text(button,key+" · "+name);button.setAttribute("aria-label",name);}
      }
      return true;
    }
    return Object.freeze({update,dispose:()=>{box.remove();frame.remove();}});
  }
  root.CityShuttleShiftPhotoCard=Object.freeze({mount,load,save});
})(typeof window==="object"?window:globalThis);
