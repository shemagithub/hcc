import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icon";
import staffService, { type StaffUser } from "@/api/services/staffService";
import { PROJECT_TEAM_ROLES } from "@/constants/project-team";
import { Button } from "@/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { toast } from "sonner";

export interface TeamMemberAssignment {
	staffId: number;
	projectRole: string;
}

interface AssignProjectTeamMembersDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	excludedStaffIds?: number[];
	assignableRoles?: string[];
	defaultRole?: string;
	onAssign: (members: TeamMemberAssignment[]) => void | Promise<void>;
}

function getStaffRecordId(member: StaffUser) {
	return member.dbId || parseInt(String(member.id || "0"), 10);
}

export default function AssignProjectTeamMembersDialog({
	open,
	onOpenChange,
	excludedStaffIds = [],
	assignableRoles,
	defaultRole = "contributor",
	onAssign,
}: AssignProjectTeamMembersDialogProps) {
	const availableRoles = useMemo(() => {
		const allowed = assignableRoles?.length
			? assignableRoles
			: PROJECT_TEAM_ROLES.filter((role) => role.value !== "project_manager").map((role) => role.value);
		return PROJECT_TEAM_ROLES.filter((role) => allowed.includes(role.value));
	}, [assignableRoles]);

	const resolvedDefaultRole = availableRoles.some((role) => role.value === defaultRole)
		? defaultRole
		: availableRoles[0]?.value || "contributor";

	const [isLoadingStaff, setIsLoadingStaff] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [searchTerm, setSearchTerm] = useState("");
	const [projectRole, setProjectRole] = useState(resolvedDefaultRole);
	const [selectedStaffIds, setSelectedStaffIds] = useState<number[]>([]);
	const [staffMembers, setStaffMembers] = useState<StaffUser[]>([]);

	useEffect(() => {
		if (!open) return;

		setSearchTerm("");
		setSelectedStaffIds([]);
		setProjectRole(resolvedDefaultRole);

		const loadStaff = async () => {
			try {
				setIsLoadingStaff(true);
				const response = await staffService.getStaffList({ limit: 1000, status: "active" });
				const staffList =
					response.success && response.data
						? Array.isArray(response.data)
							? response.data
							: response.data.staff || []
						: [];
				setStaffMembers(staffList);
			} catch (error) {
				console.error("Error loading staff members:", error);
				toast.error("Failed to load staff members");
			} finally {
				setIsLoadingStaff(false);
			}
		};

		loadStaff();
	}, [open, resolvedDefaultRole]);

	const excludedSet = useMemo(() => new Set(excludedStaffIds), [excludedStaffIds]);

	const availableStaff = useMemo(() => {
		const term = searchTerm.trim().toLowerCase();
		return staffMembers.filter((member) => {
			const staffId = getStaffRecordId(member);
			if (!staffId || excludedSet.has(staffId)) return false;
			if (!term) return true;
			const fullName = `${member.firstName} ${member.lastName}`.toLowerCase();
			return (
				fullName.includes(term) ||
				member.email?.toLowerCase().includes(term) ||
				member.position?.toLowerCase().includes(term)
			);
		});
	}, [staffMembers, excludedSet, searchTerm]);

	const toggleStaff = (staffId: number) => {
		setSelectedStaffIds((prev) => (prev.includes(staffId) ? prev.filter((id) => id !== staffId) : [...prev, staffId]));
	};

	const toggleSelectAll = () => {
		const visibleIds = availableStaff.map((member) => getStaffRecordId(member)).filter(Boolean);
		const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedStaffIds.includes(id));
		if (allSelected) {
			setSelectedStaffIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
			return;
		}
		setSelectedStaffIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
	};

	const handleSubmit = async () => {
		if (selectedStaffIds.length === 0) {
			toast.error("Select at least one user to assign");
			return;
		}

		const members = selectedStaffIds.map((staffId) => ({ staffId, projectRole }));

		try {
			setIsSubmitting(true);
			await onAssign(members);
			onOpenChange(false);
		} catch (error: any) {
			console.error("Error assigning team members:", error);
			toast.error(error?.message || "Failed to assign team members");
		} finally {
			setIsSubmitting(false);
		}
	};

	const visibleIds = availableStaff.map((member) => getStaffRecordId(member)).filter(Boolean);
	const allVisibleSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedStaffIds.includes(id));

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-lg">
				<DialogHeader>
					<DialogTitle>Assign Users to Project</DialogTitle>
					<DialogDescription>
						Select one or more staff members to add to this implementation project team.
					</DialogDescription>
				</DialogHeader>

				<div className="space-y-4">
					<div className="space-y-2">
						<Label htmlFor="assign-team-role">Project Role</Label>
						<Select value={projectRole} onValueChange={setProjectRole}>
							<SelectTrigger id="assign-team-role">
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
					</div>

					<div className="space-y-2">
						<div className="flex items-center justify-between gap-2">
							<Label>Staff Members</Label>
							{availableStaff.length > 0 && (
								<Button type="button" variant="ghost" size="sm" onClick={toggleSelectAll}>
									{allVisibleSelected ? "Clear visible" : "Select all visible"}
								</Button>
							)}
						</div>
						<Input
							placeholder="Search by name, email, or position..."
							value={searchTerm}
							onChange={(event) => setSearchTerm(event.target.value)}
						/>
						<div className="max-h-64 overflow-y-auto rounded-md border p-2 space-y-1">
							{isLoadingStaff ? (
								<p className="text-sm text-muted-foreground p-2">Loading staff members...</p>
							) : availableStaff.length === 0 ? (
								<p className="text-sm text-muted-foreground p-2">
									{searchTerm ? "No matching staff found" : "No available staff to assign"}
								</p>
							) : (
								availableStaff.map((member) => {
									const staffId = getStaffRecordId(member);
									const isSelected = selectedStaffIds.includes(staffId);
									return (
										<div
											key={staffId}
											className={`flex items-center gap-3 rounded-md border p-2 cursor-pointer transition-colors ${
												isSelected ? "border-primary bg-primary/10" : "border-transparent hover:bg-muted"
											}`}
											onClick={() => toggleStaff(staffId)}
										>
											<div
												className={`flex h-4 w-4 items-center justify-center rounded border-2 ${
													isSelected ? "border-primary bg-primary" : "border-muted-foreground"
												}`}
											>
												{isSelected && (
													<Icon icon="solar:check-bold-duotone" className="h-3 w-3 text-primary-foreground" />
												)}
											</div>
											<div className="min-w-0 flex-1">
												<p className="truncate text-sm font-medium">
													{member.firstName} {member.lastName}
												</p>
												<p className="truncate text-xs text-muted-foreground">
													{member.email}
													{member.position ? ` • ${member.position}` : ""}
												</p>
											</div>
										</div>
									);
								})
							)}
						</div>
						{selectedStaffIds.length > 0 && (
							<p className="text-xs text-muted-foreground">
								{selectedStaffIds.length} user{selectedStaffIds.length !== 1 ? "s" : ""} selected
							</p>
						)}
					</div>
				</div>

				<DialogFooter>
					<Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
						Cancel
					</Button>
					<Button type="button" onClick={handleSubmit} disabled={isSubmitting || selectedStaffIds.length === 0}>
						{isSubmitting ? (
							<>
								<Icon icon="solar:loading-circle-bold-duotone" className="mr-2 h-4 w-4 animate-spin" />
								Assigning...
							</>
						) : (
							`Assign ${selectedStaffIds.length > 0 ? selectedStaffIds.length : ""} User${selectedStaffIds.length === 1 ? "" : "s"}`
						)}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
