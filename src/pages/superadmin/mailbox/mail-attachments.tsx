import { Icon } from "@/components/icon";
import { Button } from "@/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Text } from "@/ui/typography";
import { cn } from "@/utils";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import mailService, { type MailAttachmentMeta } from "@/api/services/mailService";

function formatBytes(bytes: number) {
	if (!bytes || bytes < 0) return "—";
	if (bytes < 1024) return `${bytes} B`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isImageType(contentType: string, filename: string) {
	if (contentType.startsWith("image/")) return true;
	return /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(filename);
}

function isPdfType(contentType: string, filename: string) {
	if (contentType.includes("pdf")) return true;
	return /\.pdf$/i.test(filename);
}

function fileTypeLabel(contentType: string, filename: string) {
	if (isPdfType(contentType, filename)) return "PDF";
	if (isImageType(contentType, filename)) return "IMG";
	const ext = filename.split(".").pop()?.toUpperCase();
	return (ext && ext.length <= 4 ? ext : "FILE").slice(0, 4);
}

function mimeFromFilename(filename: string) {
	const ext = filename.split(".").pop()?.toLowerCase();
	switch (ext) {
		case "png":
			return "image/png";
		case "jpg":
		case "jpeg":
			return "image/jpeg";
		case "gif":
			return "image/gif";
		case "webp":
			return "image/webp";
		case "bmp":
			return "image/bmp";
		case "svg":
			return "image/svg+xml";
		case "pdf":
			return "application/pdf";
		case "txt":
			return "text/plain";
		case "html":
		case "htm":
			return "text/html";
		case "doc":
			return "application/msword";
		case "docx":
			return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
		case "xls":
			return "application/vnd.ms-excel";
		case "xlsx":
			return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
		default:
			return "application/octet-stream";
	}
}

function resolveMime(contentType: string, filename: string) {
	if (contentType && contentType !== "application/octet-stream") return contentType;
	return mimeFromFilename(filename);
}

interface MailAttachmentsProps {
	uid: number;
	folderOrPath: string;
	attachments: MailAttachmentMeta[];
}

export default function MailAttachments({ uid, folderOrPath, attachments }: MailAttachmentsProps) {
	const files = useMemo(() => (attachments || []).filter((a) => a?.id && !a.inline), [attachments]);

	const [previews, setPreviews] = useState<Record<string, string>>({});
	const [loadingId, setLoadingId] = useState<string | null>(null);
	const [preview, setPreview] = useState<{
		id: string;
		filename: string;
		contentType: string;
		url: string;
	} | null>(null);

	useEffect(() => {
		let cancelled = false;
		const urls: string[] = [];

		async function loadImagePreviews() {
			const images = files.filter((f) => isImageType(f.contentType, f.filename));
			for (const file of images.slice(0, 6)) {
				if (cancelled) return;
				try {
					const blob = await mailService.downloadAttachment(uid, folderOrPath, file.id);
					if (cancelled) return;
					const url = URL.createObjectURL(blob);
					urls.push(url);
					setPreviews((prev) => ({ ...prev, [file.id]: url }));
				} catch {
					// preview optional
				}
			}
		}

		void loadImagePreviews();

		return () => {
			cancelled = true;
			for (const url of urls) URL.revokeObjectURL(url);
		};
	}, [files, uid, folderOrPath]);

	useEffect(() => {
		return () => {
			if (preview?.url) URL.revokeObjectURL(preview.url);
		};
	}, [preview]);

	const fetchBlob = useCallback(
		async (file: MailAttachmentMeta) => {
			setLoadingId(file.id);
			try {
				return await mailService.downloadAttachment(uid, folderOrPath, file.id);
			} finally {
				setLoadingId(null);
			}
		},
		[uid, folderOrPath],
	);

	const handleDownload = useCallback(
		async (file: MailAttachmentMeta) => {
			try {
				const blob = await fetchBlob(file);
				const url = URL.createObjectURL(blob);
				const a = document.createElement("a");
				a.href = url;
				a.download = file.filename || "attachment";
				document.body.appendChild(a);
				a.click();
				a.remove();
				URL.revokeObjectURL(url);
				toast.success(`Downloaded ${file.filename}`);
			} catch (error) {
				toast.error(
					(error as { response?: { data?: { message?: string } }; message?: string })?.message ||
						"Failed to download attachment",
				);
			}
		},
		[fetchBlob],
	);

	const handleOpen = useCallback(
		async (file: MailAttachmentMeta) => {
			try {
				const blob = await fetchBlob(file);
				const mime = resolveMime(file.contentType || blob.type, file.filename);
				const typed = blob.type && blob.type !== "application/octet-stream" ? blob : new Blob([blob], { type: mime });
				const url = URL.createObjectURL(typed);
				if (isImageType(mime, file.filename) || isPdfType(mime, file.filename)) {
					setPreview((prev) => {
						if (prev?.url) URL.revokeObjectURL(prev.url);
						return {
							id: file.id,
							filename: file.filename,
							contentType: mime,
							url,
						};
					});
					return;
				}
				window.open(url, "_blank", "noopener,noreferrer");
				window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
			} catch (error) {
				toast.error((error as { message?: string })?.message || "Failed to open attachment");
			}
		},
		[fetchBlob],
	);

	const handleDownloadAll = useCallback(async () => {
		for (const file of files) {
			await handleDownload(file);
		}
	}, [files, handleDownload]);

	if (files.length === 0) return null;

	return (
		<>
			<div className="space-y-3">
				<div className="flex items-center justify-between gap-3">
					<Text className="text-sm text-muted-foreground">
						{files.length} attachment{files.length === 1 ? "" : "s"}
					</Text>
					<Button
						type="button"
						variant="ghost"
						size="sm"
						className="h-8 gap-1.5 text-xs"
						onClick={() => void handleDownloadAll()}
						disabled={Boolean(loadingId)}
					>
						<Icon icon="solar:download-bold-duotone" size={15} />
						Download all
					</Button>
				</div>

				<div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
					{files.map((file) => {
						const image = isImageType(file.contentType, file.filename);
						const pdf = isPdfType(file.contentType, file.filename);
						const busy = loadingId === file.id;
						const thumb = previews[file.id];

						return (
							<div key={file.id} className="group overflow-hidden rounded-xl border bg-background shadow-sm">
								{image ? (
									<button
										type="button"
										className="relative block w-full aspect-[16/10] bg-muted overflow-hidden text-left"
										onClick={() => void handleOpen(file)}
										disabled={busy}
									>
										{thumb ? (
											<img
												src={thumb}
												alt={file.filename}
												className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
											/>
										) : (
											<div className="flex h-full w-full items-center justify-center text-muted-foreground">
												<Icon
													icon={busy ? "solar:refresh-bold-duotone" : "solar:gallery-bold-duotone"}
													size={28}
													className={cn(busy && "animate-spin")}
												/>
											</div>
										)}
										<div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-3 py-2">
											<p className="truncate text-xs font-medium text-white">{file.filename}</p>
											<p className="text-[11px] text-white/80">{formatBytes(file.sizeBytes)}</p>
										</div>
									</button>
								) : (
									<div className="p-3 space-y-3">
										<div className="flex items-start gap-3">
											<div
												className={cn(
													"flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold text-white",
													pdf ? "bg-red-500" : "bg-primary",
												)}
											>
												{fileTypeLabel(file.contentType, file.filename)}
											</div>
											<div className="min-w-0 flex-1">
												<p className="truncate text-sm font-semibold" title={file.filename}>
													{file.filename}
												</p>
												<p className="text-xs text-muted-foreground">{formatBytes(file.sizeBytes)}</p>
											</div>
										</div>
										<div className="flex items-center gap-1.5">
											<Button
												type="button"
												variant="secondary"
												size="sm"
												className="h-8 gap-1.5"
												disabled={busy}
												onClick={() => void handleOpen(file)}
											>
												<Icon
													icon={busy ? "solar:refresh-bold-duotone" : "solar:eye-bold-duotone"}
													size={14}
													className={cn(busy && "animate-spin")}
												/>
												Open
											</Button>
											<Button
												type="button"
												variant="outline"
												size="sm"
												className="h-8 gap-1.5"
												disabled={busy}
												onClick={() => void handleDownload(file)}
											>
												<Icon icon="solar:download-bold-duotone" size={14} />
												Download
											</Button>
										</div>
									</div>
								)}

								{image && (
									<div className="flex items-center gap-1 border-t px-2 py-1.5">
										<Button
											type="button"
											variant="ghost"
											size="sm"
											className="h-7 gap-1 text-xs"
											disabled={busy}
											onClick={() => void handleOpen(file)}
										>
											<Icon icon="solar:eye-bold-duotone" size={13} />
											Open
										</Button>
										<Button
											type="button"
											variant="ghost"
											size="sm"
											className="h-7 gap-1 text-xs"
											disabled={busy}
											onClick={() => void handleDownload(file)}
										>
											<Icon icon="solar:download-bold-duotone" size={13} />
											Download
										</Button>
									</div>
								)}
							</div>
						);
					})}
				</div>
			</div>

			<Dialog
				open={Boolean(preview)}
				onOpenChange={(open) => {
					if (!open) {
						setPreview((prev) => {
							if (prev?.url) URL.revokeObjectURL(prev.url);
							return null;
						});
					}
				}}
			>
				<DialogContent className="max-w-4xl w-[min(96vw,920px)] p-0 overflow-hidden">
					<DialogHeader className="px-4 pt-4 pb-2">
						<DialogTitle className="truncate pr-8">{preview?.filename}</DialogTitle>
						<DialogDescription className="sr-only">Attachment preview</DialogDescription>
					</DialogHeader>
					<div className="px-4 pb-4">
						{preview && isImageType(preview.contentType, preview.filename) ? (
							<img
								src={preview.url}
								alt={preview.filename}
								className="max-h-[70vh] w-full rounded-lg object-contain bg-muted"
							/>
						) : preview ? (
							<iframe
								title={preview.filename}
								src={preview.url}
								className="h-[70vh] w-full rounded-lg border bg-background"
							/>
						) : null}
						<div className="mt-3 flex justify-end">
							<Button
								type="button"
								variant="outline"
								size="sm"
								className="gap-1.5"
								onClick={() => {
									if (!preview) return;
									const a = document.createElement("a");
									a.href = preview.url;
									a.download = preview.filename;
									a.click();
								}}
							>
								<Icon icon="solar:download-bold-duotone" size={14} />
								Download
							</Button>
						</div>
					</div>
				</DialogContent>
			</Dialog>
		</>
	);
}
