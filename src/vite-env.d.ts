/// <reference types="vite/client" />

interface ImportMetaEnv {
	/** Default route path for the application */
	readonly VITE_APP_DEFAULT_ROUTE: string;
	/** Public path for static assets */
	readonly VITE_APP_PUBLIC_PATH: string;
	/** Router mode - frontend or backend */
	readonly VITE_APP_ROUTER_MODE: string;
	/** Backend API base URL */
	readonly VITE_API_BASE_URL: string;
	/** Dev proxy target for /api requests */
	readonly VITE_API_PROXY_TARGET: string;
}

interface ImportMeta {
	readonly env: ImportMetaEnv;
}
