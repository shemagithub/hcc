import apiClient from "../apiClient";

export interface Client {
	id: string;
	dbId?: number;
	name: string;
	company: string;
	email: string;
	phone?: string;
	address?: string;
	status: "active" | "inactive" | "pending";
	projectsAssigned: number;
	lastContact?: string;
	accessLevel: "no_access" | "limited_access" | "full_access";
	portalSettings: {
		canViewReports: boolean;
		canViewTimelines: boolean;
		canViewInvoices: boolean;
		canDownloadFiles: boolean;
	};
	notes?: string;
	createdAt?: string;
	updatedAt?: string;
}

export interface CreateClientRequest {
	clientId?: string;
	name: string;
	company: string;
	email: string;
	phone?: string;
	address?: string;
	status?: "active" | "inactive" | "pending";
	projectsAssigned?: number;
	lastContact?: string;
	accessLevel?: "no_access" | "limited_access" | "full_access";
	canViewReports?: boolean;
	canViewTimelines?: boolean;
	canViewInvoices?: boolean;
	canDownloadFiles?: boolean;
	notes?: string;
}

export interface UpdateClientRequest {
	name?: string;
	company?: string;
	email?: string;
	phone?: string;
	address?: string;
	status?: "active" | "inactive" | "pending";
	projectsAssigned?: number;
	lastContact?: string;
	accessLevel?: "no_access" | "limited_access" | "full_access";
	canViewReports?: boolean;
	canViewTimelines?: boolean;
	canViewInvoices?: boolean;
	canDownloadFiles?: boolean;
	notes?: string;
}

export interface ClientQueryParams {
	search?: string;
	status?: string;
	accessLevel?: string;
	page?: number;
	limit?: number;
}

export interface ClientListResponse {
	success: boolean;
	data: Client[];
	pagination: {
		page: number;
		limit: number;
		total: number;
	};
	stats: {
		total: number;
		active: number;
		inactive: number;
		pending: number;
		totalProjects: number;
	};
}

export interface ClientResponse {
	success: boolean;
	data: Client;
	message?: string;
}

const createClient = async (data: CreateClientRequest): Promise<ClientResponse> => {
	try {
		const response = await apiClient.post("/clients", data);
		return response;
	} catch (error: any) {
		console.error("Error creating client:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 400) {
			throw new Error(error.response.data?.message || "Invalid data provided. Please check your input.");
		} else if (error.response?.status === 409) {
			throw new Error("Email already exists. Please use a different email address.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to create client. Please try again.");
		}
	}
};

const getClients = async (params?: ClientQueryParams): Promise<ClientListResponse> => {
	try {
		const response = await apiClient.get("/clients", { params });
		return response;
	} catch (error: any) {
		console.error("Error fetching clients:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to fetch clients. Please try again.");
		}
	}
};

const getClientById = async (id: string | number): Promise<ClientResponse> => {
	try {
		const response = await apiClient.get(`/clients/${id}`);
		return response;
	} catch (error: any) {
		console.error("Error fetching client:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 404) {
			throw new Error("Client not found.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to fetch client. Please try again.");
		}
	}
};

const updateClient = async (id: string | number, data: UpdateClientRequest): Promise<ClientResponse> => {
	try {
		const response = await apiClient.put(`/clients/${id}`, data);
		return response;
	} catch (error: any) {
		console.error("Error updating client:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 404) {
			throw new Error("Client not found.");
		} else if (error.response?.status === 400) {
			throw new Error(error.response.data?.message || "Invalid data provided. Please check your input.");
		} else if (error.response?.status === 409) {
			throw new Error("Email already exists. Please use a different email address.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to update client. Please try again.");
		}
	}
};

const deleteClient = async (id: string | number): Promise<{ success: boolean; message: string }> => {
	try {
		const response = await apiClient.delete(`/clients/${id}`);
		return response;
	} catch (error: any) {
		console.error("Error deleting client:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 404) {
			throw new Error("Client not found.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to delete client. Please try again.");
		}
	}
};

const getClientStats = async (): Promise<{ success: boolean; data: ClientListResponse["stats"] }> => {
	try {
		const response = await apiClient.get("/clients/stats");
		return response;
	} catch (error: any) {
		console.error("Error fetching client stats:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to fetch client statistics. Please try again.");
		}
	}
};

const clientService = {
	createClient,
	getClients,
	getClientById,
	updateClient,
	deleteClient,
	getClientStats,
};

export default clientService;
