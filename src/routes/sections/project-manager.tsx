import { Navigate, type RouteObject } from "react-router";
import ProjectManagerLayout from "@/layouts/project-manager";
import LoginAuthGuard from "@/routes/components/login-auth-guard";
import { Component } from "@/routes/sections/dashboard/utils";

export const projectManagerRoutes: RouteObject[] = [
	{
		path: "project-manager",
		element: (
			<LoginAuthGuard>
				<ProjectManagerLayout />
			</LoginAuthGuard>
		),
		children: [
			{ index: true, element: <Navigate to="/project-manager/dashboard" replace /> },
			{ path: "dashboard", element: Component("/pages/project-manager/dashboard") },
			// Opportunities
			{ path: "opportunities", element: Component("/pages/projects/opportunities") },
			{ path: "opportunities/create", element: Component("/pages/projects/opportunities/create") },
			{ path: "opportunities/:id", element: Component("/pages/projects/opportunities/[id]/index") },
			{
				path: "opportunities/document-viewer/:id",
				element: Component("/pages/projects/opportunities/document-viewer"),
			},
			// Department Projects
			{ path: "projects", element: Component("/pages/project-manager/projects") },
			{ path: "projects/active", element: Component("/pages/project-manager/projects") },
			{ path: "projects/clients", element: Component("/pages/project-manager/projects") },
			{ path: "projects/phases", element: Component("/pages/project-manager/projects") },
			// Project Planning
			{ path: "planning", element: Component("/pages/project-manager/planning") },
			{ path: "planning/wbs", element: Component("/pages/project-manager/planning") },
			{ path: "planning/milestones", element: Component("/pages/project-manager/planning") },
			{ path: "planning/timelines", element: Component("/pages/project-manager/planning") },
			{ path: "planning/gantt", element: Component("/pages/project-manager/planning") },
			// Implementation Projects
			{ path: "implementation", element: Component("/pages/project-manager/implementation") },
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
			// Task Oversight
			{ path: "tasks", element: Component("/pages/project-manager/tasks") },
			{ path: "tasks/progress", element: Component("/pages/project-manager/tasks") },
			{ path: "tasks/overdue", element: Component("/pages/project-manager/tasks") },
			{ path: "tasks/reassign", element: Component("/pages/project-manager/tasks") },
			{ path: "tasks/approvals", element: Component("/pages/project-manager/tasks") },
			// Deliverables Management
			{ path: "deliverables", element: Component("/pages/project-manager/deliverables") },
			{ path: "deliverables/reports", element: Component("/pages/project-manager/deliverables") },
			{ path: "deliverables/documents", element: Component("/pages/project-manager/deliverables") },
			{ path: "deliverables/status", element: Component("/pages/project-manager/deliverables") },
			// Reviews & Approvals
			{ path: "reviews", element: Component("/pages/project-manager/reviews") },
			{ path: "reviews/approve", element: Component("/pages/project-manager/reviews") },
			{ path: "reviews/comments", element: Component("/pages/project-manager/reviews") },
			{ path: "reviews/history", element: Component("/pages/project-manager/reviews") },
			// Quality & Compliance
			{ path: "quality", element: Component("/pages/project-manager/quality") },
			{ path: "quality/compliance", element: Component("/pages/project-manager/quality") },
			{ path: "quality/esia", element: Component("/pages/project-manager/quality") },
			{ path: "quality/ncr", element: Component("/pages/project-manager/quality") },
			// Risks & Issues
			{ path: "risks", element: Component("/pages/project-manager/risks") },
			{ path: "risks/issues", element: Component("/pages/project-manager/risks") },
			{ path: "risks/mitigation", element: Component("/pages/project-manager/risks") },
			{ path: "risks/escalation", element: Component("/pages/project-manager/risks") },
			// Team & Resources
			{ path: "team", element: Component("/pages/project-manager/team") },
			{ path: "team/allocation", element: Component("/pages/project-manager/team") },
			{ path: "team/workload", element: Component("/pages/project-manager/team") },
			{ path: "team/skills", element: Component("/pages/project-manager/team") },
			// Meetings & Actions
			{ path: "meetings", element: Component("/pages/project-manager/meetings") },
			{ path: "meetings/minutes", element: Component("/pages/project-manager/meetings") },
			{ path: "meetings/actions", element: Component("/pages/project-manager/meetings") },
			{ path: "meetings/responsibilities", element: Component("/pages/project-manager/meetings") },
			// Reports
			{ path: "reports", element: Component("/pages/project-manager/reports") },
			{ path: "reports/department", element: Component("/pages/project-manager/reports") },
			{ path: "reports/metrics", element: Component("/pages/project-manager/reports") },
			{ path: "reports/export", element: Component("/pages/project-manager/reports") },
			// Collaboration (accessible to all)
			{
				path: "collaboration",
				children: [
					{ path: "messenger", element: Component("/pages/collaboration/messenger") },
					{ path: "discussion", element: Component("/pages/collaboration/discussion") },
				],
			},
			// Notifications
			{ path: "notifications", element: Component("/pages/project-manager/notifications") },
			// Settings
			{ path: "settings", element: Component("/pages/settings/system") },
			// AI Super Agents
			{ path: "ai-super-agents", element: Component("/pages/project-manager/ai-super-agents") },
			{
				path: "ai-super-agents/invoice-checker",
				element: Component("/pages/project-manager/ai-super-agents/invoice-checker"),
			},
			{
				path: "ai-super-agents/proposal-builder",
				element: Component("/pages/project-manager/ai-super-agents/proposal-builder"),
			},
			{
				path: "ai-super-agents/contract-analyzer",
				element: Component("/pages/project-manager/ai-super-agents/contract-analyzer"),
			},
			{
				path: "ai-super-agents/project-health",
				element: Component("/pages/project-manager/ai-super-agents/project-health"),
			},
			{ path: "brain-ai-assistant", element: Component("/pages/project-manager/brain-ai-assistant") },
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
