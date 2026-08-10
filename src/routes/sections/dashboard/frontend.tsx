import type { RouteObject } from "react-router";
import { Navigate } from "react-router";
import { Component } from "./utils";

export function getFrontendDashboardRoutes(): RouteObject[] {
	const frontendDashboardRoutes: RouteObject[] = [
		{ path: "dashboard", element: Component("/pages/dashboard/dashboard") },
		{ path: "analysis", element: Component("/pages/dashboard/analysis") },
		{ path: "superadmin-dashboard", element: Component("/pages/superadmin/dashboard") },
		{ path: "superadmin/mailbox", element: Component("/pages/superadmin/mailbox") },
		{ path: "leave/manage", element: Component("/pages/leave/manage") },
		{ path: "leave", element: Component("/pages/employee/leave") },
		{ path: "leave/request", element: Component("/pages/employee/leave/request") },
		{ path: "leave/:id", element: Component("/pages/employee/leave/[id]") },
		{
			path: "projects",
			children: [
				{ index: true, element: Component("/pages/projects/dashboard") },
				{ path: "dashboard", element: Component("/pages/projects/dashboard") },
				{ path: "opportunities", element: Component("/pages/projects/opportunities") },
				{ path: "opportunities/create", element: Component("/pages/projects/opportunities/create") },
				{ path: "opportunities/:id", element: Component("/pages/projects/opportunities/[id]/index") },
				{
					path: "opportunities/document-viewer/:id",
					element: Component("/pages/projects/opportunities/document-viewer"),
				},
				{ path: "eoi", element: Component("/pages/projects/eoi") },
				{ path: "eoi/create", element: Component("/pages/projects/eoi/create") },
				{ path: "eoi/:id", element: Component("/pages/projects/eoi/[id]/index") },
				{ path: "proposals", element: Component("/pages/projects/proposals/index") },
				{ path: "proposals/:opportunityId", element: Component("/pages/projects/proposals/[opportunityId]/index") },
				{
					path: "implementation",
					children: [
						{ index: true, element: Component("/pages/projects/implementation") },
						{
							path: ":id",
							element: Component("/pages/project-manager/implementation/[id]"),
						},
						{
							path: ":id/add-task",
							element: Component("/pages/project-manager/implementation/[id]/add-task"),
						},
						{
							path: ":id/add-deliverable",
							element: Component("/pages/project-manager/implementation/[id]/add-deliverable"),
						},
						{
							path: ":id/add-expense",
							element: Component("/pages/project-manager/implementation/[id]/add-expense"),
						},
						{
							path: ":id/add-risk",
							element: Component("/pages/project-manager/implementation/[id]/add-risk"),
						},
					],
				},
				{ path: "fund-requests", element: Component("/pages/projects/fund-requests") },
				{ path: "all", element: Component("/pages/projects/all-projects") },
				{ path: "manage", element: Component("/pages/projects/manage") },
				{ path: "create", element: Component("/pages/projects/create-project") },
				{ path: "timelines", element: Component("/pages/projects/timelines") },
				{ path: "tasks", element: Component("/pages/projects/tasks") },
				{ path: "documents", element: Component("/pages/projects/documents") },
				{ path: "documents/viewer/:id", element: Component("/pages/projects/documents/viewer") },
				{ path: ":id", element: Component("/pages/projects/[id]/index") },
			],
		},
		{
			path: "teams",
			children: [
				{ index: true, element: Component("/pages/teams/members") },
				{ path: "members", element: Component("/pages/teams/members") },
				{ path: "clients", element: Component("/pages/teams/clients") },
				{ path: "clients/create", element: Component("/pages/teams/clients/create") },
				{ path: "clients/view/:id", element: Component("/pages/teams/clients/view/[id]") },
				{ path: "clients/edit/:id", element: Component("/pages/teams/clients/edit/[id]") },
				{ path: "clients/settings/:id", element: Component("/pages/teams/clients/settings/[id]") },
				{ path: "drivers", element: Component("/pages/teams/drivers") },
				{
					path: "staff-users",
					children: [
						{ index: true, element: Component("/pages/teams/staff-users") },
						{ path: "create", element: Component("/pages/teams/staff-users/create") },
						{ path: "edit/:id", element: Component("/pages/teams/staff-users/edit") },
					],
				},
				{ path: "departments", element: Component("/pages/teams/departments") },
				{ path: "departments/create", element: Component("/pages/teams/departments/create") },
				{ path: "departments/edit", element: Component("/pages/teams/departments/edit") },
				{ path: "departments/edit/:id", element: Component("/pages/teams/departments/edit") },
				{ path: "roles", element: Component("/pages/teams/roles") },
				{ path: "roles/create", element: Component("/pages/teams/roles/create") },
				{ path: "roles/edit", element: Component("/pages/teams/roles/edit") },
				{ path: "roles/edit/:id", element: Component("/pages/teams/roles/edit") },
			],
		},
		{
			path: "transport",
			children: [
				{ index: true, element: Component("/pages/transport/vehicles") },
				{ path: "vehicles", element: Component("/pages/transport/vehicles") },
				{ path: "fuel", element: Component("/pages/transport/fuel") },
				{ path: "trips", element: Component("/pages/transport/trips") },
				{ path: "maintenance", element: Component("/pages/transport/maintenance") },
			],
		},
		{
			path: "contracts",
			children: [
				{ index: true, element: Component("/pages/finance/contracts") },
				{ path: "create", element: Component("/pages/finance/contracts/create") },
				{ path: "approvals", element: Component("/pages/finance/contracts/approvals") },
				{ path: "schedules", element: Component("/pages/finance/contracts/schedules") },
				{ path: "renewals", element: Component("/pages/finance/contracts/renewals") },
				{ path: ":id", element: Component("/pages/finance/contracts/[id]") },
			],
		},
		{
			path: "finance",
			children: [
				{ index: true, element: Component("/pages/finance/budget") },
				{ path: "budget", element: Component("/pages/finance/budget") },
				{ path: "budget/profit-loss", element: Component("/pages/finance/budget/profit-loss") },
				{ path: "expenses", element: Component("/pages/finance/expenses") },
				{ path: "expenses/add", element: Component("/pages/finance/expenses/add") },
				{ path: "invoices", element: Component("/pages/finance/invoices") },
				{ path: "invoices/create", element: Component("/pages/finance/invoices/create") },
				{ path: "profit-loss", element: Component("/pages/finance/profit-loss") },
			],
		},
		{
			path: "reports",
			children: [
				{ index: true, element: Component("/pages/reports/progress") },
				{ path: "progress", element: Component("/pages/reports/progress") },
				{ path: "fuel", element: Component("/pages/reports/fuel") },
				{ path: "fuel-transport", element: Component("/pages/reports/fuel-transport") },
				{ path: "financial", element: Component("/pages/reports/financial") },
				{ path: "export", element: Component("/pages/reports/export") },
			],
		},
		{
			path: "collaboration",
			children: [
				{ index: true, element: Component("/pages/collaboration/messages") },
				{ path: "messages", element: Component("/pages/collaboration/messages") },
				{ path: "messenger", element: Component("/pages/collaboration/messenger") },
				{ path: "client-communication", element: Component("/pages/collaboration/client-communication") },
				{ path: "discussion", element: Component("/pages/collaboration/discussion") },
			],
		},
		{
			path: "settings",
			children: [
				{ index: true, element: Component("/pages/settings/system") },
				{ path: "system", element: Component("/pages/settings/system") },
				{ path: "permissions", element: Component("/pages/settings/permissions") },
				{ path: "integrations", element: Component("/pages/settings/integrations") },
			],
		},
		{
			path: "support",
			children: [
				{ index: true, element: Component("/pages/support/help") },
				{ path: "help", element: Component("/pages/support/help") },
				{ path: "contact", element: Component("/pages/support/contact") },
			],
		},
		{
			path: "components",
			children: [
				{ index: true, element: <Navigate to="animate" replace /> },
				{ path: "animate", element: Component("/pages/components/animate") },
				{ path: "scroll", element: Component("/pages/components/scroll") },
				{ path: "multi-language", element: Component("/pages/components/multi-language") },
				{ path: "icon", element: Component("/pages/components/icon") },
				{ path: "upload", element: Component("/pages/components/upload") },
				{ path: "chart", element: Component("/pages/components/chart") },
				{ path: "toast", element: Component("/pages/components/toast") },
			],
		},
		{
			path: "functions",
			children: [
				{ index: true, element: <Navigate to="clipboard" replace /> },
				{ path: "clipboard", element: Component("/pages/functions/clipboard") },
				{ path: "token_expired", element: Component("/pages/functions/token-expired") },
			],
		},
		{
			path: "management",
			children: [
				{ index: true, element: <Navigate to="user" replace /> },
				{
					path: "user",
					children: [
						{ index: true, element: <Navigate to="profile" replace /> },
						{ path: "profile", element: Component("/pages/management/user/profile") },
						{ path: "account", element: Component("/pages/management/user/account") },
					],
				},
				{
					path: "system",
					children: [
						{ index: true, element: <Navigate to="permission" replace /> },
						{ path: "permission", element: Component("/pages/management/system/permission") },
						{ path: "role", element: Component("/pages/management/system/role") },
						{ path: "user", element: Component("/pages/management/system/user") },
						{ path: "user/:id", element: Component("/pages/management/system/user/detail") },
					],
				},
			],
		},
		{
			path: "error",
			children: [
				{ index: true, element: <Navigate to="403" replace /> },
				{ path: "403", element: Component("/pages/sys/error/Page403") },
				{ path: "404", element: Component("/pages/sys/error/Page404") },
				{ path: "500", element: Component("/pages/sys/error/Page500") },
			],
		},
		{
			path: "menu_level",
			children: [
				{ index: true, element: <Navigate to="1a" replace /> },
				{ path: "1a", element: Component("/pages/menu-level/menu-level-1a") },
				{
					path: "1b",
					children: [
						{ index: true, element: <Navigate to="2a" replace /> },
						{ path: "2a", element: Component("/pages/menu-level/menu-level-1b/menu-level-2a") },
						{
							path: "2b",
							children: [
								{ index: true, element: <Navigate to="3a" replace /> },
								{ path: "3a", element: Component("/pages/menu-level/menu-level-1b/menu-level-2b/menu-level-3a") },
								{ path: "3b", element: Component("/pages/menu-level/menu-level-1b/menu-level-2b/menu-level-3b") },
							],
						},
					],
				},
			],
		},
		{
			path: "link",
			children: [
				{ index: true, element: <Navigate to="iframe" replace /> },
				{ path: "iframe", element: Component("/pages/sys/others/link/iframe", { src: "https://ant.design/index-cn" }) },
				{
					path: "external-link",
					element: Component("/pages/sys/others/link/external-link", { src: "https://ant.design/index-cn" }),
				},
			],
		},
		{
			path: "permission",
			children: [
				{ index: true, element: Component("/pages/sys/others/permission") },
				{ path: "page-test", element: Component("/pages/sys/others/permission/page-test") },
			],
		},
		{ path: "calendar", element: Component("/pages/sys/others/calendar") },
		{ path: "kanban", element: Component("/pages/sys/others/kanban") },
		{ path: "blank", element: Component("/pages/sys/others/blank") },
	];
	return frontendDashboardRoutes;
}
