import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Progress } from "@/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Textarea } from "@/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/ui/table";
import { Text } from "@/ui/typography";
import { ScrollArea } from "@/ui/scroll-area";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/ui/dialog";
import { toast } from "sonner";
import projectService, { type Project } from "@/api/services/projectService";
import taskService, { type Task } from "@/api/services/taskService";
import deliverableService, { type Deliverable } from "@/api/services/deliverableService";
import expenseService from "@/api/services/expenseService";
import staffService from "@/api/services/staffService";
import { useCurrencyFormat } from "@/hooks/use-currency-format";
import { useCurrentUserDepartment } from "@/hooks/use-current-user-department";
import { useControlPanelContext, getCollaborationPath } from "@/hooks/use-control-panel-context";

const IMPLEMENTATION_PHASES = [
	{ value: "initiation", label: "1. Project Initiation", icon: "solar:document-add-bold-duotone" },
	{ value: "planning", label: "2. Project Planning", icon: "solar:calendar-mark-bold-duotone" },
	{ value: "execution", label: "3. Project Execution", icon: "solar:rocket-2-bold-duotone" },
	{ value: "monitoring", label: "4. Monitoring & Control", icon: "solar:chart-2-bold-duotone" },
	{ value: "review", label: "5. Client Review & Approval", icon: "solar:eye-bold-duotone" },
	{ value: "closure", label: "6. Project Closure", icon: "solar:check-circle-bold-duotone" },
];

export default function ImplementationProjectDetailPage() {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const { formatCurrency } = useCurrencyFormat();
	const controlPanel = useControlPanelContext();
	const { departmentId, departmentName } = useCurrentUserDepartment();

	const [project, setProject] = useState<Project | null>(null);
	const [tasks, setTasks] = useState<Task[]>([]);
	const [deliverables, setDeliverables] = useState<Deliverable[]>([]);
	const [expenses, setExpenses] = useState<any[]>([]);
	const [teamMembers, setTeamMembers] = useState<any[]>([]);
	const [risks, setRisks] = useState<any[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [activeTab, setActiveTab] = useState("overview");
	const [selectedPhase, setSelectedPhase] = useState("all");

	useEffect(() => {
		if (id) {
			loadProjectData();
		}
	}, [id, departmentId, departmentName]);

	// Reload data when items are created
	useEffect(() => {
		const handleTaskCreated = () => {
			if (id && project) {
				const projectId = project.dbId || parseInt(project.id || "0");
				loadTasks(projectId);
			}
		};
		const handleDeliverableCreated = () => {
			if (id && project) {
				const projectId = project.dbId || parseInt(project.id || "0");
				loadDeliverables(projectId);
			}
		};
		const handleExpenseCreated = () => {
			if (id && project) {
				const projectId = project.dbId || parseInt(project.id || "0");
				loadExpenses(projectId);
			}
		};
		const handleRiskCreated = () => {
			loadRisks();
		};

		window.addEventListener("taskCreated", handleTaskCreated);
		window.addEventListener("deliverableCreated", handleDeliverableCreated);
		window.addEventListener("expenseCreated", handleExpenseCreated);
		window.addEventListener("riskCreated", handleRiskCreated);

		return () => {
			window.removeEventListener("taskCreated", handleTaskCreated);
			window.removeEventListener("deliverableCreated", handleDeliverableCreated);
			window.removeEventListener("expenseCreated", handleExpenseCreated);
			window.removeEventListener("riskCreated", handleRiskCreated);
		};
	}, [id, project]);

	const loadProjectData = async () => {
		try {
			setIsLoading(true);

			// Load project
			if (id) {
				const projectResponse = await projectService.getProjectById(id);
				if (projectResponse.success && projectResponse.data) {
					setProject(projectResponse.data);

					const projectId = projectResponse.data.dbId || parseInt(projectResponse.data.id || "0");

					// Load related data
					await Promise.all([
						loadTasks(projectId),
						loadDeliverables(projectId),
						loadExpenses(projectId),
						loadTeamMembers(),
						loadRisks(),
					]);
				}
			}
		} catch (error: any) {
			console.error("Error loading project data:", error);
			toast.error("Failed to load project data");
		} finally {
			setIsLoading(false);
		}
	};

	const loadTasks = async (projectId: any) => {
		try {
			const numProjectId = typeof projectId === "string" ? parseInt(projectId) : projectId;
			if (!numProjectId || isNaN(numProjectId)) return;
			const response = await taskService.getTasks({ projectId: numProjectId, limit: 1000 });
			if (response.success && response.data) {
				setTasks(Array.isArray(response.data) ? response.data : []);
			}
		} catch (error) {
			console.error("Error loading tasks:", error);
		}
	};

	const loadDeliverables = async (projectId: any) => {
		try {
			const numProjectId = typeof projectId === "string" ? parseInt(projectId) : projectId;
			if (!numProjectId || isNaN(numProjectId)) return;
			const response = await deliverableService.getDeliverables({ projectId: numProjectId, limit: 1000 });
			if (response.success && response.data) {
				setDeliverables(Array.isArray(response.data) ? response.data : []);
			}
		} catch (error) {
			console.error("Error loading deliverables:", error);
		}
	};

	const loadExpenses = async (projectId: any) => {
		try {
			const numProjectId = typeof projectId === "string" ? parseInt(projectId) : projectId;
			if (!numProjectId || isNaN(numProjectId)) return;
			const params: any = { limit: 1000, projectId: numProjectId };
			const response = await expenseService.getExpenses(params);
			if (response.success && response.data) {
				setExpenses(Array.isArray(response.data) ? response.data : []);
			}
		} catch (error) {
			console.error("Error loading expenses:", error);
		}
	};

	const loadTeamMembers = async () => {
		try {
			const params: any = { limit: 1000 };
			if (departmentId) params.departmentId = departmentId;
			else if (departmentName) params.department = departmentName;
			const response = await staffService.getStaffList(params);
			if (response.success && response.data) {
				setTeamMembers(Array.isArray(response.data) ? response.data : []);
			}
		} catch (error) {
			console.error("Error loading team members:", error);
		}
	};

	const loadRisks = () => {
		try {
			// Load risks from localStorage (temporary solution until backend is ready)
			const storedRisks = localStorage.getItem(`project_risks_${id}`);
			if (storedRisks) {
				setRisks(JSON.parse(storedRisks));
			}
		} catch (error) {
			console.error("Error loading risks:", error);
		}
	};

	const getCurrentPhase = () => {
		if (!project) return "initiation";
		const status = project.status;
		if (status === "planning") return "planning";
		if (status === "ongoing") return "execution";
		if (status === "near_completion") return "review";
		if (status === "completed") return "closure";
		return "initiation";
	};

	const getStatusBadgeVariant = (status?: string) => {
		if (!status) return "secondary";
		const statusMap: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
			planning: "secondary",
			ongoing: "default",
			near_completion: "default",
			completed: "default",
			overdue: "destructive",
			on_hold: "outline",
			cancelled: "secondary",
		};
		return statusMap[status] || "secondary";
	};

	const formatDate = (dateString?: string) => {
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

	// Calculate metrics
	const metrics = useMemo(() => {
		if (!project) return null;

		const totalTasks = tasks.length;
		const completedTasks = tasks.filter((t) => t.status === "completed").length;
		const inProgressTasks = tasks.filter((t) => t.status === "in_progress").length;
		const overdueTasks = tasks.filter((t) => t.status === "overdue").length;

		const totalDeliverables = deliverables.length;
		const approvedDeliverables = deliverables.filter((d) => d.status === "approved").length;
		const pendingDeliverables = deliverables.filter(
			(d) => d.status === "pending_review" || d.status === "under_review",
		).length;

		const totalExpenses = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
		const budgetRemaining = (project.budget || 0) - totalExpenses;
		const budgetUtilization = project.budget > 0 ? (totalExpenses / project.budget) * 100 : 0;

		return {
			tasks: { total: totalTasks, completed: completedTasks, inProgress: inProgressTasks, overdue: overdueTasks },
			deliverables: { total: totalDeliverables, approved: approvedDeliverables, pending: pendingDeliverables },
			financial: { totalExpenses, budgetRemaining, budgetUtilization, budget: project.budget || 0 },
		};
	}, [project, tasks, deliverables, expenses]);

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<Icon icon="solar:loading-circle-bold-duotone" size={32} className="animate-spin text-primary" />
				<Text className="ml-3">Loading project data...</Text>
			</div>
		);
	}

	if (!project) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<Text>Project not found</Text>
			</div>
		);
	}

	const currentPhase = getCurrentPhase();

	return (
		<div className="space-y-6">
			{/* Project Header */}
			<Card>
				<CardHeader>
					<div className="flex items-center justify-between">
						<div className="flex items-center gap-4">
							<Button variant="ghost" size="sm" onClick={() => navigate("/department-director/implementation")}>
								<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
								Back to Projects
							</Button>
							<div>
								<CardTitle className="text-2xl">{project.name}</CardTitle>
								<CardDescription>
									{project.client} • {project.department || "N/A"} • Project Code: {project.id}
								</CardDescription>
							</div>
						</div>
						<div className="flex items-center gap-2">
							<Badge variant={getStatusBadgeVariant(project.status)}>
								{project.status?.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase()) || "N/A"}
							</Badge>
							<Badge
								variant={
									project.priority === "critical"
										? "destructive"
										: project.priority === "high"
											? "secondary"
											: "default"
								}
							>
								{project.priority?.replace(/\b\w/g, (l) => l.toUpperCase()) || "N/A"}
							</Badge>
						</div>
					</div>
				</CardHeader>
				<CardContent>
					<div className="space-y-4">
						{/* Progress Bar */}
						<div>
							<div className="flex items-center justify-between mb-2">
								<Text className="text-sm font-medium">Overall Progress</Text>
								<Text className="text-sm font-bold">{project.progress || 0}%</Text>
							</div>
							<Progress value={project.progress || 0} className="h-3" />
						</div>

						{/* Phase Indicator */}
						<div className="grid grid-cols-6 gap-2">
							{IMPLEMENTATION_PHASES.map((phase, index) => {
								const isActive = phase.value === currentPhase;
								const isCompleted = IMPLEMENTATION_PHASES.findIndex((p) => p.value === currentPhase) > index;
								return (
									<div
										key={phase.value}
										className={`p-3 rounded-lg border-2 text-center transition-all ${
											isActive
												? "border-primary bg-primary/10"
												: isCompleted
													? "border-emerald-500/70 bg-emerald-500/10"
													: "border-border bg-muted/50"
										}`}
									>
										<Icon
											icon={phase.icon}
											size={24}
											className={`mx-auto mb-1 ${
												isActive
													? "text-primary"
													: isCompleted
														? "text-emerald-600 dark:text-emerald-400"
														: "text-muted-foreground"
											}`}
										/>
										<Text variant="body2" className={`text-xs ${isActive ? "font-bold" : ""}`}>
											{phase.label.split(".")[0]}
										</Text>
									</div>
								);
							})}
						</div>

						{/* Quick Stats */}
						<div className="grid grid-cols-4 gap-4 pt-4 border-t">
							<div>
								<Text variant="body2" className="text-muted-foreground">
									Budget
								</Text>
								<Text className="font-bold">{formatCurrency(project.budget || 0)}</Text>
							</div>
							<div>
								<Text variant="body2" className="text-muted-foreground">
									Spent
								</Text>
								<Text className="font-bold text-red-600">{formatCurrency(project.spent || 0)}</Text>
							</div>
							<div>
								<Text variant="body2" className="text-muted-foreground">
									Remaining
								</Text>
								<Text className="font-bold text-green-600">
									{formatCurrency((project.budget || 0) - (project.spent || 0))}
								</Text>
							</div>
							<div>
								<Text variant="body2" className="text-muted-foreground">
									Timeline
								</Text>
								<Text className="font-bold">
									{formatDate(project.startDate)} - {formatDate(project.endDate)}
								</Text>
							</div>
						</div>
					</div>
				</CardContent>
			</Card>

			{/* Main Content Tabs */}
			<Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
				<TabsList className="grid w-full grid-cols-9">
					<TabsTrigger value="overview">Overview</TabsTrigger>
					<TabsTrigger value="tasks">Tasks</TabsTrigger>
					<TabsTrigger value="deliverables">Deliverables</TabsTrigger>
					<TabsTrigger value="financial">Financial</TabsTrigger>
					<TabsTrigger value="resources">Resources</TabsTrigger>
					<TabsTrigger value="risks">Risks & Issues</TabsTrigger>
					<TabsTrigger value="quality">Quality</TabsTrigger>
					<TabsTrigger value="transport">Transport</TabsTrigger>
					<TabsTrigger value="reports">Reports</TabsTrigger>
				</TabsList>

				{/* Overview Tab */}
				<TabsContent value="overview" className="space-y-6">
					<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
						<Card>
							<CardHeader>
								<CardTitle className="text-sm">Task Progress</CardTitle>
							</CardHeader>
							<CardContent>
								{metrics && (
									<>
										<div className="text-2xl font-bold">
											{metrics.tasks.completed} / {metrics.tasks.total}
										</div>
										<Text variant="body2" className="text-muted-foreground">
											{metrics.tasks.total > 0 ? Math.round((metrics.tasks.completed / metrics.tasks.total) * 100) : 0}%
											completed
										</Text>
										<div className="mt-2 space-y-1">
											<Text variant="body2" className="text-green-600">
												✓ {metrics.tasks.completed} Completed
											</Text>
											<Text variant="body2" className="text-blue-600">
												⟳ {metrics.tasks.inProgress} In Progress
											</Text>
											<Text variant="body2" className="text-red-600">
												⚠ {metrics.tasks.overdue} Overdue
											</Text>
										</div>
									</>
								)}
							</CardContent>
						</Card>

						<Card>
							<CardHeader>
								<CardTitle className="text-sm">Deliverables Status</CardTitle>
							</CardHeader>
							<CardContent>
								{metrics && (
									<>
										<div className="text-2xl font-bold">
											{metrics.deliverables.approved} / {metrics.deliverables.total}
										</div>
										<Text variant="body2" className="text-muted-foreground">
											Approved deliverables
										</Text>
										<div className="mt-2 space-y-1">
											<Text variant="body2" className="text-green-600">
												✓ {metrics.deliverables.approved} Approved
											</Text>
											<Text variant="body2" className="text-yellow-600">
												⏳ {metrics.deliverables.pending} Pending
											</Text>
										</div>
									</>
								)}
							</CardContent>
						</Card>

						<Card>
							<CardHeader>
								<CardTitle className="text-sm">Budget Utilization</CardTitle>
							</CardHeader>
							<CardContent>
								{metrics && (
									<>
										<div className="text-2xl font-bold">{Math.round(metrics.financial.budgetUtilization)}%</div>
										<Text variant="body2" className="text-muted-foreground">
											{formatCurrency(metrics.financial.totalExpenses)} of {formatCurrency(metrics.financial.budget)}
										</Text>
										<Progress value={metrics.financial.budgetUtilization} className="mt-2" />
										<Text variant="body2" className="mt-2 text-green-600">
											Remaining: {formatCurrency(metrics.financial.budgetRemaining)}
										</Text>
									</>
								)}
							</CardContent>
						</Card>
					</div>

					{/* Implementation Timeline */}
					<Card>
						<CardHeader>
							<CardTitle>Implementation Timeline</CardTitle>
							<CardDescription>Project phases and milestones</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="space-y-4">
								{IMPLEMENTATION_PHASES.map((phase, index) => {
									const isActive = phase.value === currentPhase;
									const isCompleted = IMPLEMENTATION_PHASES.findIndex((p) => p.value === currentPhase) > index;
									return (
										<div
											key={phase.value}
											className={`p-4 rounded-lg border-2 ${
												isActive
													? "border-primary bg-primary/10"
													: isCompleted
														? "border-emerald-500/70 bg-emerald-500/10"
														: "border-gray-200"
											}`}
										>
											<div className="flex items-center gap-3">
												<Icon
													icon={isCompleted ? "solar:check-circle-bold-duotone" : isActive ? phase.icon : phase.icon}
													size={24}
													className={
														isActive
															? "text-primary"
															: isCompleted
																? "text-emerald-600 dark:text-emerald-400"
																: "text-muted-foreground"
													}
												/>
												<div className="flex-1">
													<Text className="font-semibold">{phase.label}</Text>
													<Text variant="body2" className="text-muted-foreground">
														{isCompleted ? "Completed" : isActive ? "In Progress" : "Not Started"}
													</Text>
												</div>
												{isCompleted && <Badge variant="default">✓ Done</Badge>}
												{isActive && <Badge variant="default">Active</Badge>}
												<Button
													variant="ghost"
													size="sm"
													onClick={() => navigate(`/department-director/implementation/${id}/timeline/${phase.value}`)}
													className="ml-2"
												>
													<Icon icon="solar:eye-bold-duotone" size={18} className="text-primary" />
												</Button>
											</div>
										</div>
									);
								})}
							</div>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Tasks Tab */}
				<TabsContent value="tasks" className="space-y-6">
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<div>
									<CardTitle>Task Execution</CardTitle>
									<CardDescription>Manage and track project tasks</CardDescription>
								</div>
								<Button onClick={() => navigate(`/department-director/implementation/${id}/add-task`)}>
									<Icon icon="solar:add-circle-bold-duotone" size={16} className="mr-2" />
									Add Task
								</Button>
							</div>
						</CardHeader>
						<CardContent>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Task</TableHead>
										<TableHead>Assignee</TableHead>
										<TableHead>Status</TableHead>
										<TableHead>Priority</TableHead>
										<TableHead>Due Date</TableHead>
										<TableHead>Progress</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{tasks.length === 0 ? (
										<TableRow>
											<TableCell colSpan={6} className="text-center text-muted-foreground">
												No tasks found
											</TableCell>
										</TableRow>
									) : (
										tasks.map((task) => (
											<TableRow key={task.id || task.dbId}>
												<TableCell className="font-medium">{task.title}</TableCell>
												<TableCell>{task.assigneeName || "Unassigned"}</TableCell>
												<TableCell>
													<Badge
														variant={
															task.status === "completed"
																? "default"
																: task.status === "overdue"
																	? "destructive"
																	: "secondary"
														}
													>
														{task.status?.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase())}
													</Badge>
												</TableCell>
												<TableCell>
													<Badge
														variant={
															task.priority === "urgent"
																? "destructive"
																: task.priority === "high"
																	? "secondary"
																	: "default"
														}
													>
														{task.priority?.replace(/\b\w/g, (l) => l.toUpperCase())}
													</Badge>
												</TableCell>
												<TableCell>{formatDate(task.dueDate)}</TableCell>
												<TableCell>
													<div className="flex items-center gap-2">
														<Progress value={task.progress || 0} className="w-20 h-2" />
														<span>{task.progress || 0}%</span>
													</div>
												</TableCell>
											</TableRow>
										))
									)}
								</TableBody>
							</Table>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Deliverables Tab */}
				<TabsContent value="deliverables" className="space-y-6">
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<div>
									<CardTitle>Deliverables Management</CardTitle>
									<CardDescription>Track project deliverables and approvals</CardDescription>
								</div>
								<Button onClick={() => navigate(`/department-director/implementation/${id}/add-deliverable`)}>
									<Icon icon="solar:document-add-bold-duotone" size={16} className="mr-2" />
									Add Deliverable
								</Button>
							</div>
						</CardHeader>
						<CardContent>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Title</TableHead>
										<TableHead>Type</TableHead>
										<TableHead>Status</TableHead>
										<TableHead>Submitted By</TableHead>
										<TableHead>Submission Date</TableHead>
										<TableHead>Actions</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{deliverables.length === 0 ? (
										<TableRow>
											<TableCell colSpan={6} className="text-center text-muted-foreground">
												No deliverables found
											</TableCell>
										</TableRow>
									) : (
										deliverables.map((deliverable) => (
											<TableRow key={deliverable.id || deliverable.dbId}>
												<TableCell className="font-medium">{deliverable.title}</TableCell>
												<TableCell>{deliverable.type}</TableCell>
												<TableCell>
													<Badge
														variant={
															deliverable.status === "approved"
																? "default"
																: deliverable.status === "rejected"
																	? "destructive"
																	: "secondary"
														}
													>
														{deliverable.status?.replace("_", " ").replace(/\b\w/g, (l) => l.toUpperCase())}
													</Badge>
												</TableCell>
												<TableCell>{deliverable.submittedByName || "N/A"}</TableCell>
												<TableCell>{formatDate(deliverable.submissionDate)}</TableCell>
												<TableCell>
													<Button variant="outline" size="sm">
														<Icon icon="solar:eye-bold-duotone" size={14} className="mr-1" />
														View
													</Button>
												</TableCell>
											</TableRow>
										))
									)}
								</TableBody>
							</Table>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Financial Tab */}
				<TabsContent value="financial" className="space-y-6">
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<div>
									<CardTitle>Financial & Cost Tracking</CardTitle>
									<CardDescription>Budget vs actual expenses</CardDescription>
								</div>
								<Button onClick={() => navigate(`/department-director/implementation/${id}/add-expense`)}>
									<Icon icon="solar:add-circle-bold-duotone" size={16} className="mr-2" />
									Add Expense
								</Button>
							</div>
						</CardHeader>
						<CardContent>
							{metrics && (
								<div className="space-y-4">
									<div className="grid grid-cols-3 gap-4">
										<div className="p-4 rounded-lg bg-blue-500/100/10">
											<Text variant="body2" className="text-muted-foreground">
												Total Budget
											</Text>
											<Text className="text-2xl font-bold">{formatCurrency(metrics.financial.budget)}</Text>
										</div>
										<div className="p-4 rounded-lg bg-red-500/100/10">
											<Text variant="body2" className="text-muted-foreground">
												Total Spent
											</Text>
											<Text className="text-2xl font-bold text-red-600">
												{formatCurrency(metrics.financial.totalExpenses)}
											</Text>
										</div>
										<div className="p-4 rounded-lg bg-emerald-500/10">
											<Text variant="body2" className="text-muted-foreground">
												Remaining
											</Text>
											<Text className="text-2xl font-bold text-green-600">
												{formatCurrency(metrics.financial.budgetRemaining)}
											</Text>
										</div>
									</div>
									<Progress value={metrics.financial.budgetUtilization} className="h-4" />
									<Text variant="body2" className="text-center text-muted-foreground">
										{Math.round(metrics.financial.budgetUtilization)}% budget utilized
									</Text>
								</div>
							)}

							<div className="mt-6">
								<CardTitle className="text-lg mb-4">Recent Expenses</CardTitle>
								<Table>
									<TableHeader>
										<TableRow>
											<TableHead>Description</TableHead>
											<TableHead>Category</TableHead>
											<TableHead>Amount</TableHead>
											<TableHead>Date</TableHead>
											<TableHead>Status</TableHead>
										</TableRow>
									</TableHeader>
									<TableBody>
										{expenses.length === 0 ? (
											<TableRow>
												<TableCell colSpan={5} className="text-center text-muted-foreground">
													No expenses found
												</TableCell>
											</TableRow>
										) : (
											expenses.slice(0, 10).map((expense) => (
												<TableRow key={expense.id || expense.dbId}>
													<TableCell>{expense.description}</TableCell>
													<TableCell>{expense.category}</TableCell>
													<TableCell>{formatCurrency(expense.amount || 0)}</TableCell>
													<TableCell>{formatDate(expense.expenseDate)}</TableCell>
													<TableCell>
														<Badge
															variant={
																expense.status === "approved"
																	? "default"
																	: expense.status === "rejected"
																		? "destructive"
																		: "secondary"
															}
														>
															{expense.status?.replace(/\b\w/g, (l) => l.toUpperCase())}
														</Badge>
													</TableCell>
												</TableRow>
											))
										)}
									</TableBody>
								</Table>
							</div>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Resources Tab */}
				<TabsContent value="resources" className="space-y-6">
					<Card>
						<CardHeader>
							<CardTitle>Resource Utilization</CardTitle>
							<CardDescription>Assigned engineers, experts, and team members</CardDescription>
						</CardHeader>
						<CardContent>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Name</TableHead>
										<TableHead>Role</TableHead>
										<TableHead>Department</TableHead>
										<TableHead>Tasks Assigned</TableHead>
										<TableHead>Status</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									{teamMembers.length === 0 ? (
										<TableRow>
											<TableCell colSpan={5} className="text-center text-muted-foreground">
												No team members found
											</TableCell>
										</TableRow>
									) : (
										teamMembers.map((member) => {
											const assignedTasks = tasks.filter(
												(t) => t.assigneeId === member.id || t.assigneeId === member.dbId,
											).length;
											return (
												<TableRow key={member.id || member.dbId}>
													<TableCell className="font-medium">
														{member.firstName} {member.lastName}
													</TableCell>
													<TableCell>{member.role}</TableCell>
													<TableCell>{member.department || "N/A"}</TableCell>
													<TableCell>{assignedTasks}</TableCell>
													<TableCell>
														<Badge variant="default">Active</Badge>
													</TableCell>
												</TableRow>
											);
										})
									)}
								</TableBody>
							</Table>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Risks & Issues Tab */}
				<TabsContent value="risks" className="space-y-6">
					<Card>
						<CardHeader>
							<div className="flex items-center justify-between">
								<div>
									<CardTitle>Risks & Issues Register</CardTitle>
									<CardDescription>Identify, track, and mitigate project risks</CardDescription>
								</div>
								<Button onClick={() => navigate(`/department-director/implementation/${id}/add-risk`)}>
									<Icon icon="solar:add-circle-bold-duotone" size={16} className="mr-2" />
									Add Risk/Issue
								</Button>
							</div>
						</CardHeader>
						<CardContent>
							{risks.length === 0 ? (
								<div className="text-center py-12 text-muted-foreground">
									<Icon icon="solar:shield-warning-bold-duotone" size={48} className="mx-auto mb-4 text-gray-400" />
									<Text>No risks or issues recorded yet.</Text>
									<Text variant="body2" className="mt-2">
										Click "Add Risk/Issue" to record a new risk or issue.
									</Text>
								</div>
							) : (
								<div className="space-y-4">
									{risks.map((risk) => (
										<div
											key={risk.id}
											className={`p-4 rounded-lg border-2 ${
												risk.priority === "critical" || risk.priority === "high"
													? "border-red-500/40 bg-red-500/100/10"
													: risk.priority === "medium"
														? "border-amber-500/40 bg-amber-500/100/10"
														: "border-blue-500/40 bg-blue-500/100/10"
											}`}
										>
											<div className="flex items-start justify-between">
												<div className="flex-1">
													<div className="flex items-center gap-2 mb-2">
														<Icon
															icon={
																risk.type === "risk"
																	? "solar:danger-triangle-bold-duotone"
																	: "solar:info-circle-bold-duotone"
															}
															size={20}
															className={
																risk.priority === "critical" || risk.priority === "high"
																	? "text-red-600"
																	: "text-yellow-600"
															}
														/>
														<Text className="font-semibold">{risk.title}</Text>
														<Badge
															variant={
																risk.priority === "critical"
																	? "destructive"
																	: risk.priority === "high"
																		? "secondary"
																		: "default"
															}
														>
															{risk.priority?.replace(/\b\w/g, (l) => l.toUpperCase())}
														</Badge>
														<Badge variant="outline">{risk.type === "risk" ? "Risk" : "Issue"}</Badge>
													</div>
													<Text variant="body2" className="text-muted-foreground mb-2">
														{risk.description}
													</Text>
													{risk.mitigation && (
														<Text variant="body2" className="font-medium">
															Mitigation: {risk.mitigation}
														</Text>
													)}
													<Text variant="body2" className="text-muted-foreground mt-2">
														Status: {risk.status?.replace(/\b\w/g, (l) => l.toUpperCase())}
													</Text>
												</div>
												<Button variant="outline" size="sm">
													<Icon icon="solar:arrow-up-bold-duotone" size={14} className="mr-1" />
													Escalate
												</Button>
											</div>
										</div>
									))}
								</div>
							)}
						</CardContent>
					</Card>
				</TabsContent>

				{/* Quality & Compliance Tab */}
				<TabsContent value="quality" className="space-y-6">
					<Card>
						<CardHeader>
							<CardTitle>Quality & Compliance</CardTitle>
							<CardDescription>Quality checklist, ESIA, and compliance tracking</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="space-y-4">
								<div className="p-4 rounded-lg border">
									<div className="flex items-center justify-between mb-4">
										<Text className="font-semibold">Quality Checklist</Text>
										<Badge variant="default">In Progress</Badge>
									</div>
									<div className="space-y-2">
										<div className="flex items-center gap-2">
											<Icon icon="solar:check-circle-bold-duotone" size={20} className="text-green-600" />
											<Text>Technical specifications reviewed</Text>
										</div>
										<div className="flex items-center gap-2">
											<Icon icon="solar:check-circle-bold-duotone" size={20} className="text-green-600" />
											<Text>Design documents approved</Text>
										</div>
										<div className="flex items-center gap-2">
											<Icon icon="solar:clock-circle-bold-duotone" size={20} className="text-yellow-600" />
											<Text>ESIA compliance review pending</Text>
										</div>
										<div className="flex items-center gap-2">
											<Icon icon="solar:clock-circle-bold-duotone" size={20} className="text-yellow-600" />
											<Text>Safety standards verification</Text>
										</div>
									</div>
								</div>
								<div className="p-4 rounded-lg border">
									<div className="flex items-center justify-between mb-4">
										<Text className="font-semibold">ESIA Compliance</Text>
										<Badge variant="default">Compliant</Badge>
									</div>
									<Text variant="body2" className="text-muted-foreground">
										Environmental and Social Impact Assessment requirements met. All documentation submitted and
										approved.
									</Text>
								</div>
								<div className="p-4 rounded-lg border">
									<div className="flex items-center justify-between mb-4">
										<Text className="font-semibold">NCR Tracking</Text>
										<Badge variant="destructive">1 Open</Badge>
									</div>
									<div className="space-y-2">
										<div className="p-2 rounded bg-red-500/100/10 border border-red-500/40">
											<Text className="font-medium text-sm">NCR-001: Design deviation identified</Text>
											<Text variant="body2" className="text-muted-foreground">
												Requires corrective action
											</Text>
										</div>
									</div>
								</div>
							</div>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Transport & Logistics Tab */}
				<TabsContent value="transport" className="space-y-6">
					<Card>
						<CardHeader>
							<CardTitle>Transport & Logistics</CardTitle>
							<CardDescription>Trips, vehicles, and fuel consumption linked to this project</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-3 gap-4 mb-6">
								<div className="p-4 rounded-lg bg-blue-500/100/10">
									<Text variant="body2" className="text-muted-foreground">
										Total Trips
									</Text>
									<Text className="text-2xl font-bold">12</Text>
								</div>
								<div className="p-4 rounded-lg bg-emerald-500/10">
									<Text variant="body2" className="text-muted-foreground">
										Vehicles Used
									</Text>
									<Text className="text-2xl font-bold">3</Text>
								</div>
								<div className="p-4 rounded-lg bg-purple-50">
									<Text variant="body2" className="text-muted-foreground">
										Fuel Cost
									</Text>
									<Text className="text-2xl font-bold">{formatCurrency(45000)}</Text>
								</div>
							</div>
							<Table>
								<TableHeader>
									<TableRow>
										<TableHead>Trip Date</TableHead>
										<TableHead>Vehicle</TableHead>
										<TableHead>Purpose</TableHead>
										<TableHead>Fuel Cost</TableHead>
										<TableHead>Status</TableHead>
									</TableRow>
								</TableHeader>
								<TableBody>
									<TableRow>
										<TableCell>{formatDate(new Date().toISOString())}</TableCell>
										<TableCell>Vehicle-001</TableCell>
										<TableCell>Field Survey</TableCell>
										<TableCell>{formatCurrency(3500)}</TableCell>
										<TableCell>
											<Badge variant="default">Completed</Badge>
										</TableCell>
									</TableRow>
									<TableRow>
										<TableCell>{formatDate(new Date().toISOString())}</TableCell>
										<TableCell>Vehicle-002</TableCell>
										<TableCell>Site Visit</TableCell>
										<TableCell>{formatCurrency(2800)}</TableCell>
										<TableCell>
											<Badge variant="default">Completed</Badge>
										</TableCell>
									</TableRow>
								</TableBody>
							</Table>
						</CardContent>
					</Card>
				</TabsContent>

				{/* Reports Tab */}
				<TabsContent value="reports" className="space-y-6">
					<Card>
						<CardHeader>
							<CardTitle>Reports & Actions</CardTitle>
							<CardDescription>Generate reports and manage project actions</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-2 gap-4">
								<Button className="h-auto p-4 flex-col">
									<Icon icon="solar:document-text-bold-duotone" size={32} className="mb-2" />
									<Text className="font-semibold">Implementation Report</Text>
									<Text variant="body2" className="text-muted-foreground">
										Generate comprehensive report
									</Text>
								</Button>
								<Button variant="outline" className="h-auto p-4 flex-col">
									<Icon icon="solar:download-bold-duotone" size={32} className="mb-2" />
									<Text className="font-semibold">Export PDF</Text>
									<Text variant="body2" className="text-muted-foreground">
										Download as PDF
									</Text>
								</Button>
								<Button variant="outline" className="h-auto p-4 flex-col">
									<Icon icon="solar:file-excel-bold-duotone" size={32} className="mb-2" />
									<Text className="font-semibold">Export Excel</Text>
									<Text variant="body2" className="text-muted-foreground">
										Download as Excel
									</Text>
								</Button>
								<Button variant="outline" className="h-auto p-4 flex-col">
									<Icon icon="solar:check-circle-bold-duotone" size={32} className="mb-2" />
									<Text className="font-semibold">Request Approval</Text>
									<Text variant="body2" className="text-muted-foreground">
										Move to next phase
									</Text>
								</Button>
							</div>
						</CardContent>
					</Card>

					{/* Activity Log */}
					<Card>
						<CardHeader>
							<CardTitle>Activity Log & Audit Trail</CardTitle>
							<CardDescription>Track all project activities and changes</CardDescription>
						</CardHeader>
						<CardContent>
							<ScrollArea className="h-[400px]">
								<div className="space-y-4">
									<div className="flex gap-4 p-3 rounded-lg border">
										<Icon icon="solar:user-bold-duotone" size={20} className="text-blue-600" />
										<div className="flex-1">
											<Text className="font-medium">Project created</Text>
											<Text variant="body2" className="text-muted-foreground">
												{formatDate(project.createdAt)} by {project.manager}
											</Text>
										</div>
									</div>
									{deliverables.slice(0, 5).map((deliverable) => (
										<div key={deliverable.id || deliverable.dbId} className="flex gap-4 p-3 rounded-lg border">
											<Icon icon="solar:document-text-bold-duotone" size={20} className="text-green-600" />
											<div className="flex-1">
												<Text className="font-medium">Deliverable submitted: {deliverable.title}</Text>
												<Text variant="body2" className="text-muted-foreground">
													{formatDate(deliverable.submissionDate)} by {deliverable.submittedByName || "N/A"}
												</Text>
											</div>
										</div>
									))}
									{tasks.slice(0, 3).map((task) => (
										<div key={task.id || task.dbId} className="flex gap-4 p-3 rounded-lg border">
											<Icon icon="solar:checklist-bold-duotone" size={20} className="text-purple-600" />
											<div className="flex-1">
												<Text className="font-medium">Task updated: {task.title}</Text>
												<Text variant="body2" className="text-muted-foreground">
													{formatDate(task.updatedAt)} - Status: {task.status}
												</Text>
											</div>
										</div>
									))}
								</div>
							</ScrollArea>
						</CardContent>
					</Card>

					{/* Collaboration & Messenger */}
					<Card>
						<CardHeader>
							<CardTitle>Collaboration & Messenger</CardTitle>
							<CardDescription>Project-based chat, file sharing, and discussions</CardDescription>
						</CardHeader>
						<CardContent>
							<div className="grid grid-cols-2 gap-4">
								<Button
									variant="outline"
									className="h-auto p-6 flex-col"
									onClick={() => navigate(getCollaborationPath(controlPanel, "messenger"))}
								>
									<Icon icon="solar:chat-round-dots-bold-duotone" size={32} className="mb-2" />
									<Text className="font-semibold">Messenger</Text>
									<Text variant="body2" className="text-muted-foreground">
										Project team chat
									</Text>
								</Button>
								<Button
									variant="outline"
									className="h-auto p-6 flex-col"
									onClick={() => navigate(getCollaborationPath(controlPanel, "discussion"))}
								>
									<Icon icon="solar:chat-square-call-bold-duotone" size={32} className="mb-2" />
									<Text className="font-semibold">Discussions</Text>
									<Text variant="body2" className="text-muted-foreground">
										Project discussions
									</Text>
								</Button>
							</div>
						</CardContent>
					</Card>
				</TabsContent>
			</Tabs>
		</div>
	);
}
