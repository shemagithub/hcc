import { useUserInfo, useUserToken } from "@/store/userStore";

/**
 * permission/role check hook
 * @param baseOn - check type: 'role' or 'permission'
 *
 * @example
 * // permission check
 * const { check, checkAny, checkAll } = useAuthCheck('permission');
 * check('user.create')
 * checkAny(['user.create', 'user.edit'])
 * checkAll(['user.create', 'user.edit'])
 *
 * @example
 * // role check
 * const { check, checkAny, checkAll } = useAuthCheck('role');
 * check('admin')
 * checkAny(['admin', 'editor'])
 * checkAll(['admin', 'editor'])
 */
export const useAuthCheck = (baseOn: "role" | "permission" = "permission") => {
	const { accessToken: userAccessToken } = useUserToken();
	const { permissions = [], roles = [] } = useUserInfo();

	// Staff portal users authenticate via staffStore / localStorage, not userStore
	const staffAccessToken = (() => {
		try {
			const raw = localStorage.getItem("staffToken");
			if (!raw) return "";
			const parsed = JSON.parse(raw);
			return parsed?.accessToken || "";
		} catch {
			return "";
		}
	})();

	const accessToken = userAccessToken || staffAccessToken;

	// depends on baseOn to select resource pool
	const resourcePool = baseOn === "role" ? roles : permissions;

	// check if item exists
	const check = (item: string): boolean => {
		// if user is not logged in, return false
		if (!accessToken) {
			return false;
		}
		// Staff portals often have empty permission catalogs — allow when logged in
		// and the nav item has no real permission codes to satisfy.
		if (!resourcePool || resourcePool.length === 0) {
			return true;
		}
		return resourcePool.some((p) => p.code === item);
	};

	// check if any item exists
	const checkAny = (items: string[]) => {
		if (items.length === 0) {
			return true;
		}
		return items.some((item) => check(item));
	};

	// check if all items exist
	const checkAll = (items: string[]) => {
		if (items.length === 0) {
			return true;
		}
		return items.every((item) => check(item));
	};

	return { check, checkAny, checkAll };
};
