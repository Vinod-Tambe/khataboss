/**
 * ═══════════════════════════════════════════════════════════════════════════
 * Khataboss Frontend — single config file (no .env required)
 * Edit values here only. Keep cloudflareAccess in sync with backend
 * CLOUDFLARE_ACCESS in Khataboss-Backend/.env
 * ═══════════════════════════════════════════════════════════════════════════
 *
 * Two API origins (always set both — do not rely on one URL for both portals):
 *   adminApi*  → super-admin portal (master DB: /admin/*, owner CRUD, branding)
 *   ownerApi*  → owner/staff app (tenant DB: auth, girvi, accounts, …)
 * Local dev often uses the same origin; production may use different hosts.
 */

const isBrowser = typeof window !== "undefined";

const isTauriDesktop =
  isBrowser &&
  (window.__TAURI__ != null ||
    window.__TAURI_INTERNALS__ != null ||
    window.location.protocol === "tauri:");

const isLocalHost =
  isBrowser &&
  (window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname === "tauri.localhost");

/** true when app runs on localhost or inside the desktop (Tauri) exe */
const isDevelopment = isLocalHost || isTauriDesktop;

/** Super-admin portal API origin (master database) */
const productionAdminApiOrigin = "https://khataboss.in";
const developmentAdminApiOrigin = "http://localhost:9000";

/** Owner/staff portal API origin (tenant database) */
const productionOwnerApiOrigin = "https://khataboss.in";
const developmentOwnerApiOrigin = "http://localhost:9000";

/** Local API port when running as Tauri desktop (must match Backend APP_PORT / .env) */
const desktopBackendPort = 9000;

const adminApiOrigin = isDevelopment
  ? developmentAdminApiOrigin
  : productionAdminApiOrigin;

const ownerApiOrigin = isDevelopment
  ? developmentOwnerApiOrigin
  : productionOwnerApiOrigin;

const appConfig = {
  isDevelopment,
  isLocalHost,
  isTauriDesktop,
  desktopBackendPort,

  /** Dev server port — also set in package.json start script (PORT=3001) */
  devServerPort: 3001,

  /** Super-admin axios base URL (master DB) */
  adminApiBaseUrl: `${adminApiOrigin.replace(/\/$/, "")}/api/v1`,
  adminApiPublicUrl: adminApiOrigin.replace(/\/$/, ""),

  /** Owner/staff axios base URL (tenant DB) */
  ownerApiBaseUrl: `${ownerApiOrigin.replace(/\/$/, "")}/api/v1`,
  ownerApiPublicUrl: ownerApiOrigin.replace(/\/$/, ""),

  /**
   * Master switch for Cloudflare R2 image storage.
   * true  → upload and load images from Cloudflare R2
   * false → block image upload/select with access denied message
   * Must match backend CLOUDFLARE_ACCESS=true|false
   */
  cloudflareAccess: true,

  /** Shown when cloudflareAccess is false and user tries an image operation */
  imageAccessDenied: "Access denied. Cloudflare image storage is not enabled.",

  /** Cloudflare R2 public URL (custom domain or r2.dev URL) */
  r2PublicUrl: "https://pub-ac1e0016bdc54f2997d80ca2745601ff.r2.dev",

  /** OTP resend countdown (seconds) */
  otpExpirySeconds: 60,

  /** Idle session: no pointer/keyboard activity → warning → auto logout */
  idleSessionIdleMinutes: 2,
  idleSessionWarningSeconds: 10,

  /** CRA build: disable source maps (also in package.json build script) */
  generateSourceMap: false,
};

export function isCloudflareAccessEnabled() {
  return Boolean(appConfig.cloudflareAccess);
}

export const {
  isDevelopment: IS_DEV,
  adminApiBaseUrl,
  adminApiPublicUrl,
  ownerApiBaseUrl,
  ownerApiPublicUrl,
  r2PublicUrl,
  otpExpirySeconds,
  cloudflareAccess,
  imageAccessDenied,
  devServerPort,
} = appConfig;

/** @deprecated Use ownerApiBaseUrl or adminApiBaseUrl explicitly */
export const apiBaseUrl = ownerApiBaseUrl;

/** @deprecated Use ownerApiPublicUrl or adminApiPublicUrl explicitly */
export const apiPublicUrl = ownerApiPublicUrl;

export default appConfig;
