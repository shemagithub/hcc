import apiClient from "../apiClient";
import type { Opportunity } from "./opportunityService";
import { normalizeProposalDecision } from "@/utils/opportunity-proposal";

export type ProposalStatus = "draft" | "submitted" | "approved";
export type ProposalDecision = "pending" | "under_review" | "won" | "rejected" | "cancelled";

export interface OpportunityProposal {
	id?: number;
	opportunityId: number;
	technicalProposal: string;
	financialProposal: string;
	technicalStatus: ProposalStatus;
	financialStatus: ProposalStatus;
	decision: ProposalDecision;
	implementationStartDate?: string | null;
	implementationDueDate?: string | null;
	implementationId?: number | null;
	technicalAttachment?: string | null;
	technicalAttachmentName?: string | null;
	financialAttachment?: string | null;
	financialAttachmentName?: string | null;
	hasTechnicalAttachment?: boolean;
	hasFinancialAttachment?: boolean;
}

export interface OpportunityProposalResponse {
	success: boolean;
	data: OpportunityProposal & {
		opportunity: Opportunity;
		contract?: ContractSummary | null;
	};
	message?: string;
}

export interface ContractSummary {
	id?: number;
	contractId?: string;
	opportunityId?: number;
	title?: string;
	clientName?: string;
	status?: string;
	startDate?: string;
	endDate?: string;
	totalValue?: number;
	currency?: string;
	hasContractDocument?: boolean;
	hasTechnicalAttachment?: boolean;
	hasFinancialAttachment?: boolean;
}

export interface UpsertOpportunityProposalRequest {
	technicalProposal?: string;
	financialProposal?: string;
	technicalStatus?: ProposalStatus;
	financialStatus?: ProposalStatus;
	decision?: ProposalDecision;
	implementationStartDate?: string | null;
	implementationDueDate?: string | null;
	technicalAttachment?: string | null;
	technicalAttachmentName?: string | null;
	financialAttachment?: string | null;
	financialAttachmentName?: string | null;
}

export interface OpportunityProposalSummary {
	id?: number;
	opportunityId: number;
	technicalStatus: ProposalStatus;
	financialStatus: ProposalStatus;
	decision: ProposalDecision;
	implementationStartDate?: string | null;
	implementationDueDate?: string | null;
	implementationId?: number | null;
	technicalAttachmentName?: string | null;
	financialAttachmentName?: string | null;
	hasTechnicalAttachment?: boolean;
	hasFinancialAttachment?: boolean;
	createdAt?: string;
	updatedAt?: string;
}

export interface OpportunityProposalListItem {
	opportunity: Opportunity;
	proposal: OpportunityProposalSummary;
}

export interface OpportunityProposalListResponse {
	success: boolean;
	data: OpportunityProposalListItem[];
	pagination?: {
		page: number;
		limit: number;
		total: number;
	};
	stats?: {
		total: number;
		totalValue: number;
		weightedValue: number;
		open: number;
		qualified: number;
		proposal: number;
		won: number;
		lost: number;
	};
	message?: string;
}

const unwrapProposalPayload = (
	response: OpportunityProposalResponse | OpportunityProposalResponse["data"],
): OpportunityProposalResponse["data"] => {
	if (!response || typeof response !== "object") {
		throw new Error("Invalid proposal response");
	}
	if ("data" in response && response.data) {
		return response.data;
	}
	return response as OpportunityProposalResponse["data"];
};

const normalizeProposalListItem = (item: OpportunityProposalListItem | Opportunity): OpportunityProposalListItem => {
	if (item && typeof item === "object" && "opportunity" in item && "proposal" in item && item.opportunity) {
		const listItem = item as OpportunityProposalListItem;
		return {
			...listItem,
			proposal: mapProposalSummary(listItem.proposal),
		};
	}

	const opportunity = item as Opportunity;
	const opportunityDbId = typeof opportunity.dbId === "number" ? opportunity.dbId : Number(opportunity.id);

	return {
		opportunity,
		proposal: {
			opportunityId: Number.isFinite(opportunityDbId) ? opportunityDbId : 0,
			technicalStatus: "draft",
			financialStatus: "draft",
			decision: "pending",
			hasTechnicalAttachment: false,
			hasFinancialAttachment: false,
		},
	};
};

const mapProposalSummary = (proposal: OpportunityProposalSummary): OpportunityProposalSummary => ({
	...proposal,
	decision: normalizeProposalDecision(proposal.decision),
});

const listOpportunityProposals = async (params?: {
	search?: string;
	page?: number;
	limit?: number;
	includeAll?: boolean;
}): Promise<OpportunityProposalListResponse> => {
	const response = await apiClient.get<OpportunityProposalListResponse | Opportunity[]>(
		"/opportunities/proposals/list",
		{ params },
	);

	if (!response || typeof response !== "object") {
		throw new Error("Invalid proposals list response");
	}

	const rawData = Array.isArray(response)
		? response
		: "data" in response && Array.isArray(response.data)
			? response.data
			: [];

	const data = rawData.map((item) => {
		const normalized = normalizeProposalListItem(item);
		return {
			...normalized,
			proposal: mapProposalSummary(normalized.proposal),
		};
	});

	if ("data" in response && Array.isArray(response.data)) {
		return {
			...response,
			data,
		};
	}

	return {
		success: true,
		data,
	};
};

const getOpportunityProposal = async (id: string | number): Promise<OpportunityProposalResponse> => {
	const response = await apiClient.get<OpportunityProposalResponse>(`/opportunities/${id}/proposal`);
	const data = unwrapProposalPayload(response);
	return {
		success: (response as OpportunityProposalResponse)?.success ?? true,
		data: {
			...data,
			decision: normalizeProposalDecision(data.decision),
			contract: (data as OpportunityProposalResponse["data"]).contract ?? null,
		},
		message: (response as OpportunityProposalResponse)?.message,
	};
};

const upsertOpportunityProposal = async (
	id: string | number,
	data: UpsertOpportunityProposalRequest,
): Promise<OpportunityProposalResponse> => {
	const response = await apiClient.put<OpportunityProposalResponse>(`/opportunities/${id}/proposal`, data);
	const payload = unwrapProposalPayload(response);
	return {
		success: (response as OpportunityProposalResponse)?.success ?? true,
		data: {
			...payload,
			decision: normalizeProposalDecision(payload.decision),
			contract: (payload as OpportunityProposalResponse["data"]).contract ?? null,
		},
		message: (response as OpportunityProposalResponse)?.message,
	};
};

const startProposalImplementation = async (
	id: string | number,
	data?: {
		decision?: ProposalDecision;
		implementationStartDate?: string | null;
		implementationDueDate?: string | null;
	},
) => {
	return apiClient.post<{
		success: boolean;
		message?: string;
		data?: {
			proposal: OpportunityProposal;
			opportunity: Opportunity;
			implementation: unknown;
			contract?: ContractSummary | null;
		};
	}>(`/opportunities/${id}/proposal/start-implementation`, data || {});
};

const opportunityProposalService = {
	listOpportunityProposals,
	getOpportunityProposal,
	upsertOpportunityProposal,
	startProposalImplementation,
};

export default opportunityProposalService;
