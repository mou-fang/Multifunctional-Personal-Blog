/* Pointer controls for the real city Worker, independent of the debug trailer. */
(function(host){
  "use strict";
  const directions=[["KeyW","↑","向前"],["KeyA","←","向左"],["KeyS","↓","向后"],["KeyD","→","向右"]];
  const actions=[["ShiftLeft","快跑","按住快跑"],["Space","越过","翻越低障碍"],["KeyC","蹲伏","按住蹲伏"],
    ["interact","互动","与附近物件互动"],["talk","交谈","与面前的居民交谈"],["map","地图","打开城市地图"]];
  const vehicleActions=[["Space","制动","制动、悬停或减速"],["KeyQ","操控","车门、进站或靠泊辅助"],["KeyR","增高","抬升或出站辅助"],
    ["KeyC","降低","下降或进近辅助"],["interact","下车","靠稳后退出载具"],["map","地图","打开城市地图"]];
  function mount({root,stage,canvas,available,key,tap,look,canInteract,canTalk,interactionLabel,rail,groundCart,quay}){
    const fine = host.matchMedia("(pointer: coarse)");
    const narrow = host.matchMedia("(max-width: 599px)");
    const off = new AbortController();
    let drag=null;
    const pointers=new Map(), doc=root.ownerDocument;
    const bar=doc.createElement("section");
    bar.className="cs-touch";bar.hidden=true;bar.setAttribute("aria-label","触屏操作");
    const group=(rows,name)=>{
      const panel=doc.createElement("div");panel.className="cs-touch__"+name;
      for(const [code,label,acc] of rows){
        const button=doc.createElement("button");
        button.type="button";button.textContent=label;button.dataset.legend=label;button.setAttribute("aria-label",acc);button.dataset.touchKey=code;
        panel.append(button);
      }
      bar.append(panel);return panel;
    };
    group(directions,"move");
    const streetActions=group(actions,"actions"),travelActions=group(vehicleActions,"vehicle");
    const crane=group([["quay-confirm","校位","校位"],["quay-slow","慢档","切换档位"],
      ["quay-leave","离开","离开操作亭"]],"actions");
    crane.hidden=true;
    const confirm=crane.querySelector('[data-touch-key="quay-confirm"]'),gear=crane.querySelector('[data-touch-key="quay-slow"]');
    const next=travelActions.querySelector('[data-touch-key="KeyQ"]');
    const details=streetActions.querySelector('[data-touch-key="interact"]');
    const leave=travelActions.querySelector('[data-touch-key="interact"]');
    const greet=streetActions.querySelector('[data-touch-key="talk"]');
    stage.append(bar);
    const listen=(target,type,fn)=>target.addEventListener(type,fn,{signal:off.signal});
    const release=id=>{
      if(drag?.id===id)drag=null;
      if(!pointers.has(id))return;
      const [code,button]=pointers.get(id);pointers.delete(id);
      if(!Array.from(pointers.values()).some(([other])=>other===code)){
        button.removeAttribute("data-held");key(code,false);
      }
    };
    const clear=()=>{for(const id of pointers.keys())release(id);drag=null;};
    const enabled=()=>fine.matches||narrow.matches;
    const update=()=>{
      const mode=enabled(),state=mode&&available(),visible=Boolean(state),street=state==="street",inVehicle=state==="vehicle";
      if(root.dataset.touch!==String(mode))root.dataset.touch=String(mode);
      if(bar.hidden===visible)bar.hidden=!visible;
      const cue=street&&quay?.(),playing=!!cue?.active;
      if(crane.hidden===playing)crane.hidden=!playing;
      if(streetActions.hidden===(street&&!playing))streetActions.hidden=!street||playing;
      if(playing){
        for(const [btn,text,verb] of [[confirm,cue.e,"稍候"],[gear,cue.c,"换档"]]){
          const label=text||verb;
          btn.disabled=!text;
          if(btn.textContent!==label){
            btn.dataset.legend=btn.textContent=label;
            btn.setAttribute("aria-label",label);
          }
        }
      }
      if(travelActions.hidden===inVehicle)travelActions.hidden=!inVehicle;
      if(street){
        details.disabled=!canInteract();greet.disabled=!canTalk();
        const caption=cue?.e&&!playing?(cue.e==="再来一轮"?"重玩":cue.e):"互动";
        if(details.textContent!==caption)details.dataset.legend=details.textContent=caption;
      }
      if(inVehicle){
        leave.disabled=!canInteract();
        const route=rail?.();
        if(next.dataset.touchKey!==(route?"skip":"KeyQ")){
          next.dataset.touchKey=route?"skip":"KeyQ";next.dataset.legend=next.textContent=route?"快进":"操控";
          next.setAttribute("aria-label",route?"快进到下一站":"车门、进站或靠泊辅助");
        }
        const trolley=!!groundCart?.();
        for(const unused of travelActions.querySelectorAll('[data-touch-key="KeyR"],[data-touch-key="KeyC"]'))unused.hidden=trolley;
        next.hidden=trolley;next.disabled=trolley||!!route&&!route.ready;
        const name=route?route.label:"下车";
        if(leave.textContent!==name)leave.dataset.legend=leave.textContent=name;
      }
      if(street||inVehicle){
        const button=street?details:leave;
        const label=interactionLabel?.()||(street?"与附近物件互动":"靠稳后退出载具");
        if(button.title!==label)button.title=label;
        if(button.getAttribute("aria-label")!==label)button.setAttribute("aria-label",label);
      }
      if(!visible)clear();
      for(const [id,[,button]] of pointers)if(button.hidden||button.parentElement.hidden)release(id);
    };
    listen(bar,"pointerdown",e=>{
      const button=e.target.closest?.("button[data-touch-key]");
      if(!button||button.disabled||!enabled()||!available()||e.button!==0)return;
      e.preventDefault();const code=button.dataset.touchKey;
      if(!code.startsWith("Key")&&!["ShiftLeft","Space"].includes(code)){tap(code);return;}
      button.setPointerCapture?.(e.pointerId);pointers.set(e.pointerId,[code,button]);
      button.setAttribute("data-held","");key(code,true);
    });
    listen(bar,"click",e=>{
      if(e.detail!==0||!available())return;
      const code=e.target.closest?.("button[data-touch-key]")?.dataset.touchKey;
      if(!code)return;
      if(code.startsWith("Key")||["ShiftLeft","Space"].includes(code)){key(code,true);key(code,false);}
      else tap(code);
    });
    for(const name of ["pointerup","pointercancel","lostpointercapture"])listen(bar,name,e=>release(e.pointerId));
    listen(canvas,"pointerdown",e=>{
      if(e.pointerType==="mouse"||!enabled()||!available()||drag)return;
      drag={id:e.pointerId,x:e.clientX,y:e.clientY};canvas.setPointerCapture?.(e.pointerId);
    });
    listen(canvas,"pointermove",e=>{
      if(!drag||drag.id!==e.pointerId||!available())return;
      look(e.clientX-drag.x,e.clientY-drag.y);drag.x=e.clientX;drag.y=e.clientY;
    });
    for(const name of ["pointerup","pointercancel","lostpointercapture"])listen(canvas,name,e=>release(e.pointerId));
    for(const m of [fine,narrow])listen(m,"change",update);
    listen(host,"blur",clear);update();
    return {update,enabled,dispose(){clear();off.abort();bar.remove();delete root.dataset.touch;}};
  }
  host.CityShuttleTouch=Object.freeze({mount});
})(window);
