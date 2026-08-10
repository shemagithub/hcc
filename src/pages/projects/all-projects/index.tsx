import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/ui/dialog";
import { Input } from "@/ui/input";
import { Progress } from "@/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Text, Title } from "@/ui/typography";
import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { toast } from "sonner";
import projectService, { type Project as ProjectType } from "@/api/services/projectService";
import { resolveProjectRouteId } from "@/utils/project-utils";

type Project = ProjectType;

const statusMap: Record<string, string> = {
	planning: "Planning",
	ongoing: "Ongoing",
	near_completion: "Near Completion",
	completed: "Completed",
	overdue: "Overdue",
	on_hold: "On Hold",
	cancelled: "Cancelled",
};

const priorityMap: Record<string, string> = {
	low: "Low",
	medium: "Medium",
	high: "High",
	critical: "Critical",
};

const statusOptions = ["All", "Ongoing", "Completed", "Overdue", "Planning", "Near Completion"];
const priorityOptions = ["All", "High", "Medium", "Low"];

export default function AllProjects() {
	const navigate = useNavigate();
	const [searchTerm, setSearchTerm] = useState("");
	const [statusFilter, setStatusFilter] = useState("All");
	const [priorityFilter, setPriorityFilter] = useState("All");
	const [managerFilter, setManagerFilter] = useState("All");
	const [currentPage, setCurrentPage] = useState(1);
	const [projects, setProjects] = useState<Project[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [stats, setStats] = useState({
		total: 0,
		totalBudget: 0,
		totalSpent: 0,
		planning: 0,
		ongoing: 0,
		nearCompletion: 0,
		completed: 0,
		overdue: 0,
		onHold: 0,
	});
	const itemsPerPage = 5;

	// Delete confirmation state
	const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
	const [projectToDelete, setProjectToDelete] = useState<Project | null>(null);
	const [isDeleting, setIsDeleting] = useState(false);

	// Load projects from API
	useEffect(() => {
		loadProjects();
	}, [statusFilter, priorityFilter, searchTerm, currentPage]);

	const loadProjects = async () => {
		try {
			setIsLoading(true);
			const params: any = {
				page: currentPage,
				limit: 100,
			};

			if (statusFilter !== "All") {
				// Map frontend status to backend status
				const statusMapReverse: Record<string, string> = {
					Ongoing: "ongoing",
					Completed: "completed",
					Overdue: "overdue",
					Planning: "planning",
					"Near Completion": "near_completion",
				};
				params.status = statusMapReverse[statusFilter] || statusFilter.toLowerCase();
			}

			if (priorityFilter !== "All") {
				params.priority = priorityFilter.toLowerCase();
			}

			if (searchTerm) {
				params.search = searchTerm;
			}

			const response = await projectService.getProjects(params);
			setProjects(response?.data || []);

			if (response?.stats) {
				setStats(response.stats);
			}
		} catch (error: any) {
			console.error("Error loading projects:", error);
			toast.error(error.message || "Failed to load projects");
			setProjects([]);
		} finally {
			setIsLoading(false);
		}
	};

	// Get unique managers for filter
	const managerOptions = ["All", ...Array.from(new Set(projects.map((p) => p.manager)))];

	// Filter projects based on search and manager filter (client-side for manager)
	const filteredProjects = projects.filter((project) => {
		const matchesSearch =
			!searchTerm ||
			project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
			project.client.toLowerCase().includes(searchTerm.toLowerCase()) ||
			project.manager.toLowerCase().includes(searchTerm.toLowerCase());

		const matchesManager = managerFilter === "All" || project.manager === managerFilter;

		return matchesSearch && matchesManager;
	});

	// Pagination
	const totalPages = Math.ceil(filteredProjects.length / itemsPerPage);
	const startIndex = (currentPage - 1) * itemsPerPage;
	const paginatedProjects = filteredProjects.slice(startIndex, startIndex + itemsPerPage);

	const formatCurrency = (amount: number) => {
		return new Intl.NumberFormat("en-US", {
			style: "currency",
			currency: "USD",
			minimumFractionDigits: 0,
		}).format(amount);
	};

	const getStatusColor = (status: string) => {
		const displayStatus = statusMap[status] || status;
		switch (displayStatus) {
			case "Ongoing":
				return "bg-blue-100 text-blue-800";
			case "Completed":
				return "bg-green-100 text-green-800";
			case "Overdue":
				return "bg-red-100 text-red-800";
			case "Planning":
				return "bg-yellow-100 text-yellow-800";
			case "Near Completion":
				return "bg-purple-100 text-purple-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getPriorityColor = (priority: string) => {
		const displayPriority = priorityMap[priority] || priority;
		switch (displayPriority) {
			case "High":
			case "Critical":
				return "bg-red-100 text-red-800";
			case "Medium":
				return "bg-yellow-100 text-yellow-800";
			case "Low":
				return "bg-green-100 text-green-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	// Handle view project
	const handleViewProject = (project: Project) => {
		const idToUse = project.dbId || project.id;
		navigate(`/projects/${idToUse}?tab=view`);
	};

	const handleManageProject = (project: Project) => {
		const routeId = resolveProjectRouteId(project);
		if (routeId) {
			navigate(`/projects/implementation/${routeId}`);
		}
	};

	// Handle edit project
	const handleEditProject = (project: Project) => {
		const idToUse = project.dbId || project.id;
		navigate(`/projects/${idToUse}?tab=edit`);
	};

	// Handle delete project
	const handleDeleteClick = (project: Project) => {
		setProjectToDelete(project);
		setShowDeleteConfirm(true);
	};

	const handleConfirmDelete = async () => {
		if (!projectToDelete) return;

		try {
			setIsDeleting(true);
			const idToUse = projectToDelete.dbId || projectToDelete.id;
			await projectService.deleteProject(idToUse);
			toast.success("Project deleted successfully");
			setShowDeleteConfirm(false);
			setProjectToDelete(null);
			await loadProjects(); // Reload the list
		} catch (error: any) {
			console.error("Error deleting project:", error);
			toast.error(error.message || "Failed to delete project");
		} finally {
			setIsDeleting(false);
		}
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<Title as="h1" className="text-3xl font-bold">
						All Projects
					</Title>
					<Text className="text-muted-foreground">
						Manage and track all your construction and infrastructure projects
					</Text>
				</div>
				<Button className="flex items-center gap-2">
					<Icon icon="solar:add-circle-bold-duotone" size={20} />
					Create New Project
				</Button>
			</div>

			{/* Stats Cards */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
				<Card>
					<CardContent className="p-4">
						<div className="flex items-center gap-2">
							<Icon icon="solar:folder-bold-duotone" size={24} className="text-blue-500" />
							<div>
								<Text className="text-2xl font-bold">{stats.total}</Text>
								<Text variant="body2" className="text-muted-foreground">
									Total Projects
								</Text>
							</div>
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="p-4">
						<div className="flex items-center gap-2">
							<Icon icon="solar:play-circle-bold-duotone" size={24} className="text-green-500" />
							<div>
								<Text className="text-2xl font-bold">{stats.ongoing}</Text>
								<Text variant="body2" className="text-muted-foreground">
									Ongoing
								</Text>
							</div>
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="p-4">
						<div className="flex items-center gap-2">
							<Icon icon="solar:check-circle-bold-duotone" size={24} className="text-purple-500" />
							<div>
								<Text className="text-2xl font-bold">{stats.completed}</Text>
								<Text variant="body2" className="text-muted-foreground">
									Completed
								</Text>
							</div>
						</div>
					</CardContent>
				</Card>
				<Card>
					<CardContent className="p-4">
						<div className="flex items-center gap-2">
							<Icon icon="solar:clock-circle-bold-duotone" size={24} className="text-red-500" />
							<div>
								<Text className="text-2xl font-bold">{stats.overdue}</Text>
								<Text variant="body2" className="text-muted-foreground">
									Overdue
								</Text>
							</div>
						</div>
					</CardContent>
				</Card>
			</div>

			{/* Filters and Search */}
			<Card>
				<CardContent className="p-4">
					<div className="flex flex-col md:flex-row gap-4">
						<div className="flex-1">
							<Input
								placeholder="Search projects by name, client, or manager..."
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
								className="w-full"
							/>
						</div>
						<Select value={statusFilter} onValueChange={setStatusFilter}>
							<SelectTrigger className="w-full md:w-40">
								<SelectValue placeholder="Status" />
							</SelectTrigger>
							<SelectContent>
								{statusOptions.map((status) => (
									<SelectItem key={status} value={status}>
										{status}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<Select value={priorityFilter} onValueChange={setPriorityFilter}>
							<SelectTrigger className="w-full md:w-40">
								<SelectValue placeholder="Priority" />
							</SelectTrigger>
							<SelectContent>
								{priorityOptions.map((priority) => (
									<SelectItem key={priority} value={priority}>
										{priority}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<Select value={managerFilter} onValueChange={setManagerFilter}>
							<SelectTrigger className="w-full md:w-40">
								<SelectValue placeholder="Manager" />
							</SelectTrigger>
							<SelectContent>
								{managerOptions.map((manager) => (
									<SelectItem key={manager} value={manager}>
										{manager}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
				</CardContent>
			</Card>

			{/* Projects Table */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:list-bold-duotone" size={20} />
						Projects ({filteredProjects.length})
					</CardTitle>
				</CardHeader>
				<CardContent>
					<div className="overflow-x-auto">
						<Table>
							<TableHeader>
								<TableRow>
									<TableHead>Project Name</TableHead>
									<TableHead>Client</TableHead>
									<TableHead>Manager</TableHead>
									<TableHead>Status</TableHead>
									<TableHead>Progress</TableHead>
									<TableHead>Budget</TableHead>
									<TableHead>Priority</TableHead>
									<TableHead>Actions</TableHead>
								</TableRow>
							</TableHeader>
							<TableBody>
								{isLoading ? (
									<TableRow>
										<TableCell colSpan={8} className="text-center py-8">
											Loading projects...
										</TableCell>
									</TableRow>
								) : paginatedProjects.length === 0 ? (
									<TableRow>
										<TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
											No projects found
										</TableCell>
									</TableRow>
								) : (
									paginatedProjects.map((project) => (
										<TableRow key={project.id}>
											<TableCell>
												<div>
													<Text className="font-semibold">{project.name}</Text>
													<Text variant="body2" className="text-muted-foreground">
														{project.startDate} - {project.endDate}
													</Text>
												</div>
											</TableCell>
											<TableCell>
												<Text>{project.client}</Text>
											</TableCell>
											<TableCell>
												<Text>{project.manager}</Text>
											</TableCell>
											<TableCell>
												<Badge className={getStatusColor(project.status)}>
													{statusMap[project.status] || project.status}
												</Badge>
											</TableCell>
											<TableCell>
												<div className="space-y-1">
													<Progress value={project.progress} className="h-2" />
													<Text variant="body2" className="text-muted-foreground">
														{project.progress}%
													</Text>
												</div>
											</TableCell>
											<TableCell>
												<div>
													<Text className="font-medium">{formatCurrency(project.budget)}</Text>
													<Text variant="body2" className="text-muted-foreground">
														Spent: {formatCurrency(project.spent)}
													</Text>
												</div>
											</TableCell>
											<TableCell>
												<Badge className={getPriorityColor(project.priority)}>
													{priorityMap[project.priority] || project.priority}
												</Badge>
											</TableCell>
											<TableCell>
												<div className="flex items-center gap-2">
													<Button
														variant="default"
														size="sm"
														onClick={() => handleManageProject(project)}
														title="Manage implementation"
													>
														<Icon icon="solar:settings-bold-duotone" size={16} className="mr-1" />
														Manage
													</Button>
													<Button
														variant="ghost"
														size="sm"
														onClick={() => handleViewProject(project)}
														title="View Project"
													>
														<Icon icon="solar:eye-bold-duotone" size={16} />
													</Button>
													<Button
														variant="ghost"
														size="sm"
														onClick={() => handleEditProject(project)}
														title="Edit Project"
													>
														<Icon icon="solar:pen-bold-duotone" size={16} />
													</Button>
													<Button
														variant="ghost"
														size="sm"
														onClick={() => handleDeleteClick(project)}
														title="Delete Project"
														className="text-destructive hover:text-destructive"
													>
														<Icon icon="solar:trash-bin-trash-bold-duotone" size={16} />
													</Button>
												</div>
											</TableCell>
										</TableRow>
									))
								)}
							</TableBody>
						</Table>
					</div>

					{/* Pagination */}
					{totalPages > 1 && (
						<div className="flex items-center justify-between mt-4">
							<Text variant="body2" className="text-muted-foreground">
								Showing {startIndex + 1} to {Math.min(startIndex + itemsPerPage, filteredProjects.length)} of{" "}
								{filteredProjects.length} projects
							</Text>
							<div className="flex items-center gap-2">
								<Button
									variant="outline"
									size="sm"
									onClick={() => setCurrentPage((prev) => Math.max(prev - 1, 1))}
									disabled={currentPage === 1}
								>
									<Icon icon="solar:arrow-left-bold-duotone" size={16} />
									Previous
								</Button>
								<div className="flex items-center gap-1">
									{Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
										<Button
											key={page}
											variant={currentPage === page ? "default" : "outline"}
											size="sm"
											onClick={() => setCurrentPage(page)}
											className="w-8 h-8 p-0"
										>
											{page}
										</Button>
									))}
								</div>
								<Button
									variant="outline"
									size="sm"
									onClick={() => setCurrentPage((prev) => Math.min(prev + 1, totalPages))}
									disabled={currentPage === totalPages}
								>
									Next
									<Icon icon="solar:arrow-right-bold-duotone" size={16} />
								</Button>
							</div>
						</div>
					)}
				</CardContent>
			</Card>

			{/* Delete Confirmation Dialog */}
			<Dialog open={showDeleteConfirm} onOpenChange={setShowDeleteConfirm}>
				<DialogContent>
					<DialogHeader>
						<DialogTitle>Delete Project</DialogTitle>
						<DialogDescription>
							Are you sure you want to delete "{projectToDelete?.name}"? This action cannot be undone.
						</DialogDescription>
					</DialogHeader>
					<DialogFooter>
						<Button variant="outline" onClick={() => setShowDeleteConfirm(false)} disabled={isDeleting}>
							Cancel
						</Button>
						<Button variant="destructive" onClick={handleConfirmDelete} disabled={isDeleting}>
							{isDeleting ? "Deleting..." : "Delete"}
						</Button>
					</DialogFooter>
				</DialogContent>
			</Dialog>
		</div>
	);
}
