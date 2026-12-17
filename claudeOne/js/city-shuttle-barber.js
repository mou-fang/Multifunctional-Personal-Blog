/* Four actual head meshes and one two-clue street story share the resident barber's existing shop. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleBarber=api;
})(typeof window!=="undefined"?window:globalThis,function(){
  "use strict";
  const LOT="shiqu-lower-parcel-2-1-2",TITLE="石渠坊 · 榕桥理髮",TALE="照片少了一角";
  const list=[
    ["natural","原来的短发","早茶门面","没有一片草，也没有一格金"],
    ["ps-one","PS1 棱角头","三角盖章","转头还能数得清多边形"],
    ["moss","瓦缝青草头","叶梗缝线","贴着额头有个歪歪的小绿芽"],
    ["gold-block","镀金马赛克头","方格反光","金格一闪一闪，隔壁以为你是灯泡"]
  ];
  const LOOKS=Object.freeze(Object.fromEntries(list.map(([id,title,mark,hint])=>[id,Object.freeze({id,title,mark,hint})]))),
    IDS=Object.freeze(Object.keys(LOOKS)),NATURAL=IDS[0];
  function valid(v){return typeof v==="string"&&Object.hasOwn(LOOKS,v);}
  const node=(id,x,y,z,r)=>Object.freeze({id,x,y,z,r});
  // The original recess runs from z=1699.24 to 1701.52; the actual floor above the lane is 0.0475m.
  const NODES=Object.freeze({
    rack:node("rack",644.04,.3775,1698.62,.79), chair:node("chair",642.50,.425,1699.68,.68),
    photo:node("photo",640.82,.425,1699.79,.70), docket:node("docket",639.40,.3775,1697.91,.73)
  });
  const GUEST_PATH=Object.freeze([[638.22,.3775,1695.54],[639.30,.3775,1696.91],[640.18,.3775,1698.21]].map(Object.freeze)),
    GUEST_RUN=GUEST_PATH.slice(1).reduce((d,p,i)=>d+Math.hypot(p[0]-GUEST_PATH[i][0],p[2]-GUEST_PATH[i][2]),0),
    GUEST_TIME=GUEST_RUN/1.16,FIT_TIME=2.4;
  const TARGET="moss";
  const TRAITS=Object.freeze({
    blurred:"旧照不是黑白的：照片最亮处是两条从头顶往外延伸的细线，不是直角。",
    sleeve:"照片背签：阿公没戴帽，只从花圃剪了两根草，编进碎发陪我拍毕业照。",
    uncovered:"阿绫放平原照：压在相纸折痕里的小半边，是一截有叶梗的绿芽。"
  });
  const nodes=Object.values(NODES);
  function nearest(p,reach){
    if(!p||![p.x,p.y,p.z].every(Number.isFinite))return null;
    let best=null,d=Infinity;
    for(const point of nodes){
      const range=Math.hypot(p.x-point.x,p.z-point.z);
      if(range<d&&range<=point.r&&Math.abs(p.y-point.y)<=.33&&(!reach||reach(p,point))){best=point;d=range;}
    }
    return best;
  }
  function integer(n,min,max){return Number.isSafeInteger(n)&&n>=min&&n<=max?n:null;}
  function clean(o){
    const v=o?.v===1?o:{},kind=typeof v.kind==="string"&&["open","wrong","fixed","original"].includes(v.kind)?v.kind:"open",
      tried=valid(v.tried)?v.tried:null, rev=integer(v.rev,0,999_999_999)??0;
    const story=kind==="wrong"&&tried&&tried!==TARGET||["fixed","original"].includes(kind)&&tried===TARGET?kind:"open";
    return {v:1,rev,look:valid(v.look)?v.look:NATURAL,kind:story,
      tried:story==="open"?null:tried,seen:story!=="open"&&v.seen===true};
  }
  function wear(id,profile){
    if(!valid(id)||id===NATURAL)return profile;
    return {...profile,headStyle:id,hat:null,cat:false,longHair:false};
  }
  function guest(age){
    let distance=Math.max(0,age)*1.16;
    for(let i=1;i<GUEST_PATH.length;i++){
      const a=GUEST_PATH[i-1],b=GUEST_PATH[i],dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
      if(distance<=length){
        const t=distance/length;
        return {x:a[0]+dx*t,y:a[1]+(b[1]-a[1])*t,z:a[2]+dz*t,yaw:Math.atan2(dx,dz),mode:"walk",distance:age*1.16};
      }
      distance-=length;
    }
    const p=GUEST_PATH.at(-1);
    return {x:p[0],y:p[1],z:p[2],yaw:.59,mode:"idle",distance:GUEST_RUN};
  }
  function create(options={}){
    const ledger=clean(options.ledger);
    let selection=NATURAL,preview=null,at=null,view=null,pending=null,serial=0,note="",time=0;
    let story={phase:ledger.kind!=="open"&&!ledger.seen?"followup":"idle",clues:0,age:0,fit:0,proposed:null};
    function save(change){
      Object.assign(ledger,change,{rev:Math.min(999_999_999,ledger.rev+1)});
      pending={...ledger};
    }
    function wardrobe(){return preview?.style||ledger.look;}
    function present(){
      const leaving=story.phase==="result"||story.phase==="sendoff";
      if(!leaving&&!["evidence","fitting","followup"].includes(story.phase))return null;
      const departed=leaving?Math.max(0,time-story.resultTime-1.1):0;
      if(departed>=GUEST_TIME)return null;
      const p=guest(leaving?GUEST_TIME-departed:story.age);
      if(leaving&&departed>0){p.yaw+=Math.PI;p.distance=departed*1.16;}
      return {...p,look:story.fit>=FIT_TIME||"followup"===story.phase||leaving?story.proposed||ledger.tried:null};
    }
    function stationLine(){
      const title=LOOKS[selection].title;
      if(at?.id==="rack")return [note||LOOKS[selection].hint,"换下一号样品","换上一号样品","sample"];
      if(at?.id==="chair"){
        if(preview)return ["试戴："+LOOKS[preview.style].title+"。可按 V 从第三人称看造型。","确认并保留","摘下试样","preview"];
        return [note||"镜前选择 "+title+"。可随时恢复原来的短发。","试戴 "+title,ledger.look!==NATURAL?"免费恢复短发":null,"mirror"];
      }
      if(at?.id==="docket"){
        const learned=story.clues&2;
        return [learned?TRAITS.sleeve:"玻璃下压着一张旧预约签，写着两种颜色的字。",
          story.phase==="evidence"?"翻看照片背签":null,null,"docket"];
      }
      if(at?.id==="photo"){
        if(story.phase==="result"||story.phase==="sendoff")
          return [note||"阿绫收起相片，顺着石阶走远了。",null,null,"consequence"];
        if(story.phase==="between")
          return [note||"她拿着这张回去摊平折角；过一会儿再来。",null,null,"between"];
        if(story.phase==="followup"){
          return [ledger.kind==="wrong"?"相片补齐了。阿绫又拿着照片走过来。":"毕业照的借展卡已经写好；她想当面念给你听。",
            story.age>=GUEST_TIME?"听阿绫回话":null,null,"followup"];
        }
        if(story.phase==="fitting"){
          return ["阿绫把头转过去试纸样，等她把脸转回来再听。",story.fit>=FIT_TIME?"请阿绫照镜":null,null,"fitting"];
        }
        if(story.phase==="evidence"){
          const context=story.clues&4?TRAITS.uncovered:story.clues&1?TRAITS.blurred:
            "阿绫：相纸缺一角。我想在这块街坊玻璃前，把爷爷没拍完的那一张拍完。";
          return [note||context,story.age>=GUEST_TIME&&story.clues?"让阿绫试 "+title:null,"端详玻璃下的旧照","evidence"];
        }
        if(ledger.kind==="original"||ledger.kind==="fixed")return [note||"照片贴好了，两代人都在这一面玻璃前。",null,null,"closed"];
        return [note||"夹在旧玻璃下的相片缺了一个角。楼梯口有人说想补拍。",
          ledger.kind==="wrong"?"重新给阿绫选":"听阿绫说旧照",null,"offer"];
      }
      return null;
    }
    function makeView(){
      const site=stationLine();if(!site)return null;
      return {serial,at:at.id,phase:site[3],title:at.id==="photo"||at.id==="docket"?TALE:TITLE,
        line:site[0],e:site[1],f:site[2],choice:at.id==="rack"||at.id==="chair"?LOOKS[selection].title:"",
        mark:at.id==="rack"?LOOKS[selection].mark:"",style:wardrobe(),progress:story.clues,
        marker:story.phase==="evidence"&&!story.clues?NODES.docket:null,photo:at.id==="chair"};
    }
    function update(p,elapsed=0,blocked=false){
      const next=blocked?null:nearest(p,options.reach);
      if(at?.id!==next?.id){serial++;note="";if(at?.id==="chair")preview=null;}
      at=next;
      if(!blocked){
        const dt=Number.isFinite(elapsed)?Math.max(0,Math.min(.2,elapsed)):0;
        time+=dt;
        if(time>0&&["evidence","fitting","followup"].includes(story.phase)&&p&&Math.hypot(p.x-NODES.photo.x,p.z-NODES.photo.z)<20){
          story.age=Math.min(GUEST_TIME+.1,story.age+dt);
          if(story.phase==="fitting")story.fit=Math.min(FIT_TIME,story.fit+dt);
        }
      }
      view=makeView();return view;
    }
    function act(msg,p){
      if(!view||msg?.serial!==serial||msg?.at!==at?.id||!["E","F"].includes(msg.key)||
        nearest(p,options.reach)?.id!==at.id||!(msg.key==="E"?view.e:view.f))return false;
      serial++;note="";const yes=msg.key==="E";
      if(at.id==="rack"){
        selection=IDS[(IDS.indexOf(selection)+(yes?1:IDS.length-1))%IDS.length];
      }else if(at.id==="chair"){
        if(!yes){if(preview)preview=null;else save({look:NATURAL});note="镜前恢复，不收钱。";}
        else if(!preview){preview={style:selection};}
        else{save({look:preview.style});preview=null;note="这身留好了；离开街坊仍是这身。";}
      }else if(at.id==="docket"){
        story.clues|=2;
      }else if(story.phase==="followup"){
        save({seen:true});story.phase="sendoff";story.resultTime=time;
        note=ledger.kind==="wrong"?"阿绫：我回家把折角润平了，原来是两根草！上次那张也没扔，爷爷要是活着肯定会笑。":
          ledger.kind==="fixed"?"阿绫：错的那张放在前面，对的放后面。一个是你，一个是爷爷的点子。":
          "阿绫：我把旧相和这张贴一块了。玻璃上的反光，还是当年那块。";
      }else if(story.phase==="fitting"){
        const correct=story.proposed===TARGET,kind=correct?(ledger.kind==="wrong"?"fixed":"original"):"wrong";
        save({kind,tried:story.proposed,seen:false});story.phase="result";story.resultTime=time;
        note=correct?"阿绫：对，就是它。顶着两根草也敢去照毕业照，那才是阿公。":
          "阿绫：这张先洗出来。像的是另一年，不是这张。我回去把折角摊开，再告诉你少的那一块。";
      }else if(story.phase==="evidence"){
        if(yes){story.phase="fitting";story.fit=0;story.proposed=selection;story.take=serial;}
        else story.clues|=1;
      }else{
        story={phase:"evidence",age:0,fit:0,proposed:null,clues:ledger.kind==="wrong"?4:0};
      }
      view=makeView();return true;
    }
    function takePhoto(msg,p){
      if(msg?.serial!==serial||msg.at!=="chair"||at?.id!=="chair"||!view?.photo||nearest(p,options.reach)?.id!=="chair")return null;
      serial++;view=makeView();
      return {id:"shiqu-barber-portrait",kind:"barber",selection:"portrait",look:wardrobe(),title:"石渠坊 · "+LOOKS[wardrobe()].title,
        caption:"榕桥理髮旧玻璃前的试镜。不收钱；照片不改变是否保存造型。"};
    }
    function advanceFollowup(){
      const since=time-story.resultTime;
      if(story.phase==="result"&&since>=GUEST_TIME+1.1){
        story.phase="between";note="";serial++;view=makeView();
      }else if(story.phase==="between"&&since>=GUEST_TIME+5){
        story.phase="followup";story.age=0;note="";serial++;view=makeView();
      }else if(story.phase==="sendoff"&&since>=GUEST_TIME+1.1){
        story.phase="idle";note="";serial++;view=makeView();
      }
    }
    return Object.freeze({
      update:(...args)=>{update(...args);advanceFollowup();return view;},act,takePhoto,
      view:()=>view,look:wardrobe,
      world:()=>({preview:preview?preview.style:null,selected:selection,look:ledger.look,at:at?.id||null,
        candidate:story.proposed||ledger.tried,clues:story.clues,mode:story.phase,fit:story.fit,take:story.take,guest:present()}),
      takeLedger:()=>{const changed=pending;pending=null;return changed;},
      reset:()=>{preview=null;at=null;view=null;note="";serial++;selection=NATURAL;
        story={phase:ledger.kind!=="open"&&!ledger.seen?"followup":"idle",clues:0,age:0,fit:0,proposed:null};}
    });
  }
  return Object.freeze({LOT,TITLE,TALE,NODES,LOOKS,IDS,NATURAL,TARGET,GUEST_PATH,GUEST_TIME,FIT_TIME,nearest,clean,wear,create});
});
