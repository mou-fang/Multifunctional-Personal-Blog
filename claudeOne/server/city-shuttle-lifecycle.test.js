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
  f.window.dispatchEvent(new Event("blur"));assert.equal(sound.paused,true);f.key("keydown","KeyM");assert.equal(sound.muted,true);f.key("keydown","KeyM");assert.equal(sound.muted,false);assert.equal(sound.starts,1);f.key("keydown","KeyP");await Promise.resolve();assert.equal(sound.starts,2);assert.equal(sound.paused,false);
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
    performance: { now: () => 0 },
    requestAnimationFrame: fn => { const id = ++nextFrame; frames.set(id, fn); return id; },
    cancelAnimationFrame: id => frames.delete(id),
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../js/city-shuttle.js"), "utf8"), sandbox);
  function key(type, code, modifiers = {}) { const event = new Event(type, { cancelable: true }); event.code = code; event.repeat = false; Object.assign(event, modifiers); window.dispatchEvent(event); }
  function reply(worker) {
    if(worker.messages.at(-1)?.view==="original"){
      worker.emit({type:"frame",view:"original",geometry:new Float32Array(26),state:[0,10,335,0,0,0,0,0],elapsed:3});
      return;
    }
    const { columns, rows } = Core.grid(1280, 720, false);
    const pixels=new Uint8Array(columns*rows*4);
    pixels.set([60,30,30,30,72,200,200,200,194,200,200,200],(columns+4)*4);
    worker.emit({ type: "frame", pixels, columns, rows, state: [0, 10, 335, 0, 0, 0, 0, 0], elapsed: 3 });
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

test("original mode and ASCII share the worker and camera through toggles, then free both renderers", () => {
  const f = fixture({ ascii: true, settings: { original: true } }); f.api.mount(f.scope); const worker = f.workers[0];
  assert.equal(f.views[0].disabled, true);
  f.ready(worker);
  assert.equal(f.graphicsContexts(),0,"the character entry uses only DOM text");
  const terminal=f.nodes.get("[data-cs-terminal]");
  const cells=terminal.children.map(layer=>layer.textContent.split("\n")[1].slice(4,7));
  assert.deepEqual(cells,["<  ","   ","   ","   ","   "," H "],"one actual printable ASCII character occupies each lit cell");
  assert.equal(terminal.hidden,false);
  assert.equal(f.views[0].disabled, false);
  assert.equal(worker.messages.at(-1).view, "ascii", "a saved raw view must not replace the character entry screen");
  f.views[0].dispatchEvent(new Event("click"));
  assert.equal(worker.messages.at(-1).view, "original");
  assert.equal(worker.messages.at(-1).dt, 0);
  const camera = [1000, 22, 1400, 1, .2, 0, 0, 0];
  worker.emit({ type: "frame", view: "original", geometry: new Float32Array(26), state: camera, elapsed: 3, time: 9 });
  assert.equal(f.nodes.get("[data-cs-canvas]").dataset.view, "original");
  assert.equal(terminal.hidden,true);
  assert.deepEqual(f.originalViews[0].frames[0].state, camera);
  f.views[1].dispatchEvent(new Event("click"));
  assert.equal(worker.messages.at(-1).view, "ascii");
  assert.equal(worker.messages.filter(message => message.type === "reset").length, 1);
  assert.equal(f.workers.length, 1);
  f.reply(worker);
  assert.equal(f.nodes.get("[data-cs-canvas]").dataset.view, "ascii");
  f.api.unmount();
  assert.equal(f.originalViews[0].disposed, true);
  assert.equal(terminal.children.length,0);
  assert.equal(f.deletedTextures(),1,"only the original view creates a signage texture");
});

test("the retained ASCII renderer works when the browser cannot create WebGL2", () => {
  const f = fixture({ ascii: true, noGraphics: true }); f.api.mount(f.scope); const worker = f.workers[0];
  f.ready(worker);
  assert.equal(f.graphicsContexts(),0);
  f.views[0].dispatchEvent(new Event("click"));
  assert.equal(f.graphicsContexts(),1);
  assert.equal(f.views[1].disabled,true);
  assert.match(f.views[1].title,/WebGL2/);
  assert.equal(worker.messages.at(-1).view,"ascii");
  assert.equal(worker.terminated,false);
  f.reply(worker);
  f.nodes.get("[data-cs-start]").dispatchEvent(new Event("click"));
  f.step(200);
  f.reply(worker);
  f.key("keydown","KeyW");f.step(225);
  assert.equal(worker.messages.at(-1).flags,1);
  assert.ok(worker.messages.at(-1).dt>0);
  assert.equal(f.nodes.get("[data-cs-terminal]").hidden,false);
  f.api.unmount();
});

test("an entry with character controls switches to ASCII on graphics loss using the same worker", () => {
  const f = fixture({ascii:true}); f.api.mount(f.scope); const worker = f.workers[0]; f.ready(worker);
  f.views[0].dispatchEvent(new Event("click"));
  worker.emit({type:"frame",view:"original",geometry:new Float32Array(26),state:[0,11,300,0,0,0,0,0],elapsed:2});
  f.nodes.get("[data-cs-canvas]").dispatchEvent(new Event("webglcontextlost"));
  assert.equal(worker.messages.at(-1).view,"ascii");
  assert.equal(worker.messages.filter(message=>message.type==="reset").length,1);
  assert.equal(worker.terminated,false);
  f.reply(worker);
  assert.equal(f.nodes.get("[data-cs-terminal]").hidden,false);
  f.api.unmount();
});

test("a text-only entry never needs a graphics context or a view switch",()=>{
  const f=fixture({ascii:true,noSwitch:true,noGraphics:true,settings:{original:true}});
  f.api.mount(f.scope);
  const worker=f.workers[0];
  f.ready(worker);
  assert.equal(worker.messages.at(-1).view,"ascii");
  assert.equal(f.nodes.get("[data-cs-terminal]").children.length,6);
  f.key("keydown","KeyV");
  assert.equal(f.graphicsContexts(),0);
  assert.equal(worker.messages.at(-1).view,"ascii");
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
  assert.equal(worker.messages[0].allowAscii,false);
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
  assert.equal(first.terminated, true); assert.equal(f.root.dataset.unsupported, "true");
  f.window.innerWidth = 1440; f.window.dispatchEvent(new Event("resize"));
  assert.equal(f.workers.length, 2); assert.equal(f.workers.filter(w => !w.terminated).length, 1);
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
