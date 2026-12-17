(function () {
  "use strict";

  const timeline = window.CityShuttleTrailerTimeline;
  const metadata = window.__CLAUDEONE_PAGES["city-shuttle"];
  const soundtrack = "/assets/city-shuttle/trailer.mp3?v=f9864b19";
  const devSequence = "114514";
  const resources = new Map();
  const scriptGroups = new WeakMap();
  const labels = {
    idle: "播放预告片 / Play Trailer",
    loading: "正在载入… / Loading…",
    playing: "暂停 / Pause",
    paused: "继续播放 / Resume",
    ended: "重新播放 / Replay",
    error: "重试播放 / Retry"
  };
  let current;

  function loadAsset(path, stylesheet = false) {
    const url = new URL(path, window.location.origin + "/").href;
    if (resources.has(url)) return resources.get(url);
    const promise = new Promise((resolve, reject) => {
      const node = document.createElement(stylesheet ? "link" : "script");
      if (stylesheet) {
        node.rel = "stylesheet";
        node.href = url;
      } else {
        node.async = false; // Download in parallel and execute in dependency order.
        node.src = url;
      }
      node.onload = () => {
        node.onload = node.onerror = null;
        resolve(node);
      };
      node.onerror = () => {
        node.remove();
        resources.delete(url);
        reject(new Error("Failed to load " + url));
      };
      document.head.append(node);
    });
    resources.set(url, promise);
    return promise;
  }

  function loadScripts(paths) {
    if (scriptGroups.has(paths)) return scriptGroups.get(paths);
    const loaded = Promise.allSettled(paths.map(path => loadAsset(path))).then(results => {
      let failed;
      for (const [i, result] of results.entries()) {
        if (result.status !== "rejected") continue;
        // Only these two registered, same-origin developer assets are
        // optional. A failed refresh must not reuse an earlier snapshot.
        if (paths === metadata.developerJs &&
            /^js\/city-shuttle-quality(?:-snapshot)?\.js\?v=[\w.-]+$/.test(paths[i])) {
          window.CityShuttleQualitySnapshot = null;
        } else if (!failed) failed = result;
      }
      if (!failed) return;
      // Re-evaluate consumers in order after a failed dependency.
      for (const result of results) {
        if (result.status !== "fulfilled") continue;
        resources.delete(result.value.src);
        result.value.remove();
      }
      scriptGroups.delete(paths);
      throw failed.reason;
    });
    scriptGroups.set(paths, loaded);
    return loaded;
  }

  function show(ctx, state, message = "") {
    ctx.state = state;
    ctx.root.dataset.trailerState = state;
    ctx.play.setAttribute("aria-label", labels[state]);
    ctx.play.dataset.action = { playing: "pause", loading: "loading", ended: "replay" }[state] || "play";
    // Keep the trigger focused while loading so the next action remains reachable.
    ctx.play.setAttribute("aria-disabled", String(state === "loading"));
    ctx.stage.setAttribute("aria-busy", String(state === "loading"));
    ctx.poster.hidden = state !== "idle" && state !== "error";
    ctx.status.textContent = message;
    ctx.stage.removeAttribute("data-show-transport");
    if (state === "idle" || state === "ended" || state === "error") {
      ctx.screen.removeAttribute("data-keyboard-transport");
    }
  }

  function enterTransport(ctx, event) {
    if (event.pointerType === "touch") return;
    ctx.screen.removeAttribute("data-keyboard-transport");
    if (ctx.state === "playing") ctx.stage.setAttribute("data-show-transport", "");
  }

  function timeLabel(seconds) {
    const whole = Math.floor(seconds);
    return Math.floor(whole / 60) + ":" + String(whole % 60).padStart(2, "0");
  }

  function paint(ctx, time, force = false) {
    if (time === ctx.lastTime && !force) return;
    const cue = timeline.sample(time, { reducedMotion: ctx.reducedMotion.matches });
    const shotChanged = ctx.stage.dataset.trailerShot !== cue.id;
    // Give each rapid cut a fresh render without redrawing its held camera.
    if (ctx.scene && !cue.black && (!cue.holdFrame || shotChanged || force)) ctx.scene.draw(cue);
    ctx.lastTime = time;
    if (shotChanged) ctx.stage.dataset.trailerShot = cue.id;
    ctx.progress.value = time;
    const shownTime = timeLabel(time) + " / " + timeLabel(timeline.DURATION);
    if (ctx.time.textContent !== shownTime) ctx.time.textContent = shownTime;
    ctx.black.style.opacity = cue.black ? "1" : "0";
    const caption = cue.title || cue.credit;
    ctx.caption.hidden = !caption;
    if (caption) {
      const showLogo = caption.logo && ctx.logo.complete && ctx.logo.naturalWidth > 0;
      ctx.logo.hidden = !showLogo;
      ctx.zh.hidden = ctx.en.hidden = Boolean(showLogo);
      if (ctx.zh.textContent !== caption.zh) ctx.zh.textContent = caption.zh;
      if (ctx.en.textContent !== caption.en) ctx.en.textContent = caption.en;
      ctx.caption.dataset.kind = cue.title ? "title" : "credit";
      ctx.caption.dataset.placement = caption.placement ?? "center";
      ctx.caption.toggleAttribute("data-invert", cue.title?.invert === true);
      ctx.caption.style.opacity = String(caption.opacity ?? 1);
    }
  }

  function acquireSound(ctx) {
    const player = window.ClaudeOnePlayer;
    const state = player?.getState();
    if (!state?.playing || ctx.music) return;
    player.pause();
    ctx.music = { player, ...player.getState() };
  }

  function releaseSound(ctx) {
    const previous = ctx.music;
    ctx.music = null;
    if (!previous) return;
    const state = previous.player.getState();
    if (state.playing || state.currentIndex !== previous.currentIndex ||
        state.track?.src !== previous.track?.src || Math.abs(state.currentTime - previous.currentTime) > 0.25) return;
    previous.player.play();
    if (state.minimized) previous.player.minimize();
  }

  function stopFrame(ctx) {
    cancelAnimationFrame(ctx.frame);
    ctx.frame = 0;
  }

  function pause(ctx, message = "") {
    if (ctx.state !== "playing") return;
    stopFrame(ctx);
    ctx.audio.pause();
    show(ctx, "paused", message);
    releaseSound(ctx);
  }

  function finish(ctx) {
    stopFrame(ctx);
    ctx.audio.pause();
    paint(ctx, timeline.DURATION);
    show(ctx, "ended");
    releaseSound(ctx);
  }

  function fail(ctx, message, { resetMedia = false, resetScene = false } = {}) {
    stopFrame(ctx);
    ++ctx.attempt;
    stopPreload(ctx);
    ctx.audio.pause();
    if (resetMedia) forgetSoundtrack(ctx);
    if (resetScene) {
      ctx.scene?.destroy();
      ctx.scene = null;
    }
    show(ctx, "error", message);
    releaseSound(ctx);
  }

  function frame(ctx) {
    ctx.frame = 0;
    if (ctx.state !== "playing") return;
    const time = ctx.audio.currentTime;
    try {
      if (time >= timeline.DURATION) {
        finish(ctx);
        return;
      }
      paint(ctx, time);
    } catch (error) {
      console.warn("[city trailer] Rendering failed", error);
      fail(ctx, "画面渲染失败，请重试。", { resetScene: true });
      return;
    }
    ctx.frame = requestAnimationFrame(() => frame(ctx));
  }

  function begin(ctx) {
    const musicPlaying = window.ClaudeOnePlayer?.getState().playing;
    if (document.hidden || musicPlaying) {
      ctx.audio.pause();
      show(ctx, "paused", musicPlaying ? "站点音乐已开始播放，预告片已暂停。" : "预告片已暂停。");
      releaseSound(ctx);
      return;
    }
    show(ctx, "playing");
    frame(ctx);
  }

  async function prepareScene(ctx, signal) {
    await loadScripts(metadata.citySceneJs);
    signal.throwIfAborted();
    await loadScripts(metadata.trailerSceneJs);
    signal.throwIfAborted();
    return window.CityShuttleTrailerScene.create(ctx.canvas, { signal });
  }

  function updateIdleStatus(ctx) {
    if (ctx.state !== "idle") return;
    const waiting = !ctx.scene ? "正在准备三维场景…" :
      ctx.audio.readyState < HTMLMediaElement.HAVE_CURRENT_DATA ? "正在载入配乐…" : "";
    ctx.stage.setAttribute("aria-busy", String(Boolean(waiting)));
    ctx.status.textContent = waiting;
  }

  function preloadScene(ctx) {
    if (ctx.scene) return Promise.resolve(ctx.scene);
    if (ctx.preparing) return ctx.preparing.promise;
    const controller = new AbortController();
    const preparation = ctx.preparing = { controller };
    preparation.promise = prepareScene(ctx, controller.signal).then(scene => {
      if (current !== ctx || ctx.preparing !== preparation) {
        scene.destroy();
        return null;
      }
      ctx.scene = scene;
      updateIdleStatus(ctx);
      return scene;
    }).catch(error => {
      if (current === ctx && ctx.preparing === preparation) {
        console.warn("[city trailer] Scene preparation failed", error);
        fail(ctx, "无法载入实时画面。请确认浏览器支持 WebGL 2，并重试。", { resetScene: true });
      }
      return null;
    }).finally(() => {
      if (ctx.preparing === preparation) ctx.preparing = null;
    });
    return preparation.promise;
  }

  function stopPreload(ctx) {
    const preparation = ctx.preparing;
    ctx.preparing = null;
    preparation?.controller.abort();
  }

  function preloadSoundtrack(ctx) {
    if (!ctx.audio.hasAttribute("src")) ctx.audio.src = soundtrack;
  }

  function forgetSoundtrack(ctx) {
    ctx.audio.removeAttribute("src");
    ctx.audio.load();
  }

  function preload(ctx) {
    preloadSoundtrack(ctx);
    void preloadScene(ctx);
    updateIdleStatus(ctx);
  }

  async function play(ctx) {
    if (ctx.state === "playing") {
      pause(ctx);
      return;
    }
    if (ctx.state === "loading" || ctx.developer) return;

    ctx.sequence = "";
    const resume = ctx.state === "paused";
    const ready = !!ctx.scene;
    const attempt = ++ctx.attempt;
    const valid = () => current === ctx && ctx.attempt === attempt;
    show(ctx, "loading", "正在准备实时场景与配乐…");

    if (!resume) {
      ctx.audio.currentTime = 0;
      paint(ctx, 0, true);
    }
    preloadSoundtrack(ctx);
    const sceneReady = preloadScene(ctx);

    // Request media playback in the click gesture. Hold the first play at zero
    // until the city is ready so the loading time never advances the cut list.
    if (ready) acquireSound(ctx);
    ctx.audio.muted = !ready;
    const audioReady = ctx.audio.play().then(() => {
      if (!ready && valid()) {
        ctx.audio.pause();
        ctx.audio.currentTime = 0;
      }
    }).catch(error => {
      // Keep preparing the city if the platform wants a second tap.
      if (error.name === "NotAllowedError") return error;
      throw error;
    });
    try {
      const [permissionError, scene] = await Promise.all([audioReady, sceneReady]);
      if (!valid() || !scene) return;
      if (permissionError) throw permissionError;
      ctx.audio.muted = false;
      if (!ready && !document.hidden) {
        acquireSound(ctx);
        await ctx.audio.play();
      }
      if (valid()) begin(ctx);
    } catch (error) {
      if (!valid()) return;
      if (error.name === "NotAllowedError") {
        show(ctx, "paused", "浏览器需要再次点按才能播放声音。");
        releaseSound(ctx);
        return;
      }
      console.warn("[city trailer] Loading failed", error);
      fail(ctx, ctx.audio.error ? "配乐载入失败，请重试。" : "无法载入实时画面。请确认浏览器支持 WebGL 2，并重试。", { resetMedia: !!ctx.audio.error });
    }
  }

  function closeDeveloper(ctx) {
    ++ctx.attempt;
    window.__page_city_shuttle?.unmount();
    ctx.developer = false;
    ctx.devHost.prepend(ctx.devReturn);
    ctx.devContent.close();
    ctx.devContent.replaceChildren();
    ctx.devHost.hidden = true;
    ctx.preview.hidden = false;
    ctx.sequence = "";
    paint(ctx, 0, true);
    show(ctx, "idle");
    preload(ctx);
    ctx.play.focus();
  }

  async function openDeveloper(ctx, autoStart = true) {
    const attempt = ++ctx.attempt;
    const template = document.getElementById("page-city-shuttle-developer");
    ctx.developer = true;
    ctx.fullscreen?.exit(false);
    ctx.sequence = "";
    stopFrame(ctx);
    stopPreload(ctx);
    ctx.audio.pause();
    forgetSoundtrack(ctx);
    releaseSound(ctx);
    show(ctx, "loading", "正在载入开发测试场景…");
    ctx.scene?.destroy();
    ctx.scene = null;
    try {
      const scripts = loadScripts(metadata.citySceneJs).then(() => loadScripts(metadata.developerJs));
      await Promise.all([scripts, ...metadata.developerCss.map(path => loadAsset(path, true))]);
      if (current !== ctx || attempt !== ctx.attempt) return;
      ctx.devContent.replaceChildren(template.content.cloneNode(true));
      ctx.preview.hidden = true;
      ctx.devHost.hidden = false;
      ctx.devContent.querySelector("[data-z-return]")?.append(ctx.devReturn);
      // Only the game viewport enters the top layer. All in-game panels stay inside the canvas bounds.
      ctx.devContent.showModal();
      window.__page_city_shuttle.mount(ctx.devContent, { autoStart });
      ctx.devContent.querySelector("[data-cs-canvas]")?.focus({preventScroll:true});
    } catch (error) {
      if (current !== ctx || attempt !== ctx.attempt) return;
      console.warn("[city trailer] Development scene failed", error);
      closeDeveloper(ctx);
      show(ctx, "error", "开发测试场景载入失败。");
    }
  }

  function handleKey(ctx, event) {
    const ignore = ctx.developer || event.defaultPrevented || event.isComposing ||
      event.ctrlKey || event.altKey || event.metaKey ||
      event.target.closest?.("input, textarea, select, [contenteditable]");
    if (!ignore && ctx.screen.hasAttribute("data-trailer-expanded") &&
        (event.code === "Space" || event.key === " ")) {
      event.preventDefault();
      event.stopPropagation();
      ctx.sequence = "";
      if (!event.repeat && ctx.state !== "loading") {
        ctx.screen.setAttribute("data-keyboard-transport", "");
        ctx.stage.removeAttribute("data-show-transport");
        void play(ctx);
      }
      return;
    }
    if (ignore || event.repeat || !["idle", "ended", "error"].includes(ctx.state)) {
      ctx.sequence = "";
      return;
    }
    const typed = ctx.sequence + event.key;
    let prefix = Math.min(typed.length, devSequence.length);
    while (prefix && !typed.endsWith(devSequence.slice(0, prefix))) prefix--;
    ctx.sequence = devSequence.slice(0, prefix);
    if (ctx.sequence === devSequence) {
      event.preventDefault();
      void openDeveloper(ctx);
    }
  }

  function mount(scope) {
    unmount();
    const root = scope.querySelector("[data-trailer-root]");
    if (!root) return;
    const query = key => root.querySelector("[data-trailer-" + key + "]");
    const controller = new AbortController();
    const audio = document.createElement("audio");
    audio.preload = "auto";
    audio.hidden = true;
    root.append(audio);

    const ctx = current = {
      root, controller, audio,
      preview: query("preview"), screen: query("screen"), stage: query("stage"), canvas: query("canvas"),
      poster: query("poster"), black: query("black"), caption: query("caption"),
      zh: query("zh"), en: query("en"), logo: query("logo"),
      play: query("play"), status: query("status"), progress: query("progress"), time: query("time"),
      devHost: query("dev"), devContent: query("dev-content"), devReturn: query("return"),
      fullscreen: window.CityShuttleTrailerFullscreen?.bind(root),
      reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)"),
      attempt: 0, sequence: "", frame: 0
    };
    ctx.black.hidden = false;

    const listen = (target, name, handler, options) =>
      target.addEventListener(name, handler, { ...options, signal: controller.signal });
    const playIcon = ctx.play.querySelector(".cs-trailer__play-icon");
    listen(ctx.play, "click", () => {
      ctx.screen.removeAttribute("data-keyboard-transport");
      void play(ctx);
    });
    listen(playIcon, "pointerenter", event => enterTransport(ctx, event));
    listen(playIcon, "pointerleave", () => ctx.stage.removeAttribute("data-show-transport"));
    listen(ctx.devReturn, "click", () => closeDeveloper(ctx));
    listen(ctx.devContent, "cancel", event => event.preventDefault());
    listen(ctx.logo, "load", () => {
      if (ctx.state === "paused" || ctx.state === "ended") paint(ctx, ctx.lastTime, true);
    });
    listen(ctx.canvas, "webglcontextlost", event => {
      event.preventDefault();
      fail(ctx, "图形上下文已中断，恢复后可重试。", { resetScene: true });
    });
    // Fullscreen Space belongs to the trailer before the site's player sees it.
    listen(window, "keydown", event => handleKey(ctx, event), { capture: true });
    listen(window, "blur", () => { ctx.sequence = ""; });
    listen(window, "claudeone:playerchange", event => {
      if (ctx.state === "playing" && event.detail.playing) pause(ctx, "站点音乐已开始播放，预告片已暂停。");
    });
    listen(document, "visibilitychange", () => {
      if (document.hidden) pause(ctx, "预告片已暂停。");
    });
    listen(audio, "ended", () => {
      if (ctx.state === "playing") finish(ctx);
    });
    listen(audio, "pause", () => {
      if (audio.paused && !audio.ended) pause(ctx, "预告片已暂停。");
    });
    listen(audio, "error", () => {
      if (audio.error && !ctx.developer) fail(ctx, "配乐载入失败，请重试。", { resetMedia: true });
    });
    listen(audio, "loadeddata", () => updateIdleStatus(ctx));
    listen(ctx.reducedMotion, "change", () => {
      if (ctx.state === "playing" || ctx.state === "paused") {
        ctx.lastTime = undefined;
        if (ctx.state === "paused" && ctx.scene) paint(ctx, audio.currentTime);
      }
    });
    ctx.observer = new ResizeObserver(() => {
      if (ctx.state === "paused" && ctx.scene) paint(ctx, audio.currentTime, true);
    });
    ctx.observer.observe(ctx.stage);
    paint(ctx, 0, true);
    show(ctx, "idle");
    const localTest = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname)
      && new URLSearchParams(location.search).get("playtest") === "1";
    if (localTest) void openDeveloper(ctx, false);
    else preload(ctx);
  }

  function unmount() {
    const ctx = current;
    if (!ctx) return;
    current = null;
    ctx.fullscreen?.destroy();
    ctx.controller.abort();
    stopPreload(ctx);
    ctx.observer.disconnect();
    stopFrame(ctx);
    if (ctx.developer) {
      window.__page_city_shuttle?.unmount();
      ctx.devContent.close();
      ctx.devHost.prepend(ctx.devReturn);
    }
    ctx.scene?.destroy();
    ctx.audio.pause();
    forgetSoundtrack(ctx);
    ctx.audio.remove();
    releaseSound(ctx);
  }

  window.__page_city_shuttle_trailer = { mount, unmount };
})();
