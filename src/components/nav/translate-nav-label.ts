import type { TFunction } from "i18next";

/**
 * Translate nav labels safely.
 * - Resolves i18n keys when present
 * - Never returns raw keys like "sys.nav.employee" (shown as SYS.NAV.EMPLOYEE via CSS uppercase)
 * - Falls back to a humanized last key segment when missing or when the key maps to an object
 */
export function translateNavLabel(t: TFunction, key?: string): string {
	if (!key) return "";

	const looksLikeI18nKey = key.includes(".") || key.startsWith("sys.");
	if (!looksLikeI18nKey) {
		return key;
	}

	const translated = t(key, { defaultValue: "" });
	if (translated && typeof translated === "string" && translated !== key) {
		return translated;
	}

	const last = key.split(".").pop() || key;
	return last
		.replace(/_section$/i, "")
		.replace(/_/g, " ")
		.replace(/([a-z])([A-Z])/g, "$1 $2")
		.replace(/\b\w/g, (char) => char.toUpperCase());
}
