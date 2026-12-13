// Install prompt + service worker registration + update flow.
import { toast } from './utils.js?v1.0.13';

let deferred = null;
let installed = false;
const subs = new Set();
export const onInstallChange = (fn) => subs.add(fn);
const notify = () => subs.forEach((fn) => fn());

export const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
export const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const canPrompt = () => !!deferred;
export const isInstalled = () => installed || isStandalone();

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; notify(); });
window.addEventListener('appinstalled', () => { installed = true; deferred = null; notify(); toast('ORTHOCON installed on your device'); });

export async function promptInstall() {
  const event = deferred;
  if (!event) return false;
  deferred = null;
  try {
    await event.prompt();
    const { outcome } = await event.userChoice;
    if (outcome === 'accepted') installed = true;
    return installed;
  } catch {
    return false;
  } finally {
    notify();
  }
}

export function registerSW() {
  if (!('serviceWorker' in navigator)) return;
  const start = async () => {
    try {
      const reg = await navigator.serviceWorker.register('./sw.js');
      const offerUpdate = (w) => toast('A new version is available', { label: 'Update', run: () => w.postMessage('SKIP_WAITING') });
      if (reg.waiting && navigator.serviceWorker.controller) offerUpdate(reg.waiting);
      reg.addEventListener('updatefound', () => {
        const w = reg.installing;
        w?.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) offerUpdate(w); });
      });
      // Check for a new version whenever the app comes back to the foreground.
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
    } catch (err) { console.warn('SW registration failed', err); }
  };
  if (document.readyState === 'complete') start(); else window.addEventListener('load', start);
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!reloading) { reloading = true; location.reload(); } });
}
