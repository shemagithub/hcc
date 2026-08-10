import { Navigate, type RouteObject } from "react-router";
import EmployeeLayout from "@/layouts/employee";
import LoginAuthGuard from "@/routes/components/login-auth-guard";
import { Component } from "@/routes/sections/dashboard/utils";

export const employeeRoutes: RouteObject[] = [
	{
		path: "employee",
		element: (
			<LoginAuthGuard>
				<EmployeeLayout />
			</LoginAuthGuard>
		),
		children: [
			{ index: true, element: <Navigate to="/employee/dashboard" replace /> },
			{ path: "dashboard", element: Component("/pages/employee/dashboard") },
			// Projects & Tasks
			{ path: "projects", element: Component("/pages/employee/projects") },
			{ path: "projects/:id", element: Component("/pages/employee/projects/[id]") },
			{ path: "tasks", element: Component("/pages/employee/tasks") },
			{ path: "tasks/:id", element: Component("/pages/employee/tasks/[id]") },
			// Work Management
			{ path: "work-reports", element: Component("/pages/employee/work-reports") },
			{ path: "work-reports/create", element: Component("/pages/employee/work-reports/create") },
			{ path: "work-reports/:id", element: Component("/pages/employee/work-reports/[id]") },
			{ path: "time-activity", element: Component("/pages/employee/time-activity") },
			{ path: "deliverables", element: Component("/pages/employee/deliverables") },
			{ path: "deliverables/:id", element: Component("/pages/employee/deliverables/[id]") },
			{ path: "field-reports", element: Component("/pages/employee/field-reports") },
			{ path: "field-reports/create", element: Component("/pages/employee/field-reports/create") },
			{ path: "field-reports/:id", element: Component("/pages/employee/field-reports/[id]") },
			// Requests
			{ path: "requests", element: Component("/pages/employee/requests") },
			{ path: "requests/create", element: Component("/pages/employee/requests/create") },
			{ path: "requests/:id", element: Component("/pages/employee/requests/[id]") },
			{ path: "leave", element: Component("/pages/employee/leave") },
			{ path: "leave/request", element: Component("/pages/employee/leave/request") },
			{ path: "leave/manage", element: Component("/pages/leave/manage") },
			{ path: "leave/:id", element: Component("/pages/employee/leave/[id]") },
			// Resources
			{ path: "documents", element: Component("/pages/employee/documents") },
			{ path: "training", element: Component("/pages/employee/training") },
			// Performance
			{ path: "performance", element: Component("/pages/employee/performance") },
			// Staff Management (for admin users)
			{ path: "staff-users", element: Component("/pages/teams/staff-users") },
			{ path: "staff-users/create", element: Component("/pages/teams/staff-users/create") },
			{ path: "staff-users/edit/:id", element: Component("/pages/teams/staff-users/edit") },
			{ path: "departments", element: Component("/pages/teams/departments") },
			{ path: "roles", element: Component("/pages/teams/roles") },
			// Collaboration
			{
				path: "collaboration",
				children: [
					{ path: "messenger", element: Component("/pages/collaboration/messenger") },
					{ path: "discussion", element: Component("/pages/collaboration/discussion") },
				],
			},
			// Brain AI Assistant
			{ path: "brain-ai-assistant", element: Component("/pages/employee/brain-ai-assistant") },
			// Profile & Settings
			{ path: "profile", element: Component("/pages/management/user/profile") },
		],
	},
];
