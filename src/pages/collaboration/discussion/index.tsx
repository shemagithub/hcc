import { useState, useEffect, useRef, useMemo } from "react";
import { useSearchParams } from "react-router";
import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Textarea } from "@/ui/textarea";
import { Text, Title } from "@/ui/typography";
import { Avatar, AvatarFallback, AvatarImage } from "@/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Input } from "@/ui/input";
import { ScrollArea } from "@/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/ui/dropdown-menu";
import { toast } from "sonner";
import opportunityService, { type Opportunity } from "@/api/services/opportunityService";
import { useStaffInfo } from "@/store/staffStore";
import { useRoleAccess } from "@/hooks/use-role-access";
import discussionService, { type Discussion, type CreateDiscussionRequest } from "@/api/services/discussionService";
import { useVoiceRecording } from "@/hooks/useVoiceRecording";
import staffAuthService from "@/api/services/staffAuthService";
import { useImageViewController } from "@/components/image-viewer";
import { useConfirm } from "@/components/confirm-dialog";
import { cn } from "@/utils";

type FilterType = "all" | "non_approved" | "approved" | "pending" | "under_review" | "rejected";

export default function OpportunityDiscussionPage() {
	const staffInfo = useStaffInfo();
	const { isSuperAdmin } = useRoleAccess();
	const { confirm } = useConfirm();
	const { openViewer } = useImageViewController();
	const [searchParams] = useSearchParams();
	const [selectedOpportunityId, setSelectedOpportunityId] = useState<string>("");
	const [allOpportunities, setAllOpportunities] = useState<Opportunity[]>([]);
	const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
	const [discussions, setDiscussions] = useState<Discussion[]>([]);
	const [isLoadingOpportunities, setIsLoadingOpportunities] = useState(false);
	const [isLoadingDiscussions, setIsLoadingDiscussions] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [newComment, setNewComment] = useState("");
	const [filterType, setFilterType] = useState<FilterType>("all");
	const [opportunitySearch, setOpportunitySearch] = useState("");

	// File upload states
	const [selectedFile, setSelectedFile] = useState<File | null>(null);
	const [selectedImage, setSelectedImage] = useState<string | null>(null);
	const [previewUrl, setPreviewUrl] = useState<string | null>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const imageInputRef = useRef<HTMLInputElement>(null);
	const messagesEndRef = useRef<HTMLDivElement>(null);
	const audioRef = useRef<HTMLAudioElement>(null);

	// User profile modal
	const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
	const [selectedUserInfo, setSelectedUserInfo] = useState<any | null>(null);
	const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
	const [isLoadingUserInfo, setIsLoadingUserInfo] = useState(false);

	// Reply/Edit/Delete/Pin states
	const [replyingTo, setReplyingTo] = useState<Discussion | null>(null);
	const [editingMessage, setEditingMessage] = useState<Discussion | null>(null);
	const [editContent, setEditContent] = useState("");

	// Voice recording hook
	const {
		isRecording,
		isPaused,
		duration,
		audioBlob,
		audioUrl,
		startRecording,
		stopRecording,
		pauseRecording,
		resumeRecording,
		clearRecording,
	} = useVoiceRecording();

	// Load all opportunities
	const loadOpportunities = async () => {
		try {
			setIsLoadingOpportunities(true);
			const response = await opportunityService.getOpportunities({
				limit: 500,
				includeAll: isSuperAdmin,
				forDiscussion: true,
			});

			console.log("Opportunities response:", response);

			// Handle different response formats
			let opportunitiesData: Opportunity[] = [];

			if (response) {
				if (response.success && response.data && Array.isArray(response.data)) {
					opportunitiesData = response.data;
				} else if (Array.isArray(response)) {
					opportunitiesData = response;
				} else if (response.data && Array.isArray(response.data)) {
					opportunitiesData = response.data;
				}
			}

			console.log("Processed opportunities:", opportunitiesData);

			if (opportunitiesData.length > 0) {
				setAllOpportunities(opportunitiesData);
				applyFilter(opportunitiesData, filterType);
			} else {
				console.warn("No opportunities found in response");
				setAllOpportunities([]);
				setOpportunities([]);
			}
		} catch (error: any) {
			console.error("Error loading opportunities:", error);
			toast.error(error.message || "Failed to load opportunities");
			setAllOpportunities([]);
			setOpportunities([]);
		} finally {
			setIsLoadingOpportunities(false);
		}
	};

	// Apply filter to opportunities
	const applyFilter = (opps: Opportunity[], filter: FilterType) => {
		let filtered: Opportunity[];

		switch (filter) {
			case "non_approved":
				filtered = opps.filter((opp) => opp.decision !== "approved");
				break;
			case "approved":
				filtered = opps.filter((opp) => opp.decision === "approved");
				break;
			case "pending":
				filtered = opps.filter((opp) => opp.decision === "pending");
				break;
			case "under_review":
				filtered = opps.filter((opp) => opp.decision === "under_review");
				break;
			case "rejected":
				filtered = opps.filter((opp) => opp.decision === "rejected");
				break;
			default:
				filtered = opps;
		}

		setOpportunities(filtered);

		// Clear selection if selected opportunity is not in filtered list
		if (selectedOpportunityId) {
			const isStillAvailable = filtered.some(
				(opp) => opp.dbId?.toString() === selectedOpportunityId || opp.id?.toString() === selectedOpportunityId,
			);
			if (!isStillAvailable) {
				setSelectedOpportunityId("");
				setDiscussions([]);
			}
		}
	};

	// Handle filter change
	const handleFilterChange = (filter: FilterType) => {
		setFilterType(filter);
		applyFilter(allOpportunities, filter);
	};

	// Load discussions for selected opportunity
	const loadDiscussions = async (opportunityId: string, silent = false) => {
		if (!opportunityId || opportunityId === "__none__") {
			setDiscussions([]);
			return;
		}

		try {
			// Only show loading indicator if not a silent refresh (polling)
			if (!silent) {
				setIsLoadingDiscussions(true);
			}

			// Get the database ID from all opportunities (not filtered)
			const selectedOpp = allOpportunities.find(
				(opp) => opp.id === opportunityId || opp.dbId?.toString() === opportunityId,
			);

			if (!selectedOpp) {
				console.warn("Selected opportunity not found for ID:", opportunityId);
				setDiscussions([]);
				return;
			}

			// Use dbId if available, otherwise use the id
			const opportunityDbId = selectedOpp.dbId || parseInt(opportunityId);

			if (!opportunityDbId || isNaN(opportunityDbId)) {
				console.warn("Invalid opportunity DB ID:", opportunityDbId);
				setDiscussions([]);
				return;
			}

			if (!silent) {
				console.log("📥 Loading discussions for opportunity ID:", opportunityDbId);
			}
			const response = await discussionService.getDiscussions({ opportunityId: opportunityDbId });

			if (!silent) {
				console.log("📥 Discussions response:", response);
			}

			if (response && response.success && response.data) {
				const newDiscussions = response.data;
				if (!silent) {
					console.log("✅ Loaded discussions:", newDiscussions.length);
				}

				// Only update if discussions have changed (to avoid unnecessary re-renders)
				setDiscussions((prevDiscussions) => {
					// Compare by checking if lengths differ or if any discussion IDs are different
					if (prevDiscussions.length !== newDiscussions.length) {
						return newDiscussions;
					}

					// Check if any discussion is new or updated
					const prevIds = new Set(prevDiscussions.map((d) => d.dbId || d.id));
					const newIds = new Set(newDiscussions.map((d) => d.dbId || d.id));

					if (
						prevIds.size !== newIds.size ||
						Array.from(prevIds).some((id) => !newIds.has(id)) ||
						Array.from(newIds).some((id) => !prevIds.has(id))
					) {
						return newDiscussions;
					}

					// Check for updated discussions (by comparing updatedAt)
					const hasUpdates = newDiscussions.some((newDisc) => {
						const prevDisc = prevDiscussions.find((p) => (p.dbId || p.id) === (newDisc.dbId || newDisc.id));
						return !prevDisc || prevDisc.updatedAt !== newDisc.updatedAt;
					});

					return hasUpdates ? newDiscussions : prevDiscussions;
				});
			} else if (response && Array.isArray(response)) {
				// Handle case where response is directly an array
				if (!silent) {
					console.log("✅ Loaded discussions (array):", response.length);
				}
				setDiscussions(response);
			} else if (response && response.data && Array.isArray(response.data)) {
				if (!silent) {
					console.log("✅ Loaded discussions (data array):", response.data.length);
				}
				setDiscussions(response.data);
			} else {
				if (!silent) {
					console.warn("⚠️ Unexpected response format:", response);
				}
				setDiscussions([]);
			}
		} catch (error: any) {
			if (!silent) {
				console.error("❌ Error loading discussions:", error);
				toast.error(error.message || "Failed to load discussions");
			}
			// Don't clear discussions on silent refresh errors to avoid flickering
			if (!silent) {
				setDiscussions([]);
			}
		} finally {
			if (!silent) {
				setIsLoadingDiscussions(false);
			}
		}
	};

	// Scroll to bottom when new messages arrive
	useEffect(() => {
		if (messagesEndRef.current) {
			messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
		}
	}, [discussions]);

	// Debug: Log discussions when they change
	useEffect(() => {
		console.log("📋 Discussions state updated:", {
			count: discussions.length,
			discussions: discussions.map((d) => ({
				id: d.id,
				dbId: d.dbId,
				opportunityId: d.opportunityId,
				content: d.content?.substring(0, 30),
				messageType: d.messageType,
				authorName: d.authorName,
			})),
		});
	}, [discussions]);

	useEffect(() => {
		loadOpportunities();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	useEffect(() => {
		const opportunityFromUrl = searchParams.get("opportunity");
		if (opportunityFromUrl && allOpportunities.length > 0) {
			const match = allOpportunities.find(
				(opp) => opp.dbId?.toString() === opportunityFromUrl || opp.id?.toString() === opportunityFromUrl,
			);
			if (match) {
				const id = match.dbId?.toString() || match.id?.toString() || "";
				if (id && id !== selectedOpportunityId) {
					setSelectedOpportunityId(id);
				}
			}
		}
	}, [searchParams, allOpportunities, selectedOpportunityId]);

	useEffect(() => {
		if (allOpportunities.length > 0) {
			applyFilter(allOpportunities, filterType);
		}
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [filterType, allOpportunities.length]);

	// Auto-refresh discussions every 3 seconds when an opportunity is selected
	useEffect(() => {
		if (!selectedOpportunityId || selectedOpportunityId === "__none__") {
			setDiscussions([]);
			return;
		}

		// Load immediately (with loading indicator)
		loadDiscussions(selectedOpportunityId, false);

		// Set up polling interval (every 3 seconds) - silent refresh
		const intervalId = setInterval(() => {
			loadDiscussions(selectedOpportunityId, true);
		}, 3000);

		// Cleanup interval on unmount or when opportunity changes
		return () => {
			clearInterval(intervalId);
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [selectedOpportunityId]);

	// Handle file selection
	const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		// Check file size (200MB max)
		const maxSize = 200 * 1024 * 1024;
		if (file.size > maxSize) {
			toast.error("File size exceeds 200MB limit");
			return;
		}

		setSelectedFile(file);

		// If it's an image, create preview
		if (file.type.startsWith("image/")) {
			const reader = new FileReader();
			reader.onload = (e) => {
				setSelectedImage(e.target?.result as string);
				setPreviewUrl(e.target?.result as string);
			};
			reader.readAsDataURL(file);
		} else {
			setSelectedImage(null);
			setPreviewUrl(null);
		}
	};

	// Handle image selection
	const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		// Check if it's an image
		if (!file.type.startsWith("image/")) {
			toast.error("Please select an image file");
			return;
		}

		// Check file size (50MB max for images)
		const maxSize = 50 * 1024 * 1024;
		if (file.size > maxSize) {
			toast.error("Image size exceeds 50MB limit");
			return;
		}

		setSelectedFile(file);
		const reader = new FileReader();
		reader.onload = (e) => {
			setSelectedImage(e.target?.result as string);
			setPreviewUrl(e.target?.result as string);
		};
		reader.readAsDataURL(file);
	};

	// Convert file to base64
	const convertFileToBase64 = (file: File): Promise<string> => {
		return new Promise((resolve, reject) => {
			const reader = new FileReader();
			reader.onload = () => {
				if (typeof reader.result === "string") {
					resolve(reader.result);
				} else {
					reject(new Error("Failed to convert file to base64"));
				}
			};
			reader.onerror = () => reject(new Error("Failed to read file"));
			reader.readAsDataURL(file);
		});
	};

	// Format duration for voice notes
	const formatDuration = (seconds: number) => {
		const mins = Math.floor(seconds / 60);
		const secs = seconds % 60;
		return `${mins}:${secs.toString().padStart(2, "0")}`;
	};

	// Handle sending voice note
	const handleSendVoiceNote = async () => {
		if (!audioBlob || !selectedOpportunityId || selectedOpportunityId === "__none__") {
			return;
		}

		if (!staffInfo.id) {
			toast.error("User information not available. Please refresh the page.");
			return;
		}

		try {
			setIsSubmitting(true);

			// Convert audio blob to base64
			const base64Audio = await convertFileToBase64(new File([audioBlob], "voice.webm", { type: "audio/webm" }));

			// Get the database ID from all opportunities
			const selectedOpp = allOpportunities.find(
				(opp) => opp.id === selectedOpportunityId || opp.dbId?.toString() === selectedOpportunityId,
			);

			if (!selectedOpp) {
				toast.error("Selected opportunity not found");
				return;
			}

			const opportunityDbId = selectedOpp.dbId || parseInt(selectedOpportunityId);

			if (!opportunityDbId || isNaN(opportunityDbId)) {
				toast.error("Invalid opportunity ID");
				return;
			}

			const discussionData: CreateDiscussionRequest = {
				opportunityId: opportunityDbId,
				content: "Voice note",
				messageType: "voice",
				fileData: base64Audio,
				fileName: `voice_note_${Date.now()}.webm`,
				fileSize: audioBlob.size,
				fileType: "audio/webm",
				voiceDuration: duration,
				authorId: staffInfo.id,
				authorName:
					staffInfo.firstName && staffInfo.lastName
						? `${staffInfo.firstName} ${staffInfo.lastName}`
						: staffInfo.email || "Unknown User",
			};

			const response = await discussionService.createDiscussion(discussionData);
			console.log("📥 Create voice note response:", response);

			if (response && response.success) {
				toast.success("Voice note sent successfully");
				clearRecording();

				// Reload discussions after a short delay to ensure database is updated
				setTimeout(() => {
					console.log("🔄 Reloading discussions after voice note sent...");
					loadDiscussions(selectedOpportunityId);
				}, 500);
			} else {
				toast.error(response?.message || "Failed to send voice note");
			}
		} catch (error: any) {
			console.error("Error sending voice note:", error);
			toast.error(error.message || "Failed to send voice note");
		} finally {
			setIsSubmitting(false);
		}
	};

	// Handle submit comment with file/image/voice support
	const handleSubmitComment = async () => {
		if (!selectedOpportunityId || selectedOpportunityId === "__none__") {
			toast.error("Please select an opportunity first");
			return;
		}

		if (!staffInfo.id) {
			toast.error("User information not available. Please refresh the page.");
			return;
		}

		// Determine message type
		let messageType: "text" | "image" | "file" | "voice" = "text";
		let fileData: string | undefined;
		let fileName: string | undefined;
		let fileSize: number | undefined;
		let fileType: string | undefined;

		// Check if we have a voice note first (handled separately)
		if (audioBlob) {
			// Voice note is handled in handleSendVoiceNote, so this shouldn't happen here
			// But we'll set it just in case
			messageType = "voice";
		} else if (selectedImage && selectedFile) {
			// Image message
			messageType = "image";
			fileData = selectedImage;
			fileName = selectedFile.name;
			fileSize = selectedFile.size;
			fileType = selectedFile.type;
		} else if (selectedFile && !selectedImage) {
			// File message
			messageType = "file";
			try {
				fileData = await convertFileToBase64(selectedFile);
				fileName = selectedFile.name;
				fileSize = selectedFile.size;
				fileType = selectedFile.type;
			} catch (error) {
				toast.error("Failed to process file");
				return;
			}
		}

		// Validate that we have either content or a file
		if (!newComment.trim() && !selectedFile && !fileData) {
			toast.error("Please enter a message or attach a file");
			return;
		}

		try {
			setIsSubmitting(true);

			// Get the database ID from all opportunities
			const selectedOpp = allOpportunities.find(
				(opp) => opp.id === selectedOpportunityId || opp.dbId?.toString() === selectedOpportunityId,
			);

			if (!selectedOpp) {
				toast.error("Selected opportunity not found");
				return;
			}

			const opportunityDbId = selectedOpp.dbId || parseInt(selectedOpportunityId);

			if (!opportunityDbId || isNaN(opportunityDbId)) {
				toast.error("Invalid opportunity ID");
				return;
			}

			const authorName =
				staffInfo.firstName && staffInfo.lastName
					? `${staffInfo.firstName} ${staffInfo.lastName}`
					: staffInfo.email || "Unknown User";

			// Determine content based on message type
			let messageContent = newComment.trim();
			if (!messageContent) {
				switch (messageType) {
					case "image":
						messageContent = "Image";
						break;
					case "file":
						messageContent = fileName || "File";
						break;
					case "voice":
						messageContent = "Voice note";
						break;
					default:
						messageContent = "";
				}
			}

			const discussionData: CreateDiscussionRequest = {
				opportunityId: opportunityDbId,
				content: messageContent,
				messageType,
				fileData,
				fileName,
				fileSize,
				fileType,
				authorId: staffInfo.id,
				authorName: authorName,
				replyToId: replyingTo ? replyingTo.dbId || parseInt(replyingTo.id) : undefined,
			};

			console.log("📤 Sending discussion data:", {
				opportunityId: discussionData.opportunityId,
				messageType: discussionData.messageType,
				hasContent: !!discussionData.content,
				contentLength: discussionData.content?.length,
				hasFileData: !!discussionData.fileData,
				authorId: discussionData.authorId,
				authorName: discussionData.authorName,
			});

			const response = await discussionService.createDiscussion(discussionData);
			console.log("📥 Create discussion response:", response);

			if (response && response.success) {
				toast.success("Message sent successfully");
				setNewComment("");
				setSelectedFile(null);
				setSelectedImage(null);
				setPreviewUrl(null);
				setReplyingTo(null);
				if (fileInputRef.current) fileInputRef.current.value = "";
				if (imageInputRef.current) imageInputRef.current.value = "";

				// Reload discussions after a short delay to ensure database is updated
				setTimeout(() => {
					console.log("🔄 Reloading discussions after message sent...");
					loadDiscussions(selectedOpportunityId);
				}, 500);
			} else {
				toast.error(response?.message || "Failed to send message");
			}
		} catch (error: any) {
			console.error("Error posting comment:", error);
			toast.error(error.message || "Failed to post message");
		} finally {
			setIsSubmitting(false);
		}
	};

	const selectedOpportunity = allOpportunities.find(
		(opp) => opp.dbId?.toString() === selectedOpportunityId || opp.id?.toString() === selectedOpportunityId,
	);

	const isCurrentUser = (authorId: number | undefined) => {
		return staffInfo.id === authorId;
	};

	const findDiscussionById = (id: number | null | undefined): Discussion | null => {
		if (!id) return null;
		return discussions.find((d) => d.dbId === id || parseInt(d.id) === id) || null;
	};

	const formatMessageTime = (dateString: string) => {
		const date = new Date(dateString);
		return date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
	};

	const formatDateSeparator = (dateString: string) => {
		const date = new Date(dateString);
		const today = new Date();
		const yesterday = new Date(today);
		yesterday.setDate(yesterday.getDate() - 1);

		if (date.toDateString() === today.toDateString()) return "Today";
		if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
		return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
	};

	const shouldShowDateSeparator = (index: number) => {
		if (index === 0) return true;
		const prev = discussions[index - 1];
		const curr = discussions[index];
		const prevDate = new Date(prev.createdAt || prev.timestamp || 0).toDateString();
		const currDate = new Date(curr.createdAt || curr.timestamp || 0).toDateString();
		return prevDate !== currDate;
	};

	const shouldShowAuthorHeader = (index: number) => {
		if (index === 0) return true;
		const prev = discussions[index - 1];
		const curr = discussions[index];
		if (prev.authorId !== curr.authorId) return true;
		const prevTime = new Date(prev.createdAt || prev.timestamp || 0).getTime();
		const currTime = new Date(curr.createdAt || curr.timestamp || 0).getTime();
		return currTime - prevTime > 5 * 60 * 1000;
	};

	const pinnedDiscussions = useMemo(() => discussions.filter((d) => d.isPinned), [discussions]);

	const displayedOpportunities = useMemo(() => {
		const query = opportunitySearch.trim().toLowerCase();
		if (!query) return opportunities;
		return opportunities.filter(
			(opp) =>
				opp.name?.toLowerCase().includes(query) ||
				opp.client?.toLowerCase().includes(query) ||
				opp.department?.toLowerCase().includes(query) ||
				opp.status?.toLowerCase().includes(query),
		);
	}, [opportunities, opportunitySearch]);

	const renderMessageBody = (discussion: Discussion, isMe: boolean) => (
		<>
			{discussion.replyToId && (
				<div
					className={cn(
						"mb-2 rounded-lg border-l-[3px] px-2.5 py-1.5 text-xs",
						isMe ? "border-primary-foreground/50 bg-black/10" : "border-primary/40 bg-primary/5",
					)}
				>
					{(() => {
						const repliedTo = findDiscussionById(discussion.replyToId);
						return repliedTo ? (
							<>
								<p className={cn("font-semibold opacity-80", isMe ? "text-primary-foreground" : "text-primary")}>
									{repliedTo.authorName}
								</p>
								<p className="mt-0.5 line-clamp-2 opacity-70">
									{repliedTo.content ||
										(repliedTo.messageType === "image"
											? "Image"
											: repliedTo.messageType === "file"
												? repliedTo.fileName
												: "Voice note")}
								</p>
							</>
						) : null;
					})()}
				</div>
			)}

			{discussion.messageType === "image" && discussion.fileData ? (
				<div className="space-y-2">
					<img
						src={discussion.fileData}
						alt={discussion.fileName || "Image"}
						className="max-h-64 max-w-full cursor-pointer rounded-xl object-contain transition-opacity hover:opacity-90"
						onClick={(e) => {
							e.stopPropagation();
							openViewer(discussion.fileData!, discussion.fileName || "Image");
						}}
					/>
					{discussion.content && discussion.content !== "Image" && (
						<p className="whitespace-pre-wrap break-words text-sm leading-relaxed">{discussion.content}</p>
					)}
				</div>
			) : discussion.messageType === "voice" && discussion.fileData ? (
				<div className="flex min-w-[180px] items-center gap-3">
					<Button
						variant="ghost"
						size="sm"
						className={cn(
							"h-9 w-9 shrink-0 rounded-full",
							isMe ? "bg-primary-foreground/15 hover:bg-primary-foreground/25 text-primary-foreground" : "",
						)}
						onClick={() => {
							if (audioRef.current) {
								audioRef.current.src = discussion.fileData || "";
								audioRef.current.play();
							}
						}}
					>
						<Icon icon="solar:play-bold-duotone" size={18} />
					</Button>
					<div className="flex-1">
						<p className="text-sm font-medium">Voice note</p>
						{discussion.voiceDuration && (
							<p className="text-xs opacity-75">{formatDuration(discussion.voiceDuration)}</p>
						)}
					</div>
				</div>
			) : discussion.messageType === "file" && discussion.fileData ? (
				<div className="flex min-w-[200px] items-center gap-3">
					<div
						className={cn(
							"flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
							isMe ? "bg-primary-foreground/15" : "bg-muted",
						)}
					>
						<Icon icon="solar:document-bold-duotone" size={22} />
					</div>
					<div className="min-w-0 flex-1">
						<p className="truncate text-sm font-medium">{discussion.fileName || "File"}</p>
						{discussion.fileSize && (
							<p className="text-xs opacity-75">{(discussion.fileSize / 1024 / 1024).toFixed(2)} MB</p>
						)}
					</div>
					<Button
						variant="ghost"
						size="sm"
						className="h-8 w-8 shrink-0 rounded-full"
						onClick={() => {
							const link = document.createElement("a");
							link.href = discussion.fileData || "";
							link.download = discussion.fileName || "file";
							link.click();
						}}
					>
						<Icon icon="solar:download-bold-duotone" size={16} />
					</Button>
				</div>
			) : (
				<p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
					{discussion.content || "(No content)"}
				</p>
			)}

			<div
				className={cn(
					"mt-1 flex items-center justify-end gap-1.5",
					isMe ? "text-primary-foreground/70" : "text-muted-foreground",
				)}
			>
				{discussion.isEdited && <span className="text-[10px] italic opacity-80">edited</span>}
				<span className="text-[10px]">
					{formatMessageTime(discussion.createdAt || discussion.timestamp || new Date().toISOString())}
				</span>
				{isMe && <Icon icon="solar:check-read-bold-duotone" size={14} className="opacity-80" />}
			</div>
		</>
	);

	// Handle profile image click
	const handleProfileClick = async (userId: number) => {
		setSelectedUserId(userId);
		setIsProfileModalOpen(true);
		setIsLoadingUserInfo(true);

		try {
			const userInfo = await staffAuthService.getStaffById(userId);
			setSelectedUserInfo(userInfo);
		} catch (error) {
			console.error("Error loading user info:", error);
			toast.error("Failed to load user information");
		} finally {
			setIsLoadingUserInfo(false);
		}
	};

	// Handle reply
	const handleReply = (discussion: Discussion) => {
		setReplyingTo(discussion);
		setEditingMessage(null);
	};

	// Handle edit
	const handleEdit = (discussion: Discussion) => {
		setEditingMessage(discussion);
		setEditContent(discussion.content || "");
		setReplyingTo(null);
	};

	// Handle save edit
	const handleSaveEdit = async () => {
		if (!editingMessage || !editContent.trim()) return;

		try {
			setIsSubmitting(true);
			const response = await discussionService.editDiscussion(
				editingMessage.dbId || parseInt(editingMessage.id),
				editContent.trim(),
			);

			if (response.success) {
				toast.success("Message updated successfully");
				setEditingMessage(null);
				setEditContent("");
				loadDiscussions(selectedOpportunityId);
			} else {
				toast.error(response.message || "Failed to update message");
			}
		} catch (error: any) {
			console.error("Error updating message:", error);
			toast.error(error.message || "Failed to update message");
		} finally {
			setIsSubmitting(false);
		}
	};

	// Handle delete/unsend
	const handleDelete = async (discussion: Discussion) => {
		if (!(await confirm("Are you sure you want to delete this message? This action cannot be undone."))) return;

		try {
			setIsSubmitting(true);
			const response = await discussionService.deleteDiscussion(
				discussion.dbId || parseInt(discussion.id),
				staffInfo.id,
			);

			if (response.success) {
				toast.success("Message deleted successfully");
				loadDiscussions(selectedOpportunityId);
			} else {
				toast.error(response.message || "Failed to delete message");
			}
		} catch (error: any) {
			console.error("Error deleting message:", error);
			toast.error(error.message || "Failed to delete message");
		} finally {
			setIsSubmitting(false);
		}
	};

	// Handle pin/unpin
	const handlePin = async (discussion: Discussion) => {
		try {
			setIsSubmitting(true);
			const response = await discussionService.pinDiscussion(
				discussion.dbId || parseInt(discussion.id),
				!discussion.isPinned,
				staffInfo.id,
			);

			if (response.success) {
				toast.success(discussion.isPinned ? "Message unpinned" : "Message pinned");
				loadDiscussions(selectedOpportunityId);
			} else {
				toast.error(response.message || "Failed to pin/unpin message");
			}
		} catch (error: any) {
			console.error("Error pinning message:", error);
			toast.error(error.message || "Failed to pin/unpin message");
		} finally {
			setIsSubmitting(false);
		}
	};

	// Cancel reply/edit
	const handleCancelReply = () => {
		setReplyingTo(null);
		setEditingMessage(null);
		setEditContent("");
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<Title as="h1" className="text-3xl font-bold">
						Opportunity Discussions
					</Title>
					<Text className="text-muted-foreground">Discuss and collaborate on opportunities with your team</Text>
				</div>
			</div>

			<div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
				{/* Left Sidebar - Opportunity List */}
				<div className="lg:col-span-1">
					<Card className="flex h-[calc(100vh-200px)] flex-col overflow-hidden">
						<CardHeader className="shrink-0 space-y-3 border-b pb-3">
							<div className="flex items-center justify-between gap-2">
								<CardTitle className="flex items-center gap-2 text-base">
									<Icon icon="solar:target-bold-duotone" size={20} />
									Opportunities
								</CardTitle>
								<Badge variant="secondary" className="shrink-0 text-xs">
									{isLoadingOpportunities ? "..." : `${opportunities.length}`}
								</Badge>
							</div>
							<Text className="text-xs text-muted-foreground">
								{isSuperAdmin ? "All opportunities in the system" : "Opportunities assigned to you"}
							</Text>
							<div className="relative">
								<Icon
									icon="solar:magnifer-linear"
									className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
								/>
								<Input
									placeholder="Search opportunities..."
									value={opportunitySearch}
									onChange={(e) => setOpportunitySearch(e.target.value)}
									className="h-9 pl-9"
									disabled={isLoadingOpportunities}
								/>
							</div>
							<Select
								value={filterType}
								onValueChange={(value) => handleFilterChange(value as FilterType)}
								disabled={isLoadingOpportunities}
							>
								<SelectTrigger id="filter-type" className="h-9">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">All</SelectItem>
									<SelectItem value="non_approved">Non-Approved</SelectItem>
									<SelectItem value="approved">Approved</SelectItem>
									<SelectItem value="pending">Pending</SelectItem>
									<SelectItem value="under_review">Under Review</SelectItem>
									<SelectItem value="rejected">Rejected</SelectItem>
								</SelectContent>
							</Select>
						</CardHeader>
						<CardContent className="min-h-0 flex-1 p-0">
							{isLoadingOpportunities ? (
								<div className="flex items-center justify-center py-12">
									<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin text-primary" />
								</div>
							) : displayedOpportunities.length === 0 ? (
								<div className="flex flex-col items-center justify-center px-4 py-12 text-center">
									<Icon icon="solar:info-circle-bold-duotone" className="mb-2 h-10 w-10 text-muted-foreground" />
									<Text className="text-sm font-medium">
										{opportunitySearch.trim()
											? "No matching opportunities"
											: filterType === "all"
												? "No opportunities available"
												: `No ${filterType.replace("_", " ")} opportunities`}
									</Text>
									{opportunitySearch.trim() && (
										<Button
											variant="link"
											size="sm"
											className="mt-1 h-auto p-0 text-xs"
											onClick={() => setOpportunitySearch("")}
										>
											Clear search
										</Button>
									)}
								</div>
							) : (
								<ScrollArea className="h-full">
									<div className="space-y-1 p-2">
										{displayedOpportunities.map((opp) => {
											const oppId = opp.dbId?.toString() || opp.id?.toString();
											if (!oppId) return null;
											const isSelected = selectedOpportunityId === oppId;

											return (
												<button
													key={oppId}
													type="button"
													onClick={() => setSelectedOpportunityId(oppId)}
													className={cn(
														"flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition-colors",
														isSelected
															? "border-primary/30 bg-primary/10 shadow-sm"
															: "border-transparent hover:border-border hover:bg-muted/50",
													)}
												>
													<Avatar className="mt-0.5 h-10 w-10 shrink-0">
														<AvatarFallback
															className={cn(
																"text-sm font-semibold",
																isSelected ? "bg-primary text-primary-foreground" : "bg-muted",
															)}
														>
															{opp.name?.charAt(0) || "O"}
														</AvatarFallback>
													</Avatar>
													<div className="min-w-0 flex-1">
														<div className="flex items-start justify-between gap-2">
															<p
																className={cn(
																	"truncate text-sm font-semibold leading-tight",
																	isSelected && "text-primary",
																)}
															>
																{opp.name}
															</p>
															{isSelected && (
																<Icon icon="solar:check-circle-bold" className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
															)}
														</div>
														<p className="mt-0.5 truncate text-xs text-muted-foreground">{opp.client || "No client"}</p>
														<div className="mt-1.5 flex flex-wrap items-center gap-1">
															<Badge variant="outline" className="h-5 px-1.5 text-[10px] capitalize">
																{opp.status}
															</Badge>
															{opp.decision && (
																<Badge
																	variant={
																		opp.decision === "approved"
																			? "default"
																			: opp.decision === "rejected"
																				? "destructive"
																				: "secondary"
																	}
																	className="h-5 px-1.5 text-[10px] capitalize"
																>
																	{opp.decision.replace(/_/g, " ")}
																</Badge>
															)}
															{opp.department && (
																<span className="truncate text-[10px] text-muted-foreground">{opp.department}</span>
															)}
														</div>
													</div>
												</button>
											);
										})}
									</div>
								</ScrollArea>
							)}
						</CardContent>
					</Card>
				</div>

				{/* Right Side - Chat Interface */}
				<div className="lg:col-span-2">
					<Card className="flex h-[calc(100vh-200px)] flex-col overflow-hidden border-0 shadow-lg">
						{/* Chat Header */}
						<div className="border-b bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-4 py-3">
							<div className="flex items-center justify-between gap-3">
								<div className="flex min-w-0 items-center gap-3">
									<div className="relative">
										<Avatar className="h-11 w-11 ring-2 ring-primary/20">
											<AvatarFallback className="bg-primary/10 font-semibold text-primary">
												{selectedOpportunity?.name?.charAt(0) || "O"}
											</AvatarFallback>
										</Avatar>
										{selectedOpportunity && (
											<span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-background bg-emerald-500" />
										)}
									</div>
									<div className="min-w-0">
										<CardTitle className="truncate text-base font-semibold">
											{selectedOpportunity ? selectedOpportunity.name : "Select an opportunity"}
										</CardTitle>
										<div className="flex flex-wrap items-center gap-2">
											{selectedOpportunity && (
												<>
													<Text variant="body2" className="text-xs text-muted-foreground">
														{discussions.length} message{discussions.length !== 1 ? "s" : ""}
													</Text>
													{selectedOpportunity.client && (
														<>
															<span className="text-muted-foreground/50">•</span>
															<Text variant="body2" className="truncate text-xs text-muted-foreground">
																{selectedOpportunity.client}
															</Text>
														</>
													)}
												</>
											)}
										</div>
									</div>
								</div>
								{selectedOpportunity && (
									<Badge variant="outline" className="hidden shrink-0 text-xs capitalize sm:inline-flex">
										{selectedOpportunity.decision?.replace("_", " ") || "pending"}
									</Badge>
								)}
							</div>
						</div>

						{/* Chat Messages Area */}
						<CardContent className="flex flex-1 flex-col overflow-hidden p-0">
							{!selectedOpportunityId ? (
								<div className="flex flex-1 items-center justify-center bg-muted/20 px-6">
									<div className="max-w-sm text-center">
										<div className="mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
											<Icon icon="solar:chat-square-call-bold-duotone" className="h-10 w-10 text-primary" />
										</div>
										<Text className="font-medium">Start a team discussion</Text>
										<Text className="mt-1 text-sm text-muted-foreground">
											Select an opportunity from the left panel to view and join the conversation.
										</Text>
									</div>
								</div>
							) : (
								<>
									{/* Messages List */}
									<ScrollArea className="flex-1 bg-[linear-gradient(180deg,hsl(var(--muted)/0.35)_0%,hsl(var(--background))_100%)]">
										<div className="min-h-full space-y-1 bg-[radial-gradient(circle_at_1px_1px,hsl(var(--muted-foreground)/0.06)_1px,transparent_0)] bg-[length:24px_24px] p-4">
											{isLoadingDiscussions ? (
												<div className="flex items-center justify-center py-12">
													<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin text-primary" />
												</div>
											) : discussions.length === 0 ? (
												<div className="flex flex-col items-center justify-center py-16 text-center">
													<div className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
														<Icon icon="solar:chat-square-call-bold-duotone" className="h-8 w-8 text-primary" />
													</div>
													<Text className="font-medium">No messages yet</Text>
													<Text className="mt-1 max-w-xs text-sm text-muted-foreground">
														Be the first to share an update or ask a question about this opportunity.
													</Text>
												</div>
											) : (
												<>
													{pinnedDiscussions.length > 0 && (
														<div className="mb-4 rounded-xl border border-primary/20 bg-primary/5 p-3">
															<div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-primary">
																<Icon icon="solar:pin-bold-duotone" size={14} />
																Pinned ({pinnedDiscussions.length})
															</div>
															<div className="space-y-1">
																{pinnedDiscussions.slice(0, 3).map((pinned) => (
																	<p key={pinned.dbId || pinned.id} className="truncate text-xs text-muted-foreground">
																		<span className="font-medium text-foreground">{pinned.authorName}:</span>{" "}
																		{pinned.content ||
																			(pinned.messageType === "image"
																				? "Image"
																				: pinned.messageType === "file"
																					? pinned.fileName
																					: "Voice note")}
																	</p>
																))}
															</div>
														</div>
													)}

													{discussions.map((discussion, index) => {
														const isMe = isCurrentUser(discussion.authorId);
														const discussionKey = discussion.dbId || discussion.id || `discussion-${index}`;
														const showDateSep = shouldShowDateSeparator(index);
														const showAuthor = shouldShowAuthorHeader(index);
														const isGrouped = !showAuthor && !isMe;

														return (
															<div key={discussionKey}>
																{showDateSep && (
																	<div className="my-4 flex items-center justify-center">
																		<span className="rounded-full bg-background/80 px-3 py-1 text-[11px] font-medium text-muted-foreground shadow-sm backdrop-blur-sm">
																			{formatDateSeparator(
																				discussion.createdAt || discussion.timestamp || new Date().toISOString(),
																			)}
																		</span>
																	</div>
																)}

																<div
																	className={cn(
																		"group flex gap-2 px-1",
																		isMe ? "justify-end" : "justify-start",
																		isGrouped ? "mt-0.5" : "mt-3",
																	)}
																>
																	{!isMe && (
																		<div className="w-8 shrink-0">
																			{showAuthor ? (
																				<button
																					type="button"
																					onClick={(e) => {
																						e.stopPropagation();
																						if (discussion.authorProfileImage) {
																							openViewer(
																								discussion.authorProfileImage,
																								`${discussion.authorName}'s profile`,
																							);
																						} else {
																							handleProfileClick(discussion.authorId);
																						}
																					}}
																					className="cursor-pointer transition-opacity hover:opacity-80"
																				>
																					<Avatar className="h-8 w-8 ring-1 ring-border/50">
																						<AvatarImage src={discussion.authorProfileImage || undefined} />
																						<AvatarFallback className="text-xs">
																							{discussion.authorName?.charAt(0) || "U"}
																						</AvatarFallback>
																					</Avatar>
																				</button>
																			) : null}
																		</div>
																	)}

																	<div
																		className={cn(
																			"flex max-w-[78%] flex-col sm:max-w-[70%]",
																			isMe ? "items-end" : "items-start",
																			!isMe && !showAuthor && "ml-10",
																		)}
																	>
																		{!isMe && showAuthor && (
																			<button
																				type="button"
																				onClick={() => handleProfileClick(discussion.authorId)}
																				className="mb-1 cursor-pointer px-1 hover:underline"
																			>
																				<Text className="text-xs font-semibold text-primary">
																					{discussion.authorName || "Unknown User"}
																				</Text>
																			</button>
																		)}

																		<div className="relative flex items-end gap-1">
																			<div
																				className={cn(
																					"relative shadow-sm transition-shadow group-hover:shadow-md",
																					isMe
																						? cn(
																								"rounded-2xl rounded-br-md bg-primary text-primary-foreground",
																								isGrouped && "rounded-tr-md",
																							)
																						: cn(
																								"rounded-2xl rounded-bl-md bg-card text-foreground ring-1 ring-border/40",
																								isGrouped && "rounded-tl-md",
																							),
																					discussion.isPinned && "ring-2 ring-primary/30",
																				)}
																			>
																				{discussion.isPinned && (
																					<div className="absolute -left-1 -top-1 z-10 rounded-full bg-primary p-0.5 text-primary-foreground shadow">
																						<Icon icon="solar:pin-bold-duotone" className="h-3 w-3" />
																					</div>
																				)}
																				<div className="px-3.5 py-2">{renderMessageBody(discussion, isMe)}</div>
																			</div>

																			<DropdownMenu>
																				<DropdownMenuTrigger asChild>
																					<Button
																						variant="ghost"
																						size="sm"
																						className="h-7 w-7 shrink-0 p-0 opacity-0 transition-opacity group-hover:opacity-100 data-[state=open]:opacity-100"
																						onClick={(e) => e.stopPropagation()}
																					>
																						<Icon icon="solar:menu-dots-bold-duotone" size={16} />
																					</Button>
																				</DropdownMenuTrigger>
																				<DropdownMenuContent align={isMe ? "end" : "start"} className="w-48">
																					<DropdownMenuItem
																						onClick={(e) => {
																							e.stopPropagation();
																							handleReply(discussion);
																						}}
																						className="cursor-pointer"
																					>
																						<Icon icon="solar:reply-bold-duotone" className="mr-2 h-4 w-4" />
																						<span>Reply</span>
																					</DropdownMenuItem>
																					<DropdownMenuItem
																						onClick={(e) => {
																							e.stopPropagation();
																							handlePin(discussion);
																						}}
																						className="cursor-pointer"
																					>
																						<Icon
																							icon={
																								discussion.isPinned
																									? "solar:pin-slash-bold-duotone"
																									: "solar:pin-bold-duotone"
																							}
																							className="mr-2 h-4 w-4"
																						/>
																						<span>{discussion.isPinned ? "Unpin message" : "Pin message"}</span>
																					</DropdownMenuItem>
																					{isMe && (
																						<DropdownMenuItem
																							onClick={(e) => {
																								e.stopPropagation();
																								handleEdit(discussion);
																							}}
																							className="cursor-pointer"
																						>
																							<Icon icon="solar:edit-bold-duotone" className="mr-2 h-4 w-4" />
																							<span>Edit message</span>
																						</DropdownMenuItem>
																					)}
																					{isMe && (
																						<DropdownMenuItem
																							onClick={(e) => {
																								e.stopPropagation();
																								handleDelete(discussion);
																							}}
																							className="cursor-pointer text-destructive focus:text-destructive"
																						>
																							<Icon
																								icon="solar:trash-bin-trash-bold-duotone"
																								className="mr-2 h-4 w-4"
																							/>
																							<span>Delete message</span>
																						</DropdownMenuItem>
																					)}
																				</DropdownMenuContent>
																			</DropdownMenu>
																		</div>
																	</div>

																	{isMe && (
																		<div className="w-8 shrink-0">
																			{showAuthor ? (
																				<Avatar className="h-8 w-8 ring-1 ring-primary/20">
																					<AvatarImage src={staffInfo.profileImage || undefined} />
																					<AvatarFallback className="bg-primary/10 text-xs text-primary">
																						{staffInfo.firstName?.[0] || staffInfo.email?.[0] || "U"}
																					</AvatarFallback>
																				</Avatar>
																			) : null}
																		</div>
																	)}
																</div>
															</div>
														);
													})}
												</>
											)}
											<div ref={messagesEndRef} />
										</div>
									</ScrollArea>

									{/* Voice Note Preview */}
									{(isRecording || audioBlob) && (
										<div className="border-t p-3 bg-muted/50">
											<div className="flex items-center justify-between">
												<div className="flex items-center gap-3">
													{isRecording ? (
														<>
															<Button
																variant="ghost"
																size="sm"
																onClick={isPaused ? resumeRecording : pauseRecording}
																className="h-10 w-10 rounded-full"
															>
																<Icon
																	icon={isPaused ? "solar:play-bold-duotone" : "solar:pause-bold-duotone"}
																	size={20}
																/>
															</Button>
															<div className="flex-1">
																<Text className="text-sm font-medium">Recording...</Text>
																<Text className="text-xs text-muted-foreground">{formatDuration(duration)}</Text>
															</div>
															<Button
																variant="ghost"
																size="sm"
																onClick={stopRecording}
																className="h-10 w-10 rounded-full text-destructive"
															>
																<Icon icon="solar:stop-bold-duotone" size={20} />
															</Button>
														</>
													) : audioBlob ? (
														<>
															<Button
																variant="ghost"
																size="sm"
																onClick={() => {
																	if (audioRef.current && audioUrl) {
																		audioRef.current.src = audioUrl;
																		audioRef.current.play();
																	}
																}}
																className="h-10 w-10 rounded-full"
															>
																<Icon icon="solar:play-bold-duotone" size={20} />
															</Button>
															<div className="flex-1">
																<Text className="text-sm font-medium">Voice note ({formatDuration(duration)})</Text>
															</div>
															<Button
																variant="ghost"
																size="sm"
																onClick={clearRecording}
																className="h-10 w-10 rounded-full"
															>
																<Icon icon="solar:close-circle-bold-duotone" size={20} />
															</Button>
															<Button size="sm" onClick={handleSendVoiceNote} disabled={isSubmitting}>
																<Icon icon="solar:plain-2-bold-duotone" size={16} />
															</Button>
														</>
													) : null}
												</div>
											</div>
										</div>
									)}

									{/* File/Image Preview */}
									{(selectedFile || previewUrl) && !isRecording && !audioBlob && (
										<div className="border-t p-3 bg-muted/50">
											<div className="flex items-center gap-3">
												{previewUrl ? (
													<img src={previewUrl} alt="Preview" className="h-16 w-16 object-cover rounded" />
												) : selectedFile ? (
													<div className="h-16 w-16 flex items-center justify-center bg-muted rounded">
														<Icon icon="solar:document-bold-duotone" size={24} />
													</div>
												) : null}
												<div className="flex-1 min-w-0">
													<Text className="text-sm font-medium truncate">{selectedFile?.name || "File"}</Text>
													{selectedFile && (
														<Text className="text-xs text-muted-foreground">
															{(selectedFile.size / 1024 / 1024).toFixed(2)} MB
														</Text>
													)}
												</div>
												<Button
													variant="ghost"
													size="sm"
													onClick={() => {
														setSelectedFile(null);
														setSelectedImage(null);
														setPreviewUrl(null);
														if (fileInputRef.current) fileInputRef.current.value = "";
														if (imageInputRef.current) imageInputRef.current.value = "";
													}}
												>
													<Icon icon="solar:close-circle-bold-duotone" size={20} />
												</Button>
											</div>
										</div>
									)}

									{/* Reply Preview - Show above input */}
									{replyingTo && (
										<div className="border-t border-l-4 border-l-primary bg-muted/50 p-3 flex items-start justify-between gap-2">
											<div className="flex-1 min-w-0">
												<div className="flex items-center gap-2 mb-1">
													<Icon icon="solar:reply-bold-duotone" className="h-4 w-4 text-primary flex-shrink-0" />
													<Text className="text-xs font-semibold text-primary">
														Replying to {replyingTo.authorName}
													</Text>
												</div>
												<Text className="text-xs text-muted-foreground line-clamp-2">
													{replyingTo.content ||
														(replyingTo.messageType === "image"
															? "📷 Image"
															: replyingTo.messageType === "file"
																? `📎 ${replyingTo.fileName || "File"}`
																: replyingTo.messageType === "voice"
																	? "🎤 Voice note"
																	: "Message")}
												</Text>
											</div>
											<Button
												variant="ghost"
												size="sm"
												className="h-6 w-6 p-0 flex-shrink-0"
												onClick={handleCancelReply}
											>
												<Icon icon="solar:close-circle-bold-duotone" size={16} />
											</Button>
										</div>
									)}

									{/* Edit Preview - Show above input */}
									{editingMessage && (
										<div className="border-t border-l-4 border-l-warning bg-warning/10 p-3 flex items-start justify-between gap-2">
											<div className="flex-1 min-w-0">
												<div className="flex items-center gap-2 mb-1">
													<Icon icon="solar:edit-bold-duotone" className="h-4 w-4 text-warning flex-shrink-0" />
													<Text className="text-xs font-semibold text-warning">Editing message</Text>
												</div>
												<Text className="text-xs text-muted-foreground line-clamp-2">
													{editingMessage.content ||
														(editingMessage.messageType === "image"
															? "📷 Image"
															: editingMessage.messageType === "file"
																? `📎 ${editingMessage.fileName || "File"}`
																: editingMessage.messageType === "voice"
																	? "🎤 Voice note"
																	: "Message")}
												</Text>
											</div>
											<Button
												variant="ghost"
												size="sm"
												className="h-6 w-6 p-0 flex-shrink-0"
												onClick={handleCancelReply}
											>
												<Icon icon="solar:close-circle-bold-duotone" size={16} />
											</Button>
										</div>
									)}

									{/* Chat Input Area */}
									<div className="border-t bg-background/95 p-3 backdrop-blur supports-[backdrop-filter]:bg-background/80">
										{editingMessage ? (
											<div className="flex items-end gap-2 rounded-2xl border bg-muted/30 p-2">
												<Textarea
													value={editContent}
													onChange={(e) => setEditContent(e.target.value)}
													placeholder="Edit your message..."
													className="min-h-[52px] flex-1 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0"
													onKeyDown={(e) => {
														if (e.key === "Enter" && !e.shiftKey) {
															e.preventDefault();
															handleSaveEdit();
														}
														if (e.key === "Escape") {
															handleCancelReply();
														}
													}}
												/>
												<div className="flex flex-col gap-1">
													<Button
														size="sm"
														className="h-9 w-9 rounded-full"
														onClick={handleSaveEdit}
														disabled={!editContent.trim() || isSubmitting}
													>
														<Icon icon="solar:check-circle-bold-duotone" size={16} />
													</Button>
													<Button
														variant="ghost"
														size="sm"
														className="h-9 w-9 rounded-full"
														onClick={handleCancelReply}
													>
														<Icon icon="solar:close-circle-bold-duotone" size={16} />
													</Button>
												</div>
											</div>
										) : (
											<div className="flex items-end gap-2 rounded-2xl border bg-muted/30 p-2 shadow-sm">
												{/* Attachment Buttons */}
												<div className="flex shrink-0 gap-0.5">
													<Button
														variant="ghost"
														size="sm"
														className="h-9 w-9 rounded-full text-muted-foreground hover:text-primary"
														onClick={() => imageInputRef.current?.click()}
														disabled={isSubmitting || isRecording}
													>
														<Icon icon="solar:gallery-bold-duotone" size={20} />
													</Button>
													<Button
														variant="ghost"
														size="sm"
														className="h-9 w-9 rounded-full text-muted-foreground hover:text-primary"
														onClick={() => fileInputRef.current?.click()}
														disabled={isSubmitting || isRecording}
													>
														<Icon icon="solar:document-add-bold-duotone" size={20} />
													</Button>
													<Button
														variant="ghost"
														size="sm"
														className={cn(
															"h-9 w-9 rounded-full",
															isRecording
																? "text-destructive hover:text-destructive"
																: "text-muted-foreground hover:text-primary",
														)}
														onClick={() => {
															if (isRecording) {
																stopRecording();
															} else {
																startRecording();
															}
														}}
														disabled={isSubmitting || selectedFile !== null}
													>
														<Icon
															icon={isRecording ? "solar:stop-bold-duotone" : "solar:microphone-bold-duotone"}
															size={20}
														/>
													</Button>
												</div>

												{/* Hidden File Inputs */}
												<Input
													ref={fileInputRef}
													type="file"
													className="hidden"
													onChange={handleFileSelect}
													accept="*/*"
												/>
												<Input
													ref={imageInputRef}
													type="file"
													className="hidden"
													onChange={handleImageSelect}
													accept="image/*"
												/>

												{/* Message Input */}
												<div className="min-w-0 flex-1">
													<Textarea
														placeholder={replyingTo ? `Reply to ${replyingTo.authorName}...` : "Write a message..."}
														value={newComment}
														onChange={(e) => setNewComment(e.target.value)}
														onKeyDown={(e) => {
															if (e.key === "Enter" && !e.shiftKey) {
																e.preventDefault();
																if (!isSubmitting && (newComment.trim() || selectedFile)) {
																	handleSubmitComment();
																}
															}
															if (e.key === "Escape" && replyingTo) {
																handleCancelReply();
															}
														}}
														rows={1}
														className="max-h-[120px] min-h-[40px] resize-none border-0 bg-transparent shadow-none focus-visible:ring-0"
														disabled={isSubmitting || isRecording}
													/>
												</div>

												{/* Send Button */}
												<Button
													onClick={handleSubmitComment}
													disabled={isSubmitting || isRecording || (!newComment.trim() && !selectedFile && !audioBlob)}
													className="h-10 w-10 shrink-0 rounded-full shadow-sm"
												>
													{isSubmitting ? (
														<Icon icon="solar:loading-bold-duotone" className="h-5 w-5 animate-spin" />
													) : (
														<Icon icon="solar:plain-2-bold-duotone" size={20} />
													)}
												</Button>
											</div>
										)}
									</div>

									{/* Hidden Audio Element */}
									<audio ref={audioRef} className="hidden" />
								</>
							)}
						</CardContent>
					</Card>
				</div>
			</div>

			{/* User Profile Modal */}
			<Dialog open={isProfileModalOpen} onOpenChange={setIsProfileModalOpen}>
				<DialogContent className="max-w-md">
					<DialogHeader>
						<DialogTitle>User Profile</DialogTitle>
						<DialogDescription>User information and details</DialogDescription>
					</DialogHeader>
					{isLoadingUserInfo ? (
						<div className="flex items-center justify-center py-8">
							<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin" />
						</div>
					) : selectedUserInfo ? (
						<div className="space-y-4">
							<div className="flex items-center gap-4">
								<Avatar className="h-20 w-20">
									<AvatarImage src={selectedUserInfo.profileImage || selectedUserInfo.avatar} />
									<AvatarFallback className="text-2xl">
										{selectedUserInfo.firstName?.[0] || ""}
										{selectedUserInfo.lastName?.[0] || ""}
									</AvatarFallback>
								</Avatar>
								<div>
									<Text className="text-lg font-semibold">
										{selectedUserInfo.firstName} {selectedUserInfo.lastName}
									</Text>
									<Text className="text-sm text-muted-foreground">{selectedUserInfo.email}</Text>
									{selectedUserInfo.role && (
										<Badge variant="secondary" className="mt-1">
											{selectedUserInfo.role}
										</Badge>
									)}
								</div>
							</div>
							<div className="grid grid-cols-2 gap-4 pt-4 border-t">
								<div>
									<Text className="text-xs text-muted-foreground">Position</Text>
									<Text className="text-sm font-medium">{selectedUserInfo.position || "N/A"}</Text>
								</div>
								<div>
									<Text className="text-xs text-muted-foreground">Department</Text>
									<Text className="text-sm font-medium">
										{selectedUserInfo.departmentName || selectedUserInfo.department || "N/A"}
									</Text>
								</div>
								{selectedUserInfo.phone && (
									<div>
										<Text className="text-xs text-muted-foreground">Phone</Text>
										<Text className="text-sm font-medium">{selectedUserInfo.phone}</Text>
									</div>
								)}
								<div>
									<Text className="text-xs text-muted-foreground">Status</Text>
									<Badge variant={selectedUserInfo.status === "active" ? "default" : "secondary"}>
										{selectedUserInfo.status || "N/A"}
									</Badge>
								</div>
							</div>
						</div>
					) : (
						<Text className="text-center py-8 text-muted-foreground">Failed to load user information</Text>
					)}
				</DialogContent>
			</Dialog>
		</div>
	);
}
