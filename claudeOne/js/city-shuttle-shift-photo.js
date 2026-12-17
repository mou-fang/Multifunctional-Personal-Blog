/* East quay shift portraits. Nothing is scored until the next actual rendered
 * frame can be handed to the existing local postcard composer. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.CityShuttleShiftPhoto=api;
})(typeof globalThis==="object"?globalThis:this,function(){
  "use strict";
  const Y=.36,PREFIX="port-shift-photo",ID="rollcall",TW=18,TH=12;
  const thumbnail=x=>typeof x==="string"&&x.length===6*TW*TH&&/^[0-9a-f]+$/.test(x)?x:"";
  const BOUNDS=Object.freeze([2734,-1687,2791,-1628]);
  const SPINE=Object.freeze([2750,-1687,2758,-1628]);
  const HOIST=Object.freeze([2758,-1520]);
  const point=(id,name,x,z)=>Object.freeze({id,name,x,y:Y,z});
  const BOOTH=point("booth","换班照相棚",2774.55,-1641.35);
  const PLATE=point("plate","拍照旧脚印",2754,-1660);
  const CREW=Object.freeze([point("crew-a","金姐",2753.04,-1649.25),point("crew-b","老航",2754.89,-1649.11)]);
  const RIM=Object.freeze({west:2734,east:2791,north:-1687,south:-1628,high:4});
  const MODES=Object.freeze(["crew","hoist"]);
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const isPoint=p=>!!p&&[p.x,p.y,p.z].every(Number.isFinite);
  const near=(p,q,d=1.47)=>isPoint(p)&&Math.abs(p.y-q.y)<.25&&Math.hypot(p.x-q.x,p.z-q.z)<d;
  const cameraOK=c=>Array.isArray(c)&&c.length>=6&&c.slice(0,6).every(Number.isFinite);
  function weather(minutes,rain){
    const m=Number.isFinite(minutes)?((minutes%1440)+1440)%1440:720;
    return rain>.24?(m>=1145||m<382?"rain-night":"rain-day"):(m>=1145||m<382?"night":"day");
  }
  function project(camera,point,aspect,lens=.62){
    if(!cameraOK(camera)||!isPoint(point))return null;
    const [, , ,yaw,pitch,roll]=camera,dx=point.x-camera[0],dy=point.y-camera[1],dz=point.z-camera[2];
    const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch),
      sr=Math.sin(roll),cr=Math.cos(roll);
    const right=dx*cy+dz*sy,up=-dx*sy*sp+dy*cp+dz*cy*sp,depth=dx*sy*cp+dy*sp-dz*cy*cp;
    const a=clamp(Number.isFinite(aspect)?aspect:1,.5,4);
    if(depth<.45)return null;
    return Object.freeze({x:(right*cr+up*sr)/(depth*lens*a),y:(up*cr-right*sr)/(depth*lens),depth});
  }
  const inside=(r,h=.69,v=.67)=>r&&Math.abs(r.x)<=h&&Math.abs(r.y)<=v;
  function measure(mode,s,clear){
    const fail=(status,aim=null)=>({ready:false,status,aim});
    if(!near(s.p,PLATE))return fail("stand");
    if(s.perspective!=="first")return fail("perspective");
    if(!cameraOK(s.camera)||s.p.speed>.48)return fail("stabilize");
    const crew=s.subjects||[],at={x:s.camera[0],y:s.camera[1],z:s.camera[2]};
    const inSight=q=>!clear||clear(at,q)>.985;
    if(mode==="crew"){
      if(crew.length!==2||!crew.every((c,i)=>isPoint(c)&&near(c,CREW[i],.81)&&c.ready===true))return fail("wait");
      const ends=crew.flatMap(p=>[{...p,y:p.y+1.53},{...p,y:p.y+.08}]);
      const poses=ends.map(p=>project(s.camera,p,s.aspect));
      if(!poses.every(q=>inside(q)))return fail("turn",poses[0]??null);
      // The physics camera casts a small sphere. Its sweep toward the
      // soles naturally touches pavement: use whole bodies for framing,
      // but test actual occlusion at the face and above the knees.
      const silhouettes=crew.flatMap(p=>[{...p,y:p.y+1.53},{...p,y:p.y+.54}]);
      if(!silhouettes.every(inSight))return fail("obstruction",poses[0]);
      return {ready:true,status:"ready",aim:poses[0]};
    }
    if(mode!=="hoist"||!Number.isFinite(s.hoistY)||s.hoistY<11.99||s.hoistY>42.01)return fail("wait");
    const c={x:HOIST[0],y:s.hoistY,z:HOIST[1]},corners=[];
    for(const x of [-5,5])for(const z of [-6,6])for(const y of [-3.5,3.5])corners.push({x:c.x+x,y:c.y+y,z:c.z+z});
    const aim=project(s.camera,c,s.aspect);
    if(!inside(aim,.44,.46)||!corners.every(p=>inside(project(s.camera,p,s.aspect),.78,.70)))return fail("turn",aim);
    if(![c,...corners].every(inSight))return fail("obstruction",aim);
    return {ready:true,status:"ready",aim};
  }
  function restored(src){
    const slots={};
    for(const name of MODES){
      const item=src?.[name];
      if(item&&typeof item==="object"&&["wall","pocket"].includes(item.print)&&
        ["day","night","rain-day","rain-night"].includes(item.weather))
        slots[name]={print:item.print,weather:item.weather,...(thumbnail(item.thumb)?{thumb:item.thumb}:{})};
    }
    return slots;
  }
  const messages={
    stand:"站到旧脚印上。朝吊箱方向看，拍照棚不会扳动你的镜头。",
    stabilize:"先站稳，再用原本的镜头转向取景。",
    perspective:"背后的镜头会拍到自己。按 V 或 E 切到第一人称。",
    wait:"等走来的两人就位。现在按快门只会拍到半个人。",
    turn:"把目标完整摆进框里，再按快门。",
    obstruction:"镜头被挡住了，在脚印范围里挪半步。",
    ready:"取景完整，站稳就能按下快门。"
  };
  const titleFor=kind=>kind==="crew"?"两个人，一起下班":"最后一箱进暮色";
  function create({clear,interact,ledger}={}){
    const printed=restored(ledger);
    let dirty=false,phase="idle",mode="",exposure=0,age=0,hold=0,sample={},clip=null,pending=null,card=null,seq=0,retry="";
    const at=(p,q)=>near(p,q)&&(!interact||interact({...p,y:p.y+.82},{...q,y:q.y+.82}));
    function snapshot(){return {phase,mode,printed:restored(printed),weather:weather(sample.minutes,sample.rain),clip,hold,age};}
    function update(next={}){
      sample=next;
      const dt=clamp(Number(next.dt)||0,0,.12);
      age+=dt;
      const p=sample.p,visible=isPoint(p)&&Math.abs(p.y-Y)<3&&
        p.x>BOUNDS[0]-25&&p.x<BOUNDS[2]+25&&p.z>BOUNDS[1]-25&&p.z<BOUNDS[3]+25;
      let m=null;
      if(phase==="framing"||phase==="exposure"){
        m=sample.busy||!visible?{ready:false,status:"stand",aim:null}:measure(mode,sample,clear);
        hold=m.ready?Math.min(.9,hold+dt):0;
      }
      if(phase==="exposure"){
        if(!m.ready){phase="framing";age=0;retry="镜头动了，这张没取。就位后再按一次。";}
        else{
          clip={kind:"port-shift",selection:mode==="crew"?"portrait":"panorama",
            title:titleFor(mode),caption:mode==="crew"?"交班前的清单放下了。这一张，他们站在同一边。":"岸吊还在起落。今夜最后这一张，在旧脚印上等来的。",ticket:++exposure};
          pending=clip;phase="await";age=0;
        }
      }
      if(phase==="await"&&age>8){pending=null;clip=null;phase="framing";age=0;retry="纸没走出来。重新取景试一次。";}
      if(sample.busy||!visible){card=null;return null;}
      const here=at(p,BOOTH),foot=near(p,PLATE),lane=here?"booth":foot?"plate":"",w=weather(sample.minutes,sample.rain);
      let title="东港 · 换班照",line="到挂两盏灯的照相棚，给岸边夜班留张相。",e="",f="",marker=BOOTH,aim=null;
      const cameraRequired=phase==="framing"&&foot&&m?.status==="perspective";
      if(phase==="idle"){
        if(here){line="工友或岸吊，挑你想留下的那一刻。";e="拍工友";f="拍岸吊";}
      }else if(phase==="framing"){
        title=titleFor(mode);marker=PLATE;aim=m?.aim??null;
        line=retry&&age<2?retry:messages[m?.status||"stand"];
        if(foot&&m?.ready&&hold>=.31)f="按快门";
        if(here)e="换拍另一张";else if(cameraRequired)e="第一人称";
      }else if(phase==="exposure"||phase==="await"){
        title="刚才的这帧";line="显影中，不用再按。";marker=PLATE;
      }else if(phase==="return"){
        title="相片洗好了";line=here?"可以夹上相馆墙，也可以留在手里。":"拿照片走回照相棚，挑一个去处。";
        if(here){e="夹到相馆墙";f="留在手里";}
      }else if(phase==="done"){
        title=printed[mode]?.print==="wall"?"墙上多了一张":"你收起这张相";
        line=here?"还可以给另一班拍一张。":"照相棚还开着，回来看他们接班。";
        if(here)e="再挑一张";
      }
      if(!card||card.salt!==[phase,mode,lane,e,f,w].join("/"))seq++;
      card=Object.freeze({id:ID,serial:seq,at:lane,phase,mode,title,line,e,f,marker,aim,weather:w,cameraRequired,
        salt:[phase,mode,lane,e,f,w].join("/")});
      return card;
    }
    function action(msg,p){
      const k=msg?.key;
      if(!card||sample.busy||!msg||msg.id!==ID||msg.serial!==card.serial||msg.at!==card.at||
        !["E","F"].includes(k)||!(k==="E"?card.e:card.f))return false;
      if(phase==="idle"||phase==="return"||phase==="done"||phase==="framing"&&k==="E"){
        if(!at(p,BOOTH))return false;
        if(phase==="idle")mode=k==="E"?"crew":"hoist",phase="framing";
        else if(phase==="return"){
          if(!clip)return false;
          printed[mode]={print:k==="E"?"wall":"pocket",weather:clip.weather,...(clip.thumb?{thumb:clip.thumb}:{})};phase="done";dirty=true;
        }else if(phase==="done")phase="idle",mode="",clip=null;
        else mode=mode==="crew"?"hoist":"crew";
      }else if(phase==="framing"&&k==="F"){
        if(!near(p,PLATE)||hold<.31||!measure(mode,{...sample,p},clear).ready)return false;
        phase="exposure";
      }else return false;
      age=hold=0;card=null;retry="";return true;
    }
    function takeCapture(){
      if(!pending)return null;
      pending={...pending,weather:weather(sample.minutes,sample.rain)};
      clip=pending;const result=pending;pending=null;return result;
    }
    function receipt(ticket,success,thumb){
      if(phase!=="await"||ticket!==clip?.ticket||typeof success!=="boolean"||!clip.weather)return false;
      const chip=thumbnail(thumb),ready=success&&!!chip;
      phase=ready?"return":"framing";
      retry=ready?"":"没取到显影片。站稳后可以重按。";
      if(!ready)clip=null;else clip={...clip,thumb:chip};
      age=hold=0;card=null;return true;
    }
    function takeLedger(){if(!dirty)return null;dirty=false;return restored(printed);}
    function relocate(){phase="idle";mode="";card=null;pending=null;clip=null;age=hold=0;retry="";}
    return Object.freeze({update,action,peek:()=>card,snapshot,takeCapture,receipt,takeLedger,relocate});
  }
  return Object.freeze({Y,PREFIX,ID,BOUNDS,SPINE,HOIST,BOOTH,PLATE,CREW,RIM,TW,TH,thumbnail,weather,project,measure,create});
});
