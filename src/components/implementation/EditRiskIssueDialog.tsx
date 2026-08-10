import { useEffect, useState } from "react";
import { Button } from "@/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Textarea } from "@/ui/textarea";
import { toast } from "sonner";
import riskService from "@/api/services/riskService";

export interface RiskIssueListItem {
	itemType: "risk" | "issue";
	dbId?: number;
	id?: string;
	title: string;
	description?: string | null;
	priority?: string;
	severity?: string;
	status?: string;
	mitigationStrategy?: string;
	resolution?: string;
}

interface EditRiskIssueDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	item: RiskIssueListItem | null;
	onSaved: () => void;
}

export default function EditRiskIssueDialog({ open, onOpenChange, item, onSaved }: EditRiskIssueDialogProps) {
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [formData, setFormData] = useState({
		title: "",
		description: "",
		priority: "medium",
		status: "identified",
		mitigation: "",
	});

	useEffect(() => {
		if (open && item) {
			setFormData({
				title: item.title || "",
				description: item.description || "",
				priority: item.priority || item.severity || "medium",
				status: item.status || (item.itemType === "risk" ? "identified" : "open"),
				mitigation: item.mitigationStrategy || item.resolution || "",
			});
		}
	}, [open, item]);

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();
		if (!item?.dbId) return;

		try {
			setIsSubmitting(true);
			if (item.itemType === "risk") {
				const response = await riskService.updateRisk(item.dbId, {
					title: formData.title.trim(),
					description: formData.description.trim(),
					priority: formData.priority as any,
					status: formData.status as any,
					mitigationStrategy: formData.mitigation.trim() || null,
				});
				if (!response.success) {
					toast.error(response.message || "Failed to update risk");
					return;
				}
			} else {
				const response = await riskService.updateIssue(item.dbId, {
					title: formData.title.trim(),
					description: formData.description.trim(),
					priority: formData.priority as any,
					severity: formData.priority as any,
					status: formData.status as any,
					resolution: formData.mitigation.trim() || null,
				});
				if (!response.success) {
					toast.error(response.message || "Failed to update issue");
					return;
				}
			}

			toast.success(`${item.itemType === "risk" ? "Risk" : "Issue"} updated successfully`);
			onSaved();
			onOpenChange(false);
		} catch (error: any) {
			toast.error(error.message || "Failed to save changes");
		} finally {
			setIsSubmitting(false);
		}
	};

	const riskStatuses = ["identified", "assessed", "mitigated", "monitored", "closed", "escalated"];
	const issueStatuses = ["open", "in_progress", "resolved", "closed", "escalated"];

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-lg">
				<DialogHeader>
					<DialogTitle>Edit {item?.itemType === "risk" ? "Risk" : "Issue"}</DialogTitle>
				</DialogHeader>
				<form onSubmit={handleSubmit} className="space-y-4">
					<div className="space-y-2">
						<Label htmlFor="edit-ri-title">Title</Label>
						<Input
							id="edit-ri-title"
							value={formData.title}
							onChange={(e) => setFormData({ ...formData, title: e.target.value })}
							required
						/>
					</div>
					<div className="space-y-2">
						<Label htmlFor="edit-ri-description">Description</Label>
						<Textarea
							id="edit-ri-description"
							value={formData.description}
							onChange={(e) => setFormData({ ...formData, description: e.target.value })}
							rows={3}
							required
						/>
					</div>
					<div className="grid gap-4 md:grid-cols-2">
						<div className="space-y-2">
							<Label>Priority</Label>
							<Select
								value={formData.priority}
								onValueChange={(value) => setFormData({ ...formData, priority: value })}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{["low", "medium", "high", "urgent", "critical"].map((value) => (
										<SelectItem key={value} value={value}>
											{value.replace(/\b\w/g, (c) => c.toUpperCase())}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
						<div className="space-y-2">
							<Label>Status</Label>
							<Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{(item?.itemType === "risk" ? riskStatuses : issueStatuses).map((value) => (
										<SelectItem key={value} value={value}>
											{value.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>
					<div className="space-y-2">
						<Label htmlFor="edit-ri-mitigation">
							{item?.itemType === "risk" ? "Mitigation Strategy" : "Resolution"}
						</Label>
						<Textarea
							id="edit-ri-mitigation"
							value={formData.mitigation}
							onChange={(e) => setFormData({ ...formData, mitigation: e.target.value })}
							rows={2}
						/>
					</div>
					<DialogFooter>
						<Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
							Cancel
						</Button>
						<Button type="submit" disabled={isSubmitting}>
							{isSubmitting ? "Saving..." : "Save Changes"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
