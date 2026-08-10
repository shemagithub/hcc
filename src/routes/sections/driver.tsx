import { Navigate, type RouteObject } from "react-router";
import DriverLayout from "@/layouts/driver";
import LoginAuthGuard from "@/routes/components/login-auth-guard";
import { Component } from "@/routes/sections/dashboard/utils";

export const driverRoutes: RouteObject[] = [
	{
		path: "driver",
		element: (
			<LoginAuthGuard>
				<DriverLayout />
			</LoginAuthGuard>
		),
		children: [
			{ index: true, element: <Navigate to="/driver/dashboard" replace /> },
			{ path: "dashboard", element: Component("/pages/driver/dashboard") },
			// Trips
			{ path: "trips", element: Component("/pages/driver/trips") },
			{ path: "trips/:id", element: Component("/pages/driver/trips/[id]") },
			{ path: "trip-reports", element: Component("/pages/driver/trip-reports") },
			{ path: "trip-reports/create", element: Component("/pages/driver/trip-reports/create") },
			// Vehicle
			{ path: "fuel", element: Component("/pages/driver/fuel") },
			{ path: "fuel/request", element: Component("/pages/driver/fuel/request") },
			{ path: "inspection", element: Component("/pages/driver/inspection") },
			{ path: "inspection/create", element: Component("/pages/driver/inspection/create") },
			{ path: "maintenance", element: Component("/pages/driver/maintenance") },
			{ path: "maintenance/request", element: Component("/pages/driver/maintenance/request") },
			// Work
			{ path: "time-attendance", element: Component("/pages/driver/time-attendance") },
			{ path: "project-logs", element: Component("/pages/driver/project-logs") },
			{ path: "project-logs/create", element: Component("/pages/driver/project-logs/create") },
			// Resources
			{ path: "documents", element: Component("/pages/driver/documents") },
			// Performance
			{ path: "performance", element: Component("/pages/driver/performance") },
			// Staff Management (for admin users)
			{ path: "staff-users", element: Component("/pages/teams/staff-users") },
			{ path: "staff-users/create", element: Component("/pages/teams/staff-users/create") },
			{ path: "staff-users/edit/:id", element: Component("/pages/teams/staff-users/edit") },
			{ path: "departments", element: Component("/pages/teams/departments") },
			{ path: "roles", element: Component("/pages/teams/roles") },
			// Collaboration
			{
				path: "collaboration",
				children: [{ path: "messenger", element: Component("/pages/collaboration/messenger") }],
			},
			// Profile & Settings
			{ path: "leave", element: Component("/pages/employee/leave") },
			{ path: "leave/request", element: Component("/pages/employee/leave/request") },
			{ path: "leave/manage", element: Component("/pages/leave/manage") },
			{ path: "leave/:id", element: Component("/pages/employee/leave/[id]") },
			{ path: "profile", element: Component("/pages/management/user/profile") },
		],
	},
];
