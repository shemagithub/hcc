import apiClientInstance from "../apiClient";

export interface PerformanceReport {
	period: string;
	totalProjects: number;
	activeProjects: number;
	completedProjects: number;
	averageCompletion: number;
	onTimeDelivery: number;
	qualityScore: number;
	budgetEfficiency: number;
	metrics: {
		totalTasks: number;
		completedTasks: number;
		totalDeliverables: number;
		approvedDeliverables: number;
		totalReviews: number;
		approvedReviews: number;
		totalBudget: number;
		totalSpent: number;
	};
}

export interface DepartmentSummary {
	department: string;
	totalProjects: number;
	activeProjects: number;
	completedProjects: number;
	totalBudget: number;
	usedBudget: number;
	teamSize: number;
	averageQuality: number;
	metrics: {
		totalTasks: number;
		completedTasks: number;
		totalDeliverables: number;
		approvedDeliverables: number;
	};
}

export interface Metric {
	metric: string;
	target: number;
	actual: number;
	variance: number;
	status: "On Target" | "Below Target" | "Critical" | "Above Target";
}

export interface MetricsReport {
	metrics: Metric[];
	summary: {
		totalProjects: number;
		totalTasks: number;
		completedTasks: number;
		totalBudget: number;
		totalSpent: number;
		totalDeliverables: number;
		approvedDeliverables: number;
		totalReviews: number;
		approvedReviews: number;
	};
}

export interface ReportStats {
	projects: any;
	tasks: any;
	deliverables: any;
	expenses: any;
	reviews: any;
	quality: any;
	risks: any;
	issues: any;
}

export interface ReportQueryParams {
	projectId?: number;
	department?: string;
	startDate?: string;
	endDate?: string;
}

export interface ImplementationReport {
	generatedAt: string;
	project: {
		id: string;
		dbId: number;
		name: string;
		client: string;
		department?: string | null;
		manager?: string | null;
		status: string;
		priority?: string | null;
		progress?: number;
		budget?: number;
		spent?: number;
		startDate?: string | null;
		endDate?: string | null;
		location?: string | null;
		description?: string | null;
		teamSize?: number;
		assignedTo?: string | null;
	};
	implementation?: {
		id: string;
		dbId: number;
		title: string;
		status: string;
		progress?: number;
		budget?: number;
		spent?: number;
		startDate?: string | null;
		endDate?: string | null;
		priority?: string | null;
		description?: string | null;
	} | null;
	performance: {
		averageCompletion: number;
		onTimeDelivery: number;
		qualityScore: number;
		budgetEfficiency: number;
		timePerformance: number;
		costPerformance: number;
		clientSatisfaction: number;
		totals: {
			totalTasks: number;
			completedTasks: number;
			totalDeliverables: number;
			approvedDeliverables: number;
			totalReviews: number;
			approvedReviews: number;
			totalBudget: number;
			totalSpent: number;
		};
	};
	stats: ReportStats & {
		workReports?: { total: number; submitted: number; approved: number };
		fieldReports?: { total: number; submitted: number; approved: number };
		deliverableReports?: number;
	};
	team: Array<{
		name?: string;
		email?: string;
		role?: string;
		status?: string;
		position?: string;
		department?: string;
	}>;
	tasks: Array<{
		id?: string;
		title?: string;
		status?: string;
		priority?: string;
		assignee?: string;
		dueDate?: string;
		progress?: number;
	}>;
	deliverables: Array<{
		id?: string;
		title?: string;
		category?: string;
		status?: string;
		dueDate?: string;
		submittedBy?: string;
	}>;
	expenses: Array<{
		id?: string;
		category?: string;
		description?: string;
		amount?: number;
		currency?: string;
		status?: string;
		date?: string;
		submittedBy?: string;
	}>;
	risks: Array<{
		id?: string;
		title?: string;
		severity?: string;
		status?: string;
		probability?: string;
		impact?: string;
	}>;
	issues: Array<{ id?: string; title?: string; severity?: string; status?: string; reportedBy?: string }>;
	workReports: Array<{
		id?: string;
		staffName?: string;
		reportType?: string;
		reportDate?: string;
		status?: string;
		summary?: string;
	}>;
	fieldReports: Array<{
		id?: string;
		staffName?: string;
		siteLocation?: string;
		reportDate?: string;
		status?: string;
		workPerformed?: string;
	}>;
	reviews: Array<{ id?: string; title?: string; status?: string; reviewDate?: string; reviewer?: string }>;
}

async function parseExportBlob(blob: Blob): Promise<Blob> {
	if (blob.type.includes("json") || blob.type.includes("text/plain")) {
		const text = await blob.text();
		try {
			const parsed = JSON.parse(text);
			throw new Error(parsed.message || "Failed to export report");
		} catch (error: any) {
			if (error.message && error.message !== "Unexpected token") {
				throw error;
			}
			throw new Error(text || "Failed to export report");
		}
	}
	return blob;
}

const projectReportService = {
	// Get Performance Report
	async getPerformanceReport(params?: ReportQueryParams): Promise<PerformanceReport> {
		try {
			const response = await apiClientInstance.get<{ success: boolean; data: PerformanceReport }>(
				"/reports/project/performance",
				{ params },
			);
			// apiClientInstance returns response.data directly
			if (response.success && response.data) {
				return response.data;
			}
			throw new Error(response.message || "Failed to fetch performance report");
		} catch (error: any) {
			console.error("Error fetching performance report:", error);
			throw new Error(error.response?.data?.message || error.message || "Failed to fetch performance report");
		}
	},

	// Get Department Summary
	async getDepartmentSummary(params?: ReportQueryParams): Promise<DepartmentSummary> {
		try {
			const response = await apiClientInstance.get<{ success: boolean; data: DepartmentSummary }>(
				"/reports/project/department",
				{ params },
			);
			if (response.success && response.data) {
				return response.data;
			}
			throw new Error(response.message || "Failed to fetch department summary");
		} catch (error: any) {
			console.error("Error fetching department summary:", error);
			throw new Error(error.response?.data?.message || error.message || "Failed to fetch department summary");
		}
	},

	// Get Metrics Report
	async getMetricsReport(params?: ReportQueryParams): Promise<MetricsReport> {
		try {
			const response = await apiClientInstance.get<{ success: boolean; data: MetricsReport }>(
				"/reports/project/metrics",
				{ params },
			);
			if (response.success && response.data) {
				return response.data;
			}
			throw new Error(response.message || "Failed to fetch metrics report");
		} catch (error: any) {
			console.error("Error fetching metrics report:", error);
			throw new Error(error.response?.data?.message || error.message || "Failed to fetch metrics report");
		}
	},

	// Get Report Statistics
	async getReportStats(params?: ReportQueryParams): Promise<ReportStats> {
		try {
			const response = await apiClientInstance.get<{ success: boolean; data: ReportStats }>("/reports/project/stats", {
				params,
			});
			if (response.success && response.data) {
				return response.data;
			}
			throw new Error(response.message || "Failed to fetch report stats");
		} catch (error: any) {
			console.error("Error fetching report stats:", error);
			throw new Error(error.response?.data?.message || error.message || "Failed to fetch report stats");
		}
	},

	async getImplementationReport(params: ReportQueryParams): Promise<ImplementationReport> {
		try {
			const response = await apiClientInstance.get<{ success: boolean; data: ImplementationReport; message?: string }>(
				"/reports/project/implementation",
				{ params },
			);
			if (response.success && response.data) {
				return response.data;
			}
			throw new Error(response.message || "Failed to fetch implementation report");
		} catch (error: any) {
			console.error("Error fetching implementation report:", error);
			throw new Error(error.response?.data?.message || error.message || "Failed to fetch implementation report");
		}
	},

	// Export Report
	async exportReport(
		type: "implementation" | "performance" | "department" | "metrics",
		format: "pdf" | "excel" | "csv",
		params?: ReportQueryParams,
	): Promise<Blob> {
		try {
			const blob = await apiClientInstance.getBlob("/reports/project/export", {
				params: { type, format, ...params },
			});
			return parseExportBlob(blob);
		} catch (error: any) {
			console.error("Error exporting report:", error);
			throw new Error(error.response?.data?.message || error.message || "Failed to export report");
		}
	},

	async downloadReport(
		type: "implementation" | "performance" | "department" | "metrics",
		format: "pdf" | "excel" | "csv",
		params?: ReportQueryParams,
		filename?: string,
	) {
		const blob = await projectReportService.exportReport(type, format, params);
		const extension = format === "pdf" ? "pdf" : "csv";
		const url = window.URL.createObjectURL(blob);
		const anchor = document.createElement("a");
		anchor.href = url;
		anchor.download = filename || `project-report-${Date.now()}.${extension}`;
		document.body.appendChild(anchor);
		anchor.click();
		window.URL.revokeObjectURL(url);
		document.body.removeChild(anchor);
	},
};

export default projectReportService;
