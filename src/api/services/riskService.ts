import apiClientInstance from "../apiClient";

// ========== Risk Interfaces ==========
export interface Risk {
	id?: string;
	dbId?: number;
	projectId?: number | null;
	projectName?: string;
	projectCode?: string;
	title: string;
	description?: string | null;
	category?: "Technical" | "Financial" | "Schedule" | "Resource" | "Stakeholder" | "Environmental" | "Legal" | "Other";
	probability?: "low" | "medium" | "high" | "very_high";
	impact?: "low" | "medium" | "high" | "critical";
	severity?: "low" | "medium" | "high" | "critical";
	status?: "identified" | "assessed" | "mitigated" | "monitored" | "closed" | "escalated";
	ownerId?: number | null;
	ownerName?: string | null;
	identifiedBy?: number | null;
	identifiedByName?: string | null;
	identifiedDate: string;
	riskScore?: number | null;
	mitigationStrategy?: string | null;
	contingencyPlan?: string | null;
	residualRisk?: string | null;
	reviewDate?: string | null;
	nextReviewDate?: string | null;
	priority?: "low" | "medium" | "high" | "urgent";
	createdAt?: string;
	updatedAt?: string;
}

export interface CreateRiskRequest {
	riskId?: string;
	projectId?: number | null;
	title: string;
	description?: string | null;
	category?: "Technical" | "Financial" | "Schedule" | "Resource" | "Stakeholder" | "Environmental" | "Legal" | "Other";
	probability?: "low" | "medium" | "high" | "very_high";
	impact?: "low" | "medium" | "high" | "critical";
	severity?: "low" | "medium" | "high" | "critical";
	status?: "identified" | "assessed" | "mitigated" | "monitored" | "closed" | "escalated";
	ownerId?: number | null;
	ownerName?: string | null;
	identifiedBy?: number | null;
	identifiedByName?: string | null;
	identifiedDate?: string;
	mitigationStrategy?: string | null;
	contingencyPlan?: string | null;
	residualRisk?: string | null;
	reviewDate?: string | null;
	nextReviewDate?: string | null;
	priority?: "low" | "medium" | "high" | "urgent";
}

// ========== Issue Interfaces ==========
export interface Issue {
	id?: string;
	dbId?: number;
	projectId?: number | null;
	projectName?: string;
	projectCode?: string;
	title: string;
	description: string;
	category?:
		| "Technical"
		| "Financial"
		| "Schedule"
		| "Resource"
		| "Stakeholder"
		| "Quality"
		| "Communication"
		| "Other";
	severity?: "low" | "medium" | "high" | "critical";
	priority?: "low" | "medium" | "high" | "urgent";
	status?: "open" | "in_progress" | "resolved" | "closed" | "escalated";
	reportedBy?: number | null;
	reportedByName?: string | null;
	reportDate: string;
	assignedTo?: number | null;
	assignedToName?: string | null;
	resolution?: string | null;
	resolvedBy?: number | null;
	resolvedByName?: string | null;
	resolutionDate?: string | null;
	closureDate?: string | null;
	closureComments?: string | null;
	relatedRiskId?: number | null;
	relatedRiskReference?: string | null;
	relatedItemType?: string | null;
	relatedItemId?: number | null;
	createdAt?: string;
	updatedAt?: string;
}

export interface CreateIssueRequest {
	issueId?: string;
	projectId?: number | null;
	title: string;
	description: string;
	category?:
		| "Technical"
		| "Financial"
		| "Schedule"
		| "Resource"
		| "Stakeholder"
		| "Quality"
		| "Communication"
		| "Other";
	severity?: "low" | "medium" | "high" | "critical";
	priority?: "low" | "medium" | "high" | "urgent";
	status?: "open" | "in_progress" | "resolved" | "closed" | "escalated";
	reportedBy?: number | null;
	reportedByName?: string | null;
	reportDate?: string;
	assignedTo?: number | null;
	assignedToName?: string | null;
	resolution?: string | null;
	relatedRiskId?: number | null;
	relatedItemType?: string | null;
	relatedItemId?: number | null;
}

// ========== Mitigation Action Interfaces ==========
export interface MitigationAction {
	id?: string;
	dbId?: number;
	riskId: number;
	riskReference?: string;
	riskTitle?: string;
	projectId?: number | null;
	projectName?: string;
	projectCode?: string;
	title: string;
	description?: string | null;
	actionType?: "preventive" | "corrective" | "contingency" | "monitoring";
	status?: "planned" | "in_progress" | "completed" | "cancelled" | "on_hold";
	assignedTo?: number | null;
	assignedToName?: string | null;
	assignedDate?: string | null;
	dueDate?: string | null;
	completedDate?: string | null;
	completionPercentage?: number;
	effectivenessRating?: number | null;
	notes?: string | null;
	costEstimate?: number | null;
	actualCost?: number | null;
	priority?: "low" | "medium" | "high" | "urgent";
	createdAt?: string;
	updatedAt?: string;
}

export interface CreateMitigationActionRequest {
	mitigationActionId?: string;
	riskId: number;
	projectId?: number | null;
	title: string;
	description?: string | null;
	actionType?: "preventive" | "corrective" | "contingency" | "monitoring";
	status?: "planned" | "in_progress" | "completed" | "cancelled" | "on_hold";
	assignedTo?: number | null;
	assignedToName?: string | null;
	assignedDate?: string | null;
	dueDate?: string | null;
	completionPercentage?: number;
	effectivenessRating?: number | null;
	notes?: string | null;
	costEstimate?: number | null;
	actualCost?: number | null;
	priority?: "low" | "medium" | "high" | "urgent";
}

// ========== Escalation Interfaces ==========
export interface Escalation {
	id?: string;
	dbId?: number;
	riskId?: number | null;
	riskReference?: string;
	riskTitle?: string;
	issueId?: number | null;
	issueReference?: string;
	issueTitle?: string;
	projectId?: number | null;
	projectName?: string;
	projectCode?: string;
	title: string;
	description: string;
	escalationType: "risk" | "issue" | "general";
	escalationLevel?: "project_manager" | "department_director" | "executive" | "board";
	currentLevel?: "project_manager" | "department_director" | "executive" | "board";
	status?: "pending" | "acknowledged" | "in_review" | "resolved" | "closed" | "rejected";
	escalatedBy?: number | null;
	escalatedByName?: string | null;
	escalationDate: string;
	escalatedTo?: number | null;
	escalatedToName?: string | null;
	acknowledgedBy?: number | null;
	acknowledgedByName?: string | null;
	acknowledgedDate?: string | null;
	resolution?: string | null;
	resolvedBy?: number | null;
	resolvedByName?: string | null;
	resolutionDate?: string | null;
	closureDate?: string | null;
	closureComments?: string | null;
	priority?: "low" | "medium" | "high" | "urgent";
	urgencyReason?: string | null;
	createdAt?: string;
	updatedAt?: string;
}

export interface CreateEscalationRequest {
	escalationId?: string;
	riskId?: number | null;
	issueId?: number | null;
	projectId?: number | null;
	title: string;
	description: string;
	escalationType: "risk" | "issue" | "general";
	escalationLevel?: "project_manager" | "department_director" | "executive" | "board";
	currentLevel?: "project_manager" | "department_director" | "executive" | "board";
	status?: "pending" | "acknowledged" | "in_review" | "resolved" | "closed" | "rejected";
	escalatedBy?: number | null;
	escalatedByName?: string | null;
	escalationDate?: string;
	escalatedTo?: number | null;
	escalatedToName?: string | null;
	priority?: "low" | "medium" | "high" | "urgent";
	urgencyReason?: string | null;
}

// ========== Risk Service ==========
const createRisk = async (data: CreateRiskRequest): Promise<{ success: boolean; data: Risk; message?: string }> => {
	try {
		const response = await apiClientInstance.post<{ success: boolean; data: Risk; message?: string }>(
			"/risks/risks",
			data,
		);
		return response;
	} catch (error: any) {
		console.error("Error creating risk:", error);
		throw new Error(error.response?.data?.message || "Failed to create risk");
	}
};

const getRisks = async (params?: {
	search?: string;
	projectId?: number;
	category?: string;
	severity?: string;
	status?: string;
	activeOnly?: boolean;
	page?: number;
	limit?: number;
}): Promise<{ success: boolean; data: Risk[]; stats: any; pagination: any }> => {
	try {
		const response = await apiClientInstance.get<{ success: boolean; data: Risk[]; stats: any; pagination: any }>(
			"/risks/risks",
			{ params },
		);
		return response;
	} catch (error: any) {
		console.error("Error fetching risks:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch risks");
	}
};

const updateRisk = async (
	id: string | number,
	data: Partial<CreateRiskRequest>,
): Promise<{ success: boolean; data: Risk; message?: string }> => {
	try {
		const response = await apiClientInstance.put<{ success: boolean; data: Risk; message?: string }>(
			`/risks/risks/${id}`,
			data,
		);
		return response;
	} catch (error: any) {
		console.error("Error updating risk:", error);
		throw new Error(error.response?.data?.message || "Failed to update risk");
	}
};

const deleteRisk = async (id: string | number): Promise<{ success: boolean; message?: string }> => {
	try {
		return await apiClientInstance.delete<{ success: boolean; message?: string }>(`/risks/risks/${id}`);
	} catch (error: any) {
		console.error("Error deleting risk:", error);
		throw new Error(error.response?.data?.message || "Failed to delete risk");
	}
};

// ========== Issue Service ==========
const createIssue = async (data: CreateIssueRequest): Promise<{ success: boolean; data: Issue; message?: string }> => {
	try {
		const response = await apiClientInstance.post<{ success: boolean; data: Issue; message?: string }>(
			"/risks/issues",
			data,
		);
		return response;
	} catch (error: any) {
		console.error("Error creating issue:", error);
		throw new Error(error.response?.data?.message || "Failed to create issue");
	}
};

const getIssues = async (params?: {
	search?: string;
	projectId?: number;
	category?: string;
	severity?: string;
	status?: string;
	openOnly?: boolean;
	page?: number;
	limit?: number;
}): Promise<{ success: boolean; data: Issue[]; stats: any; pagination: any }> => {
	try {
		const response = await apiClientInstance.get<{ success: boolean; data: Issue[]; stats: any; pagination: any }>(
			"/risks/issues",
			{ params },
		);
		return response;
	} catch (error: any) {
		console.error("Error fetching issues:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch issues");
	}
};

const updateIssue = async (
	id: string | number,
	data: Partial<CreateIssueRequest>,
): Promise<{ success: boolean; data: Issue; message?: string }> => {
	try {
		const response = await apiClientInstance.put<{ success: boolean; data: Issue; message?: string }>(
			`/risks/issues/${id}`,
			data,
		);
		return response;
	} catch (error: any) {
		console.error("Error updating issue:", error);
		throw new Error(error.response?.data?.message || "Failed to update issue");
	}
};

const deleteIssue = async (id: string | number): Promise<{ success: boolean; message?: string }> => {
	try {
		return await apiClientInstance.delete<{ success: boolean; message?: string }>(`/risks/issues/${id}`);
	} catch (error: any) {
		console.error("Error deleting issue:", error);
		throw new Error(error.response?.data?.message || "Failed to delete issue");
	}
};

// ========== Mitigation Action Service ==========
const createMitigationAction = async (
	data: CreateMitigationActionRequest,
): Promise<{ success: boolean; data: MitigationAction; message?: string }> => {
	try {
		const response = await apiClientInstance.post<{ success: boolean; data: MitigationAction; message?: string }>(
			"/risks/mitigation-actions",
			data,
		);
		return response;
	} catch (error: any) {
		console.error("Error creating mitigation action:", error);
		throw new Error(error.response?.data?.message || "Failed to create mitigation action");
	}
};

const getMitigationActions = async (params?: {
	search?: string;
	riskId?: number;
	projectId?: number;
	status?: string;
	actionType?: string;
	page?: number;
	limit?: number;
}): Promise<{ success: boolean; data: MitigationAction[]; stats: any; pagination: any }> => {
	try {
		const response = await apiClientInstance.get<{
			success: boolean;
			data: MitigationAction[];
			stats: any;
			pagination: any;
		}>("/risks/mitigation-actions", { params });
		return response;
	} catch (error: any) {
		console.error("Error fetching mitigation actions:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch mitigation actions");
	}
};

const updateMitigationAction = async (
	id: string | number,
	data: Partial<CreateMitigationActionRequest>,
): Promise<{ success: boolean; data: MitigationAction; message?: string }> => {
	try {
		const response = await apiClientInstance.put<{ success: boolean; data: MitigationAction; message?: string }>(
			`/risks/mitigation-actions/${id}`,
			data,
		);
		return response;
	} catch (error: any) {
		console.error("Error updating mitigation action:", error);
		throw new Error(error.response?.data?.message || "Failed to update mitigation action");
	}
};

// ========== Escalation Service ==========
const createEscalation = async (
	data: CreateEscalationRequest,
): Promise<{ success: boolean; data: Escalation; message?: string }> => {
	try {
		const response = await apiClientInstance.post<{ success: boolean; data: Escalation; message?: string }>(
			"/risks/escalations",
			data,
		);
		return response;
	} catch (error: any) {
		console.error("Error creating escalation:", error);
		throw new Error(error.response?.data?.message || "Failed to create escalation");
	}
};

const getEscalations = async (params?: {
	search?: string;
	riskId?: number;
	issueId?: number;
	projectId?: number;
	escalationType?: string;
	escalationLevel?: string;
	status?: string;
	pendingOnly?: boolean;
	page?: number;
	limit?: number;
}): Promise<{ success: boolean; data: Escalation[]; stats: any; pagination: any }> => {
	try {
		const response = await apiClientInstance.get<{ success: boolean; data: Escalation[]; stats: any; pagination: any }>(
			"/risks/escalations",
			{ params },
		);
		return response;
	} catch (error: any) {
		console.error("Error fetching escalations:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch escalations");
	}
};

const updateEscalation = async (
	id: string | number,
	data: Partial<CreateEscalationRequest>,
): Promise<{ success: boolean; data: Escalation; message?: string }> => {
	try {
		const response = await apiClientInstance.put<{ success: boolean; data: Escalation; message?: string }>(
			`/risks/escalations/${id}`,
			data,
		);
		return response;
	} catch (error: any) {
		console.error("Error updating escalation:", error);
		throw new Error(error.response?.data?.message || "Failed to update escalation");
	}
};

// ========== Register Comments ==========
export interface RiskIssueComment {
	id: number;
	itemType: "risk" | "issue";
	itemId: number;
	projectId?: number | null;
	staffId?: number | null;
	staffName?: string | null;
	comment: string;
	createdAt?: string;
}

const getRegisterComments = async (
	itemType: "risk" | "issue",
	itemId: number,
): Promise<{ success: boolean; data: RiskIssueComment[] }> => {
	try {
		return await apiClientInstance.get<{ success: boolean; data: RiskIssueComment[] }>("/risks/register-comments", {
			params: { itemType, itemId },
		});
	} catch (error: any) {
		console.error("Error fetching register comments:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch comments");
	}
};

const createRegisterComment = async (data: {
	itemType: "risk" | "issue";
	itemId: number;
	projectId?: number;
	comment: string;
}): Promise<{ success: boolean; data: RiskIssueComment; message?: string }> => {
	try {
		return await apiClientInstance.post<{ success: boolean; data: RiskIssueComment; message?: string }>(
			"/risks/register-comments",
			data,
		);
	} catch (error: any) {
		console.error("Error creating register comment:", error);
		throw new Error(error.response?.data?.message || "Failed to add comment");
	}
};

// ========== Statistics Service ==========
const getRiskStats = async (projectId?: number): Promise<{ success: boolean; data: any }> => {
	try {
		const response = await apiClientInstance.get<{ success: boolean; data: any }>("/risks/stats", {
			params: projectId ? { projectId } : undefined,
		});
		return response;
	} catch (error: any) {
		console.error("Error fetching risk stats:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch risk statistics");
	}
};

const riskService = {
	// Risks
	createRisk,
	getRisks,
	updateRisk,
	deleteRisk,

	// Issues
	createIssue,
	getIssues,
	updateIssue,
	deleteIssue,

	// Mitigation Actions
	createMitigationAction,
	getMitigationActions,
	updateMitigationAction,

	// Escalations
	createEscalation,
	getEscalations,
	updateEscalation,

	// Statistics
	getRiskStats,

	// Register comments
	getRegisterComments,
	createRegisterComment,
};

export default riskService;
export type { Risk, Issue, MitigationAction, Escalation };
