import apiClient from "../apiClient";

export interface StaffUser {
	id: number;
	firstName: string;
	lastName: string;
	email: string;
	phone?: string;
	department: string;
	departmentId?: number;
	departmentName?: string;
	departmentCode?: string;
	position: string;
	role: string;
	controlPanel?: string;
	status: "active" | "inactive" | "pending";
	notes?: string;
	joinDate?: string; // Deprecated: use createdAt instead
	lastLogin?: string;
	profileImage?: string;
	avatar?: string; // Keep for backward compatibility
	createdAt: string;
	updatedAt: string;
	// Password information
	hasPassword?: boolean;
	passwordLastChanged?: string;
	passwordStrength?: string;
}

export interface CreateStaffRequest {
	firstName: string;
	lastName: string;
	email: string;
	phone?: string;
	password: string;
	department: string;
	departmentId?: number;
	position: string;
	role: string; // Updated to accept any string from database
	controlPanel?: string;
	status: "active" | "inactive" | "pending";
	notes?: string;
	profileImage?: string;
	avatar?: string; // Keep for backward compatibility
}

export interface UpdateStaffRequest {
	firstName?: string;
	lastName?: string;
	email?: string;
	phone?: string;
	department?: string;
	departmentId?: number;
	position?: string;
	role?: "admin" | "manager" | "employee" | "viewer" | "project_manager" | "team_lead" | string;
	controlPanel?: string;
	status?: "active" | "inactive" | "pending";
	notes?: string;
	profileImage?: string;
	avatar?: string; // Keep for backward compatibility
}

export interface StaffQueryParams {
	search?: string;
	role?: string;
	status?: string;
	department?: string;
	page?: number;
	limit?: number;
}

export interface StaffListResponse {
	staff: StaffUser[];
	total: number;
	page: number;
	limit: number;
}

export interface StaffResponse {
	data: StaffUser;
}

export interface StaffStatsResponse {
	data: {
		total: number;
		active: number;
		pending: number;
		inactive: number;
		byRole: Record<string, number>;
		byDepartment: Record<string, number>;
	};
}

export enum StaffApi {
	Staff = "/staff",
	Stats = "/staff/stats",
}

// Staff API service functions
const createStaff = async (data: CreateStaffRequest) => {
	try {
		console.log("Creating staff with data:", data);

		// Remove profileImage from logging to avoid cluttering console
		const logData = { ...data };
		if (logData.profileImage) {
			logData.profileImage = "[BASE64_IMAGE_DATA]";
		}
		console.log("Creating staff with data (image data hidden):", logData);

		const response = await apiClient.post("/staff", data);
		console.log("Staff created successfully:", response);
		return response;
	} catch (error: any) {
		console.error("Error creating staff:", error);

		// Provide more specific error messages
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 413) {
			throw new Error("Image file is too large. Please use a smaller image or compress it.");
		} else if (error.response?.status === 400) {
			throw new Error(error.response.data?.message || "Invalid data provided. Please check your input.");
		} else if (error.response?.status === 409) {
			throw new Error("Email already exists. Please use a different email address.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to create staff member. Please try again.");
		}
	}
};

const getStaffList = async (params?: StaffQueryParams) => {
	return apiClient.get("/staff", { params });
};

const getStaffStats = async () => {
	return apiClient.get("/staff/stats");
};

const getStaffById = async (id: number) => {
	try {
		return await apiClient.get(`/staff/${id}`);
	} catch (error: any) {
		console.error("Error fetching staff by ID:", error);
		if (error.response?.status === 404) {
			throw new Error("Staff member not found");
		}
		throw new Error(error.response?.data?.message || "Failed to fetch staff member");
	}
};

const updateStaff = async (id: number, data: UpdateStaffRequest) => {
	try {
		return await apiClient.put(`/staff/${id}`, data);
	} catch (error: any) {
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 413) {
			throw new Error("Image file is too large. Please choose a smaller image.");
		} else if (error.response?.status === 400) {
			throw new Error(error.response.data?.message || "Invalid data provided.");
		} else if (error.response?.status === 409) {
			throw new Error("Email already exists. Please use a different email address.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to update staff member.");
		}
	}
};

const deleteStaff = async (id: number) => {
	return apiClient.delete(`/staff/${id}`);
};

const checkEmail = async (email: string, excludeId?: number) => {
	return apiClient.get(`/staff/check-email/${email}`, {
		params: excludeId ? { excludeId } : {},
	});
};

const authenticateStaff = async (email: string, password: string) => {
	return apiClient.post("/staff/authenticate", { email, password });
};

const resetPassword = async (id: number, newPassword: string) => {
	return apiClient.post(`/staff/${id}/reset-password`, { newPassword });
};

export default {
	createStaff,
	getStaffList,
	getStaffStats,
	getStaffById,
	updateStaff,
	deleteStaff,
	checkEmail,
	authenticateStaff,
	resetPassword,
};
