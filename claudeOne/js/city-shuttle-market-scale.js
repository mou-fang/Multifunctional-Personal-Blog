/* Real counterweight and pendulum game at the western market's old brass
 * scale. Input gives an intent, never a client-supplied mass, score or pose. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-daily-street"):root.CityShuttleDailyStreet);
  if(node)module.exports=api;
  if(root)root.CityShuttleMarketScale=api;
})(typeof window!=="undefined"?window:globalThis,function(D){
  "use strict";
  const ID=D.MARKET_ID, C=D.SHOPS[1],F=.36,BASE_Z=C.z-3.41;
  const ZONE=Object.freeze({x:C.x,y:F+1.30,z:C.z-3.82});
  const DAYS=Object.freeze([
    Object.freeze({name:"空竹篮",load:2,colour:[.71,.453,.26]}),
    Object.freeze({name:"青菜一包",load:3,colour:[.38,.64,.27]}),
    Object.freeze({name:"辣椒两把",load:4,colour:[.79,.28,.195]}),
    Object.freeze({name:"花生一袋",load:5,colour:[.75,.59,.36]})
  ]);
  const NIGHT=Object.freeze([
    Object.freeze({name:"备用空盘",load:1,colour:[.65,.67,.704]}),
    Object.freeze({name:"夜班饭包",load:3,colour:[.597,.42,.28]}),
    Object.freeze({name:"晚归的菜",load:4,colour:[.36,.535,.23]}),
    Object.freeze({name:"明早的米",load:5,colour:[.74,.68,.51]})
  ]);
  const clamp=(n,l=0,u=1)=>Math.max(l,Math.min(u,n)),
    spring=angle=>clamp(angle,-.37,.37), ease=t=>clamp(t)**2*(3-2*clamp(t));
  const gold=[.89,.67,.29],steel=[.41,.48,.49],jade=[.21,.45,.39],mint=[.42,.84,.60],black=[.17,.20,.23],ember=[1,.39,.226];
  const trim={material:21,solid:false},ink={material:6,emission:.14,solid:false},warm={material:6,emission:1.9,solid:false,parameter:10};
  const clip=(value,fallback)=>Number.isFinite(value)?value:fallback;
  function program(clock,{rain=0}={}){
    const minute=((clip(clock?.minutes,720)%1440)+1440)%1440;
    const night=minute<354||minute>=1160,wet=rain>.23;
    return Object.freeze({minute,night,wet,rain:clamp(clip(rain,0)),
      phase:night?(wet?"夜雨 · 自助校秤":"打烊后 · 自助校秤"):(wet?"雨天 · 摊位照开":"白天 · 西口陆续开门")});
  }
  function supported(p,reach){
    return !!p&&Number.isFinite(p.y)&&Math.abs(p.y-F)<.17&&Math.hypot(p.x-ZONE.x,p.z-ZONE.z)<2.64&&
      (!reach||reach({...p,y:p.y+1.63},ZONE));
  }
  function sequence(seed,run,shift){
    const pool=shift.night?NIGHT:DAYS,start=((seed+run+(shift.night?1:0)+(shift.wet?2:0))>>>0)%pool.length;
    const order=[0,2,1].map(offset=>pool[(start+offset)%pool.length]);
    // A damp wrapping cloth makes an extra quarter-jin in one round, not
    // all of them. The weight chosen still has to balance the visible arm.
    const wrap=shift.wet?(seed+run+1)%3:-1;
    return order.map((a,i)=>Object.freeze({name:i===wrap?a.name+"（带湿布）":a.name,load:a.load+(i===wrap?1:0),colour:a.colour}));
  }
  function create({seed=7,reach}={}){
    let shift=program(),ticket=0,boundary=false,blocked=false,frame=null,match=null,now=0,completed=false,run=0,lastScore=null,billShift=null;
    let theta=.22,omega=0,stable=0,dwell=0,mass=0,round=0,misses=0,phase="idle",delay=0,sound=null,soundSeq=0;
    function invalidate(){
      ticket++;boundary=false;frame=null;match=null;theta=.22;omega=0;stable=dwell=mass=round=misses=delay=0;phase="idle";sound=null;
    }
    const load=()=>match?.[round]?.load||0;
    function state(){
      return Object.freeze({theta,omega,stable,mass,round,misses,phase,score:round+(phase==="accepted"?1:0),
        pack:phase==="done"?null:match?.[round]||null,completed:phase==="done",lastScore,shift});
    }
    function card(){
      if(!boundary||blocked)return null;
      const code=state();
      let title="菜市西口 · 老铁秤",line=shift.phase,e="",f="",meter="";
      if(phase==="idle"){
        line=shift.night?"檐下留了个自助秤摊。试三袋，顺便给明早校零。":
          "齐叔还要称三袋。加砣，等铜指针停，再读数。";
        e=lastScore?"再称三袋":"接手老秤";
      }else if(phase==="done"){
        title="三袋都称好了";
        line=misses?"重验了 "+misses+" 次。那把葱是顺手送的。":"一次没重验。齐叔把最后一把葱推给你。";
        e="重新开一局";
      }else{
        title="第 "+(round+1)+"/3 袋 · "+match[round].name;
        e=phase==="balance"?"加一枚砣":"";
        f=phase==="balance"?"锁秤读数":"";
        meter="砣盘 "+[0,.25,.5,.75,1,1.25,1.5][mass]+" 斤";
        line=phase==="accepted"?"这袋够秤，下一袋在案板上。":phase==="miss"?"没到准线。拿回砣，再找一次平衡。":
          phase==="rock"?"摆动没停，等指针再靠近中线。":stable>=.56?"指针停在中线了，可以锁秤。":
          Math.abs(theta)<.023?"接近中线，先等住半秒。":theta>0?"货盘偏重，给砣盘再加一枚。":"砣盘偏重。加到头会从空盘重来。";
      }
      return Object.freeze({id:ID,serial:ticket,title,line,e,f,meter,pulse:stable>=.56,phase,
        done:phase==="done",color:shift.night?"gold":"jade",run,score:code.score});
    }
    function start(){
      run++;billShift=shift;match=sequence(seed,run,billShift);
      phase="balance";round=misses=0;mass=stable=dwell=0;theta=.22;omega=0;
      sound=null;ticket++;
    }
    function animate(dt){
      if(!match||phase==="done")return;
      if(phase==="accepted"||phase==="miss"||phase==="rock"){
        delay=Math.max(0,delay-dt);
        if(!delay){
          if(phase==="accepted"){
            round++;mass=0;stable=dwell=0;omega=0;
            if(round>=match.length){
              completed=true;phase="done";lastScore=Object.freeze({misses,run,night:billShift.night,wet:billShift.wet});
            }else phase="balance";
          }else if(phase==="miss"){
            mass=0;stable=dwell=0;phase="balance";
          }else phase="balance";
          ticket++;
        }
      }
      const n=Math.max(1,Math.ceil(dt*100)),step=dt/n;
      const target=phase==="done"?0:spring((load()-mass)*.096);
      for(let i=0;i<n;i++){
        omega+=(target-theta)*28*step-omega*6.8*step;
        theta=spring(theta+omega*step);
      }
      if(phase!=="balance")return;
      dwell+=dt;
      stable=Math.abs(load()-mass)===0&&Math.abs(theta)<.012&&Math.abs(omega)<.055?stable+dt:0;
    }
    function update({dt=0,time,clock,weather,player,busy}={}){
      shift=program(clock,weather);now=clip(time,now);
      const near=supported(player,reach);
      if(!near&&boundary)invalidate();
      if(near!==boundary||Boolean(busy)!==blocked)ticket++;
      boundary=near;blocked=Boolean(busy);
      if(boundary&&!blocked)animate(clamp(clip(dt,0),0,.12));
      frame=card();
      return frame;
    }
    function cue(kind){
      sound={type:kind,time:now,seq:++soundSeq};
    }
    function action(message,player){
      if(!frame||message?.serial!==ticket||!supported(player,reach)||blocked||
        !["E","F"].includes(message.key)||!(message.key==="E"?frame.e:frame.f))return false;
      if(phase==="idle"||phase==="done")start();
      else if(message.key==="E"){
        mass=(mass+1)%7;stable=dwell=0;omega+=mass===0?.21:-.21;
        cue("tap");ticket++;
      }else{
        if(stable>=.56){
          phase="accepted";delay=.52;cue(round===2?"finish":"good");
        }else if(dwell<.43||Math.abs(omega)>.109||mass===load()){
          phase="rock";delay=.37;
        }else{
          phase="miss";misses++;delay=.74;
          omega+=Math.sign(theta||1)*.14;cue("miss");
        }
        ticket++;
      }
      frame=card();return true;
    }
    function desk(b,audio,reduced){
      const s=state(),a=s.theta,at=dx=>[dx*Math.cos(a),F+1.351+dx*Math.sin(a),0],ord=s.pack;
      b.site("market-scale-live","西口老秤",C.x,BASE_Z,"读数来自实际摆动、装货和摆稳状态",()=>{
        b.part("pointer-mark",0,F+1.522,.321,.025,.255,.035,black,ink);
        b.part("balance-beam",0,F+1.351,0,2.1,.062,.071,gold,{...trim,roll:a});
        b.part("needle",0,F+1.509,.269,.04,.314,.024,s.stable>=.56?mint:ember,{...ink,roll:a});
        for(const k of [-1,1]){
          const [x,y]=at(k*.89);
          b.beam("hanger-"+k,[x,y,0],[x,y-.318,0],.031,steel,trim);
          b.cylinder("metal-dish-"+k,x,y-.332,0,.311,.053,.296,jade,trim);
          if(k<0&&ord){
            b.part("parcel",x,y-.248+ord.load*.015,-.018,.41,.117+ord.load*.032,.378,ord.colour,{material:13,solid:false});
            b.beam("paper-string",[x-.2,y-.21,0],[x+.2,y-.21,0],.018,gold,ink);
          }
          if(k>0)for(let j=0;j<mass;j++){
            b.cylinder("counterweight-"+j,x+(j%3-1)*.129,y-.278+Math.floor(j/3)*.063,
              Math.floor(j/3)*.11-.06,.061,.057,.052,steel,trim);
          }
        }
        for(let j=0;j<3;j++){
          const done=(completed&&phase==="done")||j<s.score;
          b.part("tally-"+j,(j-1)*.133,F+1.765,.333,.085,.066,.047,done?mint:black,done?warm:ink);
        }
        if(phase==="done"){
          for(let j=-1;j<=1;j++)b.beam("supper-onion-"+j,[j*.045,F+1.04,.31],[j*.063,F+1.14,.47],.038,mint,ink);
        }
      });
      if(sound&&now-sound.time<.31){
        const type=sound.type,kind=type==="tap"?"trail-stamp":type==="miss"?"door":"browse-bell",
          pitch=type==="finish"?1.41:type==="good"?1.22:type==="tap"?.97:.78;
        audio.unshift({...ZONE,id:ID+"-sound",radius:17,gain:type==="tap"?.30:.43,kind,pitch,oneShot:true,event:sound.seq});
      }
    }
    function awnings(b,audio,eye,reduced){
      b.site("market-weather-edges","菜市横巷 · 营业与雨檐",0,0,"用实际时间、雨势和灯况更新四个铺面",()=>{
        for(const [i,s] of D.SHOPS.entries()){
          if(Math.hypot(eye[0]-s.x,eye[2]-s.z)>58)continue;
          const [open,close]=D.MARKET_ANCHORS[i].hours;
          const shutter=1-(ease((shift.minute-open+13)/19)-ease((shift.minute-close)/22));
          const z=s.z-.54,w=s.w*.752;
          if(shutter>.06){
            const length=2.61*shutter;
            b.part("closed-grille-"+i,s.x,F+2.94-length/2,z,w,length,.065,steel,
              {material:22,solid:false,wx:.17,wy:.094});
            b.part("bottom-bar-"+i,s.x,F+2.94-length,z-.04,w,.097,.06,black,trim);
          }
          if(shutter<.94||shift.night&&i===1){
            b.part("working-lens-"+i,s.x,F+2.56,s.z-1.17,w*.51,.042,.13,gold,warm);
          }
          if(!reduced&&(shift.wet||i===0&&shutter<.53)){
            const drips=shift.wet?6:4;
            for(let j=0;j<drips;j++){
              const t=((now*(shift.wet?2.6:.74)+(j*.219+i*.136))%1),x=s.x+(j-drips*.48)*.63;
              if(shift.wet)b.part("drip-"+i+"-"+j,x,F+2.53-t*2.48,s.z-2.31,.019,.12,.021,[.62,.76,.79],{material:16,solid:false});
              else b.ball("steam-"+j,x+Math.sin(now+j)*.095,F+1.36+t*.94,s.z-3.5,.06+t*.056,.1,.065,[.81,.78,.67],
                {material:16,emission:.13,solid:false});
            }
          }
        }
      });
      if(shift.wet&&Math.hypot(eye[0]-C.x,eye[2]-BASE_Z)<16){
        audio.push({...ZONE,id:ID+"-eaves",radius:16,gain:shift.rain*.29,kind:"puddle-step",pitch:1.55,
          oneShot:true,event:Math.floor(now*1.37)});
      }
    }
    function draw(eye,reduced){
      if(!eye||Math.abs(eye[1]-F)>13||!D.SHOPS.some(s=>Math.hypot(eye[0]-s.x,eye[2]-s.z)<58))return null;
      return (b,audio)=>{
        if(Math.hypot(eye[0]-C.x,eye[2]-BASE_Z)<56)desk(b,audio,reduced);
        awnings(b,audio,eye,reduced);
      };
    }
    return Object.freeze({update,action,invalidate,draw,view:()=>frame,state});
  }
  function mount({stage,listen,act}){
    const d=stage.ownerDocument;
    const make=(tag,parent)=>{const node=d.createElement(tag);parent.appendChild(node);return node;};
    const card=make("aside",stage);card.className="cs-streetpulse cs-market-scale";card.dataset.quiet="false";
    card.hidden=true;card.setAttribute("aria-label","西口老秤");
    const head=make("header",card);head.className="cs-streetpulse__badge";
    const title=make("strong",head),meter=make("span",head);meter.className="cs-streetpulse__rank";
    const hint=make("p",card);hint.setAttribute("aria-live","polite");
    const actions=make("div",card),keys={};actions.className="cs-streetpulse__actions";
    for(const key of ["E","F"]){
      const btn=make("button",actions);btn.type="button";btn.dataset.scaleKey=key;
      btn.setAttribute("aria-keyshortcuts",key);listen(btn,"click",()=>act(key));keys[key]=btn;
    }
    const set=(e,s)=>{if(e.textContent!==s)e.textContent=s;};
    return Object.freeze({
      update(q,enabled,touch){
        card.hidden=!enabled||!q;
        if(card.hidden)return false;
        set(title,q.title);set(meter,q.meter);set(hint,q.line);
        card.dataset.scalePulse=q.pulse?"on":"off";
        for(const key of ["E","F"]){
          const label=q[key.toLowerCase()],b=keys[key];b.hidden=!label;
          if(label)set(b,(touch?"":key+" ")+label);
        }
        actions.hidden=!q.e&&!q.f;
        return true;
      },
      dispose(){card.remove();}
    });
  }
  return Object.freeze({ID,ZONE,program,supported,create,mount});
});
