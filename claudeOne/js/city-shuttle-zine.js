/* Street-Zine: interfaces for the single, live City Shuttle viewport.
   Pausing uses the existing game clock; none of the HUD panels start a second world. */
(function(host, factory) {
  "use strict";
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else host.CityShuttleZine = api;
})(typeof window === "undefined" ? globalThis : window, function() {
  "use strict";
  const bound = value => Math.max(0, Math.min(100, value));
  const paint = (el, value) => {
    const text = String(value ?? "");
    if (el.textContent !== text) el.textContent = text;
  };
  const flag = (node, key, value) => {
    if (node.dataset[key] !== String(value)) node.dataset[key] = String(value);
  };
  // The old station tour and the new loop share vehicle kinds. Only the loop
  // advertises an on-board line ID and can consume skip/trainee commands.
  function railControls(vehicle) {
    if (!vehicle || !["train", "train-ride"].includes(vehicle.kind) ||
        !vehicle.aboard || !["L1", "L2"].includes(vehicle.lineId)) return null;
    const ready = vehicle.phase === "seated" || vehicle.phase === "driving";
    const leave = !!vehicle.canLeave;
    return {ready, leave, label: !ready ? "移步" : leave ? "下车" : vehicle.phase === "driving" ? "交还" : "见习"};
  }
  function runnerCue(f) {
    const q=f?.redRunner;
    if (!q || f.duel || f.interaction?.nearby || f.interaction?.dialogue || f.vehicle || f.vehicleNearby ||
        f.railStatus || f.railEvent || f.ferryStatus || f.busStatus || f.planeStatus || f.nightStreet ||
        f.sandbox?.active || f.sandbox?.wanted || f.parcel || f.soup?.e || f.duelNear && q.e) return null;
    return q;
  }
  function modeFor(frame, inWard) {
    if (frame.duel || frame.railEvent?.mode === "invasion" || frame.railEvent?.theme === "gold") return "gold";
    if (["train", "train-ride"].includes(frame.vehicle?.kind)) return "rail";
    if (runnerCue(frame)?.active) return "gold";
    return inWard || frame.exhibit ? "icey" : "street";
  }
  // A counter exchange shares the short feedback line with street tasks.
  // Use the walker's feet, so a third-person camera cannot listen from upstairs.
  function shopCaption(frame, mode, taskShowing, touch = false) {
    const p=frame.player;
    if (!p || mode!=="street" || taskShowing || frame.interaction?.dialogue ||
        frame.vehicle || frame.vehicleNearby || frame.railStatus || frame.railEvent || frame.busStatus ||
        frame.ferryStatus || frame.planeStatus || frame.sandbox?.active || frame.sandbox?.wanted || frame.duel) return "";
    // On touch screens the full E prompt is hidden and the button keeps
    // its short label. Show the actual dial side or tap state in the HUD.
    const runner=runnerCue(frame);
    if (runner?.line) return runner.line+(runner.e?(touch?" 点互动":" 按 E"):"");
    const target=frame.interaction?.nearby;
    if (target) {
      if(target.id==="five-cups-mill"||target.id==="five-cups-shop")
        return frame.oilHint||(touch?target.label:"");
      if (touch && (/^dial-tangxi-(radio|tea|parcels)$/.test(target.id) ||
          /^canal-letter-(mail|shed)$/.test(target.id) ||
          target.id==="back-page-clip" ||
          /^moon-bowls-(east|west)$/.test(target.id) ||
          /^lantern-walk-(brother|sister)$/.test(target.id) ||
          /^wx-six-(host|sun|rain|ice|rec)$/.test(target.id) ||
          /^wind-fare-(ticket|a|b|read|runner|post)$/.test(target.id) ||
          /^rub-dock-(yard-tea-counter|village-(reel|rim|lamp))$/.test(target.id))) return target.label || "";
      return "";
    }
    if(frame.photoCue)return frame.photoCue;
    if(frame.oilHint)return frame.oilHint;
    if(frame.canalHint)return frame.canalHint;
    if(frame.pressHint)return frame.pressHint;
    if(frame.bowlHint)return frame.bowlHint;
    if(frame.lanternHint)return frame.lanternHint;
    if(frame.studioHint)return frame.studioHint;
    let closest=5.5, line="";
    for (const e of frame.events || []) {
      if (e.kind!=="street-life" || e.phase!=="shop-chat" || !e.label || !(Math.abs(p.y+1.4-e.y)<1)) continue;
      const d=Math.hypot(e.x-p.x,e.z-p.z);
      if (d<Math.min(e.range,closest)) {closest=d;line=e.label;}
    }
    return line;
  }
  function announcedStop(v) {
    if (v.stationName) return v.stationName;
    return v.nextStationId === "ghost404" ? "4?4 · ??站" : v.nextStation || "列车运行中";
  }
  function railText(v, event, compact = false) {
    if (compact) {
      const join = v.transferLineId ? " 换" + v.transferLineId : "";
      return (v.lineId || "") + (v.stationName ? " 到 " : "→") + announcedStop(v) + join;
    }
    const station = (v.stationName ? "本站 " : "下一站 ") + announcedStop(v);
    const line = v.lineId ? v.lineId + "  " : "";
    const join = v.transferLineId ? "   可换乘 " + v.transferLineId : "";
    const extra = event?.title || v.notice || (v.phase === "driving" ? "见习驾驶" : "");
    return line + station + join + (extra ? "   /   " + extra : "");
  }
  // The outdoor gauges are exposure reserves, not invented combat points.
  // A dry inactive weather band cannot claim damage; an authoritative player
  // value takes priority if the simulation reports one.
  function streetVitals() {
    let health, shell, energy, last, active;
    function reset() { health = shell = energy = 100; last = null; active = false; }
    reset();
    function read(frame, running) {
      const now = frame.time, p = frame.player || {}, sky = frame.weather || {};
      const elapsed = running && last != null && Number.isFinite(now) ? Math.min(.1, Math.max(0, now - last)) : 0;
      last = running && !frame.duel ? now : null;
      const moving = !frame.vehicle && ["run", "climb", "vault"].includes(p.mode);
      const hail = !frame.vehicle && sky.exposure > 0 && sky.hail > .14 ? sky.hail : 0;
      const heat = !frame.vehicle && sky.heat > .55 && sky.heatFeel === "日头正晒" ? sky.heat : 0;
      const strain = 10 * hail + 5 * heat;
      if (strain) {
        active = true;
        const load = strain * elapsed, absorbed = Math.min(shell, load);
        shell -= absorbed;
        health = bound(health - (load - absorbed));
      } else {
        shell = bound(shell + 11 * elapsed);
        health = bound(health + 5 * elapsed);
        if (shell === 100 && health === 100) active = false;
      }
      energy = bound(energy + elapsed * (moving ? (p.mode === "run" ? -6.5 : -15) * (1 + heat * .5) : 12));
      const ratio = (value, maximum, fallback) => Number.isFinite(value) ?
        bound(100 * value / (maximum > 0 ? maximum : 100)) : fallback;
      return {
        health: ratio(p.health, p.maxHealth, active ? health : null),
        armour: ratio(p.armour ?? p.armor, p.maxArmour ?? p.maxArmor, active ? shell : null),
        stamina: ratio(p.stamina, p.maxStamina, energy),
        weather: active
      };
    }
    function supply(healthGain,energyGain){
      if(!Number.isFinite(healthGain)||!Number.isFinite(energyGain))return false;
      health=bound(health+Math.max(0,Math.min(25,healthGain)));
      energy=bound(energy+Math.max(0,Math.min(35,energyGain)));
      return true;
    }
    return {reset, read, supply};
  }

  // Original vector pictograms. No downloaded UI sprites or item textures.
  const icons = {
    standard: "M4 23 13 14 9 10 12 7 16 11 31 1 44 1 34 11 20 16 24 21 20 23 17 18 8 26Z",
    tuna: "M3 3 13 9Q29 -3 45 11Q32 25 13 15L3 22 6 12ZM21 6 27 1 30 7ZM35 9a2 2 0 1 0 .1 0Z",
    signal: "M3 21 21 12 24 16 5 25ZM15 9 39 0 45 12 21 21ZM23 11a2 2 0 1 0 .1 0ZM30 8a2 2 0 1 0 .1 0ZM37 5a2 2 0 1 0 .1 0Z",
    keys: "M2 6 44 3 42 21 1 23ZM7 9v2h4V9Zm8 0v2h4V9Zm8 0v2h4V9Zm8 0v2h4V9ZM9 15v3h22v-3ZM34 14v3h4v-3Z",
    twins: "M3 2h4l17 13-3 3L3 5ZM17 21Q24 8 34 17L24 26ZM43 2h-4L25 13l3 3L43 5ZM10 18Q15 12 23 21l-6 5Z",
    snow: "M23 1a11 11 0 1 0 .1 0ZM17 7h4v3h-4Z",
    bag: "M6 8 24 1 41 8 41 21 24 26 6 21ZM11 9 23 13 36 9 33 8 23 11 14 8ZM22 15v7h3v-7Z"
  };
  const icon = id => '<svg aria-hidden="true" viewBox="0 0 46 27"><path fill="currentColor" fill-rule="evenodd" d="' +
    (icons[id] || icons.bag) + '"/></svg>';
  const badge = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 1 15 8 23 9 17 14 19 22 12 18 5 22 7 14 1 9 9 8Z"/></svg>';

  // Rasterise the local Chinese font once per message, sample it through a
  // regular LED matrix, then scroll cached pixels using simulation time.
  function marquee(win, screen) {
    const doc = screen.ownerDocument;
    const paint = screen.getContext("2d"), strip = doc.createElement("canvas");
    const ink = strip.getContext("2d", {willReadFrequently:true});
    const n = 22, step = 3;
    let lastText = "", lastOffset = -1, origin = 0, lastWidth = 0;
    const font = "bold " + (n - 3) + "px ZineDisplay, sans-serif";
    doc.fonts?.load(font).then(() => { lastText = ""; }).catch(() => {});
    function update(text, time, reduced, description) {
      const width = screen.clientWidth;
      if (width < 2) return;
      const height = Math.max(1,screen.clientHeight);
      const logicalWidth = Math.round(width * n / height);
      const dpr = Math.max(1,Math.min(3,win.devicePixelRatio || 1));
      const outputWidth = Math.round(width * dpr), outputHeight = Math.round(height * dpr);
      const panelWidth = logicalWidth * step, panelHeight = n * step;
      if (screen.getAttribute("aria-label") !== (description || text))
        screen.setAttribute("aria-label", description || text);
      if (lastText !== text || lastWidth !== logicalWidth || screen.width !== outputWidth || screen.height !== outputHeight) {
        lastText = text; lastWidth = logicalWidth;
        origin = time; lastOffset = -1;
        screen.width = outputWidth; screen.height = outputHeight;
        paint.setTransform(outputWidth / panelWidth,0,0,outputHeight / panelHeight,0,0);
        // Filter the dot array before the final perspective transform. A 3:1
        // nearest-neighbour collapse would drop entire rows on 1× displays.
        paint.imageSmoothingEnabled = true; paint.imageSmoothingQuality = "high";
        ink.font = font;
        const measure = Math.ceil(ink.measureText(text).width) + 6;
        strip.width = Math.min(4096, Math.max(logicalWidth, measure + n));
        strip.height = n;
        ink.clearRect(0,0,strip.width,n); ink.font = font;
        ink.textBaseline = "middle"; ink.fillStyle = "#fff";
        ink.fillText(text, 3, n / 2, strip.width - 6);
        const pixels = ink.getImageData(0,0,strip.width,n).data, cols = strip.width;
        strip.width = cols * step; strip.height = n * step;
        ink.fillStyle = "#130708"; ink.fillRect(0,0,strip.width,strip.height);
        for (let y=0; y<n; y++) for (let x=0; x<cols; x++) {
          const a = pixels[(y*cols+x)*4+3];
          ink.fillStyle = a > 140 ? "#ff533c" : a > 40 ? "#c83021" : "#361617";
          ink.fillRect(x*step,y*step,2.5,2.5);
        }
      }
      // Reduced motion uses a static full station line + the existing alert title.
      const dist = strip.width - panelWidth;
      const offset = reduced || dist <= 0 ? 0 :
        Math.floor(Math.max(0, ((time - origin) % (2 + strip.width / 98)) - 2) * 98 / step) * step;
      if (lastOffset === offset) return;
      lastOffset = offset;
      if (reduced && dist > 0) {
        // Keep the static sign undistorted when the regular gap, not the text, overflows.
        const used = strip.width - n * step;
        paint.fillStyle = "#130708";
        paint.fillRect(0,0,panelWidth,panelHeight);
        paint.drawImage(strip,0,0,used,strip.height,0,0,Math.min(panelWidth,used),panelHeight);
      }
      else {
        paint.drawImage(strip,-offset,0);
        if (offset > dist) paint.drawImage(strip,strip.width-offset,0);
      }
    }
    return {update};
  }
  function chimes(win, sound) {
    let ctx = null, last = -Infinity, closed = false;
    return {
      play(falling) {
        const a = sound(), constructor = win.AudioContext || win.webkitAudioContext;
        if (!constructor || closed || a.muted || !a.volume || win.document.hidden || win.performance.now() - last < 65) return;
        try {
          if (!ctx) ctx = new constructor({latencyHint:"interactive"});
          if (ctx.state === "suspended") ctx.resume().catch(()=>{});
          last = win.performance.now();
          const t = ctx.currentTime, tone = ctx.createOscillator(), env = ctx.createGain();
          tone.type = "triangle";
          tone.frequency.setValueAtTime(falling ? 880 : 554, t);
          tone.frequency.setValueAtTime(falling ? 554 : 880, t + .041);
          env.gain.setValueAtTime(0,t);
          env.gain.linearRampToValueAtTime(.11*a.volume,t+.006);
          env.gain.exponentialRampToValueAtTime(.0001,t+.135);
          tone.connect(env); env.connect(ctx.destination);
          tone.onended = () => {tone.disconnect();env.disconnect();};
          tone.start(t);tone.stop(t+.145);
        } catch { /* Silent browsers still have visual confirmation. */ }
      },
      dispose() { closed = true; ctx?.close().catch(()=>{}); ctx = null; }
    };
  }
  function mount(options) {
    const {root, stage, canvas, arena, phone, showPanel, afterPanelClose, openMap, street, sound} = options;
    const doc = root.ownerDocument, win = doc.defaultView;
    const controller = new win.AbortController(), motion = win.matchMedia("(prefers-reduced-motion: reduce)");
    const listen = (node, type, fn, capture = false) => node.addEventListener(type, fn, {signal: controller.signal, capture});
    const find = selector => stage.querySelector(selector);
    const game = win.CityShuttleArena, items = game.ITEMS;
    const stats = streetVitals(), audio = chimes(win, sound);
    const frame = doc.createElement("div");
    frame.className = "cz-hud"; frame.dataset.zHud = "";
    frame.innerHTML =
      '<div class="cz-map"><div class="cz-north"><b data-z-district></b><span data-z-speed></span></div>' +
        '<div class="cz-bars" aria-label="街头状态">' +
          ["血量","护甲","耐力"].map(label => '<i role="meter" aria-label="'+label+'" aria-valuemin="0" aria-valuemax="100"></i>').join("") +
        '</div></div>' +
      '<section class="cz-stash" aria-label="随身物品">' +
        '<div class="cz-wanted" aria-label="暂无通缉" role="img">' + badge.repeat(6) + '</div>' +
        '<button class="cz-gear" data-z-open-wheel type="button" aria-haspopup="dialog" aria-keyshortcuts="Tab"><span data-z-icon></span><b data-z-ammo></b></button>' +
      '</section>' +
      '<div class="cz-rail" data-z-rail hidden><canvas role="img"></canvas><div aria-hidden="true"></div></div>' +
      '<div class="cz-feedback" role="status" hidden></div>';
    const wheelPanel = doc.createElement("dialog");
    wheelPanel.className = "cz-wheel";
    wheelPanel.dataset.zWheel = "";
    wheelPanel.setAttribute("aria-label", "雾钟寄存处 · 装备轮盘");
    wheelPanel.innerHTML =
      '<div class="cz-dial">' +
        items.map((item,i) => '<button type="button" data-z-gear="'+item.id+'" aria-keyshortcuts="'+(i+1)+'" style="--slot:'+i+'">' +
          icon(item.id)+'<small>0'+(i+1)+'</small></button>').join("") +
        '<button type="button" data-z-cancel aria-label="收回轮盘">×<small>ESC</small></button>' +
      '</div><div class="cz-notes"><span>雾钟寄存处</span><strong></strong><p role="status"></p>' +
      '<small>← → 预览 · 回车装备 · 点按切换</small></div>';
    const shade = doc.createElement("div");
    shade.className = "cz-curtain"; shade.hidden = true;
    // Shared location and clipping budget for simultaneous weather warnings.
    // Move the live controls, not their HTML, to preserve original handlers.
    const notices = doc.createElement("div");
    notices.className = "cz-notices";
    const alerts = [...stage.querySelectorAll(".cs-tsunami-alert")].map(panel => {
      const home = doc.createComment("weather");
      panel.before(home); notices.append(panel);
      return {home,panel};
    });
    stage.append(frame,shade,wheelPanel,notices);
    const north = find("[data-z-district]"), speed = find("[data-z-speed]"), bars = [...frame.querySelectorAll(".cz-bars i")];
    const radar = find(".cz-map"), mini = find("[data-cs-minimap]"), wallet = find("[data-cs-phone]");
    const menu = find("[data-cs-pause]"), scores = find(".cz-stash"), rank = find(".cz-wanted");
    const gear = find("[data-z-open-wheel]"), gearIcon = find("[data-z-icon]"), ammo = find("[data-z-ammo]");
    const led = find("[data-z-rail]"), matrix = marquee(win, led.querySelector("canvas"));
    const feedback = find(".cz-feedback"), settings = find("[data-z-settings]"), home = find("[data-z-home]");
    const district = find("[data-cs-district]"), travel = find("[data-cs-speed]"), caption = find("[data-cs-exhibit]");
    const picker = [...wheelPanel.querySelectorAll("[data-z-gear]")], name = wheelPanel.querySelector(".cz-notes strong"), note = wheelPanel.querySelector(".cz-notes p");
    const cancel = wheelPanel.querySelector("[data-z-cancel]"), nav = find(".cs-stage-actions");
    const pauseMark = doc.createComment("pause"), miniMark = doc.createComment("map");
    mini.before(miniMark); radar.insertBefore(mini,radar.lastElementChild);
    const paper = doc.createElement("button");
    paper.className = "cz-unfold"; paper.type = "button"; paper.setAttribute("aria-label","打开旅游折页 (M)");
    paper.setAttribute("aria-haspopup","dialog"); paper.setAttribute("aria-keyshortcuts","M G");
    radar.append(paper);
    const cash = doc.createElement("b");
    cash.dataset.zCash = "";
    if (wallet) { wallet.append(cash);scores.prepend(wallet); }
    menu.before(pauseMark); menu.setAttribute("aria-label","暂停 (P)");menu.setAttribute("aria-keyshortcuts","P");
    stage.append(menu);
    let focused = 0, isRunning = false, oldCash, previousGear = "", lastRank = -1;
    let lastFrame = null, leftWard = true, captionUntil = -1, oldZone = "", oldTask = "", taskUntil = -1;
    let openPanel = null, oldFocus = null, feedbackUntil = 0, selectedStreetAction = null, geo = "";
    let inert = [], runnerBoard = null;
    // Mirror steps run in the street. Borrow the gold score styling without
    // entering arena input mode or replacing the ordinary movement buttons.
    function paintRunner(q) {
      if (!q?.active || !isRunning) {
        if (runnerBoard) runnerBoard.hidden=true;
        return;
      }
      if (!runnerBoard) {
        runnerBoard=doc.createElement("aside");
        runnerBoard.className="cs-duel-hud";
        runnerBoard.setAttribute("aria-label","北门红灵跟步");
        runnerBoard.innerHTML='<div class="cs-duel-score">'+
          '<div class="cs-duel-vital"><b data-runner-score></b><progress max="4" aria-label="合拍数"></progress></div>'+
          '<div class="cs-duel-title"><h2></h2><p role="status"></p></div>'+
          '<div class="cs-duel-vital cs-duel-vital--rival"><b data-runner-guide></b><progress max="1" aria-label="本拍余时"></progress></div></div>';
        stage.append(runnerBoard);
      }
      runnerBoard.hidden=false;
      paint(runnerBoard.querySelector("[data-runner-score]"),"合拍 "+q.score+"/4");
      paint(runnerBoard.querySelector("h2"),"红灵 "+q.beat);
      paint(runnerBoard.querySelector("p"),q.phase==="judge"?q.guide:q.low?
        (root.dataset.touch==="true"?"按住蹲伏":"按住 C"):"站稳");
      paint(runnerBoard.querySelector("[data-runner-guide]"),q.phase==="judge"?"阿绫":q.guide);
      const [score,time]=runnerBoard.querySelectorAll("progress");
      score.value=q.score;time.value=q.left;
    }
    flag(root,"zine",true);flag(root,"zineMode","street");flag(root,"zRunning",false);
    function running(value) {
      isRunning = !!value;
      if (!isRunning) paintRunner(null);
      flag(root,"zRunning", isRunning);
      if (isRunning && lastFrame) {
        update(lastFrame);
        if (selectedStreetAction) {
          const action = selectedStreetAction;selectedStreetAction = null;street(action);
        }
      }
    }
    function flash(message, seconds=2.4) {
      feedbackUntil = (lastFrame?.time || 0) + seconds;
      feedback.setAttribute("aria-live","polite");
      paint(feedback,message); feedback.hidden = false;
    }
    function tuner(body) {
      // Real controls, not copies. All listeners and the game state travel with them.
      if (body) {
        const now=lastFrame?.sandbox;
        body.insertBefore(settings,body.children[1] || null);
        for (const button of streetCommands.children) {
          const key=button.dataset.zStreet;
          const title=key==="hunt"?now?.huntLabel:now?.mischiefLabel;
          button.hidden=!!now?.blocked||!title;
          if (title) paint(button,title);
        }
        streetCommands.hidden=!!now?.blocked||!now?.huntLabel&&!now?.mischiefLabel;
        settings.after(streetCommands);
      } else {
        home.append(settings);streetCommands.remove();
      }
    }
    function show(panel) {
      oldFocus = doc.activeElement;
      openPanel = panel;
      shade.hidden = false;
      stage.dataset.zBlocked = "true";
      inert = [...stage.children].filter(child => child !== panel && child !== shade && !child.inert);
      for (const child of inert) child.inert = true;
      panel.setAttribute("aria-modal","true");
      panel.show();
      (panel.querySelector("[autofocus]") || panel.querySelector("button:not(:disabled)"))?.focus({preventScroll:true});
      audio.play(false);
    }
    function closed(panel) {
      if (panel !== openPanel) return;
      openPanel = null;shade.hidden = true;
      delete stage.dataset.zBlocked;
      for (const child of inert) child.inert = false;
      inert = [];
      panel.removeAttribute("aria-modal");
      if (panel.hasAttribute("data-cs-phone-panel")) tuner(null);
      if (oldFocus?.isConnected) oldFocus.focus({preventScroll:true});
      oldFocus = null;
      audio.play(true);
    }
    function esc(panel) {
      if (panel.dispatchEvent(new win.Event("cancel",{cancelable:true}))) panel.close();
    }
    function modalKey(panel,event) {
      if (event.code === "Escape") {
        event.preventDefault();
        if (!event.repeat) esc(panel);
        return true;
      }
      if (panel === wheelPanel) {
        const d = {ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[event.code];
        if (d || /^Digit[1-5]$/.test(event.code) || event.code === "Tab" && !event.shiftKey) {
          event.preventDefault();
          if (d) preview((focused + d + items.length) % items.length,true);
          else if (!event.repeat && event.code === "Tab") wheelPanel.close();
          else if (!event.repeat) choose(Number(event.code.slice(-1))-1);
          return true;
        }
      }
      if (event.code !== "Tab") return false;
      const focusable = [...panel.querySelectorAll("button, a[href], select, input, textarea, summary, [tabindex]")]
        .filter(el => !el.disabled && el.tabIndex >= 0 && el.getClientRects().length);
      const i = focusable.indexOf(doc.activeElement);
      if (i < 0 || event.shiftKey && i === 0 || !event.shiftKey && i === focusable.length-1) {
        event.preventDefault();
        focusable[event.shiftKey ? focusable.length-1 : 0]?.focus({preventScroll:true});
      }
      return true;
    }
    function preview(index, focus) {
      focused = index;
      const item = items[index], ok = arena.ready(item.id);
      for (const [i,b] of picker.entries()) {
        flag(b,"selected",i===index);
        b.setAttribute("aria-pressed",String(b.dataset.zGear === arena.relic()));
      }
      if (focus) picker[index].focus({preventScroll:true});
      paint(name,item.name);
      paint(note,ok ? item.note : "拾取 "+item.need+" 件失物，或胜过 "+item.wins+" 位对手");
    }
    function choose(i) {
      if (!items[i]) return;
      preview(i,true);
      if (!arena.equip(items[i].id)) { audio.play(true);return; }
      wheelPanel.close();
      flash("已装备 · "+items[i].name);
    }
    function wheel() {
      if (!arena || !isRunning || root.dataset.duel === "true" || !showPanel(wheelPanel)) return;
      picker.forEach((button,i) => {
        const item=items[i],ok=arena.ready(item.id);
        button.setAttribute("aria-disabled",String(!ok));
        button.setAttribute("aria-label",item.name + (ok ? "" : "，尚未解锁"));
      });
      preview(Math.max(0,items.findIndex(item=>item.id===arena.relic())),true);
    }
    picker.forEach((button,i)=>{
      listen(button,"click",()=>choose(i));
      listen(button,"pointerenter",e=>{if (e.pointerType === "mouse") preview(i,false);});
      listen(button,"focus",()=>preview(i,false));
    });
    listen(cancel,"click",()=>wheelPanel.close());
    listen(wheelPanel,"close",()=>afterPanelClose(wheelPanel));
    listen(paper,"click",openMap);
    listen(gear,"click",wheel);
    listen(stage,"click",event=>{
      if (event.target.closest("button:not(:disabled), summary")) audio.play(false);
    });
    function refreshLoadout(f) {
      const id = f.snow?.held ? "snow" : f.player?.carry ? "bag" : arena?.relic() || "standard";
      if (id === previousGear) return;
      previousGear = id;
      gearIcon.innerHTML = icon(id);
      const name = id==="snow"?"雪球":id==="bag"?"任务物件":game.item(id).name;
      const count = id==="snow" || id==="bag" ? "× 1" : "∞";
      paint(ammo,count);
      gear.title = name + " · 装备轮盘 (Tab)";
      gear.setAttribute("aria-label", name + (count === "∞" ? "，近战装备不消耗弹药" : "，1 件") + "，打开装备轮盘");
    }
    function refreshScores(f) {
      const money = phone?.cash();
      if (money !== oldCash && Number.isFinite(money)) {
        const digits = money.toLocaleString("en-US");
        paint(cash,digits);
        wallet?.setAttribute("aria-label","打开手机 (B) · "+digits+" 纸钞");
        if (!motion.matches && oldCash != null) cash.animate?.([
          {transform:"translateY(-6px)",color:money>oldCash?"#00F0FF":"#FF1E6E"},
          {transform:"translateY(0)"}
        ],{duration:250,easing:"cubic-bezier(.23,1.65,.48,1)"});
        oldCash=money;
      }
      const n = Math.max(0,Math.min(6,Math.trunc(f.sandbox?.wanted)||0));
      if (lastRank !== n) {
        lastRank=n;rank.setAttribute("aria-label",n?"通缉 "+n+" 星":"暂无通缉");
        [...rank.children].forEach((star,i)=>flag(star,"active",i<n));
        flag(rank,"stars",n);
      }
      refreshLoadout(f);
    }
    function refreshBars(f) {
      const state = stats.read(f,isRunning);
      ["health","armour","stamina"].forEach((key,i)=>{
        const value=state[key] == null ? null : Math.round(state[key]);
        const bar=bars[i];
        if (bar.dataset.value === String(value)) return;
        flag(bar,"value",value);
        if (value === null) {
          bar.removeAttribute("aria-valuenow");
          bar.setAttribute("aria-valuetext","未激活");
        } else {
          bar.setAttribute("aria-valuenow",String(value));
          bar.setAttribute("aria-valuetext", (state.weather && i < 2 ? "天气防护 " : "") + value + "%");
        }
        bar.style.setProperty("--level",String((value ?? 0)/100));
      });
    }
    const streetCommands = doc.createElement("div");
    streetCommands.className = "cz-street-commands";
    for (const [key,label] of [["hunt","找热闹"],["mischief","乱摆锥筒"]]) {
      const button = doc.createElement("button");
      button.type = "button";button.dataset.zStreet = key;button.textContent = label;
      listen(button,"click",()=>{
        selectedStreetAction = key;
        phone?.close();
      });
      streetCommands.append(button);
    }
    const railKeys = doc.createElement("div");
    railKeys.className = "cz-rail-keys"; railKeys.hidden = true;
    railKeys.innerHTML = '<button type="button" aria-keyshortcuts="F">F 快进</button><button type="button" aria-keyshortcuts="E"></button>';
    frame.append(railKeys);
    listen(railKeys.firstChild,"click",()=>options.railAction("skip"));
    listen(railKeys.lastChild,"click",options.interact);
    const route=led.querySelector("div");
    let lastRoute="";
    function refreshRail(f) {
      const platform = !f.vehicle && f.railStatus;
      const v=f.vehicle||platform, e=f.railEvent;
      const controls=railControls(v);
      railKeys.hidden=!controls?.ready;
      if (controls?.ready) paint(railKeys.lastChild,"E "+controls.label);
      const stamp = platform ? [v.label, v.detail].filter(Boolean).join(" · ") : railText(v,e);
      const compact = motion.matches && led.clientWidth < 460;
      const sign = platform ? v.lineId + " " + (v.detail || "").split(" · ").slice(-2).join(" ") : railText(v,e,true);
      matrix.update(compact ? sign : stamp, f.time, motion.matches, stamp);
      const signature=[v.lineId,v.stationId,v.nextStationId,v.transferLineId,v.direction].join("/");
      if (signature!==lastRoute) {
        lastRoute=signature;
        const stops=win.CityShuttleRailLoops?.LINES?.find(line=>line.id===v.lineId)?.stations || [];
        const icons=[];
        for (const stop of v.direction === -1 ? [...stops].reverse() : stops) {
          // An undiscovered stop has no marker until the train actually arrives there.
          if (stop.id === "ghost404" && v.stationId !== stop.id) continue;
          const lamp=doc.createElement("i");
          flag(lamp,"lit",stop.id===v.stationId?"here":stop.id===v.nextStationId?"next":"off");
          icons.push(lamp);
        }
        route.replaceChildren(...icons);
      }
    }
    function refreshCaption(f, mode) {
      if (mode !== "icey") {
        caption.hidden=true;oldZone="";leftWard=true;
        return;
      }
      const id=f.exhibit?.id||"";
      if (leftWard || id !== oldZone && id) {
        captionUntil=f.time+6;
        const angry = id === "icey-exhibit-after";
        flag(caption,"angry",angry);
        geo=f.exhibit?.label || "旁白：欢迎来到艾希城。请跟着蓝色箭头走。";
      }
      oldZone=id;leftWard=false;
      caption.hidden=f.time>=captionUntil;
      if (!caption.hidden) paint(caption,geo);
    }
    function update(f) {
      lastFrame=f;
      const p=f.player;
      const inWard=p && Math.abs(p.y)<18 && win.CityShuttleIceyExhibit?.contains(p.x,p.z);
      const mode=modeFor(f,inWard);
      flag(root,"zineMode",mode);
      paintRunner(runnerCue(f));
      flag(root,"zRailEvent",!!f.railEvent);
      flag(root,"zRide",railControls(f.vehicle)?.ready ? f.vehicle.phase : "");
      const waiting = !!f.railStatus?.lineId && !f.vehicle && mode !== "gold";
      flag(root,"zPlatform",waiting);
      led.hidden=mode!=="rail"&&!waiting;
      if (!led.hidden) refreshRail(f);
      else {railKeys.hidden=true;lastRoute="";}
      refreshCaption(f,mode);
      if (mode==="gold") return;
      refreshScores(f);
      refreshBars(f);
      paint(north,(district.textContent||"").split(" · ")[0]);
      const next=f.vehicle?travel.textContent:(f.clock?.text||"").split(" · ")[0];
      if (next!==speed.textContent) {
        paint(speed,next);
        if (f.vehicle && !motion.matches && speed.getAnimations?.().length===0)
          speed.animate?.([{transform:"translateY(2px)"},{transform:"translateY(0)"}],{duration:125});
      }
      const task=f.interaction?.task;
      const taskKey=task?.status==="active"?[task.id,task.step,task.instruction].join("/"):"";
      if (taskKey!==oldTask) {taskUntil=f.time+4.5;oldTask=taskKey;}
      const taskShowing=!!taskKey&&f.time<taskUntil;
      const court=f.eastCourt;
      const playing=court?.kind==="throw"||court?.kind==="flight";
      if (f.time>=feedbackUntil||playing) {
        // Don't let the last meter reading surface after a shorter-lived shot.
        if(playing)feedbackUntil=0;
        const cue=((playing||!taskShowing||court?.command)&&court?.hint) ||
          (!playing&&shopCaption(f,mode,taskShowing,root.dataset.touch==="true"));
        feedback.hidden=!cue;
        if(cue){
          // The percentage is visual. Do not queue dozens of utterances per second.
          const live=court?.kind==="throw"?"off":"polite";
          if(feedback.getAttribute("aria-live")!==live)feedback.setAttribute("aria-live",live);
          paint(feedback,cue);
        }
      }
      flag(root,"zTask",taskShowing&&feedback.hidden);
    }
    function reset() {
      leftWard=true;geo="";feedbackUntil=0;oldTask="";
      paintRunner(null);
      stats.reset();lastFrame=null;
    }
    function dispose() {
      controller.abort(); audio.dispose();
      if (openPanel) closed(openPanel);
      if (wheelPanel.open) wheelPanel.close();
      if (wallet) nav.prepend(wallet);
      miniMark.replaceWith(mini);pauseMark.replaceWith(menu);tuner(null);
      for (const {home,panel} of alerts) home.replaceWith(panel);
      runnerBoard?.remove();
      notices.remove();streetCommands.remove();frame.remove();wheelPanel.remove();shade.remove();
      for (const prop of ["zine","zineMode","zRunning","zTask","zRailEvent","zPlatform","zRide"]) delete root.dataset[prop];
    }
    return {running,show,closed,modalKey,wheel,tuner,update,reset,rest:stats.reset,supply:stats.supply,dispose};
  }
  return Object.freeze({mount, railControls, railText, modeFor, runnerCue, shopCaption, streetVitals});
});
