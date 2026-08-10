import { useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Button } from "@/ui/button";
import { buildDocumentViewerUrl, getFileNameFromDocument } from "@/utils/document-utils";

interface AttachmentTableCellProps {
	fileData?: string | null;
	fileName?: string | null;
	viewerId: string;
	defaultName: string;
}

export function AttachmentTableCell({ fileData, fileName, viewerId, defaultName }: AttachmentTableCellProps) {
	const navigate = useNavigate();

	if (!fileData?.trim()) {
		return <span className="text-muted-foreground text-sm">—</span>;
	}

	const displayName = getFileNameFromDocument(fileData, defaultName, fileName);

	return (
		<Button
			variant="ghost"
			size="sm"
			className="h-8 max-w-[160px] px-2"
			onClick={() => navigate(buildDocumentViewerUrl(viewerId, fileData, defaultName, fileName))}
			title={displayName}
		>
			<Icon icon="solar:paperclip-bold-duotone" size={14} className="mr-1 shrink-0" />
			<span className="truncate">{displayName}</span>
		</Button>
	);
}
