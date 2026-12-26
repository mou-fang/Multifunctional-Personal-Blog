/* 《河神的半张票》. Worker only. Both cameras and the paper boat use the
 * same waterline. The pilot remains in their actual vehicle throughout. */
(function(root,factory){
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-actors"):root.CityShuttleActors,
    node?require("./city-shuttle-boat-drive"):root.CityShuttleBoatDrive);
  if(node)module.exports=api;
  else root.CityShuttleRiverClerk=api;
})(typeof self!=="undefined"?self:globalThis,function(Actors,Boat){
  "use strict";
  const CLOSE=1.42,STAMP=3.72,FINISH=5.8;
  const ink=[.047,.10,.15],teal=[.063,.42,.44],saffron=[1,.61,.116],
    red=[.93,.17,.084],paper=[1,.89,.635],cream=[1,.95,.81];
  function ease(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);}
  function look(from,to){
    const dx=to[0]-from[0],dz=to[2]-from[2];
    return [...from,Math.atan2(dx,-dz),Math.atan2(to[1]-from[1],Math.hypot(dx,dz)),0,0,0];
  }

  // In this local frame, +z faces the pilot and x runs along the gunwale.
  // Test the swept envelope, not just a berth at the end of the glide.
  function plan(v,hooks,aspect){
    const air=v.kind==="helicopter",p=v.pose,s=Math.sin(p.yaw),c=Math.cos(p.yaw);
    const gap=air?20:10.5,water=air?-1:Boat.WATER;
    const lens=.62*Math.max(.5,Math.min(4,aspect||1));
    function sight(eye,focus){
      return hooks.clear(...eye,.34)&&hooks.cameraClear(eye,focus)>.999;
    }
    for(const side of [1,-1]){
      const x=p.x+side*c*gap,z=p.z-side*s*gap,yaw=Math.atan2(-side*c,side*s);
      const at=(u,h,w)=>[x+side*(u*s-w*c),water+h,z+side*(u*c+w*s)];
      let open=true;
      // Air limits are offshore on all four sides. The launch has two
      // much narrower channels, so also keep the tips on navigable water.
      for(let along=-7;along<=3&&open;along++){
        for(const across of [-1,0,1]){
          const [a,,b]=at(along*side,0,across);
          if(!air&&!Boat.channel(a,b)||!hooks.clear(a,water+.57,b,1)||
              !hooks.clear(a,water+2.32,b,1.2)){open=false;break;}
        }
      }
      if(!open)continue;
      const distance=Math.max(3.85,2.52/lens);
      const focus=at(0,1.32,0),eye=at(.56,2.27,distance);
      const centre=at(0,Math.max(1.24,(p.y-water+2.7)/2),gap/2);
      const back=Math.max((gap/2+(air?8:2))/lens+6,Math.abs(p.y-water)+14);
      const rear=at(-side*back,centre[1]-water+(air?7:4),gap/2);
      const pilot=[p.x,p.y+(air?2:.9),p.z];
      if(!sight(eye,focus)||!sight(rear,focus)||!sight(rear,at(-4*side,1.32,0))||
          !sight(rear,pilot))continue;
      return {x,z,yaw,water,s,c,wide:look(rear,centre),close:look(eye,focus)};
    }
    return null;
  }

  function draw(b,audio,pose,t,still,visit){
    const rise=still?1:ease((t-1.59)/1.27);
    const stamp=still?0:ease((t-3.05)/.67)-ease((t-STAMP)/.56);
    const lift=still?0:ease((t-4.25)/.78);
    const stamped=t>=STAMP;
    const lamp=still?1:.53+.47*ease(t/.58);
    b.site("river-clerk","市河神办 · 半张票",pose.x,pose.z,"折纸渡艇、边灯和骑缝印",()=>{
      const e=new Actors.Emitter(b,pose);
      const face=(name,a,d,f,color,glow=0)=>b.triangle(name,[a,d,f].map(q=>e.point(q)),color,
        {solid:false,emission:glow,material:glow?6:0});
      // Two-colour creases meet at a real keel below the waterline.
      for(const side of [-1,1]){
        const keel=[0,-.16,0],tip=[2.12*side,1.04,0],fold=[1.38*side,.025,0];
        for(const w of [-1,1]){
          const id=side+"-"+w,lip=[0,.49,.63*w],outer=[1.23*side,.68,.48*w];
          face("keel-"+id,keel,lip,fold,ink);
          face("bow-"+id,fold,outer,tip,red,.085);
          face("wing-"+id,fold,lip,outer,w===1?teal:ink,.08);
          face("fold-"+id,lip,outer,tip,paper,.12);
          face("liner-"+id,lip,[0,.41,0],tip,saffron,.10);
          e.beam("gilt-"+id,lip,tip,.048,saffron,{material:6,emission:.42});
        }
        e.beam("ripple-"+side,[side*1.51,.039,.38],[side*1.88,.038,.52],.034,cream);
        e.beam("foam-"+side,[side*.22,.042,.72],[side*1.19,.041,.56],.051,[.56,.86,.81]);
      }
      e.part("deck",[0,.416,0],[2.14,.14,.86],ink);
      e.beam("reed",[-1.27,.57,-.11],[-1.27,2.32,-.11],.079,ink);
      e.beam("lamp-arm",[-1.34,2.22,-.11],[-.84,2.32,-.11],.063,ink);
      e.beam("cord",[-.97,2.27,-.11],[-.97,1.55,-.11],.022,red);
      e.ball("edge-lantern",[-.97,1.93,-.11],[.19,.247,.19],saffron,{material:6,emission:1.36*lamp});
      for(const d of [-1,1])e.part("lantern-cap-"+d,[-.97,1.93+d*.219,-.11],[.234,.062,.24],red,{shape:2});
      e.part("fringe",[-.97,1.55,-.11],[.066,.21,.059],red);
      face("pennon",[-1.27,2.27,-.11],[-1.82,2.12,-.09],[-1.27,1.98,-.11],red,.22);

      // The clerk is a punched playing card in a folded coat. A second,
      // smaller card sits under the seal, then tears across the perforation.
      const bright={material:6,emission:.28};
      e.part("card-back",[0,1.429,0],[.952,1.615,.112],ink);
      e.part("card-face",[0,1.43,.059],[.886,1.547,.034],cream,bright);
      e.part("coat",[0,1.015,.092],[.918,.789,.072],teal,{material:6,emission:.14});
      for(const d of [-1,1]){
        e.part("boot-"+d,[d*.237,.59,.059],[.277,.242,.28],ink);
        face("lapel-"+d,[d*.41,1.43,.14],[0,.85,.14],[0,1.42,.14],paper,.23);
        e.beam("brow-"+d,[d*.09,1.924,.099],[d*.296,1.963,.099],.043,ink);
        e.ball("eye-"+d,[d*.196,1.81,.101],[.044,.067,.029],ink);
        e.ball("cheek-"+d,[d*.305,1.66,.093],[.074,.033,.017],red);
        face("beard-"+d,[d*.335,1.571,.123],[0,1.125,.17],[0,1.565,.153],cream,.31);
        e.beam("whisker-"+d,[0,1.615,.163],[d*.207,1.525,.136],.052,ink);
        face("hat-fold-"+d,[0,2.13,.11],[0,2.575,.052],[d*.616,2.258,.06],d>0?ink:teal,.14);
        face("brim-"+d,[d*.57,2.249,.106],[d*.449,2.044,.107],[0,2.105,.107],ink);
      }
      e.part("hat-seal",[0,2.241,.145],[.148,.148,.052],saffron,{...bright,roll:Math.PI/4});
      const y=1.103+.458*rise;
      e.beam("arm",[.384,1.266,0],[.75,y-.187,0],.228,teal);
      e.ball("palm",[.75,y-.187,.125],[.152,.134,.117],paper);
      for(const d of [-1,1]){
        const right=d>0,dx=right?.23*lift:0,dy=right?.21*lift:0;
        e.part("stub-"+d,[.778+.143*d+dx,y+dy,.265],[.282,.462,.042],paper,bright);
        for(const n of [0,1])e.part("rule-"+d+"-"+n,[.778+.143*d+dx,y+.122+dy-n*.058,.291],
          [n?.141:.2,.022,.013],teal);
        for(let n=0;n<5;n++)e.part("tear-"+d+"-"+n,[.778+dx,y+dy-.201+.091*n+.045*(right?1:0),.266],[.035,.043,.035],paper,bright);
        if(stamped)e.part("seal-half-"+d,[.778+.056*d+dx,y+dy-.084,.301],[.112,.196,.031],red,{material:6,emission:.18});
      }
      const hand=[-.59+1.37*stamp,1.116+(.362*stamp),.43];
      e.beam("sleeve",[-.381,1.321,.1],hand,.207,teal);
      e.ball("stamp-grip",hand,[.145,.145,.144],paper);
      e.part("stamp",[hand[0],hand[1],.354],[.26,.25,.088],red);
      e.part("stamp-handle",[hand[0],hand[1],.547],[.116,.117,.24],ink);
    });
    const sound=(kind,gain,pitch=1)=>audio.push({id:"river-clerk-"+kind,kind,x:pose.x,y:pose.y+1.57,z:pose.z,
      gain,pitch,radius:kind==="browse-bell"?1350:86,oneShot:true,event:visit,riverVisit:visit});
    if(t<CLOSE)sound("browse-bell",1.3,1.04);
    else if(t<STAMP)sound("river-call",1.13);
    else if(t<4.39)sound("trail-stamp",1.36,.87);
    else sound("paper-rustle",.89);
  }

  function create(hooks){
    let layout=null,age=0,visit=0,width=null;
    function reset(){layout=null;age=0;width=null;}
    function frame(v,{seconds,aspect,reduced}){
      if(!v?.boundary||!v.waterEdge||!["boat","helicopter"].includes(v.kind))return null;
      const first=!layout;
      if(first||width!==aspect){
        const next=plan(v,hooks,aspect);
        if(!next)return null;
        if(first)visit++;
        width=aspect;layout=next;
      }
      if(!first&&seconds>0)age=Math.min(FINISH,age+Math.min(1,seconds));
      const glide=reduced?0:-4*(1-ease(age/CLOSE));
      const pose={x:layout.x+glide*layout.s,z:layout.z+glide*layout.c,
        y:layout.water+(reduced?0:.029*Math.sin(age*2.4)),yaw:layout.yaw};
      const t=age,event=visit;
      return {
        state:(reduced||t>=CLOSE?layout.close:layout.wide).slice(),
        cue:{visit,edge:v.waterEdge,remaining:Math.max(0,FINISH-t),phase:t<CLOSE?"glide":t<STAMP?"call":"stamp"},
        draw:(b,audio)=>draw(b,audio,pose,t,reduced,event)
      };
    }
    return Object.freeze({frame,reset});
  }
  return Object.freeze({create});
});
