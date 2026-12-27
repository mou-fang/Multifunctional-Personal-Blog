/* A small training room inside the existing Park Cafe west wing. Its floor,
 * cafe shell, public aisle and both older walking approaches are unchanged. */
(function(root,factory){
  const api=factory();
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleParkGymLot=api;
})(typeof globalThis==="object"?globalThis:this,function(){
  "use strict";
  const ID="park-form-room",NAME="公园咖啡馆 · 九号训练房",X=-2416,Z=-210.5,F=.36;
  const at=(x,z,y=F)=>Object.freeze({x:X+x,y,z:Z+z});
  const DOOR=Object.freeze({x:X,y:F,z:Z+4,width:.98,depth:.18,height:2.24,wideX:X+4.5,wideZ:Z+1.55,wideWidth:2.20});
  const NODES=Object.freeze({step:at(-2.72,-.86),balance:at(2.33,-.86),rack:at(0,-2.74),
    desk:at(3.71,-2.24),nearDoor:at(0,3.25),farDoor:at(0,4.67),exit:at(3.66,1.55)});
  const PATH=Object.freeze([[-2330,-299.5],[-2343.4,-281.5],[-2343.4,-190],[-2396,-190],[-2396,-200.4],
    [X,-200.4],[X,Z+4.26]].map(pair=>Object.freeze(pair)));
  const MAT=[.095,.165,.158],PLASTER=[.408,.453,.405],STEEL=[.260,.336,.323],MINT=[.155,.898,.639],
    YELLOW=[1,.714,.218],RED=[.936,.355,.209],CREAM=[.870,.840,.670],INK=[.062,.084,.078],BLACK=[.035,.042,.038];
  const STEP_X=-2.72,STEP_Z=-1.36,STEP_S=.360,STEP_Y=F+.257;
  const BAL_X=2.33,BAL_Z=-1.184,BAL_S=.241,BAL_Y=F+1.155;
  const STOMP_TIME=.32, LEVER_TIME=.32;
  const stepTarget=side=>at(STEP_X+side*STEP_S,STEP_Z,STEP_Y);
  const grip=(side,amount=0)=>at(BAL_X+side*BAL_S,BAL_Z-.067*amount,BAL_Y+.025*amount);
  function stepFit(p){
    if(!p||p.crouched||p.crouch>.18||Math.abs(p.y-F)>.035||Math.hypot(p.x-NODES.step.x,p.z-NODES.step.z)>.28)return false;
    for(const side of [-1,1]){
      const q=stepTarget(side);
      // Full three-axis hip-to-ankle reach, with room left for a true bent knee.
      if(Math.hypot(p.x+side*.108-q.x,p.y+.780-q.y,p.z-q.z-.048)>.827)return false;
    }
    return true;
  }
  function balanceFit(p){
    if(!p||p.crouched||p.crouch>.18||Math.abs(p.y-F)>.040||Math.hypot(p.x-NODES.balance.x,p.z-NODES.balance.z)>.31)return false;
    for(const side of [-1,1])for(const move of [0,1]){
      const q=grip(side,move);
      if(Math.hypot(p.x+side*.171-q.x,p.y+1.395-q.y,p.z-q.z-.055)>.515)return false;
    }
    return true;
  }
  const PAD_OFFSET=.419,PAD_SHORT=.202,PAD_LONG=.235;
  // Four real cushions, not an invisible spherical lock. The X and Z
  // supports are identical because each of the two pairs is a quarter turn.
  function padHalfWidth(yaw){
    const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw));
    return Math.max(PAD_OFFSET*c+Math.hypot(PAD_SHORT*c,PAD_LONG*s),
      PAD_OFFSET*s+Math.hypot(PAD_LONG*c,PAD_SHORT*s));
  }
  const inRoom=p=>!!p&&Math.abs(p.y-F)<.45&&Math.abs(p.x-X)<4.52&&Math.abs(p.z-Z)<4.02;
  const nearby=(p,r=28)=>!!p&&Math.abs(p.y-F)<3&&Math.hypot(p.x-X,p.z-Z)<r;
  function author(b){
    b.site(ID,NAME,X,Z,"公园咖啡馆内西翼保留原地坪与外门；旧训练室南侧窄口、东侧宽出口都实际走得通。",()=>{
      const wall=(label,x,z,w,d)=>b.part(label,x,F+1.34,z,w,2.68,d,PLASTER,{material:23,wx:.67,wy:.64});
      wall("west",-4.5,0,.18,8.12);
      wall("north",0,-4,9.14,.18);
      wall("door-left",-2.495,4,4.01,DOOR.depth);
      wall("door-right",2.495,4,4.01,DOOR.depth);
      wall("east-head",4.5,-1.775,.18,4.45);
      wall("east-tail",4.5,3.325,.18,1.35);
      b.part("narrow-header",0,F+2.46,4,DOOR.width,.44,.18,STEEL,{material:21});
      b.part("wide-header",4.5,F+2.46,1.55,.18,.44,DOOR.wideWidth,STEEL,{material:21});
      b.part("inside-blanket",0,F+.003,0,8.78,.004,7.80,MAT,{material:24,solid:false,wx:.90,wy:.90});
      for(const s of [-1,1]){
        b.part("narrow-rub-"+s,s*.516,F+1.10,4, .049,2.20,.34,YELLOW,{material:24});
        b.part("wide-rub-"+s,4.5,F+1.10,1.55+s*1.14,.26,2.2,.07,MINT,{material:24});
        b.part("upper-strut-"+s,s*2.62,F+2.63,-.23,.073,.15,7.51,STEEL,{material:21});
      }
      b.part("cross-strut",0,F+2.654,-.23,9.10,.15,.13,STEEL,{material:21});
      b.part("light-tube",0,F+2.54,-.23,4.05,.091,.12,CREAM,{material:6,emission:.83,solid:false});
      b.light("room-light",0,F+2.45,-.23,"warm",14,{emission:1.24});
      b.part("name-plate",0,F+2.553,4.104,1.61,.19,.05,INK,{material:24,solid:false});
      b.text("name-letter","FORM / 09",0,F+2.551,4.137,"warm",.104);
      b.part("entry-ruler",0,F+.005,4.02,DOOR.width,.008,.38,YELLOW,{material:24,solid:false});
      b.part("exit-ruler",4.5,F+.005,1.55,.40,.008,DOOR.wideWidth,MINT,{material:24,solid:false});
      // The two real step boards are close to the floor, with an unblocked approach.
      for(const s of [-1,1]){
        const x=STEP_X+s*STEP_S;
        b.part("step-base-"+s,x,F+.075,STEP_Z,.570,.15,.426,STEEL,{material:21});
        b.part("step-grip-"+s,x,F+.157,STEP_Z,.532,.016,.389,s<0?YELLOW:MINT,{material:24});
      }
      b.part("step-footprint",STEP_X,F+.007,-.81,.49,.010,.12,CREAM,{material:24,solid:false});
      b.part("step-beat-board",-2.72,F+1.23,-2.04,1.16,.36,.17,BLACK,{material:24});
      for(const s of [-1,1]){
        b.part("step-post-"+s,-2.72+s*.49,F+.60,-2.041,.091,1.21,.12,STEEL,{material:21});
        b.part("step-foot-"+s,-2.72+s*.49,F+.091,-2.041,.29,.18,.33,STEEL,{material:21});
      }
      // The balance machine has a raised rail, fixed feet and a separate carriage.
      for(const s of [-1,1]){
        b.part("rail-foot-"+s,2.27+s*.59,F+.075,-1.91,.42,.15,.44,STEEL,{material:21});
        b.part("rail-column-"+s,2.27+s*.59,F+.56,-1.91,.090,1.00,.11,STEEL,{material:21});
      }
      b.part("rail-cross",2.27,F+1.105,-1.91,1.71,.12,.14,BLACK,{material:21});
      b.part("handle-yoke",BAL_X,F+1.058,-1.54,.87,.103,.760,STEEL,{material:21});
      b.part("rail-scale",2.27,F+1.237,-1.815,1.38,.19,.034,STEEL,{material:21});
      b.part("rail-target",2.27,F+1.295,-1.793,.229,.036,.014,MINT,{material:6,emission:.24,solid:false});
      for(const s of [-1,1]){
        b.part("rack-upright-"+s,s*.71,F+.75,-3.64,.095,1.5,.14,STEEL,{material:21});
        b.part("rack-foot-"+s,s*.71,F+.064,-3.64,.22,.13,.43,STEEL,{material:21});
      }
      b.part("rack-top",0,F+1.52,-3.64,1.54,.10,.13,STEEL,{material:21});
      b.part("rack-hook",0,F+1.275,-3.62,.29,.40,.14,STEEL,{material:21});
      b.part("return-desk",3.78,F+.53,-3.15,.79,.18,.54,MAT,{material:24});
      for(const z of [-3.36,-2.94])b.part("table-stand-"+z,3.78,F+.23,z,.64,.44,.089,STEEL,{material:21});
    },{kind:"micro-lot",bounds:[X-4.62,Z-4.12,X+4.62,Z+4.2]});
  }

  function playerRig(pose,rig){
    if(!rig||!pose||pose.crouch>.18)return pose;
    const q={...pose,yaw:Math.PI};
    // Preserve the native player centre. Only the visible joints reach the
    // cushion or handle; neither of the controls changes the character capsule.
    if(rig.kind==="step"){
      if(!stepFit(pose))return pose;
      const target=stepTarget(rig.side),phase=1-rig.t;
      q.practiceFoot={side:-rig.side,point:[q.x-target.x,target.y-q.y,q.z-target.z-.048],
        blend:Math.max(0,Math.min(1,phase/.30,(1-phase)/.24))};
      q.practiceDip=.089*q.practiceFoot.blend;
    }else{
      if(!balanceFit(pose))return pose;
      q.handTargets=[1,-1].map(side=>{
        const forHand=grip(side,rig.lever===side?rig.push:0);
        return [q.x-forHand.x,forHand.y-q.y,q.z-forHand.z];
      });
      q.realPracticeHands=true;
    }
    return q;
  }
  function actorParts(b,pose,shoulders,board=false){
    if(!shoulders||!pose)return;
    const x=pose.x,y=pose.y,z=pose.z,yaw=pose.yaw||0;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    b.site("training-coat",NAME,x,z,"可随时卸下的泡棉护肩",()=>{
      var low=1.33-.55*(pose.crouch||0);
      for(const side of [-1,1]){
        const along=side*PAD_OFFSET;
        const tint=side<0?YELLOW:MINT;
        b.part("foam-shoulder-"+side,along*c, y+low,-along*s,PAD_SHORT*2,.32,PAD_LONG*2,tint,
          {shape:1,yaw,material:13,solid:false});
        b.part("foam-label-"+side,along*c+.200*s,y+low,.200*c-along*s,.105,.10,.030,BLACK,
          {yaw,material:24,solid:false});
      }
      for(const side of [-1,1]){
        const far=side*PAD_OFFSET;
        b.part("foam-core-"+side,far*s,y+low-.057,far*c,PAD_LONG*2,.30,PAD_SHORT*2,side<0?MINT:YELLOW,
          {shape:1,yaw,material:13,solid:false});
      }
      if(board){
        // The clipboard clips to the back, below the rear foam pad.
        const put=(id,u,h,d,w,t,color)=>b.part(id,u*c-d*s,y+low+h,-u*s-d*c,
          w,t,.026,color,{yaw,material:24,solid:false});
        put("loan-board",0,-.46,.245,.326,.38,STEEL);
        put("loan-sheet",0,-.46,.263,.289,.321,CREAM);
        put("loan-clip",0,-.291,.28,.134,.057,INK);
        for(const j of [-1,1])put("loan-mark-"+j,j*.065,-.50,.283,.089,.08,j<0?MINT:YELLOW);
      }
      b.part("foam-ring",0,y+low-.019,0,.744,.218,.744,BLACK,{shape:1,yaw,material:13,solid:false});
    });
  }
  function scale(b,tray,reduced){
    const steel={material:21,solid:false},paint={material:24,solid:false};
    b.part("scale-plate",3.78,F+.672,-3.15,.747,.05,.378,INK,steel);
    const sorted=tray?.placed===3;
    for(let i=0;i<3;i++){
      const x=3.78+(i-1)*.236;
      const which=sorted?tray.weights.indexOf(i+1):i;
      const pressed=tray?.selected===i,weight=tray?.weights[which]||0;
      const t=reduced?1:tray?.travel||0;
      const scale=pressed?(1-Math.cos(t*Math.PI))*.5:sorted?1:0;
      const height=.148-.032*weight*scale;
      b.part("piston-"+i,x,F+.697+height/2,-3.15,.061,height,.061,STEEL,steel);
      b.part("tray-"+i,x,F+.711+height,-3.15,.212,.028,.279,pressed?YELLOW:STEEL,steel);
      b.part("brick-"+i,x,F+.779+height,-3.15,.18,.108,.219,[MINT,RED,YELLOW][which],paint);
      // Original notch count travels with the brick when the coach sorts it.
      for(let j=0;j<=which;j++)b.part("notch-"+i+"-"+j,x+.043*(j-which*.5),F+.782+height,-3.036,
        .017,.063,.012,BLACK,paint);
      const on=i<(tray?.placed||0);
      b.part("latched-"+i,x,F+.675,-2.953,.095,.033,.018,on?MINT:BLACK,
        {material:6,emission:on?.81:0,solid:false});
    }
  }
  function draw(b,audio,eye,world,actors,reduced=false){
    if(!world||!eye||Math.hypot(eye[0]-X,eye[2]-Z)>70||Math.abs(eye[1]-F)>14)return;
    const distance=Math.hypot(eye[0]-X-3.78,eye[2]-Z+3.65);
    if(actors&&distance<30){
      const q=world.tray,side=q?.selected??-1;
      const profile=actors.PROFILES.find(a=>a.id==="red-cardigan");
      const hand=side===-1?null:[[-.2,1.005,.25],[(side-1)*.22,.99-.093*q.weights[side]*(reduced?1:q.travel)/3,.444]];
      actors.drawPerson(b,"park-form-coach",{x:X+3.78,y:F,z:Z-3.65,yaw:0,name:"纪教练",
        lookPitch:hand?.26:.06,handTargets:hand},profile,"wait",reduced?0:world.time,0,distance,0);
    }
    b.site("park-form-active","两台实体训练器",X,Z,"踏板深浅和滑轨进度各由玩家动作驱动，归档记录留在柜门上。",()=>{
      const {pulse,pedal,move,rail,success,issued,returned,lever,push}=world;
      if(distance<24)scale(b,world.tray,reduced);
      for(const side of [-1,1]){
        const pos=STEP_X+side*STEP_S,glow=pulse&&pulse===side;
        b.part("soft-plate-"+side,pos,F+.183-(pedal===side?.018:0),STEP_Z,.494,.039,.368,side<0?YELLOW:MINT,
          {material:6,emission:glow?.80:.07,solid:false});
        b.part("beat-led-"+side,-2.72+side*.195,F+1.253,-1.94,.20,.135,.031,glow?side<0?YELLOW:MINT:INK,
          {material:6,emission:glow?1.08:.09,solid:false});
      }
      const p=2.27+rail*.61;
      b.part("slider-head",p,F+1.285,-1.752,.147,.131,.13,success?MINT:move?YELLOW:CREAM,
        {material:6,emission:success?.8:.23,solid:false});
      b.part("carriage-jaw",p,F+1.092,-1.84,.141,.127,.139,STEEL,{material:21,solid:false});
      for(const side of [-1,1]){
        const h=grip(side,move&&lever===side?push:0);
        b.part("near-lever-"+side,h.x-X,h.y,h.z-Z,.149,.160,.129,side<0?YELLOW:MINT,
          {material:21,solid:false,pitch:move&&lever===side?-push*.24:0});
      }
      b.part("weight-block",p,F+.918,-1.92,.231,.275,.19,success?MINT:RED,
        {material:21,solid:false});
      if(!issued){
        for(const side of [-1,1])b.part("rack-foam-"+side,side*.315,F+1.22,-3.52,.43,.36,.38,side<0?YELLOW:MINT,
          {shape:1,material:13,solid:false});
      }
      if(returned)b.part("archived-card",3.78,F+.626,-2.952,.38,.036,.137,returned===2?MINT:YELLOW,
        {material:24,solid:false});
    });
    if(world.sound){
      const {id,kind,where}=world.sound;
      audio.push({id:"gym-"+kind,kind:kind==="click"?"neon-cup":kind==="done"?"trail-stamp":"paper-rustle",oneShot:true,event:id,...where,
        radius:12,gain:.42,pitch:world.sound.pitch??(kind==="done"?1.26:1.03)});
    }
    return actors&&distance<30?1:0;
  }
  return Object.freeze({ID,NAME,X,Z,F,DOOR,NODES,PATH,at,inRoom,nearby,author,draw,actorParts,playerRig,padHalfWidth,stepFit,balanceFit,stepTarget,grip,STOMP_TIME,LEVER_TIME});
});
