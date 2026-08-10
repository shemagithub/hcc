import { Icon } from "@/components/icon";
import type { NavProps } from "@/components/nav";
import { Badge } from "@/ui/badge";

export const superadminNavData: NavProps["data"] = [
	{
		name: "sys.nav.super_admin",
		items: [
			{
				title: "sys.nav.superadmin.dashboard",
				path: "/superadmin-dashboard",
				icon: <Icon icon="solar:shield-user-bold-duotone" size="24" />,
			},
			{
				title: "sys.nav.superadmin.mailbox",
				path: "/superadmin/mailbox",
				icon: <Icon icon="solar:mailbox-bold-duotone" size="24" />,
				info: <Badge variant="warning">2</Badge>,
			},
			{
				title: "Manage All Projects",
				path: "/projects/implementation",
				icon: <Icon icon="solar:settings-bold-duotone" size="24" />,
			},
			{
				title: "Roles & Permissions",
				path: "/settings/permissions",
				icon: <Icon icon="solar:shield-keyhole-bold-duotone" size="24" />,
			},
			{
				title: "My Leave",
				path: "/leave",
				icon: <Icon icon="solar:calendar-mark-bold-duotone" size="24" />,
			},
			{
				title: "Leave Management",
				path: "/leave/manage",
				icon: <Icon icon="solar:calendar-bold-duotone" size="24" />,
			},
			{
				title: "sys.nav.superadmin.contracts",
				path: "/contracts",
				icon: <Icon icon="solar:document-bold-duotone" size="24" />,
				children: [
					{
						title: "sys.nav.superadmin.contracts_all",
						path: "/contracts",
						icon: <Icon icon="solar:document-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.superadmin.contracts_approvals",
						path: "/contracts/approvals",
						icon: <Icon icon="solar:checklist-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.superadmin.contracts_create",
						path: "/contracts/create",
						icon: <Icon icon="solar:document-add-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.superadmin.contracts_schedules",
						path: "/contracts/schedules",
						icon: <Icon icon="solar:calendar-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.superadmin.contracts_renewals",
						path: "/contracts/renewals",
						icon: <Icon icon="solar:bell-bing-bold-duotone" size="20" />,
					},
				],
			},
		],
	},
];

export const frontendNavData: NavProps["data"] = [
	{
		name: "sys.nav.project_management",
		items: [
			{
				title: "sys.nav.projects.opportunities",
				path: "/projects/opportunities",
				icon: <Icon icon="solar:target-bold-duotone" size="24" />,
			},
			{
				title: "sys.nav.projects.all",
				path: "/projects/all",
				icon: <Icon icon="solar:folder-bold-duotone" size="24" />,
				children: [
					{
						title: "sys.nav.projects.all",
						path: "/projects/all",
						icon: <Icon icon="solar:folder-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.projects.create",
						path: "/projects/create",
						icon: <Icon icon="solar:add-circle-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "sys.nav.projects.manage",
				path: "/projects/manage",
				icon: <Icon icon="solar:widget-5-bold-duotone" size="24" />,
				children: [
					{
						title: "sys.nav.projects.manage",
						path: "/projects/manage",
						icon: <Icon icon="solar:widget-5-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.projects.timelines",
						path: "/projects/timelines",
						icon: <Icon icon="solar:calendar-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.projects.tasks",
						path: "/projects/tasks",
						icon: <Icon icon="solar:checklist-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.projects.documents",
						path: "/projects/documents",
						icon: <Icon icon="solar:document-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "sys.nav.projects.eoi",
				path: "/projects/eoi",
				icon: <Icon icon="solar:document-text-bold-duotone" size="24" />,
			},
			{
				title: "sys.nav.projects.proposal",
				path: "/projects/proposals",
				icon: <Icon icon="solar:document-add-bold-duotone" size="24" />,
			},
			{
				title: "sys.nav.projects.implementation",
				path: "/projects/implementation",
				icon: <Icon icon="solar:settings-bold-duotone" size="24" />,
				children: [
					{
						title: "sys.nav.projects.implementation_all",
						path: "/projects/implementation",
						icon: <Icon icon="solar:list-bold-duotone" size="20" />,
					},
					{
						title: "Manage All Projects",
						path: "/projects/implementation",
						icon: <Icon icon="solar:settings-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "sys.nav.projects.fund_requests",
				path: "/projects/fund-requests",
				icon: <Icon icon="solar:wallet-money-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.team_management",
		items: [
			{
				title: "sys.nav.teams.members",
				path: "/teams/members",
				icon: <Icon icon="solar:users-group-rounded-bold-duotone" size="24" />,
				children: [
					{
						title: "sys.nav.teams.clients",
						path: "/teams/clients",
						icon: <Icon icon="solar:user-id-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.teams.drivers",
						path: "/teams/drivers",
						icon: <Icon icon="solar:driver-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "sys.nav.teams.staff_users",
				path: "/teams/staff-users",
				icon: <Icon icon="solar:user-bold-duotone" size="24" />,
				children: [
					{
						title: "Manage Staff Users",
						path: "/teams/staff-users",
						icon: <Icon icon="solar:users-group-rounded-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.teams.create_staff",
						path: "/teams/staff-users/create",
						icon: <Icon icon="solar:user-plus-bold-duotone" size="20" />,
					},
					{
						title: "My Leave",
						path: "/leave",
						icon: <Icon icon="solar:calendar-mark-bold-duotone" size="20" />,
					},
					{
						title: "Leave Management",
						path: "/leave/manage",
						icon: <Icon icon="solar:calendar-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "sys.nav.teams.departments",
				path: "/teams/departments",
				icon: <Icon icon="solar:buildings-bold-duotone" size="24" />,
				children: [
					{
						title: "sys.nav.teams.create_department",
						path: "/teams/departments/create",
						icon: <Icon icon="solar:add-circle-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.teams.edit_department",
						path: "/teams/departments",
						icon: <Icon icon="solar:pen-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "sys.nav.teams.roles",
				path: "/teams/roles",
				icon: <Icon icon="solar:shield-check-bold-duotone" size="24" />,
				children: [
					{
						title: "sys.nav.teams.create_role",
						path: "/teams/roles/create",
						icon: <Icon icon="solar:add-circle-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.teams.edit_role",
						path: "/teams/roles",
						icon: <Icon icon="solar:pen-bold-duotone" size="20" />,
					},
				],
			},
		],
	},
	{
		name: "sys.nav.transport_logistics",
		items: [
			{
				title: "sys.nav.transport.vehicles",
				path: "/transport/vehicles",
				icon: <Icon icon="solar:garage-bold-duotone" size="24" />,
				children: [
					{
						title: "sys.nav.transport.fuel",
						path: "/transport/fuel",
						icon: <Icon icon="solar:fuel-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.transport.trips",
						path: "/transport/trips",
						icon: <Icon icon="solar:route-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.transport.maintenance",
						path: "/transport/maintenance",
						icon: <Icon icon="solar:wrench-bold-duotone" size="20" />,
					},
				],
			},
		],
	},
	{
		name: "sys.nav.financial_management",
		items: [
			{
				title: "sys.nav.finance.budget",
				path: "/finance/budget",
				icon: <Icon icon="solar:wallet-bold-duotone" size="24" />,
				children: [
					{
						title: "sys.nav.finance.expenses",
						path: "/finance/expenses",
						icon: <Icon icon="solar:card-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.finance.invoices",
						path: "/finance/invoices",
						icon: <Icon icon="solar:bill-list-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.finance.reports",
						path: "/finance/budget/profit-loss",
						icon: <Icon icon="solar:pie-chart-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "sys.nav.superadmin.contracts",
				path: "/contracts",
				icon: <Icon icon="solar:document-bold-duotone" size="24" />,
				children: [
					{
						title: "sys.nav.superadmin.contracts_all",
						path: "/contracts",
						icon: <Icon icon="solar:document-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.superadmin.contracts_approvals",
						path: "/contracts/approvals",
						icon: <Icon icon="solar:checklist-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.superadmin.contracts_create",
						path: "/contracts/create",
						icon: <Icon icon="solar:document-add-bold-duotone" size="20" />,
					},
				],
			},
		],
	},
	{
		name: "sys.nav.reporting_analytics",
		items: [
			{
				title: "sys.nav.reports.progress",
				path: "/reports/progress",
				icon: <Icon icon="solar:chart-square-bold-duotone" size="24" />,
				children: [
					{
						title: "sys.nav.reports.fuel",
						path: "/reports/fuel",
						icon: <Icon icon="solar:fuel-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.reports.financial",
						path: "/reports/financial",
						icon: <Icon icon="solar:chart-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.reports.export",
						path: "/reports/export",
						icon: <Icon icon="solar:download-bold-duotone" size="20" />,
					},
				],
			},
		],
	},
	{
		name: "sys.nav.communication",
		items: [
			{
				title: "sys.nav.collaboration.messages",
				path: "/collaboration/messages",
				icon: <Icon icon="solar:chat-round-bold-duotone" size="24" />,
				info: <Badge variant="warning">+3</Badge>,
				children: [
					{
						title: "sys.nav.collaboration.client_communication",
						path: "/collaboration/client-communication",
						icon: <Icon icon="solar:phone-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "sys.nav.collaboration.messenger",
				path: "/collaboration/messenger",
				icon: <Icon icon="solar:chat-round-dots-bold-duotone" size="24" />,
				info: <Badge variant="destructive">5</Badge>,
			},
			{
				title: "sys.nav.collaboration.discussion",
				path: "/collaboration/discussion",
				icon: <Icon icon="solar:chat-square-call-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.system_admin",
		items: [
			{
				title: "sys.nav.settings.system",
				path: "/settings/system",
				icon: <Icon icon="solar:settings-bold-duotone" size="24" />,
				children: [
					{
						title: "sys.nav.settings.permissions",
						path: "/settings/permissions",
						icon: <Icon icon="solar:shield-user-bold-duotone" size="20" />,
					},
					{
						title: "sys.nav.settings.integrations",
						path: "/settings/integrations",
						icon: <Icon icon="solar:code-bold-duotone" size="20" />,
					},
				],
			},
		],
	},
	{
		name: "sys.nav.support_help",
		items: [
			{
				title: "sys.nav.support.help",
				path: "/support/help",
				icon: <Icon icon="solar:info-circle-bold-duotone" size="24" />,
				children: [
					{
						title: "sys.nav.support.contact",
						path: "/support/contact",
						icon: <Icon icon="solar:headphones-bold-duotone" size="20" />,
					},
				],
			},
		],
	},
];
