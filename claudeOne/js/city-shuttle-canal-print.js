/* A contact print for the canal boat. The awning's actual shadow closes
 * the exposure. Only a developed sheet can be posted at the other desk. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.CityShuttleCanalPrint=api;
})(typeof globalThis==="object"?globalThis:this,function(){
  "use strict";
  const ID="canal-letter",TITLE="桥下少了一条船",KEY="claudeOne:city-shuttle-canal-letter:v1";
  const code=k=>ID+"-"+k;
  const titles=["","晨渡","夜航"],tints=["ivory","gold","warm"];
  function read(v){
    const empty={v:1,rev:0,boat:0,ready:false,wet:false,latest:0,album:0,rainMarks:0};
    if(v?.v!==1||typeof v.ready!=="boolean"||typeof v.wet!=="boolean")return empty;
    const {rev,boat,ready,wet,latest,album,rainMarks=0}=v;
    if(![rev,boat,latest,album,rainMarks].every(Number.isSafeInteger)||rev<0||rev>1e9||boat<0||boat>2||
      ready&&!boat||wet&&!ready||latest<0||latest>2||album<0||album>3||rainMarks<0||rainMarks>3||
      (rainMarks&album)!==rainMarks||(latest?!(album&latest):album))return empty;
    return {v:1,rev,boat,ready,wet,latest,album,rainMarks};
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
    }catch{/* A private session can finish both cards without storage. */}
  }
  function create(stops,value){
    const s=read(value),[shed,post]=stops;
    const desks=stops.map(({x,front})=>({x:x+1.94,z:front+1.08,y:1.72}));
    const arch={x:desks[0].x,y:.4,z:shed.front+5.06};
    const close={id:"close",label:"先离开"},nodes={};
    const btn=(k,label,to)=>({id:code(k),label,next:code(to)});
    let dirty=false,sound=null,hint="",light=0,ruined=false,drops=false;
    const memory=()=>s.latest?"上回寄出的《"+titles[s.latest]+"》收在左柜里了。":"";
    const next=()=>s.ready?"沿西侧步道往南，到运河邮局右柜盖章。":
      "面向右柜退到棚外蓝框。四格亮起就往前走，趁白边还亮，回棚下定影。";
    const proof=()=>s.boat?"《"+titles[s.boat]+"》"+(s.wet?"留着雨点。":"已经晒好了。"):"";
    function page(id,text,choices=[]){
      nodes[code(id)]={get text(){return typeof text==="function"?text():text;},choices:[...choices,close]};
    }
    page("note",()=>memory()+"小满外婆的船退休了。旧照片只照到桥，她想把船补回去。你记得船上放着什么？",[
      btn("am","一筐早市的橘子","rules"),btn("pm","一盏接人回家的灯","rules")]);
    page("rules",next);
    page("working",next,[btn("giveback","归还底片","back")]);
    page("back","底片收好了。左柜里寄过的照片照旧留着。");
    page("ready",()=>proof()+next(),[btn("giveback","退回这张蓝晒","back")]);
    page("wait",()=>s.boat?"先回北边的工棚晒好底片。":memory()+"工棚在北边，蓝招牌下的右柜。那里还留着两张船影。");
    page("send",()=>proof()+"船尾空着，刚好落一枚运河邮戳。寄给外婆吗？",[btn("post","压下船尾邮戳","answer")]);
    page("answer",()=>s.latest===1?"外婆捎话「小满一看到橘子就笑了。那年她数来数去，总说船上少了一个。」":
      "外婆捎话「原来我在船头点灯的时候，你们站在桥上也能看见。」");
    const targets=stops.map(({id},i)=>({
      id:code(i?"mail":"shed"),kind:"object",objectId:"metro/road-cultural-west/"+id+"-bench",
      speaker:i?"运河邮局 · 代寄簿":"蓝晒工棚 · 旧底片",
      get entry(){return code(i?s.ready?"send":"wait":!s.boat?"note":s.ready?"ready":"working");},
      get label(){return i?s.ready?"给蓝晒盖船尾章":"翻看运河代寄簿":!s.boat?"看看失踪的船影":s.ready?"底片已定影 · 往南到邮局":"退到棚外蓝框 · 互动可还片";},
      dismissOnLeave:true,reach:1.58,requiresSight:true,locate:ctx=>ctx.vehicle||ctx.carry?null:desks[i]
    }));
    function mark(p,kind,pitch){
      dirty=true;
      sound={id:code("sound"),event:++s.rev,kind,oneShot:true,pitch,gain:.61,radius:9,x:p.x,y:p.y,z:p.z};
    }
    function reset(){light=0;ruined=false;drops=false;hint="";}
    function choose(target,key){
      const i=targets.findIndex(t=>t.id===target);
      if(i<0||key==="close"||!nodes[targets[i].entry].choices.some(c=>c.id===key))return false;
      if(key===code("am")||key===code("pm"))s.boat=key===code("am")?1:2;
      else{
        if(key===code("post")){
          s.latest=s.boat;s.album|=s.boat;
          // Each clip holds the last mailed print of that design.
          s.rainMarks=s.wet?s.rainMarks|s.boat:s.rainMarks&~s.boat;
        }
        s.boat=0;s.wet=s.ready=false;
      }
      reset();mark(desks[i],i?"trail-stamp":"paper-rustle",i?1.25:.94);return true;
    }
    function active(p){
      return !!(s.boat&&p&&!p.traversal&&Math.abs(p.y-.4)<.18&&
        stops.some(q=>Math.abs(p.x-q.x)<6&&Math.abs(p.z-q.z)<5));
    }
    function update(p,dt,rain,roofed){
      hint="";
      if(!active(p)){reset();return;}
      if(Math.abs(p.z-post.z)<5){
        hint=s.ready?"右柜 · 把《"+titles[s.boat]+"》寄回家":"回蓝晒工棚定影";return;
      }
      if(s.ready){hint=next();return;}
      const shade=roofed(p.x,p.y+1.45,p.z);
      const yard=Math.abs(p.x-arch.x)<.94&&Math.abs(p.z-arch.z)<.81;
      if(shade){
        if(light>=2.4&&!ruined){
          s.ready=true;s.wet=drops;reset();hint=next();mark(desks[0],"browse-bell",1.16);return;
        }
        if(light>0)reset();
        hint="面向右柜退到蓝框 · 亮四格再回棚";return;
      }
      if(!yard&&!light){hint="找右柜外的蓝框";return;}
      if(!ruined){
        if(rain>.055)drops=true;
        // Once unwrapped, wandering outside the frame still fogs the
        // paper. Walking into real shade is the only way to fix the image.
        light+=Math.max(0,Math.min(.1,dt))*(rain>.055?.76:1);
        ruined=light>=5.4;
      }
      hint=ruined?"晒过头了 · 回棚下换纸":light>=2.4?"船影出来了 · 快回棚下":
        "晒出《"+titles[s.boat]+"》 · "+Math.floor(light/2.4*100)+"%";
    }
    function marker(){
      const q=s.ready?desks[1]:s.boat?arch:desks[0];
      return {id:ID,kind:"street-life",phase:s.ready?"deliver":s.boat?"expose":"open",label:s.ready?"运河邮局 · 给船尾盖章":"蓝晒工棚 · "+TITLE,
        x:q.x,y:.4,z:q.z+(q===arch?0:1),range:5,detail:memory()+(s.boat?next():"文化轴西大道的蓝晒工棚，找右柜旧底片。")};
    }
    function remark(print){
      return !s.latest?"":print?s.latest===1?"「桥下那篮橘子，小时候我也偷吃过。」":"「桥底这盏灯，晒透了还亮着。」":
        s.latest===1?"「船尾的红章到了。橘子留一个给小满。」":"「外婆回信了。以后放学也亮这盏灯。」";
    }
    function drain(){if(!dirty)return null;dirty=false;return {...s};}
    function draw(b,audio,events,camera){
      events.push(marker());
      if(sound){if(Math.hypot(camera[0]-sound.x,camera[2]-sound.z)<12)audio.unshift(sound);sound=null;}
      for(const [i,stop] of stops.entries()){
        const {x,z,front}=stop;
        if(Math.abs(camera[1]-.4)>8||Math.hypot(camera[0]-x,camera[2]-z)>26)continue;
        const flat={solid:false},lit={material:6,emission:.75,solid:false};
        b.site(code(i?"mail":"shed"),TITLE,x,front,"旧船影与运河邮戳",()=>{
          function card(key,u,kind,progress,printed,rain){
            const v=.47,ink=progress>=1?"white":"silver";
            const dye={material:6,emission:progress>=1?.48:.19,solid:false};
            const blue=[.11+.23*(1-progress),.24+.24*(1-progress),.49+.14*(1-progress)];
            b.part(key+"-clip",u,1.815,v,.98,.71,.065,"gold",flat);
            b.part(key+"-sky",u,1.82,v+.047,.91,.64,.044,blue,flat);
            b.part(key+"-bridge",u,1.974,v+.078,.87,.041,.015,ink,dye);
            for(const d of [-1,1]){
              b.part(key+"-pier-"+d,u+d*.337,1.876,v+.078,.051,.17,.014,ink,dye);
              b.part(key+"-wave-"+d,u+d*.19,1.603,v+.078,.27,.017,.015,ink,dye);
            }
            if(progress>.16){
              b.part(key+"-boat",u,1.72,v+.081,.42,.053,.019,tints[kind],dye);
              for(const d of [-1,1]){
                b.beam(key+"-bow-"+d,[u+d*.198,1.721,v+.081],[u+d*.273,1.772,v+.081],.048,tints[kind],dye);
                b.part(key+"-wake-"+d,u+d*.061,1.647,v+.081,.086,.012,.011,tints[kind],dye);
              }
            }
            if(progress>.47){
              if(kind===1){
                b.part(key+"-basket",u,1.779,v+.083,.26,.065,.018,"warm",dye);
                for(let j=0;j<3;j++)b.ball(key+"-citrus-"+j,u+(j-1)*.076,1.832,v+.094,.034,.036,.017,[1,.38,.06],lit);
              }else{
                b.part(key+"-pole",u-.084,1.816,v+.081,.024,.17,.019,ink,dye);
                b.part(key+"-hook",u,1.89,v+.081,.19,.02,.017,ink,dye);
                b.ball(key+"-lamp",u+.063,1.824,v+.091,.048,.062,.017,"warm",lit);
              }
            }
            if(rain)for(let j=0;j<5;j++)b.part(key+"-rain-"+j,u+(j-2)*.142,2.061,v+.08,.015,.057,.012,"silver",{...flat,roll:.29});
            if(printed){
              b.ball(key+"-stamp",u+.22,1.731,v+.113,.071,.069,.015,[.99,.19,.09],lit);
              b.ball(key+"-seal",u+.22,1.731,v+.127,.053,.051,.008,"ivory",dye);
              for(const d of [-1,1])b.part(key+"-stripe-"+d,u+.22,1.731+d*.014,v+.136,.07,.012,.007,"red",lit);
            }
          }
          const chosen=s.boat&&(!i||s.ready);
          // Keep the postmark in view after closing the dialogue, even
          // when the first-person camera cannot see the left-hand clips.
          const copy=i&&!chosen?s.latest:0;
          card("right",1.94,chosen?s.boat:copy,copy||s.ready?1:!chosen||ruined?0:Math.min(1,light/2.4),
            !!copy,copy?!!(s.rainMarks&copy):s.wet);
          for(const kind of [1,2])if(s.album&kind)
            card("return-"+kind,kind===1?-2.22:-1.16,kind,1,true,!!(s.rainMarks&kind));
          if(!i&&s.boat&&!s.ready){
            // Four blocks fill before the image is fixed. The shrinking
            // line is the remaining window, independent of colour vision.
            const y=.414;
            for(let j=0;j<4;j++){
              const filled=light>=(j+1)*.6;
              b.part("meter-"+j,1.94+(j-1.5)*.187,2.065,.55,.15,filled?.054:.014,.012,
                ruined?"red":filled?"white":"silver",filled?lit:flat);
            }
            if(light>=2.4&&!ruined){
              const width=.82*(5.4-light)/3;
              b.part("margin",1.53+width/2,2.129,.55,width,.024,.014,"white",lit);
            }
            for(const d of [-1,1]){
              b.part("frame-h-"+d,1.94,y,arch.z-front+d*.85,1.96,.011,.065,"blue",lit);
              b.part("frame-v-"+d,1.94+d*.97,y,arch.z-front,.066,.011,1.74,"blue",lit);
            }
            for(let j=0;j<9;j++)b.part("timer-"+j,1.26+j*.17,.422,arch.z-front,.11,.012,.19,
              ruined?"red":j*.6<light?j<4?"teal":"warm":"silver",lit);
          }
        });
      }
    }
    return Object.freeze({mission:{targets,nodes},active,choose,update,drain,draw,remark,marker,hint:()=>hint});
  }
  return Object.freeze({ID,TITLE,load,save,create});
});
