import { memo, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { down, useMediaQuery } from "@/hooks/use-media-query";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent } from "@/ui/card";
import { Checkbox } from "@/ui/checkbox";
import { Input } from "@/ui/input";
import { ScrollArea } from "@/ui/scroll-area";
import { Separator } from "@/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/ui/sheet";
import { Text, Title } from "@/ui/typography";
import { useStaffInfo } from "@/store/staffStore";
import { cn } from "@/utils";
import { toast } from "sonner";
import mailService, { type MailAttachmentMeta, type MailMessageDto } from "@/api/services/mailService";
import MailComposer from "./mail-composer";
import MailAttachments from "./mail-attachments";
import { type ComposeDraft, type ComposeMode, stripHtml } from "./mail-composer-utils";

type MailFolder = "inbox" | "starred" | "sent" | "drafts" | "archive" | "spam" | "trash";
type MailPriority = "low" | "normal" | "high" | "urgent";
type MobileView = "list" | "detail";

interface MailMessage {
	id: string;
	uid?: number;
	path?: string;
	from: string;
	fromEmail: string;
	to: string;
	subject: string;
	body: string;
	bodyHtml?: string;
	preview: string;
	timestamp: string;
	folder: MailFolder;
	isRead: boolean;
	isStarred: boolean;
	hasAttachments: boolean;
	attachments?: string[];
	attachmentMeta?: MailAttachmentMeta[];
	priority: MailPriority;
	labels?: string[];
}

function toMailMessage(dto: MailMessageDto): MailMessage {
	const uid = dto.uid;
	const path = dto.path || "INBOX";
	return {
		id: dto.id || `${path}:${uid}`,
		uid,
		path,
		from: dto.from,
		fromEmail: dto.fromEmail,
		to: dto.to,
		subject: dto.subject,
		body: dto.body || "",
		bodyHtml: dto.bodyHtml,
		preview: dto.preview || "",
		timestamp: dto.timestamp,
		folder: (dto.folder as MailFolder) || "inbox",
		isRead: dto.isRead,
		isStarred: dto.isStarred,
		hasAttachments: dto.hasAttachments,
		attachments: dto.attachments,
		attachmentMeta: dto.attachmentMeta || [],
		priority: dto.priority || "normal",
		labels: dto.labels,
	};
}

function mailApiFolder(mail: Pick<MailMessage, "path" | "folder">) {
	return mail.path || mail.folder || "inbox";
}

function getErrorMessage(error: unknown, fallback: string) {
	const err = error as {
		response?: { data?: { message?: string; error?: string } };
		message?: string;
	};
	return err?.response?.data?.message || err?.response?.data?.error || err?.message || fallback;
}

const FOLDERS: { id: MailFolder; label: string; icon: string }[] = [
	{ id: "inbox", label: "Inbox", icon: "solar:inbox-bold-duotone" },
	{ id: "starred", label: "Starred", icon: "solar:star-bold-duotone" },
	{ id: "sent", label: "Sent", icon: "solar:letter-bold-duotone" },
	{ id: "drafts", label: "Drafts", icon: "solar:document-text-bold-duotone" },
	{ id: "archive", label: "Archive", icon: "solar:archive-bold-duotone" },
	{ id: "spam", label: "Spam", icon: "solar:danger-circle-bold-duotone" },
	{ id: "trash", label: "Trash", icon: "solar:trash-bin-trash-bold-duotone" },
];

const AVATAR_COLORS = [
	"bg-blue-500",
	"bg-emerald-500",
	"bg-violet-500",
	"bg-amber-500",
	"bg-rose-500",
	"bg-cyan-500",
	"bg-indigo-500",
];

const PRIORITY_STYLES: Record<MailPriority, string> = {
	urgent: "bg-red-500/10 text-red-700 dark:text-red-400 border-red-200 dark:border-red-900",
	high: "bg-orange-500/10 text-orange-700 dark:text-orange-400 border-orange-200 dark:border-orange-900",
	normal: "bg-blue-500/10 text-blue-700 dark:text-blue-400 border-blue-200 dark:border-blue-900",
	low: "bg-muted text-muted-foreground border-border",
};

function isSuperAdminRole(role?: string) {
	const normalized = role?.toLowerCase().replace(/\s+/g, "") ?? "";
	return normalized === "superadmin";
}

function getInitials(name: string) {
	return name
		.split(" ")
		.filter(Boolean)
		.slice(0, 2)
		.map((part) => part[0]?.toUpperCase() ?? "")
		.join("");
}

function getAvatarColor(name: string) {
	let hash = 0;
	for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
	return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function formatMailDate(timestamp: string) {
	const datePart = timestamp.split(" ")[0];
	const today = new Date().toLocaleDateString();
	const yesterday = new Date(Date.now() - 86400000).toLocaleDateString();
	if (datePart === today) return timestamp.split(" ").slice(1).join(" ") || "Today";
	if (datePart === yesterday) return "Yesterday";
	return datePart;
}

function filterMails(mails: MailMessage[], _activeFolder: MailFolder, searchTerm: string) {
	const query = searchTerm.trim().toLowerCase();
	if (!query) return mails;
	return mails.filter(
		(mail) =>
			mail.subject.toLowerCase().includes(query) ||
			mail.from.toLowerCase().includes(query) ||
			mail.preview.toLowerCase().includes(query) ||
			mail.fromEmail.toLowerCase().includes(query),
	);
}

interface FolderNavProps {
	activeFolder: MailFolder;
	folderCounts: Record<MailFolder, number>;
	onSelect: (folder: MailFolder) => void;
	compact?: boolean;
}

function FolderNav({ activeFolder, folderCounts, onSelect, compact }: FolderNavProps) {
	return (
		<div className={cn("space-y-0.5", compact ? "p-1" : "p-2")}>
			{FOLDERS.map((folder) => {
				const isActive = activeFolder === folder.id;
				return (
					<button
						key={folder.id}
						type="button"
						onClick={() => onSelect(folder.id)}
						className={cn(
							"flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150",
							"active:scale-[0.98] min-h-[44px]",
							isActive
								? "bg-primary text-primary-foreground shadow-sm"
								: "text-foreground/80 hover:bg-accent hover:text-foreground",
						)}
					>
						<Icon icon={folder.icon} size={18} className="shrink-0" />
						<span className="flex-1 text-left truncate">{folder.label}</span>
						{folderCounts[folder.id] > 0 && (
							<Badge
								variant={isActive ? "secondary" : "outline"}
								className="text-[10px] px-1.5 min-w-[22px] justify-center tabular-nums"
							>
								{folderCounts[folder.id]}
							</Badge>
						)}
					</button>
				);
			})}
		</div>
	);
}

interface MailListItemProps {
	mail: MailMessage;
	isSelected: boolean;
	isChecked: boolean;
	onSelect: (id: string) => void;
	onToggleStar: (id: string) => void;
	onToggleCheck: (id: string) => void;
}

const MailListItem = memo(function MailListItem({
	mail,
	isSelected,
	isChecked,
	onSelect,
	onToggleStar,
	onToggleCheck,
}: MailListItemProps) {
	return (
		<div
			role="button"
			tabIndex={0}
			onKeyDown={(e) => {
				if (e.key === "Enter" || e.key === " ") {
					e.preventDefault();
					onSelect(mail.id);
				}
			}}
			className={cn(
				"group flex items-start gap-2.5 border-b px-3 py-3 cursor-pointer transition-colors duration-150",
				"hover:bg-accent/60 active:bg-accent",
				isSelected && "bg-accent border-l-2 border-l-primary",
				!mail.isRead && !isSelected && "bg-primary/5",
			)}
			onClick={() => onSelect(mail.id)}
		>
			<Checkbox
				checked={isChecked}
				onCheckedChange={() => onToggleCheck(mail.id)}
				onClick={(e) => e.stopPropagation()}
				className="mt-2.5 shrink-0"
			/>

			<div
				className={cn(
					"mt-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold text-white",
					getAvatarColor(mail.from),
				)}
			>
				{getInitials(mail.from)}
			</div>

			<div className="min-w-0 flex-1">
				<div className="flex items-center justify-between gap-2">
					<Text className={cn("truncate text-sm", !mail.isRead && "font-semibold")}>{mail.from}</Text>
					<Text variant="caption" className="shrink-0 text-muted-foreground tabular-nums">
						{formatMailDate(mail.timestamp)}
					</Text>
				</div>
				<Text className={cn("truncate text-sm", !mail.isRead && "font-medium")}>{mail.subject}</Text>
				<Text variant="caption" className="truncate text-muted-foreground">
					{mail.preview}
				</Text>
				<div className="mt-1.5 flex items-center gap-1.5">
					<button
						type="button"
						onClick={(e) => {
							e.stopPropagation();
							onToggleStar(mail.id);
						}}
						className="rounded p-0.5 opacity-70 transition-opacity hover:opacity-100"
						aria-label={mail.isStarred ? "Unstar" : "Star"}
					>
						<Icon
							icon={mail.isStarred ? "solar:star-bold" : "solar:star-line-duotone"}
							size={14}
							className={mail.isStarred ? "text-amber-500" : "text-muted-foreground"}
						/>
					</button>
					{mail.hasAttachments && (
						<Icon icon="solar:paperclip-bold-duotone" size={13} className="text-muted-foreground" />
					)}
					{mail.priority !== "normal" && (
						<Badge
							variant="outline"
							className={cn("text-[10px] px-1.5 py-0 capitalize", PRIORITY_STYLES[mail.priority])}
						>
							{mail.priority}
						</Badge>
					)}
					{!mail.isRead && <span className="ml-auto h-2 w-2 shrink-0 rounded-full bg-primary" />}
				</div>
			</div>
		</div>
	);
});

export default function SuperAdminMailbox() {
	const navigate = useNavigate();
	const staffInfo = useStaffInfo();
	const searchInputRef = useRef<HTMLInputElement>(null);

	const isMobile = useMediaQuery(down("md"));
	const isTablet = useMediaQuery(down("lg"));

	const [mails, setMails] = useState<MailMessage[]>([]);
	const [mailboxAddress, setMailboxAddress] = useState("info@support.hccafrica.com");
	const [folderCounts, setFolderCounts] = useState<Record<MailFolder, number>>({
		inbox: 0,
		starred: 0,
		sent: 0,
		drafts: 0,
		archive: 0,
		spam: 0,
		trash: 0,
	});
	const [isLoading, setIsLoading] = useState(true);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [activeFolder, setActiveFolder] = useState<MailFolder>("inbox");
	const [selectedMailId, setSelectedMailId] = useState<string | null>(null);
	const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
	const [searchTerm, setSearchTerm] = useState("");
	const [showCompose, setShowCompose] = useState(false);
	const [composeMode, setComposeMode] = useState<ComposeMode>("new");
	const [showFolderSheet, setShowFolderSheet] = useState(false);
	const [mobileView, setMobileView] = useState<MobileView>("list");
	const [isRefreshing, setIsRefreshing] = useState(false);
	const [isMutating, setIsMutating] = useState(false);
	const [detailLoadingId, setDetailLoadingId] = useState<string | null>(null);

	const openComposer = useCallback((mode: ComposeMode = "new") => {
		setComposeMode(mode);
		setShowCompose(true);
	}, []);

	const deferredSearch = useDeferredValue(searchTerm);
	const isSearchPending = searchTerm !== deferredSearch;

	const loadFolderMeta = useCallback(async () => {
		try {
			const [accountRes, foldersRes] = await Promise.all([mailService.getAccount(), mailService.listFolders()]);
			if (accountRes.data?.address) setMailboxAddress(accountRes.data.address);

			const counts: Record<MailFolder, number> = {
				inbox: 0,
				starred: 0,
				sent: 0,
				drafts: 0,
				archive: 0,
				spam: 0,
				trash: 0,
			};
			for (const folder of foldersRes.data?.folders || []) {
				const id = folder.id as MailFolder;
				if (id in counts) {
					counts[id] = folder.unreadCount || folder.messageCount || 0;
					if (id === "inbox") counts.inbox = folder.unreadCount ?? 0;
					else if (id !== "starred") counts[id] = folder.messageCount ?? 0;
				}
			}
			setFolderCounts((prev) => ({ ...prev, ...counts }));
		} catch (error) {
			console.warn("Failed to load mailbox meta", error);
		}
	}, []);

	const loadMails = useCallback(
		async (folder: MailFolder = activeFolder, opts?: { silent?: boolean }) => {
			if (!opts?.silent) setIsLoading(true);
			setLoadError(null);
			try {
				const [listRes] = await Promise.all([
					mailService.listMessages({ folder, page: 1, perPage: 50 }),
					loadFolderMeta(),
				]);
				const mapped = (listRes.data?.messages || []).map(toMailMessage);
				if (listRes.data?.address) setMailboxAddress(listRes.data.address);
				setMails(mapped);
				if (folder === "starred") {
					setFolderCounts((prev) => ({
						...prev,
						starred: listRes.data?.pagination?.total ?? mapped.length,
					}));
				}
				setSelectedMailId((prev) => {
					if (prev && mapped.some((m) => m.id === prev)) return prev;
					return isMobile ? null : (mapped[0]?.id ?? null);
				});
			} catch (error: unknown) {
				const message =
					(error as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ||
					(error as { message?: string })?.message ||
					"Failed to load mailbox";
				setLoadError(message);
				setMails([]);
				toast.error(message);
			} finally {
				setIsLoading(false);
				setIsRefreshing(false);
			}
		},
		[activeFolder, isMobile, loadFolderMeta],
	);

	useEffect(() => {
		void loadMails(activeFolder);
	}, [activeFolder, loadMails]);

	const filteredMails = useMemo(
		() => filterMails(mails, activeFolder, deferredSearch),
		[mails, activeFolder, deferredSearch],
	);
	const selectedMail = useMemo(() => mails.find((m) => m.id === selectedMailId) ?? null, [mails, selectedMailId]);
	const activeFolderLabel = FOLDERS.find((f) => f.id === activeFolder)?.label ?? "Inbox";
	const unreadInFolder = filteredMails.filter((m) => !m.isRead).length;

	const handleFolderSelect = useCallback((folder: MailFolder) => {
		setActiveFolder(folder);
		setSelectedMailId(null);
		setSelectedIds(new Set());
		setMobileView("list");
		setShowFolderSheet(false);
	}, []);

	const toggleStar = useCallback(
		async (id: string) => {
			const mail = mails.find((m) => m.id === id);
			if (!mail?.uid) return;
			const next = !mail.isStarred;
			setMails((prev) => prev.map((m) => (m.id === id ? { ...m, isStarred: next } : m)));
			try {
				await mailService.updateFlags(mail.uid, {
					folder: mailApiFolder(mail),
					isStarred: next,
				});
			} catch (error) {
				setMails((prev) => prev.map((m) => (m.id === id ? { ...m, isStarred: !next } : m)));
				toast.error(getErrorMessage(error, "Could not update star"));
			}
		},
		[mails],
	);

	const markAsRead = useCallback(
		async (id: string) => {
			const mail = mails.find((m) => m.id === id);
			if (!mail?.uid || mail.isRead) return;
			setMails((prev) => prev.map((m) => (m.id === id ? { ...m, isRead: true } : m)));
			try {
				await mailService.updateFlags(mail.uid, {
					folder: mailApiFolder(mail),
					isRead: true,
				});
				setFolderCounts((prev) => ({
					...prev,
					inbox: Math.max(0, prev.inbox - (mail.folder === "inbox" ? 1 : 0)),
				}));
			} catch {
				// keep optimistic read state
			}
		},
		[mails],
	);

	const handleSelectMail = useCallback(
		async (id: string) => {
			setSelectedMailId(id);
			if (isMobile) setMobileView("detail");
			void markAsRead(id);
			const mail = mails.find((m) => m.id === id);
			if (!mail?.uid) return;

			const needsBody = !mail.bodyHtml && !mail.body;
			const needsAttachmentMeta = mail.hasAttachments && !(mail.attachmentMeta && mail.attachmentMeta.length > 0);
			if (!needsBody && !needsAttachmentMeta) return;

			setDetailLoadingId(id);
			try {
				const res = await mailService.getMessage(mail.uid, mailApiFolder(mail));
				const detailed = toMailMessage(res.data.message);
				setMails((prev) => prev.map((m) => (m.id === id ? { ...m, ...detailed, id: m.id, isRead: true } : m)));
			} catch (error) {
				toast.error(getErrorMessage(error, "Could not load message body"));
			} finally {
				setDetailLoadingId(null);
			}
		},
		[isMobile, markAsRead, mails],
	);

	const handleBackToList = useCallback(() => {
		setMobileView("list");
	}, []);

	const handleDelete = useCallback(async () => {
		const ids = selectedIds.size > 0 ? selectedIds : selectedMailId ? new Set([selectedMailId]) : new Set<string>();

		if (ids.size === 0 || isMutating) return;

		const targets = mails.filter((m) => ids.has(m.id) && m.uid);
		if (targets.length === 0) return;

		const permanent = activeFolder === "trash";
		setIsMutating(true);
		try {
			await Promise.all(targets.map((m) => mailService.remove(m.uid as number, mailApiFolder(m), permanent)));
			setMails((prev) => prev.filter((m) => !ids.has(m.id)));
			setSelectedIds(new Set());
			setSelectedMailId(null);
			setMobileView("list");
			toast.success(
				permanent
					? ids.size > 1
						? `${ids.size} messages permanently deleted`
						: "Message permanently deleted"
					: ids.size > 1
						? `${ids.size} messages moved to trash`
						: "Message moved to trash",
			);
			void loadFolderMeta();
		} catch (error) {
			toast.error(getErrorMessage(error, "Failed to delete message(s)"));
			void loadMails(activeFolder, { silent: true });
		} finally {
			setIsMutating(false);
		}
	}, [selectedIds, selectedMailId, mails, loadFolderMeta, isMutating, activeFolder, loadMails]);

	const handleArchive = useCallback(async () => {
		const ids = selectedIds.size > 0 ? selectedIds : selectedMailId ? new Set([selectedMailId]) : new Set<string>();

		if (ids.size === 0 || isMutating) return;

		const targets = mails.filter((m) => ids.has(m.id) && m.uid);
		if (targets.length === 0) return;

		setIsMutating(true);
		try {
			await Promise.all(targets.map((m) => mailService.move(m.uid as number, mailApiFolder(m), "archive")));
			setMails((prev) => prev.filter((m) => !ids.has(m.id)));
			setSelectedIds(new Set());
			setSelectedMailId(null);
			setMobileView("list");
			toast.success(ids.size > 1 ? `${ids.size} messages archived` : "Message archived");
			void loadFolderMeta();
		} catch (error) {
			toast.error(getErrorMessage(error, "Failed to archive"));
			void loadMails(activeFolder, { silent: true });
		} finally {
			setIsMutating(false);
		}
	}, [selectedIds, selectedMailId, mails, loadFolderMeta, isMutating, activeFolder, loadMails]);

	const toggleSelect = useCallback((id: string) => {
		setSelectedIds((prev) => {
			const next = new Set(prev);
			if (next.has(id)) next.delete(id);
			else next.add(id);
			return next;
		});
	}, []);

	const toggleSelectAll = useCallback(() => {
		setSelectedIds((prev) => {
			if (prev.size === filteredMails.length) return new Set();
			return new Set(filteredMails.map((m) => m.id));
		});
	}, [filteredMails]);

	const handleMarkAllRead = useCallback(async () => {
		const unread = filteredMails.filter((m) => !m.isRead && m.uid);
		if (unread.length === 0) return;
		setMails((prev) => prev.map((m) => (filteredMails.some((f) => f.id === m.id) ? { ...m, isRead: true } : m)));
		try {
			await Promise.all(
				unread.map((m) =>
					mailService.updateFlags(m.uid as number, {
						folder: mailApiFolder(m),
						isRead: true,
					}),
				),
			);
			toast.success("All messages marked as read");
			void loadFolderMeta();
		} catch (error) {
			toast.error(getErrorMessage(error, "Could not mark all as read"));
		}
	}, [filteredMails, loadFolderMeta]);

	const handleRefresh = useCallback(() => {
		setIsRefreshing(true);
		void loadMails(activeFolder, { silent: true }).then(() => {
			toast.success("Mailbox synced");
		});
	}, [activeFolder, loadMails]);

	const handleComposerSend = useCallback(
		async (draft: ComposeDraft) => {
			const plain = draft.bodyPlain || stripHtml(draft.body);
			const to = draft.to.map((v) => v.trim()).filter(Boolean);
			const cc = draft.cc.map((v) => v.trim()).filter(Boolean);
			const bcc = draft.bcc.map((v) => v.trim()).filter(Boolean);

			if (to.length === 0 && cc.length === 0 && bcc.length === 0) {
				toast.error("Add at least one recipient");
				throw new Error("No recipients");
			}
			if (!draft.subject.trim()) {
				toast.error("Subject is required");
				throw new Error("No subject");
			}
			if (!plain.trim()) {
				toast.error("Message body is required");
				throw new Error("No body");
			}

			try {
				const attachments = (draft.attachments || [])
					.filter((a) => a.status !== "error" && a.content)
					.map((a) => ({
						filename: a.name,
						content: a.content as string,
						contentType: a.type || "application/octet-stream",
						encoding: "base64" as const,
					}));

				if (draft.attachments.some((a) => a.status === "loading")) {
					toast.error("Wait for attachments to finish loading");
					throw new Error("Attachments loading");
				}
				if (draft.attachments.some((a) => a.status === "error")) {
					toast.error("Remove failed attachments before sending");
					throw new Error("Attachment errors");
				}

				await mailService.send({
					to,
					cc,
					bcc,
					subject: draft.subject.trim(),
					text: plain,
					html: draft.body,
					displayName: `${staffInfo.firstName || ""} ${staffInfo.lastName || ""}`.trim() || mailboxAddress,
					attachments,
				});
				toast.success(
					attachments.length > 0
						? `Email sent with ${attachments.length} attachment${attachments.length > 1 ? "s" : ""}`
						: `Email sent from ${mailboxAddress}`,
				);
				setActiveFolder("sent");
				setMobileView("list");
				window.setTimeout(() => {
					void loadMails("sent", { silent: true });
				}, 1200);
			} catch (error: unknown) {
				toast.error(getErrorMessage(error, "Failed to send email"));
				throw error;
			}
		},
		[staffInfo, mailboxAddress, loadMails],
	);

	const handleComposerSaveDraft = useCallback((draft: ComposeDraft) => {
		void draft;
		toast.message(
			"Hostinger Mail API does not support saving drafts online yet. Use Compose → Send, or save drafts in your email app.",
		);
	}, []);

	useEffect(() => {
		if (isMobile) {
			setMobileView(selectedMailId ? "detail" : "list");
		}
	}, [isMobile, selectedMailId]);

	useEffect(() => {
		const onKeyDown = (e: KeyboardEvent) => {
			const target = e.target as HTMLElement;
			const isTyping = target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable;

			if (e.key === "/" && !isTyping) {
				e.preventDefault();
				searchInputRef.current?.focus();
			}
			if (e.key === "c" && !isTyping && !e.metaKey && !e.ctrlKey) {
				e.preventDefault();
				openComposer("new");
			}
			if (e.key === "Escape" && isMobile && mobileView === "detail") {
				handleBackToList();
			}
		};

		window.addEventListener("keydown", onKeyDown);
		return () => window.removeEventListener("keydown", onKeyDown);
	}, [isMobile, mobileView, handleBackToList, openComposer]);

	if (!isSuperAdminRole(staffInfo.role)) {
		return (
			<div className="flex flex-col items-center justify-center min-h-[60vh] gap-4 px-4">
				<Icon icon="solar:shield-cross-bold-duotone" className="h-16 w-16 text-muted-foreground" />
				<Title as="h2">Access Denied</Title>
				<Text className="text-muted-foreground text-center">This mailbox is only available to SuperAdmin users.</Text>
				<Button onClick={() => navigate("/dashboard")}>Go to Dashboard</Button>
			</div>
		);
	}

	const showListPanel = !isMobile || mobileView === "list";
	const showDetailPanel = !isMobile || mobileView === "detail";
	const showDesktopFolders = !isMobile;
	const showInlineFolders = isTablet && !isMobile;

	const toolbar = (
		<div className="flex items-center gap-1.5 sm:gap-2 border-b px-2 sm:px-3 py-2 bg-background/80 backdrop-blur-sm sticky top-0 z-10">
			{(isMobile || showInlineFolders) && (
				<Button
					variant="ghost"
					size="icon"
					className="shrink-0 h-9 w-9"
					onClick={() => setShowFolderSheet(true)}
					aria-label="Open folders"
				>
					<Icon icon="solar:hamburger-menu-bold-duotone" size={18} />
				</Button>
			)}

			<Checkbox
				checked={filteredMails.length > 0 && selectedIds.size === filteredMails.length}
				onCheckedChange={toggleSelectAll}
				className="shrink-0"
			/>

			<div className="relative flex-1 min-w-0">
				<Icon
					icon="solar:magnifer-bold-duotone"
					className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
					size={16}
				/>
				<Input
					ref={searchInputRef}
					placeholder="Search mail... (press /)"
					value={searchTerm}
					onChange={(e) => setSearchTerm(e.target.value)}
					className="pl-8 h-9 text-sm"
				/>
				{isSearchPending && (
					<Icon
						icon="solar:refresh-bold-duotone"
						className="absolute right-2.5 top-1/2 -translate-y-1/2 animate-spin text-muted-foreground"
						size={14}
					/>
				)}
			</div>

			<Button
				variant="ghost"
				size="icon"
				className="shrink-0 h-9 w-9 hidden sm:inline-flex"
				onClick={handleRefresh}
				disabled={isRefreshing}
				title="Refresh"
			>
				<Icon icon="solar:refresh-bold-duotone" size={16} className={cn(isRefreshing && "animate-spin")} />
			</Button>

			{unreadInFolder > 0 && (
				<Button
					variant="ghost"
					size="sm"
					className="hidden md:inline-flex shrink-0 text-xs"
					onClick={handleMarkAllRead}
				>
					Mark all read
				</Button>
			)}

			{(selectedIds.size > 0 || selectedMailId) && (
				<div className="flex gap-0.5 shrink-0">
					{activeFolder !== "trash" && (
						<Button
							variant="ghost"
							size="icon"
							className="h-9 w-9"
							onClick={handleArchive}
							disabled={isMutating}
							title="Archive"
						>
							<Icon icon="solar:archive-bold-duotone" size={16} />
						</Button>
					)}
					<Button
						variant="ghost"
						size="icon"
						className="h-9 w-9"
						onClick={handleDelete}
						disabled={isMutating}
						title={activeFolder === "trash" ? "Delete permanently" : "Move to trash"}
					>
						<Icon icon="solar:trash-bin-trash-bold-duotone" size={16} />
					</Button>
				</div>
			)}
		</div>
	);

	return (
		<div className="flex flex-col gap-3 sm:gap-4 h-[calc(100dvh-7rem)] min-h-0">
			<div className="flex items-center justify-between gap-3 shrink-0">
				<div className="min-w-0">
					<div className="flex items-center gap-2">
						<Title as="h1" className="text-xl sm:text-2xl lg:text-3xl font-bold truncate">
							Mailbox
						</Title>
						{folderCounts.inbox > 0 && (
							<Badge variant="destructive" className="tabular-nums">
								{folderCounts.inbox} new
							</Badge>
						)}
					</div>
					<Text variant="caption" className="text-muted-foreground hidden sm:block">
						{mailboxAddress} · {activeFolderLabel} · {filteredMails.length} messages
						{deferredSearch ? ` matching "${deferredSearch}"` : ""}
						{isLoading ? " · loading…" : ""}
						{loadError ? ` · ${loadError}` : ""}
					</Text>
				</div>
				<Button onClick={() => openComposer("new")} className="gap-2 shrink-0 shadow-sm">
					<Icon icon="solar:pen-new-square-bold-duotone" size={18} />
					<span className="hidden sm:inline">Compose</span>
				</Button>
			</div>

			<Card className="flex-1 min-h-0 overflow-hidden shadow-sm">
				<CardContent className="p-0 h-full">
					<div className="flex h-full min-h-0 relative">
						{showDesktopFolders && (
							<aside className="hidden lg:flex w-52 xl:w-56 shrink-0 flex-col border-r bg-muted/20">
								<div className="p-3 border-b">
									<Text className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Folders</Text>
								</div>
								<ScrollArea className="flex-1">
									<FolderNav activeFolder={activeFolder} folderCounts={folderCounts} onSelect={handleFolderSelect} />
								</ScrollArea>
							</aside>
						)}

						{showListPanel && (
							<section
								className={cn(
									"flex flex-col min-h-0 border-r bg-background",
									isMobile ? "flex-1 w-full" : isTablet ? "w-[280px] shrink-0" : "w-[320px] xl:w-[360px] shrink-0",
									!isMobile && selectedMail && "lg:w-[300px] xl:w-[340px]",
								)}
							>
								{toolbar}

								<ScrollArea className="flex-1 min-h-0">
									{isLoading ? (
										<div className="flex flex-col items-center justify-center py-16 px-4 text-muted-foreground">
											<Icon icon="solar:refresh-bold-duotone" size={40} className="mb-3 animate-spin opacity-50" />
											<Text className="font-medium">Syncing mailbox…</Text>
										</div>
									) : filteredMails.length === 0 ? (
										<div className="flex flex-col items-center justify-center py-16 px-4 text-muted-foreground">
											<Icon icon="solar:inbox-line-bold-duotone" size={48} className="mb-3 opacity-40" />
											<Text className="font-medium">No messages</Text>
											<Text variant="caption" className="text-center mt-1">
												{loadError
													? loadError
													: deferredSearch
														? "Try a different search term"
														: `Your ${activeFolderLabel.toLowerCase()} is empty`}
											</Text>
										</div>
									) : (
										filteredMails.map((mail) => (
											<MailListItem
												key={mail.id}
												mail={mail}
												isSelected={selectedMailId === mail.id}
												isChecked={selectedIds.has(mail.id)}
												onSelect={handleSelectMail}
												onToggleStar={toggleStar}
												onToggleCheck={toggleSelect}
											/>
										))
									)}
								</ScrollArea>
							</section>
						)}

						{showDetailPanel && selectedMail && (
							<section
								className={cn(
									"flex flex-col min-h-0 flex-1 bg-background animate-in fade-in-0 slide-in-from-right-2 duration-200",
									isMobile && "w-full absolute inset-0 z-20 lg:relative lg:inset-auto",
								)}
							>
								<div className="flex items-center justify-between gap-2 border-b px-3 py-2 bg-background/80 backdrop-blur-sm sticky top-0 z-10">
									<div className="flex items-center gap-1">
										{isMobile && (
											<Button variant="ghost" size="icon" className="h-9 w-9" onClick={handleBackToList}>
												<Icon icon="solar:arrow-left-bold-duotone" size={18} />
											</Button>
										)}
										<Button variant="ghost" size="icon" className="h-9 w-9" onClick={() => toggleStar(selectedMail.id)}>
											<Icon
												icon={selectedMail.isStarred ? "solar:star-bold" : "solar:star-line-duotone"}
												size={18}
												className={selectedMail.isStarred ? "text-amber-500" : ""}
											/>
										</Button>
										<Button
											variant="ghost"
											size="icon"
											className="h-9 w-9"
											onClick={handleArchive}
											disabled={isMutating || activeFolder === "trash"}
											title="Archive"
										>
											<Icon icon="solar:archive-bold-duotone" size={18} />
										</Button>
										<Button
											variant="ghost"
											size="icon"
											className="h-9 w-9"
											onClick={handleDelete}
											disabled={isMutating}
											title={activeFolder === "trash" ? "Delete permanently" : "Move to trash"}
										>
											<Icon icon="solar:trash-bin-trash-bold-duotone" size={18} />
										</Button>
									</div>
									<div className="flex items-center gap-1.5">
										<Button
											variant="outline"
											size="sm"
											className="gap-1 h-8 text-xs sm:text-sm"
											onClick={() => openComposer("reply")}
										>
											<Icon icon="solar:reply-bold-duotone" size={15} />
											<span className="hidden xs:inline">Reply</span>
										</Button>
										<Button
											variant="outline"
											size="sm"
											className="gap-1 h-8 text-xs sm:text-sm hidden sm:inline-flex"
											onClick={() => openComposer("forward")}
										>
											<Icon icon="solar:forward-bold-duotone" size={15} />
											Forward
										</Button>
									</div>
								</div>

								<ScrollArea className="flex-1 min-h-0">
									<div className="p-4 sm:p-6 space-y-4 max-w-3xl mx-auto">
										<div>
											<Title as="h2" className="text-lg sm:text-xl font-semibold leading-snug">
												{selectedMail.subject}
											</Title>
											{selectedMail.labels && selectedMail.labels.length > 0 && (
												<div className="mt-2 flex flex-wrap gap-1">
													{selectedMail.labels.map((label) => (
														<Badge key={label} variant="outline" className="text-xs">
															{label}
														</Badge>
													))}
												</div>
											)}
										</div>

										<div className="flex items-start gap-3 rounded-xl border bg-muted/30 p-3 sm:p-4">
											<div
												className={cn(
													"flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white",
													getAvatarColor(selectedMail.from),
												)}
											>
												{getInitials(selectedMail.from)}
											</div>
											<div className="min-w-0 flex-1">
												<div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-1">
													<div className="min-w-0">
														<Text className="font-semibold truncate">{selectedMail.from}</Text>
														<Text variant="caption" className="text-muted-foreground truncate">
															{selectedMail.fromEmail}
														</Text>
														<Text variant="caption" className="text-muted-foreground">
															to {selectedMail.to}
														</Text>
													</div>
													<div className="sm:text-right shrink-0">
														<Text variant="caption" className="text-muted-foreground tabular-nums">
															{selectedMail.timestamp}
														</Text>
														{selectedMail.priority !== "normal" && (
															<div className="mt-1">
																<Badge
																	variant="outline"
																	className={cn("text-xs capitalize", PRIORITY_STYLES[selectedMail.priority])}
																>
																	{selectedMail.priority}
																</Badge>
															</div>
														)}
													</div>
												</div>
											</div>
										</div>

										{detailLoadingId === selectedMail.id ? (
											<div className="flex items-center gap-2 text-muted-foreground text-sm py-6">
												<Icon icon="solar:refresh-bold-duotone" size={18} className="animate-spin" />
												Loading message…
											</div>
										) : selectedMail.bodyHtml ? (
											<div
												className="text-sm sm:text-[15px] leading-relaxed text-foreground/90 prose prose-sm dark:prose-invert max-w-none break-words"
												dangerouslySetInnerHTML={{ __html: selectedMail.bodyHtml }}
											/>
										) : (
											<div className="whitespace-pre-wrap text-sm sm:text-[15px] leading-relaxed text-foreground/90">
												{selectedMail.body || selectedMail.preview || "No message content."}
											</div>
										)}

										{selectedMail.attachmentMeta?.length || selectedMail.attachments?.length ? (
											<>
												<Separator />
												{selectedMail.uid && selectedMail.attachmentMeta && selectedMail.attachmentMeta.length > 0 ? (
													<MailAttachments
														uid={selectedMail.uid}
														folderOrPath={mailApiFolder(selectedMail)}
														attachments={selectedMail.attachmentMeta}
													/>
												) : (
													<div>
														<Text className="mb-2 font-medium text-sm">
															Attachments ({selectedMail.attachments?.length || 0})
														</Text>
														<div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
															{(selectedMail.attachments || []).map((file) => (
																<div
																	key={file}
																	className="flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm"
																>
																	<Icon icon="solar:file-bold-duotone" size={18} className="shrink-0 text-primary" />
																	<span className="truncate">{file}</span>
																</div>
															))}
														</div>
													</div>
												)}
											</>
										) : null}
									</div>
								</ScrollArea>
							</section>
						)}

						{!isMobile && !selectedMail && (
							<section className="hidden md:flex flex-1 flex-col items-center justify-center text-muted-foreground bg-muted/10 p-6">
								<Icon icon="solar:letter-opened-bold-duotone" size={56} className="mb-4 opacity-30" />
								<Text className="font-medium">Select a message to read</Text>
								<Text variant="caption" className="mt-1 text-center">
									Press <kbd className="px-1.5 py-0.5 rounded border bg-background text-xs">/</kbd> to search or{" "}
									<kbd className="px-1.5 py-0.5 rounded border bg-background text-xs">c</kbd> to compose
								</Text>
							</section>
						)}
					</div>
				</CardContent>
			</Card>

			{isMobile && (
				<Button
					size="lg"
					className="fixed bottom-6 right-6 z-30 h-14 w-14 rounded-full shadow-lg lg:hidden"
					onClick={() => openComposer("new")}
					aria-label="Compose"
				>
					<Icon icon="solar:pen-new-square-bold-duotone" size={24} />
				</Button>
			)}

			<Sheet open={showFolderSheet} onOpenChange={setShowFolderSheet}>
				<SheetContent side="left" className="w-[280px] p-0">
					<SheetHeader className="p-4 border-b text-left">
						<SheetTitle>Mail folders</SheetTitle>
					</SheetHeader>
					<FolderNav activeFolder={activeFolder} folderCounts={folderCounts} onSelect={handleFolderSelect} compact />
				</SheetContent>
			</Sheet>

			<MailComposer
				open={showCompose}
				onOpenChange={setShowCompose}
				mode={composeMode}
				replyTo={selectedMail}
				fromName={`${staffInfo.firstName} ${staffInfo.lastName}`.trim() || "HCC"}
				fromEmail={mailboxAddress}
				onSend={handleComposerSend}
				onSaveDraft={handleComposerSaveDraft}
			/>
		</div>
	);
}
