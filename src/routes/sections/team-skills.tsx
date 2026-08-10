import { Navigate, type RouteObject } from "react-router";
import TeamSkillsLayout from "@/layouts/team-skills";
import LoginAuthGuard from "@/routes/components/login-auth-guard";
import { Component } from "@/routes/sections/dashboard/utils";

export const teamSkillsRoutes: RouteObject[] = [
	{
		path: "team-skills",
		element: (
			<LoginAuthGuard>
				<TeamSkillsLayout />
			</LoginAuthGuard>
		),
		children: [
			{ index: true, element: <Navigate to="/team-skills/dashboard" replace /> },
			{ path: "dashboard", element: Component("/pages/team-skills/dashboard") },
			// Employees
			{ path: "employees", element: Component("/pages/team-skills/employees") },
			{ path: "skills-matrix", element: Component("/pages/team-skills/skills-matrix") },
			{ path: "skill-profiles", element: Component("/pages/team-skills/skill-profiles") },
			{ path: "skill-profiles/:id", element: Component("/pages/team-skills/skill-profiles/[id]") },
			// Assignments
			{ path: "project-assignments", element: Component("/pages/team-skills/project-assignments") },
			{ path: "availability", element: Component("/pages/team-skills/availability") },
			// Analysis
			{ path: "skill-gaps", element: Component("/pages/team-skills/skill-gaps") },
			{ path: "training", element: Component("/pages/team-skills/training") },
			{ path: "performance", element: Component("/pages/team-skills/performance") },
			// Projects
			{ path: "projects", element: Component("/pages/team-skills/projects") },
			{ path: "projects/active", element: Component("/pages/team-skills/projects") },
			{ path: "projects/design", element: Component("/pages/team-skills/projects") },
			{ path: "projects/in-progress", element: Component("/pages/team-skills/projects") },
			{ path: "projects/:id", element: Component("/pages/team-skills/projects/[id]") },
			// Tasks
			{ path: "tasks", element: Component("/pages/team-skills/tasks") },
			// Deliverables
			{ path: "deliverables", element: Component("/pages/team-skills/deliverables") },
			// Reports
			{ path: "reports", element: Component("/pages/team-skills/reports") },
			// Staff Management (for admin users)
			{ path: "staff-users", element: Component("/pages/teams/staff-users") },
			{ path: "staff-users/create", element: Component("/pages/teams/staff-users/create") },
			{ path: "staff-users/edit/:id", element: Component("/pages/teams/staff-users/edit") },
			{ path: "departments", element: Component("/pages/teams/departments") },
			{ path: "roles", element: Component("/pages/teams/roles") },
			// Collaboration
			{
				path: "collaboration",
				children: [
					{ path: "messenger", element: Component("/pages/collaboration/messenger") },
					{ path: "discussion", element: Component("/pages/collaboration/discussion") },
				],
			},
			// Brain AI Assistant
			{ path: "brain-ai-assistant", element: Component("/pages/team-skills/brain-ai-assistant") },
			// Leave
			{ path: "leave", element: Component("/pages/employee/leave") },
			{ path: "leave/request", element: Component("/pages/employee/leave/request") },
			{ path: "leave/manage", element: Component("/pages/leave/manage") },
			{ path: "leave/:id", element: Component("/pages/employee/leave/[id]") },
			// Profile & Settings
			{ path: "profile", element: Component("/pages/management/user/profile") },
		],
	},
];
