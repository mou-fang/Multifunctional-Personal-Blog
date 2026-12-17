/* A small in-frame board. A familiar plate is still read from its physical island. */
(function(root){
  "use strict";
  const KEY="pta-port-shift-parking-v1";
  function load(){
    try{const saved=root.localStorage.getItem(KEY);return saved&&saved.length<=200?JSON.parse(saved):null;}catch{return null;}
  }
  function save(ledger){
    try{const saved=JSON.stringify(ledger);if(saved&&saved.length<=200)root.localStorage.setItem(KEY,saved);}catch{}
  }
  function mount({stage,listen,act}){
    const box=stage.ownerDocument.createElement("aside");
    box.className="cs-shift-parking";box.hidden=true;box.setAttribute("aria-label","东港临停交班");
    box.innerHTML='<strong></strong><span aria-live="polite"></span><div class="cs-shift-parking__actions"><button type="button" data-key="E"></button><button type="button" data-key="F"></button></div>';
    const title=box.querySelector("strong"),line=box.querySelector("span"),buttons=[...box.querySelectorAll("button")];
    for(const button of buttons){
      listen(button,"pointerdown",event=>event.stopPropagation());
      listen(button,"click",event=>{event.preventDefault();event.stopPropagation();act(button.dataset.key);});
    }
    stage.append(box);
    const text=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
    function update(c,on,touch){
      const visible=!!on&&!!c;
      box.hidden=!visible;
      if(!visible)return false;
      box.dataset.phase=c.phase;box.dataset.weather=c.weather;
      text(title,c.title);text(line,c.line);
      for(const button of buttons){
        const key=button.dataset.key,label=key==="E"?c.e:c.f;
        button.hidden=!touch||!label;
        if(label){text(button,key+" · "+label);if(button.getAttribute("aria-label")!==label)button.setAttribute("aria-label",label);}
      }
      return true;
    }
    return Object.freeze({update,dispose:()=>box.remove()});
  }
  root.CityShuttleShiftParkingCard=Object.freeze({mount,load,save});
})(typeof window==="object"?window:globalThis);
