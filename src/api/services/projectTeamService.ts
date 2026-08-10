import apiClient from "../apiClient";
import type { Project } from "./projectService";
import type { ProjectAssignment } from "./projectAssignmentService";

export interface ProjectTeamWorkspaceProject extends Project {
	projectRole?: string | null;
	projectRoleLabel?: string;
	assignmentStatus?: string;
	canManage?: boolean;
	canContribute?: boolean;
	isViewer?: boolean;
	capabilities?: string[];
	managerName?: string;
	assignmentStartDate?: string;
	assignmentEndDate?: string;
	source?: string;
}

export interface ProjectTeamWorkspace {
	staff: {
		id: number;
		firstName: string;
		lastName: string;
		email: string;
		role?: string;
		position?: string;
	};
	assignments: ProjectAssignment[];
	projects: ProjectTeamWorkspaceProject[];
	tasks: any[];
	deliverables?: any[];
	stats: {
		totalProjects: number;
		activeProjects: number;
		managedProjects: number;
		totalTasks: number;
		openTasks: number;
		overdueTasks: number;
		myDeliverables?: number;
		pendingDeliverables?: number;
	};
}

export interface ProjectTeamResourceMember {
	id: number;
	dbId: number;
	firstName: string;
	lastName: string;
	staffName?: string;
	email?: string;
	phone?: string | null;
	position?: string;
	department?: string;
	projectRole: string;
	assignmentStatus: string;
	assignmentId?: number | null;
	startDate?: string;
	endDate?: string;
}

export interface ProjectTeamResources {
	project: {
		id: string;
		dbId: number;
		name: string;
		manager?: string;
		assignedTo?: string;
		teamSize: number;
	} | null;
	members: ProjectTeamResourceMember[];
	assignments: ProjectAssignment[];
	teamSize: number;
}

const projectTeamService = {
	async getWorkspace() {
		return apiClient.get<{ success: boolean; data: ProjectTeamWorkspace }>("/project-team/workspace");
	},

	async getPermissions(projectId?: number | null) {
		return apiClient.get<{
			success: boolean;
			data: {
				creatorRole: string | null;
				isElevated: boolean;
				canCreate: boolean;
				assignableRoles: string[];
				canManage: boolean;
				canContribute: boolean;
				isViewer: boolean;
			};
		}>("/project-team/permissions", {
			params: projectId ? { projectId } : undefined,
		});
	},

	async getProjectResources(projectId: number) {
		return apiClient.get<{ success: boolean; data: ProjectTeamResources }>(
			`/project-team/projects/${projectId}/resources`,
		);
	},

	async createTeamMember(data: {
		firstName: string;
		lastName: string;
		email: string;
		phone?: string;
		password?: string;
		position?: string;
		departmentId?: number;
		projectId?: number;
		projectRole?: string;
		status?: "active" | "inactive" | "pending";
	}) {
		try {
			const response = await apiClient.post<{
				success: boolean;
				data: {
					staff: any;
					assignment?: any;
					projectRole?: string;
					existingUser?: boolean;
					temporaryPassword?: string | null;
					passwordWasGenerated?: boolean;
					loginUrl?: string;
					emailSent?: boolean;
				};
				message: string;
			}>("/project-team/members", data);
			return response;
		} catch (error: any) {
			const message = error.response?.data?.message || error.message || "Failed to create project team user";
			throw new Error(message);
		}
	},

	async assignMembers(projectId: number, members: Array<{ staffId: number; projectRole?: string }>) {
		try {
			const response = await apiClient.post<{
				success: boolean;
				data: {
					assignments: any[];
					teamSize: number;
				};
				message: string;
			}>(`/project-team/projects/${projectId}/assign-members`, { members });
			return response;
		} catch (error: any) {
			const message = error.response?.data?.message || error.message || "Failed to assign project team members";
			throw new Error(message);
		}
	},

	async updateResourceMember(
		projectId: number,
		data: {
			staffId: number;
			assignmentId?: number | null;
			firstName: string;
			lastName: string;
			email: string;
			phone?: string;
			position?: string;
			projectRole?: string;
			assignmentStatus?: string;
		},
	) {
		try {
			const response = await apiClient.put<{
				success: boolean;
				message: string;
				data: {
					member: ProjectTeamResourceMember | null;
					portal?: string;
					projectRole?: string;
				};
			}>(`/project-team/projects/${projectId}/members`, data);
			return response;
		} catch (error: any) {
			const message = error.response?.data?.message || error.message || "Failed to update project team member";
			throw new Error(message);
		}
	},
};

export default projectTeamService;
