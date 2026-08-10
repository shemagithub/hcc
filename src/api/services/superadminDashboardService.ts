import apiClient from "../apiClient";

export interface SuperAdminDashboardStats {
	staff: {
		total: number;
		active: number;
		pending: number;
		inactive: number;
	};
	departments: {
		total: number;
	};
	roles: {
		total: number;
	};
	projects: {
		total: number;
		totalBudget: number;
		totalSpent: number;
		ongoing: number;
		completed: number;
		planning: number;
		onHold: number;
		overdue: number;
	};
	opportunities: {
		total: number;
		totalValue: number;
		open: number;
		won: number;
		lost: number;
	};
	tasks: {
		total: number;
		pending: number;
		inProgress: number;
		completed: number;
	};
	deliverables: {
		total: number;
		pending: number;
		submitted: number;
		approved: number;
	};
	milestones: {
		total: number;
		completed: number;
		pending: number;
	};
	finance: {
		totalBudget: number;
		totalSpent: number;
		totalRevenue: number;
		totalPayments: number;
		budgetRemaining: number;
		netIncome: number;
	};
	expenses: {
		total: number;
		totalAmount: number;
		pending: number;
		approved: number;
	};
	invoices: {
		total: number;
		totalAmount: number;
		pending: number;
		paid: number;
	};
	clientBillings: {
		total: number;
		totalAmount: number;
		pending: number;
		paid: number;
	};
	vendorPayments: {
		total: number;
		totalAmount: number;
		pending: number;
		paid: number;
	};
	supplierInvoices: {
		total: number;
		totalAmount: number;
		pending: number;
		paid: number;
	};
	salaryPayments: {
		total: number;
		totalAmount: number;
		pending: number;
		paid: number;
	};
	budgets: {
		total: number;
		totalAmount: number;
	};
	quality: {
		total: number;
		passed: number;
		failed: number;
	};
	risks: {
		total: number;
		active: number;
		critical: number;
		mitigated: number;
	};
	issues: {
		total: number;
		open: number;
		resolved: number;
	};
	reviews: {
		total: number;
		pending: number;
		approved: number;
	};
	vehicles: {
		total: number;
		active: number;
	};
	trips: {
		total: number;
		completed: number;
		inProgress: number;
	};
	drivers: {
		total: number;
		active: number;
	};
	teams: {
		total: number;
	};
	skills: {
		total: number;
	};
	training: {
		total: number;
		active: number;
	};
	performance: {
		total: number;
	};
	workReports: {
		total: number;
	};
	leaveRequests: {
		total: number;
		pending: number;
	};
	fundRequests: {
		total: number;
		pending: number;
	};
	clients: {
		total: number;
	};
	eois: {
		total: number;
		submitted: number;
		approved: number;
	};
	implementations: {
		total: number;
		active: number;
		completed: number;
	};
	documents: {
		total: number;
	};
	supportTickets: {
		total: number;
		open: number;
		resolved: number;
	};
	notifications: {
		total: number;
		unread: number;
	};
	meetings: {
		total: number;
	};
	summary: {
		totalPendingItems: number;
		pendingItems: {
			expenses: number;
			reviews: number;
			invoices: number;
			payments: number;
			leaveRequests: number;
			fundRequests: number;
			supportTickets: number;
		};
		systemHealth: string;
		systemHealthScore: number;
		healthFactors?: {
			activeStaff: number;
			projectDelivery: number;
			taskProgress: number;
			riskPosture: number;
			issuePosture: number;
			backlogHealth: number;
		};
		totalBudget: number;
		totalSpent: number;
		totalRevenue: number;
		budgetUtilization: string;
	};
}

export interface SuperAdminDashboardResponse {
	success: boolean;
	data: SuperAdminDashboardStats;
}

const getDashboardStats = async (): Promise<SuperAdminDashboardStats> => {
	try {
		const response = await apiClient.get<SuperAdminDashboardResponse>("/superadmin/dashboard/stats");

		// Handle both response formats: { success: true, data: {...} } or direct data
		if (response && typeof response === "object" && "data" in response) {
			// If response has 'data' property, check if it's the backend response or Axios response
			if (response.data && typeof response.data === "object" && "success" in response.data) {
				return (response.data as SuperAdminDashboardResponse).data; // Backend response: { success: true, data: {...} }
			}
			return (response.data as any).data || response.data; // Axios response.data
		}
		return response as any; // Direct response
	} catch (error: any) {
		console.error("Error fetching SuperAdmin dashboard stats:", error);
		if (error.response?.status === 401) {
			throw new Error("Unauthorized. Please log in again.");
		} else if (error.response?.status === 403) {
			throw new Error("Access denied. SuperAdmin privileges required.");
		}
		throw new Error(error.response?.data?.message || "Failed to fetch dashboard statistics");
	}
};

const superadminDashboardService = {
	getDashboardStats,
};

export default superadminDashboardService;
