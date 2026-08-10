import { Icon } from "@/components/icon";

/**
 * Project Manager portal navigation — delivery, oversight, team, and coordination only.
 * No finance, HR admin, BD/opportunities, or system settings links.
 */
export const projectManagerNavData = [
	{
		name: "sys.nav.projectManager",
		items: [
			{
				title: "Dashboard",
				path: "/project-manager/dashboard",
				icon: <Icon icon="solar:widget-2-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.projects_section",
		items: [
			{
				title: "Implementation Projects",
				path: "/project-manager/implementation",
				icon: <Icon icon="solar:rocket-2-bold-duotone" size="24" />,
			},
			{
				title: "My Projects",
				path: "/project-manager/projects",
				icon: <Icon icon="solar:folder-open-bold-duotone" size="24" />,
			},
			{
				title: "Project Planning",
				path: "/project-manager/planning",
				icon: <Icon icon="solar:calendar-mark-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.execution",
		items: [
			{
				title: "Task Oversight",
				path: "/project-manager/tasks",
				icon: <Icon icon="solar:checklist-bold-duotone" size="24" />,
			},
			{
				title: "Deliverables",
				path: "/project-manager/deliverables",
				icon: <Icon icon="solar:document-text-bold-duotone" size="24" />,
			},
			{
				title: "Reviews & Approvals",
				path: "/project-manager/reviews",
				icon: <Icon icon="solar:shield-check-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.team",
		items: [
			{
				title: "Team & Resources",
				path: "/project-manager/team",
				icon: <Icon icon="solar:users-group-rounded-bold-duotone" size="24" />,
			},
			{
				title: "Meetings & Actions",
				path: "/project-manager/meetings",
				icon: <Icon icon="solar:calendar-mark-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.risks",
		items: [
			{
				title: "Risks & Issues",
				path: "/project-manager/risks",
				icon: <Icon icon="solar:danger-triangle-bold-duotone" size="24" />,
			},
			{
				title: "Quality & Compliance",
				path: "/project-manager/quality",
				icon: <Icon icon="solar:medal-ribbons-star-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.reports_section",
		items: [
			{
				title: "Project Reports",
				path: "/project-manager/reports",
				icon: <Icon icon="solar:chart-square-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.communication",
		items: [
			{
				title: "sys.nav.collaboration.messenger",
				path: "/project-manager/collaboration/messenger",
				icon: <Icon icon="solar:chat-round-dots-bold-duotone" size="24" />,
			},
			{
				title: "sys.nav.collaboration.discussion",
				path: "/project-manager/collaboration/discussion",
				icon: <Icon icon="solar:chat-square-call-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.account",
		items: [
			{
				title: "Leave Management",
				path: "/project-manager/leave/manage",
				icon: <Icon icon="solar:clipboard-check-bold-duotone" size="24" />,
			},
			{
				title: "My Leave",
				path: "/project-manager/leave",
				icon: <Icon icon="solar:calendar-mark-bold-duotone" size="24" />,
			},
			{
				title: "Project Health AI",
				path: "/project-manager/ai-super-agents/project-health",
				icon: <Icon icon="solar:chart-square-bold-duotone" size="24" />,
			},
			{
				title: "sys.nav.brain_ai_assistant",
				path: "/project-manager/brain-ai-assistant",
				icon: <Icon icon="solar:brain-bold-duotone" size="24" />,
			},
			{
				title: "Profile",
				path: "/project-manager/profile",
				icon: <Icon icon="solar:user-bold-duotone" size="24" />,
			},
		],
	},
];
