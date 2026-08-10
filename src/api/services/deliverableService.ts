import apiClientInstance from "../apiClient";

export interface Deliverable {
	id?: string;
	dbId?: number;
	projectId?: number | null;
	projectName?: string;
	projectCode?: string;
	type: string;
	category?: "Report" | "Drawing" | "Document" | "Specification" | "Other";
	title: string;
	description?: string | null;
	submittedBy?: number | null;
	submittedByName?: string | null;
	submissionDate: string;
	status?: "draft" | "pending_review" | "under_review" | "approved" | "rejected" | "revision_requested";
	filePath?: string | null;
	fileData?: string | null;
	fileName?: string | null;
	fileType?: string | null;
	fileSize?: string | null;
	version?: string;
	reviewedBy?: number | null;
	reviewedByName?: string | null;
	reviewDate?: string | null;
	reviewComments?: string | null;
	approvalDate?: string | null;
	priority?: "low" | "medium" | "high" | "urgent";
	createdAt?: string;
	updatedAt?: string;
}

export interface CreateDeliverableRequest {
	deliverableId?: string;
	projectId?: number | null;
	type: string;
	category?: "Report" | "Drawing" | "Document" | "Specification" | "Other";
	title: string;
	description?: string | null;
	submissionDate: string;
	status?: "draft" | "pending_review" | "under_review" | "approved" | "rejected" | "revision_requested";
	filePath?: string | null;
	fileData?: string | null;
	fileName?: string | null;
	fileType?: string | null;
	fileSize?: string | null;
	version?: string;
	priority?: "low" | "medium" | "high" | "urgent";
}

export interface UpdateDeliverableRequest {
	projectId?: number | null;
	type?: string;
	category?: "Report" | "Drawing" | "Document" | "Specification" | "Other";
	title?: string;
	description?: string | null;
	status?: "draft" | "pending_review" | "under_review" | "approved" | "rejected" | "revision_requested";
	filePath?: string | null;
	fileData?: string | null;
	fileName?: string | null;
	fileType?: string | null;
	fileSize?: string | null;
	version?: string;
	reviewedBy?: number | null;
	reviewedByName?: string | null;
	reviewDate?: string | null;
	reviewComments?: string | null;
	approvalDate?: string | null;
	priority?: "low" | "medium" | "high" | "urgent";
}

export interface DeliverableQueryParams {
	search?: string;
	projectId?: number;
	category?: string;
	status?: string;
	startDate?: string;
	endDate?: string;
	departmentId?: number;
	departmentName?: string;
	page?: number;
	limit?: number;
}

export interface DeliverableListResponse {
	success: boolean;
	data: Deliverable[];
	pagination: {
		page: number;
		limit: number;
		total: number;
	};
	stats: {
		total: number;
		pending: number;
		approved: number;
		rejected: number;
		underReview: number;
	};
}

export interface DeliverableResponse {
	success: boolean;
	data: Deliverable;
	message?: string;
}

const createDeliverable = async (data: CreateDeliverableRequest): Promise<DeliverableResponse> => {
	try {
		const response = await apiClientInstance.post<DeliverableResponse>("/deliverables", data);
		return response;
	} catch (error: any) {
		console.error("Error creating deliverable:", error);
		throw new Error(error.response?.data?.message || "Failed to create deliverable");
	}
};

const getDeliverables = async (params?: DeliverableQueryParams): Promise<DeliverableListResponse> => {
	try {
		const response = await apiClientInstance.get<DeliverableListResponse>("/deliverables", { params });
		return response;
	} catch (error: any) {
		console.error("Error fetching deliverables:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch deliverables");
	}
};

const getDeliverableById = async (id: string | number): Promise<DeliverableResponse> => {
	try {
		const response = await apiClientInstance.get<DeliverableResponse>(`/deliverables/${id}`);
		return response;
	} catch (error: any) {
		console.error("Error fetching deliverable:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch deliverable");
	}
};

const updateDeliverable = async (id: string | number, data: UpdateDeliverableRequest): Promise<DeliverableResponse> => {
	try {
		const response = await apiClientInstance.put<DeliverableResponse>(`/deliverables/${id}`, data);
		return response;
	} catch (error: any) {
		console.error("Error updating deliverable:", error);
		throw new Error(error.response?.data?.message || "Failed to update deliverable");
	}
};

const deleteDeliverable = async (id: string | number): Promise<{ success: boolean; message: string }> => {
	try {
		const response = await apiClientInstance.delete<{ success: boolean; message: string }>(`/deliverables/${id}`);
		return response;
	} catch (error: any) {
		console.error("Error deleting deliverable:", error);
		throw new Error(error.response?.data?.message || "Failed to delete deliverable");
	}
};

const getDeliverableStats = async (
	projectId?: number,
): Promise<{ success: boolean; data: DeliverableListResponse["stats"] }> => {
	try {
		const response = await apiClientInstance.get<{ success: boolean; data: DeliverableListResponse["stats"] }>(
			"/deliverables/stats",
			{
				params: projectId ? { projectId } : undefined,
			},
		);
		return response;
	} catch (error: any) {
		console.error("Error fetching deliverable stats:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch deliverable statistics");
	}
};

const deliverableService = {
	createDeliverable,
	getDeliverables,
	getDeliverableById,
	updateDeliverable,
	deleteDeliverable,
	getDeliverableStats,
};

export default deliverableService;
