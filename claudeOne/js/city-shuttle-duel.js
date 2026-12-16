/* Fixed-step rules for the city's original sky arena. Positions are local to its floor. */
(function (root, factory) {
  var api = factory(typeof module==="object"&&module.exports?require("./city-shuttle-arena"):root.CityShuttleArena);
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.CityShuttleDuel = api;
})(typeof window !== "undefined" ? window : globalThis, function (Arena) {
  "use strict";

  var STEP = 1 / 120, RADIUS = 14.2, GAP = .88;
  var INPUT = Object.freeze({forward:1, back:2, left:4, right:8, attack:16, roll:32, guard:64, flask:128, glob:256, heavy:512});
  var IMPULSES = INPUT.attack | INPUT.roll | INPUT.flask | INPUT.glob | INPUT.heavy;
  var WEAPONS = Object.freeze({
    windsteel:Object.freeze({reach:2.85, aim:.32, cost:24, damage:28, ready:.36, swing:.23, rest:.48}),
    reedblade:Object.freeze({reach:2.65, aim:.44, cost:19, damage:19, ready:.62, swing:.23, rest:.72}),
    belliron:Object.freeze({reach:2.90, aim:.35, cost:24, damage:24, ready:.78, swing:.27, rest:.83}),
    spectrum:Object.freeze({reach:5.75, aim:.62, cost:25, damage:29, ready:1.03, swing:.28, rest:1.04})
  });
  var PROFILES = Object.freeze({
    sentinel:Object.freeze({health:108, stamina:84, pace:2.48, weapon:"reedblade", interval:.34}),
    courier:Object.freeze({health:94, stamina:83, pace:3.24, weapon:"reedblade", interval:.22, defense:"roll"}),
    caretaker:Object.freeze({health:132, stamina:102, pace:2.26, weapon:"belliron", interval:.38, defense:"guard"}),
    visitor:Object.freeze({health:118, stamina:102, pace:2.59, weapon:"spectrum", interval:.45})
  });

  function clamp(value, low, high) { return Math.max(low, Math.min(high, value)); }
  function horizontal(actor, other) { return Math.hypot(other.x-actor.x, other.z-actor.z); }
  function heading(actor, other) { return Math.atan2(other.x-actor.x, actor.z-other.z); }
  function face(actor, angle, rate) {
    var delta = Math.atan2(Math.sin(angle-actor.yaw), Math.cos(angle-actor.yaw));
    actor.yaw += clamp(delta, -rate*STEP, rate*STEP);
  }
  function vector(flags, yaw) {
    var forward = Boolean(flags & INPUT.forward) - Boolean(flags & INPUT.back);
    var side = Boolean(flags & INPUT.right) - Boolean(flags & INPUT.left);
    var length = Math.hypot(forward, side);
    if (!length) return [0, 0];
    var sin = Math.sin(yaw), cos = Math.cos(yaw);
    return [(forward*sin+side*cos)/length, (-forward*cos+side*sin)/length];
  }
  function inside(x, z) {
    var radius = Math.hypot(x, z);
    var scale = radius > RADIUS ? RADIUS/radius : 1;
    return [x*scale, z*scale];
  }
  function move(actor, other, dx, dz) {
    var [x,z] = inside(actor.x+dx, actor.z+dz);
    var nx = x-other.x, nz = z-other.z, gap = Math.hypot(nx,nz);
    if (gap < GAP) {
      if (gap < .001) {
        nx = actor.x-other.x; nz = actor.z-other.z; gap = Math.hypot(nx,nz);
      }
      [x,z] = inside(other.x+nx*GAP/gap, other.z+nz*GAP/gap);
      // A fighter against the outside rail cannot be walked through or pushed out.
      if (Math.hypot(x-other.x,z-other.z) < GAP-.001) return;
    }
    var length = Math.hypot(x-actor.x,z-actor.z);
    actor.x = x; actor.z = z; actor.speed = length/STEP; actor.travel += length;
  }
  function makeActor(id, name, z, yaw, weapon, health, stamina) {
    return {id:id,name:name,x:0,z:z,yaw:yaw,weapon:weapon,mode:"idle",age:0,duration:0,
      speed:0,travel:0,health:health,maxHealth:health,stamina:stamina,maxStamina:stamina,
      tiredUntil:0,poisonTime:0,nextAttack:0,performed:false,rollX:0,rollZ:0};
  }
  function enter(actor, mode, duration) {
    actor.mode = mode; actor.age = 0; actor.duration = duration || 0; actor.performed = false;
  }
  function neutral(actor) {
    return actor.mode === "idle" || actor.mode === "walk" || actor.mode === "guard";
  }
  function fraction(actor) {
    return actor.duration > 0 ? clamp(actor.age/actor.duration,0,1) : actor.mode === "guard" ? 1 : 0;
  }
  function dodging(actor) {
    var t = fraction(actor);
    return actor.mode === "roll" && t >= .08 && t <= .68;
  }
  function readAppearance(source) {
    if (!source || typeof source !== "object") return null;
    var appearance = {};
    for (var key of ["top", "bottom", "skin", "hair"]) {
      var color = source[key];
      if (Array.isArray(color) && color.length === 3 && [...color].every(Number.isFinite)) {
        appearance[key] = color.map(function (channel) { return clamp(channel, 0, 1); });
      }
    }
    if (Number.isFinite(source.scale)) appearance.scale = clamp(source.scale, .87, 1.12);
    if (Number.isFinite(source.width)) appearance.width = clamp(source.width, .80, 1.25);
    if (Number.isFinite(source.jewelry) && source.jewelry >= 1) appearance.jewelry = clamp(Math.floor(source.jewelry), 1, 4);
    if (source.cat === true) appearance.cat = true;
    if (source.canine === true) appearance.canine = true;
    return Object.keys(appearance).length ? appearance : null;
  }
  function heavyAction(actor) {
    var keys=actor.relic==="keys",leap=actor.leap;
    var base=keys?32:actor.relic==="twins"?35:41;
    return {ready:leap?.51:.52,swing:.33,rest:leap?.58:.69,
      damage:base+Math.round(actor.charge*19)+(leap?3:0),
      reach:keys?4.75:actor.relic==="signal"?3.6:3.06,aim:keys?-1:.13,cost:leap?40:34};
  }
  function action(actor){return actor.heavy?heavyAction(actor):WEAPONS[actor.weapon];}
  function actorView(actor) {
    var view = {id:actor.id,name:actor.name,x:actor.x,z:actor.z,yaw:actor.yaw,weapon:actor.weapon,
      mode:actor.mode,progress:fraction(actor),speed:actor.speed,travel:actor.travel,
      health:actor.health,maxHealth:actor.maxHealth,stamina:actor.stamina,maxStamina:actor.maxStamina,
      poison:actor.poisonTime/6.2,poisonTime:actor.poisonTime};
    if(actor.relic){
      view.relic=actor.relic;view.exo=actor.exo;
      view.heavy=actor.heavy;view.leap=actor.leap;view.charge=actor.charge;
    }
    if (actor.profile) view.profile = actor.profile;
    if (actor.guide) view.guide = true;
    if (actor.appearance) {
      view.appearance = {...actor.appearance};
      for (var key of ["top", "bottom", "skin", "hair"]) {
        if (actor.appearance[key]) view.appearance[key] = actor.appearance[key].slice();
      }
    }
    return view;
  }

  function create(options) {
    options = options || {};
    var profileId = Object.hasOwn(PROFILES, options.profile) ? options.profile : "sentinel";
    var profile = PROFILES[profileId];
    var weapon = Object.hasOwn(WEAPONS, options.weapon) ? options.weapon : "windsteel";
    var player = makeActor("player", "你", 4.4, 0, weapon, 100, 100);
    player.relic=Arena.item(options.relic).id;
    player.heavy=false;player.leap=false;player.charge=0;player.exo=options.exo===true;
    if(player.exo)player.maxStamina=player.stamina=140;
    var rival = makeActor(String(options.id || "arena-sentinel"), String(options.name || "巡灯人"), -4.4, Math.PI,
      profile.weapon, profile.health, profile.stamina);
    rival.profile = profileId;
    rival.guide = options.guide === true;
    rival.appearance = readAppearance(options.appearance);
    rival.nextDefense = 0;
    rival.guardUntil = 0;
    var effects = [], effectId = 0, projectile = null, flasks = options.rested?3:2, globs = 3;
    var riposteUntil=0,rearmAt=0,guardTap=false;
    // In the express queue, holding a ticket circle when the bell rings scores one stamp.
    // Each new destination starts near the contestants, even at the outside rail.
    var ticket=options.express?{x:2.05,z:0,radius:1.97,at:5.8,you:0,them:0,round:0,winner:null}:null;
    function insideTicket(actor){return horizontal(actor,ticket)<=ticket.radius;}
    function stamp(){
      if(!ticket||time+1e-7<ticket.at)return;
      var mine=insideTicket(player)&&player.mode!=="stagger";
      var theirs=insideTicket(rival)&&rival.mode!=="stagger";
      var scored=mine&&(!theirs||player.mode==="guard")?player:theirs?rival:null;
      if(scored){
        if(scored===player)ticket.you++;else ticket.them++;
        scored.stamina=Math.min(scored.maxStamina,scored.stamina+23);
        effect(scored===player?"signed":"late",scored,.93);
        if(ticket.you===3||ticket.them===3){
          ticket.winner=scored.id;phase=scored===player?"win":"loss";return;
        }
      }else effect("unclaimed",ticket,.16);
      ticket.round++;
      var angle=ticket.round*2.399+(profileId==="courier"?.5:0);
      var p=inside((player.x+rival.x)/2+Math.sin(angle)*4.7,(player.z+rival.z)/2+Math.cos(angle)*4.7);
      ticket.x=p[0]*.84;ticket.z=p[1]*.84;ticket.at=time+5.8;
    }
    var time = 0, phase = "active", accumulator = 0, previousFlags = 0, pressedFlags = 0, buffered = 0, bufferUntil = 0;

    function effect(kind, actor, y) {
      effects.push({kind:kind,id:++effectId,time:time,x:actor.x,y:y,z:actor.z,yaw:actor.yaw});
    }
    function use(actor, amount) {
      if (actor.stamina < amount) return false;
      actor.stamina -= amount;
      actor.tiredUntil = time+.58;
      return true;
    }
    function damage(actor, amount, stagger) {
      actor.health = Math.max(0, actor.health-amount);
      if (actor.health <= 0) {
        actor.speed = 0;
        enter(actor,"down",0);
        phase = actor === rival ? "win" : "loss";
      } else if (stagger) enter(actor,"stagger",stagger);
    }
    function hit(attacker, target, weapon) {
      var range = horizontal(attacker,target),heavy=attacker===player&&attacker.heavy;
      if(heavy&&player.relic==="keys")effect("bluescreen",player,.16);
      if (range > weapon.reach || Math.cos(heading(attacker,target)-attacker.yaw) < weapon.aim) return;
      if (dodging(target)) {
        effect("dodge",target,.48);
        return;
      }
      var facing = Math.cos(heading(target,attacker)-target.yaw) > .1;
      if(target===player&&target.mode==="guard"&&facing&&time<=riposteUntil&&use(target,9)){
        riposteUntil=0;
        effect("parry",target,1.24);
        enter(attacker,"stagger",1.16);
        attacker.nextAttack=Math.max(attacker.nextAttack,time+1.32);
        return;
      }
      var stop=heavy&&attacker.relic==="signal"&&Arena.red(time);
      var shatter=heavy&&attacker.charge>=.999;
      if (target.mode === "guard" && facing&&!stop&&!shatter) {
        var absorbed = use(target,weapon.damage*.84);
        if (!absorbed) { target.stamina = 0; target.tiredUntil = time+.81; }
        effect(absorbed?"block":"break",target,1.12);
        damage(target,Math.ceil(weapon.damage*(absorbed?.13:.53)),absorbed?0:.44);
        return;
      }
      var committed = target.mode === "swing" || (target.mode === "windup" && fraction(target) >= .42);
      effect("hit",target,1.03);
      var stagger=committed?0:.33;
      if(stop){effect("red",target,1.48);stagger=1.38;}
      else if(heavy&&attacker.relic==="tuna"){effect("splash",target,.32);stagger=.97;}
      else if(shatter){effect("break",target,1.10);stagger=.62;}
      if(attacker.relic==="twins"){
        effect("suction",target,.68);
        attacker.stamina=Math.min(attacker.maxStamina,attacker.stamina+13);
        if(heavy)attacker.health=Math.min(attacker.maxHealth,attacker.health+10);
      }
      damage(target,weapon.damage,stagger);
    }
    function launch() {
      var dir = heading(player,rival);
      var x = player.x+.43*Math.sin(dir), z = player.z-.43*Math.cos(dir);
      var distance = Math.min(8.5,horizontal({x:x,z:z},rival));
      var duration = .28+distance*.060;
      projectile = {x:x,y:1.18,z:z,fromX:x,fromZ:z,dx:Math.sin(dir)*distance,dz:-Math.cos(dir)*distance,
        duration:duration,age:0,owner:player.id};
      if(!player.exo)globs--;
      effect("throw",player,1.10);
    }
    function moveProjectile() {
      if (!projectile) return;
      var p = projectile;
      p.age += STEP;
      var f = clamp(p.age/p.duration,0,1);
      p.x = p.fromX+p.dx*f; p.z = p.fromZ+p.dz*f;
      p.y = 1.18*(1-f)+Math.sin(Math.PI*f)*.92;
      if (f > .08 && p.y > .11 && p.y < 1.86 && horizontal(p,rival) <= .95 && !dodging(rival)) {
        effect("poison",p,p.y);
        rival.poisonTime = 6.2;
        damage(rival,4,.16);
        projectile = null;
      } else if (f >= 1) {
        effect("splat",p,.05);
        projectile = null;
      }
    }
    function locked(actor,other,flags){
      if (neutral(actor)) return;
      var attack=action(actor);
      actor.age += STEP;
      var f = fraction(actor);
      if (actor.mode === "windup") {
        if (actor === player || f < .48) face(actor,heading(actor,other),actor === player?9:5);
        if(actor.leap){
          var h=heading(actor,other),pace=5.1*Math.sin(Math.PI*f);
          move(actor,other,Math.sin(h)*pace*STEP,-Math.cos(h)*pace*STEP);
        }
        if(f>=1&&actor.heavy&&!actor.leap&&(flags&INPUT.heavy)&&actor.charge<1&&actor.stamina>.25){
          actor.charge=Math.min(1,actor.charge+STEP/.65);
          actor.stamina=Math.max(0,actor.stamina-STEP*18);
          actor.tiredUntil=time+.58;
          return;
        }
        if(f>=1){enter(actor,"swing",attack.swing);effect(actor.heavy?"heavy":"swing",actor,1.12);}
      } else if (actor.mode === "swing") {
        if (!actor.performed && f >= .43) {
          actor.performed = true;
          if(actor.weapon==="spectrum")effect("spectral-wave",actor,1.38);
          hit(actor,other,attack);
        }
        if (f >= 1 && phase === "active"&&actor.mode==="swing") enter(actor,"recover",attack.rest);
      } else if (actor.mode === "roll") {
        var pace = 5.5*(.72+.53*Math.sin(Math.PI*f));
        move(actor,other,actor.rollX*pace*STEP,actor.rollZ*pace*STEP);
        if (f >= 1) enter(actor,"recover",.10);
      } else {
        if (!actor.performed && actor.mode === "drink" && f >= .67) {
          actor.performed = true;
          flasks--;
          actor.health = Math.min(actor.maxHealth,actor.health+43);
          effect("flask",actor,1.48);
        }
        if (!actor.performed && actor.mode === "throw" && f >= .57) { actor.performed = true; launch(); }
        if(f>=1){
          if(actor===player){actor.heavy=false;actor.charge=0;actor.leap=false;}
          enter(actor,"idle");
        }
      }
    }
    function playerControl(flags, look) {
      var [x,z] = vector(flags,look), target = heading(player,rival), attack = WEAPONS[player.weapon];
      if (buffered & INPUT.roll && use(player,23)) {
        player.rollX = x || z ? x : -Math.sin(target);
        player.rollZ = x || z ? z : Math.cos(target);
        player.yaw = Math.atan2(player.rollX,-player.rollZ);
        enter(player,"roll",.57);
      } else if (buffered & INPUT.heavy && use(player,flags&INPUT.forward?40:34)) {
        player.heavy=true;player.leap=Boolean(flags&INPUT.forward);player.charge=0;
        enter(player,"windup",heavyAction(player).ready);
      } else if (buffered & INPUT.attack && use(player,attack.cost)) {
        enter(player,"windup",attack.ready);
      } else if (buffered & INPUT.flask && flasks && player.health <= player.maxHealth-.5) {
        enter(player,"drink",1.05);
      } else if (buffered & INPUT.glob && globs && !projectile && use(player,14)) {
        player.yaw = target;
        enter(player,"throw",.59);
      } else {
        // Touch taps can span only one input frame. Keep the same short counter window after release.
        var guarding=(Boolean(flags&INPUT.guard)||time<=riposteUntil)&&player.stamina>3;
        if(guarding&&guardTap&&time>=rearmAt){
          riposteUntil=time+.155;rearmAt=time+.47;
        }
        var pace=guarding?1.57:player.exo?5.2:4.15;
        if (guarding || x || z) face(player,guarding?target:Math.atan2(x,-z),guarding?13:16);
        if (x || z) move(player,rival,x*pace*STEP,z*pace*STEP);
        var next = guarding ? "guard" : player.speed > .02 ? "walk" : "idle";
        if (player.mode !== next) enter(player,next);
      }
      buffered = 0;
    }
    function rivalControl() {
      var angle = heading(rival,player), distance = horizontal(rival,player), attack = WEAPONS[rival.weapon];
      face(rival,angle,11);
      if (rival.mode === "guard" && time < rival.guardUntil) return;
      var threat = player.mode === "windup" && fraction(player) >= .30 &&
        distance < action(player).reach+.27 && Math.cos(heading(player,rival)-player.yaw) > .62;
      if (profile.defense && threat && time >= rival.nextDefense) {
        if (profile.defense === "guard" && rival.stamina >= 13) {
          rival.guardUntil = time+.62;
          rival.nextDefense = time+2.45;
          enter(rival,"guard");
          return;
        }
        if (profile.defense === "roll" && use(rival,19)) {
          // Alternate sides on each successful dodge while leaving an attack opening.
          var side = rival.dodgeSide === 1 ? -1 : 1;
          rival.dodgeSide = side;
          var away = .28, norm = Math.hypot(1,away);
          rival.rollX = (Math.cos(angle)*side-Math.sin(angle)*away)/norm;
          rival.rollZ = (Math.sin(angle)*side+Math.cos(angle)*away)/norm;
          rival.yaw = Math.atan2(rival.rollX,-rival.rollZ);
          rival.nextDefense = time+2.65;
          enter(rival,"roll",.50);
          return;
        }
      }
      if(ticket&&ticket.at-time<2.75&&!insideTicket(rival)){
        var track=heading(rival,ticket),pace=profile.pace*1.19;
        move(rival,player,Math.sin(track)*pace*STEP,-Math.cos(track)*pace*STEP);
        if(rival.mode!=="walk")enter(rival,"walk");
        return;
      }
      if (distance <= attack.reach*.92 && time >= rival.nextAttack && use(rival,attack.cost)) {
        rival.nextAttack = time + attack.ready + attack.swing + attack.rest + profile.interval;
        enter(rival,"windup",attack.ready);
      } else if (distance > attack.reach*.80&&!(ticket&&ticket.at-time<2.75&&insideTicket(rival))) {
        move(rival,player,Math.sin(angle)*profile.pace*STEP,-Math.cos(angle)*profile.pace*STEP);
        if (rival.mode !== "walk") enter(rival,"walk");
      } else if (rival.mode !== "idle") enter(rival,"idle");
    }
    function recover(actor) {
      if (actor.poisonTime > 0) {
        var poisoned = Math.min(STEP,actor.poisonTime);
        actor.poisonTime -= poisoned;
        damage(actor,poisoned*3.35,0);
      }
      if (phase === "active" && time >= actor.tiredUntil) {
        var rate = actor === player ? (actor.mode === "guard" ? 12 : 25) : 32;
        actor.stamina = Math.min(actor.maxStamina,actor.stamina+rate*STEP);
      }
    }
    function tick(flags, look) {
      time += STEP;
      player.speed = rival.speed = 0;
      if (pressedFlags) { buffered = pressedFlags; bufferUntil = time+.18; pressedFlags = 0; }
      if (time > bufferUntil) buffered = 0;
      while (effects.length && time-effects[0].time > .94) effects.shift();
      recover(player); if (phase !== "active") return;
      recover(rival); if (phase !== "active") return;
      moveProjectile(); if (phase !== "active") return;
      if (neutral(player)) playerControl(flags,look); else locked(player,rival,flags);
      guardTap=false;
      if (phase !== "active") return;
      if (neutral(rival)) rivalControl(); else locked(rival,player);
      if(phase==="active")stamp();
    }
    function step(dt, flags, viewYaw) {
      if (phase !== "active" || !Number.isFinite(dt) || dt <= 0) return;
      flags |= 0;
      pressedFlags |= flags & ~previousFlags & IMPULSES;
      if((flags&~previousFlags&INPUT.guard)!==0)guardTap=true;
      previousFlags = flags;
      accumulator += Math.min(.25,dt);
      var look = Number.isFinite(viewYaw) ? viewYaw : heading(player,rival);
      while (phase === "active" && accumulator >= STEP-.000000001) {
        accumulator -= STEP;
        tick(flags,look);
      }
    }
    function snapshot() {
      return {time:time,phase:phase,player:actorView(player),rival:actorView(rival),flasks:flasks,globs:globs,
        ticket:ticket?{...ticket,remaining:Math.max(0,ticket.at-time),inside:insideTicket(player)}:null,
        projectile:projectile?{x:projectile.x,y:projectile.y,z:projectile.z,owner:projectile.owner}:null,
        effects:effects.map(function(item){return {...item};})};
    }
    return Object.freeze({step:step,snapshot:snapshot});
  }
  return Object.freeze({create:create,appearance:readAppearance,INPUT:INPUT,RADIUS:RADIUS,WEAPONS:WEAPONS,PROFILES:PROFILES});
});
