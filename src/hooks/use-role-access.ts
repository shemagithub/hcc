import { useMemo } from "react";
import { useStaffInfo } from "@/store/staffStore";
import {
	hasRolePermission,
	isSuperAdminRole,
	getPortalLabel,
	filterNavItemsByPermissions,
	filterLeaveNavItems,
} from "@/constants/role-permissions";
import { canManageLeaveStaff } from "@/utils/leave-utils";

export function useRoleAccess() {
	const staff = useStaffInfo();

	return useMemo(() => {
		const role = staff?.role;
		const isSuperAdmin = Boolean(staff?.isSuperAdmin) || isSuperAdminRole(role);
		const permissions =
			(staff?.effectivePermissions as string[] | undefined) || (staff?.rolePermissions as string[] | undefined) || [];
		const portal = (staff?.roleControlPanel as string | undefined) || staff?.controlPanel || null;
		const canManageLeave = canManageLeaveStaff(staff);

		const can = (moduleKey: string, action: string) => hasRolePermission(permissions, moduleKey, action, isSuperAdmin);

		return {
			role,
			portal,
			portalLabel: getPortalLabel(portal),
			permissions,
			isSuperAdmin,
			isSystemRole: Boolean(staff?.roleIsSystem),
			canManageLeave,
			canView: (moduleKey: string) => can(moduleKey, "view"),
			canCreate: (moduleKey: string) => can(moduleKey, "create"),
			canEdit: (moduleKey: string) => can(moduleKey, "edit"),
			canDelete: (moduleKey: string) => can(moduleKey, "delete"),
			canApprove: (moduleKey: string) => can(moduleKey, "approve"),
			canManage: (moduleKey: string) => can(moduleKey, "manage"),
			canExport: (moduleKey: string) => can(moduleKey, "export"),
			canManageRoles: Boolean(staff?.canManageRoles) || isSuperAdmin,
			canDeleteRoles: Boolean(staff?.canDeleteRoles) || isSuperAdmin,
			filterNav: <T extends { path?: string; title?: string; children?: T[] }>(items: T[]) =>
				filterLeaveNavItems(
					filterNavItemsByPermissions(items, permissions, isSuperAdmin),
					canManageLeave || isSuperAdmin,
				),
		};
	}, [staff]);
}

export function usePortalAccess(requiredPortal: string) {
	const staff = useStaffInfo();
	const { isSuperAdmin, portal } = useRoleAccess();

	const normalizedRequired = requiredPortal.toLowerCase().replace(/_/g, "-");
	const normalizedAssigned = (portal || staff?.controlPanel || "").toLowerCase().replace(/_/g, "-");

	return isSuperAdmin || normalizedAssigned === normalizedRequired || normalizedAssigned.includes(normalizedRequired);
}
