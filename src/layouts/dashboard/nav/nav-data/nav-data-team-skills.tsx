import { Icon } from "@/components/icon";

export const teamSkillsNavData = [
	{
		name: "sys.nav.teamSkills",
		items: [
			{
				title: "Dashboard",
				path: "/team-skills/dashboard",
				icon: <Icon icon="solar:widget-2-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.employees",
		items: [
			{
				title: "Employee Directory",
				path: "/team-skills/employees",
				icon: <Icon icon="solar:users-group-rounded-bold-duotone" size="24" />,
			},
			{
				title: "Skills Matrix",
				path: "/team-skills/skills-matrix",
				icon: <Icon icon="solar:diagram-bold-duotone" size="24" />,
			},
			{
				title: "Skill Profiles",
				path: "/team-skills/skill-profiles",
				icon: <Icon icon="solar:user-id-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.assignments",
		items: [
			{
				title: "Project Assignments",
				path: "/team-skills/project-assignments",
				icon: <Icon icon="solar:folder-with-files-bold-duotone" size="24" />,
			},
			{
				title: "Availability & Workload",
				path: "/team-skills/availability",
				icon: <Icon icon="solar:calendar-bold-duotone" size="24" />,
			},
			{
				title: "Leave Management",
				path: "/team-skills/leave/manage",
				icon: <Icon icon="solar:calendar-mark-bold-duotone" size="24" />,
			},
			{
				title: "My Leave",
				path: "/team-skills/leave",
				icon: <Icon icon="solar:calendar-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.analysis",
		items: [
			{
				title: "Skill Gap Analysis",
				path: "/team-skills/skill-gaps",
				icon: <Icon icon="solar:chart-2-bold-duotone" size="24" />,
			},
			{
				title: "Training & Development",
				path: "/team-skills/training",
				icon: <Icon icon="solar:book-bookmark-bold-duotone" size="24" />,
			},
			{
				title: "Performance & Feedback",
				path: "/team-skills/performance",
				icon: <Icon icon="solar:medal-ribbons-star-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.projects_section",
		items: [
			{
				title: "My Assigned Projects",
				path: "/team-skills/projects",
				icon: <Icon icon="solar:folder-open-bold-duotone" size="24" />,
				children: [
					{
						title: "All Projects",
						path: "/team-skills/projects",
						icon: <Icon icon="solar:folder-bold-duotone" size="20" />,
					},
					{
						title: "Active Projects",
						path: "/team-skills/projects/active",
						icon: <Icon icon="solar:play-circle-bold-duotone" size="20" />,
					},
					{
						title: "Design Projects",
						path: "/team-skills/projects/design",
						icon: <Icon icon="solar:palette-bold-duotone" size="20" />,
					},
					{
						title: "In Progress",
						path: "/team-skills/projects/in-progress",
						icon: <Icon icon="solar:clock-circle-bold-duotone" size="20" />,
					},
				],
			},
			{
				title: "Tasks",
				path: "/team-skills/tasks",
				icon: <Icon icon="solar:checklist-bold-duotone" size="24" />,
			},
			{
				title: "My Deliverables",
				path: "/team-skills/deliverables",
				icon: <Icon icon="solar:document-text-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.reports_section",
		items: [
			{
				title: "Reports",
				path: "/team-skills/reports",
				icon: <Icon icon="solar:document-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.team_management",
		items: [
			{
				title: "Staff Users",
				path: "/team-skills/staff-users",
				icon: <Icon icon="solar:users-group-two-rounded-bold-duotone" size="24" />,
			},
			{
				title: "Create Staff User",
				path: "/team-skills/staff-users/create",
				icon: <Icon icon="solar:user-plus-bold-duotone" size="24" />,
			},
			{
				title: "Departments",
				path: "/team-skills/departments",
				icon: <Icon icon="solar:buildings-bold-duotone" size="24" />,
			},
			{
				title: "Roles",
				path: "/team-skills/roles",
				icon: <Icon icon="solar:shield-user-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.collaboration_section",
		items: [
			{
				title: "Messenger",
				path: "/team-skills/collaboration/messenger",
				icon: <Icon icon="solar:chat-round-bold-duotone" size="24" />,
			},
			{
				title: "Discussion",
				path: "/team-skills/collaboration/discussion",
				icon: <Icon icon="solar:chat-dots-bold-duotone" size="24" />,
			},
		],
	},
	{
		name: "sys.nav.ai",
		items: [
			{
				title: "sys.nav.brain_ai_assistant",
				path: "/team-skills/brain-ai-assistant",
				icon: <Icon icon="solar:brain-bold-duotone" size="24" />,
			},
		],
	},
];
