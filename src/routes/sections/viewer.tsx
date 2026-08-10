import { Navigate, type RouteObject } from "react-router";
import ViewerLayout from "@/layouts/viewer";
import LoginAuthGuard from "@/routes/components/login-auth-guard";
import { Component } from "@/routes/sections/dashboard/utils";

export const viewerRoutes: RouteObject[] = [
	{
		path: "viewer",
		element: (
			<LoginAuthGuard>
				<ViewerLayout />
			</LoginAuthGuard>
		),
		children: [
			{ index: true, element: <Navigate to="/viewer/dashboard" replace /> },
			{ path: "dashboard", element: Component("/pages/viewer/dashboard") },
			{ path: "projects", element: Component("/pages/project-team/projects") },
			{ path: "implementation", element: Component("/pages/project-team/projects") },
			{ path: "implementation/:id", element: Component("/pages/project-manager/implementation/[id]") },
			{ path: "contracts", element: Component("/pages/viewer/contracts") },
			{ path: "contracts/:id", element: Component("/pages/viewer/contracts/[id]") },
			{ path: "deliverables", element: Component("/pages/employee/deliverables") },
			{ path: "deliverables/:id", element: Component("/pages/employee/deliverables/[id]") },
			{ path: "exports", element: Component("/pages/viewer/exports") },
			{
				path: "collaboration",
				children: [
					{ path: "messenger", element: Component("/pages/collaboration/messenger") },
					{ path: "discussion", element: Component("/pages/collaboration/discussion") },
				],
			},
			{ path: "leave", element: Component("/pages/employee/leave") },
			{ path: "leave/request", element: Component("/pages/employee/leave/request") },
			{ path: "leave/manage", element: Component("/pages/leave/manage") },
			{ path: "leave/:id", element: Component("/pages/employee/leave/[id]") },
			{ path: "profile", element: Component("/pages/management/user/profile") },
		],
	},
];
