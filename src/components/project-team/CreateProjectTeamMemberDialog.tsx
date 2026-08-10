import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { toast } from "sonner";
import PhoneInput from "@/components/phone-input";
import projectTeamService from "@/api/services/projectTeamService";
import {
	PROJECT_TEAM_ROLES,
	getRoleCreationHint,
	mapProjectRoleToDefaultPosition,
	getPortalLabelForProjectRole,
} from "@/constants/project-team";
import type { StaffUser } from "@/api/services/staffService";

export interface CreatedProjectTeamMember {
	staffId: number;
	role: string;
	staff?: StaffUser;
	temporaryPassword?: string | null;
	existingUser?: boolean;
}

interface CreateProjectTeamMemberDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	projectId?: number;
	defaultProjectRole?: string;
	defaultDepartmentId?: number | null;
	creatorProjectRole?: string | null;
	isElevatedCreator?: boolean;
	assignableRoles?: string[];
	onCreated: (member: CreatedProjectTeamMember) => void;
}

export default function CreateProjectTeamMemberDialog({
	open,
	onOpenChange,
	projectId,
	defaultProjectRole = "contributor",
	defaultDepartmentId,
	creatorProjectRole = null,
	isElevatedCreator = false,
	assignableRoles,
	onCreated,
}: CreateProjectTeamMemberDialogProps) {
	const availableRoles = useMemo(() => {
		const allowed = assignableRoles?.length ? assignableRoles : PROJECT_TEAM_ROLES.map((role) => role.value);
		return PROJECT_TEAM_ROLES.filter((role) => allowed.includes(role.value));
	}, [assignableRoles]);

	const resolvedDefaultRole = availableRoles.some((role) => role.value === defaultProjectRole)
		? defaultProjectRole
		: availableRoles[0]?.value || "contributor";

	const creationHint = getRoleCreationHint(creatorProjectRole, isElevatedCreator);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [generatedPassword, setGeneratedPassword] = useState<string | null>(null);
	const [createdEmail, setCreatedEmail] = useState<string | null>(null);
	const [loginUrl, setLoginUrl] = useState("https://management.hccafrica.com/auth/login");
	const [formData, setFormData] = useState({
		firstName: "",
		lastName: "",
		email: "",
		phone: "",
		password: "",
		position: "",
		projectRole: defaultProjectRole,
	});
	const portalHint = getPortalLabelForProjectRole(formData.projectRole);

	useEffect(() => {
		if (open) {
			setFormData({
				firstName: "",
				lastName: "",
				email: "",
				phone: "",
				password: "",
				position: "",
				projectRole: resolvedDefaultRole,
			});
			setGeneratedPassword(null);
			setCreatedEmail(null);
		}
	}, [open, resolvedDefaultRole]);

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();

		if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.email.trim()) {
			toast.error("First name, last name, and email are required");
			return;
		}

		if (formData.password && formData.password.length < 8) {
			toast.error("Password must be at least 8 characters long");
			return;
		}

		try {
			setIsSubmitting(true);
			const response = await projectTeamService.createTeamMember({
				firstName: formData.firstName.trim(),
				lastName: formData.lastName.trim(),
				email: formData.email.trim(),
				phone: formData.phone.trim() || undefined,
				password: formData.password.trim() || undefined,
				position: formData.position.trim() || undefined,
				departmentId: defaultDepartmentId || undefined,
				projectId,
				projectRole: formData.projectRole,
				status: "active",
			});

			if (!response.success || !response.data?.staff) {
				toast.error(response.message || "Failed to create project team user");
				return;
			}

			const staffId = response.data.staff.id || response.data.staff.dbId;
			const temporaryPassword = response.data.temporaryPassword || null;
			const existingUser = Boolean(response.data.existingUser);
			setGeneratedPassword(temporaryPassword);
			setCreatedEmail(response.data.staff.email || formData.email.trim());
			if (response.data.loginUrl) {
				setLoginUrl(response.data.loginUrl);
			}

			onCreated({
				staffId,
				role: response.data.projectRole || formData.projectRole,
				staff: response.data.staff,
				temporaryPassword,
				existingUser,
			});

			if (existingUser) {
				toast.success(response.message || "Existing user added to the project team");
				onOpenChange(false);
				return;
			}

			toast.success(
				temporaryPassword
					? "User created. Copy the sign-in details below and share them."
					: "Project team user created successfully",
			);
		} catch (error: any) {
			console.error("Error creating project team user:", error);
			const serverMessage = error?.response?.data?.message || error?.data?.message || error?.message;
			toast.error(serverMessage || "Failed to create project team user");
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="max-w-lg">
				<DialogHeader>
					<DialogTitle>Create Project Team User</DialogTitle>
					<DialogDescription>
						{creationHint} New users receive <strong>{portalHint}</strong> access and are assigned to this project.
					</DialogDescription>
				</DialogHeader>

				<form onSubmit={handleSubmit} className="space-y-4">
					<div className="grid gap-4 md:grid-cols-2">
						<div className="space-y-2">
							<Label htmlFor="team-user-first-name">First Name</Label>
							<Input
								id="team-user-first-name"
								value={formData.firstName}
								onChange={(event) => setFormData({ ...formData, firstName: event.target.value })}
								required
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="team-user-last-name">Last Name</Label>
							<Input
								id="team-user-last-name"
								value={formData.lastName}
								onChange={(event) => setFormData({ ...formData, lastName: event.target.value })}
								required
							/>
						</div>
					</div>

					<div className="space-y-2">
						<Label htmlFor="team-user-email">Email</Label>
						<Input
							id="team-user-email"
							type="email"
							value={formData.email}
							onChange={(event) => setFormData({ ...formData, email: event.target.value })}
							required
						/>
					</div>

					<div className="grid gap-4 md:grid-cols-2">
						<div className="space-y-2">
							<Label htmlFor="team-user-phone">Phone</Label>
							<PhoneInput
								id="team-user-phone"
								value={formData.phone}
								onChange={(phone) => setFormData({ ...formData, phone })}
								placeholder="788 123 456"
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="team-user-position">Position</Label>
							<Input
								id="team-user-position"
								value={formData.position}
								onChange={(event) => setFormData({ ...formData, position: event.target.value })}
								placeholder="Engineer, Consultant..."
							/>
						</div>
					</div>

					<div className="grid gap-4 md:grid-cols-2">
						<div className="space-y-2">
							<Label htmlFor="team-user-role">Project Role</Label>
							<Select
								value={formData.projectRole}
								onValueChange={(value) =>
									setFormData({
										...formData,
										projectRole: value,
										position: formData.position || mapProjectRoleToDefaultPosition(value),
									})
								}
							>
								<SelectTrigger id="team-user-role">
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
							<Label htmlFor="team-user-password">Password</Label>
							<Input
								id="team-user-password"
								type="password"
								value={formData.password}
								onChange={(event) => setFormData({ ...formData, password: event.target.value })}
								placeholder="Leave blank to auto-generate"
							/>
						</div>
					</div>

					{generatedPassword && (
						<div className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 text-sm space-y-2">
							<p className="font-semibold">Sign-in details (share with the user)</p>
							<p>
								<span className="text-muted-foreground">Login URL: </span>
								<a className="underline break-all" href={loginUrl} target="_blank" rel="noreferrer">
									{loginUrl}
								</a>
							</p>
							<p>
								<span className="text-muted-foreground">Email: </span>
								<strong>{createdEmail || formData.email}</strong>
							</p>
							<p>
								<span className="text-muted-foreground">Password: </span>
								<strong className="font-mono">{generatedPassword}</strong>
							</p>
							<p>
								<span className="text-muted-foreground">Portal after login: </span>
								<strong>{getPortalLabelForProjectRole(formData.projectRole)}</strong>
							</p>
							<Button
								type="button"
								variant="outline"
								size="sm"
								onClick={async () => {
									const portal = getPortalLabelForProjectRole(formData.projectRole);
									const text = `Login: ${loginUrl}\nEmail: ${createdEmail || formData.email}\nPassword: ${generatedPassword}\nPortal: ${portal}`;
									try {
										await navigator.clipboard.writeText(text);
										toast.success("Sign-in details copied");
									} catch {
										toast.error("Could not copy automatically — copy the password manually");
									}
								}}
							>
								Copy sign-in details
							</Button>
							<p className="text-xs text-muted-foreground">
								Account is active. After login they go straight to their{" "}
								{getPortalLabelForProjectRole(formData.projectRole)}.
							</p>
						</div>
					)}

					<DialogFooter>
						<Button type="button" variant="modal-cancel" onClick={() => onOpenChange(false)}>
							{generatedPassword ? "Done" : "Cancel"}
						</Button>
						{!generatedPassword && (
							<Button type="submit" variant="modal-confirm" disabled={isSubmitting}>
								{isSubmitting ? (
									<>
										<Icon icon="solar:loading-circle-bold-duotone" className="mr-2 h-4 w-4 animate-spin" />
										Creating...
									</>
								) : (
									"Create User"
								)}
							</Button>
						)}
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
