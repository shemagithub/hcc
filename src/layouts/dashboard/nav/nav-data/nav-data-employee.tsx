import { Icon } from "@/components/icon";

export const employeeNavData = [
	{
		name: "sys.nav.employee",
		items: [
			{
				title: "Dashboard",
				path: "/employee/dashboard",
				icon: <Icon icon="solar:widget-2-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.projects_section",
		items: [
			{
				title: "My Projects",
				path: "/employee/projects",
				icon: <Icon icon="solar:folder-open-bold-duotone" size="24" />,
			},
			{
				title: "My Tasks",
				path: "/employee/tasks",
				icon: <Icon icon="solar:checklist-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.work",
		items: [
			{
				title: "Work Reports",
				path: "/employee/work-reports",
				icon: <Icon icon="solar:document-text-bold-duotone" size="24" />,
			},
			{
				title: "Time & Activity",
				path: "/employee/time-activity",
				icon: <Icon icon="solar:clock-circle-bold-duotone" size="24" />,
			},
			{
				title: "Deliverables",
				path: "/employee/deliverables",
				icon: <Icon icon="solar:file-check-bold-duotone" size="24" />,
			},
			{
				title: "Field Reports",
				path: "/employee/field-reports",
				icon: <Icon icon="solar:map-point-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.requests",
		items: [
			{
				title: "My Leave",
				path: "/employee/leave",
				icon: <Icon icon="solar:calendar-bold-duotone" size="24" />,
			},
			{
				title: "Leave Management",
				path: "/employee/leave/manage",
				icon: <Icon icon="solar:clipboard-check-bold-duotone" size="24" />,
			},
			{
				title: "Requests & Expenses",
				path: "/employee/requests",
				icon: <Icon icon="solar:hand-money-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.collaboration_section",
		items: [
			{
				title: "Messenger",
				path: "/employee/collaboration/messenger",
				icon: <Icon icon="solar:chat-round-bold-duotone" size="24" />,
			},
			{
				title: "Discussion",
				path: "/employee/collaboration/discussion",
				icon: <Icon icon="solar:chat-dots-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.resources",
		items: [
			{
				title: "Documents",
				path: "/employee/documents",
				icon: <Icon icon="solar:folder-bold-duotone" size="24" />,
			},
			{
				title: "Training & Skills",
				path: "/employee/training",
				icon: <Icon icon="solar:book-bookmark-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.performance",
		items: [
			{
				title: "Performance",
				path: "/employee/performance",
				icon: <Icon icon="solar:medal-ribbons-star-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.ai",
		items: [
			{
				title: "sys.nav.brain_ai_assistant",
				path: "/employee/brain-ai-assistant",
				icon: <Icon icon="solar:brain-bold-duotone" size="24" />,
			},
		],
	},
];
