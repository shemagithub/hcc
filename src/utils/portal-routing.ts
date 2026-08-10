/**
 * Resolve which portal home path a staff user should land on after login.
 * Used by login routing and portal layout access checks.
 */

export type PortalHome =
	| "/superadmin-dashboard"
	| "/project-manager/dashboard"
	| "/contributor/dashboard"
	| "/viewer/dashboard"
	| "/project-team/dashboard"
	| "/employee/dashboard"
	| "/finance/dashboard"
	| "/finance-project/dashboard"
	| "/logistic/dashboard"
	| "/logistic-project/dashboard"
	| "/department-director/dashboard"
	| "/team-skills/dashboard"
	| "/driver/dashboard"
	| "/dashboard";

function normalize(value?: string | null) {
	return String(value || "")
		.toLowerCase()
		.replace(/_/g, "-")
		.trim();
}

export function getStaffControlPanel(
	staff?: {
		controlPanel?: string | null;
		control_panel?: string | null;
	} | null,
) {
	if (staff?.controlPanel) return normalize(staff.controlPanel);
	if (staff?.control_panel) return normalize(staff.control_panel);
	try {
		const raw = localStorage.getItem("staffInfo");
		if (!raw) return "";
		const parsed = JSON.parse(raw);
		return normalize(parsed?.controlPanel || parsed?.control_panel);
	} catch {
		return "";
	}
}

export function getStaffRole(staff?: { role?: string | null } | null) {
	if (staff?.role) return String(staff.role);
	try {
		const raw = localStorage.getItem("staffInfo");
		if (!raw) return "";
		const parsed = JSON.parse(raw);
		return String(parsed?.role || "");
	} catch {
		return "";
	}
}

/** Map project implementation roles → control panel values stored on staff. */
export function controlPanelForProjectRole(projectRole?: string | null) {
	switch (normalize(projectRole).replace(/-/g, "_")) {
		case "project_manager":
			return "project-manager";
		case "contributor":
			return "contributor";
		case "viewer":
			return "viewer";
		case "team_lead":
			return "project-team";
		default:
			return "contributor";
	}
}

export function getPortalHomePath(
	staff?: {
		role?: string | null;
		controlPanel?: string | null;
		control_panel?: string | null;
	} | null,
): PortalHome {
	const controlPanel = getStaffControlPanel(staff);
	const roleLower = normalize(getStaffRole(staff)).replace(/-/g, " ");

	if (
		controlPanel === "dashboard" ||
		controlPanel.includes("superadmin") ||
		roleLower === "superadmin" ||
		roleLower.includes("super admin")
	) {
		return "/superadmin-dashboard";
	}

	if (
		controlPanel === "finance-department" ||
		controlPanel.includes("finance department") ||
		controlPanel === "finance" ||
		controlPanel.includes("finance control")
	) {
		return "/finance/dashboard";
	}

	if (controlPanel === "finance-project" || controlPanel.includes("finance project")) {
		return "/finance-project/dashboard";
	}

	if (controlPanel === "logistic-project" || controlPanel.includes("logistic project")) {
		return "/logistic-project/dashboard";
	}

	if (controlPanel === "logistic" || controlPanel === "logistics" || controlPanel.includes("logistic")) {
		return "/logistic/dashboard";
	}

	if (
		controlPanel === "department-director" ||
		controlPanel.includes("department director") ||
		roleLower === "department director"
	) {
		return "/department-director/dashboard";
	}

	if (
		controlPanel === "project-manager" ||
		controlPanel.includes("project manager") ||
		roleLower === "project manager" ||
		roleLower === "projectmanager"
	) {
		return "/project-manager/dashboard";
	}

	if (controlPanel === "contributor" || controlPanel.includes("contributor")) {
		return "/contributor/dashboard";
	}

	if (controlPanel === "viewer" || controlPanel.includes("viewer") || roleLower.includes("viewer")) {
		return "/viewer/dashboard";
	}

	if (
		controlPanel === "project-team" ||
		controlPanel.includes("project team") ||
		roleLower.includes("team lead") ||
		roleLower === "teamlead"
	) {
		return "/project-team/dashboard";
	}

	if (controlPanel.includes("team-skills") || controlPanel.includes("team skills")) {
		return "/team-skills/dashboard";
	}

	if (controlPanel === "employee" || controlPanel.includes("employee") || roleLower === "employee") {
		// Implementation-created contributors use role Employee + contributor panel.
		// If panel missing, send them to contributor portal (most common project role).
		return controlPanel.includes("employee") ? "/employee/dashboard" : "/contributor/dashboard";
	}

	if (controlPanel === "driver" || controlPanel.includes("driver") || roleLower === "driver") {
		return "/driver/dashboard";
	}

	return "/dashboard";
}

export function canAccessPortal(
	portal: "contributor" | "viewer" | "project-team" | "project-manager",
	staff?: { role?: string | null; controlPanel?: string | null; control_panel?: string | null } | null,
) {
	const home = getPortalHomePath(staff);
	if (portal === "contributor") return home.startsWith("/contributor");
	if (portal === "viewer") return home.startsWith("/viewer");
	if (portal === "project-team") return home.startsWith("/project-team");
	if (portal === "project-manager") return home.startsWith("/project-manager");
	return false;
}
