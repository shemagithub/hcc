export const PORTAL_OPTIONS = [
	{ value: "dashboard", label: "SuperAdmin Dashboard", path: "/superadmin-dashboard" },
	{ value: "employee", label: "Employee Portal", path: "/employee/dashboard" },
	{ value: "project-team", label: "Project Team Portal", path: "/project-team/dashboard" },
	{ value: "contributor", label: "Contributor Portal", path: "/contributor/dashboard" },
	{ value: "viewer", label: "Viewer Portal", path: "/viewer/dashboard" },
	{ value: "project-manager", label: "Project Manager Portal", path: "/project-manager/dashboard" },
	{ value: "department-director", label: "Department Director Portal", path: "/department-director/dashboard" },
	{ value: "team-skills", label: "Team Skills Portal", path: "/team-skills/dashboard" },
	{ value: "finance", label: "Finance Portal", path: "/finance/dashboard" },
	{ value: "finance-project", label: "Finance Project Portal", path: "/finance-project/dashboard" },
	{ value: "finance-department", label: "Finance Department Portal", path: "/finance/dashboard" },
	{ value: "logistic", label: "Logistics Portal", path: "/logistic/dashboard" },
	{ value: "logistic-project", label: "Logistic Project Portal", path: "/logistic-project/dashboard" },
	{ value: "driver", label: "Driver Portal", path: "/driver/dashboard" },
] as const;

export const PERMISSION_ACTIONS = ["view", "create", "edit", "delete", "approve", "export", "manage"] as const;

export type PermissionAction = (typeof PERMISSION_ACTIONS)[number];

export const MODULE_PORTAL_MAP: Record<string, string> = {
	dashboard: "dashboard",
	projects: "project-manager",
	leave: "employee",
	teams: "dashboard",
	finance: "finance",
	reports: "dashboard",
	collaboration: "employee",
	settings: "dashboard",
	transport: "logistic",
	support: "employee",
};

export function normalizeRoleName(role?: string | null) {
	return (role || "").toLowerCase().trim().replace(/\s+/g, " ");
}

export function isSuperAdminRole(role?: string | null) {
	return normalizeRoleName(role).replace(/\s+/g, "") === "superadmin";
}

export function getPortalLabel(value?: string | null) {
	if (!value) return "Not assigned";
	return PORTAL_OPTIONS.find((p) => p.value === value)?.label || value;
}

export function hasRolePermission(
	permissions: string[] | undefined,
	moduleKey: string,
	action: string,
	isSuperAdmin = false,
) {
	if (isSuperAdmin) return true;
	if (!permissions?.length) return false;
	return permissions.includes(`${moduleKey}_${action}`);
}

/** Personal leave pages every staff member can open */
export function isPersonalLeaveNavPath(path?: string) {
	if (!path) return false;
	if (path.includes("/leave/manage")) return false;
	return (
		path === "/leave" || path.endsWith("/leave") || path.endsWith("/leave/request") || /\/leave\/[^/]+$/.test(path)
	);
}

export function isLeaveManageNavPath(path?: string) {
	return Boolean(path?.includes("/leave/manage"));
}

/**
 * Keep "My Leave" for everyone; optionally drop "Leave Management" for non-approvers.
 */
export function filterLeaveNavItems<T extends { path?: string; title?: string; children?: T[] }>(
	items: T[],
	canManageLeave: boolean,
): T[] {
	return items
		.map((item) => {
			if (item.children?.length) {
				const children = filterLeaveNavItems(item.children, canManageLeave);
				if (children.length === 0 && item.path && isLeaveManageNavPath(item.path) && !canManageLeave) {
					return null;
				}
				if (children.length === 0 && !item.path) return null;
				return { ...item, children };
			}
			if (isLeaveManageNavPath(item.path) && !canManageLeave) return null;
			return item;
		})
		.filter(Boolean) as T[];
}

export function filterNavItemsByPermissions<T extends { path?: string; children?: T[] }>(
	items: T[],
	permissions: string[] | undefined,
	isSuperAdmin = false,
): T[] {
	if (isSuperAdmin) return items;

	// Longer / more specific prefixes first so /finance/leave is not treated as finance-only.
	const pathModuleMap: Array<{ prefix: string; module: string; action?: string }> = [
		{ prefix: "/leave/manage", module: "leave", action: "approve" },
		{ prefix: "/employee/leave/manage", module: "leave", action: "approve" },
		{ prefix: "/project-manager/leave/manage", module: "leave", action: "approve" },
		{ prefix: "/department-director/leave/manage", module: "leave", action: "approve" },
		{ prefix: "/team-skills/leave/manage", module: "leave", action: "approve" },
		{ prefix: "/project-team/leave/manage", module: "leave", action: "approve" },
		{ prefix: "/contributor/leave/manage", module: "leave", action: "approve" },
		{ prefix: "/finance-project/leave/manage", module: "leave", action: "approve" },
		{ prefix: "/finance/leave/manage", module: "leave", action: "approve" },
		{ prefix: "/logistic-project/leave/manage", module: "leave", action: "approve" },
		{ prefix: "/logistic/leave/manage", module: "leave", action: "approve" },
		{ prefix: "/driver/leave/manage", module: "leave", action: "approve" },
		{ prefix: "/viewer/leave/manage", module: "leave", action: "approve" },
		{ prefix: "/teams/staff-users", module: "teams" },
		{ prefix: "/teams/roles", module: "teams" },
		{ prefix: "/teams/departments", module: "teams" },
		{ prefix: "/settings/permissions", module: "settings" },
		{ prefix: "/projects/fund-requests", module: "projects" },
		{ prefix: "/finance", module: "finance" },
		{ prefix: "/reports", module: "reports" },
		{ prefix: "/collaboration", module: "collaboration" },
	];

	const canViewPath = (path?: string) => {
		if (!path) return true;
		// Everyone can see My Leave / request leave in the sidebar
		if (isPersonalLeaveNavPath(path)) return true;
		if (isLeaveManageNavPath(path)) {
			return (
				hasRolePermission(permissions, "leave", "view", isSuperAdmin) ||
				hasRolePermission(permissions, "leave", "approve", isSuperAdmin) ||
				hasRolePermission(permissions, "leave", "manage", isSuperAdmin)
			);
		}
		const match = pathModuleMap.find((entry) => path.startsWith(entry.prefix));
		if (!match) return true;
		return hasRolePermission(permissions, match.module, match.action || "view", isSuperAdmin);
	};

	return items
		.map((item) => {
			if (item.children?.length) {
				const children = filterNavItemsByPermissions(item.children, permissions, isSuperAdmin);
				if (children.length === 0) {
					return item.path && canViewPath(item.path) ? { ...item, children: [] } : null;
				}
				return { ...item, children };
			}
			return canViewPath(item.path) ? item : null;
		})
		.filter(Boolean) as T[];
}
