import { Navigate, type RouteObject } from "react-router";
import ProjectTeamLayout from "@/layouts/project-team";
import LoginAuthGuard from "@/routes/components/login-auth-guard";
import { Component } from "@/routes/sections/dashboard/utils";

export const projectTeamRoutes: RouteObject[] = [
	{
		path: "project-team",
		element: (
			<LoginAuthGuard>
				<ProjectTeamLayout />
			</LoginAuthGuard>
		),
		children: [
			{ index: true, element: <Navigate to="/project-team/dashboard" replace /> },
			{ path: "dashboard", element: Component("/pages/project-team/dashboard") },
			{ path: "projects", element: Component("/pages/project-team/projects") },
			{ path: "tasks", element: Component("/pages/project-team/tasks") },
			{ path: "implementation", element: Component("/pages/project-team/projects") },
			{ path: "implementation/:id", element: Component("/pages/project-manager/implementation/[id]") },
			{
				path: "implementation/:id/add-task",
				element: Component("/pages/project-manager/implementation/[id]/add-task"),
			},
			{
				path: "implementation/:id/add-deliverable",
				element: Component("/pages/project-manager/implementation/[id]/add-deliverable"),
			},
			{
				path: "implementation/:id/add-expense",
				element: Component("/pages/project-manager/implementation/[id]/add-expense"),
			},
			{
				path: "implementation/:id/add-risk",
				element: Component("/pages/project-manager/implementation/[id]/add-risk"),
			},
			{ path: "work-reports", element: Component("/pages/employee/work-reports") },
			{ path: "work-reports/create", element: Component("/pages/employee/work-reports/create") },
			{ path: "work-reports/:id", element: Component("/pages/employee/work-reports/[id]") },
			{ path: "deliverables", element: Component("/pages/employee/deliverables") },
			{ path: "deliverables/:id", element: Component("/pages/employee/deliverables/[id]") },
			{
				path: "collaboration",
				children: [
					{ path: "messenger", element: Component("/pages/collaboration/messenger") },
					{ path: "discussion", element: Component("/pages/collaboration/discussion") },
				],
			},
			{ path: "brain-ai-assistant", element: Component("/pages/employee/brain-ai-assistant") },
			{ path: "profile", element: Component("/pages/management/user/profile") },
			// Leave
			{ path: "leave", element: Component("/pages/employee/leave") },
			{ path: "leave/request", element: Component("/pages/employee/leave/request") },
			{ path: "leave/manage", element: Component("/pages/leave/manage") },
			{ path: "leave/:id", element: Component("/pages/employee/leave/[id]") },
		],
	},
];
