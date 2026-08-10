import { useEffect, useState } from "react";
import { Icon } from "@/components/icon";
import type { Task } from "@/api/services/taskService";
import taskService from "@/api/services/taskService";
import { Button } from "@/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Label } from "@/ui/label";
import { Textarea } from "@/ui/textarea";
import { Progress } from "@/ui/progress";
import { toast } from "sonner";
import { getSubmissionSuccessMessage } from "@/constants/task-approval";
import { DocumentAttachmentField } from "@/components/document-attachment/attachment-field";

interface SubmitTaskWorkDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	task: Task | null;
	projectRole?: string | null;
	onSubmitted: () => void;
}

export default function SubmitTaskWorkDialog({
	open,
	onOpenChange,
	task,
	projectRole,
	onSubmitted,
}: SubmitTaskWorkDialogProps) {
	const [progress, setProgress] = useState(100);
	const [notes, setNotes] = useState("");
	const [attachment, setAttachment] = useState<{ fileData: string | null; fileName: string | null }>({
		fileData: null,
		fileName: null,
	});
	const [isSubmitting, setIsSubmitting] = useState(false);

	useEffect(() => {
		if (open && task) {
			setProgress(task.progress && task.progress > 0 ? task.progress : 100);
			setNotes("");
			setAttachment({ fileData: null, fileName: null });
		}
	}, [open, task]);

	const handleSubmit = async () => {
		if (!task) return;
		const taskId = task.dbId || task.id;
		if (!taskId) return;

		try {
			setIsSubmitting(true);
			const response = await taskService.updateTask(taskId, {
				progress,
				approvalNotes: notes.trim() || null,
				submitForApproval: true,
				status: "completed",
				...(attachment.fileData
					? {
							attachmentData: attachment.fileData,
							attachmentName: attachment.fileName,
							attachmentType: attachment.fileName?.split(".").pop() || null,
							attachmentSize: String(attachment.fileData.length),
						}
					: {}),
			});

			if (!response.success) {
				toast.error(response.message || "Failed to submit task for approval");
				return;
			}

			const stage = response.data?.approvalStage;
			toast.success(response.message || getSubmissionSuccessMessage(stage));
			onOpenChange(false);
			onSubmitted();
		} catch (error: any) {
			console.error("Error submitting task work:", error);
			toast.error(error?.message || "Failed to submit task for approval");
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>Submit Task for Approval</DialogTitle>
					<DialogDescription>
						{task
							? `Mark "${task.title}" as complete. Describe what you did — your manager will review before the task is ended.`
							: "Submit completed work for review."}
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-4">
					<div className="space-y-2">
						<Label>Progress</Label>
						<div className="flex items-center gap-3">
							<Progress value={progress} className="flex-1" />
							<span className="w-12 text-sm font-medium">{progress}%</span>
						</div>
						<input
							type="range"
							min={0}
							max={100}
							value={progress}
							onChange={(event) => setProgress(parseInt(event.target.value, 10))}
							className="w-full"
						/>
					</div>

					<div className="space-y-2">
						<Label>Completion notes (optional)</Label>
						<Textarea
							value={notes}
							onChange={(event) => setNotes(event.target.value)}
							rows={4}
							placeholder="Summarize what was done, blockers, or handover notes..."
						/>
					</div>

					<DocumentAttachmentField
						label="Work attachment (optional)"
						fileData={attachment.fileData}
						fileName={attachment.fileName}
						viewerId={task ? `submit-task-${task.dbId || task.id}` : "submit-task"}
						defaultName="task-work-attachment"
						editable
						onChange={setAttachment}
					/>

					<div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
						{projectRole === "team_lead" ? (
							<>
								After submission, the <strong>Project Manager</strong> and then <strong>SuperAdmin</strong> must approve
								before this task is ended.
							</>
						) : projectRole === "project_manager" ? (
							<>
								After submission, <strong>SuperAdmin</strong> must approve before this task is ended.
							</>
						) : (
							<>
								After submission, your <strong>Team Lead</strong> must review what you did before this task is ended.
							</>
						)}
					</div>
				</div>

				<DialogFooter>
					<Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
						Cancel
					</Button>
					<Button type="button" onClick={() => void handleSubmit()} disabled={isSubmitting || progress < 100}>
						{isSubmitting ? (
							<>
								<Icon icon="solar:loading-circle-bold-duotone" className="mr-2 h-4 w-4 animate-spin" />
								Submitting...
							</>
						) : (
							"Submit for Approval"
						)}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
