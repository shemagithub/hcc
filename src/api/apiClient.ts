import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse } from "axios";
import { GLOBAL_CONFIG } from "@/global-config";

const API_BASE_URL = GLOBAL_CONFIG.apiBaseUrl;

/** Low-level Axios instance (use apiClient for normal JSON API calls). */
const axiosInstance: AxiosInstance = axios.create({
	baseURL: API_BASE_URL,
	timeout: 30000,
	headers: {
		"Content-Type": "application/json",
	},
});

axiosInstance.interceptors.request.use(
	(config) => {
		const staffToken = localStorage.getItem("staffToken");
		const authToken = localStorage.getItem("authToken");
		const token = staffToken || authToken;

		if (token) {
			try {
				const parsedToken = typeof token === "string" ? JSON.parse(token) : token;
				const accessToken = parsedToken.accessToken || parsedToken;
				config.headers.Authorization = `Bearer ${accessToken}`;
			} catch {
				console.warn("Invalid token format in localStorage");
			}
		}
		return config;
	},
	(error) => Promise.reject(error),
);

axiosInstance.interceptors.response.use(
	(response: AxiosResponse) => response,
	(error) => {
		if (error.code === "ECONNABORTED") {
			error.message = "The API server did not respond in time. Check that the backend is running and reachable.";
		} else if (!error.response && error.request) {
			error.message =
				"Cannot reach the API server. Verify VITE_API_PROXY_TARGET / VITE_API_BASE_URL and that the backend is running.";
		}

		if (error.response?.status === 401) {
			localStorage.removeItem("authToken");
			localStorage.removeItem("staffToken");
			localStorage.removeItem("staffInfo");
			localStorage.removeItem("userStore");
			window.location.href = "/auth/login";
		}

		const serverMessage = error.response?.data?.message;
		if (serverMessage && typeof serverMessage === "string") {
			error.message = serverMessage;
		}

		return Promise.reject(error);
	},
);

class APIClient {
	private client: AxiosInstance;

	constructor(client: AxiosInstance) {
		this.client = client;
	}

	async get<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T> {
		const response = await this.client.get<T>(url, config);
		return response.data;
	}

	async post<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
		const response = await this.client.post<T>(url, data, config);
		return response.data;
	}

	async put<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
		const response = await this.client.put<T>(url, data, config);
		return response.data;
	}

	async delete<T = unknown>(url: string, config?: AxiosRequestConfig): Promise<T> {
		const response = await this.client.delete<T>(url, config);
		return response.data;
	}

	async patch<T = unknown>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
		const response = await this.client.patch<T>(url, data, config);
		return response.data;
	}

	async request<T = unknown>(config: AxiosRequestConfig): Promise<T> {
		const response = await this.client.request<T>(config);
		return response.data;
	}

	async getBlob(url: string, config?: AxiosRequestConfig): Promise<Blob> {
		const response = await this.client.get<Blob>(url, {
			...config,
			responseType: "blob",
		});
		return response.data;
	}
}

/** Unwrapped JSON API client — each method returns the backend response body directly. */
const apiClient = new APIClient(axiosInstance);

export { apiClient, axiosInstance };
/** @deprecated Use `apiClient` (same instance). */
export const apiClientInstance = apiClient;

export default apiClient;
