/* Night market. The Worker owns proximity and the civil clock. Offers do
 * not stop walking. Only the person at the named stall can answer a cue. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleNightStory=api;
})(typeof window==="undefined"?globalThis:window,function(){
  "use strict";

  const SITES=Object.freeze({screen:"巨幕",tea:"茶摊",dance:"舞圈",mic:"酒馆歌台",ring:"杂技台",balcony:"雨棚角"});
  const ARTISTS=["dance","ring","mic"];
  const STREET=new Set(["dance","ring","voice","answer","props","vote"]);
  const LEADS=["voice","drum","crowd"],VOICES=["阿禾","手鼓","观众"];
  const TAIL={voice:"抬头看，末班车上有个月亮",drum:"笃笃、笃，留个位子给月亮",crowd:"莫挤嘛，让月亮也坐下来"};
  const BEAT=1.8;
  const CUP="纸杯里的副歌",PLAY="凌晨两点，整条街是舞台";
  const SHOWS=["square","lanes"];
  // A change of billing changes the actual route and the live order,
  // not just a line in the closing announcement.
  const ORDERS={caption:["screen","dance"],jingle:["dance","screen"],
    torch:["ring","mic"],guitar:["mic","ring"]};
  const SCORE=["gain","bulbs","steps","light","band","take","flow","curtain"];
  const trialBit=site=>1<<ARTISTS.indexOf(site);
  function loadScore(l){
    const show=pick(l.show,SHOWS),route=pick(l.route,SHOWS);
    const order=pick(l.order,route==="square"?["caption","jingle"]:["torch","guitar"]);
    let stage=validInt(l.stage,8);
    const marks=validInt(l.marks,7);
    if(stage===8&&show)return {show,route:show,stage,marks:7,order:route===show?order:""};
    if(stage===8)stage=7;
    if(stage>0)stage=marks===7?Math.max(2,stage):1;
    if(stage>=3&&!route)stage=2;
    if(stage>=4&&!order)stage=3;
    return {show,route:stage>=3?route:"",order:stage>=4?order:"",stage,marks:stage?marks:0};
  }
  const TUNES=["EEF","EFF","FEF","FFE","EFE","FEE"];
  const tone=key=>key==="E"?"高":"低";
  const notes=tune=>Array.from(tune,tone).join("·");
  const validInt=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max?n:0;
  const pick=(s,options)=>options.includes(s)?s:"";
  const seconds=n=>Number.isFinite(n)&&n>=0?n:0;
  const isNight=m=>Number.isFinite(m)&&m>=0&&m<1440&&(m>=1080||m<180);
  const blank=(target="")=>card("","","","",target);
  function card(title,line,e="",f="",target="",act=null){
    return {title,line,e,f,target,act};
  }
  function load(raw,seed){
    const l=raw?.v===1?raw:{};
    const night=validInt(l.night,1e8);
    const singer=pick(l.singer,["guest","corner"]),mix=pick(l.mix,["cup","rain"]);
    const tune=pick(l.tune,TUNES);
    const cup=tune&&validInt(l.firstNight,night)?validInt(l.cup,5):0;
    // A corrupt track must not suppress a different performer's booking.
    const step=!mix&&cup>=4?3:!singer&&cup===5?4:cup;
    return {v:1,revision:validInt(l.revision,1e9),
      rng:validInt(l.rng,0xffffffff)||(Math.imul((seed>>>0)^0x91bb4b59,0x9e3779b1)>>>0)||1,
      night,dark:!!night&&l.dark===true,
      ...loadScore(l),
      cup:step,tune:step?tune:"",firstNight:step?l.firstNight:0,
      singer:step===5?singer:"",mix:step>=4?mix:"",
      last:pick(l.last,ARTISTS),opening:pick(l.opening,ARTISTS),prior:pick(l.prior,ARTISTS),
      heard:validInt(l.heard,7),cool:Math.min(35,seconds(l.cool)),
      dancer:pick(l.dancer,["red","blue"]),lead:pick(l.lead,LEADS)};
  }

  function create({seed=Math.random()*4294967296,ledger}={}){
    const data=load(ledger,seed);
    let at="",near=false,busy=false,rain=0,night=false,dirty=false;
    let offer=null,game=null,receipt=null,spread=0,sync=false,daylight=0;
    let wayfinding=null,flowRun=0;
    let closed=true,noteSeq=0,selected="",track=ledger?.v===1?pick(ledger.track,["show","cup"]):"";
    function random(){
      let n=data.rng;
      n^=n<<13;n^=n>>>17;n^=n<<5;
      data.rng=n>>>0;
      return data.rng/4294967296;
    }
    function takeLedger(){
      if(!dirty)return null;
      dirty=false;
      data.revision++;
      return {...data,track,cool:offer?Math.max(12,data.cool):data.cool};
    }
    function finish(title,line,target=""){
      data.cool=Math.max(data.cool,12);
      selected="";game=null;receipt={at,title,line,target,ttl:5};dirty=true;
    }
    function release(){
      offer=null;
      data.cool=12+random()*9;
      dirty=true;
    }
    function shift(dark,dt){
      // Reload starts in the morning. A single default clock frame must
      // not turn a resumed evening into a new opening at the same hour.
      if(!dark&&data.dark){
        daylight+=dt;
        if(sync||daylight>=2){data.dark=false;dirty=true;}
      }else daylight=0;
      if(dark&&!data.dark){
        data.dark=true;data.night++;
        data.prior=data.opening||data.prior;data.opening="";data.heard=0;
        data.cool=0;dirty=true;
      }
      if(dark)sync=true;
      night=dark;
    }
    function schedule(crowd,free){
      // A three-act bag avoids streaks. The weather, the local crowd and
      // the player's position bias the draw but never fix the whole order.
      const available=ARTISTS.filter(free);
      if(!available.length)return;
      // A duet can reserve the sole performer who wasn't last night's
      // opener or closer. Preserve cooldown, then prefer avoiding an
      // immediate repeat over avoiding a repeated opening.
      const fresh=available.filter(id=>id!==data.last);
      const openers=fresh.filter(id=>data.opening||id!==data.prior);
      const candidates=openers.length?openers:fresh.length?fresh:available;
      let choices=candidates.filter(id=>!(data.heard&(1<<ARTISTS.indexOf(id))));
      if(!choices.length){choices=candidates;data.heard=0;}
      const weight=id=>(id===at?3:1)*(id==="mic"&&rain>.33?3:1)*
        (id==="dance"&&crowd>=12?2:1);
      let n=random()*choices.reduce((total,id)=>total+weight(id),0);
      const id=choices.find(site=>(n-=weight(site))<0)||choices[0];
      offer={site:id,ttl:38+random()*10};
      data.last=id;data.opening||=id;data.heard|=1<<ARTISTS.indexOf(id);
      dirty=true;
    }
    function start(kind,more={}){
      game={kind,site:at,elapsed:0,round:0,hits:0,note:"",...more};
      // Increments identify individual sounds, including equal adjacent
      // notes. Sampling view() or forwarding paused frames must be silent.
      if(["sample","listen","duet","band"].includes(kind))noteSeq++;
      receipt=null;
    }
    function pattern(){
      const first=random()<.5?"E":"F",second=first==="E"?"F":"E";
      return [first,second,random()<.5?first:second];
    }
    function chooseDancer(red,line){
      data.dancer=red?"red":"blue";
      finish("街舞抢拍 · "+(red?"红帽":"蓝帽")+"接场",line);
    }
    function beat(){
      if(game?.guided)return {phase:.5,open:true};
      const phase=Math.min(1,(game?.elapsed||0)/BEAT);
      return {phase,open:phase>=.31&&phase<=.85};
    }
    function hit(key){
      const g=game,good=beat().open&&key===g.sequence[g.round];
      if(g.guided&&!good){g.note="看手势";return;}
      if(good)g.hits++;
      g.note=good?"稳！":!key?"漏拍":!beat().open?(beat().phase<.31?"早了":"晚了"):"跟反啦";
      if(g.kind==="band")noteSeq++;
      g.elapsed=0;
      g.round++;
      if(g.round!==g.sequence.length)return;
      if(g.kind==="dance"){
        const red=g.hits>=2?g.sequence[0]==="E":g.sequence[0]!=="E";
        chooseDancer(red,g.hits+"/3 拍。"+(g.hits>=2?"圈子替你让出正中。":"蓝牙音箱都跳得比我齐！"));
      }else if(g.kind==="steps"||g.kind==="light"||g.kind==="band"){
        if(g.hits!==g.sequence.length)start("take",{part:g.kind,parts:g.sequence});
        else if(g.kind==="steps")stamp("帽子往左转，两排人给你留出一条道。");
        else advance(g.kind==="light"?"热气变成了巨幕上的月亮。":"底鼓停了半拍，整条街齐声接上。");
      }else if(g.kind==="ring"){
        spread=g.hits===1?2.5:6;
        finish("熊师傅 · "+(g.hits?"落手":"救场"),g.hits?"接得巴适！我终于能腾手喝口茶。":"地板也是我搭档，一起练了十几年咯！");
      }
    }
    function join(){
      const id=offer.site;
      release();
      if(id==="dance")start("dance",{sequence:pattern()});
      if(id==="ring")start("props");
      if(id==="mic")start("voice",{voice:0});
    }
    function street(g){
      switch(g.kind){
        case "vote":return card("街舞抢拍 · 围圈投票","红帽跳锁舞，蓝帽踩碎步。谁先来？","红帽","蓝帽","",
          key=>chooseDancer(key==="E","票落定了！下一轮跟着帽子的方向让道。"));
        case "props":return card("熊师傅 · 临时搭档","哪件抛给你？灯笼走高，折扇贴地。","纸灯笼","红折扇","",
          key=>start("ring",{sequence:[key]}));
        case "dance":
        case "ring":{
          const high=g.sequence[g.round]==="E",dance=g.kind==="dance";
          const cue=dance?(high?"红帽抬手":"蓝帽滑步"):(high?"灯笼过顶":"折扇落地");
          return card(dance?"街舞抢拍 · "+(g.round+1)+"/3":"熊师傅 · 看落点",
            (g.note?g.note+" · ":"")+cue+" · "+(beat().open?"现在接！":"等亮拍"),
            dance?"抬手":"高接",dance?"滑步":"低接","",hit);
        }
        case "voice":return card("路口合唱 · 选主声部","阿禾：这回，谁唱第一句？","选"+VOICES[g.voice],"换人","",
          key=>{if(key==="E")start("answer",{voice:g.voice});else g.voice=(g.voice+1)%3;});
        case "answer":{
          const tea=(g.voice===1)===(g.round===1);
          return card("路口合唱 · "+(g.round+1)+"/2",(g.note||"阿禾：")+
            (tea?"竹椅那排，接一声！":"屋檐下的，接一句！"),"茶摊","雨棚角","",key=>{
              if((key==="E")!==tea){g.note="没人应！";return;}
              if(g.round++===0){g.note="接上了！";return;}
              data.lead=LEADS[g.voice];finish("合唱 · "+VOICES[g.voice]+"领唱",TAIL[data.lead]);
            });
        }
      }
    }
    function invite(){
      const labels={
        dance:["街舞抢拍","红帽：进来抢三拍，还是站边上选人？","入圈","投票"],
        ring:["杂技缺搭档","熊师傅：接个抛，还是帮忙给娃儿腾地？","搭档","让出落点"],
        mic:["路口合唱","阿禾：茶摊和雨棚都在等一个起音。","领唱","听歌"]
      };
      return card(...labels[at],"",key=>{
        if(key==="E")return join();
        const id=offer.site;release();
        if(id==="dance")start("vote");
        if(id==="ring"){spread=5;finish("熊师傅 · 谢幕","谢你让条路，倒着走也不撞茶碗啦。");}
        if(id==="mic")finish("阿禾 · 清唱",TAIL[data.lead||"voice"]);
      });
    }
    // The paper cup is a second, independent score. Its first night runs
    // from supper to last call, not to midnight. Only a new service opens
    // the duet. A cancelled bar never erases an already recorded phrase.
    function cupStop(){
      if(!night)return "";
      if(data.cup===0)return "tea";
      if(data.cup===1)return "balcony";
      if(data.cup===2&&data.night===data.firstNight)return "";
      return data.cup<5?"mic":"";
    }
    function nextCup(){
      return data.cup>0?cupStop():"";
    }
    function reading(){
      if(game?.kind!=="sample"&&game?.kind!=="listen")return "";
      const t=game.elapsed%4.4;
      const key=game.tune[Math.floor(t/1.1)];
      return key&&t%1.1<.86?key:"";
    }
    function cupAtStop(){
      switch(data.cup){
        case 0:return card(CUP,"梅嬢：杯子是空的。你把耳朵凑过去嘛。","贴耳听","","",
          ()=>start("sample",{tune:TUNES[Math.floor(random()*TUNES.length)]}));
        case 1:return card("梅嬢 · 雨棚角","雨点会学人讲话。哪三声是杯底那句？","敲三声","重听","",
          key=>start(key==="E"?"ear":"listen",{tune:data.tune}));
        case 2:return card("第二夜 · 酒馆歌台","阿禾：婆婆耳背。我唱高，你就唱低，反过来也行。","对唱","听原句","",
          key=>start(key==="E"?"duet":"listen",{tune:data.tune}));
        case 3:return card("阿禾 · 把两夜混在一起","保留茶杯的干脆，还是让雨棚沙沙垫底？","敲杯版","雨棚版","",key=>{
          data.mix=key==="E"?"cup":"rain";data.cup=4;dirty=true;
        });
        case 4:return card("阿禾 · "+(data.mix==="rain"?"雨棚版":"敲杯版"),data.show==="square"?"上你留给老街的巨幕，还是只唱给婆婆？":data.show==="lanes"?"跟走街队唱到天亮，还是就在婆婆这桌？":"婆婆收摊了。你说，唱给整条街还是就这桌？","请她压轴","留在街角","",key=>{
          data.singer=key==="E"?"guest":"corner";data.cup=5;
          finish(CUP,data.singer==="guest"?"阿禾：压轴最后一排，给我留张竹椅。":"梅嬢：音箱放小，今夜我坐第一排。");
        });
      }
    }
    function sing(g){
      switch(g.kind){
        case "sample":
        case "listen":{
          const key=reading(),first=g.kind==="sample";
          return card("杯底录音 · "+(key?tone(key)+"音":"停一拍"),"筷子敲杯沿："+notes(g.tune)+"。再循环一遍。",first?"记下曲子":"回去试试","从头听","",k=>{
            if(k==="F"){g.elapsed=0;noteSeq++;return;}
            if(!first){game=null;return;}
            data.tune=g.tune;data.cup=1;data.firstNight=data.night;
            finish(CUP,"录音里有人在雨棚角问：最后一把伞谁的？","balcony");
          });
        }
        case "ear":
        case "duet":{
          const duet=g.kind==="duet",call=g.tune[g.round];
          const right=duet?(call==="E"?"F":"E"):call;
          const title=(duet?"阿禾 · 反声对唱":"雨棚角 · 辨音")+" "+(g.round+1)+"/3";
          return card(title,g.note||(duet?"她唱"+tone(call)+"音。另一声是你的。":"敲出杯底原句。已经敲了："+(notes(g.tune.slice(0,g.round))||"…")),
            duet?"唱高":"高音",duet?"唱低":"低音","",k=>{
            if(k!==right){g.note=duet?"两人撞调了，试试另一声。":"檐下是回声。杯底原句："+notes(g.tune);return;}
            g.note="";
            if(duet)noteSeq++;
            if(++g.round<3)return;
            if(duet){
              data.cup=3;game=null;dirty=true;
            }else{
              data.cup=2;
              const ready=data.night!==data.firstNight;
              finish(CUP,ready?"阿禾在酒馆歌台等你接下半句。":"阿禾写在伞柄上：明晚六点后，酒馆见。",ready?"mic":"");
            }
          });
        }
      }
    }
    function cupHint(){
      if(data.cup===2&&data.night===data.firstNight)
        return "阿禾约了下一夜。过了白天，18:00 再来。";
      if(data.cup===5)return data.singer==="guest"?"阿禾把压轴名额写在了杯沿。":"梅嬢坐在茶摊，给阿禾打着小拍子。";
      return "";
    }
    // Long score: invitation, free-order rehearsal, decision, booking,
    // two live calls in the chosen order, audience movement and curtain.
    function showStop(){
      const square=data.route==="square";
      switch(data.stage){
        case 1:return ARTISTS.find(id=>!(data.marks&trialBit(id)));
        case 2:return "screen";
        case 3:return square?"tea":"balcony";
        case 4:case 5:return ORDERS[data.order][data.stage-4];
        case 6:return square?"balcony":"dance";
        case 7:return square?"screen":"tea";
        default:return "";
      }
    }
    function showHere(){
      if(!data.stage||data.stage===8)return at==="screen";
      if(data.stage===1)return ARTISTS.includes(at)&&!(data.marks&trialBit(at));
      return at===showStop();
    }
    function onward(){
      if(!night&&data.stage>1&&data.stage<8)return "18:00 后去"+SITES[showStop()]+"。";
      return "到"+SITES[showStop()]+"。";
    }
    function advance(line){
      data.stage++;
      if(offer?.site===showStop())release();
      finish(PLAY,line+onward(),showStop());
    }
    function stamp(line){
      data.marks|=trialBit(at);
      if(data.marks===7){advance("三枚章到齐。");return;}
      finish("小檀 · 彩排盖章",line+onward(),showStop());
    }
    function book(route){
      data.route=route;data.order="";data.stage=3;
      finish(PLAY,route==="square"?"小檀：买下两点档的，竟然是梅嬢。去茶摊问。":
        "巨幕照播广告。到雨棚角，给小巷排一条路。",showStop());
    }
    function trial(){
      switch(at){
        case "dance":return card("试舞 · 红蓝错步","红帽：抬手，滑步。跟我抢三拍，失手也能补。","跟上","","",
          ()=>start("steps",{sequence:pattern()}));
        case "ring":return card("试灯 · 熊师傅","两把扇，一把翻两盏。替我点齐三只灯笼。","接扇","","",
          ()=>start("bulbs",{lamps:2}));
        case "mic":return card("试音 · 阿禾","锅盖响过人声了。把两路音量都调到二格。","调台","","",
          ()=>start("gain",{voice:0,drum:3}));
      }
    }
    function coda(){
      if(data.singer==="guest")return "阿禾敲响纸杯。最后一排，梅嬢举起了竹椅。";
      if(data.singer==="corner")return "广场安静半拍，街角传来一声清脆的敲杯。";
      return data.lead?TAIL[data.lead]:"整条街敲起碗沿，末班车开进了副歌。";
    }
    function showAtStop(){
      const square=data.route==="square";
      if(data.stage===0)return card(PLAY,"小檀：两点的散场秀让给锅底广告了。帮我们抢救一下？",
        night?"补彩排":"领工牌","","",()=>{
          data.stage=1;
          finish("小檀 · 一张空工牌","试舞、试灯、试音，各盖一枚章。顺序随你。",showStop());
        });
      if(data.stage===1)return trial();
      if(!night)return card(PLAY,data.stage===8?"节目单已经贴好，18:00 后来返场。":"彩排记着呢。18:00 开场，再来这里。");
      switch(data.stage){
        case 2:return card("小檀 · 两种开场","跟店家换半分钟，还是拆掉舞台，带观众走街？","换巨幕","走小巷","",
          key=>book(key==="E"?"square":"lanes"));
        case 3:return square?
          card("梅嬢 · 半分钟","女儿两点下夜班。我只想她看见那句「锅里有饭」。","打在屏上","唱成广告","",key=>{
            data.order=key==="E"?"caption":"jingle";
            advance(key==="E"?"字幕先亮，广告变布景。":"先唱再亮灯，舞步当配乐。");
          }):
          card("小檀 · 一条路两头走","举纸灯钻去小巷，还是跟着琴声拐进酒馆？","灯笼开路","吉他开路","",key=>{
            data.order=key==="E"?"torch":"guitar";
            advance(key==="E"?"茶摊让出一条灯廊。":"酒馆开窗，吉他先走。");
          });
        case 4:case 5:{
          const light=at==="screen"||at==="ring";
          const high=data.order==="caption"||data.order==="torch";
          if(light)return card("开演 · "+SITES[at]+"控灯",square?"把巨幕的蒸汽接成月亮。看颜色，亮拍再换。":
            "跟着伞尖换灯，让人群认得回头的路。","接灯","","",
            ()=>start("light",{sequence:high?["E","F","E"]:["F","E","F"]}));
          return card("开演 · "+SITES[at]+"领拍",data.singer==="guest"?"阿禾带来了纸杯。听她的三声，跟着接。":
            "小檀抬手就是掌声，压手就是跺脚。","接拍","","",
            ()=>start("band",{sequence:data.singer==="guest"?Array.from(data.tune):pattern()}));
        }
        case 6:return card("小檀 · 别把路挤住","金灯去茶摊竹椅旁，青灯去雨棚角。两队分开走，别堵末班车。","领路","","",()=>{
          const dry=rain<.33;
          const sizes=square?[4,8]:[8,4],tea=dry?8:4,canopy=dry?4:8;
          // Transient choreography, not progress: a completed command can
          // still be walking while the player heads to the curtain.
          wayfinding={id:++flowRun,route:data.route,groups:sizes.map(count=>({count,to:""})),state:"live",time:0};
          start("flow",{tea,canopy,sizes});
        });
        case 7:return card(square?"巨幕 · 最后半分钟":"茶摊 · 收队前一首",
          square?"锅底广告的热气里，冒出一行字：小檀，锅里有饭。":"绕回茶摊，正好望见巨幕：小檀，锅里有饭。","请她谢幕","","",
          ()=>start("curtain"));
        case 8:return card(data.show==="square"?"返场 · 巨幕夜秀":"返场 · 流动灯廊",
          coda(),"再听尾声",data.show==="square"?"改排走街":"改排巨幕","",key=>{
            if(key==="F")book(data.show==="square"?"lanes":"square");
            else start("curtain",{replay:true});
          });
      }
    }
    function perform(g){
      switch(g.kind){
        case "bulbs":return card("熊师傅 · 翻灯", [4,2,1].map(bit=>g.lamps&bit?"亮":"暗").join(" · ")+"，左右各翻相邻两盏。","翻左中","翻中右","",key=>{
          g.lamps^=key==="E"?6:3;
          if(g.lamps===7)stamp("灯笼照亮了对面的三张笑脸。");
        });
        case "gain":return card("阿禾 · 两路各调到 2","人声 "+g.voice+" / 锅盖 "+g.drum+"，每路四档循环。","人声升","锅盖降","",key=>{
          if(key==="E")g.voice=(g.voice+1)%4;else g.drum=(g.drum+3)%4;
          if(g.voice===2&&g.drum===2)stamp("锅盖落下，刚好是她的鼓点。");
        });
        case "steps":case "band":case "light":{
          const labels=g.kind==="light"?["金灯","青灯"]:g.kind==="steps"?["抬手","滑步"]:["拍手","跺脚"];
          const next=labels[g.sequence[g.round]==="E"?0:1];
          const title=(g.guided?"手势补场":g.kind==="light"?"控灯":"接拍")+" · "+(g.round+1)+"/3";
          return card(title,(g.note?g.note+" · ":"")+next+" · "+(g.guided?"跟随手势":beat().open?"现在！":"等亮拍"),...labels,"",hit);
        }
        case "take":return card("熊师傅 · 当场救场","我来转两圈拖住时间。再试，或者看我的手势慢慢接。","重试","手势接力","",
          key=>start(g.part,{sequence:g.parts,guided:key==="F"}));
        case "flow":{
          const count=g.sizes[g.round];
          return card("领路 · "+count+" 人一队",(g.note||"")+"茶摊余 "+g.tea+" 位，雨棚余 "+g.canopy+" 位。","茶摊","雨棚角","",key=>{
            const tea=key==="E",place=tea?"tea":"canopy";
            if(count!==g[place]){
              spread=3;g.note="要整桌，换个去处。";return;
            }
            wayfinding.groups[g.round].to=tea?"tea":"canopy";
            g[place]-=count;g.round++;g.note="";
            if(g.round===2){
              wayfinding.state="sent";wayfinding.time=0;
              spread=5;advance("两队已经认准灯线，顺着边走。");
            }
          });
        }
        case "curtain":{
          const square=(g.replay?data.show:data.route)==="square";
          if(!g.round)return card("小檀 · 她终于读完了","妈，你买了半分钟，就为喊我回家吃饭啊？","递麦","","",()=>{g.round++;});
          if(g.round===1)return card("梅嬢 · 最后一排",square?"我怕你下班还低头看手机。抬头嘛，大得很。":
            "你们把台子搬到我门口，省了我半条街的路。","接尾声","","",()=>{g.round++;});
          return card(square?"全场 · 巨幕返照":"全街 · 一桌一盏",coda(),"谢幕","","",()=>{
            data.show=square?"square":"lanes";data.stage=8;
            finish(PLAY,square?"从今夜起，两点的巨幕留给街艺人。":"从今夜起，街灯跟着走街队一盏盏亮。");
          });
        }
      }
    }
    function reserved(site){
      return site===cupStop()||(data.stage>2&&data.stage<8&&site===showStop());
    }
    function currentTarget(){
      const first=track==="cup"?nextCup():showStop();
      return first||showStop()||nextCup()||offer?.site||(!data.stage?"screen":"");
    }
    function doorstep(){
      const show=showHere(),cup=at===cupStop(),event=offer?.site===at;
      if(show&&(cup||event)){
        if(selected==="show")return showAtStop();
        if(selected==="other")return cup?cupAtStop():invite();
        return card(SITES[at]+" · 两边都在招手",cup?"小檀来排演出。另一边，阿禾留了段旋律。":
          "工牌上还缺一枚章，也可以先看街头的热闹。","排演出",cup?"听纸杯":"街头助兴","",
          key=>{selected=key==="E"?"show":"other";});
      }
      if(show)return showAtStop();
      if(cup)return cupAtStop();
      if(event)return invite();
    }
    function prompt(){
      if(!near||busy)return blank();
      if(closed)return at?card(SITES[at]+" · 收摊了","演员在休息。06:00 彩排，18:00 开场。"):blank();
      if(game)return street(game)||sing(game)||perform(game);
      if(receipt)return card(receipt.title,receipt.line,"知道了","",receipt.target,()=>{receipt=null;});
      const local=at&&doorstep();
      if(local)return local;
      const target=currentTarget();
      if(!at)return blank(target);
      if(!night)return card(SITES[at]+" · 试音","演出 18:00 开场，凌晨三点收摊。","","",target);
      if(at==="mic"&&data.lead)return card("阿禾 · 返场",TAIL[data.lead],"","",target);
      if((at==="tea"||at==="balcony"||at==="mic")&&cupHint())
        return card(CUP,cupHint(),"","",target);
      return card(SITES[at],target?"这阵掌声从"+SITES[target]+"那边来。":"下一轮还在换场，先逛逛。","","",target);
    }
    function view(){
      const {title,line,e,f,target}=prompt();
      const g=game,b=beat();
      const answer=g?.kind==="answer"?((g.voice===1)===(g.round===1)?"tea":"balcony"):"";
      const note=reading()||(g?.kind==="duet"?g.tune[g.round]:"")||
        (g?.kind==="band"&&data.singer==="guest"&&b.open?g.sequence[g.round]:"");
      const world={show:data.show,route:data.route,stage:data.stage,order:data.order,marks:data.marks,nightOrdinal:data.night,
        lamps:g?.lamps??0,audition:g?.kind==="gain"?g.voice:null,backing:g?.drum??null,
        singer:data.singer,mix:data.mix,noteSeq,note:note?note==="E"?"high":"low":"",lead:data.lead,dancer:data.dancer,spread:spread>0,
        event:g?(STREET.has(g.kind)?g.site:""):offer?.site||"",cue:g?.sequence?(g.sequence[g.round]==="E"?"high":"low"):"",
        focus:g?.site||"",response:answer||(g?.kind==="flow"?(g.sizes[g.round]===g.tea?"tea":"balcony"):""),
        light:g?.kind==="light"?(g.sequence[g.round]==="E"?"gold":"cyan"):"",beat:b.phase,pulse:!!g?.sequence&&b.open};
      if(wayfinding){
        const {id,route,groups,state}=wayfinding;
        world.flow={id,route,state,groups:groups.map(({count,to})=>({count,to}))};
      }
      return {at,title,line,e,f,target,world};
    }
    function act(key,expectedAt=at){
      if(!at||busy||expectedAt!==at)return false;
      const p=prompt();
      if(!p.act||!(key==="E"?p.e:key==="F"?p.f:""))return false;
      if(!receipt){
        if(game)track=SCORE.includes(game.kind)?"show":STREET.has(game.kind)?track:"cup";
        else if(showHere()&&selected!=="other")track="show";
        else if(at===cupStop())track="cup";
      }
      p.act(key);
      if(offer&&reserved(offer.site))release();
      return true;
    }
    function update(frame={}){
      const dt=seconds(frame.dt);
      const minute=frame.clock?.minutes;
      if(Number.isFinite(minute)&&minute>=0&&minute<1440){
        closed=minute>=180&&minute<360;
        shift(isNight(minute),dt);
      }
      near=frame.near===true;
      busy=frame.busy===true;
      rain=seconds(frame.rain);
      const site=near&&!busy&&typeof frame.at==="string"&&Object.hasOwn(SITES,frame.at)?frame.at:"";
      if(site!==at||closed)selected="";
      at=site;
      const crowd=Number.isFinite(frame.crowd)?frame.crowd:8;
      spread=Math.max(0,spread-dt);
      data.cool=Math.max(0,data.cool-dt);
      if(receipt&&(closed||receipt.at!==at||(receipt.ttl-=dt)<=0))receipt=null;
      if(offer&&(!near||!night||busy||crowd<3||reserved(offer.site)||(offer.ttl-=dt)<=0))release();
      if(game&&(closed||game.site!==at||(!night&&!(data.stage===1&&SCORE.includes(game.kind))))){
        if(STREET.has(game.kind))release();
        if(game.kind==="flow"){wayfinding.state="cancelled";wayfinding.time=0;}
        game=null;
      }
      if(wayfinding&&wayfinding.state!=="live"&&((wayfinding.time+=dt)>90||!night))wayfinding=null;
      if(game){
        const previous=game.elapsed;
        game.elapsed+=dt;
        if((game.kind==="listen"||game.kind==="sample")&&
           Math.floor(game.elapsed/1.1)!==Math.floor(previous/1.1))noteSeq++;
        while(game?.sequence&&!game.guided&&game.elapsed>=BEAT){
          const rest=game.elapsed-BEAT;hit("");
          if(game)game.elapsed=rest;
        }
      }
      if(!offer&&!game&&!receipt&&near&&night&&!busy&&crowd>=3&&!data.cool)
        schedule(crowd,id=>!reserved(id));
      return view();
    }
    return Object.freeze({update,act,view,takeLedger});
  }
  return Object.freeze({create,SITES,isNight});
});
