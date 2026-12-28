/* The two noodle counters share a shutter lantern. Its three enamel
 * projections lie on the north pavement outside the customer queue. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.CityShuttleMoonBowls=api;
})(typeof globalThis==="object"?globalThis:this,function(){
  "use strict";
  const ID="moon-bowls",TITLE="月亮落谁碗里",KEY="claudeOne:city-shuttle-moon-bowls:v1";
  const name=k=>ID+"-"+k,shutter={x:-620.71,y:.3775,z:2057};
  const tiles=[-1,0,1].map(j=>({...shutter,x:shutter.x+1.34*j}));
  const phases=["月牙","半月","满月"],shops=["东头红碗","西头蓝碗"];
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  function read(s){
    const empty={v:1,rev:0,from:0,n:0,wet:false,last:0,album:0,stamps:0};
    if(s?.v!==1||typeof s.wet!=="boolean")return empty;
    const {rev,from,n,wet,last,album,stamps=0}=s;
    if(![rev,from,n,last,album,stamps].every(Number.isSafeInteger)||rev<0||rev>1e9||
      from<0||from>2||n<0||n>3||!from&&(n||wet)||last<0||last>2||
      stamps<0||stamps>3||album<0||album>3||(last?!(album&last):album))return empty;
    return {v:1,rev,from,n,wet,last,album,stamps};
  }
  function load(storage){
    try{return read(JSON.parse((storage||globalThis.localStorage).getItem(KEY)));}
    catch{return read();}
  }
  function save(receipt,storage){
    try{
      const s=read(receipt),old=load(storage);
      if(s.rev>old.rev&&(s.album&old.album)===old.album&&(s.stamps&old.stamps)===old.stamps)
        (storage||globalThis.localStorage).setItem(KEY,JSON.stringify(s));
    }catch{/* Continue the current game if storage is unavailable. */}
  }
  function create(fabric,receipt){
    const s=read(receipt);
    const vendors=["3-1-3","4-0-0"].map(a=>fabric.VENDORS.find(v=>v.id==="shidong-south-parcel-"+a+"-vendor"));
    let world,hosts,stalls,sound,dirty=false,guide="",foot=-1,held=0,feedback="",stand=null;
    const order=()=>s.from===1?(s.wet?[1,2,0]:[0,2,1]):(s.wet?[1,0,2]:[2,0,1]);
    const sequence=()=>order().map(i=>phases[i]).join("、");
    const destination=()=>2-s.from;
    const history=()=>["","早市的第一碗还给开门的师傅留着。","夜班的留碗灯还亮着。"][s.last];
    const note=()=>s.n===3?"拼圆了。去"+shops[destination()]+"交灯片。":
      (s.wet?"雨印":"干印")+"是"+sequence()+"。去街中北侧卷帘门，按顺序在光斑里站稳。";
    function bind(life){
      world=life.activityAnchors;
      hosts=vendors.map(v=>life.people.find(p=>p.id===v.id));
      stalls=hosts.map(k=>world.index.anchors.get(k.shopCounter));
      // Let a later real visit carry the ending back into this street.
      for(const a of stalls)a.shop.special=minute=>{
        if(s.last===1&&minute<650)return ["第一锅，留给开卷帘门的人。","我的钥匙串正好能开那道门。","趁热吧，月亮都快下班了。"];
        if(s.last===2&&minute>=1080)return ["灯亮着，夜班的碗还在。","今天我替他捎回去。","托稳了，两只碗叠一块儿。"];
      };
    }
    // Late service follows the city clock. Only the requested kitchen
    // reopens. Existing arrivals and opening hours belong to the World.
    let open=false,accept=false,kitchen=-1,finished=false;
    function evening(minute,automatic){
      const night=automatic&&minute>=1275&&minute<1390;
      open=!!night;accept=night&&minute<1350;
      const f=night?Math.min(1,(minute-1275)/13,(1390-minute)/16):0;
      const level=f*f*(3-2*f);
      if(!open&&kitchen!==-1){
        delete stalls[kitchen].shop.supper;
        kitchen=-1;finished=false;
      }
      return level;
    }
    function reopen(i){
      kitchen=i;
      const shop=stalls[i].shop;
      shop.supper={until:1390,lines:[
        "灶又开啦。红月下头，想吃什么？",
        i?"一碗干挑，夜校刚放学。":"一碗热的，我刚从码头交班。",
        "好，今夜最后一碗，算街坊请的。"
      ],served(){
        delete shop.supper;
        finished=true;s.stamps|=1<<i;chime(vendors[i],1.35,true);
      }};
    }
    const atShop=p=>p&&Math.abs(p.z-2059.6)<8&&vendors.some(v=>dist(v,p)<2.5);
    let talking=null;
    function hold(target){
      if(target===talking)return;
      talking=target;
      stalls.forEach((a,i)=>{a.shop.talkingToPlayer=targets[i].id===target;});
    }
    function free(i){
      const k=hosts?.[i],a=stalls?.[i];
      return !!k&&!k.hidden&&!k.eventOwned&&k.mode==="vendor"&&dist(k.pose,vendors[i])<.1&&
        !world.reserved.has(a.slots[0].id);
    }
    const close={id:"close",label:"先走了"},nodes={};
    const pick=(key,label,next)=>({id:name(key),label,next:name(next)});
    function page(id,text,choices=[]){
      nodes[name(id)]={get text(){return typeof text==="function"?text():text;},choices:[...choices,close]};
    }
    page("offer",()=>history()+"我俩都叫合兴，一家管早，一家管晚。娘留下的月亮灯还差三瓣，你帮忙照个样子？",
      [pick("take","接过搪瓷灯片","key")]);
    page("red","红月出来了。下夜班的人常赶不上末锅。要我把灶再开一会儿吗？",[
      {...pick("supper","加开最后一锅","on"),allowed:()=>accept&&kitchen<0&&!s.from,unavailable:"过了开灶的时辰。"},pick("take","接过搪瓷灯片","key")]);
    page("on","给柜台让个身位，等街坊来点面。等他回到街上，你就能拿到一枚碗印。");
    page("watch",()=>kitchen<0?"今晚收灶了。":shops[kitchen]+"那边还有火，给客人留条路。");
    page("thanks",()=>history()+"今晚最后一碗已经送出去了。"+(s.stamps===3?"两色碗印齐了。":"再一晚可以去另一头留面。"),[pick("take","接过搪瓷灯片","key")]);
    page("key",note);
    page("waiting",()=>note()+"要是不想拼了，灯片放我这儿。",[pick("cancel","退回灯片","back")]);
    page("back",()=>history()+"灯片擦干净了，下趟再来。");
    page("decide","咦，补的还是娘那面月亮。我俩轮着开门，想给街坊留一碗面。灯往哪边照？",[
      pick("early","给开门的早班","dawn"),pick("late","给收工的夜班","dusk")]);
    page("dawn","那就照街中间。卷帘门一开，头一锅面就熟了。");
    page("dusk","两头各亮半个月亮。哪头下班，都看得见有碗面等着。");
    const entry=i=>!s.from?(finished?"thanks":kitchen!==-1?"watch":accept?"red":"offer"):s.from===i+1?"waiting":s.n===3?"decide":"key";
    const targets=vendors.map((v,i)=>({
      id:name(i?"west":"east"),kind:"person",speaker:i?"蓝碗 · 阿萍":"红碗 · 阿东",actorId:v.id,
      get entry(){return name(entry(i));},
      get label(){
        const at=entry(i);
        if(at==="red")return "红月 · 请店主再开一锅";
        if(at==="watch")return i===kitchen?"红月 · 先让出柜台位置":"红月 · 去"+shops[kitchen]+"看看";
        if(at==="thanks")return "红月 · 看看留下的碗印";
        return at==="decide"?"交回拼圆的月亮":"问"+shops[i]+"的月亮灯";
      },
      reach:2.03,requiresSight:true,dismissOnLeave:true,
      locate:ctx=>ctx.vehicle||ctx.carry||!free(i)?null:{x:v.x,y:v.y+1.41,z:v.z}
    }));
    function chime(p,pitch,keep){
      if(keep){s.rev++;dirty=true;}
      sound={id:name("cup"),kind:"neon-cup",pitch,oneShot:true,event:++serial,x:p.x,y:1.5,z:p.z,gain:.63,radius:12};
    }
    let serial=0;
    function choose(target,key,rain){
      const i=targets.findIndex(t=>t.id===target);
      if(i<0||!free(i)||key==="close"||!nodes[targets[i].entry].choices.some(c=>c.id===key))return false;
      if(key===name("supper")){reopen(i);chime(vendors[i],.78,false);return true;}
      if(key===name("take")){s.from=i+1;s.wet=rain>.16;}
      else{
        if(key!==name("cancel")){s.last=key===name("early")?1:2;s.album|=s.last;}
        s.from=0;s.wet=false;
      }
      foot=-1;held=s.n=0;guide=feedback="";chime(vendors[i],1.12,true);
      return true;
    }
    function active(p){
      return !!(s.from||kitchen!==-1&&!finished&&p&&dist(p,vendors[kitchen])<9)&&p&&Math.abs(p.y-shutter.y)<.18&&Math.abs(p.z-2059.6)<7&&
        p.x>vendors[1].x-5&&p.x<vendors[0].x+5;
    }
    function update(p,dt){
      guide="";
      if(!s.from&&active(p)){
        if(free(kitchen))guide=dist(p,vendors[kitchen])<2.6?"红月 · 稍微离开柜台，给客人让路":"红月 · 等街坊来吃末锅面";
        return;
      }
      if(!active(p)){foot=-1;held=0;feedback="";return;}
      if(s.n===3){guide=note();return;}
      if(dist(p,shutter)>8){
        foot=-1;held=0;feedback="";
        guide="月亮灯 · 往"+(p.x>shutter.x?"西":"东")+"找卷帘门 · "+Math.round(Math.abs(p.x-shutter.x))+" 米";
        return;
      }
      const hit=tiles.findIndex(q=>dist(p,q)<.61);
      if(foot!==hit){held=0;foot=hit;feedback="";stand={x:p.x,z:p.z};}
      const pattern=order();
      if(hit>=0&&!feedback){
        if(dist(p,stand)>.14){held=0;stand={x:p.x,z:p.z};}
        held+=Math.max(0,Math.min(dt,.1));
        if(held>=.65){
          if(hit===pattern[s.n]){
            s.n++;feedback=phases[hit]+"印好了";chime(tiles[hit],.72+.23*hit,true);
          }else{
            feedback="印错了 · 走出光斑再试";chime(tiles[hit],.56,false);
          }
        }
      }
      guide=s.n===3?note():feedback?feedback+" · 下一片"+phases[pattern[s.n]]:
        (s.n+1)+"/3 · "+phases[pattern[s.n]]+" · "+(hit<0?"站进对应光斑":phases[hit]+" "+Math.floor(held/.65*100)+"%");
    }
    function marker(){
      if(!s.from&&kitchen!==-1){
        const p=vendors[kitchen];
        return {id:ID,kind:"street-life",phase:finished?"served":"open",label:"市东围 · 红月末锅面",
          x:p.x,y:p.y,z:p.z,range:5,detail:shops[kitchen]+(finished?"已送出最后一碗。":"已开灶，让客人进店再走回街上。")};
      }
      const p=s.n===3?vendors[destination()]:s.from?shutter:vendors[0];
      return {id:ID,kind:"street-life",phase:s.from?"printing":"open",label:"市东围 · "+TITLE,
        x:p.x,y:p.y,z:p.z,range:5,detail:s.from?note():accept?"红月末锅面 · 两家粉面任选一档，请他为夜班留面。":history()+"市集东西两头的合兴粉面都能接灯片。"};
    }
    function drain(){if(dirty){dirty=false;return {...s};}return null;}
    function draw(b,audio,events,camera,now,still,clock){
      events.push(marker());
      const near=p=>Math.hypot(camera[0]-p.x,camera[2]-p.z)<36&&Math.abs(camera[1]-2)<8;
      if(sound){if(near(sound))audio.unshift(sound);sound=null;}
      if(camera[2]<2018||camera[2]>2100)return;
      const night=clock?.minutes>=1100||clock?.minutes<360;
      const base={solid:false},on={...base,material:6,emission:night?1.48:.73};
      const pearl=[1,.82,.41],red=[.96,.21,.12],blue=[.18,.8,.94],ink=[.045,.08,.12];
      // Put an enamel disk in front of the shutter. The dark mask is
      // offset toward the wall side for the two opposite shop windows.
      function moon(k,x,y,z,r,phase,c,side,lit){
        const disk=(tag,u,w,size,color,opts)=>b.cylinder(k+tag,u,y,w,size,.021,size,color,{...opts,pitch:Math.PI/2});
        disk("-case",x,z,r+.05,ink,base);
        disk("-lamp",x,z+.023*side,r,c,lit?on:base);
        if(phase===0)disk("-shade",x+r*.31,z+.048*side,r*.87,ink,base);
        if(phase===1)b.part(k+"-shade",x-r*.5,y,z+.048*side,r,.021+2*r,.018,ink,base);
      }
      for(let i=0;i<2;i++){
        const v=vendors[i];
        if(!near(v))continue;
        const side=i?-1:1,focus=s.n===3&&i===destination()||open&&kitchen===i&&!finished,lit=focus||s.last===2&&night;
        b.site(name("shop-"+i),TITLE,v.x,v.z,"粉面档的留碗灯",()=>{
          b.beam("hook",[0,3.75,2.37*side],[0,3.46,2.74*side],.035,"roof",base);
          moon("sign",0,3.16,2.74*side,.26,s.last===2?1:2,lit?pearl:i?blue:red,side,lit||!s.from);
          // Raised soup bowl and pair of chopsticks on the enamel sign.
          const fg=2.81*side,light={...base,material:6,emission:.32};
          b.beam("lip",[-.185,3.15,fg],[.185,3.15,fg],.025,"white",light);
          b.beam("foot",[-.058,3.025,fg],[.058,3.025,fg],.028,"white",light);
          for(const j of [-1,1]){
            b.beam("curve-"+j,[j*.153,3.145,fg],[j*.061,3.045,fg],.029,"white",light);
            b.beam("stick-"+j,[.012+j*.026,3.18,fg],[.119+j*.026,3.322,fg],.017,"ivory",light);
          }
          if(kitchen===i&&!finished){
            for(let j=0;j<3;j++){
              const lift=still?.5:(now*.72+j*.32)%1;
              b.ball("steam-"+j,1.32+.11*j,1.84+lift*.43,side*.73,.042,.09,.036,"ivory",base);
            }
          }
          if(s.stamps&(1<<i)){
            b.part("pin",.48,3.61,2.42*side,.025,.21,.055,"silver",base);
            moon("stamp",.48,3.46,2.42*side,.088,2,pearl,side,true);
          }
          b.part("knot",0,2.78,2.74*side,.05,.17,.055,i?blue:red,on);
        });
      }
      if(!near(shutter))return;
      b.site(name("shutter"),TITLE,shutter.x,shutter.z,"三只搪瓷灯盘",()=>{
        const pattern=order(),t=still?0:now;
        for(let i=0;i<3;i++){
          const x=tiles[i].x-shutter.x,done=s.from&&pattern.indexOf(i)<s.n;
          const tint=s.wet?blue:red,paint=done?pearl:s.from?tint:"ivory";
          b.beam("wire-"+i,[x,3.22,-1.04],[x,2.62,-1.10],.023,"roof",base);
          moon("moon-"+i,x,2.19,-1.10,.393,i,paint,1,s.from||s.last===1&&!night);
          b.part("tray-"+i,x,1.62,-1.07,.88,.063,.18,"ink",base);
          if(!s.from||s.n===3)continue;
          const progress=foot===i?Math.min(1,held/.65):0;
          b.cylinder("ring-"+i,x,.399,0,.576,.008,.576,foot===i?pearl:paint,on);
          b.cylinder("floor-"+i,x,.407,0,.516,.006,.516,ink,base);
          for(let j=0;j<=i;j++)b.cylinder(i+"-dot-"+j,x+.18*(j-i/2),.415,0,.058,.009,.058,paint,on);
          b.part("gauge-"+i,x,1.67,-.97,.055+.8*progress,.043,.04,pearl,on);
        }
        if(s.last===1&&!s.from){
          moon("dawn",0,2.19,-.95,.412,2,pearl,1,!night);
          for(let j=0;j<7;j++){
            const a=j*Math.PI/6+.04*Math.sin(t*1.2),p=r=>[r*Math.cos(a),2.19+r*Math.sin(a),-.88];
            b.beam("ray-"+j,p(.51),p(.68),.044,pearl,night?base:on);
          }
        }
      });
    }
    return Object.freeze({mission:{targets,nodes},bind,hold,atShop,evening,choose,active,update,draw,marker,drain,hint:()=>guide});
  }
  return Object.freeze({ID,TITLE,load,save,create,tiles});
});
