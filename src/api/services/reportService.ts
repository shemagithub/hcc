import { GLOBAL_CONFIG } from "@/global-config";
import apiClientInstance from "../apiClient";

export interface ReportResponse {
	success: boolean;
	data?: any;
	message?: string;
}

const exportProjectProgressReport = async (format: "pdf" | "excel"): Promise<Blob> => {
	try {
		const staffToken = localStorage.getItem("staffToken");
		const authToken = localStorage.getItem("authToken");
		const tokenData = staffToken || authToken;
		let token = "";
		if (tokenData) {
			try {
				const parsed = typeof tokenData === "string" ? JSON.parse(tokenData) : tokenData;
				token = parsed.accessToken || parsed || tokenData;
			} catch {
				token = tokenData;
			}
		}
		const apiUrl = GLOBAL_CONFIG.apiOrigin;
		const response = await fetch(`${apiUrl}/api/reports/progress?format=${format}`, {
			method: "GET",
			headers: {
				Authorization: `Bearer ${token}`,
				Accept:
					format === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
			},
		});

		if (!response.ok) {
			const errorText = await response.text();
			throw new Error(`Failed to generate report: ${response.statusText} - ${errorText}`);
		}

		const blob = await response.blob();
		return blob;
	} catch (error: any) {
		console.error("Error exporting project progress report:", error);
		throw new Error(error.message || "Failed to export report");
	}
};

const exportFuelTransportReport = async (format: "pdf" | "excel" | "csv"): Promise<Blob> => {
	try {
		const staffToken = localStorage.getItem("staffToken");
		const authToken = localStorage.getItem("authToken");
		const tokenData = staffToken || authToken;
		let token = "";
		if (tokenData) {
			try {
				const parsed = typeof tokenData === "string" ? JSON.parse(tokenData) : tokenData;
				token = parsed.accessToken || parsed || tokenData;
			} catch {
				token = tokenData;
			}
		}
		const apiUrl = GLOBAL_CONFIG.apiOrigin;
		const acceptHeader =
			format === "pdf"
				? "application/pdf"
				: format === "csv"
					? "text/csv"
					: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

		const response = await fetch(`${apiUrl}/api/reports/fuel-transport?format=${format}`, {
			method: "GET",
			headers: {
				Authorization: `Bearer ${token}`,
				Accept: acceptHeader,
			},
		});

		if (!response.ok) {
			const errorText = await response.text();
			throw new Error(`Failed to generate report: ${response.statusText} - ${errorText}`);
		}

		const blob = await response.blob();
		return blob;
	} catch (error: any) {
		console.error("Error exporting fuel transport report:", error);
		throw new Error(error.message || "Failed to export report");
	}
};

const exportFinancialReport = async (format: "pdf" | "excel"): Promise<Blob> => {
	try {
		const staffToken = localStorage.getItem("staffToken");
		const authToken = localStorage.getItem("authToken");
		const tokenData = staffToken || authToken;
		let token = "";
		if (tokenData) {
			try {
				const parsed = typeof tokenData === "string" ? JSON.parse(tokenData) : tokenData;
				token = parsed.accessToken || parsed || tokenData;
			} catch {
				token = tokenData;
			}
		}
		const apiUrl = GLOBAL_CONFIG.apiOrigin;
		const response = await fetch(`${apiUrl}/api/reports/financial?format=${format}`, {
			method: "GET",
			headers: {
				Authorization: `Bearer ${token}`,
				Accept:
					format === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
			},
		});

		if (!response.ok) {
			const errorText = await response.text();
			throw new Error(`Failed to generate report: ${response.statusText} - ${errorText}`);
		}

		const blob = await response.blob();
		return blob;
	} catch (error: any) {
		console.error("Error exporting financial report:", error);
		throw new Error(error.message || "Failed to export report");
	}
};

const exportDataReport = async (format: "pdf" | "excel" | "csv"): Promise<Blob> => {
	try {
		const staffToken = localStorage.getItem("staffToken");
		const authToken = localStorage.getItem("authToken");
		const tokenData = staffToken || authToken;
		let token = "";
		if (tokenData) {
			try {
				const parsed = typeof tokenData === "string" ? JSON.parse(tokenData) : tokenData;
				token = parsed.accessToken || parsed || tokenData;
			} catch {
				token = tokenData;
			}
		}
		const apiUrl = GLOBAL_CONFIG.apiOrigin;
		const acceptHeader =
			format === "pdf"
				? "application/pdf"
				: format === "csv"
					? "text/csv"
					: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

		const response = await fetch(`${apiUrl}/api/reports/export?format=${format}`, {
			method: "GET",
			headers: {
				Authorization: `Bearer ${token}`,
				Accept: acceptHeader,
			},
		});

		if (!response.ok) {
			const errorText = await response.text();
			throw new Error(`Failed to generate report: ${response.statusText} - ${errorText}`);
		}

		const blob = await response.blob();
		return blob;
	} catch (error: any) {
		console.error("Error exporting data report:", error);
		throw new Error(error.message || "Failed to export report");
	}
};

const reportService = {
	exportProjectProgressReport,
	exportFuelTransportReport,
	exportFinancialReport,
	exportDataReport,
};

export default reportService;
