/* City Shuttle · night shift / underground. Worker owns all movement gates, game
   clocks and tickets. Nothing here writes to the phone wallet or the city save. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-rail-cast.js"):root.CityShuttleRailCast);
  if(node)module.exports=api;
  if(root)root.CityShuttleRailEvents=api;
})(typeof window!=="undefined"?window:globalThis,function(Cast){
  "use strict";

  const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
  const exists=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
  const range=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
  const close=(p,q,r=2.75)=>exists(p)&&exists(q)&&range(p,q)<=r&&Math.abs(p.y-q.y)<=1.18;
  const direction=(p,q)=>{
    const a=Math.atan2(q.x-p.x,p.z-q.z)-(p.yaw||0);
    const turn=(Math.round(a*4/Math.PI)%8+8)%8;
    return ["↑ 前方","↗ 右前","→ 向右","↘ 右后","↓ 回头","↙ 左后","← 向左","↖ 左前"][turn]+
      " "+Math.max(1,Math.round(range(p,q)))+"m"+(q.y>p.y+1.4?" 上楼":q.y<p.y-1.4?" 下楼":"");
  };
  const QUESTS={
    crystal:{
      title:"晶核大劫案",intro:"矿灯工帮封了光轨。有人把暗河算进了自家水电费。",
      places:["矿场站","矿灯调频台","暗河账箱","三棱晶核","断桥矿车","工帮站台"],
      story:["","矮人老彭：小点声，紫晶一跑调全矿的人都唱高八度。","账箱漂过来了。找出是谁偷走了矿工们的夜班费。","CBD 顶楼竟用地心晶光晒被子。把三面聚光镜转回暗河！","晶核睡了。坐上小矿车，断开的桥面只有一条亮轨。","老彭：上头让咱保密，咱就印在发票背面。"],
      games:["","tune","books","mirrors","cartRun"],
      ends:["把账印成车票","送上楼顶灯秀"],reward:"余音矿灯",
      paid:["末班的每张票，都印着一行欠薪名单。","楼顶的巨幕亮了，老板自己刷出第一条弹幕。"]},
    jungle:{
      title:"失落侏罗纪暴走",intro:"巨藤认错了亲戚，搂住了车。失踪十年的博士从蘑菇后面招手。",
      places:["日照站","藤蔓网","巨菇研究棚","猴群树巢","迅猛龙鞍","丛林站台"],
      story:["","绿芽按顺序收紧。倒着解，别让它打成蝴蝶结。","博士：霸王龙蛋是斑点的，我的煮鸡蛋上写了名字！","猴王：我的合唱团还缺个低音。唱完，还你颗蛋。","蛋一响，整群恐龙都追了过来。骑上小蓝跟着萤火跑！","车站多出一张喂养证。写名字的人字很丑，爪印倒很标准。"],
      games:["","vines","eggs","monkey","raptor"],
      ends:["归还恐龙妈妈","博士陪同孵化"],reward:"发光蛋壳",
      paid:["恐龙妈妈回赠了一颗真鸡蛋，写着博士的名字。","小龙睁眼就学会了博士的第一句：还有末班车吗？"]},
    lab:{
      title:"地下黑伞实验室",intro:"红灯亮了。三层楼高的巨影堵在窗外，乘客举起一排发光手机。",
      places:["禁区站","巨影与暗门","残罐档案室","黑伞主控室","芯片与浮车","地表喷泉口"],
      story:["","巨型变异僵尸怕走音。跟车厢里的人一起，把它唱回幕布后。","巨影让开，露出黑伞门。鹅主管叼走了破罐旁一页日志。","玻璃后的伞影睁眼了，鹅主管把公章塞给你当入场券。","城市高层的秘密在芯片里。取走后只有 90 秒，先乘浮车，再沿光圈回站。","喷泉上面就是 CBD。鹅主管：你知道我加了几个晚上班吗？"],
      games:["","chorus","logs","umbrella","float"],
      ends:["喷泉冲回 CBD","站台公映"],reward:"鹅主管工牌",
      paid:["浮车借喷泉跃回灯光秀广场。全城收到了鹅主管的加班单。","芯片成了站台午夜场。最后一排坐着那个巨型僵尸。"]},
    ghost404:{
      title:"被删除者的复仇",intro:"这站没有编号。石像下有人举着告示：左袜已经报案，右袜请自首。",
      places:["无名站","失袜寄存架","穿墙单车","缝合怪祭坛","幽灵列车","幽灵月台"],
      story:["","找回被错误配成一双的袜子，石门才认得你的脚。","共享单车卡在墙里。把碎掉的轮廓拼成一辆自行车。","废案缝合怪伸平双臂。它记住了你上一局摆过的每个姿势。","灯灭时第三只手递来了一张返程票。按回声敲铃。","列车长：这里不收钱，只收一句『我记得』。"],
      games:["","socks","bike","glitch","ghostBell"],
      ends:["带大家回城","留下隐藏站"],reward:"漏帧怀表",
      paid:["废案演员拿到了工牌。那辆单车仍坚持要坐靠窗。","石像睁开一只眼：下次来，替我带一只右袜。"]},
    magma:{
      title:"710 · 熔岩夜班",intro:"管道里跑过一条绿色闪电。底舱说夜班还缺一名试灯员。",
      places:["峡谷站","绿光透管","岩浆吊桥","虫油泵房","底舱夜门","峡谷值班室"],
      story:["","让三格轨灯一起亮。","只踏亮起的三块桥板。","值班长用泵声当门铃，学给他听。","底舱的猫会替你选门牌。","熔岩把打卡纸烤得焦黄。"],
      games:["","lamps","bridge","pump","hatch"],
      ends:["替猫打卡","下班看熔岩"],reward:"夜班灯贴",
      paid:["底舱猫连任本月优秀员工。","管道在夜里还会亮，夜班猫已经睡了。"]}
  };
  // Optional evidence is at the second physical stop. Walking on leaves the
  // original route intact; a solved choice changes play, not the reward amount.
  const evidence={
    jungle:{
      entry:"摸摸彩蛋",title:"猴王的最后一枚萤果",
      intro:"蛋壳里滚出一把萤果。猴王用脚趾在地上划了条线。",
      reveal:"猴王：哎，最亮的那颗归你了。它只认第一口咬它的人。",
      decisions:["分给合唱团","喂给小蓝"],
      trade:"合唱团改唱填空。小蓝能摘岔路果，两颗抵一次失误。",
      effect:["猴群把三声唱丢了一声。你来补唱。","小蓝盯着岔路边的萤果。两颗帮它多跃一次。"],
      epilogue:["猴王学会了唱和声。","小蓝把一颗种子埋在站牌下。"]
    },
    crystal:{
      entry:"核对晶光账",title:"十二格夜班费",
      intro:"账簿夹页：工棚、暗河、顶楼分十二格光。有人偷挪了。",
      reveal:"老彭：顶楼洗衣房竟然吃了半片银河。还剩一盏灯，装哪儿？",
      decisions:["装在镜台","装在矿车"],
      trade:"镜台：单镜独立调。矿车：可提前选下一圈。",
      effect:["工棚灯亮了。三面镜子终于不再连着转。","灯装上矿车了。对准本圈后，可先按下圈方向。"],
      epilogue:["镜台有了夜班灯。","老彭把指路灯装上了末班车。"]
    },
    ghost404:{
      entry:"看轮轴残片",title:"车轮里的四格旧影",
      intro:"轮轴吐出一截乱序胶片。上排是原片，下排是废案。",
      reveal:"原来单车赶着送右袜上班。只剩一个空轨道能放回电影。",
      decisions:["保留画面","保留配乐"],
      trade:"画面：祭坛可对照原片。配乐：幽灵车自己应铃。",
      effect:["残影对上了。缝合怪终于肯照镜子。","那段哼唱回来了。末班车认得这一段。"],
      variants:[
        {ends:["上映旧胶片","留一间放映厅"],paid:["乘客们在片尾找回了自己的名字。右袜也有单独一行。","空月台成了午夜放映厅，石像从此轮班放映。"]},
        {ends:["带合唱团回城","留下午夜电台"],paid:["地面首班车响起了废案合唱。没人记得谁先起了头。","零点的隧道变成电台，单车铃是唯一的报时声。"]}
      ]
    },
    lab:{
      entry:"听鹅日志",title:"两条录音，一份口供",
      intro:"日志背面藏着鸟喙划痕。红轨是警报，青轨是证人。",
      reveal:"鹅主管：巨影替我顶了十年夜班。我只是不敢署名。",
      decisions:["公开证词","匿名保留"],
      trade:"公开：乘客接唱三拍。匿名：浮车多两次防坠。",
      effect:["广播已开。主控室里，乘客会接唱第 2、4、6 拍。","录音已消音。鹅主管给浮车悄悄加了两只救生垫。"],
      epilogue:["广播里响起了巨影的真名。","名单上只有一枚鹅掌印。"]
    }
  };
  // One fruit per distinct gate, even after a failed leap. It never sits in
  // the correct path, so collecting a pair is a deliberate detour.
  const berryLane=r=>r.mask&(1<<r.step)?0:1+(r.answer[r.step]+r.step%2)%3;
  const waveMatch=d=>d.base.every((v,i)=>v+d.overlay[i]===4);
  function waveHint(d){
    const shifted=d.overlay.slice();
    for(let i=0;i<shifted.length;i++){
      if(waveMatch({base:d.base,overlay:shifted}))return i?"向左移 "+i+" 列。":"对齐了，试听。";
      shifted.push(shifted.shift());
    }
    return "先翻转一次青轨。";
  }
  function openEvidence(id,rng){
    const d={id,turns:0,solved:false,note:""};
    if(id==="jungle"){
      d.initial=9+Math.floor(rng()*3);d.fruit=d.initial;d.losses=0;
    }else if(id==="crystal")d.units=shuffled([1,3,8],rng);
    else if(id==="ghost404"){
      d.frames=shuffled([0,1,2,3],rng);
      const swaps=d.frames.reduce((sum,v,i)=>sum+d.frames.slice(i+1).filter(x=>x<v).length,0);
      if(swaps<3)d.frames.reverse(); // 3–6 adjacent swaps are always enough.
    }else if(id==="lab"){
      d.base=shuffled([0,1,2,3,4],rng);
      const code=d.base.map(n=>4-n),j=1+Math.floor(rng()*4);
      d.overlay=code.slice(j).concat(code.slice(0,j));
      if(rng()<.5)d.overlay.reverse();
    }
    return d;
  }
  function examine(d,n){
    d.turns++;d.note="";
    if(d.id==="jungle"){
      d.fruit-=n;
      if(d.fruit===0){d.solved=true;return;}
      // The monkey always leaves a multiple of four when possible. All
      // initial quantities are winning positions for the first player.
      const taken=d.fruit%4||1+(d.initial+d.turns)%3;
      d.fruit-=taken;
      if(!d.fruit){
        d.losses++;d.fruit=d.initial;
        d.note="猴王赢了。再来：先拿 "+(d.initial%4)+"，之后每轮凑四颗。";
      }else{
        d.note="你拿 "+n+"，猴王拿 "+taken+"。";
        if(d.losses&&d.fruit%4)d.note+="试试拿 "+(d.fruit%4)+" 颗。";
      }
    }else if(d.id==="crystal"){
      const u=d.units;
      if(u[n-1]){u[n-1]--;u[n%3]++;}
      else d.note="这一户已经没光了。";
      d.solved=u.every(x=>x===4);
      if(!d.solved&&d.turns>8){
        const k=u.findIndex((x,i)=>x>4&&u[(i+1)%3]<=4);
        d.note="先把「"+["工棚","暗河","顶楼"][k]+"」多出来的一格送出去。";
      }
    }else if(d.id==="ghost404"){
      const a=d.frames;
      [a[n-1],a[n]]=[a[n],a[n-1]];
      const k=a.findIndex((v,i)=>v>a[i+1]);
      d.solved=k===-1;
      if(!d.solved&&d.turns>=6)d.note="镜头倒了。试换第 "+(k+1)+"、"+(k+2)+" 格。";
    }else if(d.id==="lab"){
      if(n===1)d.overlay.push(d.overlay.shift());
      if(n===2)d.overlay.reverse();
      if(n===3){
        d.solved=waveMatch(d);
        if(!d.solved)d.note="还是杂音。"+waveHint(d);
      }else if(waveMatch(d))d.note="听到一声很轻的『嘎』。试听看看。";
      else if(d.turns>5)d.note=waveHint(d);
    }
  }
  function evidenceView(d){
    const book=evidence[d.id];
    const out={title:book.title,phase:"inspect",exitLabel:"放回",theme:d.id==="lab"?"red":"zine",art:null,
      detail:d.note||book.intro,actionLabels:[],prompt:"",progress:0,game:"inspect-"+d.id};
    if(d.solved)return {...out,detail:book.reveal,actionLabels:book.decisions,prompt:book.trade,progress:1};
    if(d.id==="jungle"){
      out.prompt="轮流拿 1–3 颗，拿最后一颗赢。还剩 "+d.fruit+" 颗。";
      out.actionLabels=["拿一颗","拿两颗","拿三颗"].slice(0,d.fruit);
      out.art={kind:"fruit",left:d.fruit,total:d.initial};
      out.progress=1-d.fruit/d.initial;
    }else if(d.id==="crystal"){
      out.prompt="每次顺箭头移一格，三户各 4。现有："+d.units.join("、");
      out.actionLabels=["棚→河","河→楼","楼→棚"];
      out.art={kind:"power",units:d.units.slice()};
      out.progress=d.units.filter(n=>n===4).length/3;
    }else if(d.id==="ghost404"){
      out.prompt="排回袜、车、伞、站。现在："+d.frames.map(x=>"袜车伞站"[x]).join("、");
      out.actionLabels=["换 1·2","换 2·3","换 3·4"];
      out.art={kind:"splice",frames:d.frames.slice()};
      out.progress=d.frames.filter((x,i)=>x===i).length/4;
    }else if(d.id==="lab"){
      out.prompt="调青轨，每列红＋青＝4，再试听。";
      out.actionLabels=["左移一列","翻转","试听"];
      out.art={kind:"wave",base:d.base.slice(),overlay:d.overlay.slice()};
      out.progress=d.base.filter((n,i)=>n+d.overlay[i]===4).length/5;
    }
    return out;
  }
  const CAB={dance:"全车快闪",volume:"外放怪退潮",relay:"拉环跑酷接力",bear:"停电三秒钟",cart:"地底奇物推车",knight:"公文包骑士入侵"};
  const STOCK=[
    {id:"slow",name:"慢拍糖",price:2,use:"节奏判定永久放宽"},
    {id:"hint",name:"鹦鹉贴",price:1,use:"记忆题多一次提示"},
    {id:"save",name:"云朵垫",price:3,use:"每场竞速多挡一次失误"}
  ];
  // Choices are shuffled with a per-session PRNG. A whole six-event bag must be
  // consumed before a repeat; changing station, F or E cannot reroll the draw.
  function random(seed){
    let x=(Number.isFinite(seed)?seed:Math.random()*4294967296)>>>0||0x6c8e9cf5;
    return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};
  }
  function shuffled(source,rng){
    const a=source.slice();
    for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}
    return a;
  }
  // The correct answer is the first entry here, never a fixed button in play.
  const puzzles={
    books:[
      ["账箱封条写「晚市收银」，哪笔不像晚饭？","晶光包月","两份鱼蛋","矿工宵夜"],
      ["每晚三点，谁签收了地心的小太阳？","CBD 顶楼","暗河船夫","矿灯老彭"],
      ["收据背面写『免费』，但谁的夜班费少了？","工帮","大老板","广告屏"]],
    eggs:[
      ["博士：先挑没有我名字的那颗。","斑点蛋","博士午餐","博士宵夜"],
      ["蛋壳上的爪印有三趾，追哪条路？","三趾泥印","圆形脚印","车轮印"],
      ["树上有香蕉皮，谁在哼儿歌？","猴王","霸王龙","博士"]],
    logs:[
      ["日志 404：鹅主管只学会了骂脏话。谁按掉了录音？","鹅主管","咖啡机","培养罐"],
      ["日志 405：玻璃罐已碎，绿色液体却在加班。谁还在打卡？","绿液","灯泡","工牌"],
      ["日志 406：巨影其实来办离职。公章放在哪？","鹅嘴里","伞柄上","罐底"]],
    socks:[
      ["左袜是蓝色条纹，请找它的搭档。","蓝条右袜","蓝条左袜","粉点右袜"],
      ["两只黑袜都写着左。架子上哪只被翻反了？","字是镜像","字没反","没字那只"],
      ["袜口夹着单车小票，车停在哪里？","半截墙里","车厢顶上","鞋架下方"]],
    hatch:[["底舱门牌写『710』。里面的猫喊：倒着念！","017","701","107"]]
  };
  const patterns={
    vines:{keys:["嫩芽","荆棘","卷叶"],length:4,reverse:true},
    monkey:{keys:["呜","嘎","嗷"],length:5},
    glitch:{keys:["平举","侧身","转圈"],length:5,mirror:true},
    ghostBell:{keys:["低铃","中铃","高铃"],length:4,reverse:true},
    pump:{keys:["咚","嗒","嘶"],length:3}
  };
  const pulses={
    dance:{keys:["左摆","右摆","定格"],count:5,pace:1.35},
    relay:{keys:["左环","中环","右环"],count:5,pace:1.48},
    knight:{keys:["翻滚","弹章","侧闪"],count:6,pace:1.65},
    chorus:{keys:["低音","中音","高音"],count:4,pace:1.75},
    umbrella:{keys:["避光","回声","盖章"],count:7,pace:1.54}
  };
  const dashes={
    cartRun:{keys:["左轨","中轨","右轨"],count:7,pace:1.52},
    raptor:{keys:["左跃","钻藤","右跃"],count:8,pace:1.36},
    float:{keys:["左弧","穿环","右弧"],count:8,pace:1.45},
    ghostRide:{keys:["左门","中门","右门"],count:6,pace:1.57},
    bridge:{keys:["左板","中板","右板"],count:4,pace:1.75}
  };
  const lamps=["mirrors","bike","lamps"];
  function sequence(n,rng){
    let a=[];
    while(a.length<n){
      const next=shuffled([1,2,3],rng);
      if(next[0]===a.at(-1))next.reverse();
      a.push(...next);
    }
    return a.slice(0,n);
  }
  function create({seed,world,portal,landing,ledger}={}){
    const rng=random(seed);
    let round=null,trip=null,quest=null,receipt=null,view=null,scene=null,pending=null,token=0;
    let tape=[],previous="",suppressed="",offer="",cue=null,cueId=0,muted=false;
    let stubs=4,gear=new Set(),endings=new Set(),suspended=new Map();
    let dirty=false,revision=0,declinedAt=null;
    const decisions=new Map(),decision=()=>decisions.get(quest?.id)||0;
    const known=Object.keys(QUESTS);
    if(ledger?.v===1&&Number.isSafeInteger(ledger.revision)&&ledger.revision>=0&&ledger.revision<1e9&&
      Number.isSafeInteger(ledger.stubs)&&ledger.stubs>=0&&ledger.stubs<=1e6&&
      Array.isArray(ledger.gear)&&Array.isArray(ledger.endings)){
      revision=ledger.revision;stubs=ledger.stubs;
      for(const id of STOCK.map(x=>x.id))if(ledger.gear.includes(id))gear.add(id);
      for(const id of known){
        for(const n of [1,2])if(ledger.endings.includes(id+"-"+n)){endings.add(id+"-"+n);gear.add(id);}
        const step=ledger.checkpoints?.[id];
        if(Number.isInteger(step)&&step>=1&&step<=5){
          suspended.set(id,id==="lab"?Math.min(4,step):step);
          const n=ledger.decisions?.[id];
          if(step>=3&&evidence[id]&&(n===1||n===2))decisions.set(id,n);
        }
      }
    }
    function takeLedger(){
      if(!dirty)return null;
      dirty=false;
      const checkpoints=Object.fromEntries(suspended);
      if(quest)checkpoints[quest.id]=quest.left!=null?4:quest.stage;
      const next={v:1,revision:++revision,stubs,gear:Array.from(gear),endings:Array.from(endings),checkpoints};
      if(decisions.size)next.decisions=Object.fromEntries(decisions);
      return next;
    }
    const has=id=>gear.has(id),stamp=(kind="browse-bell",pitch=1)=>{cue={kind,pitch,event:++cueId};};
    function invalidate(){token++;pending=null;}
    function settle(title,detail,context="cab",got=0){
      if(got)dirty=true;
      stubs+=got;
      receipt={title,detail:detail+(got?"　+"+got+" 票根":""),age:0,context};
      round=null;invalidate();stamp("trail-stamp",1.23);
    }
    function hint(text,good=false){
      round.note=text;round.showFor=1.45;
      stamp(good?"trail-stamp":"browse-bell",good?1.22:.74);
    }
    function advance(){
      dirty=true;quest.stage++;quest.phase="walk";quest.path=null;quest.waypoint=null;
      quest.elapsed=0;round=null;invalidate();stamp("trail-stamp",1.29);
    }
    // The player may have already started a puzzle, then walked back to the
    // evidence. Apply the same changes in place; never throw away solved steps.
    function assist(r){
      if(!r||decision()!==1)return;
      if(r.game==="monkey"){r.reveal=0;r.harmony=true;}
      if(r.game==="glitch"){r.reveal=0;r.answer=r.pattern.slice();r.original=true;}
      if(r.game==="umbrella")r.duet=true;
      if(r.game==="mirrors")r.independent=true;
    }
    function start(game){
      if(game==="ghostBell"&&decision()===2)game="ghostRide";
      const pattern=patterns[game],pulse=pulses[game],dash=dashes[game];
      const r=round={game,elapsed:0,age:0,step:0,tries:0,showFor:0,note:"",variant:"",shield:0};
      if(pattern){
        r.pattern=sequence(pattern.length,rng);
        r.answer=pattern.reverse?r.pattern.slice().reverse():pattern.mirror?r.pattern.map(x=>4-x):r.pattern.slice();
        r.reveal=3.8;
      }else if(pulse||dash){
        const spec=pulse||dash;
        r.answer=sequence(spec.count,rng);r.pace=spec.pace;
        r.shield=Number(has("save")||has("jungle"));
        if(game==="float"&&decision()===2)r.shield+=2;
        if(game==="cartRun"&&decision()===2)r.preview=true;
        if(game==="raptor"&&decision()===2){r.forage=true;r.berries=0;r.mask=0;}
        if(game==="dance"||game==="relay")r.choice=true;
        if(dash){r.position=2;r.ready=false;r.next=0;r.hit=0;}
      }else if(puzzles[game]){
        r.cards=puzzles[game].map(([ask,...answers])=>({ask,keys:shuffled(answers,rng),correct:answers[0]}));
      }else if(lamps.includes(game)){
        // The three XOR masks are independent; any draft can be repaired in ≤3 moves.
        r.bits=Math.floor(7*rng());r.moves=0;
      }else if(game==="tune"){
        r.value=2;r.target=shuffled([1,4,7],rng);
      }else if(game==="volume"){
        r.volume=4;r.track=0;r.request=1+Math.floor(2*rng());
      }else if(game==="bear"){
        r.variant=rng()<.5?"bear":"cone";
        r.target=1+Math.floor(rng()*3);
      }
      assist(r);
      invalidate();stamp("browse-bell",game==="knight"?.64:1.08);
    }
    function payOff(){
      const game=round.game;
      if(quest){
        if(game==="ghostBell"){start("ghostRide");return;}
        if(quest.stage===4&&dashes[game]&&landing){
          const finish={id:quest.id,active:true,stage:4,phase:"dash",raceProgress:1,progress:1,
            gateCount:round.answer.length,target:round.answer.at(-1),lane:round.position,finish:true,reducedMotion:!!scene?.reducedMotion};
          const target=world.dash?.(finish)?.landing;
          if(!exists(target)||!landing(target)){
            round.step=round.answer.length-1;round.age=0;
            hint("落点被挡。重过末环，或暂离后从本站继续。");return;
          }
          quest.landed=true;quest.returnAt=target;
        }
        advance();return;
      }
      const endings={
        dance:"领舞把蓝牙音箱递给了你。下一站，大家集体忘词。",
        relay:round.variant==="guide"?"乘务员终于追上来了，原来是来递接力棒的。":"最后一个拉环响了。跑酷侠转身排队补票。",
        knight:"弹回最后一枚章。骑士默默在公文包里翻出了下班申请。",
        bear:round.variant==="cone"?"锥帽们齐刷刷点了头。":"眼镜熊翻了页报纸，给你让了半个座。",
        volume:round.volume===0?"他接过耳机，车厢里只剩一片掌声。":"音量正好，全车把这首歌收藏进了助眠歌单。"
      };
      settle(CAB[game],endings[game],"cab",game==="knight"?3:game==="bear"?1:2);
    }
    function fail(reason){
      if(!quest){settle(CAB[round.game],reason);return;}
      // A stumble resets only this encounter, never an earlier solved stop.
      const game=round.game;start(game);hint(reason);
    }
    function finish(n){
      const id=quest.id,book=QUESTS[id];
      // Only a deliberate choice near the exit can call the game's verified
      // placement hook. A blocked landing neither spends the chip nor pays out.
      let origin=null;
      if(id==="lab"&&n===1){
        const landed=portal?.("finance-promenade");
        // The real Worker returns the exact accepted position and look angles.
        // A state-only host can confirm a landing without supplying a camera.
        if(landed!==true&&(!exists(landed)||![landed.yaw,landed.pitch].every(Number.isFinite))){
          quest.warning="喷泉落点被挡，选站台公映，或稍后再试。";return;
        }
        if(landed!==true&&world.fountain)origin={...landed};
      }
      const key=id+"-"+n,first=!has(id),alt=!endings.has(key);
      dirty=true;gear.add(id);endings.add(key);suspended.delete(id);
      const film=evidence[id]?.variants?.[decision()-1];
      const evidenceEnd=evidence[id]?.epilogue?.[decision()-1]||"";
      decisions.delete(id);
      quest=null;suppressed=id;declinedAt=world.anchor(id,0);
      settle(book.title,(film||book).paid[n-1]+evidenceEnd+(first?"　获得「"+book.reward+"」":""),"quest",first?5:alt?1:0);
      if(origin)receipt.fountain=origin;
    }
    function stopQuest(reason){
      const id=quest.id;
      // A live evacuation cannot be turned into a free clock freeze. On leaving
      // the sector the chip stays in its socket; stages 1–3 stay solved.
      if(quest.left!=null)quest.stage=4;
      dirty=true;suspended.set(id,quest.stage);
      suppressed="";quest=null;round=null;invalidate();
      if(reason)settle(QUESTS[id].title,reason,"quest");
    }
    function activate(id){
      const stage=suspended.get(id)||1;
      quest={id,stage,age:0,elapsed:0,phase:"walk",path:null,waypoint:null,left:null,warning:"",reenter:stage!==1};
      if(stage===5){quest.phase="end";quest.reenter=false;}
      dirty=true;suspended.delete(id);offer="";invalidate();stamp();
    }
    function drawCard(){
      if(!tape.length){
        tape=shuffled(Object.keys(CAB),rng);
        if(tape.at(-1)===previous)tape.reverse();
      }
      const game=tape.pop();previous=game;start(game);
      trip.draws++;trip.wait=0;trip.at=trip.age;trip.first??=trip.at;
    }
    function beat(r){
      const speed=(has("ghost404")?1.16:1)*(r.tries>=2?1.16:1);
      const fraction=clamp(r.age/(r.pace*speed));
      const pad=(has("slow")?.12:0)+(has("crystal")?.04:0)+(r.tries>=2?.055:0);
      return {fraction,start:.40-pad,end:.92+Math.min(.07,pad),speed};
    }
    function price(item){return Math.max(1,item.price-Number(has("magma")));}
    function buy(n){
      const item=STOCK[n-1],cost=price(item);
      if(has(item.id)||stubs<cost){
        // The cart has an honest alternative even with an empty purse.
        if(has(item.id)||!STOCK.some(x=>!has(x.id)&&stubs>=price(x))){
          settle(CAB.cart,"帮阿姨推过两节车厢。她塞来一张皱巴巴的票根。","cab",1);
        }else hint("票根不够。换件便宜的，或这次先不买。");
        return;
      }
      dirty=true;stubs-=cost;gear.add(item.id);
      settle(CAB.cart,"买到"+item.name+"，-"+cost+" 票根。"+item.use+"。");
    }
    function press(n){
      const r=round,g=r.game;
      if(r.choice){
        if(g==="dance"&&n===2){settle(CAB[g],"你比了个静音手势。全车改跳手指舞。","cab",1);return;}
        r.choice=false;r.variant=n===2?"guide":"join";r.age=0;
        if(r.variant==="guide")r.answer=r.answer.map(x=>4-x);
        return;
      }
      if(g==="volume"){
        if(n===1)r.volume=(r.volume+4)%5;
        if(n===2)r.track=(r.track+1)%3;
        if(n===3){
          if(r.volume===0||r.volume===1&&r.track===r.request)payOff();
          else hint(r.volume>1?"乘客齐刷刷捂住耳朵。":"点错歌啦，再换一首！");
        }
      }else if(g==="bear"){
        if(r.elapsed>=3){
          if(n===r.target)payOff();
          else settle(CAB[g],"差一页。车厢里传来三声很有礼貌的咳嗽。");
        }
      }else if(g==="cart")buy(n);
      else if(patterns[g]){
        if(r.age<r.reveal)return;
        if(n===r.answer[r.step]){
          stamp("browse-bell",.72+n*.21);
          if(++r.step===r.answer.length)payOff();
        }else{
          if(!r.harmony)r.step=0;
          r.age=0;r.tries++;hint(r.harmony?"猴王摇头。补上没唱到的那一声。":"再听一次。");
        }
      }else if(puzzles[g]){
        const q=r.cards[r.step];
        if(q.keys[n-1]!==q.correct){r.tries++;hint(g==="logs"?"那页是鹅主管的检讨。":"好像不对，再看一眼。");}
        else if(++r.step===r.cards.length)payOff();
        else{r.tries=0;r.showFor=0;stamp("trail-stamp");}
      }else if(lamps.includes(g)){
        r.bits^=r.independent?1<<(n-1):[0,3,6,4][n];r.moves++;stamp("browse-bell",.77+n*.16);
        if(r.bits===7)payOff();
      }else if(g==="tune"){
        if(n===1)r.value=(r.value+7)%8;
        if(n===2)r.value=(r.value+1)%8;
        if(n===3){
          if(r.value!==r.target[r.step])hint("矿灯亮得不对，再校一格。");
          else if(++r.step===r.target.length)payOff();
          else hint("合拍！换下一簇。",true);
        }
      }else if(pulses[g]){
        const b=beat(r);
        if(b.fraction<b.start||b.fraction>b.end){hint("在亮格里按。");return;}
        if(n!==r.answer[r.step]){
          r.age=0;r.tries++;hint("错拍了，再来。");
          if(!quest&&r.tries>=4)fail("下一位乘客接了班。等下一轮再来！");
        }else{
          r.age=0;
          if(++r.step===r.answer.length)payOff();
          else hint(g==="knight"?"啪！盖中。":"合拍！",true);
        }
      }else if(dashes[g]){
        if(!r.ready){
          if(g==="float"&&quest.left==null)quest.left=90;
          r.ready=true;r.age=0;stamp("trail-stamp",1.24);return;
        }
        if(r.forage&&n===berryLane(r)){
          r.mask|=1<<r.step;
          if(++r.berries>=2){
            r.shield++;r.berries=0;hint("小蓝攒够了一次补跳！",true);
          }else hint("摘到一颗！赶紧回光圈。",true);
        }
        if(r.preview&&r.position===r.answer[r.step]){
          // Once lined up, a second input belongs to the following ring.
          // Input for the current lane clears an unwanted queued turn.
          r.next=n===r.position||r.step===r.answer.length-1?0:n;
          stamp("browse-bell",1.27);return;
        }
        r.position=n;stamp("browse-bell",.68+n*.18);
      }
    }
    function tickRound(dt){
      const r=round,g=r.game;
      r.elapsed+=dt;r.age+=dt;r.showFor=Math.max(0,r.showFor-dt);
      if(!quest&&r.elapsed>=({knight:26,relay:23,dance:22,bear:13,cart:18,volume:20})[g]){
        settle(CAB[g],g==="cart"?"车轮吱呀转过。阿姨说下趟再来。":"热闹过去，乘客们又开始假装看手机。");return;
      }
      if(r.choice||!pulses[g]&&!dashes[g]||dashes[g]&&!r.ready)return;
      const b=beat(r);
      if(r.duet&&r.step%2===1&&dt>0&&b.fraction>=.48){
        r.step++;r.age=0;invalidate();hint("站台合唱接住了这一拍。",true);return;
      }
      if(b.fraction<1)return;
      // Each missed window produces a fresh, full cue. Even a slow GPU does not
      // cause hidden multiple losses while a single frame is being drawn.
      r.age=0;
      if(dashes[g]){
        if(r.position!==r.answer[r.step]){
          if(r.shield>0){
            r.shield--;
            hint(r.forage?"小蓝奋力补了一跳！":
              g==="float"&&decision()===2?"鹅主管替你托住浮车。":"云垫接住了你！",true);
          }
          else{
            r.tries++;hint("没踩稳，回上一圈光环。");
            if(r.tries>=3){fail("伙伴把你捞了回来，重开这一段。");return;}
            if(r.step>0)r.step--;
            return;
          }
        }
        r.hit++;
        if(r.preview&&r.next){r.position=r.next;r.next=0;}
        if(++r.step===r.answer.length)payOff();
        else stamp("trail-stamp",1+r.step*.04);
      }else{
        r.tries++;
        if(!quest&&r.tries>=4)fail("车厢里的人替你补了最后一拍。");
        else if(g==="umbrella"&&r.tries%4===0){r.step=Math.max(0,r.step-1);hint("伞影偷走了一枚印。");}
        else hint("下一拍，跟上亮格。");
      }
    }
    // The first route is a stair, not a waypoint through the ceiling. Project
    // the player onto a polyline in 3D, then display a short look-ahead target.
    function guide(p){
      const q=quest,to=q.stage===5?0:q.stage;
      if(!q.path){
        const from=q.reenter?0:q.stage===5&&q.landed?1:q.stage-1;
        q.path=world.route(q.id,from,to);
        if(!q.path?.length)q.path=[world.anchor(q.id,to)];
        q.reenter=false;
      }
      const path=q.path,last=path.at(-1);
      let score=Infinity,step=0;
      for(let i=0;i<path.length-1;i++){
        const a=path[i],b=path[i+1],x=b.x-a.x,y=b.y-a.y,z=b.z-a.z;
        const t=clamp(((p.x-a.x)*x+(p.y-a.y)*y+(p.z-a.z)*z)/(x*x+y*y+z*z||1));
        const d=Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y,p.z-a.z-t*z);
        if(d<score){score=d;step=i+1;}
      }
      while(step<path.length-1&&close(p,path[step],1.16))step++;
      q.waypoint=path[step];q.target=last;
      // Trigger at the centre of a landing, not in the final two metres of
      // the preceding stair. Otherwise the next turn points through its rail.
      return close(p,last,1.21);
    }
    function nearby(p){
      if(!world?.anchor||!exists(p))return "";
      for(const id of Object.keys(QUESTS)){
        const entry=world.anchor(id,0);
        if(exists(entry)&&Math.abs(p.y-entry.y)<1.65&&range(p,entry)<42)return id;
      }
      return "";
    }
    function reconcile(dt,ctx){
      const {player:p,vehicle:v}=ctx;
      const aboard=v?.aboard&&v.phase!=="leaving";
      if(aboard){
        if(quest)stopQuest();
        if(!trip){
          round=null;receipt=null;offer="";suppressed="";
          trip={age:0,first:null,draws:0,wait:8.15+2.7*rng(),rideId:v.rideId,at:null};
          invalidate();
        }
        if(v.stationId==="lab"&&trip.stop!=="lab")stamp("lightning-breaker",.72);
        trip.stop=v.stationId||null;
        trip.age+=dt;
        if(!round&&!receipt){
          trip.wait-=dt;
          if(trip.wait<=0)drawCard();
        }
        return;
      }
      if(trip){trip=null;round=null;receipt=null;invalidate();}
      if(!exists(p)||v){
        if(quest)stopQuest();
        if(offer)invalidate();
        offer="";suppressed="";return;
      }
      if(quest){
        const mark=world.anchor(quest.id,0);
        if(range(p,mark)>97||Math.abs(p.y-mark.y)>17){
          stopQuest("你离开了地心站。回到原月台可续上进度。");return;
        }
        quest.age+=dt;quest.elapsed+=dt;
        if(quest.left!=null){
          quest.left=Math.max(0,quest.left-dt);
          if(quest.left<=1e-7){
            quest.stage=4;quest.left=null;quest.phase="walk";quest.elapsed=0;quest.path=null;round=null;
            quest.landed=false;quest.reenter=true;quest.warning="90 秒已到。芯片退回原位，回浮车重试。";
            invalidate();stamp("browse-bell",.6);
          }
        }
        if(!guide(p)){
          if(quest.phase!=="walk"){quest.phase="walk";invalidate();}
        }else if(quest.phase==="walk"){
          quest.phase=quest.stage===5?"end":"play";quest.warning="";
          if(quest.stage!==5&&!round)start(QUESTS[quest.id].games[quest.stage]);
          else invalidate();
        }
        return;
      }
      const id=nearby(p);
      if(suppressed!==id||id&&suppressed&&!close(p,declinedAt,5))suppressed="";
      const next=!receipt&&id!==suppressed?id:"";
      if(next!==offer){offer=next;invalidate();}
    }
    // Enter only beside the actual readable prop, never through another floor.
    // Re-check on submitted input and on the first frame after stage two.
    function syncEvidence(p){
      const q=quest;
      if(!q||!evidence[q.id])return;
      const near=q.phase==="walk"&&q.stage===3&&!decision()&&close(p,world.anchor(q.id,2),3.3);
      if(near!==!!q.atDesk){
        q.atDesk=near;q.desk=null;invalidate();
      }
    }
    function decide(n){
      const d=quest.desk;
      if(!n){quest.desk=null;return;}
      if(!d.solved){examine(d,n);stamp("browse-bell",d.solved?1.46:.76+n*.19);return;}
      decisions.set(quest.id,n);dirty=true;assist(round);
      quest.desk=null;quest.warning=evidence[quest.id].effect[n-1];
      stamp("trail-stamp",1.28);
    }
    function taskView(){
      const r=round,g=r.game,keys=[],out={game:g,actionLabels:keys,progress:0,prompt:"",art:null};
      const show=(k,text,n=0,of=1)=>{
        out.actionLabels=k;out.prompt=text;out.progress=clamp(n/of);
        if(of>1)out.count=n+"/"+of;
      };
      if(r.choice)show(g==="dance"?["上去合舞","请大家静音"]:["接力跑酷","帮乘务对拍"],
        g==="dance"?"猫耳乘客按下音箱。最后一排的西装大叔已经站起来了。":"跑酷侠吊在拉环上，乘务员打起了拍子。");
      else if(g==="volume"){
        const tracks=["劲曲","潮声","雨声"];
        show(["调低一格","换曲","协商"],"大家想听 1 格"+tracks[r.request]+"，或调到 0 送耳机。");
        out.art={kind:"mixer",value:r.volume,max:4,label:tracks[r.track]+"  "+r.volume+"/4"};
      }else if(g==="cart"){
        show(STOCK.map(item=>has(item.id)||!STOCK.some(x=>!has(x.id)&&stubs>=price(x))?"帮忙推车":
          item.name+"·"+price(item)),"阿姨：慢拍糖放宽节奏，鹦鹉贴记谱，云朵垫防摔。");
      }else if(g==="bear"){
        const props=["日报","棋谱","食谱"];
        if(r.elapsed<3){
          show([],"记住：白领手里拿着"+props[r.target-1]+"。");
          out.art={kind:"dark",remaining:3-r.elapsed,label:"断电 "+(3-r.elapsed).toFixed(1)+"s"};
        }else show(props,(r.variant==="bear"?"眼镜熊在看报！":"全车戴上了路锥！")+"白领之前拿的是什么？");
      }else if(g==="tune"){
        show(["降一格","升一格","锁频"],"把指针对准 "+["紫","青","琥珀"][r.step]+"晶 "+r.target[r.step]+" 格。",r.step,3);
        out.art={kind:"tune",value:r.value,max:7,target:r.target[r.step],label:r.value+" / "+r.target[r.step]};
      }else if(puzzles[g]){
        const q=r.cards[r.step];
        show(q.keys,q.ask+(r.tries>=2||r.tries&&has("lab")?" 线索："+q.correct.slice(0,1)+"…":""),r.step,r.cards.length);
      }else if(lamps.includes(g)){
        const targets=g==="bike"?["前轮","车架","后轮"]:["左","中","右"];
        const bits=[1,2,4].map(mask=>!!(r.bits&mask));
        const next=bits.findIndex(x=>!x)+1;
        show([targets[0]+"+"+targets[1],targets[1]+"+"+targets[2],targets[2]],"按键翻转对应两格或一格，全亮就开。"+
          (r.moves>=4?" 试试第 "+next+" 键。":""),bits.filter(Boolean).length,3);
        if(r.independent){
          out.actionLabels=["左镜","中镜","右镜"];
          out.prompt="灯光已分开，每个键只转一面暗镜。";
        }
        out.art={kind:"lights",bits,label:bits.map(b=>b?"亮":"暗").join(" / ")};
      }else if(patterns[g]){
        const spec=patterns[g],reveal=r.age<r.reveal;
        const replay=r.tries>=2||r.tries>0&&has("hint");
        const goal=spec.reverse?"倒序复现":spec.mirror?"左右互换，侧身不变":"按原顺序";
        const labels=r.pattern.map(i=>spec.keys[i-1]);
        show(reveal?[]:spec.keys,(reveal?"记住顺序 · ":"")+goal+(replay?"　提示："+spec.keys[r.answer[r.step]-1]:""),r.step,r.answer.length);
        out.art={kind:"pattern",labels:reveal?labels:r.answer.map((x,i)=>i<r.step?spec.keys[x-1]:"？"),
          cursor:reveal?Math.floor(r.age/r.reveal*labels.length):r.step,reveal};
        if(r.harmony){
          const missing=labels[r.step],notes=spec.keys.filter(k=>k!==missing);
          const at=r.step%3;
          if(r.step%2)notes.reverse();
          notes.splice(at,0,"？");
          out.prompt="呜、嘎、嗷各一次。补上没唱的那一声。";
          out.art={kind:"pattern",harmony:true,labels:notes,cursor:at};
        }
        if(r.original){
          out.prompt="照原片演。镜像已修复，不用反着做。";
          out.art={kind:"stills",labels,cursor:r.step};
        }
      }else if(pulses[g]){
        const spec=pulses[g],b=beat(r),key=r.answer[r.step],icon=spec.keys[key-1];
        const call=g==="knight"?["文书风暴","公章来啦","皮包滑过"][key-1]:
          g==="umbrella"?["聚光灯","广播啸叫","伞心敞开"][key-1]:r.variant==="guide"?"乘务员领拍":"跟拍";
        if(r.duet&&r.step%2===1){
          show([],"站台乘客接唱 · 听他们盖章",r.step,r.answer.length);
          out.art={kind:"chorus",fraction:clamp(b.fraction/.48)};
        }else{
          show(spec.keys,(r.duet?"轮到你 · ":"")+call+" · 亮格按「"+icon+"」",r.step,r.answer.length);
          out.art={kind:"beat",fraction:b.fraction,start:b.start,end:b.end,ready:b.fraction>=b.start&&b.fraction<=b.end,label:icon};
        }
      }else if(dashes[g]){
        const spec=dashes[g],b=beat(r),target=r.answer[r.step],next=r.answer[r.step+1];
        show(r.ready?spec.keys:[g==="float"?"取芯片出发":g==="raptor"?"骑上小蓝":g==="cartRun"?"登上矿车":g==="ghostRide"?"幽灵返航":"踏上吊桥"],
          r.ready?"光环落底前选「"+spec.keys[target-1]+"」"+(next?"  下一个："+spec.keys[next-1]:"  最后一圈！"):
          g==="float"?"取芯片后 90 秒内，穿环并徒步回到喷泉口。":"选择亮起的路线。连过 "+spec.count+" 圈。",r.step,spec.count);
        out.art={kind:"run",fraction:r.ready?b.fraction:0,lane:r.position,target,next,shield:r.shield};
        if(r.forage){
          const fruit=berryLane(r);
          if(!r.ready)out.prompt="可选：先摘岔路萤果，再回光圈。两颗抵一次失误。";
          else{
            out.art.fruit=fruit;out.art.collected=r.berries;
            out.prompt=(fruit?"果在"+["左","中","右"][fruit-1]+"，":"果已摘，")+"落地前回「"+spec.keys[target-1]+"」。萤果 "+r.berries+"/2";
          }
        }
        if(r.preview){
          if(!r.ready)out.prompt="灯已装好，对准本圈后可提前选下圈。";
          else if(next&&r.position===target){
            out.prompt="本圈锁定。下圈："+spec.keys[next-1]+"，"+(r.next?"预选："+spec.keys[r.next-1]:"可提前按。");
            out.art.queued=r.next;
          }
        }
      }
      if(r.showFor>0)out.feedback=r.note;
      return out;
    }
    function present(ctx){
      const p=quest?.returnAt||ctx.player,station=ctx.vehicle?.stationId;
      if(quest?.returnAt)quest.returnAt=null;
      syncEvidence(p);
      const common={token,stubs,actionLabels:[],exitLabel:"",theme:"led",reducedMotion:!!ctx.reducedMotion};
      scene=null;view=null;
      if(receipt){
        view={...common,mode:"result",title:receipt.title,detail:receipt.detail,exitLabel:"收起"};
        if(receipt.fountain&&receipt.age<2.1){
          scene={id:"lab",phase:"fountain",origin:receipt.fountain,active:true,stage:5,
            elapsed:receipt.age,progress:receipt.age/2.1,reducedMotion:!!ctx.reducedMotion};
          view.exitLabel="跳过";view.phase="fountain";
        }
      }else if(quest){
        const q=quest,book=QUESTS[q.id],stage=q.stage;
        const play=q.phase==="play",end=q.phase==="end";
        if(!q.waypoint&&q.phase==="walk")guide(p);
        const waypoint=q.waypoint||world.anchor(q.id,stage===5?0:stage);
        const details=play?taskView():{};
        const theme=q.id==="lab"&&stage===3?"gold":q.id==="lab"?"red":"zine";
        const heading=book.places[stage];
        const guideText=direction(p,waypoint);
        view={...common,...details,id:q.id,mode:"quest",phase:q.phase,theme,stage,waypoint,
          title:heading,series:book.title,detail:q.warning||book.story[stage],exitLabel:q.left==null?"暂离":"撤回",
          seconds:q.left,elapsed:q.elapsed};
        if(!play&&!end){
          view.prompt=guideText+(q.left!=null?" · 赶回喷泉口":" · 跟光圈走");
          view.art={kind:"guide",x:waypoint.x-p.x,z:waypoint.z-p.z,yaw:p.yaw||0};
        }
        if(q.atDesk){
          const book=evidence[q.id];
          view.actionLabels=[book.entry];
          view.detail="可选调查：原地查看，或继续跟光圈走。";
          if(q.desk)Object.assign(view,evidenceView(q.desk));
        }
        if(play&&decision()&&stage===4&&q.id==="lab"&&decision()===2)
          view.detail="匿名托架 ×"+round.shield+"。取走芯片后，90 秒内回到喷泉口。";
        if(play&&q.id==="ghost404"&&stage===4&&decision()===2)
          view.detail="你保留的配乐替你敲响回程铃。车门开了。";
        if(end){
          const film=evidence[q.id]?.variants?.[decision()-1];
          view.actionLabels=(film||book).ends;view.prompt="选择结局 · "+book.reward;
        }
        const progress=end?1:details.progress||0;
        const dash=play&&stage===4&&dashes[round.game]&&round.ready;
        scene={id:q.id,phase:dash?"dash":q.phase,stage,progress,
          raceProgress:dash?clamp((round.step+details.art.fraction)/round.answer.length):0,
          gateCount:dash?round.answer.length:0,finish:false,reducedMotion:!!ctx.reducedMotion,
          total:clamp((stage+progress)/6),elapsed:q.elapsed,active:true,waypoint,position:round?.position,
          lane:details.art?.lane,target:details.art?.target,gateOpen:stage===5||has(q.id)};
        if(decision())scene.decision=decision();
        if(q.desk){
          scene.phase="inspect";scene.stage=2;scene.progress=view.progress;
          scene.waypoint=world.anchor(q.id,2);
        }
      }else if(trip&&round){
        const r=round,invasion=r.game==="knight";
        view={...common,...taskView(),id:r.game,title:CAB[r.game],theme:invasion?"gold":"led",
          detail:invasion?"暗灵 · 挤爆早高峰的公文包骑士":r.game==="relay"&&r.variant==="guide"?"替乘务员守住最后一拍":"",
          mode:invasion?"invasion":"cab",phase:"cab",elapsed:r.elapsed,exitLabel:r.game==="cart"?"不买":"旁观"};
        scene={id:r.game,phase:"cab",stage:r.step,active:true,progress:view.progress,elapsed:r.elapsed,
          variant:r.variant,track:r.track,volume:r.volume,choice:r.choice,signal:r.answer?.[r.step]};
        if(r.game==="bear"&&r.elapsed<3)scene.reading=r.target;
      }else if(trip&&Object.hasOwn(QUESTS,station)){
        const book=QUESTS[station];
        view={...common,id:"arrival",mode:"preview",title:station==="lab"?"警报 · 巨影逼停":book.title,
          detail:book.intro,prompt:"下车后跟随光圈",theme:station==="lab"?"red":"led"};
        scene={id:"arrival",stationId:station,phase:"cab",stage:0,active:true,progress:0,elapsed:trip.age};
      }else if(offer){
        const target=world.anchor(offer,0),book=QUESTS[offer],allowed=close(p,target);
        const prompt=suspended.has(offer)?"接着玩":has(offer)?"重玩":"出发";
        view={...common,id:offer,mode:"offer",stage:0,title:book.title,detail:book.intro,
          prompt:allowed?"地心支线 · "+book.reward:direction(p,target)+" · 去月台光圈",
          waypoint:target,theme:offer==="lab"?"red":"zine",actionLabels:allowed?[prompt]:[],exitLabel:"略过"};
        scene={id:offer,stage:0,active:true,phase:"walk",progress:0,elapsed:0,waypoint:target};
      }
      if(trip&&Object.hasOwn(QUESTS,station)){
        // A station reveal and a running game are concurrent. Do not erase
        // someone's dance score or leave a solved-state monster on the track.
        if(!scene)scene={id:"arrival",active:true,phase:"cab",stage:0,elapsed:trip.age};
        scene.stationId=station;scene.castStep=scene.stage;scene.stage=0;
        if(station==="lab"&&view?.mode!=="preview"){
          view.arrival="红灯 · 巨影逼停，禁区站到了";
        }
      }
      if(scene?.phase==="cab"){
        scene.seat=ctx.seat;
        scene.sinceStamp=round?.step?round.age:1;
      }
      if((has("magma")||suspended.get("magma")===5)&&!trip){
        if(scene?.id==="magma")scene.gateOpen=true;
        else if(!scene)scene={id:"magma",stage:5,phase:"idle",progress:1,elapsed:0,active:false,gateOpen:true};
      }
      return view;
    }
    function submit(cmd){
      if(!view||muted||pending||!cmd||cmd.token!==token||!Number.isInteger(cmd.action))return false;
      if(cmd.action===0?!view.exitLabel:cmd.action<1||!view.actionLabels[cmd.action-1])return false;
      pending={token,action:cmd.action};return true;
    }
    function tick(dt,ctx={}){
      dt=Number.isFinite(dt)&&dt>0?dt:0;
      muted=!!ctx.blocked;
      if(muted){
        if(view||pending)invalidate();
        view=scene=null;return null;
      }
      // An unpause frame can carry zero elapsed time. Keep one valid input
      // until the next active frame. Reconciliation still drops stale tokens.

      const before=round;
      if(receipt){
        const arc=receipt.fountain?2.1:0,previous=receipt.age;
        receipt.age+=dt;
        if(previous<arc&&receipt.age>=arc)invalidate();
        if(receipt.age>=arc+3.85){receipt=null;invalidate();}
      }
      reconcile(dt,ctx);
      if(pending)syncEvidence(ctx.player);
      if(dt>0&&pending?.token===token&&quest?.atDesk&&(quest.desk||pending.action===1)){
        const n=pending.action;invalidate();
        if(quest.desk)decide(n);
        else{quest.desk=openEvidence(quest.id,rng);stamp("browse-bell",.95);}
      }
      if(dt>0&&pending&&pending.token===token){
        const n=pending.action;invalidate();
        if(receipt?.fountain&&receipt.age<2.1)receipt.age=2.1;
        else if(receipt)receipt=null;
        else if(!n){
          if(quest)stopQuest("进度留在本站，回到月台可继续。");
          else if(round)settle(CAB[round.game],round.game==="cart"?"没花票根。阿姨说下次再来。":"你坐回原位。车厢外的风景接了班。");
          else if(offer){suppressed=offer;declinedAt={...ctx.player};offer="";}
        }else if(offer&&close(ctx.player,world.anchor(offer,0)))activate(offer);
        else if(quest?.phase==="end")finish(n);
        else if(round&&(!quest||quest.phase==="play"))press(n);
      }
      if(round&&round===before&&(!quest||quest.phase==="play"))tickRound(dt);
      if(trip&&receipt&&trip.wait<=0)trip.wait=4.3+3.2*rng();
      return present(ctx);
    }
    function reset(){
      if(quest)stopQuest();
      trip=round=receipt=view=scene=cue=null;
      offer=suppressed="";invalidate();
    }
    function state(){
      return {stubs,gear:Array.from(gear),endings:Array.from(endings),suspended:Object.fromEntries(suspended),
        trip:trip?{...trip}:null,quest:quest?{id:quest.id,stage:quest.stage,phase:quest.phase,left:quest.left}:null};
    }
    function sound(eye){
      if(!cue||!eye||muted)return null;
      const value={...cue,id:"rail-cabin-sound",oneShot:true,x:eye[0],y:eye[1],z:eye[2],radius:9,gain:.28};
      cue=null;return value;
    }
    function bed(eye){
      if(!scene||!eye||muted)return null;
      const r=round;
      let kind,gain=.22,pitch=1;
      if(scene.phase==="fountain"){
        kind="water";gain=.16+.19*Math.sin(scene.progress*Math.PI);pitch=.88+scene.progress*.33;
      }else if(scene.phase==="dash"){
        kind=scene.id==="jungle"?"wind":scene.id==="crystal"?"cart-rattle":"rail";gain=.14;
      }else if(scene.phase==="cab"){
        if(scene.id==="dance"){kind="icey-plaza-song";pitch=1.07;}
        if(scene.id==="volume"&&r.volume){
          kind=["icey-plaza-song-reverse","water","rain"][r.track];gain=r.volume*.082;pitch=1.12;
        }
        if(scene.id==="knight")kind="duel-score";
        if(scene.id==="cart"){kind="cart-rattle";gain=.13;}
        if(scene.stationId==="lab"){kind="siren";gain=.09;pitch=.78;}
      }else if(scene.id==="lab"&&scene.stage===3&&scene.phase==="play")kind="duel-score";
      return kind?{id:"rail-bed-"+kind,kind,gain,pitch,x:eye[0],y:eye[1],z:eye[2],radius:18}:null;
    }
    return Object.freeze({tick,submit,reset,state,sound,bed,takeLedger,snapshot:()=>view,encounter:()=>scene});
  }
  return Object.freeze({create,drawCabin:Cast?.drawCabin,quests:Object.freeze(Object.keys(QUESTS)),cabins:Object.freeze(Object.keys(CAB))});
});
