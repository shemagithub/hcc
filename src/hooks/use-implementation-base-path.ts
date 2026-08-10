import { useMemo } from "react";
import { useLocation } from "react-router";

/** Base path for implementation project pages across dashboard layouts. */
export function useImplementationBasePath() {
	const { pathname } = useLocation();
	return useMemo(() => {
		if (pathname.startsWith("/department-director/implementation")) {
			return "/department-director/implementation";
		}
		if (pathname.startsWith("/project-manager/implementation")) {
			return "/project-manager/implementation";
		}
		if (pathname.startsWith("/project-team/implementation")) {
			return "/project-team/implementation";
		}
		return "/projects/implementation";
	}, [pathname]);
}
