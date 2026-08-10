import { Icon } from "@/components/icon";

/** Navigation for the Contributor Portal — focused on assigned work delivery. */
export const contributorNavData = [
	{
		name: "sys.nav.contributor",
		items: [
			{
				title: "Dashboard",
				path: "/contributor/dashboard",
				icon: <Icon icon="solar:widget-2-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.myWork",
		items: [
			{
				title: "My Projects",
				path: "/contributor/projects",
				icon: <Icon icon="solar:folder-open-bold-duotone" size="24" />,
			},
			{
				title: "My Tasks",
				path: "/contributor/tasks",
				icon: <Icon icon="solar:checklist-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.submissions",
		items: [
			{
				title: "Work Reports",
				path: "/contributor/work-reports",
				icon: <Icon icon="solar:document-text-bold-duotone" size="24" />,
			},
			{
				title: "Deliverables",
				path: "/contributor/deliverables",
				icon: <Icon icon="solar:file-check-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.collaboration_section",
		items: [
			{
				title: "Messenger",
				path: "/contributor/collaboration/messenger",
				icon: <Icon icon="solar:chat-round-bold-duotone" size="24" />,
			},
			{
				title: "Discussion",
				path: "/contributor/collaboration/discussion",
				icon: <Icon icon="solar:chat-dots-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.support_section",
		items: [
			{
				title: "My Leave",
				path: "/contributor/leave",
				icon: <Icon icon="solar:calendar-bold-duotone" size="24" />,
			},
			{
				title: "Leave Management",
				path: "/contributor/leave/manage",
				icon: <Icon icon="solar:clipboard-check-bold-duotone" size="24" />,
			},
			{
				title: "Brain AI Assistant",
				path: "/contributor/brain-ai-assistant",
				icon: <Icon icon="solar:brain-bold-duotone" size="24" />,
			},
			{
				title: "Profile",
				path: "/contributor/profile",
				icon: <Icon icon="solar:user-bold-duotone" size="24" />,
			},
		],
	},
];
