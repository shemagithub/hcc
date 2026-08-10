import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Icon } from "@/components/icon";
import { Text, Title } from "@/ui/typography";
import { useNavigate, useLocation } from "react-router";
import { useState, useEffect, useMemo } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/ui/tabs";
import { Input } from "@/ui/input";
import { Progress } from "@/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Label } from "@/ui/label";
import { toast } from "sonner";
import taskService, { type Task } from "@/api/services/taskService";
import staffService, { type StaffUser } from "@/api/services/staffService";
import { format } from "date-fns";
import { ReviewApprovalDialog } from "@/components/implementation/ReviewApprovalDialog";
import { TaskApprovalStatus } from "@/components/implementation/TaskApprovalStatus";
import CreateProjectTaskDialog from "@/components/implementation/CreateProjectTaskDialog";
import { canReviewTaskAtStage, getReviewStepDescription } from "@/constants/task-approval";
import { useStaffInfo } from "@/store/staffStore";

export default function TasksPage() {
	const navigate = useNavigate();
	const location = useLocation();
	const staff = useStaffInfo();
	const [searchTerm, setSearchTerm] = useState("");
	const [activeTab, setActiveTab] = useState(() => {
		if (location.pathname.includes("/progress")) return "progress";
		if (location.pathname.includes("/overdue")) return "overdue";
		if (location.pathname.includes("/reassign")) return "reassign";
		if (location.pathname.includes("/approvals")) return "approvals";
		return "all";
	});
	const [tasks, setTasks] = useState<Task[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [taskStats, setTaskStats] = useState({
		total: 0,
		pending: 0,
		inProgress: 0,
		completed: 0,
		overdue: 0,
		overdueCount: 0,
	});
	const [staffMembers, setStaffMembers] = useState<StaffUser[]>([]);
	const [showReassignDialog, setShowReassignDialog] = useState<number | null>(null);
	const [reassignForm, setReassignForm] = useState({ assigneeId: "", assigneeName: "" });
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [reviewTaskTarget, setReviewTaskTarget] = useState<Task | null>(null);
	const [createTaskOpen, setCreateTaskOpen] = useState(false);
	const [statusFilter, setStatusFilter] = useState<string>("all");
	const [priorityFilter, setPriorityFilter] = useState<string>("all");

	useEffect(() => {
		loadTasks();
		loadStaffMembers();
	}, [activeTab, statusFilter, priorityFilter]);

	const loadTasks = async () => {
		try {
			setIsLoading(true);
			const filters: any = {
				limit: 1000,
			};

			if (searchTerm) {
				filters.search = searchTerm;
			}

			if (statusFilter !== "all") {
				filters.status = statusFilter;
			}

			if (priorityFilter !== "all") {
				filters.priority = priorityFilter;
			}

			// For overdue tab, filter overdue tasks
			if (activeTab === "overdue") {
				filters.overdue = true;
			}

			const response = await taskService.getTasks(filters);
			if (response.success) {
				setTasks(response.data || []);
				if (response.stats) {
					setTaskStats(response.stats);
				}
			}
		} catch (error: any) {
			console.error("Error loading tasks:", error);
			toast.error(error.message || "Failed to load tasks");
		} finally {
			setIsLoading(false);
		}
	};

	const loadStaffMembers = async () => {
		try {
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
		}
	};

	const handleReassignTask = async (taskId: string | number) => {
		if (!reassignForm.assigneeId) {
			toast.error("Please select an assignee");
			return;
		}

		try {
			setIsSubmitting(true);
			const selectedStaff = staffMembers.find((s) => s.id === parseInt(reassignForm.assigneeId));
			const assigneeName = selectedStaff
				? `${selectedStaff.firstName} ${selectedStaff.lastName}`
				: reassignForm.assigneeName;

			const response = await taskService.updateTask(taskId, {
				assigneeId: parseInt(reassignForm.assigneeId),
				assigneeName: assigneeName,
				assigneeIds: [parseInt(reassignForm.assigneeId)],
				assigneeNames: [assigneeName],
			});

			if (response.success) {
				toast.success("Task reassigned successfully");
				setShowReassignDialog(null);
				setReassignForm({ assigneeId: "", assigneeName: "" });
				loadTasks();
			} else {
				toast.error(response.message || "Failed to reassign task");
			}
		} catch (error: any) {
			console.error("Error reassigning task:", error);
			toast.error(error.message || "Failed to reassign task");
		} finally {
			setIsSubmitting(false);
		}
	};

	const filteredTasks = useMemo(() => {
		let filtered = tasks;

		// Filter by search term
		if (searchTerm) {
			filtered = filtered.filter(
				(t) =>
					t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
					(t.projectName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
					(t.assigneeName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
					(t.assigneeNames || []).some((name) => name.toLowerCase().includes(searchTerm.toLowerCase())),
			);
		}

		// Filter by active tab
		if (activeTab === "progress") {
			filtered = filtered.filter((t) => t.status === "in_progress");
		} else if (activeTab === "overdue") {
			// Overdue tasks: due date passed and not completed/cancelled
			const today = new Date();
			today.setHours(0, 0, 0, 0);
			filtered = filtered.filter((t) => {
				if (t.status === "completed" || t.status === "cancelled") return false;
				const dueDate = new Date(t.dueDate);
				dueDate.setHours(0, 0, 0, 0);
				return dueDate < today;
			});
		} else if (activeTab === "approvals") {
			filtered = filtered.filter((t) => t.approvalStatus === "pending_approval");
		}

		return filtered;
	}, [tasks, searchTerm, activeTab]);

	const pendingApprovalsCount = useMemo(
		() => tasks.filter((task) => task.approvalStatus === "pending_approval").length,
		[tasks],
	);

	const handleReviewTaskApproval = async (action: "approve" | "reject", notes: string) => {
		const taskId = reviewTaskTarget?.dbId || reviewTaskTarget?.id;
		if (!taskId) return;

		const response = await taskService.reviewTask(taskId, { action, notes: notes || undefined });
		if (!response.success) {
			toast.error("Failed to review task");
			return;
		}

		toast.success(response.message || (action === "approve" ? "Task approved" : "Task rejected"));
		setReviewTaskTarget(null);
		await loadTasks();
	};

	const getStatusColor = (status: string) => {
		switch (status) {
			case "completed":
				return "bg-green-100 text-green-800";
			case "in_progress":
				return "bg-blue-100 text-blue-800";
			case "overdue":
				return "bg-red-100 text-red-800";
			case "pending":
				return "bg-yellow-100 text-yellow-800";
			case "cancelled":
				return "bg-gray-100 text-gray-800";
			default:
				return "bg-gray-100 text-gray-800";
		}
	};

	const getStatusLabel = (status: string) => {
		return status
			.split("_")
			.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
			.join(" ");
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
		return priority.charAt(0).toUpperCase() + priority.slice(1);
	};

	const isOverdue = (task: Task) => {
		if (task.status === "completed" || task.status === "cancelled") return false;
		const today = new Date();
		today.setHours(0, 0, 0, 0);
		const dueDate = new Date(task.dueDate);
		dueDate.setHours(0, 0, 0, 0);
		return dueDate < today;
	};

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<Title as="h1" className="text-3xl font-bold">
						Task Oversight
					</Title>
					<Text className="text-muted-foreground mt-1">
						Monitor task progress, reassign tasks, and track overdue items
					</Text>
				</div>
				<div className="flex gap-2">
					<Button variant="outline" onClick={() => setCreateTaskOpen(true)}>
						<Icon icon="solar:add-circle-bold-duotone" size={16} className="mr-2" />
						Create Task
					</Button>
					<Button onClick={() => navigate("/project-manager/dashboard")}>
						<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
						Back to Dashboard
					</Button>
				</div>
			</div>

			{/* Summary Cards */}
			<div className="grid grid-cols-1 md:grid-cols-4 gap-4">
				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Total Tasks</CardTitle>
						<Icon icon="solar:checklist-bold-duotone" size={20} className="text-blue-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-blue-600">{taskStats.total}</div>
						<Text variant="body2" className="text-muted-foreground">
							All tasks
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">In Progress</CardTitle>
						<Icon icon="solar:play-circle-bold-duotone" size={20} className="text-orange-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-orange-600">{taskStats.inProgress}</div>
						<Text variant="body2" className="text-muted-foreground">
							Active tasks
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Overdue</CardTitle>
						<Icon icon="solar:clock-circle-bold-duotone" size={20} className="text-red-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-red-600">
							{taskStats.overdueCount || filteredTasks.filter((t) => isOverdue(t)).length}
						</div>
						<Text variant="body2" className="text-muted-foreground">
							Requires attention
						</Text>
					</CardContent>
				</Card>

				<Card>
					<CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
						<CardTitle className="text-sm font-medium">Completed</CardTitle>
						<Icon icon="solar:check-circle-bold-duotone" size={20} className="text-green-600" />
					</CardHeader>
					<CardContent>
						<div className="text-2xl font-bold text-green-600">{taskStats.completed}</div>
						<Text variant="body2" className="text-muted-foreground">
							Finished tasks
						</Text>
					</CardContent>
				</Card>
			</div>

			<Card>
				<CardHeader>
					<div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
						<CardTitle>Tasks Management</CardTitle>
						<div className="flex flex-col md:flex-row gap-2 w-full md:w-auto">
							<Input
								placeholder="Search tasks..."
								value={searchTerm}
								onChange={(e) => setSearchTerm(e.target.value)}
								className="w-full md:w-64"
							/>
							<Select value={statusFilter} onValueChange={setStatusFilter}>
								<SelectTrigger className="w-full md:w-32">
									<SelectValue placeholder="Status" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">All Status</SelectItem>
									<SelectItem value="pending">Pending</SelectItem>
									<SelectItem value="in_progress">In Progress</SelectItem>
									<SelectItem value="completed">Completed</SelectItem>
									<SelectItem value="overdue">Overdue</SelectItem>
									<SelectItem value="cancelled">Cancelled</SelectItem>
								</SelectContent>
							</Select>
							<Select value={priorityFilter} onValueChange={setPriorityFilter}>
								<SelectTrigger className="w-full md:w-32">
									<SelectValue placeholder="Priority" />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="all">All Priority</SelectItem>
									<SelectItem value="low">Low</SelectItem>
									<SelectItem value="medium">Medium</SelectItem>
									<SelectItem value="high">High</SelectItem>
									<SelectItem value="urgent">Urgent</SelectItem>
								</SelectContent>
							</Select>
						</div>
					</div>
				</CardHeader>
				<CardContent>
					<Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
						<TabsList className="grid w-full grid-cols-5">
							<TabsTrigger value="all">All Tasks ({taskStats.total})</TabsTrigger>
							<TabsTrigger value="approvals">Pending Approval ({pendingApprovalsCount})</TabsTrigger>
							<TabsTrigger value="progress">Task Progress ({taskStats.inProgress})</TabsTrigger>
							<TabsTrigger value="overdue">
								Overdue Tasks ({taskStats.overdueCount || filteredTasks.filter((t) => isOverdue(t)).length})
							</TabsTrigger>
							<TabsTrigger value="reassign">Task Reassignment</TabsTrigger>
						</TabsList>

						<TabsContent value={activeTab} className="mt-4">
							{isLoading ? (
								<div className="flex items-center justify-center py-8">
									<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin" />
								</div>
							) : filteredTasks.length === 0 ? (
								<div className="text-center py-8">
									<Text className="text-muted-foreground">No tasks found</Text>
								</div>
							) : (
								<div className="overflow-x-auto">
									<Table>
										<TableHeader>
											<TableRow>
												<TableHead>Task ID</TableHead>
												<TableHead>Task</TableHead>
												<TableHead>Project</TableHead>
												<TableHead>Assignee</TableHead>
												<TableHead>Due Date</TableHead>
												<TableHead>Progress</TableHead>
												<TableHead>Priority</TableHead>
												<TableHead>Status</TableHead>
												<TableHead>Approval</TableHead>
												<TableHead>Actions</TableHead>
											</TableRow>
										</TableHeader>
										<TableBody>
											{filteredTasks.map((task) => {
												const overdue = isOverdue(task);
												return (
													<TableRow
														key={task.id || task.dbId}
														className={overdue ? "bg-red-50 dark:bg-red-950/20" : ""}
													>
														<TableCell>
															<Text className="font-mono text-sm">{task.id}</Text>
														</TableCell>
														<TableCell className="font-medium">
															<div>
																<Text className="font-semibold">{task.title}</Text>
																{task.description && (
																	<Text variant="body2" className="text-muted-foreground line-clamp-1">
																		{task.description}
																	</Text>
																)}
															</div>
														</TableCell>
														<TableCell>
															<Text>{task.projectName || task.projectCode || "N/A"}</Text>
														</TableCell>
														<TableCell>
															<div>
																{task.assigneeNames && task.assigneeNames.length > 0 ? (
																	<div className="space-y-1">
																		{task.assigneeNames.map((name, idx) => (
																			<Text key={idx} className="text-sm">
																				{name}
																			</Text>
																		))}
																	</div>
																) : (
																	<Text>{task.assigneeName || "Unassigned"}</Text>
																)}
															</div>
														</TableCell>
														<TableCell>
															<div className={overdue ? "text-red-600 font-semibold" : ""}>
																{task.dueDate ? format(new Date(task.dueDate), "MMM dd, yyyy") : "N/A"}
																{overdue && (
																	<Badge variant="destructive" className="ml-2 text-xs">
																		Overdue
																	</Badge>
																)}
															</div>
														</TableCell>
														<TableCell>
															<div className="flex items-center gap-2">
																<Progress value={task.progress} className="w-20 h-2" />
																<span className="text-sm font-medium">{task.progress}%</span>
															</div>
														</TableCell>
														<TableCell>
															<Badge className={getPriorityColor(task.priority)}>
																{getPriorityLabel(task.priority)}
															</Badge>
														</TableCell>
														<TableCell>
															<Badge className={getStatusColor(task.status)}>{getStatusLabel(task.status)}</Badge>
														</TableCell>
														<TableCell>
															<TaskApprovalStatus task={task} compact />
														</TableCell>
														<TableCell>
															<div className="flex gap-1">
																{canReviewTaskAtStage(task, {
																	projectRole: "project_manager",
																	isPmPortal: true,
																	systemRole: staff?.role,
																}) && (
																	<Button variant="outline" size="sm" onClick={() => setReviewTaskTarget(task)}>
																		Review
																	</Button>
																)}
																{(activeTab === "reassign" || overdue || task.status === "overdue") && (
																	<Button
																		variant="ghost"
																		size="sm"
																		onClick={() => {
																			setShowReassignDialog(task.dbId || parseInt(task.id));
																			setReassignForm({
																				assigneeId: task.assigneeId?.toString() || "",
																				assigneeName: task.assigneeName || "",
																			});
																		}}
																		title="Reassign Task"
																	>
																		<Icon icon="solar:user-id-bold-duotone" size={16} />
																	</Button>
																)}
															</div>
														</TableCell>
													</TableRow>
												);
											})}
										</TableBody>
									</Table>
								</div>
							)}
						</TabsContent>
					</Tabs>
				</CardContent>
			</Card>

			{/* Reassign Task Dialog */}
			<Dialog
				open={showReassignDialog !== null}
				onOpenChange={(open) => {
					if (!open) {
						setShowReassignDialog(null);
						setReassignForm({ assigneeId: "", assigneeName: "" });
					}
				}}
			>
				<DialogContent className="max-w-md">
					<DialogHeader>
						<DialogTitle className="flex items-center gap-2">
							<Icon icon="solar:user-id-bold-duotone" size={20} />
							Reassign Task
						</DialogTitle>
						<DialogDescription>Select a new assignee for this task</DialogDescription>
					</DialogHeader>
					<div className="space-y-4 py-4">
						<div>
							<Label htmlFor="assignee">Assign To *</Label>
							<Select
								value={reassignForm.assigneeId}
								onValueChange={(value) => {
									const selectedStaff = staffMembers.find((s) => s.id === parseInt(value));
									setReassignForm({
										assigneeId: value,
										assigneeName: selectedStaff ? `${selectedStaff.firstName} ${selectedStaff.lastName}` : "",
									});
								}}
							>
								<SelectTrigger id="assignee">
									<SelectValue placeholder="Select assignee" />
								</SelectTrigger>
								<SelectContent>
									{staffMembers.map((staff) => (
										<SelectItem key={staff.id} value={staff.id.toString()}>
											{staff.firstName} {staff.lastName} ({staff.email})
										</SelectItem>
									))}
								</SelectContent>
							</Select>
						</div>
					</div>
					<div className="flex justify-end gap-2">
						<Button
							variant="outline"
							onClick={() => {
								setShowReassignDialog(null);
								setReassignForm({ assigneeId: "", assigneeName: "" });
							}}
							disabled={isSubmitting}
						>
							Cancel
						</Button>
						<Button
							onClick={() => showReassignDialog && handleReassignTask(showReassignDialog)}
							disabled={isSubmitting || !reassignForm.assigneeId}
						>
							{isSubmitting ? (
								<>
									<Icon icon="solar:loading-bold-duotone" className="mr-2 h-4 w-4 animate-spin" />
									Reassigning...
								</>
							) : (
								<>
									<Icon icon="solar:check-circle-bold-duotone" className="mr-2 h-4 w-4" />
									Reassign Task
								</>
							)}
						</Button>
					</div>
				</DialogContent>
			</Dialog>

			<ReviewApprovalDialog
				open={Boolean(reviewTaskTarget)}
				onOpenChange={(open) => !open && setReviewTaskTarget(null)}
				title="Review Task Submission"
				description={
					reviewTaskTarget
						? `${getReviewStepDescription(reviewTaskTarget.approvalStage)} Task: "${reviewTaskTarget.title}".`
						: undefined
				}
				onConfirm={handleReviewTaskApproval}
			/>

			<CreateProjectTaskDialog
				open={createTaskOpen}
				onOpenChange={setCreateTaskOpen}
				onCreated={() => {
					void loadTasks();
				}}
			/>
		</div>
	);
}
