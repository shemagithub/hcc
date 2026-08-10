import { Icon } from "@/components/icon";
import { Badge } from "@/ui/badge";
import { Button } from "@/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Text, Title } from "@/ui/typography";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Label } from "@/ui/label";
import { useState, useEffect, useMemo } from "react";
import { useSearchParams } from "react-router";
import { toast } from "sonner";
import projectService, { type Project } from "@/api/services/projectService";
import taskService, { type Task } from "@/api/services/taskService";

export default function ProjectTimelines() {
	const [searchParams] = useSearchParams();
	const initialProject = searchParams.get("projectId") || "all";
	const [selectedProject, setSelectedProject] = useState<string>(initialProject);
	const [viewMode, setViewMode] = useState("gantt");
	const [isLoadingProjects, setIsLoadingProjects] = useState(false);
	const [isLoadingTasks, setIsLoadingTasks] = useState(false);
	const [projects, setProjects] = useState<Project[]>([]);
	const [tasks, setTasks] = useState<Task[]>([]);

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

	// Load tasks
	const loadTasks = async () => {
		try {
			setIsLoadingTasks(true);
			const projectId = selectedProject !== "all" ? parseInt(selectedProject) : undefined;
			const response = await taskService.getTasks({
				projectId,
				limit: 100,
			});
			if (response.success && response.data) {
				setTasks(response.data);
			}
		} catch (error: any) {
			console.error("Error loading tasks:", error);
			toast.error(error.message || "Failed to load tasks");
		} finally {
			setIsLoadingTasks(false);
		}
	};

	useEffect(() => {
		loadProjects();
	}, []);

	useEffect(() => {
		loadTasks();
	}, [selectedProject]);

	const filteredTasks = tasks;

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

	// Calculate timeline position for Gantt chart
	const calculateTimelinePosition = (startDate: string | null, endDate: string) => {
		if (!startDate) return { left: "0%", width: "0%" };

		const start = new Date(startDate);
		const end = new Date(endDate);

		// Get all task dates to determine project range
		const allDates = tasks
			.filter((t) => t.startDate && t.dueDate)
			.flatMap((t) => [new Date(t.startDate!), new Date(t.dueDate)]);

		if (allDates.length === 0) return { left: "0%", width: "0%" };

		const projectStart = new Date(Math.min(...allDates.map((d) => d.getTime())));
		const projectEnd = new Date(Math.max(...allDates.map((d) => d.getTime())));

		// Add some padding
		projectStart.setMonth(projectStart.getMonth() - 1);
		projectEnd.setMonth(projectEnd.getMonth() + 1);

		const totalDays = Math.ceil((projectEnd.getTime() - projectStart.getTime()) / (1000 * 60 * 60 * 24));
		const taskStart = Math.ceil((start.getTime() - projectStart.getTime()) / (1000 * 60 * 60 * 24));
		const taskDuration = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

		return {
			left: `${Math.max(0, (taskStart / totalDays) * 100)}%`,
			width: `${Math.min(100, (taskDuration / totalDays) * 100)}%`,
		};
	};

	// Get month labels for timeline
	const getMonthLabels = () => {
		const allDates = tasks
			.filter((t) => t.startDate && t.dueDate)
			.flatMap((t) => [new Date(t.startDate!), new Date(t.dueDate)]);

		if (allDates.length === 0) return ["No tasks"];

		const projectStart = new Date(Math.min(...allDates.map((d) => d.getTime())));
		const projectEnd = new Date(Math.max(...allDates.map((d) => d.getTime())));

		projectStart.setMonth(projectStart.getMonth() - 1);
		projectEnd.setMonth(projectEnd.getMonth() + 1);

		const months = [];
		const current = new Date(projectStart);
		while (current <= projectEnd) {
			months.push(new Date(current));
			current.setMonth(current.getMonth() + 1);
		}

		return months.map((m) => m.toLocaleDateString("en-US", { month: "short", year: "numeric" }));
	};

	// Calendar View Component
	const CalendarView = ({
		tasks,
		projects,
		selectedProject,
		getStatusColor,
		getStatusLabel,
	}: {
		tasks: Task[];
		projects: Project[];
		selectedProject: string;
		getStatusColor: (status: string) => string;
		getStatusLabel: (status: string) => string;
	}) => {
		const [currentDate, setCurrentDate] = useState(new Date());
		const [selectedTask, setSelectedTask] = useState<Task | null>(null);
		const [showTaskDialog, setShowTaskDialog] = useState(false);

		// Get tasks for a specific date
		const getTasksForDate = (date: Date) => {
			const dateStr = date.toISOString().split("T")[0];
			return tasks.filter((task) => {
				if (!task.startDate && !task.dueDate) return false;

				const startDate = task.startDate ? new Date(task.startDate).toISOString().split("T")[0] : null;
				const dueDate = task.dueDate ? new Date(task.dueDate).toISOString().split("T")[0] : null;

				// Task is on this date if:
				// 1. It starts on this date
				// 2. It's due on this date
				// 3. This date falls between start and due date
				if (startDate && dueDate) {
					return dateStr >= startDate && dateStr <= dueDate;
				} else if (startDate) {
					return dateStr === startDate;
				} else if (dueDate) {
					return dateStr === dueDate;
				}

				return false;
			});
		};

		// Generate calendar days
		const calendarDays = useMemo(() => {
			const year = currentDate.getFullYear();
			const month = currentDate.getMonth();
			const firstDay = new Date(year, month, 1);
			const lastDay = new Date(year, month + 1, 0);
			const daysInMonth = lastDay.getDate();
			const startingDayOfWeek = firstDay.getDay();

			const days = [];

			// Add empty cells for days before the first day of the month
			for (let i = 0; i < startingDayOfWeek; i++) {
				days.push(null);
			}

			// Add all days of the month
			for (let day = 1; day <= daysInMonth; day++) {
				days.push(new Date(year, month, day));
			}

			return days;
		}, [currentDate]);

		const monthName = currentDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });

		const goToPreviousMonth = () => {
			setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
		};

		const goToNextMonth = () => {
			setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
		};

		const goToToday = () => {
			setCurrentDate(new Date());
		};

		return (
			<Card>
				<CardHeader>
					<div className="flex items-center justify-between">
						<CardTitle className="flex items-center gap-2">
							<Icon icon="solar:calendar-bold-duotone" size={20} />
							Calendar View -{" "}
							{selectedProject === "all"
								? "All Projects"
								: projects.find((p) => p.dbId?.toString() === selectedProject || p.id === selectedProject)?.name ||
									"Selected Project"}
						</CardTitle>
						<div className="flex items-center gap-2">
							<Button variant="outline" size="sm" onClick={goToPreviousMonth}>
								<Icon icon="solar:alt-arrow-left-bold-duotone" size={16} />
							</Button>
							<Button variant="outline" size="sm" onClick={goToToday}>
								Today
							</Button>
							<Button variant="outline" size="sm" onClick={goToNextMonth}>
								<Icon icon="solar:alt-arrow-right-bold-duotone" size={16} />
							</Button>
						</div>
					</div>
				</CardHeader>
				<CardContent>
					{filteredTasks.length === 0 ? (
						<div className="text-center py-8">
							<Text className="text-muted-foreground">No tasks found for the selected project</Text>
						</div>
					) : (
						<div className="space-y-4">
							{/* Month Header */}
							<div className="text-center mb-4">
								<Text className="text-2xl font-bold">{monthName}</Text>
							</div>

							{/* Day Headers */}
							<div className="grid grid-cols-7 gap-2 mb-2">
								{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => (
									<div key={day} className="p-2 text-center font-semibold text-muted-foreground text-sm">
										{day}
									</div>
								))}
							</div>

							{/* Calendar Grid */}
							<div className="grid grid-cols-7 gap-2">
								{calendarDays.map((date, index) => {
									if (!date) {
										return (
											<div key={`empty-${index}`} className="min-h-[100px] border border-gray-200 rounded bg-gray-50" />
										);
									}

									const dateStr = date.toISOString().split("T")[0];
									const dayTasks = getTasksForDate(date);
									const isToday = dateStr === new Date().toISOString().split("T")[0];
									const isPastMonth = date.getMonth() !== currentDate.getMonth();

									return (
										<div
											key={dateStr}
											className={`min-h-[100px] border rounded p-2 ${
												isToday ? "border-primary bg-primary/5" : "border-gray-200 bg-white"
											} ${isPastMonth ? "opacity-50" : ""}`}
										>
											<div className={`text-sm font-semibold mb-1 ${isToday ? "text-primary" : "text-gray-700"}`}>
												{date.getDate()}
											</div>
											<div className="space-y-1 overflow-y-auto max-h-[80px]">
												{dayTasks.slice(0, 3).map((task) => {
													const project = projects.find(
														(p) => p.dbId === task.projectId || p.id === task.projectId?.toString(),
													);
													const isStartDate = task.startDate === dateStr;
													const isDueDate = task.dueDate === dateStr;

													return (
														<div
															key={task.id || task.dbId}
															className={`text-xs p-1 rounded truncate cursor-pointer hover:opacity-80 transition-opacity ${
																isStartDate && isDueDate
																	? "bg-blue-500 text-white"
																	: isStartDate
																		? "bg-green-500 text-white"
																		: isDueDate
																			? "bg-red-500 text-white"
																			: "bg-blue-300 text-blue-900"
															}`}
															title={`${task.title} - ${project?.name || "No Project"}`}
															onClick={(e) => {
																e.stopPropagation();
																setSelectedTask(task);
																setShowTaskDialog(true);
															}}
														>
															<div className="font-medium truncate">{task.title}</div>
															{project && <div className="text-[10px] opacity-90 truncate">{project.name}</div>}
														</div>
													);
												})}
												{dayTasks.length > 3 && (
													<button
														className="text-xs text-primary hover:text-primary/80 text-center pt-1 w-full font-medium"
														onClick={(e) => {
															e.stopPropagation();
															// Show first task that wasn't displayed
															const hiddenTask = dayTasks[3];
															if (hiddenTask) {
																setSelectedTask(hiddenTask);
																setShowTaskDialog(true);
															}
														}}
													>
														+{dayTasks.length - 3} more
													</button>
												)}
											</div>
										</div>
									);
								})}
							</div>

							{/* Legend */}
							<div className="mt-4 pt-4 border-t">
								<Text className="text-sm font-semibold mb-2">Legend:</Text>
								<div className="flex flex-wrap gap-4 text-xs">
									<div className="flex items-center gap-2">
										<div className="w-4 h-4 rounded bg-green-500"></div>
										<Text>Task Start Date</Text>
									</div>
									<div className="flex items-center gap-2">
										<div className="w-4 h-4 rounded bg-red-500"></div>
										<Text>Task Due Date</Text>
									</div>
									<div className="flex items-center gap-2">
										<div className="w-4 h-4 rounded bg-blue-500"></div>
										<Text>Start & Due Same Day</Text>
									</div>
									<div className="flex items-center gap-2">
										<div className="w-4 h-4 rounded bg-blue-300"></div>
										<Text>Task Duration</Text>
									</div>
								</div>
							</div>
						</div>
					)}

					{/* Task Details Dialog */}
					<Dialog open={showTaskDialog} onOpenChange={setShowTaskDialog}>
						<DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
							<DialogHeader>
								<DialogTitle className="flex items-center gap-2">
									<Icon icon="solar:task-square-bold-duotone" size={20} />
									Task Details
								</DialogTitle>
								<DialogDescription>View detailed information about the selected task</DialogDescription>
							</DialogHeader>
							{selectedTask && (
								<div className="space-y-4">
									{/* Task Title */}
									<div className="space-y-2">
										<Label className="text-sm font-semibold">Task Title</Label>
										<Text className="text-lg font-bold">{selectedTask.title}</Text>
									</div>

									{/* Task Description */}
									{selectedTask.description && (
										<div className="space-y-2">
											<Label className="text-sm font-semibold">Description</Label>
											<Text className="text-sm text-muted-foreground whitespace-pre-wrap">
												{selectedTask.description}
											</Text>
										</div>
									)}

									{/* Task Information Grid */}
									<div className="grid grid-cols-2 gap-4">
										<div className="space-y-2">
											<Label className="text-sm font-semibold">Project</Label>
											<Text className="text-sm">
												{projects.find(
													(p) => p.dbId === selectedTask.projectId || p.id === selectedTask.projectId?.toString(),
												)?.name || "No Project"}
											</Text>
										</div>
										<div className="space-y-2">
											<Label className="text-sm font-semibold">Status</Label>
											<Badge className={getStatusColor(selectedTask.status)}>
												{getStatusLabel(selectedTask.status)}
											</Badge>
										</div>
										<div className="space-y-2">
											<Label className="text-sm font-semibold">Priority</Label>
											<Badge
												className={getStatusColor(
													selectedTask.priority === "urgent"
														? "overdue"
														: selectedTask.priority === "high"
															? "in_progress"
															: "pending",
												)}
											>
												{selectedTask.priority.charAt(0).toUpperCase() + selectedTask.priority.slice(1)}
											</Badge>
										</div>
										<div className="space-y-2">
											<Label className="text-sm font-semibold">Progress</Label>
											<Text className="text-sm">{selectedTask.progress}%</Text>
										</div>
										<div className="space-y-2">
											<Label className="text-sm font-semibold">Start Date</Label>
											<Text className="text-sm">
												{selectedTask.startDate
													? new Date(selectedTask.startDate).toLocaleDateString("en-US", {
															year: "numeric",
															month: "long",
															day: "numeric",
														})
													: "Not set"}
											</Text>
										</div>
										<div className="space-y-2">
											<Label className="text-sm font-semibold">Due Date</Label>
											<Text className="text-sm">
												{selectedTask.dueDate
													? new Date(selectedTask.dueDate).toLocaleDateString("en-US", {
															year: "numeric",
															month: "long",
															day: "numeric",
														})
													: "Not set"}
											</Text>
										</div>
									</div>

									{/* Assignees */}
									<div className="space-y-2">
										<Label className="text-sm font-semibold">Assignees</Label>
										{selectedTask.assigneeNames && selectedTask.assigneeNames.length > 0 ? (
											<div className="flex flex-wrap gap-2">
												{selectedTask.assigneeNames.map((name, idx) => (
													<Badge key={idx} variant="outline">
														{name}
													</Badge>
												))}
											</div>
										) : selectedTask.assigneeName ? (
											<Badge variant="outline">{selectedTask.assigneeName}</Badge>
										) : selectedTask.assigneeFirstName && selectedTask.assigneeLastName ? (
											<Badge variant="outline">
												{selectedTask.assigneeFirstName} {selectedTask.assigneeLastName}
											</Badge>
										) : (
											<Text className="text-sm text-muted-foreground">Unassigned</Text>
										)}
									</div>

									{/* Additional Information */}
									{(selectedTask.estimatedHours || selectedTask.actualHours) && (
										<div className="grid grid-cols-2 gap-4">
											{selectedTask.estimatedHours && (
												<div className="space-y-2">
													<Label className="text-sm font-semibold">Estimated Hours</Label>
													<Text className="text-sm">{selectedTask.estimatedHours} hours</Text>
												</div>
											)}
											{selectedTask.actualHours && (
												<div className="space-y-2">
													<Label className="text-sm font-semibold">Actual Hours</Label>
													<Text className="text-sm">{selectedTask.actualHours} hours</Text>
												</div>
											)}
										</div>
									)}

									{/* Tags */}
									{selectedTask.tags && selectedTask.tags.length > 0 && (
										<div className="space-y-2">
											<Label className="text-sm font-semibold">Tags</Label>
											<div className="flex flex-wrap gap-2">
												{selectedTask.tags.map((tag, idx) => (
													<Badge key={idx} variant="secondary">
														{tag}
													</Badge>
												))}
											</div>
										</div>
									)}

									{/* Dependencies */}
									{selectedTask.dependencies && selectedTask.dependencies.length > 0 && (
										<div className="space-y-2">
											<Label className="text-sm font-semibold">Dependencies</Label>
											<div className="flex flex-wrap gap-2">
												{selectedTask.dependencies.map((dep, idx) => (
													<Badge key={idx} variant="outline">
														{dep}
													</Badge>
												))}
											</div>
										</div>
									)}
								</div>
							)}
						</DialogContent>
					</Dialog>
				</CardContent>
			</Card>
		);
	};

	return (
		<div className="space-y-6">
			{/* Header */}
			<div className="flex items-center justify-between">
				<div>
					<Title as="h1" className="text-3xl font-bold">
						Project Timelines
					</Title>
					<Text className="text-muted-foreground">
						Visualize project progress with Gantt charts and milestone tracking
					</Text>
				</div>
				<div className="flex items-center gap-2">
					<Button variant="outline" className="flex items-center gap-2">
						<Icon icon="solar:download-bold-duotone" size={16} />
						Export Timeline
					</Button>
				</div>
			</div>

			{/* Controls */}
			<Card>
				<CardContent className="p-4">
					<div className="flex flex-col md:flex-row gap-4">
						<div className="flex-1">
							<Select value={selectedProject} onValueChange={setSelectedProject} disabled={isLoadingProjects}>
								<SelectTrigger className="w-full md:w-64">
									<SelectValue placeholder={isLoadingProjects ? "Loading projects..." : "Select project"} />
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
						</div>
						<div className="flex gap-2">
							<Button variant={viewMode === "gantt" ? "default" : "outline"} onClick={() => setViewMode("gantt")}>
								<Icon icon="solar:chart-2-bold-duotone" size={16} />
								Gantt Chart
							</Button>
							<Button variant={viewMode === "calendar" ? "default" : "outline"} onClick={() => setViewMode("calendar")}>
								<Icon icon="solar:calendar-bold-duotone" size={16} />
								Calendar View
							</Button>
						</div>
					</div>
				</CardContent>
			</Card>

			{/* Loading State */}
			{(isLoadingProjects || isLoadingTasks) && (
				<Card>
					<CardContent className="p-8 text-center">
						<Icon icon="solar:loading-bold-duotone" className="h-8 w-8 animate-spin mx-auto mb-4" />
						<Text className="text-muted-foreground">Loading timeline data...</Text>
					</CardContent>
				</Card>
			)}

			{/* Gantt Chart View */}
			{!isLoadingProjects && !isLoadingTasks && viewMode === "gantt" && (
				<Card>
					<CardHeader>
						<CardTitle className="flex items-center gap-2">
							<Icon icon="solar:chart-2-bold-duotone" size={20} />
							Gantt Chart -{" "}
							{selectedProject === "all"
								? "All Projects"
								: projects.find((p) => p.dbId?.toString() === selectedProject || p.id === selectedProject)?.name ||
									"Selected Project"}
						</CardTitle>
					</CardHeader>
					<CardContent>
						{filteredTasks.length === 0 ? (
							<div className="text-center py-8">
								<Text className="text-muted-foreground">No tasks found for the selected project</Text>
							</div>
						) : (
							<div className="space-y-4">
								{/* Timeline Header */}
								<div className="flex items-center gap-4 mb-4">
									<div className="w-64 font-semibold">Task</div>
									<div className="flex-1 relative">
										<div className="flex justify-between text-sm text-muted-foreground">
											{getMonthLabels().map((label, idx) => (
												<span key={idx}>{label}</span>
											))}
										</div>
									</div>
									<div className="w-32 text-center font-semibold">Progress</div>
									<div className="w-24 text-center font-semibold">Status</div>
								</div>

								{/* Timeline Tasks */}
								{filteredTasks
									.filter((task) => task.startDate && task.dueDate)
									.map((task) => {
										const project = projects.find(
											(p) => p.dbId === task.projectId || p.id === task.projectId?.toString(),
										);
										const timelinePos = calculateTimelinePosition(task.startDate, task.dueDate);

										return (
											<div key={task.id || task.dbId} className="flex items-center gap-4 py-2 border-b">
												<div className="w-64">
													<Text className="font-medium">{task.title}</Text>
													<Text variant="body2" className="text-muted-foreground">
														{project?.name || "No Project"} •{" "}
														{task.assigneeName || (task.assigneeFirstName && task.assigneeLastName)
															? `${task.assigneeFirstName} ${task.assigneeLastName}`
															: "Unassigned"}
													</Text>
												</div>
												<div className="flex-1 relative h-8 bg-gray-100 rounded">
													<div
														className="absolute top-0 h-full bg-blue-500 rounded flex items-center justify-center text-white text-xs font-medium"
														style={{
															left: timelinePos.left,
															width: timelinePos.width,
														}}
													>
														{task.progress}%
													</div>
												</div>
												<div className="w-32 text-center">
													<Text className="font-medium">{task.progress}%</Text>
												</div>
												<div className="w-24 text-center">
													<Badge className={getStatusColor(task.status)}>{getStatusLabel(task.status)}</Badge>
												</div>
											</div>
										);
									})}
							</div>
						)}
					</CardContent>
				</Card>
			)}

			{/* Calendar View */}
			{!isLoadingProjects && !isLoadingTasks && viewMode === "calendar" && (
				<CalendarView
					tasks={filteredTasks}
					projects={projects}
					selectedProject={selectedProject}
					getStatusColor={getStatusColor}
					getStatusLabel={getStatusLabel}
				/>
			)}
		</div>
	);
}
