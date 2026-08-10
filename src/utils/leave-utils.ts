import type { LeaveRequest } from "@/api/services/leaveRequestService";

export const LEAVE_TYPE_LABELS: Record<string, string> = {
	annual: "Annual Leave",
	sick: "Sick Leave",
	personal: "Personal Leave",
	maternity: "Maternity Leave",
	paternity: "Paternity Leave",
	unpaid: "Unpaid Leave",
	other: "Other",
};

export const LEAVE_STATUS_LABELS: Record<string, string> = {
	pending: "Pending",
	approved: "Approved",
	rejected: "Rejected",
	cancelled: "Cancelled",
};

export function getLeaveTypeLabel(type: string) {
	return LEAVE_TYPE_LABELS[type] || type;
}

export function getLeaveStatusLabel(status: string) {
	return LEAVE_STATUS_LABELS[status] || status;
}

export function getLeaveStatusVariant(status: string): "success" | "destructive" | "secondary" | "warning" {
	switch (status) {
		case "approved":
			return "success";
		case "rejected":
		case "cancelled":
			return "destructive";
		case "pending":
			return "secondary";
		default:
			return "secondary";
	}
}

export function calculateLeaveDays(startDate: string, endDate: string): number {
	if (!startDate || !endDate) return 0;
	const start = new Date(startDate);
	const end = new Date(endDate);
	if (end < start) return 0;
	const diffTime = Math.abs(end.getTime() - start.getTime());
	return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
}

type LeaveStaffLike =
	| {
			role?: string | null;
			controlPanel?: string | null;
			roleControlPanel?: string | null;
			department?: string | null;
			departmentName?: string | null;
			isSuperAdmin?: boolean;
			effectivePermissions?: string[];
			rolePermissions?: string[];
	  }
	| null
	| undefined;

function normalizeRole(role?: string | null) {
	return (role || "").toLowerCase().replace(/\s+/g, "_");
}

function normalizePortal(staff?: LeaveStaffLike) {
	return String(staff?.roleControlPanel || staff?.controlPanel || "")
		.toLowerCase()
		.replace(/_/g, "-");
}

/** @deprecated Prefer canManageLeaveStaff — kept for call sites that only have a role string */
export function isLeaveManagerRole(role?: string | null): boolean {
	return canManageLeaveStaff({ role });
}

/**
 * Who can approve/reject leave: SuperAdmin, Admin, HR, department directors,
 * project managers, team leads, and anyone with leave_approve / leave_manage permission.
 */
export function canManageLeaveStaff(staff?: LeaveStaffLike): boolean {
	if (!staff) return false;
	if (staff.isSuperAdmin) return true;

	const permissions = staff.effectivePermissions || staff.rolePermissions || [];
	if (
		permissions.includes("leave_approve") ||
		permissions.includes("leave_manage") ||
		permissions.includes("leave.*") ||
		permissions.includes("*")
	) {
		return true;
	}

	const role = normalizeRole(staff.role);
	const portal = normalizePortal(staff);
	const dept = String(staff.departmentName || staff.department || "").toLowerCase();

	if (["superadmin", "admin", "administrator", "system_admin", "systemadmin"].includes(role)) {
		return true;
	}

	if (
		role === "hr" ||
		role === "hr_manager" ||
		role.startsWith("hr_") ||
		role.includes("human_resource") ||
		portal === "team-skills" ||
		portal.includes("team-skill") ||
		dept.includes("human resource") ||
		/\bhr\b/.test(dept)
	) {
		return true;
	}

	if (
		portal === "project-manager" ||
		portal === "department-director" ||
		portal.includes("project-manager") ||
		portal.includes("department-director")
	) {
		return true;
	}

	return (
		[
			"manager",
			"project_manager",
			"department_director",
			"departmentdirector",
			"team_lead",
			"teamlead",
			"team_skills",
			"teamskills",
			"head_of_department",
			"headofdepartment",
		].includes(role) ||
		role.includes("director") ||
		role.includes("manager") ||
		role.includes("team_lead") ||
		role.endsWith("_lead")
	);
}

export function summarizeLeaveStats(requests: LeaveRequest[]) {
	return {
		total: requests.length,
		pending: requests.filter((r) => r.status === "pending").length,
		approved: requests.filter((r) => r.status === "approved").length,
		rejected: requests.filter((r) => r.status === "rejected").length,
		totalDays: requests.reduce((sum, r) => sum + (r.totalDays || 0), 0),
	};
}
