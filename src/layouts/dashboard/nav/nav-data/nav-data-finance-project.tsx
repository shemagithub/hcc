import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";

export const financeProjectNavData = [
	{
		name: "sys.nav.financeproject",
		items: [
			{
				title: "Dashboard",
				path: "/finance-project/dashboard",
				icon: <Icon icon="solar:widget-2-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.projects_section",
		items: [
			{
				title: "Opportunities",
				path: "/finance-project/opportunities",
				icon: <Icon icon="solar:target-bold-duotone" size="24" />,
			},
			{
				title: "sys.nav.projects.proposal",
				path: "/projects/proposals",
				icon: <Icon icon="solar:document-add-bold-duotone" size="24" />,
			},
			{
				title: "Assigned Projects",
				path: "/finance-project/projects",
				icon: <Icon icon="solar:folder-open-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.finance_section",
		items: [
			{
				title: "Project Budgets",
				path: "/finance-project/budgets",
				icon: <Icon icon="solar:dollar-bold-duotone" size="24" />,
			},
			{
				title: "Expenses",
				path: "/finance-project/expenses",
				icon: <Icon icon="solar:bill-list-bold-duotone" size="24" />,
			},
			{
				title: "Payments & Invoices",
				path: "/finance-project/payments",
				icon: <Icon icon="solar:card-bold-duotone" size="24" />,
			},
			{
				title: "Cost vs Progress",
				path: "/finance-project/cost-vs-progress",
				icon: <Icon icon="solar:chart-2-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.approvals",
		items: [
			{
				title: "Approvals",
				path: "/finance-project/approvals",
				icon: <Icon icon="solar:check-circle-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.reports_section",
		items: [
			{
				title: "Reports",
				path: "/finance-project/reports",
				icon: <Icon icon="solar:document-text-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.communication",
		items: [
			{
				title: "sys.nav.collaboration.messenger",
				path: "/finance-project/collaboration/messenger",
				icon: <Icon icon="solar:chat-round-dots-bold-duotone" size="24" />,
				info: <Badge variant="default">New</Badge>,
			},
			{
				title: "sys.nav.collaboration.discussion",
				path: "/finance-project/collaboration/discussion",
				icon: <Icon icon="solar:chat-square-call-bold-duotone" size="24" />,
			},
			{
				title: "Notifications",
				path: "/finance-project/notifications",
				icon: <Icon icon="solar:bell-bing-bold-duotone" size="24" />,
				info: <Badge variant="warning">3</Badge>,
			},
		],
	},
	{
		name: "sys.nav.ai_super_agents",
		items: [
			{
				title: "AI Super Agents™️ Configuration",
				path: "/finance-project/ai-super-agents",
				icon: <Icon icon="solar:magic-stick-3-bold-duotone" size="24" />,
				children: [
					{
						title: "Configuration",
						path: "/finance-project/ai-super-agents",
						icon: <Icon icon="solar:settings-bold-duotone" size="20" />,
					},
					{
						title: "Invoice Checker",
						path: "/finance-project/ai-super-agents/invoice-checker",
						icon: <Icon icon="solar:document-check-bold-duotone" size="20" />,
					},
					{
						title: "Proposal Builder",
						path: "/finance-project/ai-super-agents/proposal-builder",
						icon: <Icon icon="solar:document-add-bold-duotone" size="20" />,
					},
					{
						title: "Contract Analyzer",
						path: "/finance-project/ai-super-agents/contract-analyzer",
						icon: <Icon icon="solar:document-text-bold-duotone" size="20" />,
					},
					{
						title: "Project Health Dashboard",
						path: "/finance-project/ai-super-agents/project-health",
						icon: <Icon icon="solar:chart-square-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "sys.nav.brain_ai_assistant",
				path: "/finance-project/brain-ai-assistant",
				icon: <Icon icon="solar:brain-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.requests",
		items: [
			{
				title: "My Leave",
				path: "/finance-project/leave",
				icon: <Icon icon="solar:calendar-bold-duotone" size="24" />,
			},
			{
				title: "Leave Management",
				path: "/finance-project/leave/manage",
				icon: <Icon icon="solar:clipboard-check-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.settings_section",
		items: [
			{
				title: "Settings",
				path: "/finance-project/settings",
				icon: <Icon icon="solar:settings-bold-duotone" size="24" />,
			},
		],
	},
];
