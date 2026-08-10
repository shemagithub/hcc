import apiClientInstance from "../apiClient";

export interface FinanceProjectRow {
	id: number;
	name: string;
	client: string;
	department: string;
	status: string;
	progress: number;
	budget: number;
	actual: number;
	revenue: number;
	profit: number;
	remaining: number;
	spentPercent: number;
	health: string;
}

export interface FinanceDashboardStats {
	totalProjects: number;
	activeProjects: number;
	totalBudget: number;
	totalRevenue: number;
	totalExpenses: number;
	netProfit: number;
	profitMargin: number;
	pendingPayments: number;
	pendingInvoices: number;
	overdueInvoices: number;
	paidInvoices: number;
	pendingExpenses: number;
	costVariance: number;
	budgetUtilization: number;
}

export interface FinanceCategoryRow {
	category: string;
	amount: number;
	count: number;
	percentage: number;
}

export interface FinanceMonthlyPoint {
	label: string;
	value: number;
}

export interface FinanceDashboardData {
	scope: { isOrgWide: boolean; departmentId: number | null };
	stats: FinanceDashboardStats;
	projects: FinanceProjectRow[];
	expenseCategories: FinanceCategoryRow[];
	recentExpenses: Array<{
		id: string | number;
		projectId?: number;
		project: string;
		description?: string;
		category?: string;
		amount: number;
		status?: string;
		date?: string;
	}>;
	recentInvoices: Array<{
		id: string | number;
		projectId?: number;
		project: string;
		invoiceNumber?: string;
		clientName?: string;
		amount: number;
		status?: string;
		date?: string;
	}>;
	pendingVendorPayments: Array<{
		id: string | number;
		project: string;
		supplier: string;
		amount: number;
		status?: string;
		dueDate?: string;
	}>;
	monthlyRevenue: FinanceMonthlyPoint[];
	monthlyExpenses: FinanceMonthlyPoint[];
}

export interface FinanceDashboardResponse {
	success: boolean;
	data: FinanceDashboardData;
	message?: string;
}

const getDashboard = async (params?: { departmentId?: number }): Promise<FinanceDashboardResponse> => {
	const response = await apiClientInstance.get<FinanceDashboardResponse>("/finance/dashboard", { params });
	if (response.success && response.data) return response;
	throw new Error(response.message || "Failed to fetch finance dashboard");
};

const getProjectsOverview = async (params?: { departmentId?: number }) => {
	const response = await apiClientInstance.get<{
		success: boolean;
		data: { stats: FinanceDashboardStats; projects: FinanceProjectRow[] };
	}>("/finance/projects-overview", { params });
	if (response.success && response.data) return response;
	throw new Error("Failed to fetch project financial overview");
};

const financeService = {
	getDashboard,
	getProjectsOverview,
};

export default financeService;
