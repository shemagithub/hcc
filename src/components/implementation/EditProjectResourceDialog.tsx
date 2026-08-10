import { useEffect, useMemo, useState } from "react";
import { Button } from "@/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { toast } from "sonner";
import PhoneInput from "@/components/phone-input";
import projectTeamService, { type ProjectTeamResourceMember } from "@/api/services/projectTeamService";
import { PROJECT_TEAM_ROLES, formatProjectRole, getPortalLabelForProjectRole } from "@/constants/project-team";

interface EditProjectResourceDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	member: ProjectTeamResourceMember | null;
	projectId?: number | null;
	assignableRoles: string[];
	onSaved: () => void;
}

export default function EditProjectResourceDialog({
	open,
	onOpenChange,
	member,
	projectId,
	assignableRoles,
	onSaved,
}: EditProjectResourceDialogProps) {
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [formData, setFormData] = useState({
		firstName: "",
		lastName: "",
		email: "",
		phone: "",
		position: "",
		projectRole: "contributor",
		assignmentStatus: "active",
	});

	const availableRoles = useMemo(() => {
		const allowed = new Set([...(assignableRoles || []), member?.projectRole || ""].filter(Boolean));
		return PROJECT_TEAM_ROLES.filter((role) => allowed.has(role.value));
	}, [assignableRoles, member?.projectRole]);

	useEffect(() => {
		if (open && member) {
			setFormData({
				firstName: member.firstName || "",
				lastName: member.lastName || "",
				email: member.email || "",
				phone: member.phone || "",
				position: member.position || "",
				projectRole: member.projectRole || "contributor",
				assignmentStatus:
					member.assignmentStatus && member.assignmentStatus !== "legacy" ? member.assignmentStatus : "active",
			});
		}
	}, [open, member]);

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();

		const staffId = member?.id || member?.dbId;
		if (!projectId) {
			toast.error("Project is required to edit this team member");
			return;
		}
		if (!staffId) {
			toast.error("This team member cannot be edited");
			return;
		}
		if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.email.trim()) {
			toast.error("First name, last name, and email are required");
			return;
		}

		try {
			setIsSubmitting(true);
			const response = await projectTeamService.updateResourceMember(projectId, {
				staffId,
				assignmentId: member?.assignmentId || undefined,
				firstName: formData.firstName.trim(),
				lastName: formData.lastName.trim(),
				email: formData.email.trim(),
				phone: formData.phone.trim() || undefined,
				position: formData.position.trim() || undefined,
				projectRole: formData.projectRole,
				assignmentStatus: formData.assignmentStatus,
			});

			if (!response.success) {
				toast.error(response.message || "Failed to update team member");
				return;
			}

			toast.success(`Updated. Portal: ${getPortalLabelForProjectRole(formData.projectRole)}`);
			onSaved();
			onOpenChange(false);
		} catch (error: any) {
			toast.error(error.message || "Failed to update team member");
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-lg">
				<DialogHeader>
					<DialogTitle>Edit Project Team Member</DialogTitle>
					<DialogDescription>
						Update contact details and project role. Their portal access updates with the role.
					</DialogDescription>
				</DialogHeader>
				<form onSubmit={handleSubmit} className="space-y-4">
					<div className="grid gap-4 md:grid-cols-2">
						<div className="space-y-2">
							<Label htmlFor="edit-resource-first-name">First Name</Label>
							<Input
								id="edit-resource-first-name"
								value={formData.firstName}
								onChange={(event) => setFormData({ ...formData, firstName: event.target.value })}
								required
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="edit-resource-last-name">Last Name</Label>
							<Input
								id="edit-resource-last-name"
								value={formData.lastName}
								onChange={(event) => setFormData({ ...formData, lastName: event.target.value })}
								required
							/>
						</div>
					</div>

					<div className="space-y-2">
						<Label htmlFor="edit-resource-email">Email</Label>
						<Input
							id="edit-resource-email"
							type="email"
							value={formData.email}
							onChange={(event) => setFormData({ ...formData, email: event.target.value })}
							required
						/>
					</div>

					<div className="space-y-2">
						<Label htmlFor="edit-resource-phone">Phone</Label>
						<PhoneInput
							id="edit-resource-phone"
							value={formData.phone}
							onChange={(phone) => setFormData({ ...formData, phone })}
							placeholder="788 123 456"
						/>
					</div>

					<div className="space-y-2">
						<Label htmlFor="edit-resource-position">Position</Label>
						<Input
							id="edit-resource-position"
							value={formData.position}
							onChange={(event) => setFormData({ ...formData, position: event.target.value })}
							placeholder="Engineer, Consultant..."
						/>
					</div>

					<div className="grid gap-4 md:grid-cols-2">
						<div className="space-y-2">
							<Label>Project Role</Label>
							<Select
								value={formData.projectRole}
								onValueChange={(value) => setFormData({ ...formData, projectRole: value })}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									{availableRoles.map((role) => (
										<SelectItem key={role.value} value={role.value}>
											{role.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
							<p className="text-xs text-muted-foreground">
								Portal: {getPortalLabelForProjectRole(formData.projectRole)}
							</p>
						</div>
						<div className="space-y-2">
							<Label>Assignment Status</Label>
							<Select
								value={formData.assignmentStatus}
								onValueChange={(value) => setFormData({ ...formData, assignmentStatus: value })}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="active">Active</SelectItem>
									<SelectItem value="pending">Pending</SelectItem>
									<SelectItem value="completed">Completed</SelectItem>
									<SelectItem value="cancelled">Cancelled</SelectItem>
								</SelectContent>
							</Select>
							{member?.assignmentStatus === "legacy" && (
								<p className="text-xs text-muted-foreground">
									Legacy member — saving creates a proper project assignment.
								</p>
							)}
						</div>
					</div>

					{member?.email && (
						<p className="text-xs text-muted-foreground">Current role: {formatProjectRole(member.projectRole)}</p>
					)}

					<DialogFooter>
						<Button type="button" variant="modal-cancel" onClick={() => onOpenChange(false)}>
							Cancel
						</Button>
						<Button type="submit" variant="modal-confirm" disabled={isSubmitting || !projectId}>
							{isSubmitting ? "Saving..." : "Save Changes"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
