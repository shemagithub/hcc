import { useLocation } from "react-router";

/**
 * Hook to detect the current control panel context from the URL pathname
 * @returns The control panel prefix (e.g., "department-director", "finance", etc.) or null if in frontend/superadmin
 */
export function useControlPanelContext(): string | null {
	const location = useLocation();
	const pathname = location.pathname;

	// List of all control panel prefixes
	const controlPanels = [
		"department-director",
		"finance",
		"finance-project",
		"logistic",
		"logistic-project",
		"project-manager",
		"contributor",
		"viewer",
		"project-team",
		"team-skills",
		"employee",
		"driver",
	];

	// Check if pathname starts with any control panel prefix
	for (const panel of controlPanels) {
		if (pathname.startsWith(`/${panel}/`) || pathname.startsWith(`/${panel}`)) {
			return panel;
		}
	}

	// If not in any control panel, return null (frontend/superadmin context)
	return null;
}

/**
 * Get the collaboration route path based on the current control panel context
 * @param controlPanel - The control panel prefix (from useControlPanelContext)
 * @param route - The collaboration route ("messenger" or "discussion")
 * @returns The full path to the collaboration route
 */
export function getCollaborationPath(controlPanel: string | null, route: "messenger" | "discussion"): string {
	if (controlPanel) {
		return `/${controlPanel}/collaboration/${route}`;
	}
	// Default to frontend routes
	return `/collaboration/${route}`;
}

/**
 * Get the opportunity route path based on the current control panel context
 * @param controlPanel - The control panel prefix (from useControlPanelContext)
 * @param opportunityId - The opportunity ID (optional)
 * @returns The full path to the opportunity route
 */
export function getOpportunityPath(controlPanel: string | null, opportunityId?: string | number): string {
	if (controlPanel === "finance-project") {
		return opportunityId ? `/finance-project/opportunities/${opportunityId}` : `/finance-project/opportunities`;
	}
	// Default to frontend routes
	return opportunityId ? `/projects/opportunities/${opportunityId}` : `/projects/opportunities`;
}
