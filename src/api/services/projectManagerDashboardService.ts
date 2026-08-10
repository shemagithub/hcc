import apiClient from "../apiClient";

export interface DashboardAlert {
	id: string;
	type: "urgent" | "warning" | "info";
	message: string;
	link?: string;
	time?: string;
}

export interface ProjectManagerDashboardData {
	staff: {
		id: number;
		firstName: string;
		lastName: string;
		email: string;
		role?: string;
		position?: string;
		departmentId?: number | null;
	};
	stats: {
		totalProjects: number;
		activeProjects: number;
		delayedProjects: number;
		onTrackProjects: number;
		pendingApprovals: number;
		overdueTasks: number;
		openTasks: number;
		activeRisks: number;
		activeIssues: number;
		pendingWorkReports: number;
		alertCount: number;
		averageProgress: number;
		completedTasks: number;
		totalTasks: number;
	};
	charts: {
		projectStatus: Array<{ label: string; value: number }>;
		taskPriority: Array<{ label: string; value: number }>;
		progressTrend: Array<{ label: string; value: number }>;
	};
	projects: Array<{
		id: string;
		dbId: number;
		name: string;
		client?: string;
		status: string;
		statusLabel: string;
		progress: number;
		priority?: string;
		endDate?: string;
		projectRole?: string;
		canManage?: boolean;
		routeId: number | string;
	}>;
	tasks: Array<{
		id: string;
		dbId?: number;
		title: string;
		projectId?: number;
		projectName?: string;
		assignee?: string;
		dueDate?: string;
		priority?: string;
		status?: string;
		statusLabel?: string;
		isOverdue?: boolean;
	}>;
	deliverables: Array<{
		id: string;
		dbId?: number;
		title: string;
		category?: string;
		projectId?: number;
		projectName?: string;
		status?: string;
		statusLabel?: string;
		submissionDate?: string;
		priority?: string;
	}>;
	risks: Array<{
		id: string;
		dbId?: number;
		title: string;
		projectId?: number;
		projectName?: string;
		severity?: string;
		status?: string;
		statusLabel?: string;
	}>;
	alerts: DashboardAlert[];
}

const projectManagerDashboardService = {
	async getDashboard() {
		const response = await apiClient.get<{ success: boolean; data: ProjectManagerDashboardData; message?: string }>(
			"/project-manager/dashboard",
		);
		if (response.success && response.data) {
			return response.data;
		}
		throw new Error(response.message || "Failed to load project manager dashboard");
	},
};

export default projectManagerDashboardService;
