import apiClient from "../apiClient";
import { unwrapApiData } from "../apiResponse";

export interface StaffContact {
	id: number;
	firstName: string;
	lastName: string;
	email: string;
	phone?: string;
	position?: string;
	role: string;
	status: "active" | "inactive" | "pending";
	profileImage?: string;
	avatar?: string;
	departmentName?: string;
	isOnline?: boolean;
	lastSeen?: string;
}

export interface Message {
	id: string;
	senderId: number;
	receiverId: number;
	content: string;
	messageType: "text" | "voice" | "image" | "file";
	timestamp: string;
	status: "sent" | "delivered" | "read";
	voiceDuration?: number;
	fileName?: string;
	fileSize?: number;
}

export function formatMessagePreview(message?: Pick<Message, "content" | "messageType" | "fileName"> | null): string {
	if (!message) return "No messages yet";
	switch (message.messageType) {
		case "voice":
			return "Voice message";
		case "image":
			return "Photo";
		case "file":
			return message.fileName || "File";
		default:
			if (message.content?.startsWith("data:")) return "Attachment";
			if (message.content?.startsWith("Replying to:")) {
				const parts = message.content.split("\n\n");
				return parts.length > 1 ? parts[1].slice(0, 60) : parts[0].slice(0, 60);
			}
			return message.content?.slice(0, 80) || "No messages yet";
	}
}

function getCurrentUserId(): number {
	try {
		const raw = localStorage.getItem("staffInfo");
		if (raw) {
			const parsed = JSON.parse(raw);
			if (parsed?.id) return Number(parsed.id);
		}
	} catch {
		// fall through
	}
	return 0;
}

export interface Conversation {
	id: string;
	participantId: number;
	participant: StaffContact;
	lastMessage?: Message;
	unreadCount: number;
	lastActivity: string;
}

export interface SendMessageRequest {
	receiverId: number;
	content: string;
	messageType: "text" | "voice" | "image" | "file";
	voiceDuration?: number;
	fileName?: string;
	fileSize?: number;
}

export interface VoiceNoteRequest {
	receiverId: number;
	audioBlob: Blob;
	duration: number;
}

// Get all staff contacts for messaging
export const getStaffContacts = async (): Promise<StaffContact[]> => {
	try {
		const response = await apiClient.get("/staff");
		return unwrapApiData<any[]>(response).map((staff: any) => ({
			id: staff.id,
			firstName: staff.firstName,
			lastName: staff.lastName,
			email: staff.email,
			phone: staff.phone,
			position: staff.position,
			role: staff.role,
			status: staff.status,
			profileImage: staff.profileImage,
			avatar: staff.profileImage, // Use profileImage as avatar fallback
			departmentName: staff.departmentName,
			isOnline: Math.random() > 0.5, // Mock online status for now
			lastSeen: staff.lastLogin || "Never",
		}));
	} catch (error: any) {
		console.error("Error fetching staff contacts:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch staff contacts");
	}
};

// Get conversations for current user
export const getConversations = async (): Promise<Conversation[]> => {
	try {
		const currentUserId = getCurrentUserId();

		const response = await apiClient.get(`/messages/conversations/${currentUserId}`);
		const conversations = unwrapApiData<any[]>(response).map((conv: any) => ({
			id: `conv_${conv.participant_id}`,
			participantId: conv.participant_id,
			participant: {
				id: conv.participant_id,
				firstName: conv.first_name,
				lastName: conv.last_name,
				email: conv.email,
				profileImage: conv.profile_image,
				avatar: conv.avatar,
				status: conv.status,
				isOnline: Math.random() > 0.5, // Mock online status for now
				lastSeen: "Recently",
			},
			lastMessage: conv.last_message_content
				? {
						id: `msg_${conv.participant_id}_last`,
						senderId: conv.participant_id,
						receiverId: currentUserId,
						content: conv.last_message_content,
						messageType: conv.last_message_type || "text",
						timestamp: conv.last_activity,
						status: "read" as const,
					}
				: undefined,
			unreadCount: conv.unread_count || 0,
			lastActivity: conv.last_activity,
		}));

		return conversations;
	} catch (error: any) {
		console.error("Error fetching conversations:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch conversations");
	}
};

// Get messages for a conversation
export const getMessages = async (participantId: number): Promise<Message[]> => {
	try {
		const currentUserId = getCurrentUserId();

		const response = await apiClient.get(`/messages?senderId=${currentUserId}&receiverId=${participantId}&limit=50`);
		const messages = unwrapApiData<any[]>(response).map((msg: any) => ({
			id: `msg_${msg.id}`,
			senderId: msg.sender_id,
			receiverId: msg.receiver_id,
			content: msg.content,
			messageType: msg.message_type,
			timestamp: msg.created_at,
			status: msg.status,
			voiceDuration: msg.voice_duration,
			fileName: msg.file_name,
			fileSize: msg.file_size,
		}));

		return messages;
	} catch (error: any) {
		console.error("Error fetching messages:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch messages");
	}
};

// Send a text message
export const sendMessage = async (messageData: SendMessageRequest): Promise<Message> => {
	try {
		const currentUserId = getCurrentUserId();

		const response = await apiClient.post("/messages", {
			senderId: currentUserId,
			receiverId: messageData.receiverId,
			content: messageData.content,
			messageType: messageData.messageType,
			voiceDuration: messageData.voiceDuration,
			fileName: messageData.fileName,
			fileSize: messageData.fileSize,
		});

		const msg = unwrapApiData<any>(response);
		return {
			id: `msg_${msg.id}`,
			senderId: msg.sender_id,
			receiverId: msg.receiver_id,
			content: msg.content,
			messageType: msg.message_type,
			timestamp: msg.created_at,
			status: msg.status,
			voiceDuration: msg.voice_duration,
			fileName: msg.file_name,
			fileSize: msg.file_size,
		};
	} catch (error: any) {
		console.error("Error sending message:", error);
		throw new Error(error.response?.data?.message || "Failed to send message");
	}
};

// Send a voice note
export const sendVoiceNote = async (voiceData: VoiceNoteRequest): Promise<Message> => {
	try {
		const currentUserId = getCurrentUserId();

		// Convert blob to base64 for storage
		const base64Audio = await new Promise<string>((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => resolve(reader.result as string);
			reader.onerror = () => reject(new Error("Failed to read audio file"));
			reader.readAsDataURL(voiceData.audioBlob);
		});

		const messageData: SendMessageRequest = {
			senderId: currentUserId,
			receiverId: voiceData.receiverId,
			content: base64Audio,
			messageType: "voice",
			voiceDuration: Math.round(voiceData.duration),
			fileName: `voice_note_${Date.now()}.webm`,
			fileSize: voiceData.audioBlob.size,
		};

		const response = await apiClient.post("/messages", messageData);
		const sentMessage = unwrapApiData<any>(response);
		return {
			id: `msg_${sentMessage.id}`,
			senderId: sentMessage.sender_id,
			receiverId: sentMessage.receiver_id,
			content: sentMessage.content,
			messageType: sentMessage.message_type,
			timestamp: sentMessage.created_at,
			status: sentMessage.status,
			voiceDuration: sentMessage.voice_duration,
			fileName: sentMessage.file_name,
			fileSize: sentMessage.file_size,
		};
	} catch (error: any) {
		console.error("Error sending voice note:", error);
		throw new Error(error.response?.data?.message || error.message || "Failed to send voice note");
	}
};

// Mark messages as read
export const markMessagesAsRead = async (participantId: number): Promise<void> => {
	try {
		const currentUserId = getCurrentUserId();

		await apiClient.put("/messages/mark-read", {
			userId: currentUserId,
			senderId: participantId,
		});
	} catch (error: any) {
		console.error("Error marking messages as read:", error);
		throw new Error(error.response?.data?.message || "Failed to mark messages as read");
	}
};

// Get all staff members for starting new conversations
export const getAllStaff = async (): Promise<StaffContact[]> => {
	try {
		const currentUserId = getCurrentUserId();

		const response = await apiClient.get(`/messages/staff/${currentUserId}`);
		return unwrapApiData<any[]>(response).map((staff: any) => ({
			id: staff.id,
			firstName: staff.first_name,
			lastName: staff.last_name,
			email: staff.email,
			phone: staff.phone,
			position: staff.position,
			role: staff.role,
			status: staff.status,
			profileImage: staff.profile_image,
			avatar: staff.profile_image, // Use profile_image as avatar fallback
			departmentName: staff.department_name,
			isOnline: Math.random() > 0.5, // Mock online status for now
			lastSeen: "Recently",
		}));
	} catch (error: any) {
		console.error("Error fetching all staff:", error);
		throw new Error(error.response?.data?.message || "Failed to fetch staff members");
	}
};

// Delete a message
export const deleteMessage = async (messageId: number): Promise<void> => {
	try {
		const currentUserId = getCurrentUserId();

		await apiClient.delete(`/messages/${messageId}`, {
			data: { userId: currentUserId },
		});
	} catch (error: any) {
		console.error("Error deleting message:", error);
		throw new Error(error.response?.data?.message || "Failed to delete message");
	}
};

// Share a message (copy to clipboard)
export const shareMessage = async (message: Message): Promise<void> => {
	try {
		let shareText = "";

		switch (message.messageType) {
			case "text":
				shareText = message.content;
				break;
			case "voice":
				shareText = `🎤 Voice message (${formatDuration(message.voiceDuration || 0)})`;
				break;
			case "image":
				shareText = `📷 Image: ${message.fileName || "Shared image"}`;
				break;
			case "file":
				shareText = `📎 File: ${message.fileName} (${message.fileSize ? `${(message.fileSize / 1024).toFixed(1)} KB` : "Unknown size"})`;
				break;
			default:
				shareText = message.content;
		}

		await navigator.clipboard.writeText(shareText);
	} catch (error: any) {
		console.error("Error sharing message:", error);
		throw new Error("Failed to copy message to clipboard");
	}
};

// Format duration helper
const formatDuration = (seconds: number): string => {
	const mins = Math.floor(seconds / 60);
	const secs = Math.floor(seconds % 60);
	return `${mins}:${secs.toString().padStart(2, "0")}`;
};

// Clear all messages in a conversation
export const clearConversation = async (participantId: number): Promise<void> => {
	try {
		const currentUserId = getCurrentUserId();

		await apiClient.delete("/messages/clear", {
			data: {
				userId: currentUserId,
				participantId: participantId,
			},
		});
	} catch (error: any) {
		console.error("Error clearing conversation:", error);
		throw new Error(error.response?.data?.message || "Failed to clear conversation");
	}
};

// Upload file attachment
export const uploadFile = async (file: File, receiverId: number): Promise<Message> => {
	try {
		const currentUserId = getCurrentUserId();

		// Validate file size (max 10MB)
		const maxSize = 10 * 1024 * 1024; // 10MB
		if (file.size > maxSize) {
			throw new Error("File size exceeds 10MB limit");
		}

		// Validate file type
		const allowedTypes = [
			"image/jpeg",
			"image/png",
			"image/gif",
			"image/webp",
			"application/pdf",
			"application/msword",
			"application/vnd.openxmlformats-officedocument.wordprocessingml.document",
			"application/vnd.ms-excel",
			"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
			"text/plain",
			"text/csv",
		];

		if (!allowedTypes.includes(file.type)) {
			throw new Error("File type not supported");
		}

		// Convert file to base64 for storage
		const base64File = await new Promise<string>((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => resolve(reader.result as string);
			reader.onerror = () => reject(new Error("Failed to read file"));
			reader.readAsDataURL(file);
		});

		const messageData: SendMessageRequest = {
			senderId: currentUserId,
			receiverId: receiverId,
			content: base64File,
			messageType: file.type.startsWith("image/") ? "image" : "file",
			fileName: file.name,
			fileSize: file.size,
		};

		const response = await apiClient.post("/messages", messageData);
		const sentMessage = unwrapApiData<any>(response);
		return {
			id: `msg_${sentMessage.id}`,
			senderId: sentMessage.sender_id,
			receiverId: sentMessage.receiver_id,
			content: sentMessage.content,
			messageType: sentMessage.message_type,
			timestamp: sentMessage.created_at,
			status: sentMessage.status,
			fileName: sentMessage.file_name,
			fileSize: sentMessage.file_size,
		};
	} catch (error: any) {
		console.error("Error uploading file:", error);
		throw new Error(error.response?.data?.message || error.message || "Failed to upload file");
	}
};

export default {
	getStaffContacts,
	getConversations,
	getMessages,
	sendMessage,
	sendVoiceNote,
	markMessagesAsRead,
	getAllStaff,
	uploadFile,
	deleteMessage,
	shareMessage,
	clearConversation,
};
