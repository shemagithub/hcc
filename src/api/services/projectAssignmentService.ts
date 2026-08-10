import apiClient from "../apiClient";

export interface ProjectAssignment {
	id: string;
	dbId?: number;
	projectId: number;
	projectName?: string;
	staffId: number;
	staffName?: string;
	staffEmail?: string;
	staffPosition?: string;
	departmentName?: string;
	role?: string;
	allocationPercentage?: number;
	startDate?: string;
	endDate?: string;
	status?: string;
}

export interface ProjectAssignmentQueryParams {
	projectId?: number;
	staffId?: number;
	status?: string;
	search?: string;
	limit?: number;
}

const projectAssignmentService = {
	async getProjectAssignments(params?: ProjectAssignmentQueryParams) {
		const response = await apiClient.get<{ success: boolean; data: ProjectAssignment[] }>("/project-assignments", {
			params,
		});
		return response.data;
	},

	async createProjectAssignment(data: {
		projectId: number;
		staffId: number;
		role?: string;
		startDate: string;
		endDate?: string;
		status?: string;
	}) {
		const response = await apiClient.post<{ success: boolean; data: ProjectAssignment; message: string }>(
			"/project-assignments",
			data,
		);
		return response.data;
	},

	async updateProjectAssignment(id: number, data: Partial<ProjectAssignment>) {
		const response = await apiClient.put<{ success: boolean; data: ProjectAssignment; message: string }>(
			`/project-assignments/${id}`,
			data,
		);
		return response.data;
	},

	async deleteProjectAssignment(id: number) {
		const response = await apiClient.delete<{ success: boolean; message: string }>(`/project-assignments/${id}`);
		return response.data;
	},
};

export default projectAssignmentService;
