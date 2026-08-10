import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/ui/dialog";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/ui/dropdown-menu";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/ui/avatar";
import { toast } from "sonner";
import staffService from "@/api/services/staffService";
import roleService from "@/api/services/roleService";
import departmentService from "@/api/services/departmentService";
import type { StaffUser } from "@/api/services/staffService";
import type { Role } from "@/api/services/roleService";
import type { Department } from "@/api/services/departmentService";
import { useConfirm } from "@/components/confirm-dialog";

// Staff statistics interface
interface StaffStats {
	total: number;
	active: number;
	pending: number;
	inactive: number;
}

const roleColors = {
	admin: "destructive",
	manager: "warning",
	employee: "default",
	viewer: "secondary",
	project_manager: "warning",
	team_lead: "default",
} as const;

const statusColors = {
	active: "success",
	inactive: "destructive",
	pending: "warning",
} as const;

// Control Panel Options
const CONTROL_PANELS = [
	{ value: "dashboard", label: "SuperAdmin Dashboard" },
	{ value: "finance-department", label: "Finance Department Control Panel" },
	{ value: "finance", label: "Finance Control Panel" },
	{ value: "finance-project", label: "Finance Project Control Panel" },
	{ value: "logistic", label: "Logistic Control Panel" },
	{ value: "logistic-project", label: "Logistic Project Control Panel" },
	{ value: "department-director", label: "Department Director Control Panel" },
	{ value: "project-manager", label: "Project Manager Control Panel" },
	{ value: "contributor", label: "Contributor Control Panel" },
	{ value: "viewer", label: "Viewer Control Panel" },
	{ value: "project-team", label: "Project Team Portal" },
	{ value: "team-skills", label: "Team Skills Control Panel" },
	{ value: "employee", label: "Employee Control Panel" },
	{ value: "driver", label: "Driver Control Panel" },
] as const;

export default function StaffUsersPage() {
	const { confirm } = useConfirm();
	const navigate = useNavigate();
	const [searchTerm, setSearchTerm] = useState("");
	const [roleFilter, setRoleFilter] = useState<string>("all");
	const [statusFilter, setStatusFilter] = useState<string>("all");
	const [selectedTab, setSelectedTab] = useState("all");
	const [selectedStaff, setSelectedStaff] = useState<StaffUser | null>(null);
	const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
	const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
	const [isImageModalOpen, setIsImageModalOpen] = useState(false);
	const [selectedImage, setSelectedImage] = useState<string | null>(null);
	const [selectedStaffName, setSelectedStaffName] = useState<string>("");
	const [isPasswordResetOpen, setIsPasswordResetOpen] = useState(false);
	const [passwordResetStaff, setPasswordResetStaff] = useState<StaffUser | null>(null);
	const [newPassword, setNewPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [isResettingPassword, setIsResettingPassword] = useState(false);

	// API state
	const [staffUsers, setStaffUsers] = useState<StaffUser[]>([]);
	const [roles, setRoles] = useState<Role[]>([]);
	const [departments, setDepartments] = useState<Department[]>([]);
	const [stats, setStats] = useState<StaffStats>({ total: 0, active: 0, pending: 0, inactive: 0 });
	const [isLoading, setIsLoading] = useState(true);
	const [isUpdating, setIsUpdating] = useState(false);
	const [isLoadingRoles, setIsLoadingRoles] = useState(true);
	const [isLoadingDepartments, setIsLoadingDepartments] = useState(true);
	const [currentPage, setCurrentPage] = useState(1);
	const [totalPages, setTotalPages] = useState(1);
	const [totalCount, setTotalCount] = useState(0);

	// Load staff data from API
	const loadStaffData = async () => {
		try {
			setIsLoading(true);
			const params = {
				search: searchTerm || undefined,
				role: roleFilter !== "all" ? roleFilter : undefined,
				status: statusFilter !== "all" ? statusFilter : undefined,
				page: currentPage,
				limit: 10,
			};

			const response = await staffService.getStaffList(params);
			// Service should return the backend response: { success: true, data: StaffUser[], pagination: {...}, stats: {...} }

			if (response && typeof response === "object") {
				// Check if response has success property (backend response structure)
				if ("success" in response && (response as any).success) {
					const backendResponse = response as any;

					// Extract staff data array
					const staffData = backendResponse.data;
					if (Array.isArray(staffData)) {
						setStaffUsers(staffData);
					} else if (staffData) {
						// Single staff object, wrap in array
						setStaffUsers([staffData]);
					} else {
						setStaffUsers([]);
					}

					// Handle pagination
					if (backendResponse.pagination) {
						const total = backendResponse.pagination.total || 0;
						setTotalCount(total);
						setTotalPages(Math.ceil(total / 10));
					}

					// Update stats from response
					if (backendResponse.stats) {
						setStats({
							total: backendResponse.stats.total || 0,
							active: backendResponse.stats.active || 0,
							pending: backendResponse.stats.pending || 0,
							inactive: backendResponse.stats.inactive || 0,
						});
					}
				} else if (Array.isArray(response)) {
					// Fallback: response is directly an array
					setStaffUsers(response);
				} else {
					console.warn("Unexpected response format:", response);
					setStaffUsers([]);
				}
			} else {
				console.warn("Invalid response:", response);
				setStaffUsers([]);
			}
		} catch (error: any) {
			console.error("Error loading staff data:", error);
			console.error("Error details:", {
				message: error.message,
				response: error.response,
				stack: error.stack,
			});
			toast.error(error.message || "Failed to load staff data");
			setStaffUsers([]);
		} finally {
			setIsLoading(false);
		}
	};

	// Load stats separately
	const loadStats = async () => {
		try {
			const response = await staffService.getStaffStats();
			// Service returns: { success: true, data: { total, active, pending, inactive, ... } }
			// Or directly: { total, active, pending, inactive, ... }
			if (response && typeof response === "object") {
				// Check if it's the backend response structure
				if ("success" in response && (response as any).success && (response as any).data) {
					const statsData = (response as any).data;
					setStats({
						total: statsData.total || 0,
						active: statsData.active || 0,
						pending: statsData.pending || 0,
						inactive: statsData.inactive || 0,
					});
				} else {
					// Direct stats object
					setStats({
						total: (response as any).total || 0,
						active: (response as any).active || 0,
						pending: (response as any).pending || 0,
						inactive: (response as any).inactive || 0,
					});
				}
			}
		} catch (error) {
			console.error("Error loading stats:", error);
		}
	};

	// Load roles from API
	const loadRoles = async () => {
		try {
			setIsLoadingRoles(true);
			const response = await roleService.getRoles({ limit: 100 });
			// Role service uses fetch, so response structure is: { success: true, data: Role[], ... }
			if (response.success && response.data) {
				setRoles(response.data);
			} else if (Array.isArray(response)) {
				setRoles(response);
			} else {
				setRoles([]);
			}
		} catch (error) {
			console.error("Error loading roles:", error);
			toast.error("Failed to load roles");
			setRoles([]);
		} finally {
			setIsLoadingRoles(false);
		}
	};

	// Load data on component mount and when filters change
	useEffect(() => {
		loadStaffData();
	}, [searchTerm, roleFilter, statusFilter, currentPage]);

	const loadDepartments = async () => {
		try {
			setIsLoadingDepartments(true);
			const response = await departmentService.getDepartments({ limit: 100 });
			if (response.success && response.data) {
				setDepartments(response.data);
			} else {
				setDepartments([]);
			}
		} catch (error) {
			console.error("Error loading departments:", error);
			toast.error("Failed to load departments");
			setDepartments([]);
		} finally {
			setIsLoadingDepartments(false);
		}
	};

	useEffect(() => {
		loadStats();
		loadRoles();
		loadDepartments();
	}, []);

	// Filter staff based on selected tab
	const getFilteredStaff = () => {
		// Ensure staffUsers is always an array
		if (!Array.isArray(staffUsers)) {
			return [];
		}
		if (selectedTab === "all") return staffUsers;
		if (selectedTab === "active") return staffUsers.filter((staff) => staff.status === "active");
		if (selectedTab === "pending") return staffUsers.filter((staff) => staff.status === "pending");
		if (selectedTab === "managers")
			return staffUsers.filter(
				(staff) => staff.role === "manager" || staff.role === "project_manager" || staff.role === "admin",
			);
		return staffUsers;
	};

	const filteredStaffUsers = getFilteredStaff();

	const getRoleLabel = (role: string) => {
		return role.charAt(0).toUpperCase() + role.slice(1);
	};

	const getStatusLabel = (status: string) => {
		return status.charAt(0).toUpperCase() + status.slice(1);
	};

	const handleViewStaff = (staff: StaffUser) => {
		setSelectedStaff(staff);
		setIsViewDialogOpen(true);
	};

	const handleEditStaff = (staff: StaffUser) => {
		navigate(`/teams/staff-users/edit/${staff.id}`);
	};

	const handleDeleteStaff = async (staff: StaffUser) => {
		if (!(await confirm(`Are you sure you want to delete ${staff.firstName} ${staff.lastName}?`))) {
			return;
		}
		try {
			setIsUpdating(true);
			const response = await staffService.deleteStaff(staff.id);
			if (response?.success !== false) {
				toast.success(response?.message || "Staff member deleted successfully");
				loadStaffData();
				loadStats();
			} else {
				toast.error(response?.message || "Failed to delete staff member");
			}
		} catch (error: any) {
			console.error("Error deleting staff:", error);
			toast.error(error?.message || "Failed to delete staff member");
		} finally {
			setIsUpdating(false);
		}
	};

	const handleRoleChange = async (staff: StaffUser, newRole: string) => {
		try {
			setIsUpdating(true);
			const response = await staffService.updateStaff(staff.id, { role: newRole as any });
			if (response?.success !== false) {
				toast.success(response?.message || "Role updated successfully");
				loadStaffData();
			} else {
				toast.error(response?.message || "Failed to update role");
			}
		} catch (error: any) {
			console.error("Error updating role:", error);
			toast.error(error?.message || "Failed to update role");
		} finally {
			setIsUpdating(false);
		}
	};

	const handleStatusChange = async (staff: StaffUser, newStatus: string) => {
		try {
			setIsUpdating(true);
			const response = await staffService.updateStaff(staff.id, { status: newStatus as any });
			if (response?.success !== false) {
				toast.success(response?.message || "Status updated successfully");
				loadStaffData();
				loadStats();
			} else {
				toast.error(response?.message || "Failed to update status");
			}
		} catch (error: any) {
			console.error("Error updating status:", error);
			toast.error(error?.message || "Failed to update status");
		} finally {
			setIsUpdating(false);
		}
	};

	const handleControlPanelChange = async (staff: StaffUser, newControlPanel: string) => {
		try {
			setIsUpdating(true);
			// Convert empty string or "__none__" to undefined
			const controlPanelValue = newControlPanel && newControlPanel !== "__none__" ? newControlPanel : undefined;
			const response = await staffService.updateStaff(staff.id, { controlPanel: controlPanelValue });
			if (response?.success !== false) {
				toast.success(response?.message || "Control panel updated successfully");
				loadStaffData();
			} else {
				toast.error(response?.message || "Failed to update control panel");
			}
		} catch (error: any) {
			console.error("Error updating control panel:", error);
			toast.error(error?.message || "Failed to update control panel");
		} finally {
			setIsUpdating(false);
		}
	};

	const handleDepartmentChange = async (staff: StaffUser, newDepartmentId: string) => {
		try {
			setIsUpdating(true);
			// Convert "__none__" to null/undefined, otherwise parse as number
			const departmentIdValue = newDepartmentId && newDepartmentId !== "__none__" ? parseInt(newDepartmentId) : null;
			const response = await staffService.updateStaff(staff.id, { departmentId: departmentIdValue || undefined });
			if (response?.success !== false) {
				toast.success(response?.message || "Department updated successfully");
				loadStaffData();
			} else {
				toast.error(response?.message || "Failed to update department");
			}
		} catch (error: any) {
			console.error("Error updating department:", error);
			toast.error(error?.message || "Failed to update department");
		} finally {
			setIsUpdating(false);
		}
	};

	const handleAddStaff = () => {
		navigate("/teams/staff-users/create");
	};

	const handleImageClick = (staff: StaffUser) => {
		const imageUrl = staff.profileImage || staff.avatar;
		if (imageUrl) {
			setSelectedImage(imageUrl);
			setSelectedStaffName(`${staff.firstName} ${staff.lastName}`);
			setIsImageModalOpen(true);
		}
	};

	const handleResetPassword = (staff: StaffUser) => {
		setPasswordResetStaff(staff);
		setNewPassword("");
		setConfirmPassword("");
		setIsPasswordResetOpen(true);
	};

	const handlePasswordResetSubmit = async () => {
		if (!passwordResetStaff) return;

		if (!newPassword || newPassword.length < 8) {
			toast.error("Password must be at least 8 characters long");
			return;
		}

		if (newPassword !== confirmPassword) {
			toast.error("Passwords do not match");
			return;
		}

		try {
			setIsResettingPassword(true);
			await staffService.resetPassword(passwordResetStaff.id, newPassword);
			toast.success("Password reset successfully");
			setIsPasswordResetOpen(false);
			setPasswordResetStaff(null);
			setNewPassword("");
			setConfirmPassword("");
			// Reload staff data to get updated password info
			loadStaffData();
		} catch (error) {
			console.error("Error resetting password:", error);
			toast.error("Failed to reset password");
		} finally {
			setIsResettingPassword(false);
		}
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold tracking-tight">Staff Users</h1>
					<p className="text-muted-foreground">Manage your team members and their access levels</p>
				</div>
				<Button onClick={handleAddStaff}>
					<Icon icon="solar:user-plus-bold-duotone" className="mr-2 h-4 w-4" />
					Add Staff User
				</Button>
			</div>

			{/* Stats Cards */}
			<div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Staff</CardTitle>
						<Icon icon="solar:users-group-rounded-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{stats.total}</div>
						<p className="text-xs text-muted-foreground">{stats.active} active members</p>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Active Staff</CardTitle>
						<Icon icon="solar:user-check-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{stats.active}</div>
						<p className="text-xs text-muted-foreground">Currently working</p>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Pending Approval</CardTitle>
						<Icon icon="solar:user-plus-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{stats.pending}</div>
						<p className="text-xs text-muted-foreground">Awaiting activation</p>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Departments</CardTitle>
						<Icon icon="solar:buildings-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">
							{new Set(staffUsers.map((staff) => staff.departmentName || staff.department)).size}
						</div>
						<p className="text-xs text-muted-foreground">Different departments</p>
					</CardContent>
				</Card>
			</div>

			{/* Tabs for different views */}
			<Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-4">
				<TabsList>
					<TabsTrigger value="all">All Staff</TabsTrigger>
					<TabsTrigger value="active">Active</TabsTrigger>
					<TabsTrigger value="pending">Pending</TabsTrigger>
					<TabsTrigger value="managers">Managers</TabsTrigger>
				</TabsList>

				<TabsContent value={selectedTab} className="space-y-4">
					<Card>
						<CardHeader>
							<CardTitle>Staff Management</CardTitle>
							<CardDescription>Manage and track all staff members</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="flex items-center space-x-2 mb-4">
								<Input
									placeholder="Search staff..."
									value={searchTerm}
									onChange={(e) => setSearchTerm(e.target.value)}
									className="max-w-sm"
								/>
								<Select value={roleFilter} onValueChange={setRoleFilter}>
									<SelectTrigger className="w-[180px]">
										<SelectValue placeholder={isLoadingRoles ? "Loading roles..." : "Filter by role"} />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="all">All Roles</SelectItem>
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
								<Select value={statusFilter} onValueChange={setStatusFilter}>
									<SelectTrigger className="w-[180px]">
										<SelectValue placeholder="Filter by status" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="all">All Status</SelectItem>
										<SelectItem value="active">Active</SelectItem>
										<SelectItem value="inactive">Inactive</SelectItem>
										<SelectItem value="pending">Pending</SelectItem>
									</SelectContent>
								</Select>
							</div>

							{isLoading ? (
								<div className="flex items-center justify-center py-8">
									<div className="text-center">
										<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin mx-auto mb-2" />
										<p className="text-muted-foreground">Loading staff data...</p>
									</div>
								</div>
							) : (
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Staff Member</TableHead>
											<TableHead>Contact</TableHead>
											<TableHead>Department</TableHead>
											<TableHead>Position</TableHead>
											<TableHead>Role</TableHead>
											<TableHead>Control Panel</TableHead>
											<TableHead>Status</TableHead>
											<TableHead>Join Date</TableHead>
											<TableHead>Last Login</TableHead>
											<TableHead>Actions</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{filteredStaffUsers.length === 0 ? (
											<TableRow>
												<TableCell colSpan={10} className="text-center py-8">
													<div className="text-center">
														<Icon
															icon="solar:user-bold-duotone"
															className="h-12 w-12 mx-auto mb-2 text-muted-foreground"
														/>
														<p className="text-muted-foreground">No staff members found</p>
													</div>
												</TableCell>
											</TableRow>
										) : (
											filteredStaffUsers.map((staff) => (
												<TableRow key={staff.id}>
													<TableCell>
														<div className="flex items-center space-x-3">
															<Avatar
																className="w-10 h-10 cursor-pointer hover:ring-2 hover:ring-primary hover:ring-offset-2 transition-all duration-200"
																onClick={() => handleImageClick(staff)}
															>
																<AvatarImage src={staff.profileImage || staff.avatar} />
																<AvatarFallback>
																	{staff.firstName?.[0] || ""}
																	{staff.lastName?.[0] || ""}
																</AvatarFallback>
															</Avatar>
															<div>
																<div className="font-medium">
																	{staff.firstName} {staff.lastName}
																</div>
																<div className="text-sm text-muted-foreground">ID: {staff.id}</div>
															</div>
														</div>
													</TableCell>
													<TableCell>
														<div>
															<div className="text-sm font-medium">{staff.email}</div>
															<div className="text-sm text-muted-foreground">{staff.phone || "No phone"}</div>
														</div>
													</TableCell>
													<TableCell>
														<Select
															value={staff.departmentId?.toString() || "__none__"}
															onValueChange={(value) => handleDepartmentChange(staff, value)}
															disabled={isUpdating || isLoadingDepartments}
														>
															<SelectTrigger className="w-[180px]">
																<SelectValue placeholder="Select department" />
															</SelectTrigger>
															<SelectContent>
																<SelectItem value="__none__">None</SelectItem>
																{departments.map((dept) => (
																	<SelectItem key={dept.id} value={dept.id.toString()}>
																		{dept.name} {dept.departmentCode ? `(${dept.departmentCode})` : ""}
																	</SelectItem>
																))}
															</SelectContent>
														</Select>
													</TableCell>
													<TableCell>{staff.position}</TableCell>
													<TableCell>
														<Select
															value={staff.role}
															onValueChange={(value) => handleRoleChange(staff, value)}
															disabled={isUpdating || isLoadingRoles}
														>
															<SelectTrigger className="w-[120px]">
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
														<Select
															value={staff.controlPanel || "__none__"}
															onValueChange={(value) => handleControlPanelChange(staff, value)}
															disabled={isUpdating}
														>
															<SelectTrigger className="w-[180px]">
																<SelectValue placeholder="Select control panel" />
															</SelectTrigger>
															<SelectContent>
																<SelectItem value="__none__">None</SelectItem>
																{CONTROL_PANELS.map((panel) => (
																	<SelectItem key={panel.value} value={panel.value}>
																		{panel.label}
																	</SelectItem>
																))}
															</SelectContent>
														</Select>
													</TableCell>
													<TableCell>
														<Select
															value={staff.status}
															onValueChange={(value) => handleStatusChange(staff, value)}
															disabled={isUpdating}
														>
															<SelectTrigger className="w-[120px]">
																<SelectValue />
															</SelectTrigger>
															<SelectContent>
																<SelectItem value="active">Active</SelectItem>
																<SelectItem value="inactive">Inactive</SelectItem>
																<SelectItem value="pending">Pending</SelectItem>
															</SelectContent>
														</Select>
													</TableCell>
													<TableCell>
														{staff.createdAt ? new Date(staff.createdAt).toLocaleDateString() : "N/A"}
													</TableCell>
													<TableCell>
														{staff.lastLogin ? new Date(staff.lastLogin).toLocaleDateString() : "Never"}
													</TableCell>
													<TableCell>
														<DropdownMenu>
															<DropdownMenuTrigger asChild>
																<Button variant="ghost" size="sm" className="h-8 w-8 p-0" disabled={isUpdating}>
																	<Icon icon="solar:menu-dots-bold-duotone" className="h-4 w-4" />
																</Button>
															</DropdownMenuTrigger>
															<DropdownMenuContent align="end" className="w-48">
																<DropdownMenuItem onClick={() => handleViewStaff(staff)}>
																	<Icon icon="solar:eye-bold-duotone" className="mr-2 h-4 w-4" />
																	View Details
																</DropdownMenuItem>
																<DropdownMenuItem onClick={() => handleEditStaff(staff)}>
																	<Icon icon="solar:edit-bold-duotone" className="mr-2 h-4 w-4" />
																	Edit Staff
																</DropdownMenuItem>
																<DropdownMenuSeparator />
																<DropdownMenuItem
																	onClick={() => handleDeleteStaff(staff)}
																	className="text-destructive focus:text-destructive"
																>
																	<Icon icon="solar:trash-bin-trash-bold-duotone" className="mr-2 h-4 w-4" />
																	Delete
																</DropdownMenuItem>
															</DropdownMenuContent>
														</DropdownMenu>
													</TableCell>
												</TableRow>
											))
										)}
									</TableBody>
								</Table>
							)}
						</CardContent>
					</Card>
				</TabsContent>
			</Tabs>

			{/* View Staff Dialog */}
			<Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
				<DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
					<DialogHeader>
						<DialogTitle className="flex items-center space-x-2">
							<Icon icon="solar:user-bold-duotone" className="h-5 w-5" />
							<span>Staff Member Details</span>
						</DialogTitle>
						<DialogDescription>
							Complete information for {selectedStaff?.firstName} {selectedStaff?.lastName} (ID: {selectedStaff?.id})
						</DialogDescription>
					</DialogHeader>
					{selectedStaff && (
						<div className="space-y-6 py-4">
							{/* Profile Header */}
							<div className="flex items-start space-x-6 p-4 bg-muted/30 rounded-lg">
								<Avatar
									className="w-24 h-24 cursor-pointer hover:ring-2 hover:ring-primary hover:ring-offset-2 transition-all duration-200"
									onClick={() => handleImageClick(selectedStaff)}
								>
									<AvatarImage src={selectedStaff.profileImage || selectedStaff.avatar} />
									<AvatarFallback className="text-xl">
										{selectedStaff.firstName?.[0] || ""}
										{selectedStaff.lastName?.[0] || ""}
									</AvatarFallback>
								</Avatar>
								<div className="flex-1">
									<h2 className="text-2xl font-bold">
										{selectedStaff.firstName} {selectedStaff.lastName}
									</h2>
									<p className="text-lg text-muted-foreground mb-2">{selectedStaff.position}</p>
									<div className="flex items-center space-x-4">
										<Badge
											variant={statusColors[selectedStaff.status as keyof typeof statusColors]}
											className="text-sm"
										>
											{getStatusLabel(selectedStaff.status)}
										</Badge>
										<Badge variant={roleColors[selectedStaff.role as keyof typeof roleColors]} className="text-sm">
											{getRoleLabel(selectedStaff.role)}
										</Badge>
									</div>
								</div>
							</div>

							{/* Main Information Grid */}
							<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
								{/* Personal Information */}
								<Card>
									<CardHeader className="pb-3">
										<CardTitle className="text-lg flex items-center space-x-2">
											<Icon icon="solar:user-id-bold-duotone" className="h-4 w-4" />
											<span>Personal Information</span>
										</CardTitle>
									</CardHeader>
									<CardContent className="space-y-3">
										<div className="grid grid-cols-2 gap-4">
											<div>
												<Label className="text-xs font-medium text-muted-foreground">First Name</Label>
												<p className="text-sm font-medium">{selectedStaff.firstName}</p>
											</div>
											<div>
												<Label className="text-xs font-medium text-muted-foreground">Last Name</Label>
												<p className="text-sm font-medium">{selectedStaff.lastName}</p>
											</div>
										</div>
										<div>
											<Label className="text-xs font-medium text-muted-foreground">Staff ID</Label>
											<p className="text-sm font-medium font-mono">{selectedStaff.id}</p>
										</div>
										<div>
											<Label className="text-xs font-medium text-muted-foreground">Profile Image</Label>
											<p className="text-sm text-muted-foreground">
												{selectedStaff.profileImage ? "Uploaded" : "No image uploaded"}
											</p>
										</div>
									</CardContent>
								</Card>

								{/* Contact Information */}
								<Card>
									<CardHeader className="pb-3">
										<CardTitle className="text-lg flex items-center space-x-2">
											<Icon icon="solar:phone-bold-duotone" className="h-4 w-4" />
											<span>Contact Information</span>
										</CardTitle>
									</CardHeader>
									<CardContent className="space-y-3">
										<div>
											<Label className="text-xs font-medium text-muted-foreground">Email Address</Label>
											<p className="text-sm font-medium">{selectedStaff.email}</p>
										</div>
										<div>
											<Label className="text-xs font-medium text-muted-foreground">Phone Number</Label>
											<p className="text-sm font-medium">{selectedStaff.phone || "Not provided"}</p>
										</div>
									</CardContent>
								</Card>

								{/* Work Information */}
								<Card>
									<CardHeader className="pb-3">
										<CardTitle className="text-lg flex items-center space-x-2">
											<Icon icon="solar:briefcase-bold-duotone" className="h-4 w-4" />
											<span>Work Information</span>
										</CardTitle>
									</CardHeader>
									<CardContent className="space-y-3">
										<div>
											<Label className="text-xs font-medium text-muted-foreground">Position</Label>
											<p className="text-sm font-medium">{selectedStaff.position}</p>
										</div>
										<div>
											<Label className="text-xs font-medium text-muted-foreground">Department</Label>
											<p className="text-sm font-medium">
												{selectedStaff.departmentName || selectedStaff.department || "No department assigned"}
												{selectedStaff.departmentCode && (
													<span className="text-muted-foreground ml-2">({selectedStaff.departmentCode})</span>
												)}
											</p>
											{selectedStaff.departmentId && (
												<p className="text-xs text-muted-foreground mt-1">
													Department ID: {selectedStaff.departmentId}
												</p>
											)}
										</div>
										<div>
											<Label className="text-xs font-medium text-muted-foreground">Role</Label>
											<div className="flex items-center space-x-2">
												<Badge variant={roleColors[selectedStaff.role as keyof typeof roleColors]}>
													{getRoleLabel(selectedStaff.role)}
												</Badge>
												{isLoadingRoles ? (
													<span className="text-xs text-muted-foreground">- Loading role description...</span>
												) : (
													(() => {
														const roleInfo = roles.find((role) => role.name === selectedStaff.role);
														if (roleInfo?.description) {
															return <span className="text-xs text-muted-foreground">- {roleInfo.description}</span>;
														} else if (roles.length === 0) {
															return (
																<span className="text-xs text-muted-foreground">- Role description not available</span>
															);
														}
														return null;
													})()
												)}
											</div>
										</div>
										<div>
											<Label className="text-xs font-medium text-muted-foreground">Control Panel</Label>
											<p className="text-sm font-medium">
												{selectedStaff.controlPanel ? (
													CONTROL_PANELS.find((p) => p.value === selectedStaff.controlPanel)?.label ||
													selectedStaff.controlPanel
												) : (
													<span className="text-muted-foreground">None assigned</span>
												)}
											</p>
										</div>
										<div>
											<Label className="text-xs font-medium text-muted-foreground">Status</Label>
											<Badge variant={statusColors[selectedStaff.status as keyof typeof statusColors]}>
												{getStatusLabel(selectedStaff.status)}
											</Badge>
										</div>
									</CardContent>
								</Card>

								{/* Account Information */}
								<Card>
									<CardHeader className="pb-3">
										<CardTitle className="text-lg flex items-center space-x-2">
											<Icon icon="solar:calendar-bold-duotone" className="h-4 w-4" />
											<span>Account Information</span>
										</CardTitle>
									</CardHeader>
									<CardContent className="space-y-3">
										<div>
											<Label className="text-xs font-medium text-muted-foreground">Join Date (Created At)</Label>
											<p className="text-sm font-medium">
												{selectedStaff.createdAt
													? new Date(selectedStaff.createdAt).toLocaleDateString("en-US", {
															year: "numeric",
															month: "long",
															day: "numeric",
															hour: "2-digit",
															minute: "2-digit",
														})
													: "Not available"}
											</p>
										</div>
										<div>
											<Label className="text-xs font-medium text-muted-foreground">Last Login</Label>
											<p className="text-sm font-medium">
												{selectedStaff.lastLogin
													? new Date(selectedStaff.lastLogin).toLocaleDateString("en-US", {
															year: "numeric",
															month: "long",
															day: "numeric",
															hour: "2-digit",
															minute: "2-digit",
														})
													: "Never logged in"}
											</p>
										</div>
										<div>
											<Label className="text-xs font-medium text-muted-foreground">Account Created</Label>
											<p className="text-sm font-medium">
												{selectedStaff.createdAt
													? new Date(selectedStaff.createdAt).toLocaleDateString("en-US", {
															year: "numeric",
															month: "long",
															day: "numeric",
														})
													: "Not available"}
											</p>
										</div>
										<div>
											<Label className="text-xs font-medium text-muted-foreground">Last Updated</Label>
											<p className="text-sm font-medium">
												{selectedStaff.updatedAt
													? new Date(selectedStaff.updatedAt).toLocaleDateString("en-US", {
															year: "numeric",
															month: "long",
															day: "numeric",
														})
													: "Not available"}
											</p>
										</div>
									</CardContent>
								</Card>

								{/* Password Information */}
								<Card>
									<CardHeader className="pb-3">
										<CardTitle className="text-lg flex items-center space-x-2">
											<Icon icon="solar:lock-password-bold-duotone" className="h-4 w-4" />
											<span>Password Information</span>
										</CardTitle>
									</CardHeader>
									<CardContent className="space-y-3">
										<div>
											<Label className="text-xs font-medium text-muted-foreground">Password Status</Label>
											<div className="flex items-center space-x-2">
												<Badge variant={selectedStaff.hasPassword ? "default" : "secondary"}>
													{selectedStaff.hasPassword ? "Set" : "Not Set"}
												</Badge>
												{selectedStaff.passwordStrength && (
													<Badge variant="outline" className="text-xs">
														{selectedStaff.passwordStrength}
													</Badge>
												)}
											</div>
										</div>
										<div>
											<Label className="text-xs font-medium text-muted-foreground">Password Last Changed</Label>
											<p className="text-sm font-medium">
												{selectedStaff.passwordLastChanged
													? new Date(selectedStaff.passwordLastChanged).toLocaleDateString("en-US", {
															year: "numeric",
															month: "long",
															day: "numeric",
														})
													: "Not available"}
											</p>
										</div>
										<div className="pt-2">
											<Button
												variant="outline"
												size="sm"
												onClick={() => handleResetPassword(selectedStaff)}
												className="w-full"
											>
												<Icon icon="solar:refresh-bold-duotone" className="mr-2 h-4 w-4" />
												Reset Password
											</Button>
										</div>
									</CardContent>
								</Card>
							</div>

							{/* Notes Section */}
							{selectedStaff.notes && (
								<Card>
									<CardHeader className="pb-3">
										<CardTitle className="text-lg flex items-center space-x-2">
											<Icon icon="solar:notes-bold-duotone" className="h-4 w-4" />
											<span>Additional Notes</span>
										</CardTitle>
									</CardHeader>
									<CardContent>
										<p className="text-sm text-muted-foreground leading-relaxed">{selectedStaff.notes}</p>
									</CardContent>
								</Card>
							)}

							{/* Action Buttons */}
							<div className="flex justify-end space-x-2 pt-4 border-t">
								<Button variant="outline" onClick={() => setIsViewDialogOpen(false)}>
									<Icon icon="solar:close-bold-duotone" className="mr-2 h-4 w-4" />
									Close
								</Button>
								<Button
									onClick={() => {
										setIsViewDialogOpen(false);
										handleEditStaff(selectedStaff);
									}}
								>
									<Icon icon="solar:edit-bold-duotone" className="mr-2 h-4 w-4" />
									Edit Staff
								</Button>
							</div>
						</div>
					)}
				</DialogContent>
			</Dialog>

			{/* Edit Staff Dialog */}
			<Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
				<DialogContent className="max-w-2xl">
					<DialogHeader>
						<DialogTitle>Edit Staff Member</DialogTitle>
						<DialogDescription>
							Update the details for {selectedStaff?.firstName} {selectedStaff?.lastName}
						</DialogDescription>
					</DialogHeader>
					{selectedStaff && (
						<div className="space-y-4">
							<div className="grid grid-cols-2 gap-4">
								<div className="space-y-2">
									<label htmlFor="edit-firstName">First Name</label>
									<Input id="edit-firstName" defaultValue={selectedStaff.firstName} placeholder="Enter first name" />
								</div>
								<div className="space-y-2">
									<label htmlFor="edit-lastName">Last Name</label>
									<Input id="edit-lastName" defaultValue={selectedStaff.lastName} placeholder="Enter last name" />
								</div>
								<div className="space-y-2">
									<label htmlFor="edit-email">Email</label>
									<Input id="edit-email" type="email" defaultValue={selectedStaff.email} placeholder="Enter email" />
								</div>
								<div className="space-y-2">
									<label htmlFor="edit-phone">Phone</label>
									<Input id="edit-phone" defaultValue={selectedStaff.phone} placeholder="Enter phone" />
								</div>
								<div className="space-y-2">
									<label htmlFor="edit-department">Department</label>
									<Select defaultValue={selectedStaff.department}>
										<SelectTrigger>
											<SelectValue placeholder="Select department" />
										</SelectTrigger>
										<SelectContent>
											<SelectItem value="Engineering">Engineering</SelectItem>
											<SelectItem value="Marketing">Marketing</SelectItem>
											<SelectItem value="Sales">Sales</SelectItem>
											<SelectItem value="HR">HR</SelectItem>
											<SelectItem value="Finance">Finance</SelectItem>
										</SelectContent>
									</Select>
								</div>
								<div className="space-y-2">
									<label htmlFor="edit-position">Position</label>
									<Input id="edit-position" defaultValue={selectedStaff.position} placeholder="Enter position" />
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

			{/* Full Screen Image Modal */}
			<Dialog open={isImageModalOpen} onOpenChange={setIsImageModalOpen}>
				<DialogContent className="max-w-4xl max-h-[90vh] p-0">
					<div className="relative">
						{/* Close Button */}
						<Button
							variant="ghost"
							size="sm"
							className="absolute top-4 right-4 z-10 bg-black/50 hover:bg-black/70 text-white"
							onClick={() => setIsImageModalOpen(false)}
						>
							<Icon icon="solar:close-circle-bold-duotone" className="h-5 w-5" />
						</Button>

						{/* Image Container */}
						<div className="relative w-full h-[80vh] flex items-center justify-center bg-black">
							{selectedImage && (
								<img
									src={selectedImage}
									alt={selectedStaffName}
									className="max-w-full max-h-full object-contain"
									onClick={(e) => e.stopPropagation()}
								/>
							)}
						</div>

						{/* Image Info */}
						<div className="p-4 bg-background border-t">
							<div className="flex items-center justify-between">
								<div>
									<h3 className="font-semibold">{selectedStaffName}</h3>
									<p className="text-sm text-muted-foreground">Profile Image</p>
								</div>
								<div className="flex items-center space-x-2">
									<Button
										variant="outline"
										size="sm"
										onClick={() => {
											if (selectedImage) {
												const link = document.createElement("a");
												link.href = selectedImage;
												link.download = `${selectedStaffName.replace(/\s+/g, "_")}_profile.jpg`;
												link.click();
											}
										}}
									>
										<Icon icon="solar:download-bold-duotone" className="mr-2 h-4 w-4" />
										Download
									</Button>
									<Button variant="outline" size="sm" onClick={() => setIsImageModalOpen(false)}>
										<Icon icon="solar:close-bold-duotone" className="mr-2 h-4 w-4" />
										Close
									</Button>
								</div>
							</div>
						</div>
					</div>
				</DialogContent>
			</Dialog>

			{/* Password Reset Dialog */}
			<Dialog open={isPasswordResetOpen} onOpenChange={setIsPasswordResetOpen}>
				<DialogContent className="max-w-md">
					<DialogHeader>
						<DialogTitle className="flex items-center space-x-2">
							<Icon icon="solar:lock-password-bold-duotone" className="h-5 w-5" />
							<span>Reset Password</span>
						</DialogTitle>
						<DialogDescription>
							Reset password for {passwordResetStaff?.firstName} {passwordResetStaff?.lastName}
						</DialogDescription>
					</DialogHeader>

					<div className="space-y-4 py-4">
						<div>
							<Label htmlFor="newPassword">New Password</Label>
							<Input
								id="newPassword"
								type="password"
								value={newPassword}
								onChange={(e) => setNewPassword(e.target.value)}
								placeholder="Enter new password"
								disabled={isResettingPassword}
							/>
							<p className="text-xs text-muted-foreground mt-1">Password must be at least 8 characters long</p>
						</div>

						<div>
							<Label htmlFor="confirmPassword">Confirm Password</Label>
							<Input
								id="confirmPassword"
								type="password"
								value={confirmPassword}
								onChange={(e) => setConfirmPassword(e.target.value)}
								placeholder="Confirm new password"
								disabled={isResettingPassword}
							/>
						</div>
					</div>

					<div className="flex justify-end space-x-2">
						<Button variant="outline" onClick={() => setIsPasswordResetOpen(false)} disabled={isResettingPassword}>
							Cancel
						</Button>
						<Button
							onClick={handlePasswordResetSubmit}
							disabled={isResettingPassword || !newPassword || !confirmPassword}
						>
							{isResettingPassword ? (
								<>
									<Icon icon="solar:refresh-bold-duotone" className="mr-2 h-4 w-4 animate-spin" />
									Resetting...
								</>
							) : (
								<>
									<Icon icon="solar:refresh-bold-duotone" className="mr-2 h-4 w-4" />
									Reset Password
								</>
							)}
						</Button>
					</div>
				</DialogContent>
			</Dialog>
		</div>
	);
}
