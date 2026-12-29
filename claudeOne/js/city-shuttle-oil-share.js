/* The mill's borrowed five-cup measure. Each settled pour survives a
 * break in the walk; an interrupted stream goes back into the jug. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.CityShuttleOilShare=api;
})(typeof globalThis==="object"?globalThis:this,function(){
  "use strict";
  const ID="five-cups",KEY="claudeOne:city-shuttle-five-cups:v1",TITLE="一壶分两家";
  const code=k=>ID+"-"+k,period=.72;
  const lines=["","面摊今早多开一桌。白瓷盏三勺，青盏两勺。","夜班那桌要拌面。白瓷盏两勺，青盏三勺。"];
  const reply=["","「我认得这口香。父亲也把第一勺淋在空碗底。」","「末班车刚过，青盏还温着。给下一班也留一碗。」"];
  function read(v){
    const empty={v:1,rev:0,order:0,left:0,right:0,last:0};
    if(v?.v!==1)return empty;
    const {rev,order,left,right,last}=v;
    if(![rev,order,left,right,last].every(Number.isSafeInteger)||rev<0||rev>1e9||
      order<0||order>2||left<0||right<0||left+right>5||!order&&left+right||last<0||last>2)return empty;
    return {v:1,rev,order,left,right,last};
  }
  function load(storage){
    try{return read(JSON.parse((storage||globalThis.localStorage).getItem(KEY)));}
    catch{return read();}
  }
  function save(value,storage){
    try{
      const v=read(value);
      if(v.rev>load(storage).rev)(storage||globalThis.localStorage).setItem(KEY,JSON.stringify(v));
    }catch{/* The oil can still be served without persistent storage. */}
  }
  function create(anchors,value){
    const s=read(value),nodes={},close={id:"close",label:"收起账本"};
    const locations=["press","bottle"].map(job=>{
      const a=anchors.find(item=>item.oilJob===job),[x,y,z]=a.slots[0].pose;
      return {x,y,z,id:a.facilityId,book:{x:x+.38,y:1.49,z:z+.95}};
    });
    const [mill,shop]=locations;
    let available=true,dirty=false,sound=null,hint="",side=0,held=0;
    const full=()=>s.left+s.right===5;
    const goal=()=>s.order===1?3:2;
    const right=()=>!!s.order&&full()&&s.left===goal();
    const split=()=>s.order?"白 "+s.left+"/"+goal()+" · 青 "+s.right+"/"+(5-goal()):"";
    const check=()=>split()+(right()?" · 右柜封盖":" · 右柜重分");
    const route=()=>"从木榨里往南过横街，向东找装瓶弄绿棚。";
    const rule=()=>"面向柜台，站在白盏或青盏前按住蹲伏。每响一次加一勺，松开停。";
    const card=(id,text,choices=[])=>{
      nodes[code(id)]={get text(){return typeof text==="function"?text():text;},choices:[...choices,close]};
    };
    const btn=(id,label,next)=>({id:code(id),label,next:code(next)});
    const back=btn("return","把整壶退回木榨里","back");
    const reset=btn("empty","倒回壶里重新分","pour");
    card("ledger",()=>s.last?reply[s.last]+"还有一壶，今天哪家多一勺？":"今早面摊和夜班食堂合订一壶头道油。五勺凑不成双，谁家多留一勺？",[
      btn("am","早摊有张大桌","start"),btn("pm","给夜班留着","start")]);
    card("start",()=>lines[s.order]+route()+"面向柜台，左白右青。按住蹲伏加油，松开停。");
    card("keep",()=>lines[s.order]+route(),[back]);
    card("wait","木榨里红棚的右手边有本订油簿。先去看看今天的单子。");
    card("pour",()=>split()+"。"+rule(),[reset,back]);
    card("wrong",()=>split()+"。两只盏的油都还在，倒回壶里就能再分一次。",[reset,back]);
    card("ready",()=>split()+"。两道刻线都对上了。给两家扣上盖子吗？",[btn("seal","给两家封好","served"),reset,back]);
    card("served",()=>s.last===1?"白盏送去早摊。那张大桌，是留给今天一起收工的三代榨油师傅的。":
      "青盏跟着末班车走了。夜班师傅回话，多的一勺正好拌两碗。");
    card("back","账页抹平了，原来送到的油还在。");
    const entry=i=>!i?s.order?"keep":"ledger":!s.order?s.last?"served":"wait":!full()?"pour":right()?"ready":"wrong";
    const targets=locations.map((q,i)=>({
      id:code(i?"shop":"mill"),speaker:i?"装瓶弄 · 分油单":"木榨里 · 订油簿",kind:"object",objectId:q.id,
      get entry(){return code(entry(i));},
      get label(){return !i?s.order?"查看订油簿":"翻开五勺订油簿":!s.order?"翻看分油单":full()?right()?"两盏齐了 · 互动封盖":"分量不对 · 互动重分":"查看分量或重分";},
      reach:1.65,dismissOnLeave:true,requiresSight:true,locate:ctx=>!available||ctx.carry||ctx.vehicle?null:q.book
    }));
    function mark(q,kind,pitch){
      dirty=true;
      sound={id:code("sound"),kind,oneShot:true,event:++s.rev,x:q.x,y:q.y,z:q.z,pitch,gain:.65,radius:8};
    }
    function choose(target,key){
      const i=targets.findIndex(t=>t.id===target);
      if(!available||i<0||key==="close"||!nodes[targets[i].entry].choices.some(b=>b.id===key))return false;
      if(key===code("seal"))s.last=s.order;
      if(key!==code("empty"))s.order=key===code("am")?1:key===code("pm")?2:0;
      s.left=s.right=0;held=side=0;hint="";
      mark(locations[i].book,i?"neon-cup":"paper-rustle",1.11);
      return true;
    }
    function near(p,q){return Math.abs(p.x-q.x)<5.7&&Math.abs(p.z-q.z)<5.7;}
    function active(p){return !!s.order&&!!p&&!p.traversal&&Math.abs(p.y-shop.y)<.16&&(near(p,mill)||near(p,shop));}
    function update(p,dt,canReach,free=true){
      available=!!free;
      if(!available)p=null;
      hint="";
      if(!active(p)||!near(p,shop)){
        held=side=0;
        if(active(p))hint="往南过横街 · 向东找装瓶弄绿棚";
        return;
      }
      if(full()){held=side=0;hint=check();return;}
      const dx=shop.x-p.x,dz=p.z-shop.z,which=dz<0?-1:1;
      const at=dx>-.04&&dx<1.86&&Math.abs(Math.abs(dz)-.96)<.47&&Math.sin(p.yaw)>.53&&
        canReach({x:p.x,y:p.y+1.05,z:p.z},{x:shop.x+.38,y:1.44,z:shop.z+which*.96});
      if(!at||!p.crouched||p.headroomBlocked||p.speed>.32||side!==which)held=0;
      side=at?which:0;
      if(!side){hint=split()+" · 面向柜台两侧的盏";return;}
      if(p.crouched&&!p.headroomBlocked&&p.speed<=.32){
        held+=Math.max(0,Math.min(.1,dt));
        if(held>=period){
          held-=period;
          if(side<0)s.left++;else s.right++;
          mark({x:shop.x+.49,y:1.52,z:shop.z+side*.96},"neon-cup",side<0?.88:1.31);
          if(full()){held=side=0;hint=check();return;}
        }
      }
      hint=split()+" · "+(held?"松开即停":side<0?"蹲伏倒白盏":"蹲伏倒青盏");
    }
    function drain(){if(!dirty)return null;dirty=false;return {...s};}
    function marker(){
      const q=s.order?shop:mill;
      return {id:ID,kind:"street-life",phase:s.order?full()?"check":"pour":"open",label:(s.order?"装瓶弄":"木榨里")+" · "+TITLE,
        x:q.x-.85,y:q.y,z:q.z+.95,range:4,detail:s.order?lines[s.order]+rule():"红棚右侧的木榨订油簿，找找今天的第五勺。"};
    }
    function draw(b,audio,events,camera){
      events.push(marker());
      if(sound){if(Math.hypot(camera[0]-sound.x,camera[2]-sound.z)<10)audio.unshift(sound);sound=null;}
      const flat={solid:false},glow={material:6,emission:.51,solid:false};
      for(const [i,q] of locations.entries()){
        if(Math.abs(camera[1]-q.y)>7||Math.hypot(camera[0]-q.x,camera[2]-q.z)>21)continue;
        b.site(code(i?"shop":"mill"),TITLE,q.x,q.z,"头道油",()=>{
          if(!i||!s.order&&!s.last){
            b.part("ledger",.465,1.31,.941,.061,.425,.33,"brick",flat);
            b.part("paper",.426,1.32,.941,.019,.382,.28,"ivory",glow);
            for(let j=0;j<5;j++)b.part("tally-"+j,.413,1.448-j*.062,.945,.012,.022,j===4?.13:.22,j===4?"red":"ink",flat);
            return;
          }
          for(const d of [-1,1]){
            const k=d<0?"white":"green",z=d*.955;
            const amount=s.order?(d<0?s.left:s.right):((s.last===1)===(d<0)?3:2);
            const cups=amount+(side===d?held/period:0);
            const color=d<0?"white":[.16,.88,.66];
            b.cylinder(k+"-jar",.555,1.414,z,.106,.63,.121,color,glow);
            b.part(k+"-glass",.448,1.42,z,.024,.554,.151,"ink",flat);
            if(cups>0)b.part(k+"-oil",.431,1.15+cups*.053,z,.018,cups*.106,.11,"warm",glow);
            for(let j=1;j<=5;j++)b.part(k+"-tick-"+j,.416,1.15+j*.106,z-.076,.014,.014,.073,"white",flat);
            // A second pair of taps hangs from the real shelf over
            // the spare bottles, clear of the visitor's central spout.
            b.part(k+"-mount",.93,2.116,z,.12,.121,.09,"silver",flat);
            b.part(k+"-pipe",.735,2.067,z,.426,.051,.049,"silver",flat);
            b.cylinder(k+"-tap",.555,1.994,z,.041,.17,.041,"gold",flat);
            const flowing=side===d&&held>0;
            b.part(k+"-valve",.509,1.997,z,.057,flowing?.045:.136,flowing?.136:.045,color,glow);
            if(flowing)b.cylinder(k+"-stream",.555,1.819,z,.016,.19,.016,"warm",glow);
            if(s.order){
              const level=d<0?goal():5-goal();
              b.part(k+"-line",.411,1.15+level*.106,z+.079,.022,.029,.084,"red",glow);
            }else b.cylinder(k+"-cap",.555,1.757,z,.119,.06,.133,"red",flat);
          }
        });
      }
    }
    return Object.freeze({mission:{targets,nodes},update,active,choose,drain,draw,marker,hint:()=>hint,remark:()=>reply[s.last]});
  }
  return Object.freeze({ID,TITLE,create,load,save});
});
