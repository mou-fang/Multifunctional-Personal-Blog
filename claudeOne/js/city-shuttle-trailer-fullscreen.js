(function () {
  "use strict";

  function bind(root) {
    const screen = root.querySelector("[data-trailer-screen]");
    const button = root.querySelector("[data-trailer-fullscreen]");
    const play = root.querySelector("[data-trailer-play]");
    const overlay = root.querySelector("[data-trailer-fullscreen-fallback]");
    const host = screen.parentNode;
    const controller = new AbortController();
    const canExpand = () => document.fullscreenEnabled && typeof screen.requestFullscreen === "function";
    const canOpenOverlay = typeof overlay.showModal === "function";
    const expanded = () => document.fullscreenElement === screen || overlay.open;
    const listen = (target, type, handle) => target.addEventListener(type, handle, { signal: controller.signal });
    let scrollPosition;
    let revision = 0;
    let requesting = false;

    function sync() {
      const active = expanded();
      const wasActive = screen.hasAttribute("data-trailer-expanded");
      screen.toggleAttribute("data-trailer-expanded", active);
      if (active && !wasActive) play.focus({ preventScroll: true });
      if (!active) screen.removeAttribute("data-keyboard-transport");
      button.title = active ? "退出全屏" : "全屏";
      button.setAttribute("aria-label", button.title);
      button.setAttribute("aria-pressed", String(active));
    }

    function restoreOverlay(restoreFocus = true) {
      if (!scrollPosition) return;
      const position = scrollPosition;
      scrollPosition = null;
      if (overlay.open) overlay.close();
      host.insertBefore(screen, overlay);
      document.documentElement.classList.remove("cs-trailer-fullscreen-lock");
      sync();
      if (restoreFocus && button.isConnected) {
        window.scrollTo({ ...position, behavior: "instant" });
        button.focus({ preventScroll: true });
      }
    }

    async function enter() {
      if (requesting) return;
      const ticket = revision;
      if (canExpand()) {
        requesting = true;
        try {
          await screen.requestFullscreen();
          if (ticket !== revision && document.fullscreenElement === screen) {
            await document.exitFullscreen();
          }
          return;
        } catch (_) {
          // A browser or frame may deny native fullscreen but still allow a modal.
        } finally {
          requesting = false;
        }
      }
      if (ticket !== revision || !canOpenOverlay) return;
      scrollPosition = { left: window.scrollX, top: window.scrollY };
      overlay.append(screen);
      try {
        overlay.showModal();
      } catch (_) {
        restoreOverlay();
        return;
      }
      document.documentElement.classList.add("cs-trailer-fullscreen-lock");
      sync();
    }

    function exit(restoreFocus = true) {
      revision++;
      restoreOverlay(restoreFocus);
      if (document.fullscreenElement === screen) {
        void document.exitFullscreen().catch(() => {});
      }
    }

    listen(button, "click", () => {
      if (expanded()) exit();
      else void enter();
    });
    listen(document, "fullscreenchange", sync);
    listen(document, "keydown", event => {
      if (event.key !== "Escape" || event.defaultPrevented || !expanded()) return;
      event.preventDefault();
      exit();
    });
    listen(overlay, "cancel", (event) => {
      event.preventDefault();
      exit();
    });
    listen(overlay, "close", () => {
      if (!overlay.open) restoreOverlay();
    });
    button.hidden = !canExpand() && !canOpenOverlay;

    return {
      exit,
      destroy() {
        controller.abort();
        exit(false);
      }
    };
  }

  window.CityShuttleTrailerFullscreen = Object.freeze({ bind });
})();
