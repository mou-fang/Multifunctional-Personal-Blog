/* Authored city and player lifecycle. */
(function () {
  "use strict";
  var Core=window.CityShuttleCore,Scene=window.CityShuttleScene,Lighting=window.CityShuttleLighting,Weather=window.CityShuttleWeather;
  var workerUrl=new URL("city-shuttle-worker.js?v=20261229-pta-galleries-v70",document.currentScript.src).href;
  var root=null,canvas=null,stage=null,worker=null,renderer=null,audio=null,controller=null,observer=null,touch=null;
  var ready=false,active=false,paused=false,busy=false,raf=0,lastTime=0,serial=0,ticket=0;
  var keys=Object.create(null),pressedFlags=0,look={x:0,y:0},detailed=false,hudVisible=true,sensitivity=1;
  var onFoot=false,perspective="third";
  var courtHeld=null;
  var maps=null,waypoint=null,interaction=null,modal=null,resumeAfterModal=false;
  var photoView=null,photoUrl=null,lastPhotoRun=0,shiftPrint=null,shiftCaptureToken=0,shiftLens=false;
  var miningPointer=false,miningTap=false;
  var tsunamiFeedOpen=false;
  var vehicle=null,vehicleNearby=null,vehicleFeedback=null,golf=null,golfChargeHeld=false;
  var TOUR_RIDES=Object.freeze({"bus-ride":"从前门下车","train-ride":"在站台下车","plane-ride":"经 A2 登机桥下机"});
  var duelActive=false,duelNear=null,duelInvite=null,duelPhase=null,duelFeedbackUntil=0;
  var lighting="auto",weather="auto",pendingClock=null;
  var state=null,pendingSpawn=null,pendingRefresh=false,ui={},lastFrame=null,pendingDt=0,soundVolume=.55,soundMuted=false,soundBlocked=false;
  var SETTINGS_KEY="claudeOne:city-shuttle-flight:v2";
  var DUEL_CANVAS_LABEL="雾钟悬台。WASD 移动，Q 轻击，X 重击，按住蓄力，前进重击跳跃。空格翻滚，Shift 招架或格挡，R 回复，C 投腐泥弹。P 暂停。";
  var DUEL_CONTACT_PREFIX="duel-contact/";
  var DUEL_PAUSE_HELP=[
    "鼠标 / 左右方向键 · 环绕视角","W A S D · 移动","Q · 轻击","X · 重击 / 长按蓄力","前进 + X · 跳击","Shift · 临击招架 / 按住格挡","空格 · 翻滚",
    "R · 使用回复瓶","C · 投腐泥弹","E · 胜负确定后返回","Esc / P · 暂停和继续"
  ];
  var fpsStarted=0,fpsFrames=0,railLast=null;
  var phone=null,sandboxAction=null,soupAction=null;
  var STREET_KEYS=Object.freeze({KeyN:"hunt",KeyU:"help",KeyK:"mischief",KeyI:"leave"});

  function uploadSigns(gl,texture){
    var atlas=document.createElement("canvas"),width=32,height=48;
    atlas.width=width*16;atlas.height=height*16;
    var context=atlas.getContext("2d");
    context.fillStyle="#000";context.fillRect(0,0,atlas.width,atlas.height);
    context.fillStyle="#fff";context.textAlign="center";context.textBaseline="middle";context.font="600 39px Consolas,'Cascadia Mono',monospace";
    for(var code=33;code<127;code++){
      var x=(code%16+.5)*width,y=(Math.floor(code/16)+.5)*height;
      context.fillText(String.fromCharCode(code),x,y,width);
    }
    gl.bindTexture(gl.TEXTURE_2D,texture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,atlas);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  }
  function createRenderer(target) {
    var gl=null,signs=null,originalRenderer=null;
    var clockLabel=root.querySelector("[data-cs-clock]");
    function prepareOriginal(){
      if(originalRenderer)return;
      gl=target.getContext("webgl2",{alpha:false,antialias:true,depth:true,powerPreference:"high-performance"});
      if(!gl)throw new Error("此浏览器无法启动 WebGL2，三维城市无法加载。");
      signs=gl.createTexture();
      gl.activeTexture(gl.TEXTURE1);
      uploadSigns(gl,signs);
      originalRenderer=window.CityShuttleOriginal.create(gl,signs,function(){requestFrame(0);});
    }
    function draw(frame,inspectCity) {
      var rect=target.getBoundingClientRect();
        var scale=detailed?window.CityShuttleOriginal.detailScale(rect.width,rect.height):(touch?.enabled()?0.88:1);
        var width=Math.max(1,Math.round(rect.width*scale)),height=Math.max(1,Math.round(rect.height*scale));
        if(target.width!==width||target.height!==height){target.width=width;target.height=height;}
        var period=frame.duel?"dusk":lighting;
        target.dataset.surfaceMaps=originalRenderer.draw(inspectCity?{...frame,inspectCity}:frame,width,height,period)?"ready":"procedural";
        target.dataset.lighting=period;
        var timeLabel=period==="auto"?(frame.clock||Lighting.clock(frame.time)).text:"";
        var weather=frame.weather;
        var weatherLabel=weather&&(weather.hailWarning||Math.max(weather.rain,weather.snow,weather.heat||0,weather.aurora||0,weather.hail||0,
          weather.windstorm?.dust||0,weather.volcanicAsh?.local||0,weather.lightning?.cloud||0)>.055)?weather.label:"";
        if(weatherLabel&&weather.hail>.14&&!weather.exposure)weatherLabel+=" · 有遮挡";
        if(weatherLabel&&weather.heat>.55&&weather.heat>Math.max(weather.rain,weather.snow)&&weather.heatFeel)
          weatherLabel+=" · "+weather.heatFeel;
        var label=[timeLabel,weatherLabel].filter(Boolean).join(" · ")||"Petty Theft Auto";
        if(clockLabel&&clockLabel.textContent!==label)text(clockLabel,label);
        target.dataset.peopleMeshes=String(originalRenderer.people?.()||0);
        target.dataset.view="original";
    }
    return {draw:draw,prepareOriginal:prepareOriginal,portrait:function(){return originalRenderer?.portrait()||"loading";},dispose:function(){
      if(originalRenderer)originalRenderer.dispose();
      if(signs)gl.deleteTexture(signs);
    }};
  }
  function listen(target,type,fn){target.addEventListener(type,fn,{signal:controller.signal});}
  function text(node,value){if(node){var next=String(value??"");if(node.textContent!==next)node.textContent=next;}}
  function clearInput(){
    if((courtHeld||lastFrame?.eastCourt?.kind==="throw")&&worker)worker.postMessage({type:"east-court",kind:"cancel"});
    courtHeld=null;
    if(golfChargeHeld&&worker)worker.postMessage({type:"golf",action:"cancel-power"});
    golfChargeHeld=false;keys=Object.create(null);pressedFlags=0;look.x=0;look.y=0;
    miningPointer=false;miningTap=false;
  }
  function save(){try{localStorage.setItem(SETTINGS_KEY,JSON.stringify({detailed:detailed,hud:hudVisible,sensitivity:sensitivity,volume:soundVolume,muted:soundMuted,lighting:lighting,weather:weather,perspective:perspective}));}catch(ignore){}}
  function syncSound(){if(ui.sound){text(ui.sound,audio&&audio.available?(soundMuted?"声音：静音 (O)":soundBlocked?"声音：点按重试":"声音：开启 (O)"):"声音不可用");ui.sound.disabled=!audio||!audio.available;ui.sound.setAttribute("aria-pressed",String(!soundMuted));}if(ui.volume){ui.volume.value=String(Math.round(soundVolume*100));ui.volume.disabled=!audio||!audio.available;}if(stage)stage.dataset.sound=!audio||!audio.available?"unavailable":soundMuted?"muted":soundBlocked?"blocked":active&&!paused?"active":"waiting";}
  function startSound(){if(!audio||soundMuted)return;var current=ticket;audio.start().then(function(ok){if(current!==ticket||!root)return;soundBlocked=!ok;syncSound();});}
  function toggleSound(){if(soundBlocked&&!soundMuted&&active&&!paused){startSound();return;}soundMuted=!soundMuted;if(audio)audio.setMuted(soundMuted);phone?.syncAudio?.();if(!soundMuted&&active&&!paused)startSound();syncSound();save();}
  function refreshRadar(){
    // On the hidden auto-start path the first Worker frame arrived while
    // the HUD still had zero layout. Redraw as soon as the real map is visible.
    if(hudVisible&&maps&&lastFrame?.player&&active&&!paused&&!duelActive)
      maps.mini.draw(lastFrame.player,mapMarker());
  }
  function syncHud(){root.dataset.hud=String(hudVisible);refreshRadar();var button=root.querySelector("[data-cs-hud-toggle]");text(button,hudVisible?"隐藏信息 (H)":"显示信息 (H)");button.setAttribute("aria-pressed",String(hudVisible));}
  function showOverlay(title,message,visible) {
    text(ui.title,title);text(ui.message,message);ui.overlay.hidden=!visible;
    ui.pause.disabled=!ready;
    if(visible){ui.start.disabled=!ready;text(ui.start,active?"继续探索":"进入城市");}
  }
  function showPauseOverlay(){
    showOverlay(duelActive?"对决已暂停":"停在这一刻",
      duelActive?"继续后从当前回合接着打。":"城市探索已暂停。继续后从当前位置出发。",true);
    if(duelActive)text(ui.start,"继续对决");
    text(ui.pause,duelActive?"继续对决 (P)":"继续探索 (P)");
  }
  function drawSnowCard(snow){
    if(!ui.snow)return;
    var available=active&&!paused&&!duelActive&&!photoView&&!vehicle&&!golf?.locked&&
      Boolean(snow&&(snow.canPack||snow.held||snow.packing||snow.joined));
    ui.snow.hidden=!available;
    ui.snowAim.hidden=!available||!snow.canThrow;
    if(!available)return;
    ui.snowPack.disabled=!snow.canPack;
    ui.snowThrow.disabled=!snow.canThrow;
    if(ui.snowStatus.textContent!==snow.status)text(ui.snowStatus,snow.status||"");
  }
  function snowAction(action){
    var snow=lastFrame?.snow;
    if(!active||paused||duelActive||photoView||vehicle||golf?.locked||
      (action==="pack"?!snow?.canPack:!snow?.canThrow))return false;
    worker.postMessage({type:"snow-action",action:action});
    canvas.focus();
    return true;
  }
  function nightAction(key){
    const cue=lastFrame?.nightStreet;
    if(!cue||!ready||!active||paused||modal||photoView||duelActive||tsunamiFeedOpen||vehicle||
      (key==="wait"?cue.wait==null:key==="E"?!cue.e:!cue.f))return;
    if(key==="wait"){
      lighting="auto";syncLighting();save();
    }
    worker.postMessage({type:"night-street",key,at:cue.at,serial:cue.serial});
    canvas.focus({preventScroll:true});
    requestFrame(0);
  }
  function fishingAction(key){
    const cue=lastFrame?.fishing;
    if(!cue||!ready||!active||paused||modal||photoView||duelActive||tsunamiFeedOpen||vehicle||
      lastFrame.interaction?.dialogue||(key==="E"?!cue.e:!cue.f))return;
    worker.postMessage({type:"toxic-fishing",key,at:cue.at,serial:cue.serial});
    canvas.focus({preventScroll:true});
    requestFrame(0);
  }
  function martAction(key){
    const cue=lastFrame?.mart;
    if(!cue||!ready||!active||paused||modal||photoView||duelActive||tsunamiFeedOpen||vehicle||
      lastFrame.interaction?.dialogue||(key==="E"?!cue.e:!cue.f))return;
    worker.postMessage({type:"longlight-mart",key,at:cue.at,serial:cue.serial});
    canvas.focus({preventScroll:true});
    requestFrame(0);
  }
  function scaleAction(key){
    const q=lastFrame?.marketScale;
    if(!q||!ready||!active||paused||modal||photoView||duelActive||tsunamiFeedOpen||vehicle||
       !(key==="E"?q.e:key==="F"?q.f:false))return false;
    worker.postMessage({type:"street-scale",key,serial:q.serial});
    canvas.focus({preventScroll:true});
    requestFrame(0);
    return true;
  }
  function barberAction(key){
    const cue=lastFrame?.barber;
    if(!cue||!ready||!active||paused||modal||photoView||duelActive||tsunamiFeedOpen||vehicle||lastFrame.interaction?.dialogue||lastFrame.marketScale||lastFrame.nightStreet||lastFrame.fishing||lastFrame.mart||
      (key==="photo"?!cue.photo:key==="E"?!cue.e:!cue.f))return;
    worker.postMessage({type:"shiqu-barber",key,at:cue.at,serial:cue.serial});
    canvas.focus({preventScroll:true});
    requestFrame(0);
  }
  function quayAction(key){
    const q=lastFrame?.quayGame;
    if(!q?.at||!q[key.toLowerCase()]||!ready||!active||paused||modal||photoView||
      duelActive||tsunamiFeedOpen||vehicle||lastFrame.interaction?.dialogue)return;
    if(!q.active||key==="F"||q.phase==="done")clearInput();
    worker.postMessage({type:"quay-game",key,at:q.at,serial:q.serial});
    canvas.focus({preventScroll:true});requestFrame(0);
  }
  function portRepairAction(key){
    const q=lastFrame?.portRepair;
    if(!q||!ready||!active||paused||modal||photoView||duelActive||tsunamiFeedOpen||vehicle||
       lastFrame.interaction?.dialogue||!(key==="E"?q.e:key==="F"?q.f:false))return;
    worker.postMessage({type:"port-repair",key,at:q.at,serial:q.serial});
    canvas.focus({preventScroll:true});requestFrame(0);
  }
  function cartAction(key){
    const cue=lastFrame?.cartRace;
    if(!cue||!ready||!active||paused||modal||photoView||duelActive||tsunamiFeedOpen||lastFrame?.interaction?.dialogue||lastFrame?.portRepair?.at||lastFrame?.barber||lastFrame?.marketScale||lastFrame?.nightStreet||lastFrame?.fishing||lastFrame?.mart||
      vehicle&&vehicle.kind!=="trolley-race"||(key==="E"?!cue.e:!cue.f))return;
    worker.postMessage({type:"qing-cart",key,serial:cue.serial});
    canvas.focus({preventScroll:true});
    requestFrame(0);
  }
  function sailLightAction(key){
    const q=lastFrame?.sailLight;
    if(!q||!ready||!active||paused||modal||photoView||duelActive||tsunamiFeedOpen||vehicle||
       lastFrame.interaction?.dialogue||!(key==="E"?q.e:key==="F"?q.f:false))return;
    worker.postMessage({type:"sail-light",id:q.id,key,at:q.at,serial:q.serial});
    canvas.focus({preventScroll:true});requestFrame(0);
  }
  function vendingAction(key){
    const q=lastFrame?.vending;
    if(!q||!ready||!active||paused||modal||photoView||duelActive||tsunamiFeedOpen||vehicle||
      lastFrame.interaction?.dialogue||lastFrame.nightStreet||lastFrame.mart||lastFrame.fishing||
      lastFrame.marketScale||lastFrame.barber||lastFrame.portRepair||lastFrame.cartRace||lastFrame.sailLight||lastFrame.eastCourt?.command||golf?.near||golf?.locked||
      !(key==="E"?q.e:key==="F"?q.f:false))return;
    worker.postMessage({type:"flower-vending",key,at:q.at,serial:q.serial});
    canvas.focus({preventScroll:true});requestFrame(0);
  }
  function driftTableAction(key){
    const q=lastFrame?.driftTable;
    if(!q||!ready||!active||paused||modal||photoView||duelActive||tsunamiFeedOpen||vehicle||
       lastFrame.interaction?.dialogue||!(key==="E"?q.e:key==="F"?q.f:false))return;
    worker.postMessage({type:"drift-table",id:q.id,key,at:q.at,serial:q.serial});
    canvas.focus({preventScroll:true});requestFrame(0);
  }
  function moonAction(key){
    const q=lastFrame?.moonCaddie;
    if(!q||!ready||!active||paused||modal||photoView||duelActive||tsunamiFeedOpen||vehicle||golf?.near||golf?.locked||
      lastFrame.interaction?.dialogue||lastFrame.nightStreet||lastFrame.mart||lastFrame.fishing||
      lastFrame.marketScale||lastFrame.barber||lastFrame.portRepair||lastFrame.cartRace||lastFrame.sailLight||
      lastFrame.vending||lastFrame.driftTable||lastFrame.eastCourt?.command||!(key==="E"?q.e:key==="F"?q.f:false))return;
    worker.postMessage({type:"shallow-moon",key,at:q.at,serial:q.serial});
    canvas.focus({preventScroll:true});requestFrame(0);
  }
  function shiftPhotoAction(key){
    const q=lastFrame?.shiftPhoto;
    if(!q||!ready||!active||paused||modal||photoView||duelActive||tsunamiFeedOpen||vehicle||
       lastFrame.interaction?.dialogue||!(key==="E"?q.e:key==="F"?q.f:false))return;
    if(key==="E"&&q.cameraRequired){shiftLens=true;syncPerspective();canvas.focus({preventScroll:true});requestFrame(0);return;}
    worker.postMessage({type:"shift-photo",id:q.id,at:q.at,serial:q.serial,key});
    canvas.focus({preventScroll:true});requestFrame(0);
  }
  function paperAction(key){
    const q=lastFrame?.paperDragon;
    if(!q||!ready||!active||paused||modal||photoView||duelActive||tsunamiFeedOpen||vehicle||golf?.near||golf?.locked||
      lastFrame.interaction?.dialogue||lastFrame.nightStreet||lastFrame.mart||lastFrame.fishing||lastFrame.marketScale||
      lastFrame.barber||lastFrame.portRepair||lastFrame.cartRace||lastFrame.sailLight||lastFrame.vending||
      lastFrame.driftTable||lastFrame.moonCaddie||lastFrame.shiftPhoto?.at||lastFrame.eastCourt?.command||!(key==="E"?q.e:key==="F"?q.f:false))return;
    worker.postMessage({type:"paper-dragon",key,at:q.at,serial:q.serial});
    canvas.focus({preventScroll:true});requestFrame(0);
  }
  function shiftParkingAction(key){
    const q=lastFrame?.shiftParking;
    if(!q||!ready||!active||paused||modal||photoView||duelActive||tsunamiFeedOpen||vehicle||golf?.near||golf?.locked||
      lastFrame.interaction?.dialogue||lastFrame.paperDragon?.at||lastFrame.eastCourt?.command||
      !(key==="E"?q.e:key==="F"?q.f:false))return;
    worker.postMessage({type:"shift-parking",id:q.id,at:q.at,serial:q.serial,key});
    canvas.focus({preventScroll:true});requestFrame(0);
  }
  function signMixupAction(key){
    const q=lastFrame?.signMixup;
    if(!q||!ready||!active||paused||modal||photoView||duelActive||tsunamiFeedOpen||vehicle||golf?.near||golf?.locked||
      lastFrame.interaction?.dialogue||lastFrame.nightStreet||lastFrame.mart||lastFrame.fishing||lastFrame.marketScale||
      lastFrame.barber||lastFrame.portRepair||lastFrame.cartRace||lastFrame.sailLight||lastFrame.vending||
      lastFrame.driftTable||lastFrame.moonCaddie||lastFrame.shiftPhoto?.at||lastFrame.paperDragon?.at||lastFrame.eastCourt?.command||lastFrame.shiftParking?.at||
      !(key==="E"?q.e:key==="F"?q.f:false))return;
    worker.postMessage({type:"sign-mixup",key,at:q.at,serial:q.serial});
    canvas.focus({preventScroll:true});requestFrame(0);
  }
  function parkGymCue(){
    const f=lastFrame;
    if(!f?.parkGym||f.interaction?.dialogue||f.nightStreet||f.mart||f.fishing||f.marketScale||
      f.barber||f.portRepair||f.cartRace||f.sailLight||f.vending||f.driftTable||f.moonCaddie||
      f.shiftPhoto?.at||f.paperDragon?.at||f.eastCourt?.command||f.shiftParking?.at||f.signMixup?.at||golf?.near||golf?.locked)return null;
    // Leave an older recognised door, resident, or vehicle interaction
    // in charge of E. An already-worn pad remains removable with its own F.
    if(f.interaction?.nearby||f.vehicleNearby){
      return f.parkGym.coat&&f.parkGym.f?{...f.parkGym,e:""}:null;
    }
    return f.parkGym;
  }
  function parkGymAction(key){
    const q=parkGymCue();
    if(!q||!ready||!active||paused||modal||photoView||duelActive||tsunamiFeedOpen||vehicle||!(key==="E"?q.e:key==="F"?q.f:false))return;
    worker.postMessage({type:"park-gym",key,at:q.at,serial:q.serial});
    canvas.focus({preventScroll:true});requestFrame(0);
  }
  function setupStreetPulse(){
    var card=document.createElement("aside");card.className="cs-streetpulse";card.hidden=true;card.setAttribute("aria-label","城市动静");
    var badge=document.createElement("header");badge.className="cs-streetpulse__badge";
    var name=document.createElement("strong"),rank=document.createElement("span");
    rank.className="cs-streetpulse__rank";rank.setAttribute("role","status");
    badge.append(name,rank);
    var hint=document.createElement("p"),actions=document.createElement("div");
    actions.className="cs-streetpulse__actions";
    var verbs={};
    for(var code of ["help","mischief","hunt","leave"]){
      let verb=code;
      var button=document.createElement("button");button.type="button";button.dataset.csStreetAction=verb;button.hidden=true;
      var key=Object.keys(STREET_KEYS).find(code=>STREET_KEYS[code]===verb)?.slice(3);
      if(key)button.setAttribute("aria-keyshortcuts",key);
      listen(button,"click",function(){submitStreetAction(verb);});actions.append(button);verbs[verb]=button;
    }
    card.append(badge,hint,actions);stage.append(card);ui.streetPulse={card,name,rank,hint,verbs};
  }
  function drawStreetPulse(now){
    const street=lastFrame?.nightStreet;
    const enabled=active&&!paused&&!duelActive&&!photoView&&!tsunamiFeedOpen&&!modal;
    if(street&&!ui.neon)ui.neon=window.CityShuttleNightCard?.mount({stage,listen,act:nightAction});
    const major=now?.active||now?.wanted;
    const nightVisible=ui.neon?.update(lastFrame,enabled&&(!major||!!street?.at||street?.wait!=null),touch?.enabled());
    if(lastFrame?.fishing&&!ui.fishing)ui.fishing=window.CityShuttleToxicFishingCard?.mount({stage,listen,act:fishingAction});
    const fishVisible=ui.fishing?.update(lastFrame,enabled&&!lastFrame?.vehicle,touch?.enabled());
    if(lastFrame?.mart&&!ui.mart)ui.mart=window.CityShuttleLonglightMartCard?.mount({stage,listen,act:martAction});
    const martVisible=ui.mart?.update(lastFrame,enabled&&!lastFrame?.vehicle,touch?.enabled());
    const scale=lastFrame?.marketScale;
    if(scale&&!ui.scale)ui.scale=window.CityShuttleMarketScale?.mount({stage,listen,act:scaleAction});
    const scaleVisible=ui.scale?.update(scale,enabled&&!vehicle&&!nightVisible&&!fishVisible&&!martVisible,touch?.enabled());
    if(lastFrame?.barber&&!ui.barber)ui.barber=window.CityShuttleBarberCard?.mount({stage,listen,act:barberAction});
    const barberVisible=ui.barber?.update(lastFrame,enabled&&!vehicle&&!nightVisible&&!fishVisible&&!martVisible&&!scaleVisible&&!lastFrame?.interaction?.dialogue,touch?.enabled());
    const repair=lastFrame?.portRepair;
    if(repair&&!ui.portRepair)ui.portRepair=window.CityShuttlePortRepair?.mount({stage,listen,act:portRepairAction});
    const portVisible=ui.portRepair?.update(repair,enabled&&!vehicle&&!nightVisible&&!fishVisible&&!martVisible&&!scaleVisible&&!barberVisible&&!lastFrame?.interaction?.dialogue,touch?.enabled());
    if(lastFrame?.cartRace&&!ui.cart)ui.cart=window.CityShuttleCartCard?.mount({stage,listen,act:cartAction});
    const cartVisible=ui.cart?.update(lastFrame?.cartRace,enabled&&(!vehicle||vehicle.kind==="trolley-race")&&
      !nightVisible&&!fishVisible&&!martVisible&&!scaleVisible&&!barberVisible&&!portVisible&&!lastFrame?.interaction?.dialogue,touch?.enabled());
    const sail=lastFrame?.sailLight;
    if(sail&&!ui.sailLight)ui.sailLight=window.CityShuttleSailLight?.mount({stage,listen,act:sailLightAction});
    const sailVisible=ui.sailLight?.update(sail,enabled&&!vehicle&&!nightVisible&&!fishVisible&&!martVisible&&!scaleVisible&&!barberVisible&&!portVisible&&!cartVisible&&!lastFrame?.interaction?.dialogue,touch?.enabled());
    const vending=lastFrame?.vending;
    if(vending&&!ui.vending)ui.vending=window.CityShuttleVendingCard?.mount({stage,listen,act:vendingAction});
    const vendingVisible=ui.vending?.update(vending,enabled&&!vehicle&&!nightVisible&&!fishVisible&&!martVisible&&!scaleVisible&&!barberVisible&&!portVisible&&!cartVisible&&!sailVisible&&
      !lastFrame?.eastCourt?.command&&!lastFrame?.interaction?.dialogue&&!golf?.near&&!golf?.locked,touch?.enabled());
    const drift=lastFrame?.driftTable;
    if(drift&&!ui.driftTable)ui.driftTable=window.CityShuttleDriftTable?.mount({stage,listen,act:driftTableAction});
    const driftVisible=ui.driftTable?.update(drift,enabled&&!vehicle&&!nightVisible&&!fishVisible&&!martVisible&&!scaleVisible&&!barberVisible&&!portVisible&&!cartVisible&&!sailVisible&&!vendingVisible&&!lastFrame?.interaction?.dialogue,touch?.enabled());
    const moon=lastFrame?.moonCaddie;
    if(moon&&!ui.moonCaddie)ui.moonCaddie=window.CityShuttleMoonCard?.mount({stage,listen,act:moonAction});
    const moonVisible=ui.moonCaddie?.update(moon,enabled&&!vehicle&&!nightVisible&&!fishVisible&&!martVisible&&!scaleVisible&&
      !barberVisible&&!portVisible&&!cartVisible&&!sailVisible&&!vendingVisible&&!driftVisible&&!lastFrame?.interaction?.dialogue&&
      !lastFrame?.eastCourt?.command&&!golf?.near&&!golf?.locked,touch?.enabled());
    const shift=lastFrame?.shiftPhoto;
    if(shift&&!ui.shiftPhoto)ui.shiftPhoto=window.CityShuttleShiftPhotoCard?.mount({stage,listen,act:shiftPhotoAction});
    const shiftVisible=ui.shiftPhoto?.update(shift,enabled&&!vehicle&&!nightVisible&&!fishVisible&&!martVisible&&!scaleVisible&&!barberVisible&&!portVisible&&!cartVisible&&!sailVisible&&!vendingVisible&&!driftVisible&&!moonVisible&&!lastFrame?.interaction?.dialogue,touch?.enabled());
    const paper=lastFrame?.paperDragon;
    if(paper&&!ui.paperDragon)ui.paperDragon=window.CityShuttlePaperCard?.mount({stage,listen,act:paperAction});
    const paperVisible=ui.paperDragon?.update(paper,enabled&&!vehicle&&!nightVisible&&!fishVisible&&!martVisible&&!scaleVisible&&
      !barberVisible&&!portVisible&&!cartVisible&&!sailVisible&&!vendingVisible&&!driftVisible&&!moonVisible&&
      !shiftVisible&&!lastFrame?.interaction?.dialogue&&!lastFrame?.eastCourt?.command&&!golf?.near&&!golf?.locked,touch?.enabled());
    const parking=lastFrame?.shiftParking;
    if(parking&&!ui.shiftParking)ui.shiftParking=window.CityShuttleShiftParkingCard?.mount({stage,listen,act:shiftParkingAction});
    const parkingVisible=ui.shiftParking?.update(parking,enabled&&!vehicle&&!nightVisible&&!fishVisible&&!martVisible&&!scaleVisible&&
      !barberVisible&&!portVisible&&!cartVisible&&!sailVisible&&!vendingVisible&&!driftVisible&&!moonVisible&&!shiftVisible&&!paperVisible&&
      !lastFrame?.interaction?.dialogue&&!lastFrame?.eastCourt?.command&&!golf?.near&&!golf?.locked,touch?.enabled());
    const signMixup=lastFrame?.signMixup;
    if(signMixup&&!ui.signMixup)ui.signMixup=window.CityShuttleSignMixupCard?.mount({stage,listen,act:signMixupAction});
    const signVisible=ui.signMixup?.update(signMixup,enabled&&!vehicle&&!nightVisible&&!fishVisible&&!martVisible&&!scaleVisible&&!parkingVisible&&!parking?.at&&
      !barberVisible&&!portVisible&&!cartVisible&&!sailVisible&&!vendingVisible&&!driftVisible&&!moonVisible&&!shiftVisible&&!paperVisible&&
      !lastFrame?.interaction?.dialogue&&!lastFrame?.eastCourt?.command&&!golf?.near&&!golf?.locked,touch?.enabled());
    const quay=lastFrame?.quayGame;
    if(quay&&!ui.quay)ui.quay=window.CityShuttleQuayGame?.mount({stage,listen,act:quayAction});
    const quayVisible=ui.quay?.update(quay,enabled&&!vehicle&&!lastFrame?.interaction?.dialogue&&
      !portVisible&&!shiftVisible&&!parkingVisible&&!nightVisible&&(!major||!!quay?.at),touch?.enabled());
    const gym=parkGymCue();
    if(gym&&!ui.parkGym)ui.parkGym=window.CityShuttleParkGym?.mount({stage,listen,act:parkGymAction});
    const gymVisible=ui.parkGym?.update(gym,enabled&&!vehicle&&!shiftVisible&&!signVisible&&!parkingVisible,
      touch?.enabled(),lastFrame?.player);
    var view=ui.streetPulse;if(!view)return;
    // The court and street activity share the one top-centre notice slot.
    // Keep the street event alive; lend the slot only while a shot is active.
    const round=lastFrame?.eastCourt;
    var hidden=quayVisible||nightVisible||fishVisible||martVisible||scaleVisible||barberVisible||portVisible||cartVisible||sailVisible||vendingVisible||driftVisible||moonVisible||shiftVisible||paperVisible||parkingVisible||signVisible||gymVisible||!now||!active||paused||duelActive||photoView||tsunamiFeedOpen||!!modal||
      round?.kind==="throw"||round?.kind==="flight";
    view.card.hidden=hidden;if(hidden)return;
    var quiet=!now.active&&!now.wanted;
    if(view.card.dataset.quiet!==String(quiet))view.card.dataset.quiet=String(quiet);
    var wanted=Math.min(6,Math.max(0,Math.trunc(now.wanted)||0));
    var ranks=wanted?"通缉 "+wanted+" / 6":"未被通缉";
    var title=now.active?.title||now.title||"街头实况";
    if(view.name.textContent!==title)text(view.name,title);
    if(view.rank.textContent!==ranks)text(view.rank,ranks);
    if(view.hint.textContent!==(now.hint||""))text(view.hint,now.hint||"");
    for(const [code,button] of Object.entries(view.verbs)){
      const label=streetLabel(now,code);
      button.hidden=!label;
      button.disabled=code==="help"&&now.canHelp===false;
      var key=button.getAttribute("aria-keyshortcuts");
      var caption=label&&key&&!touch?.enabled()?label+" ("+key+")":label;
      if(caption&&button.textContent!==caption)text(button,caption);
    }
  }
  function streetLabel(now,code){
    if(!now||now.blocked)return "";
    if(code==="help")return now.actionLabel||"";
    if(code==="mischief")return now.mischiefLabel||"";
    if(code==="hunt")return now.huntLabel??(now.active?"":"找热闹");
    if(code==="leave")return now.leaveLabel??(now.active?"先离开":"");
    return "";
  }
  function submitStreetAction(code){
    if(!ready||!active||paused||modal||duelActive||photoView||tsunamiFeedOpen||!streetLabel(lastFrame?.sandbox,code)||code==="help"&&lastFrame.sandbox.canHelp===false)return;
    sandboxAction=code;canvas.focus({preventScroll:true});
  }
  function relayArenaWin(frame){
    var duel=frame.duel,receipt=duel?.receipt;
    if(receipt?.action!=="win"||!state)return;
    var rival=duel.rival?.name||"悬台居民";
    phone?.report?.({id:"arena:"+duel.rival?.id,kind:"city",title:"悬台今日首胜："+rival,
      body:receipt.unlock?"本场另有一件失物解锁："+receipt.unlock+"。":"悬台关门后，街坊们还在讨论最后那个翻滚。",
      x:state[0],y:state[1],z:state[2],personal:true,noCapture:true,noShock:true});
  }
  function hud(frame) {
    if(frame.sandbox&&!ui.streetPulse)setupStreetPulse();
    drawStreetPulse(frame.sandbox);
    duelNear=frame.duelNear||null;
    ui.arena?.update(frame,active&&!paused&&!modal&&!photoView&&!tsunamiFeedOpen);
    if(ui.exhibit&&!ui.zine){
      ui.exhibit.hidden=!frame.exhibit;
      if(frame.exhibit&&ui.exhibit.textContent!==frame.exhibit.label)text(ui.exhibit,frame.exhibit.label);
    }
    if(frame.duel){drawDuelHud(frame.duel);return;}
    var player=frame.player;
    var hadRailControls=!!railControls();
    vehicle=frame.vehicle||null;vehicleNearby=frame.vehicleNearby||null;
    if(hadRailControls!==!!railControls())syncFullscreen();
    golf=frame.golf||null;drawGolfCard();
    drawSnowCard(frame.snow);drawMeteorNotice(frame.meteor);drawMining(frame.mining);drawTsunami(frame);drawVolcano(frame.volcano);drawTornado(frame.tornado);drawLightning(frame.lightning);drawSwarm(frame.swarm);drawVilla(frame.villa);
    ui.visitorRecord.hidden=!frame.visitorPlayback;
    if(frame.visitorPlayback&&ui.visitorRecord.textContent!==frame.visitorPlayback.label)
      text(ui.visitorRecord,frame.visitorPlayback.label);
    state=player?[player.x,player.y,player.z,player.yaw,0,0,player.speed,frame.state[7]]:frame.state;
    var district=Core.district(state[0],state[2]);
    text(ui.district,district);text(ui.altitude,["boat","ferry","ferry-drive","water-bus-drive"].includes(vehicle?.kind)?"水面":Math.round(state[1])+" m");
    var speed=Math.abs(vehicle?.speed??state[6]);
    text(ui.speed,vehicle?Math.round(speed*3.6)+" km/h":Math.round(speed)+" m/s");
    var incident=frame.events&&frame.events[0],eventApi=window.CityShuttleEvents;
    var status=player?(player.crouched?"蹲伏":player.mode==="run"?"跑步":player.mode==="walk"?"步行":"自由探索"):"自由飞行";
    if(incident&&eventApi&&incident.phase!=="idle"){
      var nearFire=Math.hypot(state[0]-eventApi.TARGET.x,state[2]-eventApi.TARGET.z)<230;
      var nearResponse=Math.hypot(state[0]-incident.truck.x,state[2]-incident.truck.z)<110;
      if(nearFire||nearResponse)status=eventApi.LABELS[incident.phase]||status;
      canvas.dataset.incident=incident.phase;
    }else delete canvas.dataset.incident;
    var wildlife=window.CityShuttleWildlife;
    var zoo=wildlife&&frame.events?.find(function(event) { return event.id===wildlife.EVENT_ID; });
    if(zoo&&zoo.phase!=="idle"&&Math.hypot(state[0]-zoo.x,state[2]-zoo.z)<125){
      status=wildlife.LABELS[zoo.phase]||status;
      canvas.dataset.zooIncident=zoo.phase;
    }else delete canvas.dataset.zooIncident;
    var golfApi=window.CityShuttleGolf,nearest=null,range=135;
    if(golfApi&&frame.events)for(var activity of frame.events){
      if(activity.kind!=="golf")continue;
      var distance=Math.hypot(state[0]-activity.x,state[2]-activity.z);
      if(activity.ball)distance=Math.min(distance,Math.hypot(state[0]-activity.ball[0],state[2]-activity.ball[2]));
      if(distance<range){range=distance;nearest=activity;}
    }
    if(nearest){
      status=nearest.label+" · "+golfApi.LABELS[nearest.phase];
      canvas.dataset.golfPhase=nearest.phase;
    }else delete canvas.dataset.golfPhase;
    var streetActivity=null,localRange=Infinity;
    for(var event of frame.events||[]){
      if(event.kind!=="street-life")continue;
      var localDistance=Math.hypot(state[0]-event.x,state[2]-event.z);
      var lowView=Number.isFinite(event.y)?Math.abs(state[1]-event.y)<10:state[1]<10;
      if(localDistance<Math.min(localRange,event.range||16)&&lowView){localRange=localDistance;streetActivity=event;}
    }
    if(streetActivity){status=streetActivity.label;canvas.dataset.streetLife=streetActivity.phase;}
    else delete canvas.dataset.streetLife;
    if(frame.ferryStatus)status=[frame.ferryStatus.label,frame.ferryStatus.detail].filter(Boolean).join(" · ");
    if(frame.busStatus)status=[frame.busStatus.label,frame.busStatus.detail].filter(Boolean).join(" · ");
    if(frame.railStatus)status=[frame.railStatus.label,frame.railStatus.detail].filter(Boolean).join(" · ");
    if(frame.planeStatus)status=[frame.planeStatus.label,frame.planeStatus.detail].filter(Boolean).join(" · ");
    if(vehicle){
      var location=vehicle.stationName||(vehicle.nextStation?"下一站 "+vehicle.nextStation:"");
      if(!vehicle.stationName&&location&&Number.isFinite(vehicle.distanceToNext))location+=" · "+Math.round(vehicle.distanceToNext)+" m";
      status=[vehicle.label,vehicle.detail||location,vehicle.notice||(vehicle.blocked?"前方受阻":"")].filter(Boolean).join(" · ");
      if(vehicle.kind==="ferry"){
        var departure=vehicle.phase==="docked"&&Number.isFinite(vehicle.secondsToDeparture)?"约 "+Math.ceil(vehicle.secondsToDeparture)+" 秒后开船":"";
        status=[vehicle.label,location,vehicle.notice||vehicle.detail,departure].filter(Boolean).join(" · ");
      }
      if(["bus-ride","ferry-drive","water-bus-drive"].includes(vehicle.kind))status=[vehicle.label,location,vehicle.notice||vehicle.detail].filter(Boolean).join(" · ");
      if(vehicle.kind==="helicopter"&&["flight","hover"].includes(vehicle.phase)){
        var landing=vehicle.nextStation?vehicle.nextStation+" "+Math.round(vehicle.distanceToNext)+" m":"";
        status=[vehicle.label,vehicle.notice||vehicle.detail,landing].filter(Boolean).join(" · ");
      }
      if(vehicle.kind==="train-ride"){
        var railDeparture=vehicle.phase==="seated"&&Number.isFinite(vehicle.secondsToDeparture)?
          Math.ceil(vehicle.secondsToDeparture)+" 秒后发车":"";
        status=[vehicle.label,location,vehicle.notice||vehicle.detail,railDeparture].filter(Boolean).join(" · ");
      }
      if(vehicleFeedback&&frame.time<vehicleFeedback.until)status=vehicleFeedback.text;
      canvas.dataset.vehicle=vehicle.id;canvas.dataset.vehicleKind=vehicle.kind;
    }else {delete canvas.dataset.vehicle;delete canvas.dataset.vehicleKind;vehicleFeedback=null;}
    var hints={cycle:"W 踏车 · A/D 转向 · S/空格刹车 · Shift 慢骑 · E 停车下车",
      plane:"W/S 油门 · A/D 转向 · R 抬升 · C 进近 · 空格制动 · E 下机",
      helicopter:"W/S 前后 · A/D 转向 · R/C 升降 · 空格悬停 · Q 进近 · E 下机",
      train:"W 加速 · S/空格制动 · Q 车门 · R 终点换端 · E 下车",
      boat:"W/S 前进倒车 · A/D 转向 · 空格减速 · E 靠岸下船",
      "ferry-drive":"W/S 推进 · A/D 转舵 · 空格减速 · Q 收跳板／靠岸 · E 交班",
      "water-bus-drive":"W/S 推进·倒车 · A/D 转舵 · 空格减速 · Q 收登船桥／靠泊 · E 交班",
      "bus-ride":"鼠标/方向键 看四周 · V 切换视角 · E 到站下车",
      "bus-drive":"W/S 前进倒车 · A/D 转向 · 空格制动 · Q 进站/关门 · R 出站辅助 · E 交班",
      "train-ride":"鼠标/方向键 看四周 · V 切换车厢视角 · E 到站下车",
      "plane-ride":"鼠标/方向键 看四周 · V 切换客舱视角 · E 到达后下机",
      ferry:"鼠标/方向键 看四周 · V 切换视角 · E 跳板放稳后下船"};
    var carryingBundle=player?.carry==="banyan-bundle",carryingComb=player?.carry==="shikan-honey-frame";
    var carryingPail=player?.carry==="flower-goose-crossing-bucket";
    var walkHint=carryingPail?"W A S D 提桶走 · V 换视角 · E 互动":player?.carry==="icey-stone-pot-fish-tray"?"W A S D 双手端锅 · V 换视角 · E 交餐":
      carryingBundle||carryingComb?"W A S D 搬运行走 · C 蹲伏 · E 互动":"W A S D 行走 · Shift 快跑 · C 蹲伏 · 空格翻越 · E 互动";
    text(ui.controlsHint,vehicle?.riverClerk?"E 交回程联 · 稍候自动回城":golf?.locked?"V 切换视角 · P 暂停":vehicle?hints[vehicle.kind]||"W/S 前进倒车 · A/D 转向 · 空格制动 · E 下车":
      walkHint+(duelNear?" · T 对决「"+duelNear.name+"」":""));
    if(carryingBundle)status="抱着纸板 · 沿背街去收集棚";
    if(carryingPail)status="提着空饲料桶 · J 查看鹅群任务";
    if(carryingComb)status="托着巢脾 · 沿石径回农舍";
    if(!vehicle&&frame.time<duelFeedbackUntil)status="对方暂时走开了。靠近后可以再打个招呼。";
    if(player?.mode==="vault")status="翻越低障碍";
    else if(player?.mode==="climb")status="攀上矮台";
    text(ui.status,golf?.phase?"浅湾高尔夫":player?.headroomBlocked?"上方空间不足 · 保持蹲伏":state[7]>0.5?"贴近建筑 · 请转向":status);
    canvas.dataset.position=state.slice(0,3).map(function(v){return v.toFixed(2);}).join(",");canvas.dataset.engineMs=frame.elapsed.toFixed(2);
    if(player){
      canvas.dataset.cameraPosition=frame.state.slice(0,3).map(function(v){return v.toFixed(2);}).join(",");
      canvas.dataset.character=player.showBody?"visible":"hidden";
      canvas.dataset.movement=player.mode;
    }
    if(player&&!vehicle)canvas.dataset.posture=player.crouched?"crouching":"standing";
    else delete canvas.dataset.posture;
    if(active&&!paused&&(!document.hasFocus||document.hasFocus())){var now=performance.now();if(!fpsStarted)fpsStarted=now;fpsFrames++;if(now-fpsStarted>=650){var fps=Math.round(fpsFrames*1000/(now-fpsStarted));text(root.querySelector("[data-cs-fps]"),fps+" FPS");canvas.dataset.fps=String(fps);fpsStarted=now;fpsFrames=0;}}
    else {fpsStarted=0;fpsFrames=0;text(root.querySelector("[data-cs-fps]"),"— FPS");delete canvas.dataset.fps;}
    stage.dataset.engine="rust-wasm";
    if(frame.life){stage.dataset.people=String(frame.life.people);stage.dataset.vehicles=String(frame.life.vehicles);canvas.dataset.worldTime=frame.time.toFixed(2);}
    if(frame.interaction)syncInteraction(frame.interaction);
    if(player&&maps){
      maps.atlas?.update(frame);
      maps.miniCanvas.hidden=false;
      if(hudVisible)maps.mini.draw(player,mapMarker());
    }
  }
  function mapMarker(){
    var task=interaction?.task;
    const tracked=task?.status==="active"||task?.id===interaction?.trackedTaskId?task?.target:null;
    return waypoint||golf?.marker||tracked||lastFrame?.nightStreet?.marker||lastFrame?.fishing?.marker||(lastFrame?.mart?.active?lastFrame.mart.marker:null)||lastFrame?.barber?.marker||lastFrame?.portRepair?.marker||lastFrame?.cartRace?.next||lastFrame?.sailLight?.marker||lastFrame?.vending?.marker||lastFrame?.driftTable?.marker||lastFrame?.moonCaddie?.marker||lastFrame?.shiftPhoto?.marker||lastFrame?.paperDragon?.marker||lastFrame?.shiftParking?.target||(!lastFrame?.shiftParking?.at?lastFrame?.signMixup?.marker:null)||parkGymCue()?.target;
  }
  function showPanel(panel){
    if(modal||photoView||!panel||!ready)return false;
    modal=panel;
    resumeAfterModal=active&&!paused;
    if(resumeAfterModal){pause(true);ui.overlay.hidden=true;}
    if(ui.zine)ui.zine.show(panel);else panel.showModal();
    return true;
  }
  function afterPanelClose(panel){
    if(panel!==modal)return;
    modal=null;
    ui.zine?.closed(panel);
    if(resumeAfterModal)pause(false);
    resumeAfterModal=false;
  }
  function setTsunamiRoute(index){
    var route=lastFrame?.tsunami?.routes[index];
    if(route){setWaypoint(route.target);canvas.focus();}
  }
  function feedAction(action){
    if(!tsunamiFeedOpen)return;
    worker?.postMessage({type:"tsunami-feed",action:action});
  }
  function setupTsunami(){
    ui.tsunami=root.querySelector("[data-cs-tsunami]");
    ui.tsunamiTitle=root.querySelector("[data-cs-tsunami-title]");
    ui.tsunamiTime=root.querySelector("[data-cs-tsunami-time]");
    ui.tsunamiStatus=root.querySelector("[data-cs-tsunami-status]");
    ui.tsunamiRoutes=Array.from(root.querySelectorAll("[data-cs-tsunami-route]"));
    ui.tsunamiFeed=root.querySelector("[data-cs-tsunami-feed]");
    ui.tsunamiArrows=ui.tsunamiFeed.querySelectorAll("[data-cs-tsunami-control]:not([data-cs-tsunami-control=close])");
    ui.tsunamiChannel=root.querySelector("[data-cs-tsunami-channel]");
    ui.tsunamiClock=root.querySelector("[data-cs-tsunami-feed-clock]");
    ui.villaFlight=ui.tsunamiFeed.querySelector("[data-cs-villa-flight]");
    ui.villaGuide=ui.villaFlight?.querySelector("[data-cs-villa-guidance]");
    ui.villaLock=ui.villaFlight?.querySelector("[data-cs-villa-lock]");
    ui.tsunamiBlackout=root.querySelector("[data-cs-tsunami-blackout]");
    ui.tsunamiRoutes.forEach(function(button,i){
      listen(button,"click",function(){setTsunamiRoute(i);});
    });
    root.querySelectorAll("[data-cs-tsunami-control]").forEach(function(button){
      listen(button,"click",function(){feedAction(button.dataset.csTsunamiControl);});
    });
  }
  function drawTsunami(frame){
    if(!ui.tsunami)return;
    var alert=frame.tsunami,feed=frame.tsunamiFeed,wasWatching=tsunamiFeedOpen;
    tsunamiFeedOpen=Boolean(feed);
    ui.tsunamiFeed.hidden=!feed;
    drawVillaFlight(feed?.guidance);
    stage.classList.toggle("cs-tsunami-watching",Boolean(feed));
    if(feed){
      var device=feed.kind==="swarm"?"街面监控":feed.kind==="villa"?"飞行观察":"海岸监控",channel=device+" · "+feed.name;
      if(ui.tsunamiFeed.getAttribute("aria-label")!==device)ui.tsunamiFeed.setAttribute("aria-label",device);
      ui.tsunamiArrows.forEach(function(button){button.hidden=feed.total<2;});
      if(ui.tsunamiChannel.textContent!==channel)text(ui.tsunamiChannel,channel);
      if(ui.tsunamiClock.textContent!==frame.clock?.text)text(ui.tsunamiClock,frame.clock?.text||"");
    }else if(wasWatching&&!modal){canvas.focus();}
    ui.tsunami.hidden=!alert||!active;
    if(!alert)delete canvas.dataset.tsunamiPhase;
    else {
      canvas.dataset.tsunamiPhase=alert.phase;
      ui.tsunami.dataset.phase=alert.phase;
      if(ui.tsunamiTitle.textContent!==alert.label)text(ui.tsunamiTitle,alert.label);
      var seconds=alert.remaining>0?Math.ceil(alert.remaining)+" 秒":"";
      if(ui.tsunamiTime.textContent!==seconds)text(ui.tsunamiTime,seconds);
      var note=alert.phase==="clear"?(alert.arrived&&!alert.recovered?"安全撤离 · 步道重新开放":"步道重新开放"):
        alert.recovered?"已转移至高处，等候警报解除":alert.safe?"已到达 "+alert.safeName:
        alert.remaining>0?"沿步道向内陆快跑":"继续向高处撤离";
      if(ui.tsunamiStatus.textContent!==note)text(ui.tsunamiStatus,note);
      ui.tsunamiRoutes.forEach(function(button,i){
        var label=(i+1)+" · "+alert.routes[i].name;
        button.hidden=Boolean(alert.safe||alert.phase==="clear"||feed);
        if(button.textContent!==label)text(button,label);
      });
    }
    var opacity=alert?.opacity||0;
    ui.tsunamiBlackout.hidden=opacity<=0;
    ui.tsunamiBlackout.style.opacity=String(opacity);
  }
  function setVolcanoRoute(){
    if(lastFrame?.volcano){setWaypoint(lastFrame.volcano.target);canvas.focus();}
  }
  function setupVolcano(){
    ui.volcano=root.querySelector("[data-cs-volcano]");
    ui.volcanoTitle=root.querySelector("[data-cs-volcano-title]");
    ui.volcanoTime=root.querySelector("[data-cs-volcano-time]");
    ui.volcanoNote=root.querySelector("[data-cs-volcano-note]");
    ui.volcanoRestore=root.querySelector("[data-cs-volcano-restore]");
    listen(root.querySelector("[data-cs-volcano-route]"),"click",setVolcanoRoute);
  }
  function drawVolcano(volcano){
    ui.volcano.hidden=!volcano||!active;
    if(volcano){
      ui.volcano.dataset.phase=volcano.phase;
      if(ui.volcanoTitle.textContent!==volcano.label)text(ui.volcanoTitle,volcano.label);
      var time=volcano.remaining>0?Math.ceil(volcano.remaining)+" 秒":"";
      if(ui.volcanoTime.textContent!==time)text(ui.volcanoTime,time);
      if(ui.volcanoNote.textContent!==volcano.note)text(ui.volcanoNote,volcano.note);
    }
    var opacity=volcano?.opacity||0;
    ui.volcanoRestore.hidden=opacity<=0;
    ui.volcanoRestore.style.opacity=String(opacity);
  }
  function markTornadoShelter(){
    if(lastFrame?.tornado){setWaypoint(lastFrame.tornado.target);canvas.focus();}
  }
  function setupTornado(){
    ui.tornado=root.querySelector("[data-cs-tornado]");
    ui.tornadoTitle=root.querySelector("[data-cs-tornado-title]");
    ui.tornadoTime=root.querySelector("[data-cs-tornado-time]");
    ui.tornadoNote=root.querySelector("[data-cs-tornado-note]");
    ui.tornadoRestore=root.querySelector("[data-cs-tornado-restore]");
    listen(root.querySelector("[data-cs-tornado-route]"),"click",markTornadoShelter);
  }
  function drawTornado(storm){
    ui.tornado.hidden=!storm||!active;
    if(storm){
      ui.tornado.dataset.phase=storm.phase;
      if(ui.tornadoTitle.textContent!==storm.label)text(ui.tornadoTitle,storm.label);
      var remaining=storm.remaining>0?Math.ceil(storm.remaining)+" 秒":"";
      if(ui.tornadoTime.textContent!==remaining)text(ui.tornadoTime,remaining);
      if(ui.tornadoNote.textContent!==storm.note)text(ui.tornadoNote,storm.note);
    }
    var opacity=storm?.opacity||0;
    ui.tornadoRestore.hidden=opacity<=0;
    ui.tornadoRestore.style.opacity=String(opacity);
  }
  function markLightningStation(){
    if(lastFrame?.lightning){setWaypoint(lastFrame.lightning.target);canvas.focus();}
  }
  function setupLightning(){
    ui.lightning=root.querySelector("[data-cs-lightning]");
    ui.lightningTitle=root.querySelector("[data-cs-lightning-title]");
    ui.lightningTime=root.querySelector("[data-cs-lightning-time]");
    ui.lightningNote=root.querySelector("[data-cs-lightning-note]");
    listen(root.querySelector("[data-cs-lightning-route]"),"click",markLightningStation);
  }
  function drawLightning(storm){
    ui.lightning.hidden=!storm||!active;
    if(!storm)return;
    ui.lightning.dataset.phase=storm.phase;
    if(ui.lightningTitle.textContent!==storm.label)text(ui.lightningTitle,storm.label);
    var remaining=storm.remaining>0?Math.ceil(storm.remaining)+" 秒":"";
    if(ui.lightningTime.textContent!==remaining)text(ui.lightningTime,remaining);
    if(ui.lightningNote.textContent!==storm.note)text(ui.lightningNote,storm.note);
  }
  function drawMeteorNotice(incident){
    if(!ui.meteorNotice)return;
    var location=incident?.name||"",label=incident?incident.label+" · "+location:"";
    if(incident&&incident.phase!=="restored"&&incident.phase!=="repair"&&incident.heightPeople)
      label+=" · 约 "+incident.heightPeople+" 人高";
    if(incident?.phase==="restored"&&incident.cleared)label+=" · 已回收 "+Math.round(incident.cleared*100)+"%";
    ui.meteorNotice.hidden=!incident||!active;
    if(ui.meteorNotice.textContent!==label)text(ui.meteorNotice,label);
    if(incident)canvas.dataset.meteorPhase=incident.phase;
    else delete canvas.dataset.meteorPhase;
    var opacity=incident?.opacity||0;
    ui.meteorRestore.hidden=opacity<=0;
    ui.meteorRestore.style.opacity=String(opacity);
  }
  function markSwarmShelter(){
    if(lastFrame?.swarm){setWaypoint(lastFrame.swarm.target);canvas.focus();}
  }
  function markVilla(){
    if(lastFrame?.villa){setWaypoint(lastFrame.villa.target);canvas.focus();}
  }
  function setupVilla(){
    ui.villa=root.querySelector("[data-cs-villa]");
    if(!ui.villa)return;
    ui.villaTitle=ui.villa.querySelector("[data-cs-villa-title]");
    ui.villaTime=ui.villa.querySelector("[data-cs-villa-time]");
    ui.villaNote=ui.villa.querySelector("[data-cs-villa-note]");
    listen(ui.villa.querySelector("[data-cs-villa-route]"),"click",markVilla);
  }
  function drawVilla(alert){
    if(!ui.villa)return;
    ui.villa.hidden=!alert||!active;
    if(!alert)return;
    ui.villa.dataset.phase=alert.phase;
    if(ui.villaTitle.textContent!==alert.label)text(ui.villaTitle,alert.label);
    if(ui.villaNote.textContent!==alert.note)text(ui.villaNote,alert.note);
    var remaining=alert.remaining>0?alert.remaining+" 秒":"";
    if(ui.villaTime.textContent!==remaining)text(ui.villaTime,remaining);
  }
  function drawVillaFlight(guide){
    if(!ui.villaFlight)return;
    ui.villaFlight.hidden=!guide;
    if(!guide)return;
    var aligned=Math.abs(guide.x)<2.22&&Math.abs(guide.y)<1.56;
    var side=guide.x>2.22?"向右":guide.x< -2.22?"向左":"";
    var lift=guide.y>1.56?"升高":guide.y< -1.56?"降低":"";
    var instruction=guide.outcome||(aligned?"保持对准":[side,lift].filter(Boolean).join(" · "))+
      (guide.seconds>0?" · "+guide.seconds+" 秒":"");
    ui.villaFlight.dataset.aligned=String(aligned);
    ui.villaLock.value=guide.level;
    if(ui.villaGuide.textContent!==instruction)text(ui.villaGuide,instruction);
  }
  function setupSwarm(){
    ui.swarm=root.querySelector("[data-cs-swarm]");
    if(!ui.swarm)return;
    ui.swarmTitle=ui.swarm.querySelector("[data-cs-swarm-title]");
    ui.swarmTime=ui.swarm.querySelector("[data-cs-swarm-time]");
    ui.swarmNote=ui.swarm.querySelector("[data-cs-swarm-note]");
    listen(ui.swarm.querySelector("[data-cs-swarm-route]"),"click",markSwarmShelter);
  }
  function drawSwarm(alert){
    if(!ui.swarm)return;
    ui.swarm.hidden=!alert||!active;
    if(!alert)return;
    ui.swarm.dataset.phase=alert.phase;
    if(ui.swarmTitle.textContent!==alert.label)text(ui.swarmTitle,alert.label);
    var remaining=alert.remaining>0?alert.remaining+" 秒":"";
    if(ui.swarmTime.textContent!==remaining)text(ui.swarmTime,remaining);
    if(ui.swarmNote.textContent!==alert.note)text(ui.swarmNote,alert.note);
  }
  function setupMeteor(){
    ui.meteorNotice=root.querySelector("[data-cs-meteor-notice]");
    ui.meteorRestore=root.querySelector("[data-cs-meteor-restore]");
    ui.mining=root.querySelector("[data-cs-mining]");
    ui.miningTool=root.querySelector("[data-cs-mining-tool]");
    ui.miningCredit=root.querySelector("[data-cs-mining-credit]");
    ui.miningProgress=root.querySelector("[data-cs-mining-progress]");
    ui.miningHint=root.querySelector("[data-cs-mining-hint]");
    ui.miningAim=root.querySelector("[data-cs-mining-aim]");
    listen(ui.meteorNotice,"click",function(){
      var incident=lastFrame?.meteor;
      if(incident){setWaypoint(incident.target);canvas.focus();}
    });
  }
  function drawMining(state){
    if(!ui.mining)return;
    ui.mining.hidden=!state||!active||paused;
    ui.miningAim.hidden=!state?.canStrike||state.progress>=1||!active||paused;
    if(!state)return;
    var label=(state.equipped?state.equipment:"清理台领工具")+" · "+Math.floor(state.progress*1000)/10+"%";
    var next=state.upgrade,tip=state.feedback||
      (state.progress>=1?"找巡警程宁交接现场":state.handoff?"可找程宁交接，也可继续开采":
        next?.available?"返回清理台按 E 换装 · "+next.name:
        !state.equipped?"走到清理台旁，按 E 领工具":
        state.canStrike?"左键 / Q · "+state.verb+(state.chain>1?" · 连击 "+state.chain:""):
        state.needLook?"低头对准剩下的矿面":"走近并面向矿石");
    if(ui.miningTool.textContent!==label)text(ui.miningTool,label);
    var credits=state.credits+" 矿料券";
    if(ui.miningCredit.textContent!==credits)text(ui.miningCredit,credits);
    if(ui.miningHint.textContent!==tip)text(ui.miningHint,tip);
    if(ui.miningProgress.value!==state.progress)ui.miningProgress.value=state.progress;
  }
  function releasePhotoFile(){
    if(photoUrl)URL.revokeObjectURL(photoUrl);
    photoUrl=null;
    ui.photoImage?.removeAttribute("src");
    ui.photoDownload?.removeAttribute("href");
  }
  function showPhotoResult(shot,blob){
    releasePhotoFile();
    text(ui.photoResult,blob?shot.title:"没能保存这张照片");
    ui.photoImage.hidden=!blob;ui.photoDownload.hidden=!blob;
    ui.photoFeedback.hidden=!!blob;
    if(blob){
      photoUrl=URL.createObjectURL(blob);
      ui.photoImage.alt=shot.title;ui.photoImage.src=photoUrl;
      ui.photoDownload.href=photoUrl;
      ui.photoDownload.download=window.CityShuttlePhoto.filename(shot);
    }else text(ui.photoFeedback,"可以回到照相亭再拍一次。");
    showPanel(ui.photoPanel);
  }
  function finishPhoto(blob,preview){
    if(!photoView)return;
    var shot=photoView.shot;
    lastPhotoRun=shot.run;photoView=null;
    ui.photoView.hidden=true;stage.classList.remove("cs-taking-photo");
    worker.postMessage({type:"photo-result",id:shot.id,run:shot.run,ready:!!blob});
    if(preview)showPhotoResult(shot,blob);
    else canvas.focus({preventScroll:true});
    requestFrame(0);
  }
  function shootPhoto(){
    if(!photoView?.ready||photoView.take)return;
    photoView.take=true;ui.photoShutter.disabled=true;
    text(ui.photoStatus,"正在冲印…");requestFrame(0);
  }
  function updatePhoto(shot){
    if(!ui.photoView||!shot||shot.run<=lastPhotoRun)return;
    if(!photoView){
      photoView={shot:shot,ready:false,take:false,encoding:false};clearInput();
      stage.classList.add("cs-taking-photo");
      ui.photoView.hidden=false;
      text(ui.photoTitle,shot.title);
      ui.photoCancel.focus({preventScroll:true});
    }
    var status=renderer.portrait();
    if(!photoView.take){
      var wasReady=photoView.ready;
      photoView.ready=status==="ready";
      ui.photoShutter.disabled=!photoView.ready;
      var note=status==="failed"?"雕像照片载入失败。退出取景后可刷新重试。":status==="loading"?"正在载入雕像照片…":"";
      if(ui.photoStatus.textContent!==note)text(ui.photoStatus,note);
      if(photoView.ready&&!wasReady)ui.photoShutter.focus({preventScroll:true});
    }
    if(photoView.take&&shot.exposing&&!photoView.encoding){
      var taking=photoView,session=ticket;
      taking.encoding=true;
      window.CityShuttlePhoto.capture(canvas,shot,function(blob){
        if(root&&ticket===session&&photoView===taking)finishPhoto(blob,true);
      });
    }
  }
  function setupPhoto(){
    ui.photoView=root.querySelector("[data-cs-photo-view]");
    if(!ui.photoView)return;
    ui.photoTitle=root.querySelector("[data-cs-photo-title]");
    ui.photoStatus=root.querySelector("[data-cs-photo-status]");
    ui.photoShutter=root.querySelector("[data-cs-photo-shutter]");
    ui.photoCancel=root.querySelector("[data-cs-photo-cancel]");
    ui.photoPanel=root.querySelector("[data-cs-photo-panel]");
    ui.photoResult=root.querySelector("[data-cs-photo-result]");
    ui.photoImage=root.querySelector("[data-cs-photo-image]");
    ui.photoFeedback=root.querySelector("[data-cs-photo-feedback]");
    ui.photoDownload=root.querySelector("[data-cs-photo-download]");
    listen(ui.photoShutter,"click",shootPhoto);
    listen(ui.photoCancel,"click",function(){finishPhoto(null,false);});
    listen(root.querySelector("[data-cs-photo-close]"),"click",function(){ui.photoPanel.close();});
    listen(ui.photoPanel,"close",function(){releasePhotoFile();afterPanelClose(ui.photoPanel);});
  }
  function updateMap(){
    if(!maps||!maps.dialog.open)return;
    var player=lastFrame?.player;
    maps.overview.draw(player,mapMarker());
    text(maps.location,player?"当前位置 · "+Core.district(player.x,player.z):"");
    var target=waypoint||golf?.marker;
    text(maps.marker,target?(target.name||"已标记地图位置"):"点击地图可设标记。");
    maps.clear.disabled=!waypoint;
  }
  function setWaypoint(next){
    waypoint=next;updateMap();
    if(maps&&lastFrame?.player)maps.mini.draw(lastFrame.player,mapMarker());
  }
  function openMap(){if(maps&&showPanel(maps.dialog))updateMap();}
  function updateJournal(){
    if(!ui.journal?.open)return;
    var list=ui.journalList,focusId=document.activeElement?.dataset.csTrack;
    var status={available:"可接取",active:"进行中",complete:"已完成"};
    list.replaceChildren();
    for(var task of interaction?.tasks||[]){
      var entry=document.createElement("li"),title=document.createElement("strong");
      var state=document.createElement("small"),instruction=document.createElement("p");
      text(title,task.title);text(state,status[task.status]);text(instruction,task.instruction);
      entry.append(title,state,instruction);
      if(task.status!=="complete"){
        var button=document.createElement("button"),selected=task.id===interaction.trackedTaskId;
        button.type="button";button.dataset.csTrack=task.id;button.setAttribute("aria-pressed",String(selected));
        text(button,selected?"正在追踪":"在地图上追踪");
        entry.appendChild(button);
      }
      list.appendChild(entry);
      if(focusId===task.id)entry.querySelector("button")?.focus();
    }
  }
  function openJournal(){if(showPanel(ui.journal))updateJournal();}
  function syncInteraction(next){
    var previous=interaction;
    interaction=next;
    if(next.task?.step!==previous?.task?.step&&
      (waypoint?.id==="volcano-guide"&&next.task?.id==="volcano-field-log"&&next.task.step==="baseline"||
       waypoint?.id==="tornado-guide"&&next.task?.id==="tornado-delivery"&&next.task.step==="look"||
       waypoint?.id==="lightning-guide"&&next.task?.id==="lightning-station-log"&&next.task.step==="log"))setWaypoint(null);
    if(!ui.interact)return;
    var available=interactionOption();
    ui.interact.hidden=!available||!active||paused;
    if(available){
      var label="E · "+available.label;
      if(ui.interact.textContent!==label)text(ui.interact,label);
      if(available.action==="talk"||available.action==="duel-talk")ui.interact.setAttribute("aria-haspopup","dialog");
      else ui.interact.removeAttribute("aria-haspopup");
    }
    ui.task.hidden=next.task?.status!=="active";
    if(!ui.task.hidden){
      if(ui.taskTitle.textContent!==next.task.title)text(ui.taskTitle,next.task.title);
      if(ui.taskInstruction.textContent!==next.task.instruction)text(ui.taskInstruction,next.task.instruction);
    }
    if(ui.journal?.open&&(previous?.trackedTaskId!==next.trackedTaskId||
      next.tasks?.some(function(task,index){return task.step!==previous?.tasks?.[index]?.step;})))updateJournal();
  }
  function showDialogue(payload){
    syncInteraction(payload);
    var dialogue=payload.dialogue;
    if(!dialogue){if(ui.talk?.open)ui.talk.close();return;}
    if(!ui.talk.open&&!showPanel(ui.talk))return;
    text(ui.talkSpeaker,dialogue.speaker);
    text(ui.talkText,dialogue.text);
    ui.talkChoices.replaceChildren();
    for(var choice of dialogue.choices){
      var button=document.createElement("button");
      button.type="button";button.dataset.csChoice=choice.id;
      text(button,choice.label);
      if(choice.disabled){
        button.disabled=true;
        var reason=document.createElement("small");text(reason,choice.reason);button.appendChild(reason);
      }
      ui.talkChoices.appendChild(button);
    }
    ui.talkChoices.querySelector("button:not(:disabled)")?.focus();
  }
  function showDuelInvitation(){
    var person=duelInvite.person;
    var choices=[{id:"start-duel",label:"前往悬台对决"}];
    if(ui.arena)choices.push(...ui.arena.options());
    if(duelInvite.contacts.length>1)choices.push({id:"duel-roster",label:"看看附近居民"});
    choices.push({id:"decline-duel",label:"先在城里逛逛"});
    var reply=person.guide?"云上有口钟，敲一下少一件失物。敲一百下？我就可以下班了，哈哈。要不先上台试试？":
      person.profile==="courier"?"我习惯从侧边让一步。要上雾钟悬台切磋一场吗？":
      person.profile==="caretaker"?"我习惯先架好剑，再等你过来。一起去雾钟悬台试试？":
      "想在雾钟悬台切磋一场吗？打完还在这儿碰面。";
    showDialogue({...interaction,dialogue:{speaker:person.name,text:reply,choices:choices}});
  }
  function showDuelRoster(){
    var choices=duelInvite.contacts.map(function(person){
      return {id:DUEL_CONTACT_PREFIX+person.id,label:person.name+" · "+person.distance.toFixed(1)+" 米"};
    });
    choices.push({id:"duel-back",label:"回到刚才的对话"});
    showDialogue({...interaction,dialogue:{speaker:"附近居民",text:"选一位街坊交谈。",choices:choices}});
  }
  function setDuelMode(value){
    duelActive=value;
    root.dataset.duel=String(value);
    if(ui.duelHud)ui.duelHud.hidden=!value;
    ui.arena?.mode(value);
    var select=root.querySelector("[data-cs-startpoint]"),resetButton=root.querySelector("[data-cs-reset]");
    if(select)select.disabled=value;
    if(resetButton)resetButton.disabled=value;
    duelPhase=null;
    if(value)canvas.setAttribute("aria-label",DUEL_CANVAS_LABEL);
    else{
      delete canvas.dataset.duelPhase;
      if(ui.cityCanvasLabel!=null)canvas.setAttribute("aria-label",ui.cityCanvasLabel);
      else canvas.removeAttribute?.("aria-label");
    }
    if(ui.pauseControls)ui.pauseControls.replaceChildren(...(value?ui.duelPauseHelp:ui.cityPauseHelp));
    if(ready&&paused&&!modal&&!ui.overlay.hidden)showPauseOverlay();
  }
  function drawDuelHud(view){
    if(!duelActive)setDuelMode(true);
    var player=view.player,rival=view.rival;
    ui.duelHealth.max=player.maxHealth;ui.duelHealth.value=player.health;
    ui.duelStamina.max=player.maxStamina;ui.duelStamina.value=player.stamina;
    ui.duelRivalHealth.max=rival.maxHealth;ui.duelRivalHealth.value=rival.health;
    if(ui.duelRival.textContent!==rival.name)text(ui.duelRival,rival.name);
    text(ui.duelFlasks,"R 回复瓶 ×"+view.flasks);
    text(ui.duelGlobs,"C 腐泥弹 ×"+(player.exo?"∞":view.globs));
    var note=view.intro?"观察员正在清场":view.phase==="win"?"对决胜利":view.phase==="loss"?"对决落败":rival.mode==="windup"?
      rival.profile==="visitor"?"观察员正在聚光":"对手正在蓄势":
      rival.mode==="guard"?"对手正在架剑":rival.mode==="roll"?"对手正在侧滚":
      player.poisonTime>0?"主角中毒":rival.poisonTime>0?"对手中毒":"对决中";
    if(ui.arena)note=ui.arena.note(view,note);
    if(view.waitingRoom)note+=" · 回街后可在地图搜「空气费」";
    if(ui.duelNote.textContent!==note)text(ui.duelNote,note);
    if(view.phase!==duelPhase&&view.phase!=="active"&&!paused)ui.duelLeave.focus();
    duelPhase=view.phase;
    canvas.dataset.duelPhase=view.phase;
  }
  function railControls(){
    return window.CityShuttleZine?.railControls(vehicle);
  }
  function railAction(action){
    if(!ready||!active||paused||modal||photoView||duelActive||tsunamiFeedOpen||!railControls()?.ready)return;
    clearInput();worker.postMessage({type:"rail",action:action});canvas.focus({preventScroll:true});
  }
  function interactionOption(){
    if(duelActive||vehicle?.boundary)return null;
    if(vehicle?.kind==="trolley-race")return lastFrame?.cartRace?.f?{action:"cart-leave",label:lastFrame.cartRace.f}:null;
    if(vehicle){
      var route=railControls();
      if(route)return !route.ready?null:route.leave?{action:"leave",label:"在站台下车"}:
        {action:"train",label:route.label==="交还"?"交还调度员":"见习驾驶"};
      if(vehicle.kind==="ferry")return vehicle.phase==="boarding"||vehicle.phase==="leaving"?null:{action:"leave",label:vehicle.canLeave?"下船":"靠岸后下船"};
      if(["ferry-drive","water-bus-drive"].includes(vehicle.kind))return vehicle.phase==="docked"?{action:"leave",label:"下船交班"}:null;
      if(vehicle.kind==="helicopter")return {action:"leave",label:vehicle.canLeave?"下机":"落地后下机"};
      if(vehicle.kind==="cycle")return vehicle.phase==="riding"?{action:"leave",label:vehicle.canLeave?"下单车":"停稳后下单车"}:null;
      if(vehicle.kind==="bus-drive")return vehicle.phase==="driving"?{action:"leave",label:vehicle.canLeave?"下车交班":"开门停站后交班"}:null;
      if(TOUR_RIDES[vehicle.kind]){
        if(vehicle.phase==="boarding"||vehicle.phase==="leaving")return null;
        return {action:"leave",label:vehicle.canLeave?TOUR_RIDES[vehicle.kind]:vehicle.kind==="plane-ride"?"落地接桥后下机":"到站开门后下车"};
      }
      var exit=vehicle.kind==="train"?"在站台下车":vehicle.kind==="plane"?"下机":vehicle.kind==="boat"?"下船":"下车";
      return {action:"leave",label:exit};
    }
    if(lastFrame?.fishing?.e)return {action:"toxic-fishing",label:lastFrame.fishing.e};
    if(lastFrame?.mart?.e)return {action:"longlight-mart",label:lastFrame.mart.e};
    if(lastFrame?.nightStreet?.e)return {action:"night-street",label:lastFrame.nightStreet.e};
    if(lastFrame?.marketScale)return lastFrame.marketScale.e?{action:"street-scale",label:lastFrame.marketScale.e}:null;
    if(lastFrame?.eastCourt?.command)return {action:"bank-shot",...lastFrame.eastCourt.command};
    if(golf?.near)return {action:"golf",label:golf.near.label,id:golf.near.id};
    if(golf?.locked)return null;
    if(lastFrame?.barber?.e)return {action:"shiqu-barber",label:lastFrame.barber.e};
    if(lastFrame?.quayGame?.active||lastFrame?.quayGame?.e)
      return lastFrame.quayGame.e?{action:"quay-game",label:lastFrame.quayGame.e}:null;
    if(lastFrame?.portRepair?.at)return lastFrame.portRepair.e?{action:"port-repair",label:lastFrame.portRepair.e}:null;
    if(lastFrame?.cartRace?.phase==="start"&&lastFrame.cartRace.e)return {action:"cart-board",label:lastFrame.cartRace.e};
    if(lastFrame?.sailLight?.at)return lastFrame.sailLight.e?{action:"sail-light",label:lastFrame.sailLight.e}:null;
    if(lastFrame?.vending?.e&&!interaction?.dialogue)return {action:"flower-vending",label:lastFrame.vending.e};
    if(lastFrame?.driftTable?.at)return lastFrame.driftTable.e?{action:"drift-table",label:lastFrame.driftTable.e}:null;
    if(lastFrame?.moonCaddie?.e&&!interaction?.dialogue)return {action:"shallow-moon",label:lastFrame.moonCaddie.e};
    if(lastFrame?.shiftPhoto?.at)return lastFrame.shiftPhoto.e?{action:"shift-photo",label:lastFrame.shiftPhoto.e}:null;
    if(lastFrame?.paperDragon?.e&&!interaction?.dialogue)return {action:"paper-dragon",label:lastFrame.paperDragon.e};
    if(lastFrame?.shiftParking?.e&&!interaction?.dialogue)return {action:"shift-parking",label:lastFrame.shiftParking.e};
    if(lastFrame?.signMixup?.e&&!lastFrame?.shiftParking?.at&&!interaction?.dialogue)return {action:"sign-mixup",label:lastFrame.signMixup.e};
    const gym=parkGymCue();
    if(gym?.e)return {action:"park-gym",label:gym.e};
    // A deliberate handoff overrides only the fallback resident greeting.
    // No order, wrong floor, off target or still moving leaves E untouched.
    const soup=lastFrame?.soup;
    if(soup?.e&&soup.id===phone?.soupOrder?.()?.id&&!interaction?.dialogue&&!interaction?.nearby&&!vehicleNearby)
      return {action:"rain-soup",label:soup.e};
    if(vehicleNearby&&(!interaction?.nearby||vehicleNearby.distance<interaction.nearby.distance)){
      var label=vehicleNearby.label;
      var passenger=vehicleNearby.kind==="ferry"||TOUR_RIDES[vehicleNearby.kind];
      return {action:"board",label:vehicleNearby.kind==="cycle"?"骑上"+label:["bus-drive","ferry-drive","water-bus-drive"].includes(vehicleNearby.kind)?label:
        passenger?(label.startsWith("搭乘")?label:"搭乘"+label):label.startsWith("驾驶")?label:"驾驶"+label,id:vehicleNearby.id};
    }
    if(interaction?.nearby){
      var target=interaction.nearby,mining=lastFrame?.mining;
      if(target.id==="meteor-workstation"&&mining)
        return {action:"station",id:target.id,label:!mining.equipped?"拿起短柄镐":
          mining.upgrade?.available?"换装 "+mining.upgrade.name+" · "+mining.upgrade.price+" 券":"查看清理台"};
      return {action:"talk",label:target.label,id:target.id};
    }
    if(duelNear)return {action:"duel-talk",label:"与"+duelNear.name+"交谈",id:duelNear.id};
    const invitation=window.CityShuttleZine?.runnerCue?.(lastFrame);
    return invitation?.e?{action:"red-runner",label:invitation.e,serial:invitation.serial}:null;
  }
  function interact(){
    if(!ready||!active||paused||modal)return;
    if(vehicle?.boundary)return maps?.atlas?.returnTicket();
    var target=interactionOption();
    if(!target)return;
    if(target.action==="night-street")return nightAction("E");
    if(target.action==="street-scale")return scaleAction("E");
    if(target.action==="toxic-fishing")return fishingAction("E");
    if(target.action==="longlight-mart")return martAction("E");
    if(target.action==="shiqu-barber")return barberAction("E");
    if(target.action==="quay-game")return quayAction("E");
    if(target.action==="port-repair")return portRepairAction("E");
    if(target.action==="cart-board")return cartAction("E");
    if(target.action==="cart-leave")return cartAction("F");
    if(target.action==="sail-light")return sailLightAction("E");
    if(target.action==="flower-vending")return vendingAction("E");
    if(target.action==="drift-table")return driftTableAction("E");
    if(target.action==="shallow-moon")return moonAction("E");
    if(target.action==="shift-photo")return shiftPhotoAction("E");
    if(target.action==="shift-parking")return shiftParkingAction("E");
    if(target.action==="paper-dragon")return paperAction("E");
    if(target.action==="sign-mixup")return signMixupAction("E");
    if(target.action==="park-gym")return parkGymAction("E");
    if(target.action==="red-runner"){
      if(photoView||tsunamiFeedOpen)return;
      worker.postMessage({type:"red-runner",serial:target.serial});
      canvas.focus({preventScroll:true});requestFrame(0);return;
    }
    if(target.action==="rain-soup"){
      const {id,serial,at}=lastFrame.soup;
      soupAction={id,serial,at};
      canvas.focus({preventScroll:true});return;
    }
    if(target.action==="bank-shot"){
      worker.postMessage({type:"east-court",id:target.id,kind:target.kind,nonce:target.nonce});
      return;
    }
    if(target.action==="train")return railAction("train");
    if(target.action==="talk"||target.action==="station"){
      if(target.action==="station")canvas.focus();
      worker.postMessage({type:"interaction",action:"open",targetId:target.id});
    }
    else if(target.action==="duel-talk")worker.postMessage({type:"duel",action:"talk",id:target.id});
    else if(target.action==="golf"){canvas.focus();worker.postMessage({type:"golf",action:"activate",id:target.id});}
    else worker.postMessage({type:"vehicle",action:target.action,id:target.id});
  }
  function drawGolfCard(){
    if(!ui.golf)return;
    ui.golf.hidden=!golf?.phase||!active||paused||!!vehicle;
    if(!golf?.phase){delete canvas.dataset.golfRound;return;}
    canvas.dataset.golfRound=golf.phase;
    function update(node,value){if(node.textContent!==value)text(node,value);}
    update(ui.golfTitle,golf.label);
    update(ui.golfScore,golf.strokes+" 杆 · 标准杆 "+golf.par);
    var distance=golf.distance<10?golf.distance.toFixed(1):Math.round(golf.distance);
    update(ui.golfLie,golf.club+" · "+golf.lie+" · 距洞 "+distance+" 米");
    ui.golfLie.hidden=golf.phase==="next"||golf.phase==="score";
    update(ui.golfDetail,golf.detail);
    ui.golfPowerRow.hidden=!golf.aiming;
    ui.golfPower.value=Math.round(golf.power*100);
    update(ui.golfPowerLabel,"力量 "+ui.golfPower.value+"%");
    ui.golfGuide.hidden=golf.guide===null;
    if(golf.guide!==null)update(ui.golfGuide,"读坡建议 "+Math.round(golf.guide*100)+"%");
    ui.golfEnd.hidden=golf.locked||golf.phase==="flight";
    ui.golfCard.hidden=!golf.card.length;
    if(golf.card.length){
      var total=golf.card.reduce(function(sum,hole){return sum+hole.strokes;},0);
      update(ui.golfCard,golf.card.map(function(hole){return hole.name+" "+hole.strokes+" 杆";}).join(" · ")+
        (golf.card.length>1?" · 共 "+total+" 杆":""));
    }
  }
  function movementFlags(){
    if(photoView||tsunamiFeedOpen||lastFrame?.visitorPlayback||lastFrame?.meteor?.opacity>0||lastFrame?.tsunami?.opacity>0||
      lastFrame?.volcano?.opacity>0||lastFrame?.tornado?.opacity>0)return 0;
    if(duelActive)return (keys.KeyW?1:0)|(keys.KeyS?2:0)|(keys.KeyA?4:0)|(keys.KeyD?8:0)|(keys.KeyQ?16:0)|
      (keys.Space?32:0)|(keys.ShiftLeft||keys.ShiftRight?64:0)|(keys.KeyR?128:0)|(keys.KeyC?256:0)|(keys.KeyX?512:0);
    if(TOUR_RIDES[vehicle?.kind]||golf?.locked)return 0;
    return vehicle?Core.driveFlags(keys):onFoot?Core.walkFlags(keys):Core.flags(keys);
  }
  function requestFrame(dt) {
    if(!root||!ready||document.hidden)return;
    if(busy){if(dt===0)pendingRefresh=true;return;}
    var rect=canvas.getBoundingClientRect();if(rect.width<1||rect.height<1)return;
    var view={aspect:rect.width/rect.height};busy=true;pendingDt=0;
    var turnX=tsunamiFeedOpen?0:look.x+(keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0);
    var turnY=tsunamiFeedOpen?0:look.y+(keys.ArrowUp?1:0)-(keys.ArrowDown?1:0);
    var flags=movementFlags();
    var golfTurn=golf?.aiming?(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0):0;
    var pilot=tsunamiFeedOpen&&lastFrame?.tsunamiFeed?.kind==="villa"?
      (keys.KeyW||keys.ArrowUp?1:0)|(keys.KeyS||keys.ArrowDown?2:0)|(keys.KeyA||keys.ArrowLeft?4:0)|(keys.KeyD||keys.ArrowRight?8:0):0;
    var clockMinute=pendingClock;
    pendingClock=null;
    var cityAction=active&&!paused?sandboxAction:null;
    if(cityAction)sandboxAction=null;
    // The camera solver is step-limited, but the train timetable must not slow down with WebGL.
    // Sample only frames actually posted, never queued/blocked frames or time spent in menus.
    var railNow=active&&!paused&&!modal&&!duelActive&&!photoView&&!tsunamiFeedOpen?performance.now():null;
    // Redraws (V, resize, lighting) have zero physics dt. Never spend the
    // accumulated ride/wait interval on a post the Worker cannot advance.
    var railElapsed=railNow===null||railLast===null||!(dt>0)?0:Math.max(0,(railNow-railLast)/1000);
    if(railNow===null||railLast===null||dt>0)railLast=railNow;
    worker.postMessage({type:"frame",railElapsed:railElapsed,sandboxAction:cityAction,phoneFamous:!!phone?.famous?.(),view:"original",cityLight:lighting,weather:weather,clockMinute:clockMinute,dt:active&&!paused?dt:0,flags:photoView?0:flags|pressedFlags,golfTurn:golfTurn,pilot:pilot,
      soupOrder:phone?.soupOrder?.(),soupAction:active&&!paused&&!modal?soupAction:null,
      perspective:shiftLens?"first":perspective,turnX:photoView?0:turnX,turnY:photoView?0:turnY,photoShutter:photoView?.take===true&&!photoView.encoding,
      mineHeld:active&&!paused&&!modal&&!photoView&&!tsunamiFeedOpen&&(miningTap||miningPointer||Boolean(keys.KeyQ)),
      reducedMotion:ui.motion?.matches===true,serial:++serial,...view});
    soupAction=null;
    if(dt>0)miningTap=false;
    if(dt>0||!active||paused)pressedFlags=0;
    look.x*=0.68;look.y*=0.68;
  }
  function loop(time) {
    raf=0;if(!root||document.hidden)return;
    var dt=lastTime?Math.min((time-lastTime)/1000,.05):0;lastTime=time;
    if(active&&!paused){pendingDt=Math.min(pendingDt+dt,.1);requestFrame(pendingDt);}
    if(active&&!paused)raf=requestAnimationFrame(loop);
  }
  function beginLoop(){lastTime=0;if(!raf&&active&&!paused&&!document.hidden)raf=requestAnimationFrame(loop);}
  function pause(value) {
    if(!ready)return;if(paused!==value||value)railLast=null;paused=value;pendingDt=0;fpsStarted=0;fpsFrames=0;clearInput();cancelAnimationFrame(raf);raf=0;text(root.querySelector("[data-cs-fps]"),"— FPS");delete canvas.dataset.fps;
    if(audio)audio.setPaused(paused);syncSound();
    ui.zine?.running(active&&!paused);refreshRadar();ui.updateCarriage?.(lastFrame);
    if(paused){if(document.pointerLockElement===canvas)document.exitPointerLock();showPauseOverlay();ui.start.focus();}
    else {showOverlay("","",false);text(ui.pause,"暂停 (P)");canvas.focus();startSound();beginLoop();}
    if(interaction)syncInteraction(interaction);
    drawGolfCard();
    drawSnowCard(lastFrame?.snow);
    drawMining(lastFrame?.mining);drawStreetPulse(lastFrame?.sandbox);touch?.update();phone?.syncAudio?.();
  }
  function start(lockPointer) {
    if(!ready)return;active=true;pause(false);
    // Pointer lock is optional; arrow keys remain usable when it is unavailable.
    if(lockPointer!==false&&!touch?.enabled()&&!tsunamiFeedOpen&&canvas.requestPointerLock){try{var result=canvas.requestPointerLock();if(result&&result.catch)result.catch(function(){text(ui.status,"方向键转向 · 点击画面可用鼠标");});}catch(ignore){}}
  }
  function reset(spawn) {
    if(shiftLens){shiftLens=false;syncPerspective();}
    if(!ready||duelActive)return;
    if(photoView)finishPhoto(null,false);
    sandboxAction=null;soupAction=null;railLast=null;ui.zine?.reset();
    fpsStarted=0;fpsFrames=0;duelFeedbackUntil=0;clearInput();worker.postMessage({type:"reset",spawn:spawn});pendingSpawn=spawn;
    if(!busy)requestFrame(0);
  }
  function fail(message) {
    ui.sailLight?.dispose();ui.sailLight=null;
    ui.driftTable?.dispose();ui.driftTable=null;
    ui.shiftParking?.dispose();ui.shiftParking=null;
    ui.shiftPhoto?.dispose();ui.shiftPhoto=null;shiftPrint=null;shiftCaptureToken=0;shiftLens=false;
    ++ticket;ready=false;active=false;paused=true;busy=false;pendingDt=0;pendingSpawn=null;pendingRefresh=false;lastFrame=null;cancelAnimationFrame(raf);raf=0;
    resumeAfterModal=false;if(modal?.open)modal.close();modal=null;
    ui.quay?.dispose();ui.quay=null;
    ui.portRepair?.dispose();ui.portRepair=null;
    ui.vending?.dispose();ui.vending=null;
    ui.moonCaddie?.dispose();ui.moonCaddie=null;
    ui.paperDragon?.dispose();ui.paperDragon=null;
    ui.signMixup?.dispose();ui.signMixup=null;
    ui.parkGym?.dispose();ui.parkGym=null;
    ui.neon?.dispose();ui.neon=null;ui.scale?.dispose();ui.scale=null;
    ui.fishing?.dispose();ui.fishing=null;
    ui.mart?.dispose();ui.mart=null;
    ui.barber?.dispose();ui.barber=null;
    ui.cart?.dispose();ui.cart=null;
    ui.carriage?.dispose();ui.carriage=null;ui.zine?.dispose();ui.zine=null;
    phone?.dispose();phone=null;sandboxAction=null;touch?.dispose();touch=null;clearInput();delete canvas.dataset.lighting;if(document.pointerLockElement===canvas&&document.exitPointerLock)document.exitPointerLock();
    if(worker){worker.terminate();worker=null;}if(observer){observer.disconnect();observer=null;}if(renderer){renderer.dispose();renderer=null;}if(audio){audio.dispose();audio=null;}syncSound();syncView();showOverlay("城市暂时无法启动",message,true);ui.start.disabled=true;
  }
  async function fullscreen() {
    try{if(document.fullscreenElement===stage)await document.exitFullscreen();else await stage.requestFullscreen();}
    catch(ignore){text(ui.status,"此浏览器暂不支持全屏");}
  }
  function syncFullscreen(){var enabled=document.fullscreenElement===stage;root.querySelectorAll("[data-cs-fullscreen]").forEach(function(button){text(button,(enabled?"退出全屏":"全屏")+(railControls()?" (Shift+F)":" (F)"));button.setAttribute("aria-label",enabled?"退出全屏":"进入全屏");});}
  function syncQuality(){root.querySelectorAll("[data-cs-quality]").forEach(function(button){text(button,"画质："+(detailed?"精细":"标准"));button.setAttribute("aria-pressed",String(detailed));button.disabled=!ready;});}
  function syncPerspective(){
    const current=shiftLens?"first":perspective;
    root.querySelectorAll("[data-cs-perspective]").forEach(function(button){
      button.disabled=!ready;
      button.setAttribute("aria-pressed",String(current==="first"));
      text(button,shiftLens?"第一人称取景 (V)":current==="first"?"第一人称 (V)":"第三人称 (V)");
    });
    canvas.dataset.perspective=current;
    if(maps)maps.open.disabled=!ready;
    if(ui.openJournal)ui.openJournal.disabled=!ready;
  }
  function togglePerspective(){
    if(!ready||!onFoot)return;
    if(shiftLens){shiftLens=false;syncPerspective();requestFrame(0);return;}
    perspective=perspective==="first"?"third":"first";
    syncPerspective();save();requestFrame(0);
  }
  function syncLighting(){
    root.querySelectorAll("[data-cs-lighting]").forEach(function(select){
      select.value=lighting;select.disabled=!ready;
    });
  }
  function syncWeather(){
    root.querySelectorAll("[data-cs-weather]").forEach(function(select){
      select.value=weather;select.disabled=!ready;
    });
  }
  function syncView(){
    syncQuality();syncLighting();syncWeather();syncPerspective();
    if(ui.clockSet)ui.clockSet.disabled=!ready;
  }
  function mount(scope,options) {
    unmount();soupAction=null;railLast=null;root=scope.querySelector("[data-cs-root]");if(!root||!Core||!Scene)return;
    var current=++ticket;stage=root.querySelector("[data-cs-stage]");canvas=root.querySelector("[data-cs-canvas]");controller=new AbortController();
    ui={overlay:root.querySelector("[data-cs-overlay]"),title:root.querySelector("[data-cs-overlay-title]"),message:root.querySelector("[data-cs-overlay-text]"),start:root.querySelector("[data-cs-start]"),pause:root.querySelector("[data-cs-pause]"),district:root.querySelector("[data-cs-district]"),altitude:root.querySelector("[data-cs-altitude]"),speed:root.querySelector("[data-cs-speed]"),status:root.querySelector("[data-cs-status]"),sound:root.querySelector("[data-cs-sound]"),volume:root.querySelector("[data-cs-volume]")};
    ready=false;active=false;paused=false;busy=false;state=null;lastFrame=null;pendingSpawn=null;pendingClock=null;pendingRefresh=false;clearInput();
    onFoot=root.dataset.csGround==="true";
    vehicle=null;vehicleNearby=null;vehicleFeedback=null;golf=null;duelActive=false;duelPhase=null;duelNear=null;duelInvite=null;duelFeedbackUntil=0;
    detailed=false;hudVisible=true;sensitivity=1;soundVolume=.55;soundMuted=false;soundBlocked=false;lighting="auto";weather="auto";perspective="third";
    try{var settings=JSON.parse(localStorage.getItem(SETTINGS_KEY)||"{}");detailed=!!settings.detailed;hudVisible=settings.hud!==false;sensitivity=Core.clamp(Number(settings.sensitivity)||1,.3,2);if(Number.isFinite(settings.volume))soundVolume=Core.clamp(settings.volume,0,1);soundMuted=settings.muted===true;if(settings.lighting!==undefined)lighting=Lighting.PERIODS.includes(settings.lighting)?settings.lighting:"day";weather=Weather?.mode(settings.weather)||"auto";if(settings.perspective==="first")perspective="first";}catch(ignore){}
    audio=window.CityShuttleAudio?new window.CityShuttleAudio.Sound({volume:soundVolume,muted:soundMuted}):null;
    ui.clockSet=root.querySelector("[data-cs-clock-set]");
    syncHud();syncView();syncFullscreen();syncSound();document.body.classList.add("city-shuttle-route");
    delete canvas.dataset.lighting;
    delete stage.dataset.engine;delete stage.dataset.objects;delete stage.dataset.people;delete stage.dataset.vehicles;delete canvas.dataset.worldTime;delete canvas.dataset.engineMs;delete canvas.dataset.position;delete canvas.dataset.fps;delete canvas.dataset.incident;delete canvas.dataset.zooIncident;delete canvas.dataset.golfPhase;fpsStarted=0;fpsFrames=0;
    var sensitivityInput=root.querySelector("[data-cs-sensitivity]");sensitivityInput.value=String(sensitivity);
    var starts=onFoot?Scene.PLAYER_SPAWNS:Scene.SPAWNS;
    var select=root.querySelector("[data-cs-startpoint]");
    select.replaceChildren();
    starts.forEach(function(spawn){var option=document.createElement("option");option.value=spawn.id;option.textContent=spawn.name;select.appendChild(option);});
    function selectedPoint(){return starts.find(function(spawn){return spawn.id===select.value;})||starts[0];}
    root.dataset.unsupported="false";
    if(onFoot&&window.CityShuttleTouch){
      touch=window.CityShuttleTouch.mount({root,stage,canvas,
        available:()=>!ready||!active||paused||modal||photoView||tsunamiFeedOpen?false:duelActive?"duel":vehicle?"vehicle":"street",
        rail:railControls,quay:()=>lastFrame?.quayGame,
        canInteract:()=>!!interactionOption()&&(!vehicle||!!railControls()?.ready||vehicle.canLeave!==false),
        canTalk:()=>!!duelNear,
        interactionLabel:()=>interactionOption()?.label,groundCart:()=>vehicle?.kind==="trolley-race",
        key:(code,down)=>{keys[code]=down;if(down)pressedFlags|=movementFlags();},
        tap:action=>{
          if(action==="quay-confirm")return quayAction("E");
          if(action==="quay-slow")return quayAction("C");
          if(action==="quay-leave")return quayAction("F");
          if(action==="interact")interact();
          if(action==="talk"&&duelNear)worker?.postMessage({type:"duel",action:"talk",id:duelNear.id});
          if(action==="map"&&maps)openMap();
          if(action==="skip")railAction("skip");
        },
        look:(dx,dy)=>{look.x=Core.clamp(look.x+dx*.047*sensitivity,-2,2);look.y=Core.clamp(look.y-dy*.04*sensitivity,-2,2);}
      });
    }
    if(onFoot){
      setupPhoto();
      setupMeteor();
      setupTsunami();
      setupVolcano();
      setupTornado();
      setupLightning();
      setupSwarm();
      setupVilla();
      ui.visitorRecord=root.querySelector("[data-cs-visitor-record]");
      ui.interact=root.querySelector("[data-cs-interact]");
      ui.snow=root.querySelector("[data-cs-snow]");
      if(ui.snow){
        ui.snowPack=ui.snow.querySelector("[data-cs-snow-pack]");
        ui.snowThrow=ui.snow.querySelector("[data-cs-snow-throw]");
        ui.snowStatus=ui.snow.querySelector("[data-cs-snow-status]");
        ui.snowAim=root.querySelector("[data-cs-snow-aim]");
        listen(ui.snowPack,"click",function(){snowAction("pack");});
        listen(ui.snowThrow,"click",function(){snowAction("throw");});
      }
      ui.controlsHint=root.querySelector("[data-cs-controls-hint]");
      ui.task=root.querySelector("[data-cs-task]");
      ui.taskTitle=root.querySelector("[data-cs-task-title]");
      ui.taskInstruction=root.querySelector("[data-cs-task-instruction]");
      ui.golf=root.querySelector("[data-cs-golf]");
      if(ui.golf){
        ui.golfTitle=root.querySelector("[data-cs-golf-title]");ui.golfScore=root.querySelector("[data-cs-golf-score]");
        ui.golfLie=root.querySelector("[data-cs-golf-lie]");ui.golfDetail=root.querySelector("[data-cs-golf-detail]");
        ui.golfPower=root.querySelector("[data-cs-golf-power]");ui.golfPowerRow=root.querySelector("[data-cs-golf-power-row]");
        ui.golfPowerLabel=root.querySelector("[data-cs-golf-power-label]");ui.golfGuide=root.querySelector("[data-cs-golf-guide]");
        ui.golfCard=root.querySelector("[data-cs-golf-card]");ui.golfEnd=root.querySelector("[data-cs-golf-end]");
        listen(ui.golfEnd,"click",function(){canvas.focus();worker.postMessage({type:"golf",action:"finish"});});
      }
      ui.talk=root.querySelector("[data-cs-talk-panel]");
      ui.talkSpeaker=root.querySelector("[data-cs-talk-speaker]");
      ui.talkText=root.querySelector("[data-cs-talk-text]");
      ui.talkChoices=root.querySelector("[data-cs-talk-choices]");
      ui.exhibit=root.querySelector("[data-cs-exhibit]");
      ui.duelHud=root.querySelector("[data-cs-duel-hud]");
      if(ui.duelHud){
        ui.cityCanvasLabel=canvas.getAttribute?.("aria-label");
        ui.pauseControls=root.querySelector("[data-cs-pause-controls]");
        if(ui.pauseControls){
          ui.cityPauseHelp=Array.from(ui.pauseControls.childNodes);
          ui.duelPauseHelp=DUEL_PAUSE_HELP.map(function(label){
            var control=document.createElement("span");text(control,label);return control;
          });
        }
        ui.duelHealth=root.querySelector("[data-duel-health]");ui.duelStamina=root.querySelector("[data-duel-stamina]");
        ui.duelRivalHealth=root.querySelector("[data-duel-rival-health]");ui.duelRival=root.querySelector("[data-duel-rival]");
        ui.duelFlasks=root.querySelector("[data-duel-flasks]");ui.duelGlobs=root.querySelector("[data-duel-globs]");
        ui.duelNote=root.querySelector("[data-duel-note]");ui.duelLeave=root.querySelector("[data-duel-leave]");
        listen(ui.duelLeave,"click",function(){worker.postMessage({type:"duel",action:"leave"});});
        ui.arena=window.CityShuttleArenaUI?.mount({
          root,stage,canvas,duelHud:ui.duelHud,
          markers:points=>maps?.atlas?.setMarkers("play",points),
          send:message=>worker?.postMessage(message),
          canPick:()=>!!worker&&ready&&active&&!paused&&!modal&&!duelActive&&!photoView&&!tsunamiFeedOpen&&!vehicle&&!golf?.locked
        });
      }
      ui.journal=root.querySelector("[data-cs-journal]");
      ui.openJournal=root.querySelector("[data-cs-open-journal]");
      ui.journalList=root.querySelector("[data-cs-journal-list]");
      if(ui.journal){
        listen(ui.openJournal,"click",openJournal);
        listen(root.querySelector("[data-cs-journal-close]"),"click",function(){ui.journal.close();});
        listen(ui.journal,"close",function(){afterPanelClose(ui.journal);});
        listen(ui.journalList,"click",function(event){
          var task=event.target.closest("[data-cs-track]");
          if(task)worker.postMessage({type:"interaction",action:"track",id:task.dataset.csTrack});
        });
      }
      listen(ui.interact,"click",interact);
      listen(ui.talkChoices,"click",function(event){
        var choice=event.target.closest("[data-cs-choice]");
        if(!choice)return;
        if(duelInvite){
          var address=choice.dataset.csChoice;
          if(address==="start-duel"||address==="arena-sign")
            worker.postMessage({type:"duel",action:"start",relic:ui.arena?.relic(),express:address==="arena-sign"});
          else if(ui.arena&&address.startsWith("arena-")){
            var sheet=ui.arena.choose(address);
            if(sheet)showDialogue({...interaction,dialogue:sheet});else showDuelInvitation();
          }
          else if(address==="duel-roster")showDuelRoster();
          else if(address==="duel-back")showDuelInvitation();
          else if(address.startsWith(DUEL_CONTACT_PREFIX))worker.postMessage({type:"duel",action:"talk",id:address.slice(DUEL_CONTACT_PREFIX.length)});
          else ui.talk.close();
        }else worker.postMessage({type:"interaction",action:"choose",choice:choice.dataset.csChoice,relic:ui.arena?.relic()});
      });
      listen(ui.talk,"cancel",function(event){
        event.preventDefault();
        if(duelInvite)ui.talk.close();else worker.postMessage({type:"interaction",action:"dismiss"});
      });
      listen(ui.talk,"close",function(){
        if(duelInvite){duelInvite=null;worker?.postMessage({type:"duel",action:"cancel"});}
        afterPanelClose(ui.talk);
      });
      var mapApi=window.CityShuttleMap;
      if(mapApi){
        var miniCanvas=root.querySelector("[data-cs-minimap]"),sheet=root.querySelector("[data-cs-map-sheet]");
        var dialog=root.querySelector("[data-cs-map-panel]"),open=root.querySelector("[data-cs-open-map]");
        var destination=root.querySelector("[data-cs-map-destination]");
        var unset=document.createElement("option");unset.value="";text(unset,"选择出发点");destination.appendChild(unset);
        starts.forEach(function(point){
          var option=document.createElement("option");
          option.value=point.id;text(option,point.name);destination.appendChild(option);
        });
        var atlas=window.CityShuttleAtlas?.create({root,starts,setWaypoint,getWaypoint:mapMarker,
          refresh:()=>{updateMap();if(maps&&lastFrame?.player)maps.mini.draw(lastFrame.player,mapMarker());},
          returnToCity:spawn=>{
            if(!ready||!active||paused||modal||duelActive||golf?.locked||photoView||tsunamiFeedOpen||pendingSpawn||!["boat","helicopter"].includes(vehicle?.kind)||
              lastFrame?.player?.carry||lastFrame?.player?.traversal)return false;
            var known=starts.find(x=>x.id===spawn?.id);
            if(!known)return false;
            select.value=known.id;reset(known);return true;
          },
          travel:spawn=>{
            if(!ready||duelActive||vehicle||golf?.locked||lastFrame?.player?.carry||lastFrame?.player?.traversal||
              photoView||tsunamiFeedOpen||pendingSpawn||lastFrame?.visitorPlayback||lastFrame?.tsunami?.remaining>0&&!lastFrame.tsunami.safe)return false;
            var known=starts.find(x=>x.id===spawn?.id);
            if(!known)return false;
            select.value=known.id;reset(known);return true;
          }
        });
        maps={atlas:atlas,miniCanvas:miniCanvas,dialog:dialog,open:open,overview:mapApi.create(sheet,{mode:"overview",spawnPoints:starts,atlas:atlas}),
          mini:mapApi.create(miniCanvas,{mode:"minimap",atlas:atlas}),location:root.querySelector("[data-cs-map-location]"),
          marker:root.querySelector("[data-cs-map-marker]"),clear:root.querySelector("[data-cs-map-clear]")};
        listen(open,"click",openMap);
        listen(root.querySelector("[data-cs-map-close]"),"click",function(){dialog.close();});
        listen(dialog,"close",function(){afterPanelClose(dialog);});
        listen(sheet,"click",function(event){
          var point=maps.overview.pick(event.offsetX,event.offsetY);
          if(point){destination.value="";setWaypoint(point);}
        });
        listen(destination,"change",function(){
          setWaypoint(starts.find(function(point){return point.id===destination.value;})||null);
        });
        listen(maps.clear,"click",function(){destination.value="";setWaypoint(null);});
      }
    }
    if(onFoot)phone=window.CityShuttlePhone?.mount({root,stage,canvas,showPanel,afterPanelClose,setWaypoint,starts,
      tuner:node=>ui.zine?.tuner(node),
      canOpen:()=>ready&&active&&!paused&&!duelActive&&!modal&&!photoView&&!tsunamiFeedOpen,
      track:id=>worker?.postMessage({type:"interaction",action:"track",id}),
      clearWaypoint:id=>{if(waypoint?.id===id)setWaypoint(null);},
      following:id=>waypoint?.id===id,
      markers:points=>maps?.atlas?.setMarkers("phone",points),
      sound:()=>({muted:soundMuted,volume:soundVolume,paused:paused||!active})
    });
    if(onFoot){
      ui.zine=window.CityShuttleZine?.mount({
        root,stage,canvas,arena:ui.arena,phone,showPanel,afterPanelClose,openMap,
        sound:()=>({muted:soundMuted,volume:soundVolume}),street:submitStreetAction,
        railAction,interact,weather:()=>weather
      });
      ui.carriage=window.CityShuttleRailEventUI?.mount({root,stage,canvas,send:message=>worker?.postMessage(message)});
    }
    function updateCarriage(frame){
      if(frame)ui.carriage?.update(frame,active&&!paused&&!modal&&!duelActive&&!photoView&&!tsunamiFeedOpen);
    }
    ui.updateCarriage=updateCarriage;
    try{
      renderer=createRenderer(canvas);
      renderer.prepareOriginal();
    }catch(error){fail(error.message);return;}
    showOverlay("城市正在载入","正在准备街道、立面和三维画面…",true);
    try{worker=new Worker(workerUrl);worker.postMessage({type:"init",
      gymLedger:onFoot?window.CityShuttleParkGym?.load():null,
      shopRegulars:onFoot?window.CityShuttleStreetVisits?.loadRegulars():null,
      trainAlbum:onFoot?window.CityShuttleRailWorld?.loadPhotos():0,
      oilLedger:onFoot?window.CityShuttleOilShare?.load():null,
      canalLedger:onFoot?window.CityShuttleCanalPrint?.load():null,
      pressLedger:onFoot?window.CityShuttleBackPage?.load():null,
      bowlLedger:onFoot?window.CityShuttleMoonBowls?.load():null,
      lanternLedger:onFoot?window.CityShuttleLanternWalk?.load():null,
      studioLedger:onFoot?window.CityShuttleWeatherStudio?.load():null,
      hallLedger:onFoot?window.CityShuttleWaitingRoom?.load():null,
      runnerLedger:onFoot?window.CityShuttleRedRunner?.load():null,
      dockRubbing:onFoot?window.CityShuttleStreetVisits?.readRubbing():0,
      tangxiTape:onFoot?window.CityShuttleStreetVisits?.readTape():0,
      checkSources:!!(onFoot&&window.CityShuttleQuality&&window.CityShuttleQualitySnapshot),cartLedger:onFoot?window.CityShuttleCartCard?.load():null,barberLedger:onFoot?window.CityShuttleBarberCard?.load():null,martLedger:onFoot?window.CityShuttleLonglightMartCard?.load():null,fishLedger:onFoot?window.CityShuttleToxicFishingCard?.load():null,nightLedger:onFoot?window.CityShuttleNightCard?.load():null,railLedger:ui.carriage?.ledger?.(),arenaState:ui.arena?.state(),wasmUrl:new URL(window.CityShuttleEngineUrl,document.baseURI).href,stride:Scene.STRIDE,spawn:starts[0],
      control:onFoot?"walk":"flight",vendingLedger:onFoot?window.CityShuttleVendingCard?.load():null,
      moonLedger:onFoot?window.CityShuttleMoonCard?.load():null,shiftPhotoLedger:onFoot?window.CityShuttleShiftPhotoCard?.load():null,
      paperLedger:onFoot?window.CityShuttlePaperCard?.load():null,shiftParkingLedger:onFoot?window.CityShuttleShiftParkingCard?.load():null,
      signMixupLedger:onFoot?window.CityShuttleSignMixupCard?.load():null});}
    catch(error){fail(error.message);return;}
    var cityAuditLogged=false,cityCheck=null;
    listen(worker,"message",function(event){
      if(!root||current!==ticket)return;var message=event.data;
      if(message.type==="ready"){
        ready=true;syncView();stage.dataset.objects=String(message.objects);
        if(onFoot&&!cityAuditLogged&&message.objects>0&&window.CityShuttleCityAudit){
          cityAuditLogged=true;
          const audit=window.CityShuttleCityAudit,input={roads:window.CityShuttleCity?.ROADS,lanes:window.CityShuttleFabric?.LANES};
          if(window.CityShuttleQuality?.start&&window.CityShuttleQualitySnapshot&&audit.roadAudit){
            cityCheck=window.CityShuttleQuality.start({audit,input,objects:message.objects,
              snapshot:window.CityShuttleQualitySnapshot,resources:message.qualitySources,live:()=>!!root&&current===ticket});
          }else audit.log(input);
        }
        ui.arena?.refresh();
        if(weather==="aurora")pendingClock=Weather.AURORA_MINUTE;
        if(message.collisionObjects!==undefined)stage.dataset.collisionObjects=String(message.collisionObjects);
        if(message.footprint)maps?.atlas?.setBuildings(message.footprint);
        worker.postMessage({type:"reset",spawn:selectedPoint()});requestFrame(0);
      }
      else if(message.type==="fish-ledger"){window.CityShuttleToxicFishingCard?.save(message.ledger);}
      else if(message.type==="mart-purchase"){
        const {id,sku}=message.request;
        const result=phone?.buyMart?.(message.request)||{id,sku,ok:false};
        worker.postMessage({type:"mart-checkout-result",...result});
        requestFrame(0);
      }
      else if(message.type==="mart-supply"){
        const sku=message.supply?.sku,menu=window.CityShuttleLonglightMart?.SHOP;
        const item=typeof sku==="string"&&menu&&Object.hasOwn(menu,sku)?menu[sku]:null;
        if(item)ui.zine?.supply?.(item.health,item.energy);
        requestFrame(0);
      }
      else if(message.type==="paper-ledger"){window.CityShuttlePaperCard?.save(message.ledger);}
      else if(message.type==="sign-mixup-ledger"){window.CityShuttleSignMixupCard?.save(message.ledger);}
      else if(message.type==="moon-ledger"){window.CityShuttleMoonCard?.save(message.ledger);}
      else if(message.type==="vending-ledger"){window.CityShuttleVendingCard?.save(message.ledger);}
      else if(message.type==="shift-photo-ledger"){window.CityShuttleShiftPhotoCard?.save(message.ledger);}
      else if(message.type==="shift-parking-ledger"){window.CityShuttleShiftParkingCard?.save(message.ledger);}
      else if(message.type==="shift-photo-preview"){
        if(shiftPrint?.shot?.ticket===message.ticket&&!modal&&!photoView)showPhotoResult(shiftPrint.shot,shiftPrint.blob);
      }
      else if(message.type==="oil-ledger"){window.CityShuttleOilShare?.save(message.receipt);}
      else if(message.type==="canal-ledger"){window.CityShuttleCanalPrint?.save(message.receipt);}
      else if(message.type==="press-ledger"){window.CityShuttleBackPage?.save(message.receipt);}
      else if(message.type==="bowl-ledger"){window.CityShuttleMoonBowls?.save(message.receipt);}
      else if(message.type==="lantern-ledger"){window.CityShuttleLanternWalk?.save(message.receipt);}
      else if(message.type==="studio-ledger"){window.CityShuttleWeatherStudio?.save(message.receipt);}
      else if(message.type==="waiting-room-ledger"){window.CityShuttleWaitingRoom?.save(message.receipt);}
      else if(message.type==="barber-ledger"){window.CityShuttleBarberCard?.save(message.ledger);}
      else if(message.type==="mart-ledger"){window.CityShuttleLonglightMartCard?.save(message.ledger);}
      else if(message.type==="gym-ledger"){window.CityShuttleParkGym?.save(message.ledger);}
      else if(message.type==="night-ledger"){window.CityShuttleNightCard?.save(message.ledger);}
      else if(message.type==="frame"){busy=false;
        if(message.nightLedger)window.CityShuttleNightCard?.save(message.nightLedger);
        if(message.gymLedger)window.CityShuttleParkGym?.save(message.gymLedger);
        if(message.trainAlbum)window.CityShuttleRailWorld?.savePhotos(message.trainAlbum);
        if(message.oilLedger)window.CityShuttleOilShare?.save(message.oilLedger);
        if(message.canalLedger)window.CityShuttleCanalPrint?.save(message.canalLedger);
        if(message.pressLedger)window.CityShuttleBackPage?.save(message.pressLedger);
        if(message.bowlLedger)window.CityShuttleMoonBowls?.save(message.bowlLedger);
        if(message.lanternLedger)window.CityShuttleLanternWalk?.save(message.lanternLedger);
        if(message.studioLedger)window.CityShuttleWeatherStudio?.save(message.studioLedger);
        if(message.runnerLedger)window.CityShuttleRedRunner?.save(message.runnerLedger);
        if(message.shopRegulars)window.CityShuttleStreetVisits?.saveRegulars(message.shopRegulars);
        if(message.dockRubbing)window.CityShuttleStreetVisits?.fileRubbing(message.dockRubbing);
        if(message.tangxiTape)window.CityShuttleStreetVisits?.fileTape(message.tangxiTape);
        if(message.cartLedger)window.CityShuttleCartCard?.save(message.cartLedger);
        if(message.view!=="original"){fail("城市渲染组件版本不一致，请刷新页面。");return;}
        try{
          renderer.draw(message,cityCheck?.read);
          if(cityCheck){cityCheck.finish();cityCheck=null;}
          updatePhoto(message.photo);
          const shiftShot=message.shiftPhotoCapture;
          if(shiftShot){
            const code=window.CityShuttleShiftPhoto,printer=window.CityShuttlePhoto;
            const stamp=shiftCaptureToken=shiftShot.ticket,thumb=printer.thumbnail(canvas,code.TW,code.TH);
            printer.capture(canvas,shiftShot,blob=>{
              if(!root||current!==ticket||!worker||shiftCaptureToken!==stamp)return;
              const complete=!!blob&&!!thumb;
              if(complete)shiftPrint={shot:shiftShot,blob};
              worker.postMessage({type:"shift-photo-result",ticket:stamp,ready:complete,thumb:complete?thumb:""});
            });
          }
          if(message.barberPhoto)window.CityShuttlePhoto.capture(canvas,message.barberPhoto,function(blob){
            if(root&&current===ticket&&!modal&&!photoView)showPhotoResult(message.barberPhoto,blob);
          });
        }
        catch(error){fail(error.message);return;}
        if(shiftLens&&(message.shiftPhoto?.at!=="plate"||!["framing","exposure","await"].includes(message.shiftPhoto.phase))){
          shiftLens=false;syncPerspective();pendingRefresh=true;
        }
        var firstFrame=!lastFrame&&!active;
        if(firstFrame&&!options?.autoStart)showOverlay("进入城市",touch?.enabled()?"用方向按钮移动，拖动画面转向。":onFoot?"用 W A S D 行走，按住 Shift 快跑。用鼠标或方向键转向，V 切换视角。":"按 W 前行，鼠标或方向键转向。",true);
        if(!!lastFrame?.quayGame?.active!==!!message.quayGame?.active)clearInput();
        lastFrame=message;hud(message);touch?.update();phone?.frame?.(message);ui.zine?.update(message);updateCarriage(message);relayArenaWin(message);if(audio)audio.update(message);
        if(firstFrame&&options?.autoStart)start(false);
        if(pendingSpawn||pendingRefresh){pendingSpawn=null;pendingRefresh=false;requestFrame(0);}}
      else if(message.type==="spawn-blocked"){
        maps?.atlas?.returnBlocked();
        text(ui.status,"入口暂时被占用，请稍后重试。");
      }
      else if(message.type==="arena-receipt"){
        ui.arena?.receipt(message.receipt);
        if(message.receipt?.action==="rest")ui.zine?.rest();
        if(message.receipt?.action==="rest"&&typeof sandboxAction!=="undefined")sandboxAction="rest";
      }
      else if(message.type==="duel"){
        if(message.action==="talk"){
          duelInvite={person:message.invite,contacts:message.contacts||[]};
          showDuelInvitation();
        }else{
          duelInvite=null;clearInput();
          setDuelMode(message.action==="start");
          if(ui.talk?.open)ui.talk.close();
          if(message.action==="leave")(paused?ui.start:canvas).focus();
          if(message.action==="unavailable")duelFeedbackUntil=(lastFrame?.time||0)+2.8;
          requestFrame(0);
        }
      }
      else if(message.type==="interaction"){
        if(message.action==="track"){syncInteraction(message.state);setWaypoint(null);}
        else showDialogue(message.state);
        requestFrame(0);
      }
      else if(message.type==="tsunami-feed"){
        if(message.action==="open"){
          tsunamiFeedOpen=true;
          clearInput();showDialogue(message.interaction);
          if(document.pointerLockElement===canvas)document.exitPointerLock();
        }
        requestFrame(0);
      }
      else if(message.type==="golf"){
        if(message.changed&&message.action==="activate")clearInput();
        requestFrame(0);
      }
      else if(message.type==="vehicle"){
        if(message.changed){clearInput();vehicleFeedback=null;}
        else if(message.action==="leave"&&vehicle){
          var hint=vehicle.kind==="ferry"?"等小轮靠岸、跳板放稳后再下船":vehicle.kind==="bus-ride"?"等公交停稳并开门后下车":["train","train-ride"].includes(vehicle.kind)?"在站台停稳并完全开门后下车":
            vehicle.kind==="bus-drive"?"停在站台并打开车门后交班":["ferry-drive","water-bus-drive"].includes(vehicle.kind)?"等登船桥放稳后再下船":
            vehicle.kind==="plane-ride"?"等客机回到 A2 并接稳登机桥后下机":vehicle.kind==="plane"?"停到可步行的停机位后下机":
            vehicle.kind==="helicopter"?"滑橇落稳、舱门全开后下机":
            vehicle.kind==="boat"?"靠岸停稳后下船":vehicle.kind==="cycle"?"停稳后从有空位的一侧下车":"停稳后从安全一侧下车";
          vehicleFeedback={text:hint,until:(lastFrame?.time||0)+2.8};
        }
        requestFrame(0);
      }
      else if(message.type==="error")fail(message.message);
    });
    listen(worker,"error",function(event){fail(event.message||"城市 Worker 启动失败");});
    listen(ui.start,"click",start);listen(ui.pause,"click",function(){if(active)pause(!paused);else start();});
    listen(select,"change",function(){reset(selectedPoint());});
    listen(sensitivityInput,"input",function(){sensitivity=Number(sensitivityInput.value);save();});
    if(ui.sound)listen(ui.sound,"click",toggleSound);
    if(ui.volume)listen(ui.volume,"input",function(){soundVolume=Number(ui.volume.value)/100;if(audio)audio.setVolume(soundVolume);phone?.syncAudio?.();save();});
    root.querySelectorAll("[data-cs-quality]").forEach(function(button){listen(button,"click",function(){detailed=!detailed;fpsStarted=0;fpsFrames=0;syncQuality();save();requestFrame(0);});});
    root.querySelectorAll("[data-cs-lighting]").forEach(function(select){listen(select,"change",function(){
      if(!Lighting.PERIODS.includes(select.value))return;
      lighting=select.value;syncLighting();save();requestFrame(0);
    });});
    root.querySelectorAll("[data-cs-weather]").forEach(function(select){listen(select,"change",function(){
      var previous=weather;
      weather=Weather.mode(select.value);
      if(weather==="aurora"&&previous!=="aurora"){
        lighting="auto";
        syncLighting();
        var clock=lastFrame?.clock;
        if(!clock||Lighting.sample("auto",clock.seconds).weights[2]<.7)pendingClock=Weather.AURORA_MINUTE;
      }
      syncWeather();save();requestFrame(0);
    });});
    if(ui.clockSet)listen(ui.clockSet,"change",function(){
      var value=ui.clockSet.value;
      ui.clockSet.value="";
      if(!value||duelActive||photoView||!ready)return;
      pendingClock=Number(value);
      lighting="auto";syncLighting();save();requestFrame(0);
      if(active&&!paused)canvas.focus();
    });
    root.querySelectorAll("[data-cs-perspective]").forEach(function(button){listen(button,"click",togglePerspective);});
    root.querySelectorAll("[data-cs-fullscreen]").forEach(function(button){listen(button,"click",fullscreen);});
    listen(document,"fullscreenchange",syncFullscreen);
    listen(root.querySelector("[data-cs-hud-toggle]"),"click",function(){hudVisible=!hudVisible;syncHud();save();});
    listen(root.querySelector("[data-cs-reset]"),"click",function(){
      reset(selectedPoint());
      if(active&&!paused)canvas.focus();
    });
    listen(canvas,"pointerdown",function(event){
      if(event.pointerType!=="touch"&&event.button===0&&active&&!paused&&!modal&&!photoView&&!tsunamiFeedOpen&&lastFrame?.mining?.equipped){
        miningPointer=true;miningTap=true;
      }
    });
    listen(window,"pointerup",function(event){if(event.button===0)miningPointer=false;});
    listen(window,"pointercancel",function(){miningPointer=false;});
    listen(canvas,"click",function(){
      if(active&&!paused&&!photoView&&!tsunamiFeedOpen&&document.pointerLockElement!==canvas)start();
    });
    listen(window,"keydown",function(event){
      if(event.ctrlKey||event.metaKey||event.altKey||event.isComposing||event.defaultPrevented)return;
      if(modal){
        if(ui.zine?.modalKey(modal,event))return;
        if(event.target.matches("input,select,textarea,[contenteditable]"))return;
        if(!event.repeat&&(modal===maps?.dialog&&["KeyM","KeyG"].includes(event.code)||modal===ui.journal&&event.code==="KeyJ")){
          event.preventDefault();modal.close();
        }
        return;
      }
      if(photoView){
        if(event.code==="Escape"){event.preventDefault();if(!event.repeat)finishPhoto(null,false);}
        else if(event.code==="Space"&&event.target!==ui.photoCancel){event.preventDefault();if(!event.repeat)shootPhoto();}
        return;
      }
      if(tsunamiFeedOpen){
        if(lastFrame?.tsunamiFeed?.kind==="villa"&&["KeyW","KeyA","KeyS","KeyD","ArrowUp","ArrowLeft","ArrowDown","ArrowRight"].includes(event.code)){
          event.preventDefault();keys[event.code]=true;return;
        }
        var feedKey={Escape:"close",KeyE:"close",ArrowLeft:"previous",ArrowRight:"next"};
        if(feedKey[event.code]){
          event.preventDefault();
          if(!event.repeat)feedAction(feedKey[event.code]);
          return;
        }
        if(event.code!=="KeyP")return;
      }
      if(event.target.matches("input,select,textarea"))return;
      if(!ready)return;
      var streetVerb=STREET_KEYS[event.code];
      if(streetVerb&&!duelActive&&active&&!paused&&streetLabel(lastFrame?.sandbox,streetVerb)){
        event.preventDefault();if(!event.repeat)submitStreetAction(streetVerb);return;
      }
      if(!duelActive&&lastFrame?.villa&&event.code==="Digit7"){
        event.preventDefault();if(!event.repeat)markVilla();return;
      }
      if(!duelActive&&lastFrame?.swarm&&event.code==="Digit6"){
        event.preventDefault();if(!event.repeat)markSwarmShelter();return;
      }
      if(!duelActive&&lastFrame?.lightning&&event.code==="Digit5"){
        event.preventDefault();if(!event.repeat)markLightningStation();return;
      }
      if(!duelActive&&lastFrame?.tornado&&event.code==="Digit4"){
        event.preventDefault();if(!event.repeat)markTornadoShelter();return;
      }
      if(!duelActive&&lastFrame?.volcano&&event.code==="Digit3"){
        event.preventDefault();if(!event.repeat)setVolcanoRoute();return;
      }
      if(!duelActive&&lastFrame?.tsunami?.remaining>0&&!lastFrame.tsunami.safe&&
        (event.code==="Digit1"||event.code==="Digit2")){
        event.preventDefault();
        if(!event.repeat)setTsunamiRoute(event.code==="Digit1"?0:1);
        return;
      }
      if(duelActive&&["KeyG","KeyM","KeyJ","KeyT","KeyV","KeyE"].includes(event.code)){
        event.preventDefault();
        if(!event.repeat&&event.code==="KeyE"&&(duelPhase==="win"||duelPhase==="loss"))worker.postMessage({type:"duel",action:"leave"});
        return;
      }
      if(lastFrame?.quayGame?.active&&!duelActive&&active&&!paused&&!modal&&!photoView&&!tsunamiFeedOpen&&
        (event.code==="KeyC"||event.code==="KeyF"&&!event.shiftKey)){
        event.preventDefault();if(!event.repeat)quayAction(event.code.slice(-1));return;
      }
      if(!duelActive&&event.code==="KeyY"&&ui.arena&&active&&!paused){
        if(!event.repeat&&ui.arena.pick())event.preventDefault();
        return;
      }
      if(!duelActive&&event.code==="KeyT"&&duelNear&&active&&!paused){
        event.preventDefault();if(!event.repeat)worker.postMessage({type:"duel",action:"talk",id:duelNear.id});return;
      }
      if(event.code==="Tab"&&!event.shiftKey&&ui.zine&&active&&!paused&&!duelActive&&event.target===canvas){
        event.preventDefault();if(!event.repeat)ui.zine.wheel();return;
      }
      if(["KeyG","KeyM"].includes(event.code)&&maps){event.preventDefault();if(!event.repeat)openMap();return;}
      if(event.code==="KeyJ"&&ui.journal){event.preventDefault();if(!event.repeat)openJournal();return;}
      if(onFoot&&!duelActive&&active&&!paused&&!modal&&!photoView&&!tsunamiFeedOpen&&!vehicle&&
          (event.code==="KeyF"&&!event.shiftKey&&lastFrame?.nightStreet?.f||
           event.code==="KeyL"&&lastFrame?.nightStreet?.wait!=null)){
        event.preventDefault();
        if(!event.repeat)nightAction(event.code==="KeyF"?"F":"wait");
        return;
      }
      if(onFoot&&!duelActive&&active&&!paused&&!modal&&!photoView&&!tsunamiFeedOpen&&!vehicle&&
          event.code==="KeyF"&&!event.shiftKey&&(lastFrame?.fishing?.f||lastFrame?.fishing?.active)){
        event.preventDefault();
        if(!event.repeat)fishingAction("F");
        return;
      }
      if(onFoot&&!duelActive&&active&&!paused&&!modal&&!photoView&&!tsunamiFeedOpen&&!vehicle&&
          event.code==="KeyF"&&!event.shiftKey&&(lastFrame?.mart?.f||lastFrame?.mart?.phase==="payment"||lastFrame?.mart?.at&&lastFrame.mart.active)){
        event.preventDefault();
        if(!event.repeat)martAction("F");
        return;
      }
      if(onFoot&&event.code==="KeyF"&&!event.shiftKey&&lastFrame?.marketScale&&
          active&&!paused&&!modal&&!photoView&&!tsunamiFeedOpen&&!vehicle&&!duelActive){
        event.preventDefault();if(!event.repeat)scaleAction("F");return;
      }
      if(onFoot&&!duelActive&&active&&!paused&&!modal&&!photoView&&!tsunamiFeedOpen&&!vehicle&&
          ((event.code==="KeyF"&&!event.shiftKey&&lastFrame?.barber)||(event.code==="KeyL"&&lastFrame?.barber?.photo))){
        event.preventDefault();
        if(!event.repeat)barberAction(event.code==="KeyL"?"photo":"F");
        return;
      }
      if(onFoot&&active&&!paused&&!modal&&!photoView&&!tsunamiFeedOpen&&!vehicle&&!duelActive&&
         event.code==="KeyF"&&!event.shiftKey&&(lastFrame?.portRepair?.f||lastFrame?.portRepair?.at)){
        event.preventDefault();if(!event.repeat)portRepairAction("F");return;
      }
      if(onFoot&&vehicle?.kind==="trolley-race"&&active&&!paused&&!modal&&!photoView&&!tsunamiFeedOpen&&
          (event.code==="KeyE"||event.code==="KeyF"&&!event.shiftKey)){
        event.preventDefault();
        if(!event.repeat)cartAction(event.code==="KeyE"?"E":"F");
        return;
      }
      if(onFoot&&active&&!paused&&!modal&&!photoView&&!tsunamiFeedOpen&&!vehicle&&!duelActive&&
         event.code==="KeyF"&&!event.shiftKey&&lastFrame?.sailLight?.at){
        event.preventDefault();if(!event.repeat)sailLightAction("F");return;
      }
      if(onFoot&&active&&!paused&&!modal&&!photoView&&!tsunamiFeedOpen&&!vehicle&&!duelActive&&
        event.code==="KeyF"&&!event.shiftKey&&!lastFrame?.interaction?.dialogue&&
        (lastFrame?.vending?.f||lastFrame?.vending?.at==="tune"&&lastFrame.vending.phase==="tune")){
        event.preventDefault();if(!event.repeat)vendingAction("F");return;
      }
      if(onFoot&&active&&!paused&&!modal&&!photoView&&!tsunamiFeedOpen&&!vehicle&&!duelActive&&
         event.code==="KeyF"&&!event.shiftKey&&lastFrame?.driftTable?.at){
        event.preventDefault();if(!event.repeat)driftTableAction("F");return;
      }
      if(onFoot&&active&&!paused&&!modal&&!photoView&&!tsunamiFeedOpen&&!vehicle&&!duelActive&&
        event.code==="KeyF"&&!event.shiftKey&&lastFrame?.moonCaddie?.f&&!lastFrame?.interaction?.dialogue&&
        !golf?.near&&!golf?.locked){
        event.preventDefault();if(!event.repeat)moonAction("F");return;
      }
      if(onFoot&&active&&!paused&&!modal&&!photoView&&!tsunamiFeedOpen&&!vehicle&&!duelActive&&
         event.code==="KeyF"&&!event.shiftKey&&lastFrame?.shiftPhoto?.at){
        event.preventDefault();if(!event.repeat)shiftPhotoAction("F");return;
      }
      if(onFoot&&active&&!paused&&!modal&&!photoView&&!tsunamiFeedOpen&&!vehicle&&!duelActive&&
        event.code==="KeyF"&&!event.shiftKey&&lastFrame?.paperDragon?.f&&!lastFrame?.interaction?.dialogue&&
        !lastFrame?.moonCaddie&&!lastFrame?.shiftPhoto?.at&&!golf?.near&&!golf?.locked){
        event.preventDefault();if(!event.repeat)paperAction("F");return;
      }
      if(onFoot&&active&&!paused&&!modal&&!photoView&&!tsunamiFeedOpen&&!vehicle&&!duelActive&&
         event.code==="KeyF"&&!event.shiftKey&&lastFrame?.shiftParking?.at&&!lastFrame?.interaction?.dialogue){
        event.preventDefault();if(!event.repeat)shiftParkingAction("F");return;
      }
      if(onFoot&&active&&!paused&&!modal&&!photoView&&!tsunamiFeedOpen&&!vehicle&&!duelActive&&
        event.code==="KeyF"&&!event.shiftKey&&lastFrame?.signMixup?.at&&!lastFrame?.interaction?.dialogue&&
        !lastFrame?.moonCaddie&&!lastFrame?.paperDragon?.at&&!lastFrame?.shiftPhoto?.at&&!golf?.near&&!golf?.locked){
        event.preventDefault();if(!event.repeat)signMixupAction("F");return;
      }
      if(onFoot&&active&&!paused&&!modal&&!photoView&&!tsunamiFeedOpen&&!vehicle&&!duelActive&&
         event.code==="KeyF"&&!event.shiftKey&&parkGymCue()?.f){
        event.preventDefault();if(!event.repeat)parkGymAction("F");return;
      }
      if(event.code==="KeyE"&&onFoot){
        event.preventDefault();
        if(!event.repeat){
          const cmd=lastFrame?.eastCourt?.command;
          if(cmd&&cmd.kind!=="throw"&&active&&!paused&&!modal)
            courtHeld={id:cmd.id,nonce:cmd.nonce+1,at:performance.now()};
          interact();
        }
        return;
      }
      if(event.code==="KeyV"&&onFoot){event.preventDefault();if(!event.repeat)togglePerspective();return;}
      if(!active)return;
      if(event.target.matches("button")&&!["KeyP","Escape","KeyF","KeyH","KeyO"].includes(event.code))return;
      if(paused&&!["KeyP","Escape","KeyF","KeyH","KeyO"].includes(event.code))return;
      if(!duelActive&&event.code==="KeyQ"&&lastFrame?.mining?.equipped){
        event.preventDefault();keys.KeyQ=true;
        if(!event.repeat)miningTap=true;
        return;
      }
      if(!duelActive&&!event.repeat&&(event.code==="KeyQ"||event.code==="KeyR")&&
        snowAction(event.code==="KeyQ"?"pack":"throw")){event.preventDefault();return;}
      if(golf?.locked&&(event.code==="Space"||event.code==="KeyQ")){
        event.preventDefault();
        if(golf.aiming&&!event.repeat){
          golfChargeHeld=event.code==="Space"||golfChargeHeld;
          worker.postMessage({type:"golf",action:event.code==="Space"?"charge":"club"});
        }
        return;
      }
      keys[event.code]=true;
      pressedFlags|=movementFlags();
      if(["KeyW","KeyS","KeyA","KeyD","KeyQ","KeyE","KeyX","KeyR","KeyC","Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(event.code))event.preventDefault();
      if(event.repeat)return;if(event.code==="KeyP"||event.code==="Escape")pause(!paused);
      else if(event.code==="KeyF"){if(!event.shiftKey&&railControls())railAction("skip");else fullscreen();}else if(event.code==="KeyH"){hudVisible=!hudVisible;syncHud();save();}else if(event.code==="KeyO")toggleSound();
    });
    listen(window,"keyup",function(event){
      keys[event.code]=false;
      if(event.code==="KeyE"&&courtHeld){
        const held=courtHeld;courtHeld=null;
        // A quick tap leaves the meter running for the next tap, like touch.
        if(!paused&&active&&!modal&&!vehicle&&performance.now()-held.at>250)
          worker.postMessage({type:"east-court",kind:"throw",id:held.id,nonce:held.nonce});
      }
      if(event.code==="Space"&&golfChargeHeld){
        golfChargeHeld=false;event.preventDefault();
        worker.postMessage({type:"golf",action:paused?"cancel-power":"strike"});
      }
    });
    listen(document,"mousemove",function(event){if(active&&!paused&&document.pointerLockElement===canvas){look.x=Core.clamp(look.x+event.movementX*.09*sensitivity,-2,2);look.y=Core.clamp(look.y-event.movementY*.09*sensitivity,-2,2);}});
    listen(document,"pointerlockchange",function(){
      if(active&&!paused&&!tsunamiFeedOpen&&document.pointerLockElement!==canvas)pause(true);
    });
    listen(window,"blur",function(){if(active&&!paused)pause(true);clearInput();});
    listen(document,"visibilitychange",function(){clearInput();if(document.hidden&&active&&!paused)pause(true);else if(!document.hidden&&!active)requestFrame(0);});
    var motion=ui.motion=window.matchMedia("(prefers-reduced-motion: reduce)");
    if(motion.addEventListener)listen(motion,"change",function(){if(!active||paused)requestFrame(0);});
    listen(canvas,"webglcontextlost",function(){if(renderer)fail("三维画面已中断。刷新页面可以重试。");});
    observer=new ResizeObserver(function(){
      if(!active||paused)requestFrame(0);
      if(maps?.dialog.open){maps.overview.resize();updateMap();}
    });observer.observe(stage);
  }
  function unmount() {
    ui.sailLight?.dispose();ui.sailLight=null;
    ui.driftTable?.dispose();ui.driftTable=null;
    ui.shiftParking?.dispose();ui.shiftParking=null;
    ui.shiftPhoto?.dispose();ui.shiftPhoto=null;shiftPrint=null;shiftCaptureToken=0;shiftLens=false;
    ui.quay?.dispose();ui.quay=null;
    ui.portRepair?.dispose();ui.portRepair=null;
    ui.vending?.dispose();ui.vending=null;
    ui.moonCaddie?.dispose();ui.moonCaddie=null;
    ui.paperDragon?.dispose();ui.paperDragon=null;
    ui.signMixup?.dispose();ui.signMixup=null;
    ui.parkGym?.dispose();ui.parkGym=null;
    ui.arena?.dispose();ui.arena=null;
    ++ticket;cancelAnimationFrame(raf);raf=0;if(controller)controller.abort();if(observer)observer.disconnect();
    ui.neon?.dispose();ui.neon=null;ui.scale?.dispose();ui.scale=null;
    ui.fishing?.dispose();ui.fishing=null;
    ui.mart?.dispose();ui.mart=null;
    ui.barber?.dispose();ui.barber=null;
    ui.cart?.dispose();ui.cart=null;
    ui.carriage?.dispose();ui.carriage=null;ui.zine?.dispose();ui.zine=null;
    phone?.dispose();phone=null;sandboxAction=null;touch?.dispose();touch=null;
    if(duelActive)setDuelMode(false);
    if(modal?.open)modal.close();
    tsunamiFeedOpen=false;stage?.classList.remove("cs-tsunami-watching");
    releasePhotoFile();photoView=null;lastPhotoRun=0;
    if(maps){maps.atlas?.destroy();maps.mini.dispose();maps.overview.dispose();}
    maps=null;waypoint=null;interaction=null;golf=null;modal=null;resumeAfterModal=false;
    if(worker)worker.terminate();if(document.pointerLockElement===canvas&&document.exitPointerLock)document.exitPointerLock();
    if(document.fullscreenElement===stage&&document.exitFullscreen)document.exitFullscreen().catch(function(){});
    if(renderer)renderer.dispose();if(audio)audio.dispose();document.body.classList.remove("city-shuttle-route");
    root=null;canvas=null;stage=null;worker=null;renderer=null;audio=null;controller=null;observer=null;lastFrame=null;ui={};ready=false;active=false;busy=false;clearInput();
  }
  window.__page_city_shuttle={mount:mount,unmount:unmount};
})();
