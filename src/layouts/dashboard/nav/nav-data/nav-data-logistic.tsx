import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";

export const logisticNavData = [
	{
		name: "sys.nav.logistic",
		items: [
			{
				title: "Dashboard",
				path: "/logistic/dashboard",
				icon: <Icon icon="solar:widget-2-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.transport_section",
		items: [
			{
				title: "Trips Management",
				path: "/logistic/trips",
				icon: <Icon icon="solar:map-point-bold-duotone" size="24" />,
				children: [
					{
						title: "All Trips",
						path: "/logistic/trips",
						icon: <Icon icon="solar:map-point-bold-duotone" size="20" />,
					},
					{
						title: "Route Planning",
						path: "/logistic/trips/planning",
						icon: <Icon icon="solar:route-bold-duotone" size="20" />,
					},
					{
						title: "GPS Tracking",
						path: "/logistic/trips/tracking",
						icon: <Icon icon="solar:radar-2-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "Vehicle Management",
				path: "/logistic/vehicles",
				icon: <Icon icon="solar:car-bold-duotone" size="24" />,
				children: [
					{
						title: "All Vehicles",
						path: "/logistic/vehicles",
						icon: <Icon icon="solar:car-bold-duotone" size="20" />,
					},
					{
						title: "Vehicle Assignment",
						path: "/logistic/vehicles/assignments",
						icon: <Icon icon="solar:user-id-bold-duotone" size="20" />,
					},
					{
						title: "Vehicle Status",
						path: "/logistic/vehicles/status",
						icon: <Icon icon="solar:check-circle-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "Fuel Management",
				path: "/logistic/fuel",
				icon: <Icon icon="solar:fuel-bold-duotone" size="24" />,
				children: [
					{
						title: "Fuel Logs",
						path: "/logistic/fuel",
						icon: <Icon icon="solar:fuel-bold-duotone" size="20" />,
					},
					{
						title: "Fuel Efficiency",
						path: "/logistic/fuel/efficiency",
						icon: <Icon icon="solar:chart-2-bold-duotone" size="20" />,
					},
					{
						title: "Fuel Reports",
						path: "/logistic/fuel/reports",
						icon: <Icon icon="solar:document-text-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "Maintenance",
				path: "/logistic/maintenance",
				icon: <Icon icon="solar:wrench-bold-duotone" size="24" />,
				children: [
					{
						title: "Service Records",
						path: "/logistic/maintenance",
						icon: <Icon icon="solar:document-bold-duotone" size="20" />,
					},
					{
						title: "Upcoming Services",
						path: "/logistic/maintenance/upcoming",
						icon: <Icon icon="solar:calendar-bold-duotone" size="20" />,
					},
					{
						title: "Maintenance History",
						path: "/logistic/maintenance/history",
						icon: <Icon icon="solar:history-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "Drivers",
				path: "/logistic/drivers",
				icon: <Icon icon="solar:user-bold-duotone" size="24" />,
				children: [
					{
						title: "All Drivers",
						path: "/logistic/drivers",
						icon: <Icon icon="solar:users-group-rounded-bold-duotone" size="20" />,
					},
					{
						title: "Driver Assignments",
						path: "/logistic/drivers/assignments",
						icon: <Icon icon="solar:user-id-bold-duotone" size="20" />,
					},
					{
						title: "Driver Performance",
						path: "/logistic/drivers/performance",
						icon: <Icon icon="solar:chart-square-bold-duotone" size="20" />,
					},
				],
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
				title: "Projects (Linked View)",
				path: "/logistic/projects",
				icon: <Icon icon="solar:folder-open-bold-duotone" size="24" />,
				children: [
					{
						title: "All Projects",
						path: "/logistic/projects",
						icon: <Icon icon="solar:folder-bold-duotone" size="20" />,
					},
					{
						title: "Project Vehicles",
						path: "/logistic/projects/vehicles",
						icon: <Icon icon="solar:car-bold-duotone" size="20" />,
					},
					{
						title: "Project Fuel",
						path: "/logistic/projects/fuel",
						icon: <Icon icon="solar:fuel-bold-duotone" size="20" />,
					},
				],
			},
		],
	},
	{
		name: "sys.nav.reports_section",
		items: [
			{
				title: "Reports",
				path: "/logistic/reports",
				icon: <Icon icon="solar:chart-square-bold-duotone" size="24" />,
				children: [
					{
						title: "Fleet Reports",
						path: "/logistic/reports/fleet",
						icon: <Icon icon="solar:car-bold-duotone" size="20" />,
					},
					{
						title: "Delivery Reports",
						path: "/logistic/reports/deliveries",
						icon: <Icon icon="solar:delivery-bold-duotone" size="20" />,
					},
					{
						title: "Fuel Reports",
						path: "/logistic/reports/fuel",
						icon: <Icon icon="solar:fuel-bold-duotone" size="20" />,
					},
					{
						title: "Cost Analysis",
						path: "/logistic/reports/costs",
						icon: <Icon icon="solar:dollar-bold-duotone" size="20" />,
					},
				],
			},
		],
	},
	{
		name: "sys.nav.communication",
		items: [
			{
				title: "sys.nav.collaboration.messenger",
				path: "/logistic/collaboration/messenger",
				icon: <Icon icon="solar:chat-round-dots-bold-duotone" size="24" />,
				info: <Badge variant="default">New</Badge>,
			},
			{
				title: "sys.nav.collaboration.discussion",
				path: "/logistic/collaboration/discussion",
				icon: <Icon icon="solar:chat-square-call-bold-duotone" size="24" />,
			},
			{
				title: "Notifications",
				path: "/logistic/notifications",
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
				path: "/logistic/ai-super-agents",
				icon: <Icon icon="solar:magic-stick-3-bold-duotone" size="24" />,
				children: [
					{
						title: "Configuration",
						path: "/logistic/ai-super-agents",
						icon: <Icon icon="solar:settings-bold-duotone" size="20" />,
					},
					{
						title: "Invoice Checker",
						path: "/logistic/ai-super-agents/invoice-checker",
						icon: <Icon icon="solar:document-check-bold-duotone" size="20" />,
					},
					{
						title: "Proposal Builder",
						path: "/logistic/ai-super-agents/proposal-builder",
						icon: <Icon icon="solar:document-add-bold-duotone" size="20" />,
					},
					{
						title: "Contract Analyzer",
						path: "/logistic/ai-super-agents/contract-analyzer",
						icon: <Icon icon="solar:document-text-bold-duotone" size="20" />,
					},
					{
						title: "Project Health Dashboard",
						path: "/logistic/ai-super-agents/project-health",
						icon: <Icon icon="solar:chart-square-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "sys.nav.brain_ai_assistant",
				path: "/logistic/brain-ai-assistant",
				icon: <Icon icon="solar:brain-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.requests",
		items: [
			{
				title: "My Leave",
				path: "/logistic/leave",
				icon: <Icon icon="solar:calendar-bold-duotone" size="24" />,
			},
			{
				title: "Leave Management",
				path: "/logistic/leave/manage",
				icon: <Icon icon="solar:clipboard-check-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.settings_section",
		items: [
			{
				title: "Settings",
				path: "/logistic/settings",
				icon: <Icon icon="solar:settings-bold-duotone" size="24" />,
			},
		],
	},
];
