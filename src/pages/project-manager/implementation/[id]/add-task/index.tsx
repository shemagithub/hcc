import { useState, useEffect } from "react";
import { useParams, useNavigate, useSearchParams } from "react-router";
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
import projectTeamService, { type ProjectTeamResourceMember } from "@/api/services/projectTeamService";
import { useImplementationBasePath } from "@/hooks/use-implementation-base-path";
import implementationService from "@/api/services/implementationService";
import { DocumentAttachmentField } from "@/components/document-attachment/attachment-field";
import { resolveProjectDbId, resolveProjectRouteId } from "@/utils/project-utils";
import { IMPLEMENTATION_PHASES } from "@/constants/implementation-phases";

const UNASSIGNED_ASSIGNEE = "unassigned";

async function loadProjectForRoute(id: string): Promise<Project | null> {
	const projectResponse = await projectService.getProjectById(id);
	if (projectResponse.success && projectResponse.data) {
		return projectResponse.data;
	}

	const implResponse = await implementationService.getImplementationById(id);
	if (implResponse.success && implResponse.data?.projectId) {
		const linkedProject = await projectService.getProjectById(String(implResponse.data.projectId));
		if (linkedProject.success && linkedProject.data) {
			return linkedProject.data;
		}
	}

	return null;
}

export default function AddTaskPage() {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const [searchParams] = useSearchParams();
	const phaseTag = searchParams.get("phase");
	const basePath = useImplementationBasePath();
	const [project, setProject] = useState<Project | null>(null);
	const [teamMembers, setTeamMembers] = useState<ProjectTeamResourceMember[]>([]);
	const [isLoading, setIsLoading] = useState(true);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [attachment, setAttachment] = useState<{ fileData: string | null; fileName: string | null }>({
		fileData: null,
		fileName: null,
	});

	const projectDbId = resolveProjectDbId(project);
	const projectRouteId = resolveProjectRouteId(project) || id;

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
		tags: phaseTag ? [phaseTag] : [],
	});
	const [selectedPhase, setSelectedPhase] = useState(phaseTag || "none");

	useEffect(() => {
		if (id) {
			void loadData();
		}
	}, [id]);

	const loadData = async () => {
		if (!id) return;

		try {
			setIsLoading(true);
			setLoadError(null);

			const projectData = await loadProjectForRoute(id);
			if (!projectData) {
				setLoadError("Project not found. Open this page from one of your assigned implementation projects.");
				setProject(null);
				return;
			}

			const dbId = resolveProjectDbId(projectData);
			if (!dbId) {
				setLoadError("Could not resolve the project database ID for this task.");
				setProject(null);
				return;
			}

			setProject(projectData);
			setFormData((prev) => ({ ...prev, projectId: dbId }));

			const resourcesResponse = await projectTeamService.getProjectResources(dbId);
			if (resourcesResponse.success && resourcesResponse.data?.members) {
				setTeamMembers(resourcesResponse.data.members);
			} else {
				setTeamMembers([]);
			}
		} catch (error: any) {
			console.error("Error loading data:", error);
			setLoadError(error.message || "Failed to load project data");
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

		if (!projectDbId) {
			toast.error("Project is required");
			return;
		}

		const assignee = teamMembers.find((member) => String(member.id || member.dbId) === String(formData.assigneeId));

		try {
			setIsSubmitting(true);
			const phaseTags = selectedPhase && selectedPhase !== "none" ? [selectedPhase, "implementation-phase"] : [];
			const response = await taskService.createTask({
				...formData,
				projectId: projectDbId,
				tags: phaseTags.length > 0 ? phaseTags : formData.tags,
				assigneeName: assignee ? `${assignee.firstName} ${assignee.lastName}`.trim() : undefined,
				assigneeIds: formData.assigneeId ? [formData.assigneeId] : undefined,
				assigneeNames: assignee ? [`${assignee.firstName} ${assignee.lastName}`.trim()] : undefined,
				attachmentData: attachment.fileData,
				attachmentName: attachment.fileName,
				attachmentType: attachment.fileName?.split(".").pop() || null,
				attachmentSize: attachment.fileData ? String(attachment.fileData.length) : null,
			});

			if (response.success) {
				toast.success("Task created successfully");
				window.dispatchEvent(new Event("taskCreated"));
				const phaseQuery = selectedPhase && selectedPhase !== "none" ? `&phase=${selectedPhase}` : "";
				navigate(`${basePath}/${projectRouteId}?tab=tasks${phaseQuery}`);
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

	if (loadError || !project) {
		return (
			<div className="container mx-auto py-6 max-w-2xl">
				<Card>
					<CardHeader>
						<CardTitle>Unable to create task</CardTitle>
						<CardDescription>{loadError || "Project could not be loaded."}</CardDescription>
					</CardHeader>
					<CardContent>
						<Button onClick={() => navigate(`${basePath}`)}>
							<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
							Back to projects
						</Button>
					</CardContent>
				</Card>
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
							<CardDescription>Create a new task for {project.name}</CardDescription>
						</div>
						<Button variant="ghost" onClick={() => navigate(`${basePath}/${projectRouteId}`)}>
							<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
							Back
						</Button>
					</div>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSubmit} className="space-y-6">
						<div className="space-y-2">
							<Label htmlFor="title">Task Title *</Label>
							<Input
								id="title"
								value={formData.title}
								onChange={(e) => setFormData({ ...formData, title: e.target.value })}
								required
							/>
						</div>

						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="phase">Implementation Phase</Label>
								<Select
									value={selectedPhase}
									onValueChange={(value) => {
										setSelectedPhase(value);
										setFormData({
											...formData,
											tags: value !== "none" ? [value, "implementation-phase"] : [],
										});
									}}
								>
									<SelectTrigger id="phase">
										<SelectValue placeholder="Select phase (optional)" />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="none">No phase tag</SelectItem>
										{IMPLEMENTATION_PHASES.map((phase) => (
											<SelectItem key={phase.value} value={phase.value}>
												{phase.label}
											</SelectItem>
										))}
									</SelectContent>
								</Select>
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
										{teamMembers.map((member) => {
											const memberId = String(member.id || member.dbId);
											return (
												<SelectItem key={memberId} value={memberId}>
													{member.firstName} {member.lastName} ({member.projectRole})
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

						<DocumentAttachmentField
							label="Task Attachment"
							fileData={attachment.fileData}
							fileName={attachment.fileName}
							viewerId={`task-new-${projectRouteId}`}
							defaultName="task-attachment"
							editable
							onChange={setAttachment}
						/>

						<div className="flex justify-end gap-4 pt-4">
							<Button type="button" variant="outline" onClick={() => navigate(`${basePath}/${projectRouteId}`)}>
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
