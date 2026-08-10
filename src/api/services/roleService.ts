import apiClient from "../apiClient";

export interface CreateRoleRequest {
	name: string;
	description: string;
	permissions?: string[];
	controlPanel?: string | null;
	isSystem?: boolean;
	status?: "active" | "inactive";
	notes?: string;
}

export interface Role {
	id: number;
	name: string;
	description: string;
	permissions: string[];
	controlPanel?: string | null;
	isSystem?: boolean;
	userCount?: number;
	status: "active" | "inactive";
	notes?: string;
	createdAt: string;
	updatedAt: string;
	departmentId?: number;
	departmentName?: string;
	departmentCode?: string;
}

export interface ApiResponse<T> {
	success: boolean;
	message?: string;
	data?: T;
	error?: string;
}

export interface RoleListResponse {
	success: boolean;
	data: Role[];
	pagination: {
		page: number;
		limit: number;
		total: number;
	};
	stats: {
		total: number;
		active: number;
		inactive: number;
	};
}

// Create a new role
const createRole = async (data: CreateRoleRequest): Promise<ApiResponse<Role>> => {
	try {
		const response = await apiClient.post("/roles", data);
		// apiClient.post returns response.data which is the backend response
		return response as ApiResponse<Role>;
	} catch (error: any) {
		console.error("Error creating role:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 400) {
			throw new Error(error.response.data?.message || "Invalid data provided. Please check your input.");
		} else if (error.response?.status === 409) {
			throw new Error("Role name already exists. Please use a different name.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to create role. Please try again.");
		}
	}
};

// Get all roles
const getRoles = async (params?: {
	search?: string;
	status?: string;
	page?: number;
	limit?: number;
}): Promise<RoleListResponse> => {
	try {
		const response = await apiClient.get("/roles", { params });
		// apiClient.get returns response.data which is the backend response
		// Handle both cases: full Axios response or just the data
		if (response && typeof response === "object" && "data" in response && "status" in response) {
			return (response as any).data;
		}
		return response as RoleListResponse;
	} catch (error: any) {
		console.error("Error fetching roles:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch roles. Please try again.");
	}
};

// Get role by ID
const getRoleById = async (id: number): Promise<ApiResponse<Role>> => {
	try {
		const response = await apiClient.get(`/roles/${id}`);
		if (response && typeof response === "object" && "data" in response && "status" in response) {
			return (response as any).data;
		}
		return response as ApiResponse<Role>;
	} catch (error: any) {
		console.error("Error fetching role:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch role. Please try again.");
	}
};

// Update role
const updateRole = async (id: number, data: Partial<CreateRoleRequest>): Promise<ApiResponse<Role>> => {
	try {
		const response = await apiClient.put(`/roles/${id}`, data);
		if (response && typeof response === "object" && "data" in response && "status" in response) {
			return (response as any).data;
		}
		return response as ApiResponse<Role>;
	} catch (error: any) {
		console.error("Error updating role:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 400) {
			throw new Error(error.response.data?.message || "Invalid data provided.");
		} else if (error.response?.status === 409) {
			throw new Error("Role name already exists. Please use a different name.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to update role.");
		}
	}
};

// Delete role
const deleteRole = async (id: number): Promise<ApiResponse<void>> => {
	try {
		const response = await apiClient.delete(`/roles/${id}`);
		if (response && typeof response === "object" && "data" in response && "status" in response) {
			return (response as any).data;
		}
		return response as ApiResponse<void>;
	} catch (error: any) {
		console.error("Error deleting role:", error);
		throw new Error(error.response?.data?.message || "Failed to delete role.");
	}
};

// Get role statistics
const getRoleStats = async (): Promise<
	ApiResponse<{
		total: number;
		active: number;
		inactive: number;
	}>
> => {
	try {
		const response = await apiClient.get("/roles/stats");
		if (response && typeof response === "object" && "data" in response && "status" in response) {
			return (response as any).data;
		}
		return response as ApiResponse<{
			total: number;
			active: number;
			inactive: number;
		}>;
	} catch (error: any) {
		console.error("Error fetching role stats:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch role statistics.");
	}
};

// Check if role name exists
const checkRoleName = async (
	name: string,
	excludeId?: number,
): Promise<
	ApiResponse<{
		exists: boolean;
		message: string;
	}>
> => {
	try {
		const endpoint = excludeId
			? `/roles/check-name/${encodeURIComponent(name)}?excludeId=${excludeId}`
			: `/roles/check-name/${encodeURIComponent(name)}`;

		const response = await apiClient.get(endpoint);
		if (response && typeof response === "object" && "data" in response && "status" in response) {
			return (response as any).data;
		}
		return response as ApiResponse<{
			exists: boolean;
			message: string;
		}>;
	} catch (error: any) {
		console.error("Error checking role name:", error);
		throw new Error(error.response?.data?.message || "Failed to check role name.");
	}
};

// Check if role name exists
const getPermissionCatalog = async (): Promise<ApiResponse<any>> => {
	try {
		const response = await apiClient.get("/roles/catalog");
		if (response && typeof response === "object" && "data" in response && "status" in response) {
			return (response as any).data;
		}
		return response as ApiResponse<any>;
	} catch (error: any) {
		console.error("Error fetching permission catalog:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch permission catalog.");
	}
};

const getMyAccess = async (): Promise<ApiResponse<any>> => {
	try {
		const response = await apiClient.get("/roles/my-access");
		if (response && typeof response === "object" && "data" in response && "status" in response) {
			return (response as any).data;
		}
		return response as ApiResponse<any>;
	} catch (error: any) {
		console.error("Error fetching access permissions:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch access permissions.");
	}
};

export default {
	createRole,
	getRoles,
	getRoleById,
	updateRole,
	deleteRole,
	getRoleStats,
	checkRoleName,
	getPermissionCatalog,
	getMyAccess,
};
