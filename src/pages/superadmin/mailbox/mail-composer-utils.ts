export type MailPriority = "low" | "normal" | "high" | "urgent";
export type ComposeMode = "new" | "reply" | "replyAll" | "forward";

export interface ComposeAttachment {
	id: string;
	name: string;
	size: number;
	type: string;
	/** Base64-encoded file body for Hostinger Mail API */
	content?: string;
	encoding?: "base64";
	status?: "loading" | "ready" | "error";
	error?: string;
}

export interface ComposeDraft {
	to: string[];
	cc: string[];
	bcc: string[];
	subject: string;
	body: string;
	bodyPlain: string;
	priority: MailPriority;
	attachments: ComposeAttachment[];
	labels: string[];
	requestReadReceipt: boolean;
	includeSignature: boolean;
	scheduledAt?: string;
}

export interface ComposeReplyMail {
	from: string;
	fromEmail: string;
	to: string;
	subject: string;
	body: string;
	timestamp: string;
}

/** Max size per attachment (Hostinger / typical SMTP limits). */
export const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
export const MAX_ATTACHMENTS = 10;

export function stripHtml(html: string) {
	if (!html) return "";
	const normalized = html
		.replace(/&nbsp;/gi, " ")
		.replace(/<br\s*\/?>/gi, "\n")
		.replace(/<\/(p|div|li|h[1-6]|tr)>/gi, "\n");
	if (!normalized.replace(/<[^>]*>/g, "").trim() || normalized === "<p><br></p>" || normalized === "<p></p>") {
		return "";
	}
	if (typeof document === "undefined") {
		return normalized
			.replace(/<[^>]*>/g, " ")
			.replace(/\s+/g, " ")
			.trim();
	}
	const div = document.createElement("div");
	div.innerHTML = normalized;
	return (div.textContent || div.innerText || "").replace(/\u00a0/g, " ").trim();
}

/** True when body has real content beyond an empty editor shell. */
export function hasMessageBody(html: string) {
	return stripHtml(html).length > 0;
}

export function formatFileSize(bytes: number) {
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function isValidEmail(email: string) {
	return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function readFileAsBase64(file: File): Promise<string> {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onload = () => {
			const result = String(reader.result || "");
			const comma = result.indexOf(",");
			resolve(comma >= 0 ? result.slice(comma + 1) : result);
		};
		reader.onerror = () => reject(reader.error || new Error(`Failed to read ${file.name}`));
		reader.readAsDataURL(file);
	});
}

export async function fileToAttachment(file: File): Promise<ComposeAttachment> {
	const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${file.name}`;
	if (file.size <= 0) {
		return {
			id,
			name: file.name,
			size: file.size,
			type: file.type || "application/octet-stream",
			status: "error",
			error: "Empty file",
		};
	}
	if (file.size > MAX_ATTACHMENT_BYTES) {
		return {
			id,
			name: file.name,
			size: file.size,
			type: file.type || "application/octet-stream",
			status: "error",
			error: `Max ${formatFileSize(MAX_ATTACHMENT_BYTES)} per file`,
		};
	}
	try {
		const content = await readFileAsBase64(file);
		return {
			id,
			name: file.name,
			size: file.size,
			type: file.type || "application/octet-stream",
			content,
			encoding: "base64",
			status: "ready",
		};
	} catch (error) {
		return {
			id,
			name: file.name,
			size: file.size,
			type: file.type || "application/octet-stream",
			status: "error",
			error: error instanceof Error ? error.message : "Failed to read file",
		};
	}
}

export function buildReplySubject(subject: string, mode: ComposeMode) {
	if (mode === "forward") {
		return subject.startsWith("Fwd:") ? subject : `Fwd: ${subject}`;
	}
	return subject.startsWith("Re:") ? subject : `Re: ${subject}`;
}

export function buildQuotedBody(mail: ComposeReplyMail, mode: ComposeMode) {
	const header =
		mode === "forward"
			? `<br><br>---------- Forwarded message ----------<br>From: ${mail.from} &lt;${mail.fromEmail}&gt;<br>Date: ${mail.timestamp}<br>Subject: ${mail.subject}<br>To: ${mail.to}<br><br>`
			: `<br><br><div style="border-left:3px solid #ccc;padding-left:12px;margin-top:16px;color:#666;">On ${mail.timestamp}, ${mail.from} wrote:<br><br>${mail.body.replace(/\n/g, "<br>")}</div>`;
	return header;
}

export const DEFAULT_SIGNATURE = `\n\n--\nBest regards,\nSuperAdmin\nHCC Administration`;

export function createEmptyDraft(includeSignature: boolean): ComposeDraft {
	return {
		to: [],
		cc: [],
		bcc: [],
		subject: "",
		body: includeSignature ? `<p>${DEFAULT_SIGNATURE.replace(/\n/g, "<br>")}</p>` : "",
		bodyPlain: includeSignature ? DEFAULT_SIGNATURE.trim() : "",
		priority: "normal",
		attachments: [],
		labels: [],
		requestReadReceipt: false,
		includeSignature,
	};
}
