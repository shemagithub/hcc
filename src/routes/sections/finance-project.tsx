import { Navigate, type RouteObject } from "react-router";
import FinanceProjectLayout from "@/layouts/finance-project";
import LoginAuthGuard from "@/routes/components/login-auth-guard";
import { Component } from "@/routes/sections/dashboard/utils";

export const financeProjectRoutes: RouteObject[] = [
	{
		path: "finance-project",
		element: (
			<LoginAuthGuard>
				<FinanceProjectLayout />
			</LoginAuthGuard>
		),
		children: [
			{ index: true, element: <Navigate to="/finance-project/dashboard" replace /> },
			{ path: "dashboard", element: Component("/pages/finance-project/dashboard") },
			// Opportunities
			{ path: "opportunities", element: Component("/pages/finance-project/opportunities") },
			{ path: "opportunities/create", element: Component("/pages/projects/opportunities/create") },
			{ path: "opportunities/:id", element: Component("/pages/projects/opportunities/[id]") },
			{
				path: "opportunities/document-viewer/:fileName",
				element: Component("/pages/projects/opportunities/document-viewer"),
			},
			// Assigned Projects
			{ path: "projects", element: Component("/pages/finance-project/projects") },
			// Project Budgets
			{ path: "budgets", element: Component("/pages/finance-project/budgets") },
			// Expenses
			{ path: "expenses", element: Component("/pages/finance-project/expenses") },
			{ path: "expenses/add", element: Component("/pages/finance-project/expenses") },
			// Payments & Invoices
			{ path: "payments", element: Component("/pages/finance-project/payments") },
			// Cost vs Progress
			{ path: "cost-vs-progress", element: Component("/pages/finance-project/cost-vs-progress") },
			// Approvals
			{ path: "approvals", element: Component("/pages/finance-project/approvals") },
			// Reports
			{ path: "reports", element: Component("/pages/finance-project/reports") },
			// Collaboration (accessible to all)
			{
				path: "collaboration",
				children: [
					{ path: "messenger", element: Component("/pages/collaboration/messenger") },
					{ path: "discussion", element: Component("/pages/collaboration/discussion") },
				],
			},
			// Notifications
			{ path: "notifications", element: Component("/pages/finance-project/notifications") },
			// Settings
			{ path: "settings", element: Component("/pages/settings/system") },
			// AI Super Agents
			{ path: "ai-super-agents", element: Component("/pages/finance-project/ai-super-agents") },
			{
				path: "ai-super-agents/invoice-checker",
				element: Component("/pages/finance-project/ai-super-agents/invoice-checker"),
			},
			{
				path: "ai-super-agents/proposal-builder",
				element: Component("/pages/finance-project/ai-super-agents/proposal-builder"),
			},
			{
				path: "ai-super-agents/contract-analyzer",
				element: Component("/pages/finance-project/ai-super-agents/contract-analyzer"),
			},
			{
				path: "ai-super-agents/project-health",
				element: Component("/pages/finance-project/ai-super-agents/project-health"),
			},
			{ path: "brain-ai-assistant", element: Component("/pages/finance-project/brain-ai-assistant") },
			// Profile & Settings
			{ path: "leave", element: Component("/pages/employee/leave") },
			{ path: "leave/request", element: Component("/pages/employee/leave/request") },
			{ path: "leave/manage", element: Component("/pages/leave/manage") },
			{ path: "leave/:id", element: Component("/pages/employee/leave/[id]") },
			{ path: "profile", element: Component("/pages/management/user/profile") },
		],
	},
];
