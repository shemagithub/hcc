import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Badge } from "@/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { toast } from "sonner";
import roleService, { type Role } from "@/api/services/roleService";
import { useConfirm } from "@/components/confirm-dialog";

export default function RolesPage() {
	const navigate = useNavigate();
	const { confirm } = useConfirm();
	const [searchTerm, setSearchTerm] = useState("");
	const [statusFilter, setStatusFilter] = useState<string>("all");
	const [roles, setRoles] = useState<Role[]>([]);
	const [loading, setLoading] = useState(true);
	const [stats, setStats] = useState({
		total: 0,
		active: 0,
		inactive: 0,
	});

	// Load roles on component mount
	useEffect(() => {
		loadRoles();
	}, []);

	// Load roles when filters change
	useEffect(() => {
		const timeoutId = setTimeout(() => {
			loadRoles();
		}, 300); // Debounce search

		return () => clearTimeout(timeoutId);
	}, [searchTerm, statusFilter]);

	const loadRoles = async () => {
		try {
			setLoading(true);
			const response = await roleService.getRoles({
				search: searchTerm || undefined,
				status: statusFilter !== "all" ? statusFilter : undefined,
				limit: 100, // Get all roles for now
			});

			// Role service uses fetch, so response structure is: { success: true, data: Role[], stats: {...} }
			if (response.success) {
				setRoles(response.data || []);
				if (response.stats) {
					setStats(response.stats);
				}
			} else {
				toast.error("Failed to load roles");
				setRoles([]);
			}
		} catch (error: any) {
			console.error("Error loading roles:", error);
			toast.error(error.message || "Error loading roles. Please try again.");
			setRoles([]);
		} finally {
			setLoading(false);
		}
	};

	const filteredRoles = roles.filter((role) => {
		const matchesSearch =
			role.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
			role.description.toLowerCase().includes(searchTerm.toLowerCase());
		const matchesStatus = statusFilter === "all" || role.status === statusFilter;
		return matchesSearch && matchesStatus;
	});

	const handleEditRole = (role: Role) => {
		navigate(`/teams/roles/edit/${role.id}`);
	};

	const handleViewRole = (role: Role) => {
		// Open a modal or navigate to a view page
		toast.info(`Viewing ${role.name} details`);
	};

	const handleDeleteRole = async (role: Role) => {
		if (role.isSystem) {
			toast.error("System roles cannot be deleted. Deactivate the role instead.");
			return;
		}
		if ((role.userCount || 0) > 0) {
			toast.error(`Cannot delete "${role.name}" while ${role.userCount} staff member(s) are assigned.`);
			return;
		}

		if (!(await confirm(`Are you sure you want to delete ${role.name}? This action cannot be undone.`))) {
			return;
		}
		try {
			const response = await roleService.deleteRole(role.id);
			if (response.success) {
				toast.success(`${role.name} has been deleted successfully`);
				// Reload roles
				loadRoles();
			} else {
				toast.error(response.message || "Failed to delete role");
			}
		} catch (error) {
			console.error("Error deleting role:", error);
			toast.error("Error deleting role. Please try again.");
		}
	};

	const handleToggleStatus = async (role: Role) => {
		const newStatus = role.status === "active" ? "inactive" : "active";
		try {
			const response = await roleService.updateRole(role.id, {
				status: newStatus,
			});
			if (response.success) {
				toast.success(`${role.name} status changed to ${newStatus}`);
				// Reload roles
				loadRoles();
			} else {
				toast.error(response.message || "Failed to update role status");
			}
		} catch (error) {
			console.error("Error updating role status:", error);
			toast.error("Error updating role status. Please try again.");
		}
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold tracking-tight">Roles Management</h1>
					<p className="text-muted-foreground">View, edit, update, and manage all system roles and permissions</p>
				</div>
				<div className="flex space-x-2">
					<Button onClick={() => navigate("/teams/roles/create")}>
						<Icon icon="solar:add-circle-bold-duotone" className="mr-2 h-4 w-4" />
						Create New Role
					</Button>
				</div>
			</div>

			{/* Stats Cards */}
			<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Roles</CardTitle>
						<Icon icon="solar:shield-check-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{stats.total}</div>
						<p className="text-xs text-muted-foreground">{stats.active} active roles</p>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Active Roles</CardTitle>
						<Icon icon="solar:check-circle-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{stats.active}</div>
						<p className="text-xs text-muted-foreground">Currently in use</p>
					</CardContent>
				</Card>
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Inactive Roles</CardTitle>
						<Icon icon="solar:pause-circle-bold-duotone" className="h-4 w-4 text-muted-foreground" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold">{stats.inactive}</div>
						<p className="text-xs text-muted-foreground">Temporarily disabled</p>
					</CardContent>
				</Card>
			</div>

			{/* Filters */}
			<Card>
				<CardHeader>
					<CardTitle>Role Management</CardTitle>
					<CardDescription>
						Search and filter roles. Use the action buttons to view, edit, update status, or delete roles directly from
						the table.
					</CardDescription>
				</CardHeader>
				<CardContent>
					<div className="flex flex-col sm:flex-row gap-4">
						<div className="flex-1">
							<Label htmlFor="search">Search Roles</Label>
							<Input
								id="search"
								placeholder="Search by name or description..."
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
							/>
						</div>
						<div className="sm:w-48">
							<Label htmlFor="status">Filter by Status</Label>
							<Select value={statusFilter} onValueChange={setStatusFilter}>
								<SelectTrigger>
									<SelectValue placeholder="All statuses" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">All Statuses</SelectItem>
									<SelectItem value="active">Active Only</SelectItem>
									<SelectItem value="inactive">Inactive Only</SelectItem>
								</SelectContent>
							</Select>
						</div>
					</div>
				</CardContent>
			</Card>

			{/* Roles Table */}
			<Card>
				<CardHeader>
					<CardTitle>All Roles</CardTitle>
					<CardDescription>
						{filteredRoles.length} role{filteredRoles.length !== 1 ? "s" : ""} found. Click the action buttons to manage
						each role.
					</CardDescription>
				</CardHeader>
				<CardContent>
					{loading ? (
						<div className="flex items-center justify-center py-8">
							<div className="flex items-center space-x-2">
								<Icon icon="solar:loading-bold-duotone" className="h-6 w-6 animate-spin" />
								<span>Loading roles...</span>
							</div>
						</div>
					) : (
						<div className="rounded-md border">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Role</TableHead>
										<TableHead>Users</TableHead>
										<TableHead>Status</TableHead>
										<TableHead>Created</TableHead>
										<TableHead className="text-right">Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{filteredRoles.map((role) => (
										<TableRow key={role.id}>
											<TableCell>
												<div>
													<div className="font-medium">{role.name}</div>
													<div className="text-sm text-muted-foreground">{role.description}</div>
												</div>
											</TableCell>
											<TableCell>
												<div className="flex items-center space-x-1">
													<Icon
														icon="solar:users-group-rounded-bold-duotone"
														className="h-4 w-4 text-muted-foreground"
													/>
													<span>{role.userCount}</span>
												</div>
											</TableCell>
											<TableCell>
												<Badge
													variant={role.status === "active" ? "default" : "secondary"}
													className={
														role.status === "active"
															? "bg-green-100 text-green-800 hover:bg-green-100"
															: "bg-gray-100 text-gray-800 hover:bg-gray-100"
													}
												>
													{role.status}
												</Badge>
											</TableCell>
											<TableCell>{new Date(role.createdAt).toLocaleDateString()}</TableCell>
											<TableCell className="text-right">
												<div className="flex justify-end space-x-1">
													<Button variant="outline" size="sm" onClick={() => handleViewRole(role)} title="View Details">
														<Icon icon="solar:eye-bold-duotone" className="h-4 w-4" />
													</Button>
													<Button variant="outline" size="sm" onClick={() => handleEditRole(role)} title="Edit Role">
														<Icon icon="solar:pen-bold-duotone" className="h-4 w-4" />
													</Button>
													<Button
														variant="outline"
														size="sm"
														onClick={() => handleToggleStatus(role)}
														title={`${role.status === "active" ? "Deactivate" : "Activate"} Role`}
													>
														<Icon
															icon={
																role.status === "active"
																	? "solar:pause-circle-bold-duotone"
																	: "solar:play-circle-bold-duotone"
															}
															className="h-4 w-4"
														/>
													</Button>
													{!(role.isSystem || (role.userCount || 0) > 0) ? (
														<Button
															variant="outline"
															size="sm"
															onClick={() => handleDeleteRole(role)}
															title="Delete Role"
															className="text-destructive hover:text-destructive"
														>
															<Icon icon="solar:trash-bin-trash-bold-duotone" className="h-4 w-4" />
														</Button>
													) : (
														<Button variant="outline" size="sm" disabled title="Protected system role or role in use">
															<Icon icon="solar:lock-bold-duotone" className="h-4 w-4" />
														</Button>
													)}
												</div>
											</TableCell>
										</TableRow>
									))}
								</TableBody>
							</Table>
						</div>
					)}
				</CardContent>
			</Card>
		</div>
	);
}
