/* ===== claudeOne :: player.js =====
 * Global audio player — survives page navigation in the SPA shell.
 *   - Reads playlist from window.__MUSIC_PLAYLIST (injected by music/playlist.js).
 *   - Playback: play / pause / next / prev / seek / volume / mute.
 *   - Modes: shuffle (on/off), repeat (off / one / all).
 *   - UI: expand (full bar) / minimize (thin floating strip).
 *   - Drag & drop: audio files → added to queue, metadata from filename.
 *   - State persisted to localStorage (volume, last playlist track and position).
 *   - Opens minimized with the last track loaded and paused.
 * Exposes: window.ClaudeOnePlayer
 */

(function initPlayer() {

  /* ---- DOM refs ----------------------------------------------------------- */
  const root         = document.querySelector("[data-global-player]");
  const coverImg     = document.querySelector("[data-gp-cover]");
  const coverPh      = document.querySelector("[data-gp-cover-placeholder]");
  const titleEl      = document.querySelector("[data-gp-title]");
  const metaEl       = document.querySelector("[data-gp-meta]");
  const sourceEl     = document.querySelector("[data-gp-source]");
  const seekInput    = document.querySelector("[data-gp-seek]");
  const progressFill = document.querySelector("[data-gp-progress-fill]");
  const progressThumb= document.querySelector("[data-gp-progress-thumb]");
  const currentTEl   = document.querySelector("[data-gp-current-time]");
  const durationEl   = document.querySelector("[data-gp-duration]");
  const playBtn      = document.querySelector("[data-gp-play]");
  const prevBtn      = document.querySelector("[data-gp-prev]");
  const nextBtn      = document.querySelector("[data-gp-next]");
  const modeBtn     = document.querySelector("[data-gp-mode]");
  const volumeSlider = document.querySelector("[data-gp-volume]");
  const volumeIcon   = document.querySelector("[data-gp-volume-icon]");
  const playlistBtn  = document.querySelector("[data-gp-playlist]");
  const expandBtn    = document.querySelector("[data-gp-expand]");
  const audioEl      = document.querySelector("[data-gp-audio]");

  /* ---- State -------------------------------------------------------------- */
  let playlist   = [];
  let currentIdx = -1;
  let isPlaying  = false;
  let volume     = 80;
  let lastVolume = 80;
  let muted      = false;
  let shuffle    = false;
  let shuffleOrder = [];
  let shufflePos   = -1;
  let repeatMode = "off";
  let minimized  = true;
  let trackLoadError = false;
  let playbackRequested = false;
  let pendingResume = null;

  const STORAGE_VOL  = "claudeOne:lens-preview:player-volume";
  const STORAGE_IDX  = "claudeOne:lens-preview:player-last-idx";
  const STORAGE_TIME = "claudeOne:lens-preview:player-last-time";
  const STORAGE_TRACK = "claudeOne:lens-preview:player-last-src";
  const STORAGE_SHUFFLE = "claudeOne:lens-preview:player-shuffle";
  const STORAGE_REPEAT  = "claudeOne:lens-preview:player-repeat";

  /* ---- Helpers ------------------------------------------------------------ */
  function fmtTime(sec) {
    if (!Number.isFinite(sec) || sec < 0) return "00:00";
    const m = Math.floor(sec / 60);
    const s = Math.floor(sec % 60);
    return String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0");
  }

  function revokeTrackObjectUrl(track) {
    if (!track || !track.objectUrlOwned || !track.src || !track.src.startsWith("blob:")) return;
    try { URL.revokeObjectURL(track.src); } catch (_) {}
    track.objectUrlOwned = false;
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_VOL, volume); } catch (_) {}
    try { localStorage.setItem(STORAGE_SHUFFLE, shuffle ? "1" : "0"); } catch (_) {}
    try { localStorage.setItem(STORAGE_REPEAT, repeatMode); } catch (_) {}
    savePlaybackPosition();
  }

  function savePlaybackPosition(time) {
    if (pendingResume || currentIdx < 0 || currentIdx >= playlist.length) return;
    const track = playlist[currentIdx];
    // Temporary uploads cannot be reopened after their Blob URLs expire.
    if (track.source !== "playlist") return;
    const position = time === undefined ? audioEl.currentTime : time;
    if (!Number.isFinite(position) || position < 0) return;
    try {
      localStorage.setItem(STORAGE_IDX, String(currentIdx));
      localStorage.setItem(STORAGE_TRACK, track.src);
      localStorage.setItem(STORAGE_TIME, String(position));
    } catch (_) {}
  }

  function loadSavedState() {
    try {
      const v = localStorage.getItem(STORAGE_VOL);
      const savedVolume = parseInt(v, 10);
      if (Number.isFinite(savedVolume)) volume = Math.max(0, Math.min(100, savedVolume));
      lastVolume = volume || 80;
    } catch (_) {}
    try {
      const s = localStorage.getItem(STORAGE_SHUFFLE);
      shuffle = s === "1";
    } catch (_) {}
    try {
      const r = localStorage.getItem(STORAGE_REPEAT);
      if (r === "off" || r === "one") repeatMode = r;
      else if (r === "all") repeatMode = "off";
    } catch (_) {}
    if (repeatMode === "one") {
      shuffle = false;
      shuffleOrder = [];
      shufflePos = -1;
    }
  }

  /* ---- Mute helpers -------------------------------------------------------- */
  function updateVolumeIcon() {
    if (!volumeIcon) return;
    const silent = muted || volume === 0;
    volumeIcon.setAttribute("data-volume", silent ? "muted" : volume < 66 ? "low" : "high");
    volumeIcon.setAttribute("aria-pressed", String(silent));
    volumeIcon.setAttribute("title", silent ? "取消静音" : "静音");
  }

  function applyVolume() {
    audioEl.muted = muted || volume === 0;
    audioEl.volume = muted ? 0 : volume / 100;
    if (volumeSlider) volumeSlider.value = muted ? 0 : volume;
    updateVolumeIcon();
  }

  function unmute() {
    if (muted) {
      muted = false;
      if (volume === 0) volume = lastVolume || 50;
      applyVolume();
    }
  }

  /* ---- Shuffle helpers ---------------------------------------------------- */
  function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }

  function buildShuffleOrder(anchorIdx) {
    const len = playlist.length;
    if (len === 0) { shuffleOrder = []; shufflePos = -1; return; }
    const arr = [];
    for (let i = 0; i < len; i++) arr.push(i);

    if (anchorIdx >= 0 && anchorIdx < len) {
      const rest = shuffleArray(arr.filter(function (idx) { return idx !== anchorIdx; }));
      shuffleOrder = [anchorIdx].concat(rest);
      shufflePos = 0;
      return;
    }

    shuffleOrder = shuffleArray(arr);
    shufflePos = currentIdx >= 0 ? shuffleOrder.indexOf(currentIdx) : 0;
    if (shufflePos < 0) shufflePos = 0;
  }

  function ensureShuffleOrder() {
    if (!shuffle) return;
    if (!shuffleOrder.length || shuffleOrder.length !== playlist.length) {
      buildShuffleOrder(currentIdx);
      return;
    }
    for (let i = 0; i < shuffleOrder.length; i++) {
      if (shuffleOrder[i] < 0 || shuffleOrder[i] >= playlist.length) {
        buildShuffleOrder(currentIdx);
        return;
      }
    }
  }

  function syncShufflePosToCurrent() {
    if (!shuffle) return;
    ensureShuffleOrder();
    shufflePos = shuffleOrder.indexOf(currentIdx);
    if (shufflePos < 0) buildShuffleOrder(currentIdx);
  }

  function getNextIndex() {
    if (!playlist.length) return -1;
    if (shuffle) {
      ensureShuffleOrder();
      if (currentIdx < 0) {
        if (shufflePos < 0) shufflePos = 0;
        return shuffleOrder[shufflePos] || 0;
      }
      if (shufflePos < 0 || shuffleOrder[shufflePos] !== currentIdx) syncShufflePosToCurrent();
      if (shuffleOrder.length <= 1) return currentIdx >= 0 ? currentIdx : 0;
      if (shufflePos >= shuffleOrder.length - 1) {
        buildShuffleOrder(currentIdx);
        shufflePos = 1;
        return shuffleOrder[shufflePos];
      }
      shufflePos++;
      return shuffleOrder[shufflePos];
    }
    const next = currentIdx + 1;
    if (next >= playlist.length) return -1;
    return next;
  }

  function getPrevIndex() {
    if (!playlist.length) return -1;
    if (shuffle) {
      ensureShuffleOrder();
      if (currentIdx < 0) {
        if (shufflePos < 0) shufflePos = 0;
        return shuffleOrder[shufflePos] || 0;
      }
      if (shufflePos < 0 || shuffleOrder[shufflePos] !== currentIdx) syncShufflePosToCurrent();
      if (shuffleOrder.length <= 1) return currentIdx >= 0 ? currentIdx : 0;
      if (shufflePos <= 0) shufflePos = shuffleOrder.length - 1;
      else shufflePos--;
      return shuffleOrder[shufflePos];
    }
    if (currentIdx <= 0) return playlist.length - 1;
    return currentIdx - 1;
  }

  /* ---- UI updates --------------------------------------------------------- */
  function updatePlayBtn() {
    if (!playBtn) return;
    const label = isPlaying ? "暂停" : "播放";
    playBtn.setAttribute("data-play-icon", isPlaying ? "pause" : "play");
    playBtn.setAttribute("aria-label", label);
    playBtn.setAttribute("title", label);
  }

  function getPlaybackMode() {
    if (repeatMode === "one") return "one";
    return shuffle ? "shuffle" : "sequence";
  }

  function applyPlaybackModeEffects() {
    var shouldLoop = getPlaybackMode() === "one";
    audioEl.loop = shouldLoop;
    if (shouldLoop) audioEl.setAttribute("loop", "");
    else audioEl.removeAttribute("loop");
  }

  function updateModeBtn() {
    applyPlaybackModeEffects();
    if (!modeBtn) return;
    var stableMode = getPlaybackMode();
    var stableTitle = stableMode === "shuffle" ? "随机播放" : stableMode === "one" ? "单曲循环" : "顺序播放";
    modeBtn.setAttribute("title", stableTitle);
    modeBtn.setAttribute("aria-label", stableTitle);
    modeBtn.setAttribute("data-mode", stableMode);
    if (stableMode !== "sequence") {
      modeBtn.classList.add("global-player__btn--active");
    } else {
      modeBtn.classList.remove("global-player__btn--active");
    }
  }

  function setPlaybackMode(mode) {
    if (mode === "shuffle") {
      shuffle = true;
      repeatMode = "off";
      buildShuffleOrder(currentIdx);
    } else if (mode === "one") {
      shuffle = false;
      shuffleOrder = [];
      shufflePos = -1;
      repeatMode = "one";
    } else {
      shuffle = false;
      shuffleOrder = [];
      shufflePos = -1;
      repeatMode = "off";
    }
    updateModeBtn();
    saveState();
  }

  function updateCover(track) {
    if (!coverImg || !coverPh) return;
    if (track && track.cover && (track.cover.startsWith("data:image") || track.cover.startsWith("./") || track.cover.startsWith("blob:"))) {
      coverImg.src = track.cover;
      coverImg.hidden = false;
      coverPh.hidden = true;
    } else {
      coverImg.hidden = true;
      coverPh.hidden = false;
      if (track && track.title) {
        coverPh.textContent = track.title.charAt(0).toUpperCase();
      } else {
        coverPh.textContent = "?";
      }
    }
  }

  function updateTrackInfo(track) {
    [playBtn, prevBtn, nextBtn, modeBtn].forEach(function (button) {
      if (button) button.disabled = !track;
    });
    if (seekInput) {
      seekInput.disabled = true;
      seekInput.max = seekInput.value = "0";
      seekInput.removeAttribute("aria-valuetext");
    }
    if (durationEl) durationEl.textContent = "";
    if (currentTEl) currentTEl.textContent = "00:00";
    if (progressFill) progressFill.style.width = "0%";
    if (progressThumb) progressThumb.style.left = "0%";
    if (!track) {
      root.setAttribute("data-no-tracks", "");
      if (titleEl) titleEl.textContent = "歌单为空";
      if (metaEl) metaEl.textContent = "可从音乐解锁添加音频";
      if (sourceEl) sourceEl.textContent = "";
      updateCover(null);
      return;
    }
    root.removeAttribute("data-no-tracks");
    if (titleEl) titleEl.textContent = track.title || "Unknown";
    const parts = [];
    if (track.artist && track.artist !== "Unknown Artist") parts.push(track.artist);
    if (track.album) parts.push(track.album);
    if (metaEl) metaEl.textContent = parts.join(" · ") || " ";
    // Source badge
    if (sourceEl) {
      if (track.source === "external" || track.source === "drag") {
        sourceEl.textContent = track.source === "drag" ? "drag & drop" : "music tool";
        sourceEl.className = "global-player__source global-player__source--tool";
      } else {
        sourceEl.textContent = "project";
        sourceEl.className = "global-player__source global-player__source--project";
      }
    }
    updateCover(track);
  }

  function setMinimized(min) {
    minimized = min;
    if (min) {
      root.setAttribute("data-minimized", "");
      document.body.removeAttribute("data-player-expanded");
    } else {
      root.removeAttribute("data-minimized");
      document.body.setAttribute("data-player-expanded", "");
    }
    if (expandBtn) {
      const label = min ? "展开播放器" : "收起播放器";
      expandBtn.setAttribute("aria-expanded", String(!min));
      expandBtn.setAttribute("title", label);
      expandBtn.setAttribute("aria-label", label);
    }
    if (!min) updateProgress();
    saveState();
    emitPlayerChange("viewchange");
  }

  function cloneTrack(track, index) {
    if (!track) return null;
    return {
      index: index,
      src: track.src || "",
      title: track.title || "Unknown",
      artist: track.artist || "",
      album: track.album || "",
      duration: track.duration || "",
      cover: track.cover || "",
      source: track.source || ""
    };
  }

  function getPublicState() {
    return {
      playing: isPlaying,
      currentTime: pendingResume ? pendingResume.time : audioEl.currentTime || 0,
      duration: audioEl.duration || 0,
      volume: muted ? 0 : volume,
      mute: muted || volume === 0,
      currentIndex: currentIdx,
      track: currentIdx >= 0 && currentIdx < playlist.length ? cloneTrack(playlist[currentIdx], currentIdx) : null,
      mode: getPlaybackMode(),
      shuffle: shuffle,
      repeat: repeatMode,
      minimized: minimized,
      playlistLength: playlist.length
    };
  }

  function emitPlayerChange(reason) {
    if (typeof window.CustomEvent !== "function") return;
    window.dispatchEvent(new CustomEvent("claudeone:playerchange", {
      detail: Object.assign({ reason: reason || "state" }, getPublicState())
    }));
  }

  function openPlaylistPage() {
    if (window.__ClaudeOneRouter && typeof window.__ClaudeOneRouter.go === "function") {
      window.__ClaudeOneRouter.go("playlist");
    } else {
      window.location.href = "/tools/playlist";
    }
  }

  /* ---- Audio events ------------------------------------------------------- */
  function onAudioLoaded() {
    trackLoadError = false;
    if (pendingResume) {
      const savedTime = pendingResume.time;
      pendingResume = null;
      if (savedTime > 0 && Number.isFinite(audioEl.duration) && savedTime < audioEl.duration) {
        try { audioEl.currentTime = savedTime; } catch (_) {}
      }
    }
    if (durationEl) durationEl.textContent = fmtTime(audioEl.duration);
    updateProgress();
    emitPlayerChange("loadedmetadata");
  }

  function onAudioTimeUpdate() {
    if (!trackLoadError) updateProgress();
  }

  function replayCurrentTrack() {
    if (currentIdx < 0 || currentIdx >= playlist.length) return;
    playbackRequested = true;
    trackLoadError = false;
    try { audioEl.currentTime = 0; } catch (_) {}
    updateProgress();

    audioEl.play().then(function () {
      isPlaying = true;
      root.removeAttribute("hidden");
      root.setAttribute("data-playing", "");
      updatePlayBtn();
      saveState();
      emitPlayerChange("repeatone");
    }).catch(function (e) {
      console.warn("[player] Repeat-one replay blocked:", e.message);
      isPlaying = false;
      root.removeAttribute("data-playing");
      updatePlayBtn();
    });
  }

  function updateProgress() {
    // Metadata loading can emit a zero-time update before the saved seek applies.
    if (pendingResume) return;
    const dur = audioEl.duration;
    const cur = audioEl.currentTime;
    if (!Number.isFinite(dur) || dur <= 0) return;
    if (!minimized) {
      const pct = (cur / dur) * 100;
      const time = fmtTime(cur);
      if (progressFill) progressFill.style.width = pct + "%";
      if (progressThumb) progressThumb.style.left = pct + "%";
      if (currentTEl && currentTEl.textContent !== time) currentTEl.textContent = time;
      if (seekInput) {
        seekInput.disabled = false;
        seekInput.max = String(dur);
        seekInput.value = String(cur);
        seekInput.setAttribute("aria-valuetext", time + " / " + fmtTime(dur));
      }
    }
    savePlaybackPosition();
  }

  function clearCurrentTrack() {
    currentIdx = -1;
    pendingResume = null;
    playbackRequested = false;
    audioEl.removeAttribute("src");
    audioEl.load();
    isPlaying = false;
    root.removeAttribute("data-playing");
    updatePlayBtn();
    updateTrackInfo(null);
    if (!minimized) setMinimized(true);
  }

  function onAudioEnded() {
    if (getPlaybackMode() === "one") {
      replayCurrentTrack();
      return;
    }
    // Remove external/drag tracks after playback — they are temporary
    if (currentIdx >= 0 && currentIdx < playlist.length) {
      var src = playlist[currentIdx].source;
      if (src === "external" || src === "drag") {
        var removed = playlist.splice(currentIdx, 1)[0];
        revokeTrackObjectUrl(removed);
        // Adjust index: if we removed the last track, go to start
        if (currentIdx >= playlist.length) currentIdx = playlist.length - 1;
        if (shuffle) buildShuffleOrder(currentIdx);
        if (playlist.length === 0) {
          clearCurrentTrack();
          emitPlayerChange("playlistchange");
          return;
        }
      }
    }
    var nextIdx = getNextIndex();
    if (nextIdx < 0) {
      isPlaying = false;
      updatePlayBtn();
      root.removeAttribute("data-playing");
      audioEl.currentTime = 0;
      updateProgress();
      return;
    }
    loadAndPlay(nextIdx);
  }

  function onAudioError() {
    trackLoadError = true;
    if (!playbackRequested) {
      isPlaying = false;
      updatePlayBtn();
      root.removeAttribute("data-playing");
      return;
    }
    if (getPlaybackMode() === "one") {
      isPlaying = false;
      updatePlayBtn();
      root.removeAttribute("data-playing");
      return;
    }
    setTimeout(function () {
      if (trackLoadError && playbackRequested) {
        const nextIdx = getNextIndex();
        if (nextIdx >= 0 && nextIdx !== currentIdx) {
          loadAndPlay(nextIdx);
        } else {
          isPlaying = false;
          updatePlayBtn();
          root.removeAttribute("data-playing");
        }
      }
    }, 500);
  }

  /* ---- Core playback ------------------------------------------------------ */
  function loadAndPlay(idx) {
    if (idx < 0 || idx >= playlist.length) return;
    pendingResume = null;
    playbackRequested = true;
    currentIdx = idx;
    if (shuffle) syncShufflePosToCurrent();
    trackLoadError = false;
    const track = playlist[idx];
    updateTrackInfo(track);
    emitPlayerChange("trackchange");

    audioEl.preload = "auto";
    audioEl.src = track.src;
    audioEl.load();
    applyPlaybackModeEffects();
    savePlaybackPosition(0);
    audioEl.play().then(function () {
      isPlaying = true;
      root.removeAttribute("hidden");
      root.setAttribute("data-playing", "");
      updatePlayBtn();
      saveState();
    }).catch(function (e) {
      console.warn("[player] Autoplay blocked:", e.message);
      isPlaying = false;
      root.removeAttribute("data-playing");
      updatePlayBtn();
      root.removeAttribute("hidden");
      if (minimized) setMinimized(false);
    });
  }

  function playCurrent() {
    playbackRequested = true;
    audioEl.preload = "auto";
    if (currentIdx < 0 && playlist.length > 0) {
      loadAndPlay(0);
      return;
    }
    applyPlaybackModeEffects();
    audioEl.play().then(function () {
      isPlaying = true;
      root.setAttribute("data-playing", "");
      updatePlayBtn();
    }).catch(function (e) {
      console.warn("[player] Play blocked:", e.message);
    });
  }

  function pauseCurrent() {
    playbackRequested = false;
    audioEl.pause();
    isPlaying = false;
    root.removeAttribute("data-playing");
    updatePlayBtn();
  }

  /* ---- Public API --------------------------------------------------------- */
  var API = {
    play: function () {
      if (!playlist.length) return;
      if (minimized) setMinimized(false);
      playCurrent();
    },

    pause: function () { pauseCurrent(); },

    toggle: function () {
      if (!playlist.length) return;
      if (isPlaying) pauseCurrent(); else playCurrent();
    },

    load: function (track) {
      if (!track || !track.src) return;
      root.removeAttribute("hidden");
      if (minimized) setMinimized(false);
      var idx = playlist.length;
      playlist.push({
        src: track.src,
        title: track.title || "Unknown",
        artist: track.artist || "",
        album: track.album || "",
        duration: track.duration || "",
        cover: track.cover || "",
        source: "external",
        objectUrlOwned: track.src.indexOf("blob:") === 0
      });
      if (shuffle) buildShuffleOrder(idx);
      loadAndPlay(idx);
    },

    next: function () {
      if (!playlist.length) return;
      var n = getNextIndex();
      if (n < 0) n = 0;
      loadAndPlay(n);
    },

    prev: function () {
      if (!playlist.length) return;
      if (audioEl.currentTime > 3) {
        audioEl.currentTime = 0;
        updateProgress();
        return;
      }
      loadAndPlay(getPrevIndex());
    },

    skipTo: function (idx) {
      if (idx >= 0 && idx < playlist.length) loadAndPlay(idx);
    },

    seek: function (seconds) {
      if (!Number.isFinite(seconds) || !Number.isFinite(audioEl.duration) || audioEl.duration <= 0) return;
      audioEl.currentTime = Math.max(0, Math.min(seconds, audioEl.duration));
      updateProgress();
    },

    setVolume: function (v) {
      volume = Math.max(0, Math.min(100, Number(v) || 0));
      muted = false;
      lastVolume = volume || 80;
      applyVolume();
      saveState();
    },

    toggleMute: function () {
      if (muted || volume === 0) {
        muted = false;
        if (volume === 0) volume = lastVolume || 50;
      } else {
        muted = true;
        lastVolume = volume || 80;
      }
      applyVolume();
      saveState();
    },

    cycleMode: function () {
      var nextMode = "sequence";
      var currentMode = getPlaybackMode();
      if (currentMode === "sequence") {
        nextMode = "shuffle";
        if (window.ClaudeOne && window.ClaudeOne.toast) window.ClaudeOne.toast("随机播放", "ok", 1800);
      } else if (currentMode === "shuffle") {
        nextMode = "one";
        if (window.ClaudeOne && window.ClaudeOne.toast) window.ClaudeOne.toast("单曲循环", "ok", 1800);
      } else {
        nextMode = "sequence";
        if (window.ClaudeOne && window.ClaudeOne.toast) window.ClaudeOne.toast("顺序播放", "ok", 1800);
      }
      setPlaybackMode(nextMode);
      emitPlayerChange("modechange");
    },

    addTracks: function (tracks) {
      if (!Array.isArray(tracks) || !tracks.length) return;
      playlist = playlist.concat(tracks);
      if (shuffle) buildShuffleOrder(currentIdx);
      if (currentIdx < 0 && playlist.length > 0) {
        loadAndPlay(0);
      }
      if (minimized && tracks.length > 0) setMinimized(false);
      emitPlayerChange("playlistchange");
    },

    removeTrack: function (idx) {
      if (idx < 0 || idx >= playlist.length) return;
      var removedTrack = playlist.splice(idx, 1)[0];
      if (idx === currentIdx) {
        audioEl.pause();
        revokeTrackObjectUrl(removedTrack);
        if (playlist.length > 0) {
          loadAndPlay(Math.min(idx, playlist.length - 1));
        } else {
          clearCurrentTrack();
        }
      } else if (idx < currentIdx) {
        revokeTrackObjectUrl(removedTrack);
        currentIdx--;
      } else {
        revokeTrackObjectUrl(removedTrack);
      }
      if (shuffle && playlist.length > 0) buildShuffleOrder(currentIdx);
      emitPlayerChange("playlistchange");
    },

    getState: function () {
      return getPublicState();
    },

    getPlaylist: function () {
      return playlist.map(function (track, index) { return cloneTrack(track, index); });
    },

    getSequentialPlaylist: function () {
      return playlist.map(function (track, index) { return cloneTrack(track, index); });
    },

    expand: function () { setMinimized(false); },
    minimize: function () { setMinimized(true); },
    openPlaylist: function () { openPlaylistPage(); },
    isMinimized: function () { return minimized; },

    on: function (event, fn) {
      if (typeof fn !== "function") return;
      switch (event) {
        case "play":       audioEl.addEventListener("play", fn); break;
        case "pause":      audioEl.addEventListener("pause", fn); break;
        case "timeupdate": audioEl.addEventListener("timeupdate", fn); break;
        case "ended":      audioEl.addEventListener("ended", fn); break;
        case "trackchange":
          audioEl.addEventListener("loadedmetadata", function _fn() {
            fn({ index: currentIdx, track: playlist[currentIdx] });
          });
          break;
      }
    }
  };

  /* ---- Drag & drop -------------------------------------------------------- */
  var dragCounter = 0;
  var SUPPORTED_EXTS = [".mp3", ".flac", ".wav", ".ogg", ".aac", ".m4a", ".wma", ".opus", ".webm", ".aiff"];

  function isAudioFile(file) {
    var name = file.name.toLowerCase();
    return SUPPORTED_EXTS.some(function (ext) { return name.endsWith(ext); });
  }

  function extractMetaFromFile(file) {
    var name = file.name;
    var ext = SUPPORTED_EXTS.find(function (e) { return name.toLowerCase().endsWith(e); }) || "";
    var base = name.slice(0, name.length - ext.length);
    var dash = base.indexOf(" - ");
    var title, artist;
    if (dash > 0) {
      artist = base.slice(0, dash).trim();
      title = base.slice(dash + 3).trim();
    } else {
      title = base.trim();
      artist = "Unknown Artist";
    }
    return { title: title, artist: artist };
  }

  root.addEventListener("dragenter", function (e) {
    e.preventDefault();
    dragCounter++;
    root.setAttribute("data-dragover", "");
  });

  root.addEventListener("dragleave", function (e) {
    e.preventDefault();
    dragCounter--;
    if (dragCounter === 0) root.removeAttribute("data-dragover");
  });

  root.addEventListener("dragover", function (e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "copy";
  });

  root.addEventListener("drop", function (e) {
    e.preventDefault();
    dragCounter = 0;
    root.removeAttribute("data-dragover");
    var files = Array.from(e.dataTransfer.files || []).filter(isAudioFile);
    if (!files.length) return;
    if (minimized) setMinimized(false);

    var tracks = files.map(function (file) {
      var meta = extractMetaFromFile(file);
      return {
        src: URL.createObjectURL(file),
        title: meta.title,
        artist: meta.artist,
        album: "",
        duration: "",
        cover: "",
        source: "drag",
        objectUrlOwned: true
      };
    });

    if (!playlist.length && tracks.length > 0) {
      updateTrackInfo(tracks[0]);
      root.removeAttribute("hidden");
    }

    playlist = playlist.concat(tracks);
    if (shuffle) buildShuffleOrder(currentIdx);
    if (currentIdx < 0 && playlist.length > 0) {
      loadAndPlay(0);
    }
    emitPlayerChange("playlistchange");
    if (window.ClaudeOne && window.ClaudeOne.toast) {
      window.ClaudeOne.toast("Added " + tracks.length + " track(s)", "ok", 2000);
    }
  });

  /* ---- Click events ------------------------------------------------------- */
  playBtn && playBtn.addEventListener("click", function (e) {
    if (!playlist.length) return;
    e.stopPropagation();
    if (isPlaying) pauseCurrent(); else playCurrent();
  });

  prevBtn && prevBtn.addEventListener("click", function () {
    if (!playlist.length) return;
    if (audioEl.currentTime > 3) {
      audioEl.currentTime = 0;
      updateProgress();
      return;
    }
    var idx = getPrevIndex();
    if (idx >= 0) loadAndPlay(idx);
  });

  nextBtn && nextBtn.addEventListener("click", function () {
    if (!playlist.length) return;
    var idx = getNextIndex();
    if (idx < 0) idx = 0;
    loadAndPlay(idx);
  });

  modeBtn && modeBtn.addEventListener("click", function () {
    API.cycleMode();
  });

  playlistBtn && playlistBtn.addEventListener("click", function () {
    openPlaylistPage();
  });

  volumeSlider && volumeSlider.addEventListener("input", function () {
    volume = parseInt(volumeSlider.value, 10) || 0;
    if (volume > 0) unmute();
    if (volume === 0) muted = true;
    lastVolume = volume || lastVolume;
    applyVolume();
    saveState();
  });

  volumeIcon && volumeIcon.addEventListener("click", function () {
    API.toggleMute();
  });

  expandBtn && expandBtn.addEventListener("click", function () {
    setMinimized(!minimized);
  });

  root.addEventListener("click", function (e) {
    if (!minimized) return;
    if (e.target.closest("button, input, [data-gp-progress-wrap]")) return;
    if (root.contains(e.target)) {
      setMinimized(false);
    }
  });

  seekInput?.addEventListener("input", function () { API.seek(seekInput.valueAsNumber); });

  // Close the mobile panel without intercepting the tap or changing playback.
  document.addEventListener("pointerdown", function (event) {
    if (!minimized && window.ClaudeOneDevice?.isCompact() && !root.contains(event.target)) setMinimized(true);
  }, { passive: true });
  window.addEventListener("claudeone:router-ready", function () {
    if (!minimized && window.ClaudeOneDevice?.isCompact()) setMinimized(true);
  });
  root.addEventListener("keydown", function (event) {
    if (event.key !== "Escape" || minimized) return;
    event.preventDefault();
    setMinimized(true);
    expandBtn?.focus({ preventScroll: true });
  });

  /* ---- Audio events ------------------------------------------------------- */
  audioEl.addEventListener("loadedmetadata", onAudioLoaded);
  audioEl.addEventListener("timeupdate", onAudioTimeUpdate);
  audioEl.addEventListener("ended", onAudioEnded);
  audioEl.addEventListener("error", onAudioError);
  audioEl.addEventListener("play", function () {
    isPlaying = true;
    root.setAttribute("data-playing", "");
    updatePlayBtn();
    saveState();
    emitPlayerChange("play");
  });
  audioEl.addEventListener("pause", function () {
    isPlaying = false;
    root.removeAttribute("data-playing");
    updatePlayBtn();
    saveState();
    emitPlayerChange("pause");
  });

  /* ---- Keyboard ----------------------------------------------------------- */
  document.addEventListener("keydown", function (e) {
    var tag = document.activeElement ? document.activeElement.tagName : "";
    if (e.defaultPrevented || ["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A", "SUMMARY"].includes(tag) || document.activeElement && document.activeElement.isContentEditable) return;
    /* Skip if a game page is active — those own their own Space handling */
    var curPage = document.body.getAttribute("data-page") || "";
    if (curPage === "onlyup" || curPage === "snake" || curPage === "doom" || curPage === "abyss") return;
    if (e.code === "Space" && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      API.toggle();
    }
  });

  /* ---- Init --------------------------------------------------------------- */
  function init() {
    loadSavedState();
    applyVolume();

    var raw = window.__MUSIC_PLAYLIST;
    if (Array.isArray(raw) && raw.length > 0) {
      playlist = raw.map(function (t, i) {
        return {
          src: t.file || t.src || "",
          title: t.title || "Unknown",
          artist: t.artist || "Unknown Artist",
          album: t.album || "",
          duration: t.duration || "",
          cover: t.cover || "",
          source: "playlist"
        };
      });
    }

    var savedIdx = -1;
    var savedSrc = "";
    var savedTime = 0;
    try {
      var si = localStorage.getItem(STORAGE_IDX);
      if (si !== null) savedIdx = parseInt(si, 10);
      savedSrc = localStorage.getItem(STORAGE_TRACK) || "";
      savedTime = parseFloat(localStorage.getItem(STORAGE_TIME)) || 0;
    } catch (_) {}
    var resumeIdx = savedSrc
      ? playlist.findIndex(function (track) { return track.src === savedSrc; })
      : savedIdx;
    var canResume = Number.isInteger(resumeIdx) && resumeIdx >= 0 && resumeIdx < playlist.length;
    if (playlist.length > 0) {
      currentIdx = canResume ? resumeIdx : 0;
      pendingResume = {
        time: canResume && Number.isFinite(savedTime) && savedTime > 0 ? savedTime : 0
      };
    }
    if (shuffle && playlist.length > 0) buildShuffleOrder(currentIdx);

    updateModeBtn();
    setMinimized(true);

    if (playlist.length > 0) {
      root.removeAttribute("hidden");
      updateTrackInfo(playlist[currentIdx]);
      if (currentTEl) currentTEl.textContent = fmtTime(pendingResume.time);
      audioEl.preload = "none";
      audioEl.src = playlist[currentIdx].src;
      audioEl.load();
      isPlaying = false;
      root.removeAttribute("data-playing");
      updatePlayBtn();
    } else {
      updateTrackInfo(null);
      root.removeAttribute("hidden");
    }

    window.__CLAUDEONE_PLAYER_LOADING = false;
    window.ClaudeOnePlayer = API;
    emitPlayerChange("ready");
  }

  // A back/forward cache restore keeps the old DOM and skips init().
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) {
      pauseCurrent();
      setMinimized(true);
    }
  });
  window.addEventListener("pagehide", function () { saveState(); });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

})();
