import { useMemo } from "react";
import { useLocation } from "react-router";

const PORTAL_PREFIXES = [
	"/contributor",
	"/viewer",
	"/project-team",
	"/project-manager",
	"/employee",
	"/department-director",
	"/finance-project",
	"/finance",
	"/team-skills",
	"/logistic-project",
	"/logistic",
	"/driver",
	"/superadmin-dashboard",
	"/projects",
] as const;

/** Base path for the current portal (project-team, employee, project-manager, etc.). */
export function usePortalBasePath() {
	const { pathname } = useLocation();

	return useMemo(() => {
		if (pathname.startsWith("/leave")) {
			return "";
		}

		for (const prefix of PORTAL_PREFIXES) {
			if (pathname.startsWith(prefix)) {
				return prefix === "/superadmin-dashboard" ? "/superadmin-dashboard" : prefix;
			}
		}
		return "/dashboard";
	}, [pathname]);
}

export function portalPath(basePath: string, featurePath: string) {
	const normalized = featurePath.startsWith("/") ? featurePath : `/${featurePath}`;
	if (basePath && normalized.startsWith(basePath)) return normalized;
	if (!basePath || basePath === "/dashboard") return normalized;
	return `${basePath}${normalized}`;
}

export function isProjectTeamPortal(pathname: string) {
	return pathname.startsWith("/project-team") || pathname.startsWith("/contributor") || pathname.startsWith("/viewer");
}

export function isViewerPortal(pathname: string) {
	return pathname.startsWith("/viewer");
}
