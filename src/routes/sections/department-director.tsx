import { Navigate, type RouteObject } from "react-router";
import DepartmentDirectorLayout from "@/layouts/department-director";
import LoginAuthGuard from "@/routes/components/login-auth-guard";
import { Component } from "@/routes/sections/dashboard/utils";

export const departmentDirectorRoutes: RouteObject[] = [
	{
		path: "department-director",
		element: (
			<LoginAuthGuard>
				<DepartmentDirectorLayout />
			</LoginAuthGuard>
		),
		children: [
			{ index: true, element: <Navigate to="/department-director/dashboard" replace /> },
			{ path: "dashboard", element: Component("/pages/department-director/dashboard") },
			// Department Projects
			{ path: "projects", element: Component("/pages/department-director/projects") },
			{ path: "projects/active", element: Component("/pages/department-director/projects") },
			{ path: "projects/completed", element: Component("/pages/department-director/projects") },
			{ path: "projects/at-risk", element: Component("/pages/department-director/projects") },
			{ path: "projects/create", element: Component("/pages/department-director/projects/create") },
			{ path: "projects/manage", element: Component("/pages/department-director/projects/manage") },
			{ path: "projects/:id", element: Component("/pages/department-director/projects/[id]") },
			{ path: "projects/:id/edit", element: Component("/pages/department-director/projects/[id]/edit") },
			// Project Performance
			{ path: "project-performance", element: Component("/pages/department-director/project-performance") },
			{ path: "project-performance/timelines", element: Component("/pages/department-director/project-performance") },
			{ path: "project-performance/quality", element: Component("/pages/department-director/project-performance") },
			// Implementation Projects
			{ path: "implementation", element: Component("/pages/department-director/implementation") },
			{ path: "implementation/:id", element: Component("/pages/department-director/implementation/[id]") },
			{
				path: "implementation/:id/timeline/:phase",
				element: Component("/pages/department-director/implementation/[id]/timeline/[phase]"),
			},
			{
				path: "implementation/:id/add-task",
				element: Component("/pages/department-director/implementation/[id]/add-task"),
			},
			{
				path: "implementation/:id/add-deliverable",
				element: Component("/pages/department-director/implementation/[id]/add-deliverable"),
			},
			{
				path: "implementation/:id/add-expense",
				element: Component("/pages/department-director/implementation/[id]/add-expense"),
			},
			{
				path: "implementation/:id/add-risk",
				element: Component("/pages/department-director/implementation/[id]/add-risk"),
			},
			// Deliverables & Reviews
			{ path: "deliverables", element: Component("/pages/department-director/deliverables") },
			{ path: "deliverables/pending", element: Component("/pages/department-director/deliverables") },
			{ path: "deliverables/quality-issues", element: Component("/pages/department-director/deliverables") },
			{ path: "deliverables/compliance", element: Component("/pages/department-director/deliverables") },
			// Team & Resources
			{ path: "team", element: Component("/pages/department-director/team") },
			{ path: "team/workload", element: Component("/pages/department-director/team") },
			{ path: "team/availability", element: Component("/pages/department-director/team") },
			{ path: "team/skills", element: Component("/pages/department-director/team") },
			// Quality & Compliance
			{ path: "quality", element: Component("/pages/department-director/quality") },
			{ path: "quality/compliance", element: Component("/pages/department-director/quality") },
			{ path: "quality/standards", element: Component("/pages/department-director/quality") },
			{ path: "quality/esia", element: Component("/pages/department-director/quality") },
			// Reports
			{ path: "reports", element: Component("/pages/department-director/reports") },
			{ path: "reports/monthly", element: Component("/pages/department-director/reports") },
			{ path: "reports/quarterly", element: Component("/pages/department-director/reports") },
			{ path: "reports/comparison", element: Component("/pages/department-director/reports") },
			// Meetings & Actions
			{ path: "meetings", element: Component("/pages/department-director/meetings") },
			{ path: "meetings/summaries", element: Component("/pages/department-director/meetings") },
			{ path: "meetings/actions", element: Component("/pages/department-director/meetings") },
			// Collaboration (accessible to all)
			{
				path: "collaboration",
				children: [
					{ path: "messenger", element: Component("/pages/collaboration/messenger") },
					{ path: "discussion", element: Component("/pages/collaboration/discussion") },
				],
			},
			// Notifications
			{ path: "notifications", element: Component("/pages/department-director/notifications") },
			// Settings
			{ path: "settings", element: Component("/pages/settings/system") },
			// AI Super Agents
			{ path: "ai-super-agents", element: Component("/pages/department-director/ai-super-agents") },
			{
				path: "ai-super-agents/invoice-checker",
				element: Component("/pages/department-director/ai-super-agents/invoice-checker"),
			},
			{
				path: "ai-super-agents/proposal-builder",
				element: Component("/pages/department-director/ai-super-agents/proposal-builder"),
			},
			{
				path: "ai-super-agents/contract-analyzer",
				element: Component("/pages/department-director/ai-super-agents/contract-analyzer"),
			},
			{
				path: "ai-super-agents/project-health",
				element: Component("/pages/department-director/ai-super-agents/project-health"),
			},
			{ path: "brain-ai-assistant", element: Component("/pages/department-director/brain-ai-assistant") },
			// Leave
			{ path: "leave", element: Component("/pages/employee/leave") },
			{ path: "leave/request", element: Component("/pages/employee/leave/request") },
			{ path: "leave/manage", element: Component("/pages/leave/manage") },
			{ path: "leave/:id", element: Component("/pages/employee/leave/[id]") },
			// Profile & Settings
			{ path: "profile", element: Component("/pages/management/user/profile") },
		],
	},
];
