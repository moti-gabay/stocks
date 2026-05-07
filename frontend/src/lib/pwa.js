/** Service worker registration + PWA helpers. */
import { analytics, Events } from "./analytics";

let _deferredPrompt = null;
const _listeners = new Set();

function notify() {
  _listeners.forEach((cb) => {
    try {
      cb(_deferredPrompt);
    } catch {
      /* ignore */
    }
  });
}

export function registerPwa() {
  if (typeof window === "undefined") return;
  // Hide initial loader
  const loader = document.getElementById("app-loader");
  if (loader) {
    setTimeout(() => loader.classList.add("hidden"), 300);
    setTimeout(() => loader.remove(), 700);
  }

  if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("/sw.js")
        .catch(() => {
          /* offline / unsupported */
        });
    });
  }

  // PWA install prompt
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    _deferredPrompt = e;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    _deferredPrompt = null;
    analytics.track(Events.PwaInstalled);
    notify();
  });
}

export function onInstallPromptChange(cb) {
  _listeners.add(cb);
  // Fire immediately with current state
  cb(_deferredPrompt);
  return () => _listeners.delete(cb);
}

export async function triggerInstall() {
  if (!_deferredPrompt) return null;
  _deferredPrompt.prompt();
  const choice = await _deferredPrompt.userChoice;
  _deferredPrompt = null;
  notify();
  return choice?.outcome ?? null;
}

export function isStandalone() {
  if (typeof window === "undefined") return false;
  return (
    window.matchMedia?.("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
}
