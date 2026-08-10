import apiClient from "../apiClient";

export interface Budget {
	id: string;
	dbId?: number;
	projectId: number;
	projectName?: string;
	projectCode?: string;
	approvedBudget: number;
	revisedBudget?: number | null;
	currency: string;
	fiscalYear?: string | null;
	approvedDate?: string | null;
	revisedDate?: string | null;
	approvedBy?: number | null;
	approvedByName?: string | null;
	notes?: string | null;
	createdAt?: string;
	updatedAt?: string;
}

export interface CreateBudgetRequest {
	budgetId?: string;
	projectId: number;
	approvedBudget: number;
	revisedBudget?: number;
	currency?: string;
	fiscalYear?: string;
	approvedDate?: string;
	revisedDate?: string;
	approvedBy?: number;
	approvedByName?: string;
	notes?: string;
}

export interface UpdateBudgetRequest {
	revisedBudget?: number;
	revisedDate?: string;
	approvedBy?: number;
	approvedByName?: string;
	approvedDate?: string;
	notes?: string;
}

export interface BudgetQueryParams {
	projectId?: number;
	page?: number;
	limit?: number;
}

export interface ProfitLossCategory {
	budgeted: number;
	actual: number;
	variance: number;
}

export interface ProfitLossProject {
	id: string;
	projectName: string;
	client: string;
	startDate: string | null;
	endDate: string | null;
	status: string;
	budget: number;
	actualCosts: number;
	revenue: number;
	profit: number;
	profitMargin: number;
	completionPercentage: number;
	categories: {
		labor: ProfitLossCategory;
		materials: ProfitLossCategory;
		equipment: ProfitLossCategory;
		transport: ProfitLossCategory;
		overhead: ProfitLossCategory;
	};
	lastUpdated: string | null;
	currency: string;
}

export interface ProfitLossSummary {
	totalBudget: number;
	totalActualCosts: number;
	totalRevenue: number;
	totalProfit: number;
	overallMargin: number;
	projectCount: number;
}

export interface ProfitLossQueryParams {
	timeRange?: "all" | "this_month" | "last_3_months" | "this_year" | "last_year";
	startDate?: string;
	endDate?: string;
}

export interface ProfitLossResponse {
	success: boolean;
	data: ProfitLossProject[];
	summary: ProfitLossSummary;
	filters: {
		timeRange: string;
		startDate: string | null;
		endDate: string | null;
	};
}

export interface BudgetListResponse {
	success: boolean;
	data: Budget[];
	pagination: {
		page: number;
		limit: number;
		total: number;
	};
	stats: {
		total: number;
		totalBudget: number;
		totalApproved: number;
		totalRevised: number;
		averageBudget: number;
	};
}

export interface BudgetResponse {
	success: boolean;
	data: Budget;
	message?: string;
}

const createBudget = async (data: CreateBudgetRequest): Promise<BudgetResponse> => {
	try {
		const response = await apiClient.post<BudgetResponse>("/budgets", data);
		return response;
	} catch (error: any) {
		console.error("Error creating budget:", error);
		throw new Error(error.response?.data?.message || error.message || "Failed to create budget. Please try again.");
	}
};

const getBudgets = async (params?: BudgetQueryParams): Promise<BudgetListResponse> => {
	try {
		const response = await apiClient.get<BudgetListResponse>("/budgets", { params });
		return response;
	} catch (error: any) {
		console.error("Error fetching budgets:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch budgets. Please try again.");
	}
};

const getBudgetById = async (id: string | number): Promise<BudgetResponse> => {
	try {
		const response = await apiClient.get<BudgetResponse>(`/budgets/${id}`);
		return response;
	} catch (error: any) {
		console.error("Error fetching budget:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch budget. Please try again.");
	}
};

const getBudgetByProjectId = async (projectId: string | number): Promise<BudgetResponse> => {
	try {
		const response = await apiClient.get<BudgetResponse>(`/budgets/project/${projectId}`);
		return response;
	} catch (error: any) {
		console.error("Error fetching budget by project ID:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch budget. Please try again.");
	}
};

const updateBudget = async (id: string | number, data: UpdateBudgetRequest): Promise<BudgetResponse> => {
	try {
		const response = await apiClient.put<BudgetResponse>(`/budgets/${id}`, data);
		return response;
	} catch (error: any) {
		console.error("Error updating budget:", error);
		throw new Error(error.response?.data?.message || "Failed to update budget. Please try again.");
	}
};

const deleteBudget = async (id: string | number): Promise<{ success: boolean; message: string }> => {
	try {
		const response = await apiClient.delete(`/budgets/${id}`);
		return response || { success: true, message: "Budget deleted successfully" };
	} catch (error: any) {
		console.error("Error deleting budget:", error);
		throw new Error(error.response?.data?.message || "Failed to delete budget. Please try again.");
	}
};

const getProfitLossReport = async (params?: ProfitLossQueryParams): Promise<ProfitLossResponse> => {
	try {
		const response = await apiClient.get<ProfitLossResponse>("/budgets/profit-loss", { params });
		return response;
	} catch (error: any) {
		console.error("Error fetching profit/loss report:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch profit/loss report. Please try again.");
	}
};

const budgetService = {
	createBudget,
	getBudgets,
	getBudgetById,
	getBudgetByProjectId,
	updateBudget,
	deleteBudget,
	getProfitLossReport,
};

export default budgetService;
