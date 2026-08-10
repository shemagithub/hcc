import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Text, Title } from "@/ui/typography";
import { Avatar, AvatarFallback, AvatarImage } from "@/ui/avatar";
import { Textarea } from "@/ui/textarea";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import roleService, { type Role, type CreateRoleRequest } from "@/api/services/roleService";
import staffService, { type StaffUser } from "@/api/services/staffService";
import userPermissionService, {
	type UserPermission,
	type SetPermissionRequest,
} from "@/api/services/userPermissionService";
import { useConfirm } from "@/components/confirm-dialog";
import { PORTAL_OPTIONS, getPortalLabel } from "@/constants/role-permissions";

// Comprehensive permission categories covering all website pages
const permissionCategories = [
	{
		name: "dashboard",
		label: "Dashboard",
		description: "Access to main dashboard and analytics",
		permissions: ["view", "edit", "export"],
	},
	{
		name: "projects",
		label: "Projects",
		description: "Project management and opportunities",
		permissions: ["view", "create", "edit", "delete", "assign", "approve"],
		subPages: [
			{ name: "dashboard", label: "Project Dashboard" },
			{ name: "opportunities", label: "Opportunities" },
			{ name: "eoi", label: "Expression of Interest" },
			{ name: "implementation", label: "Implementation" },
			{ name: "fund_requests", label: "Fund Requests" },
			{ name: "timelines", label: "Timelines" },
			{ name: "tasks", label: "Tasks" },
			{ name: "documents", label: "Documents" },
		],
	},
	{
		name: "teams",
		label: "Team Management",
		description: "Staff, departments, roles, and team members",
		permissions: ["view", "create", "edit", "delete", "manage", "assign"],
		subPages: [
			{ name: "members", label: "Team Members" },
			{ name: "staff_users", label: "Staff Users" },
			{ name: "clients", label: "Clients" },
			{ name: "drivers", label: "Drivers" },
			{ name: "departments", label: "Departments" },
			{ name: "roles", label: "Roles" },
		],
	},
	{
		name: "transport",
		label: "Transport & Logistics",
		description: "Vehicles, trips, fuel, and maintenance",
		permissions: ["view", "create", "edit", "delete", "track", "approve"],
		subPages: [
			{ name: "vehicles", label: "Vehicles" },
			{ name: "trips", label: "Trips" },
			{ name: "fuel", label: "Fuel Management" },
			{ name: "maintenance", label: "Maintenance" },
		],
	},
	{
		name: "finance",
		label: "Financial Management",
		description: "Budget, expenses, invoices, and financial reports",
		permissions: ["view", "create", "edit", "delete", "approve", "export"],
		subPages: [
			{ name: "budget", label: "Budget" },
			{ name: "expenses", label: "Expenses" },
			{ name: "invoices", label: "Invoices" },
			{ name: "profit_loss", label: "Profit & Loss" },
		],
	},
	{
		name: "reports",
		label: "Reports & Analytics",
		description: "Progress reports, financial reports, and exports",
		permissions: ["view", "create", "export", "schedule", "share"],
		subPages: [
			{ name: "progress", label: "Progress Reports" },
			{ name: "fuel_transport", label: "Fuel & Transport" },
			{ name: "financial", label: "Financial Reports" },
			{ name: "export", label: "Export Data" },
		],
	},
	{
		name: "collaboration",
		label: "Collaboration & Communication",
		description: "Messaging, chat, and client communication",
		permissions: ["view", "send", "manage", "delete"],
		subPages: [
			{ name: "messages", label: "Messages" },
			{ name: "messenger", label: "Messenger" },
			{ name: "client_communication", label: "Client Communication" },
		],
	},
	{
		name: "leave",
		label: "Leave Management",
		description: "Employee leave requests, approvals, and team leave management",
		permissions: ["view", "create", "edit", "delete", "approve", "manage"],
		subPages: [
			{ name: "my_leave", label: "My Leave Requests" },
			{ name: "team_leave", label: "Team Leave Management" },
		],
	},
	{
		name: "settings",
		label: "System Settings",
		description: "System configuration and permissions",
		permissions: ["view", "edit", "manage", "delete"],
		subPages: [
			{ name: "system", label: "System Settings" },
			{ name: "permissions", label: "Permissions" },
			{ name: "integrations", label: "Integrations" },
		],
	},
	{
		name: "support",
		label: "Support & Help",
		description: "Help center and contact support",
		permissions: ["view", "create", "manage"],
		subPages: [
			{ name: "help", label: "Help Center" },
			{ name: "contact", label: "Contact Support" },
		],
	},
];

export default function UserRolesPermissions() {
	const { confirm } = useConfirm();
	const [activeTab, setActiveTab] = useState("roles");
	const [searchTerm, setSearchTerm] = useState("");
	const [statusFilter, setStatusFilter] = useState<string>("all");
	const [showCreateRole, setShowCreateRole] = useState(false);
	const [showEditRole, setShowEditRole] = useState<number | null>(null);
	const [showUserDetails, setShowUserDetails] = useState<string | null>(null);
	const [showBulkAssignDialog, setShowBulkAssignDialog] = useState(false);
	const [showUserPermissionsDialog, setShowUserPermissionsDialog] = useState<number | null>(null);

	// API state
	const [roles, setRoles] = useState<Role[]>([]);
	const [staffUsers, setStaffUsers] = useState<StaffUser[]>([]);
	const [isLoadingRoles, setIsLoadingRoles] = useState(true);
	const [isLoadingStaff, setIsLoadingStaff] = useState(true);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [isDeleting, setIsDeleting] = useState(false);
	const [isUpdatingUserRole, setIsUpdatingUserRole] = useState(false);
	const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0 });

	// User permissions state
	const [userPermissions, setUserPermissions] = useState<UserPermission[]>([]);
	const [isLoadingPermissions, setIsLoadingPermissions] = useState(false);
	const [selectedUserPermissions, setSelectedUserPermissions] = useState<Record<string, "allow" | "deny" | "inherit">>(
		{},
	);
	const [permissionStats, setPermissionStats] = useState({
		total: 0,
		usersWithPermissions: 0,
		allowed: 0,
		denied: 0,
		inherited: 0,
	});

	// Form state
	const [roleForm, setRoleForm] = useState<CreateRoleRequest>({
		name: "",
		description: "",
		permissions: [],
		controlPanel: "",
		status: "active",
		notes: "",
	});
	const [selectedPermissions, setSelectedPermissions] = useState<Record<string, string[]>>({});

	// User selection state
	const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
	const [bulkAssignRole, setBulkAssignRole] = useState<string>("");

	// Load roles from API
	const loadRoles = async () => {
		try {
			setIsLoadingRoles(true);
			const response = await roleService.getRoles({
				search: searchTerm || undefined,
				status: statusFilter !== "all" ? statusFilter : undefined,
				limit: 100,
			});

			if (response.success && response.data) {
				setRoles(response.data);
				if (response.stats) {
					setStats({
						total: response.stats.total || 0,
						active: response.stats.active || 0,
						inactive: response.stats.inactive || 0,
					});
				}
			}
		} catch (error: any) {
			console.error("Error loading roles:", error);
			toast.error(error.message || "Failed to load roles");
		} finally {
			setIsLoadingRoles(false);
		}
	};

	// Load staff users from API
	const loadStaffUsers = async () => {
		try {
			setIsLoadingStaff(true);
			const response = await staffService.getStaffList({ limit: 100 });

			if (response && typeof response === "object") {
				if ("success" in response && (response as any).success) {
					const backendResponse = response as any;
					const staffData = backendResponse.data;
					if (Array.isArray(staffData)) {
						setStaffUsers(staffData);
					}
				} else if (Array.isArray(response)) {
					setStaffUsers(response);
				}
			}
		} catch (error: any) {
			console.error("Error loading staff users:", error);
			toast.error(error.message || "Failed to load staff users");
		} finally {
			setIsLoadingStaff(false);
		}
	};

	useEffect(() => {
		loadRoles();
	}, [searchTerm, statusFilter]);

	useEffect(() => {
		if (activeTab === "users") {
			loadStaffUsers();
		} else if (activeTab === "user-permissions") {
			loadPermissionStats();
		}
	}, [activeTab]);

	const loadPermissionStats = async () => {
		try {
			const response = await userPermissionService.getPermissionStats();
			if (response.success) {
				setPermissionStats(response.data);
			}
		} catch (error: any) {
			console.error("Error loading permission stats:", error);
		}
	};

	const loadUserPermissions = async (staffId: number) => {
		try {
			setIsLoadingPermissions(true);
			const response = await userPermissionService.getStaffPermissions(staffId);
			if (response.success && response.data) {
				setUserPermissions(response.data);
				// Convert to selected permissions format
				const perms: Record<string, "allow" | "deny" | "inherit"> = {};
				response.data.forEach((perm: UserPermission) => {
					perms[perm.permissionKey] = perm.permissionValue;
				});
				setSelectedUserPermissions(perms);
			}
		} catch (error: any) {
			console.error("Error loading user permissions:", error);
			toast.error(error.message || "Failed to load user permissions");
		} finally {
			setIsLoadingPermissions(false);
		}
	};

	const handleOpenUserPermissions = async (userId: number) => {
		setShowUserPermissionsDialog(userId);
		await loadUserPermissions(userId);
	};

	const handleSaveUserPermissions = async () => {
		if (!showUserPermissionsDialog) return;

		try {
			setIsSubmitting(true);
			const permissions: SetPermissionRequest[] = [];

			// Generate permissions for all categories
			permissionCategories.forEach((category) => {
				category.permissions.forEach((perm) => {
					const key = `${category.name.toLowerCase()}_${perm}`;
					const value = selectedUserPermissions[key] || "inherit";
					if (value !== "inherit") {
						permissions.push({
							permissionKey: key,
							permissionValue: value,
						});
					}
				});
			});

			await userPermissionService.setStaffPermissions(showUserPermissionsDialog, { permissions });
			toast.success("User permissions updated successfully");
			setShowUserPermissionsDialog(null);
			setSelectedUserPermissions({});
			loadPermissionStats();
		} catch (error: any) {
			console.error("Error saving user permissions:", error);
			toast.error(error.message || "Failed to save user permissions");
		} finally {
			setIsSubmitting(false);
		}
	};

	const toggleUserPermission = (category: string, permission: string, value: "allow" | "deny" | "inherit") => {
		const key = `${category}_${permission}`;
		setSelectedUserPermissions((prev) => ({
			...prev,
			[key]: value,
		}));
	};

	// Filter users
	const filteredUsers = staffUsers.filter((user) => {
		const matchesSearch =
			`${user.firstName} ${user.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
			user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
			user.role.toLowerCase().includes(searchTerm.toLowerCase());

		const matchesStatus = statusFilter === "all" || user.status === statusFilter;

		return matchesSearch && matchesStatus;
	});

	const getStatusColor = (status: string) => {
		switch (status.toLowerCase()) {
			case "active":
				return "bg-green-100 text-green-800";
			case "inactive":
				return "bg-red-100 text-red-800";
			case "pending":
				return "bg-yellow-100 text-yellow-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getRoleColor = (role: string) => {
		const roleLower = role.toLowerCase();
		if (roleLower.includes("admin")) return "bg-purple-100 text-purple-800";
		if (roleLower.includes("manager")) return "bg-blue-100 text-blue-800";
		if (roleLower.includes("member") || roleLower.includes("employee")) return "bg-green-100 text-green-800";
		if (roleLower.includes("driver")) return "bg-orange-100 text-orange-800";
		return "bg-gray-100 text-gray-800";
	};

	const handleCreateRole = async () => {
		if (!roleForm.name || !roleForm.description) {
			toast.error("Name and description are required");
			return;
		}

		try {
			setIsSubmitting(true);
			// Convert selected permissions to array format
			const permissions: string[] = [];
			Object.entries(selectedPermissions).forEach(([category, perms]) => {
				perms.forEach((perm) => {
					permissions.push(`${category}_${perm}`);
				});
			});

			const response = await roleService.createRole({
				...roleForm,
				permissions,
			});

			if (response.success) {
				toast.success(response.message || "Role created successfully");
				setShowCreateRole(false);
				setRoleForm({ name: "", description: "", permissions: [], controlPanel: "", status: "active", notes: "" });
				setSelectedPermissions({});
				loadRoles();
			} else {
				toast.error(response.message || "Failed to create role");
			}
		} catch (error: any) {
			console.error("Error creating role:", error);
			toast.error(error.message || "Failed to create role");
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleEditRole = async (roleId: number) => {
		try {
			const response = await roleService.getRoleById(roleId);
			if (response.success && response.data) {
				const role = response.data;
				setRoleForm({
					name: role.name,
					description: role.description,
					permissions: role.permissions || [],
					controlPanel: role.controlPanel || "",
					status: role.status,
					notes: role.notes || "",
				});

				// Parse permissions back to category format
				const parsedPerms: Record<string, string[]> = {};
				(role.permissions || []).forEach((perm: string) => {
					const [category, action] = perm.split("_");
					if (category && action) {
						if (!parsedPerms[category]) {
							parsedPerms[category] = [];
						}
						parsedPerms[category].push(action);
					}
				});
				setSelectedPermissions(parsedPerms);
				setShowEditRole(roleId);
			}
		} catch (error: any) {
			console.error("Error loading role:", error);
			toast.error(error.message || "Failed to load role");
		}
	};

	const handleUpdateRole = async () => {
		if (!roleForm.name || !roleForm.description || !showEditRole) {
			toast.error("Name and description are required");
			return;
		}

		try {
			setIsSubmitting(true);
			// Convert selected permissions to array format
			const permissions: string[] = [];
			Object.entries(selectedPermissions).forEach(([category, perms]) => {
				perms.forEach((perm) => {
					permissions.push(`${category}_${perm}`);
				});
			});

			const response = await roleService.updateRole(showEditRole, {
				...roleForm,
				permissions,
			});

			if (response.success) {
				toast.success(response.message || "Role updated successfully");
				setShowEditRole(null);
				setRoleForm({ name: "", description: "", permissions: [], controlPanel: "", status: "active", notes: "" });
				setSelectedPermissions({});
				loadRoles();
			} else {
				toast.error(response.message || "Failed to update role");
			}
		} catch (error: any) {
			console.error("Error updating role:", error);
			toast.error(error.message || "Failed to update role");
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleDeleteRole = async (roleId: number, roleName: string, role?: Role) => {
		if (role?.isSystem) {
			toast.error("System roles cannot be deleted. Deactivate the role instead.");
			return;
		}
		if ((role?.userCount || 0) > 0) {
			toast.error(
				`Cannot delete "${roleName}" while ${role?.userCount} staff member(s) are assigned. Reassign users first.`,
			);
			return;
		}

		if (!(await confirm(`Are you sure you want to delete the role "${roleName}"? This action cannot be undone.`))) {
			return;
		}

		try {
			setIsDeleting(true);
			const response = await roleService.deleteRole(roleId);
			if (response.success) {
				toast.success(response.message || "Role deleted successfully");
				loadRoles();
			} else {
				toast.error(response.message || "Failed to delete role");
			}
		} catch (error: any) {
			console.error("Error deleting role:", error);
			toast.error(error.message || "Failed to delete role");
		} finally {
			setIsDeleting(false);
		}
	};

	const togglePermission = (category: string, permission: string) => {
		setSelectedPermissions((prev) => {
			const categoryPerms = prev[category] || [];
			const isSelected = categoryPerms.includes(permission);
			return {
				...prev,
				[category]: isSelected ? categoryPerms.filter((p) => p !== permission) : [...categoryPerms, permission],
			};
		});
	};

	// User selection handlers
	const toggleUserSelection = (userId: number) => {
		setSelectedUserIds((prev) => (prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]));
	};

	const toggleSelectAllUsers = () => {
		if (selectedUserIds.length === filteredUsers.length) {
			setSelectedUserIds([]);
		} else {
			setSelectedUserIds(filteredUsers.map((user) => user.id));
		}
	};

	// Assign role to single user
	const handleAssignRoleToUser = async (userId: number, newRole: string) => {
		try {
			setIsUpdatingUserRole(true);
			const roleRecord = roles.find((r) => r.name === newRole);
			const updatePayload: { role: any; controlPanel?: string } = { role: newRole as any };
			if (roleRecord?.controlPanel) {
				updatePayload.controlPanel = roleRecord.controlPanel;
			}
			const response = await staffService.updateStaff(userId, updatePayload);
			if (response?.success !== false) {
				toast.success(response?.message || "Role assigned successfully");
				loadStaffUsers();
				loadRoles(); // Reload roles to update user counts
			} else {
				toast.error(response?.message || "Failed to assign role");
			}
		} catch (error: any) {
			console.error("Error assigning role:", error);
			toast.error(error?.message || "Failed to assign role");
		} finally {
			setIsUpdatingUserRole(false);
		}
	};

	// Bulk assign role to selected users
	const handleBulkAssignRole = async () => {
		if (!bulkAssignRole) {
			toast.error("Please select a role to assign");
			return;
		}

		if (selectedUserIds.length === 0) {
			toast.error("Please select at least one user");
			return;
		}

		try {
			setIsUpdatingUserRole(true);
			const updatePromises = selectedUserIds.map((userId) => {
				const roleRecord = roles.find((r) => r.name === bulkAssignRole);
				const payload: { role: any; controlPanel?: string } = { role: bulkAssignRole as any };
				if (roleRecord?.controlPanel) payload.controlPanel = roleRecord.controlPanel;
				return staffService.updateStaff(userId, payload);
			});

			const results = await Promise.allSettled(updatePromises);
			const successful = results.filter((r) => r.status === "fulfilled").length;
			const failed = results.filter((r) => r.status === "rejected").length;

			if (successful > 0) {
				toast.success(`Successfully assigned role to ${successful} user${successful !== 1 ? "s" : ""}`);
			}
			if (failed > 0) {
				toast.error(`Failed to assign role to ${failed} user${failed !== 1 ? "s" : ""}`);
			}

			setSelectedUserIds([]);
			setBulkAssignRole("");
			setShowBulkAssignDialog(false);
			loadStaffUsers();
			loadRoles(); // Reload roles to update user counts
		} catch (error: any) {
			console.error("Error bulk assigning roles:", error);
			toast.error(error?.message || "Failed to assign roles");
		} finally {
			setIsUpdatingUserRole(false);
		}
	};

	const formatDate = (dateString: string) => {
		if (!dateString) return "N/A";
		try {
			return new Date(dateString).toLocaleDateString("en-US", {
				year: "numeric",
				month: "short",
				day: "numeric",
			});
		} catch {
			return dateString;
		}
	};

	const getPermissionDisplay = (permissions: string[]) => {
		if (!permissions || permissions.length === 0) return "No permissions";
		const categoryCounts: Record<string, number> = {};
		permissions.forEach((perm) => {
			const [category] = perm.split("_");
			if (category) {
				categoryCounts[category] = (categoryCounts[category] || 0) + 1;
			}
		});
		const categories = Object.keys(categoryCounts).slice(0, 3);
		const categoryLabels = categories.map((cat) => {
			const categoryInfo = permissionCategories.find((c) => c.name.toLowerCase() === cat.toLowerCase());
			return categoryInfo?.label || cat.charAt(0).toUpperCase() + cat.slice(1);
		});
		return (
			categoryLabels.join(", ") +
			(Object.keys(categoryCounts).length > 3 ? ` +${Object.keys(categoryCounts).length - 3} more` : "")
		);
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<Title as="h1" className="text-3xl font-bold">
						User Roles & Permissions
					</Title>
					<Text className="text-muted-foreground">
						Manage user roles, permissions, and access control across the entire website
					</Text>
					<div className="mt-2 p-3 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
						<Text className="text-sm text-blue-900 dark:text-blue-100">
							<Icon icon="solar:info-circle-bold-duotone" className="inline mr-2 h-4 w-4" />
							<strong>Note:</strong> Permissions set here control access to pages and features throughout the website.
							Users with assigned roles will only see and access pages they have permission for.
						</Text>
					</div>
				</div>
				<div className="flex items-center gap-2">
					<Button variant="outline" onClick={() => setShowCreateRole(true)} className="flex items-center gap-2">
						<Icon icon="solar:add-circle-bold-duotone" size={20} />
						Create Role
					</Button>
				</div>
			</div>

			{/* Tabs */}
			<div className="flex space-x-1 bg-gray-100 p-1 rounded-lg w-fit">
				<Button
					variant={activeTab === "roles" ? "default" : "ghost"}
					onClick={() => setActiveTab("roles")}
					className="flex items-center gap-2"
				>
					<Icon icon="solar:shield-user-bold-duotone" size={16} />
					Roles ({roles.length})
				</Button>
				<Button
					variant={activeTab === "users" ? "default" : "ghost"}
					onClick={() => setActiveTab("users")}
					className="flex items-center gap-2"
				>
					<Icon icon="solar:users-group-rounded-bold-duotone" size={16} />
					Users ({filteredUsers.length})
				</Button>
				<Button
					variant={activeTab === "user-permissions" ? "default" : "ghost"}
					onClick={() => setActiveTab("user-permissions")}
					className="flex items-center gap-2"
				>
					<Icon icon="solar:key-bold-duotone" size={16} />
					User Permissions ({permissionStats.usersWithPermissions})
				</Button>
			</div>

			{/* Filters */}
			<Card>
				<CardContent className="p-4">
					<div className="flex flex-col md:flex-row gap-4">
						<div className="flex-1">
							<Input
								placeholder="Search roles, users, or permissions..."
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
								className="w-full"
							/>
						</div>
						<Select value={statusFilter} onValueChange={setStatusFilter}>
							<SelectTrigger className="w-full md:w-32">
								<SelectValue placeholder="Status" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Status</SelectItem>
								<SelectItem value="active">Active</SelectItem>
								<SelectItem value="inactive">Inactive</SelectItem>
							</SelectContent>
						</Select>
					</div>
				</CardContent>
			</Card>

			{/* Roles Tab */}
			{activeTab === "roles" && (
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<Icon icon="solar:shield-user-bold-duotone" size={20} />
							User Roles ({roles.length})
						</CardTitle>
					</CardHeader>
					<CardContent>
						{isLoadingRoles ? (
							<div className="flex items-center justify-center py-8">
								<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin" />
							</div>
						) : (
							<div className="overflow-x-auto">
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Role Name</TableHead>
											<TableHead>Portal</TableHead>
											<TableHead>Description</TableHead>
											<TableHead>Users</TableHead>
											<TableHead>Key Permissions</TableHead>
											<TableHead>Status</TableHead>
											<TableHead>Created</TableHead>
											<TableHead>Actions</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{roles.length === 0 ? (
											<TableRow>
												<TableCell colSpan={7} className="text-center py-8">
													<Text className="text-muted-foreground">No roles found</Text>
												</TableCell>
											</TableRow>
										) : (
											roles.map((role) => (
												<TableRow key={role.id}>
													<TableCell>
														<div>
															<Text className="font-semibold">{role.name}</Text>
															{role.isSystem ? (
																<Badge variant="secondary" className="mt-1">
																	System Role
																</Badge>
															) : null}
														</div>
													</TableCell>
													<TableCell>
														<Text className="text-sm">{getPortalLabel(role.controlPanel)}</Text>
													</TableCell>
													<TableCell>
														<Text className="text-muted-foreground">{role.description}</Text>
													</TableCell>
													<TableCell>
														<Text className="font-medium">{role.userCount || 0} users</Text>
													</TableCell>
													<TableCell>
														<Text className="text-sm text-muted-foreground">
															{getPermissionDisplay(role.permissions || [])}
														</Text>
													</TableCell>
													<TableCell>
														<Badge className={getStatusColor(role.status)}>{role.status}</Badge>
													</TableCell>
													<TableCell>
														<Text variant="body2" className="text-muted-foreground">
															{formatDate(role.createdAt)}
														</Text>
													</TableCell>
													<TableCell>
														<div className="flex items-center gap-2">
															<Button
																variant="ghost"
																size="sm"
																title="Edit Role"
																onClick={() => handleEditRole(role.id)}
															>
																<Icon icon="solar:pen-bold-duotone" size={16} />
															</Button>
															{!(role.isSystem || (role.userCount || 0) > 0) ? (
																<Button
																	variant="ghost"
																	size="sm"
																	title="Delete"
																	className="text-red-600"
																	onClick={() => handleDeleteRole(role.id, role.name, role)}
																	disabled={isDeleting}
																>
																	<Icon icon="solar:trash-bin-trash-bold-duotone" size={16} />
																</Button>
															) : (
																<Button
																	variant="ghost"
																	size="sm"
																	disabled
																	title="System roles and assigned roles cannot be deleted"
																>
																	<Icon icon="solar:lock-bold-duotone" size={16} />
																</Button>
															)}
														</div>
													</TableCell>
												</TableRow>
											))
										)}
									</TableBody>
								</Table>
							</div>
						)}
					</CardContent>
				</Card>
			)}

			{/* Users Tab */}
			{activeTab === "users" && (
				<Card>
					<CardHeader>
						<div className="flex items-center justify-between">
							<CardTitle className="flex items-center gap-2">
								<Icon icon="solar:users-group-rounded-bold-duotone" size={20} />
								Users ({filteredUsers.length})
							</CardTitle>
							{selectedUserIds.length > 0 && (
								<div className="flex items-center gap-2">
									<Badge variant="default" className="text-sm">
										{selectedUserIds.length} selected
									</Badge>
									<Button
										variant="outline"
										size="sm"
										onClick={() => setShowBulkAssignDialog(true)}
										className="flex items-center gap-2"
									>
										<Icon icon="solar:shield-user-bold-duotone" size={16} />
										Assign Role to Selected
									</Button>
									<Button variant="ghost" size="sm" onClick={() => setSelectedUserIds([])}>
										Clear Selection
									</Button>
								</div>
							)}
						</div>
					</CardHeader>
					<CardContent>
						{isLoadingStaff ? (
							<div className="flex items-center justify-center py-8">
								<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin" />
							</div>
						) : (
							<div className="overflow-x-auto">
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead className="w-12">
												<input
													type="checkbox"
													checked={filteredUsers.length > 0 && selectedUserIds.length === filteredUsers.length}
													onChange={toggleSelectAllUsers}
													className="rounded"
												/>
											</TableHead>
											<TableHead>User</TableHead>
											<TableHead>Role</TableHead>
											<TableHead>Status</TableHead>
											<TableHead>Department</TableHead>
											<TableHead>Last Login</TableHead>
											<TableHead>Actions</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{filteredUsers.length === 0 ? (
											<TableRow>
												<TableCell colSpan={7} className="text-center py-8">
													<Text className="text-muted-foreground">No users found</Text>
												</TableCell>
											</TableRow>
										) : (
											filteredUsers.map((user) => {
												const isSelected = selectedUserIds.includes(user.id);
												return (
													<TableRow key={user.id} className={isSelected ? "bg-muted/50" : ""}>
														<TableCell>
															<input
																type="checkbox"
																checked={isSelected}
																onChange={() => toggleUserSelection(user.id)}
																className="rounded"
															/>
														</TableCell>
														<TableCell>
															<div className="flex items-center gap-3">
																<Avatar className="h-8 w-8">
																	<AvatarImage src={user.profileImage || user.avatar} />
																	<AvatarFallback>
																		{user.firstName?.[0] || ""}
																		{user.lastName?.[0] || ""}
																	</AvatarFallback>
																</Avatar>
																<div>
																	<Text className="font-semibold">
																		{user.firstName} {user.lastName}
																	</Text>
																	<Text variant="body2" className="text-muted-foreground">
																		{user.email}
																	</Text>
																</div>
															</div>
														</TableCell>
														<TableCell>
															<Select
																value={user.role}
																onValueChange={(value) => handleAssignRoleToUser(user.id, value)}
																disabled={isUpdatingUserRole || isLoadingRoles}
															>
																<SelectTrigger className="w-[150px]">
																	<SelectValue />
																</SelectTrigger>
																<SelectContent>
																	{roles.length > 0
																		? roles.map((role) => (
																				<SelectItem key={role.id} value={role.name}>
																					{role.name}
																				</SelectItem>
																			))
																		: !isLoadingRoles && (
																				<SelectItem value="no-roles" disabled>
																					No roles available
																				</SelectItem>
																			)}
																</SelectContent>
															</Select>
														</TableCell>
														<TableCell>
															<Badge className={getStatusColor(user.status)}>{user.status}</Badge>
														</TableCell>
														<TableCell>
															<Text className="text-sm">{user.departmentName || user.department || "N/A"}</Text>
														</TableCell>
														<TableCell>
															<Text variant="body2" className="text-muted-foreground">
																{user.lastLogin ? formatDate(user.lastLogin) : "Never"}
															</Text>
														</TableCell>
														<TableCell>
															<div className="flex items-center gap-2">
																<Button
																	variant="ghost"
																	size="sm"
																	onClick={() => handleOpenUserPermissions(user.id)}
																	title="Manage Permissions"
																>
																	<Icon icon="solar:key-bold-duotone" size={16} />
																</Button>
																<Button
																	variant="ghost"
																	size="sm"
																	onClick={() => setShowUserDetails(user.id.toString())}
																	title="View Details"
																>
																	<Icon icon="solar:eye-bold-duotone" size={16} />
																</Button>
															</div>
														</TableCell>
													</TableRow>
												);
											})
										)}
									</TableBody>
								</Table>
							</div>
						)}
					</CardContent>
				</Card>
			)}

			{/* Bulk Assign Role Dialog */}
			<Dialog open={showBulkAssignDialog} onOpenChange={setShowBulkAssignDialog}>
				<DialogContent className="max-w-md">
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2">
							<Icon icon="solar:shield-user-bold-duotone" size={20} />
							Bulk Assign Role
						</DialogTitle>
						<DialogDescription>
							Assign a role to {selectedUserIds.length} selected user{selectedUserIds.length !== 1 ? "s" : ""}
						</DialogDescription>
					</DialogHeader>
					<div className="space-y-4 py-4">
						<div>
							<Label htmlFor="bulk-role">Select Role</Label>
							<Select value={bulkAssignRole} onValueChange={setBulkAssignRole}>
								<SelectTrigger id="bulk-role">
									<SelectValue placeholder="Choose a role to assign" />
								</SelectTrigger>
								<SelectContent>
									{roles.length > 0 ? (
										roles.map((role) => (
											<SelectItem key={role.id} value={role.name}>
												{role.name}
											</SelectItem>
										))
									) : (
										<SelectItem value="no-roles" disabled>
											No roles available
										</SelectItem>
									)}
								</SelectContent>
							</Select>
						</div>
						<div className="p-3 bg-muted/30 rounded-lg">
							<Text className="text-sm font-medium mb-2">Selected Users:</Text>
							<div className="max-h-32 overflow-y-auto space-y-1">
								{filteredUsers
									.filter((user) => selectedUserIds.includes(user.id))
									.map((user) => (
										<Text key={user.id} className="text-xs text-muted-foreground">
											• {user.firstName} {user.lastName} ({user.email})
										</Text>
									))}
							</div>
						</div>
					</div>
					<div className="flex justify-end gap-2">
						<Button
							variant="outline"
							onClick={() => {
								setShowBulkAssignDialog(false);
								setBulkAssignRole("");
							}}
							disabled={isUpdatingUserRole}
						>
							Cancel
						</Button>
						<Button onClick={handleBulkAssignRole} disabled={isUpdatingUserRole || !bulkAssignRole}>
							{isUpdatingUserRole ? (
								<>
									<Icon icon="solar:loading-bold-duotone" className="mr-2 h-4 w-4 animate-spin" />
									Assigning...
								</>
							) : (
								<>
									<Icon icon="solar:check-circle-bold-duotone" className="mr-2 h-4 w-4" />
									Assign Role
								</>
							)}
						</Button>
					</div>
				</DialogContent>
			</Dialog>

			{/* Create/Edit Role Dialog */}
			<Dialog
				open={showCreateRole || showEditRole !== null}
				onOpenChange={(open) => {
					if (!open) {
						setShowCreateRole(false);
						setShowEditRole(null);
						setRoleForm({ name: "", description: "", permissions: [], controlPanel: "", status: "active", notes: "" });
						setSelectedPermissions({});
					}
				}}
			>
				<DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
					<DialogHeader>
						<DialogTitle>{showEditRole ? "Edit Role" : "Create New Role"}</DialogTitle>
						<DialogDescription>
							{showEditRole ? "Update role details and permissions" : "Create a new role with specific permissions"}
						</DialogDescription>
					</DialogHeader>
					<div className="space-y-6 py-4">
						<div className="grid grid-cols-2 gap-4">
							<div>
								<Label htmlFor="role-name">Role Name *</Label>
								<Input
									id="role-name"
									value={roleForm.name}
									onChange={(e) => setRoleForm({ ...roleForm, name: e.target.value })}
									placeholder="Enter role name"
								/>
							</div>
							<div>
								<Label htmlFor="role-status">Status</Label>
								<Select
									value={roleForm.status}
									onValueChange={(value: "active" | "inactive") => setRoleForm({ ...roleForm, status: value })}
								>
									<SelectTrigger>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="active">Active</SelectItem>
										<SelectItem value="inactive">Inactive</SelectItem>
									</SelectContent>
								</Select>
							</div>
						</div>
						<div>
							<Label htmlFor="role-description">Description *</Label>
							<Textarea
								id="role-description"
								value={roleForm.description}
								onChange={(e) => setRoleForm({ ...roleForm, description: e.target.value })}
								placeholder="Enter role description"
								rows={3}
							/>
						</div>
						<div>
							<Label htmlFor="role-portal">Assigned Portal</Label>
							<Select
								value={roleForm.controlPanel || "__none__"}
								onValueChange={(value) => setRoleForm({ ...roleForm, controlPanel: value === "__none__" ? "" : value })}
							>
								<SelectTrigger id="role-portal">
									<SelectValue placeholder="Select portal for this role" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="__none__">No portal assigned</SelectItem>
									{PORTAL_OPTIONS.map((portal) => (
										<SelectItem key={portal.value} value={portal.value}>
											{portal.label}
										</SelectItem>
									))}
								</SelectContent>
							</Select>
							<Text className="text-xs text-muted-foreground mt-1">
								Staff assigned this role will login to this portal unless they have an individual control panel
								override.
							</Text>
						</div>
						<div>
							<Label htmlFor="role-notes">Notes</Label>
							<Textarea
								id="role-notes"
								value={roleForm.notes || ""}
								onChange={(e) => setRoleForm({ ...roleForm, notes: e.target.value })}
								placeholder="Additional notes (optional)"
								rows={2}
							/>
						</div>
						<div>
							<Label className="mb-4 block">Page Permissions</Label>
							<Text className="text-sm text-muted-foreground mb-4 block">
								Select permissions for each page/section. These permissions control access across the entire website.
							</Text>
							<div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
								{permissionCategories.map((category) => {
									const categoryKey = category.name.toLowerCase();
									return (
										<div key={category.name} className="border rounded-lg p-4 bg-muted/30">
											<div className="mb-3">
												<Text className="font-semibold text-base">{category.label}</Text>
												{category.description && (
													<Text className="text-xs text-muted-foreground mt-1">{category.description}</Text>
												)}
											</div>
											{category.subPages && category.subPages.length > 0 && (
												<div className="mb-3 pl-2 border-l-2 border-primary/20">
													<Text className="text-xs font-medium text-muted-foreground mb-2">Sub-pages:</Text>
													<div className="flex flex-wrap gap-2 mb-3">
														{category.subPages.map((subPage) => (
															<Badge key={subPage.name} variant="outline" className="text-xs">
																{subPage.label}
															</Badge>
														))}
													</div>
												</div>
											)}
											<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
												{category.permissions.map((permission) => {
													const isSelected = selectedPermissions[categoryKey]?.includes(permission) || false;
													return (
														<label
															key={permission}
															className="flex items-center gap-2 cursor-pointer hover:bg-muted/50 p-2 rounded transition-colors"
														>
															<input
																type="checkbox"
																checked={isSelected}
																onChange={() => togglePermission(categoryKey, permission)}
																className="rounded"
															/>
															<Text className="text-sm capitalize">{permission}</Text>
														</label>
													);
												})}
											</div>
											{/* Quick select all for this category */}
											<div className="mt-3 pt-3 border-t">
												<Button
													type="button"
													variant="ghost"
													size="sm"
													className="h-7 text-xs"
													onClick={() => {
														const allSelected = category.permissions.every((perm) =>
															selectedPermissions[categoryKey]?.includes(perm),
														);
														if (allSelected) {
															// Deselect all
															setSelectedPermissions((prev) => ({
																...prev,
																[categoryKey]: [],
															}));
														} else {
															// Select all
															setSelectedPermissions((prev) => ({
																...prev,
																[categoryKey]: [...category.permissions],
															}));
														}
													}}
												>
													{category.permissions.every((perm) => selectedPermissions[categoryKey]?.includes(perm))
														? "Deselect All"
														: "Select All"}
												</Button>
											</div>
										</div>
									);
								})}
							</div>
							{/* Summary of selected permissions */}
							<div className="mt-4 p-3 bg-muted/30 rounded-lg">
								<Text className="text-sm font-medium mb-2">Selected Permissions Summary:</Text>
								<div className="flex flex-wrap gap-2">
									{Object.entries(selectedPermissions).map(([category, perms]) => {
										if (perms.length === 0) return null;
										const categoryInfo = permissionCategories.find((c) => c.name.toLowerCase() === category);
										return (
											<Badge key={category} variant="default" className="text-xs">
												{categoryInfo?.label || category}: {perms.length} permission{perms.length !== 1 ? "s" : ""}
											</Badge>
										);
									})}
									{Object.values(selectedPermissions).every((perms) => perms.length === 0) && (
										<Text className="text-xs text-muted-foreground">No permissions selected</Text>
									)}
								</div>
							</div>
						</div>
						<div className="flex justify-end gap-2">
							<Button
								variant="outline"
								onClick={() => {
									setShowCreateRole(false);
									setShowEditRole(null);
									setRoleForm({
										name: "",
										description: "",
										permissions: [],
										controlPanel: "",
										status: "active",
										notes: "",
									});
									setSelectedPermissions({});
								}}
							>
								Cancel
							</Button>
							<Button onClick={showEditRole ? handleUpdateRole : handleCreateRole} disabled={isSubmitting}>
								{isSubmitting ? (
									<>
										<Icon icon="solar:loading-bold-duotone" className="mr-2 h-4 w-4 animate-spin" />
										{showEditRole ? "Updating..." : "Creating..."}
									</>
								) : (
									<>{showEditRole ? "Update Role" : "Create Role"}</>
								)}
							</Button>
						</div>
					</div>
				</DialogContent>
			</Dialog>

			{/* User Permissions Tab */}
			{activeTab === "user-permissions" && (
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<Icon icon="solar:key-bold-duotone" size={20} />
							User Permissions Management
						</CardTitle>
					</CardHeader>
					<CardContent>
						<div className="mb-4 p-4 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-lg">
							<Text className="text-sm text-blue-900 dark:text-blue-100">
								<Icon icon="solar:info-circle-bold-duotone" className="inline mr-2 h-4 w-4" />
								<strong>Individual User Permissions:</strong> Assign specific permissions directly to users. These
								permissions override role-based permissions. Select a user from the Users tab and click the key icon to
								manage their individual permissions.
							</Text>
						</div>
						<div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
							<Card>
								<CardContent className="p-4">
									<div className="flex items-center gap-3">
										<Icon icon="solar:users-group-rounded-bold-duotone" size={24} className="text-blue-600" />
										<div>
											<Text className="text-2xl font-bold">{permissionStats.usersWithPermissions}</Text>
											<Text className="text-sm text-muted-foreground">Users with Permissions</Text>
										</div>
									</div>
								</CardContent>
							</Card>
							<Card>
								<CardContent className="p-4">
									<div className="flex items-center gap-3">
										<Icon icon="solar:check-circle-bold-duotone" size={24} className="text-green-600" />
										<div>
											<Text className="text-2xl font-bold">{permissionStats.allowed}</Text>
											<Text className="text-sm text-muted-foreground">Allowed Permissions</Text>
										</div>
									</div>
								</CardContent>
							</Card>
							<Card>
								<CardContent className="p-4">
									<div className="flex items-center gap-3">
										<Icon icon="solar:close-circle-bold-duotone" size={24} className="text-red-600" />
										<div>
											<Text className="text-2xl font-bold">{permissionStats.denied}</Text>
											<Text className="text-sm text-muted-foreground">Denied Permissions</Text>
										</div>
									</div>
								</CardContent>
							</Card>
							<Card>
								<CardContent className="p-4">
									<div className="flex items-center gap-3">
										<Icon icon="solar:key-bold-duotone" size={24} className="text-purple-600" />
										<div>
											<Text className="text-2xl font-bold">{permissionStats.total}</Text>
											<Text className="text-sm text-muted-foreground">Total Permissions</Text>
										</div>
									</div>
								</CardContent>
							</Card>
						</div>
						<div className="text-center py-8">
							<Text className="text-muted-foreground">
								Go to the "Users" tab and click the key icon next to any user to manage their individual permissions.
							</Text>
						</div>
					</CardContent>
				</Card>
			)}

			{/* User Permissions Dialog */}
			<Dialog
				open={showUserPermissionsDialog !== null}
				onOpenChange={(open) => {
					if (!open) {
						setShowUserPermissionsDialog(null);
						setSelectedUserPermissions({});
						setUserPermissions([]);
					}
				}}
			>
				<DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2">
							<Icon icon="solar:key-bold-duotone" size={20} />
							{showUserPermissionsDialog && filteredUsers.find((u) => u.id === showUserPermissionsDialog) && (
								<>
									Manage Permissions for {filteredUsers.find((u) => u.id === showUserPermissionsDialog)?.firstName}{" "}
									{filteredUsers.find((u) => u.id === showUserPermissionsDialog)?.lastName}
								</>
							)}
						</DialogTitle>
						<DialogDescription>
							Set individual permissions for this user. These permissions override role-based permissions.
						</DialogDescription>
					</DialogHeader>
					<div className="space-y-6 py-4">
						{isLoadingPermissions ? (
							<div className="flex items-center justify-center py-8">
								<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin" />
							</div>
						) : (
							<div className="space-y-4 max-h-[60vh] overflow-y-auto pr-2">
								{permissionCategories.map((category) => {
									const categoryKey = category.name.toLowerCase();
									return (
										<div key={category.name} className="border rounded-lg p-4 bg-muted/30">
											<div className="mb-3">
												<Text className="font-semibold text-base">{category.label}</Text>
												{category.description && (
													<Text className="text-xs text-muted-foreground mt-1">{category.description}</Text>
												)}
											</div>
											{category.subPages && category.subPages.length > 0 && (
												<div className="mb-3 pl-2 border-l-2 border-primary/20">
													<Text className="text-xs font-medium text-muted-foreground mb-2">Sub-pages:</Text>
													<div className="flex flex-wrap gap-2 mb-3">
														{category.subPages.map((subPage) => (
															<Badge key={subPage.name} variant="outline" className="text-xs">
																{subPage.label}
															</Badge>
														))}
													</div>
												</div>
											)}
											<div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
												{category.permissions.map((permission) => {
													const key = `${categoryKey}_${permission}`;
													const currentValue = selectedUserPermissions[key] || "inherit";
													return (
														<div key={permission} className="flex flex-col gap-1">
															<Text className="text-sm font-medium capitalize mb-1">{permission}</Text>
															<div className="flex gap-1">
																<Button
																	type="button"
																	variant={currentValue === "allow" ? "default" : "outline"}
																	size="sm"
																	className="flex-1 h-7 text-xs"
																	onClick={() => toggleUserPermission(categoryKey, permission, "allow")}
																>
																	Allow
																</Button>
																<Button
																	type="button"
																	variant={currentValue === "deny" ? "destructive" : "outline"}
																	size="sm"
																	className="flex-1 h-7 text-xs"
																	onClick={() => toggleUserPermission(categoryKey, permission, "deny")}
																>
																	Deny
																</Button>
																<Button
																	type="button"
																	variant={currentValue === "inherit" ? "secondary" : "outline"}
																	size="sm"
																	className="flex-1 h-7 text-xs"
																	onClick={() => toggleUserPermission(categoryKey, permission, "inherit")}
																>
																	Inherit
																</Button>
															</div>
														</div>
													);
												})}
											</div>
										</div>
									);
								})}
							</div>
						)}
						<div className="flex justify-end gap-2 pt-4 border-t">
							<Button
								variant="outline"
								onClick={() => {
									setShowUserPermissionsDialog(null);
									setSelectedUserPermissions({});
									setUserPermissions([]);
								}}
								disabled={isSubmitting}
							>
								Cancel
							</Button>
							<Button onClick={handleSaveUserPermissions} disabled={isSubmitting || isLoadingPermissions}>
								{isSubmitting ? (
									<>
										<Icon icon="solar:loading-bold-duotone" className="mr-2 h-4 w-4 animate-spin" />
										Saving...
									</>
								) : (
									<>
										<Icon icon="solar:check-circle-bold-duotone" className="mr-2 h-4 w-4" />
										Save Permissions
									</>
								)}
							</Button>
						</div>
					</div>
				</DialogContent>
			</Dialog>
		</div>
	);
}
