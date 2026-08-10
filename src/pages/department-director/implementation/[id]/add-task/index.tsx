import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { Icon } from "@/components/icon";
import { Button } from "@/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/ui/card";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Textarea } from "@/ui/textarea";
import { toast } from "sonner";
import taskService, { type CreateTaskRequest } from "@/api/services/taskService";
import projectService, { type Project } from "@/api/services/projectService";
import staffService, { type StaffUser } from "@/api/services/staffService";

const UNASSIGNED_ASSIGNEE = "unassigned";

export default function AddTaskPage() {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const [project, setProject] = useState<Project | null>(null);
	const [staffMembers, setStaffMembers] = useState<StaffUser[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [isSubmitting, setIsSubmitting] = useState(false);

	const [formData, setFormData] = useState<CreateTaskRequest>({
		title: "",
		description: "",
		projectId: undefined,
		assigneeId: undefined,
		status: "pending",
		priority: "medium",
		startDate: "",
		dueDate: "",
		progress: 0,
		estimatedHours: undefined,
		actualHours: undefined,
	});

	useEffect(() => {
		if (id) {
			loadData();
		}
	}, [id]);

	const loadData = async () => {
		try {
			setIsLoading(true);

			// Load project
			if (id) {
				const projectResponse = await projectService.getProjectById(id);
				if (projectResponse.success && projectResponse.data) {
					const projectData = projectResponse.data;
					setProject(projectData);
					setFormData((prev) => ({
						...prev,
						projectId: projectData.dbId || parseInt(projectData.id || "0"),
					}));
				}
			}

			// Load staff members
			const staffResponse = await staffService.getStaffList({ limit: 1000 });
			if (staffResponse.success && staffResponse.data) {
				setStaffMembers(Array.isArray(staffResponse.data) ? staffResponse.data : []);
			}
		} catch (error: any) {
			console.error("Error loading data:", error);
			toast.error("Failed to load data");
		} finally {
			setIsLoading(false);
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		if (!formData.title || !formData.dueDate) {
			toast.error("Title and due date are required");
			return;
		}

		if (!formData.projectId) {
			toast.error("Project ID is required");
			return;
		}

		try {
			setIsSubmitting(true);
			const response = await taskService.createTask(formData);

			if (response.success) {
				toast.success("Task created successfully");
				window.dispatchEvent(new Event("taskCreated"));
				navigate(`/department-director/implementation/${id}?tab=tasks`);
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

	if (isLoading) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<Icon icon="solar:loading-circle-bold-duotone" size={32} className="animate-spin text-primary" />
			</div>
		);
	}

	return (
		<div className="container mx-auto py-6 space-y-6 max-w-4xl">
			<Card>
				<CardHeader>
					<div className="flex items-center justify-between">
						<div>
							<CardTitle>Add New Task</CardTitle>
							<CardDescription>Create a new task for {project?.name || "this project"}</CardDescription>
						</div>
						<Button variant="ghost" onClick={() => navigate(`/department-director/implementation/${id}`)}>
							<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
							Back
						</Button>
					</div>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSubmit} className="space-y-6">
						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="title">Task Title *</Label>
								<Input
									id="title"
									value={formData.title}
									onChange={(e) => setFormData({ ...formData, title: e.target.value })}
									required
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="priority">Priority *</Label>
								<Select
									value={formData.priority}
									onValueChange={(value: any) => setFormData({ ...formData, priority: value })}
								>
									<SelectTrigger>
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

						<div className="space-y-2">
							<Label htmlFor="description">Description</Label>
							<Textarea
								id="description"
								value={formData.description || ""}
								onChange={(e) => setFormData({ ...formData, description: e.target.value })}
								rows={4}
							/>
						</div>

						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="assignee">Assignee</Label>
								<Select
									value={formData.assigneeId != null ? String(formData.assigneeId) : UNASSIGNED_ASSIGNEE}
									onValueChange={(value) =>
										setFormData({
											...formData,
											assigneeId: value === UNASSIGNED_ASSIGNEE ? undefined : parseInt(value, 10),
										})
									}
								>
									<SelectTrigger>
										<SelectValue placeholder="Select assignee" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value={UNASSIGNED_ASSIGNEE}>Unassigned</SelectItem>
										{staffMembers
											.filter((member) => member.id || member.dbId)
											.map((member) => {
												const memberId = String(member.id || member.dbId);
												return (
													<SelectItem key={memberId} value={memberId}>
														{member.firstName} {member.lastName} ({member.role})
													</SelectItem>
												);
											})}
									</SelectContent>
								</Select>
							</div>
							<div className="space-y-2">
								<Label htmlFor="status">Status *</Label>
								<Select
									value={formData.status}
									onValueChange={(value: any) => setFormData({ ...formData, status: value })}
								>
									<SelectTrigger>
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
						</div>

						<div className="grid grid-cols-3 gap-4">
							<div className="space-y-2">
								<Label htmlFor="startDate">Start Date</Label>
								<Input
									id="startDate"
									type="date"
									value={formData.startDate || ""}
									onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="dueDate">Due Date *</Label>
								<Input
									id="dueDate"
									type="date"
									value={formData.dueDate || ""}
									onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
									required
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="progress">Progress (%)</Label>
								<Input
									id="progress"
									type="number"
									min="0"
									max="100"
									value={formData.progress || 0}
									onChange={(e) => setFormData({ ...formData, progress: parseInt(e.target.value) || 0 })}
								/>
							</div>
						</div>

						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="estimatedHours">Estimated Hours</Label>
								<Input
									id="estimatedHours"
									type="number"
									min="0"
									value={formData.estimatedHours || ""}
									onChange={(e) =>
										setFormData({ ...formData, estimatedHours: parseFloat(e.target.value) || undefined })
									}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="actualHours">Actual Hours</Label>
								<Input
									id="actualHours"
									type="number"
									min="0"
									value={formData.actualHours || ""}
									onChange={(e) => setFormData({ ...formData, actualHours: parseFloat(e.target.value) || undefined })}
								/>
							</div>
						</div>

						<div className="flex justify-end gap-4 pt-4">
							<Button
								type="button"
								variant="outline"
								onClick={() => navigate(`/department-director/implementation/${id}`)}
							>
								Cancel
							</Button>
							<Button type="submit" disabled={isSubmitting}>
								{isSubmitting ? (
									<>
										<Icon icon="solar:loading-circle-bold-duotone" size={16} className="mr-2 animate-spin" />
										Creating...
									</>
								) : (
									<>
										<Icon icon="solar:check-circle-bold-duotone" size={16} className="mr-2" />
										Create Task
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
