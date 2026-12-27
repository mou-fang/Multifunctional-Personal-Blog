/* 《最后一杯留给谁》. The three brass dies share the mechanics' actual
 * benches. Each completed layer travels with the coaster, never the press. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.CityShuttleDockRubbing=api;
})(typeof self!=="undefined"?self:globalThis,function(){
  "use strict";
  const stops=[
    ["dock-yard-tea-counter","交班茶棚",""],
    ["dock-village-reel","收缆台","线点"],
    ["dock-village-rim","校轮台","点线点"],
    ["dock-village-lamp","试灯台","线点点线"]
  ];
  const chapters=[
    ["offer","最后一杯留给谁","交班茶棚每天都多出一杯茶。拿起茶桶旁的旧杯垫，看看背面的压痕。"],
    ["rub","收缆台","纸背压着一小截缆绳。第一层拓的是什么？"],
    ["rub","校轮台","两道水纹上露出半圈车辙。去轮圈旁拓第二层。"],
    ["rub","试灯台","水面上多了条小船。最后一层藏在两盏航灯之间。"],
    ["return","回交班茶棚","桅灯下露出了小字。「给每晚等我们收工的茶姨。」把杯垫连同最后一杯茶递给她。"],
    ["done","交班茶棚","茶姨把那只印了夜船的杯垫夹在茶桶旁。"]
  ];
  const layers=["","水纹","船身","桅灯"];
  const brass=[.87,.53,.18],paper=[.96,.85,.62],ink=[.07,.14,.16],teal=[.05,.51,.49],seal=[.83,.21,.12];
  const reach=2.14,beat=.72;
  const soundFor=mark=>mark==="点"?"trail-stamp":"paper-rustle";

  function create(anchors,ledger){
    const benches=stops.map(([key,name,marks],k)=>{
      const anchor=anchors.find(a=>a.id===key);
      // At the tea stall slot zero is the keeper behind the urn.
      const slot=anchor.slots.find(s=>!s.fixed);
      const [x,floor,z]=slot.pose,s=Math.sign(Math.sin(slot.yaw));
      const zone={x:x+s*(k?.22:.51),y:1.69,z:k?z:z-.24};
      const objectId=k?anchor.facilityId:"metro/dock-yard-microlot/counter-top";
      return {id:"rub-"+key,k,objectId,x,z,s,floor,name,marks,zone,anchor,slot};
    });
    const mission={targets:[],nodes:{}};
    // 0 untouched, 1 blank paper, 2..4 sealed layers, 5 served.
    let stage=Number.isInteger(ledger)&&ledger>=0&&ledger<=5?ledger:0;
    let dirty=false,stroke=0,side=0,now=0,previous=-Infinity,serial=0,note=null;
    const work=()=>stage>0&&stage<4?benches[stage]:null;
    const near=(c,p,limit)=>p&&Math.abs(p.y-c.zone.y)<=.92&&
      Math.hypot(p.x-c.zone.x,p.z-c.zone.z)<=limit;
    function advance(){
      stage++;dirty=true;stroke=0;
    }
    function label(c){
      if(note?.at===c&&now<note.until&&note.text)return note.text;
      if(!c.k){
        if(!stage)return "拿起旧杯垫";
        if(stage===4)return "给茶姨递上最后一杯";
        if(stage===5)return "看看茶姨的夜船杯垫";
      }else if(work()===c){
        if(!side)return "听示范 · 左点右线";
        return (side<0?"左点":"右线")+" · 待拓"+c.marks.slice(stroke);
      }else if(!stage)return "去北口茶棚拿杯垫";
      else if(stage>c.k)return "重听"+layers[c.k]+"印";
      return work()?"看杯垫 · 去"+work().name:"带杯垫回茶棚";
    }
    for(const c of benches){
      mission.targets.push({id:c.id,kind:"object",speaker:c.name,entry:c.id,reach,
        objectId:c.objectId,requiresSight:true,
        locate(ctx){return !ctx.vehicle&&!ctx.carry?c.zone:null;},
        get label(){return label(c);}});
      mission.nodes[c.id]={text:c.name,choices:[{id:"close",label:"松开"}]};
    }
    function tick(time,eye){
      now=time;
      if(note&&now>=note.until)note=null;
      const c=work();
      if(!c||!near(c,eye,reach+.35)){stroke=side=0;return;}
      // Facing the counter, the player's right is +Z in the two east-facing
      // bays and -Z at the lamps. The raised marks use the very same basis.
      const offset=(eye.z-c.z)*c.s;
      side=Math.abs(offset)<.27?0:Math.sign(offset);
    }
    function press(id,eye,time){
      const c=benches.find(q=>q.id===id);
      if(!c||!near(c,eye,reach))return false;
      // The interaction registry verifies current distance, sight, load and
      // ownership of E before dispatch. A double tap mustn't add a stroke.
      tick(time,eye);
      if(now-previous<.22)return true;
      previous=now;
      function show(text,sound,duration=2.8,die=0){
        note={at:c,text,sound,start:now,until:now+duration,die,event:++serial};
      }
      if(!c.k&&!stage){
        advance();show("纸背有缆绳 · 去收缆台","paper-rustle");
      }else if(!c.k&&stage===4){
        advance();show("茶姨「头一回有人等我」","neon-cup",4);
      }else if(!c.k&&stage===5){
        show("茶姨「今天我也喝热的」","neon-cup");
      }else if(c.k&&stage>c.k||c===work()&&!side){
        // The player may listen again at any time. Reading the raised
        // pattern and pressing the dies has no timing or audio dependency.
        show("左点右线 · "+c.marks,null,beat*c.marks.length);
      }else if(c!==work()){
        show(label(c),"paper-rustle",1.4);
      }else if(c.marks[stroke]!== (side<0?"点":"线")){
        stroke=0;show("印歪了 · 重拓"+c.marks,"vote-tap",1.3,side);
      }else{
        const sound=soundFor(c.marks[stroke++]);
        if(stroke===c.marks.length){
          advance();
          show(["","拓出水纹 · 去校轮台","拓出船身 · 去试灯台","灯下小字「留给茶姨」"][c.k],sound,3.6,side);
        }else show("",sound,.5,side);
      }
      return true;
    }

    function draw(b,audio,events,camera,visits,reduced){
      const current=work(),goal=current||benches[0],[phase,title,story]=chapters[stage];
      events.push({kind:"street-life",id:"dock-rubbing",station:goal.id,phase,
        x:goal.x-.98*goal.s,y:goal.floor,z:goal.z,range:11,
        label:"东港 · "+chapters[0][1]+(stage?" · "+title:""),
        detail:story+(current?" 面对机台，站左边拓点，右边拓线，按「"+goal.marks+"」逐笔拓。中间可听示范。":"")});
      const [px,py,pz]=camera;
      for(const c of benches){
        if(Math.hypot(px-c.x,pz-c.z,py-1.65)>19)continue;
        const cue=note?.at===c?note:null;
        const age=cue?now-cue.start:Infinity;
        const demo=cue&&!cue.sound?Math.floor(age/beat):-1;
        const mark=demo>=0?c.marks[demo]:null;
        const kind=mark?soundFor(mark):age<.5?cue.sound:null;
        if(kind)audio.push({id:c.id,kind,oneShot:true,event:cue.event*8+demo,
          x:c.zone.x,y:c.zone.y,z:c.zone.z,radius:10,gain:.75,pitch:1});
        b.site(c.id,c.name,c.x,c.z,"旧杯垫上的夜船",()=>{
          function part(id,u,y,v,w,h,d,color,lit=0,disc=false){
            b.part(id,v*c.s,y,u*c.s,d,h,w,color,{solid:false,material:lit?6:21,emission:lit,
              ...(disc?{shape:2,parameter:1,roll:Math.PI/2}:{})});
          }
          // All three impressions register on one piece of paper.
          function card(u,y,v,count){
            part("coaster",u,y,v,.297,.293,.019,paper,.19);
            const face=v-.014;
            part("corner",u-.103,y+.103,face,.041,.04,.013,seal);
            if(count>=1){
              part("wake",u,y-.072,face,.242,.017,.012,teal);
              part("ripple",u-.037,y-.108,face,.144,.015,.012,teal);
            }
            if(count>=2){
              part("hull",u,y-.03,face,.187,.041,.012,ink);
              part("cabin",u-.038,y+.01,face,.073,.045,.012,ink);
            }
            if(count>=3){
              part("mast",u+.042,y+.035,face,.015,.088,.012,ink);
              part("lamp",u+.042,y+.093,face,.054,.016,.054,seal,1.4,true);
            }
          }
          if(!c.k){
            // The empty clip is visible while the coaster is out on loan.
            part("clip",-.29,1.483,.84,.32,.034,.104,brass);
            if(!stage||stage===5)card(-.29,1.635,.84,stage?3:0);
            if(stage===5){
              const lift=!reduced&&age<.36?.068*(1-age/.36):0;
              b.cylinder("cup",.957,1.543+lift,.036,.084,.153,.084,teal,{solid:false,material:21});
              b.cylinder("tea",.957,1.621+lift,.036,.072,.008,.072,brass,{solid:false,material:21});
              part("handle",-.051,1.557+lift,.957,.065,.074,.024,teal);
            }
            return;
          }
          const active=c===current,complete=stage>c.k;
          const guest=visits?.active.get(visits.reserved.get(c.slot.id));
          const trip=guest?.activityTrip;
          const working=trip?.anchor===c.anchor&&trip.phase==="dwell"&&!guest.hidden&&!guest.eventOwned&&!guest.blocked;
          // Two small spring dies flank the worker's crank/lever. A moving
          // witness pin follows the same drive cycle without changing poses.
          const clock=working&&!reduced?trip.seconds:0;
          const rate=c.k===1?3.5:c.k===2?2.5:Math.PI/1.6;
          part("plate",0,2.302,.504,1.442,.304,.041,ink);
          part("pin",-.634,2.29+.067*Math.sin(clock*rate),.474,.04,.019,.04,brass,.31,true);
          for(const end of [-1,1]){
            const selected=active&&side===end;
            const push=!reduced&&cue?.die===end&&age<.31?.039*Math.sin(Math.PI*age/.31):0;
            part("die-"+end,end*.85,1.225,.645+push,.235,.19,.174,selected?teal:ink);
            part("key-"+end,end*.85,1.225,.547+push,end<0?.102:.184,end<0?.022:.043,
              end<0?.102:.022,paper,selected?1.48:.36,end<0);
          }
          for(let i=0;i<c.marks.length;i++){
            const u=(i-(c.marks.length-1)*.5)*.21-.144;
            const dot=c.marks[i]==="点",printed=complete||active&&i<stroke;
            part("glyph-"+i,u,2.306,.473,dot?.098:.168,dot?.022:.047,dot?.098:.022,
              printed?brass:paper,active?.83:.26,dot);
            if(printed)part("ink-"+i,u,2.215,.474,.11,.018,.02,brass,.43);
            if(!reduced&&i===demo)part("reader",u,2.403,.474,.113,.02,.022,paper,1.2);
          }
          if(active||complete&&cue?.die)card(.535,2.302,.47,stage-1);
        });
      }
    }
    return Object.freeze({mission,tick,press,draw,takeLedger(){
      if(!dirty)return null;
      dirty=false;return stage;
    }});
  }
  return Object.freeze({create});
});
