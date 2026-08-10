import { Icon } from "@/components/icon";
import { Avatar, AvatarFallback, AvatarImage } from "@/ui/avatar";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent } from "@/ui/card";
import { Input } from "@/ui/input";
import { ScrollArea } from "@/ui/scroll-area";
import { Title, Text } from "@/ui/typography";
import { useState, useRef, useEffect, useMemo } from "react";
import { useStaffInfo } from "@/store/staffStore";
import messengerService, {
	type Conversation,
	type Message,
	type StaffContact,
	formatMessagePreview,
} from "@/api/services/messengerService";
import { useVoiceRecording } from "@/hooks/useVoiceRecording";
import { useWebRTC } from "@/hooks/useWebRTC";
import CallScreen from "@/components/call-screen";
import IncomingCall from "@/components/incoming-call";
import { toast } from "sonner";
import { realtimeMessagingService } from "@/services/realtimeMessagingService";
import { cn } from "@/utils";
import { Textarea } from "@/ui/textarea";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/ui/dropdown-menu";

export default function Messenger() {
	const currentStaff = useStaffInfo();
	const [conversations, setConversations] = useState<Conversation[]>([]);
	const [selectedConversation, setSelectedConversation] = useState<Conversation | null>(null);
	const [messages, setMessages] = useState<Message[]>([]);
	const [messageInput, setMessageInput] = useState("");
	const [searchTerm, setSearchTerm] = useState("");
	const [contactSearch, setContactSearch] = useState("");
	const [isLoading, setIsLoading] = useState(true);
	const [isSending, setIsSending] = useState(false);
	const [showAddContact, setShowAddContact] = useState(false);
	const [allStaff, setAllStaff] = useState<StaffContact[]>([]);
	const [isLoadingStaff, setIsLoadingStaff] = useState(false);
	const [replyingTo, setReplyingTo] = useState<Message | null>(null);
	const [showConversations, setShowConversations] = useState(true); // Mobile: show conversations by default
	const [isMobile, setIsMobile] = useState(false);
	const [showClearChatDialog, setShowClearChatDialog] = useState(false);
	const [incomingCall, setIncomingCall] = useState<{
		type: "voice" | "video";
		from: StaffContact;
		callId: string;
	} | null>(null);
	const messagesEndRef = useRef<HTMLDivElement>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const audioRef = useRef<HTMLAudioElement>(null);

	// Voice recording hook
	const {
		isRecording,
		isPaused,
		duration,
		audioBlob,
		audioUrl,
		error: voiceError,
		startRecording,
		stopRecording,
		pauseRecording,
		resumeRecording,
		clearRecording,
	} = useVoiceRecording();

	// WebRTC hook for calls
	const {
		callState,
		startCall: startWebRTCCall,
		answerCall,
		endCall,
		rejectCall,
		toggleMute,
		toggleVideo,
		onIncomingCall,
	} = useWebRTC();

	// Handle incoming calls
	useEffect(() => {
		const unsubscribe = onIncomingCall((call) => {
			// Find the conversation for the caller
			const callerConversation = conversations.find((conv) => conv.participantId === call.fromUserId);

			if (callerConversation) {
				setSelectedConversation(callerConversation);
				setIncomingCall({
					type: call.callType,
					from: callerConversation.participant,
					callId: call.callId,
				});
				// Show notification
				toast.info(
					`Incoming ${call.callType} call from ${callerConversation.participant.firstName} ${callerConversation.participant.lastName}`,
					{
						duration: 10000,
					},
				);
			} else {
				// Load staff info if conversation not found
				messengerService
					.getAllStaff()
					.then((staff) => {
						const caller = staff.find((s) => s.id === call.fromUserId);
						if (caller) {
							setIncomingCall({
								type: call.callType,
								from: caller,
								callId: call.callId,
							});
							toast.info(`Incoming ${call.callType} call from ${caller.firstName} ${caller.lastName}`, {
								duration: 10000,
							});
						}
					})
					.catch(console.error);
			}
		});

		return unsubscribe;
	}, [conversations, onIncomingCall]);

	// Initialize real-time messaging service
	useEffect(() => {
		if (!currentStaff.id) return;

		realtimeMessagingService.init(currentStaff.id);

		// Listen for new messages
		const unsubscribeNewMessage = realtimeMessagingService.onUpdate("new-message", (update) => {
			if (update.message && update.participantId) {
				// Check if this message is for the current conversation
				if (selectedConversation?.participantId === update.participantId) {
					// Add message to current conversation
					setMessages((prev) => {
						// Prevent duplicates
						const exists = prev.some((msg) => msg.id === update.message!.id);
						if (!exists) {
							return [...prev, update.message!];
						}
						return prev;
					});

					// Mark as read if conversation is active
					setTimeout(() => {
						realtimeMessagingService.markAsRead(update.participantId!);
					}, 500);

					// Scroll to bottom
					setTimeout(() => {
						scrollToBottom();
					}, 100);
				} else {
					// Update conversation list with new message
					setConversations((prev) => {
						const conv = prev.find((c) => c.participantId === update.participantId);
						if (conv) {
							// Show toast notification
							toast.info(`New message from ${conv.participant.firstName} ${conv.participant.lastName}`, {
								duration: 3000,
							});
						}
						return prev.map((conv) =>
							conv.participantId === update.participantId
								? {
										...conv,
										lastMessage: update.message,
										lastActivity: update.message!.timestamp,
										unreadCount: conv.unreadCount + 1,
									}
								: conv,
						);
					});
				}
			}
		});

		// Listen for message status updates
		const unsubscribeStatusUpdate = realtimeMessagingService.onUpdate("message-status-update", (update) => {
			if (update.participantId && update.status) {
				// Update message status in current conversation
				if (selectedConversation?.participantId === update.participantId) {
					setMessages((prev) =>
						prev.map((msg) => {
							if (msg.senderId === currentStaff.id) {
								// Only update if new status is higher priority (sent < delivered < read)
								const statusPriority: Record<string, number> = { sent: 0, delivered: 1, read: 2 };
								const currentPriority = statusPriority[msg.status] || 0;
								const newPriority = statusPriority[update.status!] || 0;
								if (newPriority > currentPriority) {
									return { ...msg, status: update.status! };
								}
							}
							return msg;
						}),
					);
				}
			}
		});

		// Poll for status updates on sent messages in active conversation
		const statusPollInterval = setInterval(async () => {
			if (selectedConversation) {
				try {
					const messages = await messengerService.getMessages(selectedConversation.participantId);
					const sentMessages = messages.filter((msg) => msg.senderId === currentStaff.id);

					// Check for status changes
					setMessages((prev) =>
						prev.map((prevMsg) => {
							const updatedMsg = sentMessages.find((m) => m.id === prevMsg.id);
							if (updatedMsg && updatedMsg.status !== prevMsg.status) {
								// Status changed, update it
								return { ...prevMsg, status: updatedMsg.status };
							}
							return prevMsg;
						}),
					);
				} catch (error) {
					console.error("Error polling for status updates:", error);
				}
			}
		}, 3000); // Check every 3 seconds

		// Listen for conversation updates
		const unsubscribeConversationUpdate = realtimeMessagingService.onUpdate("conversation-update", () => {
			// Refresh conversations list
			if (!isLoading) {
				loadConversations();
			}
		});

		return () => {
			unsubscribeNewMessage();
			unsubscribeStatusUpdate();
			unsubscribeConversationUpdate();
			clearInterval(statusPollInterval);
			realtimeMessagingService.cleanup();
		};
	}, [selectedConversation, isLoading, currentStaff.id]);

	// Update active conversation in realtime service
	useEffect(() => {
		if (selectedConversation) {
			realtimeMessagingService.setActiveConversation(selectedConversation.participantId);
			realtimeMessagingService.clearProcessedMessages();
		} else {
			realtimeMessagingService.setActiveConversation(null);
		}
	}, [selectedConversation]);

	// Load conversations on component mount
	useEffect(() => {
		loadConversations();
	}, []);

	// Load messages when conversation changes
	useEffect(() => {
		if (selectedConversation) {
			loadMessages(selectedConversation.participantId);
		}
	}, [selectedConversation]);

	// Scroll to bottom when messages change
	useEffect(() => {
		scrollToBottom();
	}, [messages]);

	// Mobile detection and responsive behavior
	useEffect(() => {
		const checkMobile = () => {
			const mobile = window.innerWidth < 768;
			setIsMobile(mobile);
			if (mobile) {
				setShowConversations(true);
			}
		};

		checkMobile();
		window.addEventListener("resize", checkMobile);
		return () => window.removeEventListener("resize", checkMobile);
	}, []);

	// Handle conversation selection on mobile
	const handleConversationSelect = (conversation: Conversation) => {
		setSelectedConversation(conversation);
		if (isMobile) {
			setShowConversations(false);
		}
	};

	// Handle back to conversations on mobile
	const handleBackToConversations = () => {
		if (isMobile) {
			setShowConversations(true);
			setSelectedConversation(null);
		}
	};

	// Handle clear chat
	const handleClearChat = async () => {
		if (!selectedConversation) return;

		try {
			await messengerService.clearConversation(selectedConversation.participantId);
			setMessages([]);
			setShowClearChatDialog(false);
			toast.success("Chat cleared successfully", { closeButton: true });
		} catch (error: any) {
			toast.error(error.message || "Failed to clear chat", { closeButton: true });
		}
	};

	// Handle voice recording errors
	useEffect(() => {
		if (voiceError) {
			toast.error(voiceError);
		}
	}, [voiceError]);

	const loadConversations = async () => {
		try {
			setIsLoading(true);
			const data = await messengerService.getConversations();
			setConversations(data);
			if (data.length > 0 && !selectedConversation) {
				setSelectedConversation(data[0]);
			}
		} catch (error: any) {
			toast.error(error.message || "Failed to load conversations");
		} finally {
			setIsLoading(false);
		}
	};

	const loadAllStaff = async () => {
		try {
			setIsLoadingStaff(true);
			const data = await messengerService.getAllStaff();
			setAllStaff(data);
		} catch (error: any) {
			toast.error(error.message || "Failed to load staff members");
		} finally {
			setIsLoadingStaff(false);
		}
	};

	const handleAddContact = async (staff: StaffContact) => {
		try {
			// Create a new conversation with this staff member
			const newConversation: Conversation = {
				id: `conv_${staff.id}`,
				participantId: staff.id,
				participant: staff,
				lastMessage: undefined,
				unreadCount: 0,
				lastActivity: new Date().toISOString(),
			};

			// Add to conversations list
			setConversations((prev) => [newConversation, ...prev]);

			// Select the new conversation
			setSelectedConversation(newConversation);

			// Close the add contact modal
			setShowAddContact(false);
			setContactSearch("");

			toast.success(`Started conversation with ${staff.firstName} ${staff.lastName}`);
		} catch (error: any) {
			toast.error(error.message || "Failed to start conversation");
		}
	};

	const downloadFile = (base64Content: string, fileName: string) => {
		try {
			// Create a temporary link element
			const link = document.createElement("a");
			link.href = base64Content;
			link.download = fileName;
			link.target = "_blank";

			// Trigger download
			document.body.appendChild(link);
			link.click();
			document.body.removeChild(link);

			toast.success(`Downloading ${fileName}`);
		} catch (error: any) {
			toast.error("Failed to download file");
		}
	};

	const handleDeleteMessage = async (messageId: number) => {
		try {
			await messengerService.deleteMessage(messageId);
			setMessages((prev) => prev.filter((msg) => msg.id !== `msg_${messageId}`));
			toast.success("Message deleted successfully");
		} catch (error: any) {
			toast.error(error.message || "Failed to delete message");
		}
	};

	const handleShareMessage = async (message: Message) => {
		try {
			await messengerService.shareMessage(message);
			toast.success("Message copied to clipboard");
		} catch (error: any) {
			toast.error(error.message || "Failed to share message");
		}
	};

	const handleReplyToMessage = (message: Message) => {
		setReplyingTo(message);
		const input = document.querySelector('textarea[placeholder*="Type a message"]') as HTMLTextAreaElement;
		input?.focus();
	};

	const cancelReply = () => {
		setReplyingTo(null);
	};

	const loadMessages = async (participantId: number) => {
		try {
			const data = await messengerService.getMessages(participantId);
			setMessages(data);
			// Mark messages as read and notify realtime service
			await messengerService.markMessagesAsRead(participantId);
			realtimeMessagingService.notifyStatusUpdate(participantId, "read");

			// Update last check time to track from the latest message timestamp
			// This ensures new messages after this point are detected
			if (data.length > 0) {
				const latestMessage = data[data.length - 1];
				// Use the latest message timestamp as the last check point
				realtimeMessagingService.updateLastCheckTime(participantId, latestMessage.timestamp);
			} else {
				// No messages yet, set to current time
				realtimeMessagingService.updateLastCheckTime(participantId);
			}

			// Set active conversation
			realtimeMessagingService.setActiveConversation(participantId);

			// Update conversation unread count
			setConversations((prev) =>
				prev.map((conv) => (conv.participantId === participantId ? { ...conv, unreadCount: 0 } : conv)),
			);
		} catch (error: any) {
			toast.error(error.message || "Failed to load messages");
		}
	};

	const scrollToBottom = () => {
		messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
	};

	const filteredConversations = conversations.filter(
		(conversation) =>
			conversation.participant.firstName.toLowerCase().includes(searchTerm.toLowerCase()) ||
			conversation.participant.lastName.toLowerCase().includes(searchTerm.toLowerCase()) ||
			conversation.participant.email.toLowerCase().includes(searchTerm.toLowerCase()),
	);

	const handleSendMessage = async () => {
		if (!messageInput.trim() || !selectedConversation || isSending) return;

		try {
			setIsSending(true);

			// Prepare message content with reply context if replying
			let messageContent = messageInput.trim();
			if (replyingTo) {
				const replyText =
					replyingTo.messageType === "text"
						? replyingTo.content
						: replyingTo.messageType === "voice"
							? "🎤 Voice message"
							: replyingTo.messageType === "image"
								? "📷 Image"
								: "📎 File";
				messageContent = `Replying to: ${replyText}\n\n${messageInput.trim()}`;
			}

			const newMessage = await messengerService.sendMessage({
				receiverId: selectedConversation.participantId,
				content: messageContent,
				messageType: "text",
			});

			// Add message immediately with 'sent' status
			const messageWithStatus = { ...newMessage, status: "sent" as const };
			setMessages((prev) => [...prev, messageWithStatus]);
			setMessageInput("");
			setReplyingTo(null); // Clear reply state

			// Update conversation's last message
			setConversations((prev) =>
				prev.map((conv) =>
					conv.id === selectedConversation.id
						? { ...conv, lastMessage: messageWithStatus, lastActivity: messageWithStatus.timestamp }
						: conv,
				),
			);

			// Notify realtime service about new message
			realtimeMessagingService.notifyNewMessage(messageWithStatus, selectedConversation.participantId);

			// Simulate status progression: sent -> delivered -> read
			setTimeout(() => {
				setMessages((prev) =>
					prev.map((msg) =>
						msg.id === messageWithStatus.id && msg.status === "sent" ? { ...msg, status: "delivered" } : msg,
					),
				);
				realtimeMessagingService.notifyStatusUpdate(selectedConversation.participantId, "delivered");
			}, 1000);
		} catch (error: any) {
			toast.error(error.message || "Failed to send message");
		} finally {
			setIsSending(false);
		}
	};

	const handleSendVoiceNote = async () => {
		if (!audioBlob || !selectedConversation || isSending) return;

		try {
			setIsSending(true);
			const newMessage = await messengerService.sendVoiceNote({
				receiverId: selectedConversation.participantId,
				audioBlob,
				duration,
			});

			// Add message immediately with 'sent' status
			const messageWithStatus = { ...newMessage, status: "sent" as const };
			setMessages((prev) => [...prev, messageWithStatus]);
			clearRecording();

			// Update conversation's last message
			setConversations((prev) =>
				prev.map((conv) =>
					conv.id === selectedConversation.id
						? { ...conv, lastMessage: messageWithStatus, lastActivity: messageWithStatus.timestamp }
						: conv,
				),
			);

			// Notify realtime service about new message
			realtimeMessagingService.notifyNewMessage(messageWithStatus, selectedConversation.participantId);

			// Simulate status progression: sent -> delivered -> read
			setTimeout(() => {
				setMessages((prev) =>
					prev.map((msg) =>
						msg.id === messageWithStatus.id && msg.status === "sent" ? { ...msg, status: "delivered" } : msg,
					),
				);
				realtimeMessagingService.notifyStatusUpdate(selectedConversation.participantId, "delivered");
			}, 1000);
		} catch (error: any) {
			toast.error(error.message || "Failed to send voice note");
		} finally {
			setIsSending(false);
		}
	};

	const handleFileUpload = () => {
		fileInputRef.current?.click();
	};

	const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file || !selectedConversation) return;

		// Validate file size (max 10MB)
		const maxSize = 10 * 1024 * 1024; // 10MB
		if (file.size > maxSize) {
			toast.error("File size exceeds 10MB limit");
			return;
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
			toast.error("File type not supported. Please upload images, PDFs, documents, or text files.");
			return;
		}

		try {
			setIsSending(true);
			const newMessage = await messengerService.uploadFile(file, selectedConversation.participantId);

			// Add message immediately with 'sent' status
			const messageWithStatus = { ...newMessage, status: "sent" as const };
			setMessages((prev) => [...prev, messageWithStatus]);

			// Update conversation's last message
			setConversations((prev) =>
				prev.map((conv) =>
					conv.id === selectedConversation.id
						? { ...conv, lastMessage: messageWithStatus, lastActivity: messageWithStatus.timestamp }
						: conv,
				),
			);

			// Notify realtime service about new message
			realtimeMessagingService.notifyNewMessage(messageWithStatus, selectedConversation.participantId);

			// Simulate status progression: sent -> delivered -> read
			setTimeout(() => {
				setMessages((prev) =>
					prev.map((msg) =>
						msg.id === messageWithStatus.id && msg.status === "sent" ? { ...msg, status: "delivered" } : msg,
					),
				);
				realtimeMessagingService.notifyStatusUpdate(selectedConversation.participantId, "delivered");
			}, 1000);
		} catch (error: any) {
			toast.error(error.message || "Failed to send file");
		} finally {
			setIsSending(false);
			// Clear the file input
			if (fileInputRef.current) {
				fileInputRef.current.value = "";
			}
		}
	};

	const playVoiceMessage = (audioData: string) => {
		if (audioRef.current) {
			audioRef.current.src = audioData;
			audioRef.current.play();
		}
	};

	const formatTimestamp = (timestamp: string) => {
		const date = new Date(timestamp);
		const now = new Date();
		const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);

		if (diffInHours < 24) {
			return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
		} else {
			return date.toLocaleDateString();
		}
	};

	const formatDuration = (seconds: number) => {
		const mins = Math.floor(seconds / 60);
		const secs = seconds % 60;
		return `${mins}:${secs.toString().padStart(2, "0")}`;
	};

	const formatMessageTime = (timestamp: string) => {
		const date = new Date(timestamp);
		return date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
	};

	const formatDateSeparator = (timestamp: string) => {
		const date = new Date(timestamp);
		const today = new Date();
		const yesterday = new Date(today);
		yesterday.setDate(yesterday.getDate() - 1);
		if (date.toDateString() === today.toDateString()) return "Today";
		if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
		return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
	};

	const shouldShowDateSeparator = (index: number) => {
		if (index === 0) return true;
		const prev = messages[index - 1];
		const curr = messages[index];
		return new Date(prev.timestamp).toDateString() !== new Date(curr.timestamp).toDateString();
	};

	const shouldShowAuthorHeader = (index: number) => {
		if (index === 0) return true;
		const prev = messages[index - 1];
		const curr = messages[index];
		if (prev.senderId !== curr.senderId) return true;
		return new Date(curr.timestamp).getTime() - new Date(prev.timestamp).getTime() > 5 * 60 * 1000;
	};

	const totalUnread = useMemo(() => conversations.reduce((sum, c) => sum + c.unreadCount, 0), [conversations]);

	const filteredStaff = useMemo(() => {
		const q = contactSearch.trim().toLowerCase();
		if (!q) return allStaff;
		return allStaff.filter(
			(s) =>
				s.firstName.toLowerCase().includes(q) ||
				s.lastName.toLowerCase().includes(q) ||
				s.email.toLowerCase().includes(q) ||
				s.role?.toLowerCase().includes(q),
		);
	}, [allStaff, contactSearch]);

	const getMessageNumericId = (message: Message) => parseInt(message.id.replace("msg_", ""), 10);

	const renderMessageContent = (message: Message, isMe: boolean) => {
		if (message.messageType === "voice") {
			return (
				<div className="flex min-w-[180px] items-center gap-3">
					<Button
						variant="ghost"
						size="sm"
						className={cn(
							"h-9 w-9 shrink-0 rounded-full",
							isMe ? "bg-primary-foreground/15 hover:bg-primary-foreground/25 text-primary-foreground" : "",
						)}
						onClick={() => playVoiceMessage(message.content)}
					>
						<Icon icon="solar:play-bold-duotone" size={18} />
					</Button>
					<div>
						<p className="text-sm font-medium">Voice message</p>
						<p className="text-xs opacity-75">{formatDuration(message.voiceDuration || 0)}</p>
					</div>
				</div>
			);
		}
		if (message.messageType === "image") {
			return (
				<div className="space-y-2">
					<img
						src={message.content}
						alt={message.fileName || "Image"}
						className="max-h-64 max-w-full cursor-pointer rounded-xl object-contain"
						onClick={() => downloadFile(message.content, message.fileName || "image")}
					/>
				</div>
			);
		}
		if (message.messageType === "file") {
			return (
				<div className="flex min-w-[200px] items-center gap-3">
					<div
						className={cn(
							"flex h-10 w-10 items-center justify-center rounded-xl",
							isMe ? "bg-primary-foreground/15" : "bg-muted",
						)}
					>
						<Icon icon="solar:document-bold-duotone" size={22} />
					</div>
					<div className="min-w-0 flex-1">
						<p className="truncate text-sm font-medium">{message.fileName}</p>
						{message.fileSize && <p className="text-xs opacity-75">{(message.fileSize / 1024).toFixed(1)} KB</p>}
					</div>
					<Button
						variant="ghost"
						size="sm"
						className="h-8 w-8 rounded-full"
						onClick={() => downloadFile(message.content, message.fileName || "file")}
					>
						<Icon icon="solar:download-bold-duotone" size={16} />
					</Button>
				</div>
			);
		}
		const displayContent = message.content.startsWith("Replying to:")
			? message.content.split("\n\n").slice(1).join("\n\n") || message.content
			: message.content;
		return <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{displayContent}</p>;
	};

	// Handle start call
	const handleStartCall = async (callType: "voice" | "video") => {
		if (!selectedConversation) return;

		try {
			await startWebRTCCall(callType, selectedConversation.participantId);
			toast.success(`${callType === "voice" ? "Voice" : "Video"} call started`);
		} catch (error: any) {
			toast.error(error.message || `Failed to start ${callType} call`);
		}
	};

	// Handle answer call
	const handleAnswerCall = async () => {
		if (!incomingCall) return;

		try {
			await answerCall();
			toast.success("Call answered");
			setIncomingCall(null);
			// Call screen will show automatically when callState.status becomes 'active'
		} catch (error: any) {
			toast.error(error.message || "Failed to answer call");
			setIncomingCall(null);
		}
	};

	// Handle end call
	const handleEndCall = () => {
		endCall();
		toast.info("Call ended");
		setIncomingCall(null);
	};

	// Handle reject call
	const handleRejectCall = () => {
		rejectCall();
		toast.info("Call rejected");
		setIncomingCall(null);
	};

	if (isLoading) {
		return (
			<div className="flex h-[calc(100vh-120px)] items-center justify-center">
				<div className="text-center">
					<Icon icon="solar:loading-bold-duotone" size={48} className="animate-spin mx-auto mb-4" />
					<Text>Loading conversations...</Text>
				</div>
			</div>
		);
	}

	return (
		<div className="space-y-4">
			<div>
				<Title as="h1" className="text-3xl font-bold">
					Messenger
				</Title>
				<Text className="text-muted-foreground">Direct messages with your team</Text>
			</div>

			<div className="relative flex h-[calc(100vh-200px)] overflow-hidden rounded-xl border bg-card shadow-lg">
				{/* Left Sidebar - Conversations */}
				<div
					className={cn(
						"flex flex-col border-r bg-muted/20 transition-all duration-300",
						isMobile ? (showConversations ? "w-full" : "hidden") : "w-80 shrink-0 lg:w-96",
					)}
				>
					<div className="space-y-3 border-b bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-4">
						<div className="flex items-center justify-between">
							<div className="flex items-center gap-2">
								<div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/15">
									<Icon icon="solar:chat-round-dots-bold-duotone" className="h-5 w-5 text-primary" />
								</div>
								<div>
									<h2 className="text-base font-semibold">Chats</h2>
									{totalUnread > 0 && <p className="text-xs text-muted-foreground">{totalUnread} unread</p>}
								</div>
							</div>
							<Button
								variant="outline"
								size="sm"
								className="h-9 gap-1 rounded-full"
								onClick={() => {
									setShowAddContact(true);
									loadAllStaff();
								}}
							>
								<Icon icon="solar:add-circle-bold-duotone" size={18} />
								New
							</Button>
						</div>
						<div className="relative">
							<Icon
								icon="solar:magnifer-linear"
								className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
							/>
							<Input
								placeholder="Search people..."
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
								className="h-9 pl-9"
							/>
						</div>
					</div>

					<ScrollArea className="flex-1">
						<div className="space-y-1 p-2">
							{filteredConversations.length === 0 ? (
								<div className="flex flex-col items-center px-4 py-12 text-center">
									<Icon icon="solar:chat-line-bold-duotone" className="mb-2 h-10 w-10 text-muted-foreground" />
									<Text className="text-sm font-medium">No conversations yet</Text>
									<Text className="mt-1 text-xs text-muted-foreground">Start a new chat with a teammate</Text>
									<Button
										size="sm"
										className="mt-4"
										onClick={() => {
											setShowAddContact(true);
											loadAllStaff();
										}}
									>
										New message
									</Button>
								</div>
							) : (
								filteredConversations.map((conversation) => {
									const isSelected = selectedConversation?.id === conversation.id;
									return (
										<button
											key={conversation.id}
											type="button"
											onClick={() => handleConversationSelect(conversation)}
											className={cn(
												"flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition-colors",
												isSelected ? "bg-primary/10 shadow-sm ring-1 ring-primary/20" : "hover:bg-muted/60",
											)}
										>
											<div className="relative shrink-0">
												<Avatar className="h-11 w-11 ring-1 ring-border/50">
													<AvatarImage src={conversation.participant.profileImage || conversation.participant.avatar} />
													<AvatarFallback className="text-xs">
														{conversation.participant.firstName[0]}
														{conversation.participant.lastName[0]}
													</AvatarFallback>
												</Avatar>
												{conversation.participant.isOnline && (
													<span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-background bg-emerald-500" />
												)}
											</div>
											<div className="min-w-0 flex-1">
												<div className="flex items-center justify-between gap-2">
													<p className={cn("truncate text-sm font-semibold", isSelected && "text-primary")}>
														{conversation.participant.firstName} {conversation.participant.lastName}
													</p>
													<span className="shrink-0 text-[10px] text-muted-foreground">
														{formatTimestamp(conversation.lastActivity)}
													</span>
												</div>
												<div className="mt-0.5 flex items-center justify-between gap-2">
													<p className="truncate text-xs text-muted-foreground">
														{formatMessagePreview(conversation.lastMessage)}
													</p>
													{conversation.unreadCount > 0 && (
														<Badge className="h-5 min-w-5 shrink-0 justify-center rounded-full px-1.5 text-[10px]">
															{conversation.unreadCount}
														</Badge>
													)}
												</div>
											</div>
										</button>
									);
								})
							)}
						</div>
					</ScrollArea>
				</div>

				{/* Right Side - Chat */}
				<div className={cn("flex min-w-0 flex-1 flex-col", isMobile && showConversations && "hidden")}>
					{selectedConversation ? (
						<>
							<div className="flex items-center justify-between gap-3 border-b bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-4 py-3">
								<div className="flex min-w-0 items-center gap-3">
									{isMobile && (
										<Button variant="ghost" size="sm" onClick={handleBackToConversations}>
											<Icon icon="solar:arrow-left-bold-duotone" size={20} />
										</Button>
									)}
									<div className="relative">
										<Avatar className="h-11 w-11 ring-2 ring-primary/20">
											<AvatarImage
												src={selectedConversation.participant.profileImage || selectedConversation.participant.avatar}
											/>
											<AvatarFallback>
												{selectedConversation.participant.firstName[0]}
												{selectedConversation.participant.lastName[0]}
											</AvatarFallback>
										</Avatar>
										{selectedConversation.participant.isOnline && (
											<span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-background bg-emerald-500" />
										)}
									</div>
									<div className="min-w-0">
										<p className="truncate font-semibold">
											{selectedConversation.participant.firstName} {selectedConversation.participant.lastName}
										</p>
										<p className="text-xs text-muted-foreground">
											{selectedConversation.participant.position || selectedConversation.participant.role}
											{selectedConversation.participant.isOnline ? " • Online" : ""}
										</p>
									</div>
								</div>
								<div className="flex shrink-0 items-center gap-1">
									<Button
										variant="ghost"
										size="sm"
										className="h-9 w-9 rounded-full"
										onClick={() => handleStartCall("voice")}
										title="Voice call"
									>
										<Icon icon="solar:phone-bold-duotone" size={18} />
									</Button>
									<Button
										variant="ghost"
										size="sm"
										className="h-9 w-9 rounded-full"
										onClick={() => handleStartCall("video")}
										title="Video call"
									>
										<Icon icon="solar:videocamera-record-bold-duotone" size={18} />
									</Button>
									<Button
										variant="ghost"
										size="sm"
										className="h-9 w-9 rounded-full text-destructive hover:text-destructive"
										onClick={() => setShowClearChatDialog(true)}
									>
										<Icon icon="solar:trash-bin-trash-bold-duotone" size={18} />
									</Button>
								</div>
							</div>

							{replyingTo && (
								<div className="flex items-start justify-between gap-2 border-b border-l-4 border-l-primary bg-muted/40 px-4 py-2">
									<div className="min-w-0 flex-1">
										<p className="text-xs font-semibold text-primary">
											Replying to{" "}
											{replyingTo.senderId === currentStaff.id
												? "yourself"
												: selectedConversation.participant.firstName}
										</p>
										<p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
											{formatMessagePreview(replyingTo)}
										</p>
									</div>
									<Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={cancelReply}>
										<Icon icon="solar:close-circle-bold-duotone" size={16} />
									</Button>
								</div>
							)}

							<ScrollArea className="flex-1 bg-[linear-gradient(180deg,hsl(var(--muted)/0.35)_0%,hsl(var(--background))_100%)]">
								<div className="min-h-full space-y-1 bg-[radial-gradient(circle_at_1px_1px,hsl(var(--muted-foreground)/0.06)_1px,transparent_0)] bg-[length:24px_24px] p-4">
									{messages.length === 0 ? (
										<div className="flex flex-col items-center justify-center py-16 text-center">
											<div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
												<Icon icon="solar:chat-round-dots-bold-duotone" className="h-8 w-8 text-primary" />
											</div>
											<Text className="font-medium">Say hello!</Text>
											<Text className="mt-1 text-sm text-muted-foreground">
												Send a message to start the conversation.
											</Text>
										</div>
									) : (
										messages.map((message, index) => {
											const isMe = message.senderId === currentStaff.id;
											const showDateSep = shouldShowDateSeparator(index);
											const showAuthor = shouldShowAuthorHeader(index);
											const isGrouped = !showAuthor;

											return (
												<div key={message.id}>
													{showDateSep && (
														<div className="my-4 flex justify-center">
															<span className="rounded-full bg-background/80 px-3 py-1 text-[11px] font-medium text-muted-foreground shadow-sm backdrop-blur-sm">
																{formatDateSeparator(message.timestamp)}
															</span>
														</div>
													)}
													<div
														className={cn(
															"group flex gap-2",
															isMe ? "justify-end" : "justify-start",
															isGrouped ? "mt-0.5" : "mt-3",
														)}
													>
														<div className={cn("flex max-w-[78%] flex-col", isMe ? "items-end" : "items-start")}>
															<div className="relative flex items-end gap-1">
																<div
																	className={cn(
																		"shadow-sm transition-shadow group-hover:shadow-md",
																		isMe
																			? cn(
																					"rounded-2xl rounded-br-md bg-primary text-primary-foreground",
																					isGrouped && "rounded-tr-md",
																				)
																			: cn(
																					"rounded-2xl rounded-bl-md bg-card text-foreground ring-1 ring-border/40",
																					isGrouped && "rounded-tl-md",
																				),
																	)}
																>
																	{message.content.startsWith("Replying to:") && (
																		<div
																			className={cn(
																				"mx-3 mt-2 rounded-lg border-l-[3px] px-2 py-1 text-[11px] opacity-80",
																				isMe
																					? "border-primary-foreground/40 bg-black/10"
																					: "border-primary/30 bg-primary/5",
																			)}
																		>
																			{message.content.split("\n\n")[0]}
																		</div>
																	)}
																	<div className="px-3.5 py-2">{renderMessageContent(message, isMe)}</div>
																	<div
																		className={cn(
																			"flex items-center justify-end gap-1 px-3 pb-2",
																			isMe ? "text-primary-foreground/70" : "text-muted-foreground",
																		)}
																	>
																		<span className="text-[10px]">{formatMessageTime(message.timestamp)}</span>
																		{isMe && (
																			<Icon
																				icon={
																					message.status === "read"
																						? "solar:check-read-bold-duotone"
																						: "solar:check-circle-bold-duotone"
																				}
																				size={14}
																				className="opacity-80"
																			/>
																		)}
																	</div>
																</div>
																<DropdownMenu>
																	<DropdownMenuTrigger asChild>
																		<Button
																			variant="ghost"
																			size="sm"
																			className="h-7 w-7 shrink-0 p-0 opacity-0 group-hover:opacity-100"
																		>
																			<Icon icon="solar:menu-dots-bold-duotone" size={16} />
																		</Button>
																	</DropdownMenuTrigger>
																	<DropdownMenuContent align={isMe ? "end" : "start"}>
																		<DropdownMenuItem onClick={() => handleReplyToMessage(message)}>
																			<Icon icon="solar:reply-bold-duotone" className="mr-2 h-4 w-4" /> Reply
																		</DropdownMenuItem>
																		<DropdownMenuItem onClick={() => handleShareMessage(message)}>
																			<Icon icon="solar:share-bold-duotone" className="mr-2 h-4 w-4" /> Copy
																		</DropdownMenuItem>
																		{isMe && (
																			<DropdownMenuItem
																				className="text-destructive"
																				onClick={() => handleDeleteMessage(getMessageNumericId(message))}
																			>
																				<Icon icon="solar:trash-bin-trash-bold-duotone" className="mr-2 h-4 w-4" />{" "}
																				Delete
																			</DropdownMenuItem>
																		)}
																	</DropdownMenuContent>
																</DropdownMenu>
															</div>
														</div>
													</div>
												</div>
											);
										})
									)}
									<div ref={messagesEndRef} />
								</div>
							</ScrollArea>

							{/* Voice Recording Overlay */}
							{isRecording && (
								<div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
									<Card className="w-80 shadow-2xl">
										<CardContent className="p-6 text-center">
											<div className="mb-4">
												<div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
													<Icon
														icon={isPaused ? "solar:pause-circle-bold-duotone" : "solar:microphone-bold-duotone"}
														size={36}
														className="text-destructive"
													/>
												</div>
												<Text className="text-lg font-semibold">{isPaused ? "Recording paused" : "Recording..."}</Text>
												<Text className="mt-1 font-mono text-2xl text-muted-foreground">
													{formatDuration(duration)}
												</Text>
											</div>
											<div className="flex justify-center gap-3">
												{isPaused ? (
													<Button onClick={resumeRecording} className="h-11 w-11 rounded-full">
														<Icon icon="solar:play-circle-bold-duotone" size={20} />
													</Button>
												) : (
													<Button onClick={pauseRecording} variant="secondary" className="h-11 w-11 rounded-full">
														<Icon icon="solar:pause-circle-bold-duotone" size={20} />
													</Button>
												)}
												<Button onClick={stopRecording} variant="destructive" className="h-11 w-11 rounded-full">
													<Icon icon="solar:stop-circle-bold-duotone" size={20} />
												</Button>
												<Button onClick={clearRecording} variant="outline" className="h-11 w-11 rounded-full">
													<Icon icon="solar:close-circle-bold-duotone" size={20} />
												</Button>
											</div>
										</CardContent>
									</Card>
								</div>
							)}

							{/* Message Input */}
							<div className="border-t bg-background/80 p-3 backdrop-blur-sm">
								<div className="flex items-end gap-2 rounded-2xl border bg-muted/30 p-2 shadow-sm">
									<div className="flex shrink-0 gap-0.5">
										<Button
											variant="ghost"
											size="sm"
											className="h-9 w-9 rounded-full text-muted-foreground hover:text-primary"
											onClick={handleFileUpload}
											disabled={isSending || isRecording}
										>
											<Icon icon="solar:paperclip-bold-duotone" size={20} />
										</Button>
										<input
											type="file"
											ref={fileInputRef}
											onChange={handleFileChange}
											className="hidden"
											accept="image/*,video/*,audio/*,.pdf,.doc,.docx"
										/>
										<Button
											variant="ghost"
											size="sm"
											className={cn(
												"h-9 w-9 rounded-full",
												isRecording
													? "text-destructive hover:text-destructive"
													: "text-muted-foreground hover:text-primary",
											)}
											onClick={isRecording ? stopRecording : startRecording}
											disabled={isSending}
										>
											<Icon
												icon={isRecording ? "solar:stop-bold-duotone" : "solar:microphone-bold-duotone"}
												size={20}
											/>
										</Button>
									</div>
									<div className="min-w-0 flex-1">
										<Textarea
											placeholder={
												replyingTo
													? `Reply to ${replyingTo.senderId === currentStaff.id ? "yourself" : selectedConversation.participant.firstName}...`
													: "Type a message..."
											}
											value={messageInput}
											onChange={(e) => setMessageInput(e.target.value)}
											onKeyDown={(e) => {
												if (e.key === "Enter" && !e.shiftKey) {
													e.preventDefault();
													if (!isSending && messageInput.trim()) handleSendMessage();
												}
												if (e.key === "Escape" && replyingTo) cancelReply();
											}}
											rows={1}
											className="max-h-[120px] min-h-[40px] resize-none border-0 bg-transparent shadow-none focus-visible:ring-0"
											disabled={isSending || isRecording}
										/>
									</div>
									<Button
										onClick={handleSendMessage}
										disabled={!messageInput.trim() || isSending || isRecording}
										className="h-10 w-10 shrink-0 rounded-full shadow-sm"
									>
										{isSending ? (
											<Icon icon="solar:loading-bold-duotone" className="h-5 w-5 animate-spin" />
										) : (
											<Icon icon="solar:plain-2-bold-duotone" size={20} />
										)}
									</Button>
								</div>

								{audioBlob && !isRecording && (
									<div className="mt-3 flex items-center justify-between rounded-xl border bg-muted/40 px-3 py-2">
										<div className="flex items-center gap-3">
											<div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10">
												<Icon icon="solar:microphone-bold-duotone" size={18} className="text-primary" />
											</div>
											<div>
												<Text className="text-sm font-medium">Voice note ({formatDuration(duration)})</Text>
												<Text className="text-xs text-muted-foreground">Ready to send</Text>
											</div>
										</div>
										<div className="flex items-center gap-1">
											<Button
												variant="ghost"
												size="sm"
												className="h-8 w-8 rounded-full"
												onClick={() => playVoiceMessage(audioUrl!)}
											>
												<Icon icon="solar:play-circle-bold-duotone" size={18} />
											</Button>
											<Button variant="ghost" size="sm" className="h-8 w-8 rounded-full" onClick={clearRecording}>
												<Icon icon="solar:close-circle-bold-duotone" size={18} />
											</Button>
											<Button size="sm" className="rounded-full" onClick={handleSendVoiceNote} disabled={isSending}>
												Send
											</Button>
										</div>
									</div>
								)}
							</div>
						</>
					) : (
						<div className="flex flex-1 flex-col items-center justify-center bg-[radial-gradient(circle_at_1px_1px,hsl(var(--muted-foreground)/0.06)_1px,transparent_0)] bg-[length:24px_24px] p-8">
							<div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
								<Icon icon="solar:chat-round-dots-bold-duotone" className="h-10 w-10 text-primary" />
							</div>
							<Text className="mt-4 text-lg font-semibold">Your messages live here</Text>
							<Text className="mt-1 max-w-sm text-center text-sm text-muted-foreground">
								Pick a conversation from the sidebar or start a new chat with a teammate.
							</Text>
							<Button
								className="mt-6 rounded-full"
								onClick={() => {
									setShowAddContact(true);
									loadAllStaff();
								}}
							>
								<Icon icon="solar:add-circle-bold-duotone" className="mr-2 h-4 w-4" />
								New message
							</Button>
						</div>
					)}
				</div>

				{/* Hidden audio element for voice playback */}
				<audio ref={audioRef} className="hidden" />

				{/* Incoming Call Notification */}
				{incomingCall && callState.status !== "active" && callState.status !== "calling" && (
					<IncomingCall
						callType={incomingCall.type}
						from={incomingCall.from}
						onAnswer={handleAnswerCall}
						onReject={handleRejectCall}
					/>
				)}

				{/* Call Screen */}
				{callState.status !== "idle" && callState.callType && (
					<CallScreen
						callType={callState.callType}
						status={callState.status}
						participant={
							selectedConversation?.participant ||
							(incomingCall
								? incomingCall.from
								: {
										id: 0,
										firstName: "Unknown",
										lastName: "User",
										email: "",
										role: "",
										status: "active",
									})
						}
						localStream={callState.localStream}
						remoteStream={callState.remoteStream}
						duration={callState.duration}
						isMuted={callState.isMuted}
						isVideoEnabled={callState.isVideoEnabled}
						onAnswer={handleAnswerCall}
						onReject={handleRejectCall}
						onEnd={handleEndCall}
						onToggleMute={toggleMute}
						onToggleVideo={toggleVideo}
					/>
				)}

				{/* Add Contact Modal */}
				{showAddContact && (
					<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
						<Card className="flex h-[min(85vh,680px)] w-full max-w-lg flex-col gap-0 overflow-hidden py-0 shadow-2xl">
							<div className="flex shrink-0 items-center justify-between border-b bg-gradient-to-r from-primary/10 to-transparent px-5 py-4">
								<div>
									<h3 className="text-lg font-semibold">New conversation</h3>
									<p className="text-xs text-muted-foreground">Choose a teammate to message</p>
								</div>
								<Button
									variant="ghost"
									size="sm"
									className="h-8 w-8 rounded-full"
									onClick={() => {
										setShowAddContact(false);
										setContactSearch("");
									}}
								>
									<Icon icon="solar:close-circle-bold-duotone" size={20} />
								</Button>
							</div>
							<div className="shrink-0 border-b px-4 py-3">
								<div className="relative">
									<Icon
										icon="solar:magnifer-linear"
										className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
									/>
									<Input
										placeholder="Search by name, email, or role..."
										value={contactSearch}
										onChange={(e) => setContactSearch(e.target.value)}
										className="h-9 pl-9"
										autoFocus
									/>
								</div>
							</div>
							<div className="relative min-h-0 flex-1 overflow-hidden">
								<ScrollArea className="h-full w-full" type="always">
									<div className="space-y-1 p-3 pb-4">
										{isLoadingStaff ? (
											<div className="flex items-center justify-center py-12">
												<Icon icon="solar:loading-bold-duotone" size={28} className="mr-2 animate-spin text-primary" />
												<Text className="text-sm text-muted-foreground">Loading team...</Text>
											</div>
										) : filteredStaff.length === 0 ? (
											<div className="py-12 text-center">
												<Icon
													icon="solar:user-cross-bold-duotone"
													className="mx-auto mb-2 h-10 w-10 text-muted-foreground"
												/>
												<Text className="text-sm text-muted-foreground">
													{contactSearch ? "No matches found" : "No staff members available"}
												</Text>
											</div>
										) : (
											filteredStaff.map((staff) => (
												<button
													key={staff.id}
													type="button"
													className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-muted/60"
													onClick={() => handleAddContact(staff)}
												>
													<Avatar className="h-11 w-11 ring-1 ring-border/50">
														<AvatarImage src={staff.profileImage || staff.avatar} />
														<AvatarFallback>
															{staff.firstName[0]}
															{staff.lastName[0]}
														</AvatarFallback>
													</Avatar>
													<div className="min-w-0 flex-1">
														<p className="truncate text-sm font-semibold">
															{staff.firstName} {staff.lastName}
														</p>
														<p className="truncate text-xs text-muted-foreground">
															{staff.position || staff.role}
															{staff.email ? ` • ${staff.email}` : ""}
														</p>
													</div>
													<Icon icon="solar:chat-round-dots-bold-duotone" className="h-5 w-5 shrink-0 text-primary" />
												</button>
											))
										)}
									</div>
								</ScrollArea>
							</div>
							{!isLoadingStaff && filteredStaff.length > 0 && (
								<div className="shrink-0 border-t bg-muted/20 px-4 py-2 text-center text-xs text-muted-foreground">
									{filteredStaff.length} teammate{filteredStaff.length !== 1 ? "s" : ""} — scroll to browse
								</div>
							)}
						</Card>
					</div>
				)}

				{/* Clear Chat Confirmation Dialog */}
				{showClearChatDialog && (
					<div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
						<Card className="w-full max-w-md shadow-2xl">
							<CardContent className="p-6">
								<div className="mb-4 flex items-center gap-3">
									<div className="flex h-11 w-11 items-center justify-center rounded-full bg-destructive/10">
										<Icon icon="solar:trash-bin-trash-bold-duotone" size={24} className="text-destructive" />
									</div>
									<div>
										<h3 className="text-lg font-semibold">Clear chat</h3>
										<p className="text-sm text-muted-foreground">This action cannot be undone</p>
									</div>
								</div>
								<p className="mb-6 text-sm text-muted-foreground">
									Delete all messages between you and {selectedConversation?.participant.firstName}{" "}
									{selectedConversation?.participant.lastName}?
								</p>
								<div className="flex justify-end gap-3">
									<Button variant="outline" onClick={() => setShowClearChatDialog(false)}>
										Cancel
									</Button>
									<Button variant="destructive" onClick={handleClearChat}>
										<Icon icon="solar:trash-bin-trash-bold-duotone" size={16} className="mr-2" />
										Clear chat
									</Button>
								</div>
							</CardContent>
						</Card>
					</div>
				)}
			</div>
		</div>
	);
}
