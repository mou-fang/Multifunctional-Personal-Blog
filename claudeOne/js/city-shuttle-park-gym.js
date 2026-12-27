/* Two independent walk-up training games, and a local removable practice coat.
 * No speed, collision size, combat, money, clothing save, or medical state is overwritten. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-park-gym-lot"):root.CityShuttleParkGymLot,root);
  if(node)module.exports=api;
  if(root)root.CityShuttleParkGym=api;
})(typeof window==="object"?window:globalThis,function(L,host){
  "use strict";
  const STORE="city-shuttle:park-form-room:v1",SEQ=Object.freeze([-1,1,-1,1]);
  const E="E",F="F",STORY="九号训练房";
  const WIDTH=2*L.padHalfWidth(0);
  const SLIDE=.28, HOLD=.69, BEAT=1.19, WARMUP=.28;
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const int=(x,max)=>Number.isSafeInteger(x)&&x>=0&&x<=max?x:0;
  function sanitize(raw){
    const l=raw?.v===1?raw:{};
    const marks=int(l.marks,3),rounds=int(l.rounds,999),returned=marks===3?int(l.returned,2):0;
    const tray=marks===3?int(l.tray,6):0;
    return {v:1,rev:int(l.rev,1e9),marks,rounds,returned,...(tray?{tray}:{})};
  }
  const point=(name,id)=>Object.freeze({...L.NODES[id],name});
  const guide={steps:point("踏板","step"),balance:point("滑轨","balance"),rack:point("护肩架","rack"),
    wide:point("宽门","exit"),desk:point("教练桌","desk")};
  const TRAYS=[[2,3,1],[3,1,2],[1,3,2],[3,2,1],[1,2,3],[2,1,3]];
  const NAMES=["左","中","右"],SETTLE=.46;
  // A loan stays in this room. Ordinary stamps do not solve a new circuit.
  function beginTray(number){
    return {number,weights:TRAYS[number-1],index:0,time:0,sampled:0,order:[],mistake:false,completed:0};
  }
  function weighing(q){return q&&q.order.length<3;}
  function nextBrick(q){
    do{q.index=(q.index+1)%3;}while(q.order.includes(q.index));
    q.time=0;q.mistake=false;
  }
  function progress(q){
    return !(q.completed&1)?guide.steps:!(q.completed&2)?guide.balance:guide.rack;
  }
  function nearNode(p,reach,node,r){
    if(!p||dist(p,node)>r||Math.abs(p.y-node.y)>.14)return false;
    const a={...p,y:p.y+1.05},b={...node,y:node.y+1.05};
    return !reach||reach(a,b);
  }
  function wearingZone(p){
    return !!p&&Math.abs(p.y-L.F)<.42&&Math.abs(p.x-L.X)<6.7&&p.z>=L.Z-4.44&&p.z<=L.Z+6.0;
  }
  function create({ledger,reach}={}){
    const data=sanitize(ledger);
    let lesson=null;
    const board=()=>coat&&lesson?.completed===3;
    let p=null,game=null,site="",coat=false,help=false,touched=false,throughWide=false,wearHint=0,programTime=0,notice="",ttl=0,note="";
    let sound=null,seq=0,current=null,serial=0,signature="",save=null;
    function chirp(kind,id){
      const q=L.NODES[id]||L.NODES.nearDoor;
      sound={id:++seq,kind,where:{x:q.x,y:q.y+.97,z:q.z}};
    }
    function tell(line,s=3){notice=line;ttl=s;}
    function write(){
      if(data.rev<1e9)data.rev++;
      save={...data};
    }
    const inside=L.inRoom;
    function which(q){
      if(!q||!L.nearby(q,12))return "";
      if(coat&&(nearNode(q,reach,L.NODES.nearDoor,.94)||nearNode(q,reach,L.NODES.farDoor,.94)||
          Math.abs(q.x-L.DOOR.x)<.56&&Math.abs(q.z-L.DOOR.z)<.95&&Math.abs(q.y-L.F)<.14))return "door";
      if(!inside(q))return "";
      if(nearNode(q,reach,L.NODES.desk,.74))return "desk";
      if(nearNode(q,reach,L.NODES.step,1.0))return "step";
      if(nearNode(q,reach,L.NODES.balance,1.0))return "balance";
      if(nearNode(q,reach,L.NODES.rack,1.12))return "rack";
      if(nearNode(q,reach,L.NODES.exit,.75))return "exit";
      return "";
    }
    function mark(which){
      data.marks|=which==="step"?1:2;
      data.rounds=Math.min(999,data.rounds+1);
      write();chirp("done",which);
      tell(data.marks===3?"两项都亮了。去护肩架，试试门框的刻度。":
        which==="step"?"四步都接住了。要不要换滑轨试试？":"黄块停在中线。再试一轮左右踏板吧。",4.8);
      if(lesson){
        lesson.completed|=which==="step"?1:2;
        tell(lesson.completed===3?"两项都盖了章。去架上取板，穿护肩送回教练桌。":
          "训练板还差一格，去"+progress(lesson).name+"。",5);
      }
      game=null;
    }
    function fold(mode){
      if(!coat)return;
      coat=false;
      if(touched||mode===2){
        data.returned=mode===2?2:1;write();
      }
      note="";help=false;wearHint=0;touched=throughWide=false;
      tell(mode===2?"从宽门绕出来了。护肩收好，练习卡留在台上。":"折好护肩。两边都能照常走。");
      chirp("fold","rack");
    }
    function reset(){
      p=null;game=current=lesson=null;site=signature=notice=note="";serial++;
      coat=help=touched=throughWide=false;wearHint=ttl=0;sound=null;
    }
    function opening(){
      if(!game||game.kind!=="step")return false;
      const t=game.clock%BEAT;
      return t>=WARMUP&&t<=.97;
    }
    function deskCard(){
      const title="肩宽不合规 · 纪教练";
      if(board())return [title,"两枚章齐了，带着护肩把旧训练板递给我。","交训练板","摘护肩",null];
      if(coat)return [title,notice||"试完护肩再来排配重吧。","","摘护肩",null];
      if(!lesson)return [title,notice||(data.tray?"上回你排的三块还在。换一组试试吗？":
        "借旧板跑两项？先试三块砖，按从轻到重排好。"),"试三块砖","",null];
      if(!weighing(lesson))return [title,notice||"这次还要去"+progress(lesson).name+"。中止会还板，单项记录还在。","归还旧板","",progress(lesson)];
      const q=lesson,last=q.index,done=q.time>=SETTLE;
      const readings=NAMES.map((s,i)=>s+((q.sampled&(1<<i))?q.weights[i]:"？")).join(" ");
      const line=q.mistake?"顺序颠倒了，先放压得最浅的。":!done?NAMES[last]+"砖落秤，等弹簧停稳。":
        q.sampled!==7?"再试下一块，离桌可退出。":NAMES[last]+"砖压了 "+q.weights[last]+" 格，轻的先放。";
      return [title,readings+" · "+line,done?"换一块":"",done&&q.sampled===7?"排第 "+(q.order.length+1):"",null];
    }
    function deskAct(key){
      if(key===F&&coat){fold(throughWide?2:1);return;}
      if(board()){
        data.tray=lesson.number;lesson=null;write();
        tell("训练板已收好。下次来，桌上还是你排的顺序。",5);
        chirp("done","desk");return;
      }
      if(!lesson){
        lesson=beginTray(((data.tray||data.rounds)%TRAYS.length)+1);
        notice="";chirp("click","desk");return;
      }
      if(!weighing(lesson)){lesson=null;tell("旧板归架了。");chirp("fold","desk");return;}
      const q=lesson;
      if(key===E)nextBrick(q);
      else if(q.weights[q.index]!==q.order.length+1){q.order=[];q.mistake=true;}
      else{
        q.order.push(q.index);
        if(weighing(q))nextBrick(q);
        else{
          tell("顺序对了。去接四拍，再把滑轨推回中线。",5);
          chirp("done","desk");return;
        }
      }
      chirp("click","desk");
    }
    function status(){
      if(!p||!L.nearby(p,9)||!site)return [STORY,"","","",null];
      if(site==="desk")return deskCard();
      if(site==="door")return ["同一扇门 · 0.98 米",wearHint>0?"门框碰到泡棉。护肩 1.24 米，摘下就能过。":
        "不戴护肩可直走。穿护肩不能翻越；可摘下或走右侧 2.20 米宽口。",
        "看宽门","摘护肩",help?guide.wide:null];
      if(site==="exit")return ["九号训练房 · 宽口","这里两种体态都能自由进出。","",coat?"摘护肩":"",null];
      if(game?.kind==="step"){
        const next=SEQ[game.round],side=next<0?"左":"右";
        const line=(note?note+" ":"")+"第 "+(game.round+1)+"/4 步："+side+"踏板。"+(opening()?"现在踩。":"等灯亮。");
        return ["双阶节拍",line,"踩左","踩右",null];
      }
      if(game?.kind==="balance"){
        const label=game.goal===0?"到中线了，松手稳住。":game.goal<0?"黄块偏左，往右移动。":"黄块偏右，往左移动。";
        return ["滑轨配重",label,"向左推","向右推",null];
      }
      if(site==="step")return L.stepFit(p)?["双阶节拍",notice||"看脚前左右两盏灯，亮时踩对应踏板。光色和文字都能指路。","跟四拍","",null]:
        ["双阶节拍",p.crouched?"站起来，再踩左右踏板。":"站到踏板前的白色脚印线上。","","",guide.steps];
      if(site==="balance")return L.balanceFit(p)?["滑轨配重",notice||"双手够到近身推把，黄块停在中线时留它稳一会。","试滑轨","",null]:
        ["滑轨配重",p.crouched?"站起来，再够两支短把。":"走近两支短把再试。远处黄块不用手去摸。","","",guide.balance];
      if(site==="rack"){
        if(board())return ["旧训练板","板夹在背后了，穿护肩送回教练桌。","","摘护肩",guide.desk];
        if(lesson){
          const ready=lesson.completed===3;
          return ["旧训练板",ready?"取板后转向右手边的教练桌。":"这次还要去"+progress(lesson).name+"。旧章留在原卡上。",
            ready?"取板穿护肩":"","",ready?null:progress(lesson)];
        }
        if(coat)return ["泡棉护肩","试着比较两扇门；戴护肩不能翻越，发型和衣服不变。","","摘护肩",null];
        if(data.marks===3)return ["泡棉护肩",notice||"戴上后肩幅会变宽。走窄口试试，或者照常离开。","戴护肩","",null];
        return ["泡棉护肩架","先各试一次踏板和滑轨。只想参观也可以，从两门自由走。",
          "","",data.marks&1?guide.balance:guide.steps];
      }
      return [STORY,notice,"","",null];
    }
    function refresh(){
      if(!p||!L.nearby(p,12)||!(inside(p)||site==="door")){
        current=null;if(signature){signature="";serial++;}return null;
      }
      const [title,line,e,f,target]=status();
      const sig=[site,title,e,f,game?.kind].join("/");
      if(sig!==signature){signature=sig;serial++;}
      const aim=target||(!site&&lesson?(board()?guide.desk:progress(lesson)):
        !site&&data.marks!==3?data.marks&1?guide.balance:guide.steps:
        !site&&coat&&help?guide.wide:null);
      current={at:site,serial,title,line:line||notice,e,f,target:aim,coat,marks:lesson?lesson.completed:data.marks,
        cue:game?.kind==="step"&&opening()?(SEQ[game.round]<0?"gold":"mint"):"",blocked:wearHint>0,rounds:data.rounds};
      return current;
    }
    function update(player,dt,busy=false){
      const step=clamp(Number.isFinite(dt)?dt:0,0,.20);
      programTime+=step;ttl=Math.max(0,ttl-step);
      if(ttl===0)notice="";
      if(sound&&programTime-sound.time>1.0)sound=null;
      wearHint=Math.max(0,wearHint-step);
      const gate=L.DOOR;
      if(coat&&player&&p&&p.x<=gate.wideX+.042&&player.x>gate.wideX+.042&&Math.abs(player.z-gate.wideZ)<gate.wideWidth*.46&&Math.abs(player.y-L.F)<.14)throughWide=true;
      if(coat&&!wearingZone(player)){
        if(player)fold(throughWide?2:1);
        else{coat=touched=help=throughWide=false;wearHint=0;}
      }
      p=busy?null:player||null;
      const next=which(p);
      if(lesson&&(!wearingZone(player)||weighing(lesson)&&next!=="desk"))lesson=null;
      if(weighing(lesson)&&lesson.time<SETTLE){
        lesson.time=Math.min(SETTLE,lesson.time+step);
        if(lesson.time>=SETTLE){
          lesson.sampled|=1<<lesson.index;
          chirp("click","desk");
          sound.pitch=1.55-.24*lesson.weights[lesson.index];
        }
      }
      if(game&&(next!==site||(game.kind==="step"?!L.stepFit(p):!L.balanceFit(p)))){game=null;note="";}
      site=next;
      if(game){
        game.clock+=step;
        if(game.kind==="step"){
          game.pedal=Math.max(0,game.pedal-step);
          const cycle=Math.floor(game.clock/BEAT);
          if(cycle!==game.cycle){game.cycle=cycle;note="";}
        }else{
          game.push=Math.max(0,game.push-step);
          const aim=game.goal*SLIDE;
          game.rail+=(aim-game.rail)*(1-Math.exp(-step*6.4));
          const aligned=game.goal===0&&Math.abs(game.rail)<.038;
          game.hold=aligned?game.hold+step:0;
          if(game.hold>=HOLD)mark("balance");
        }
      }
      if(sound&&sound.time===undefined)sound.time=programTime;
      return refresh();
    }
    function gate(flags,feet,dt,turn=0){
      if(!coat||!wearingZone(feet))return flags;
      flags&=~2048;
      if(Math.abs(feet.y-L.F)>.17)return flags;
      const door=L.DOOR,dx=feet.x-door.x,offset=feet.z-door.z;
      const stepCap=Math.min(.05,dt)*7.7;
      if(Math.abs(offset)>WIDTH*.5+door.depth*.5+stepCap+.028||
        Math.abs(dx)>(door.width+WIDTH)*.5+.16)return flags;
      const forward=Number(!!(flags&1))-Number(!!(flags&2)),side=Number(!!(flags&8))-Number(!!(flags&4));
      if(!forward&&!side)return flags&~2048;
      const theta=feet.yaw+(Number.isFinite(turn)?turn:0)*dt*1.7;
      const towards=(-Math.cos(theta)*forward+Math.sin(theta)*side)/Math.hypot(forward,side);
      const d=Math.sign(offset)||1;
      if(d*towards>=-.0005)return flags&~2048;
      const max=flags&16?7.7:2.12;
      const lateral=(Math.sin(theta)*forward+Math.cos(theta)*side)/Math.hypot(forward,side);
      const facing=Math.atan2(lateral,-towards),previous=Number.isFinite(feet.bodyYaw)?feet.bodyYaw:theta;
      const relative=Math.atan2(Math.sin(facing-previous),Math.cos(facing-previous));
      // The third-person rig turns toward the current movement. Cover the
      // tiny fraction of that turn that can occur within the physics step.
      const next=previous+relative*(1-Math.exp(-dt*16));
      const pad=Math.max(L.padHalfWidth(previous),L.padHalfWidth((previous+next)/2),L.padHalfWidth(next));
      const line=door.depth*.5+pad+Math.max(.018,Math.min(.05,dt)*max*Math.abs(towards));
      if(Math.abs(offset)>line)return flags&~2048;
      if(wearHint<.05)chirp("fold","nearDoor");
      touched=true;wearHint=1.12;
      return flags&~(15|2048);
    }
    function act({key,at,serial:ticket}={},player){
      if(!current||!(key===E||key===F)||ticket!==serial||at!==site||which(player)!==site||
        (site==="step"&&!L.stepFit(player)||site==="balance"&&!L.balanceFit(player))||
        !(key===E?current.e:current.f))return false;
      if(site==="desk")deskAct(key);
      else if(game?.kind==="step"){
        if(!opening()){
          note="还没到灯口，等下一拍。";
        }else{
          const s=key===E?-1:1;
          if(s===SEQ[game.round]){
            game.round++;game.last=s;game.pedal=L.STOMP_TIME;game.clock=0;note="稳。下一盏灯会亮。";
            chirp("click","step");
            if(game.round===SEQ.length)mark("step");
          }else note="试另一只脚，看亮的是哪一块。";
        }
      }else if(game?.kind==="balance"){
        game.lever=key===E?-1:1;game.push=L.LEVER_TIME;
        game.goal=clamp(game.goal+game.lever,-3,3);
        game.hold=0;chirp("click","balance");
      }else if(key===E&&site==="step"){
        game={kind:"step",round:0,clock:0,cycle:0,last:0,pedal:0};notice=note="";
      }else if(key===E&&site==="balance"){
        const from=data.marks&1?-3:3;
        game={kind:"balance",clock:0,goal:from,rail:from*SLIDE,hold:0,lever:0,push:0};notice=note="";
      }else if(key===E&&site==="rack"&&data.marks===3&&!coat){
        coat=true;help=touched=throughWide=false;notice=note="";chirp("fold","rack");
      }else if(key===E&&site==="door"&&coat){
        help=true;tell("看青色宽口，旁边还有一扇能直走的门。");chirp("click","exit");
      }else if(key===F&&coat&&["rack","exit","door"].includes(site)){
        fold(throughWide?2:1);
      }else return false;
      signature="";serial++;
      if(sound&&sound.time===undefined)sound.time=programTime;
      refresh();
      return true;
    }
    const drain=()=>{const next=save;save=null;return next;};
    function world(){
      const pulse=game?.kind==="step"&&opening()?SEQ[game.round]:0;
      const number=lesson?.number||data.tray;
      const weighingNow=weighing(lesson),order=lesson?.order;
      const tray=number?{weights:TRAYS[number-1],selected:weighingNow?lesson.index:-1,
        placed:order?order.length:3,travel:weighingNow?lesson.time/SETTLE:0}:null;
      return {tray,time:programTime,board:board(),pulse,pedal:game?.kind==="step"&&game.pedal>0?game.last:0,
        rail:game?.kind==="balance"?game.rail:0,move:game?.kind==="balance",
        lever:game?.lever||0,push:game?.push?Math.sin(Math.PI*game.push/L.LEVER_TIME):0,
        success:!!(data.marks&2)&&game?.kind!=="balance",issued:coat,returned:data.returned,sound};
    }
    function pose(){
      if(!game||!p||p.speed>.24)return null;
      if(game.kind==="step"&&game.pedal>0)return {kind:"step",side:game.last,t:game.pedal/L.STOMP_TIME};
      if(game.kind==="balance")return {kind:"balance",rail:game.rail,lever:game.lever,push:game.push?Math.sin(Math.PI*game.push/L.LEVER_TIME):0};
      return null;
    }
    return Object.freeze({update,act,gate,drain,reset,world,pose,view:()=>current,wear:()=>coat,board,
      get:()=>({...data}),width:()=>coat?WIDTH:.52});
  }
  function read(){
    try{return sanitize(JSON.parse(host.localStorage.getItem(STORE)||"{}"));}
    catch{return sanitize(null);}
  }
  function save(l){
    try{host.localStorage.setItem(STORE,JSON.stringify(sanitize(l)));}catch{}
  }
  function mount({stage,listen,act}){
    const doc=stage.ownerDocument;
    function add(tag,name,parent){const a=doc.createElement(tag);a.className=name;parent.append(a);return a;}
    const panel=add("aside","cs-streetpulse cs-park-gym",stage);
    panel.dataset.quiet="false";panel.hidden=true;panel.setAttribute("aria-label",STORY);
    const badge=add("header","cs-streetpulse__badge",panel),title=add("strong","",badge),hint=add("span","cs-streetpulse__rank",badge),
      line=add("p","cs-park-gym__line",panel),actions=add("div","cs-streetpulse__actions",panel);
    line.setAttribute("aria-live","polite");
    const buttons={};
    for(const key of [E,F]){
      const b=add("button","",actions);b.type="button";b.dataset.gymKey=key;
      b.setAttribute("aria-keyshortcuts",key);listen(b,"click",()=>act(key));buttons[key]=b;
    }
    function write(node,value){if(node.textContent!==value)node.textContent=value;}
    function update(view,enabled,touch,p){
      panel.hidden=!view||!enabled;
      if(panel.hidden)return false;
      panel.dataset.gymCue=view.cue||"";
      panel.dataset.gymCoat=String(view.coat);
      const q=view.target;
      const a=q&&p?Math.atan2(q.x-p.x,p.z-q.z)-p.yaw:0;
      const arrow="↑↗→↘↓↙←↖"[((Math.round(4*a/Math.PI)%8)+8)%8];
      write(title,view.title);write(hint,q?arrow+" "+q.name:view.coat?"泡棉护肩":((view.marks&1)+((view.marks>>1)&1))+" 项");
      write(line,view.line);line.hidden=!view.line;
      for(const key of [E,F]){
        const label=view[key.toLowerCase()],b=buttons[key];
        b.hidden=!label;if(label)write(b,(touch?"":key+" ")+label);
      }
      actions.hidden=!view.e&&!view.f;
      return true;
    }
    return Object.freeze({update,dispose:()=>panel.remove()});
  }
  return Object.freeze({create,mount,load:read,save,sanitize,WIDTH,BEAT,WARMUP});
});
