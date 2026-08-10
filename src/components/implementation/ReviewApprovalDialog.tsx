import { useState } from "react";
import { Button } from "@/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Label } from "@/ui/label";
import { Textarea } from "@/ui/textarea";

interface ReviewApprovalDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	title: string;
	description?: string;
	onConfirm: (action: "approve" | "reject", notes: string) => Promise<void>;
}

export function ReviewApprovalDialog({ open, onOpenChange, title, description, onConfirm }: ReviewApprovalDialogProps) {
	const [notes, setNotes] = useState("");
	const [isSubmitting, setIsSubmitting] = useState(false);

	const handleAction = async (action: "approve" | "reject") => {
		try {
			setIsSubmitting(true);
			await onConfirm(action, notes.trim());
			setNotes("");
			onOpenChange(false);
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (!next) setNotes("");
				onOpenChange(next);
			}}
		>
			<DialogContent>
				<DialogHeader>
					<DialogTitle>{title}</DialogTitle>
					{description ? <p className="text-sm text-muted-foreground">{description}</p> : null}
				</DialogHeader>
				<div className="space-y-2">
					<Label>Review notes (optional)</Label>
					<Textarea
						value={notes}
						onChange={(e) => setNotes(e.target.value)}
						rows={3}
						placeholder="Add approval or rejection comments..."
					/>
				</div>
				<DialogFooter className="gap-2 sm:gap-0">
					<Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
						Cancel
					</Button>
					<Button
						type="button"
						variant="destructive"
						onClick={() => void handleAction("reject")}
						disabled={isSubmitting}
					>
						Reject
					</Button>
					<Button type="button" onClick={() => void handleAction("approve")} disabled={isSubmitting}>
						{isSubmitting ? "Saving..." : "Approve"}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}

export {
	formatApprovalStatus,
	getApprovalStatusVariant,
} from "@/components/implementation/TaskApprovalStatus";
