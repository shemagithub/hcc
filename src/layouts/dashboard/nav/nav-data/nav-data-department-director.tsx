import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";

export const departmentDirectorNavData = [
	{
		name: "sys.nav.department",
		items: [
			{
				title: "Dashboard",
				path: "/department-director/dashboard",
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
				title: "Department Projects",
				path: "/department-director/projects",
				icon: <Icon icon="solar:folder-open-bold-duotone" size="24" />,
				children: [
					{
						title: "All Projects",
						path: "/department-director/projects",
						icon: <Icon icon="solar:folder-bold-duotone" size="20" />,
					},
					{
						title: "Active Projects",
						path: "/department-director/projects/active",
						icon: <Icon icon="solar:play-circle-bold-duotone" size="20" />,
					},
					{
						title: "Completed Projects",
						path: "/department-director/projects/completed",
						icon: <Icon icon="solar:check-circle-bold-duotone" size="20" />,
					},
					{
						title: "Projects at Risk",
						path: "/department-director/projects/at-risk",
						icon: <Icon icon="solar:danger-triangle-bold-duotone" size="20" />,
					},
					{
						title: "Create Project",
						path: "/department-director/projects/create",
						icon: <Icon icon="solar:add-circle-bold-duotone" size="20" />,
					},
					{
						title: "Manage Projects",
						path: "/department-director/projects/manage",
						icon: <Icon icon="solar:settings-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "Project Performance",
				path: "/department-director/project-performance",
				icon: <Icon icon="solar:chart-square-bold-duotone" size="24" />,
				children: [
					{
						title: "Performance Overview",
						path: "/department-director/project-performance",
						icon: <Icon icon="solar:chart-2-bold-duotone" size="20" />,
					},
					{
						title: "Timeline Status",
						path: "/department-director/project-performance/timelines",
						icon: <Icon icon="solar:calendar-bold-duotone" size="20" />,
					},
					{
						title: "Quality Metrics",
						path: "/department-director/project-performance/quality",
						icon: <Icon icon="solar:medal-ribbons-star-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "Implementation Projects",
				path: "/department-director/implementation",
				icon: <Icon icon="solar:rocket-2-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.deliverables",
		items: [
			{
				title: "Deliverables & Reviews",
				path: "/department-director/deliverables",
				icon: <Icon icon="solar:document-text-bold-duotone" size="24" />,
				children: [
					{
						title: "All Deliverables",
						path: "/department-director/deliverables",
						icon: <Icon icon="solar:document-bold-duotone" size="20" />,
					},
					{
						title: "Pending Approval",
						path: "/department-director/deliverables/pending",
						icon: <Icon icon="solar:clock-circle-bold-duotone" size="20" />,
					},
					{
						title: "Quality Issues",
						path: "/department-director/deliverables/quality-issues",
						icon: <Icon icon="solar:danger-triangle-bold-duotone" size="20" />,
					},
					{
						title: "Compliance Review",
						path: "/department-director/deliverables/compliance",
						icon: <Icon icon="solar:shield-check-bold-duotone" size="20" />,
					},
				],
			},
		],
	},
	{
		name: "sys.nav.team",
		items: [
			{
				title: "Team & Resources",
				path: "/department-director/team",
				icon: <Icon icon="solar:users-group-rounded-bold-duotone" size="24" />,
				children: [
					{
						title: "Team Overview",
						path: "/department-director/team",
						icon: <Icon icon="solar:users-group-two-rounded-bold-duotone" size="20" />,
					},
					{
						title: "Workload Distribution",
						path: "/department-director/team/workload",
						icon: <Icon icon="solar:chart-2-bold-duotone" size="20" />,
					},
					{
						title: "Staff Availability",
						path: "/department-director/team/availability",
						icon: <Icon icon="solar:calendar-mark-bold-duotone" size="20" />,
					},
					{
						title: "Leave Management",
						path: "/department-director/leave/manage",
						icon: <Icon icon="solar:calendar-bold-duotone" size="20" />,
					},
					{
						title: "Skill Coverage",
						path: "/department-director/team/skills",
						icon: <Icon icon="solar:diploma-verified-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "My Leave",
				path: "/department-director/leave",
				icon: <Icon icon="solar:calendar-mark-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.quality",
		items: [
			{
				title: "Quality & Compliance",
				path: "/department-director/quality",
				icon: <Icon icon="solar:medal-ribbons-star-bold-duotone" size="24" />,
				children: [
					{
						title: "Quality Dashboard",
						path: "/department-director/quality",
						icon: <Icon icon="solar:chart-square-bold-duotone" size="20" />,
					},
					{
						title: "Compliance Status",
						path: "/department-director/quality/compliance",
						icon: <Icon icon="solar:shield-check-bold-duotone" size="20" />,
					},
					{
						title: "Standards Review",
						path: "/department-director/quality/standards",
						icon: <Icon icon="solar:document-text-bold-duotone" size="20" />,
					},
					{
						title: "ESIA Requirements",
						path: "/department-director/quality/esia",
						icon: <Icon icon="solar:leaf-bold-duotone" size="20" />,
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
				path: "/department-director/reports",
				icon: <Icon icon="solar:document-text-bold-duotone" size="24" />,
				children: [
					{
						title: "Performance Reports",
						path: "/department-director/reports",
						icon: <Icon icon="solar:chart-square-bold-duotone" size="20" />,
					},
					{
						title: "Monthly Summary",
						path: "/department-director/reports/monthly",
						icon: <Icon icon="solar:calendar-bold-duotone" size="20" />,
					},
					{
						title: "Quarterly Summary",
						path: "/department-director/reports/quarterly",
						icon: <Icon icon="solar:calendar-mark-bold-duotone" size="20" />,
					},
					{
						title: "Project Comparison",
						path: "/department-director/reports/comparison",
						icon: <Icon icon="solar:chart-2-bold-duotone" size="20" />,
					},
				],
			},
		],
	},
	{
		name: "sys.nav.coordination",
		items: [
			{
				title: "Meetings & Actions",
				path: "/department-director/meetings",
				icon: <Icon icon="solar:calendar-mark-bold-duotone" size="24" />,
				children: [
					{
						title: "Upcoming Meetings",
						path: "/department-director/meetings",
						icon: <Icon icon="solar:calendar-bold-duotone" size="20" />,
					},
					{
						title: "Meeting Summaries",
						path: "/department-director/meetings/summaries",
						icon: <Icon icon="solar:document-text-bold-duotone" size="20" />,
					},
					{
						title: "Action Points",
						path: "/department-director/meetings/actions",
						icon: <Icon icon="solar:checklist-bold-duotone" size="20" />,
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
				path: "/department-director/collaboration/messenger",
				icon: <Icon icon="solar:chat-round-dots-bold-duotone" size="24" />,
				info: <Badge variant="default">New</Badge>,
			},
			{
				title: "sys.nav.collaboration.discussion",
				path: "/department-director/collaboration/discussion",
				icon: <Icon icon="solar:chat-square-call-bold-duotone" size="24" />,
			},
			{
				title: "Notifications",
				path: "/department-director/notifications",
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
				path: "/department-director/ai-super-agents",
				icon: <Icon icon="solar:magic-stick-3-bold-duotone" size="24" />,
				children: [
					{
						title: "Configuration",
						path: "/department-director/ai-super-agents",
						icon: <Icon icon="solar:settings-bold-duotone" size="20" />,
					},
					{
						title: "Invoice Checker",
						path: "/department-director/ai-super-agents/invoice-checker",
						icon: <Icon icon="solar:document-check-bold-duotone" size="20" />,
					},
					{
						title: "Proposal Builder",
						path: "/department-director/ai-super-agents/proposal-builder",
						icon: <Icon icon="solar:document-add-bold-duotone" size="20" />,
					},
					{
						title: "Contract Analyzer",
						path: "/department-director/ai-super-agents/contract-analyzer",
						icon: <Icon icon="solar:document-text-bold-duotone" size="20" />,
					},
					{
						title: "Project Health Dashboard",
						path: "/department-director/ai-super-agents/project-health",
						icon: <Icon icon="solar:chart-square-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "sys.nav.brain_ai_assistant",
				path: "/department-director/brain-ai-assistant",
				icon: <Icon icon="solar:brain-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.settings_section",
		items: [
			{
				title: "Settings",
				path: "/department-director/settings",
				icon: <Icon icon="solar:settings-bold-duotone" size="24" />,
			},
		],
	},
];
