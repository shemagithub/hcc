import { useState } from "react";
import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Textarea } from "@/ui/textarea";
import { useConfirm } from "@/components/confirm-dialog";

interface Role {
	id: string;
	name: string;
	description: string;
	permissions: string[];
	userCount: number;
	createdDate: string;
	lastModified: string;
	status: "active" | "inactive";
}

const mockRoles: Role[] = [
	{
		id: "ROLE-001",
		name: "Administrator",
		description: "Full system access with all permissions",
		permissions: [
			"user_management",
			"system_settings",
			"data_export",
			"audit_logs",
			"role_management",
			"project_management",
			"financial_access",
			"report_generation",
		],
		userCount: 2,
		createdDate: "2023-01-01",
		lastModified: "2024-01-15",
		status: "active",
	},
	{
		id: "ROLE-002",
		name: "Project Manager",
		description: "Manage projects and team members",
		permissions: [
			"project_management",
			"team_management",
			"task_assignment",
			"report_generation",
			"client_communication",
		],
		userCount: 5,
		createdDate: "2023-01-15",
		lastModified: "2024-01-10",
		status: "active",
	},
	{
		id: "ROLE-003",
		name: "Team Lead",
		description: "Lead team members and manage tasks",
		permissions: ["team_management", "task_assignment", "project_view", "report_view"],
		userCount: 8,
		createdDate: "2023-02-01",
		lastModified: "2024-01-05",
		status: "active",
	},
	{
		id: "ROLE-004",
		name: "Employee",
		description: "Standard employee access",
		permissions: ["project_view", "task_view", "profile_edit", "time_tracking"],
		userCount: 25,
		createdDate: "2023-01-01",
		lastModified: "2023-12-20",
		status: "active",
	},
	{
		id: "ROLE-005",
		name: "Viewer",
		description: "Read-only access to most features",
		permissions: ["project_view", "report_view", "profile_view"],
		userCount: 3,
		createdDate: "2023-03-01",
		lastModified: "2023-11-15",
		status: "active",
	},
	{
		id: "ROLE-006",
		name: "Guest",
		description: "Limited access for external users",
		permissions: ["project_view"],
		userCount: 0,
		createdDate: "2023-06-01",
		lastModified: "2023-10-01",
		status: "inactive",
	},
];

const permissionLabels = {
	user_management: "User Management",
	system_settings: "System Settings",
	data_export: "Data Export",
	audit_logs: "Audit Logs",
	role_management: "Role Management",
	project_management: "Project Management",
	financial_access: "Financial Access",
	report_generation: "Report Generation",
	team_management: "Team Management",
	task_assignment: "Task Assignment",
	client_communication: "Client Communication",
	project_view: "Project View",
	report_view: "Report View",
	task_view: "Task View",
	profile_edit: "Profile Edit",
	time_tracking: "Time Tracking",
	profile_view: "Profile View",
};

const statusColors = {
	active: "success",
	inactive: "destructive",
} as const;

export default function StaffRolesPage() {
	const { confirm } = useConfirm();
	const [searchTerm, setSearchTerm] = useState("");
	const [statusFilter, setStatusFilter] = useState<string>("all");
	const [selectedRole, setSelectedRole] = useState<Role | null>(null);
	const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
	const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
	const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

	const filteredRoles = mockRoles.filter((role) => {
		const matchesSearch =
			role.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
			role.description.toLowerCase().includes(searchTerm.toLowerCase());
		const matchesStatus = statusFilter === "all" || role.status === statusFilter;
		return matchesSearch && matchesStatus;
	});

	const activeRoles = filteredRoles.filter((role) => role.status === "active").length;
	const totalRoles = filteredRoles.length;

	const handleViewRole = (role: Role) => {
		setSelectedRole(role);
		setIsViewDialogOpen(true);
	};

	const handleEditRole = (role: Role) => {
		setSelectedRole(role);
		setIsEditDialogOpen(true);
	};

	const handleDeleteRole = async (role: Role) => {
		if (!(await confirm(`Are you sure you want to delete the role "${role.name}"?`))) {
			return;
		}
		console.log("Deleting role:", role.id);
	};

	const handleStatusChange = (role: Role, newStatus: string) => {
		console.log(`Updating role ${role.id} status to ${newStatus}`);
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold tracking-tight">Staff Roles</h1>
					<p className="text-muted-foreground">Manage user roles and permissions</p>
				</div>
				<Button onClick={() => setIsCreateDialogOpen(true)}>
					<Icon icon="solar:shield-plus-bold-duotone" className="mr-2 h-4 w-4" />
					Create Role
				</Button>
			</div>

			{/* Stats Cards */}
			<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Roles</CardTitle>
						<Icon icon="solar:shield-user-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{totalRoles}</div>
						<p className="text-xs text-muted-foreground">{activeRoles} active roles</p>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Active Roles</CardTitle>
						<Icon icon="solar:shield-check-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{activeRoles}</div>
						<p className="text-xs text-muted-foreground">Currently in use</p>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Users</CardTitle>
						<Icon icon="solar:users-group-rounded-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{filteredRoles.reduce((sum, role) => sum + role.userCount, 0)}</div>
						<p className="text-xs text-muted-foreground">Across all roles</p>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Permissions</CardTitle>
						<Icon icon="solar:key-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{Object.keys(permissionLabels).length}</div>
						<p className="text-xs text-muted-foreground">Available permissions</p>
					</CardContent>
				</Card>
			</div>

			{/* Roles Table */}
			<Card>
				<CardHeader>
					<CardTitle>Role Management</CardTitle>
					<CardDescription>Manage and configure user roles and their permissions</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="flex items-center space-x-2 mb-4">
						<Input
							placeholder="Search roles..."
							value={searchTerm}
							onChange={(e) => setSearchTerm(e.target.value)}
							className="max-w-sm"
						/>
						<Select value={statusFilter} onValueChange={setStatusFilter}>
							<SelectTrigger className="w-[180px]">
								<SelectValue placeholder="Filter by status" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Status</SelectItem>
								<SelectItem value="active">Active</SelectItem>
								<SelectItem value="inactive">Inactive</SelectItem>
							</SelectContent>
						</Select>
					</div>

					<Table>
						<TableHeader>
							<TableRow>
								<TableHead>Role Name</TableHead>
								<TableHead>Description</TableHead>
								<TableHead>Permissions</TableHead>
								<TableHead>Users</TableHead>
								<TableHead>Status</TableHead>
								<TableHead>Last Modified</TableHead>
								<TableHead>Actions</TableHead>
							</TableRow>
						</TableHeader>
						<TableBody>
							{filteredRoles.map((role) => (
								<TableRow key={role.id}>
									<TableCell>
										<div>
											<div className="font-medium">{role.name}</div>
											<div className="text-sm text-muted-foreground">{role.id}</div>
										</div>
									</TableCell>
									<TableCell className="max-w-xs">
										<div className="truncate">{role.description}</div>
									</TableCell>
									<TableCell>
										<div className="flex flex-wrap gap-1">
											{role.permissions.slice(0, 3).map((permission) => (
												<Badge key={permission} variant="outline" className="text-xs">
													{permissionLabels[permission as keyof typeof permissionLabels]}
												</Badge>
											))}
											{role.permissions.length > 3 && (
												<Badge variant="outline" className="text-xs">
													+{role.permissions.length - 3} more
												</Badge>
											)}
										</div>
									</TableCell>
									<TableCell>
										<div className="text-center">
											<span className="font-medium">{role.userCount}</span>
										</div>
									</TableCell>
									<TableCell>
										<Select value={role.status} onValueChange={(value) => handleStatusChange(role, value)}>
											<SelectTrigger className="w-[120px]">
												<SelectValue />
											</SelectTrigger>
											<SelectContent>
												<SelectItem value="active">Active</SelectItem>
												<SelectItem value="inactive">Inactive</SelectItem>
											</SelectContent>
										</Select>
									</TableCell>
									<TableCell>{role.lastModified}</TableCell>
									<TableCell>
										<div className="flex items-center space-x-2">
											<Button variant="ghost" size="sm" onClick={() => handleViewRole(role)}>
												<Icon icon="solar:eye-bold-duotone" className="h-4 w-4" />
											</Button>
											<Button variant="ghost" size="sm" onClick={() => handleEditRole(role)}>
												<Icon icon="solar:edit-bold-duotone" className="h-4 w-4" />
											</Button>
											<Button
												variant="ghost"
												size="sm"
												onClick={() => handleDeleteRole(role)}
												className="text-destructive hover:text-destructive"
											>
												<Icon icon="solar:trash-bin-trash-bold-duotone" className="h-4 w-4" />
											</Button>
										</div>
									</TableCell>
								</TableRow>
							))}
						</TableBody>
					</Table>
				</CardContent>
			</Card>

			{/* View Role Dialog */}
			<Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
				<DialogContent className="max-w-2xl">
					<DialogHeader>
						<DialogTitle>Role Details</DialogTitle>
						<DialogDescription>
							{selectedRole?.name} - {selectedRole?.id}
						</DialogDescription>
					</DialogHeader>
					{selectedRole && (
						<div className="space-y-6 py-4">
							<div className="grid grid-cols-2 gap-4">
								<div>
									<h4 className="font-medium mb-2">Description</h4>
									<p className="text-sm text-muted-foreground">{selectedRole.description}</p>
								</div>
								<div>
									<h4 className="font-medium mb-2">Status</h4>
									<Badge variant={statusColors[selectedRole.status as keyof typeof statusColors]}>
										{selectedRole.status.charAt(0).toUpperCase() + selectedRole.status.slice(1)}
									</Badge>
								</div>
								<div>
									<h4 className="font-medium mb-2">Users</h4>
									<p className="text-sm text-muted-foreground">{selectedRole.userCount} users assigned</p>
								</div>
								<div>
									<h4 className="font-medium mb-2">Last Modified</h4>
									<p className="text-sm text-muted-foreground">{selectedRole.lastModified}</p>
								</div>
							</div>
							<div>
								<h4 className="font-medium mb-2">Permissions</h4>
								<div className="grid grid-cols-2 gap-2">
									{selectedRole.permissions.map((permission) => (
										<div key={permission} className="flex items-center space-x-2">
											<Icon icon="solar:check-circle-bold-duotone" className="h-4 w-4 text-green-500" />
											<span className="text-sm">{permissionLabels[permission as keyof typeof permissionLabels]}</span>
										</div>
									))}
								</div>
							</div>
						</div>
					)}
				</DialogContent>
			</Dialog>

			{/* Create Role Dialog */}
			<Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
				<DialogContent className="max-w-2xl">
					<DialogHeader>
						<DialogTitle>Create New Role</DialogTitle>
						<DialogDescription>Define a new role with specific permissions</DialogDescription>
					</DialogHeader>
					<div className="space-y-4">
						<div className="space-y-2">
							<Label htmlFor="role-name">Role Name</Label>
							<Input id="role-name" placeholder="Enter role name" />
						</div>
						<div className="space-y-2">
							<Label htmlFor="role-description">Description</Label>
							<Textarea id="role-description" placeholder="Enter role description" rows={3} />
						</div>
						<div className="space-y-2">
							<Label>Permissions</Label>
							<div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto border rounded-md p-4">
								{Object.entries(permissionLabels).map(([key, label]) => (
									<div key={key} className="flex items-center space-x-2">
										<input type="checkbox" id={key} className="rounded" />
										<label htmlFor={key} className="text-sm">
											{label}
										</label>
									</div>
								))}
							</div>
						</div>
						<div className="flex justify-end space-x-2">
							<Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
								Cancel
							</Button>
							<Button onClick={() => setIsCreateDialogOpen(false)}>
								<Icon icon="solar:check-bold-duotone" className="mr-2 h-4 w-4" />
								Create Role
							</Button>
						</div>
					</div>
				</DialogContent>
			</Dialog>

			{/* Edit Role Dialog */}
			<Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
				<DialogContent className="max-w-2xl">
					<DialogHeader>
						<DialogTitle>Edit Role</DialogTitle>
						<DialogDescription>Update the details for {selectedRole?.name}</DialogDescription>
					</DialogHeader>
					{selectedRole && (
						<div className="space-y-4">
							<div className="space-y-2">
								<Label htmlFor="edit-role-name">Role Name</Label>
								<Input id="edit-role-name" defaultValue={selectedRole.name} placeholder="Enter role name" />
							</div>
							<div className="space-y-2">
								<Label htmlFor="edit-role-description">Description</Label>
								<Textarea
									id="edit-role-description"
									defaultValue={selectedRole.description}
									placeholder="Enter role description"
									rows={3}
								/>
							</div>
							<div className="space-y-2">
								<Label>Permissions</Label>
								<div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto border rounded-md p-4">
									{Object.entries(permissionLabels).map(([key, label]) => (
										<div key={key} className="flex items-center space-x-2">
											<input
												type="checkbox"
												id={`edit-${key}`}
												className="rounded"
												defaultChecked={selectedRole.permissions.includes(key)}
											/>
											<label htmlFor={`edit-${key}`} className="text-sm">
												{label}
											</label>
										</div>
									))}
								</div>
							</div>
							<div className="flex justify-end space-x-2">
								<Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
									Cancel
								</Button>
								<Button onClick={() => setIsEditDialogOpen(false)}>
									<Icon icon="solar:check-bold-duotone" className="mr-2 h-4 w-4" />
									Save Changes
								</Button>
							</div>
						</div>
					)}
				</DialogContent>
			</Dialog>
		</div>
	);
}
