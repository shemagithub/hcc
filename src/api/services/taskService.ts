import apiClientInstance from "../apiClient";

export interface Task {
	id: string;
	dbId?: number;
	projectId?: number | null;
	projectName?: string | null;
	projectCode?: string | null;
	title: string;
	description?: string | null;
	assigneeId?: number | null;
	assigneeIds?: number[];
	assigneeFirstName?: string | null;
	assigneeLastName?: string | null;
	assigneeName?: string | null;
	assigneeNames?: string[];
	status: "pending" | "in_progress" | "completed" | "overdue" | "cancelled";
	priority: "low" | "medium" | "high" | "urgent";
	startDate?: string | null;
	dueDate: string;
	progress: number;
	estimatedHours?: number | null;
	actualHours?: number | null;
	dependencies?: string[] | null;
	tags?: string[] | null;
	attachmentData?: string | null;
	attachmentName?: string | null;
	attachmentType?: string | null;
	attachmentSize?: string | null;
	approvalStatus?: "not_required" | "pending_approval" | "approved" | "rejected";
	approvalStage?: "none" | "pending_team_lead" | "pending_project_manager" | "pending_superadmin" | "approved";
	approvedBy?: number | null;
	approvalNotes?: string | null;
	submittedAt?: string | null;
	submittedBy?: number | null;
	submitterRole?: string | null;
	teamLeadApprovedBy?: number | null;
	teamLeadApprovedAt?: string | null;
	pmApprovedBy?: number | null;
	pmApprovedAt?: string | null;
	superadminApprovedBy?: number | null;
	superadminApprovedAt?: string | null;
	createdAt?: string;
	updatedAt?: string;
}

export interface CreateTaskRequest {
	taskId?: string;
	projectId?: number;
	title: string;
	description?: string;
	assigneeId?: number;
	assigneeIds?: number[];
	assigneeName?: string;
	assigneeNames?: string[];
	status?: "pending" | "in_progress" | "completed" | "overdue" | "cancelled";
	priority?: "low" | "medium" | "high" | "urgent";
	startDate?: string;
	dueDate: string;
	progress?: number;
	estimatedHours?: number;
	actualHours?: number;
	dependencies?: string[];
	tags?: string[];
	attachmentData?: string | null;
	attachmentName?: string | null;
	attachmentType?: string | null;
	attachmentSize?: string | null;
}

export interface UpdateTaskRequest {
	projectId?: number;
	title?: string;
	description?: string;
	assigneeId?: number;
	assigneeIds?: number[];
	assigneeName?: string;
	assigneeNames?: string[];
	status?: "pending" | "in_progress" | "completed" | "overdue" | "cancelled";
	priority?: "low" | "medium" | "high" | "urgent";
	startDate?: string;
	dueDate?: string;
	progress?: number;
	estimatedHours?: number;
	actualHours?: number;
	dependencies?: string[];
	tags?: string[];
	attachmentData?: string | null;
	attachmentName?: string | null;
	attachmentType?: string | null;
	attachmentSize?: string | null;
	submitForApproval?: boolean;
	approvalNotes?: string | null;
}

export interface TaskQueryParams {
	search?: string;
	projectId?: number;
	assigneeId?: number;
	status?: string;
	priority?: string;
	overdue?: boolean;
	page?: number;
	limit?: number;
}

export interface TaskListResponse {
	success: boolean;
	data: Task[];
	pagination: {
		page: number;
		limit: number;
		total: number;
	};
	stats: {
		total: number;
		pending: number;
		inProgress: number;
		completed: number;
		overdue: number;
		cancelled: number;
	};
}

export interface TaskResponse {
	success: boolean;
	data: Task;
	message?: string;
}

const createTask = async (data: CreateTaskRequest): Promise<TaskResponse> => {
	try {
		const response = await apiClientInstance.post<TaskResponse>("/tasks", data);
		// apiClientInstance already returns response.data
		return response;
	} catch (error: any) {
		console.error("Error creating task:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 400) {
			throw new Error(error.response.data?.message || "Invalid data provided. Please check your input.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to create task. Please try again.");
		}
	}
};

const getTasks = async (params?: TaskQueryParams): Promise<TaskListResponse> => {
	try {
		const response = await apiClientInstance.get<TaskListResponse>("/tasks", { params });
		// apiClientInstance already returns response.data
		return response;
	} catch (error: any) {
		console.error("Error fetching tasks:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to fetch tasks. Please try again.");
		}
	}
};

const getTaskById = async (id: string | number): Promise<TaskResponse> => {
	try {
		const response = await apiClientInstance.get<TaskResponse>(`/tasks/${id}`);
		// apiClientInstance already returns response.data
		return response;
	} catch (error: any) {
		console.error("Error fetching task:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 404) {
			throw new Error("Task not found.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to fetch task. Please try again.");
		}
	}
};

const updateTask = async (id: string | number, data: UpdateTaskRequest): Promise<TaskResponse> => {
	try {
		console.log("Updating task with ID:", id, "Data:", data);
		const response = await apiClientInstance.put<TaskResponse>(`/tasks/${id}`, data);
		// apiClientInstance already returns response.data
		console.log("Task update response:", response);
		return response;
	} catch (error: any) {
		console.error("Error updating task:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 404) {
			throw new Error("Task not found.");
		} else if (error.response?.status === 400) {
			throw new Error(error.response.data?.message || "Invalid data provided. Please check your input.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to update task. Please try again.");
		}
	}
};

const deleteTask = async (id: string | number): Promise<{ success: boolean; message: string }> => {
	try {
		const response = await apiClientInstance.delete<{ success: boolean; message: string }>(`/tasks/${id}`);
		// apiClientInstance already returns response.data
		return response;
	} catch (error: any) {
		console.error("Error deleting task:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 404) {
			throw new Error("Task not found.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to delete task. Please try again.");
		}
	}
};

const reviewTask = async (
	id: string | number,
	data: { action: "approve" | "reject"; notes?: string },
): Promise<TaskResponse> => {
	try {
		const response = await apiClientInstance.post<TaskResponse>(`/tasks/${id}/review`, data);
		return response;
	} catch (error: any) {
		console.error("Error reviewing task:", error);
		throw new Error(error.response?.data?.message || "Failed to review task. Please try again.");
	}
};

const getTaskStats = async (projectId?: number): Promise<{ success: boolean; data: TaskListResponse["stats"] }> => {
	try {
		const response = await apiClientInstance.get<{ success: boolean; data: TaskListResponse["stats"] }>(
			"/tasks/stats",
			{
				params: projectId ? { projectId } : undefined,
			},
		);
		// apiClientInstance already returns response.data
		return response;
	} catch (error: any) {
		console.error("Error fetching task stats:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to fetch task statistics. Please try again.");
		}
	}
};

const taskService = {
	createTask,
	getTasks,
	getTaskById,
	updateTask,
	reviewTask,
	deleteTask,
	getTaskStats,
};

export default taskService;
