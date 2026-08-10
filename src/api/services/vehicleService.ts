import apiClient from "../apiClient";

export interface Vehicle {
	id: string;
	dbId?: number;
	plateNumber: string;
	brand: string;
	model: string;
	year: number;
	fuelType: "gasoline" | "diesel" | "electric" | "hybrid";
	status: "in_use" | "available" | "under_maintenance" | "out_of_service";
	assignedDriver?: string;
	assignedProject?: string;
	mileage: number;
	lastService?: string;
	nextService?: string;
	insuranceExpiry?: string;
	registrationExpiry?: string;
	capacity?: string;
	fuelCapacity?: string;
	avgFuelConsumption?: string;
	notes?: string;
	createdAt?: string;
	updatedAt?: string;
}

export interface CreateVehicleRequest {
	vehicleId?: string;
	plateNumber: string;
	brand: string;
	model: string;
	year: number;
	fuelType?: "gasoline" | "diesel" | "electric" | "hybrid";
	status?: "in_use" | "available" | "under_maintenance" | "out_of_service";
	assignedDriver?: string;
	assignedProject?: string;
	mileage?: number;
	lastService?: string;
	nextService?: string;
	insuranceExpiry?: string;
	registrationExpiry?: string;
	capacity?: string;
	fuelCapacity?: string;
	avgFuelConsumption?: string;
	notes?: string;
}

export interface UpdateVehicleRequest {
	plateNumber?: string;
	brand?: string;
	model?: string;
	year?: number;
	fuelType?: "gasoline" | "diesel" | "electric" | "hybrid";
	status?: "in_use" | "available" | "under_maintenance" | "out_of_service";
	assignedDriver?: string;
	assignedProject?: string;
	mileage?: number;
	lastService?: string;
	nextService?: string;
	insuranceExpiry?: string;
	registrationExpiry?: string;
	capacity?: string;
	fuelCapacity?: string;
	avgFuelConsumption?: string;
	notes?: string;
}

export interface VehicleQueryParams {
	search?: string;
	status?: string;
	fuelType?: string;
	page?: number;
	limit?: number;
}

export interface VehicleListResponse {
	success: boolean;
	data: Vehicle[];
	pagination: {
		page: number;
		limit: number;
		total: number;
	};
	stats: {
		total: number;
		inUse: number;
		available: number;
		underMaintenance: number;
		outOfService: number;
	};
}

export interface VehicleResponse {
	success: boolean;
	data: Vehicle;
	message?: string;
}

const createVehicle = async (data: CreateVehicleRequest): Promise<VehicleResponse> => {
	try {
		const response = await apiClient.post("/vehicles", data);
		return response;
	} catch (error: any) {
		console.error("Error creating vehicle:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 400) {
			throw new Error(error.response.data?.message || "Invalid data provided. Please check your input.");
		} else if (error.response?.status === 409) {
			throw new Error("Plate number already exists. Please use a different plate number.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to create vehicle. Please try again.");
		}
	}
};

const getVehicles = async (params?: VehicleQueryParams): Promise<VehicleListResponse> => {
	try {
		const response = await apiClient.get("/vehicles", { params });
		return response;
	} catch (error: any) {
		console.error("Error fetching vehicles:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to fetch vehicles. Please try again.");
		}
	}
};

const getVehicleById = async (id: string | number): Promise<VehicleResponse> => {
	try {
		const response = await apiClient.get(`/vehicles/${id}`);
		return response;
	} catch (error: any) {
		console.error("Error fetching vehicle:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 404) {
			throw new Error("Vehicle not found.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to fetch vehicle. Please try again.");
		}
	}
};

const updateVehicle = async (id: string | number, data: UpdateVehicleRequest): Promise<VehicleResponse> => {
	try {
		const response = await apiClient.put(`/vehicles/${id}`, data);
		return response;
	} catch (error: any) {
		console.error("Error updating vehicle:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 404) {
			throw new Error("Vehicle not found.");
		} else if (error.response?.status === 400) {
			throw new Error(error.response.data?.message || "Invalid data provided. Please check your input.");
		} else if (error.response?.status === 409) {
			throw new Error("Plate number already exists. Please use a different plate number.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to update vehicle. Please try again.");
		}
	}
};

const deleteVehicle = async (id: string | number): Promise<{ success: boolean; message: string }> => {
	try {
		const response = await apiClient.delete(`/vehicles/${id}`);
		return response;
	} catch (error: any) {
		console.error("Error deleting vehicle:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else if (error.response?.status === 404) {
			throw new Error("Vehicle not found.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to delete vehicle. Please try again.");
		}
	}
};

const getVehicleStats = async (): Promise<{ success: boolean; data: VehicleListResponse["stats"] }> => {
	try {
		const response = await apiClient.get("/vehicles/stats");
		return response;
	} catch (error: any) {
		console.error("Error fetching vehicle stats:", error);
		if (error.code === "ERR_NETWORK") {
			throw new Error("Unable to connect to server. Please check your internet connection and try again.");
		} else {
			throw new Error(error.response?.data?.message || "Failed to fetch vehicle statistics. Please try again.");
		}
	}
};

const vehicleService = {
	createVehicle,
	getVehicles,
	getVehicleById,
	updateVehicle,
	deleteVehicle,
	getVehicleStats,
};

export default vehicleService;
