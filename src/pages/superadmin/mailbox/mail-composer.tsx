import { Icon } from "@/components/icon";
import { down, useMediaQuery } from "@/hooks/use-media-query";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/ui/popover";
import { ScrollArea } from "@/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Separator } from "@/ui/separator";
import { Switch } from "@/ui/switch";
import { Text } from "@/ui/typography";
import { cn } from "@/utils";
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type KeyboardEvent } from "react";
import { toast } from "sonner";
import {
	DEFAULT_SIGNATURE,
	MAX_ATTACHMENTS,
	MAX_ATTACHMENT_BYTES,
	buildQuotedBody,
	buildReplySubject,
	createEmptyDraft,
	fileToAttachment,
	formatFileSize,
	hasMessageBody,
	isValidEmail,
	stripHtml,
	type ComposeAttachment,
	type ComposeDraft,
	type ComposeMode,
	type ComposeReplyMail,
	type MailPriority,
} from "./mail-composer-utils";
import MailRichEditor, { type MailRichEditorHandle } from "./mail-rich-editor";

interface MailComposerProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	mode?: ComposeMode;
	replyTo?: ComposeReplyMail | null;
	fromName: string;
	fromEmail: string;
	onSend: (draft: ComposeDraft) => void | Promise<void>;
	onSaveDraft: (draft: ComposeDraft) => void;
}

type ComposerView = "expanded" | "minimized";

const CONTACTS = [
	{ name: "Sarah Wilson", email: "sarah.wilson@hcc.com", role: "HR Manager" },
	{ name: "David Chen", email: "david.chen@hcc.com", role: "IT Security" },
	{ name: "Mike Johnson", email: "mike.johnson@hcc.com", role: "Project Manager" },
	{ name: "Support Team", email: "support@hcc.com", role: "Support" },
	{ name: "All Department Heads", email: "heads@hcc.com", role: "Distribution" },
	{ name: "Finance Team", email: "finance@hcc.com", role: "Finance" },
	{ name: "IT Department", email: "it@hcc.com", role: "IT" },
];

const LABEL_OPTIONS = ["System", "HR", "Security", "Finance", "Projects", "Support", "Approval", "Urgent"];

const PRIORITY_OPTIONS: { value: MailPriority; label: string; icon: string }[] = [
	{ value: "low", label: "Low", icon: "solar:arrow-down-bold-duotone" },
	{ value: "normal", label: "Normal", icon: "solar:minus-circle-bold-duotone" },
	{ value: "high", label: "High", icon: "solar:arrow-up-bold-duotone" },
	{ value: "urgent", label: "Urgent", icon: "solar:danger-triangle-bold-duotone" },
];

interface RecipientFieldProps {
	label: string;
	recipients: string[];
	onChange: (recipients: string[]) => void;
	placeholder?: string;
	contactFilter: string;
	onContactFilterChange: (value: string) => void;
	onSelectContact: (email: string) => void;
	suggestions: typeof CONTACTS;
}

function RecipientField({
	label,
	recipients,
	onChange,
	placeholder,
	contactFilter,
	onContactFilterChange,
	onSelectContact,
	suggestions,
}: RecipientFieldProps) {
	const inputRef = useRef<HTMLInputElement>(null);
	const [inputValue, setInputValue] = useState("");
	const [showSuggestions, setShowSuggestions] = useState(false);

	const addRecipient = (email: string) => {
		const normalized = email.trim();
		if (!normalized) return;
		if (!isValidEmail(normalized)) {
			toast.error(`Invalid email: ${normalized}`);
			return;
		}
		if (!recipients.includes(normalized)) {
			onChange([...recipients, normalized]);
		}
		setInputValue("");
		onContactFilterChange("");
		setShowSuggestions(false);
	};

	const removeRecipient = (email: string) => {
		onChange(recipients.filter((r) => r !== email));
	};

	const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
		if (e.key === "Enter" || e.key === "," || e.key === ";" || e.key === "Tab") {
			if (inputValue.trim()) {
				e.preventDefault();
				addRecipient(inputValue);
			}
		}
		if (e.key === "Backspace" && !inputValue && recipients.length > 0) {
			onChange(recipients.slice(0, -1));
		}
	};

	const commitPending = () => {
		const pending = inputValue.trim();
		if (pending && isValidEmail(pending) && !recipients.includes(pending)) {
			onChange([...recipients, pending]);
			setInputValue("");
			onContactFilterChange("");
		} else if (pending && isValidEmail(pending)) {
			setInputValue("");
		}
	};

	return (
		<div className="flex items-start gap-3 py-2.5 px-3 sm:px-4 border-b border-border/60">
			<Text className="w-10 sm:w-12 shrink-0 pt-2 text-sm text-muted-foreground font-medium">{label}</Text>
			<div className="relative flex-1 min-w-0">
				<div
					className="flex flex-wrap gap-1.5 min-h-[36px] items-center rounded-md focus-within:ring-2 focus-within:ring-ring/40 px-1 py-0.5"
					onClick={() => inputRef.current?.focus()}
				>
					{recipients.map((email) => (
						<Badge key={email} variant="secondary" className="gap-1 pl-2 pr-1 py-1 max-w-full text-xs font-normal">
							<span className="truncate">{email}</span>
							<button
								type="button"
								onClick={(e) => {
									e.stopPropagation();
									removeRecipient(email);
								}}
								className="rounded-full hover:bg-muted-foreground/20 p-0.5"
								aria-label={`Remove ${email}`}
							>
								<Icon icon="solar:close-circle-bold" size={14} />
							</button>
						</Badge>
					))}
					<input
						ref={inputRef}
						value={inputValue}
						onChange={(e) => {
							setInputValue(e.target.value);
							onContactFilterChange(e.target.value);
							setShowSuggestions(true);
						}}
						onFocus={() => setShowSuggestions(true)}
						onBlur={() => {
							window.setTimeout(() => {
								commitPending();
								setShowSuggestions(false);
							}, 150);
						}}
						onKeyDown={handleKeyDown}
						placeholder={recipients.length === 0 ? placeholder : "Add more..."}
						className="flex-1 min-w-[120px] bg-transparent text-sm outline-none placeholder:text-muted-foreground py-1"
					/>
				</div>
				{showSuggestions && suggestions.length > 0 && contactFilter.trim() && (
					<div className="absolute left-0 right-0 top-full z-50 mt-1 rounded-lg border bg-popover shadow-lg overflow-hidden">
						{suggestions.map((contact) => (
							<button
								key={contact.email}
								type="button"
								className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-accent transition-colors"
								onMouseDown={(e) => e.preventDefault()}
								onClick={() => {
									onSelectContact(contact.email);
									addRecipient(contact.email);
								}}
							>
								<div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-semibold">
									{contact.name
										.split(" ")
										.map((n) => n[0])
										.join("")
										.slice(0, 2)}
								</div>
								<div className="min-w-0 flex-1">
									<Text className="text-sm font-medium truncate">{contact.name}</Text>
									<Text variant="caption" className="text-muted-foreground truncate">
										{contact.email} · {contact.role}
									</Text>
								</div>
							</button>
						))}
					</div>
				)}
			</div>
		</div>
	);
}

export default function MailComposer({
	open,
	onOpenChange,
	mode = "new",
	replyTo,
	fromName,
	fromEmail,
	onSend,
	onSaveDraft,
}: MailComposerProps) {
	const isMobile = useMediaQuery(down("md"));
	const fileInputRef = useRef<HTMLInputElement>(null);
	const editorRef = useRef<MailRichEditorHandle>(null);
	const wasOpenRef = useRef(false);

	const [view, setView] = useState<ComposerView>("expanded");
	const [showCcBcc, setShowCcBcc] = useState(false);
	const [showDiscardDialog, setShowDiscardDialog] = useState(false);
	const [showSchedule, setShowSchedule] = useState(false);
	const [contactFilter, setContactFilter] = useState("");
	const [scheduleDate, setScheduleDate] = useState("");
	const [scheduleTime, setScheduleTime] = useState("");
	const [isDragging, setIsDragging] = useState(false);
	const [hasChanges, setHasChanges] = useState(false);
	const [isSending, setIsSending] = useState(false);

	const [draft, setDraft] = useState<ComposeDraft>(() => createEmptyDraft(true));

	const filteredContacts = useMemo(() => {
		const q = contactFilter.toLowerCase().trim();
		if (!q) return CONTACTS.slice(0, 5);
		return CONTACTS.filter(
			(c) => c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q) || c.role.toLowerCase().includes(q),
		).slice(0, 6);
	}, [contactFilter]);

	const wordCount = useMemo(() => {
		const plain = stripHtml(draft.body);
		if (!plain) return 0;
		return plain.split(/\s+/).filter(Boolean).length;
	}, [draft.body]);

	const charCount = stripHtml(draft.body).length;

	const modeTitle = useMemo(() => {
		switch (mode) {
			case "reply":
				return "Reply";
			case "replyAll":
				return "Reply all";
			case "forward":
				return "Forward";
			default:
				return "New message";
		}
	}, [mode]);

	const isSendDisabled =
		draft.to.length === 0 ||
		!draft.subject.trim() ||
		isSending ||
		draft.attachments.some((a) => a.status === "loading" || a.status === "error");

	const attachmentsReady =
		draft.attachments.length === 0 || draft.attachments.every((a) => a.status === "ready" && Boolean(a.content));
	const hasFailedAttachments = draft.attachments.some((a) => a.status === "error");

	const initDraft = useCallback(() => {
		const base = createEmptyDraft(true);
		if (replyTo && mode !== "new") {
			base.subject = buildReplySubject(replyTo.subject, mode);
			base.body = buildQuotedBody(replyTo, mode);
			base.bodyPlain = stripHtml(base.body);
			if (mode === "reply" || mode === "replyAll") {
				base.to = replyTo.fromEmail ? [replyTo.fromEmail] : [];
			}
			if (mode === "forward") {
				base.to = [];
			}
			if (replyTo.subject.toLowerCase().includes("urgent") || replyTo.subject.toLowerCase().includes("security")) {
				base.priority = "high";
			}
		}
		setDraft(base);
		setHasChanges(false);
		setShowCcBcc(false);
		setScheduleDate("");
		setScheduleTime("");
		setIsSending(false);
		setView("expanded");
	}, [replyTo, mode]);

	// Reset draft only when the composer opens (not when replyTo identity changes mid-edit)
	useEffect(() => {
		if (open && !wasOpenRef.current) {
			initDraft();
		}
		wasOpenRef.current = open;
	}, [open, initDraft]);

	const updateDraft = useCallback((patch: Partial<ComposeDraft>) => {
		setDraft((prev) => ({ ...prev, ...patch }));
		setHasChanges(true);
	}, []);

	const buildDraftSnapshot = useCallback((): ComposeDraft => {
		const liveHtml = editorRef.current?.getHtml() || draft.body;
		return {
			...draft,
			body: liveHtml,
			bodyPlain: stripHtml(liveHtml),
		};
	}, [draft]);

	const handleClose = useCallback(() => {
		if (hasChanges) {
			setShowDiscardDialog(true);
			return;
		}
		onOpenChange(false);
	}, [hasChanges, onOpenChange]);

	const handleDiscard = () => {
		setShowDiscardDialog(false);
		setHasChanges(false);
		onOpenChange(false);
	};

	const handleSaveDraft = () => {
		onSaveDraft(buildDraftSnapshot());
		setHasChanges(false);
		onOpenChange(false);
		toast.success("Draft saved");
	};

	const handleSend = async () => {
		// Ensure latest editor HTML is captured before validation
		const liveHtml = editorRef.current?.getHtml() || draft.body;
		if (liveHtml !== draft.body) {
			updateDraft({ body: liveHtml, bodyPlain: stripHtml(liveHtml) });
		}

		const snapshot = {
			...buildDraftSnapshot(),
			body: liveHtml,
			bodyPlain: stripHtml(liveHtml),
		};

		if (snapshot.to.length === 0) {
			toast.error("Add at least one recipient (press Enter after the email)");
			return;
		}
		if (!snapshot.subject.trim()) {
			toast.error("Subject is required");
			return;
		}
		if (!hasMessageBody(snapshot.body)) {
			toast.error("Message body is required");
			return;
		}
		if (snapshot.attachments.some((a) => a.status === "loading")) {
			toast.error("Wait for attachments to finish loading");
			return;
		}
		if (snapshot.attachments.some((a) => a.status === "error")) {
			toast.error("Remove failed attachments before sending");
			return;
		}
		const notReady = snapshot.attachments.filter((a) => !a.content);
		if (notReady.length > 0) {
			toast.error("Some attachments are not ready — remove and re-attach them");
			return;
		}
		if (scheduleDate && scheduleTime) {
			snapshot.scheduledAt = `${scheduleDate}T${scheduleTime}`;
			toast.message("Scheduling is not supported by Hostinger Mail API — sending now");
		}

		setIsSending(true);
		try {
			await onSend(snapshot);
			setHasChanges(false);
			onOpenChange(false);
		} catch {
			// Parent shows error toast
		} finally {
			setIsSending(false);
		}
	};

	const handleFiles = async (files: FileList | null) => {
		if (!files?.length) return;

		const incoming = Array.from(files);
		const remaining = MAX_ATTACHMENTS - draft.attachments.length;
		if (remaining <= 0) {
			toast.error(`Maximum ${MAX_ATTACHMENTS} attachments allowed`);
			return;
		}
		const selected = incoming.slice(0, remaining);
		if (incoming.length > remaining) {
			toast.message(`Only ${remaining} more attachment(s) allowed`);
		}

		const placeholders: ComposeAttachment[] = selected.map((file) => ({
			id: `pending-${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${file.name}`,
			name: file.name,
			size: file.size,
			type: file.type || "application/octet-stream",
			status: "loading",
		}));

		updateDraft({ attachments: [...draft.attachments, ...placeholders] });

		const loaded = await Promise.all(selected.map((file) => fileToAttachment(file)));
		const failed = loaded.filter((a) => a.status === "error");
		for (const item of failed) {
			toast.error(`${item.name}: ${item.error || "Could not attach"}`);
		}
		const oversizedHint = selected.some((f) => f.size > MAX_ATTACHMENT_BYTES);
		if (oversizedHint) {
			toast.message(`Attachments must be under ${formatFileSize(MAX_ATTACHMENT_BYTES)} each`);
		}

		setDraft((prev) => {
			const withoutPlaceholders = prev.attachments.filter((a) => !placeholders.some((p) => p.id === a.id));
			return {
				...prev,
				attachments: [...withoutPlaceholders, ...loaded],
			};
		});
		setHasChanges(true);

		if (fileInputRef.current) fileInputRef.current.value = "";
	};

	const handleDrop = (e: DragEvent) => {
		e.preventDefault();
		setIsDragging(false);
		void handleFiles(e.dataTransfer.files);
	};

	const removeAttachment = (id: string) => {
		updateDraft({ attachments: draft.attachments.filter((a) => a.id !== id) });
	};

	const toggleLabel = (label: string) => {
		const labels = draft.labels.includes(label) ? draft.labels.filter((l) => l !== label) : [...draft.labels, label];
		updateDraft({ labels });
	};

	if (!open) return null;

	const composerChrome = (
		<>
			{/* Header */}
			<div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 bg-gradient-to-r from-primary/90 to-primary text-primary-foreground shrink-0">
				<div className="flex items-center gap-2 min-w-0">
					<Icon icon="solar:pen-new-square-bold-duotone" size={18} className="shrink-0" />
					<span className="font-semibold text-sm truncate">{modeTitle}</span>
					{hasChanges && <span className="h-2 w-2 rounded-full bg-amber-300 shrink-0" title="Unsaved changes" />}
				</div>
				<div className="flex items-center gap-0.5 shrink-0">
					{!isMobile && (
						<Button
							variant="ghost"
							size="icon"
							className="h-8 w-8 text-primary-foreground hover:bg-white/20"
							onClick={() => setView(view === "minimized" ? "expanded" : "minimized")}
							title={view === "minimized" ? "Expand" : "Minimize"}
						>
							<Icon
								icon={view === "minimized" ? "solar:maximize-bold-duotone" : "solar:minimize-bold-duotone"}
								size={16}
							/>
						</Button>
					)}
					<Button
						variant="ghost"
						size="icon"
						className="h-8 w-8 text-primary-foreground hover:bg-white/20"
						onClick={handleClose}
						title="Close"
					>
						<Icon icon="solar:close-circle-bold-duotone" size={18} />
					</Button>
				</div>
			</div>

			{view === "expanded" && (
				<>
					{/* From */}
					<div className="flex items-center gap-3 py-2.5 px-3 sm:px-4 border-b border-border/60 bg-muted/20">
						<Text className="w-10 sm:w-12 shrink-0 text-sm text-muted-foreground font-medium">From</Text>
						<div className="flex items-center gap-2 min-w-0 flex-1">
							<div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
								{fromName
									.split(" ")
									.map((n) => n[0])
									.join("")
									.slice(0, 2)}
							</div>
							<div className="min-w-0">
								<Text className="text-sm font-medium truncate">{fromName}</Text>
								<Text variant="caption" className="text-muted-foreground truncate">
									{fromEmail}
								</Text>
							</div>
						</div>
						{!showCcBcc && (
							<Button variant="ghost" size="sm" className="text-xs h-7 shrink-0" onClick={() => setShowCcBcc(true)}>
								Cc/Bcc
							</Button>
						)}
					</div>

					<RecipientField
						label="To"
						recipients={draft.to}
						onChange={(to) => updateDraft({ to })}
						placeholder="Recipients"
						contactFilter={contactFilter}
						onContactFilterChange={setContactFilter}
						onSelectContact={() => {}}
						suggestions={filteredContacts}
					/>

					{showCcBcc && (
						<>
							<RecipientField
								label="Cc"
								recipients={draft.cc}
								onChange={(cc) => updateDraft({ cc })}
								placeholder="Carbon copy"
								contactFilter={contactFilter}
								onContactFilterChange={setContactFilter}
								onSelectContact={() => {}}
								suggestions={filteredContacts}
							/>
							<RecipientField
								label="Bcc"
								recipients={draft.bcc}
								onChange={(bcc) => updateDraft({ bcc })}
								placeholder="Blind carbon copy"
								contactFilter={contactFilter}
								onContactFilterChange={setContactFilter}
								onSelectContact={() => {}}
								suggestions={filteredContacts}
							/>
						</>
					)}

					{/* Subject */}
					<div className="flex items-center gap-3 py-2 px-3 sm:px-4 border-b border-border/60">
						<Text className="w-10 sm:w-12 shrink-0 text-sm text-muted-foreground font-medium">Subj</Text>
						<Input
							value={draft.subject}
							onChange={(e) => updateDraft({ subject: e.target.value })}
							placeholder="Subject"
							className="border-0 shadow-none focus-visible:ring-0 px-0 h-9"
						/>
						<Select value={draft.priority} onValueChange={(v) => updateDraft({ priority: v as MailPriority })}>
							<SelectTrigger className="w-[110px] h-8 text-xs shrink-0 border-dashed">
								<SelectValue />
							</SelectTrigger>
							<SelectContent>
								{PRIORITY_OPTIONS.map((opt) => (
									<SelectItem key={opt.value} value={opt.value}>
										<span className="flex items-center gap-2">
											<Icon icon={opt.icon} size={14} />
											{opt.label}
										</span>
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					{/* Labels */}
					<div className="flex items-center gap-2 px-3 sm:px-4 py-2 border-b border-border/60 overflow-x-auto">
						<Icon icon="solar:tag-bold-duotone" size={14} className="text-muted-foreground shrink-0" />
						{LABEL_OPTIONS.map((label) => (
							<button
								key={label}
								type="button"
								onClick={() => toggleLabel(label)}
								className={cn(
									"shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium border transition-colors",
									draft.labels.includes(label)
										? "bg-primary text-primary-foreground border-primary"
										: "bg-background text-muted-foreground border-border hover:border-primary/50",
								)}
							>
								{label}
							</button>
						))}
					</div>

					{/* Editor */}
					<div
						className={cn(
							"relative flex-1 min-h-0 overflow-hidden",
							isDragging && "ring-2 ring-primary ring-inset bg-primary/5",
						)}
						onDragOver={(e) => {
							e.preventDefault();
							setIsDragging(true);
						}}
						onDragLeave={() => setIsDragging(false)}
						onDrop={handleDrop}
					>
						<ScrollArea className="h-[200px] sm:h-[240px] lg:h-[280px]">
							<div className="p-3 sm:p-4">
								<MailRichEditor
									ref={editorRef}
									value={draft.body}
									onChange={(body) => updateDraft({ body, bodyPlain: stripHtml(body) })}
									placeholder="Compose your message..."
								/>
							</div>
						</ScrollArea>
						{isDragging && (
							<div className="absolute inset-0 flex items-center justify-center bg-primary/10 pointer-events-none z-10">
								<div className="flex flex-col items-center gap-2 text-primary">
									<Icon icon="solar:upload-bold-duotone" size={32} />
									<Text className="font-medium text-sm">Drop files to attach</Text>
								</div>
							</div>
						)}
					</div>

					{/* Attachments */}
					{draft.attachments.length > 0 && (
						<div className="px-3 sm:px-4 py-2 border-t border-border/60 bg-muted/10">
							<div className="mb-1.5 flex items-center justify-between gap-2">
								<Text className="text-xs font-medium text-muted-foreground">
									Attachments ({draft.attachments.length}/{MAX_ATTACHMENTS})
								</Text>
								{hasFailedAttachments && (
									<Text className="text-xs text-destructive">Remove failed files before sending</Text>
								)}
							</div>
							<div className="flex flex-wrap gap-2">
								{draft.attachments.map((file) => (
									<div
										key={file.id}
										className={cn(
											"flex items-center gap-2 rounded-lg border bg-background px-2.5 py-1.5 text-xs group max-w-full",
											file.status === "error" && "border-destructive/40 bg-destructive/5",
											file.status === "loading" && "opacity-80",
										)}
									>
										<Icon
											icon={
												file.status === "loading"
													? "solar:refresh-bold-duotone"
													: file.status === "error"
														? "solar:danger-triangle-bold-duotone"
														: "solar:file-bold-duotone"
											}
											size={16}
											className={cn(
												"shrink-0",
												file.status === "loading" && "animate-spin text-muted-foreground",
												file.status === "error" && "text-destructive",
												file.status === "ready" && "text-primary",
											)}
										/>
										<div className="min-w-0">
											<p className="font-medium truncate max-w-[160px]" title={file.name}>
												{file.name}
											</p>
											<p className="text-muted-foreground">
												{file.status === "loading"
													? "Reading…"
													: file.status === "error"
														? file.error || "Failed"
														: formatFileSize(file.size)}
											</p>
										</div>
										<button
											type="button"
											onClick={() => removeAttachment(file.id)}
											className="opacity-60 hover:opacity-100 p-0.5"
											aria-label={`Remove ${file.name}`}
										>
											<Icon icon="solar:close-circle-bold" size={14} />
										</button>
									</div>
								))}
							</div>
						</div>
					)}

					<Separator />

					{/* Footer toolbar */}
					<div className="relative z-20 flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-3 sm:px-4 py-3 bg-muted/20 shrink-0 border-t">
						<div className="flex items-center gap-1 flex-wrap">
							<Button
								type="button"
								onClick={(e) => {
									e.preventDefault();
									e.stopPropagation();
									void handleSend();
								}}
								disabled={isSendDisabled}
								className="gap-2 shadow-sm min-w-[96px]"
								size="sm"
								title={
									draft.to.length === 0
										? "Add a recipient first"
										: !draft.subject.trim()
											? "Add a subject first"
											: draft.attachments.some((a) => a.status === "loading")
												? "Wait for attachments to load"
												: hasFailedAttachments
													? "Remove failed attachments"
													: isSending
														? "Sending…"
														: attachmentsReady || draft.attachments.length === 0
															? "Send email"
															: "Attachments not ready"
								}
							>
								<Icon
									icon={isSending ? "solar:refresh-bold-duotone" : "solar:plain-bold-duotone"}
									size={16}
									className={cn(isSending && "animate-spin")}
								/>
								{isSending ? "Sending…" : "Send"}
							</Button>

							<Popover open={showSchedule} onOpenChange={setShowSchedule}>
								<PopoverTrigger asChild>
									<Button variant="outline" size="sm" className="gap-1.5 h-8">
										<Icon icon="solar:clock-circle-bold-duotone" size={15} />
										<span className="hidden sm:inline">Schedule</span>
									</Button>
								</PopoverTrigger>
								<PopoverContent className="w-72" align="start">
									<div className="space-y-3">
										<Text className="font-medium text-sm">Schedule send</Text>
										<div className="space-y-2">
											<Label htmlFor="schedule-date" className="text-xs">
												Date
											</Label>
											<Input
												id="schedule-date"
												type="date"
												value={scheduleDate}
												onChange={(e) => setScheduleDate(e.target.value)}
											/>
										</div>
										<div className="space-y-2">
											<Label htmlFor="schedule-time" className="text-xs">
												Time
											</Label>
											<Input
												id="schedule-time"
												type="time"
												value={scheduleTime}
												onChange={(e) => setScheduleTime(e.target.value)}
											/>
										</div>
										<Button
											size="sm"
											className="w-full"
											disabled={!scheduleDate || !scheduleTime || isSendDisabled || isSending}
											onClick={() => {
												setShowSchedule(false);
												handleSend();
											}}
										>
											Schedule send
										</Button>
									</div>
								</PopoverContent>
							</Popover>

							<input
								ref={fileInputRef}
								type="file"
								multiple
								className="hidden"
								onChange={(e) => {
									void handleFiles(e.target.files);
								}}
							/>
							<Button
								type="button"
								variant="ghost"
								size="icon"
								className="h-8 w-8"
								onClick={() => fileInputRef.current?.click()}
								disabled={isSending || draft.attachments.length >= MAX_ATTACHMENTS}
								title={
									draft.attachments.length >= MAX_ATTACHMENTS
										? `Maximum ${MAX_ATTACHMENTS} attachments`
										: `Attach files (max ${formatFileSize(MAX_ATTACHMENT_BYTES)} each)`
								}
							>
								<Icon icon="solar:paperclip-bold-duotone" size={18} />
							</Button>

							<Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleSaveDraft} title="Save draft">
								<Icon icon="solar:diskette-bold-duotone" size={18} />
							</Button>
						</div>

						<div className="flex items-center gap-4 text-xs text-muted-foreground">
							<div className="flex items-center gap-2">
								<Switch
									id="read-receipt"
									checked={draft.requestReadReceipt}
									onCheckedChange={(checked) => updateDraft({ requestReadReceipt: checked })}
									className="scale-75"
								/>
								<Label htmlFor="read-receipt" className="text-xs cursor-pointer">
									Read receipt
								</Label>
							</div>
							<div className="flex items-center gap-2">
								<Switch
									id="signature"
									checked={draft.includeSignature}
									onCheckedChange={(checked) => {
										if (checked && !draft.body.includes(DEFAULT_SIGNATURE.trim().slice(0, 20))) {
											updateDraft({
												includeSignature: true,
												body: `${draft.body}<p>${DEFAULT_SIGNATURE.replace(/\n/g, "<br>")}</p>`,
											});
										} else {
											updateDraft({ includeSignature: checked });
										}
									}}
									className="scale-75"
								/>
								<Label htmlFor="signature" className="text-xs cursor-pointer">
									Signature
								</Label>
							</div>
							<span className="tabular-nums hidden sm:inline">
								{wordCount} words · {charCount} chars
							</span>
						</div>
					</div>
				</>
			)}

			{view === "minimized" && (
				<button
					type="button"
					className="w-full px-4 py-3 text-left text-sm text-muted-foreground hover:bg-muted/50 transition-colors"
					onClick={() => setView("expanded")}
				>
					<span className="truncate block">
						{draft.subject || "No subject"} — {draft.to.length ? draft.to.join(", ") : "No recipients"}
					</span>
				</button>
			)}
		</>
	);

	return (
		<>
			{isMobile ? (
				<div className="fixed inset-0 z-[60] flex flex-col bg-background animate-in slide-in-from-bottom duration-200">
					{composerChrome}
				</div>
			) : (
				<div
					className={cn(
						"fixed z-[60] flex flex-col bg-background border shadow-2xl rounded-t-xl overflow-hidden transition-all duration-300",
						view === "minimized"
							? "bottom-0 right-4 sm:right-6 w-[320px] sm:w-[380px]"
							: "bottom-0 right-4 sm:right-6 w-[min(100vw-2rem,680px)] max-h-[min(90dvh,720px)]",
					)}
				>
					{composerChrome}
				</div>
			)}

			<Dialog open={showDiscardDialog} onOpenChange={setShowDiscardDialog}>
				<DialogContent className="max-w-sm">
					<DialogHeader>
						<DialogTitle>Discard message?</DialogTitle>
						<DialogDescription>You have unsaved changes. Save as draft or discard this message?</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button variant="modal-cancel" size="pill" onClick={() => setShowDiscardDialog(false)}>
							Keep editing
						</Button>
						<Button variant="modal-confirm" size="pill" onClick={handleSaveDraft}>
							Save draft
						</Button>
						<Button
							variant="modal-cancel"
							size="pill"
							className="bg-destructive hover:bg-destructive/90"
							onClick={handleDiscard}
						>
							Discard
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</>
	);
}
