import { useEffect, useState } from "react";
import { Button } from "@/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Textarea } from "@/ui/textarea";
import { toast } from "sonner";
import taskService, { type Task } from "@/api/services/taskService";
import deliverableService, { type Deliverable } from "@/api/services/deliverableService";
import expenseService, { type Expense } from "@/api/services/expenseService";
import { DocumentAttachmentField } from "@/components/document-attachment/attachment-field";

import { IMPLEMENTATION_PHASES } from "@/constants/implementation-phases";

interface EditTaskDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	task: Task | null;
	onSaved: () => void;
}

export function EditTaskDialog({ open, onOpenChange, task, onSaved }: EditTaskDialogProps) {
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [form, setForm] = useState({
		title: "",
		status: "pending",
		priority: "medium",
		dueDate: "",
		progress: 0,
		phaseTag: "none",
	});
	const [attachment, setAttachment] = useState<{ fileData: string | null; fileName: string | null }>({
		fileData: null,
		fileName: null,
	});

	useEffect(() => {
		if (open && task) {
			const existingPhase =
				task.tags?.find((tag) => IMPLEMENTATION_PHASES.some((phase) => phase.value === tag)) || "none";
			setForm({
				title: task.title || "",
				status: task.status || "pending",
				priority: task.priority || "medium",
				dueDate: task.dueDate || "",
				progress: task.progress || 0,
				phaseTag: existingPhase,
			});
			setAttachment({
				fileData: task.attachmentData || null,
				fileName: task.attachmentName || null,
			});
		}
	}, [open, task]);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		const id = task?.dbId || task?.id;
		if (!id) return;
		try {
			setIsSubmitting(true);
			const preservedTags = (task.tags || []).filter(
				(tag) => !IMPLEMENTATION_PHASES.some((phase) => phase.value === tag) && tag !== "implementation-phase",
			);
			const nextTags =
				form.phaseTag !== "none" ? [...preservedTags, form.phaseTag, "implementation-phase"] : preservedTags;

			const response = await taskService.updateTask(id, {
				title: form.title,
				status: form.status,
				priority: form.priority,
				dueDate: form.dueDate,
				progress: form.progress,
				tags: nextTags,
				attachmentData: attachment.fileData,
				attachmentName: attachment.fileName,
				attachmentType: attachment.fileName?.split(".").pop() || null,
				attachmentSize: attachment.fileData ? String(attachment.fileData.length) : null,
			});
			if (!response.success) {
				toast.error("Failed to update task");
				return;
			}
			toast.success("Task updated");
			onSaved();
			onOpenChange(false);
		} catch (error: any) {
			toast.error(error.message || "Failed to update task");
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>Edit Task</DialogTitle>
				</DialogHeader>
				<form onSubmit={handleSubmit} className="space-y-4">
					<div className="space-y-2">
						<Label>Title</Label>
						<Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
					</div>
					<div className="grid grid-cols-2 gap-4">
						<div className="space-y-2">
							<Label>Phase</Label>
							<Select value={form.phaseTag} onValueChange={(v) => setForm({ ...form, phaseTag: v })}>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="none">No phase</SelectItem>
									{IMPLEMENTATION_PHASES.map((phase) => (
										<SelectItem key={phase.value} value={phase.value}>
											{phase.shortLabel}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="space-y-2">
							<Label>Priority</Label>
							<Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{["low", "medium", "high", "urgent"].map((p) => (
										<SelectItem key={p} value={p}>
											{p}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>
					<div className="grid grid-cols-2 gap-4">
						<div className="space-y-2">
							<Label>Status</Label>
							<Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{["pending", "in_progress", "completed", "overdue", "cancelled"].map((s) => (
										<SelectItem key={s} value={s}>
											{s.replace(/_/g, " ")}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="space-y-2">
							<Label>Due Date</Label>
							<Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
						</div>
					</div>
					<div className="space-y-2">
						<Label>Progress (%)</Label>
						<Input
							type="number"
							min={0}
							max={100}
							value={form.progress}
							onChange={(e) => setForm({ ...form, progress: Number(e.target.value) })}
						/>
					</div>
					<DocumentAttachmentField
						label="Task Attachment"
						fileData={attachment.fileData}
						fileName={attachment.fileName}
						viewerId={`task-edit-${task?.id || task?.dbId}`}
						defaultName="task-attachment"
						editable
						onChange={setAttachment}
					/>
					<DialogFooter>
						<Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
							Cancel
						</Button>
						<Button type="submit" disabled={isSubmitting}>
							{isSubmitting ? "Saving..." : "Save"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

interface EditDeliverableDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	deliverable: Deliverable | null;
	onSaved: () => void;
}

export function EditDeliverableDialog({ open, onOpenChange, deliverable, onSaved }: EditDeliverableDialogProps) {
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [form, setForm] = useState({ title: "", type: "", status: "draft", priority: "medium" });
	const [attachment, setAttachment] = useState<{ fileData: string | null; fileName: string | null }>({
		fileData: null,
		fileName: null,
	});

	useEffect(() => {
		if (open && deliverable) {
			setForm({
				title: deliverable.title || "",
				type: deliverable.type || "",
				status: deliverable.status || "draft",
				priority: deliverable.priority || "medium",
			});
			setAttachment({
				fileData: deliverable.fileData || null,
				fileName: deliverable.fileName || null,
			});
		}
	}, [open, deliverable]);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		const id = deliverable?.dbId || deliverable?.id;
		if (!id) return;
		try {
			setIsSubmitting(true);
			const response = await deliverableService.updateDeliverable(id, {
				...form,
				fileData: attachment.fileData,
				fileName: attachment.fileName,
				fileType: attachment.fileName?.split(".").pop() || null,
				fileSize: attachment.fileData ? String(attachment.fileData.length) : null,
			});
			if (!response.success) {
				toast.error("Failed to update deliverable");
				return;
			}
			toast.success("Deliverable updated");
			onSaved();
			onOpenChange(false);
		} catch (error: any) {
			toast.error(error.message || "Failed to update deliverable");
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>Edit Deliverable</DialogTitle>
				</DialogHeader>
				<form onSubmit={handleSubmit} className="space-y-4">
					<div className="space-y-2">
						<Label>Title</Label>
						<Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
					</div>
					<div className="space-y-2">
						<Label>Type</Label>
						<Input value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} required />
					</div>
					<div className="grid grid-cols-2 gap-4">
						<div className="space-y-2">
							<Label>Status</Label>
							<Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{["draft", "pending_review", "under_review", "approved", "rejected", "revision_requested"].map(
										(s) => (
											<SelectItem key={s} value={s}>
												{s.replace(/_/g, " ")}
											</SelectItem>
										),
									)}
								</SelectContent>
							</Select>
						</div>
						<div className="space-y-2">
							<Label>Priority</Label>
							<Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{["low", "medium", "high", "urgent"].map((p) => (
										<SelectItem key={p} value={p}>
											{p}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>
					<DocumentAttachmentField
						label="Deliverable Document"
						fileData={attachment.fileData}
						fileName={attachment.fileName}
						viewerId={`deliverable-edit-${deliverable?.id || deliverable?.dbId}`}
						defaultName="deliverable-document"
						editable
						onChange={setAttachment}
					/>
					<DialogFooter>
						<Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
							Cancel
						</Button>
						<Button type="submit" disabled={isSubmitting}>
							{isSubmitting ? "Saving..." : "Save"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

interface EditExpenseDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	expense: Expense | null;
	onSaved: () => void;
	canViewFullFinance?: boolean;
}

export function EditExpenseDialog({
	open,
	onOpenChange,
	expense,
	onSaved,
	canViewFullFinance = true,
}: EditExpenseDialogProps) {
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [form, setForm] = useState({
		description: "",
		category: "Other" as Expense["category"],
		amount: 0,
		expenseDate: "",
		status: "pending" as Expense["status"],
	});
	const [attachment, setAttachment] = useState<{ fileData: string | null; fileName: string | null }>({
		fileData: null,
		fileName: null,
	});

	useEffect(() => {
		if (open && expense) {
			setForm({
				description: expense.description || "",
				category: expense.category || "Other",
				amount: expense.amount || 0,
				expenseDate: expense.expenseDate || "",
				status: expense.status || "pending",
			});
			setAttachment({
				fileData: expense.receiptData || null,
				fileName: expense.receiptName || null,
			});
		}
	}, [open, expense]);

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		const id = expense?.dbId || expense?.id;
		if (!id) return;
		try {
			setIsSubmitting(true);
			const response = await expenseService.updateExpense(id, {
				...form,
				status: canViewFullFinance ? form.status : "pending",
				receiptData: attachment.fileData,
				receiptName: attachment.fileName,
				receiptType: attachment.fileName?.split(".").pop() || null,
				receiptSize: attachment.fileData ? String(attachment.fileData.length) : null,
			});
			if (!response.success) {
				toast.error("Failed to update expense");
				return;
			}
			toast.success("Expense updated");
			onSaved();
			onOpenChange(false);
		} catch (error: any) {
			toast.error(error.message || "Failed to update expense");
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-h-[90vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>Edit Expense</DialogTitle>
				</DialogHeader>
				<form onSubmit={handleSubmit} className="space-y-4">
					<div className="space-y-2">
						<Label>Description</Label>
						<Textarea
							value={form.description}
							onChange={(e) => setForm({ ...form, description: e.target.value })}
							required
						/>
					</div>
					<div className="grid grid-cols-2 gap-4">
						<div className="space-y-2">
							<Label>Category</Label>
							<Select
								value={form.category}
								onValueChange={(v: Expense["category"]) => setForm({ ...form, category: v })}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{[
										"Personnel",
										"Transport & Fuel",
										"Field Activities",
										"Consultants",
										"Materials",
										"Equipment",
										"Other",
									].map((c) => (
										<SelectItem key={c} value={c}>
											{c}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="space-y-2">
							<Label>Amount</Label>
							<Input
								type="number"
								min={0}
								step="0.01"
								value={form.amount}
								onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
								required
							/>
						</div>
					</div>
					<div className="grid grid-cols-2 gap-4">
						<div className="space-y-2">
							<Label>Date</Label>
							<Input
								type="date"
								value={form.expenseDate}
								onChange={(e) => setForm({ ...form, expenseDate: e.target.value })}
								required
							/>
						</div>
						{canViewFullFinance ? (
							<div className="space-y-2">
								<Label>Status</Label>
								<Select value={form.status} onValueChange={(v: Expense["status"]) => setForm({ ...form, status: v })}>
									<SelectTrigger>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{["draft", "pending", "approved", "rejected"].map((s) => (
											<SelectItem key={s} value={s}>
												{s}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
							</div>
						) : null}
					</div>
					<DocumentAttachmentField
						label="Receipt / Supporting Document"
						fileData={attachment.fileData}
						fileName={attachment.fileName}
						viewerId={`expense-edit-${expense?.id || expense?.dbId}`}
						defaultName="expense-receipt"
						editable
						onChange={setAttachment}
					/>
					<DialogFooter>
						<Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
							Cancel
						</Button>
						<Button type="submit" disabled={isSubmitting}>
							{isSubmitting ? "Saving..." : "Save"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
