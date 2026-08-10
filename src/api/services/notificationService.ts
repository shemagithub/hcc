import apiClient from "../apiClient";
import { unwrapApiData } from "../apiResponse";

export interface Notification {
	id: string;
	dbId?: number;
	recipientId: number;
	recipientName?: string;
	title: string;
	message: string;
	type: "info" | "success" | "warning" | "urgent" | "error";
	category:
		| "task"
		| "deliverable"
		| "review"
		| "expense"
		| "meeting"
		| "risk"
		| "issue"
		| "project"
		| "system"
		| "other";
	priority: "low" | "medium" | "high" | "urgent";
	status: "unread" | "read" | "archived";
	isRead: boolean;
	readAt?: string;
	projectId?: number;
	projectName?: string;
	projectCode?: string;
	relatedItemType?: string;
	relatedItemId?: number;
	actionUrl?: string;
	metadata?: any;
	createdBy?: number;
	createdByName?: string;
	createdAt: string;
	updatedAt: string;
}

export interface NotificationStats {
	total: number;
	unread: number;
	read: number;
	archived: number;
	urgent: number;
	warning: number;
	success: number;
	info: number;
	urgentPriority: number;
	highPriority: number;
}

export interface NotificationListResponse {
	success: boolean;
	data: Notification[];
	pagination: {
		page: number;
		limit: number;
		total: number;
	};
	stats: NotificationStats;
}

export interface NotificationQueryParams {
	status?: "unread" | "read" | "archived" | "all";
	isRead?: boolean;
	type?: "info" | "success" | "warning" | "urgent" | "error";
	category?:
		| "task"
		| "deliverable"
		| "review"
		| "expense"
		| "meeting"
		| "risk"
		| "issue"
		| "project"
		| "system"
		| "other";
	priority?: "low" | "medium" | "high" | "urgent";
	projectId?: number;
	search?: string;
	page?: number;
	limit?: number;
}

const notificationService = {
	async getNotifications(params?: NotificationQueryParams): Promise<NotificationListResponse> {
		return apiClient.get<NotificationListResponse>("/notifications", { params });
	},

	async getNotificationById(id: string | number): Promise<Notification> {
		const response = await apiClient.get<{ success: boolean; data: Notification }>(`/notifications/${id}`);
		return unwrapApiData(response);
	},

	async markAsRead(id: string | number): Promise<Notification> {
		const response = await apiClient.post<{ success: boolean; data: Notification }>(`/notifications/${id}/read`);
		return unwrapApiData(response);
	},

	async markAllAsRead(): Promise<{ count: number }> {
		const response = await apiClient.post<{ success: boolean; count: number }>("/notifications/mark-all-read");
		return { count: response.count ?? 0 };
	},

	async updateNotification(id: string | number, data: Partial<Notification>): Promise<Notification> {
		const response = await apiClient.put<{ success: boolean; data: Notification }>(`/notifications/${id}`, data);
		return unwrapApiData(response);
	},

	async deleteNotification(id: string | number): Promise<void> {
		await apiClient.delete(`/notifications/${id}`);
	},

	async getNotificationStats(): Promise<NotificationStats> {
		const response = await apiClient.get<{ success: boolean; data: NotificationStats }>("/notifications/stats");
		return unwrapApiData(response);
	},

	async createNotification(data: {
		recipientId: number;
		recipientName?: string;
		title: string;
		message: string;
		type?: "info" | "success" | "warning" | "urgent" | "error";
		category?:
			| "task"
			| "deliverable"
			| "review"
			| "expense"
			| "meeting"
			| "risk"
			| "issue"
			| "project"
			| "system"
			| "other";
		priority?: "low" | "medium" | "high" | "urgent";
		projectId?: number;
		relatedItemType?: string;
		relatedItemId?: number;
		actionUrl?: string;
		metadata?: any;
	}): Promise<Notification> {
		const response = await apiClient.post<{ success: boolean; data: Notification }>("/notifications", data);
		return unwrapApiData(response);
	},
};

export default notificationService;
