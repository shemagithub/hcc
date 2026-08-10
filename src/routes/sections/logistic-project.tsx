import { Navigate, type RouteObject } from "react-router";
import LogisticProjectLayout from "@/layouts/logistic-project";
import LoginAuthGuard from "@/routes/components/login-auth-guard";
import { Component } from "@/routes/sections/dashboard/utils";

export const logisticProjectRoutes: RouteObject[] = [
	{
		path: "logistic-project",
		element: (
			<LoginAuthGuard>
				<LogisticProjectLayout />
			</LoginAuthGuard>
		),
		children: [
			{ index: true, element: <Navigate to="/logistic-project/dashboard" replace /> },
			{ path: "dashboard", element: Component("/pages/logistic-project/dashboard") },
			// Assigned Projects
			{ path: "projects", element: Component("/pages/logistic-project/projects") },
			// Trips Management
			{ path: "trips", element: Component("/pages/logistic-project/trips") },
			{ path: "trips/create", element: Component("/pages/logistic-project/trips") },
			// Vehicles
			{ path: "vehicles", element: Component("/pages/logistic-project/vehicles") },
			// Fuel Management
			{ path: "fuel", element: Component("/pages/logistic-project/fuel") },
			{ path: "fuel/add", element: Component("/pages/logistic-project/fuel") },
			// Maintenance
			{ path: "maintenance", element: Component("/pages/logistic-project/maintenance") },
			{ path: "maintenance/report", element: Component("/pages/logistic-project/maintenance") },
			// Field Support Tasks
			{ path: "field-tasks", element: Component("/pages/logistic-project/field-tasks") },
			// Project Requests
			{ path: "project-requests", element: Component("/pages/logistic-project/project-requests") },
			// Reports
			{ path: "reports", element: Component("/pages/logistic-project/reports") },
			// Collaboration (accessible to all)
			{
				path: "collaboration",
				children: [
					{ path: "messenger", element: Component("/pages/collaboration/messenger") },
					{ path: "discussion", element: Component("/pages/collaboration/discussion") },
				],
			},
			// Notifications
			{ path: "notifications", element: Component("/pages/logistic-project/notifications") },
			// Settings
			{ path: "settings", element: Component("/pages/settings/system") },
			// AI Super Agents
			{ path: "ai-super-agents", element: Component("/pages/logistic-project/ai-super-agents") },
			{
				path: "ai-super-agents/invoice-checker",
				element: Component("/pages/logistic-project/ai-super-agents/invoice-checker"),
			},
			{
				path: "ai-super-agents/proposal-builder",
				element: Component("/pages/logistic-project/ai-super-agents/proposal-builder"),
			},
			{
				path: "ai-super-agents/contract-analyzer",
				element: Component("/pages/logistic-project/ai-super-agents/contract-analyzer"),
			},
			{
				path: "ai-super-agents/project-health",
				element: Component("/pages/logistic-project/ai-super-agents/project-health"),
			},
			{ path: "brain-ai-assistant", element: Component("/pages/logistic-project/brain-ai-assistant") },
			// Profile & Settings
			{ path: "leave", element: Component("/pages/employee/leave") },
			{ path: "leave/request", element: Component("/pages/employee/leave/request") },
			{ path: "leave/manage", element: Component("/pages/leave/manage") },
			{ path: "leave/:id", element: Component("/pages/employee/leave/[id]") },
			{ path: "profile", element: Component("/pages/management/user/profile") },
		],
	},
];
