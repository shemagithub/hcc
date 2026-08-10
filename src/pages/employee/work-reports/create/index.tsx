import { Card, CardContent, CardHeader, CardTitle } from "@/ui/card";
import { Button } from "@/ui/button";
import { Icon } from "@/components/icon";
import { Text } from "@/ui/typography";
import { useNavigate } from "react-router";
import { useState, useEffect } from "react";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Textarea } from "@/ui/textarea";
import { Checkbox } from "@/ui/checkbox";
import { Badge } from "@/ui/badge";
import { toast } from "sonner";
import workReportService from "@/api/services/workReportService";
import taskService, { type Task } from "@/api/services/taskService";
import projectService, { type Project } from "@/api/services/projectService";
import projectTeamService from "@/api/services/projectTeamService";
import { useStaffInfo } from "@/store/staffStore";
import { usePortalBasePath } from "@/hooks/use-portal-base-path";
import { useSearchParams } from "react-router";

export default function CreateWorkReportPage() {
	const navigate = useNavigate();
	const portalBase = usePortalBasePath();
	const [searchParams] = useSearchParams();
	const staff = useStaffInfo();
	const [formData, setFormData] = useState({
		projectId: searchParams.get("projectId")
			? parseInt(searchParams.get("projectId") || "0", 10) || undefined
			: undefined,
		reportType: "daily" as "daily" | "weekly" | "milestone" | "monthly",
		reportDate: new Date().toISOString().split("T")[0],
		periodStart: "",
		periodEnd: "",
		progressSummary: "",
		challenges: "",
		recommendations: "",
		nextSteps: "",
		notes: "",
	});
	const [tasks, setTasks] = useState<Task[]>([]);
	const [projects, setProjects] = useState<Project[]>([]);
	const [selectedCompletedTasks, setSelectedCompletedTasks] = useState<string[]>([]);
	const [selectedInProgressTasks, setSelectedInProgressTasks] = useState<string[]>([]);
	const [isLoading, setIsLoading] = useState(false);
	const [isLoadingTasks, setIsLoadingTasks] = useState(false);

	useEffect(() => {
		loadProjects();
		loadTasks();
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, []);

	useEffect(() => {
		loadTasks(formData.projectId);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [formData.projectId]);

	const loadProjects = async () => {
		try {
			if (portalBase === "/project-team") {
				const response = await projectTeamService.getWorkspace();
				if (response.success && response.data?.projects) {
					setProjects(response.data.projects);
					return;
				}
			}

			const response = await projectService.getProjects({ limit: 100 });
			if (response.success && response.data) {
				setProjects(Array.isArray(response.data) ? response.data : []);
			} else {
				setProjects([]);
			}
		} catch (error: any) {
			console.error("Error loading projects:", error);
			setProjects([]);
		}
	};

	const loadTasks = async (projectId?: number) => {
		try {
			setIsLoadingTasks(true);
			const staffId = staff?.id || staff?.dbId;
			if (!staffId) {
				console.warn("No staff ID found");
				setTasks([]);
				return;
			}

			const params: any = {
				assigneeId: staffId,
				limit: 1000,
			};

			if (projectId) {
				params.projectId = projectId;
			}

			const response = await taskService.getTasks(params);
			if (response.success && response.data) {
				setTasks(Array.isArray(response.data) ? response.data : []);
			} else {
				setTasks([]);
			}
		} catch (error: any) {
			console.error("Error loading tasks:", error);
			setTasks([]);
		} finally {
			setIsLoadingTasks(false);
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		try {
			setIsLoading(true);

			// Validate required fields
			if (!formData.progressSummary || !formData.progressSummary.trim()) {
				toast.error("Progress summary is required");
				setIsLoading(false);
				return;
			}

			if (!formData.reportDate) {
				toast.error("Report date is required");
				setIsLoading(false);
				return;
			}

			// Prepare report data - ensure all fields are properly formatted
			const reportData: any = {
				reportType: formData.reportType,
				reportDate: formData.reportDate,
				progressSummary: formData.progressSummary.trim(),
				status: "submitted",
			};

			// Add optional fields only if they have values
			if (formData.projectId && formData.projectId > 0) {
				reportData.projectId = formData.projectId;
			}

			if (formData.periodStart && formData.periodStart.trim()) {
				reportData.periodStart = formData.periodStart.trim();
			}

			if (formData.periodEnd && formData.periodEnd.trim()) {
				reportData.periodEnd = formData.periodEnd.trim();
			}

			if (selectedCompletedTasks.length > 0) {
				reportData.tasksCompleted = selectedCompletedTasks;
			}

			if (selectedInProgressTasks.length > 0) {
				reportData.tasksInProgress = selectedInProgressTasks;
			}

			if (formData.challenges && formData.challenges.trim()) {
				reportData.challenges = formData.challenges.trim();
			}

			if (formData.recommendations && formData.recommendations.trim()) {
				reportData.recommendations = formData.recommendations.trim();
			}

			if (formData.nextSteps && formData.nextSteps.trim()) {
				reportData.nextSteps = formData.nextSteps.trim();
			}

			if (formData.notes && formData.notes.trim()) {
				reportData.notes = formData.notes.trim();
			}

			console.log("Submitting work report with data:", reportData);

			const response = await workReportService.createWorkReport(reportData);

			console.log("Work report response:", response);

			if (response && response.success) {
				toast.success(response.message || "Work report submitted successfully!");
				// Reset form
				setFormData({
					projectId: undefined,
					reportType: "daily",
					reportDate: new Date().toISOString().split("T")[0],
					periodStart: "",
					periodEnd: "",
					progressSummary: "",
					challenges: "",
					recommendations: "",
					nextSteps: "",
					notes: "",
				});
				setSelectedCompletedTasks([]);
				setSelectedInProgressTasks([]);
				navigate(`${portalBase}/work-reports`);
			} else {
				toast.error(response?.message || "Failed to submit report");
			}
		} catch (error: any) {
			console.error("Error submitting report:", error);
			console.error("Error details:", {
				message: error.message,
				response: error.response,
				data: error.response?.data,
			});
			const errorMessage =
				error.response?.data?.message || error.message || "Failed to submit report. Please try again.";
			toast.error(errorMessage);
		} finally {
			setIsLoading(false);
		}
	};

	const toggleTaskSelection = (taskId: string, isCompleted: boolean) => {
		if (!taskId) return; // Don't allow empty task IDs

		if (isCompleted) {
			setSelectedCompletedTasks((prev) =>
				prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId],
			);
		} else {
			setSelectedInProgressTasks((prev) =>
				prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId],
			);
		}
	};

	return (
		<div className="space-y-6">
			<div className="flex items-center justify-between">
				<div>
					<h1 className="text-3xl font-bold text-gray-900">Create Work Report</h1>
					<Text className="text-gray-600 mt-1">Submit a daily, weekly, or milestone work report</Text>
				</div>
				<Button variant="outline" onClick={() => navigate(`${portalBase}/work-reports`)}>
					<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
					Back to Reports
				</Button>
			</div>

			<Card>
				<CardHeader>
					<CardTitle>Report Information</CardTitle>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSubmit} className="space-y-6">
						<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label>Report Type *</Label>
								<Select
									value={formData.reportType}
									onValueChange={(value: any) => setFormData({ ...formData, reportType: value })}
								>
									<SelectTrigger>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="daily">Daily Report</SelectItem>
										<SelectItem value="weekly">Weekly Report</SelectItem>
										<SelectItem value="monthly">Monthly Report</SelectItem>
										<SelectItem value="milestone">Milestone Report</SelectItem>
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-2">
								<Label>Project</Label>
								<Select
									value={formData.projectId?.toString() || "none"}
									onValueChange={(value) =>
										setFormData({ ...formData, projectId: value !== "none" ? parseInt(value) : undefined })
									}
								>
									<SelectTrigger>
										<SelectValue placeholder="Select project (optional)" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="none">No project</SelectItem>
										{projects
											.filter((p) => p.dbId || p.id)
											.map((project) => {
												const projectId = (project.dbId || project.id)?.toString();
												if (!projectId) return null;
												return (
													<SelectItem key={project.id || project.dbId} value={projectId}>
														{project.name}
													</SelectItem>
												);
											})}
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-2">
								<Label>Report Date *</Label>
								<Input
									type="date"
									value={formData.reportDate}
									onChange={(e) => setFormData({ ...formData, reportDate: e.target.value })}
									required
								/>
							</div>
							{formData.reportType === "weekly" || formData.reportType === "monthly" ? (
								<>
									<div className="space-y-2">
										<Label>Period Start</Label>
										<Input
											type="date"
											value={formData.periodStart}
											onChange={(e) => setFormData({ ...formData, periodStart: e.target.value })}
										/>
									</div>
									<div className="space-y-2">
										<Label>Period End</Label>
										<Input
											type="date"
											value={formData.periodEnd}
											onChange={(e) => setFormData({ ...formData, periodEnd: e.target.value })}
										/>
									</div>
								</>
							) : null}
						</div>

						<div className="space-y-2">
							<Label>Progress Summary *</Label>
							<Textarea
								value={formData.progressSummary}
								onChange={(e) => setFormData({ ...formData, progressSummary: e.target.value })}
								placeholder="Describe your progress, work completed, and achievements..."
								rows={4}
								required
							/>
						</div>

						{/* Tasks Section */}
						<div className="space-y-4 border rounded-lg p-4">
							<Label className="text-base font-semibold">Tasks Assigned to You</Label>
							{isLoadingTasks ? (
								<div className="text-center py-4">
									<Icon icon="solar:loading-bold-duotone" className="h-5 w-5 animate-spin mx-auto" />
									<Text className="text-sm text-muted-foreground mt-2">Loading tasks...</Text>
								</div>
							) : tasks.length === 0 ? (
								<Text className="text-sm text-muted-foreground">No tasks assigned to you.</Text>
							) : (
								<div className="space-y-4">
									{/* Completed Tasks */}
									<div>
										<Label className="text-sm font-medium mb-2 block">Completed Tasks</Label>
										<div className="space-y-2 max-h-40 overflow-y-auto">
											{tasks
												.filter((t) => t.status === "completed" && (t.id || t.dbId))
												.map((task) => {
													const taskId = (task.dbId || task.id)?.toString();
													if (!taskId) return null;
													return (
														<div key={task.id || task.dbId} className="flex items-center space-x-2 p-2 border rounded">
															<Checkbox
																checked={selectedCompletedTasks.includes(taskId)}
																onCheckedChange={() => toggleTaskSelection(taskId, true)}
															/>
															<div className="flex-1">
																<Text className="text-sm font-medium">{task.title}</Text>
																{task.projectName && (
																	<Text className="text-xs text-muted-foreground">{task.projectName}</Text>
																)}
															</div>
															<Badge variant="success" className="text-xs">
																Completed
															</Badge>
														</div>
													);
												})}
											{tasks.filter((t) => t.status === "completed").length === 0 && (
												<Text className="text-sm text-muted-foreground">No completed tasks</Text>
											)}
										</div>
									</div>

									{/* In Progress Tasks */}
									<div>
										<Label className="text-sm font-medium mb-2 block">In Progress Tasks</Label>
										<div className="space-y-2 max-h-40 overflow-y-auto">
											{tasks
												.filter((t) => t.status === "in_progress" && (t.id || t.dbId))
												.map((task) => {
													const taskId = (task.dbId || task.id)?.toString();
													if (!taskId) return null;
													return (
														<div key={task.id || task.dbId} className="flex items-center space-x-2 p-2 border rounded">
															<Checkbox
																checked={selectedInProgressTasks.includes(taskId)}
																onCheckedChange={() => toggleTaskSelection(taskId, false)}
															/>
															<div className="flex-1">
																<Text className="text-sm font-medium">{task.title}</Text>
																{task.projectName && (
																	<Text className="text-xs text-muted-foreground">{task.projectName}</Text>
																)}
															</div>
															<Badge variant="default" className="text-xs">
																In Progress
															</Badge>
														</div>
													);
												})}
											{tasks.filter((t) => t.status === "in_progress").length === 0 && (
												<Text className="text-sm text-muted-foreground">No in-progress tasks</Text>
											)}
										</div>
									</div>
								</div>
							)}
						</div>

						<div className="space-y-2">
							<Label>Challenges & Risks</Label>
							<Textarea
								value={formData.challenges}
								onChange={(e) => setFormData({ ...formData, challenges: e.target.value })}
								placeholder="Describe any challenges or risks encountered..."
								rows={3}
							/>
						</div>

						<div className="space-y-2">
							<Label>Recommendations</Label>
							<Textarea
								value={formData.recommendations}
								onChange={(e) => setFormData({ ...formData, recommendations: e.target.value })}
								placeholder="Provide recommendations or suggestions..."
								rows={3}
							/>
						</div>

						<div className="space-y-2">
							<Label>Next Steps</Label>
							<Textarea
								value={formData.nextSteps}
								onChange={(e) => setFormData({ ...formData, nextSteps: e.target.value })}
								placeholder="Describe planned next steps..."
								rows={3}
							/>
						</div>

						<div className="space-y-2">
							<Label>Additional Notes</Label>
							<Textarea
								value={formData.notes}
								onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
								placeholder="Any additional notes or comments..."
								rows={2}
							/>
						</div>

						<div className="space-y-2">
							<Label>Attach Files (Optional)</Label>
							<Input type="file" multiple accept=".pdf,.doc,.docx,.jpg,.png" />
							<Text className="text-sm text-muted-foreground">
								You can attach photos, drawings, or documents (PDF, DOC, JPG, PNG)
							</Text>
						</div>

						<div className="flex justify-end space-x-2">
							<Button
								type="button"
								variant="outline"
								onClick={() => navigate("/employee/work-reports")}
								disabled={isLoading}
							>
								Cancel
							</Button>
							<Button type="submit" disabled={isLoading}>
								{isLoading ? (
									<>
										<Icon icon="solar:loading-bold-duotone" size={16} className="mr-2 animate-spin" />
										Submitting...
									</>
								) : (
									<>
										<Icon icon="solar:check-circle-bold-duotone" size={16} className="mr-2" />
										Submit Report
									</>
								)}
							</Button>
						</div>
					</form>
				</CardContent>
			</Card>
		</div>
	);
}
