/* 《棠西收音巷》. The entrance, receiver and both moving props live on
 * the same three counters used by residents. No second task list or wallet. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  else root.CityShuttleTangxiRadio=api;
})(typeof self!=="undefined"?self:globalThis,function(){
  "use strict";
  const TEA=1,MAIL=2;
  const names=["棠西收音巷 · 旧收音机","茶炉巷 · 搪瓷茶桶","收信里 · 三格信柜"];
  const effects=["radio","neon-tea","paper-rustle"];
  const cream=[1,.86,.51],jade=[.12,.86,.72],rust=[1,.28,.09],dark=[.10,.15,.19];
  const fillStart=1.24,fillEnd=2.94;

  function create(anchors,ledger){
    const counters=["radio","tea","parcels"].map((name,k)=>{
      const anchor=anchors.find(a=>a.id==="tangxi-"+name);
      const seat=anchor.slots[0],[x,,z]=seat.pose,s=Math.sign(Math.sin(seat.yaw));
      // Aim in front of the cabinet, clear of its solid tap / antenna / bins.
      return {k,id:"dial-"+anchor.id,anchor,x,z,s,zone:{x:x+.19*s,y:1.68,z}};
    });
    const byId=new Map(counters.map(c=>[c.id,c]));
    const mission={targets:[],nodes:{}};
    let done=Number.isInteger(ledger)&&ledger>=0&&ledger<=3?ledger:0;
    let wanted=0,recorded=false,dirty=false,pour=null,firstKnock=false,side=0;
    let t=0,note=null,serial=0,previous=-Infinity,playback=null;
    function say(k,line,sound,seconds=2.2){
      note={k,line,sound,start:t,end:t+seconds,n:++serial};
    }
    function label(k){
      if(note?.k===k&&t<note.end)return note.line;
      if(!k){
        if(recorded)return wanted===TEA?"装回茶声带":"装回信柜带";
        if(done===3)return "重播巷口两声";
        if(wanted)return "收起空带 · 取消";
        if(done)return done===TEA?"去录信柜声":"去录茶水声";
        return !side?"移步选台 · 左茶右信":side<0?"左台 · 录茶水声":"右台 · 录信柜声";
      }
      if(recorded)return "已录好 · 回收音巷";
      if(k!==wanted)return done&k?"听听旧录音":"去收音巷借空带";
      if(k===TEA)return pour===null?"开水龙头 · 绿灯时关":t-pour<fillStart?"等绿灯再关":"绿灯 · 现在关水";
      return !firstKnock?"敲左格 · 站到左边":"敲右格 · 站到右边";
    }
    for(const c of counters){
      mission.targets.push({id:c.id,kind:"object",speaker:names[c.k],entry:c.id,
        objectId:c.anchor.facilityId,requiresSight:true,reach:2.18,
        locate(ctx){return !ctx.carry&&!ctx.vehicle?c.zone:null;},
        get label(){return label(c.k);}});
      mission.nodes[c.id]={text:names[c.k],choices:[{id:"close",label:"松开"}]};
    }

    function tick(time,eye){
      t=time;
      if(note&&t>=note.end)note=null;
      if(playback!==null&&t-playback>4.8)playback=null;
      side=eye&&Math.abs(eye.z-counters[0].z)>.14?Math.sign(eye.z-counters[0].z):0;
      if(!wanted||recorded)return;
      const c=counters[wanted];
      if(!eye||Math.abs(eye.y-c.zone.y)>.92||Math.hypot(eye.x-c.zone.x,eye.z-c.z)>2.4){
        // Leaving the counter shuts the tap. The blank tape is still yours.
        firstKnock=false;pour=null;
      }else if(pour!==null&&t-pour>fillEnd){
        say(TEA,"茶满了 · 再试一杯","neon-cup",1.1);pour=null;
      }
    }
    function press(id,eye,time){
      const c=byId.get(id);
      if(!c)return false;
      // The shared interaction registry has just confirmed distance, height,
      // sight and the currently nearest target for this E / touch input.
      tick(time,eye);
      if(t-previous<.22)return true;
      previous=t;
      const k=c.k;
      if(!k){
        if(recorded){
          done|=wanted;dirty=true;wanted=0;recorded=false;
          playback=t;
          say(0,done===3?"两声齐了 · 听棠西报时":"装好了 · 还差一声","browse-bell");
        }else if(done===3){
          playback=t;say(0,"棠西报时 · 开茶，收信","radio");
        }else if(wanted){
          wanted=0;pour=null;firstKnock=false;say(0,"空带已归还","paper-rustle",1);
        }else if(!side&&!done){
          say(0,"站左边选茶，右边选信","radio",1);
        }else{
          wanted=done?(done===TEA?MAIL:TEA):(side<0?TEA:MAIL);
          playback=null;
          say(0,wanted===TEA?"茶炉巷 · 看地图茶桶":"收信里 · 先左再右","radio",3);
        }
      }else if(recorded||wanted!==k){
        say(k,label(k),done&k?effects[k]:"browse-bell");
      }else if(k===TEA){
        if(pour===null){pour=t;note=null;}
        else {
          recorded=t-pour>=fillStart&&t-pour<=fillEnd;
          pour=null;
          say(k,recorded?"水声录好了 · 回收音巷":"关早了 · 再接一杯","neon-cup",1.25);
        }
      }else{
        const pos=(eye.z-c.z)*c.s;
        if(!firstKnock&&pos<-.28){
          firstKnock=true;say(k,"听到轻响 · 移到右格","paper-rustle",1);
        }else if(firstKnock&&pos>.28){
          firstKnock=false;recorded=true;say(k,"两声都收到了 · 回收音巷","trail-stamp");
        }else say(k,firstKnock?"再往右格挪一点":"先站到左格前","radio",.7);
      }
      return true;
    }

    function draw(b,audio,events,camera,visits,reduced){
      const [px,py,pz]=camera;
      const next=recorded?0:wanted,goal=counters[next];
      // A single followable pin moves to the next counter. Keep the target
      // on the walking side of the table, even when the player is far away.
      events.push({kind:"street-life",phase:recorded?"return":wanted?"record":"listen",
        id:"tangxi-tape",station:goal.id,x:goal.x-goal.s*.96,y:goal.anchor.slots[0].pose[1],z:goal.z,
        label:next?"棠西收音巷 · "+names[next]:names[0],range:12,
        detail:recorded?"把录音带装回收音机。":wanted===TEA?"开水龙头，绿灯亮时再按一次。":
          wanted===MAIL?"面对信柜，先站左边敲一下，再站右边敲一下。":
          done===3?"两卷带子都在，来听棠西的报时。":"面对收音机，靠左找茶声，靠右找信柜声。"});
      if(px< -1090||px> -525||pz<2130||pz>2460||Math.abs(py)>65)return;
      for(const c of counters){
        const {k,id,x,z,s,anchor}=c;
        if(Math.hypot(px-x,pz-z,py-1.6)>24)continue;
        const seat=anchor.slots[0],guest=visits?.active.get(visits.reserved.get(seat.id));
        const trip=guest?.activityTrip;
        const attending=trip?.anchor===anchor&&trip.phase==="dwell"&&!guest.hidden&&!guest.eventOwned;
        const speaking=note?.k===k&&t-note.start<.52;
        const play=!k&&playback!==null&&t-playback>.36;
        const track=play&&(done===3?t-playback<2.35?TEA:MAIL:done);
        const running=pour!==null&&k===TEA;
        const kind=speaking?note.sound:running?"neon-tea":play?effects[track]:attending?effects[k]:null;
        if(kind)audio.push({id,kind,x:c.zone.x,y:1.56,z,radius:11,pitch:k===MAIL?.89:1,gain:attending&&!speaking&&!running&&!play?.31:.86,
          ...(speaking?{oneShot:true,event:note.n}:{})});
        b.site(id,names[k],0,0,"棠西的街坊录音",()=>{
          function part(key,u,y,v,w,h,d,tint,lit=0){
            b.part(key,x+u*s,y,z+v,w,h,d,tint,{solid:false,material:lit?6:21,emission:lit});
          }
          if(k===0){
            // Tuning needle, two actual reel hubs and the coloured tape leaders.
            const tuning=wanted===TEA?-1:wanted===MAIL?1:side;
            part("needle",.561,1.593,-.126+tuning*.09,.022,.082,.013,rust,.39);
            for(const n of [1,2]){
              const offset=.297+(n-1)*.327;
              part("lead-"+n,.638,1.35,offset,.017,.117,.112,done&n?jade:cream,done&n?.94:.06);
              const a=!reduced&&(play||attending||speaking)?t*6:0;
              part("hub-"+n,.816+Math.cos(a)*.069,1.498,offset+Math.sin(a)*.069,.042,.021,.042,dark);
            }
          }else if(k===TEA){
            const level=running?Math.min(1,(t-pour)/fillEnd):0,ready=running&&t-pour>=fillStart;
            part("tap-lamp",.41,1.57,-.48,.063,.082,.097,ready?jade:rust,running?1.45:.07);
            if(running){
              part("glass-bottom",.497,1.264,-.48,.127,.034,.151,cream);
              part("stream",.494,1.39,-.48,.027,.21,.029,cream,.36);
              part("tea",.497,1.283+.064*level,-.48,.119,.012+.128*level,.132,[.68,.27,.053]);
              for(const side of [-1,1])part("lip-"+side,.49,1.348,-.48+side*.079,.148,.16,.02,cream);
            }
            if(!reduced&&(running||attending))for(let i=0;i<4;i++){
              const rise=(t*.67+i*.25)%1;
              b.ball("steam-"+i,x+.78*s,2.00+rise*.37,z-.48+.041*Math.sin(rise*9),
                .032,.051,.032,cream,{solid:false});
            }
          }else{
            const step=firstKnock?1:-1;
            for(const end of [-1,1]){
              const lit=wanted===MAIL&&!recorded&&end===step;
              part("slot-"+end,.561,1.52,end*s*.62,.036,.06,.236,lit?jade:cream,lit?1.28:.02);
              const strike=speaking&&!reduced&&(firstKnock?-1:1)===end;
              part("latch-"+end,.521-(strike?.074:0),1.378,end*s*.62,.102,.085,.086,rust,.12);
            }
          }
        });
      }
    }
    return Object.freeze({mission,press,tick,draw,takeLedger(){
      if(!dirty)return null;
      dirty=false;return done;
    }});
  }
  return Object.freeze({create});
});
