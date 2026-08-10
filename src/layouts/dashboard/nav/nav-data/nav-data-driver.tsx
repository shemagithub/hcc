import { Icon } from "@/components/icon";

export const driverNavData = [
	{
		name: "sys.nav.driver",
		items: [
			{
				title: "Dashboard",
				path: "/driver/dashboard",
				icon: <Icon icon="solar:widget-2-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.trips",
		items: [
			{
				title: "My Trips",
				path: "/driver/trips",
				icon: <Icon icon="solar:route-bold-duotone" size="24" />,
			},
			{
				title: "Trip Reports",
				path: "/driver/trip-reports",
				icon: <Icon icon="solar:document-text-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.vehicle",
		items: [
			{
				title: "Fuel Management",
				path: "/driver/fuel",
				icon: <Icon icon="solar:gas-station-bold-duotone" size="24" />,
			},
			{
				title: "Vehicle Inspection",
				path: "/driver/inspection",
				icon: <Icon icon="solar:checklist-bold-duotone" size="24" />,
			},
			{
				title: "Maintenance Requests",
				path: "/driver/maintenance",
				icon: <Icon icon="solar:wrench-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.work",
		items: [
			{
				title: "Time & Attendance",
				path: "/driver/time-attendance",
				icon: <Icon icon="solar:clock-circle-bold-duotone" size="24" />,
			},
			{
				title: "Project Support Logs",
				path: "/driver/project-logs",
				icon: <Icon icon="solar:folder-with-files-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.resources",
		items: [
			{
				title: "Documents",
				path: "/driver/documents",
				icon: <Icon icon="solar:folder-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.collaboration_section",
		items: [
			{
				title: "Messenger",
				path: "/driver/collaboration/messenger",
				icon: <Icon icon="solar:chat-round-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.performance",
		items: [
			{
				title: "Performance",
				path: "/driver/performance",
				icon: <Icon icon="solar:medal-ribbons-star-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.team_management",
		items: [
			{
				title: "Staff Users",
				path: "/driver/staff-users",
				icon: <Icon icon="solar:users-group-two-rounded-bold-duotone" size="24" />,
			},
			{
				title: "Create Staff User",
				path: "/driver/staff-users/create",
				icon: <Icon icon="solar:user-plus-bold-duotone" size="24" />,
			},
			{
				title: "Departments",
				path: "/driver/departments",
				icon: <Icon icon="solar:buildings-bold-duotone" size="24" />,
			},
			{
				title: "Roles",
				path: "/driver/roles",
				icon: <Icon icon="solar:shield-user-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.requests",
		items: [
			{
				title: "My Leave",
				path: "/driver/leave",
				icon: <Icon icon="solar:calendar-bold-duotone" size="24" />,
			},
			{
				title: "Leave Management",
				path: "/driver/leave/manage",
				icon: <Icon icon="solar:clipboard-check-bold-duotone" size="24" />,
			},
		],
	},
];
