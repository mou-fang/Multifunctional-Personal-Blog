/* ===== claudeOne :: abyss.js =====
 * 《深渊协议 (Protocol: Abyss)》主逻辑。读取 window.__ABYSS_DATA__。
 * 生命周期：window.__page_abyss = { mount, unmount }，遵循项目契约。
 * 渲染：固定步长累加器 + DPR 缩放 Canvas + 精灵位图缓存。
 */
(function (host) {
  "use strict";

  var D = host.__ABYSS_DATA__;
  var SPRITES = D.SPRITES;
  var CFG = D.CONFIG;
  var SFX = host.__ABYSS_SFX__; // 8-bit 合成音效引擎

  // ============ 模块级状态 ============
  var els = {};
  var container = null;
  var canvas = null, ctx = null;
  var rafId = null;
  var resizeObs = null;
  var ac = null;                  // AbortController
  var state = null;               // 运行时状态（每局重建）
  var meta = null;                // 局外存档（持久）
  var spriteCache = {};           // 精灵位图缓存（跨局复用）
  var pendingOptions = null;      // 升级待选
  var settings = { charId: "zero", startWeapon: "pistol", mapId: "ruins", diffId: "normal" };

  // ============ 小工具 ============
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function dist2(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
  function segmentDist2(x, y, ax, ay, bx, by) {
    var dx = bx - ax, dy = by - ay;
    var len2 = dx * dx + dy * dy;
    var t = len2 ? clamp(((x - ax) * dx + (y - ay) * dy) / len2, 0, 1) : 0;
    return dist2(x, y, ax + dx * t, ay + dy * t);
  }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function randInt(a, b) { return Math.floor(rand(a, b + 1)); }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function fmtTime(sec) {
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function toast(msg) { var C = host.ClaudeOne; if (C && C.toast) C.toast(msg, "info", 1800); }
  // 屏幕震动：取较强的覆盖，避免叠加爆表
  function addShake(mag, dur) {
    if (!state || !state.shake) return;
    if (mag > state.shake.mag) { state.shake.mag = mag; state.shake.dur = dur; state.shake.time = dur; }
    else if (dur > state.shake.time) { state.shake.time = dur; state.shake.dur = dur; }
  }

  // ============ 精灵位图缓存 ============
  // 每帧光栅化到一张小 canvas，drawImage 时按目标尺寸缩放（保持像素感）。
  function getSpriteFrame(name, frameIdx) {
    var sp = SPRITES[name];
    if (!sp) return null;
    var fi = frameIdx || 0;
    var key = name + ":" + fi;
    if (spriteCache[key]) return spriteCache[key];
    var c = document.createElement("canvas");
    c.width = sp.w; c.height = sp.h;
    var cx = c.getContext("2d");
    cx.imageSmoothingEnabled = false;
    var rows = sp.data[fi];
    if (!rows) rows = sp.data[0];
    for (var y = 0; y < sp.h; y++) {
      var row = rows[y];
      if (!row) continue;
      for (var x = 0; x < sp.w; x++) {
        var ch = row.charAt(x);
        if (ch === "." || ch === " ") continue;
        var col = sp.palette[ch];
        if (!col) continue;
        cx.fillStyle = col;
        cx.fillRect(x, y, 1, 1);
      }
    }
    spriteCache[key] = c;
    return c;
  }
  function spriteFrameCount(name) { var sp = SPRITES[name]; return sp ? sp.frames : 1; }
  function spriteFps(name) { var sp = SPRITES[name]; return sp ? sp.fps : 1; }

  // 绘制精灵（带缩放、翻转、旋转、全局alpha、染色叠加）
  function drawSprite(name, x, y, scale, opts) {
    opts = opts || {};
    var sp = SPRITES[name]; if (!sp) return;
    var fi = 0;
    if (sp.frames > 1 && !opts.frame) {
      fi = Math.floor((state.animTime * (sp.fps || 1)) % sp.frames);
    } else if (opts.frame != null) fi = opts.frame;
    var bmp = getSpriteFrame(name, fi);
    if (!bmp) return;
    var w = sp.w * scale, h = sp.h * scale;
    var dx = x - w / 2, dy = y - h / 2;
    ctx.save();
    if (opts.alpha != null) ctx.globalAlpha = opts.alpha;
    if (opts.rot) { ctx.translate(x, y); ctx.rotate(opts.rot); ctx.translate(-x, -y); }
    if (opts.flipX) { ctx.translate(x, y); ctx.scale(-1, 1); ctx.translate(-x, -y); }
    if (opts.tint) {
      // 白闪受击：先画精灵，再用 source-atop 叠色
      ctx.drawImage(bmp, Math.round(dx), Math.round(dy), Math.round(w), Math.round(h));
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = opts.tint;
      ctx.fillRect(Math.round(dx), Math.round(dy), Math.round(w), Math.round(h));
      ctx.globalCompositeOperation = "source-over";
    } else {
      ctx.drawImage(bmp, Math.round(dx), Math.round(dy), Math.round(w), Math.round(h));
    }
    ctx.restore();
  }

  // ============ Canvas 尺寸 ============
  function resizeCanvas() {
    if (!canvas) return;
    var parent = canvas.parentElement;
    var rect = parent.getBoundingClientRect();
    var dpr = host.devicePixelRatio || 1;
    if (host.ClaudeOneDevice) dpr = host.ClaudeOneDevice.canvasPixelRatio(dpr);
    canvas.width = Math.round(CFG.W * dpr);
    canvas.height = Math.round(CFG.H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = false;
  }

  // ============ 局外存档 ============
  var META_KEY = "claudeOne_abyss_meta";
  function defaultMeta() {
    return {
      frag: 0,
      upgrades: {},            // {id: level}
      unlockedChars: ["zero", "medic"],
      unlockedMaps: ["ruins"],
      unlockedDiffs: ["normal"],
      achievements: {},        // {id: true}
      stats: { kills: 0, runs: 0, bestTime: 0, bossesKilled: 0 },
    };
  }
  function loadMeta() {
    try {
      var raw = host.localStorage.getItem(META_KEY);
      if (!raw) { meta = defaultMeta(); return; }
      meta = Object.assign(defaultMeta(), JSON.parse(raw));
    } catch (e) { meta = defaultMeta(); }
  }
  function saveMeta() {
    try { host.localStorage.setItem(META_KEY, JSON.stringify(meta)); } catch (e) {}
  }
  function isUnlocked(kind, id) {
    if (kind === "char") return meta.unlockedChars.indexOf(id) >= 0;
    if (kind === "map") return meta.unlockedMaps.indexOf(id) >= 0;
    if (kind === "diff") return meta.unlockedDiffs.indexOf(id) >= 0;
    return true;
  }
  function metaUpgradeLevel(id) { return meta.upgrades[id] || 0; }
  function metaEffects() {
    var e = { atkPct: 0, atkspdPct: 0, rangePct: 0, crit: 0, critdmg: 0, speedPct: 0, lifesteal: 0, shield: 0, pickupPct: 0, hp: 0, gold: 0, reroll: 0, choices: 0, luckPct: 0, cdr: 0, startWeapon: null };
    D.META_UPGRADES.forEach(function (u) {
      var lvl = metaUpgradeLevel(u.id);
      if (lvl <= 0) return;
      var eff = u.effect(lvl);
      if (eff.atkPct) e.atkPct += eff.atkPct;
      if (eff.atkspdPct) e.atkspdPct += eff.atkspdPct;
      if (eff.rangePct) e.rangePct += eff.rangePct;
      if (eff.crit) e.crit += eff.crit;
      if (eff.critdmg) e.critdmg += eff.critdmg;
      if (eff.speedPct) e.speedPct += eff.speedPct;
      if (eff.lifesteal) e.lifesteal += eff.lifesteal;
      if (eff.shield) e.shield += eff.shield;
      if (eff.pickupPct) e.pickupPct += eff.pickupPct;
      if (eff.hp) e.hp += eff.hp;
      if (eff.gold) e.gold += eff.gold;
      if (eff.reroll) e.reroll += eff.reroll;
      if (eff.choices) e.choices += eff.choices;
      if (eff.luckPct) e.luckPct += eff.luckPct;
      if (eff.cdr) e.cdr += eff.cdr;
      if (eff.startWeapon) e.startWeapon = eff.startWeapon;
    });
    return e;
  }

  // ============ 运行时状态构造 ============
  function newState() {
    var ch = D.CHARACTERS.filter(function (c) { return c.id === settings.charId; })[0] || D.CHARACTERS[0];
    var mp = D.MAPS.filter(function (m) { return m.id === settings.mapId; })[0] || D.MAPS[0];
    var df = D.DIFFICULTIES.filter(function (d) { return d.id === settings.diffId; })[0] || D.DIFFICULTIES[0];
    var me = metaEffects();
    var s = {
      mode: "ready",          // ready|playing|paused|leveling|dead|cleared
      time: 0,                // 游戏内秒
      animTime: 0,            // 动画计时（暂停也走，可选）
      lastTime: 0,
      accumulator: 0,
      char: ch, map: mp, diff: df,
      camera: { x: (CFG.WORLD_W - CFG.W) / 2, y: (CFG.WORLD_H - CFG.H) / 2 },
      shake: { mag: 0, dur: 0, time: 0 }, // 屏幕震动：mag 强度像素，dur 持续秒
      player: {
        x: CFG.WORLD_W / 2, y: CFG.WORLD_H / 2, vx: 0, vy: 0,
        facing: 1, moveTime: 0, idleTime: 0,
        hp: ch.stats.hp, maxHp: ch.stats.hp + me.hp,
        level: 1, xp: 0, xpNeed: CFG.XP_CURVE(1),
        gold: me.gold, kills: 0,
        invuln: 0, flash: 0, shield: ch.stats.shield, shieldTimer: 0,
        regenTimer: 0, permaAtk: 0, // 失控实验体永久攻击
        levelBonuses: { crit: 0, atkspd: 1, speed: 1, range: 1 },
        buffs: [],             // {stat,val,dur}
        skillsX2: 0,           // 动量蓄能：下次技能 ×2 计数
      },
      stats: null,            // recalcStats 后填充
      weapons: [],            // {def, level, cd, ...runtime}
      passives: [],           // {def}
      relics: [],             // {def}
      logicModules: [],       // {def, cdTimer, state}
      enemies: [],
      projectiles: [],        // 玩家投射物
      enemyShots: [],         // 敌人投射物
      particles: [],
      pickups: [],            // 经验/金币/补给
      turrets: [],            // 逻辑模块召唤的炮塔
      spawnTimer: 0,
      bossTimer: 0,
      bossIndex: 0,
      activeBoss: null,
      endlessScale: 1,
      reroll: 1 + me.reroll,
      choices: 3 + me.choices,
      runStats: { damageTaken: 0, healingPicked: 0, goldTotal: me.gold, maxLevel: 1, evolvedThisRun: false, weaponsUsed: {} , logicCount: 0 },
      modifiers: {},          // 遗物全局修饰
      noHealRun: true,
    };
    // 初始武器
    var startW = settings.startWeapon || ch.startWeapon;
    addWeapon(s, startW);
    s.runStats.weaponsUsed[startW] = true;
    if (me.startWeapon && me.startWeapon !== startW) {
      addWeapon(s, me.startWeapon);
      s.runStats.weaponsUsed[me.startWeapon] = true;
    }
    recalcStats(s);
    s.player.hp = s.player.maxHp;
    return s;
  }

  // ============ 属性重算 ============
  function recalcStats(s) {
    var ch = s.char; var me = metaEffects();
    var previousShield = s.stats ? s.stats.shield : null;
    var bonuses = s.player.levelBonuses;
    var st = {
      hp: ch.stats.hp + me.hp,
      atk: ch.stats.atk * (1 + me.atkPct) * (1 + s.player.permaAtk),
      atkspd: ch.stats.atkspd * (1 + me.atkspdPct) * bonuses.atkspd,
      crit: ch.stats.crit + me.crit + bonuses.crit,
      critdmg: ch.stats.critdmg + me.critdmg,
      range: ch.stats.range * (1 + me.rangePct) * bonuses.range,
      proj: ch.stats.proj,
      cdr: ch.stats.cdr + me.cdr,
      luck: ch.stats.luck * (1 + me.luckPct),
      lifesteal: ch.stats.lifesteal + me.lifesteal,
      shield: ch.stats.shield + me.shield,
      speed: ch.stats.speed * (1 + me.speedPct) * bonuses.speed,
      pickupRange: me.pickupPct, // 磁吸/拾取范围加成倍率（0=基础）
    };
    // 被动道具
    s.passives.forEach(function (p) {
      var e = p.def.stat;
      if (e.atk) st.atk *= (1 + e.atk);
      if (e.atkspd) st.atkspd *= (1 + e.atkspd);
      if (e.crit) st.crit += e.crit;
      if (e.critdmg) st.critdmg += e.critdmg;
      if (e.range) st.range *= (1 + e.range);
      if (e.proj) st.proj += e.proj;
      if (e.cdr) st.cdr += e.cdr;
      if (e.luck) st.luck *= (1 + e.luck);
      if (e.lifesteal) st.lifesteal += e.lifesteal;
      if (e.shield) st.shield += e.shield;
      if (e.speed) st.speed *= (1 + e.speed);
      if (e.hp) st.hp += e.hp;
      if (e.pickupPct) st.pickupRange += e.pickupPct;
    });
    // 遗物修饰
    if (s.relics.some(function (r) { return r.def.id === "overload_core"; })) { st.atk *= 2; st.hp *= 0.5; }
    if (s.relics.some(function (r) { return r.def.id === "glass_cannon"; })) { st.atk *= 1.8; }
    if (s.relics.some(function (r) { return r.def.id === "time_rift"; })) { st.cdr -= 0.4; }
    if (s.relics.some(function (r) { return r.def.id === "paradox_ring"; })) { st.critdmg += 1.2; st.crit = Math.max(0, st.crit - 0.10); }
    if (s.relics.some(function (r) { return r.def.id === "ghost_gait"; })) { st.speed *= 1.4; }
    if (s.relics.some(function (r) { return r.def.id === "vampire_fang"; })) { st.lifesteal += 0.12; }
    if (s.relics.some(function (r) { return r.def.id === "resonance_core"; })) { st.atk *= (1 + 0.10 * s.logicModules.length); }
    // 临时 buff
    s.player.buffs.forEach(function (b) {
      if (b.stat === "atkspd") st.atkspd *= (1 + b.val);
      if (b.stat === "atk") st.atk *= (1 + b.val);
      if (b.stat === "speed") st.speed *= (1 + b.val);
    });
    // 深渊之心：每损失1%生命 +1% 伤害
    if (s.relics.some(function (r) { return r.def.id === "abyss_heart"; })) {
      var lost = clamp(1 - s.player.hp / s.player.maxHp, 0, 1);
      st.atk *= (1 + lost);
    }
    st.cdr = clamp(st.cdr, 0.2, 2);
    st.crit = clamp(st.crit, 0, 1);
    s.stats = st;
    if (s.player.maxHp !== st.hp) {
      var ratio = s.player.maxHp > 0 ? s.player.hp / s.player.maxHp : 1;
      s.player.maxHp = Math.max(1, Math.round(st.hp));
      s.player.hp = Math.min(s.player.maxHp, Math.round(s.player.maxHp * ratio));
    }
    // 属性刷新不补满已消耗的护盾；仅增加新获得的容量。
    if (previousShield === null) s.player.shield = st.shield;
    else s.player.shield += Math.max(0, st.shield - previousShield);
  }

  // ============ 武器管理 ============
  function addWeapon(s, wid) {
    var def = D.WEAPONS.filter(function (w) { return w.id === wid; })[0];
    if (!def) return;
    var existing = s.weapons.filter(function (w) { return w.def.id === wid; })[0];
    if (existing) { existing.level = Math.min(5, existing.level + 1); applyWeaponLevel(existing); return; }
    var w = { def: def, level: 1, cd: 0, runtime: {} };
    applyWeaponLevel(w);
    s.weapons.push(w);
  }
  function applyWeaponLevel(w) {
    var b = w.def.base;
    var VS = 2; // 视口缩放：基础半径/AoE 按视口从 480→960 翻倍同步放大
    w.runtime.dmg = b.dmg * (1 + (w.level - 1) * 0.25);
    w.runtime.rate = (b.rate || 1) * (1 + (w.level - 1) * 0.12);
    w.runtime.proj = (b.proj || 0) + (w.level >= 3 ? 1 : 0) + (w.level >= 5 ? 2 : 0);
    w.runtime.count = (b.count || 1) + (w.level >= 2 ? 1 : 0) + (w.level >= 4 ? 1 : 0);
    w.runtime.radius = (b.radius || 30) * VS * (1 + (w.level - 1) * 0.15);
    w.runtime.aoe = (b.aoe || 0) * VS * (1 + (w.level - 1) * 0.2);
    w.runtime.slow = b.slow || 0;
    w.runtime.range = b.range || 1;
    w.runtime.burn = b.burn || 0;
    w.runtime.knockback = b.knockback || 0;
    w.runtime.freeze = b.freeze || 0;
    w.runtime.pull = b.pull || 0;
    if (w.def.id === "pistol") { w.runtime.proj = (b.proj || 1) + (w.level >= 2 ? 1 : 0) + (w.level >= 4 ? 1 : 0); }
  }

  function addPassive(s, pid) {
    var def = D.PASSIVES.filter(function (p) { return p.id === pid; })[0];
    if (!def) return;
    var existing = s.passives.filter(function (p) { return p.def.id === pid; })[0];
    if (existing) return;
    s.passives.push({ def: def });
    recalcStats(s);
  }
  function addRelic(s, rid) {
    var def = D.RELICS.filter(function (r) { return r.id === rid; })[0];
    if (!def) return;
    if (s.relics.some(function (r) { return r.def.id === rid; })) return;
    s.relics.push({ def: def });
    recalcStats(s);
    applyRelicHooks(s, def);
  }
  function addLogicModule(s, mid) {
    var def = D.LOGIC_MODULES.filter(function (m) { return m.id === mid; })[0];
    if (!def) return;
    if (s.logicModules.some(function (m) { return m.def.id === mid; })) return;
    s.logicModules.push({ def: def, cdTimer: 0, state: { killsSince: 0, intervalTimer: 0 } });
    s.runStats.logicCount = s.logicModules.length;
    recalcStats(s);
  }

  function applyRelicHooks(s, def) {
    if (def.id === "lucky_coin") { s.modifiers.goldMul = (s.modifiers.goldMul || 1) * 2; s.modifiers.spawnMul = (s.modifiers.spawnMul || 1) * 1.3; }
    if (def.id === "sacrifice_pact") { s.modifiers.sacrifice = true; }
    if (def.id === "vampire_fang") { s.modifiers.noHeal = true; }
  }

  // 检查进化条件
  function checkEvolutions(s) {
    var results = [];
    D.EVOLUTIONS.forEach(function (evo) {
      if (s.weapons.some(function (w) { return w.def.id === evo.result; })) return; // 已进化
      var hasW = s.weapons.some(function (w) { return w.def.id === evo.weapon && w.level >= 5; });
      var hasP = s.passives.some(function (p) { return p.def.id === evo.passive; });
      if (hasW && hasP) results.push(evo);
    });
    return results;
  }
  function performEvolution(s, evo) {
    var widx = s.weapons.findIndex(function (w) { return w.def.id === evo.weapon; });
    if (widx < 0) return;
    s.weapons.splice(widx, 1);
    addWeapon(s, evo.result);
    var nw = s.weapons[s.weapons.length - 1];
    nw.level = 5; applyWeaponLevel(nw);
    s.runStats.evolvedThisRun = true;
    if (SFX) SFX.evolve();
    addShake(10, 0.5); // 进化震屏
    recalcStats(s);
  }

  // ============ 输入 ============
  var keys = {};
  var touch = { pointerId: null, active: false, dx: 0, dy: 0 };
  function onKeyDown(e) {
    if (!state) return;
    if (e.target && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var code = e.code;
    if (["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Space"].indexOf(code) >= 0 &&
        !(code === "Space" && e.target && e.target.tagName === "BUTTON")) e.preventDefault();
    keys[code] = true;
    if (e.repeat) return;
    if (code === "KeyP") { togglePause(); }
    if (code === "Escape") {
      if (els.canvasWrap?.classList.contains("is-fullscreen")) {
        if (!document.fullscreenElement && !document.webkitFullscreenElement) exitFullscreen();
      } else togglePause();
    }
    if (code === "KeyR") {
      if (state.mode === "playing" || state.mode === "paused" || state.mode === "dead" || state.mode === "cleared") {
        if (host.confirm("重新开始本局？")) restartRun();
      }
    }
    if (code === "KeyM") { if (SFX) { SFX.setEnabled(!SFX.isEnabled()); toast(SFX.isEnabled() ? "音效开" : "音效关"); } }
    if (code === "KeyF") { toggleFullscreen(); }
    if (state.mode === "leveling") {
      if (code === "Digit1" || code === "Numpad1") chooseOption(0);
      if (code === "Digit2" || code === "Numpad2") chooseOption(1);
      if (code === "Digit3" || code === "Numpad3") chooseOption(2);
      if (code === "Digit4" || code === "Numpad4") chooseOption(3);
    }
  }
  function onKeyUp(e) { keys[e.code] = false; }
  function onBlur() {
    keys = {}; touch.pointerId = null; touch.active = false; touch.dx = 0; touch.dy = 0;
    if (els.knob) els.knob.style.transform = "";
  }
  function readMoveVec() {
    var mx = 0, my = 0;
    if (keys["ArrowLeft"] || keys["KeyA"]) mx -= 1;
    if (keys["ArrowRight"] || keys["KeyD"]) mx += 1;
    if (keys["ArrowUp"] || keys["KeyW"]) my -= 1;
    if (keys["ArrowDown"] || keys["KeyS"]) my += 1;
    if (touch.active) { mx += touch.dx; my += touch.dy; }
    var len = Math.hypot(mx, my);
    if (len > 1) { mx /= len; my /= len; }
    return { x: mx, y: my, moving: len > 0.05 };
  }

  // ============ 游戏循环 ============
  function gameLoop(ts) {
    if (!state) { rafId = host.requestAnimationFrame(gameLoop); return; }
    if (!state.lastTime) state.lastTime = ts;
    var dt = Math.min(ts - state.lastTime, 500);
    state.lastTime = ts;
    state.animTime += dt / 1000;

    if (state.mode === "playing") {
      state.accumulator += dt;
      var steps = 0;
      while (state.accumulator >= CFG.FIXED_DT && steps < 5) {
        state.accumulator -= CFG.FIXED_DT;
        stepSim(CFG.FIXED_DT / 1000);
        steps++;
        if (state.mode !== "playing") break;
      }
    }
    render();
    syncHUD();
    rafId = host.requestAnimationFrame(gameLoop);
  }

  // ============ 模拟一步（固定步长）============
  function stepSim(dt) {
    if (!state || state.mode !== "playing") return;
    state.time += dt;
    var p = state.player;
    // 震动衰减
    if (state.shake.time > 0) { state.shake.time -= dt; if (state.shake.time <= 0) { state.shake.time = 0; state.shake.mag = 0; } }

    // 移动（世界坐标，受世界边界约束）
    var mv = readMoveVec();
    var slowMul = 1;
    if (p.slowTimer > 0) { p.slowTimer -= dt; slowMul = p.slow; } else { p.slow = 1; }
    var pvx = mv.x * 90 * state.stats.speed * slowMul;
    var pvy = mv.y * 90 * state.stats.speed * slowMul;
    p.x = clamp(p.x + pvx * dt, 8, CFG.WORLD_W - 8);
    p.y = clamp(p.y + pvy * dt, 8, CFG.WORLD_H - 8);
    if (mv.moving) { p.facing = mv.x < -0.1 ? -1 : (mv.x > 0.1 ? 1 : p.facing); p.moveTime += dt; p.idleTime = 0; }
    else { p.moveTime = 0; p.idleTime += dt; }
    // 相机锁定玩家居中（世界坐标），并夹到世界范围内
    state.camera.x = clamp(p.x - CFG.W / 2, 0, CFG.WORLD_W - CFG.W);
    state.camera.y = clamp(p.y - CFG.H / 2, 0, CFG.WORLD_H - CFG.H);

    // 计时器
    if (p.invuln > 0) p.invuln -= dt;
    if (p.flash > 0) p.flash -= dt;
    p.regenTimer += dt;
    p.shieldTimer += dt;
    // 护盾周期再生
    if (p.shield < state.stats.shield && p.shieldTimer > 6) { p.shieldTimer = 0; p.shield = Math.min(state.stats.shield, p.shield + 1); }
    // 医疗 AI 回血
    if (state.char.perk && state.char.perk.type === "regen") {
      if (p.regenTimer >= 1) { p.regenTimer = 0; healPlayer(state, state.char.perk.val, false); }
    }
    // buff 计时
    var buffCount = p.buffs.length;
    p.buffs = p.buffs.filter(function (b) { b.dur -= dt; return b.dur > 0; });
    if (p.buffs.length !== buffCount) recalcStats(state);

    // 献祭契约
    if (state.modifiers.sacrifice) {
      if (!p._sacTimer) p._sacTimer = 0;
      p._sacTimer += dt;
      if (p._sacTimer >= 60) { p._sacTimer -= 60; p.hp = Math.max(1, p.hp - p.maxHp * 0.10); p.permaAtk += 0.08; recalcStats(state); }
    }

    // 逻辑模块事件
    updateLogicModules(dt);

    // 武器
    sWeapons(dt);
    if (state.mode !== "playing") return;

    // 敌人 / 投射物 / 拾取 / 粒子 / 炮塔
    sEnemies(dt);
    if (state.mode !== "playing") return;
    sProjectiles(dt);
    if (state.mode !== "playing") return;
    sEnemyShots(dt);
    if (state.mode !== "playing") return;
    sPickups(dt);
    sTurrets(dt);
    sParticles(dt);

    // 地图机制
    sMapMechanic(dt);
    if (state.mode !== "playing") return;

    // 生成器
    sSpawner(dt);

    // Boss 计时
    sBossTimeline(dt);

    // 升级检测
    while (p.xp >= p.xpNeed) {
      p.xp -= p.xpNeed;
      p.level += 1;
      p.xpNeed = CFG.XP_CURVE(p.level);
      state.runStats.maxLevel = Math.max(state.runStats.maxLevel, p.level);
      onLevelUp();
      if (state.mode !== "playing") return; // 进入升级界面
    }
  }

  // ============ 武器逻辑 ============
  function sWeapons(dt) {
    var s = state, p = s.player;
    s.weapons.forEach(function (w) {
      if (s.mode !== "playing") return;
      w.cd -= dt * s.stats.atkspd;
      if (w.cd > 0) return;
      var kind = w.def.kind;
      if (kind === "projectile") fireProjectile(w);
      else if (kind === "homing") fireHoming(w);
      else if (kind === "orbit") { /* orbit 武器无 cd，持续旋转，在 updateEnemies 处理碰撞 */ }
      else if (kind === "beam") fireBeam(w);
      else if (kind === "aura") { /* aura 武器周期性伤害，cd 作为伤害 tick */ tickAura(w); }
      if (SFX && kind !== "orbit" && kind !== "aura") SFX.shoot(w.def.id);
      var interval = 1 / w.runtime.rate;
      w.cd = interval * s.stats.cdr;
    });
    // orbit 武器旋转角度
    s.weapons.forEach(function (w) {
      if (w.def.kind === "orbit") {
        w._angle = (w._angle || 0) + (w.def.base.rotSpeed || 2) * dt * s.stats.atkspd;
      }
    });
  }

  function nearestEnemy(x, y, maxDist) {
    var best = null, bd = maxDist ? maxDist * maxDist : Infinity;
    for (var i = 0; i < state.enemies.length; i++) {
      var e = state.enemies[i];
      if (e.dead) continue;
      var d = dist2(x, y, e.x, e.y);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  function rollDamage(base) {
    var s = state;
    var dmg = base * s.stats.atk;
    var crit = Math.random() < s.stats.crit;
    if (crit) dmg *= s.stats.critdmg;
    if (s.player.skillsX2 > 0) { dmg *= 2; s.player.skillsX2--; }
    return { dmg: dmg, crit: crit };
  }
  function dealDamage(enemy, baseDmg, src) {
    if (enemy.dead || state.mode !== "playing") return;
    var r = rollDamage(baseDmg);
    var dmg = r.dmg;
    // 护盾兵
    if (enemy.shieldHp > 0) {
      var absorbed = Math.min(enemy.shieldHp, dmg);
      enemy.shieldHp -= absorbed; dmg -= absorbed;
      enemy.flash = 0.1;
    }
    if (dmg > 0) {
      enemy.hp -= dmg;
      enemy.flash = 0.08;
      if (SFX) SFX.hit(r.crit);
      // 吸血
      if (state.stats.lifesteal > 0) healPlayer(state, dmg * state.stats.lifesteal, false);
    }
    spawnDamageText(enemy.x, enemy.y - enemy.size, Math.round(r.dmg), r.crit);
    if (enemy.hp <= 0) killEnemy(enemy, src);
    // 先完成敌人死亡与掉落，再结算反伤，避免结算后继续修改击杀结果。
    if (dmg > 0 && enemy.affix && enemy.affix.mod.thorns && src !== "reflect") {
      damagePlayer(enemy.affix.mod.thorns * dmg, "thorns");
    }
  }
  function killEnemy(e, src) {
    if (e.dead) return;
    e.dead = true;
    state.player.kills++;
    state.runStats.kills = state.player.kills;
    meta.stats.kills++;
    if (SFX && !e.isBoss) SFX.enemyDie();
    // 精英死亡小震
    if (e.isElite && !e.isBoss) addShake(3, 0.12);
    spawnDeathParticles(e);
    // 逻辑模块：kills_since
    state.logicModules.forEach(function (m) {
      if (m.def.cond.type === "kills_since") { m.state.killsSince++; }
    });
    // 复制体分裂
    if (e.affix && e.affix.mod.splitOnDeath) { splitEnemy(e); }
    else if (e.def.ai === "split" && !e._split) { splitEnemy(e); }
    // 掉落经验/金币
    var xpVal = e.def.xp * (state.map.xpMul || 1);
    var goldVal = e.def.gold * (state.modifiers.goldMul || 1);
    spawnPickup(e.x, e.y, "xp", xpVal);
    if (Math.random() < 0.35 * (goldVal > 0 ? 1 : 0)) spawnPickup(e.x, e.y, "gold", state.modifiers.goldMul || 1);
    // Boss 击杀
    if (e.isBoss) onBossKilled(e);
  }
  function splitEnemy(e) {
    var def = e.def;
    var n = (e.affix && e.affix.mod.splitOnDeath) ? (e.affix.mod.splitCount || 2) : (def.splitCount || 2);
    for (var i = 0; i < n; i++) {
      var ne = makeEnemy(def, e.x + rand(-10, 10), e.y + rand(-10, 10));
      ne.hp = (def.splitHpPct || 0.5) * def.hp * state.diff.hpMul * state.endlessScale;
      ne.maxHp = ne.hp;
      ne._split = true;
      ne.size = def.size * 0.7;
      state.enemies.push(ne);
    }
  }

  // ---- 各武器发射 ----
  function fireProjectile(w) {
    var s = state, p = s.player;
    var tgt = nearestEnemy(p.x, p.y, 520 * s.stats.range);
    var n = (w.runtime.proj || 1) + s.stats.proj;
    var baseAng = tgt ? Math.atan2(tgt.y - p.y, tgt.x - p.x) : (p.facing > 0 ? 0 : Math.PI);
    var spread = 0.18;
    for (var i = 0; i < n; i++) {
      var off = (i - (n - 1) / 2) * spread;
      var ang = baseAng + off;
      var isBig = w.def.id === "pistol" && w.level >= 5;
      state.projectiles.push({
        x: p.x, y: p.y, vx: Math.cos(ang) * (w.def.base.speed || 2.4) * 60 * 2, vy: Math.sin(ang) * (w.def.base.speed || 2.4) * 60 * 2,
        dmg: w.runtime.dmg, life: 1.2, pierce: w.level >= 3 ? 1 : 0, r: isBig ? 7 : 4,
        kind: w.def.id, slow: w.runtime.slow, aoe: isBig ? 22 : (w.runtime.aoe || 0), color: projColor(w.def.id), _hit: {}, trail: [],
      });
    }
  }
  function fireHoming(w) {
    var s = state, p = s.player;
    var n = (w.runtime.count || 1) + (w.def.base.proj ? 0 : 0) + s.stats.proj;
    if (w.def.id === "missile" || w.def.id === "carpet_bomb") n = (w.runtime.proj || 1) + s.stats.proj;
    for (var i = 0; i < n; i++) {
      var ang = rand(0, Math.PI * 2);
      var isBomb = w.def.id === "missile" || w.def.id === "carpet_bomb";
      state.projectiles.push({
        x: p.x, y: p.y, vx: Math.cos(ang) * 30, vy: Math.sin(ang) * 30,
        dmg: w.runtime.dmg, life: 3, homing: true, speed: (w.def.base.speed || 1.8) * 60 * 2,
        r: 3, kind: w.def.id, aoe: w.runtime.aoe || 14, color: projColor(w.def.id), _hit: {},
      });
    }
    // 天基炮阵（无人机5级）：额外全屏随机轰炸
    if (w.def.id === "laser_drone" && w.level >= 5) {
      for (var k = 0; k < 3; k++) {
        var tx = rand(s.camera.x + 20, s.camera.x + CFG.W - 20), ty = rand(s.camera.y + 20, s.camera.y + CFG.H - 20);
        state.projectiles.push({ x: tx, y: s.camera.y - 10, vx: 0, vy: 200, dmg: w.runtime.dmg * 1.5, life: 2, r: 4, kind: "orbital", aoe: 20, color: "#9ff", _hit: {} });
      }
    }
  }
  function fireBeam(w) {
    var s = state, p = s.player;
    var len = CFG.W * 1.5 * w.runtime.range * s.stats.range;
    var tgt = nearestEnemy(p.x, p.y, len);
    var ang = tgt ? Math.atan2(tgt.y - p.y, tgt.x - p.x) : (p.facing > 0 ? 0 : Math.PI);
    var isStar = w.def.id === "star_ray";
    if (isStar) {
      // 持续扫射：直接造成范围伤害
      sweepBeam(ang, w.runtime.dmg, 6, w.runtime.range);
      return;
    }
    var beams = w.level >= 3 ? 2 : 1;
    for (var i = 0; i < beams; i++) {
      var a = ang + (i === 0 ? 0 : 0.08);
      var thick = w.level >= 4 ? 9 : 6;
      state.projectiles.push({ beam: true, x: p.x, y: p.y, ang: a, len: len, dmg: w.runtime.dmg, life: 0.5, maxLife: 0.5, thick: thick, kind: w.def.id, _hit: {} });
    }
  }
  function sweepBeam(ang, dmg, thick, rangeMul) {
    var p = state.player;
    var len = CFG.W * 1.5 * rangeMul * state.stats.range;
    var ex = p.x + Math.cos(ang) * len, ey = p.y + Math.sin(ang) * len;
    state.enemies.forEach(function (e) {
      if (e.dead) return;
      var r = thick / 2 + e.size / 2;
      if (segmentDist2(e.x, e.y, p.x, p.y, ex, ey) <= r * r) dealDamage(e, dmg, "beam");
    });
    state.particles.push({ type: "beam", x: p.x, y: p.y, ang: ang, len: len, life: 0.2, maxLife: 0.2, thick: thick });
  }
  function tickAura(w) {
    var s = state, p = s.player;
    var r = w.runtime.radius * w.runtime.range * s.stats.range;
    state.enemies.forEach(function (e) {
      if (e.dead) return;
      if (dist2(p.x, p.y, e.x, e.y) < (r + e.size / 2) * (r + e.size / 2)) {
        dealDamage(e, w.runtime.dmg, "aura");
        if (w.runtime.slow) { e.slow = w.runtime.slow; e.slowTimer = 1.5; }
        if (w.runtime.burn) { e.burn = (e.burn || 0) + w.runtime.burn; e.burnTimer = 2; }
        if (w.def.id === "forcefield" && w.runtime.knockback) {
          var a = Math.atan2(e.y - p.y, e.x - p.x);
          e.x += Math.cos(a) * w.runtime.knockback * 6; e.y += Math.sin(a) * w.runtime.knockback * 6;
        }
        if (w.runtime.freeze) { e.frozen = Math.max(e.frozen || 0, w.runtime.freeze * 1.5); }
        // 命中爆光火花
        for (var k = 0; k < 3; k++) state.particles.push({ type: "spark", x: e.x, y: e.y, vx: rand(-40, 40), vy: rand(-40, 40), life: 0.3, maxLife: 0.3, color: auraSparkColor(w.def.id), r: 2 });
      }
    });
    // 脉冲光环（持续 0.4 秒，更明显）
    state.particles.push({ type: "auraPulse", x: p.x, y: p.y, r: r, life: 0.4, maxLife: 0.4, color: auraColor(w.def.id), kind: w.def.id });
  }
  function auraSparkColor(id) {
    return ({ flamer: "#ff9a2e", forcefield: "#5fc8ff", fusion_jet: "#ffcf52", permafrost: "#7fe6f5" })[id] || "#fff";
  }
  function projColor(id) {
    return ({ pistol: "#ffe680", needle: "#bff", missile: "#ff8", ice_lance: "#8ef", railgun: "#fff", star_ray: "#ffd", carpet_bomb: "#fa8", orbital: "#9ff" })[id] || "#fff";
  }
  function auraColor(id) {
    return ({ flamer: "rgba(255,120,40,0.18)", forcefield: "rgba(95,200,255,0.16)", fusion_jet: "rgba(255,180,60,0.22)", permafrost: "rgba(140,230,255,0.2)" })[id] || "rgba(255,255,255,0.12)";
  }

  // ============ 投射物更新 ============
  function sProjectiles(dt) {
    var s = state;
    for (var i = s.projectiles.length - 1; i >= 0; i--) {
      var pr = s.projectiles[i];
      pr.life -= dt;
      if (pr.life <= 0) { s.projectiles.splice(i, 1); continue; }
      if (pr.beam) {
        var ex = pr.x + Math.cos(pr.ang) * pr.len, ey = pr.y + Math.sin(pr.ang) * pr.len;
        for (var b = 0; b < s.enemies.length; b++) {
          var target = s.enemies[b];
          if (target.dead || pr._hit[target.id]) continue;
          var beamR = pr.thick / 2 + target.size / 2;
          if (segmentDist2(target.x, target.y, pr.x, pr.y, ex, ey) <= beamR * beamR) {
            pr._hit[target.id] = true;
            dealDamage(target, pr.dmg, "beam");
            if (s.mode !== "playing") return;
          }
        }
        continue;
      }
      if (pr.homing) {
        var tgt = nearestEnemy(pr.x, pr.y, 440);
        if (tgt) {
          var a = Math.atan2(tgt.y - pr.y, tgt.x - pr.x);
          var cur = Math.atan2(pr.vy, pr.vx);
          var na = cur + clamp(angleDiff(a, cur), -3 * dt, 3 * dt);
          pr.vx = Math.cos(na) * pr.speed; pr.vy = Math.sin(na) * pr.speed;
        }
      }
      var oldX = pr.x, oldY = pr.y;
      pr.x += pr.vx * dt; pr.y += pr.vy * dt;
      // 拖尾记录
      if (!pr.trail) pr.trail = [];
      pr.trail.push({ x: pr.x, y: pr.y });
      if (pr.trail.length > 6) pr.trail.shift();
      // 命中检测
      var hitOne = false;
      for (var j = 0; j < s.enemies.length; j++) {
        var e = s.enemies[j];
        if (e.dead || pr._hit[e.id]) continue;
        if (segmentDist2(e.x, e.y, oldX, oldY, pr.x, pr.y) <= (pr.r + e.size / 2) * (pr.r + e.size / 2)) {
          dealDamage(e, pr.dmg, "proj");
          if (s.mode !== "playing") return;
          pr._hit[e.id] = true;
          if (pr.aoe) aoeDamage(pr.x, pr.y, pr.aoe, pr.dmg * 0.6);
          if (pr.slow) { e.slow = pr.slow; e.slowTimer = 1.5; }
          hitOne = true;
          if (pr.pierce > 0) { pr.pierce--; } else { pr.life = 0; break; }
        }
      }
      if (pr.life <= 0 || pr.x < -60 || pr.x > CFG.WORLD_W + 60 || pr.y < -60 || pr.y > CFG.WORLD_H + 60) {
        if (pr.aoe && pr.life <= 0 && hitOne === false) { /* 未命中不爆炸 */ }
        s.projectiles.splice(i, 1);
      }
    }
    // orbit 武器碰撞
    s.weapons.forEach(function (w) {
      if (w.def.kind !== "orbit") return;
      var p = s.player;
      var cnt = w.runtime.count;
      var r = w.runtime.radius * w.runtime.range * s.stats.range;
      if (w.runtime.pull) {
        s.enemies.forEach(function (e) {
          if (e.dead) return;
          var d = Math.hypot(e.x - p.x, e.y - p.y);
          if (d > CFG.PLAYER_R && d < r + e.size / 2) {
            var pull = Math.min(d - CFG.PLAYER_R, w.runtime.pull * 40 * dt);
            e.x += (p.x - e.x) / d * pull; e.y += (p.y - e.y) / d * pull;
          }
        });
      }
      for (var k = 0; k < cnt; k++) {
        var a = w._angle + (k / cnt) * Math.PI * 2;
        var ox = p.x + Math.cos(a) * r, oy = p.y + Math.sin(a) * r;
        s.enemies.forEach(function (e) {
          if (e.dead) return;
          if (!e._orbitHit) e._orbitHit = {};
          if (e._orbitHit[w.def.id + k]) return;
          if (dist2(ox, oy, e.x, e.y) < (14 + e.size / 2) * (14 + e.size / 2)) {
            dealDamage(e, w.runtime.dmg, "orbit");
            e._orbitHit[w.def.id + k] = 0.4; // 命中冷却
          }
        });
      }
    });
    // orbit 命中冷却递减
    s.enemies.forEach(function (e) {
      if (!e._orbitHit) return;
      for (var k in e._orbitHit) { e._orbitHit[k] -= dt; if (e._orbitHit[k] <= 0) delete e._orbitHit[k]; }
    });
  }
  function angleDiff(a, b) {
    var d = a - b; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d;
  }
  function aoeDamage(x, y, r, dmg) {
    state.enemies.forEach(function (e) {
      if (e.dead) return;
      if (dist2(x, y, e.x, e.y) < (r + e.size / 2) * (r + e.size / 2)) dealDamage(e, dmg, "aoe");
    });
    state.particles.push({ type: "boom", x: x, y: y, r: r, life: 0.25, maxLife: 0.25 });
    addShake(Math.min(8, r * 0.06), 0.18); // AoE 中震
  }

  // ============ 敌人更新 ============
  function sEnemies(dt) {
    var s = state, p = s.player;
    var timeSlow = s.relics.some(function (r) { return r.def.id === "time_rift"; }) ? 0.85 : 1;
    for (var i = s.enemies.length - 1; i >= 0; i--) {
      if (s.mode !== "playing") return;
      var e = s.enemies[i];
      if (e.dead) { s.enemies.splice(i, 1); continue; }
      if (e.flash > 0) e.flash -= dt;
      if (e.frozen > 0) { e.frozen -= dt; continue; }
      if (e.slowTimer > 0) { e.slowTimer -= dt; } else { e.slow = 0; }
      if (e.burnTimer > 0) { e.burnTimer -= dt; e.hp -= (e.burn || 0) * dt; if (e.hp <= 0) { killEnemy(e, "burn"); continue; } } else { e.burn = 0; }
      var spd = e.speed * (e.slow ? e.slow : 1) * timeSlow;
      if (e.affix && e.affix.mod.speed) spd *= e.affix.mod.speed;
      // Boss 专属 AI
      if (e.isBoss) { bossAI(e, dt, spd); }
      else {
      // AI
      var ai = e.def.ai;
      if (ai === "chase" || ai === "suicide" || ai === "shield") {
        var a = Math.atan2(p.y - e.y, p.x - e.x);
        e.x += Math.cos(a) * spd * 50 * dt; e.y += Math.sin(a) * spd * 50 * dt;
        // 磁力机：吸引玩家
        if (e.def.pull) {
          var pd = Math.hypot(p.x - e.x, p.y - e.y);
          if (pd < 260 && pd > 8) {
            var pa = Math.atan2(e.y - p.y, e.x - p.x);
            p.x += Math.cos(pa) * e.def.pull * 22 * dt;
            p.y += Math.sin(pa) * e.def.pull * 22 * dt;
          }
        }
      } else if (ai === "ranged") {
        var d = Math.hypot(p.x - e.x, p.y - e.y);
        var desired = 240;
        var a2 = Math.atan2(p.y - e.y, p.x - e.x);
        if (d > desired + 10) { e.x += Math.cos(a2) * spd * 50 * dt; e.y += Math.sin(a2) * spd * 50 * dt; }
        else if (d < desired - 10) { e.x -= Math.cos(a2) * spd * 40 * dt; e.y -= Math.sin(a2) * spd * 40 * dt; }
        e.shotCd -= dt;
        if (e.shotCd <= 0) { e.shotCd = e.def.shotRate; if (e.def.lobbed) fireLobbedShot(e); else fireEnemyShot(e, a2); }
      } else if (ai === "teleport") {
        e.x += Math.cos(Math.atan2(p.y - e.y, p.x - e.x)) * spd * 40 * dt;
        e.y += Math.sin(Math.atan2(p.y - e.y, p.x - e.x)) * spd * 40 * dt;
        e.teleportCd -= dt;
        if (e.teleportCd <= 0) { e.teleportCd = e.def.teleportCd; var a3 = Math.atan2(p.y - e.y, p.x - e.x); e.x = p.x - Math.cos(a3) * 90; e.y = p.y - Math.sin(a3) * 90; }
      } else if (ai === "heal") {
        // 不主动接近玩家，而是游荡并治疗周围敌人
        e.wander = (e.wander || 0) + dt;
        if (e.wander > 2) { e.wander = 0; e.wx = rand(40, CFG.WORLD_W - 40); e.wy = rand(40, CFG.WORLD_H - 40); }
        var tx = e.wx || p.x, ty = e.wy || p.y;
        var a4 = Math.atan2(ty - e.y, tx - e.x);
        e.x += Math.cos(a4) * spd * 30 * dt; e.y += Math.sin(a4) * spd * 30 * dt;
        s.enemies.forEach(function (o) { if (o !== e && !o.dead && dist2(e.x, e.y, o.x, o.y) < e.def.healRange * 2 * e.def.healRange * 2) o.hp = Math.min(o.maxHp, o.hp + e.def.healRate * dt); });
      } else if (ai === "turret_eye") {
        e.shotCd -= dt;
        if (e.shotCd <= 0) { e.shotCd = e.def.laserRate; var a5 = Math.atan2(p.y - e.y, p.x - e.x); fireEnemyShot(e, a5, true); }
      } else if (ai === "split") {
        var a6 = Math.atan2(p.y - e.y, p.x - e.x);
        e.x += Math.cos(a6) * spd * 45 * dt; e.y += Math.sin(a6) * spd * 45 * dt;
      }
      }
      // 碰撞玩家
      var pd = dist2(e.x, e.y, p.x, p.y);
      var collR = e.size / 2 + CFG.PLAYER_R;
      if (pd < collR * collR) {
        if (!e.isBoss && e.def.ai === "suicide") { damagePlayer(e.dmg, "bomber"); if (s.mode === "playing") killEnemy(e, "suicide"); }
        else if (e.dmg > 0) damagePlayer(e.dmg * dt * 2, "touch");
        if (s.mode !== "playing") return;
        // 腐液史莱姆：碰撞减速玩家
        if (e.def.slowOnHit && !e._slowed) { p.slow = (p.slow || 1) * e.def.slowOnHit; p.slowTimer = 1.2; e._slowed = 0.6; }
      }
      // 史莱姆减速冷却递减
      if (e._slowed) { e._slowed -= dt; if (e._slowed <= 0) e._slowed = 0; }
      // 脉冲机：周期性范围脉冲伤害
      if (e.def.pulseRadius) {
        e._pulseCd = (e._pulseCd || 2) - dt;
        if (e._pulseCd <= 0) {
          e._pulseCd = 2.5;
          var pr = e.def.pulseRadius;
          if (dist2(e.x, e.y, p.x, p.y) < pr * pr) damagePlayer(enemyShotDamage(e, e.def.laserDmg || 10), "pulse");
          state.particles.push({ type: "boom", x: e.x, y: e.y, r: pr, life: 0.3, maxLife: 0.3, color: "#8cf" });
        }
      }
    }
    // 限制数量
    for (var c = 0; s.enemies.length > CFG.MAX_ENEMIES && c < s.enemies.length;) {
      if (s.enemies[c].isBoss) c++;
      else s.enemies.splice(c, 1);
    }
  }
  function enemyShotDamage(e, base) {
    return base * state.diff.dmgMul * state.endlessScale * (e.affix && e.affix.mod.dmg ? e.affix.mod.dmg : 1);
  }
  function fireEnemyShot(e, ang, isLaser) {
    var sp = isLaser ? 220 : 120;
    state.enemyShots.push({ x: e.x, y: e.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, dmg: enemyShotDamage(e, e.def.shotDmg || e.def.laserDmg || 6), life: isLaser ? 0.6 : 3, r: isLaser ? 3 : 2, isLaser: !!isLaser });
  }
  // 投手：抛物投射，从目标上方落下
  function fireLobbedShot(e) {
    var p = state.player;
    var tx = p.x, ty = p.y;
    var sx = e.x, sy = e.y - 120;
    var dx = tx - sx, dy = ty - sy;
    var t = 0.9; // 落地时间
    state.enemyShots.push({ x: sx, y: sy, vx: dx / t, vy: dy / t, dmg: enemyShotDamage(e, e.def.shotDmg || 9), life: t + 0.2, r: 3, isLaser: false, lobbed: true, spawnY: sy });
  }

  // Boss AI：根据 def.ai 类型行动
  function bossAI(e, dt, spd) {
    var s = state, p = s.player;
    var ai = e.def.ai;
    e.stateTimer = (e.stateTimer || 0) + dt;
    if (ai === "spider") {
      // 追击 + 周期召唤小蜘蛛
      var a = Math.atan2(p.y - e.y, p.x - e.x);
      e.x += Math.cos(a) * spd * 40 * dt; e.y += Math.sin(a) * spd * 40 * dt;
      e.summonCd -= dt;
      if (e.summonCd <= 0) { e.summonCd = e.def.summonRate; for (var k = 0; k < e.def.summonCount; k++) { var ne = makeEnemy(D.ENEMIES[e.def.summonType], e.x + rand(-20,20), e.y + rand(-20,20)); s.enemies.push(ne); } }
      // 周期发射蛛网
      e.shotCd -= dt;
      if (e.shotCd <= 0) { e.shotCd = 2.5; for (var f = 0; f < 8; f++) fireEnemyShot(e, (f / 8) * Math.PI * 2); }
    } else if (ai === "pope") {
      // 缓慢漂浮 + 全屏激光扫射 + 召唤（环绕玩家）
      e._angle = (e._angle || 0) + dt * 0.8;
      e.x = p.x + Math.cos(e._angle) * 90; e.y = p.y - 100 + Math.sin(e._angle * 1.3) * 40;
      e.x = clamp(e.x, 30, CFG.WORLD_W - 30); e.y = clamp(e.y, 30, CFG.WORLD_H - 30);
      e.shotCd -= dt;
      if (e.shotCd <= 0) { e.shotCd = e.def.laserRate; var baseA = Math.atan2(p.y - e.y, p.x - e.x); for (var l = -2; l <= 2; l++) fireEnemyShot(e, baseA + l * 0.18, true); }
      e.summonCd -= dt;
      if (e.summonCd <= 0) { e.summonCd = e.def.summonRate; for (var c = 0; c < e.def.summonCount; c++) { var ne2 = makeEnemy(D.ENEMIES[e.def.summonType], e.x + rand(-20,20), e.y + rand(-20,20)); s.enemies.push(ne2); } }
    } else if (ai === "train") {
      // 横穿玩家视口，沿途抛撒敌人
      e.x += e._dir * spd * 60 * dt;
      if (e.x > s.camera.x + CFG.W + 60) { e._dir = -1; e.y = p.y + rand(-80, 80); }
      if (e.x < s.camera.x - 60) { e._dir = 1; e.y = p.y + rand(-80, 80); }
      e.y = clamp(e.y, 30, CFG.WORLD_H - 30);
      e.summonCd -= dt;
      if (e.summonCd <= 0) { e.summonCd = 1 / e.def.dropRate; var ne3 = makeEnemy(D.ENEMIES[e.def.dropType], e.x, e.y + rand(-10,10)); s.enemies.push(ne3); }
      // 碰撞直接撞玩家
    } else if (ai === "protocol") {
      // 自适应：扫描玩家 build，复制最高属性方向 + 旋转弹幕（环绕玩家）
      e._angle = (e._angle || 0) + dt * 1.2;
      e.x = p.x + Math.cos(e._angle) * 120; e.y = p.y + Math.sin(e._angle) * 120;
      e.x = clamp(e.x, 40, CFG.WORLD_W - 40); e.y = clamp(e.y, 40, CFG.WORLD_H - 40);
      // 自适应：玩家暴击高则 Boss 也高暴击反伤；攻击高则更频繁射击
      var adaptShotRate = s.stats.atk > 2 ? 0.6 : 1.0;
      e.shotCd -= dt * (1 / adaptShotRate);
      if (e.shotCd <= 0) { e.shotCd = 0.8; var sa = e._angle; for (var b = 0; b < 12; b++) fireEnemyShot(e, sa + (b / 12) * Math.PI * 2, s.stats.crit > 0.3); }
      // 周期召唤混合敌人
      e.summonCd -= dt;
      if (e.summonCd <= 0) { e.summonCd = 6; for (var m = 0; m < 4; m++) { var types = ["infected","wraith","shielder","eye"]; var ne4 = makeEnemy(D.ENEMIES[pick(types)], e.x + rand(-30,30), e.y + rand(-30,30)); s.enemies.push(ne4); } }
    }
  }

  function sEnemyShots(dt) {
    var s = state, p = s.player;
    for (var i = s.enemyShots.length - 1; i >= 0; i--) {
      var sh = s.enemyShots[i];
      sh.life -= dt;
      if (sh.life <= 0) { s.enemyShots.splice(i, 1); continue; }
      var oldX = sh.x, oldY = sh.y;
      sh.x += sh.vx * dt; sh.y += sh.vy * dt;
      var r = sh.r + CFG.PLAYER_R;
      if (segmentDist2(p.x, p.y, oldX, oldY, sh.x, sh.y) <= r * r) { damagePlayer(sh.dmg, "shot"); s.enemyShots.splice(i, 1); if (s.mode !== "playing") return; continue; }
      if (sh.life <= 0 || sh.x < -40 || sh.x > CFG.WORLD_W + 40 || sh.y < -40 || sh.y > CFG.WORLD_H + 40) s.enemyShots.splice(i, 1);
    }
  }

  // ============ 玩家受伤/治疗 ============
  function damagePlayer(dmg, src) {
    var s = state, p = s.player;
    if (s.mode !== "playing") return;
    if (p.invuln > 0) return;
    // 幽灵步态静止无敌
    if (s.relics.some(function (r) { return r.def.id === "ghost_gait"; }) && p.idleTime > 1) return;
    // 玻璃大炮：护盾优先
    if (s.relics.some(function (r) { return r.def.id === "glass_cannon"; }) && p.shield <= 0) { p.hp = 0; }
    else if (p.shield > 0) { p.shield--; p.shieldTimer = 0; p.invuln = 0.6; p.flash = 0.2; }
    else { p.hp -= dmg; p.invuln = 0.4; p.flash = 0.2; s.runStats.damageTaken += dmg; }
    spawnHurtParticles(p.x, p.y);
    if (SFX) SFX.hurt();
    addShake(6, 0.25); // 受伤震屏
    // 逻辑模块 on_damaged
    s.logicModules.forEach(function (m) { if (m.def.cond.type === "on_damaged") tryTrigger(m); });
    if (s.relics.some(function (r) { return r.def.id === "abyss_heart"; })) recalcStats(s);
    if (p.hp <= 0) onPlayerDeath();
  }
  function healPlayer(s, amount, countsAsPickup) {
    if (s.modifiers.noHeal && countsAsPickup) return;
    if (countsAsPickup) { s.runStats.healingPicked += amount; s.noHealRun = false; }
    s.player.hp = Math.min(s.player.maxHp, s.player.hp + amount);
    if (s.relics.some(function (r) { return r.def.id === "abyss_heart"; })) recalcStats(s);
  }
  function onPlayerDeath() {
    state.mode = "dead";
    finishRun(false);
  }

  // ============ 拾取 ============
  function sPickups(dt) {
    var s = state, p = s.player;
    // 磁吸范围 = 基础 × (1 + 永久成长加成)；与武器攻击范围解耦
    var magnetR = CFG.MAGNET_R * (1 + (s.stats.pickupRange || 0));
    for (var i = s.pickups.length - 1; i >= 0; i--) {
      var pk = s.pickups[i];
      var d2 = dist2(pk.x, pk.y, p.x, p.y);
      if (d2 < magnetR * magnetR) {
        var a = Math.atan2(p.y - pk.y, p.x - pk.x);
        pk.x += Math.cos(a) * 200 * dt; pk.y += Math.sin(a) * 200 * dt;
      }
      var pr = CFG.PLAYER_R + 4;
      if (d2 < pr * pr) {
        if (pk.kind === "xp") { p.xp += pk.val; spawnPickupParticles(pk.x, pk.y, "#5ff"); if (SFX) SFX.pickupXp(); }
        else if (pk.kind === "gold") { p.gold += pk.val; s.runStats.goldTotal += pk.val; spawnPickupParticles(pk.x, pk.y, "#fc4"); if (SFX) SFX.pickupGold(); }
        else if (pk.kind === "heal") { healPlayer(s, pk.val, true); spawnPickupParticles(pk.x, pk.y, "#f88"); if (SFX) SFX.heal(); }
        else if (pk.kind === "crate") { openCrate(pk); }
        s.pickups.splice(i, 1);
      }
    }
  }
  function spawnPickup(x, y, kind, val) {
    if (kind === "gold" && val <= 0) return;
    state.pickups.push({ x: x, y: y, kind: kind, val: val, vx: rand(-30, 30), vy: rand(-30, 30), t: 0 });
  }
  function openCrate(pk) {
    var s = state;
    var gold = randInt(5, 15);
    s.player.gold += gold;
    s.runStats.goldTotal += gold;
    if (Math.random() < 0.5) healPlayer(s, s.player.maxHp * 0.15, true);
    spawnPickupParticles(pk.x, pk.y, "#fc4");
  }

  // ============ 粒子 ============
  function sParticles(dt) {
    var s = state;
    for (var i = s.particles.length - 1; i >= 0; i--) {
      var pt = s.particles[i];
      pt.life -= dt;
      if (pt.type === "text") { pt.y -= 20 * dt; pt.vy = (pt.vy || 0); }
      else if (pt.type === "spark") { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 60 * dt; }
      else if (pt.type === "beam" || pt.type === "aura" || pt.type === "boom") { /* 静态 */ }
      if (pt.life <= 0) s.particles.splice(i, 1);
    }
    if (s.particles.length > CFG.MAX_PARTICLES) s.particles.splice(0, s.particles.length - CFG.MAX_PARTICLES);
  }
  function spawnDeathParticles(e) {
    for (var i = 0; i < 8; i++) {
      state.particles.push({ type: "spark", x: e.x, y: e.y, vx: rand(-60, 60), vy: rand(-80, 20), life: rand(0.3, 0.6), maxLife: 0.6, color: e.def.color, r: 1 });
    }
  }
  function spawnHurtParticles(x, y) {
    for (var i = 0; i < 6; i++) state.particles.push({ type: "spark", x: x, y: y, vx: rand(-50, 50), vy: rand(-50, 50), life: 0.3, maxLife: 0.3, color: "#f88", r: 1 });
  }
  function spawnPickupParticles(x, y, col) {
    for (var i = 0; i < 4; i++) state.particles.push({ type: "spark", x: x, y: y, vx: rand(-30, 30), vy: rand(-30, 30), life: 0.25, maxLife: 0.25, color: col, r: 1 });
  }
  function spawnDamageText(x, y, val, crit) {
    if (state.particles.length > CFG.MAX_PARTICLES - 20) return;
    state.particles.push({ type: "text", x: x + rand(-6, 6), y: y, vy: -50, life: 1.0, maxLife: 1.0, text: "" + val, color: crit ? "#ffcf52" : "#fff", size: crit ? 14 : 10 });
  }

  // ============ 炮塔（逻辑模块）============
  function sTurrets(dt) {
    var s = state;
    for (var i = s.turrets.length - 1; i >= 0; i--) {
      var t = s.turrets[i];
      t.life -= dt; t.cd -= dt;
      if (t.life <= 0) { s.turrets.splice(i, 1); continue; }
      if (t.cd <= 0) {
        var tgt = nearestEnemy(t.x, t.y, 360);
        if (tgt) {
          var a = Math.atan2(tgt.y - t.y, tgt.x - t.x);
          s.projectiles.push({ x: t.x, y: t.y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, dmg: t.dmg, life: 1, r: 2, color: "#f88", _hit: {} });
          t.cd = 0.5;
        }
      }
    }
  }

  // ============ 地图机制 ============
  function sMapMechanic(dt) {
    var s = state, p = s.player;
    if (s.map.mechanic === "lava" && s.map.envDps) {
      // 熔岩矿井：移动中持续掉血（酷热），静止时在冷却区恢复
      if (p.moveTime > 0) {
        var heatDamage = s.map.envDps * dt;
        p.hp -= heatDamage;
        s.runStats.damageTaken += heatDamage;
        if (s.relics.some(function (r) { return r.def.id === "abyss_heart"; })) recalcStats(s);
        if (p.hp <= 0) onPlayerDeath();
        // 热浪粒子：玩家身边喷火
        if (Math.random() < 0.5) {
          state.particles.push({ type: "spark", x: p.x + rand(-8, 8), y: p.y + rand(-4, 8), vx: rand(-20, 20), vy: rand(-80, -30), life: 0.5, maxLife: 0.5, color: Math.random() < 0.5 ? "#ff6b5a" : "#ff9a2e", r: 2 });
        }
      } else {
        healPlayer(s, s.map.envDps * 1.5 * dt, false);
        // 静止时蓝色冷却脉冲提示
        s._lavaCoolPulse = (s._lavaCoolPulse || 0) + dt;
        if (s._lavaCoolPulse > 0.4) {
          s._lavaCoolPulse = 0;
          state.particles.push({ type: "auraPulse", x: p.x, y: p.y, r: 28, life: 0.6, maxLife: 0.6, color: "rgba(95,200,255,0.15)", kind: "permafrost" });
        }
      }
    }
    if (s.map.mechanic === "crates") {
      s._crateTimer = (s._crateTimer || 0) + dt;
      if (s._crateTimer > 8) { s._crateTimer = 0; spawnPickup(rand(s.camera.x + 40, s.camera.x + CFG.W - 40), rand(s.camera.y + 40, s.camera.y + CFG.H - 40), "crate", 1); }
    }
    if (s.map.mechanic === "data") {
      s._dataTimer = (s._dataTimer || 0) + dt;
      if (s._dataTimer > 6) { s._dataTimer = 0; spawnPickup(rand(s.camera.x + 40, s.camera.x + CFG.W - 40), rand(s.camera.y + 40, s.camera.y + CFG.H - 40), "heal", 10); }
    }
  }

  // ============ 生成器 ============
  function sSpawner(dt) {
    var s = state;
    s.spawnTimer -= dt;
    var baseRate = 1.2 - Math.min(0.9, s.time / 300); // 越久越快
    var interval = baseRate / (s.map.spawnMul * s.diff.spawnMul * (s.modifiers.spawnMul || 1));
    if (s.diff.endless && s.time > 1200) interval /= (1 + (s.time - 1200) / 600);
    if (s.spawnTimer <= 0) {
      s.spawnTimer = interval;
      var count = 1 + Math.floor(s.time / 60);
      count = Math.min(count, 6);
      for (var i = 0; i < count; i++) spawnEnemyAtEdge();
    }
  }
  function spawnEnemyAtEdge(forceType) {
    var s = state, p = s.player;
    // 在玩家当前视口的外围（世界坐标）生成
    var left = s.camera.x, top = s.camera.y;
    var right = left + CFG.W, bottom = top + CFG.H;
    var side = randInt(0, 3);
    var x, y;
    if (side === 0) { x = rand(left, right); y = top - CFG.SPAWN_MARGIN; }
    else if (side === 1) { x = right + CFG.SPAWN_MARGIN; y = rand(top, bottom); }
    else if (side === 2) { x = rand(left, right); y = bottom + CFG.SPAWN_MARGIN; }
    else { x = left - CFG.SPAWN_MARGIN; y = rand(top, bottom); }
    x = clamp(x, 0, CFG.WORLD_W); y = clamp(y, 0, CFG.WORLD_H);
    var typeKey = forceType || pickEnemyType();
    var def = D.ENEMIES[typeKey];
    if (!def) return;
    var e = makeEnemy(def, x, y);
    state.enemies.push(e);
  }
  function pickEnemyType() {
    var t = state.time;
    var pool = ["infected"];
    if (t > 20) pool.push("crawler");
    if (t > 40) pool.push("infected", "bomber");
    if (t > 70) pool.push("spitter", "wire");
    if (t > 100) pool.push("drone_enemy", "shade");
    if (t > 140) pool.push("wraith", "splitter", "slime");
    if (t > 180) pool.push("spiker", "wasp", "lobber");
    if (t > 230) pool.push("shielder", "healer", "mitosis", "egg");
    if (t > 290) pool.push("eye", "bulwark", "swarm_healer");
    if (t > 360) pool.push("phantom", "magnet", "prism", "pulsar");
    if (t > 440) pool.push("tank", "brute", "reaper", "mega_eye");
    if (t > 540) pool.push("cocoon", "apostle");
    if (t > 660) pool.push("tank", "brute", "reaper", "apostle", "mega_eye"); // 后期高密度
    return pick(pool);
  }
  var enemyIdCounter = 1;
  function makeEnemy(def, x, y, isElite) {
    var s = state;
    var hp = def.hp * s.diff.hpMul * s.endlessScale;
    var dmg = def.dmg * s.diff.dmgMul * s.endlessScale;
    var e = {
      id: enemyIdCounter++, def: def, x: x, y: y, hp: hp, maxHp: hp, dmg: dmg,
      speed: def.speed, size: def.size, flash: 0, dead: false,
      shieldHp: 0, slow: 0, slowTimer: 0, burn: 0, burnTimer: 0, frozen: 0,
      shotCd: rand(0.5, 2), teleportCd: def.teleportCd || 0, isElite: !!isElite, affix: null,
    };
    // 精英词缀
    var eliteChance = s.diff.eliteChance * (s.map.eliteChance || 0.05) / 0.05;
    if (!isElite && Math.random() < eliteChance * 0.1 && s.diff.affix) {
      e.affix = pick(D.ELITE_AFFIXES);
      e.hp *= (e.affix.mod.hp || 1); e.maxHp = e.hp;
      e.dmg *= (e.affix.mod.dmg || 1);
      e.shieldHp = (e.affix.mod.shieldHpMul ? (def.shieldHp || def.hp * 0.5) * e.affix.mod.shieldHpMul : (def.shieldHp || 0)) * s.diff.hpMul * s.endlessScale;
      e.isElite = true;
      e.size *= 1.3;
    } else if (def.shieldHp) {
      e.shieldHp = def.shieldHp * s.diff.hpMul * s.endlessScale;
    }
    return e;
  }

  // ============ Boss 时间线 ============
  function sBossTimeline(dt) {
    var s = state;
    if (s.bossIndex >= D.BOSSES.length) {
      // 无尽模式继续增强
      if (s.diff.endless) s.endlessScale += dt * 0.02;
      return;
    }
    var nextBoss = D.BOSSES[s.bossIndex];
    if (!s.activeBoss && s.time >= nextBoss.time) {
      spawnBoss(nextBoss);
    }
  }
  function spawnBoss(def) {
    var s = state, p = s.player;
    var hp = def.hp * s.diff.hpMul * (1 + s.time / 600);
    // 在玩家上方视口边缘生成（世界坐标）
    var bx = p.x, by = s.camera.y - 50;
    var b = {
      id: enemyIdCounter++, def: def, isBoss: true, x: bx, y: by,
      hp: hp, maxHp: hp, dmg: def.dmg * s.diff.dmgMul, speed: def.speed, size: def.size,
      flash: 0, dead: false, shotCd: 2, summonCd: def.summonRate || 5, state: 0, stateTimer: 0,
      _angle: 0, _dir: 1,
    };
    s.enemies.push(b);
    s.activeBoss = b;
    showBossBar(def.name);
    if (SFX) SFX.bossSpawn();
    addShake(14, 0.6); // Boss 出现大震
  }
  function onBossKilled(b) {
    var s = state;
    s.activeBoss = null;
    hideBossBar();
    meta.stats.bossesKilled++;
    if (SFX) SFX.bossKill();
    addShake(18, 0.8); // Boss 击杀超大震
    // 掉落遗物 + 大量经验
    spawnPickup(b.x, b.y, "xp", b.def.xp);
    for (var i = 0; i < 5; i++) spawnPickup(b.x + rand(-20, 20), b.y + rand(-20, 20), "gold", 10);
    // 随机遗物
    var availRelics = D.RELICS.filter(function (r) { return !s.relics.some(function (rr) { return rr.def.id === r.id; }); });
    if (availRelics.length) addRelic(s, pick(availRelics).id);
    // 击败隐藏 Boss
    s.bossIndex++;
    if (b.def.id === "protocol") { unlockAchievement("beat_protocol"); if (!s.diff.endless) finishRun(true); }
  }

  // ============ 逻辑模块事件总线 ============
  function updateLogicModules(dt) {
    var s = state;
    s.logicModules.forEach(function (m) {
      if (m.cdTimer > 0) m.cdTimer -= dt;
      var c = m.def.cond;
      if (c.type === "interval") {
        m.state.intervalTimer = (m.state.intervalTimer || 0) + dt;
        if (m.state.intervalTimer >= c.val) { m.state.intervalTimer = 0; tryTrigger(m); }
      } else if (c.type === "idle_for") {
        if (s.player.idleTime >= c.val) tryTrigger(m);
      } else if (c.type === "move_for") {
        if (s.player.moveTime >= c.val) tryTrigger(m);
      } else if (c.type === "hp_below") {
        if (s.player.hp / s.player.maxHp <= c.val) tryTrigger(m);
      } else if (c.type === "kills_since") {
        if (m.state.killsSince >= c.val) { m.state.killsSince = 0; tryTrigger(m); }
      }
    });
  }
  function tryTrigger(m) {
    if (m.cdTimer > 0) return;
    m.cdTimer = m.def.cd || 0;
    runLogicAction(m.def.action);
    spawnTriggerFx();
  }
  function runLogicAction(a) {
    var s = state, p = s.player;
    if (a.type === "shield") { p.shield = Math.max(p.shield, a.amount); p.shieldTimer = 0; if (a.buff) addBuff(a.buff); }
    else if (a.type === "shockwave") { aoeDamage(p.x, p.y, a.radius, p.maxHp * 0.1 + 20 * a.dmgMul); state.particles.push({ type: "boom", x: p.x, y: p.y, r: a.radius, life: 0.4, maxLife: 0.4, color: "#fff" }); addShake(12, 0.4); }
    else if (a.type === "spawn_turret") { s.turrets.push({ x: p.x, y: p.y, life: a.dur, cd: 0, dmg: a.dmg }); }
    else if (a.type === "next_skill_x2") { p.skillsX2 += 3; }
    else if (a.type === "heal") { healPlayer(s, p.maxHp * a.pct, false); }
    else if (a.type === "damage_burst") { if (a.buff) addBuff(a.buff); }
    else if (a.type === "freeze_aura") { s.enemies.forEach(function (e) { if (!e.dead && dist2(p.x, p.y, e.x, e.y) < a.radius * a.radius) e.frozen = a.dur; }); state.particles.push({ type: "aura", x: p.x, y: p.y, r: a.radius, life: 0.3, maxLife: 0.3, color: "rgba(140,230,255,0.4)" }); }
    else if (a.type === "gold_rain") { for (var i = 0; i < a.count; i++) spawnPickup(rand(state.camera.x + 20, state.camera.x + CFG.W - 20), rand(state.camera.y + 20, state.camera.y + CFG.H - 20), "gold", 1); }
  }
  function addBuff(b) {
    // b 形如 { atkspd: 1.5, dur: 3 }：取首个数值键作为属性，dur 单独存
    var dur = b.dur || 3;
    var keys = Object.keys(b).filter(function (k) { return k !== "dur"; });
    keys.forEach(function (k) { state.player.buffs.push({ stat: k, val: b[k], dur: dur }); });
    recalcStats(state);
  }
  function spawnTriggerFx() { for (var i = 0; i < 10; i++) state.particles.push({ type: "spark", x: state.player.x, y: state.player.y, vx: rand(-80, 80), vy: rand(-80, 80), life: 0.4, maxLife: 0.4, color: "#9ff", r: 1 }); }

  // ============ 升级 ============
  function onLevelUp() {
    var s = state;
    // 失控实验体
    if (s.char.perk && s.char.perk.type === "atk_per_level") { s.player.permaAtk += s.char.perk.val; recalcStats(s); }
    // 赌徒随机波动
    if (s.char.perk && s.char.perk.type === "random_per_level") { randomizeStat(s, s.char.perk.val); }
    // 特工暴击
    if (s.char.perk && s.char.perk.type === "crit_bonus" && s.player.level % s.char.perk.every === 0) { s.player.levelBonuses.crit += s.char.perk.val; recalcStats(s); }
    // 逻辑模块 on_level
    s.logicModules.forEach(function (m) { if (m.def.cond.type === "on_level") tryTrigger(m); });
    if (s.player.level >= 30) unlockAchievement("max_level");
    // 生成选项
    pendingOptions = genOptions();
    if (pendingOptions.length === 0) { return; }
    s.mode = "leveling";
    if (SFX) SFX.levelUp();
    renderLevelUp();
  }
  function randomizeStat(s, amt) {
    var keys = ["atk", "atkspd", "crit", "speed", "range"];
    var k = pick(keys);
    var delta = (Math.random() * 2 - 1) * amt;
    if (k === "atk") s.player.permaAtk += delta;
    else if (k === "crit") s.player.levelBonuses.crit += delta;
    else s.player.levelBonuses[k] *= (1 + delta);
    recalcStats(s);
  }
  function genOptions() {
    var s = state;
    var pool = [];
    // 进化优先
    var evos = checkEvolutions(s);
    evos.forEach(function (evo) {
      var res = D.WEAPONS.filter(function (w) { return w.id === evo.result; })[0];
      if (res) pool.push({ type: "evo", def: res, evo: evo, rarity: "evo" });
    });
    // 新武器（满 5 件前）
    if (s.weapons.length < 5) {
      D.WEAPONS.filter(function (w) { return !w._evolved && !s.weapons.some(function (sw) { return sw.def.id === w.id; }); }).forEach(function (w) {
        pool.push({ type: "weapon", def: w, rarity: "common" });
      });
    }
    // 武器升级
    s.weapons.filter(function (w) { return w.level < 5 && !w.def._evolved; }).forEach(function (w) {
      pool.push({ type: "weapon_up", w: w, rarity: w.level >= 3 ? "rare" : "common" });
    });
    // 被动
    D.PASSIVES.filter(function (p) { return !s.passives.some(function (sp) { return sp.def.id === p.id; }); }).forEach(function (p) {
      pool.push({ type: "passive", def: p, rarity: "common" });
    });
    // 遗物（概率）
    if (Math.random() < 0.4) {
      D.RELICS.filter(function (r) { return !s.relics.some(function (sr) { return sr.def.id === r.id; }); }).forEach(function (r) {
        pool.push({ type: "relic", def: r, rarity: r.rarity });
      });
    }
    // 逻辑模块（最多 6 个）
    if (s.logicModules.length < 6) {
      D.LOGIC_MODULES.filter(function (m) { return !s.logicModules.some(function (lm) { return lm.def.id === m.id; }); }).forEach(function (m) {
        pool.push({ type: "logic", def: m, rarity: "epic" });
      });
    }
    // 抽取 N 个（不重复）
    var n = Math.min(s.choices, pool.length);
    var out = [];
    var used = {};
    while (out.length < n && pool.length) {
      var idx = randInt(0, pool.length - 1);
      var opt = pool[idx];
      var key = opt.type + ":" + (opt.def ? opt.def.id : opt.w.def.id);
      if (used[key]) { pool.splice(idx, 1); continue; }
      used[key] = true; out.push(opt); pool.splice(idx, 1);
    }
    return out;
  }
  function chooseOption(i) {
    var s = state;
    if (s.mode !== "leveling" || !pendingOptions) return;
    var opt = pendingOptions[i];
    if (!opt) return;
    if (opt.type === "evo") { performEvolution(s, opt.evo); }
    else if (opt.type === "weapon") { addWeapon(s, opt.def.id); s.runStats.weaponsUsed[opt.def.id] = true; }
    else if (opt.type === "weapon_up") { opt.w.level++; applyWeaponLevel(opt.w); }
    else if (opt.type === "passive") { addPassive(s, opt.def.id); }
    else if (opt.type === "relic") { addRelic(s, opt.def.id); }
    else if (opt.type === "logic") { addLogicModule(s, opt.def.id); }
    pendingOptions = null;
    hideLevelUp();
    recalcStats(s);
    if (SFX && opt.type !== "evo") SFX.select();
    s.mode = "playing";
    s.player.invuln = 0.5;
    refreshSide();
  }
  function rerollOptions() {
    var s = state;
    if (s.reroll <= 0) return;
    s.reroll--;
    pendingOptions = genOptions();
    renderLevelUp();
  }

  // ============ 渲染 ============
  function render() {
    var s = state; if (!s) return;
    ctx.save();
    // 背景（屏幕空间，铺满视口）
    drawBackground(s);
    // 世界实体：应用相机偏移（含震动）
    ctx.save();
    var shakeX = 0, shakeY = 0;
    if (s.shake && s.shake.time > 0) {
      var k = s.shake.time / s.shake.dur; // 1→0 衰减
      var m = s.shake.mag * k;
      shakeX = (Math.random() * 2 - 1) * m;
      shakeY = (Math.random() * 2 - 1) * m;
    }
    ctx.translate(-Math.round(s.camera.x) + shakeX, -Math.round(s.camera.y) + shakeY);
    // 拾取
    s.pickups.forEach(drawPickup);
    // 粒子（底层：aura/beam/boom）
    s.particles.forEach(drawParticleUnder);
    // 持续光环（光环武器始终可见的范围环）
    drawPersistentAuras();
    // 炮塔
    s.turrets.forEach(drawTurret);
    // orbit 武器
    s.weapons.forEach(function (w) { if (w.def.kind === "orbit") drawOrbit(w); });
    // 敌人
    s.enemies.forEach(drawEnemy);
    // 玩家
    drawPlayer(s);
    // 投射物
    s.projectiles.forEach(drawProjectile);
    s.enemyShots.forEach(drawEnemyShot);
    // 粒子（上层：spark/text）
    s.particles.forEach(drawParticleOver);
    ctx.restore();
    ctx.restore();
  }

  function drawBackground(s) {
    var bg = s.map.bg;
    // 基础渐变（屏幕空间）
    var g = ctx.createLinearGradient(0, 0, 0, CFG.H);
    if (bg === "lava") { g.addColorStop(0, "#2a0a08"); g.addColorStop(1, "#1a0606"); }
    else if (bg === "data_sea") { g.addColorStop(0, "#04101a"); g.addColorStop(1, "#020812"); }
    else { g.addColorStop(0, "#0a0d16"); g.addColorStop(1, "#050810"); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, CFG.W, CFG.H);
    // 网格：随相机移动，营造世界空间感
    ctx.strokeStyle = "rgba(95,200,255,0.05)"; ctx.lineWidth = 1;
    var gx = -(s.camera.x % 32), gy = -(s.camera.y % 32);
    for (var x = gx; x < CFG.W; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CFG.H); ctx.stroke(); }
    for (var y = gy; y < CFG.H; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(CFG.W, y); ctx.stroke(); }
    // 地图特色（屏幕空间，带轻微视差）
    if (bg === "lava") drawLavaFx(s);
    else if (bg === "data_sea") drawDataFx(s);
    else drawRuinsFx(s);
    // 距离暗角
    var rg = ctx.createRadialGradient(CFG.W / 2, CFG.H / 2, CFG.H * 0.3, CFG.W / 2, CFG.H / 2, CFG.H * 0.8);
    rg.addColorStop(0, "rgba(0,0,0,0)"); rg.addColorStop(1, "rgba(0,0,0,0.5)");
    ctx.fillStyle = rg; ctx.fillRect(0, 0, CFG.W, CFG.H);
  }
  function drawRuinsFx(s) {
    // 远景建筑剪影（轻微视差：随相机反向缓动）
    var par = s.camera.x * 0.15;
    ctx.fillStyle = "rgba(20,30,50,0.6)";
    for (var i = 0; i < 10; i++) {
      var bx = ((i * 97 - par) % (CFG.W + 60) + CFG.W + 60) % (CFG.W + 60) - 30;
      var bh = 50 + (i * 53) % 70;
      ctx.fillRect(bx, CFG.H - bh, 34, bh);
      ctx.fillStyle = "rgba(255,200,80,0.3)";
      for (var w = 0; w < 3; w++) for (var h = 0; h < Math.floor(bh / 12); h++) {
        if ((i * 7 + w * 3 + h) % 4 === 0) ctx.fillRect(bx + 4 + w * 9, CFG.H - bh + 4 + h * 12, 4, 5);
      }
      ctx.fillStyle = "rgba(20,30,50,0.6)";
    }
  }
  function drawLavaFx(s) {
    // 熔岩光斑（屏幕空间，缓慢漂移）
    for (var i = 0; i < 6; i++) {
      var lx = (i * 97 + s.animTime * 20) % CFG.W;
      var ly = CFG.H - 10 - (i % 3) * 6;
      var rg = ctx.createRadialGradient(lx, ly, 0, lx, ly, 30);
      rg.addColorStop(0, "rgba(255,120,40,0.25)"); rg.addColorStop(1, "rgba(255,120,40,0)");
      ctx.fillStyle = rg; ctx.fillRect(lx - 30, ly - 30, 60, 60);
    }
  }
  function drawDataFx(s) {
    // 流光数据线
    for (var i = 0; i < 6; i++) {
      var y = (i * 45 + s.animTime * 60) % CFG.H;
      ctx.fillStyle = "rgba(95,200,255," + (0.04 + (i % 3) * 0.03) + ")";
      ctx.fillRect(0, y, CFG.W, 2);
    }
  }

  function drawPlayer(s) {
    var p = s.player;
    var sp = s.char.sprite;
    var scale = 1.6; // 增大主角显示尺寸
    var flash = p.flash > 0 && Math.floor(state.animTime * 30) % 2 === 0;
    // 玩家脚下阴影
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 16, 10, 3, 0, 0, Math.PI * 2); ctx.fill();
    drawSprite(sp, p.x, p.y, scale, { flipX: p.facing < 0, tint: flash ? "#fff" : null, alpha: p.invuln > 0 && Math.floor(state.animTime * 20) % 2 === 0 ? 0.5 : 1 });
    // 护盾光环
    if (p.shield > 0) {
      ctx.strokeStyle = "rgba(95,200,255,0.6)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(p.x, p.y, CFG.PLAYER_R + 4 + Math.sin(state.animTime * 4) * 1, 0, Math.PI * 2); ctx.stroke();
    }
    // 力场/光环武器可见
  }
  function drawOrbit(w) {
    var s = state; var p = s.player;
    var cnt = w.runtime.count; var r = w.runtime.radius * w.runtime.range * s.stats.range;
    var col = w.def.id === "black_saw" ? "#a25cff" : (w.def.id === "blade" ? "#cde" : "#5fc8ff");
    var glow = w.def.id === "black_saw" ? "#e0b8ff" : (w.def.id === "blade" ? "#fff" : "#bfefff");
    for (var k = 0; k < cnt; k++) {
      var a = w._angle + (k / cnt) * Math.PI * 2;
      var ox = p.x + Math.cos(a) * r, oy = p.y + Math.sin(a) * r;
      // 外辉光
      ctx.fillStyle = col; ctx.globalAlpha = 0.25;
      ctx.beginPath(); ctx.arc(ox, oy, 14, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      // 旋转锯片本体
      ctx.save();
      ctx.translate(ox, oy); ctx.rotate(a + state.animTime * 12);
      ctx.shadowColor = glow; ctx.shadowBlur = 10;
      ctx.fillStyle = col;
      // 十字锯齿
      ctx.fillRect(-10, -2, 20, 4); ctx.fillRect(-2, -10, 4, 20);
      // 对角斜锯
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-8, -2, 16, 4); ctx.fillRect(-2, -8, 4, 16);
      // 中心高亮
      ctx.shadowBlur = 0;
      ctx.fillStyle = glow;
      ctx.fillRect(-3, -3, 6, 6);
      ctx.fillStyle = "#fff";
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
  }
  function drawEnemy(e) {
    var sp = e.def.sprite;
    var scale = e.isBoss ? 2 : (e.isElite ? 1.4 : 1);
    var flash = e.flash > 0;
    drawSprite(sp, e.x, e.y, scale, { tint: flash ? "#fff" : (e.frozen > 0 ? "#8ef" : null) });
    // 精英光环
    if (e.isElite && e.affix) {
      ctx.strokeStyle = e.affix.color; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(e.x, e.y, e.size / 1.5 + Math.sin(state.animTime * 4) * 1, 0, Math.PI * 2); ctx.stroke();
    }
    // 护盾
    if (e.shieldHp > 0) {
      ctx.strokeStyle = "rgba(140,230,255,0.7)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(e.x, e.y - 2, e.size / 1.5 + 3, 0, Math.PI * 2); ctx.stroke();
    }
    // Boss 血条
    if (e.isBoss) {
      var bw = 40;
      ctx.fillStyle = "rgba(0,0,0,0.6)"; ctx.fillRect(e.x - bw / 2, e.y - e.size - 8, bw, 4);
      ctx.fillStyle = "#f66"; ctx.fillRect(e.x - bw / 2, e.y - e.size - 8, bw * (e.hp / e.maxHp), 4);
    }
  }
  function drawPickup(pk) {
    pk.t = (pk.t || 0);
    if (pk.kind === "xp") drawSprite(pk.val >= 5 ? "gem_big" : "gem_small", pk.x, pk.y, 1);
    else if (pk.kind === "gold") drawSprite("coin", pk.x, pk.y, 1);
    else if (pk.kind === "heal") { ctx.fillStyle = "#f88"; ctx.fillRect(pk.x - 2, pk.y - 2, 4, 4); ctx.fillStyle = "#fff"; ctx.fillRect(pk.x - 1, pk.y - 3, 2, 6); ctx.fillRect(pk.x - 3, pk.y - 1, 6, 2); }
    else if (pk.kind === "crate") drawSprite("crate", pk.x, pk.y, 1);
  }
  function drawProjectile(pr) {
    if (pr.beam) {
      var ex = pr.x + Math.cos(pr.ang) * pr.len, ey = pr.y + Math.sin(pr.ang) * pr.len;
      // 外层辉光
      ctx.strokeStyle = (pr.kind === "railgun" ? "#9cf" : "#fc6");
      ctx.lineWidth = pr.thick + 4; ctx.globalAlpha = 0.35;
      ctx.beginPath(); ctx.moveTo(pr.x, pr.y); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.globalAlpha = 1;
      // 核心光束
      ctx.strokeStyle = pr.kind === "railgun" ? "#fff" : "#ffd";
      ctx.lineWidth = pr.thick; ctx.shadowColor = "#9cf"; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.moveTo(pr.x, pr.y); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.shadowBlur = 0; return;
    }
    // 拖尾
    if (pr.trail && pr.trail.length > 1) {
      for (var t = 0; t < pr.trail.length - 1; t++) {
        var a = (t / pr.trail.length) * 0.5;
        ctx.globalAlpha = a;
        ctx.fillStyle = pr.color || "#fff";
        var tr = pr.r * (t / pr.trail.length) * 0.8;
        ctx.beginPath(); ctx.arc(pr.trail[t].x, pr.trail[t].y, Math.max(0.5, tr), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    // 弹体外辉光
    ctx.fillStyle = pr.color || "#fff";
    ctx.globalAlpha = 0.35;
    ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r + 2, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    // 弹体核心
    ctx.shadowColor = pr.color || "#fff"; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(pr.x, pr.y, pr.r, 0, Math.PI * 2); ctx.fill();
    // 高光点
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(pr.x - pr.r * 0.3, pr.y - pr.r * 0.3, pr.r * 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
  }
  function drawEnemyShot(sh) {
    var col = sh.isLaser ? "#ff4488" : "#ff8866";
    // 外光晕
    ctx.fillStyle = col; ctx.globalAlpha = 0.35;
    ctx.beginPath(); ctx.arc(sh.x, sh.y, sh.r + 3, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
    // 核心
    ctx.fillStyle = col;
    ctx.shadowColor = col; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(sh.x, sh.y, sh.r + 1, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    // 高光
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.arc(sh.x - 1, sh.y - 1, Math.max(0.5, sh.r * 0.4), 0, Math.PI * 2); ctx.fill();
  }
  function drawTurret(t) {
    // 炮塔脚下基座
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath(); ctx.ellipse(t.x, t.y + 6, 8, 2, 0, 0, Math.PI * 2); ctx.fill();
    drawSprite("turret", t.x, t.y, 1.4, { rot: state.animTime * 2 });
    // 顶部辉光指示存活时间
    var pulse = 0.4 + 0.6 * Math.sin(state.animTime * 6);
    ctx.fillStyle = "rgba(255,107,90," + pulse + ")";
    ctx.beginPath(); ctx.arc(t.x, t.y - 6, 3, 0, Math.PI * 2); ctx.fill();
  }
  function drawParticleUnder(pt) {
    if (pt.type === "aura") {
      var a = pt.life / pt.maxLife;
      ctx.fillStyle = pt.color || "rgba(255,255,255,0.15)";
      ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    } else if (pt.type === "auraPulse") {
      // 扩散冲击波环：边缘发亮，外圈渐隐
      var a = pt.life / pt.maxLife;
      var r = pt.r * (1 - a * 0.15); // 微微扩散
      // 内填充
      ctx.fillStyle = pt.color || "rgba(255,255,255,0.18)";
      ctx.globalAlpha = a * 0.6;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2); ctx.fill();
      // 边缘亮环
      var ringCol = ({ flamer: "#ff9a2e", forcefield: "#5fc8ff", fusion_jet: "#ffcf52", permafrost: "#7fe6f5" })[pt.kind] || "#fff";
      ctx.strokeStyle = ringCol; ctx.lineWidth = 3; ctx.globalAlpha = a;
      ctx.shadowColor = ringCol; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    } else if (pt.type === "boom") {
      var a2 = pt.life / pt.maxLife;
      ctx.strokeStyle = pt.color || "#ff8"; ctx.globalAlpha = a2; ctx.lineWidth = 3;
      ctx.shadowColor = pt.color || "#ff8"; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r * (1 - a2), 0, Math.PI * 2); ctx.stroke();
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
    }
  }
  // 持续绘制光环武器范围（让玩家始终能看见技能范围）
  function drawPersistentAuras() {
    var s = state, p = s.player;
    s.weapons.forEach(function (w) {
      if (w.def.kind !== "aura") return;
      var r = w.runtime.radius * w.runtime.range * s.stats.range;
      var col = ({ flamer: "rgba(255,154,46", forcefield: "rgba(95,200,255", fusion_jet: "rgba(255,207,82", permafrost: "rgba(140,230,255" })[w.def.id] || "rgba(255,255,255";
      // 呼吸式柔光内圈
      var pulse = 0.5 + 0.5 * Math.sin(state.animTime * 3);
      ctx.fillStyle = col + "," + (0.08 + pulse * 0.05) + ")";
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      // 旋转粒子环（沿圆周散点）
      var dots = 16;
      for (var k = 0; k < dots; k++) {
        var ang = state.animTime * 1.5 + (k / dots) * Math.PI * 2;
        var dx = p.x + Math.cos(ang) * r, dy = p.y + Math.sin(ang) * r;
        ctx.fillStyle = col + ",0.85)";
        ctx.fillRect(dx - 2, dy - 2, 4, 4);
      }
      // 内描边
      ctx.strokeStyle = col + ",0.5)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.stroke();
    });
  }
  function drawParticleOver(pt) {
    if (pt.type === "beam") {
      ctx.save(); ctx.translate(pt.x, pt.y); ctx.rotate(pt.ang);
      ctx.strokeStyle = "#fff"; ctx.globalAlpha = pt.life / pt.maxLife; ctx.lineWidth = pt.thick;
      ctx.shadowColor = "#9cf"; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(pt.len, 0); ctx.stroke();
      ctx.restore(); ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    } else if (pt.type === "spark") {
      ctx.fillStyle = pt.color || "#fff"; ctx.globalAlpha = pt.life / pt.maxLife;
      ctx.fillRect(pt.x, pt.y, pt.r || 1, pt.r || 1); ctx.globalAlpha = 1;
    } else if (pt.type === "text") {
      var a = pt.life / pt.maxLife;
      ctx.globalAlpha = a;
      ctx.font = "bold " + (pt.size || 10) + "px monospace"; ctx.textAlign = "center";
      // 黑色描边增强可读性
      ctx.lineWidth = 3; ctx.strokeStyle = "#000";
      ctx.strokeText(pt.text, pt.x, pt.y);
      ctx.fillStyle = pt.color || "#fff";
      ctx.fillText(pt.text, pt.x, pt.y);
      ctx.globalAlpha = 1; ctx.textAlign = "left";
    }
  }

  // ============ HUD 同步 ============
  function syncHUD() {
    var s = state; if (!s) return;
    var p = s.player;
    if (els.hpFill) els.hpFill.style.width = clamp(p.hp / p.maxHp * 100, 0, 100) + "%";
    if (els.hpTxt) els.hpTxt.textContent = Math.max(0, Math.ceil(p.hp)) + " / " + p.maxHp;
    if (els.xpFill) els.xpFill.style.width = clamp(p.xp / p.xpNeed * 100, 0, 100) + "%";
    if (els.xpTxt) els.xpTxt.textContent = "Lv." + p.level;
    if (els.time) els.time.textContent = fmtTime(s.time);
    if (els.gold) els.gold.textContent = Math.floor(p.gold);
    if (els.kills) els.kills.textContent = p.kills;
    if (els.shield) els.shield.textContent = p.shield;
    if (els.shieldChip) els.shieldChip.hidden = p.shield <= 0;
    if (s.activeBoss && els.bossFill) els.bossFill.style.width = clamp(s.activeBoss.hp / s.activeBoss.maxHp * 100, 0, 100) + "%";
  }
  function showBossBar(name) { if (els.bossbar) { els.bossbar.hidden = false; if (els.bossName) els.bossName.textContent = name; } }
  function hideBossBar() { if (els.bossbar) els.bossbar.hidden = true; }

  // ============ 升级界面渲染 ============
  function renderLevelUp() {
    var s = state;
    if (!pendingOptions || !pendingOptions.length) { s.mode = "playing"; return; }
    if (els.levelup) els.levelup.hidden = false;
    if (els.levelLv) els.levelLv.textContent = "Lv." + s.player.level + " 升级！";
    if (els.rerollN) els.rerollN.textContent = s.reroll;
    if (els.rerollBtn) els.rerollBtn.disabled = s.reroll <= 0;
    var html = pendingOptions.map(function (opt, i) {
      var icon = opt.def ? opt.def.icon : (opt.w ? opt.w.def.icon : "❓");
      var name = opt.def ? opt.def.name : (opt.w ? opt.w.def.name : "");
      var desc = opt.def ? opt.def.desc : (opt.w ? opt.w.def.levels[opt.w.level - 1] || opt.w.def.desc : "");
      var lvl = "", rarityCls = "abyss-card__rarity--" + (opt.rarity || "common"), rarityLabel = { common: "普通", rare: "稀有", epic: "史诗", evo: "进化" }[opt.rarity] || "普通";
      if (opt.type === "weapon_up") { lvl = "Lv." + opt.w.level + " → " + (opt.w.level + 1); desc = opt.w.def.levels[opt.w.level - 1] || opt.w.def.desc; }
      if (opt.type === "evo") { lvl = "终极进化"; }
      var cls = opt.type === "evo" ? "abyss-card abyss-card--evo" : "abyss-card";
      return '<button type="button" class="' + cls + '" data-abyss-opt="' + i + '">' +
        '<span class="abyss-card__icon">' + icon + '</span>' +
        '<span class="abyss-card__name">' + name + '</span>' +
        '<span class="abyss-card__rarity ' + rarityCls + '">' + rarityLabel + '</span>' +
        (lvl ? '<span class="abyss-card__lvl">' + lvl + '</span>' : '') +
        '<span class="abyss-card__desc">' + desc + '</span>' +
        '</button>';
    }).join("");
    if (els.cards) els.cards.innerHTML = html;
    // 绑定点击
    if (els.cards) {
      els.cards.querySelectorAll("[data-abyss-opt]").forEach(function (card) {
        card.addEventListener("click", function () { chooseOption(parseInt(card.getAttribute("data-abyss-opt"), 10)); }, { signal: ac.signal });
      });
    }
  }
  function hideLevelUp() { if (els.levelup) els.levelup.hidden = true; }

  // ============ 暂停 ============
  function togglePause() {
    var s = state; if (!s) return;
    if (s.mode === "playing") { onBlur(); s.mode = "paused"; s.lastTime = 0; if (els.pause) els.pause.hidden = false; if (SFX) SFX.pause(); }
    else if (s.mode === "paused") { s.mode = "playing"; s.lastTime = 0; if (els.pause) els.pause.hidden = true; if (SFX) SFX.resumeSnd(); }
  }

  // ============ 全屏模式 ============
  // 用 CSS .is-fullscreen 把 canvas 容器 fixed 铺满视口，z-index 极高避免与站点 header/player 冲突。
  // 同时尝试原生 Fullscreen API（可选，失败回退到 CSS 全屏）。
  function setFullscreenStyle(active) {
    els.canvasWrap?.classList.toggle("is-fullscreen", active);
    document.body.toggleAttribute("data-abyss-fullscreen-active", active);
  }
  function toggleFullscreen() {
    var wrap = els.canvasWrap;
    if (!wrap) return;
    if (wrap.classList.contains("is-fullscreen")) {
      exitFullscreen();
      return;
    }
    setFullscreenStyle(true);
    try {
      if (wrap.requestFullscreen) wrap.requestFullscreen().catch(function () {});
      else if (wrap.webkitRequestFullscreen) wrap.webkitRequestFullscreen();
    } catch (e) { /* The on-screen exit also works in the CSS fallback. */ }
  }
  function exitFullscreen() {
    var wrap = els.canvasWrap;
    if (!wrap) return;
    setFullscreenStyle(false);
    if (document.fullscreenElement === wrap) document.exitFullscreen?.().catch(function () {});
    else if (document.webkitFullscreenElement === wrap) document.webkitExitFullscreen?.();
  }
  function syncFullscreen() {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) setFullscreenStyle(false);
  }

  // ============ 结算 ============
  function finishRun(win) {
    var s = state;
    if (!s || s.finished) return;
    s.finished = true;
    s.mode = win ? "cleared" : "dead";
    hideLevelUp();
    if (els.pause) els.pause.hidden = true;
    if (SFX) { if (win) SFX.win(); else SFX.gameOver(); }
    // 计算碎片
    var frag = Math.floor((s.player.kills * 0.02) + (s.time / 60) * 3 + (s.bossIndex * 8) + (win ? 30 : 0));
    frag = Math.floor(frag * s.diff.fragMul);
    meta.frag += frag;
    meta.stats.runs++;
    meta.stats.bestTime = Math.max(meta.stats.bestTime, s.time);
    if (s.player.kills >= 100000) unlockAchievement("killer_100k");
    if (s.runStats.maxLevel >= 1 && s.runStats.damageTaken === 0 && s.bossIndex >= 1) unlockAchievement("flawless");
    if (s.runStats.evolvedThisRun && s.time <= 600) unlockAchievement("evo_10min");
    if (s.noHealRun && s.bossIndex >= 1) unlockAchievement("no_heal_boss");
    if (Object.keys(s.runStats.weaponsUsed).length === 1 && win) unlockAchievement("one_weapon");
    if (s.time >= 900) unlockAchievement("survive_15");
    if (s.runStats.goldTotal >= 5000) unlockAchievement("rich");
    if (s.runStats.logicCount >= 6) unlockAchievement("logic_master");
    unlockAchievement("first_blood");
    // 解锁角色/地图
    checkUnlocks(s);
    saveMeta();
    showResult(win, frag);
  }
  function showResult(win, frag) {
    var s = state;
    if (els.resultTitle) els.resultTitle.textContent = win ? "协议完成" : "已被同化";
    if (els.resultStats) els.resultStats.innerHTML =
      "<span>存活时间 <b>" + fmtTime(s.time) + "</b></span>" +
      "<span>击杀数 <b>" + s.player.kills + "</b></span>" +
      "<span>等级 <b>Lv." + s.player.level + "</b></span>" +
      "<span>金币 <b>" + Math.floor(s.player.gold) + "</b></span>" +
      "<span>击败 Boss <b>" + s.bossIndex + "</b></span>";
    if (els.resultFrag) els.resultFrag.textContent = frag;
    if (els.result) els.result.hidden = false;
  }
  function checkUnlocks(s) {
    // 重装士兵：存活 5 分钟
    if (s.time >= 300 && meta.unlockedChars.indexOf("heavy") < 0) { meta.unlockedChars.push("heavy"); toast("解锁角色：重装士兵"); }
    // 赌徒：累计 1000 杀
    if (meta.stats.kills >= 1000 && meta.unlockedChars.indexOf("gambler") < 0) { meta.unlockedChars.push("gambler"); toast("解锁角色：赌徒"); }
    // 失控实验体：通关一次
    if (s.mode === "cleared" && meta.unlockedChars.indexOf("mutant") < 0) { meta.unlockedChars.push("mutant"); toast("解锁角色：失控实验体"); }
    // 熔岩矿井：存活 8 分钟
    if (s.time >= 480 && meta.unlockedMaps.indexOf("lava") < 0) { meta.unlockedMaps.push("lava"); toast("解锁地图：熔岩矿井"); }
    // 数据海：累计 5000 杀
    if (meta.stats.kills >= 5000 && meta.unlockedMaps.indexOf("data_sea") < 0) { meta.unlockedMaps.push("data_sea"); toast("解锁地图：数据海"); }
    // 困难/噩梦/无限：通关普通后
    if (s.mode === "cleared") {
      if (meta.unlockedDiffs.indexOf("hard") < 0) meta.unlockedDiffs.push("hard");
      if (s.diff.id === "hard" && meta.unlockedDiffs.indexOf("nightmare") < 0) meta.unlockedDiffs.push("nightmare");
      if (s.diff.id === "nightmare" && meta.unlockedDiffs.indexOf("endless") < 0) meta.unlockedDiffs.push("endless");
    }
    if (meta.unlockedChars.length >= D.CHARACTERS.length) unlockAchievement("all_chars");
  }
  function unlockAchievement(id) {
    if (meta.achievements[id]) return;
    meta.achievements[id] = true;
    var a = D.ACHIEVEMENTS.filter(function (x) { return x.id === id; })[0];
    if (a) { meta.frag += a.reward; toast("成就解锁：" + a.name + " (+" + a.reward + " 碎片)"); }
    saveMeta();
  }

  // ============ 开始 / 重开 / 退出 ============
  function startRun() {
    onBlur(); pendingOptions = null;
    state = newState();
    state.mode = "ready";
    if (els.meta) els.meta.hidden = true;
    if (els.stage) els.stage.hidden = false;
    if (els.ready) els.ready.hidden = false;
    if (els.readyTitle) els.readyTitle.textContent = state.char.name + " · " + state.map.name;
    if (els.readySub) els.readySub.textContent = state.diff.name + " 模式 · " + state.weapons[0].def.name;
    refreshSide();
    hideLevelUp(); if (els.pause) els.pause.hidden = true; if (els.result) els.result.hidden = true;
    hideBossBar();
    if (host.ClaudeOneDevice?.isCompact()) els.canvasWrap?.scrollIntoView({ block: "start", behavior: "instant" });
  }
  function beginPlay() {
    if (!state) return;
    state.mode = "playing"; state.lastTime = 0;
    if (els.ready) els.ready.hidden = true;
    if (SFX) { SFX.resume(); SFX.start(); }
  }
  function restartRun() {
    if (!state) return;
    onBlur(); pendingOptions = null;
    state = newState();
    state.mode = "playing";
    hideLevelUp(); if (els.pause) els.pause.hidden = true; if (els.result) els.result.hidden = true; if (els.ready) els.ready.hidden = true;
    hideBossBar(); refreshSide();
  }
  function quitToMenu() {
    exitFullscreen();
    onBlur(); pendingOptions = null;
    state = null;
    if (els.stage) els.stage.hidden = true;
    if (els.meta) els.meta.hidden = false;
    renderMeta();
  }

  // ============ 侧栏刷新 ============
  function refreshSide() {
    if (!state || !els.side) return;
    var s = state;
    if (els.sideChar) els.sideChar.innerHTML = '<div class="abyss-side__name">' + s.char.name + '</div><div class="abyss-side__sub">Lv.' + s.player.level + ' · ' + s.diff.name + '</div>';
    if (els.sideWeapons) els.sideWeapons.innerHTML = s.weapons.length ? s.weapons.map(function (w) { return '<div class="abyss-side__item"><span class="abyss-side__item-icon">' + w.def.icon + '</span>' + w.def.name + '<span class="abyss-side__item-lvl">Lv' + w.level + '</span></div>'; }).join("") : '<div class="abyss-side__empty">无</div>';
    if (els.sidePassives) els.sidePassives.innerHTML = s.passives.length ? s.passives.map(function (p) { return '<div class="abyss-side__item"><span class="abyss-side__item-icon">' + p.def.icon + '</span>' + p.def.name + '</div>'; }).join("") : '<div class="abyss-side__empty">无</div>';
    if (els.sideRelics) els.sideRelics.innerHTML = s.relics.length ? s.relics.map(function (r) { return '<div class="abyss-side__item"><span class="abyss-side__item-icon">' + r.def.icon + '</span>' + r.def.name + '</div>'; }).join("") : '<div class="abyss-side__empty">无</div>';
    if (els.sideLogic) els.sideLogic.innerHTML = s.logicModules.length ? s.logicModules.map(function (m) { return '<div class="abyss-side__item"><span class="abyss-side__item-icon">' + m.def.icon + '</span>' + m.def.name + '</div>'; }).join("") : '<div class="abyss-side__empty">无</div>';
    if (els.sideStats) els.sideStats.innerHTML = renderStatList(s);
  }
  function renderStatList(s) {
    var st = s.stats;
    var rows = [
      ["攻击", "×" + st.atk.toFixed(2)], ["攻速", "×" + st.atkspd.toFixed(2)],
      ["暴击", (st.crit * 100).toFixed(0) + "%"], ["暴伤", "×" + st.critdmg.toFixed(2)],
      ["范围", "×" + st.range.toFixed(2)], ["投射", "+" + st.proj],
      ["冷却", "×" + st.cdr.toFixed(2)], ["幸运", "×" + st.luck.toFixed(2)],
      ["吸血", (st.lifesteal * 100).toFixed(0) + "%"], ["护盾", st.shield],
      ["移速", "×" + st.speed.toFixed(2)], ["吸收", "×" + (1 + (st.pickupRange || 0)).toFixed(2)],
      ["生命", st.hp],
    ];
    return rows.map(function (r) { return '<div class="abyss-side__stat">' + r[0] + ' <b>' + r[1] + '</b></div>'; }).join("");
  }

  // ============ 预备菜单渲染 ============
  function renderMeta() {
    renderFrag();
    renderCharList();
    renderWeaponList();
    renderMapList();
    renderDiffList();
    renderGrow();
    renderAchv();
    renderHelp();
    updateStartHint();
  }
  function renderFrag() { if (els.frag) els.frag.textContent = meta.frag; }
  function renderCharList() {
    if (!els.charList) return;
    els.charList.innerHTML = D.CHARACTERS.map(function (c) {
      var unlocked = isUnlocked("char", c.id);
      var sel = settings.charId === c.id;
      return '<button class="abyss-pick' + (sel ? " is-selected" : "") + (!unlocked ? " is-locked" : "") + '" data-abyss-char="' + c.id + '" ' + (!unlocked ? "disabled" : "") + ">" +
        '<span class="abyss-pick__icon">' + charEmoji(c.id) + '</span>' +
        '<span class="abyss-pick__body"><span class="abyss-pick__name">' + c.name + (unlocked ? "" : " 🔒") + '</span>' +
        '<span class="abyss-pick__desc">' + c.desc + '</span></span>' +
        (!unlocked ? '<span class="abyss-pick__lock">' + c.unlock + '</span>' : "") +
        "</button>";
    }).join("");
    els.charList.querySelectorAll("[data-abyss-char]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.disabled) return;
        settings.charId = b.getAttribute("data-abyss-char");
        var ch = D.CHARACTERS.filter(function (c) { return c.id === settings.charId; })[0];
        settings.startWeapon = ch.startWeapon;
        renderCharList(); renderWeaponList(); updateStartHint();
      }, { signal: ac.signal });
    });
  }
  function renderWeaponList() {
    if (!els.weaponList) return;
    var pool = D.WEAPONS.filter(function (w) { return !w._evolved; });
    els.weaponList.innerHTML = pool.map(function (w) {
      var sel = settings.startWeapon === w.id;
      return '<button class="abyss-pick' + (sel ? " is-selected" : "") + '" data-abyss-weapon="' + w.id + '">' +
        '<span class="abyss-pick__icon">' + w.icon + '</span>' +
        '<span class="abyss-pick__body"><span class="abyss-pick__name">' + w.name + '</span>' +
        '<span class="abyss-pick__desc">' + w.desc + '</span></span></button>';
    }).join("");
    els.weaponList.querySelectorAll("[data-abyss-weapon]").forEach(function (b) {
      b.addEventListener("click", function () {
        settings.startWeapon = b.getAttribute("data-abyss-weapon");
        renderWeaponList(); updateStartHint();
      }, { signal: ac.signal });
    });
  }
  function renderMapList() {
    if (!els.mapList) return;
    els.mapList.innerHTML = D.MAPS.map(function (m) {
      var unlocked = isUnlocked("map", m.id);
      var sel = settings.mapId === m.id;
      return '<button class="abyss-pick' + (sel ? " is-selected" : "") + (!unlocked || m.soon ? " is-locked" : "") + '" data-abyss-map="' + m.id + '" ' + (!unlocked || m.soon ? "disabled" : "") + ">" +
        '<span class="abyss-pick__icon">' + mapEmoji(m.id) + '</span>' +
        '<span class="abyss-pick__body"><span class="abyss-pick__name">' + m.name + (m.soon ? " · 敬请期待" : (unlocked ? "" : " 🔒")) + '</span>' +
        '<span class="abyss-pick__desc">' + m.desc + '</span></span></button>';
    }).join("");
    els.mapList.querySelectorAll("[data-abyss-map]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.disabled) return;
        settings.mapId = b.getAttribute("data-abyss-map");
        renderMapList();
      }, { signal: ac.signal });
    });
  }
  function renderDiffList() {
    if (!els.diffList) return;
    els.diffList.innerHTML = D.DIFFICULTIES.map(function (d) {
      var unlocked = isUnlocked("diff", d.id);
      var sel = settings.diffId === d.id;
      return '<button class="abyss-pick' + (sel ? " is-selected" : "") + (!unlocked ? " is-locked" : "") + '" data-abyss-diff="' + d.id + '" ' + (!unlocked ? "disabled" : "") + ">" +
        '<span class="abyss-pick__icon">' + diffEmoji(d.id) + '</span>' +
        '<span class="abyss-pick__body"><span class="abyss-pick__name">' + d.name + (unlocked ? "" : " 🔒") + '</span>' +
        '<span class="abyss-pick__desc">' + d.desc + '</span></span></button>';
    }).join("");
    els.diffList.querySelectorAll("[data-abyss-diff]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.disabled) return;
        settings.diffId = b.getAttribute("data-abyss-diff");
        renderDiffList();
      }, { signal: ac.signal });
    });
  }
  function renderGrow() {
    if (!els.grow) return;
    els.grow.innerHTML = D.META_UPGRADES.map(function (u) {
      var lvl = metaUpgradeLevel(u.id);
      var maxed = lvl >= u.max;
      var cost = maxed ? 0 : u.cost(lvl);
      var can = !maxed && meta.frag >= cost;
      return '<div class="abyss-growcard">' +
        '<div class="abyss-growcard__head"><span class="abyss-growcard__icon">' + u.icon + '</span><span class="abyss-growcard__name">' + u.name + '</span></div>' +
        '<div class="abyss-growcard__desc">' + u.desc + '</div>' +
        '<div class="abyss-growcard__lvl">等级 ' + lvl + ' / ' + u.max + '</div>' +
        '<button class="abyss-growcard__btn" data-abyss-grow="' + u.id + '" ' + (!can ? "disabled" : "") + ">" + (maxed ? "已满级" : ("升级 · " + cost + " 碎片")) + "</button>" +
        "</div>";
    }).join("");
    els.grow.querySelectorAll("[data-abyss-grow]").forEach(function (b) {
      b.addEventListener("click", function () {
        if (b.disabled) return;
        var id = b.getAttribute("data-abyss-grow");
        var u = D.META_UPGRADES.filter(function (x) { return x.id === id; })[0];
        var lvl = metaUpgradeLevel(id);
        if (lvl >= u.max) return;
        var cost = u.cost(lvl);
        if (meta.frag < cost) return;
        meta.frag -= cost; meta.upgrades[id] = lvl + 1; saveMeta();
        renderGrow(); renderFrag();
      }, { signal: ac.signal });
    });
  }
  function renderAchv() {
    if (!els.achv) return;
    els.achv.innerHTML = D.ACHIEVEMENTS.map(function (a) {
      var done = !!meta.achievements[a.id];
      return '<div class="abyss-achvcard' + (done ? " is-done" : "") + '">' +
        '<div class="abyss-achvcard__icon">' + a.icon + '</div>' +
        '<div class="abyss-achvcard__body"><div class="abyss-achvcard__name">' + a.name + '</div>' +
        '<div class="abyss-achvcard__desc">' + a.desc + '</div>' +
        '<div class="abyss-achvcard__reward">+' + a.reward + ' 碎片</div></div></div>';
    }).join("");
  }
  function renderHelp() {
    if (!els.help) return;
    els.help.innerHTML =
      "<h4>操作</h4><ul>" +
      "<li><kbd>W A S D</kbd> 或 <kbd>方向键</kbd> 移动</li>" +
      "<li><kbd>P</kbd> / <kbd>Esc</kbd> 暂停 · <kbd>R</kbd> 重开</li>" +
      "<li>升级时 <kbd>1 2 3</kbd> 选择，或点击卡片；可花重抽数刷新</li>" +
      "<li>移动端：左下虚拟摇杆移动</li>" +
      "</ul>" +
      "<h4>核心玩法</h4><ul>" +
      "<li>武器自动攻击，无需瞄准。击杀敌人掉落经验晶体。</li>" +
      "<li>升级三选一：新武器 / 武器升级 / 被动 / 遗物 / 逻辑模块。</li>" +
      "<li>武器升至 5 级并拥有对应被动可触发<strong>终极进化</strong>。</li>" +
      "<li>逻辑模块是可编程的条件触发器：低血开盾、连杀冲击波、静止部署炮塔等，构建独特流派。</li>" +
      "</ul>" +
      "<h4>流程</h4><ul>" +
      "<li>5 / 10 / 15 / 20 分钟依次出现 Boss。击败隐藏 Boss ██协议即通关。</li>" +
      "<li>每局获得协议碎片，在菜单永久强化，解锁角色/地图/难度。</li>" +
      "</ul>";
  }
  function updateStartHint() {
    var ok = isUnlocked("char", settings.charId) && isUnlocked("map", settings.mapId) && isUnlocked("diff", settings.diffId);
    if (els.startBtn) els.startBtn.disabled = !ok;
    if (els.startHint) els.startHint.textContent = ok ? "已就绪" : "请检查解锁条件";
  }
  function charEmoji(id) { return ({ zero: "🔫", medic: "➕", heavy: "🛡️", gambler: "🎩", mutant: "🧬" })[id] || "❓"; }
  function mapEmoji(id) { return ({ ruins: "🏙️", lava: "🌋", data_sea: "🌊", moon: "🌙", core: "🌌" })[id] || "❓"; }
  function diffEmoji(id) { return ({ normal: "🌱", hard: "⚔️", nightmare: "💀", endless: "♾️" })[id] || "❓"; }

  // ============ 触摸摇杆 ============
  function setupTouch() {
    if (!els.stick) return;
    var center = { x: 0, y: 0 };
    var radius = 1;
    function start(e) {
      if (state?.mode !== "playing" || e.button !== 0 || touch.pointerId !== null) return;
      var rect = els.stick.getBoundingClientRect();
      center.x = rect.left + rect.width / 2; center.y = rect.top + rect.height / 2;
      radius = rect.width * .38;
      touch.pointerId = e.pointerId;
      els.stick.setPointerCapture(e.pointerId);
      touch.active = true;
      move(e);
    }
    function move(e) {
      if (e.pointerId !== touch.pointerId) return;
      var dx = e.clientX - center.x, dy = e.clientY - center.y;
      var len = Math.hypot(dx, dy);
      if (len > radius) { dx = dx / len * radius; dy = dy / len * radius; }
      if (els.knob) els.knob.style.transform = "translate(" + dx + "px," + dy + "px)";
      touch.dx = dx / radius; touch.dy = dy / radius;
    }
    function end(e) {
      if (e.pointerId !== touch.pointerId) return;
      touch.pointerId = null; touch.active = false; touch.dx = 0; touch.dy = 0;
      if (els.knob) els.knob.style.transform = "";
    }
    var options = { signal: ac.signal };
    els.stick.addEventListener("pointerdown", start, options);
    els.stick.addEventListener("pointermove", move, options);
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (type) { els.stick.addEventListener(type, end, options); });
  }

  // ============ 生命周期 ============
  function mount(el) {
    container = el;
    // 缓存 DOM
    var selMap = {
      "frag": "[data-abyss-frag]", "charList": "[data-abyss-char-list]", "weaponList": "[data-abyss-weapon-list]",
      "mapList": "[data-abyss-map-list]", "diffList": "[data-abyss-diff-list]", "detail": "[data-abyss-detail]",
      "detailBody": "[data-abyss-detail-body]", "detailClose": "[data-abyss-detail-close]",
      "startBtn": "[data-abyss-start]", "startHint": "[data-abyss-start-hint]",
      "grow": "[data-abyss-grow]", "achv": "[data-abyss-achv]", "help": "[data-abyss-help]",
      "meta": "[data-abyss-meta]", "stage": "[data-abyss-stage]",
      "canvas": "[data-abyss-canvas]", "canvasWrap": "[data-abyss-canvas-wrap]",
      "hpFill": "[data-abyss-hp-fill]", "hpTxt": "[data-abyss-hp-txt]", "xpFill": "[data-abyss-xp-fill]", "xpTxt": "[data-abyss-xp-txt]",
      "shieldChip": "[data-abyss-shield-chip]", "shield": "[data-abyss-shield]",
      "time": "[data-abyss-time]", "gold": "[data-abyss-gold]", "kills": "[data-abyss-kills]",
      "bossbar": "[data-abyss-bossbar]", "bossName": "[data-abyss-boss-name]", "bossFill": "[data-abyss-boss-fill]",
      "levelup": "[data-abyss-levelup]", "levelLv": "[data-abyss-level-lv]", "cards": "[data-abyss-cards]",
      "rerollBtn": "[data-abyss-reroll]", "rerollN": "[data-abyss-reroll-n]",
      "pause": "[data-abyss-pause]", "result": "[data-abyss-result]", "resultTitle": "[data-abyss-result-title]",
      "resultStats": "[data-abyss-result-stats]", "resultFrag": "[data-abyss-result-frag]",
      "ready": "[data-abyss-ready]", "readyTitle": "[data-abyss-ready-title]", "readySub": "[data-abyss-ready-sub]",
      "readyGo": "[data-abyss-ready-go]",
      "touch": "[data-abyss-touch]", "stick": "[data-abyss-stick]", "knob": "[data-abyss-knob]",
      "side": "[data-abyss-side]", "sideChar": "[data-abyss-side-char]", "sideWeapons": "[data-abyss-side-weapons]",
      "sidePassives": "[data-abyss-side-passives]", "sideRelics": "[data-abyss-side-relics]",
      "sideLogic": "[data-abyss-side-logic]", "sideStats": "[data-abyss-side-stats]",
    };
    for (var k in selMap) { els[k] = container.querySelector(selMap[k]); }

    canvas = els.canvas; ctx = canvas.getContext("2d");
    ac = new AbortController();
    loadMeta();
    resizeCanvas();
    renderMeta();

    // 默认显示菜单
    if (els.meta) els.meta.hidden = false;
    if (els.stage) els.stage.hidden = true;

    // 首次用户手势解锁音频（浏览器 autoplay 策略）：一次性监听
    if (SFX) {
      var gestureResume = function () { SFX.resume(); document.removeEventListener("pointerdown", gestureResume); document.removeEventListener("keydown", gestureResume); };
      document.addEventListener("pointerdown", gestureResume, { signal: ac.signal });
      document.addEventListener("keydown", gestureResume, { signal: ac.signal });
    }

    // 事件
    document.addEventListener("keydown", onKeyDown, { signal: ac.signal });
    document.addEventListener("keyup", onKeyUp, { signal: ac.signal });
    host.addEventListener("blur", onBlur, { signal: ac.signal });
    if (els.startBtn) els.startBtn.addEventListener("click", startRun, { signal: ac.signal });
    if (els.readyGo) els.readyGo.addEventListener("click", beginPlay, { signal: ac.signal });
    if (els.rerollBtn) els.rerollBtn.addEventListener("click", rerollOptions, { signal: ac.signal });
    // 暂停/重开/退出按钮
    bindBtn("[data-abyss-resume]", togglePause);
    bindBtn("[data-abyss-restart]", function () { if (host.confirm("重新开始？")) restartRun(); });
    bindBtn("[data-abyss-quit]", quitToMenu);
    bindBtn("[data-abyss-pause-btn]", togglePause);
    bindBtn("[data-abyss-restart-btn]", function () { if (host.confirm("重新开始？")) restartRun(); });
    bindBtn("[data-abyss-fullscreen]", toggleFullscreen);
    bindBtn("[data-abyss-fullscreen-exit]", exitFullscreen);
    bindBtn("[data-abyss-menu-btn]", quitToMenu);
    bindBtn("[data-abyss-result-again]", function () { state = null; startRun(); beginPlay(); });
    bindBtn("[data-abyss-result-menu]", quitToMenu);
    bindBtn("[data-abyss-touch-pause]", togglePause);
    bindBtn("[data-abyss-mute]", function () { if (SFX) { SFX.setEnabled(!SFX.isEnabled()); toast(SFX.isEnabled() ? "音效开" : "音效关"); } });
    bindBtn("[data-abyss-detail-close]", function () { if (els.detail) els.detail.hidden = true; });
    // 原生全屏退出时同步 CSS 类（用户按 Esc 退出原生全屏）
    document.addEventListener("fullscreenchange", syncFullscreen, { signal: ac.signal });
    document.addEventListener("webkitfullscreenchange", syncFullscreen, { signal: ac.signal });
    // 标签页
    container.querySelectorAll("[data-abyss-tab]").forEach(function (t) {
      t.addEventListener("click", function () {
        var name = t.getAttribute("data-abyss-tab");
        container.querySelectorAll(".abyss-tab").forEach(function (x) { x.classList.remove("is-active"); });
        t.classList.add("is-active");
        container.querySelectorAll("[data-abyss-pane]").forEach(function (p) {
          p.hidden = p.getAttribute("data-abyss-pane") !== name; if (!p.hidden) p.classList.add("is-active"); else p.classList.remove("is-active");
        });
      }, { signal: ac.signal });
    });
    // canvas 点击开场
    if (canvas) canvas.addEventListener("click", function () { if (state && state.mode === "ready") beginPlay(); }, { signal: ac.signal });
    setupTouch();
    // ResizeObserver
    resizeObs = new ResizeObserver(function () { resizeCanvas(); });
    if (els.canvasWrap) resizeObs.observe(els.canvasWrap);

    rafId = host.requestAnimationFrame(gameLoop);
  }
  function bindBtn(sel, fn) { var b = container.querySelector(sel); if (b) b.addEventListener("click", fn, { signal: ac.signal }); }

  function unmount() {
    exitFullscreen();
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
    if (ac) { ac.abort(); ac = null; }
    if (resizeObs) { resizeObs.disconnect(); resizeObs = null; }
    if (SFX) SFX.suspend(); // 切页挂起音频，释放资源
    if (meta) saveMeta();
    state = null; pendingOptions = null;
    els = {}; canvas = null; ctx = null; container = null; keys = {};
    touch.pointerId = null; touch.active = false; touch.dx = 0; touch.dy = 0;
  }

  host.__page_abyss = { mount: mount, unmount: unmount };
})(typeof window !== "undefined" ? window : globalThis);
