/* Six physical bays and two people with actual tag requests. The controller
 * never addresses traffic, moves a parked car, or substitutes a list of cars. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;else root.CityShuttleShiftParking=api;
})(typeof globalThis==="object"?globalThis:this,function(){
  "use strict";
  const Y=.36,ISLAND=.53,PREFIX="port-park-wait",ID="square";
  const BOUNDS=Object.freeze([2137,-910.5,2171,-876.5]);
  const AISLE=Object.freeze([2151.15,-910.5,2156.85,-876.5]);
  const FLOOR="metro/block-port-shift-market/shift-square";
  const CURBS=Object.freeze({west:2148.05,east:2159.95});
  const MK=Object.freeze({A:"拱桥",G:"海鸟",S:"齿轮"});
  const P=(id,x,z,y=ISLAND)=>Object.freeze({id,x,y,z});
  const BOARD=P("board",2162.44,-884.65),AISLE_HINT=P("walk",2154,-884.8,Y);
  const WEST=P("west",2145.52,-885.75),EAST=P("east",2161.31,-905.08);
  const COLOURS=Object.freeze([[.591,.457,.329],[.45,.568,.58],[.697,.723,.66],[.41,.566,.514],[.505,.383,.36],[.488,.473,.59]].map(Object.freeze));
  const Z=Object.freeze([-903.4,-897.1,-890.8]);
  const defs=[["A4","car"],["G9","van"],["S4","car"],["S9","van"],["A9","car"],["G4","car"]];
  const BAYS=Object.freeze(defs.map(([tag,type],i)=>{
    const west=i<3,row=west?"west":"east",x=west?2149.40:2158.60,z=Z[i%3],yaw=i%2?Math.PI:0,
      id=row.charAt(0)+(i%3+1),postX=west?2146.65:2161.34;
    const board=P(id,postX,z+.34),post=P(id+"-pole",west?2147.56:2160.43,z+.39,.99),
      lens=P(id+"-face",post.x+(west?-.33:.33),post.z,post.y);
    return Object.freeze({id,tag,type,row,side:west?1:-1,x,y:Y,z,yaw,board,post,lens,paint:COLOURS[i],
      width:type==="van"?2.12:1.94,length:type==="van"?5.2:4.6,
      floorRef:FLOOR,curbRef:PREFIX+"/"+ID+"/curb-"+row,mark:MK[tag[0]],digit:tag[1]});
  }));
  const CREW=Object.freeze([
    Object.freeze({id:"porter",name:"搬运工何师傅",spot:WEST,meet:P("meet-west",2144.85,-884.78)}),
    Object.freeze({id:"sorter",name:"分拣工阿圆",spot:EAST,meet:P("meet-east",2162.38,-905.08)})
  ]);
  const find=id=>BAYS.find(q=>q.id===id);
  const pos=p=>!!p&&[p.x,p.y,p.z].every(Number.isFinite);
  const near=(p,q,r=1.43)=>pos(p)&&Math.abs(p.y-q.y)<.245&&Math.hypot(p.x-q.x,p.z-q.z)<r;
  function style(minutes,rain){
    const m=Number.isFinite(minutes)?((minutes%1440)+1440)%1440:720;
    return m<390||m>=1140?(rain>.25?"night-rain":"night"):(rain>.25?"day-rain":"day");
  }
  function mix(n){
    n=Math.imul(n+0x8307,0x937795d7);
    n=Math.imul(n^(n>>>16),0x3afe5ce9);
    return (n^(n>>>15))>>>0;
  }
  function plan(seed,round,variant){
    const n=mix(seed+round*17)%BAYS.length,pool=BAYS.filter((q,i)=>i!==n&&q.mark!==BAYS[n].mark&&q.digit!==BAYS[n].digit);
    const pair=[BAYS[n],pool[mix(seed+12+round*29)%pool.length]],late=variant.startsWith("night")?1:0;
    return [late,1-late].map((j,i)=>({crew:CREW[j],ive:i,bay:pair[i]}));
  }
  function restored(item){
    if(!item||!Array.isArray(item.cars)||item.cars.length!==2||item.cars[0]===item.cars[1]||!item.cars.every(id=>find(id))||
       !["night","night-rain","day","day-rain"].includes(item.weather))return null;
    return {cars:[...item.cars],weather:item.weather};
  }
  function create({seed=1828,canReach,ledger}={}){
    let phase="idle",manifest=null,s=Number.isInteger(seed)?seed:1828,turn=0,round=0,rev=0,clock=0,effect=0,
      fresh={},view=null,read="",last=restored(ledger),dirty=false,receipt=null;
    const requested=()=>manifest?.steps[turn]??null;
    const readable=(p,bay)=>near(p,bay.board)&&(!canReach||canReach({...p,y:p.y+.91},bay.lens));
    const present=id=>Array.isArray(fresh.crew)?fresh.crew.find(q=>q?.id===id&&near(q,CREW.find(c=>c.id===id).spot,1.58)):null;
    const badge=bay=>bay.mark+"纹，号尾 "+bay.digit;
    const atCrew=(p,c)=>{
      const q=present(c.id);
      return q&&near(p,q,1.63)&&Math.hypot(p.x-q.x,p.z-q.z)>.82&&(!canReach||canReach({...p,y:p.y+.97},{...q,y:q.y+.97}));
    };
    const readyAt=(p,q)=>near(p,q)&&(!canReach||canReach({...p,y:p.y+.79},{...q,y:q.y+.79}));
    const offer=()=>requested()&&badge(requested().bay);
    function update(input={}){
      fresh=input;
      clock+=Math.max(0,Math.min(.12,Number(input.dt)||0));
      const p=input.p,weather=style(input.minutes,input.rain);
      const visible=pos(p)&&p.x>BOUNDS[0]-18&&p.x<BOUNDS[2]+18&&p.z>BOUNDS[1]-18&&p.z<BOUNDS[3]+15&&Math.abs(p.y-Y)<2.9;
      if(!visible||input.busy){view=null;return null;}
      const here=readyAt(p,BOARD),around=BAYS.find(q=>readable(p,q)),actor=CREW.find(c=>atCrew(p,c)),need=requested();
      const at=here?BOARD.id:around?around.id:actor?.id||"";
      let title="东港 · 临停交班",line="先在灯凳旁拿临停单。别到车道里问。",e="",f="",target=BOARD;
      const old=around&&read===around.id;
      if(phase==="idle"){
        if(here){line=last?"上一班已验 "+last.cars.map(id=>find(id).tag).join("、")+"；还能再领一张临停单。":"两位工人来换班，问问他们哪辆车可以坐。";e="接临停单";}
        else if(around){title="实体停牌 · "+around.tag;line=old?badge(around):"停在岛缘的车都在，侧边能读到牌。";f="核看停牌";}
      }else if(phase==="brief"){
        title=need.crew.name;target=need.crew.meet;line=present(need.crew.id)?"站岛边问牌，图案和号码都要对。":"在岛边等，给赶来的工友留半步。";
        if(at===need.crew.id)e="问哪张牌";
      }else if(phase==="search"){
        title=need.crew.name+"要找的车";target=AISLE_HINT;
        line=offer()+"。去车旁看实体牌。";
        if(around){
          f="核看停牌";
          if(old){
            if(around.id===need.bay.id){line="正是这张牌。确认后，工友会沿人行岛走过去。";e="指认这辆";}
            else line="这个是"+badge(around)+"；要找 "+offer()+"。";
          }
        }
      }else if(phase==="return"){
        title="两辆都认齐了";target=BOARD;line=here?"盖个交班章，留下这班记录。":"回候车灯凳把临停单销掉。";
        if(here)e="交还临停单";
      }else if(phase==="done"){
        title="换班确认完成";line=here?"新一班来时还能再排。":"车仍停在场内，工人都从岛上走。";
        if(here)e="查看下一班";
      }
      const sig=[phase,at,e,f,turn,read].join("/");
      if(!view||view.sig!==sig)rev++;
      view=Object.freeze({id:ID,serial:rev,at,sig,phase,e,f,title,line,target,weather,turn});
      return view;
    }
    function action(msg,p){
      if(!view||fresh.busy||!msg||msg.id!==ID||msg.serial!==view.serial||msg.at!==view.at||
         (msg.key!=="E"&&msg.key!=="F")||!(msg.key==="E"?view.e:view.f))return false;
      if(msg.key==="F"){
        const q=find(view.at);
        if(!q||!readable(p,q)||!["idle","search"].includes(phase))return false;
        read=q.id;
      }else if(phase==="idle"||phase==="return"||phase==="done"){
        if(!readyAt(p,BOARD))return false;
        if(phase==="idle"){
          const variant=style(fresh.minutes,fresh.rain);
          manifest={steps:plan(s,round++,variant),weather:variant,picks:[]};
          phase="brief";turn=0;
        }else if(phase==="return"){
          last={cars:manifest.picks.map(x=>x.bay),weather:manifest.weather};
          phase="done";dirty=true;
        }else{phase="idle";manifest=null;turn=0;}
        read="";
      }else if(phase==="brief"){
        const entry=requested();
        if(view.at!==entry.crew.id||!atCrew(p,entry.crew))return false;
        phase="search";read="";
      }else if(phase==="search"){
        const entry=requested(),q=find(view.at);
        if(q?.id!==entry.bay.id||read!==q.id||!readable(p,q))return false;
        manifest.picks.push({crew:entry.crew.id,bay:q.id});
        phase=++turn<2?"brief":"return";read="";
      }else return false;
      view=null;receipt={time:clock,serial:++effect,phase,mark:read||manifest?.picks.at(-1)?.bay||""};return true;
    }
    function snapshot(){return {phase,turn,weather:style(fresh.minutes,fresh.rain),last:restored(last),
      crew:requested()?.crew.id||"",assignments:manifest?.picks.map(x=>({...x}))||[],time:clock};}
    function takeLedger(){if(!dirty)return null;dirty=false;return restored(last);}
    function takeReceipt(){const q=receipt;receipt=null;return q;}
    function relocate(){phase="idle";turn=0;view=null;manifest=null;read="";receipt=null;}
    return Object.freeze({update,action,snapshot,peek:()=>view,takeLedger,takeReceipt,relocate});
  }
  return Object.freeze({Y,ISLAND,PREFIX,ID,BOUNDS,AISLE,FLOOR,CURBS,BOARD,CREW,BAYS,find,style,plan,create});
});
