/* The buttons are the only hit regions. The carriage itself, passengers, light
   signals and quest props are still drawn by the original 3D renderer. */
(function(host){
  "use strict";
  const ink="#0d0d12",yellow="#ffe600",cyan="#00f0ff",pink="#ff1e6e";
  function paint(c,art,theme){
    const w=c.canvas.width,h=c.canvas.height;
    const accent=theme==="gold"?"#dfbd77":theme==="red"?"#ff5444":cyan;
    const strong=theme==="gold"?"#e9d6a5":yellow;
    const box=(x,y,width,height,color)=>{c.fillStyle=color;c.fillRect(x,y,width,height);};
    const line=(x0,y0,x1,y1,color,thick=3)=>{
      c.beginPath();c.strokeStyle=color;c.lineWidth=thick;c.moveTo(x0,y0);c.lineTo(x1,y1);c.stroke();
    };
    const word=(s,x,y,color)=>{
      c.fillStyle=color;c.fillText(s,x,y);
    };
    c.clearRect(0,0,w,h);
    c.textAlign="center";c.textBaseline="middle";
    if(!art)return;
    const fruit=(x,y,on)=>{
      c.beginPath();c.arc(x,y,16,0,Math.PI*2);
      c.fillStyle=on?pink:"#423645";c.fill();
      line(x,y-14,x+11,y-22,on?"#83ffc3":"#454d49",6);
      if(on)box(x-9,y-8,6,6,"#fff6ac");
    };
    if(art.kind==="fruit"){
      const step=w/art.total;
      for(let i=0;i<art.total;i++)fruit((i+.5)*step,40,i<art.left);
    }else if(art.kind==="power"){
      art.units.forEach((level,i)=>{
        const x=i*w/3;
        word(["工棚","暗河","顶楼"][i],x+52,37,level===4?strong:"#e1dfec");
        for(let j=0;j<12;j++){
          const u=x+97+(j%4)*27,v=51-Math.floor(j/4)*22;
          box(u,v,22,17,level>j?j>=4?pink:accent:"#353146");
        }
      });
    }else if(art.kind==="splice"){
      // The top strip is the original shot list; restore the damaged copy below.
      const shot=(i,x,y,color)=>{
        const dot=(u,v,r)=>{
          c.beginPath();c.arc(x+u,y+v,r,0,Math.PI*2);c.strokeStyle=color;c.lineWidth=3;c.stroke();
        };
        if(i===0){
          box(x-15,y-13,15,18,color);box(x-15,y,30,12,color);
          box(x-13,y-9,11,3,ink);
        }else if(i===1){
          for(const u of [-13,13])dot(u,5,7);
          line(x-13,y+5,x-6,y-8,color);
          line(x-6,y-8,x+6,y+4,color);
          line(x+6,y+4,x+11,y-9,color);
          line(x+11,y-9,x+15,y+5,color);
        }else if(i===2){
          c.beginPath();c.ellipse(x,y,19,12,0,Math.PI,Math.PI*2);
          c.fillStyle=color;c.fill();
          line(x,y,x,y+10,color);line(x,y+10,x-7,y+10,color);
        }else{
          box(x-14,y-12,28,20,color);box(x-10,y-9,20,10,ink);
          for(const s of [-1,1])line(x+s*7,y+6,x+s*13,y+13,color);
        }
        word(["袜","车","伞","站"][i],x+47,y+1,color);
      };
      for(let j=0;j<4;j++){
        const x=j*w/4,ok=art.frames[j]===j;
        box(x+3,0,w/4-6,34,"#343140");box(x+3,38,w/4-6,34,ok?"#174d46":"#4d245a");
        shot(j,x+58,16,"#fff4bb");shot(art.frames[j],x+58,54,ok?cyan:"#ffaff4");
      }
    }else if(art.kind==="stills"){
      art.labels.forEach((s,i)=>{
        const x=(i+.5)*w/art.labels.length,lit=i===art.cursor;
        const color=lit?strong:i<art.cursor?accent:"#dbc9e6";
        box(x-63,1,126,70,lit?"#604697":"#262331");
        box(x-6,6,12,11,color);box(x-4,17,8,20,color);
        const reach=s==="平举"?30:s==="侧身"?4:19;
        for(const sign of [-1,1])line(x,21,x+sign*reach,s==="平举"?21:s==="侧身"?35:22+sign*13,color,5);
        word(s,x,56,color);
      });
    }else if(art.kind==="wave"){
      const span=w/5;
      for(let i=0;i<5;i++){
        const x=i*span,base=art.base[i],over=art.overlay[i],total=base+over;
        for(let j=0;j<4;j++){
          const a=j<base,b=3-j<over;
          box(x+5,52-j*16,span-11,13,a&&b?"#ff9c2c":a?pink:b?cyan:"#363242");
        }
        box(x+span/2-34,16,68,41,ink);
        word(base+"+"+over,x+span/2,h/2,total===4?yellow:"#ffffff");
      }
    }else if(art.kind==="chorus"){
      for(let i=0;i<23;i++){
        const half=(.36+.64*Math.abs(Math.sin(i*1.3+art.fraction*4)))*29;
        box(8+i*22,36-half,14,2*half,i/23<art.fraction?strong:accent);
      }
      word("接唱",w-78,h/2,strong);
    }else if(art.kind==="beat"){
      const span=w-145;
      box(6,27,span,19,"#36414c");
      box(6+span*art.start,20,span*(art.end-art.start),33,art.ready?strong:accent);
      box(6+span*art.fraction-7,7,15,58,art.ready?pink:"#fff");
      word(art.ready?"按！":art.label,w-63,h/2,art.ready?strong:accent);
    }else if(art.kind==="tune"||art.kind==="mixer"){
      const count=art.max+1,step=(w-178)/count;
      for(let i=0;i<count;i++){
        const x=8+step*i,l=art.kind==="tune"?26:13+i*9;
        box(x,58-l,step-9,l,(art.kind==="tune"?art.value===i:i<=art.value)?strong:"#39434d");
        if(i===art.target)box(x-1,17,step-7,8,accent);
      }
      word(art.label,w-85,h/2,accent);
    }else if(art.kind==="lights"||art.kind==="pattern"){
      const list=art.labels||art.bits.map(x=>x?"亮":"暗"),slot=w/list.length;
      list.forEach((s,i)=>{
        const x=i*slot+3,active=i===art.cursor||!!art.bits?.[i];
        box(x,6,slot-7,59,active?accent:"#2b2b39");
        word(s,x+(slot-7)/2,h/2,active?ink:"#ffefbe");
      });
    }else if(art.kind==="dark"){
      box(4,29,w*.6,14,"#332630");box(4,29,w*.6*art.remaining/3,14,pink);
      word(art.label,w*.80,h/2,"#ffae78");
    }else if(art.kind==="run"){
      const width=w*.92,lane=width/3;
      for(let i=0;i<=3;i++){
        const x=width/2+(i-1.5)*lane;
        line(width/2+(i-1.5)*lane*.57,1,x,72,"#506071");
      }
      const marker=(n,t,color)=>{
        const x=width/2+(n-2)*lane*(.57+.43*t);
        const y=4+48*t,size=70+40*t;
        box(x-size/2,y,size,8,color);box(x-size/2,y,8,12,color);box(x+size/2-8,y,8,12,color);
      };
      if(art.fruit)fruit(width/2+(art.fruit-2)*lane*.81,30,true);
      if(art.queued!==undefined){
        marker(art.next,0,art.queued===art.next?strong:"#a890bd");
        if(art.queued)box(width/2+(art.queued-2)*lane*.57-14,18,28,8,strong);
      }
      marker(art.target,art.fraction,accent);
      const x=width/2+(art.lane-2)*lane*.97;
      box(x-27,51,54,18,strong);box(x-16,42,32,9,strong);
      box(x-23,67,11,5,pink);box(x+12,67,11,5,pink);
      if(art.shield)word("+"+art.shield,w-28,35,accent);
    }else if(art.kind==="guide"){
      const a=Math.atan2(art.x,-art.z)-art.yaw;
      for(let i=0;i<18;i++)box(i*w/18+4,33,17,5,"#334255");
      c.save();c.translate(w/2,h/2);c.rotate(a);
      c.beginPath();c.moveTo(0,-34);c.lineTo(25,21);c.lineTo(0,12);c.lineTo(-25,21);
      c.closePath();c.fillStyle=strong;c.fill();c.restore();
    }
  }
  function mount({root,stage,canvas,send}){
    const doc=stage.ownerDocument;
    const slot="city-shuttle-night-ticket-v1";
    let raw=null,saved=null,temp=false;
    try{
      raw=host.localStorage.getItem(slot);saved=JSON.parse(raw||"null");
    }catch(_){temp=true;}
    function store(next){
      if(!next||temp||next.revision<=(saved?.revision||0))return;
      // Never replace a newer ticket book written by a different tab.
      try{
        if(host.localStorage.getItem(slot)!==raw){temp=true;return;}
        const out=JSON.stringify(next);
        host.localStorage.setItem(slot,out);raw=out;saved=next;
      }catch(_){temp=true;}
    }
    function el(tag,part,parent){
      const n=doc.createElement(tag);
      n.className="cs-rail-event"+(part?"__"+part:"");parent.append(n);return n;
    }
    const change=(node,t)=>{const s=t||"";if(node.textContent!==s)node.textContent=s;};
    const panel=el("aside","",stage);panel.hidden=true;
    panel.setAttribute("aria-label","地铁奇遇");
    const bar=el("div","bar",panel),tag=el("span","tag",bar),title=el("strong","title",bar),
      meta=el("span","meta",bar),story=el("p","story",panel),prompt=el("p","prompt",panel),
      strip=el("canvas","strip",panel),keys=el("div","keys",panel);
    story.setAttribute("role","status");prompt.setAttribute("aria-live","polite");
    strip.width=666;strip.height=72;strip.setAttribute("aria-hidden","true");
    const ctx=strip.getContext("2d");
    let view=null,disposed=false,wait=false,inputs=[];
    function accepts(n){
      return !!view&&!disposed&&!panel.hidden&&(n===0?!!view.exitLabel:!!view.actionLabels?.[n-1]);
    }
    function act(n){
      if(wait||!accepts(n))return false;
      wait=true;
      send({type:"rail-event",token:view.token,action:n});
      canvas.focus({preventScroll:true});return true;
    }
    for(const i of [1,2,3,0]){
      const button=el("button","key",keys);button.type="button";button.dataset.railAction=String(i);
      button.setAttribute("aria-keyshortcuts",String(i));
      const k=el("kbd","code",button),s=el("span","word",button);
      change(k,String(i));button.hidden=true;
      const click=e=>{e.stopPropagation();act(i);};
      button.addEventListener("click",click);inputs.push({button,s,i,click});
    }
    function handle(e){
      if(e.defaultPrevented||e.metaKey||e.altKey||e.ctrlKey||e.isComposing||
        e.target?.closest?.("input,textarea,select,[contenteditable=true],[role=textbox]"))return;
      const match=/^(?:Digit|Numpad)([0-3])$/.exec(e.code);
      if(!match||!accepts(+match[1]))return;
      e.preventDefault();e.stopPropagation();
      if(!e.repeat)act(+match[1]);
    }
    doc.addEventListener("keydown",handle,true);
    function update(frame,enabled=true){
      if(disposed)return;
      store(frame?.railLedger);
      view=enabled?frame?.railEvent:null;wait=false;
      if(view?.art?.kind==="dark")stage.dataset.railNight=view.reducedMotion?"soft":"dark";
      else if(stage.dataset.railNight)delete stage.dataset.railNight;
      panel.hidden=!view;
      if(!view)return;
      panel.dataset.theme=view.theme||"zine";
      // Older frozen frames use only the skip label. Hide the receipt until
      // the skiff has cleared the top of the screen and returned control.
      const flying=view.phase==="fountain"||view.phase==="sighting"||view.mode==="result"&&view.exitLabel==="跳过";
      panel.dataset.mode=view.mode;panel.dataset.phase=flying?"fountain":view.phase||"";
      bar.hidden=flying;
      panel.dataset.motion=view.reducedMotion?"quiet":"full";
      const number=view.stage?String(view.stage).padStart(2,"0"):"";
      change(tag,view.mode==="invasion"?"侵入":view.mode==="result"?"收据":view.mode==="offer"?"支线":
        view.mode==="preview"?"到站":number||"车厢");
      change(title,view.title);
      change(meta,Number.isFinite(view.seconds)?Math.ceil(view.seconds)+"s":
        (view.count?view.count+" · ":"")+"票根 "+view.stubs);
      change(story,(view.arrival||view.feedback||view.detail||"")+(temp&&view.mode==="result"?"（未写入本机，仅本局）":""));
      story.hidden=flying||!story.textContent;story.dataset.signal=String(!!view.feedback);
      change(prompt,view.prompt);prompt.hidden=!prompt.textContent;
      strip.hidden=!view.art;
      if(ctx&&view.art){
        const face=host.getComputedStyle(panel).fontFamily;
        ctx.font="900 30px "+face;
        paint(ctx,view.art,view.theme);
      }
      for(const {button,s,i} of inputs){
        const label=i===0?view.exitLabel:view.actionLabels?.[i-1];
        button.hidden=!label;change(s,label);
      }
      keys.hidden=!view.exitLabel&&!view.actionLabels?.length;
    }
    function dispose(){
      if(disposed)return;
      disposed=true;view=null;delete stage.dataset.railNight;
      doc.removeEventListener("keydown",handle,true);
      for(const {button,click} of inputs)button.removeEventListener("click",click);
      inputs=[];panel.remove();
    }
    return Object.freeze({update,dispose,ledger:()=>saved});
  }
  host.CityShuttleRailEventUI=Object.freeze({mount});
})(window);
