import { useSyncExternalStore } from "react";

interface InstallEvent extends Event { prompt(): Promise<unknown> }

let installEvent: InstallEvent | null = null; // the browser sends it when the game can be installed
let waiting: ServiceWorker | null = null; // a new version that is ready
let status = "none";
const listeners = new Set<() => void>();
const change = () => { status = waiting ? "update" : installEvent ? "install" : "none"; for (const listener of listeners) listener(); };

/** What the start screen can offer: a new version, an installation, or nothing. */
export const useAppStatus = () => useSyncExternalStore((listener) => { listeners.add(listener); return () => listeners.delete(listener); }, () => status, () => "none");

export async function install() {
  const event = installEvent;
  installEvent = null; // it works only once
  change();
  await event?.prompt();
}

export function update() {
  navigator.serviceWorker.addEventListener("controllerchange", () => location.reload(), { once: true });
  waiting?.postMessage("update");
}

/** An installed game should have its sounds without a connection too. */
const keepSounds = () => navigator.serviceWorker?.ready.then((r) => r.active?.postMessage("keep sounds"));

export function startApp() {
  window.addEventListener("beforeinstallprompt", (event) => { event.preventDefault(); installEvent = event as InstallEvent; change(); });
  window.addEventListener("appinstalled", () => { installEvent = null; change(); if (import.meta.env.PROD) void keepSounds(); });
  // A part of an old version can be gone after an update in another tab. Progress is saved, so start again.
  window.addEventListener("vite:preloadError", (event) => { if (navigator.onLine) { event.preventDefault(); location.reload(); } });
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  const register = async () => {
    const registration = await navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" });
    const look = () => { if (registration.waiting && navigator.serviceWorker.controller) { waiting = registration.waiting; change(); } };
    look();
    registration.addEventListener("updatefound", () => registration.installing?.addEventListener("statechange", look));
    // An installed game can stay open for days, so it looks again when the player comes back
    let last = Date.now();
    document.addEventListener("visibilitychange", () => {
      if (document.hidden || Date.now() - last < 3_600_000) return;
      last = Date.now();
      registration.update().catch(() => {});
    });
    if (matchMedia("(display-mode: standalone)").matches) void keepSounds();
  };
  const begin = () => void register().catch(() => {}); // the game works without it, for example in a private window
  if (document.readyState === "complete") begin(); else window.addEventListener("load", begin, { once: true });
}
