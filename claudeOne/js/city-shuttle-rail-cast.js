/* Temporary cast, authored in carriage coordinates. The parent emitter already
   includes the slope, tangent and car offset. No rail scenery or hitboxes here. */
(function(root,factory){
  const api=factory(typeof module==="object"&&module.exports?require("./city-shuttle-actors.js"):root.CityShuttleActors);
  if(typeof module==="object"&&module.exports)module.exports=api;
  if(root)root.CityShuttleRailCast=api;
})(typeof window!=="undefined"?window:globalThis,function(A){
  "use strict";
  const ink=[.032,.023,.042],gold=[.99,.72,.12],mint=[.04,.94,.85],hot=[.97,.047,.19],
    amber=[1,.26,.03],paper=[.96,.91,.73],fur=[.39,.165,.053],snout=[.71,.39,.17];
  const steel={material:21},glow={material:6,emission:.95},lamp={material:6,emission:1.7};
  function local(e,prefix,x,y,z,yaw=0){
    const a=Object.create(e),c=Math.cos(yaw),s=Math.sin(yaw);
    a.prefix=e.prefix+prefix+"-";a.pose={...e.pose,yaw:(e.pose.yaw||0)+yaw};
    a.point=([u,h,v])=>e.point([x+c*u+s*v,y+h,z-s*u+c*v]);
    return a;
  }
  function player(e,index,mode,t,style={},options={}){
    Object.assign(e.pose,options);
    A.person(e,"cast-",{...A.PROFILES[index],...style},mode,t,mode==="run"?3:0,true);
  }
  function ring(e,id,y,z,r,color){
    for(let k=0;k<12;k++){
      const angle=k*Math.PI/6,next=angle+Math.PI/6;
      e.beam(id+k,[0,y+Math.sin(angle)*r,z+Math.cos(angle)*r],[0,y+Math.sin(next)*r,z+Math.cos(next)*r],.016,color,glow);
    }
  }
  function commuter(e,item,t){
    // The three-second memory clue belongs to a physical object opposite the
    // rider. Its outline remains visible in the low-power carriage lighting.
    const y=1.231+.014*Math.sin(t*1.61);
    player(e,4,"wait",t,{tailored:true},{lookPitch:.28,lookYaw:.055*Math.sin(t),
      handTargets:[[-.201,y-.073,.292],[.201,y-.073,.292]]});
    const sheet=local(e,"clue",0,y,.309);
    const cover=item===2?gold:item===3?mint:paper;
    sheet.part("cover",[0,0,0],[.405,.321,.018],cover,glow);
    if(item===2){
      for(let i=0;i<5;i++){
        const at=.059*(i-2);
        sheet.part("grid-row"+i,[0,at,.014],[.249,.008,.008],ink);
        sheet.part("grid-col"+i,[at,0,.014],[.008,.249,.008],ink);
      }
      [[1,-1],[1,0],[0,0],[-1,1],[-1,-1]].forEach(([u,v],i)=>{
        sheet.ball("stone"+i,[u*.059,v*.059,.025],[.024,.024,.011],i%2?paper:ink);
      });
    }else if(item===3){
      sheet.ball("dish",[0,0,.017],[.106,.123,.011],paper);
      sheet.ball("tomato",[0,-.018,.037],[.071,.072,.011],hot,glow);
      sheet.beam("leaf",[0,.034,.049],[.043,.076,.049],.021,ink);
      for(const s of [-1,1]){
        sheet.part("cutlery"+s,[s*.139,-.007,.019],[.012,.172,.012],ink);
        sheet.ball("spoon"+s,[s*.139,.073,.019],[.023,.034,.011],ink);
      }
    }else{
      sheet.part("mast",[0,.113,.014],[.355,.048,.009],hot,glow);
      sheet.part("photo",[-.105,.008,.014],[.119,.114,.008],ink);
      for(let i=0;i<4;i++)sheet.part("column"+i,[.081,.055-i*.033,.014],[.182,.014,.008],ink);
      sheet.part("headline",[0,-.094,.014],[.301,.021,.008],ink);
    }
  }
  function reader(e,t){
    // A newspaper big enough to read from the player's seat, with an illustrated
    // railway masthead and real glasses resting on the bear's nose.
    e.ball("coat",[0,.68,0],[.34,.47,.28],fur);
    e.ball("tummy",[.174,.69,0],[.19,.35,.245],snout);
    e.ball("head",[.075,1.19,0],[.302,.315,.324],fur);
    e.ball("snout",[.30,1.14,0],[.145,.107,.148],snout);
    e.ball("nose",[.443,1.16,0],[.033,.044,.057],ink);
    e.part("bridge",[.396,1.25,0],[.018,.027,.102],ink);
    for(const s of [-1,1]){
      e.ball("ear"+s,[.04,1.42,s*.257],[.065,.11,.092],fur);
      e.ball("fluff"+s,[.081,1.42,s*.257],[.052,.072,.062],snout);
      e.ball("eye"+s,[.355,1.264,s*.13],[.027,.036,.025],ink);
      e.ball("glint"+s,[.381,1.28,s*.124],[.008,.009,.009],paper);
      ring(local(e,"glass"+s,.399,0,0),"rim",1.257,s*.131,.091,ink);
      e.ball("boot"+s,[.039,.14,.147*s],[.165,.132,.101],fur);
      e.beam("arm"+s,[0,.86,.23*s],[.34,.73,.259*s],.121,fur);
    }
    const page=local(e,"paper",.41,.85+.013*Math.cos(t*1.83),0,.052*Math.sin(t));
    page.part("journal",[0,0,0],[.018,.39,.61],paper);
    page.part("mast",[.011,.142,0],[.013,.056,.52],hot);
    page.part("print",[.012,.005,-.15],[.011,.177,.172],ink);
    for(let j=0;j<4;j++)page.part("line"+j,[.013,.066-j*.048,.106],[.009,.015,.196+(j%2)*.073],ink);
    for(const s of [-1,1])page.ball("paw"+s,[.01,-.101,s*.275],[.079,.069,.077],fur);
  }
  function cone(e){
    for(let k=0;k<5;k++){
      const size=.22-.036*k;
      e.part("cap"+k,[0,1.798+.046*k,0],[size,.049,size],k===2?paper:amber,{shape:2});
    }
    e.part("rim",[0,1.775,0],[.256,.028,.256],amber);
  }
  function trolley(e,t){
    e.part("body",[0,.54,0],[.49,.72,.77],ink,steel);
    e.part("band",[.251,.51,0],[.024,.243,.77],hot,glow);
    for(let i=-1;i<=1;i++){
      const c=[mint,paper,gold][i+1];
      e.part("label"+i,[.273,.55,.2*i],[.021,.112,.132],c);
      e.part("stock"+i,[0,1.016,.208*i],[.121,.254,.121],c,{shape:2});
      e.part("cap"+i,[0,1.15,.208*i],[.069,.033,.069],ink,{shape:2});
    }
    e.beam("rail",[-.23,.96,-.47],[.23,.96,-.47],.036,gold,steel);
    for(let s of [-1,1]){
      e.beam("brace"+s,[s*.23,.96,-.47],[s*.23,.79,-.29],.026,"silver",steel);
      for(let i of [-1,1])e.ball("wheel"+s+"-"+i,[s*.20,.106,i*.29],[.046,.10,.10],ink);
    }
    player(local(e,"aunt",0,0,-.76),7,"vendor",t,{top:[.57,.084,.16],apron:true},
      {handTargets:[[-.155,.964,.285],[.155,.964,.285]]});
  }
  function knight(e,t,k){
    const raise=.075*Math.sin(t*4);
    player(e,13,"wait",t,{top:[.28,.03,.071],bottom:ink,sleeves:true,watch:true},
      {handTargets:[[-.211,.94,.146],[.212,1.38+raise,.286]]});
    e.part("portfolio",[-.21,.724,.149],[.443,.30,.14],ink,steel);
    e.part("folio-handle",[-.21,.901,.149],[.121,.052,.033],gold,steel);
    e.part("folio-seal",[-.21,.787,.225],[.092,.062,.018],gold,glow);
    e.part("visor",[0,1.713,.12],[.232,.064,.031],gold,glow);
    e.part("stamp",[.216,1.343+raise,.327],[.123,.13,.111],hot,lamp);
    for(let i=0;i<6;i++){
      e.part("receipt"+i,[.025+.31*Math.cos(t+i),1.025+.30*Math.sin(t*1.35+i),.37],[.098,.135,.012],k>i?gold:paper,
        {roll:(i-2)*.23,emission:k>i?.68:0});
    }
  }
  function drawCabin(parent,scene,time,carIndex,reducedMotion){
    if(!scene?.active||scene.phase!=="cab"||!parent||!A)return false;
    const e=local(parent,"night-"+carIndex,0,.92,0);
    const g=scene.id,still=!!reducedMotion,t=still?0:(scene.elapsed??time??0),sw=Math.sin(t*4.45);
    const facing=scene.seat<0?-1:1;
    // Both doors have a passenger bay. Put the lead actor opposite this
    // particular window rather than always five metres behind one rider.
    const aisle=(id,z,x=-.045,lift=0)=>local(e,id,x,lift,z*facing,Math.PI/2);
    if(scene.stationId==="lab"&&g!=="arrival"){
      for(const s of [-1,1])e.part("blackout"+s,[s*.78,2.26,0],[.10,.055,8],hot,glow);
    }
    if(g==="dance"){
      [13,5,2,18].forEach((p,i)=>{
        const sign=i%2?-1:1,pose=aisle("dancer"+i,[-2.66,-1.28,1.24,2.60][i]+sw*.055,.07,.056*Math.abs(sw));
        const hands=[-1,1].map(s=>[s*.37,1.387+s*.28*sw+.097*sign,.232]);
        player(pose,p,"taichi",t*3.3,p===5?{cat:true,top:hot}:p===13?{tailored:true}:{},{handTargets:hands});
      });
      e.part("amp",[.04,.203,-.22],[.34,.38,.432],ink);
      for(let i of [-1,1])ring(local(e,"stereo"+i,.215,0,0),"edge",.201,-.22+i*.104,.079+.008*sw,i>0?mint:hot);
    }else if(g==="volume"){
      player(aisle("dj",2.6),4,"phone",t);
      player(aisle("plead",-1.66),11,"talk",t);
      for(let k=0;k<4;k++){
        const h=(scene.volume>k?.142:.043)+(still?0:.025*Math.sin(t*5+k));
        e.part("meter"+k,[.08,1.932+h/2,(2.72-k*.09)*facing],[.038,h,.057],scene.volume>k?k>1?hot:mint:ink,glow);
      }
    }else if(g==="relay"){
      const z=2.50+sw*.45,runner=aisle("runner",z,.02,.135*(1+Math.sin(3*t)));
      const targets=[[-.18,1.826,.067],[.18,1.814,.069]];
      player(runner,1,"run",t,{top:hot,bottom:[.095,.139,.42]},{handTargets:targets});
      for(let i=0;i<2;i++){
        const pt=targets[i],x=.02+pt[2],s=z*facing-pt[0],h=pt[1]+.135*(1+Math.sin(3*t));
        e.beam("loop"+i,[.012,2.316,s],[x,h,s],.031,gold,steel);
      }
      player(aisle("crew",-1.9),12,"talk",t,{hat:"ink"});
    }else if(g==="bear"){
      const changed=scene.elapsed>=3;
      if(changed&&scene.variant==="bear")reader(local(e,"bear",-.151,0,2.6*facing),t);
      else if(changed)player(aisle("worker",2.60),4,"wait",t);
      else commuter(aisle("worker",2.60),scene.reading,t);
      for(let i of [-1,1]){
        const pose=aisle("reader"+i,i===1?1.046:-2.3);
        player(pose,12,"wait",t);
        if(changed&&scene.variant==="cone")cone(pose);
      }
      if(changed&&scene.variant==="cone")cone(aisle("hat",2.60));
      if(!changed)e.part("night-light",[0,2.252,0],[.3,.045,6.6],hot,glow);
    }else if(g==="cart"){
      trolley(local(e,"trolley",-.07,0,(2.58+sw*.07)*facing),t);
      player(aisle("customer",-1.97),19,"buy",t);
    }else if(g==="knight"){
      const hit=still?0:Math.max(0,1-(scene.sinceStamp??1)/.48);
      knight(aisle("clerk",2.60+.029*sw,-.05-.17*hit),t,scene.castStep??scene.stage);
      player(aisle("witness",-2.52),12,"photograph",t);
    }else if(g==="arrival"){
      const amberAlert=scene.stationId==="lab";
      for(let i of [-1,1]){
        player(aisle("rider"+i,i*2.56),i===1?4:5,"photograph",t);
        e.part("phone"+i,[.389,1.399,i*2.56*facing],[.025,.135,.153],mint,lamp);
        e.part("alarm"+i,[i*.70,2.267,0],[.078,.037,8],amberAlert?hot:mint,glow);
      }
    }else return false;
    return true;
  }
  return Object.freeze({drawCabin});
});
