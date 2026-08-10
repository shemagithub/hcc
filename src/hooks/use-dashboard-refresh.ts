import { useEffect, useRef } from "react";
import { useLocation } from "react-router";

/**
 * Load dashboard data on mount and whenever the user returns to a dashboard route.
 * Also listens for `dashboardRefresh` events fired after feature-page mutations.
 */
export function useDashboardRefresh(onRefresh: () => void | Promise<void>, enabled = true) {
	const location = useLocation();
	const refreshRef = useRef(onRefresh);
	const previousPathRef = useRef<string | null>(null);

	refreshRef.current = onRefresh;

	useEffect(() => {
		if (!enabled) return;

		const handleRefreshEvent = () => {
			void refreshRef.current();
		};

		window.addEventListener("dashboardRefresh", handleRefreshEvent);
		return () => window.removeEventListener("dashboardRefresh", handleRefreshEvent);
	}, [enabled]);

	useEffect(() => {
		if (!enabled) return;

		const isDashboardRoute = /\/dashboard\/?$/.test(location.pathname);
		const previousPath = previousPathRef.current;
		previousPathRef.current = location.pathname;

		if (!isDashboardRoute) return;

		const isInitialLoad = previousPath === null;
		const returnedToDashboard = previousPath !== null && previousPath !== location.pathname;

		if (isInitialLoad || returnedToDashboard) {
			void refreshRef.current();
		}
	}, [location.pathname, enabled]);
}

export function notifyDashboardRefresh() {
	window.dispatchEvent(new CustomEvent("dashboardRefresh"));
}
