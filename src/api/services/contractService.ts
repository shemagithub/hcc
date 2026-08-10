import apiClient from "@/api/apiClient";
import type { ContractPermissions } from "@/utils/contract-approval";

export interface Contract {
	id?: number;
	contractId?: string;
	projectId?: number;
	implementationId?: number;
	projectName?: string | null;
	opportunityId?: number;
	proposalId?: number;
	clientName: string;
	title: string;
	totalValue: number;
	currency: string;
	startDate: string;
	endDate: string;
	paymentTerms?: string;
	status: "draft" | "active" | "expired" | "terminated";
	renewalStatus: "none" | "upcoming" | "renewed" | "cancelled";
	approvalStatus?: "draft" | "in_review" | "approved" | "rejected";
	currentApprovalStep?: "none" | "project_manager" | "finance" | "director" | "completed";
	currentStepLabel?: string;
	projectManagerStatus?: "draft" | "submitted" | "approved" | "rejected";
	financeStatus?: "draft" | "submitted" | "approved" | "rejected";
	directorStatus?: "draft" | "submitted" | "approved" | "rejected";
	submittedBy?: number;
	submittedByName?: string;
	submittedAt?: string;
	projectManagerByName?: string;
	projectManagerAt?: string;
	financeByName?: string;
	financeAt?: string;
	directorByName?: string;
	directorAt?: string;
	rejectionReason?: string | null;
	rejectedByName?: string | null;
	rejectedAt?: string | null;
	permissions?: ContractPermissions;
	contractDocument?: string | null;
	contractDocumentName?: string | null;
	supportingDocument?: string | null;
	supportingDocumentName?: string | null;
	technicalAttachment?: string | null;
	technicalAttachmentName?: string | null;
	financialAttachment?: string | null;
	financialAttachmentName?: string | null;
	hasContractDocument?: boolean;
	hasSupportingDocument?: boolean;
	hasTechnicalAttachment?: boolean;
	hasFinancialAttachment?: boolean;
	createdBy?: number;
	createdByName?: string;
	createdAt?: string;
	updatedAt?: string;
}

export interface ContractApprovalsResponse {
	success: boolean;
	data: Contract[];
	stats: {
		total: number;
		pending: number;
		approved: number;
		rejected: number;
		awaitingMyAction: number;
	};
}

export interface ContractListResponse {
	success: boolean;
	data: Contract[];
	meta?: { count: number };
	message?: string;
}

export interface SingleContractResponse {
	success: boolean;
	data: Contract;
	message?: string;
}

export interface ContractQueryParams {
	status?: string;
	renewalStatus?: string;
	projectId?: number;
	opportunityId?: number;
	approvalStatus?: string;
	expiringBefore?: string;
}

export type UpsertContractRequest = Partial<
	Omit<
		Contract,
		"id" | "contractId" | "createdAt" | "updatedAt" | "createdBy" | "createdByName" | "permissions" | "currentStepLabel"
	>
>;

const getContracts = async (params?: ContractQueryParams): Promise<Contract[]> => {
	const response = await apiClient.get<ContractListResponse>("/contracts", { params });
	if (response.success && Array.isArray(response.data)) return response.data;
	throw new Error(response.message || "Failed to fetch contracts");
};

const getContractApprovals = async (params?: { status?: string }): Promise<ContractApprovalsResponse> => {
	const response = await apiClient.get<ContractApprovalsResponse>("/contracts/approvals", { params });
	if (response.success) return response;
	throw new Error("Failed to fetch contract approvals");
};

const getContractById = async (id: string | number): Promise<Contract> => {
	const response = await apiClient.get<SingleContractResponse>(`/contracts/${id}`);
	if (response.success && response.data) return response.data;
	throw new Error(response.message || "Failed to fetch contract");
};

const getContractByOpportunityId = async (opportunityId: string | number): Promise<Contract> => {
	const response = await apiClient.get<SingleContractResponse>(`/contracts/by-opportunity/${opportunityId}`);
	if (response.success && response.data) return response.data;
	throw new Error(response.message || "Failed to fetch contract for opportunity");
};

const createContract = async (data: UpsertContractRequest): Promise<Contract> => {
	const response = await apiClient.post<SingleContractResponse>("/contracts", data);
	if (response.success && response.data) return response.data;
	throw new Error(response.message || "Failed to create contract");
};

const updateContract = async (id: string | number, data: UpsertContractRequest): Promise<Contract> => {
	const response = await apiClient.put<SingleContractResponse>(`/contracts/${id}`, data);
	if (response.success && response.data) return response.data;
	throw new Error(response.message || "Failed to update contract");
};

const submitContractForApproval = async (id: string | number): Promise<Contract> => {
	const response = await apiClient.post<SingleContractResponse>(`/contracts/${id}/submit`);
	if (response.success && response.data) return response.data;
	throw new Error(response.message || "Failed to submit contract for approval");
};

const approveContractStep = async (id: string | number): Promise<Contract> => {
	const response = await apiClient.post<SingleContractResponse>(`/contracts/${id}/approve`);
	if (response.success && response.data) return response.data;
	throw new Error(response.message || "Failed to approve contract");
};

const approveAllContractSteps = async (id: string | number): Promise<Contract> => {
	const response = await apiClient.post<SingleContractResponse>(`/contracts/${id}/approve-all`);
	if (response.success && response.data) return response.data;
	throw new Error(response.message || "Failed to approve all contract steps");
};

const rejectContractStep = async (id: string | number, reason: string): Promise<Contract> => {
	const response = await apiClient.post<SingleContractResponse>(`/contracts/${id}/reject`, { reason });
	if (response.success && response.data) return response.data;
	throw new Error(response.message || "Failed to reject contract");
};

const deleteContract = async (id: string | number): Promise<void> => {
	const response = await apiClient.delete<{ success: boolean; message?: string }>(`/contracts/${id}`);
	if (!response.success) throw new Error(response.message || "Failed to delete contract");
};

const contractService = {
	getContracts,
	getContractApprovals,
	getContractById,
	getContractByOpportunityId,
	createContract,
	updateContract,
	submitContractForApproval,
	approveContractStep,
	approveAllContractSteps,
	rejectContractStep,
	deleteContract,
};

export default contractService;
