/* WX 6 · 给天空补一条. The booth only operates its own miniature set.
 * The two halves of a projected picture follow the operator on the rail. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.CityShuttleWeatherStudio=api;
})(typeof globalThis==="object"?globalThis:this,function(){
  "use strict";
  const ID="wx-six",TITLE="给天空补一条",KEY="claudeOne:city-shuttle-wx6:v1";
  const names=["","日光","雨帘","冰花"],colors=["ink","warm","blue","white"];
  const targetIds=["host","sun","rain","ice","rec"].map(q=>ID+"-"+q);
  const takeName=n=>names[Math.abs(n)]+" · "+(n<0?"借景版":"实况版");
  const blank=()=>({v:1,rev:0,stage:0,sky:0,latest:0,archive:0});
  function clean(value){
    if(value?.v!==1)return blank();
    const {rev,stage,sky,latest,archive}=value;
    if(![rev,stage,sky,latest,archive].every(Number.isSafeInteger)||rev<0||rev>1e9||
      stage<0||stage>3||sky<0||sky>3||!!stage!==!!sky||Math.abs(latest)>3||
      archive<0||archive>3||(latest?!(archive&(latest>0?1:2)):!!archive))return blank();
    return {v:1,rev,stage,sky,latest,archive};
  }
  function load(storage){
    try{return clean(JSON.parse((storage||globalThis.localStorage).getItem(KEY)));}
    catch{return blank();}
  }
  function save(ledger,storage){
    try{
      const next=clean(ledger),before=load(storage);
      if(next.rev>before.rev&&(next.archive&before.archive)===before.archive)
        (storage||globalThis.localStorage).setItem(KEY,JSON.stringify(next));
    }catch{/* The current session keeps the take if storage is disabled. */}
  }
  function selection(w){
    if(w.hail>.055||w.snow>.055&&w.snow>=w.rain)return 3;
    return w.rain>.055?2:1;
  }
  function create(lot,ledger){
    const state=clean(ledger),{x,z,places}=lot;
    let live=1,exposure=0,error=0,guide="",sound=null,dirty=false;
    const lens=()=>({x:x+(state.sky-2)*2.66,y:.36,z:z-3.54});
    const prefix=k=>ID+"-"+k;
    const episode=()=>state.latest?"上回播的是"+takeName(state.latest)+"。":"";
    const report=()=>["","路面没有雨雪，用日光片。","收音杆在滴水，用雨帘片。","冰晶挂在镜头上，用冰花片。"][state.sky];
    const next=()=>["找阿旻领一张天气条。",report()+"到对面转景台上片。",
      "沿屏幕前金线左右走，把两半图案合起来，朝屏幕站稳一秒。","合焦了。去右边 REC 台选结尾。"][state.stage];
    const close={id:"close",label:"先离开"};
    const btn=(id,label,page)=>({id:prefix(id),label,next:prefix(page)});
    const nodes={};
    function page(id,text,choices=[close]){
      nodes[prefix(id)]={get text(){return typeof text==="function"?text():text;},choices};
    }
    page("intro",()=>episode()+"台里的天气片断成了两半。借你一双脚，帮我把它对上？先把这会儿的天记在纸条上。",[
      btn("start","接下天气条","forecast"),close]);
    page("forecast",()=>next());
    page("retake",()=>next()+" 要是想换个天气，可以退掉这张。",[
      btn("return","退回这条","returned"),close]);
    page("returned",()=>episode()+"天气条已收好，随时可以再来。");
    page("first",()=>episode()+"先去棚下 WX 台找导播阿旻。");
    page("wrong",()=>report()+"这盘片不对，看看相邻的台子。");
    page("insert",()=>names[state.sky]+"片对上了。转动手轮，把片尾穿过两只导轮。",[
      btn("thread","转动手轮上片","aim"),close]);
    page("aim",()=>next());
    page("final","最后几秒想留给谁？实况给赶路的人看，借景寄给一位想换换天的街坊。",[
      btn("air","播出街头实况","aired"),btn("mail","寄出一格借景","sent"),close]);
    page("aired",()=>["","面包店照着阳光把小桌搬到街边了。","候车的人看见雨帘，往棚下挪了两步。","北门跑者看见冰花，给手套翻出了绒面。"][state.latest]);
    page("sent",()=>["","棉织巷回信「把这格阳光夹在床单上，今天算晒过了。」","花圃回信「小苗看着屏幕，把叶子都转过来了。」","东港回信「把这格冰花贴在风扇前，夜班凉快多了。」"][-state.latest]);
    function opening(i){
      if(i===0)return state.stage?"retake":"intro";
      if(!state.stage)return "first";
      if(i===4)return state.stage===3?"final":"forecast";
      return state.stage!==1?"forecast":state.sky===i?"insert":"wrong";
    }
    const targets=places.map((p,i)=>({
      id:targetIds[i],kind:i?"object":"person",speaker:i===0?"导播 · 阿旻":i===4?"播出席 · REC":names[i]+"转景台",
      ...(i?{objectId:"metro/block-weather-studio/"+(i===4?"desk-4":"reel-"+i)}:{actorId:targetIds[0]}),
      get entry(){return prefix(opening(i));},
      get label(){return i===0?"问阿旻要天气条":i===4?"查看播出席":"检查 0"+i+" 号"+names[i]+"片";},
      reach:1.88,requiresSight:true,dismissOnLeave:true,locate:ctx=>ctx.vehicle||ctx.carry?null:p.reach
    }));
    function mark(p,kind,pitch){
      dirty=true;
      sound={id:ID+"-sound",event:++state.rev,kind,oneShot:true,pitch,gain:.72,radius:14,x:p.x,y:1.5,z:p.z};
    }
    function choose(target,action){
      const i=targetIds.indexOf(target);
      if(i<0||!nodes[prefix(opening(i))].choices.some(c=>action===c.id)||action==="close")return false;
      if(action===prefix("start")){state.stage=1;state.sky=live;}
      else if(action===prefix("return")){state.stage=state.sky=0;}
      else if(action===prefix("thread"))state.stage=2;
      else if(action===prefix("air")||action===prefix("mail")){
        const air=action===prefix("air");
        state.latest=state.sky*(air?1:-1);state.archive|=air?1:2;
        state.stage=state.sky=0;
      }else return false;
      guide="";exposure=0;error=0;
      mark(places[i],i===0?"paper-rustle":i===4?"trail-stamp":"browse-bell",.84+i*.095);
      return true;
    }
    function shooting(p){
      return !!(state.stage&&p&&Math.abs(p.y-.36)<=.2&&Math.abs(p.x-x)<=12&&Math.abs(p.z-z)<=12);
    }
    function update(p,dt,weather){
      live=selection(weather);guide="";
      if(!shooting(p)){
        exposure=0;return;
      }
      if(state.stage!==2){guide=state.stage===1?"阿旻的天气条 · 找 0"+state.sky+" 号"+names[state.sky]+"片":next();return;}
      const point=lens(),dx=p.x-point.x;
      error=Math.max(-2.85,Math.min(2.85,dx*.92));
      const onLine=Math.abs(p.z-point.z)<.72,faces=Math.cos(p.yaw)>.77;
      const locked=onLine&&faces&&Math.abs(dx)<.47&&p.speed<.35&&!p.crouched;
      exposure=locked?exposure+Math.max(0,Math.min(dt,.1)):0;
      if(exposure>=1){
        state.stage=3;error=0;
        mark(point,"browse-bell",1.29);guide=next();return;
      }
      guide=!onLine?"站上 WX 屏幕前的金线":!faces?"面向大屏，让两片图案重合":
        Math.abs(dx)>=.47?(dx<0?"往右走":"往左走")+" · 两片图案要合成一个":
        p.crouched?"站起来对焦":!locked?"停步对焦":"正在曝光 · "+Math.floor(exposure*100)+"%";
    }
    function marker(){
      const i=state.stage===1?state.sky:state.stage===3?4:0;
      const p=state.stage===2?lens():places[i].stand;
      return {id:ID,kind:"street-life",label:"露天演播台 · "+TITLE,phase:state.stage?"shoot":"open",
        x:p.x,y:p.y,z:p.z,range:6,detail:"旧城北延路，电视台西侧。"+episode()+next()};
    }
    function drain(){if(!dirty)return null;dirty=false;return {...state};}
    function draw(b,audio,events,camera,actors,now,reduced){
      events.push(marker());
      if(Math.hypot(camera[0]-x,camera[2]-z)>54||Math.abs(camera[1]-.36)>12){sound=null;return 0;}
      if(sound){audio.unshift(sound);sound=null;}
      const p=places[0],host={x:p.x,y:p.y,z:p.z-1.03,yaw:0,name:"阿旻",onDeck:false};
      actors.drawPerson(b,targetIds[0],host,actors.PROFILES.find(q=>q.id==="linen-coat"),
        state.stage===1?"talk":"wait",reduced?0:now,0,Math.hypot(camera[0]-p.x,camera[2]-p.z),0);
      const lit={material:6,emission:.86,solid:false},paper={material:2,solid:false};
      b.site(ID,TITLE,x,z,"金线上左右移动，拼齐两半天空。",()=>{
        // Two independently projected halves. Each plate uses the same
        // silhouette on the reel, the large screen and the return card.
        function picture(id,n,cx,cy,cz,scale,gap){
          const color=colors[n];
          for(const s of [-1,1]){
            const side=id+"-"+s,base=cx+s*gap;
            const segment=(key,a,h,u,v,w)=>b.beam(side+"-"+key,
              [base+s*a*scale,cy+h*scale,cz],[base+s*u*scale,cy+v*scale,cz],w*scale,color,lit);
            if(n===1){
              for(let k=0;k<6;k++){
                const a=k*Math.PI/6,c=a+Math.PI/6;
                segment(k,.55*Math.sin(a),.55*Math.cos(a),.55*Math.sin(c),.55*Math.cos(c),.15);
                segment("ray"+k,.76*Math.sin(a+.25),.76*Math.cos(a+.25),1.04*Math.sin(a+.25),1.04*Math.cos(a+.25),.115);
              }
            }else if(n===2){
              segment("cloud",0,.2,.69,.2,.18);
              segment("crown",0,.75,.36,.75,.18);
              segment("rise",.36,.75,.64,.5,.18);
              segment("turn",.64,.5,.78,.3,.18);
              for(let k=0;k<3;k++)segment(k,.19+k*.25,-.09,.07+k*.25,-.65,.11);
            }else{
              for(const k of [-1,0,1]){
                const a=Math.PI*k/3,u=Math.cos(a),v=Math.sin(a);
                segment(k,0,0,u,v,.105);
                for(const t of [-1,1])segment(k+"-arm"+t,.57*u,.57*v,.78*u+t*.21*v,.78*v-t*.21*u,.10);
              }
            }
          }
        }
        for(let i=1;i<=3;i++){
          const u=places[i].x-x,on=i===state.sky;
          picture("dial"+i,i,u,1.94,6.55,.51,0);
          const angle=on&&state.stage>=2&&!reduced?now*1.4:0;
          b.part("reel-stripe"+i,u,1.311,6.5,1.70,.017,.098,on?"white":"silver",{...lit,yaw:angle});
          if(on)b.part("reel-lamp"+i,u,2.78,6.72,1.13,.09,.11,"gold",lit);
        }
        const sky=state.stage?state.sky:Math.abs(state.latest)||live;
        const gap=state.stage===2?Math.abs(error):state.stage===1?2.28:0;
        picture("set",sky,0,2.57,-9.31,1.11,gap);
        b.text("tally",state.stage===3?"REC":state.stage?"WX":state.latest<0?"POST":"LIVE",
          3.79,3.52,-9.28,state.stage===3?"red":"white",.19);
        if(state.stage===2){
          b.part("track",0,.374,-3.54,10.8,.015,.126,"gold",lit);
          for(let i=-2;i<=2;i++)b.part("tick"+i,i*2.66,.38,-3.54,.116,.012,.46,"white",lit);
          const bar=Math.max(.038,exposure*8);
          b.part("expose",bar/2-4,1.31,-9.31,bar,.143,.09,"teal",lit);
        }
        if(state.stage===3)b.part("ready",6,1.48,-7.41,1.6,.094,.5,"red",lit);
        if(state.latest){
          b.part("postcard",6,2.26,-8.25,2.63,1.53,.113,"roof",paper);
          b.part("stand",6,1.06,-8.25,.19,1.4,.17,"teal",paper);
          picture("card",Math.abs(state.latest),6,2.42,-8.14,.46,0);
          b.text("edition",state.latest<0?"MAIL":"AIR",6,1.79,-8.09,"white",.14);
          for(const k of [1,2])if(state.archive&k)b.part("seal-"+k,k===1?5:7,2.76,-8.15,.24,.27,.08,k===1?"red":"gold",lit);
        }
      });
      return 1;
    }
    return Object.freeze({mission:{nodes,targets},draw,choose,update,shooting,marker,drain,hint:()=>guide});
  }
  return Object.freeze({ID,TITLE,create,load,save});
});
