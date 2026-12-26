/* MOD-05 · 雨不进碗. Only the Worker can move this box between its three owners.
 * The phone owns the order deadline, cancellation and wallet. */
(function(root,factory){
  "use strict";
  const node=typeof module==="object"&&module.exports;
  const api=factory(node?require("./city-shuttle-fabric"):root.CityShuttleFabric);
  if(node)module.exports=api;
  else root.CityShuttleSoup=api;
})(typeof globalThis==="object"?globalThis:this,function(Fabric){
  "use strict";
  const SELLER="rongqiao-parcel-5-0-4-vendor",CUSTOMER="north-covered-gallery-drying-deck-walk-0";
  const shop=Fabric.VENDORS.find(p=>p.id===SELLER);
  const gallery=Fabric.WALK_PATHS.find(p=>p.id==="rongqiao-terrace").points;
  const drying=Fabric.WALK_PATHS.find(p=>p.id+"-0"===CUSTOMER).points;
  const lane=i=>Fabric.LANES.find(p=>p.id==="rongqiao-side-alley-"+i+"-1").points;
  const first=lane(5),second=lane(6);
  const mark=(name,x,z,y=.3775)=>({name,x,y,z});
  const waypoint=(name,[x,y,z])=>mark(name,x,z,y);
  const shopfront=mark("合興粉麵",shop.x-1,shop.z-1.52),street=mark("水喉巷口",-1250,2304);
  const stairs=waypoint("上东梯",gallery.at(-1)),balcony=waypoint("直上北廊",gallery[3]);
  const leave=mark("出摊到街口",shopfront.x,2304);
  const door=waypoint("晒台找阿鹭",drying.at(-1));
  // The ledges fit under the existing returns in 晾衣街二弄 and 蓝布里二弄.
  // Co-ordinates are the ends of the racks; sight is tested to the item on each lip.
  const paper=mark("纸封架",-1372.233,2312.896,1.58),ring=mark("夹环架",-1382.639,2348.158,1.58);
  const shopBowl={x:-1321.66,y:1.808,z:2307.47};
  const basin=mark("晾衣街二弄",first[0][0],2304),bend=mark("蓝布里二弄",second[0][0],2330.6);
  const exit=mark("出弄左转",second.at(-1)[0],2356),bendBack=mark("直走过街口",-1250,2356);
  const distance=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z);
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
  const face=(p,q)=>((q.x-p.x)*Math.sin(p.yaw)-(q.z-p.z)*Math.cos(p.yaw))/Math.max(.001,distance(p,q));
  const tags=[{x:door.x+.76,z:door.z+.36,y:door.y+1.33,code:"36"},
              {x:door.x-.64,z:door.z+.36,y:door.y+1.33,code:"63"}];
  const soundKind={take:"neon-cup",paper:"paper-rustle",ring:"hail-metal",wet:"puddle-step",
    rattle:"feed-rattle",ask:"voice",wrong:"vote-tap",ok:"trail-stamp",return:"neon-cup"};
  // Aim at the next bend on the closest segment. The two stair rails and
  // the narrow turns in the alleys rule out a straight arrow to the customer.
  const approach=[mark("修鞋档西口",-1223,2136.2),mark("南出棉织巷",-1223,2157.15),
    mark("西转进水喉巷",-1250,2157.15),street,leave,shopfront];
  const landing=mark("去北廊东梯",stairs.x,stairs.z+1.9);
  const turn=waypoint("穿门进晒台",drying[2]);
  const upstairs=[landing,stairs,balcony,turn,mark("绳前问阿鹭",door.x,door.z-1.4,door.y)];
  const dry=[shopfront,leave,street,...upstairs];
  const turns=(points,name)=>points.map(p=>waypoint(name,p));
  const paperStand=mark("面朝东取纸封",paper.x-1.12,paper.z);
  const ringStand=mark("面朝西取夹环",ring.x+1.12,ring.z);
  const toPaper=[shopfront,leave,basin,...turns(first.slice(0,4),"晾衣街弯口"),paperStand];
  const pastPaper=turns(first.slice(4),"沿弄去蓝布里");
  const toRing=[paperStand,...pastPaper,bend,...turns(second.slice(0,5),"蓝布里弯口"),ringStand];
  const out=[...pastPaper,bend,...turns(second,"蓝布里南口"),exit,bendBack,street,...upstairs];
  function along(p,route){
    let next=0,best=Infinity;
    for(let i=1;i<route.length;i++){
      const a=route[i-1],b=route[i],dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
      const u=clamp(((p.x-a.x)*dx+(p.y-a.y)*dy+(p.z-a.z)*dz)/(dx*dx+dy*dy+dz*dz),0,1);
      const gap=(p.x-a.x-u*dx)**2+(p.y-a.y-u*dy)**2+(p.z-a.z-u*dz)**2;
      if(gap<best){
        best=gap;
        next=u===0&&i===1&&distance(p,a)>.42?0:i;
      }
    }
    if(next<route.length-1&&distance(p,route[next])<.42)next++;
    return route[next];
  }
  function guide(box,p){
    if(box.phase==="shop")return distance(p,shop)<4?shopfront:along(p,approach);
    if(box.phase==="returned")return shopfront;
    if(box.phase!=="carry")return door;
    if(box.rain&&!box.seal)return along(p,p.z>paper.z+1.25?toRing:toPaper);
    return along(p,box.seal?out:dry);
  }
  function create({people,anchors,reach,roofed,absent}){
    // References to the original actors, never a second market vendor or a stand-in on the pavement.
    const vendor=people.find(p=>p.id===SELLER),guest=people.find(p=>p.id===CUSTOMER);
    let box=null,view=null,serial=0,signal=0,sounds=[],last=null,stamped=null,after=null,reclaimed=null;
    const present=actor=>actor&&!actor.hidden&&!actor.eventOwned&&!absent?.(actor);
    const nearShop=()=>present(vendor)&&vendor.mode==="vendor"&&distance(vendor.pose,shop)<.18&&Math.abs(vendor.pose.y-shop.y)<.2;
    const hanging=()=>present(guest)&&guest.path?.id+"-0"===CUSTOMER&&guest.activity==="hang"&&
      distance(guest.pose,door)<.5&&Math.abs(guest.pose.y-door.y)<.25&&guest.waiting>0;
    function serving(){
      const site=anchors?.index?.anchors.get(vendor.shopCounter);
      if(!site?.shop)return false;
      const person=anchors.active.get(anchors.reserved.get(site.slots[0].id));
      return person?.activityTrip?.phase==="dwell"&&!person.hidden&&!person.eventOwned;
    }
    function sound(kind,p){
      sounds.push({id:"soup-"+kind,kind:soundKind[kind],oneShot:true,event:++signal,
        x:p.x,y:p.y+1.09,z:p.z,gain:kind==="rattle"?.42:.54,pitch:kind==="wet"?1.43:kind==="ring"?1.24:.95,radius:12});
    }
    function change(phase){
      box.phase=phase;
      serial++;
    }
    function giveBack(reason){
      if(!box||box.phase==="signed"||box.phase==="returned")return;
      box.reason=reason;
      change("returned");
    }
    function note(message,time,seconds=2.4){
      box.note=message;
      box.until=time+seconds;
    }
    function step(p,dt,time,rain){
      if(!last||dt<=0)return;
      const moved=distance(p,last),brake=last.speed>3.8&&p.speed<2.2;
      // Walked distance drives the lid. Pauses and camera redraws cost nothing.
      if(moved>Math.max(1.2,dt*10)||Math.abs(p.y-last.y)>1.05){giveBack("途中换了位置");return;}
      if(!box.rain&&!box.seal&&rain>.16&&distance(p,shop)<12){
        box.rain=true;
        note("下雨了，去晾衣街封口",time,3.5);
      }
      if(moved>.001&&rain>.16&&!roofed(p.x,p.y+1.6,p.z)){
        box.water+=moved*rain*(box.seal==="paper"?.05:box.seal==="ring"?.62:1);
      }
      // Normal steps on the existing 12.5 cm treads must not shake out a tip.
      // Running along those same steps costs more than running on flat ground.
      const rush=Math.max(0,p.speed-3.35);
      const bump=rush*dt+Math.min(1,rush)*Math.abs(p.y-last.y)*1.25+(brake?1.5:0);
      box.shake+=bump*(box.seal==="ring"?.11:box.seal==="paper"?.82:1);
      const wet=Math.floor(box.water/39),rattle=Math.floor(box.shake/4.25);
      if(wet>box.wet||rattle>box.rattle){
        const splash=wet>box.wet;
        box.wet=wet;box.rattle=rattle;
        if(time>box.quietUntil){
          sound(splash?"wet":"rattle",p);
          note(splash?"啪嗒，雨点打湿了碗沿":"哐啷，慢点走，汤要晃出来了",time,1.6);
          box.quietUntil=time+3.5;
        }
      }
      if(box.shake>56||box.water>360)giveBack("汤盒漏了");
    }
    function contact(p,eye){
      const near=(q,range,y)=>distance(p,q)<range&&face(p,q)>.57&&reach(eye,{x:q.x,y,z:q.z});
      const floor=Math.abs(p.y-shop.y)<.32;
      if(floor&&distance(p,shop)<3.2&&(box.phase==="shop"||box.away)){
        if(!nearShop())return {hint:"等合興老板回到柜台"};
        if(serving())return {hint:"等合興老板忙完这一碗"};
        if(!near(vendor.pose,2.22,vendor.pose.y+1.42)||!reach(eye,{...shopBowl,y:shopBowl.y+.15}))return {hint:"走近，面向合興老板"};
        if(box.phase==="shop")return {at:"take",e:"接过汤盒",hint:"合興老板「阿鹭的，趁热！」"};
        return {at:"return",e:"退还原盒",hint:"退盒就撤单，往街口走可继续送"};
      }
      if(!box.seal&&box.phase==="carry"&&floor){
        if(near(paper,1.88,paper.y))return {at:"paper",e:"贴纸封",hint:"纸封防溅 · 想要防颠夹环就往南走"};
        if(near(ring,1.88,ring.y))return {at:"ring",e:"扣夹环",hint:"夹环防颠 · 往北折返可选纸封"};
        if(distance(p,paper)<3.1)return {hint:"靠近东墙的橙色纸封，或继续南行找夹环"};
        if(distance(p,ring)<3.1)return {hint:"靠近西墙的蓝色夹环，或往北找纸封"};
      }
      if(box.phase==="shop"||distance(p,door)>4.8)return {};
      if(Math.abs(p.y-door.y)>.34)return {hint:p.y<.7?"楼下不签收 · 往南找东梯":"沿东梯上到北廊再折回晒台"};
      if(Math.abs(p.x-door.x)>1||p.z<turn.z)return {hint:"沿北廊西行，从中间门洞进晒台"};
      if(box.rain&&!box.seal)return {hint:"雨单要封口，先去晾衣街"};
      if(!hanging())return {hint:"等阿鹭到晾衣绳边"};
      const q=guest.pose;
      if(p.z>q.z-.72)return {hint:"往后退一步，给阿鹭留点地方"};
      if(!near(q,2.14,q.y+1.42))return {hint:"在绳前停步，面向阿鹭"};
      if(box.phase==="carry")return {at:"ask",e:"核对收件人",hint:"晒台 · 问晾衣人姓名"};
      const steer=face(p,tags[0])-face(p,tags[1]);
      if(Math.abs(steer)<.055)return {hint:"汤单 "+box.code+" · 转向选票，左36 右63"};
      const selected=steer>0?tags[0]:tags[1];
      if(!reach(eye,selected))return {hint:"靠近晾衣绳，看看两张票"};
      return {at:selected.code,e:"递 "+selected.code+" 联",hint:"阿鹭单 "+box.code+" · 转向选票，左36 右63"};
    }
    function act(at,p,time,rain){
      if(at==="take"){
        change("carry");box.rain=rain>.16;box.picked=time;
        note(box.rain?"雨单 · 纸封防溅，过弄另有夹环":"阿鹭住北廊，沿水喉巷上东梯",time,4);
      }else if(at==="return"){giveBack("已撤单");}
      else if(at==="paper"||at==="ring"){
        box.seal=at;serial++;
        note(at==="paper"?"封纸怕颠，走稳了":"夹牢了，沿檐走，别淋湿",time);
      }else if(at==="ask"){
        change("check");
        guest.waiting=Math.max(guest.waiting,12);
        note("阿鹭「我姓罗。汤票和洗衣票别弄反啦！」",time,2.8);
      }else if(at!==box.code){
        serial++;
        note("阿鹭「这是洗衣票。看汤盒上的号。」",time);
        sound("wrong",guest.pose);return;
      }else{
        change("signed");
        guest.waiting=Math.max(guest.waiting,4.8);
        after={...box,received:time,until:time+4};
        sound("ok",guest.pose);return;
      }
      sound(at,at==="take"||at==="return"?vendor.pose:at==="ask"?guest.pose:p);
    }
    function update({order,action,p,eye,dt,time,rain,busy,occupied}){
      view=null;
      sounds=[];
      if(after&&time>=after.until)after=null;
      if(reclaimed&&time>=reclaimed.until)reclaimed=null;
      stamped=order?.stamp||null;
      if(box?.id!==order?.id){
        if(box&&box.phase!=="signed"&&box.picked!=null)reclaimed={...box,phase:"returned",until:time+15};
        box=null;last=null;
        if(order?.id){
          box={id:order.id,rain:false,code:(Math.floor(time)+serial)%2?"36":"63",seal:"",water:0,shake:0,wet:0,rattle:0,quietUntil:-1};
          after=null;reclaimed=null;
          change("shop");
        }
      }
      if(!box)return null;
      if(occupied&&box.phase!=="shop")giveBack("换了载具或手上有别的东西");
      if(p&&!busy){
        if(box.phase==="carry"||box.phase==="check"){
          if(distance(p,shop)>4)box.away=true;
          if(box.phase==="check"&&(!hanging()||distance(p,door)>2.65||Math.abs(p.y-door.y)>.34))change("carry");
          step(p,dt,time,rain);
        }
        last=p;
      }
      const cue=()=>!p||busy||box.phase==="returned"||box.phase==="signed"?{}:contact(p,eye);
      let q=cue();
      if(action&&q.at&&action.id===box.id&&action.serial===serial&&action.at===q.at&&p.speed<.75){
        act(q.at,p,time,rain);
        q=cue();
      }
      const ready=q.at&&p.speed<.75;
      const hint=q.at&&!ready?"停稳再"+q.e:time<box.until?box.note:q.hint;
      const loss=Math.min(56,box.wet*4+box.rattle*5);
      view={id:box.id,serial,phase:box.phase,code:box.code,seal:box.seal,wet:box.wet,rattle:box.rattle,loss,
        hint,reason:box.reason,target:guide(box,p||last||shopfront),at:ready?q.at:null,e:ready?q.e:"",
        rain:box.rain,speaker:q.at==="take"||q.at==="return"?SELLER:q.at==="ask"||box.phase==="check"||box.phase==="signed"?CUSTOMER:null};
      return view;
    }
    function rig(controls,player,eye,time,still){
      if(!box&&!stamped&&!after&&!reclaimed)return;
      const held=player&&(box?.phase==="carry"||box?.phase==="check");
      if(held)controls.soupHands=grip(1-.24*(player.crouch||0));
      const talking=(box?.phase==="check"||after)&&hanging();
      if(talking){
        if(after&&!after.from&&player)after.from=handsAt(player,eye);
        const s=guest.profile.height/1.77;
        controls.soupGuest={id:CUSTOMER,yaw:Math.PI,handTargets:after?grip(s):[[-.21,1.16*s,.28],[.16,1.35*s,.32]]};
      }
      controls.soupDraw=(b,audio)=>{
        for(const s of sounds)audio.push(s);
        draw(b,box||reclaimed,stamped,talking&&after,held?player:null,guest,eye,time,still);
      };
    }
    return {update,rig,view:()=>view,pending:()=>!!(box||after||reclaimed),relocate:()=>giveBack("出发位置变了")};
  }

  const steel={material:21,solid:false},paperStock={material:23,solid:false,wx:.13,wy:.17};
  const orange=[.96,.44,.13],blue=[.13,.72,.85],broth=[.72,.26,.08],pale=[.96,.89,.69];
  const grip=y=>[[-.195,y,.414],[.195,y,.414]];
  function token(b,id,where,code,yaw,size){
    const c=Math.cos(yaw),s=Math.sin(yaw),{x,y,z}=where,ink=code==="36"?orange:blue;
    b.part(id,x,y,z,size*2.5,size*2.1,.013,ink,{...paperStock,yaw});
    for(let i=0;i<2;i++){
      const dx=(i-.5)*size;
      b.part(id+"-digit-"+i,x+c*dx+s*.009,y,z-s*dx+c*.009,.96*size,1.68*size,.004,"ink",
        {material:8,glyph:code[i],solid:false,yaw});
    }
  }
  function bowl(b,o,p,yaw,shake){
    const c=Math.cos(yaw),s=Math.sin(yaw),{x,y,z}=p;
    const at=(dx,dy,dz)=>[x+dx*c+dz*s,y+dy,z+dz*c-dx*s];
    const pot={...steel,yaw};
    b.cylinder("ceramic",x,y,z,.167,.192,.167,pale,pot);
    b.cylinder("red-rim",x,y+.067,z,.179,.034,.179,"red",pot);
    b.cylinder("base",x,y-.09,z,.149,.022,.149,"teal",pot);
    b.cylinder("lid",x,y+.11+shake,z,.183,.033,.183,o.seal==="ring"?blue:"teal",pot);
    b.cylinder("porcelain-knob",x,y+.142+shake,z,.046,.043,.046,pale,pot);
    if(o.seal==="paper"){
      b.part("paper-belt",...at(.088,.134,0),.068,.018,.327,orange,{...paperStock,yaw});
      for(const side of [-1,1])
        b.part("fold-"+side,...at(.088,.059,side*.156),.069,.15,.016,orange,{...paperStock,yaw});
    }
    for(const side of [-1,1]){
      b.part("ear-"+side,...at(.181*side,.012,0),.054,.041,.1,"red",pot);
      if(o.seal==="ring"){
        b.part("clip-"+side,...at(.176*side,.087,0),.022,.106,.068,"silver",pot);
        b.part("clasp-"+side,...at(.143*side,.139,0),.083,.024,.064,blue,pot);
      }
    }
    const [tx,ty,tz]=at(-.017,.007,.167);
    token(b,"receipt",{x:tx,y:ty,z:tz},o.code,yaw,.053);
    for(let i=0;i<Math.min(o.wet,5);i++)
      b.ball("rain-bead-"+i,...at(-.074+.026*i,.133+shake,.108-.021*(i%2)),.017,.011,.019,blue,{material:1,solid:false});
    for(let i=0;i<Math.min(o.rattle,5);i++){
      const a=.72+i*.31;
      b.ball("spilt-broth-"+i,...at(Math.sin(a)*.167,.033-i*.012,Math.cos(a)*.167),.021,.055,.019,broth,steel);
    }
  }
  function rack(b,p,wrap){
    const {x,y,z}=p,sign=wrap?1:-1,id=wrap?"paper":"ring";
    b.part(id+"-rack",x+sign*.18,y-.09,z,.45,.045,.72,"stone",steel);
    for(const side of [-1,1])
      b.beam(id+"-bracket-"+side,[x+sign*.39,y-.33,z+side*.27],[x+sign*.026,y-.105,z+side*.27],.023,"silver",steel);
    if(wrap){
      for(let i=0;i<3;i++)
        b.part("paper-roll-"+i,x+.038,y-.016+i*.036,z,.202,.033,.41,i===1?pale:orange,{...paperStock,yaw:.065*i});
      b.part("paper-tail",x-.064,y-.11,z,.017,.264,.21,orange,paperStock);
    }else{
      for(let i=0;i<2;i++){
        b.cylinder("ring-spool-"+i,x-.091,y-.039+i*.057,z,.17,.05,.17,blue,steel);
        b.cylinder("ring-core-"+i,x-.091,y-.035+i*.057,z,.137,.054,.137,"ink",steel);
      }
      b.part("ring-latch",x+.085,y+.037,z,.049,.099,.073,"silver",steel);
    }
  }
  function handsAt(player,eye){
    const third=player.showBody,yaw=third?player.bodyYaw:eye[3],s=Math.sin(yaw),c=Math.cos(yaw);
    const pitch=eye[4],reach=third?.414:.89*Math.cos(pitch)+.31*Math.sin(pitch);
    return third?{x:player.x+s*reach,y:player.y+1-.24*(player.crouch||0),z:player.z-c*reach,yaw:-yaw}:
      {x:eye[0]+s*reach,y:eye[1]+.89*Math.sin(pitch)-.31*Math.cos(pitch),z:eye[2]-c*reach,yaw:-yaw};
  }
  function pass(from,to,age,still){
    if(still||!from||age>=.52)return to;
    const u=clamp(age/.52,0,1);
    return {x:from.x+(to.x-from.x)*u,y:from.y+(to.y-from.y)*u+.22*Math.sin(Math.PI*u),z:from.z+(to.z-from.z)*u};
  }
  function draw(b,box,stamp,after,player,guest,eye,time,still){
    const close=(p,r)=>Math.hypot(eye[0]-p.x,eye[1]-p.y,eye[2]-p.z)<r;
    const byShop=close(shop,19),byDoor=close(door,19),onFoot=box?.phase==="carry";
    const showPaper=onFoot&&close(paper,17),showRing=onFoot&&close(ring,17);
    if(!player&&!showPaper&&!showRing&&!byShop&&!byDoor)return;
    b.site("rain-soup","雨不进碗",0,0,"合興粉麵与北廊晒台之间的汤盒和回联",()=>{
      if(showPaper)rack(b,paper,true);
      if(showRing)rack(b,ring,false);
      if(byShop){
        if(box?.phase==="shop"||box?.phase==="returned")bowl(b,box,shopBowl,Math.PI,0);
        if(stamp){
          // The old peg really does come back, clipped to the lip of the same counter.
          b.part("thank-you-note",-1321.28,1.582,2307.227,.28,.215,.016,pale,paperStock);
          b.part("thank-you-clip",-1321.31,1.684,2307.222,.056,.105,.038,stamp.seal==="ring"?blue:orange,steel);
          token(b,"handwritten",{x:-1321.28,y:1.56,z:2307.208},stamp.code,Math.PI,.057);
        }
      }
      if(byDoor&&(box||stamp)){
        tags.forEach((tag,i)=>{
          if(!box&&stamp.code!==tag.code)return;
          token(b,"laundry-"+i,tag,tag.code,Math.PI,.114);
          b.part("peg-"+i,tag.x,tag.y+.21,tag.z,.042,.284,.047,"warm",steel);
        });
        if(after){
          const received={x:guest.pose.x,y:guest.pose.y+guest.profile.height/1.77,z:guest.pose.z-.414};
          bowl(b,after,pass(after.from,received,time-after.received,still),Math.PI,0);
        }
      }
      if(player){
        const q=handsAt(player,eye);
        const shake=still||box.seal==="ring"?0:Math.max(0,player.speed-3.35)*.004*(1+Math.sin(time*39));
        bowl(b,box,pass(shopBowl,q,time-box.picked,still),q.yaw,shake);
      }
    });
  }
  return Object.freeze({create,SELLER,CUSTOMER,shopfront,door,stairs,paper,ring});
});
