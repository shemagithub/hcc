import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";

export const logisticProjectNavData = [
	{
		name: "sys.nav.logisticproject",
		items: [
			{
				title: "Dashboard",
				path: "/logistic-project/dashboard",
				icon: <Icon icon="solar:widget-2-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.projects_section",
		items: [
			{
				title: "Opportunities",
				path: "/projects/opportunities",
				icon: <Icon icon="solar:target-bold-duotone" size="24" />,
			},
			{
				title: "Assigned Projects",
				path: "/logistic-project/projects",
				icon: <Icon icon="solar:folder-open-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.transport_section",
		items: [
			{
				title: "Trips Management",
				path: "/logistic-project/trips",
				icon: <Icon icon="solar:map-point-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.vehicles",
		items: [
			{
				title: "Vehicles",
				path: "/logistic-project/vehicles",
				icon: <Icon icon="solar:car-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.fuel",
		items: [
			{
				title: "Fuel Management",
				path: "/logistic-project/fuel",
				icon: <Icon icon="solar:fuel-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.maintenance",
		items: [
			{
				title: "Maintenance",
				path: "/logistic-project/maintenance",
				icon: <Icon icon="solar:wrench-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.tasks",
		items: [
			{
				title: "Field Support Tasks",
				path: "/logistic-project/field-tasks",
				icon: <Icon icon="solar:checklist-bold-duotone" size="24" />,
			},
			{
				title: "Project Requests",
				path: "/logistic-project/project-requests",
				icon: <Icon icon="solar:document-add-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.reports_section",
		items: [
			{
				title: "Reports",
				path: "/logistic-project/reports",
				icon: <Icon icon="solar:chart-square-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.communication",
		items: [
			{
				title: "sys.nav.collaboration.messenger",
				path: "/logistic-project/collaboration/messenger",
				icon: <Icon icon="solar:chat-round-dots-bold-duotone" size="24" />,
				info: <Badge variant="default">New</Badge>,
			},
			{
				title: "sys.nav.collaboration.discussion",
				path: "/logistic-project/collaboration/discussion",
				icon: <Icon icon="solar:chat-square-call-bold-duotone" size="24" />,
			},
			{
				title: "Notifications",
				path: "/logistic-project/notifications",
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
				path: "/logistic-project/ai-super-agents",
				icon: <Icon icon="solar:magic-stick-3-bold-duotone" size="24" />,
				children: [
					{
						title: "Configuration",
						path: "/logistic-project/ai-super-agents",
						icon: <Icon icon="solar:settings-bold-duotone" size="20" />,
					},
					{
						title: "Invoice Checker",
						path: "/logistic-project/ai-super-agents/invoice-checker",
						icon: <Icon icon="solar:document-check-bold-duotone" size="20" />,
					},
					{
						title: "Proposal Builder",
						path: "/logistic-project/ai-super-agents/proposal-builder",
						icon: <Icon icon="solar:document-add-bold-duotone" size="20" />,
					},
					{
						title: "Contract Analyzer",
						path: "/logistic-project/ai-super-agents/contract-analyzer",
						icon: <Icon icon="solar:document-text-bold-duotone" size="20" />,
					},
					{
						title: "Project Health Dashboard",
						path: "/logistic-project/ai-super-agents/project-health",
						icon: <Icon icon="solar:chart-square-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "sys.nav.brain_ai_assistant",
				path: "/logistic-project/brain-ai-assistant",
				icon: <Icon icon="solar:brain-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.requests",
		items: [
			{
				title: "My Leave",
				path: "/logistic-project/leave",
				icon: <Icon icon="solar:calendar-bold-duotone" size="24" />,
			},
			{
				title: "Leave Management",
				path: "/logistic-project/leave/manage",
				icon: <Icon icon="solar:clipboard-check-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.settings_section",
		items: [
			{
				title: "Settings",
				path: "/logistic-project/settings",
				icon: <Icon icon="solar:settings-bold-duotone" size="24" />,
			},
		],
	},
];
