import packageJson from "../package.json";

/**
 * Global application configuration type definition
 */
export type GlobalConfig = {
	/** Application name */
	appName: string;
	/** Application version number */
	appVersion: string;
	/** Default route path for the application */
	defaultRoute: string;
	/** Public path for static assets */
	publicPath: string;
	/** Router mode - frontend or backend */
	routerMode: "frontend" | "backend";
	/** Backend API base URL (includes /api prefix) */
	apiBaseUrl: string;
	/** Backend origin URL without /api suffix */
	apiOrigin: string;
};

const DEFAULT_API_BASE_URL = "https://backend.hccafrica.com/api";
const DEFAULT_API_ORIGIN = "https://backend.hccafrica.com";
const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL || DEFAULT_API_BASE_URL;
const proxyTarget = (import.meta.env.VITE_API_PROXY_TARGET || DEFAULT_API_ORIGIN).replace(/\/$/, "");

/**
 * In local DEV, default to Vite's same-origin `/api` proxy (avoids CORS + CDN bot-check).
 * Set VITE_API_DIRECT=true only when you intentionally call the remote API from the browser.
 */
const apiBaseUrl = import.meta.env.DEV && import.meta.env.VITE_API_DIRECT !== "true" ? "/api" : configuredApiBaseUrl;

const apiOrigin = apiBaseUrl.startsWith("/") ? proxyTarget : apiBaseUrl.replace(/\/api\/?$/, "");

/**
 * Global configuration constants
 * Reads configuration from environment variables and package.json
 *
 * @warning
 * Please don't use the import.meta.env to get the configuration, use the GLOBAL_CONFIG instead
 */
export const GLOBAL_CONFIG: GlobalConfig = {
	appName: "HCC System",
	appVersion: packageJson.version,
	defaultRoute: import.meta.env.VITE_APP_DEFAULT_ROUTE || "/dashboard",
	publicPath: import.meta.env.VITE_APP_PUBLIC_PATH || "/",
	routerMode: (import.meta.env.VITE_APP_ROUTER_MODE as "frontend" | "backend") || "frontend",
	apiBaseUrl,
	apiOrigin,
};
