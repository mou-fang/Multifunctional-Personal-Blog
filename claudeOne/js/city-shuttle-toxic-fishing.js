/* MOD-02 / MOD-10. Three registered casting pegs on the original east
 * container quay, one optional catch-and-release contest, no network state. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.CityShuttleToxicFishing=api;
})(typeof globalThis==="object"?globalThis:this,function(){
  "use strict";
  const ID="toxic-fishing",WATER=-1,PAR=7,V=1,COUNT=3;
  const P=(id,name,x,z,y=.36)=>Object.freeze({id,name,x,y,z});
  const TABLE=P("toxic-fishing-desk","毒液港 · 荧光钓赛",2839.2,-1196);
  const MARK=Object.freeze({...TABLE,id:ID});
  const SPAWN=Object.freeze({...P(ID,"毒液港 · 岸吊下的钓鱼赛",2828.6,-1196),siteId:"fishing/"+ID,yaw:Math.PI/2,pitch:-.025});
  const PEGS=Object.freeze([
    Object.freeze({...P("foam","① 泡沫线",2848.37,-1203.4),cast:P("foam-water","银白泡沫线",2859.4,-1205.5,WATER)}),
    Object.freeze({...P("eddy","② 绿回流",2848.37,-1196),cast:P("eddy-water","绿色回流",2864.6,-1196,WATER)}),
    Object.freeze({...P("shadow","③ 吊机影",2848.37,-1188.6),cast:P("shadow-water","吊机角影",2858.2,-1187.1,WATER)})
  ]);
  // Native apron starts at x=2690.5, 46 cm above the rail-side land.
  // The graded connector reuses the existing deck and does not alter either.
  const RAMP_WIDTH=4.4;
  const ACCESS=Object.freeze({id:"fishing-quay-walk",name:"荧光钓赛 · 码头接坡",width:2.2,type:"walk",
    points:Object.freeze([[2681.7,-.100,-1196],[2683.8,-.100,-1196],[2690.68,.36,-1196],
      [2702,.36,-1199.2],[2812,.36,-1199.2],[SPAWN.x,.36,SPAWN.z],[TABLE.x,.36,TABLE.z]].map(Object.freeze))});
  const ZONES=Object.freeze([TABLE,...PEGS]);
  // Public records are small numeric tallies, never loaded to skip a live cast.
  const fish=(name,points,colour,pattern,period,remark)=>Object.freeze({
    name,points,colour:Object.freeze(colour),pattern:Object.freeze(pattern),period,remark});
  const SPECIES=Object.freeze({
    mirror:fish("反光旗鲱",2,[.45,.83,.87],["pull","give","pull"],.99,"鱼翻个身，把工人的安全背心照成了迪斯科灯。"),
    third:fish("三眼荧光鲫",5,[.46,.88,.20],["give","pull","give","pull"],.92,"资料说第三只眼管看人。它只看你手里的午饭。"),
    shade:fish("吊灯鳗",3,[.90,.52,.24],["give","give","pull"],1.14,"它是沿岸唯一不用交电费的灯。"),
    glove:fish("自动签到手套",1,[.97,.66,.24],["pull","pull"],.90,"它戴过六个工人的手，现在只肯给七号吊机打卡。")
  });
  const IDS=Object.keys(SPECIES);
  const cap=(n,a,b)=>Math.max(a,Math.min(b,n));
  const nat=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:0;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const finite=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
  function near(p,reach){
    if(!finite(p))return null;
    let best=null,d=1.85;
    for(const q of ZONES){
      const n=distance(p,q);
      if(n<d&&Math.abs(p.y-q.y)<.31&&(!reach||reach(p,q))){
        best=q;d=n;
      }
    }
    return best;
  }
  function seedFor(seed,round,i){
    let v=(seed^Math.imul(round+1,176093659)^Math.imul(i+7,94886957))>>>0;
    v=Math.imul(v^(v>>>16),0x21f0aaad);
    return ((v^(v>>>15))>>>0)/4294967296;
  }
  function sanitize(raw){
    raw=raw&&raw.v===V?raw:{};
    return {v:V,revision:nat(raw.revision,1000000),rounds:nat(raw.rounds,1000000),
      best:nat(raw.best,10),fish:Object.fromEntries(IDS.map(id=>[id,nat(raw.fish?.[id],1000000)]))};
  }
  function create({seed=2596,ledger,reach}={}){
    let data=sanitize(ledger),dirty=null,contest=null,cast=null,serial=0,ticket=null,last=null;
    let player=null,wetness=0,hour=12,session=0,banner="",bannerAge=0,sound=null,sounds=0,display=null;
    function save(){
      data={...data,revision:Math.min(1000000,data.revision+1)};
      dirty=record();
    }
    function record(){
      return {...data,fish:{...data.fish}};
    }
    function say(line){
      banner=line;bannerAge=5.2;
    }
    function announce(kind,at){
      sound={kind,at,event:++sounds};
    }
    function clearRound(reason){
      if(reason&&contest)say(reason);
      cast=null;contest=null;ticket=null;last=null;serial++;
    }
    function relocate(){
      clearRound("");banner="";bannerAge=0;sound=null;player=null;display=null;
    }
    function park(reason,award){
      if(!cast)return;
      const {peg,id}=cast;
      contest.casts.push({peg:peg.id,id:award?id:null,award:award?SPECIES[id].points:0});
      contest.score+=award?SPECIES[id].points:0;
      if(award){
        announce("land",peg);
        display={id,peg,phase:"release",age:0,tension:0,step:0,progress:1,visual:"release"};
      }
      say(reason);cast=null;ticket=null;
    }
    function chooseFish(peg){
      const index=PEGS.indexOf(peg);
      if(data.rounds===0)return ["mirror","third","glove"][index];
      const seedValue=seedFor(seed,Math.min(data.rounds,999999),index);
      if(index===0)return seedValue<.76?"mirror":"glove";
      if(index===1)return seedValue<.87?"third":"shade";
      return seedValue<.70?"shade":"glove";
    }
    function startCast(peg){
      const r=seedFor(seed,data.rounds+session,PEGS.indexOf(peg));
      const wobble=2.45+.85*r-.34*wetness;
      cast={peg,id:chooseFish(peg),phase:"float",age:0,wobble,bite:wobble+1.07,
        window:1.18+.40*wetness,step:0,errors:0,tension:.44,lastCue:""};
      contest.used.add(peg.id);
      say("");
    }
    function cue(){
      if(!cast||cast.phase!=="float")return "";
      if(cast.age<.67)return "flight";
      if(cast.age<cast.wobble)return "still";
      if(cast.age<cast.bite)return "tap";
      return "sink";
    }
    function tickCast(dt,zone){
      if(!cast)return;
      if(!player||distance(player,cast.peg)>2.65||Math.abs(player.y-cast.peg.y)>.34){
        park("你离开钓位，工作人员收了空线。这一投已经用掉。",false);return;
      }
      const old=cast.age;
      cast.age+=dt;
      if(cast.phase==="float"){
        const next=cue();
        if(cast.lastCue!==next){
          cast.lastCue=next;
          if(next==="still")announce("splash",cast.peg.cast);
          if(next==="sink")announce("strike",cast.peg.cast);
        }
        if(cast.age>cast.bite+cast.window)park("浮漂完全回弹。鱼跟饵一起下班了。",false);
      }else if(cast.phase==="fight"){
        const fish=SPECIES[cast.id];
        const phase=fish.pattern[cast.step];
        const cueTime=fish.period*(1+wetness*.12);
        // Only charge tension while the fish is pulling, not between cues.
        const drift=cap(cast.age-Math.max(old,.26),0,dt);
        cast.tension=cap(cast.tension+(phase==="give"?.25:-.13)*drift,0,1);
        if(cast.tension>=.98){
          announce("snap",cast.peg);park("线绷成一道白印，啪地断了。下回鱼往外冲时先放线。",false);
        }else if(cast.errors>0&&cast.age>=cueTime+.43){
          announce("splash",cast.peg.cast);park("线在水里松完了。两次提示间别松手太久。",false);
        }else if(cast.age>=cueTime+.44){
          cast.errors++;cast.age=.18;
          cast.tension=.51;
          say("手没跟上鱼。现在看下一次提示，还有一次补救。");
        }
      }else if(cast.phase==="landed"&&zone?.id!==cast.peg.id&&distance(player,cast.peg)>2.05){
        park("小满替你把鱼送回去。这一投没有登记重量。",false);
      }
    }
    function land(){
      cast.phase="landed";cast.age=0;cast.tension=.21;
      announce("splash",cast.peg);
    }
    function fight(key){
      const c=cast,fish=SPECIES[c.id],phase=fish.pattern[c.step],want=phase==="pull"?"E":"F";
      if(c.age<.26)return false;
      if(key!==want){
        c.errors++;c.age=.025;
        c.tension=cap(c.tension+(key==="E"?.34:-.29),.12,1);
        if(c.tension>=.98||c.errors>=2){
          announce("snap",c.peg);park(key==="E"?"它一冲你也死收，线断了。":"线让得太多，钩滑开了。",false);
        }else say("动作反了。小满把线理直：看清下一次提示再来。");
        return true;
      }
      c.tension=cap(c.tension+(key==="E"?.15:-.28),.16,.93);
      c.step++;c.age=0;
      if(c.step===fish.pattern.length)land();
      else announce("reel",c.peg);
      return true;
    }
    function confirm(){
      if(contest.casts.length!==COUNT||cast)return false;
      const score=contest.score,newBest=score>data.best;
      const species={...data.fish};
      for(const row of contest.casts)if(row.id)species[row.id]=cap(species[row.id]+1,0,1000000);
      data={...data,rounds:cap(data.rounds+1,0,1000000),best:Math.max(score,data.best),fish:species};
      save();contest.result=true;announce("land",TABLE);
      say(score>PAR?(newBest?"新纪录。小满把金边名牌插进记分板。":"又赢过七号吊机。小满偷偷往奖杯里塞了一袋五金螺丝。"):
        score===PAR?"同分。七号吊机已提交申请：算它工作时长赢。":"钓赛结算。小满说：只要全放回去了，三只眼都给你点赞。");
      return true;
    }
    function world(){
      if(!cast)return display&&{...display};
      const {id,age,phase,tension,step,peg}=cast;
      const visual=phase==="float"?cue():phase==="fight"?SPECIES[id].pattern[step]:"catch";
      return {id,phase,visual,age,tension,step,peg,inspect:cast.inspect===true,progress:phase==="landed"?1:phase==="fight"?step/SPECIES[id].pattern.length:0};
    }
    function target(){
      if(cast)return null;
      if(!contest||contest.rules||contest.result||contest.used.size===COUNT)return TABLE;
      return PEGS.filter(p=>!contest.used.has(p.id))
        .sort((a,b)=>distance(a,player)-distance(b,player))[0]||TABLE;
    }
    function makeView(zone){
      const memo={id:ID,at:zone?.id||"",name:"荧光钓赛",e:"",f:"",phase:"rest",line:"",
        score:contest?.score||0,attempt:contest?.used.size||0,
        best:data.best,par:PAR,rounds:data.rounds,fish:{...data.fish},
        used:contest?[...contest.used]:[],badge:data.best>PAR,
        active:!!contest&&!contest.result,zone:zone?.name||"",help:false,pulse:"",tension:null,marker:target()};
      if(!contest){
        memo.phase=zone?"rest":"approach";
        memo.line=bannerAge>0?banner:!zone?"沿港边黄箭头找小满。三张号票，一处一竿。":
          "小满：看见浮漂有三圈绿光没？第三圈是它自带的。";
        if(zone?.id===TABLE.id){memo.e="报名钓赛";memo.f="玩法与记录";}
        return memo;
      }
      if(contest.rules){
        memo.phase="rules";memo.help=true;
        memo.line="沿护栏走到三块号牌，各抛一竿。小抖别提，沉漂再提；鱼往外冲就放，回头才收。放流后回小满处登记；赢过七号吊机的 7 分，就在记分板留名。";
        if(zone?.id===TABLE.id){memo.e="领取三张号票";memo.f="不参加";}
        return memo;
      }
      if(contest.result){
        memo.phase="result";
        memo.line=banner||"昨日的钓客说没输，他只是把胜利放归大海。";
        if(zone?.id===TABLE.id){memo.e="再钓一轮";memo.f="合上记录";}
        return memo;
      }
      if(cast){
        const fish=SPECIES[cast.id],q=cue();
        memo.phase=cast.phase;
        memo.zone=cast.peg.name;
        if(cast.phase==="float"){
          memo.pulse=q;
          memo.line={flight:"竿尖越过护栏，假饵正飞过去。",still:"浮漂平着。小满把手指竖到嘴边。",tap:"浮漂轻敲两下，还没沉！先等。",sink:"整根浮漂沉没了。现在提竿！"}[q];
          if(zone===cast.peg){memo.e="提竿";memo.f="收空线";}
        }else if(cast.phase==="fight"){
          const pull=fish.pattern[cast.step]==="pull",ready=cast.age>=.26;
          memo.pulse=!ready?"listen":pull?"pull":"give";
          memo.tension=cast.tension;
          memo.line=!ready?"水下换了方向，看下一股水纹。":pull?"水纹往岸边收，线松了：收线！":"水纹向外张，线绷紧：放线！";
          if(bannerAge>0&&banner&&!ready)memo.line=banner;
          if(zone===cast.peg&&ready){memo.e="收线";memo.f="放线";}
        }else{
          memo.line=fish.name+" · "+fish.points+" 分｜"+fish.remark;
          memo.pulse="land";
          if(zone===cast.peg){memo.e="记分、放流";memo.f=cast.inspect?"返回鱼篓":"看侧面";}
          if(cast.inspect)memo.line=cast.id==="third"?"它正用三只眼同时打量你：左眼看饵，中眼看评委，右眼看午饭。":fish.remark;
        }
        return memo;
      }
      memo.phase="ready";
      if(contest.casts.length===COUNT){
        memo.phase="finish";memo.line=(bannerAge>0&&banner?banner+" ":"")+"三投结束。回小满的称重桌登记。";
        if(zone?.id===TABLE.id){memo.e="登记成绩";memo.f="本轮不记";}
      }else if(PEGS.includes(zone)){
        if(contest.used.has(zone.id))memo.line=bannerAge>0&&banner?banner:"这张号票用过了。沿岸走两步，试没抛过的水纹。";
        else{
          memo.e="抛竿";memo.f="读水纹";
          memo.line=bannerAge>0&&banner?banner:({foam:"银白浪边挤了两簇泡沫。",eddy:"绿回流围出三圈大小不同的水纹。",shadow:"水底像有只手，只是竖了个大拇指。" }[zone.id]);
        }
      }else{
        memo.line=(bannerAge>0&&banner?banner+" ":"")+"沿栏依次或倒着试：①泡沫线、②绿回流、③吊机影。每处只一投。";
        if(zone?.id===TABLE.id)memo.f="退赛";
      }
      return memo;
    }
    function update({p,dt,rain,minutes,busy}={}){
      const step=Number.isFinite(dt)?cap(dt,0,.12):0;
      if(display){display.age+=step;if(display.age>1.13)display=null;}
      if(!finite(p)||busy||distance(p,TABLE)>32||Math.abs(p.y-TABLE.y)>.65){
        if(contest)clearRound("本轮未登记。离开钓区，不扣往届记录。");
        last=null;player=null;ticket=null;return null;
      }
      player=p;wetness=Number.isFinite(rain)?cap(rain,0,1):0;
      hour=Number.isFinite(minutes)?minutes/60:12;
      const zone=near(p,reach);
      bannerAge=Math.max(0,bannerAge-step);
      tickCast(step,zone);
      if(contest?.rules&&zone!==TABLE){
        clearRound("");
      }
      if(contest?.result&&distance(p,TABLE)>4.2){
        clearRound("");
      }
      if(!contest&&!zone&&distance(p,TABLE)>16.5){last=null;ticket=null;return null;}
      const view=makeView(zone);
      const sign=[view.at,view.phase,view.e,view.f,view.pulse,cast?.step].join("/");
      if(sign!==ticket){ticket=sign;serial++;}
      last={...view,serial};
      return last;
    }
    function act(message,livePlayer){
      if(!last||!finite(livePlayer)||message?.serial!==serial||message.at!==last.at||
         !["E","F"].includes(message.key)||(message.key==="E"?!last.e:!last.f))return false;
      const zone=near(livePlayer,reach),key=message.key;
      if(!zone||zone.id!==last.at)return false;
      if(!contest){
        if(zone!==TABLE)return false;
        contest={used:new Set(),casts:[],score:0,rules:key==="F",result:false};
        if(key==="E"){session++;say("");}
      }else if(contest.rules){
        if(key==="E"){contest.rules=false;session++;say("");}
        else{clearRound("");say("小满：不着急，鱼还没领到加班费。");}
      }else if(contest.result){
        clearRound("");
        if(key==="E"){contest={used:new Set(),casts:[],score:0};session++;say("");}
      }else if(cast){
        if(zone!==cast.peg)return false;
        if(cast.phase==="float"){
          if(key==="F")park("你主动把空线收回，没拉扯水下的鱼。",false);
          else if(cue()==="sink"){
            cast.phase="fight";cast.age=0;cast.lastCue="";say("");
          }else park("提早了：两下轻敲不是沉漂。下一竿看整根浮漂。",false);
        }else if(cast.phase==="fight"){
          if(!fight(key))return false;
        }else if(key==="E")park(SPECIES[cast.id].name+(cast.id==="glove"?"，记分后已放进岸边回收筐。":"，记分后已送回原来的水纹。"),true);
        else{cast.inspect=!cast.inspect;say("");}
      }else if(zone===TABLE){
        if(key==="E"){if(!confirm())return false;}
        else clearRound("没登记的成绩不入册。保留往届记录。");
      }else if(key==="E"){
        if(contest.used.has(zone.id)||contest.used.size>=COUNT)return false;
        startCast(zone);
      }else{
        say({foam:"小满：银鱼先回身蹭你一下，往外冲再给线。",eddy:"小满：三眼回头比别人快；每次水纹张开先放。",shadow:"小满：没鱼尾浪也别急，今早有只上夜班的手套刚掉下去。"}[zone.id]);
      }
      // A second click/repeated mobile packet cannot act on the next phase.
      ticket=null;last=null;serial++;
      return true;
    }
    return Object.freeze({
      update,act,relocate,record,view:()=>last,world,
      district:()=>({rain:wetness,hour,record:record()}),
      takeLedger:()=>{const held=dirty;dirty=null;return held;},
      takeSound:()=>{const held=sound;sound=null;return held;}
    });
  }
  return Object.freeze({ID,WATER,V,PAR,MARK,SPAWN,TABLE,ACCESS,PEGS,SPECIES,RAMP_WIDTH,near,sanitize,create});
});
