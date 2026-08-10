import apiClient from "../apiClient";

export interface Opportunity {
	id: string;
	dbId?: number;
	department: string;
	country: string;
	name: string;
	legalEntity: string;
	client: string;
	contact: string;
	description: string;
	feedbackDeadline?: string | null;
	operationDate?: string | null;
	winProbability: number;
	winProbabilityDocument?: string | null;
	bidCurrency: string;
	fundAgency?: string | null;
	urgency: "not_urgent" | "urgent" | "very_urgent" | "past_due";
	supportingDocument?: string | null;
	comment?: string | null;
	year: string;
	status: "open" | "qualified" | "proposal" | "won" | "lost";
	decision: "submitted" | "under_preparation" | "internal_review" | "overdue" | "failed";
	value: number;
	expectedCloseDate?: string | null;
	assignedTo?: string | null;
	linkedEoiId?: string | null;
	linkedEoiDbId?: number | null;
	linkedEoiGoDecision?: "pending" | "go" | "not_go" | null;
	hasProposal?: boolean;
	createdDate?: string | null;
	createdAt?: string;
	updatedAt?: string;
}

export interface CreateOpportunityRequest {
	opportunityId?: string;
	department: string;
	country: string;
	name: string;
	legalEntity: string;
	client: string;
	contact: string;
	description: string;
	feedbackDeadline?: string;
	operationDate?: string;
	winProbability?: number;
	winProbabilityDocument?: string;
	bidCurrency: string;
	fundAgency?: string;
	urgency?: "not_urgent" | "urgent" | "very_urgent" | "past_due";
	supportingDocument?: string;
	comment?: string;
	year: string;
	status?: "open" | "qualified" | "proposal" | "won" | "lost";
	decision?: "submitted" | "under_preparation" | "internal_review" | "overdue" | "failed";
	value?: number;
	expectedCloseDate?: string;
	assignedTo?: string;
}

export interface UpdateOpportunityRequest {
	department?: string;
	country?: string;
	name?: string;
	legalEntity?: string;
	client?: string;
	contact?: string;
	description?: string;
	feedbackDeadline?: string;
	operationDate?: string;
	winProbability?: number;
	winProbabilityDocument?: string;
	bidCurrency?: string;
	fundAgency?: string;
	urgency?: "not_urgent" | "urgent" | "very_urgent" | "past_due";
	supportingDocument?: string;
	comment?: string;
	year?: string;
	status?: "open" | "qualified" | "proposal" | "won" | "lost";
	decision?: "submitted" | "under_preparation" | "internal_review" | "overdue" | "failed";
	value?: number;
	expectedCloseDate?: string;
	assignedTo?: string;
}

export interface OpportunityQueryParams {
	search?: string;
	status?: string;
	department?: string;
	year?: string;
	urgency?: string;
	decision?: string;
	page?: number;
	limit?: number;
	includeAll?: boolean;
	forDiscussion?: boolean;
	pipelineStage?: "active" | "proposals";
}

export interface OpportunityListResponse {
	success: boolean;
	data: Opportunity[];
	pagination: {
		page: number;
		limit: number;
		total: number;
	};
	stats: {
		total: number;
		totalValue: number;
		weightedValue: number;
		open: number;
		qualified: number;
		proposal: number;
		won: number;
		lost: number;
	};
}

export interface OpportunityResponse {
	success: boolean;
	data: Opportunity;
	message?: string;
}

export interface OpportunityStatsResponse {
	success: boolean;
	data: {
		total: number;
		totalValue: number;
		weightedValue: number;
		open: number;
		qualified: number;
		proposal: number;
		won: number;
		lost: number;
	};
}

// Opportunity API service functions
const createOpportunity = async (data: CreateOpportunityRequest): Promise<OpportunityResponse> => {
	try {
		const response = await apiClient.post<OpportunityResponse>("/opportunities", data);
		// apiClient returns response.data directly
		return response;
	} catch (error: any) {
		console.error("Error creating opportunity:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 400) {
			throw new Error(error.response.data?.message || "Invalid data provided. Please check your input.");
		} else if (error.response?.status === 500) {
			const errorMsg =
				error.response?.data?.error ||
				error.response?.data?.message ||
				"Server error occurred. Please check the console for details.";
			throw new Error(errorMsg);
		} else {
			throw new Error(error.response?.data?.message || "Failed to create opportunity. Please try again.");
		}
	}
};

const getOpportunities = async (params?: OpportunityQueryParams): Promise<OpportunityListResponse> => {
	try {
		return await apiClient.get<OpportunityListResponse>("/opportunities", { params });
	} catch (error: any) {
		console.error("Error fetching opportunities:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to fetch opportunities. Please try again.");
		}
	}
};

const getOpportunityById = async (id: string | number): Promise<OpportunityResponse> => {
	try {
		return await apiClient.get<OpportunityResponse>(`/opportunities/${id}`);
	} catch (error: any) {
		console.error("Error fetching opportunity:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 404) {
			throw new Error("Opportunity not found.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to fetch opportunity. Please try again.");
		}
	}
};

const updateOpportunity = async (id: string | number, data: UpdateOpportunityRequest): Promise<OpportunityResponse> => {
	try {
		const response = await apiClient.put<OpportunityResponse>(`/opportunities/${id}`, data);
		// apiClient (apiClientInstance) already returns response.data directly
		return response;
	} catch (error: any) {
		console.error("Error updating opportunity:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 404) {
			throw new Error("Opportunity not found.");
		} else if (error.response?.status === 400) {
			throw new Error(error.response.data?.message || "Invalid data provided. Please check your input.");
		} else if (error.response?.status === 500) {
			const errorMsg =
				error.response?.data?.error ||
				error.response?.data?.message ||
				"Server error occurred. Please check the console for details.";
			throw new Error(errorMsg);
		} else {
			throw new Error(error.response?.data?.message || "Failed to update opportunity. Please try again.");
		}
	}
};

const deleteOpportunity = async (id: string | number): Promise<{ success: boolean; message: string }> => {
	try {
		return await apiClient.delete<{ success: boolean; message: string }>(`/opportunities/${id}`);
	} catch (error: any) {
		console.error("Error deleting opportunity:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 404) {
			throw new Error("Opportunity not found.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to delete opportunity. Please try again.");
		}
	}
};

const getOpportunityStats = async (): Promise<OpportunityStatsResponse> => {
	try {
		return await apiClient.get<OpportunityStatsResponse>("/opportunities/stats");
	} catch (error: any) {
		console.error("Error fetching opportunity stats:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to fetch opportunity statistics. Please try again.");
		}
	}
};

export interface OpportunityPipelineResponse {
	success: boolean;
	message?: string;
	data: {
		opportunity: Opportunity;
		created: boolean;
	};
}

export interface OpportunityEOIPipelineResponse extends OpportunityPipelineResponse {
	data: OpportunityPipelineResponse["data"] & {
		eoi: {
			id: string;
			dbId?: number;
		};
	};
}

export interface OpportunityProposalPipelineResponse extends OpportunityPipelineResponse {
	data: OpportunityPipelineResponse["data"] & {
		proposal: Record<string, unknown>;
	};
}

const ensureOpportunityEOI = async (id: string | number): Promise<OpportunityEOIPipelineResponse> => {
	try {
		const response = await apiClient.post<OpportunityEOIPipelineResponse>(`/opportunities/${id}/eoi`);
		return response;
	} catch (error: any) {
		console.error("Error ensuring opportunity EOI:", error);
		throw new Error(error.response?.data?.message || "Failed to create expression of interest from opportunity.");
	}
};

const ensureOpportunityProposal = async (id: string | number): Promise<OpportunityProposalPipelineResponse> => {
	try {
		const response = await apiClient.post<OpportunityProposalPipelineResponse>(`/opportunities/${id}/proposal/ensure`);
		return response;
	} catch (error: any) {
		console.error("Error ensuring opportunity proposal:", error);
		throw new Error(error.response?.data?.message || "Failed to create proposal from opportunity.");
	}
};

const opportunityService = {
	createOpportunity,
	getOpportunities,
	getOpportunityById,
	updateOpportunity,
	deleteOpportunity,
	getOpportunityStats,
	ensureOpportunityEOI,
	ensureOpportunityProposal,
};

export default opportunityService;
