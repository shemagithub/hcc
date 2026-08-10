import { Icon } from "@/components/icon";

export const projectTeamNavData = [
	{
		name: "sys.nav.projectTeam",
		items: [
			{
				title: "Dashboard",
				path: "/project-team/dashboard",
				icon: <Icon icon="solar:widget-2-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.projects_section",
		items: [
			{
				title: "My Projects",
				path: "/project-team/projects",
				icon: <Icon icon="solar:folder-open-bold-duotone" size="24" />,
			},
			{
				title: "My Tasks",
				path: "/project-team/tasks",
				icon: <Icon icon="solar:checklist-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.work",
		items: [
			{
				title: "Work Reports",
				path: "/project-team/work-reports",
				icon: <Icon icon="solar:document-text-bold-duotone" size="24" />,
			},
			{
				title: "Deliverables",
				path: "/project-team/deliverables",
				icon: <Icon icon="solar:file-check-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.collaboration_section",
		items: [
			{
				title: "Messenger",
				path: "/project-team/collaboration/messenger",
				icon: <Icon icon="solar:chat-round-bold-duotone" size="24" />,
			},
			{
				title: "Discussion",
				path: "/project-team/collaboration/discussion",
				icon: <Icon icon="solar:chat-dots-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.support_section",
		items: [
			{
				title: "My Leave",
				path: "/project-team/leave",
				icon: <Icon icon="solar:calendar-bold-duotone" size="24" />,
			},
			{
				title: "Leave Management",
				path: "/project-team/leave/manage",
				icon: <Icon icon="solar:clipboard-check-bold-duotone" size="24" />,
			},
			{
				title: "Brain AI Assistant",
				path: "/project-team/brain-ai-assistant",
				icon: <Icon icon="solar:brain-bold-duotone" size="24" />,
			},
			{
				title: "Profile",
				path: "/project-team/profile",
				icon: <Icon icon="solar:user-bold-duotone" size="24" />,
			},
		],
	},
];
