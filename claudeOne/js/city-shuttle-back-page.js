/* 球场晚报 · 比分背面. Walk the contact sheet, then kneel to mark one photo. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.CityShuttleBackPage=api;
})(typeof globalThis==="object"?globalThis:this,function(){
  "use strict";
  const ID="back-page",TITLE="比分背面",KEY="claudeOne:city-shuttle-back-page:v1";
  const names=["","指尖扑救","向看台挥手"],frames=["起跳","指尖扑救","落地","回头","向看台挥手"];
  const colours=["blue","teal","warm"],code=k=>ID+"-"+k;
  const photo=i=>i===1?1:i===4?2:0;
  function read(s){
    const empty={v:1,rev:0,open:false,seen:0,pick:0,latest:0,album:0};
    if(s?.v!==1||typeof s.open!=="boolean")return empty;
    const {rev,open,seen,pick,latest,album}=s;
    if(![rev,seen,pick,latest,album].every(Number.isSafeInteger)||rev<0||rev>1e9||
      seen<0||seen>5||(!open&&seen)||pick<0||pick>2||(pick&&seen!==5)||
      latest<0||latest>2||album<0||album>3||(latest?!(album&latest):album))return empty;
    return {v:1,rev,open,seen,pick,latest,album};
  }
  function load(storage){
    try{return read(JSON.parse((storage||globalThis.localStorage).getItem(KEY)));}
    catch{return read();}
  }
  function save(value,storage){
    try{
      const s=read(value),old=load(storage);
      if(s.rev>old.rev&&(s.album&old.album)===old.album)
        (storage||globalThis.localStorage).setItem(KEY,JSON.stringify(s));
    }catch{/* The current edition stays available in memory. */}
  }
  function create(stop,ledger){
    const s=read(ledger),{x,front}=stop;
    // Keep the reader's slot and the centre of the through path free.
    const desk={x:x+2.14,y:1.71,z:front+1.17},line=stop.z+1.08;
    const panel=i=>({x:x+(i-2)*1.08,y:.37,z:line});
    const paper=()=>s.latest?"上次的「"+names[s.latest]+"」还夹在这儿。":"";
    const next=()=>!s.open?"到比分牌右下角的夹子取底片。":s.pick?"回右边报夹付印「"+names[s.pick]+"」。":
      s.seen<5?"退到地上金框，沿五格底片走到右端。":"蹲在第 2 或第 5 格，按住半秒选片。";
    let hint="",focus=-1,held=0,sound=null,dirty=false;
    const close={id:"close",label:"先离开"},nodes={};
    const action=(k,label,to)=>({id:code(k),label,next:code(to)});
    function page(id,text,choices=[]){
      nodes[code(id)]={get text(){return typeof text==="function"?text():text;},choices:[...choices,close]};
    }
    page("note",()=>paper()+"小满的字条「头版是蓝队的绝杀。爸爸守白队的门，输了。我只想剪下他那一分钟。」",[
      action("take","展开五格连拍","start")]);
    page("start",next);
    page("work",()=>next()+"要收回底片吗？",[action("cancel","收回底片","returned")]);
    page("returned",()=>paper()+"底片放回了原处。");
    page("proof",()=>"选中「"+names[s.pick]+"」。印在晚报背面，给小满留一份？",[
      action("print","印在背面","done"),action("again","重新选片","start"),action("cancel","收回底片","returned")]);
    page("done",()=>s.latest===1?"小满的回信「原来球擦过他的手套，才没进门。我要把这张贴在球鞋盒上。」":
      "小满的回信「看台那么大，爸爸一眼就找到我了。这张留在全家福旁边。」");
    const target={id:code("clip"),kind:"object",speaker:"球场晚报 · 蓝白报夹",objectId:"metro/road-financial-east/press-shelf",
      get entry(){return code(!s.open?"note":s.pick?"proof":"work");},
      get label(){return s.pick?"给小满印一张":"翻开晚报背面的字条";},
      reach:1.39,requiresSight:true,dismissOnLeave:true,locate:ctx=>ctx.vehicle||ctx.carry?null:desk};
    function mark(p,kind,pitch){
      dirty=true;
      sound={id:ID+"-fold",event:++s.rev,kind,oneShot:true,pitch,gain:.57,radius:8,x:p.x,y:p.y,z:p.z};
    }
    function choose(id,key){
      if(id!==target.id||key==="close"||!nodes[target.entry].choices.some(c=>c.id===key))return false;
      if(key===code("take"))s.open=true;
      else if(key===code("again"))s.pick=0;
      else{
        if(key===code("print")){s.latest=s.pick;s.album|=s.pick;}
        s.open=false;s.seen=s.pick=0;
      }
      held=0;hint="";focus=-1;
      mark(desk,key===code("print")?"trail-stamp":"paper-rustle",1);return true;
    }
    function active(p){
      return !!(s.open&&p&&Math.abs(p.x-x)<6&&Math.abs(p.y-.37)<.17&&p.z>front&&p.z<line+4);
    }
    function update(p,dt){
      const before=focus;
      hint="";focus=-1;
      if(!active(p)||p.traversal){held=0;return;}
      if(s.pick){hint=next();held=0;return;}
      const i=Math.round((p.x-x)/1.08)+2;
      if(i>=0&&i<5&&Math.abs(p.x-panel(i).x)<.50&&Math.abs(p.z-line)<.56)focus=i;
      if(before!==focus)held=0;
      if(s.seen<5){
        if(focus===s.seen&&dt>0&&!p.crouched){
          s.seen++;mark(panel(i),"paper-rustle",.85+i*.09);
        }
        if(s.seen<5){
          hint=p.crouched?"站起身展开连拍":(s.seen?frames[s.seen-1]+" · ":"")+"踩亮第 "+(s.seen+1)+" 格金框";
          return;
        }
      }
      if(!photo(focus)){held=0;hint="蹲下选片 · 2 扑救 / 5 挥手";return;}
      const choice=photo(focus);
      held=p.crouched&&p.speed<.35?held+Math.min(.1,Math.max(0,dt)):0;
      hint=names[choice]+" · "+(held?"压印 "+Math.min(100,Math.round(held*200))+"%":"原地蹲下半秒");
      if(held>=.5){
        s.pick=choice;held=0;mark(panel(focus),"trail-stamp",1.13);hint=next();
      }
    }
    function reader(){
      return ["","「翻过来看！他用两根手指把球托出了横梁。」","「原来他在跟女儿挥手。给我两份，我家也有个小门将。」"][s.latest];
    }
    function marker(){
      const p=!s.open||s.pick?{x:desk.x,y:.36,z:front+2.04}:panel(s.seen<5?s.seen:1);
      return {id:ID,kind:"street-life",phase:s.open?"proof":"open",label:"球场晚报 · "+TITLE,
        ...p,range:5,detail:"金融区东大道东侧，蓝白比分牌下。"+paper()+next()};
    }
    function drain(){if(!dirty)return null;dirty=false;return {...s};}
    // Five ink silhouettes. The ball clears the bar after the save.
    // Each pose gives the hip, shoulder, head, glove, boot and ball.
    const poses=[
      [[-.12,-.05],[-.04,.11],[.02,.2],[.21,.17],[-.24,-.23],[.34,.02]],
      [[-.21,-.08],[-.02,.02],[.07,.08],[.24,.14],[-.36,-.18],[.30,.20]],
      [[-.13,-.18],[.06,-.16],[.15,-.09],[.27,-.2],[-.32,-.14],[.36,.27]],
      [[.01,-.13],[.08,.03],[.06,.13],[.23,-.06],[-.14,-.22]],
      [[.02,-.04],[.02,.11],[.02,.21],[.22,.24],[-.08,-.23]]
    ];
    function print(b,id,i,u,y,z,scale){
      const [hip,shoulder,head,glove,boot,ball]=poses[i];
      const ink={solid:false,emission:.25},point=p=>[u+scale*p[0],y+scale*p[1],z];
      const stroke=(key,a,c,w,tint)=>b.beam(id+key,point(a),point(c),scale*w,tint,ink);
      const dot=(key,p,r,tint)=>b.ball(id+key,...point(p),r*scale,r*scale,.018,tint,ink);
      const tint=colours[photo(i)];
      b.part(id+"-paper",u,y,z-.043,.93*scale,.65*scale,.034,"ivory",ink);
      stroke("-pitch",[-.4,-.25],[.4,-.25],.023,tint);
      stroke("-leg",hip,boot,.055,"ink");
      stroke("-back",hip,[boot[0]+.18,-.22],.051,"ink");
      stroke("-shirt",hip,shoulder,.113,tint);
      stroke("-reach",shoulder,glove,.049,tint);
      stroke("-arm",shoulder,[shoulder[0]-.14,shoulder[1]-.06],.048,tint);
      dot("-head",head,.066,"ink");dot("-mitt",glove,.046,"red");
      if(ball)dot("-ball",ball,.04,"ink");
    }
    function draw(b,audio,events,camera,ground){
      events.push(marker());
      const distance=Math.hypot(camera[0]-x,camera[2]-front);
      if(distance>26||Math.abs(camera[1]-.37)>9){sound=null;return;}
      if(sound){audio.unshift(sound);sound=null;}
      b.site(ID,TITLE,x,front,"沿金框走完连拍，蹲下选一格。",()=>{
        const flat={solid:false},lit={solid:false,material:6,emission:.72};
        b.part("clip",2.14,1.69,.68,.45,.33,.09,"ivory",flat);
        b.part("clamp",2.14,1.88,.68,.29,.08,.13,"blue",lit);
        b.part("clip-line",2.14,1.76,.74,.36,.036,.012,"red",flat);
        // The published cut remains on the rack while a new film is out.
        for(const n of [1,2])if(s.album&n){
          const u=n===1?-2.38:-1.77;
          b.part("mount-"+n,u,1.73,.43,.54,.42,.05,s.latest===n?"gold":"ink",flat);
          print(b,"saved-"+n,n===1?1:4,u,1.73,.51,.53);
        }
        if(!s.open)return;
        for(let i=0;i<5;i++){
          const p=panel(i),u=p.x-x,key="film-"+i;
          const marked=s.pick?photo(i)===s.pick:s.seen<5?s.seen===i:!!photo(i);
          const colour=marked?"warm":i<s.seen?"teal":"ink";
          const h=(ground?.(p.x,p.z,.72)??p.y)+.012;
          b.part(key+"-edge",u,h,line-front,1,.013,.92,colour,marked?lit:flat);
          b.part(key+"-mat",u,h+.009,line-front,.82,.008,.74,"ink",flat);
          for(let j=0;j<=i;j++)b.part(key+"-dot-"+j,u+(j-i/2)*.14,h+.018,line-front,.084,.01,.28,
            marked?"warm":"ivory",lit);
          // Hang the strip behind the masthead, above the counter and clear of the reader.
          b.part(key+"-pin",u,3.015,1.02,.065,.50,.06,"silver",flat);
          b.part(key+"-rail",u,2.39,1.02,1.022,.78,.045,focus===i?"white":colour,marked?lit:flat);
          if(i<s.seen)print(b,key,i,u,2.39,1.105,1);
          else b.text(key+"-number",String(i+1),u,2.39,1.07,marked?"ink":"ivory",.3);
        }
      });
    }
    return Object.freeze({mission:{targets:[target],nodes},active,choose,update,drain,draw,reader,
      edition:()=>s.latest,hint:()=>hint});
  }
  return Object.freeze({create,ID,TITLE,load,save});
});
