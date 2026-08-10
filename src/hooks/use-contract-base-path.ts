import { useMemo } from "react";
import { useLocation } from "react-router";

/** Base path for contract pages — finance, viewer, or default dashboard layout. */
export function useContractBasePath() {
	const { pathname } = useLocation();
	return useMemo(() => {
		if (pathname.startsWith("/finance/contracts")) return "/finance/contracts";
		if (pathname.startsWith("/viewer/contracts")) return "/viewer/contracts";
		return "/contracts";
	}, [pathname]);
}
