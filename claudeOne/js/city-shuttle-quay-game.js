/* 《空箱也要对号》. The Worker owns the foam yard. Only the buttons and
 * directional keys cross the thread boundary, never a crate destination. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-quay-game-lot"):root.CityShuttleQuayGameLot,
    node?require("./city-shuttle-port-repair"):root.CityShuttlePortRepair);
  if(node)module.exports=api;
  else root.CityShuttleQuayGame=api;
})(typeof globalThis==="object"?globalThis:this,function(lot,repair){
  "use strict";
  const {ID,X,Y,Z,DESK,TARGETS}=lot;
  const TOP=2.18,BASE=.43,HOME={x:X,z:Z},SLOW=.72,FAST=3.6;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  const ease=t=>t*t*(3-2*t);
  const mix=(a,b,t)=>a+(b-a)*t;
  function camera(aspect){
    const h=Math.max(12.5,4+10/clamp(Number.isFinite(aspect)?aspect:1,.5,4)),back=h*.49;
    return [X,h,Z+back,0,-Math.atan2(h-1,back),0,0];
  }
  function create({reach}={}){
    let phase="idle",serial=0,calibrated=0,landed=0,open=false,at=false,near=false;
    let x=X,z=Z,y=TOP,vx=0,vz=0,time=0,slow=false,ping=null,move=null;
    let notice="",until=0,awarded=false;
    const active=()=>phase!=="idle";
    const aim=()=>phase==="calibrate"||phase==="carry";
    const target=()=>Math.min(2,calibrated<3?calibrated:landed);
    const aligned=()=>dist({x,z},TARGETS[target()])<=.36;
    const speed=()=>Math.hypot(vx,vz);
    const ready=()=>aim()&&aligned()&&speed()<=.8&&(phase!=="carry"||slow);
    function beside(p){
      return !!p&&Math.abs(p.y-Y)<.26&&p.z>=DESK.z-.4&&p.z<=DESK.z+.99&&Math.abs(p.x-X)<=1.26&&
        (!reach||reach({x:p.x,y:p.y+1.48,z:p.z},{x:X,y:Y+1.46,z:DESK.z-.55}));
    }
    function enter(next){
      phase=next;move=null;vx=vz=0;serial++;
    }
    function reset(){
      enter("idle");x=X;y=TOP;z=Z;slow=false;notice="";ping=null;
      calibrated=landed=0;near=at=false;
    }
    // The carriage only travels at the top of its stroke. Below that
    // height the claw moves vertically above the source or a marked pad.
    function tween(next,end,height,seconds,then){
      enter(next);
      move={x,y,z,end,height,seconds,then,t:0};
    }
    function home(then){
      tween("return",HOME,TOP,Math.max(.38,dist({x,z},HOME)/4.2),then);
    }
    function pick(){
      tween("pick",HOME,BASE,.61,()=>{
        tween("lift",HOME,TOP,.78,()=>{slow=false;enter("carry");});
      });
    }
    function land(){
      const pad=TARGETS[landed];
      tween("drop",pad,TOP,.21,()=>tween("drop",pad,BASE,1.13,()=>{
        landed++;ping=landed===3?"done":"land";
        tween("lift",pad,TOP,.58,()=>home(()=>{
          if(landed===3){awarded=true;enter("done");}
          else pick();
        }));
      }));
    }
    function retry(reason){
      const previous=phase,anchor=previous==="calibrate"&&calibrated?TARGETS[calibrated-1]:HOME;
      ping="miss";notice=reason;until=time+2.5;
      tween("return",anchor,TOP,Math.max(.27,dist({x,z},anchor)/4.6),()=>{
        slow=true;enter(previous);
      });
      move.cargo=previous==="carry";
    }
    function drive(dt,flags){
      const u=Number(!!(flags&8))-Number(!!(flags&4)),v=Number(!!(flags&2))-Number(!!(flags&1));
      const k=(slow?SLOW:FAST)/Math.max(1,Math.hypot(u,v));
      if(speed()>1.5&&vx*u+vz*v<-.52*speed()){
        retry("急反向了，先松手再换向");return;
      }
      const a=1-Math.exp(-dt*(slow?24:16));
      vx=mix(vx,u*k,a);vz=mix(vz,v*k,a);
      x=clamp(x+vx*dt,X-4.4,X+4.4);z=clamp(z+vz*dt,Z-3.2,Z+3.2);
      if(Math.abs(x-X)>=4.39999)vx=0;
      if(Math.abs(z-Z)>=3.19999)vz=0;
    }
    function update({p,minutes,busy=false,dt=0,flags=0}={}){
      const available=!repair.shift(minutes).night;
      const visible=!busy&&!!p&&Math.abs(p.y-Y)<.45&&dist(p,DESK)<8.5;
      const present=visible&&beside(p);
      if(active()&&(!present||!available))reset();
      if(at!==present||open!==available)serial++;
      near=visible;at=present;open=available;
      let rest=clamp(Number.isFinite(dt)?dt:0,0,.25);
      while(rest>1e-8){
        const step=Math.min(rest,1/60);time+=step;rest-=step;
        if(move){
          const m=move;
          m.t=Math.min(1,m.t+step/m.seconds);
          const f=ease(m.t);
          x=mix(m.x,m.end.x,f);z=mix(m.z,m.end.z,f);y=mix(m.y,m.height,f);
          if(m.t>=1)m.then();
        }else if(aim())drive(step,flags);
      }
    }
    function action(msg,p){
      if(!msg||msg.at!==ID||msg.serial!==serial||!at||!open||!beside(p))return false;
      if(msg.key==="F"&&active()){reset();return true;}
      if(msg.key==="C"&&aim()){slow=!slow;serial++;return true;}
      if(msg.key!=="E")return false;
      if(!active()){
        enter("calibrate");ping="align";return true;
      }
      if(phase==="done"){reset();return true;}
      if(!aim())return false;
      if(speed()>.8){retry("滑得太快，松手等一下");return true;}
      if(!aligned()){retry("垫圈没对上，跟着图形走");return true;}
      if(phase==="carry"&&!slow){retry("空箱怕弹，切慢档再放");return true;}
      notice="";ping="align";
      if(phase==="carry")land();
      else{
        const pad=TARGETS[calibrated++];
        tween("return",pad,TOP,.19,()=>{
          if(calibrated===3)home(pick);
          else enter("calibrate");
        });
      }
      return true;
    }
    function view(){
      if(!near)return null;
      const q={at:at?ID:null,serial,active:active(),phase,slow,calibrated,landed,
        title:"空箱也要对号",badge:"公众工坊",line:"南棚的手轮和拨杆都能用，走到台前试试。"};
      if(!open)q.line="小吊车收工了。每天 06:10 至 18:45 开放。";
      else if(!active()){
        if(at){q.e=awarded?"再来一轮":"接手轮";q.line=awarded?"收工单上盖了三个印。师傅留了把空椅。":"先校三种图形，再把三个泡棉箱慢放进圈。";}
      }else{
        q.f="离开";q.badge=calibrated<3?"校位 "+calibrated+"/3":"落箱 "+landed+"/3";
        if(phase==="done"){q.line="最后一箱也稳了。师傅把三枚印盖在你的收工单上。";q.e="签收";}
        else if(aim()){
          const t=TARGETS[target()],dx=t.x-x,dz=t.z-z;
          const guide=aligned()?speed()>.8?"先松手":phase==="carry"&&!slow?"切慢档":"已对准":
            (Math.abs(dx)>.17?(dx<0?"←":"→")+Math.abs(dx).toFixed(1)+" ":"")+
            (Math.abs(dz)>.17?(dz<0?"↑":"↓")+Math.abs(dz).toFixed(1):"");
          q.title=t.name+" · "+(slow?"慢档":"快档");
          q.line=notice&&time<until?notice:aligned()?guide+(ready()?(phase==="carry"?" · 放箱":" · 校位"):""):
            guide+"  "+(phase==="carry"?"慢档放箱":"对准垫心");
          q.c=slow?"快档":"慢档";q.e=phase==="carry"?"放箱":"校位";
        }else q.line=notice&&time<until?notice:phase==="drop"?"轻放，等夹爪松开":phase==="pick"?"取下一只泡棉箱":phase==="lift"?"吊爪升起":"小车回位";
      }
      return q;
    }
    function world(){
      const held=phase==="carry"||phase==="drop"||!!move?.cargo||phase==="lift"&&move.end===HOME;
      const w={phase,x,y,z,held,target:target(),calibrated,landed,aligned:aligned(),ready:ready(),slow,speed:speed(),open,time,ping};
      ping=null;
      return w;
    }
    return Object.freeze({update,action,view,world,reset,locked:active});
  }
  function mount({stage,listen,act}){
    const add=(tag,parent,style)=>{
      const node=stage.ownerDocument.createElement(tag);
      if(style)node.className=style;
      parent.appendChild(node);return node;
    };
    const card=add("aside",stage,"cs-streetpulse cs-quay-game");
    card.hidden=true;card.setAttribute("aria-label","空箱也要对号");
    const head=add("header",card,"cs-streetpulse__badge");
    const title=add("strong",head),badge=add("span",head,"cs-streetpulse__rank");
    const hint=add("p",card),actions=add("div",card,"cs-streetpulse__actions");
    const keys={};
    for(const key of ["E","C","F"]){
      const button=add("button",actions);
      button.type="button";button.dataset.quayKey=key;
      button.setAttribute("aria-keyshortcuts",key);
      listen(button,"click",()=>act(key));keys[key]=button;
    }
    const put=(node,value)=>{if(node.textContent!==value)node.textContent=value;};
    return {update(q,show,touch){
      card.hidden=!show||!q;
      if(card.hidden)return false;
      card.dataset.quay=q.phase;
      put(title,q.title);put(badge,q.badge);
      const steer=q.c&&/[←→↑↓]/.test(q.line)?(touch?"方向键":"WASD")+" · ":"";
      put(hint,steer+q.line);
      actions.hidden=touch||(!q.e&&!q.c&&!q.f);
      for(const [code,btn] of Object.entries(keys)){
        const label=q[code.toLowerCase()];
        btn.hidden=!label;
        if(label)put(btn,code+" "+label);
      }
      return true;
    },dispose(){card.remove();}};
  }
  function marker(){
    return {id:"foam-yard",kind:"street-life",station:ID,phase:"play",label:"东港公众工坊 · 空箱也要对号",
      ...DESK,range:12,detail:"七号修件市集以北，06:10 至 18:45 在南棚试试三色吊车。"};
  }
  return Object.freeze({create,camera,mount,marker});
});
