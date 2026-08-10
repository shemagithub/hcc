import { apiClientInstance } from "@/api/apiClient";

export type FinanceReportFormat = "pdf" | "excel" | "csv";

export type FinanceReportPeriodType = "monthly" | "quarterly" | "yearly" | "custom";

export interface ExportFinanceReportParams {
	periodType: FinanceReportPeriodType;
	// Optional identifiers for specific periods – at the moment we just
	// forward them to the backend so it can use them now or in the future
	month?: string; // e.g. "2026-01"
	quarter?: string; // e.g. "2026-Q1"
	year?: string; // e.g. "2026"
	startDate?: string; // ISO date
	endDate?: string; // ISO date
	format?: FinanceReportFormat;
}

// Helper to trigger a browser download from a Blob
const triggerDownload = (blob: Blob, filename: string) => {
	const url = window.URL.createObjectURL(blob);
	const link = document.createElement("a");
	link.href = url;
	link.download = filename;
	document.body.appendChild(link);
	link.click();
	link.remove();
	window.URL.revokeObjectURL(url);
};

const exportFinancialReport = async (params: ExportFinanceReportParams): Promise<void> => {
	const { periodType, month, quarter, year, startDate, endDate, format = "pdf" } = params;

	const queryParams: Record<string, string> = {
		format,
		periodType,
	};

	if (month) queryParams.month = month;
	if (quarter) queryParams.quarter = quarter;
	if (year) queryParams.year = year;
	if (startDate) queryParams.startDate = startDate;
	if (endDate) queryParams.endDate = endDate;

	// We expect a file-like response from the backend
	const blob = await apiClientInstance.getBlob("/reports/financial", {
		params: queryParams,
	});

	const timestamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
	const extension = format === "excel" ? "xlsx" : format === "csv" ? "csv" : "pdf";
	const filename = `financial-${periodType}-report-${timestamp}.${extension}`;

	triggerDownload(blob, filename);
};

const financeReportsService = {
	exportFinancialReport,
};

export default financeReportsService;
