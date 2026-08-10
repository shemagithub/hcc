import { useMemo } from "react";
import { useRoleAccess } from "@/hooks/use-role-access";

/**
 * Apply permission + leave visibility rules so "My Leave" always appears
 * in portal sidebars, while "Leave Management" only shows for approvers.
 */
export function usePortalNavData<
	T extends { name?: string; items: Array<{ path?: string; title?: string; children?: any[] }> },
>(navData: T[]) {
	const { filterNav } = useRoleAccess();

	return useMemo(
		() =>
			navData
				.map((group) => ({
					...group,
					items: filterNav(group.items),
				}))
				.filter((group) => group.items.length > 0),
		[navData, filterNav],
	);
}
