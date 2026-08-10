export const PROJECT_TEAM_ROLES = [
	{ value: "project_manager", label: "Project Manager" },
	{ value: "team_lead", label: "Team Lead" },
	{ value: "contributor", label: "Contributor" },
	{ value: "viewer", label: "Viewer" },
] as const;

export type ProjectTeamRole = (typeof PROJECT_TEAM_ROLES)[number]["value"];

export interface ProjectTeamMember {
	staffId: number;
	role: ProjectTeamRole | string;
}

export function formatProjectRole(role?: string | null) {
	const match = PROJECT_TEAM_ROLES.find((item) => item.value === role);
	return match?.label || role?.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase()) || "Contributor";
}

export function canManageProject(role?: string | null) {
	return role === "project_manager" || role === "team_lead";
}

export function isFinanceSystemRole(systemRole?: string | null) {
	const role = systemRole?.toLowerCase() || "";
	return role === "superadmin" || role.includes("finance");
}

/** SuperAdmin, finance staff, and project managers see full budget & spending. */
export function canViewFullProjectFinance(
	projectRole?: string | null,
	options?: { systemRole?: string | null; isElevated?: boolean },
) {
	if (isFinanceSystemRole(options?.systemRole)) return true;
	return projectRole === "project_manager";
}

/** Team members can submit expense requests without seeing project-wide budget totals. */
export function canRequestProjectExpense(
	projectRole?: string | null,
	options?: { systemRole?: string | null; isViewer?: boolean; isViewerPortal?: boolean },
) {
	if (options?.isViewerPortal || options?.isViewer || projectRole === "viewer") return false;
	if (canViewFullProjectFinance(projectRole, options)) return true;
	return projectRole === "team_lead" || projectRole === "contributor";
}

export function normalizeProjectRole(role?: string | null): ProjectTeamRole | string | null {
	if (!role) return null;
	const normalized = role.toLowerCase().trim().replace(/\s+/g, "_");
	const aliases: Record<string, ProjectTeamRole> = {
		teamlead: "team_lead",
		team_lead: "team_lead",
		projectmanager: "project_manager",
		project_manager: "project_manager",
		project_lead: "team_lead",
	};
	if (aliases[normalized]) return aliases[normalized];
	if (PROJECT_TEAM_ROLES.some((item) => item.value === normalized)) return normalized as ProjectTeamRole;
	if (normalized.includes("team") && normalized.includes("lead")) return "team_lead";
	if (normalized.includes("project") && normalized.includes("manager")) return "project_manager";
	return normalized;
}

/** Viewers and active team members can comment on risks/issues. */
export function canCommentOnProjectRisks(projectRole?: string | null, options?: { isViewerPortal?: boolean }) {
	if (options?.isViewerPortal) return true;
	const role = normalizeProjectRole(projectRole);
	if (role === "viewer") return true;
	return ["project_manager", "team_lead", "contributor", "viewer"].includes(role || "");
}

/** Assigned team members (not viewers) can log risks and issues. */
export function canCreateProjectRisks(
	projectRole?: string | null,
	options?: { isViewerPortal?: boolean; isElevated?: boolean; isPmPortal?: boolean },
) {
	if (options?.isElevated || options?.isPmPortal) return true;
	if (options?.isViewerPortal || normalizeProjectRole(projectRole) === "viewer") return false;
	const role = normalizeProjectRole(projectRole);
	return ["project_manager", "team_lead", "contributor"].includes(role || "");
}

/** Project managers and administrators evaluate risks/issues raised by the team. */
export function canEvaluateProjectRisks(
	projectRole?: string | null,
	options?: { isPmPortal?: boolean; isElevated?: boolean; systemRole?: string | null },
) {
	const systemRole = (options?.systemRole || "").toLowerCase().replace(/\s+/g, "");
	if (options?.isPmPortal || options?.isElevated || systemRole === "superadmin") return true;
	return normalizeProjectRole(projectRole) === "project_manager";
}

/** Contributors and team leads can update assigned tasks and submit for approval. */
export function canWorkOnProjectTasks(
	projectRole?: string | null,
	options?: { isViewerPortal?: boolean; isElevated?: boolean },
) {
	if (options?.isElevated) return true;
	if (options?.isViewerPortal || projectRole === "viewer") return false;
	return ["project_manager", "team_lead", "contributor"].includes(projectRole || "");
}

export function isTaskAssignee(task: { assigneeId?: number | null; assigneeIds?: number[] }, staffId?: number | null) {
	if (!task || !staffId) return false;
	if (task.assigneeId === staffId) return true;
	return Boolean(task.assigneeIds?.includes(staffId));
}

/** Viewers cannot create deliverables. */
export function canCreateProjectDeliverables(projectRole?: string | null, options?: { isViewerPortal?: boolean }) {
	if (options?.isViewerPortal || projectRole === "viewer") return false;
	return ["project_manager", "team_lead", "contributor"].includes(projectRole || "");
}

export function isProjectManagerPortalStaff(staff?: { controlPanel?: string | null; role?: string | null } | null) {
	const panel = (staff?.controlPanel || "").toLowerCase().replace(/_/g, "-");
	if (panel === "project-manager") return true;
	const role = staff?.role?.toLowerCase() || "";
	return role === "project manager" || role === "projectmanager" || role === "project_manager";
}

export function isProjectManagerProjectRole(role?: string | null) {
	return role === "project_manager";
}

export function canApproveProjectTasks(role?: string | null, options?: { isPmPortal?: boolean; isElevated?: boolean }) {
	if (options?.isPmPortal || options?.isElevated) return true;
	return isProjectManagerProjectRole(role);
}

export function canApproveProjectDeliverables(
	role?: string | null,
	options?: { isPmPortal?: boolean; isElevated?: boolean },
) {
	if (options?.isPmPortal || options?.isElevated) return true;
	return isProjectManagerProjectRole(role);
}

export function canCreateProjectTasks(role?: string | null, options?: { isPmPortal?: boolean; isElevated?: boolean }) {
	if (options?.isPmPortal || options?.isElevated) return true;
	return canManageProject(role);
}

export function isElevatedProjectTeamCreator(systemRole?: string | null) {
	const role = systemRole?.toLowerCase() || "";
	return (
		["superadmin", "finance", "admin", "administrator", "department director"].includes(role) ||
		role === "project manager" ||
		role === "projectmanager" ||
		role === "project_manager" ||
		role.includes("manager")
	);
}

/** Roles a creator may assign when adding users to a project team. */
export function getAssignableRolesForCreator(creatorRole?: string | null, isElevated = false) {
	if (isElevated) {
		return PROJECT_TEAM_ROLES.map((role) => role.value);
	}

	switch (creatorRole) {
		case "project_manager":
			return ["team_lead", "contributor", "viewer"];
		case "team_lead":
			return ["contributor", "viewer"];
		default:
			return [];
	}
}

export function canCreateTeamMembers(creatorRole?: string | null, isElevated = false) {
	return isElevated || canManageProject(creatorRole);
}

export function canCreatorAssignRole(creatorRole: string | null | undefined, targetRole: string, isElevated = false) {
	return getAssignableRolesForCreator(creatorRole, isElevated).includes(targetRole);
}

export function mapProjectRoleToSystemRole(projectRole?: string | null) {
	switch (projectRole) {
		case "project_manager":
			return "Project Manager";
		case "team_lead":
			return "Team Lead";
		case "viewer":
			return "Employee";
		default:
			return "Employee";
	}
}

export function mapProjectRoleToDefaultPosition(projectRole?: string | null) {
	switch (projectRole) {
		case "project_manager":
			return "Project Manager";
		case "team_lead":
			return "Team Lead";
		case "contributor":
			return "Project Contributor";
		case "viewer":
			return "Project Viewer";
		default:
			return "Project Team Member";
	}
}

export function mapProjectRoleToControlPanel(projectRole?: string | null) {
	switch (projectRole) {
		case "project_manager":
			return "project-manager";
		case "team_lead":
			return "project-team";
		case "contributor":
			return "contributor";
		case "viewer":
			return "viewer";
		default:
			return "contributor";
	}
}

export function getPortalLabelForProjectRole(projectRole?: string | null) {
	switch (projectRole) {
		case "project_manager":
			return "Project Manager Portal";
		case "contributor":
			return "Contributor Portal";
		case "team_lead":
			return "Project Team Portal";
		case "viewer":
			return "Viewer Portal";
		default:
			return "Project Team Portal";
	}
}

export function getRoleCreationHint(creatorRole?: string | null, isElevated = false) {
	if (isElevated) {
		return "As an administrator you can create any project role on this team.";
	}
	if (creatorRole === "project_manager") {
		return "As project manager you can add team leads, contributors, and viewers.";
	}
	if (creatorRole === "team_lead") {
		return "As team lead you can add contributors and viewers to support delivery.";
	}
	return "You do not have permission to create project team users.";
}

export function getRoleCapabilities(role?: string | null): string[] {
	switch (role) {
		case "project_manager":
			return [
				"Manage the full implementation project",
				"Create team leads and assign project work",
				"Create tasks and approve team lead submissions",
				"Approve deliverables submitted by team leads",
				"Track budget and project progress",
			];
		case "team_lead":
			return [
				"Manage and assign project tasks",
				"Review deliverables and work reports",
				"Track team progress on the project",
				"Coordinate implementation activities",
			];
		case "contributor":
			return [
				"Complete assigned tasks and submit work for approval",
				"Log risks and issues on the project",
				"Submit deliverables and work reports",
				"Update progress on your assigned work",
			];
		case "viewer":
			return [
				"View project progress and timeline",
				"Access contracts and download documents",
				"Comment on risks and issues",
				"Export project reports",
				"Monitor implementation status",
			];
		default:
			return ["View and work on assigned implementation activities"];
	}
}
