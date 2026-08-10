import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/icon";
import { Button } from "@/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/ui/dialog";
import { Input } from "@/ui/input";
import { Label } from "@/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/ui/select";
import { Textarea } from "@/ui/textarea";
import { toast } from "sonner";
import taskService, { type CreateTaskRequest } from "@/api/services/taskService";
import projectTeamService, {
	type ProjectTeamResourceMember,
	type ProjectTeamWorkspaceProject,
} from "@/api/services/projectTeamService";
import projectService, { type Project } from "@/api/services/projectService";
import { useStaffInfo } from "@/store/staffStore";
import { resolveProjectDbId, resolveProjectRouteId } from "@/utils/project-utils";
import { DocumentAttachmentField } from "@/components/document-attachment/attachment-field";

const UNASSIGNED_ASSIGNEE = "unassigned";

interface CreateProjectTaskDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	initialProjectId?: number | null;
	onCreated?: (projectRouteId?: string | null) => void;
}

export default function CreateProjectTaskDialog({
	open,
	onOpenChange,
	initialProjectId,
	onCreated,
}: CreateProjectTaskDialogProps) {
	const staff = useStaffInfo();
	const [projects, setProjects] = useState<(Project | ProjectTeamWorkspaceProject)[]>([]);
	const [teamMembers, setTeamMembers] = useState<ProjectTeamResourceMember[]>([]);
	const [selectedProjectKey, setSelectedProjectKey] = useState<string>("");
	const [isLoadingProjects, setIsLoadingProjects] = useState(false);
	const [isLoadingTeam, setIsLoadingTeam] = useState(false);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [attachment, setAttachment] = useState<{ fileData: string | null; fileName: string | null }>({
		fileData: null,
		fileName: null,
	});
	const [formData, setFormData] = useState<CreateTaskRequest>({
		title: "",
		description: "",
		status: "pending",
		priority: "medium",
		startDate: "",
		dueDate: "",
		progress: 0,
	});

	const selectedProject = useMemo(() => {
		if (!selectedProjectKey) return null;
		return projects.find((project) => String(resolveProjectDbId(project)) === selectedProjectKey) || null;
	}, [projects, selectedProjectKey]);

	const selectedProjectDbId = resolveProjectDbId(selectedProject);

	useEffect(() => {
		if (!open) return;
		void loadAssignedProjects();
	}, [open, staff?.email]);

	useEffect(() => {
		if (!open) return;

		if (initialProjectId) {
			setSelectedProjectKey(String(initialProjectId));
			return;
		}

		if (projects.length === 1) {
			const dbId = resolveProjectDbId(projects[0]);
			if (dbId) setSelectedProjectKey(String(dbId));
		}
	}, [open, initialProjectId, projects]);

	useEffect(() => {
		if (!open || !selectedProjectDbId) {
			setTeamMembers([]);
			return;
		}
		void loadProjectTeam(selectedProjectDbId);
	}, [open, selectedProjectDbId]);

	const loadAssignedProjects = async () => {
		try {
			setIsLoadingProjects(true);
			const merged = new Map<number, Project | ProjectTeamWorkspaceProject>();

			try {
				const workspaceResponse = await projectTeamService.getWorkspace();
				if (workspaceResponse.success && Array.isArray(workspaceResponse.data?.projects)) {
					for (const project of workspaceResponse.data.projects) {
						const dbId = resolveProjectDbId(project);
						if (dbId) merged.set(dbId, project);
					}
				}
			} catch {
				// workspace is optional fallback
			}

			const params: { limit: number } = { limit: 1000 };

			const projectsResponse = await projectService.getProjects(params);
			if (projectsResponse.success && Array.isArray(projectsResponse.data)) {
				for (const project of projectsResponse.data) {
					const dbId = resolveProjectDbId(project);
					if (dbId) merged.set(dbId, project);
				}
			}

			setProjects([...merged.values()]);
		} catch (error: any) {
			console.error("Error loading assigned projects:", error);
			toast.error(error.message || "Failed to load your assigned projects");
			setProjects([]);
		} finally {
			setIsLoadingProjects(false);
		}
	};

	const loadProjectTeam = async (projectDbId: number) => {
		try {
			setIsLoadingTeam(true);
			const response = await projectTeamService.getProjectResources(projectDbId);
			if (response.success && response.data?.members) {
				setTeamMembers(response.data.members);
			} else {
				setTeamMembers([]);
			}
		} catch {
			setTeamMembers([]);
		} finally {
			setIsLoadingTeam(false);
		}
	};

	const resetForm = () => {
		setFormData({
			title: "",
			description: "",
			status: "pending",
			priority: "medium",
			startDate: "",
			dueDate: "",
			progress: 0,
		});
		setAttachment({ fileData: null, fileName: null });
		if (!initialProjectId && projects.length !== 1) {
			setSelectedProjectKey("");
		}
	};

	const handleSubmit = async (event: React.FormEvent) => {
		event.preventDefault();

		if (!selectedProjectDbId) {
			toast.error("Please select a project");
			return;
		}

		if (!formData.title?.trim() || !formData.dueDate) {
			toast.error("Title and due date are required");
			return;
		}

		const assignee = teamMembers.find((member) => String(member.id || member.dbId) === String(formData.assigneeId));

		try {
			setIsSubmitting(true);
			const response = await taskService.createTask({
				...formData,
				projectId: selectedProjectDbId,
				assigneeName: assignee ? `${assignee.firstName} ${assignee.lastName}`.trim() : undefined,
				assigneeIds: formData.assigneeId ? [formData.assigneeId] : undefined,
				assigneeNames: assignee ? [`${assignee.firstName} ${assignee.lastName}`.trim()] : undefined,
				attachmentData: attachment.fileData,
				attachmentName: attachment.fileName,
				attachmentType: attachment.fileName?.split(".").pop() || null,
				attachmentSize: attachment.fileData ? String(attachment.fileData.length) : null,
			});

			if (!response.success) {
				toast.error(response.message || "Failed to create task");
				return;
			}

			toast.success("Task created successfully");
			window.dispatchEvent(new Event("taskCreated"));
			onCreated?.(resolveProjectRouteId(selectedProject));
			resetForm();
			onOpenChange(false);
		} catch (error: any) {
			toast.error(error.message || "Failed to create task");
		} finally {
			setIsSubmitting(false);
		}
	};

	return (
		<Dialog
			open={open}
			onOpenChange={(next) => {
				if (!next) resetForm();
				onOpenChange(next);
			}}
		>
			<DialogContent className="max-h-[90vh] overflow-y-auto max-w-2xl">
				<DialogHeader>
					<DialogTitle>Create Task</DialogTitle>
				</DialogHeader>

				<form onSubmit={handleSubmit} className="space-y-4">
					<div className="space-y-2">
						<Label>Project *</Label>
						{isLoadingProjects ? (
							<div className="flex items-center gap-2 text-sm text-muted-foreground">
								<Icon icon="solar:loading-circle-bold-duotone" className="animate-spin" size={16} />
								Loading your assigned projects...
							</div>
						) : projects.length === 0 ? (
							<p className="text-sm text-muted-foreground">
								No assigned projects found. You need an active project assignment before creating tasks.
							</p>
						) : (
							<Select value={selectedProjectKey} onValueChange={setSelectedProjectKey}>
								<SelectTrigger>
									<SelectValue placeholder="Select a project" />
								</SelectTrigger>
								<SelectContent>
									{projects.map((project) => {
										const dbId = resolveProjectDbId(project);
										if (!dbId) return null;
										return (
											<SelectItem key={dbId} value={String(dbId)}>
												{project.name}
												{project.client ? ` — ${project.client}` : ""}
											</SelectItem>
										);
									})}
								</SelectContent>
							</Select>
						)}
					</div>

					<div className="grid grid-cols-2 gap-4">
						<div className="space-y-2">
							<Label htmlFor="task-title">Task Title *</Label>
							<Input
								id="task-title"
								value={formData.title}
								onChange={(e) => setFormData({ ...formData, title: e.target.value })}
								required
							/>
						</div>
						<div className="space-y-2">
							<Label>Priority *</Label>
							<Select
								value={formData.priority}
								onValueChange={(value: CreateTaskRequest["priority"]) => setFormData({ ...formData, priority: value })}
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
						<Label htmlFor="task-description">Description</Label>
						<Textarea
							id="task-description"
							value={formData.description || ""}
							onChange={(e) => setFormData({ ...formData, description: e.target.value })}
							rows={3}
						/>
					</div>

					<div className="grid grid-cols-2 gap-4">
						<div className="space-y-2">
							<Label>Assignee</Label>
							<Select
								value={formData.assigneeId != null ? String(formData.assigneeId) : UNASSIGNED_ASSIGNEE}
								onValueChange={(value) =>
									setFormData({
										...formData,
										assigneeId: value === UNASSIGNED_ASSIGNEE ? undefined : parseInt(value, 10),
									})
								}
								disabled={!selectedProjectDbId || isLoadingTeam}
							>
								<SelectTrigger>
									<SelectValue placeholder={isLoadingTeam ? "Loading team..." : "Select assignee"} />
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
							<Label>Status *</Label>
							<Select
								value={formData.status}
								onValueChange={(value: CreateTaskRequest["status"]) => setFormData({ ...formData, status: value })}
							>
								<SelectTrigger>
									<SelectValue />
								</SelectTrigger>
								<SelectContent>
									<SelectItem value="pending">Pending</SelectItem>
									<SelectItem value="in_progress">In Progress</SelectItem>
									<SelectItem value="completed">Completed</SelectItem>
								</SelectContent>
							</Select>
						</div>
					</div>

					<div className="grid grid-cols-2 gap-4">
						<div className="space-y-2">
							<Label htmlFor="task-start">Start Date</Label>
							<Input
								id="task-start"
								type="date"
								value={formData.startDate || ""}
								onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
							/>
						</div>
						<div className="space-y-2">
							<Label htmlFor="task-due">Due Date *</Label>
							<Input
								id="task-due"
								type="date"
								value={formData.dueDate || ""}
								onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
								required
							/>
						</div>
					</div>

					<DocumentAttachmentField
						label="Task Attachment"
						fileData={attachment.fileData}
						fileName={attachment.fileName}
						viewerId={`task-create-${selectedProjectDbId || "new"}`}
						defaultName="task-attachment"
						editable
						onChange={setAttachment}
					/>

					<DialogFooter>
						<Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
							Cancel
						</Button>
						<Button type="submit" disabled={isSubmitting || isLoadingProjects || projects.length === 0}>
							{isSubmitting ? "Creating..." : "Create Task"}
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}
