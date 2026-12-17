const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const Core = require("../js/city-shuttle-core.js");
const Scene = require("../js/city-shuttle-scene.js");
const Lighting = require("../js/city-shuttle-lighting.js");
test("the page starts audio from entry, pauses on blur, resumes after unmuting while paused and disposes on exit",async()=>{
  const f=fixture({audio:true});f.api.mount(f.scope);const sound=f.sounds[0];assert.equal(sound.starts,0);f.ready(f.workers[0]);assert.equal(sound.starts,0);f.nodes.get("[data-cs-start]").dispatchEvent(new Event("click"));await Promise.resolve();assert.equal(sound.starts,1);
  f.window.dispatchEvent(new Event("blur"));assert.equal(sound.paused,true);f.key("keydown","KeyO");assert.equal(sound.muted,true);f.key("keydown","KeyO");assert.equal(sound.muted,false);assert.equal(sound.starts,1);f.key("keydown","KeyP");await Promise.resolve();assert.equal(sound.starts,2);assert.equal(sound.paused,false);
  const volume=f.nodes.get("[data-cs-volume]");volume.value="0";volume.dispatchEvent(new Event("input"));assert.equal(sound.volume,0);f.api.unmount();assert.equal(sound.disposed,true);
});
test("a worker failure releases sound and observers and ignores a queued frame",()=>{
  const f=fixture({audio:true});f.api.mount(f.scope);f.ready(f.workers[0]);f.nodes.get("[data-cs-start]").dispatchEvent(new Event("click"));f.workers[0].emit({type:"error",message:"test"});assert.equal(f.sounds[0].disposed,true);assert.equal(f.nodes.get("[data-cs-volume]").disabled,true);assert.equal(f.nodes.get("[data-cs-terminal]").children.length,0);assert.equal(f.observers[0].disconnected,true);assert.doesNotThrow(()=>f.reply(f.workers[0]));f.api.unmount();assert.equal(f.deletedTextures(),1);
});

function fixture(options = {}) {
  const frames = new Map(), workers = [], observers = [], sounds = [];
  const originalViews = [];
  let savedSettings = options.settings;
  class Sound {constructor(){this.available=true;this.paused=true;this.starts=0;this.volume=.55;sounds.push(this);}start(){this.starts++;this.paused=false;return Promise.resolve(true);}setPaused(value){this.paused=value;}setMuted(value){this.muted=value;}setVolume(value){this.volume=value;}update(){}dispose(){this.disposed=true;}}
  let nextFrame = 0, deletedTextures = 0, graphicsContexts = 0;
  class Element extends EventTarget {
    constructor() {
      super();
      this.dataset = {}; this.style = {setProperty() {}}; this.hidden = false; this.disabled = false; this.value = "1"; this.children = [];
      const classes = new Set();
      this.classList = {
        add: name => classes.add(name),
        remove: name => classes.delete(name),
        contains: name => classes.has(name),
        toggle(name, force = !classes.has(name)) {
          if (force) classes.add(name); else classes.delete(name);
          return force;
        },
      };
    }
    matches() { return false; }
    querySelector() { return null; }
    querySelectorAll() { return []; }
    setAttribute() {}
    appendChild(child) { this.children.push(child); }
    replaceChildren() { this.children = []; }
    focus() { document.activeElement = this; }
    getBoundingClientRect() { return { width: 1280, height: 720 }; }
  }
  const classes = new Set();
  const document = new Element();
  const window = new Element();
  window.innerWidth = 1440;
  window.matchMedia = () => ({ matches: false });
  window.devicePixelRatio = 1;
  window.CityShuttleCore = Core;
  window.CityShuttleScene = Scene;
  window.CityShuttleLighting = Lighting;
  window.CityShuttleOriginal = { detailScale: () => 1.25, create() {
    const view = { frames: [], periods: [], disposed: false, draw(frame, width, height, period) { this.frames.push(frame);this.periods.push(period); }, dispose() { this.disposed = true; } };
    originalViews.push(view);
    return view;
  } };
  if(options.audio)window.CityShuttleAudio={Sound};
  window.CityShuttleEngineUrl = "libs/test-engine.wasm";
  document.currentScript = { src: "http://localhost/js/city-shuttle.js" };
  document.baseURI = "http://localhost/";
  document.body = { classList: { add: name => classes.add(name), remove: name => classes.delete(name) } };
  document.hidden = false;
  const gl = new Proxy({
    getShaderParameter: () => true,
    getProgramParameter: () => true,
    deleteTexture: () => deletedTextures++,
  }, { get: (target, name) => name in target ? target[name] : /^(create|get)/.test(name) ? () => ({}) : () => {} });
  const context2d = { fillRect() {}, fillText() {}, save() {}, restore() {}, beginPath() {}, rect() {}, clip() {}, moveTo() {}, lineTo() {}, stroke() {} };
  document.createElement = type => {
    const element = new Element();
    if (type === "canvas") element.getContext = kind => kind === "2d" ? context2d : gl;
    return element;
  };
  const nodes = new Map();
  const selectors = ["stage", "canvas", "terminal", "overlay", "overlay-title", "overlay-text", "start", "pause", "district", "altitude", "speed", "status", "sensitivity", "startpoint", "hud-toggle", "reset", "sound", "volume",
    "visitor-record", "interact", "talk-panel", "talk-choices", "meteor-notice", "meteor-restore",
    "tsunami", "tsunami-feed", "tsunami-blackout", "volcano", "volcano-route", "volcano-restore",
    "tornado", "tornado-route", "tornado-restore", "lightning", "lightning-route"];
  selectors.forEach(name => nodes.set(`[data-cs-${name}]`, new Element()));
  const canvas = nodes.get("[data-cs-canvas]");
  canvas.getContext = () => { graphicsContexts++; return options.noGraphics ? null : gl; };
  canvas.requestPointerLock = () => { document.pointerLockElement = canvas; document.dispatchEvent(new Event("pointerlockchange")); };
  document.exitPointerLock = () => { document.pointerLockElement = null; document.dispatchEvent(new Event("pointerlockchange")); };
  const stage = nodes.get("[data-cs-stage]");
  stage.requestFullscreen = () => { document.fullscreenElement = stage; document.dispatchEvent(new Event("fullscreenchange")); return Promise.resolve(); };
  document.exitFullscreen = () => { document.fullscreenElement = null; document.dispatchEvent(new Event("fullscreenchange")); return Promise.resolve(); };
  const qualities = [new Element(), new Element()], fullscreens = [new Element(), new Element()], views = [new Element(), new Element()];
  const lights = [new Element(), new Element()];
  const root = new Element();
  root.dataset.csGround = "true";
  root.querySelector = selector => selector === "[data-cs-terminal]" && !options.ascii ? null : nodes.get(selector);
  root.querySelectorAll = selector => ({ "[data-cs-quality]": qualities, "[data-cs-view]": options.ascii && !options.noSwitch ? views : [], "[data-cs-fullscreen]": fullscreens, "[data-cs-lighting]":lights })[selector] || [];
  const scope = { querySelector: () => root };
  class Worker extends Element {
    constructor() { super(); this.messages = []; this.terminated = false; workers.push(this); }
    postMessage(message) { this.messages.push(message); }
    terminate() { this.terminated = true; }
    emit(data) { this.dispatchEvent(new MessageEvent("message", { data })); }
  }
  class ResizeObserver {
    constructor(callback) { this.callback = callback; this.disconnected = false; observers.push(this); }
    observe() {}
    disconnect() { this.disconnected = true; }
  }
  const sandbox = {
    window, document, Worker, ResizeObserver, AbortController, URL, TextDecoder,
    localStorage: { getItem: () => savedSettings ? JSON.stringify(savedSettings) : null, setItem(key,value) { savedSettings=JSON.parse(value); } },
    performance: { now: () => options.now?.() ?? 0 },
    requestAnimationFrame: fn => { const id = ++nextFrame; frames.set(id, fn); return id; },
    cancelAnimationFrame: id => frames.delete(id),
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../js/city-shuttle.js"), "utf8"), sandbox);
  function key(type, code, modifiers = {}) { const event = new Event(type, { cancelable: true }); event.code = code; event.repeat = false; Object.assign(event, modifiers); window.dispatchEvent(event); }
  function reply(worker) {
    worker.emit({type:"frame",view:"original",geometry:new Float32Array(26),state:[0,10,335,0,0,0,0,0],elapsed:3});
  }
  function step(time) { const [id, callback] = frames.entries().next().value; frames.delete(id); callback(time); }
  function ready(worker) { worker.emit({ type: "ready", objects: 965 }); reply(worker); }
  return { api: window.__page_city_shuttle, scope, root, nodes, qualities, fullscreens, views, lights, originalViews, window, document, frames, workers, observers, sounds, key, reply, step, ready, classes, deletedTextures: () => deletedTextures, graphicsContexts: () => graphicsContexts };
}

test("changing original lighting while paused synchronizes both selectors and preserves the worker and viewpoint", () => {
  const f=fixture({settings:{lighting:"invalid",original:false}});
  f.api.mount(f.scope);
  assert.ok(f.lights.every(select=>select.value==="day"&&select.disabled));
  const worker=f.workers[0];
  f.ready(worker);
  const canvas=f.nodes.get("[data-cs-canvas]");
  assert.equal(canvas.dataset.lighting,"day");
  assert.ok(f.lights.every(select=>!select.disabled));
  f.nodes.get("[data-cs-start]").dispatchEvent(new Event("click"));
  f.nodes.get("[data-cs-pause]").dispatchEvent(new Event("click"));
  f.reply(worker);
  const resetCount=worker.messages.filter(message=>message.type==="reset").length;
  f.lights[1].value="night";
  f.lights[1].dispatchEvent(new Event("change"));
  assert.equal(worker.messages.at(-1).dt,0);
  assert.equal(worker.messages.at(-1).view,"original");
  assert.equal(worker.messages.filter(message=>message.type==="reset").length,resetCount);
  f.reply(worker);
  assert.equal(f.originalViews[0].periods.at(-1),"night");
  assert.equal(canvas.dataset.lighting,"night");
  assert.ok(f.lights.every(select=>select.value==="night"));
  f.api.unmount();
  f.api.mount(f.scope);
  f.ready(f.workers[1]);
  assert.equal(f.originalViews[1].periods.at(-1),"night");
  f.api.unmount();
});

test("obsolete injected character controls cannot turn off WebGL2",()=>{
  const f=fixture({ascii:true,settings:{original:false}});f.api.mount(f.scope);
  const worker=f.workers[0];
  f.ready(worker);
  f.views[0].dispatchEvent(new Event("click"));
  assert.equal(f.graphicsContexts(),1);
  assert.equal(worker.messages.at(-1).view,"original");
  assert.equal(f.nodes.get("[data-cs-terminal]").children.length,0);
  f.api.unmount();
  assert.equal(f.originalViews[0].disposed,true);
});
test("an unexpected non-3D frame is rejected instead of rendered",()=>{
  const f=fixture();f.api.mount(f.scope);
  const worker=f.workers[0];f.ready(worker);
  worker.emit({type:"frame",view:"ascii",pixels:new Uint8Array(4)});
  assert.equal(worker.terminated,true);
  assert.match(f.nodes.get("[data-cs-overlay-text]").textContent,/版本不一致/);
  f.api.unmount();
});

test("with the character controls absent the first view is original and V never requests ASCII",()=>{
  const f=fixture(),start=f.nodes.get("[data-cs-start]");
  f.api.mount(f.scope);
  const worker=f.workers[0];
  worker.emit({type:"ready",objects:965});
  assert.equal(start.disabled,true,"entry stays disabled until the first rendered view");
  assert.equal(f.graphicsContexts(),1);
  assert.equal(worker.messages[0].control,"walk");
  assert.equal(Object.hasOwn(worker.messages[0],"allowAscii"),false);
  const message=worker.messages.at(-1);
  assert.equal(message.view,"original");
  assert.equal(message.columns,undefined);
  assert.equal(message.rows,undefined);
  f.reply(worker);
  assert.equal(start.disabled,false);
  f.key("keydown","KeyV");
  assert.equal(worker.messages.at(-1).perspective,"first");
  assert.equal(worker.messages.at(-1).view,"original");
  assert.equal(f.nodes.get("[data-cs-canvas]").dataset.view,"original");
  f.nodes.get("[data-cs-canvas]").dispatchEvent(new Event("webglcontextlost"));
  assert.equal(worker.terminated,true);
  assert.match(f.nodes.get("[data-cs-overlay-text]").textContent,/刷新页面/);
  assert.equal(start.disabled,true);
  f.api.unmount();
});

test("without WebGL2 the original-only entry shows a clear error before starting a worker",()=>{
  const f=fixture({noGraphics:true});
  f.api.mount(f.scope);
  assert.equal(f.graphicsContexts(),1);
  assert.equal(f.workers.length,0);
  assert.equal(f.nodes.get("[data-cs-start]").disabled,true);
  assert.match(f.nodes.get("[data-cs-overlay-text]").textContent,/WebGL2/);
  f.api.unmount();
});

test("leaving the page stops its worker, animation, observer and input listeners", () => {
  const f = fixture();
  f.api.mount(f.scope); const first = f.workers[0]; f.ready(first);
  f.nodes.get("[data-cs-start]").dispatchEvent(new Event("click"));
  assert.equal(f.frames.size, 1);
  const messages = first.messages.length;
  f.api.unmount();
  assert.equal(first.terminated, true);
  assert.equal(f.frames.size, 0);
  assert.equal(f.observers[0].disconnected, true);
  assert.equal(f.deletedTextures(), 1);
  assert.equal(f.classes.has("city-shuttle-route"), false);
  f.key("keydown", "KeyW");
  first.emit({ type: "ready", objects: 965 });
  assert.equal(first.messages.length, messages);
});

test("a brief movement key survives a render-only frame, and pause clears it", () => {
  const f = fixture(); f.api.mount(f.scope); const worker = f.workers[0]; f.ready(worker);
  f.nodes.get("[data-cs-start]").dispatchEvent(new Event("click"));
  f.key("keydown", "KeyW"); f.key("keyup", "KeyW"); f.step(100);
  assert.equal(worker.messages.at(-1).dt, 0); assert.equal(worker.messages.at(-1).flags, 1);
  f.reply(worker); f.step(116);
  assert.ok(worker.messages.at(-1).dt > 0); assert.equal(worker.messages.at(-1).flags, 1);
  f.reply(worker); f.step(132); assert.equal(worker.messages.at(-1).flags, 0);
  const reset=f.nodes.get("[data-cs-reset]");
  reset.focus();reset.dispatchEvent(new Event("click"));
  assert.equal(f.document.activeElement,f.nodes.get("[data-cs-canvas]"));
  f.key("keydown", "KeyW"); f.key("keydown", "KeyP");
  assert.equal(f.frames.size, 0); assert.equal(f.nodes.get("[data-cs-overlay]").hidden, false);
  f.api.unmount();
});

test("paused keyboard controls can enter and leave fullscreen while focus is on the resume button", () => {
  const f = fixture(); f.api.mount(f.scope); f.ready(f.workers[0]);
  f.nodes.get("[data-cs-start]").dispatchEvent(new Event("click")); f.key("keydown", "KeyP");
  f.window.matches = selector => selector === "button";
  f.key("keydown", "KeyF");
  assert.equal(f.document.fullscreenElement, f.nodes.get("[data-cs-stage]"));
  assert.equal(f.fullscreens[0].textContent, "退出全屏 (F)");
  f.key("keydown", "KeyF"); assert.equal(f.document.fullscreenElement, null);
  assert.equal(f.fullscreens[0].textContent, "全屏 (F)");
  f.key("keydown", "KeyH"); assert.equal(f.root.dataset.hud, "false");
  assert.equal(f.frames.size, 0); f.api.unmount();
});

test("backgrounding and losing focus pause movement and require an explicit resume", () => {
  const f = fixture(); f.api.mount(f.scope); f.ready(f.workers[0]);
  const start = f.nodes.get("[data-cs-start]"), overlay = f.nodes.get("[data-cs-overlay]");
  start.dispatchEvent(new Event("click")); f.key("keydown", "KeyW");
  f.document.hidden = true; f.document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(f.frames.size, 0); assert.equal(overlay.hidden, false); assert.equal(f.document.pointerLockElement, null);
  f.document.hidden = false; f.document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(f.frames.size, 0, "returning to the tab must not resume automatically");
  start.dispatchEvent(new Event("click")); f.step(100);
  assert.equal(f.workers[0].messages.at(-1).flags, 0, "held movement must not survive backgrounding");
  f.reply(f.workers[0]); f.window.dispatchEvent(new Event("blur"));
  assert.equal(f.frames.size, 0); assert.equal(overlay.hidden, false); f.api.unmount();
});

test("queued quality refresh and resizing never start a second live worker", () => {
  const f = fixture(); f.api.mount(f.scope); const first = f.workers[0]; first.emit({ type: "ready", objects: 965 });
  f.qualities[0].dispatchEvent(new Event("click"));
  f.reply(first); assert.equal(first.messages.at(-1).view,"original");
  assert.equal(f.nodes.get("[data-cs-canvas]").width,1600);
  f.window.innerWidth = 390; f.window.dispatchEvent(new Event("resize"));
  assert.equal(first.terminated, false); assert.equal(f.root.dataset.unsupported, "false");
  f.window.innerWidth = 1440; f.window.dispatchEvent(new Event("resize"));
  assert.equal(f.workers.length, 1); assert.equal(f.workers.filter(w => !w.terminated).length, 1);
  assert.equal(f.nodes.get("[data-cs-startpoint]").children.length, Scene.PLAYER_SPAWNS.length);
  f.api.unmount();
});

test("load failure releases the pointer and loading-time location selection is respected", () => {
  const f = fixture(); f.api.mount(f.scope); const worker = f.workers[0];
  assert.equal(f.nodes.get("[data-cs-start]").disabled, true);
  const selected = Scene.PLAYER_SPAWNS[1].id;
  f.nodes.get("[data-cs-startpoint]").value = selected;
  worker.emit({ type: "ready", objects: 1200 });
  const reset = worker.messages.find(message => message.type === "reset");
  assert.equal(reset.spawn.id, selected);
  f.reply(worker); f.nodes.get("[data-cs-start]").dispatchEvent(new Event("click"));
  assert.equal(f.document.pointerLockElement, f.nodes.get("[data-cs-canvas]"));
  worker.emit({ type: "error", message: "core load failed" });
  assert.equal(f.document.pointerLockElement, null);
  assert.equal(worker.terminated, true); assert.equal(f.frames.size, 0);
  assert.equal(f.nodes.get("[data-cs-start]").disabled, true);
  assert.equal(f.nodes.get("[data-cs-pause]").disabled, true);
  assert.equal(f.nodes.get("[data-cs-overlay-text]").textContent, "core load failed");
  f.api.unmount();
});

test("browser modifier shortcuts do not become movement input", () => {
  const f = fixture(); f.api.mount(f.scope); const worker = f.workers[0]; f.ready(worker);
  f.nodes.get("[data-cs-start]").dispatchEvent(new Event("click"));
  f.key("keydown", "KeyW", { ctrlKey: true }); f.key("keyup", "KeyW");
  f.key("keydown", "KeyF", { metaKey: true });
  f.step(100); assert.equal(worker.messages.at(-1).flags, 0);
  f.reply(worker); f.step(116); assert.equal(worker.messages.at(-1).flags, 0);
  assert.notEqual(f.nodes.get("[data-cs-status]").textContent, "此浏览器暂不支持全屏");
  f.api.unmount();
});

test("rail time includes Worker/render backpressure but never pause, hidden time or a restart",()=>{
  let now=1000;
  const f=fixture({now:()=>now});f.api.mount(f.scope);
  const worker=f.workers[0];f.ready(worker);
  const start=()=>f.nodes.get("[data-cs-start]").dispatchEvent(new Event("click"));
  const tick=ms=>{now+=ms;f.step(now);return worker.messages.at(-1);};
  start();const first=tick(16);
  assert.equal(first.railElapsed,0);
  assert.equal(tick(300),first,"no second frame while the Worker is busy");
  f.reply(worker);
  const late=tick(1500);
  assert.equal(late.railElapsed,1.8);
  assert.ok(late.dt<=.1,"camera retains its separate integrator limit");
  f.reply(worker);f.key("keydown","KeyP");now+=60000;start();
  assert.equal(tick(30).railElapsed,0);f.reply(worker);
  assert.equal(tick(80).railElapsed,.08);f.reply(worker);
  f.document.hidden=true;f.document.dispatchEvent(new Event("visibilitychange"));
  now+=100000;f.document.hidden=false;f.document.dispatchEvent(new Event("visibilitychange"));start();
  assert.equal(tick(30).railElapsed,0);
  f.api.unmount();
});
test("zero-dt redraws do not eat active rail time or double-count it across a pending refresh",()=>{
  let now=1000;
  const f=fixture({now:()=>now});f.api.mount(f.scope);
  const worker=f.workers[0];f.ready(worker);
  const tick=ms=>{now+=ms;f.step(now);return worker.messages.at(-1);};
  const repaint=()=>f.qualities[0].dispatchEvent(new Event("click"));
  f.nodes.get("[data-cs-start]").dispatchEvent(new Event("click"));
  assert.equal(tick(16).railElapsed,0);f.reply(worker);
  assert.equal(tick(40).railElapsed,.04);
  now+=700;repaint(); // still busy
  now+=600;f.reply(worker); // consume queued zero-dt redraw
  assert.equal(worker.messages.at(-1).dt,0);
  assert.equal(worker.messages.at(-1).railElapsed,0);
  f.reply(worker);
  now+=200;repaint();
  assert.equal(worker.messages.at(-1).railElapsed,0);
  f.reply(worker);
  assert.equal(tick(100).railElapsed,1.6);f.reply(worker);
  assert.equal(tick(25).railElapsed,.025);f.reply(worker);
  f.key("keydown","KeyP");now+=90000;repaint();f.reply(worker);
  f.nodes.get("[data-cs-start]").dispatchEvent(new Event("click"));
  assert.equal(tick(100).railElapsed,0);f.reply(worker);
  assert.equal(tick(25).railElapsed,.025);
  f.api.unmount();
});

test("M no longer doubles as mute after moving the travel guide",()=>{
  const f=fixture({audio:true});f.api.mount(f.scope);f.ready(f.workers[0]);
  f.nodes.get("[data-cs-start]").dispatchEvent(new Event("click"));
  const sound=f.sounds[0], initial=sound.muted;
  f.key("keydown","KeyM");assert.equal(sound.muted,initial);
  f.key("keydown","KeyO");assert.equal(sound.muted,true);
  f.key("keydown","KeyM");assert.equal(sound.muted,true);
  f.api.unmount();
});

test("a real City audit report runs only after a usable Worker ready event, once per mount",()=>{
  const audit=require("../js/city-shuttle-city-audit.js");
  const f=fixture(),out=[];
  f.window.CityShuttleCity=require("../js/city-shuttle-city.js");
  f.window.CityShuttleFabric=require("../js/city-shuttle-fabric.js");
  f.window.CityShuttleCityAudit={log(input){return audit.log(input,{info:(line,r)=>out.push({line,r})});}};
  f.api.mount(f.scope);const worker=f.workers[0];
  assert.equal(out.length,0);
  worker.emit({type:"ready",objects:453073});
  worker.emit({type:"ready",objects:453073});
  assert.equal(out.length,1);
  assert.ok(worker.messages.some(m=>m.type==="reset"),"normal Worker flow still starts");
  assert.equal(out[0].r.roads.motor.routes,68);
  assert.equal(out[0].r.roads.fabric.routes,2472);
  assert.equal(out[0].r.voids.count,null);
  assert.match(out[0].line,/空地 未核验/);
  f.api.unmount();
});

test("only the developer loader registers MOD-11A audit, before the game entry script",()=>{
  const source=fs.readFileSync(path.join(__dirname,"../js/page-registry.js"),"utf8");
  const matches=[...source.matchAll(/"js\/city-shuttle-city-audit\.js\?v=[^"]+"/g)];
  assert.equal(matches.length,1);
  const beginning=source.lastIndexOf("developerJs:",matches[0].index);
  const ending=source.indexOf("]",matches[0].index);
  assert.ok(beginning>=0&&ending>matches[0].index);
  assert.match(source.slice(matches[0].index,ending),/"js\/city-shuttle\.js\?v=/);
});

test("court input holds once, taps twice, and cancels on blur without spending a shot",()=>{
  let time=10;
  const f=fixture({now:()=>time});
  f.api.mount(f.scope);
  const w=f.workers[0];
  f.ready(w);
  f.nodes.get("[data-cs-start]").dispatchEvent(new Event("click"));
  const frame=(nonce,kind)=>w.emit({type:"frame",view:"original",geometry:new Float32Array(26),
    state:[0,10,335,0,0,0,0,0],elapsed:3,eastCourt:{kind,command:{id:"bank-1",nonce,kind}}});
  const actions=()=>w.messages.filter(v=>v.type==="east-court").map(v=>[v.kind,v.nonce]);
  frame(8,"ready");
  f.key("keydown","KeyE");f.key("keydown","KeyE",{repeat:true});
  time+=840;f.key("keyup","KeyE");
  assert.deepEqual(actions(),[["ready",8],["throw",9]]);
  frame(11,"ready");f.key("keydown","KeyE");time+=93;f.key("keyup","KeyE");
  assert.deepEqual(actions().at(-1),["ready",11]);
  frame(12,"throw");f.key("keydown","KeyE");time+=400;f.key("keyup","KeyE");
  assert.deepEqual(actions().slice(2),[["ready",11],["throw",12]]);
  frame(14,"replay");f.key("keydown","KeyE");time+=650;
  f.window.dispatchEvent(new Event("blur"));f.key("keyup","KeyE");
  assert.deepEqual(actions().slice(4),[["replay",14],["cancel",undefined]]);
  f.api.unmount();
});

test("the audit mount sees only the first static upload, not dynamic frames or a stale async callback",async()=>{
  const f=fixture(),out=[],queue=[];
  const audit=require("../js/city-shuttle-city-audit"),quality=require("../js/city-shuttle-quality");
  f.window.CityShuttleCity=require("../js/city-shuttle-streets");
  f.window.CityShuttleFabric=require("../js/city-shuttle-fabric");
  f.window.CityShuttleCityAudit=audit;
  f.window.CityShuttleQualitySnapshot={checksum:"mismatched"};
  f.window.CityShuttleQuality={start:input=>quality.start({...input,
    defer:fn=>queue.push(fn),logger:{info:(line,r)=>out.push({line,r})}})};
  for(const unmount of [true,false]){
    f.api.mount(f.scope);
    const view=f.originalViews.at(-1),worker=f.workers.at(-1),calls=[];
    view.draw=frame=>{
      calls.push(frame.inspectCity);
      frame.inspectCity?.(frame.scene,frame.paintRuns,{packed:new Float32Array(26)});
    };
    worker.emit({type:"ready",objects:2});
    const frame={type:"frame",view:"original",scene:new Float32Array(52),paintRuns:[{road:"financial-north",at:1}],
      geometry:new Float32Array(26),state:[0,10,335,0,0,0,0,0],elapsed:3};
    worker.emit(frame);f.reply(worker);
    assert.equal(typeof calls[0],"function");assert.equal(calls[1],undefined);
    assert.equal(frame.inspectCity,undefined,"do not write a callback onto Worker data");
    assert.equal(queue.length,1);assert.equal(out.length,0);
    if(unmount)f.api.unmount();
    await queue.shift()();
    assert.equal(out.length,unmount?0:1);
    if(!unmount)f.api.unmount();
  }
  assert.equal(out[0].r.scene,null);assert.match(out[0].line,/空地 未核验/);
});

test("mounted city publishes exactly once for a verified batch; a shifted slot or missing timing cannot reuse it",async()=>{
  // Tiny test-only packet. The shell and the batching function are real; no
  // complete world, live Worker or WebGL context is created by this fixture.
  const f=fixture(),out=[],jobs=[],crypto=require("node:crypto");
  const audit=require("../js/city-shuttle-city-audit"),Q=require("../js/city-shuttle-quality");
  const S=require("../js/city-shuttle-streets"),B=require("../scripts/city-shuttle-quality.cjs");
  f.window.CityShuttleCity=require("../js/city-shuttle-city");
  f.window.CityShuttleFabric=require("../js/city-shuttle-fabric");
  f.window.CityShuttleCityAudit=audit;
  f.window.CityShuttleQuality={start:args=>Q.start({...args,subtle:crypto.webcrypto.subtle,
    defer:fn=>jobs.push(fn),logger:{info:(line,r)=>out.push({line,r})}})};
  const hash=x=>crypto.createHash("sha256").update(x).digest("hex");
  const packed=new Float32Array(52),paintRuns=[{at:1,road:"financial-north"}];
  const worldKey=hash(S.expandPaint(packed,paintRuns)),release=B.release();
  const body={protocol:Q.PROTOCOL,worldKey,index:await B.bind(worldKey,{packed,paintRuns}),
    roads:Q.roadKey(audit.roadAudit(f.window.CityShuttleCity.ROADS,f.window.CityShuttleFabric.LANES)),
    buildings:{expected:3,observed:2,nonRectangular:1,pending:1},
    props:{sites:1,expected:4,observed:4,components:7,roadsideParked:1,lotParked:1,
      projectingSigns:1,eyeLevelProps:1,eyeLevelInstances:2,eyeCentres:2},
    voids:{method:"halo-centre-sweep-v19",observed:1,expected:2,pending:["network/unverified"],
      witnesses:[{id:"ground/test",rect:[3,6,20,24]}]},
    actors:{site:"neon/night-street",weather:"dry",minute:1270,duration:7.2,
      uniqueResidents:2,personSeconds:11,purposefulSeconds:7,release}};
  vm.runInNewContext(B.script({body,checksum:hash(JSON.stringify(body))}),{window:f.window});
  const source=fs.readFileSync(path.join(__dirname,"../js/city-shuttle-original.js"),"utf8");
  const p=source.indexOf("  function meshForm("),q=source.indexOf("  function camera(",p);
  assert.ok(p>0&&q>p);
  const batches=vm.runInNewContext(source.slice(p,q)+"\nbatches;",{
    STRIDE:24,CHUNK:+source.match(/CHUNK=(\d+)/)[1],Float32Array,Map,Math,
    Afterhours:require("../js/city-shuttle-afterhours"),
    window:{CityShuttleStreets:S,CityShuttleDistricts:require("../js/city-shuttle-districts")}
  });
  for(const trial of ["current","timing-unavailable","changed-base"]){
    f.api.mount(f.scope);
    const worker=f.workers.at(-1),view=f.originalViews.at(-1);
    assert.equal(worker.messages[0].checkSources,true);
    view.draw=frame=>{
      if(frame.scene)batches(frame.scene,true,null,true,frame.paintRuns,frame.inspectCity);
      else assert.equal(frame.inspectCity,undefined);
    };
    const qualitySources=trial==="timing-unavailable"?null:release.map(([url])=>url);
    worker.emit({type:"ready",objects:2,qualitySources});
    const scene=packed.slice();
    if(trial==="changed-base")scene[30]=.25;
    worker.emit({type:"frame",view:"original",scene,paintRuns,geometry:new Float32Array(26),
      state:[0,10,335,0,0,0,0,0],elapsed:3});
    f.reply(worker);
    assert.equal(jobs.length,1);
    assert.equal(out.length,0);
    await jobs.shift()();
    assert.equal(out.length,1);
    const {r,line}=out.pop();
    assert.equal(r.voids.count,null);
    if(trial==="changed-base"){
      assert.equal(r.scene,null);
      assert.match(line,/空地 未核验/);
    }else{
      assert.equal(r.scene,worldKey);
      assert.deepEqual(r.voids.observedEmpty,body.voids.witnesses);
      assert.match(line,/已证实 1 个空白矩形/);
      if(trial==="current")assert.equal(r.actors.localSample.purposefulSeconds,7);
      else assert.equal(r.actors.localSample,null);
    }
    f.api.unmount();
  }
});
