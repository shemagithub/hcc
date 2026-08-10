import { useEffect, useState } from "react";
import { Button } from "@/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Textarea } from "@/ui/textarea";
import { toast } from "sonner";
import milestoneService, {
	type CreateMilestoneRequest,
	type Milestone,
	type UpdateMilestoneRequest,
} from "@/api/services/milestoneService";
import {
	getPhaseByValue,
	IMPLEMENTATION_PHASES,
	MILESTONE_STATUS_OPTIONS,
	type ImplementationPhase,
} from "@/constants/implementation-phases";

interface EditMilestoneDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	milestone: Milestone | null;
	projectId: number;
	phasePreset?: ImplementationPhase | null;
	defaultTargetDate?: string;
	onSaved: () => void;
}

function toDateInputValue(value?: string | null) {
	if (!value) return "";
	try {
		return new Date(value).toISOString().split("T")[0];
	} catch {
		return value;
	}
}

export default function EditMilestoneDialog({
	open,
	onOpenChange,
	milestone,
	projectId,
	phasePreset,
	defaultTargetDate,
	onSaved,
}: EditMilestoneDialogProps) {
	const isCreate = !milestone?.id;
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [formData, setFormData] = useState({
		name: "",
		description: "",
		phase: "",
		targetDate: "",
		actualDate: "",
		status: "pending" as Milestone["status"],
		progress: 0,
		notes: "",
	});

	useEffect(() => {
		if (!open) return;

		const preset = phasePreset || (milestone?.phase ? getPhaseByValue(milestone.phase) : null);

		if (milestone) {
			setFormData({
				name: milestone.name || preset?.shortLabel || "",
				description: milestone.description || "",
				phase: milestone.phase || preset?.value || "",
				targetDate: toDateInputValue(milestone.targetDate),
				actualDate: toDateInputValue(milestone.actualDate),
				status: milestone.status || "pending",
				progress: milestone.progress ?? 0,
				notes: milestone.notes || "",
			});
			return;
		}

		setFormData({
			name: preset?.shortLabel || "",
			description: preset?.defaultDescription || "",
			phase: preset?.value || "",
			targetDate: defaultTargetDate || new Date().toISOString().split("T")[0],
			actualDate: "",
			status: preset?.value === "execution" ? "in_progress" : "pending",
			progress: preset?.value === "execution" ? 10 : 0,
			notes: "",
		});
	}, [open, milestone, phasePreset, defaultTargetDate]);

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();

		if (!formData.name.trim() || !formData.targetDate) {
			toast.error("Name and target date are required");
			return;
		}

		const progress = Math.min(100, Math.max(0, Number(formData.progress) || 0));

		try {
			setIsSubmitting(true);

			if (isCreate) {
				const payload: CreateMilestoneRequest = {
					projectId,
					name: formData.name.trim(),
					description: formData.description.trim() || null,
					phase: formData.phase || null,
					targetDate: formData.targetDate,
					actualDate: formData.actualDate || null,
					status: formData.status,
					progress,
					notes: formData.notes.trim() || null,
				};
				const response = await milestoneService.createMilestone(payload);
				if (!response.success) {
					toast.error(response.message || "Failed to create phase milestone");
					return;
				}
				toast.success("Phase milestone created successfully");
			} else {
				const payload: UpdateMilestoneRequest = {
					name: formData.name.trim(),
					description: formData.description.trim() || null,
					phase: formData.phase || null,
					targetDate: formData.targetDate,
					actualDate: formData.actualDate || null,
					status: formData.status,
					progress,
					notes: formData.notes.trim() || null,
				};
				const response = await milestoneService.updateMilestone(milestone!.id!, payload);
				if (!response.success) {
					toast.error(response.message || "Failed to update phase milestone");
					return;
				}
				toast.success("Phase milestone updated successfully");
			}

			onSaved();
			onOpenChange(false);
		} catch (error: any) {
			toast.error(error.message || "Failed to save phase milestone");
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
				<DialogHeader>
					<DialogTitle>{isCreate ? "Create Phase Milestone" : "Edit Phase Milestone"}</DialogTitle>
				</DialogHeader>
				<form onSubmit={handleSubmit} className="space-y-4">
					<div className="space-y-2">
						<Label htmlFor="milestone-name">Phase name</Label>
						<Input
							id="milestone-name"
							value={formData.name}
							onChange={(e) => setFormData({ ...formData, name: e.target.value })}
							required
						/>
					</div>

					<div className="space-y-2">
						<Label htmlFor="milestone-phase">Phase</Label>
						<Select
							value={formData.phase}
							onValueChange={(value) => {
								const phase = getPhaseByValue(value);
								setFormData((current) => ({
									...current,
									phase: value,
									name: current.name || phase?.shortLabel || "",
									description: current.description || phase?.defaultDescription || "",
								}));
							}}
							disabled={!isCreate && Boolean(milestone?.phase)}
						>
							<SelectTrigger id="milestone-phase">
								<SelectValue placeholder="Select phase" />
							</SelectTrigger>
							<SelectContent>
								{IMPLEMENTATION_PHASES.map((phase) => (
									<SelectItem key={phase.value} value={phase.value}>
										{phase.label}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>

					<div className="space-y-2">
						<Label htmlFor="milestone-description">Description</Label>
						<Textarea
							id="milestone-description"
							value={formData.description}
							onChange={(e) => setFormData({ ...formData, description: e.target.value })}
							rows={3}
						/>
					</div>

					<div className="grid grid-cols-2 gap-4">
						<div className="space-y-2">
							<Label htmlFor="milestone-target-date">Target date</Label>
							<Input
								id="milestone-target-date"
								type="date"
								value={formData.targetDate}
								onChange={(e) => setFormData({ ...formData, targetDate: e.target.value })}
								required
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="milestone-actual-date">Actual date</Label>
							<Input
								id="milestone-actual-date"
								type="date"
								value={formData.actualDate}
								onChange={(e) => setFormData({ ...formData, actualDate: e.target.value })}
							/>
						</div>
					</div>

					<div className="grid grid-cols-2 gap-4">
						<div className="space-y-2">
							<Label htmlFor="milestone-status">Status</Label>
							<Select
								value={formData.status}
								onValueChange={(value) => setFormData({ ...formData, status: value as Milestone["status"] })}
							>
								<SelectTrigger id="milestone-status">
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{MILESTONE_STATUS_OPTIONS.map((option) => (
										<SelectItem key={option.value} value={option.value}>
											{option.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="space-y-2">
							<Label htmlFor="milestone-progress">Progress (%)</Label>
							<Input
								id="milestone-progress"
								type="number"
								min={0}
								max={100}
								value={formData.progress}
								onChange={(e) => setFormData({ ...formData, progress: Number(e.target.value) || 0 })}
							/>
						</div>
					</div>

					<div className="space-y-2">
						<Label htmlFor="milestone-notes">Notes</Label>
						<Textarea
							id="milestone-notes"
							value={formData.notes}
							onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
							rows={2}
							placeholder="Internal notes, blockers, or handover details"
						/>
					</div>

					<DialogFooter>
						<Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
							Cancel
						</Button>
						<Button type="submit" disabled={isSubmitting}>
							{isSubmitting ? "Saving..." : isCreate ? "Create" : "Save changes"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
