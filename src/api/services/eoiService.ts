import apiClientInstance from "../apiClient";

import type { EOIGoDecision } from "@/constants/eoi-options";

export interface EOI {
	id: string;
	dbId?: number;
	opportunityId?: number | null;
	title: string;
	organization: string;
	submissionDate: string;
	deadline: string;
	status: "draft" | "submitted" | "under_review" | "shortlisted" | "rejected" | "accepted";
	goDecision?: EOIGoDecision;
	value: number;
	assignedTo?: string;
	description: string;
	requirements: string[];
	attachedDocument?: string | null;
	attachedDocumentName?: string | null;
	hasAttachedDocument?: boolean;
	createdAt?: string;
	updatedAt?: string;
}

export interface CreateEOIRequest {
	title: string;
	organization: string;
	submissionDate: string;
	deadline: string;
	status?: "draft" | "submitted" | "under_review" | "shortlisted" | "rejected" | "accepted";
	goDecision?: EOIGoDecision;
	value?: number;
	assignedTo?: string;
	description: string;
	requirements?: string[];
}

export interface UpdateEOIRequest {
	title?: string;
	organization?: string;
	submissionDate?: string;
	deadline?: string;
	status?: "draft" | "submitted" | "under_review" | "shortlisted" | "rejected" | "accepted";
	goDecision?: EOIGoDecision;
	value?: number;
	assignedTo?: string;
	description?: string;
	requirements?: string[];
	attachedDocument?: string | null;
	attachedDocumentName?: string | null;
}

export interface EOIQueryParams {
	status?: string;
	search?: string;
	page?: number;
	limit?: number;
}

export interface EOIListResponse {
	success: boolean;
	data: EOI[];
	pagination: {
		page: number;
		limit: number;
		total: number;
	};
	stats: {
		total: number;
		active: number;
		totalValue: number;
		successful: number;
		successRate: number;
		upcomingDeadlines: number;
	};
}

export interface EOIResponse {
	success: boolean;
	data: EOI & {
		proposalOpportunityId?: number | null;
		proposalCreated?: boolean;
	};
	message?: string;
}

const createEOI = async (data: CreateEOIRequest): Promise<EOIResponse> => {
	try {
		const response = await apiClientInstance.post<EOIResponse>("/eois", data);
		return response;
	} catch (error: any) {
		console.error("Error creating EOI:", error);
		throw new Error(error.response?.data?.message || error.message || "Failed to create EOI. Please try again.");
	}
};

const getEOIs = async (params?: EOIQueryParams): Promise<EOIListResponse> => {
	try {
		const response = await apiClientInstance.get<EOIListResponse>("/eois", { params });
		return response;
	} catch (error: any) {
		console.error("Error fetching EOIs:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch EOIs. Please try again.");
	}
};

const getEOIById = async (id: string | number): Promise<EOIResponse> => {
	try {
		const response = await apiClientInstance.get<EOIResponse>(`/eois/${id}`);
		return response;
	} catch (error: any) {
		console.error("Error fetching EOI:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch EOI. Please try again.");
	}
};

const updateEOI = async (id: string | number, data: UpdateEOIRequest): Promise<EOIResponse> => {
	try {
		const response = await apiClientInstance.put<EOIResponse>(`/eois/${id}`, data);
		return response;
	} catch (error: any) {
		console.error("Error updating EOI:", error);
		throw new Error(error.response?.data?.message || "Failed to update EOI. Please try again.");
	}
};

const deleteEOI = async (id: string | number): Promise<{ success: boolean; message: string }> => {
	try {
		const response = await apiClientInstance.delete(`/eois/${id}`);
		return response || { success: true, message: "EOI deleted successfully" };
	} catch (error: any) {
		console.error("Error deleting EOI:", error);
		throw new Error(error.response?.data?.message || "Failed to delete EOI. Please try again.");
	}
};

const eoiService = {
	createEOI,
	getEOIs,
	getEOIById,
	updateEOI,
	deleteEOI,
};

export default eoiService;
