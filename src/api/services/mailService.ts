import apiClient from "../apiClient";

export type MailFolderId = "inbox" | "starred" | "sent" | "drafts" | "archive" | "spam" | "trash";

export interface MailAttachmentMeta {
	id: string;
	filename: string;
	contentType: string;
	sizeBytes: number;
	inline?: boolean;
	contentId?: string | null;
}

export interface MailMessageDto {
	id: string;
	uid: number;
	path: string;
	folder: MailFolderId | string;
	from: string;
	fromEmail: string;
	to: string;
	subject: string;
	body: string;
	bodyHtml?: string;
	preview: string;
	timestamp: string;
	date?: string;
	isRead: boolean;
	isStarred: boolean;
	hasAttachments: boolean;
	attachments?: string[];
	attachmentMeta?: MailAttachmentMeta[];
	priority?: "low" | "normal" | "high" | "urgent";
	labels?: string[];
}

export interface MailFolderDto {
	path: string;
	name: string;
	id: string;
	specialUse?: string;
	messageCount: number;
	unreadCount: number;
}

export interface SendMailPayload {
	to: string[];
	cc?: string[];
	bcc?: string[];
	subject: string;
	text?: string;
	html?: string;
	displayName?: string;
	attachments?: Array<{
		filename: string;
		content: string;
		contentType?: string;
		encoding?: string;
		cid?: string;
	}>;
}

function folderParam(folderOrPath: string) {
	return folderOrPath || "inbox";
}

class MailService {
	async getAccount() {
		return apiClient.get<{
			success: boolean;
			data: {
				address: string;
				mailboxResourceId: string;
				mailboxes: Array<{ resourceId: string; address: string }>;
			};
		}>("/mail/account");
	}

	async listFolders() {
		return apiClient.get<{
			success: boolean;
			data: {
				address: string;
				folders: MailFolderDto[];
			};
		}>("/mail/folders");
	}

	async listMessages(params: { folder?: MailFolderId | string; page?: number; perPage?: number } = {}) {
		return apiClient.get<{
			success: boolean;
			data: {
				address: string;
				folder: string;
				path: string | null;
				messages: MailMessageDto[];
				pagination: {
					page: number;
					perPage: number;
					total: number;
					totalPages: number;
				};
			};
		}>("/mail/messages", { params });
	}

	async getMessage(uid: number | string, folderOrPath: string) {
		return apiClient.get<{
			success: boolean;
			data: { address: string; message: MailMessageDto };
		}>(`/mail/messages/${uid}`, { params: { folder: folderParam(folderOrPath) } });
	}

	async send(payload: SendMailPayload) {
		return apiClient.post<{ success: boolean; data: unknown; message?: string }>("/mail/send", payload);
	}

	async updateFlags(
		uid: number | string,
		body: {
			folder: string;
			isRead?: boolean;
			isStarred?: boolean;
		},
	) {
		return apiClient.patch<{
			success: boolean;
			data: { address?: string; message: MailMessageDto };
		}>(`/mail/messages/${uid}/flags`, {
			...body,
			folder: folderParam(body.folder),
		});
	}

	async move(uid: number | string, folderOrPath: string, target: string) {
		return apiClient.post<{ success: boolean; data: unknown; message?: string }>(`/mail/messages/${uid}/move`, {
			folder: folderParam(folderOrPath),
			target,
		});
	}

	async remove(uid: number | string, folderOrPath: string, permanent = false) {
		return apiClient.delete<{ success: boolean; data: unknown; message?: string }>(`/mail/messages/${uid}`, {
			params: {
				folder: folderParam(folderOrPath),
				permanent: permanent ? "true" : "false",
			},
		});
	}

	async downloadAttachment(
		uid: number | string,
		folderOrPath: string,
		attachmentId: string,
		disposition: "inline" | "attachment" = "inline",
	) {
		return apiClient.getBlob(`/mail/messages/${uid}/attachments/${encodeURIComponent(attachmentId)}`, {
			params: {
				folder: folderParam(folderOrPath),
				disposition,
			},
		});
	}

	async sendClientUpdate(payload: {
		to?: string[];
		clientId?: number | string;
		projectId?: number | string;
		updateType?: string;
		title?: string;
		message: string;
		documentIds?: Array<number | string>;
		attachments?: Array<{
			filename: string;
			content: string;
			contentType?: string;
		}>;
	}) {
		return apiClient.post<{
			success: boolean;
			message?: string;
			data: {
				to: string[];
				subject: string;
				attachmentCount: number;
				attachmentNames: string[];
				client?: { id?: string | number; name?: string; email?: string } | null;
				project?: {
					id?: string | number;
					name?: string;
					status?: string;
					progress?: number;
				} | null;
			};
		}>("/mail/client-update", payload);
	}
}

export const mailService = new MailService();
export default mailService;
