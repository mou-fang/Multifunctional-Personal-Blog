/* 《这班救护车不收空气费》. A fictional paperwork mix-up in the
 * existing north outpatient hall. This story has no wallet or health hooks. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.CityShuttleWaitingRoom=api;
})(typeof globalThis==="object"?globalThis:this,function(){
  "use strict";
  const KEY="claudeOne:city-shuttle-wind-fare:v1",ID="wind-fare",TITLE="这班救护车不收空气费";
  const KEEP=1,REPRINT=2;
  const route=["ticket","a","b","read","runner","post"];
  const actors=["演练取号机","阿涂 · 行车存根","周姐 · 双联复核","候诊室的失物板","第四棒 · 阿津","接力赛终点柱"];
  const codes=["A17","F17","R18"];
  const receipts=["","原样存档 · 空气费零元","更正重印 · 号码布已归还"];
  function clean(raw){
    const blank={v:1,stage:0,marks:0,last:0};
    if(raw?.v!==1)return blank;
    const {stage,marks,last}=raw;
    if(!Number.isInteger(stage)||stage<0||stage>3||![0,1,2,3].includes(marks)||
      ![0,1,2].includes(last)||(marks?!(last&marks):last!==0)||stage===3&&!last||
      marks===3&&(stage===1||stage===2))return blank;
    // Receipts already read before this visit may also be on display
    // outside. An unread posting never counts as a returned race bib.
    const read=marks&~(stage===3?last:0);
    const shared=Number.isInteger(raw.shared)&&raw.shared>0&&raw.shared<=3?raw.shared&read:0;
    return {v:1,stage,marks,last,...(shared?{shared}:{})};
  }
  function load(storage){
    try{return clean(JSON.parse((storage||globalThis.localStorage).getItem(KEY)));}
    catch{return clean();}
  }
  function save(value,storage){
    try{
      const data=clean(value),store=storage||globalThis.localStorage;
      const old=load(store);
      if((old.marks&data.marks)!==old.marks||((old.shared||0)&~data.shared))return;
      store.setItem(KEY,JSON.stringify(data));
    }catch{/* Private sessions retain this visit in the Worker. */}
  }
  function create(hall,ledger){
    const state=clean(ledger);
    let suggested=false,dirty=false,cue=null,serial=0;
    const code=()=>codes[state.last],tag=s=>ID+"-"+s;
    const close={id:"close",label:"先收起来"};
    const btn=(key,label,next)=>({id:tag(key),label,next:tag(next)});
    const keys=route.map(tag);
    const nodes={};
    function page(id,text,choices=[close]){
      nodes[tag(id)]={get text(){return typeof text==="function"?text():text;},choices};
    }
    const ready=flag=>!!(state.marks&flag)&&!(state.stage===3&&state.last===flag);
    function opening(i){
      if(i===4)return state.shared&REPRINT?"front-row":ready(REPRINT)?"bib":"looking";
      if(i===5)return state.shared&KEEP?"flagged":ready(KEEP)?"flag":"empty";
      if(i===0)return state.stage===3?"posted":state.stage?"waiting":state.marks===3?"archive":state.marks?"again":suggested?"after":"ticket";
      if(i===1)return state.stage===1?"a":state.stage===2?"stub":state.stage===3?"posted":"first";
      if(i===2)return state.stage===2?"b":state.stage===1?"missing":state.stage===3?"posted":"first";
      return state.stage===3?"read":state.marks?"archive":"notice";
    }
    const targets=route.map((station,i)=>{
      const p=hall[station],offset=.61;
      const zone=i===0?hall.kioskReach:i===3?hall.boardReach:i===5?hall.postReach:
        {x:p.x+Math.sin(p.yaw)*offset,y:p.y+(i===4?1.23:1.48),z:p.z-Math.cos(p.yaw)*offset};
      const person=i===1||i===2||i===4;
      return {id:keys[i],speaker:actors[i],kind:person?"person":"object",
        ...(person?{actorId:keys[i]}:i===5?{objectId:"metro/block-civic-relay/finish-post-1"}:
          {objectId:"metro/block-civic-hospital/wait-"+(i===0?"dispenser":"board")}),
        get label(){return ["查看担架边的演练单","问阿涂要行车存根","找周姐核对两联","读失物板上的号码","问阿津那排空椅子","查看终点柱的绳扣"][i];},
        get entry(){return tag(opening(i));},dismissOnLeave:true,requiresSight:true,reach:i===3?3.1:1.78,
        locate:ctx=>ctx.vehicle||ctx.carry?null:zone};
    });
    const accept=[btn("take","取 A17 号白联","white"),{id:"close",label:"略过这次演练"}];
    page("ticket","接力赛散场，最后一位乘客没下车。担架上只有一块被风吹跑的号码布。要帮忙核对这趟演练车的账单吗？",accept);
    page("after","刚才的演练结束了。你已经自己回来了，车上怎么还多出一位乘客？取一张白联，去找找这位搭车的朋友。",accept);
    page("again",()=>code()+" 的回执还夹在板上。司机留了份复写件，想看看另一种处理办法吗？",accept);
    page("white","白联 A17。右边一个圆孔，背面压着半个车轮。左手边 A 窗的阿涂保管着另一半。");
    page("waiting",()=>["","A17 白联在你手里。去 A 窗找右边有圆孔的存根。","两联齐了。到 B 窗看周姐把它们叠起来。","回执在后墙失物板上，读一读再走。"][state.stage],
      [btn("return","归还未办完的纸联","cancelled"),close]);
    page("cancelled","两张纸重新夹回册里。之前贴在板上的回执照旧。");
    page("first","从担架旁的取号机领张演练单吧。这儿只对号码，不收钱。");
    page("a","我替司机收了两张黄联，码都被雨洇了。拿白联对一对，哪个孔能穿在同一根线上？",[
      btn("square","左边两个方孔","wrong"),btn("round","右边一个圆孔","stub"),close]);
    page("wrong","一叠就错开了。这张方孔票是器材车运折叠椅的。再看看白联右边。",[btn("retry","再对一次","a"),close]);
    page("stub","两个圆孔重合了。两半车轮拼成一个零，车上根本没人。拿着白联和黄联，到 B 窗问周姐吧。");
    page("missing","还差一张行车存根。去 A 窗，把两联的孔对好再来。");
    const keep=btn("keep","保留笑话账单","posted"),reprint=btn("reprint","划掉空气费，换号重印","posted");
    keep.allowed=()=>!(state.marks&KEEP);reprint.allowed=()=>!(state.marks&REPRINT);
    keep.unavailable=reprint.unavailable="这份回执已贴在失物板上";
    page("b","纸一叠，瞧，‘乘客一位’原来是‘乘风一位’。打印机还给风开了张零元账单。要怎么回信？",[keep,reprint,close]);
    page("posted",()=>code()+" · "+receipts[state.last]+"。已贴到后墙失物板。去看看司机写了什么。");
    page("read",()=>state.last===KEEP?"F17　司机留言「乘客从后视镜下车了。下回请风坐靠窗。」":"R18　司机留言「号码布送到了。赛道边那一排空椅子，终于有人替它们加油。」",
      [btn("read-note","把回执夹回板上","filed"),close]);
    const archive=()=>[KEEP,REPRINT].filter(k=>state.marks&k).map(k=>codes[k]+" "+receipts[k]).join("。");
    page("filed",()=>archive()+"。去东边的接力赛终点，"+(state.last===KEEP?"把复写联挂到终点柱上。":"看台上有人在等这块号码布。"));
    page("archive",archive);
    page("notice","今日失物，一阵风。认领地点在担架旁的演练取号机。");
    page("looking","我的号码布刚冲过终点，就搭上演练车去了西边医院。我跑得够快了，还是没追上它。帮我去担架边打听一下？");
    page("bib","阿津把 R18 的号码布翻过来，背面写着「留给起跑时没赶来的那个人」。看台上还空着一个座位。",[
      btn("seat","把号码布扣到空座上","front-row"),close]);
    page("front-row","那个座位留给我妈。她跑夜班车。等她拐进北城大道，一眼就能看见我的号码。");
    page("empty","终点柱的绳扣空着。旁边写着「最后一位乘客，凭西边医院那张零元车票入场」。");
    page("flag","F17 那一联薄得透光，司机还打了两个小孔。让最后那位乘客带它再跑一趟吗？",[
      btn("tie","将复写联穿上绳扣","flagged"),close]);
    page("flagged","纸条一鼓，风又冲了一回线。计时员在末尾添了一笔「第四棒，永远顺风」。");
    function choose(id,choice,now){
      if(!keys.includes(id)||!Number.isFinite(now))return false;
      const station=keys.indexOf(id);
      const option=nodes[tag(opening(station))].choices.find(c=>c.id===choice);
      if(!option||option.allowed&&!option.allowed())return false;
      if(choice===tag("take")){state.stage=1;suggested=false;}
      else if(choice===tag("return")&&state.stage<3)state.stage=0;
      else if(choice===tag("round"))state.stage=2;
      else if(choice===keep.id||choice===reprint.id){
        state.stage=3;state.last=choice===keep.id?KEEP:REPRINT;state.marks|=state.last;
      }else if(choice===tag("read-note"))state.stage=0;
      else if(choice===tag("tie"))state.shared=(state.shared||0)|KEEP;
      else if(choice===tag("seat"))state.shared=(state.shared||0)|REPRINT;
      else return false;
      dirty=true;cue={station,time:now,serial:++serial,played:false};return true;
    }
    function marker(){
      const k=state.stage,pos=hall[route[k]],step=["担架旁取号","A 窗拼行车存根","B 窗核对账单","失物板看回信"][k];
      return {id:ID,kind:"street-life",phase:k?"paperwork":"open",station:keys[k],range:6,
        x:pos.x,y:pos.y,z:pos.z,label:"北城医院 · "+TITLE,
        detail:state.marks===3&&!k?archive():"从公共服务大道进入北门雨棚。"+step+"。演练账单不扣纸钞。"};
    }
    function trackMarker(){
      const flag=[state.last,KEEP,REPRINT].find(f=>ready(f)&&!(state.shared&f));
      if(!flag)return null;
      const bib=flag===REPRINT,station=bib?"runner":"post";
      return {id:tag("finish"),kind:"street-life",phase:"open",station:tag(station),range:6,
        ...hall[station],label:"北城接力赛 · 风的第四棒",
        detail:bib?"沿医院北侧向东走，到终点看台找穿蓝衣的阿津。":"去北城大道南边的接力赛终点，将 F17 的复写联穿过终点柱的绳扣。"};
    }
    function draw(b,audio,events,camera,A,now,reduced){
      events.push(marker());
      const follow=trackMarker();
      if(follow)events.push(follow);
      const [x,y,z]=camera;
      if(Math.abs(y-hall.entry.y)>10)return 0;
      const outside=Math.hypot(x-hall.runner.x,z-hall.runner.z)<47;
      if(!outside&&Math.hypot(x-hall.ticket.x,z-hall.ticket.z)>47)return 0;
      const age=cue?now-cue.time:Infinity;
      if(cue&&!cue.played&&age>=0&&age<.8){
        const q=hall[route[cue.station]];
        audio.unshift({id:ID+"-slip",kind:cue.station===2?"trail-stamp":"paper-rustle",
          gain:.72,pitch:1.07,x:q.x,y:q.y+1.13,z:q.z,oneShot:true,event:cue.serial,radius:12});
        cue.played=true;
      }
      const ink=[.07,.16,.20],mint=[.25,.94,.78],yellow=[1,.72,.23],paper=[.96,.94,.86];
      const printed={material:2,solid:false},lit={material:6,emission:.77,solid:false};
      if(outside){
        const actor=A.PROFILES.find(q=>q.id==="blue-runner");
        const wave=cue?.station===4&&age>=0&&age<1.5;
        A.drawPerson(b,keys[4],{...hall.athlete,name:actors[4],lookPitch:wave?-.10:.09},
          actor,"sit",reduced?0:now,0,Math.hypot(x-hall.athlete.x,z-hall.athlete.z),0);
        b.site(tag("finish"),"风的第四棒",hall.post.x,-1965.36,"终点柱旁的回信",()=>{
          b.part("ring",0,1.95,.083,.19,.075,.07,yellow,printed);
          if(state.shared&KEEP){
            // Link the strips at their ends, keeping the punched end fixed.
            let u=.075,v=.086;
            for(let j=0;j<6;j++){
              const a=reduced?.17:Math.sin(now*3.4-j*.86)*.35+.18;
              const dx=Math.cos(a)*.21,dz=-Math.sin(a)*.21;
              b.part("paper-"+j,u+dx/2,1.93,v+dz/2,.216,.24,.017,j===4?mint:paper,{...printed,yaw:a});
              u+=dx;v+=dz;
            }
          }
          if(state.shared&REPRINT){
            b.part("bib",-1.02,1.18,3.18,.74,.57,.028,yellow,printed);
            b.text("number","18",-1.02,1.19,3.15,ink,.22,{yaw:Math.PI});
            for(const j of [-1,1])b.part("clip-"+j,-1.02+j*.27,1.45,3.17,.067,.12,.062,mint,printed);
          }
        });
        return 1;
      }
      const press=!reduced&&age>=0&&age<.62?Math.sin(Math.PI*age/.62):0;
      for(const [i,at,profile] of [[1,hall.clerkA,"hospital-coat"],[2,hall.clerkB,"grey-suit"]]){
        const actor=A.PROFILES.find(q=>q.id===profile);
        const stamping=cue?.station===i&&age>=0&&age<1.3;
        const pose={...at,name:actors[i],lookPitch:stamping?.23:.06,
          handTargets:[[-.17,1.095,.48],[.19,1.15-(stamping?press*.095:0),.524]]};
        A.drawPerson(b,keys[i],pose,actor,stamping?"talk":"wait",reduced?0:now,0,Math.hypot(at.x-x,at.z-z),0);
      }
      b.site(ID,"风的零元票",0,0,"白联和黄联拼起一张票，失物板保留两种回执。",()=>{
        const board=hall.board,kiosk=hall.kiosk;
        const strip=state.stage===1?.18:0;
        b.part("slip",kiosk.x+.06+strip*.5,kiosk.y-.04,kiosk.z,.12+strip,.018,.25,paper,printed);
        b.part("stripe",kiosk.x+.085+strip,kiosk.y-.027,kiosk.z,.019,.011,.25,mint,lit);
        b.text("turn",state.stage===1?"A17":state.stage===2?"B17":code(),board.x,board.y-.13,board.z-.013,mint,.36,{yaw:board.yaw});
        for(const [i,c] of [[1,yellow],[2,mint]]){
          const post=hall[i===1?"clerkA":"clerkB"],on=state.stage===i;
          b.part("window-"+i,post.x,post.y+2.34,post.z,.42,.13,.42,on?c:ink,on?lit:printed);
          if(state.stage===i||i===2&&state.stage===3){
            // Keep both layers above the actual counter (top y=1.38).
            const s=Math.sin(post.yaw),c=Math.cos(post.yaw);
            function place(key,u,v,h,w,d,color){
              b.part("counter-"+i+"-"+key,post.x+c*u+s*v,h,post.z-s*u+c*v,w,.008,d,color,{...printed,yaw:post.yaw});
            }
            const slide=cue?.station===i?press*.08:0;
            place("white",-.097,1.093+slide,1.39,.431,.57,paper);
            place("notch",.042,1.27+slide,1.399,.049,.049,ink);
            if(i===2){
              place("yellow",.213,1.024+slide,1.409,.43,.57,yellow);
              place("copy",.349,1.21+slide,1.419,.049,.049,ink);
            }
          }
          if(!(state.marks&i))continue;
          const px=board.x+(i===1?1.47:-1.47);
          b.part("stub-"+i,px,board.y,board.z-.09,.77,.96,.028,paper,printed);
          b.part("pin-"+i,px,board.y+.408,board.z-.12,.19,.077,.046,c,lit);
          b.text("number-"+i,codes[i],px,board.y+.084,board.z-.122,ink,.155,{yaw:board.yaw});
          b.part("underline-"+i,px,board.y-.16,board.z-.116,.505,.033,.02,c,lit);
        }
      });
      return 2;
    }
    return Object.freeze({mission:{targets,nodes},draw,choose,marker,trackMarker,
      offer(){if(!state.stage&&!state.marks)suggested=true;},
      takeLedger(){if(!dirty)return null;dirty=false;return {...state};}});
  }
  return Object.freeze({ID,TITLE,create,load,save});
});
