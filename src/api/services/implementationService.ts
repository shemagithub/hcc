import apiClientInstance from "../apiClient";

export interface Implementation {
	id: string;
	dbId?: number;
	projectId?: number;
	projectName?: string;
	projectDepartment?: string;
	title: string;
	client: string;
	description?: string;
	startDate: string;
	endDate: string;
	status: "planning" | "in_progress" | "testing" | "deployment" | "completed" | "on_hold";
	progress: number;
	budget: number;
	spent: number;
	assignedTo?: string;
	teamSize: number;
	priority: "low" | "medium" | "high" | "critical";
	createdBy?: number;
	createdAt?: string;
	updatedAt?: string;
}

export interface CreateImplementationRequest {
	projectId?: number;
	title: string;
	client: string;
	description?: string;
	startDate: string;
	endDate: string;
	status?: "planning" | "in_progress" | "testing" | "deployment" | "completed" | "on_hold";
	progress?: number;
	budget?: number;
	spent?: number;
	assignedTo?: string;
	teamSize?: number;
	priority?: "low" | "medium" | "high" | "critical";
	team?: Array<{ staffId: number; role: string }>;
}

export interface ImplementationQueryParams {
	status?: string;
	priority?: string;
	client?: string;
	projectId?: number;
	department?: string;
	departmentId?: number;
	includeAll?: boolean;
	page?: number;
	limit?: number;
}

export interface ImplementationListResponse {
	success: boolean;
	data: Implementation[];
	pagination: {
		page: number;
		limit: number;
		total: number;
	};
	stats?: {
		total: number;
		active: number;
		completed: number;
		total_budget: number;
		total_spent: number;
		avg_progress: number;
	};
}

export interface ImplementationResponse {
	success: boolean;
	data: Implementation;
	message?: string;
}

const createImplementation = async (data: CreateImplementationRequest): Promise<ImplementationResponse> => {
	try {
		const response = await apiClientInstance.post<ImplementationResponse>("/implementations", data);
		return response;
	} catch (error: any) {
		console.error("Error creating implementation:", error);
		throw new Error(
			error.response?.data?.message || error.message || "Failed to create implementation. Please try again.",
		);
	}
};

const getImplementations = async (params?: ImplementationQueryParams): Promise<ImplementationListResponse> => {
	try {
		console.log("Implementation service - calling API with params:", params);
		const response = await apiClientInstance.get<ImplementationListResponse>("/implementations", { params });
		console.log("Implementation service - raw response:", response);
		console.log("Implementation service - response type:", typeof response);
		console.log("Implementation service - is array:", Array.isArray(response));
		console.log(
			"Implementation service - has success:",
			response && typeof response === "object" && "success" in response,
		);
		console.log("Implementation service - has data:", response && typeof response === "object" && "data" in response);

		// apiClientInstance.get returns response.data which is the backend response
		// Backend returns: { success: true, data: [...], pagination: {...}, stats: {...} }
		// The response should already be the backend response object
		if (response && typeof response === "object") {
			if ("success" in response && "data" in response) {
				// Standard backend response format
				console.log("Implementation service - returning standard format");
				return response as ImplementationListResponse;
			} else if (Array.isArray(response)) {
				// Response is directly an array (unlikely but handle it)
				console.log("Implementation service - response is array, wrapping");
				return {
					success: true,
					data: response,
					pagination: { page: 1, limit: response.length, total: response.length },
				};
			}
		}

		console.log("Implementation service - returning response as-is");
		return response as ImplementationListResponse;
	} catch (error: any) {
		console.error("Implementation service error:", error);
		console.error("Error details:", {
			message: error.message,
			response: error.response?.data,
			status: error.response?.status,
			code: error.code,
		});
		throw new Error(
			error.response?.data?.message || error.message || "Failed to fetch implementations. Please try again.",
		);
	}
};

const getImplementationById = async (id: string | number): Promise<ImplementationResponse> => {
	try {
		const response = await apiClientInstance.get<ImplementationResponse>(`/implementations/${id}`);
		return response;
	} catch (error: any) {
		console.error("Error fetching implementation:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch implementation. Please try again.");
	}
};

const updateImplementation = async (
	id: string | number,
	data: Partial<CreateImplementationRequest>,
): Promise<ImplementationResponse> => {
	try {
		const response = await apiClientInstance.put<ImplementationResponse>(`/implementations/${id}`, data);
		return response;
	} catch (error: any) {
		console.error("Error updating implementation:", error);
		throw new Error(error.response?.data?.message || "Failed to update implementation. Please try again.");
	}
};

const deleteImplementation = async (id: string | number): Promise<{ success: boolean; message?: string }> => {
	try {
		const response = await apiClientInstance.delete(`/implementations/${id}`);
		return response || { success: true };
	} catch (error: any) {
		console.error("Error deleting implementation:", error);
		throw new Error(error.response?.data?.message || "Failed to delete implementation. Please try again.");
	}
};

const startWorkflowForProject = async (
	projectId: number,
): Promise<{ success: boolean; message?: string; data?: unknown }> => {
	try {
		const response = await apiClientInstance.post(`/implementations/by-project/${projectId}/start-workflow`);
		return response;
	} catch (error: any) {
		console.error("Error starting implementation workflow:", error);
		throw new Error(error.response?.data?.message || "Failed to initialize implementation workflow");
	}
};

const implementationService = {
	createImplementation,
	getImplementations,
	getImplementationById,
	updateImplementation,
	deleteImplementation,
	startWorkflowForProject,
};

export default implementationService;
