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
import deliverableService, { type CreateDeliverableRequest } from "@/api/services/deliverableService";
import projectService, { type Project } from "@/api/services/projectService";
import { useImplementationBasePath } from "@/hooks/use-implementation-base-path";
import implementationService from "@/api/services/implementationService";
import { DocumentAttachmentField } from "@/components/document-attachment/attachment-field";
import { useProjectTeamPermissions } from "@/hooks/use-project-team-permissions";

export default function AddDeliverablePage() {
	const { id } = useParams<{ id: string }>();
	const navigate = useNavigate();
	const basePath = useImplementationBasePath();
	const [project, setProject] = useState<Project | null>(null);
	const [isLoading, setIsLoading] = useState(true);
	const [isSubmitting, setIsSubmitting] = useState(false);
	const [attachment, setAttachment] = useState<{ fileData: string | null; fileName: string | null }>({
		fileData: null,
		fileName: null,
	});
	const projectPermissions = useProjectTeamPermissions(
		project?.dbId || (project?.id ? parseInt(String(project.id), 10) : null),
	);

	const [formData, setFormData] = useState<CreateDeliverableRequest>({
		title: "",
		type: "",
		category: "Document",
		description: "",
		projectId: undefined,
		submissionDate: new Date().toISOString().split("T")[0],
		status: "draft",
		priority: "medium",
		version: "1.0",
	});

	useEffect(() => {
		if (id) {
			loadProject();
		}
	}, [id]);

	useEffect(() => {
		if (!projectPermissions.isLoading && !projectPermissions.canCreateDeliverables && id) {
			toast.error("Viewers cannot create deliverables");
			navigate(`${basePath}/${id}?tab=deliverables`, { replace: true });
		}
	}, [projectPermissions.isLoading, projectPermissions.canCreateDeliverables, id, basePath, navigate]);

	const loadProject = async () => {
		try {
			setIsLoading(true);
			if (id) {
				let projectData: Project | null = null;
				const projectResponse = await projectService.getProjectById(id);
				if (projectResponse.success && projectResponse.data) {
					projectData = projectResponse.data;
				} else {
					const implResponse = await implementationService.getImplementationById(id);
					if (implResponse.success && implResponse.data?.projectId) {
						const linkedProject = await projectService.getProjectById(implResponse.data.projectId);
						if (linkedProject.success && linkedProject.data) {
							projectData = linkedProject.data;
						}
					}
				}

				if (projectData) {
					setProject(projectData);
					setFormData((prev) => ({
						...prev,
						projectId: projectData.dbId || parseInt(projectData.id || "0"),
					}));
				}
			}
		} catch (error: any) {
			console.error("Error loading project:", error);
			toast.error("Failed to load project");
		} finally {
			setIsLoading(false);
		}
	};

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();

		if (!formData.title || !formData.type || !formData.submissionDate) {
			toast.error("Title, type, and submission date are required");
			return;
		}

		if (!formData.projectId) {
			toast.error("Project ID is required");
			return;
		}

		try {
			setIsSubmitting(true);
			const response = await deliverableService.createDeliverable({
				...formData,
				status: projectPermissions.canApproveDeliverables ? formData.status : "pending_review",
				fileData: attachment.fileData,
				fileName: attachment.fileName,
				fileType: attachment.fileName?.split(".").pop() || null,
				fileSize: attachment.fileData ? String(attachment.fileData.length) : null,
			});

			if (response.success) {
				toast.success("Deliverable created successfully");
				window.dispatchEvent(new Event("deliverableCreated"));
				navigate(`${basePath}/${id}?tab=deliverables`);
			} else {
				toast.error(response.message || "Failed to create deliverable");
			}
		} catch (error: any) {
			console.error("Error creating deliverable:", error);
			toast.error(error.message || "Failed to create deliverable");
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
							<CardTitle>Add New Deliverable</CardTitle>
							<CardDescription>Create a new deliverable for {project?.name || "this project"}</CardDescription>
						</div>
						<Button variant="ghost" onClick={() => navigate(`${basePath}/${id}`)}>
							<Icon icon="solar:arrow-left-bold-duotone" size={16} className="mr-2" />
							Back
						</Button>
					</div>
				</CardHeader>
				<CardContent>
					<form onSubmit={handleSubmit} className="space-y-6">
						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="title">Title *</Label>
								<Input
									id="title"
									value={formData.title}
									onChange={(e) => setFormData({ ...formData, title: e.target.value })}
									required
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="type">Type *</Label>
								<Input
									id="type"
									value={formData.type}
									onChange={(e) => setFormData({ ...formData, type: e.target.value })}
									placeholder="e.g., Technical Report, Design Document"
									required
								/>
							</div>
						</div>

						<div className="grid grid-cols-2 gap-4">
							<div className="space-y-2">
								<Label htmlFor="category">Category *</Label>
								<Select
									value={formData.category}
									onValueChange={(value: any) => setFormData({ ...formData, category: value })}
								>
									<SelectTrigger>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="Report">Report</SelectItem>
										<SelectItem value="Drawing">Drawing</SelectItem>
										<SelectItem value="Document">Document</SelectItem>
										<SelectItem value="Specification">Specification</SelectItem>
										<SelectItem value="Other">Other</SelectItem>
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
								<Label htmlFor="submissionDate">Submission Date *</Label>
								<Input
									id="submissionDate"
									type="date"
									value={formData.submissionDate}
									onChange={(e) => setFormData({ ...formData, submissionDate: e.target.value })}
									required
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor="version">Version</Label>
								<Input
									id="version"
									value={formData.version || "1.0"}
									onChange={(e) => setFormData({ ...formData, version: e.target.value })}
								/>
							</div>
						</div>

						<div className="space-y-2">
							<Label htmlFor="status">Status *</Label>
							{projectPermissions.canApproveDeliverables ? (
								<Select
									value={formData.status}
									onValueChange={(value: any) => setFormData({ ...formData, status: value })}
								>
									<SelectTrigger>
										<SelectValue />
									</SelectTrigger>
									<SelectContent>
										<SelectItem value="draft">Draft</SelectItem>
										<SelectItem value="pending_review">Pending Review</SelectItem>
										<SelectItem value="under_review">Under Review</SelectItem>
										<SelectItem value="approved">Approved</SelectItem>
										<SelectItem value="rejected">Rejected</SelectItem>
										<SelectItem value="revision_requested">Revision Requested</SelectItem>
									</SelectContent>
								</Select>
							) : (
								<Input id="status" value="Pending Review" disabled />
							)}
						</div>

						<DocumentAttachmentField
							label="Deliverable Document"
							fileData={attachment.fileData}
							fileName={attachment.fileName}
							viewerId={`deliverable-new-${id}`}
							defaultName="deliverable-document"
							editable
							onChange={setAttachment}
						/>

						<div className="flex justify-end gap-4 pt-4">
							<Button type="button" variant="outline" onClick={() => navigate(`${basePath}/${id}`)}>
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
										Create Deliverable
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
