// ─────────────────────────────────────────────────────────────
// ORTHOCON 2026 · App configuration
// This is the only file you normally need to touch for settings.
// ─────────────────────────────────────────────────────────────

export const CONFIG = {
  // Live content edited in the Admin Dashboard (/admin).
  // If this URL is unreachable, the app falls back to the last saved
  // copy on the device, then to data/official.json.
  // Set to '' to use bundled conference data only.
  API_URL: './api/content.php',

  // Bundled fallback data (shipped with the app).
  FALLBACK_URL: './data/official.json',

  // How often (minutes) an open app re-checks the content API for updates.
  REFRESH_MINUTES: 10,

  // Keys used for on-device storage. Change the prefix only if you
  // want to reset everyone's saved agenda.
  STORAGE_PREFIX: 'orthocon26_',
};
