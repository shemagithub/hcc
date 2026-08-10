import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Text, Title } from "@/ui/typography";
import { Progress } from "@/ui/progress";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Label } from "@/ui/label";
import { Textarea } from "@/ui/textarea";
import { Avatar, AvatarFallback, AvatarImage } from "@/ui/avatar";
import { useState, useEffect } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import taskService, { type Task, type CreateTaskRequest } from "@/api/services/taskService";
import projectService, { type Project } from "@/api/services/projectService";
import staffService, { type StaffUser } from "@/api/services/staffService";
import { useConfirm } from "@/components/confirm-dialog";
import { IMPLEMENTATION_PHASES, taskBelongsToPhase } from "@/constants/implementation-phases";

const statusOptions = ["all", "pending", "in_progress", "completed", "overdue", "cancelled"];
const priorityOptions = ["all", "low", "medium", "high", "urgent"];

export default function TaskManagement() {
	const { confirm } = useConfirm();
	const [searchParams] = useSearchParams();
	const [searchTerm, setSearchTerm] = useState("");
	const [projectFilter, setProjectFilter] = useState<string>(searchParams.get("projectId") || "all");
	const [phaseFilter, setPhaseFilter] = useState<string>(searchParams.get("phase") || "all");
	const [assigneeFilter, setAssigneeFilter] = useState<string>("all");
	const [statusFilter, setStatusFilter] = useState("all");
	const [priorityFilter, setPriorityFilter] = useState("all");
	const [showAddTask, setShowAddTask] = useState(false);
	const [showEditTask, setShowEditTask] = useState(false);
	const [editingTask, setEditingTask] = useState<Task | null>(null);
	const [isLoadingTasks, setIsLoadingTasks] = useState(false);
	const [isLoadingProjects, setIsLoadingProjects] = useState(false);
	const [isLoadingStaff, setIsLoadingStaff] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [tasks, setTasks] = useState<Task[]>([]);
	const [projects, setProjects] = useState<Project[]>([]);
	const [staffMembers, setStaffMembers] = useState<StaffUser[]>([]);
	const [stats, setStats] = useState({ total: 0, pending: 0, inProgress: 0, completed: 0, overdue: 0, cancelled: 0 });

	const [newTask, setNewTask] = useState<CreateTaskRequest>({
		title: "",
		description: "",
		projectId: undefined,
		assigneeId: undefined,
		assigneeIds: [],
		status: "pending",
		priority: "medium",
		startDate: "",
		dueDate: "",
		progress: 0,
		dependencies: [],
		tags: [],
	});

	// Load tasks
	const loadTasks = async () => {
		try {
			setIsLoadingTasks(true);
			const response = await taskService.getTasks({ limit: 100 });
			if (response.success && response.data) {
				setTasks(response.data);
				if (response.stats) {
					setStats(response.stats);
				}
			}
		} catch (error: any) {
			console.error("Error loading tasks:", error);
			toast.error(error.message || "Failed to load tasks");
		} finally {
			setIsLoadingTasks(false);
		}
	};

	// Load projects
	const loadProjects = async () => {
		try {
			setIsLoadingProjects(true);
			const response = await projectService.getProjects({ limit: 100 });
			if (response.success && response.data) {
				setProjects(response.data);
			}
		} catch (error: any) {
			console.error("Error loading projects:", error);
			toast.error(error.message || "Failed to load projects");
		} finally {
			setIsLoadingProjects(false);
		}
	};

	// Load staff members
	const loadStaffMembers = async () => {
		try {
			setIsLoadingStaff(true);
			const response = await staffService.getStaffList({ limit: 100 });

			if (response && typeof response === "object") {
				if ("success" in response && (response as any).success) {
					const backendResponse = response as any;
					const staffData = backendResponse.data;
					if (Array.isArray(staffData)) {
						setStaffMembers(staffData);
					}
				} else if (Array.isArray(response)) {
					setStaffMembers(response);
				}
			}
		} catch (error: any) {
			console.error("Error loading staff members:", error);
			toast.error(error.message || "Failed to load staff members");
		} finally {
			setIsLoadingStaff(false);
		}
	};

	useEffect(() => {
		loadTasks();
		loadProjects();
		loadStaffMembers();
	}, []);

	// Filter tasks based on search and filters
	const filteredTasks = tasks.filter((task) => {
		const matchesSearch =
			task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
			task.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
			task.assigneeName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
			(task.assigneeFirstName &&
				task.assigneeLastName &&
				`${task.assigneeFirstName} ${task.assigneeLastName}`.toLowerCase().includes(searchTerm.toLowerCase()));

		const matchesProject = projectFilter === "all" || task.projectId?.toString() === projectFilter;
		const matchesAssignee = assigneeFilter === "all" || task.assigneeId?.toString() === assigneeFilter;
		const matchesStatus = statusFilter === "all" || task.status === statusFilter;
		const matchesPriority = priorityFilter === "all" || task.priority === priorityFilter;
		const matchesPhase = phaseFilter === "all" || taskBelongsToPhase(task, phaseFilter);

		return matchesSearch && matchesProject && matchesAssignee && matchesStatus && matchesPriority && matchesPhase;
	});

	const getStatusColor = (status: string) => {
		switch (status) {
			case "completed":
				return "bg-green-100 text-green-800";
			case "in_progress":
				return "bg-blue-100 text-blue-800";
			case "pending":
				return "bg-yellow-100 text-yellow-800";
			case "overdue":
				return "bg-red-100 text-red-800";
			case "cancelled":
				return "bg-gray-100 text-gray-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getStatusLabel = (status: string) => {
		switch (status) {
			case "completed":
				return "Completed";
			case "in_progress":
				return "In Progress";
			case "pending":
				return "Pending";
			case "overdue":
				return "Overdue";
			case "cancelled":
				return "Cancelled";
			default:
				return status;
		}
	};

	const getPriorityColor = (priority: string) => {
		switch (priority) {
			case "urgent":
				return "bg-red-100 text-red-800";
			case "high":
				return "bg-orange-100 text-orange-800";
			case "medium":
				return "bg-yellow-100 text-yellow-800";
			case "low":
				return "bg-green-100 text-green-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getPriorityLabel = (priority: string) => {
		switch (priority) {
			case "urgent":
				return "Urgent";
			case "high":
				return "High";
			case "medium":
				return "Medium";
			case "low":
				return "Low";
			default:
				return priority;
		}
	};

	const isOverdue = (dueDate: string) => {
		return new Date(dueDate) < new Date();
	};

	const handleCreateTask = async () => {
		if (!newTask.title || !newTask.dueDate) {
			toast.error("Please fill in required fields: Title and Due Date");
			return;
		}

		// Validate dates
		if (newTask.startDate && newTask.dueDate && new Date(newTask.startDate) > new Date(newTask.dueDate)) {
			toast.error("Start date must be before or equal to due date");
			return;
		}

		try {
			setIsSubmitting(true);

			// Prepare assignee IDs and names
			const assigneeIdsArray =
				newTask.assigneeIds && newTask.assigneeIds.length > 0
					? newTask.assigneeIds
					: newTask.assigneeId
						? [newTask.assigneeId]
						: [];

			const assigneeNamesArray =
				assigneeIdsArray.length > 0
					? assigneeIdsArray
							.map((id) => {
								const staff = staffMembers.find((s) => s.id === id);
								return staff ? `${staff.firstName} ${staff.lastName}` : "";
							})
							.filter((name) => name)
					: [];

			// Prepare task data with all fields properly formatted
			const taskData: CreateTaskRequest = {
				title: newTask.title.trim(),
				description: newTask.description && newTask.description.trim() ? newTask.description.trim() : undefined,
				projectId: newTask.projectId && newTask.projectId > 0 ? newTask.projectId : undefined,
				assigneeId: assigneeIdsArray.length > 0 ? assigneeIdsArray[0] : undefined,
				assigneeIds: assigneeIdsArray.length > 0 ? assigneeIdsArray : undefined,
				assigneeName: assigneeNamesArray.length > 0 ? assigneeNamesArray[0] : undefined,
				assigneeNames: assigneeNamesArray.length > 0 ? assigneeNamesArray : undefined,
				status: newTask.status || "pending",
				priority: newTask.priority || "medium",
				startDate: newTask.startDate && newTask.startDate.trim() ? newTask.startDate.trim() : undefined,
				dueDate: newTask.dueDate.trim(),
				progress:
					typeof newTask.progress === "number"
						? Math.max(0, Math.min(100, Math.round(newTask.progress)))
						: typeof newTask.progress === "string" && !isNaN(parseInt(newTask.progress))
							? Math.max(0, Math.min(100, Math.round(parseInt(newTask.progress))))
							: 0,
				estimatedHours: undefined, // Can be added later if needed
				actualHours: undefined, // Can be added later if needed
				dependencies:
					newTask.dependencies && Array.isArray(newTask.dependencies) && newTask.dependencies.length > 0
						? newTask.dependencies.filter((dep) => dep && String(dep).trim())
						: undefined,
				tags:
					newTask.tags && Array.isArray(newTask.tags) && newTask.tags.length > 0
						? newTask.tags.filter((tag) => tag && String(tag).trim())
						: undefined,
			};

			console.log("Creating task with data:", taskData);

			const response = await taskService.createTask(taskData);
			if (response.success) {
				toast.success(response.message || "Task created successfully");
				setShowAddTask(false);
				setNewTask({
					title: "",
					description: "",
					projectId: undefined,
					assigneeId: undefined,
					assigneeIds: [],
					status: "pending",
					priority: "medium",
					startDate: "",
					dueDate: "",
					progress: 0,
					dependencies: [],
					tags: [],
				});
				loadTasks();
			} else {
				toast.error(response.message || "Failed to create task");
			}
		} catch (error: any) {
			console.error("Error creating task:", error);
			toast.error(error.message || "Failed to create task");
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleAssigneeToggle = (memberId: number) => {
		setNewTask((prev) => ({
			...prev,
			assigneeIds: prev.assigneeIds?.includes(memberId)
				? prev.assigneeIds.filter((id) => id !== memberId)
				: [...(prev.assigneeIds || []), memberId],
		}));
	};

	const handleEditTask = (task: Task) => {
		setEditingTask(task);
		setNewTask({
			title: task.title || "",
			description: task.description || "",
			projectId: task.projectId || undefined,
			assigneeId: task.assigneeId || undefined,
			assigneeIds: task.assigneeIds || (task.assigneeId ? [task.assigneeId] : []),
			status: task.status || "pending",
			priority: task.priority || "medium",
			startDate: task.startDate || "",
			dueDate: task.dueDate || "",
			progress: task.progress || 0,
			estimatedHours: task.estimatedHours || undefined,
			actualHours: task.actualHours || undefined,
			dependencies: task.dependencies || [],
			tags: task.tags || [],
		});
		setShowEditTask(true);
	};

	const handleUpdateTask = async () => {
		if (!editingTask || !newTask.title || !newTask.dueDate) {
			toast.error("Please fill in required fields: Title and Due Date");
			return;
		}

		// Validate dates
		if (newTask.startDate && newTask.dueDate && new Date(newTask.startDate) > new Date(newTask.dueDate)) {
			toast.error("Start date must be before or equal to due date");
			return;
		}

		try {
			setIsSubmitting(true);

			// Prepare assignee IDs and names
			const assigneeIdsArray =
				newTask.assigneeIds && newTask.assigneeIds.length > 0
					? newTask.assigneeIds
					: newTask.assigneeId
						? [newTask.assigneeId]
						: [];

			const assigneeNamesArray =
				assigneeIdsArray.length > 0
					? assigneeIdsArray
							.map((id) => {
								const staff = staffMembers.find((s) => s.id === id);
								return staff ? `${staff.firstName} ${staff.lastName}` : "";
							})
							.filter((name) => name)
					: [];

			// Prepare task data with all fields properly formatted
			const taskData = {
				title: newTask.title.trim(),
				description: newTask.description && newTask.description.trim() ? newTask.description.trim() : undefined,
				projectId: newTask.projectId && newTask.projectId > 0 ? newTask.projectId : undefined,
				assigneeId: assigneeIdsArray.length > 0 ? assigneeIdsArray[0] : undefined,
				assigneeIds: assigneeIdsArray.length > 0 ? assigneeIdsArray : undefined,
				assigneeName: assigneeNamesArray.length > 0 ? assigneeNamesArray[0] : undefined,
				assigneeNames: assigneeNamesArray.length > 0 ? assigneeNamesArray : undefined,
				status: newTask.status || "pending",
				priority: newTask.priority || "medium",
				startDate: newTask.startDate && newTask.startDate.trim() ? newTask.startDate.trim() : undefined,
				dueDate: newTask.dueDate.trim(),
				progress:
					typeof newTask.progress === "number"
						? Math.max(0, Math.min(100, Math.round(newTask.progress)))
						: typeof newTask.progress === "string" && !isNaN(parseInt(newTask.progress))
							? Math.max(0, Math.min(100, Math.round(parseInt(newTask.progress))))
							: 0,
				estimatedHours: newTask.estimatedHours || undefined,
				actualHours: newTask.actualHours || undefined,
				dependencies: newTask.dependencies && newTask.dependencies.length > 0 ? newTask.dependencies : undefined,
				tags: newTask.tags && newTask.tags.length > 0 ? newTask.tags : undefined,
			};

			const taskId = editingTask.dbId || editingTask.id;
			const response = await taskService.updateTask(taskId, taskData);

			if (response.success) {
				toast.success(response.message || "Task updated successfully");
				setShowEditTask(false);
				setEditingTask(null);
				setNewTask({
					title: "",
					description: "",
					projectId: undefined,
					assigneeId: undefined,
					assigneeIds: [],
					status: "pending",
					priority: "medium",
					startDate: "",
					dueDate: "",
					progress: 0,
					dependencies: [],
					tags: [],
				});
				loadTasks();
			} else {
				toast.error(response.message || "Failed to update task");
			}
		} catch (error: any) {
			console.error("Error updating task:", error);
			toast.error(error.message || "Failed to update task");
		} finally {
			setIsSubmitting(false);
		}
	};

	const handleDeleteTask = async (taskId: string | number) => {
		if (!(await confirm("Are you sure you want to delete this task?"))) return;

		try {
			const response = await taskService.deleteTask(taskId);
			if (response.success) {
				toast.success(response.message || "Task deleted successfully");
				loadTasks();
			} else {
				toast.error(response.message || "Failed to delete task");
			}
		} catch (error: any) {
			console.error("Error deleting task:", error);
			toast.error(error.message || "Failed to delete task");
		}
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<Title as="h1" className="text-3xl font-bold">
						Task Management
					</Title>
					<Text className="text-muted-foreground">Assign, track, and manage project tasks across all teams</Text>
				</div>
				<Button onClick={() => setShowAddTask(true)} className="flex items-center gap-2">
					<Icon icon="solar:add-circle-bold-duotone" size={20} />
					Add New Task
				</Button>
			</div>

			{/* Stats Cards */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
				<Card>
					<CardContent className="p-4">
						<div className="flex items-center gap-2">
							<Icon icon="solar:list-bold-duotone" size={24} className="text-blue-500" />
							<div>
								<Text className="text-2xl font-bold">{stats.total || tasks.length}</Text>
								<Text variant="body2" className="text-muted-foreground">
									Total Tasks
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
								<Text className="text-2xl font-bold">
									{stats.inProgress || tasks.filter((t) => t.status === "in_progress").length}
								</Text>
								<Text variant="body2" className="text-muted-foreground">
									In Progress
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
								<Text className="text-2xl font-bold">
									{stats.completed || tasks.filter((t) => t.status === "completed").length}
								</Text>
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
								<Text className="text-2xl font-bold">
									{stats.overdue ||
										tasks.filter((t) => t.status === "overdue" || (t.dueDate && isOverdue(t.dueDate))).length}
								</Text>
								<Text variant="body2" className="text-muted-foreground">
									Overdue
								</Text>
							</div>
						</div>
					</CardContent>
				</Card>
			</div>

			{/* Filters */}
			<Card>
				<CardContent className="p-4">
					<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
						<div className="lg:col-span-2">
							<Input
								placeholder="Search tasks..."
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
								className="w-full"
							/>
						</div>
						<Select value={projectFilter} onValueChange={setProjectFilter} disabled={isLoadingProjects}>
							<SelectTrigger>
								<SelectValue placeholder={isLoadingProjects ? "Loading..." : "Project"} />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Projects</SelectItem>
								{projects
									.filter((project) => project.dbId || project.id)
									.map((project) => {
										const projectId = String(project.dbId || project.id);
										return (
											<SelectItem key={projectId} value={projectId}>
												{project.name}
											</SelectItem>
										);
									})}
							</SelectContent>
						</Select>
						<Select value={phaseFilter} onValueChange={setPhaseFilter}>
							<SelectTrigger>
								<SelectValue placeholder="Phase" />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Phases</SelectItem>
								{IMPLEMENTATION_PHASES.map((phase) => (
									<SelectItem key={phase.value} value={phase.value}>
										{phase.shortLabel}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<Select value={assigneeFilter} onValueChange={setAssigneeFilter} disabled={isLoadingStaff}>
							<SelectTrigger>
								<SelectValue placeholder={isLoadingStaff ? "Loading..." : "Assignee"} />
							</SelectTrigger>
							<SelectContent>
								<SelectItem value="all">All Assignees</SelectItem>
								{staffMembers
									.filter((staff) => staff.status === "active")
									.map((staff) => (
										<SelectItem key={staff.id} value={staff.id.toString()}>
											{staff.firstName} {staff.lastName}
										</SelectItem>
									))}
							</SelectContent>
						</Select>
						<Select value={statusFilter} onValueChange={setStatusFilter}>
							<SelectTrigger>
								<SelectValue placeholder="Status" />
							</SelectTrigger>
							<SelectContent>
								{statusOptions.map((status) => (
									<SelectItem key={status} value={status}>
										{status === "all" ? "All Status" : getStatusLabel(status)}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
						<Select value={priorityFilter} onValueChange={setPriorityFilter}>
							<SelectTrigger>
								<SelectValue placeholder="Priority" />
							</SelectTrigger>
							<SelectContent>
								{priorityOptions.map((priority) => (
									<SelectItem key={priority} value={priority}>
										{priority === "all" ? "All Priority" : getPriorityLabel(priority)}
									</SelectItem>
								))}
							</SelectContent>
						</Select>
					</div>
				</CardContent>
			</Card>

			{/* Tasks Table */}
			<Card>
				<CardHeader>
					<CardTitle className="flex items-center gap-2">
						<Icon icon="solar:list-bold-duotone" size={20} />
						Tasks ({filteredTasks.length})
					</CardTitle>
				</CardHeader>
				<CardContent>
					{isLoadingTasks ? (
						<div className="flex items-center justify-center py-8">
							<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin" />
						</div>
					) : (
						<div className="overflow-x-auto">
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Task Name</TableHead>
										<TableHead>Project</TableHead>
										<TableHead>Assignee</TableHead>
										<TableHead>Status</TableHead>
										<TableHead>Priority</TableHead>
										<TableHead>Progress</TableHead>
										<TableHead>Due Date</TableHead>
										<TableHead>Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{filteredTasks.length === 0 ? (
										<TableRow>
											<TableCell colSpan={8} className="text-center py-8">
												<Text className="text-muted-foreground">No tasks found</Text>
											</TableCell>
										</TableRow>
									) : (
										filteredTasks.map((task) => {
											const isTaskOverdue = task.dueDate && isOverdue(task.dueDate) && task.status !== "completed";

											// Handle multiple assignees
											let assigneeDisplay = "Unassigned";
											if (task.assigneeNames && task.assigneeNames.length > 0) {
												assigneeDisplay = task.assigneeNames.join(", ");
											} else if (task.assigneeName) {
												assigneeDisplay = task.assigneeName;
											} else if (task.assigneeFirstName && task.assigneeLastName) {
												assigneeDisplay = `${task.assigneeFirstName} ${task.assigneeLastName}`;
											}

											const project = projects.find(
												(p) => p.dbId === task.projectId || p.id === task.projectId?.toString(),
											);

											return (
												<TableRow key={task.id || task.dbId} className={isTaskOverdue ? "bg-red-50" : ""}>
													<TableCell>
														<div>
															<Text className="font-semibold">{task.title}</Text>
															{task.description && (
																<Text variant="body2" className="text-muted-foreground">
																	{task.description}
																</Text>
															)}
														</div>
													</TableCell>
													<TableCell>
														<Text>{project?.name || "No Project"}</Text>
													</TableCell>
													<TableCell>
														<div className="flex flex-col gap-1">
															<Text className="text-sm">{assigneeDisplay}</Text>
															{task.assigneeIds && task.assigneeIds.length > 1 && (
																<Badge variant="outline" className="text-xs w-fit">
																	{task.assigneeIds.length} assignees
																</Badge>
															)}
														</div>
													</TableCell>
													<TableCell>
														<Badge className={getStatusColor(task.status)}>{getStatusLabel(task.status)}</Badge>
													</TableCell>
													<TableCell>
														<Badge className={getPriorityColor(task.priority)}>{getPriorityLabel(task.priority)}</Badge>
													</TableCell>
													<TableCell>
														<div className="space-y-1">
															<Progress value={task.progress} className="w-20" />
															<Text variant="body2" className="text-muted-foreground">
																{task.progress}%
															</Text>
														</div>
													</TableCell>
													<TableCell>
														<Text className={isTaskOverdue ? "text-red-600 font-semibold" : ""}>
															{task.dueDate ? new Date(task.dueDate).toLocaleDateString() : "N/A"}
														</Text>
													</TableCell>
													<TableCell>
														<div className="flex items-center gap-2">
															<Button variant="ghost" size="sm" title="Edit" onClick={() => handleEditTask(task)}>
																<Icon icon="solar:pen-bold-duotone" size={16} />
															</Button>
															<Button
																variant="ghost"
																size="sm"
																title="Delete"
																onClick={() => handleDeleteTask(task.id || task.dbId!)}
															>
																<Icon icon="solar:trash-bin-trash-bold-duotone" size={16} />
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

			{/* Add Task Dialog */}
			<Dialog open={showAddTask} onOpenChange={setShowAddTask}>
				<DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
					<DialogHeader>
						<DialogTitle>Create New Task</DialogTitle>
						<DialogDescription>Add a new task to track project work</DialogDescription>
					</DialogHeader>
					<div className="space-y-4">
						<div className="space-y-2">
							<Label htmlFor="task-title">Task Title *</Label>
							<Input
								id="task-title"
								value={newTask.title}
								onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
								placeholder="Enter task title"
								required
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="task-description">Description</Label>
							<Textarea
								id="task-description"
								value={newTask.description}
								onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
								placeholder="Enter task description"
								rows={3}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="task-project">Project</Label>
							<Select
								value={newTask.projectId?.toString() || "__none__"}
								onValueChange={(value) =>
									setNewTask({ ...newTask, projectId: value !== "__none__" ? parseInt(value) : undefined })
								}
								disabled={isLoadingProjects}
							>
								<SelectTrigger id="task-project">
									<SelectValue placeholder="Select project" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="__none__">No Project</SelectItem>
									{projects
										.filter((project) => project.dbId || project.id)
										.map((project) => {
											const projectId = String(project.dbId || project.id);
											return (
												<SelectItem key={projectId} value={projectId}>
													{project.name}
												</SelectItem>
											);
										})}
								</SelectContent>
							</Select>
						</div>
						<div className="space-y-2">
							<Label htmlFor="task-assignees">Assignees</Label>
							<div className="border rounded-lg p-3 max-h-48 overflow-y-auto">
								{isLoadingStaff ? (
									<div className="flex items-center justify-center py-4">
										<Icon icon="solar:loading-bold-duotone" className="h-5 w-5 animate-spin" />
									</div>
								) : staffMembers.filter((staff) => staff.status === "active").length === 0 ? (
									<Text className="text-sm text-muted-foreground text-center py-4">No staff members available</Text>
								) : (
									<div className="space-y-2">
										{staffMembers
											.filter((staff) => staff.status === "active")
											.map((member) => {
												const isSelected = newTask.assigneeIds?.includes(member.id) || false;
												return (
													<div
														key={member.id}
														className={`p-3 border rounded-lg cursor-pointer transition-colors ${
															isSelected ? "border-primary bg-primary/10" : "border-gray-200 hover:border-gray-300"
														}`}
														onClick={() => handleAssigneeToggle(member.id)}
													>
														<div className="flex items-center gap-3">
															<div
																className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
																	isSelected ? "border-primary bg-primary" : "border-gray-300"
																}`}
															>
																{isSelected && (
																	<Icon icon="solar:check-bold-duotone" size={12} className="text-primary-foreground" />
																)}
															</div>
															<Avatar className="h-8 w-8">
																<AvatarImage src={member.profileImage || member.avatar} />
																<AvatarFallback>
																	{member.firstName?.[0] || ""}
																	{member.lastName?.[0] || ""}
																</AvatarFallback>
															</Avatar>
															<div className="flex-1">
																<Text className="font-medium text-sm">
																	{member.firstName} {member.lastName}
																</Text>
																<Text variant="body2" className="text-muted-foreground text-xs">
																	{member.position || member.role}
																</Text>
															</div>
														</div>
													</div>
												);
											})}
									</div>
								)}
							</div>
							{newTask.assigneeIds && newTask.assigneeIds.length > 0 && (
								<Text variant="body2" className="text-muted-foreground text-xs">
									{newTask.assigneeIds.length} assignee{newTask.assigneeIds.length !== 1 ? "s" : ""} selected
								</Text>
							)}
						</div>
						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="task-status">Status</Label>
								<Select
									value={newTask.status}
									onValueChange={(value: any) => setNewTask({ ...newTask, status: value })}
								>
									<SelectTrigger id="task-status">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="pending">Pending</SelectItem>
										<SelectItem value="in_progress">In Progress</SelectItem>
										<SelectItem value="completed">Completed</SelectItem>
										<SelectItem value="overdue">Overdue</SelectItem>
										<SelectItem value="cancelled">Cancelled</SelectItem>
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-2">
								<Label htmlFor="task-priority">Priority</Label>
								<Select
									value={newTask.priority}
									onValueChange={(value: any) => setNewTask({ ...newTask, priority: value })}
								>
									<SelectTrigger id="task-priority">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="low">Low</SelectItem>
										<SelectItem value="medium">Medium</SelectItem>
										<SelectItem value="high">High</SelectItem>
										<SelectItem value="urgent">Urgent</SelectItem>
									</SelectContent>
								</Select>
							</div>
						</div>
						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="task-start-date">Start Date</Label>
								<Input
									id="task-start-date"
									type="date"
									value={newTask.startDate}
									onChange={(e) => setNewTask({ ...newTask, startDate: e.target.value })}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="task-due-date">Due Date *</Label>
								<Input
									id="task-due-date"
									type="date"
									value={newTask.dueDate}
									onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
									required
								/>
							</div>
						</div>
						<div className="space-y-2">
							<Label htmlFor="task-progress">Progress (%)</Label>
							<Input
								id="task-progress"
								type="number"
								min="0"
								max="100"
								value={newTask.progress || 0}
								onChange={(e) => {
									const value = e.target.value;
									const numValue = value === "" ? 0 : parseInt(value);
									setNewTask({ ...newTask, progress: isNaN(numValue) ? 0 : Math.max(0, Math.min(100, numValue)) });
								}}
							/>
						</div>
						<div className="flex justify-end gap-2">
							<Button variant="outline" onClick={() => setShowAddTask(false)}>
								Cancel
							</Button>
							<Button onClick={handleCreateTask} disabled={isSubmitting}>
								{isSubmitting ? (
									<>
										<Icon icon="solar:loading-bold-duotone" className="mr-2 h-4 w-4 animate-spin" />
										Creating...
									</>
								) : (
									<>
										<Icon icon="solar:check-circle-bold-duotone" className="mr-2 h-4 w-4" />
										Create Task
									</>
								)}
							</Button>
						</div>
					</div>
				</DialogContent>
			</Dialog>

			{/* Edit Task Dialog */}
			<Dialog open={showEditTask} onOpenChange={setShowEditTask}>
				<DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
					<DialogHeader>
						<DialogTitle>Edit Task</DialogTitle>
						<DialogDescription>Update task information</DialogDescription>
					</DialogHeader>
					<div className="space-y-4">
						<div className="space-y-2">
							<Label htmlFor="edit-task-title">Task Title *</Label>
							<Input
								id="edit-task-title"
								value={newTask.title}
								onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
								placeholder="Enter task title"
								required
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="edit-task-description">Description</Label>
							<Textarea
								id="edit-task-description"
								value={newTask.description}
								onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
								placeholder="Enter task description"
								rows={3}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="edit-task-project">Project</Label>
							<Select
								value={newTask.projectId?.toString() || "__none__"}
								onValueChange={(value) =>
									setNewTask({ ...newTask, projectId: value !== "__none__" ? parseInt(value) : undefined })
								}
								disabled={isLoadingProjects}
							>
								<SelectTrigger id="edit-task-project">
									<SelectValue placeholder="Select project" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="__none__">No Project</SelectItem>
									{projects
										.filter((project) => project.dbId || project.id)
										.map((project) => {
											const projectId = String(project.dbId || project.id);
											return (
												<SelectItem key={projectId} value={projectId}>
													{project.name}
												</SelectItem>
											);
										})}
								</SelectContent>
							</Select>
						</div>
						<div className="space-y-2">
							<Label htmlFor="edit-task-assignees">Assignees</Label>
							<div className="border rounded-lg p-3 max-h-48 overflow-y-auto">
								{isLoadingStaff ? (
									<div className="flex items-center justify-center py-4">
										<Icon icon="solar:loading-bold-duotone" className="h-5 w-5 animate-spin" />
									</div>
								) : staffMembers.filter((staff) => staff.status === "active").length === 0 ? (
									<Text className="text-sm text-muted-foreground text-center py-4">No staff members available</Text>
								) : (
									<div className="space-y-2">
										{staffMembers
											.filter((staff) => staff.status === "active")
											.map((member) => {
												const isSelected = newTask.assigneeIds?.includes(member.id) || false;
												return (
													<div
														key={member.id}
														className={`p-3 border rounded-lg cursor-pointer transition-colors ${
															isSelected ? "border-primary bg-primary/10" : "border-gray-200 hover:border-gray-300"
														}`}
														onClick={() => handleAssigneeToggle(member.id)}
													>
														<div className="flex items-center gap-3">
															<div
																className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
																	isSelected ? "border-primary bg-primary" : "border-gray-300"
																}`}
															>
																{isSelected && (
																	<Icon icon="solar:check-bold-duotone" size={12} className="text-primary-foreground" />
																)}
															</div>
															<Avatar className="h-8 w-8">
																<AvatarImage src={member.profileImage || member.avatar} />
																<AvatarFallback>
																	{member.firstName?.[0] || ""}
																	{member.lastName?.[0] || ""}
																</AvatarFallback>
															</Avatar>
															<div className="flex-1">
																<Text className="font-medium text-sm">
																	{member.firstName} {member.lastName}
																</Text>
																<Text variant="body2" className="text-muted-foreground text-xs">
																	{member.position || member.role}
																</Text>
															</div>
														</div>
													</div>
												);
											})}
									</div>
								)}
							</div>
						</div>
						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="edit-task-status">Status</Label>
								<Select
									value={newTask.status}
									onValueChange={(value) => setNewTask({ ...newTask, status: value as any })}
								>
									<SelectTrigger id="edit-task-status">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{statusOptions
											.filter((s) => s !== "all")
											.map((status) => (
												<SelectItem key={status} value={status}>
													{getStatusLabel(status)}
												</SelectItem>
											))}
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-2">
								<Label htmlFor="edit-task-priority">Priority</Label>
								<Select
									value={newTask.priority}
									onValueChange={(value) => setNewTask({ ...newTask, priority: value as any })}
								>
									<SelectTrigger id="edit-task-priority">
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										{priorityOptions
											.filter((p) => p !== "all")
											.map((priority) => (
												<SelectItem key={priority} value={priority}>
													{getPriorityLabel(priority)}
												</SelectItem>
											))}
									</SelectContent>
								</Select>
							</div>
						</div>
						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="edit-task-start-date">Start Date</Label>
								<Input
									id="edit-task-start-date"
									type="date"
									value={newTask.startDate}
									onChange={(e) => setNewTask({ ...newTask, startDate: e.target.value })}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="edit-task-due-date">Due Date *</Label>
								<Input
									id="edit-task-due-date"
									type="date"
									value={newTask.dueDate}
									onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })}
									required
								/>
							</div>
						</div>
						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="edit-task-progress">Progress (%)</Label>
								<Input
									id="edit-task-progress"
									type="number"
									min="0"
									max="100"
									value={newTask.progress}
									onChange={(e) => setNewTask({ ...newTask, progress: parseInt(e.target.value) || 0 })}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="edit-task-estimated-hours">Estimated Hours</Label>
								<Input
									id="edit-task-estimated-hours"
									type="number"
									min="0"
									value={newTask.estimatedHours || ""}
									onChange={(e) =>
										setNewTask({ ...newTask, estimatedHours: e.target.value ? parseFloat(e.target.value) : undefined })
									}
								/>
							</div>
						</div>
						<div className="space-y-2">
							<Label htmlFor="edit-task-actual-hours">Actual Hours</Label>
							<Input
								id="edit-task-actual-hours"
								type="number"
								min="0"
								value={newTask.actualHours || ""}
								onChange={(e) =>
									setNewTask({ ...newTask, actualHours: e.target.value ? parseFloat(e.target.value) : undefined })
								}
							/>
						</div>
					</div>
					<div className="flex justify-end gap-2 mt-6">
						<Button
							variant="outline"
							onClick={() => {
								setShowEditTask(false);
								setEditingTask(null);
							}}
						>
							Cancel
						</Button>
						<Button onClick={handleUpdateTask} disabled={isSubmitting}>
							{isSubmitting ? (
								<>
									<Icon icon="solar:loading-bold-duotone" className="h-4 w-4 mr-2 animate-spin" />
									Updating...
								</>
							) : (
								"Update Task"
							)}
						</Button>
					</div>
				</DialogContent>
			</Dialog>
		</div>
	);
}
