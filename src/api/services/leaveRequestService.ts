import apiClientInstance from "../apiClient";

export interface LeaveRequest {
	id: string;
	dbId?: number;
	staffId: number;
	staffName?: string | null;
	staffEmail?: string | null;
	staffPosition?: string | null;
	departmentId?: number | null;
	departmentName?: string | null;
	leaveType: "annual" | "sick" | "personal" | "maternity" | "paternity" | "unpaid" | "other";
	startDate: string;
	endDate: string;
	totalDays: number;
	reason: string;
	status: "pending" | "approved" | "rejected" | "cancelled";
	requestedDate: string;
	approvedBy?: number | null;
	approvedByName?: string | null;
	approvalDate?: string | null;
	rejectionReason?: string | null;
	attachments?: string[] | null;
	notes?: string | null;
	createdAt?: string;
	updatedAt?: string;
}

export interface CreateLeaveRequestRequest {
	leaveType: "annual" | "sick" | "personal" | "maternity" | "paternity" | "unpaid" | "other";
	startDate: string;
	endDate: string;
	totalDays?: number;
	reason: string;
	status?: "pending" | "approved" | "rejected" | "cancelled";
	attachments?: string[];
	notes?: string;
}

export interface UpdateLeaveRequestRequest extends Partial<CreateLeaveRequestRequest> {}

export interface LeaveRequestQueryParams {
	staffId?: number;
	departmentId?: number;
	leaveType?: string;
	status?: string;
	startDate?: string;
	endDate?: string;
	search?: string;
	limit?: number;
	offset?: number;
}

export interface LeaveRequestResponse {
	success: boolean;
	data: LeaveRequest;
	message?: string;
}

export interface LeaveRequestListResponse {
	success: boolean;
	data: LeaveRequest[];
	message?: string;
}

const createLeaveRequest = async (data: CreateLeaveRequestRequest): Promise<LeaveRequestResponse> => {
	try {
		const response = await apiClientInstance.post<LeaveRequestResponse>("/leave-requests", data);
		// apiClientInstance already returns response.data
		return response;
	} catch (error: any) {
		console.error("Error creating leave request:", error);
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
			throw new Error(error.response?.data?.message || "Failed to create leave request. Please try again.");
		}
	}
};

const getLeaveRequests = async (params?: LeaveRequestQueryParams): Promise<LeaveRequestListResponse> => {
	try {
		const response = await apiClientInstance.get<LeaveRequestListResponse>("/leave-requests", { params });
		// apiClientInstance already returns response.data
		return response;
	} catch (error: any) {
		console.error("Error fetching leave requests:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch leave requests. Please try again.");
	}
};

const getLeaveRequestById = async (id: string | number): Promise<LeaveRequestResponse> => {
	try {
		const response = await apiClientInstance.get<LeaveRequestResponse>(`/leave-requests/${id}`);
		// apiClientInstance already returns response.data
		return response;
	} catch (error: any) {
		console.error("Error fetching leave request:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch leave request. Please try again.");
	}
};

const updateLeaveRequest = async (
	id: string | number,
	data: UpdateLeaveRequestRequest,
): Promise<LeaveRequestResponse> => {
	try {
		const response = await apiClientInstance.put<LeaveRequestResponse>(`/leave-requests/${id}`, data);
		// apiClientInstance already returns response.data
		return response;
	} catch (error: any) {
		console.error("Error updating leave request:", error);
		throw new Error(error.response?.data?.message || "Failed to update leave request. Please try again.");
	}
};

const deleteLeaveRequest = async (id: string | number): Promise<{ success: boolean; message: string }> => {
	try {
		const response = await apiClientInstance.delete<{ success: boolean; message: string }>(`/leave-requests/${id}`);
		// apiClientInstance already returns response.data
		return response;
	} catch (error: any) {
		console.error("Error deleting leave request:", error);
		throw new Error(error.response?.data?.message || "Failed to delete leave request. Please try again.");
	}
};

const approveLeaveRequest = async (id: string | number, notes?: string): Promise<LeaveRequestResponse> => {
	try {
		const response = await apiClientInstance.post<LeaveRequestResponse>(`/leave-requests/${id}/approve`, { notes });
		return response;
	} catch (error: any) {
		console.error("Error approving leave request:", error);
		throw new Error(error.response?.data?.message || "Failed to approve leave request. Please try again.");
	}
};

const rejectLeaveRequest = async (id: string | number, rejectionReason: string): Promise<LeaveRequestResponse> => {
	try {
		const response = await apiClientInstance.post<LeaveRequestResponse>(`/leave-requests/${id}/reject`, {
			rejectionReason,
		});
		return response;
	} catch (error: any) {
		console.error("Error rejecting leave request:", error);
		throw new Error(error.response?.data?.message || "Failed to reject leave request. Please try again.");
	}
};

const leaveRequestService = {
	createLeaveRequest,
	getLeaveRequests,
	getLeaveRequestById,
	updateLeaveRequest,
	deleteLeaveRequest,
	approveLeaveRequest,
	rejectLeaveRequest,
};

export default leaveRequestService;
