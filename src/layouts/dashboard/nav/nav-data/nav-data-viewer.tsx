import { Icon } from "@/components/icon";

/** Read-only portal for project viewers — inspect projects, contracts, and export reports. */
export const viewerNavData = [
	{
		name: "sys.nav.viewer",
		items: [
			{
				title: "Dashboard",
				path: "/viewer/dashboard",
				icon: <Icon icon="solar:widget-2-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.projects_section",
		items: [
			{
				title: "My Projects",
				path: "/viewer/projects",
				icon: <Icon icon="solar:folder-open-bold-duotone" size="24" />,
			},
			{
				title: "Implementation Details",
				path: "/viewer/implementation",
				icon: <Icon icon="solar:rocket-2-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.documents",
		items: [
			{
				title: "Contracts",
				path: "/viewer/contracts",
				icon: <Icon icon="solar:document-bold-duotone" size="24" />,
			},
			{
				title: "Deliverables",
				path: "/viewer/deliverables",
				icon: <Icon icon="solar:file-check-bold-duotone" size="24" />,
			},
			{
				title: "Export Reports",
				path: "/viewer/exports",
				icon: <Icon icon="solar:download-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.collaboration_section",
		items: [
			{
				title: "Messenger",
				path: "/viewer/collaboration/messenger",
				icon: <Icon icon="solar:chat-round-bold-duotone" size="24" />,
			},
			{
				title: "Discussion",
				path: "/viewer/collaboration/discussion",
				icon: <Icon icon="solar:chat-dots-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.requests",
		items: [
			{
				title: "My Leave",
				path: "/viewer/leave",
				icon: <Icon icon="solar:calendar-bold-duotone" size="24" />,
			},
			{
				title: "Leave Management",
				path: "/viewer/leave/manage",
				icon: <Icon icon="solar:clipboard-check-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.account",
		items: [
			{
				title: "Profile",
				path: "/viewer/profile",
				icon: <Icon icon="solar:user-bold-duotone" size="24" />,
			},
		],
	},
];
