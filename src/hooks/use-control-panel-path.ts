import { useStaffInfo } from "@/store/staffStore";
import { useLocation } from "react-router";

/**
 * Hook to get the current control panel base path
 * Returns the base path for the current control panel (e.g., "/employee", "/project-manager", "/driver")
 * Returns empty string if in main dashboard
 */
export function useControlPanelPath() {
	const staff = useStaffInfo();
	const location = useLocation();

	// Get control panel from staff info
	const controlPanel = (staff?.controlPanel || (staff as any)?.control_panel || "").toLowerCase().trim();

	// Check current path to determine control panel
	const currentPath = location.pathname;

	// Determine base path based on current route
	if (currentPath.startsWith("/contributor")) {
		return "/contributor";
	}
	if (currentPath.startsWith("/viewer")) {
		return "/viewer";
	}
	if (currentPath.startsWith("/project-team")) {
		return "/project-team";
	}
	if (currentPath.startsWith("/employee")) {
		return "/employee";
	}
	if (currentPath.startsWith("/project-manager")) {
		return "/project-manager";
	}
	if (currentPath.startsWith("/driver")) {
		return "/driver";
	}
	if (currentPath.startsWith("/team-skills")) {
		return "/team-skills";
	}
	if (currentPath.startsWith("/finance-project")) {
		return "/finance-project";
	}
	if (currentPath.startsWith("/logistic-project")) {
		return "/logistic-project";
	}
	if (currentPath.startsWith("/department-director")) {
		return "/department-director";
	}
	if (currentPath.startsWith("/logistic")) {
		return "/logistic";
	}
	if (currentPath.startsWith("/finance")) {
		return "/finance";
	}

	// If no specific control panel path, check staff control panel assignment
	if (controlPanel === "contributor") {
		return "/contributor";
	}
	if (controlPanel === "viewer") {
		return "/viewer";
	}
	if (controlPanel === "project-team" || controlPanel === "project_team") {
		return "/project-team";
	}
	if (controlPanel === "employee" || controlPanel === "employees") {
		return "/employee";
	}
	if (controlPanel === "project-manager" || controlPanel === "project_manager") {
		return "/project-manager";
	}
	if (controlPanel === "driver" || controlPanel === "drivers") {
		return "/driver";
	}
	if (controlPanel === "team-skills" || controlPanel === "team_skills" || controlPanel === "team skills") {
		return "/team-skills";
	}
	if (controlPanel === "finance-project" || controlPanel === "finance_project") {
		return "/finance-project";
	}
	if (controlPanel === "logistic-project" || controlPanel === "logistic_project") {
		return "/logistic-project";
	}
	if (controlPanel === "department-director" || controlPanel === "department_director") {
		return "/department-director";
	}
	if (controlPanel === "logistic") {
		return "/logistic";
	}
	if (controlPanel === "finance") {
		return "/finance";
	}

	// Default: no control panel prefix (main dashboard)
	return "";
}

/**
 * Helper function to get control panel-aware path
 * If basePath is provided, prepends it to the path
 */
export function getControlPanelPath(path: string, basePath: string = ""): string {
	// If path already starts with a control panel prefix, return as is
	if (
		path.startsWith("/employee") ||
		path.startsWith("/project-manager") ||
		path.startsWith("/contributor") ||
		path.startsWith("/viewer") ||
		path.startsWith("/project-team") ||
		path.startsWith("/driver") ||
		path.startsWith("/team-skills") ||
		path.startsWith("/finance-project") ||
		path.startsWith("/logistic-project") ||
		path.startsWith("/department-director") ||
		path.startsWith("/logistic") ||
		path.startsWith("/finance")
	) {
		return path;
	}

	// If basePath is provided, prepend it
	if (basePath && !path.startsWith(basePath)) {
		// Remove leading slash from path if it exists
		const cleanPath = path.startsWith("/") ? path.slice(1) : path;
		return `${basePath}/${cleanPath}`;
	}

	return path;
}
