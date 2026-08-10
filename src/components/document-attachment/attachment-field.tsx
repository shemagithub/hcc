import { useRef } from "react";
import { useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Button } from "@/ui/button";
import { Card, CardContent } from "@/ui/card";
import { Label } from "@/ui/label";
import { toast } from "sonner";
import {
	buildDocumentViewerUrl,
	downloadDocumentFile,
	getFileNameFromDocument,
	readFileAsBase64,
} from "@/utils/document-utils";

interface DocumentAttachmentFieldProps {
	label: string;
	fileData?: string | null;
	fileName?: string | null;
	viewerId: string;
	defaultName: string;
	editable?: boolean;
	onChange?: (payload: { fileData: string | null; fileName: string | null }) => void;
}

const MAX_FILE_SIZE = 200 * 1024 * 1024;

export function DocumentAttachmentField({
	label,
	fileData,
	fileName,
	viewerId,
	defaultName,
	editable = false,
	onChange,
}: DocumentAttachmentFieldProps) {
	const navigate = useNavigate();
	const inputRef = useRef<HTMLInputElement>(null);
	const hasFile = Boolean(fileData?.trim());
	const displayName = hasFile ? getFileNameFromDocument(fileData!, defaultName, fileName) : null;

	const handleSelectFile = async (file: File | null) => {
		if (!file) return;

		if (file.size > MAX_FILE_SIZE) {
			toast.error(`File size must be less than 200MB. Current file size: ${(file.size / 1024 / 1024).toFixed(2)}MB`);
			return;
		}

		try {
			if (file.size > 10 * 1024 * 1024) {
				toast.info(`Processing large file (${(file.size / 1024 / 1024).toFixed(2)}MB)...`);
			}

			const base64Data = await readFileAsBase64(file);
			onChange?.({ fileData: base64Data, fileName: file.name });
			toast.success(`File "${file.name}" attached`);
		} catch {
			toast.error("Failed to read file");
		}
	};

	const handleView = () => {
		if (!fileData) return;
		navigate(buildDocumentViewerUrl(viewerId, fileData, defaultName, fileName));
	};

	const handleDownload = () => {
		if (!fileData) return;
		downloadDocumentFile(fileData, defaultName, fileName);
	};

	const handleRemove = () => {
		onChange?.({ fileData: null, fileName: null });
		if (inputRef.current) {
			inputRef.current.value = "";
		}
	};

	return (
		<Card className="hover:shadow-md transition-shadow">
			<CardContent className="p-4">
				<div className="flex items-start gap-3">
					<div className="p-2 bg-primary/10 rounded-lg shrink-0">
						<Icon icon="solar:paperclip-bold-duotone" className="h-6 w-6 text-primary" />
					</div>
					<div className="flex-1 min-w-0 space-y-2">
						<Label className="text-sm font-semibold">{label}</Label>
						{hasFile ? (
							<>
								<p className="text-xs text-muted-foreground truncate">{displayName}</p>
								<div className="flex flex-wrap gap-2">
									<Button variant="outline" size="sm" onClick={handleView} className="h-8 text-xs">
										<Icon icon="solar:eye-bold-duotone" className="h-3.5 w-3.5 mr-1.5" />
										View
									</Button>
									<Button variant="outline" size="sm" onClick={handleDownload} className="h-8 text-xs">
										<Icon icon="solar:download-bold-duotone" className="h-3.5 w-3.5 mr-1.5" />
										Download
									</Button>
									{editable ? (
										<>
											<Button
												variant="outline"
												size="sm"
												onClick={() => inputRef.current?.click()}
												className="h-8 text-xs"
											>
												<Icon icon="solar:upload-bold-duotone" className="h-3.5 w-3.5 mr-1.5" />
												Replace
											</Button>
											<Button
												variant="outline"
												size="sm"
												onClick={handleRemove}
												className="h-8 text-xs text-destructive hover:text-destructive"
											>
												<Icon icon="solar:trash-bin-trash-bold-duotone" className="h-3.5 w-3.5 mr-1.5" />
												Remove
											</Button>
										</>
									) : null}
								</div>
							</>
						) : editable ? (
							<div className="space-y-2">
								<p className="text-xs text-muted-foreground">No file attached yet.</p>
								<Button variant="outline" size="sm" onClick={() => inputRef.current?.click()} className="h-8 text-xs">
									<Icon icon="solar:upload-bold-duotone" className="h-3.5 w-3.5 mr-1.5" />
									Attach File
								</Button>
							</div>
						) : (
							<p className="text-xs text-muted-foreground">No file attached</p>
						)}
					</div>
				</div>
				{editable ? (
					<input
						ref={inputRef}
						type="file"
						className="hidden"
						accept=".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.gif,.txt,.csv"
						onChange={(e) => {
							const file = e.target.files?.[0] || null;
							void handleSelectFile(file);
							e.target.value = "";
						}}
					/>
				) : null}
			</CardContent>
		</Card>
	);
}
