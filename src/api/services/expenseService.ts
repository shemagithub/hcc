import apiClientInstance from "../apiClient";

export interface Expense {
	id?: string;
	dbId?: number;
	projectId?: number | null;
	projectName?: string;
	projectCode?: string;
	category: "Personnel" | "Transport & Fuel" | "Field Activities" | "Consultants" | "Materials" | "Equipment" | "Other";
	description: string;
	amount: number;
	currency?: string;
	expenseDate: string;
	submittedBy?: number | null;
	submittedByName?: string | null;
	status?: "draft" | "pending" | "approved" | "rejected";
	approvedBy?: number | null;
	approvedByName?: string | null;
	approvalDate?: string | null;
	approvalComments?: string | null;
	receiptPath?: string | null;
	receiptData?: string | null;
	receiptName?: string | null;
	receiptType?: string | null;
	receiptSize?: string | null;
	vendor?: string | null;
	invoiceNumber?: string | null;
	createdAt?: string;
	updatedAt?: string;
}

export interface CreateExpenseRequest {
	expenseId?: string;
	projectId?: number | null;
	category: "Personnel" | "Transport & Fuel" | "Field Activities" | "Consultants" | "Materials" | "Equipment" | "Other";
	description: string;
	amount: number;
	currency?: string;
	expenseDate: string;
	status?: "draft" | "pending" | "approved" | "rejected";
	receiptPath?: string | null;
	receiptData?: string | null;
	receiptName?: string | null;
	receiptType?: string | null;
	receiptSize?: string | null;
	vendor?: string | null;
	invoiceNumber?: string | null;
}

export interface UpdateExpenseRequest {
	projectId?: number | null;
	category?:
		| "Personnel"
		| "Transport & Fuel"
		| "Field Activities"
		| "Consultants"
		| "Materials"
		| "Equipment"
		| "Other";
	description?: string;
	amount?: number;
	currency?: string;
	expenseDate?: string;
	status?: "draft" | "pending" | "approved" | "rejected";
	approvedBy?: number | null;
	approvedByName?: string | null;
	approvalDate?: string | null;
	approvalComments?: string | null;
	receiptPath?: string | null;
	receiptData?: string | null;
	receiptName?: string | null;
	receiptType?: string | null;
	receiptSize?: string | null;
	vendor?: string | null;
	invoiceNumber?: string | null;
}

export interface ExpenseQueryParams {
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

export interface ExpenseListResponse {
	success: boolean;
	data: Expense[];
	pagination: {
		page: number;
		limit: number;
		total: number;
	};
	stats: {
		total: number;
		totalAmount: number;
		pending: number;
		rejected: number;
		approvedAmount: number;
		personnelAmount: number;
		transportAmount: number;
		fieldAmount: number;
		consultantsAmount: number;
		materialsAmount: number;
	};
}

export interface ExpenseResponse {
	success: boolean;
	data: Expense;
	message?: string;
}

const createExpense = async (data: CreateExpenseRequest): Promise<ExpenseResponse> => {
	try {
		const response = await apiClientInstance.post("/expenses", data);
		return response;
	} catch (error: any) {
		console.error("Error creating expense:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 400) {
			throw new Error(error.response.data?.message || "Invalid data provided. Please check your input.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to create expense. Please try again.");
		}
	}
};

const getExpenses = async (params?: ExpenseQueryParams): Promise<ExpenseListResponse> => {
	try {
		const response = await apiClientInstance.get("/expenses", { params });
		return response;
	} catch (error: any) {
		console.error("Error fetching expenses:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to fetch expenses. Please try again.");
		}
	}
};

const getExpenseById = async (id: string | number): Promise<ExpenseResponse> => {
	try {
		const response = await apiClientInstance.get(`/expenses/${id}`);
		return response;
	} catch (error: any) {
		console.error("Error fetching expense:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 404) {
			throw new Error("Expense not found.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to fetch expense. Please try again.");
		}
	}
};

const updateExpense = async (id: string | number, data: UpdateExpenseRequest): Promise<ExpenseResponse> => {
	try {
		const response = await apiClientInstance.put(`/expenses/${id}`, data);
		return response;
	} catch (error: any) {
		console.error("Error updating expense:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 404) {
			throw new Error("Expense not found.");
		} else if (error.response?.status === 400) {
			throw new Error(error.response.data?.message || "Invalid data provided. Please check your input.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to update expense. Please try again.");
		}
	}
};

const deleteExpense = async (id: string | number): Promise<{ success: boolean; message: string }> => {
	try {
		const response = await apiClientInstance.delete(`/expenses/${id}`);
		return response;
	} catch (error: any) {
		console.error("Error deleting expense:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 404) {
			throw new Error("Expense not found.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to delete expense. Please try again.");
		}
	}
};

const getExpenseStats = async (
	projectId?: number,
): Promise<{ success: boolean; data: ExpenseListResponse["stats"] }> => {
	try {
		const params = projectId ? { projectId } : {};
		const response = await apiClientInstance.get("/expenses/stats", { params });
		return response;
	} catch (error: any) {
		console.error("Error fetching expense stats:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to fetch expense statistics. Please try again.");
		}
	}
};

const expenseService = {
	createExpense,
	getExpenses,
	getExpenseById,
	updateExpense,
	deleteExpense,
	getExpenseStats,
};

export default expenseService;
