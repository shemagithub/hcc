import { GLOBAL_CONFIG } from "@/global-config";

const API_BASE_URL = GLOBAL_CONFIG.apiBaseUrl;

export interface CreateDepartmentRequest {
	name: string;
	description: string;
	departmentCode: string;
	location: string;
	budget?: number;
	phone?: string;
	email?: string;
	website?: string;
	status?: "active" | "inactive";
	notes?: string;
}

export interface Department {
	id: number;
	name: string;
	description: string;
	departmentCode: string;
	location: string;
	budget?: number;
	phone?: string;
	email?: string;
	website?: string;
	status: "active" | "inactive";
	notes?: string;
	createdAt: string;
	updatedAt: string;
}

export interface ApiResponse<T> {
	success: boolean;
	message: string;
	data?: T;
	error?: string;
}

export interface DepartmentListResponse {
	success: boolean;
	data: Department[];
	pagination: {
		page: number;
		limit: number;
		total: number;
	};
	stats: {
		total: number;
		active: number;
		inactive: number;
		totalBudget: number;
	};
}

class DepartmentService {
	private async makeRequest<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
		const url = `${API_BASE_URL}${endpoint}`;

		const defaultOptions: RequestInit = {
			headers: {
				"Content-Type": "application/json",
			},
		};

		const response = await fetch(url, { ...defaultOptions, ...options });

		if (!response.ok) {
			const errorData = await response.json().catch(() => ({}));
			throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
		}

		return response.json();
	}

	// Create a new department
	async createDepartment(data: CreateDepartmentRequest): Promise<ApiResponse<Department>> {
		return this.makeRequest<ApiResponse<Department>>("/departments", {
			method: "POST",
			body: JSON.stringify(data),
		});
	}

	// Get all departments
	async getDepartments(params?: {
		search?: string;
		status?: string;
		location?: string;
		page?: number;
		limit?: number;
	}): Promise<DepartmentListResponse> {
		try {
			console.log("Fetching departments with params:", params);
			const searchParams = new URLSearchParams();

			if (params?.search) searchParams.append("search", params.search);
			if (params?.status) searchParams.append("status", params.status);
			if (params?.location) searchParams.append("location", params.location);
			if (params?.page) searchParams.append("page", params.page.toString());
			if (params?.limit) searchParams.append("limit", params.limit.toString());

			const queryString = searchParams.toString();
			const endpoint = queryString ? `/departments?${queryString}` : "/departments";

			const result = await this.makeRequest<DepartmentListResponse>(endpoint);
			console.log("Departments fetched successfully:", result);
			return result;
		} catch (error) {
			console.error("Error fetching departments:", error);
			throw error;
		}
	}

	// Get department by ID
	async getDepartmentById(id: number): Promise<ApiResponse<Department>> {
		return this.makeRequest<ApiResponse<Department>>(`/departments/${id}`);
	}

	// Update department
	async updateDepartment(id: number, data: Partial<CreateDepartmentRequest>): Promise<ApiResponse<Department>> {
		return this.makeRequest<ApiResponse<Department>>(`/departments/${id}`, {
			method: "PUT",
			body: JSON.stringify(data),
		});
	}

	// Delete department
	async deleteDepartment(id: number): Promise<ApiResponse<void>> {
		return this.makeRequest<ApiResponse<void>>(`/departments/${id}`, {
			method: "DELETE",
		});
	}

	// Get department statistics
	async getDepartmentStats(): Promise<
		ApiResponse<{
			total: number;
			active: number;
			inactive: number;
			totalBudget: number;
		}>
	> {
		return this.makeRequest<
			ApiResponse<{
				total: number;
				active: number;
				inactive: number;
				totalBudget: number;
			}>
		>("/departments/stats");
	}

	// Check if department code exists
	async checkDepartmentCode(
		code: string,
		excludeId?: number,
	): Promise<
		ApiResponse<{
			exists: boolean;
			message: string;
		}>
	> {
		const endpoint = excludeId
			? `/departments/check-code/${code}?excludeId=${excludeId}`
			: `/departments/check-code/${code}`;

		return this.makeRequest<
			ApiResponse<{
				exists: boolean;
				message: string;
			}>
		>(endpoint);
	}
}

export const departmentService = new DepartmentService();
export default departmentService;
